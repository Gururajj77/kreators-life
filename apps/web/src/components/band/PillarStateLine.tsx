import type { RelationshipKey } from '@kreators/shared';
import { planFromBand } from '@kreators/shared/band';
import { bandStateLine } from '@kreators/shared/bandPath';
import { useBandPath } from '../../lib/bandPathApi';

/**
 * A pillar page’s one state line for a band user (2026-12-01, round 12, workflow C; plan-final section 4), in place of the old map’s
 * placement line: "Working on now, Turning", "Your base", "Next, after Family". The band’s own page reads where the person sits inside it
 * (the marker’s name, the Worker’s word) from the path. Every other page says its state from the plan alone, so it reads nothing. A
 * pillar set aside says so.
 */
export function PillarStateLine({ band, relationship, away }: { band: RelationshipKey; relationship: RelationshipKey; away: readonly RelationshipKey[] }) {
  const own = relationship === band;
  const path = useBandPath(own);
  const plan = planFromBand(band);
  const marker = own && path.data?.stage.relationship === band ? path.data.stage.markerName : null;
  const line = relationship !== band && away.includes(relationship) ? 'Set aside for now' : bandStateLine(plan, relationship, marker);
  return <p className="mt-sm m-0 text-subhead font-semibold">{line}</p>;
}
