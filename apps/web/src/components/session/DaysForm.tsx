import { DEFAULT_REAL_DAY, type IdealDay, type RealDay } from '@kreators/shared';
import { idealDayProblem, parseIdealDay } from '@kreators/shared/lifePlan';
import { daysSaid, idealFrom, idealMoves } from '@kreators/shared/lifePlanCards';
import { useId, useState } from 'react';
import { clockOf } from '../../lib/date';
import { FIELD } from '../../lib/ui';
import { ChatActions } from '../Chat';
import { StickyAction } from '../StickyAction';

export interface DaysValue {
  /** The last day as it went (the routine starts from it); its evening and gym answers are kept as they came. */
  last: RealDay;
  /** The day the person would like, which the weekly ramp moves toward; it always passes `idealDayProblem`. */
  ideal: IdealDay;
}
export interface DaysFormProps {
  /** A kept answer (Change my last answer); the last day starts from the app's usual day without one, and the ideal from the last day. */
  initial?: { last?: RealDay | null; ideal?: IdealDay | null } | null;
  onSend: (value: DaysValue, label: string) => void;
}

type TimeKey = 'wake' | 'sleep' | 'workStart' | 'workEnd';
const FIELDS: readonly { key: TimeKey; label: string }[] = [
  { key: 'wake', label: 'Wake up' },
  { key: 'sleep', label: 'Lights out' },
  { key: 'workStart', label: 'Work starts' },
  { key: 'workEnd', label: 'Work ends' },
];
/**
 * The ideal day asks only wake-up and lights out (2026-11-29, the fixer's review): they are all the weekly ramp moves, and the routine keeps
 * the person's own work hours, so the ideal's work times are sent empty ("the same as now", `parseIdealDay`) rather than asked for nothing.
 */
const IDEAL_FIELDS = FIELDS.filter((f) => f.key === 'wake' || f.key === 'sleep');
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * The last day and the ideal day in one card (2026-11-29, the founder: "its better to ask last day vs ideal day so a person can move towards
 * it"): the last day's wake-up, lights out and work, and its gym time and last hour, both optional, which the routine's notes read; the
 * ideal day's wake-up and lights out. The ideal day starts as a copy of the last day and follows it until the person changes an ideal time;
 * under it, the one check's words (`idealDayProblem`) or what the routine will move toward.
 */
export function DaysForm({ initial, onSend }: DaysFormProps) {
  const [last, setLast] = useState<RealDay>(() => ({ ...DEFAULT_REAL_DAY, ...(initial?.last ?? {}) }));
  const [ideal, setIdeal] = useState<IdealDay>(() => (initial?.ideal ? { ...initial.ideal } : idealFrom({ ...DEFAULT_REAL_DAY, ...(initial?.last ?? {}) })));
  // The ideal times the person set themselves; the others follow the last day as it is typed.
  const [own, setOwn] = useState<TimeKey[]>(() => (initial?.ideal ? FIELDS.map((f) => f.key) : []));
  const ids = useId();
  const setLastTime = (k: TimeKey, v: string) => {
    setLast((d) => ({ ...d, [k]: v }));
    if (!own.includes(k)) setIdeal((d) => ({ ...d, [k]: v }));
  };
  const setIdealTime = (k: TimeKey, v: string) => {
    setOwn((o) => (o.includes(k) ? o : [...o, k]));
    setIdeal((d) => ({ ...d, [k]: v }));
  };
  const lastProblem = CLOCK.test(last.wake) && CLOCK.test(last.sleep) ? null : 'Give the wake-up and lights out of your last day.';
  const problem = idealDayProblem(ideal);
  const moves = problem || lastProblem ? [] : idealMoves(last, ideal);
  const send = () => {
    const kept = parseIdealDay({ wake: ideal.wake, sleep: ideal.sleep, workStart: '', workEnd: '' });
    if (!kept || lastProblem) return;
    onSend({ last: { ...last }, ideal: kept }, daysSaid(last, kept, clockOf));
  };
  const times = (day: 'last' | 'ideal') => (
    <div className={`mt-sm grid grid-cols-2 gap-xs ${day === 'last' ? 'md:grid-cols-4' : ''}`}>
      {(day === 'last' ? FIELDS : IDEAL_FIELDS).map((f) => {
        // The last day's wake-up and lights out are the ones its check is about, so they carry its words and say when they are wrong.
        const checked = day === 'ideal' || f.key === 'wake' || f.key === 'sleep';
        return (
          <label key={f.key} className="block">
            <span className="block text-subhead font-semibold">
              {f.label}
              <span className="sr-only">{day === 'last' ? ', last day' : ', ideal day'}</span>
            </span>
            <input
              type="time"
              value={day === 'last' ? last[f.key] : ideal[f.key]}
              onChange={(e) => (day === 'last' ? setLastTime(f.key, e.target.value) : setIdealTime(f.key, e.target.value))}
              aria-describedby={checked ? `${ids}-${day === 'ideal' ? 'check' : 'last-check'}` : undefined}
              aria-invalid={day === 'last' && checked && lastProblem && !CLOCK.test(last[f.key]) ? true : undefined}
              className={FIELD}
            />
          </label>
        );
      })}
    </div>
  );
  return (
    <div>
      {/* Labelled groups, not regions, and their titles one level under the chat's own heading. */}
      <div role="group" aria-labelledby={`${ids}-last`} className="rounded-tile bg-card p-sm shadow-toy-soft">
        <h2 id={`${ids}-last`} className="m-0 text-headline">
          Your last day
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">How your last usual day really went.</p>
        {times('last')}
        {/* Both optional: the routine's notes name the gym time and the last hour before sleep. */}
        <div className="mt-xs grid gap-xs md:grid-cols-2">
          <label className="block">
            <span className="block text-subhead font-semibold">Gym or movement, if any</span>
            <input type="time" value={last.gym ?? ''} onChange={(e) => setLast((d) => ({ ...d, gym: e.target.value }))} className={FIELD} />
          </label>
          <label className="block">
            <span className="block text-subhead font-semibold">The last hour before sleep is usually</span>
            <input value={last.evening ?? ''} onChange={(e) => setLast((d) => ({ ...d, evening: e.target.value }))} maxLength={200} placeholder="Scrolling, a show, work mail" className={FIELD} />
          </label>
        </div>
        {/* Always in the page, so a screen reader hears the words when they come, and the two times point at them. */}
        <p id={`${ids}-last-check`} className={lastProblem ? 'mt-xs m-0 text-subhead' : 'sr-only'} role="status">
          {lastProblem ?? ''}
        </p>
      </div>
      <div role="group" aria-labelledby={`${ids}-ideal`} className="mt-sm rounded-tile bg-card p-sm shadow-toy-soft">
        <h2 id={`${ids}-ideal`} className="m-0 text-headline">
          Your ideal day
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">The day you would like.</p>
        {times('ideal')}
        <div id={`${ids}-check`} role="status" className="mt-xs">
          {problem ? (
            <p className="m-0 text-subhead">{problem}</p>
          ) : (
            moves.map((m) => (
              <p key={m} className="m-0 text-subhead text-ink-soft">
                {m}
              </p>
            ))
          )}
        </div>
      </div>
      {/* Held just above the chat's typing box on a phone while the two days run past the window (the walk, 2026-11-29: it sat 474px below
          the window at 360); it waits in its place while a time is missing or the ideal day does not fit. */}
      <StickyAction label="Send your two days">
        <ChatActions full next="That is my day" ready={!problem && !lastProblem} onNext={send} />
      </StickyAction>
    </div>
  );
}
