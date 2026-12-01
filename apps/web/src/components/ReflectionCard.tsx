import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { EVENING_FROM, REFLECTION_TEXT_MAX, reflectionShows } from '@kreators/shared/bandPath';
import { SOUNDS_CARE_LINE } from '@kreators/shared/sessionSounds';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { ApiError } from '../lib/api';
import { clockOf, todayLocal } from '../lib/date';
import { useMe } from '../lib/queries';
import { reflectionApi, reflectionKey, useReflection, type ReflectionBody, type ReflectionCardView, type ReflectionView } from '../lib/reflectionApi';
import { sayStatus } from '../lib/sayStatus';
import { FIELD } from '../lib/ui';
import { Button } from './Button';
import { ErrorLine } from './ErrorLine';
import { radioPill } from './session/radioPill';
import { SkeletonList } from './Skeleton';
import { ToggleChevron } from './ToggleMark';

/** A pick pill for a whole sentence, as the band finder's marker draws one: left-aligned, free to wrap, still a real radio inside. */
const linePill = (on: boolean) => radioPill(on).replace('justify-center', 'justify-start text-left').replace('px-xs', 'px-sm py-xs').replace('rounded-pill', 'rounded-tile');
/** A line inside a sentence, without its own closing mark, so the quote reads ‘…’ and then its own full stop. */
const bare = (s: string) => s.replace(/[\s.!?…]+$/u, '');
const pad = (n: number) => String(n).padStart(2, '0');
const clockNow = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** The device's clock as HH:MM, read again each minute and whenever the tab comes back, so the right card shows. */
function useClock(): string {
  const [hhmm, setHhmm] = useState(clockNow);
  useEffect(() => {
    const tick = () => setHhmm(clockNow());
    const timer = window.setInterval(tick, 60_000);
    const back = () => document.visibilityState === 'visible' && tick();
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', back);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', back);
    };
  }, []);
  return hhmm;
}

/** Whether a question kept with a card still goes with a choice: the morning's always, the evening's follow with the shadow choice only. */
const qFits = (part: 'morning' | 'evening', q: string | null, choice: number): boolean => q !== null && (part === 'morning' || (q === 'follow' ? choice === 1 : choice !== 1));

/**
 * The Journal's morning and evening cards (2026-12-01, round 12; plan-final section 4, the founder's answer 6), for someone with a band only.
 * The device's clock decides which shows (`reflectionShows`): the morning card until noon, and after it while not answered; the evening card
 * from 5pm. One tap picks a line and the card's own "Keep it" keeps it (a pick alone never saves, the founder's ask of 2026-12-01); then, if
 * they like, a line of their own under a question. The words are the founder's table, from GET /journal/reflection, held in memory only.
 * Private like the journal: only its owner sees it, a coach and AI chat only when they share its table. Pays nothing.
 */
export function ReflectionCard() {
  const me = useMe();
  const banded = Boolean(me.data?.user.band?.stage);
  const today = todayLocal();
  const hhmm = useClock();
  const q = useReflection(today, today, banded);
  if (!banded) return null;
  const view = q.data;
  const shows = view ? reflectionShows(hhmm, { morning: Boolean(view.morning.answer), evening: Boolean(view.evening.answer) }) : null;
  const part: 'morning' | 'evening' | null = shows?.evening ? 'evening' : shows?.morning ? 'morning' : null;
  const title = part === 'evening' ? 'Tonight’s reflection' : part === 'morning' ? 'This morning’s reflection' : 'Today’s reflection';
  return (
    <section id="reflection" className="mt-lg" aria-labelledby="reflection-heading">
      <h2 id="reflection-heading" tabIndex={-1} className="text-title2 outline-none">
        {title}
      </h2>
      {/* Who sees it, at every width, as Gratitude for today says it: no claim the page needs is cut on a phone. */}
      <p className="mt-xs m-0 text-balance text-subhead text-ink-soft">One tap, then a line if you like. Only you see it, unless you share its table with a coach or AI chat.</p>
      {q.isPending && <SkeletonList className="mt-sm" count={1} lines={3} label="Opening your reflection" />}
      {q.isError && <ErrorLine e="Could not open your reflection. Try again in a moment." className="mt-sm" />}
      {view && part && <PartCard key={`${part}-${view.day}`} part={part} view={view} today={today} />}
      {view && !part && <p className="mt-sm m-0 text-subhead">Your morning’s kept. Your evening card opens at {clockOf(EVENING_FROM)}.</p>}
    </section>
  );
}

