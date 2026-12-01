import { RELATIONSHIP_BY_KEY, type MeResponse, type RelationshipKey } from '@kreators/shared';
import { BAND_STATE_WORDS, bandBaseLine, bandLaterLine, bandPlanLine, PILOT_LINE, planFromBand, type BandBrief } from '@kreators/shared/band';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { bandApi, BAND_KEY } from '../../lib/bandApi';
import { keys, useMe } from '../../lib/queries';
import { ErrorLine } from '../ErrorLine';
import { TapTwice } from '../TapTwice';

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;

/**
 * The life map's band card (2026-12-01, round 12, workflow B): the band being worked on and the plan it gives, every state in words, never
 * colour alone, and never the marker's name (that comes with workflow C through a Worker route).
 */
export function BandSummary({ band }: { band: RelationshipKey }) {
  const plan = planFromBand(band);
  const later = bandLaterLine(plan);
  const base = bandBaseLine(plan);
  return (
    // The life map's Where you are now and How you have moved are not drawn for a band user (2026-12-01, fix-b2), so the links into them (an area
    // app's Life map, Reviews' life plan, a move-up note) land on this card instead of the top of Pillars.
    <div data-pillar={band} data-land="life-map-now-heading life-map-moved" className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
      <h3 className="m-0 text-title3">Your band</h3>
      <p className="mt-xs m-0 text-subhead">{bandPlanLine(plan)}</p>
      <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0 text-subhead">
        <li>
          <span className="font-semibold">{BAND_STATE_WORDS.now}:</span> {nameOf(plan.band)}.
          {plan.alongside && (
            <>
              {' '}
              <span className="inline-block">
                <span className="font-semibold">{BAND_STATE_WORDS.alongside}:</span> {nameOf(plan.alongside)}.
              </span>
            </>
          )}
        </li>
        {later && <li className="text-ink-soft">{later}</li>}
        {base && <li className="text-ink-soft">{base}</li>}
      </ul>
    </div>
  );
}

/**
 * The pilot line (2026-12-01, round 12): for someone who said yes to the band finder's pilot, what the team sees and a way out, a second tap
 * ("Tap again to leave the pilot"). Leaving takes them off the pilot list on the server; their checks and their band stay theirs. Drawn on
 * the life map, under the band reveal, and on the band finder's intro and picks (fix-b2, 2026-12-01), so it can be reached before any life
 * map or reveal exists. The cached account takes the brief the server answers at once, so a screen that keys on it (/session's route) moves
 * on in the same render; `onLeft` then hears that brief.
 */
export function PilotLine({ className = '', onLeft }: { className?: string; onLeft?: (brief: BandBrief) => void }) {
  const me = useMe();
  const qc = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  if (me.data?.user.band?.pilot !== 'yes') return null;
  const leave = () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    bandApi
      .pilot(false)
      .then(async (brief) => {
        qc.setQueryData<MeResponse>(keys.me, (m) => (m ? { ...m, user: { ...m.user, band: brief } } : m));
        onLeft?.(brief);
        await qc.invalidateQueries({ queryKey: keys.me });
        void qc.invalidateQueries({ queryKey: BAND_KEY });
      })
      .catch((e) => setError(e))
      .finally(() => setBusy(false));
  };
  return (
    <div className={className}>
      <p className="m-0 text-caption text-ink-soft">{PILOT_LINE}</p>
      <div className="mt-xs">
        <TapTwice rest="Leave the pilot" ask="Tap again to leave the pilot" size="sm" disabled={busy} onYes={leave} />
      </div>
      <ErrorLine e={error} className="mt-xs" />
    </div>
  );
}
