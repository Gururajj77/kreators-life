import type { RelationshipKey } from '@kreators/shared';
import { quarterWords } from '@kreators/shared/bandPath';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { BAND_PATH_KEY, bandPathApi, useBandSee } from '../../lib/bandPathApi';
import { sayStatus } from '../../lib/sayStatus';
import { Button } from '../Button';
import { ErrorLine } from '../ErrorLine';
import { Busy, Skeleton } from '../Skeleton';
import { radioPill } from '../session/radioPill';

/** A pick pill for a whole sentence, left-aligned and free to wrap, as the marker's lines are drawn. */
const linePill = (on: boolean) => radioPill(on).replace('justify-center', 'justify-start text-left').replace('px-xs', 'px-sm py-xs').replace('rounded-pill', 'rounded-tile');

/**
 * See it, on the band's own pillar page (2026-12-01, round 12, workflow C; plan-final section 6): the 7RP card's three shadow lines of the
 * band, and the one most like you. A pick only selects (the founder's ask of 2026-12-01: nothing moves on, or saves, by a pick); "That’s the
 * one" keeps it, and a second pick replaces the first. It counts toward the circle's See it. The words are the Worker's (GET /band/see), in
 * memory only; on Family's page its safety line sits beside the question, on Family's soft colour with its deep edge.
 */
export function SeeItPick({ band, className = 'mt-lg' }: { band: RelationshipKey; className?: string }) {
  const q = useBandSee(true);
  const qc = useQueryClient();
  const ids = useId();
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const title = quarterWords('see', band).name;
  if (q.isPending) {
    return (
      <Busy label="Loading See it" className={className}>
        <Skeleton className="h-[220px] rounded-card" />
      </Busy>
    );
  }
  // A band changed since (a move, a monthly switch) answers another band: nothing is drawn on this page then.
  if (q.isError || !q.data || q.data.band !== band) return null;
  const d = q.data;
  const chosen = pick ?? d.picked;
  const save = () => {
    if (!chosen || busy) return;
    setBusy(true);
    setError(null);
    bandPathApi
      .pickSee(chosen)
      .then(async () => {
        setPick(null);
        sayStatus('Kept. It counts toward See it in your circle.');
        await Promise.all([qc.invalidateQueries({ queryKey: ['band-see'] }), qc.invalidateQueries({ queryKey: [BAND_PATH_KEY] })]);
      })
      .catch((e) => setError(e))
      .finally(() => setBusy(false));
  };
  return (
    <section data-pillar={band} aria-labelledby={`${ids}-heading`} className={`rounded-card bg-card p-md shadow-toy-soft ${className}`}>
      <h2 id={`${ids}-heading`} className="m-0 text-title3">
        {title}
      </h2>
      <p id={`${ids}-stem`} className="mt-xs m-0 text-subhead">
        {d.stem}
      </p>
      {d.familySafety && (
        <p className="mt-xs m-0 rounded-tile border-2 p-sm text-subhead" style={{ background: `var(--soft-${band})`, borderColor: `var(--deep-${band})` }}>
          {d.familySafety}
        </p>
      )}
      <div role="radiogroup" aria-labelledby={`${ids}-stem`} className="mt-sm flex flex-col gap-xs">
        {d.lines.map((l) => (
          <label key={l.key} className={linePill(chosen === l.key)}>
            <input type="radio" name={`${ids}-see`} value={l.key} checked={chosen === l.key} onChange={() => setPick(l.key)} className="sr-only" />
            <span>{l.text}</span>
          </label>
        ))}
      </div>
      <div className="mt-sm flex flex-wrap items-center justify-between gap-sm">
        <p className="m-0 min-w-0 flex-[1_1_14rem] text-footnote text-ink-soft">{d.picked && !pick ? 'Your pick counts toward See it. Pick again any time.' : 'Pick the one most like you.'}</p>
        <Button variant="outline" disabled={busy || !chosen || chosen === d.picked} onClick={save}>
          {busy ? 'Keeping it' : 'That’s the one'}
        </Button>
      </div>
      <ErrorLine e={error} className="mt-xs" />
    </section>
  );
}
