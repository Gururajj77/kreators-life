import { affirmationFor, BREATHING, MANTRAS, OWN_MANTRA_MAX, type Practices, type RelationshipKey } from '@kreators/shared';
import { useRef, useState } from 'react';
import { ApiError } from '../../lib/api';
import { FIELD } from '../../lib/ui';
import { Button } from '../Button';
import { chip } from '../Chat';
import { ErrorLine } from '../ErrorLine';

const card = (on: boolean) => `toy toy-flat h-full w-full rounded-tile border-2 p-sm text-left ${on ? 'border-ink bg-card' : 'border-line bg-card'}`;

/**
 * The morning practices (a mantra, a way to breathe, a line and a page to read), changed on the life map under Your routine (2026-11-30, the
 * short strategy session: they left the session for "Change my practices"). The session saves the defaults (no mantra yet, box breathing,
 * a line made from the focus); this form saves through PUT /session/practices, whose answer the life map keeps.
 *
 * Each save sends the practices this form last read (`from`): a tab opened before another tab saved answers 409 `changed`, and the form then
 * reads the practices kept now (`onReload`), shows them and says so, never writing over the other tab's save (the verify pass, 2026-11-30).
 */
export function PracticesForm({
  initial,
  focus,
  onSave,
  onReload,
}: {
  initial: Practices;
  focus: readonly RelationshipKey[];
  /** Saves `p` guarded on `from`, and answers the practices as kept now. */
  onSave: (p: Practices, from: Practices) => Promise<Practices | null>;
  /** The practices as kept now, read again after a 409. */
  onReload: () => Promise<Practices | null>;
}) {
  const shown = (x: Practices): Practices => ({ ...x, ownMantra: x.ownMantra ?? '', affirmation: x.affirmation || affirmationFor([...focus]) });
  const [p, setP] = useState<Practices>(() => shown(initial));
  // What this form last read or saved: the guard every save sends.
  const read = useRef<Practices>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [said, setSaid] = useState('');
  const own = p.mantra === 'own';
  const option = (m: (typeof MANTRAS)[number]) => (
    <button type="button" aria-pressed={p.mantra === m.key} onClick={() => setP({ ...p, mantra: m.key })} className={card(p.mantra === m.key)}>
      <span className="block text-card-title">{m.name}</span>
      <span className="block text-card-note text-ink-soft">{m.blurb}</span>
    </button>
  );
  const save = async () => {
    setBusy(true);
    setError(null);
    setSaid('');
    try {
      const kept = await onSave({ ...p, ownMantra: own ? (p.ownMantra ?? '').trim() : '', affirmation: p.affirmation.trim(), reading: p.reading.trim() }, read.current);
      if (kept) read.current = kept;
      // Daily's routine card shows the line, at once; its morning steps stay the same words (the verify pass, 2026-11-30).
      setSaid('Saved. Your line shows on Daily’s routine card.');
    } catch (e) {
      // Another tab saved first: show what is kept now, never this tab's older copy.
      const now = e instanceof ApiError && e.status === 409 ? await onReload().catch(() => null) : null;
      if (now) {
        read.current = now;
        setP(shown(now));
        setSaid('Changed somewhere else. Reloaded.');
      } else setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <p className="m-0 text-subhead font-semibold">Mantra, five to ten minutes</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {MANTRAS.filter((m) => m.key !== 'own' && m.key !== 'none').map((m) => (
          <li key={m.key}>{option(m)}</li>
        ))}
        {/* Your own words on the left, none yet on the right. */}
        <li className="grid grid-cols-2 gap-xs">
          {MANTRAS.filter((m) => m.key === 'own' || m.key === 'none').map((m) => (
            <span key={m.key}>{option(m)}</span>
          ))}
        </li>
      </ul>
      {own && (
        <label className="mt-xs block">
          <span className="block text-subhead font-semibold">Your mantra</span>
          <input value={p.ownMantra ?? ''} onChange={(e) => setP({ ...p, ownMantra: e.target.value })} maxLength={OWN_MANTRA_MAX} placeholder="The words you want to repeat" className={FIELD} />
        </label>
      )}
      <p className="mt-md m-0 text-subhead font-semibold">Breathing, three rounds</p>
      <div className="mt-xs fill-row-all flex flex-wrap gap-xs">
        {BREATHING.map((b) => (
          <button key={b.key} type="button" aria-pressed={p.breathing === b.key} className={chip(p.breathing === b.key)} onClick={() => setP({ ...p, breathing: b.key })}>
            {b.name}
          </button>
        ))}
      </div>
      <p className="mt-xs m-0 text-caption text-ink-soft">{BREATHING.find((b) => b.key === p.breathing)?.blurb}</p>
      <label className="mt-md block">
        <span className="block text-subhead font-semibold">Your line, on waking and before sleep</span>
        <textarea value={p.affirmation} onChange={(e) => setP({ ...p, affirmation: e.target.value })} rows={2} maxLength={240} className={FIELD} />
      </label>
      <label className="mt-xs block">
        <span className="block text-subhead font-semibold">One page a morning, from</span>
        <input value={p.reading} onChange={(e) => setP({ ...p, reading: e.target.value })} maxLength={120} placeholder="A book, a scripture, a long essay" className={FIELD} />
      </label>
      <ErrorLine e={error} className="mt-xs" />
      <div className="mt-sm flex flex-wrap items-center justify-end gap-sm">
        <p role="status" className="m-0 min-w-0 flex-[1_1_12rem] text-subhead text-ink-soft">
          {said}
        </p>
        <Button variant="outline" disabled={busy || (own && !p.ownMantra?.trim())} onClick={() => void save()}>
          {busy ? 'Saving' : 'Save my practices'}
        </Button>
      </div>
    </div>
  );
}
