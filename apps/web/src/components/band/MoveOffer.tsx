import { RELATIONSHIP_BY_KEY } from '@kreators/shared';
import { MOVE_STAY, MOVE_YES, moveDoneLines } from '@kreators/shared/bandPath';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../../lib/api';
import { BAND_PATH_KEY, bandPathApi, type BandPathView } from '../../lib/bandPathApi';
import { keys, useRefreshAll } from '../../lib/queries';
import { sayStatus } from '../../lib/sayStatus';
import { Button } from '../Button';
import { useCelebrate } from '../Celebration';
import { ErrorLine } from '../ErrorLine';

const CHANGED = 'Changed somewhere else. Reloaded.';

/**
 * Moving on (2026-12-01, round 12, workflow C; plan-final section 6): once the band's light side held at two checks in a row, three weeks or
 * more apart, Pillars offers the next band: "Family looks steady now. Move on to Love?", what is still open in the circle (it never blocks),
 * "Yes, move me on" and "Stay here a while". Yes moves the stage on the server, celebrates and says the new plan; Stay hides the offer until
 * a newer check. Nothing moves without the yes.
 */
export function MoveOffer({ path, onMoved, className = 'mt-md' }: { path: BandPathView; onMoved: (line: string) => void; className?: string }) {
  const offer = path.offer;
  const qc = useQueryClient();
  const celebrate = useCelebrate();
  const refresh = useRefreshAll({ plan: true });
  const [busy, setBusy] = useState<'yes' | 'stay' | null>(null);
  const [error, setError] = useState<unknown>(null);
  if (!offer || !path.offerLine) return null;
  const reload = () => qc.invalidateQueries({ queryKey: [BAND_PATH_KEY] });
  const failed = (e: unknown) => {
    if (e instanceof ApiError && e.status === 409) {
      setError(null);
      sayStatus(CHANGED);
      onMoved(CHANGED);
      void reload();
      return;
    }
    setError(e);
  };
  const yes = () => {
    if (busy) return;
    setBusy('yes');
    setError(null);
    bandPathApi
      .move({ stageId: offer.stageId, checkId: offer.checkId })
      .then(async (r) => {
        const words = moveDoneLines(r.from, r.to);
        celebrate({ title: words.title, color: RELATIONSHIP_BY_KEY[r.to].color });
        onMoved(words.body);
        sayStatus(words.body);
        await refresh();
        await Promise.all([reload(), qc.invalidateQueries({ queryKey: keys.me })]);
      })
      .catch(failed)
      .finally(() => setBusy(null));
  };
  const stay = () => {
    if (busy) return;
    setBusy('stay');
    setError(null);
    bandPathApi
      .stay(offer.stageId, offer.checkId)
      .then(async () => {
        sayStatus('Staying here a while. The offer comes back after a newer check.');
        await reload();
      })
      .catch(failed)
      .finally(() => setBusy(null));
  };
  return (
    <section data-pillar={offer.to} aria-labelledby="move-offer-heading" className={`rounded-card bg-card p-md shadow-toy-soft ${className}`}>
      <h2 id="move-offer-heading" className="m-0 text-card-title">
        {path.offerLine}
      </h2>
      {path.leftLine && <p className="mt-xs m-0 text-card-note text-ink-soft">{path.leftLine}</p>}
      <div className="fill-row-all mt-md flex flex-wrap gap-xs">
        <Button onClick={yes} disabled={busy !== null}>
          {busy === 'yes' ? 'Moving on' : MOVE_YES}
        </Button>
        <Button variant="outline" onClick={stay} disabled={busy !== null}>
          {MOVE_STAY}
        </Button>
      </div>
      <ErrorLine e={error} className="mt-xs" />
    </section>
  );
}
