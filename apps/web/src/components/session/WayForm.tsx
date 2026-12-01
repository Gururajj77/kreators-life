import { DRIVES, FEAR_OPTIONS, INSECURITY_WEIGHTS, MAX_FEARS, MAX_INSECURITIES, RELATIONSHIPS, weightWord, type Drives, type Fear, type Insecurity, type RelationshipKey } from '@kreators/shared';
import { useRef, useState } from 'react';
import { ApiError } from '../../lib/api';
import { FIELD } from '../../lib/ui';
import { Button } from '../Button';
import { chip } from '../Chat';
import { ErrorLine } from '../ErrorLine';

/**
 * Name what holds you back (2026-11-30, the short strategy session: fears and what weighs left the session for the life map's What gets in
 * the way): the fears that show up when you are about to act, each with the relationship it holds back and how often it decides things, and
 * the insecurities, what you worry other people see, each with how heavy it feels and where it sits. Saved through PUT /session/way.
 *
 * Each save sends both lists as this form last read them (`from`): a tab opened before another tab saved answers 409 `changed`, and the form
 * then shows the lists kept now (`onReload`) and says so, never writing over the other tab's save (the verify pass, 2026-11-30).
 */
type Way = { fears: readonly Fear[]; insecurities: readonly Insecurity[] };
const insRows = (xs: readonly Insecurity[]): Insecurity[] => (xs.length ? [...xs] : [{ text: '', weight: 5, relationship: 'self' }]);
export function WayForm({
  initial,
  onSave,
  onReload,
}: {
  initial: Way;
  /** Saves both lists guarded on `from`, and answers them as kept now. */
  onSave: (v: { fears: Fear[]; insecurities: Insecurity[] }, from: Way) => Promise<Way | null>;
  /** Both lists as kept now, read again after a 409. */
  onReload: () => Promise<Way | null>;
}) {
  const [fears, setFears] = useState<Fear[]>(() => [...initial.fears]);
  const [own, setOwn] = useState('');
  const [ins, setIns] = useState<Insecurity[]>(() => insRows(initial.insecurities));
  // What this form last read or saved: the guard every save sends.
  const read = useRef<Way>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [said, setSaid] = useState('');
  const has = (t: string) => fears.some((f) => f.text === t);
  const toggle = (t: string) => setFears((f) => (has(t) ? f.filter((x) => x.text !== t) : f.length < MAX_FEARS ? [...f, { text: t, relationship: 'self', drives: 'sometimes' }] : f));
  const addOwn = () => {
    const t = own.trim();
    if (t && !has(t) && fears.length < MAX_FEARS) setFears([...fears, { text: t, relationship: 'self', drives: 'sometimes' }]);
    setOwn('');
  };
  const pillarSelect = (value: RelationshipKey, onChange: (k: RelationshipKey) => void, label: string) => (
    <label className="block text-caption text-ink-soft">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as RelationshipKey)} className={FIELD}>
        {RELATIONSHIPS.map((r) => (
          <option key={r.key} value={r.key}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  );
  const kept = ins.filter((i) => i.text.trim());
  const save = async () => {
    setBusy(true);
    setError(null);
    setSaid('');
    try {
      const now = await onSave({ fears, insecurities: kept.map((i) => ({ ...i, text: i.text.trim() })) }, read.current);
      if (now) read.current = now;
      setSaid('Saved.');
    } catch (e) {
      // Another tab saved first: show what is kept now, never this tab's older copy.
      const now = e instanceof ApiError && e.status === 409 ? await onReload().catch(() => null) : null;
      if (now) {
        read.current = now;
        setFears([...now.fears]);
        setIns(insRows(now.insecurities));
        setSaid('Changed somewhere else. Reloaded.');
      } else setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <p className="m-0 text-subhead font-semibold">Fears. What shows up when you are about to act?</p>
      <div className="mt-xs fill-row-all flex flex-wrap gap-xs">
        {FEAR_OPTIONS.map((f) => (
          <button key={f} type="button" aria-pressed={has(f)} className={chip(has(f))} onClick={() => toggle(f)}>
            {f}
          </button>
        ))}
      </div>
      <div className="mt-xs flex gap-xs">
        <input
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          maxLength={120}
          placeholder="Or your own words"
          aria-label="A fear, in your own words"
          className="min-w-0 flex-1 rounded-tile border-2 border-line bg-paper px-sm py-sm text-body"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault();
              addOwn();
            }
          }}
        />
        <Button type="button" variant="outline" onClick={addOwn} disabled={!own.trim()}>
          Add
        </Button>
      </div>
      {fears.length > 0 && (
        <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
          {fears.map((f, i) => (
            <li key={f.text} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <div className="flex items-start justify-between gap-sm">
                <p className="m-0 min-w-0 flex-1 text-subhead">{f.text}</p>
                <button type="button" onClick={() => setFears(fears.filter((_, j) => j !== i))} className="inline-flex min-h-[44px] shrink-0 items-center text-caption font-medium text-ink-soft underline underline-offset-4">
                  Remove<span className="sr-only">{` ${f.text}`}</span>
                </button>
              </div>
              <div className="grid gap-xs md:grid-cols-2">
                {pillarSelect(f.relationship, (k) => setFears(fears.map((x, j) => (j === i ? { ...x, relationship: k } : x))), 'Holds back')}
                <label className="block text-caption text-ink-soft">
                  Drives your choices?
                  <select value={f.drives} onChange={(e) => setFears(fears.map((x, j) => (j === i ? { ...x, drives: e.target.value as Drives } : x)))} className={FIELD}>
                    {DRIVES.map((d) => (
                      <option key={d} value={d}>
                        {d === 'yes' ? 'Yes, often' : d === 'sometimes' ? 'Sometimes' : 'Not really'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-md m-0 text-subhead font-semibold">Insecurities. What do you worry people see?</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {ins.map((it, i) => (
          <li key={i} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <input value={it.text} onChange={(e) => setIns(ins.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} maxLength={120} placeholder="In a few words" aria-label={`Insecurity ${i + 1}, in a few words`} className="w-full rounded-tile border-2 border-line bg-paper px-sm py-sm text-body" />
            {it.text.trim() && (
              <div className="mt-xs grid gap-xs md:grid-cols-2">
                <div className="block text-caption text-ink-soft">
                  How heavy does it feel?
                  <span className="mt-xs fill-row-all flex flex-wrap gap-xs" role="group" aria-label="How heavy it feels">
                    {INSECURITY_WEIGHTS.map((w) => (
                      <button key={w.weight} type="button" aria-pressed={weightWord(it.weight) === w.name} className={chip(weightWord(it.weight) === w.name)} onClick={() => setIns(ins.map((x, j) => (j === i ? { ...x, weight: w.weight } : x)))}>
                        {w.name}
                      </button>
                    ))}
                  </span>
                </div>
                {pillarSelect(it.relationship, (k) => setIns(ins.map((x, j) => (j === i ? { ...x, relationship: k } : x))), 'Sits in')}
              </div>
            )}
          </li>
        ))}
      </ul>
      {ins.length < MAX_INSECURITIES && kept.length === ins.length && (
        <button type="button" onClick={() => setIns([...ins, { text: '', weight: 5, relationship: 'self' }])} className="mt-xs inline-flex min-h-[44px] items-center text-subhead text-ink-soft underline underline-offset-4">
          Add one more
        </button>
      )}
      <ErrorLine e={error} className="mt-xs" />
      <div className="mt-sm flex flex-wrap items-center justify-end gap-sm">
        <p role="status" className="m-0 min-w-0 flex-[1_1_12rem] text-subhead text-ink-soft">
          {said}
        </p>
        <Button variant="outline" disabled={busy} onClick={() => void save()}>
          {busy ? 'Saving' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
