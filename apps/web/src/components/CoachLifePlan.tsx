import { LIFE_AREAS, levelByValue, RELATIONSHIP_BY_KEY, type CoachLifePlan as Plan, type RelationshipKey } from '@kreators/shared';
import { rankWord } from '@kreators/shared/lifePlan';
import { nowLine } from '@kreators/shared/lifePlanMap';
import { levelLineFor } from '@kreators/shared/levelLines';
import { longDate } from '../lib/date';
import { Avatar } from './Avatar';
import { MovesShown } from './LifePlanMap';
import { StatusTag } from './StatusTag';
import { MARKER_SIDE_WORDS, type MarkerSide } from '@kreators/shared/bandPath';

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/**
 * A band student's band, as their coach reads it (2026-12-01, round 12, workflow C; the lead's call): "Their band: Family, with Yourself
 * alongside. Inside it: turning." Only the band and the side inside it, never the marker's own name, the circle, a pick or a reflection.
 */
export function bandForCoach(b: { band: RelationshipKey; side: MarkerSide | null }): string {
  const name = RELATIONSHIP_BY_KEY[b.band].name;
  const head = b.band === 'self' ? `Their band: ${name}.` : `Their band: ${name}, with Yourself alongside.`;
  return b.side ? `${head} Inside it: ${MARKER_SIDE_WORDS[b.side]}.` : head;
}

/**
 * A student's life plan as their coach reads it (2026-11-30, the founder's yes: behind the student's Life map answers switch for that coach).
 * What needs work with its next step up, the five areas as ranked from what the student said and placed, and how they have moved between
 * checks (the life map's own list, `MovesShown`). Read only: none of it links into the student's pages, and no way through a pyramid is
 * shown, since the pyramids are the Pillars part's.
 */
export function CoachLifePlan({ plan }: { plan: Plan }) {
  const since = plan.lastCheck ? longDate(plan.lastCheck) : null;
  // Their newest check places nothing on the map (2026-12-01, round 12 fix-b2): the empty lists mean no map, so none of the map's claims is made.
  const mapless = Boolean(plan.mapless);
  return (
    <>
      <h3 className="mt-md m-0 text-headline">Where they are now</h3>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{since ? `From their newest check, on ${since}.` : 'From their newest check.'}</p>
      {plan.band ? (
        <p data-pillar={plan.band.band} className="mt-sm m-0 rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
          {bandForCoach(plan.band)}
        </p>
      ) : mapless ? (
        <p className="mt-sm m-0 text-subhead text-ink-soft">Their newest check doesn’t place them on the map, so nothing shows here for now.</p>
      ) : plan.needsWork.length === 0 ? (
        <p className="mt-sm m-0 text-subhead text-ink-soft">Nothing on their map drops below Courage.</p>
      ) : (
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {plan.needsWork.map((n) => {
            const up = n.next === null ? null : levelByValue(n.next);
            return (
              <li key={n.relationship} data-pillar={n.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
                <div className="flex items-start gap-sm">
                  <Avatar relationship={n.relationship} size={36} decorative still />
                  <span className="min-w-0 flex-1">
                    <span className="block text-card-title">{RELATIONSHIP_BY_KEY[n.relationship].name}</span>
                    <span className="block text-card-note text-ink-soft">{nowLine(n)}</span>
                  </span>
                </div>
                {up && (
                  <p className="mt-xs m-0 rounded-tile bg-paper p-sm text-subhead">
                    <span className="font-semibold">Next step up: {up.name}.</span> <span className="text-ink-soft">“{levelLineFor(n.relationship, up.value) ?? up.sounds}”</span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <h3 className="mt-md m-0 text-headline">Their five areas</h3>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{mapless ? 'In the order their plan holds now, never from what they logged.' : 'Ranked from what they said and placed, never from what they logged.'}</p>
      {plan.tied ? (
        <p className="mt-sm m-0 text-subhead text-ink-soft">Nothing they said or placed ranks one area above another yet.</p>
      ) : (
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {plan.areas.map((r) => {
            const area = LIFE_AREAS[r.area];
            return (
              <li key={r.area} data-pillar={area.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
                <span className="flex items-start justify-between gap-xs">
                  <span className="min-w-0 text-headline">{area.name}</span>
                  <StatusTag tone="calm">{cap(rankWord(r.rank))} to work on</StatusTag>
                </span>
                {r.lead && <span className="block text-card-note text-ink-soft">{r.lead}</span>}
              </li>
            );
          })}
        </ul>
      )}

      <h3 className="mt-md m-0 text-headline">How they have moved</h3>
      <p className="mt-xs m-0 text-subhead text-ink-soft">
        {mapless ? 'No moves to show since their newest check.' : plan.checks <= 1 ? 'Moves show once they do their next monthly check.' : `${plan.checks} checks so far.`}
        {plan.nextCheck ? ` Next check on ${longDate(plan.nextCheck)}.` : ''}
      </p>
      {plan.checks > 1 && !mapless && (
        <div className="mt-sm">
          <MovesShown moves={plan.moves.map((m) => ({ checkId: m.at, at: m.at, event: m.event }))} empty="Nothing moved between their checks yet." />
        </div>
      )}
      {plan.more && <p className="mt-xs m-0 text-caption text-ink-soft">Showing their last twelve checks.</p>}
    </>
  );
}