function PartCard({ part, view, today }: { part: 'morning' | 'evening'; view: ReflectionView; today: string }) {
  const card: ReflectionCardView = view[part];
  const answer = card.answer;
  const qc = useQueryClient();
  const ids = useId();
  const [pick, setPick] = useState<0 | 1 | 2 | null>(answer?.choice ?? null);
  const [changing, setChanging] = useState(false);
  const [lineOpen, setLineOpen] = useState(false);
  const [text, setText] = useState(answer?.text ?? '');
  const [note, setNote] = useState('');
  const [careOpen, setCareOpen] = useState(false);
  const kept = useRef<HTMLParagraphElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const editing = !answer || changing;
  const about: RelationshipKey = part === 'evening' ? view.evening.about : view.band;
  const rel = RELATIONSHIP_BY_KEY[about];

  // What the card's line answers, for the choice kept: the morning's own question; the evening's follow-up for the shadow choice, else its own.
  const qKey = answer ? (part === 'evening' && answer.choice === 1 ? 'follow' : (card.q?.key ?? null)) : null;
  const qText = answer ? (part === 'evening' && answer.choice === 1 ? card.follow : (card.q?.text ?? null)) : null;

  const save = useMutation({
    mutationFn: (body: Omit<ReflectionBody, 'part' | 'key' | 'today' | 'ifUpdatedAt'>) =>
      reflectionApi.save(view.day, { part, key: card.key, today, ifUpdatedAt: view.updatedAt, ...body }),
    onSuccess: (r, body) => {
      qc.setQueryData(reflectionKey(view.day), r.view);
      // Home's band line and the circle's Notice it read the day's cards: marked stale, read again when they show.
      void qc.invalidateQueries({ queryKey: ['brief'] });
      void qc.invalidateQueries({ queryKey: ['band-path'], refetchType: 'none' });
      const said = body.text ? 'Your line is saved.' : 'Kept.';
      setNote('');
      setChanging(false);
      setLineOpen(false);
      sayStatus(said);
      window.requestAnimationFrame(() => kept.current?.focus({ preventScroll: true }));
    },
    onError: (e) => {
      // Another tab or device kept something first: the day as it is now, said once.
      if (e instanceof ApiError && e.status === 409 && e.data.view) {
        qc.setQueryData(reflectionKey(view.day), e.data.view as ReflectionView);
        setNote('Changed somewhere else. Reloaded.');
        sayStatus('Changed somewhere else. Reloaded.');
      }
    },
  });

  const keepIt = () => {
    if (pick === null) return;
    if (answer && pick === answer.choice) {
      setChanging(false);
      return;
    }
    // A line already kept stays when its question still goes with the new choice; otherwise it goes with the old choice.
    const keepQ = answer && qFits(part, answer.q, pick) ? answer.q : null;
    save.mutate({ choice: pick, q: keepQ, text: keepQ ? answer?.text ?? null : null });
  };
  const saveLine = () => {
    if (!answer || !qKey || !text.trim()) return;
    save.mutate({ choice: answer.choice, q: qKey, text: text.trim() });
  };

  return (
    <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
      <p className="m-0 flex items-center gap-xs text-eyebrow uppercase text-ink-soft">
        <span className="block size-[10px] rounded-pill" style={{ background: `var(--deep-${about})` }} aria-hidden="true" />
        {rel.name}
      </p>
      {part === 'evening' && view.evening.quote && (
        <p className="mt-xs m-0 text-subhead text-ink-soft">This morning you wrote: ‘{bare(view.evening.quote.text || view.evening.quote.choice)}’. How did it go?</p>
      )}
      <p id={`${ids}-prompt`} className="mt-xs m-0 text-title3">
        {card.text}
      </p>
      {card.safety && (
        <p data-pillar="parent_child" className="mt-xs m-0 rounded-tile border-2 p-sm text-subhead" style={{ background: 'var(--soft-parent_child)', borderColor: 'var(--deep-parent_child)' }}>
          {card.safety}
        </p>
      )}
      {editing ? (
        <>
          {/* A real radio group: an arrow key only moves the pick, and the card's button keeps it (WCAG 3.2.2). */}
          <div role="radiogroup" aria-labelledby={`${ids}-prompt`} className="mt-sm flex flex-col gap-xs">
            {card.choices.map((c, i) => (
              <label key={c} className={linePill(pick === i)}>
                <input type="radio" name={`${ids}-pick`} value={i} checked={pick === i} onChange={() => setPick(i as 0 | 1 | 2)} className="sr-only" />
                <span>{c}</span>
              </label>
            ))}
          </div>
          <div className="mt-sm flex flex-wrap items-center gap-xs">
            <Button variant="outline" className="flex-1" disabled={pick === null || save.isPending} onClick={keepIt}>
              Keep it
            </Button>
            {answer && (
              <Button
                variant="ghost"
                onClick={() => {
                  setPick(answer.choice);
                  setChanging(false);
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </>
      ) : (
        answer && (
          <div className="mt-sm flex flex-col gap-xs">
            <p ref={kept} tabIndex={-1} className="m-0 rounded-tile bg-paper p-sm text-subhead outline-none">
              <span className="block text-caption text-ink-soft">You picked</span>
              {card.choices[answer.choice]}
              {answer.text && <span className="mt-xs block text-ink-soft">‘{answer.text}’</span>}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-xs">
              {qText && (
                <button type="button" aria-expanded={lineOpen} onClick={() => {
                    setLineOpen((o) => !o);
                    setText(answer.q === qKey ? (answer.text ?? '') : '');
                    window.requestAnimationFrame(() => field.current?.focus());
                  }} className="toy toy-flat inline-flex min-h-[44px] items-center gap-xs rounded-pill px-sm text-subhead font-semibold">
                  {answer.text ? 'Change your line' : 'Add a line'}
                  <ToggleChevron open={lineOpen} />
                </button>
              )}
              <Button variant="ghost" className="ml-auto" onClick={() => {
                  setPick(answer.choice);
                  setChanging(true);
                }}>
                Change
              </Button>
            </div>
            {lineOpen && qText && (
              <div className="flex flex-col gap-xs">
                <label className="block">
                  <span className="block text-subhead font-semibold">{qText}</span>
                  <input ref={field} value={text} onChange={(e) => setText(e.target.value)} maxLength={REFLECTION_TEXT_MAX} className={FIELD} />
                </label>
                <Button variant="outline" full disabled={!text.trim() || save.isPending} onClick={saveLine}>
                  Save my line
                </Button>
              </div>
            )}
          </div>
        )
      )}
      {note && (
        <p role="status" className="mt-xs m-0 text-subhead">
          {note}
        </p>
      )}
      {save.isError && !(save.error instanceof ApiError && save.error.status === 409) && <ErrorLine e={save.error} className="mt-xs" />}
      {part === 'evening' && view.month && <p className="mt-sm m-0 text-subhead text-ink-soft">{monthWords(view.month)}</p>}
      {part === 'evening' && (
        <div className="mt-sm">
          <button type="button" aria-expanded={careOpen} onClick={() => setCareOpen((o) => !o)} className="toy toy-flat inline-flex min-h-[44px] items-center gap-xs rounded-pill px-sm text-subhead">
            If today felt heavy
            <ToggleChevron open={careOpen} />
          </button>
          {careOpen && <p className="mt-xs m-0 rounded-tile bg-paper p-sm text-subhead">{SOUNDS_CARE_LINE}</p>}
        </div>
      )}
    </div>
  );
}

/** plan-final's month line: the shadow choice's own words, then how many evenings it was picked in the oldest week and in the newest. */
function monthWords(m: NonNullable<ReflectionView['month']>): string {
  const [first, , , last] = m.weeks;
  return `${bare(m.choice)}: ${first} ${first === 1 ? 'evening' : 'evenings'} in week 1, ${last} in week 4.`;
}
