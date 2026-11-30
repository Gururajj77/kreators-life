import { MOODS } from '@kreators/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type CSSProperties } from 'react';
import { PeriodPanel } from '../components/PeriodPanel';
import { Sheet } from '../components/Sheet';
import { Button } from '../components/Button';
import { AreaLine } from '../components/Charts';
import { CalendarGrid, EmojiRow } from '../components/ChartsMore';
import { MoodFace } from '../components/MoodFace';
import { BackLink } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { api } from '../lib/api';
import { FIELD } from '../lib/ui';
import { focusHeading } from '../lib/focusHeading';
import { sayStatus } from '../lib/sayStatus';
import { useTapTwice } from '../lib/useTapTwice';
import { lastDays, shortDay, todayLocal, dayLabel, fullDay } from '../lib/date';
import { useDayParam } from '../lib/dayParam';
import { useLogs, useRefreshAll, useWellbeing } from '../lib/queries';
import { EmergenceSlot } from '../components/EmergenceSlot';
import { AreaPanelSlot } from '../components/AreaPanelSlot';
import { ErrorLine } from '../components/ErrorLine';
import { lineWords } from '../lib/chartWords';

const DAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function Mood() {
  const refresh = useRefreshAll();
  const wb = useWellbeing();
  const logs = useLogs('mood', 30);
  // The calendar reads a year, so any month can be opened; a tapped day opens its sheet.
  const year = useLogs('mood', 365);
  const [month, setMonth] = useState(todayLocal().slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  // A link to a day (`?date=`, the day links on Journal, 2026-11-29) opens its sheet as a tap on the calendar would; closing it takes it off.
  const clearDay = useDayParam((d) => {
    setMonth(d.slice(0, 7));
    setDay(d);
  });
  const today = todayLocal();
  const current = logs.data?.logs.find((l) => l.date === today) ?? null;
  const [value, setValue] = useState<number>(3);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (current && !touched) setValue(current.value);
  }, [current, touched]);
  const [why, setWhy] = useState(false);
  const [active, setActive] = useState(3);
  const [ate, setAte] = useState(3);
  const [slept, setSlept] = useState(3);
  const [note, setNote] = useState('');
  const mood = MOODS.find((m) => m.value === value) ?? MOODS[2]!;

  const save = useMutation({
    mutationFn: () => api.log('mood', { date: today, value, extra: why ? { active, ate, slept } : {}, note }),
    onSuccess: () => {
      refresh();
      setWhy(false);
      sayStatus('Mood saved.');
      // The Why section goes with the Save button that had the keyboard, so its place moves back to Update today once that is drawn.
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('mood-set')?.focus({ preventScroll: true })));
    },
  });

  // The week line's numbers in words for its label: the chart is one picture to a screen reader.
  const moodWords = wb.data ? lineWords(wb.data.week.map((w) => w.mood)) : '';

  return (
    // The coloured top is Screen's lead: inside main, after the skip link, so the back link, the title and the mood picker are in main.
    <Screen
      lead={
        <div style={{ background: `linear-gradient(135deg, ${mood.color}, color-mix(in oklab, ${mood.color} 72%, var(--fill-shade)))`, color: mood.text, '--focus-ring': mood.text } as CSSProperties}>
          {/* The same column as the Screen under it (its widths, the sidebar's width that folds, and the gap beside it from the laptop
              width), so the picker and the cards below share one left edge; the room above the back button comes from an inner block, since
              safe-top sets this one's top padding (the spacing pass, 2026-11-07). */}
          <div className="mood-top safe-top mx-auto w-full max-w-[30rem] px-md pb-lg md:ml-[var(--nav-w)] md:w-auto md:max-w-[1040px] md:px-lg lg:mx-auto lg:max-w-[calc(1040px+var(--spacing-lg))] lg:pl-[calc(var(--nav-w)+var(--spacing-lg))]">
            <div className="md:pt-lg">
              <BackLink to="/wellbeing" inherit>
                Wellbeing
              </BackLink>
            </div>
            {/* Read from the left on a phone, as every app's header is (the founder, 2026-11-07); the laptop keeps the picker's centred line. */}
            <h1 className="mt-sm text-left text-large-title md:text-center">How are you feeling today?</h1>
            <div className="my-md flex justify-center">
              <MoodFace value={mood.value} size={140} color="rgba(255,255,255,0.22)" face="var(--color-on-fill)" label={mood.name} />
            </div>
            <p className="m-0 text-center text-title3">I am feeling {mood.name.toLowerCase()}</p>
            <div className="mt-md grid grid-cols-5 gap-xs" role="group" aria-label="Pick a mood">
              {MOODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={value === m.value}
                  onClick={() => {
                    setTouched(true);
                    setValue(m.value);
                  }}
                  className="toy flex min-h-[64px] flex-col items-center justify-center gap-xs rounded-tile bg-card-strong text-caption text-ink"
                  style={value === m.value ? { outline: '3px solid var(--color-on-fill)', outlineOffset: 2 } : undefined}
                >
                  <MoodFace value={m.value} size={28} />
                  {m.name}
                </button>
              ))}
            </div>
            {!why && (
              <Button
                id="mood-set"
                full
                variant="light"
                className="mt-md"
                onClick={() => {
                  // A later visit the same day starts from what was logged, so Save never writes an empty note and 3 of 5 over it.
                  if (current) {
                    const n = (v: unknown) => {
                      const k = Math.round(Number(v));
                      return k >= 1 && k <= 5 ? k : 3;
                    };
                    setActive(n(current.extra.active));
                    setAte(n(current.extra.ate));
                    setSlept(n(current.extra.slept));
                    setNote(current.note ?? '');
                  }
                  setWhy(true);
                  // The second step opens below the coloured top, off a phone's screen (2026-11-13, the frictionless pass): bring it into view
                  // and move the keyboard's place to it, so the tap never seems to do nothing.
                  requestAnimationFrame(() => {
                    document.getElementById('why-heading')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
                    focusHeading('why-heading', { preventScroll: true });
                  });
                }}
              >
                {current ? `Update today (${MOODS.find((m) => m.value === current.value)?.name})` : 'Set mood'}
              </Button>
            )}
          </div>
        </div>
      }
    >
      {why && (
        <section className="mt-lg rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="why-heading">
          <h2 id="why-heading" className="text-title2">
            Why do you feel {mood.name.toLowerCase()}?
          </h2>
          <p className="mt-xs m-0 text-subhead text-ink-soft">Three quick sliders. They help the score explain itself later.</p>
          {(
            [
              ['How active were you?', active, setActive],
              ['How well did you eat?', ate, setAte],
              ['How was your sleep?', slept, setSlept],
            ] as const
          ).map(([label, v, set]) => (
            <label key={label} className="mt-md block">
              <span className="flex justify-between text-subhead font-semibold">
                <span>{label}</span>
                <span>{v} of 5</span>
              </span>
              <input type="range" min={1} max={5} value={v} onChange={(e) => set(Number(e.target.value))} className="mt-xs w-full accent-ink" />
            </label>
          ))}
          <label className="mt-md block">
            <span className="block text-subhead font-semibold">Anything else</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Optional" className={FIELD} />
          </label>
          {save.isError && (
            <ErrorLine e={save.error instanceof Error ? save.error.message : 'Could not save.'} className="mt-sm" />
          )}
          <Button full size="lg" className="mt-md" onClick={() => save.mutate()} disabled={save.isPending}>
            Save today&rsquo;s mood
          </Button>
        </section>
      )}

      <section className="mt-lg" aria-labelledby="week-heading">
        <h2 id="week-heading" className="text-title2">
          This week
        </h2>
        <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
          {wb.data && (
            <>
              <AreaLine values={wb.data.week.map((w) => w.mood)} max={5} min={1} color="var(--color-r3)" label={`Mood by day this week${moodWords ? `, ${moodWords}` : ''}`} height={120} />
              <div className="mt-sm">
                <EmojiRow
                  items={wb.data.week.map((w) => {
                    const m = w.mood === null ? null : (MOODS.find((x) => x.value === w.mood) ?? null);
                    return { label: DAY[new Date(`${w.date}T00:00:00`).getDay()] ?? '', color: m?.color ?? null, mood: m?.value ?? null };
                  })}
                />
              </div>
            </>
          )}
        </div>
      </section>

      <MoodDaySheet date={day} existing={(year.data?.logs ?? []).find((l) => l.date === day) ?? null} onClose={() => (setDay(null), clearDay())} onChanged={refresh} />

      <PeriodPanel id="mood-period" parts={['wellbeing']} />
      {/* The emotional area lives here (2026-11-29, the life plan's step 4): its rank today, the pillars that hold it up and the next step, after
          the numbers and before Emerging. */}
      <AreaPanelSlot area="emotional" />
      <EmergenceSlot app="mood" max={2} />
      <section className="mt-lg" aria-labelledby="thirty-heading">
        <h2 id="thirty-heading" className="text-title2">
          Last 30 days
        </h2>
        <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
          {(() => {
            const days = lastDays(30);
            const byDay = new Map((logs.data?.logs ?? []).map((l) => [l.date, l.value]));
            const vals = days.map((d) => byDay.get(d) ?? null);
            const w = lineWords(vals);
            return <AreaLine values={vals} max={5} min={1} color="var(--color-r3)" labels={days.map(shortDay)} height={140} label={`Mood over the last thirty days${w ? `, ${w}` : ''}`} />;
          })()}
        </div>
      </section>

      <section className="mt-lg" aria-labelledby="month-heading">
        <h2 id="month-heading" className="text-title2">
          This month
        </h2>
        <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
          <CalendarGrid
            month={month}
            today={today}
            maxDate={today}
            selected={day}
            onMonth={setMonth}
            onPick={setDay}
            marks={Object.fromEntries((year.data?.logs ?? []).map((l) => {
              const m = MOODS.find((x) => x.value === Math.round(l.value)) ?? MOODS[2]!;
              return [l.date, { color: m.color, mood: m.value }];
            }))}
            label="Mood calendar. Tap a day to add, change or remove its mood."
          />
        </div>
      </section>

      <section className="mt-lg" aria-labelledby="hist-heading">
        <h2 id="hist-heading" className="text-title2">
          My mood
        </h2>
        {logs.data && logs.data.logs.length === 0 && <p className="mt-xs m-0 text-subhead text-ink-soft">Nothing logged yet. Today is a good day to start.</p>}
        <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
          {logs.data?.logs.map((l) => {
            const m = MOODS.find((x) => x.value === Math.round(l.value)) ?? MOODS[2]!;
            return (
              <li key={l.id} className={`flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft`}>
                <MoodFace value={m.value} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block text-card-title">{m.name}</span>
                  <span className="block truncate text-card-note text-ink-soft">
                    {dayLabel(l.date)}
                    {l.note ? `. ${l.note}` : ''}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </Screen>
  );
}

/** One day of the mood calendar: pick or change the face, add a note, or take the day's mood away. */
function MoodDaySheet({ date, existing, onClose, onChanged }: { date: string | null; existing: { id: string; value: number; note: string; extra: Record<string, unknown> } | null; onClose: () => void; onChanged: () => void }) {
  const [value, setValue] = useState(3);
  const [note, setNote] = useState('');
  const ask = useTapTwice();
  useEffect(() => {
    setValue(existing ? Math.round(existing.value) : 3);
    setNote(existing?.note ?? '');
    ask.disarm();
  }, [date, existing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['logs'] });
    onChanged();
    onClose();
  };
  // The server keeps one mood a day and replaces the whole day, so the day's three why answers go back unchanged (this sheet does not show them).
  const save = useMutation({ mutationFn: () => api.log('mood', { date: date!, value, note, extra: existing?.extra ?? {} }), onSuccess: done });
  const remove = useMutation({ mutationFn: () => api.deleteLog('mood', existing!.id), onSuccess: done });
  const pretty = date ? fullDay(date) : '';
  const failed = save.error ?? remove.error;
  return (
    <Sheet open={date !== null} onClose={onClose} title={pretty}>
      <div className="flex flex-col gap-md pb-xl">
        <p className="m-0 text-subhead text-ink-soft">{existing ? 'Change how this day felt, or take it away.' : 'How did this day feel?'}</p>
        <div className="grid grid-cols-5 gap-xs" role="group" aria-label="Pick a mood">
          {MOODS.map((m) => (
            <button key={m.value} type="button" aria-pressed={value === m.value} onClick={() => setValue(m.value)} className={`toy flex min-h-[64px] flex-col items-center justify-center gap-xs rounded-tile border-2 text-caption ${value === m.value ? 'border-ink bg-card-strong' : 'toy-soft border-line bg-card'}`}>
              <MoodFace value={m.value} size={28} />
              {m.name}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="block text-subhead font-semibold">A note (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={FIELD} />
        </label>
        {failed && <ErrorLine e={failed instanceof Error ? failed.message : 'That did not save.'} />}
        {/* The main save takes the free width, with Remove at its right on the same line (the founder's form rule, 2026-11-06). */}
        <div className="flex flex-wrap items-stretch gap-xs">
          <Button size="lg" className="flex-1" onClick={() => save.mutate()} disabled={save.isPending}>
            {existing ? 'Save this day' : 'Add this day'}
          </Button>
          {/* A small personal entry: a second tap removes it (the founder, 2026-11-13), never a panel or a popup. */}
          {existing && (
            <Button
              variant="outline"
              className={ask.isArmed(true) ? 'red-armed' : ''}
              onClick={() => ask.tap(true, () => remove.mutate())}
              disabled={remove.isPending}
            >
              <span aria-hidden={ask.isArmed(true) || undefined}>{ask.isArmed(true) ? 'Tap again to remove' : 'Remove this day'}</span>
<span className="sr-only" aria-live="polite">{ask.isArmed(true) ? 'Tap again to remove' : ''}</span>
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
