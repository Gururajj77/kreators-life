import {
  blockMinutes,
  minutesLabel,
  parseRoutineBlocks,
  routineTimesIssue,
  ROUTINE_NOTE_MAX,
  ROUTINE_STEP_MAX,
  ROUTINE_STEP_MINUTES_MAX,
  ROUTINE_STEPS_MAX,
  stepsMinutes,
  type DayType,
  type RoutineBlock,
} from '@kreators/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorText } from '../lib/api';
import { FIELD } from '../lib/ui';
import { useRefreshAll } from '../lib/queries';
import { Button } from './Button';
import { chip } from './Chat';
import { ErrorLine } from './ErrorLine';
import { Icon } from './Icon';
import { Pencil, X } from 'lucide-react';
import { clockOf } from '../lib/date';
import { sayStatus } from '../lib/sayStatus';
import { focusHeading } from '../lib/focusHeading';


/** Two frames after the editor closes, so Edit is on the page again: the keyboard's place goes back to it without moving the page. */
function backToEdit() {
  requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('routine-edit')?.focus({ preventScroll: true })));
}

/**
 * The routine on the life map, for a general day and for an exceptional one: each block with its times and how
 * long it runs, and the morning steps with their minutes and what they add up to. "Edit my routine" changes the
 * times, adds, renames or removes morning steps and their minutes, and rewrites the note of a block. The same check
 * as the server (parseRoutineBlocks) runs before it saves, through PATCH /session/routine.
 */
