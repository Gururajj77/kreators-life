import type { RelationshipKey } from '@kreators/shared';
import { planFromBand } from '@kreators/shared/band';
import { bandStateLine } from '@kreators/shared/bandPath';
import { useBandPath } from '../../lib/bandPathApi';

/**
 * A pillar page's one state line for a band user (2026-12-01, round 12, workflow C; plan-final section 4: "Working on now, Turning", "Your
 * base", "Next, after Family"), in place of the old map's placement line. Where the person sits inside the band (the marker's name, the
 * Worker's word) is read from the path on the band's own page only; every other page says its state from the plan alone, so it reads nothing.
 * A set-aside Love, Teachers or Faith says so.
 */
export function PillarStateLine({ band, relationship, away }: { band: RelationshipKey; relationship: RelationshipKey; away: readonly RelationshipKey[] }) {
  const own = relationship === band;
  const path = useBandPath(own);
  const plan = planFromBand(band);
  const marker = own && path.data?.stage.relationship === band ? path.data.stage.markerName : null;
  const line = relationship !== band && away.includes(relationship) ? 'Set aside for now' : bandStateLine(plan, relationship, marker);
  return <p className="mt-sm m-0 text-subhead font-semibold">{line}</p>;
}
