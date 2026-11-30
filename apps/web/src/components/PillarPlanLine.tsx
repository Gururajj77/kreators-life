import type { Placement } from '@kreators/shared';
import { floorNow, latestMoveFor, nextStepWords, pillarMoveWords } from '@kreators/shared/lifePlanMap';
import { Link } from 'react-router';
import { lifePlanApi } from '../lib/lifePlanApi';
import { longDate } from '../lib/date';
import { useAuthed } from '../lib/queries';

/**
 * A pillar page's quiet line under its placement (2026-11-29, the life plan's step 3): the next step up from its floor and the newest move
 * between checks for this relationship, in plain words, with a link to how you have moved on the life map. Its own small chunk, so a pillar
 * page loads the plan's rules only while it has a placement; the history is one round trip (GET /session/progress), shared with the life map.
 * The floor is the newest check's (`floorNow`), the same map its last move reads, so the two halves never disagree once a later check exists.
 * Drawn once the history has answered (or failed, then from the placement alone), so the line never grows a sentence under the page.
 * It sits on the pillar's coloured top, so it takes that top's own words colour.
 */
export function PillarPlanLine({ placement }: { placement: Placement }) {
  const q = useAuthed(['session', 'progress'], lifePlanApi.progress);
  if (!q.isSuccess && !q.isError) return null;
  const moved = q.data ? pillarMoveWords(latestMoveFor(q.data, placement.relationship), q.data.checks.length, longDate) : null;
  return (
    <p className="mt-xs m-0 text-footnote">
      {nextStepWords(floorNow(q.data, placement))}
      {moved ? ` ${moved}` : ''}{' '}
      <Link to="/tower#life-map-moved" className="underline underline-offset-4">
        How you have moved
      </Link>
    </p>
  );
}