export function RoutinePanel({ general, exceptional, date }: { general: RoutineBlock[]; exceptional: RoutineBlock[]; date: string }) {
  const [day, setDay] = useState<DayType>('general');
  const blocks = day === 'general' ? general : exceptional;
  const [draft, setDraft] = useState<RoutineBlock[] | null>(null);
  // A block that would run backwards, said under its own times before anything is sent (routineTimesIssue, the server's own
  // check): which block, which time to change, and the words.
  const [problem, setProblem] = useState<{ key: RoutineBlock['key']; field: 'start' | 'end'; text: string } | null>(null);
  const refresh = useRefreshAll();
  const save = useMutation({
    mutationFn: (next: RoutineBlock[]) => api.updateRoutine(day === 'general' ? { date, general: next } : { date, exceptional: next }),
    onSuccess: async () => {
      await refresh();
      setDraft(null);
      // The form goes away, so the news is said through the app's one live region.
      sayStatus('Routine saved.');
      // The editor went with the focused Save, so the keyboard's place goes back to Edit once it is drawn again.
      backToEdit();
    },
  });
  const edit = (key: RoutineBlock['key'], change: Partial<RoutineBlock>) => {
    setProblem(null);
    setDraft((d) => d && d.map((b) => (b.key === key ? { ...b, ...change } : b)));
  };
  const submit = (current: RoutineBlock[]) => {
    const next = parseRoutineBlocks(current, blocks);
    const issue = routineTimesIssue(next);
    if (issue) {
      // The draft stays as typed; the keyboard goes to the time that needs changing, with the words under it.
      const { block: bad, field } = issue;
      save.reset();
      setProblem({
        key: bad.key,
        field,
        text: field === 'start' ? `${bad.name} starts while you are asleep. Pick a start after ${clockOf(issue.wake)}.` : `${bad.name} ends before it starts. Pick an end after ${clockOf(bad.start)}.`,
      });
      // After the words are drawn, so the field is reached with its description in place.
      requestAnimationFrame(() => document.getElementById(`routine-${field}-${bad.key}`)?.focus());
      return;
    }
    setProblem(null);
    save.mutate(next);
  };
  const start = () => {
    setDraft(
      blocks.map((b) => ({
        ...b,
        steps: [...b.steps],
        minutes: b.steps.map((_, i) => b.minutes?.[i] ?? 0),
      })),
    );
    // Edit goes as the editor opens, so the keyboard's place moves to the line that says what the editor does (no time picker opens on a phone).
    requestAnimationFrame(() => focusHeading('routine-editor-intro', { preventScroll: true }));
  };

  return (
    <div>
      {/* The day to show, and editing beside it at the top, so it is found before the whole day is scrolled past. */}
      <div className="flex flex-wrap items-center gap-xs">
        <div className="contents" role="group" aria-label="Which day">
          {(['general', 'exceptional'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={day === t}
              className={chip(day === t)}
              onClick={() => {
                setDay(t);
                setDraft(null);
                setProblem(null);
              }}
            >
              {t === 'general' ? 'General day' : 'Exceptional day'}
            </button>
          ))}
        </div>
        {!draft && (
          <Button id="routine-edit" variant="outline" size="sm" className="ml-auto" onClick={start} aria-label="Edit my routine">
            <Icon icon={Pencil} size={16} strokeWidth={2.4} />
            Edit
          </Button>
        )}
      </div>

      {!draft ? (
        <>
          <ol className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
            {blocks.map((b) => (
              <li key={b.key} className="rounded-tile bg-card p-sm shadow-toy-soft">
                <p className="m-0 flex items-baseline justify-between gap-sm text-subhead font-semibold">
                  <span>{b.name}</span>
                  <span className="shrink-0 text-caption text-ink-soft">
                    {clockOf(b.start)} to {clockOf(b.end)} · {minutesLabel(blockMinutes(b))}
                  </span>
                </p>
                {b.steps.length > 0 && (
                  <>
                    <ul className="mt-xs m-0 flex list-none flex-col gap-[2px] p-0">
                      {b.steps.map((st, i) => (
                        <li key={st} className="flex items-baseline justify-between gap-sm text-caption text-ink-soft">
                          <span>{st}</span>
                          {b.minutes?.[i] ? <span className="shrink-0">{minutesLabel(b.minutes[i]!)}</span> : null}
                        </li>
                      ))}
                    </ul>
                    {stepsMinutes(b) > 0 && <p className="mt-xs m-0 text-caption">The steps take {minutesLabel(stepsMinutes(b))} in all.</p>}
                  </>
                )}
                {b.note && <p className="mt-xs m-0 text-caption text-ink-soft">{b.note}</p>}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <p id="routine-editor-intro" className="mt-sm m-0 text-subhead text-ink-soft">Change the times, add or remove morning steps, and say how many minutes each one takes. Then save.</p>
          <ol className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
            {draft.map((b) => (
              <li key={b.key} className="rounded-tile bg-card p-sm shadow-toy-soft">
                <p className="m-0 flex items-baseline justify-between gap-sm text-subhead font-semibold">
                  <span>{b.name}</span>
                  <span className="shrink-0 text-caption text-ink-soft">Runs {minutesLabel(blockMinutes(b))}</span>
                </p>
                <div className="mt-xs grid grid-cols-2 gap-xs">
                  <label className="block text-caption text-ink-soft">
                    Starts<span className="sr-only">, {b.name}</span>
                    <input
                      id={`routine-start-${b.key}`}
                      type="time"
                      value={b.start}
                      onChange={(e) => edit(b.key, { start: e.target.value })}
                      aria-invalid={problem?.key === b.key && problem.field === 'start' ? true : undefined}
                      aria-describedby={problem?.key === b.key && problem.field === 'start' ? 'routine-times-problem' : undefined}
                      className={`${FIELD} text-ink`}
                    />
                  </label>
                  <label className="block text-caption text-ink-soft">
                    Ends<span className="sr-only">, {b.name}</span>
                    <input
                      id={`routine-end-${b.key}`}
                      type="time"
                      value={b.end}
                      onChange={(e) => edit(b.key, { end: e.target.value })}
                      aria-invalid={problem?.key === b.key && problem.field === 'end' ? true : undefined}
                      aria-describedby={problem?.key === b.key && problem.field === 'end' ? 'routine-times-problem' : undefined}
                      className={`${FIELD} text-ink`}
                    />
                  </label>
                </div>
                {/* The words sit right under the times they are about, where the keyboard lands; drawn only while they stand. */}
                {problem?.key === b.key && (
                  <div id="routine-times-problem">
                    <ErrorLine e={problem.text} className="mt-xs" />
                  </div>
                )}
                {b.key === 'morning' ? (
                  <div className="mt-sm">
                    <p className="m-0 text-caption text-ink-soft">The steps, and the minutes each one takes</p>
                    <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
                      {b.steps.map((st, i) => (
                        <li key={i} className="flex items-center gap-xs">
                          <input
                            value={st}
                            onChange={(e) =>
                              edit(b.key, {
                                steps: b.steps.map((x, j) => (j === i ? e.target.value : x)),
                              })
                            }
                            maxLength={ROUTINE_STEP_MAX}
                            placeholder="A step, like a glass of water"
                            aria-label={`Step ${i + 1}`}
                            className="min-w-0 flex-1 rounded-tile border-2 border-line bg-paper px-sm py-sm text-body text-ink"
                          />
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={ROUTINE_STEP_MINUTES_MAX}
                            value={b.minutes?.[i] ?? 0}
                            onChange={(e) =>
                              edit(b.key, {
                                minutes: b.steps.map((_, j) => (j === i ? Number(e.target.value) : (b.minutes?.[j] ?? 0))),
                              })
                            }
                            aria-label={`Minutes for step ${i + 1}`}
                            className="w-[64px] shrink-0 rounded-tile border-2 border-line bg-paper px-xs py-sm text-center text-body text-ink"
                          />
                          <span className="shrink-0 text-caption text-ink-soft" aria-hidden="true">
                            min
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              edit(b.key, {
                                steps: b.steps.filter((_, j) => j !== i),
                                minutes: (b.minutes ?? []).filter((_, j) => j !== i),
                              })
                            }
                            disabled={b.steps.length <= 1}
                            aria-label={`Remove step ${i + 1}`}
                            className="toy toy-soft flex size-[40px] shrink-0 items-center justify-center rounded-pill bg-card text-ink-soft hover:text-ink disabled:opacity-40"
                          >
                            <Icon icon={X} size={16} strokeWidth={2.8} />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {b.steps.length < ROUTINE_STEPS_MAX && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-xs"
                        onClick={() =>
                          edit(b.key, {
                            steps: [...b.steps, ''],
                            minutes: [...b.steps.map((_, j) => b.minutes?.[j] ?? 0), 5],
                          })
                        }
                      >
                        Add a step
                      </Button>
                    )}
                    <p className="mt-xs m-0 text-caption">The steps take {minutesLabel(stepsMinutes(b))} in all.</p>
                  </div>
                ) : (
                  <label className="mt-sm block text-caption text-ink-soft">
                    What happens here<span className="sr-only">, {b.name}</span>
                    <input value={b.note} onChange={(e) => edit(b.key, { note: e.target.value })} maxLength={ROUTINE_NOTE_MAX} className={`${FIELD} text-ink`} />
                  </label>
                )}
              </li>
            ))}
          </ol>
          {save.isError && <ErrorLine e={`That did not save. ${errorText(save.error, 'Try again.')}`} className="mt-sm font-semibold" />}
          <div className="mt-sm flex flex-wrap items-center gap-sm">
            <Button
              variant="outline"
              onClick={() => {
                setDraft(null);
                setProblem(null);
                backToEdit();
              }}
              disabled={save.isPending}
            >
              Cancel
            </Button>
            <Button className="ml-auto" onClick={() => submit(draft)} disabled={save.isPending}>
              Save my routine
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
