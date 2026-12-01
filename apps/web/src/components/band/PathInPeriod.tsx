import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { MARKER_SIDE_WORDS, type MarkerSide, type ReviewPathMove, type ReviewPathPart } from '@kreators/shared/bandPath';
import { useState } from 'react';
import { longDate } from '../../lib/date';
import { Fold } from '../Fold';
import { Section, SeeAll } from '../Section';

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k]?.name ?? '';
const sideAfter = (s: MarkerSide) => MARKER_SIDE_WORDS[s].replace(/^on /, '');
/** A band and where the person sat inside it: "Family, turning". */
const placeWords = (p: { band: RelationshipKey; side: MarkerSide | null }) => (p.side ? `${nameOf(p.band)}, ${MARKER_SIDE_WORDS[p.side]}` : nameOf(p.band));
/** One move of the period, in words (the app's own, never a marker's name: a saved review keeps only keys and sides). */
function moveWords(m: ReviewPathMove): string {
  if (m.kind === 'moved' && m.to) return `Moved on from ${nameOf(m.band)} to ${nameOf(m.to)}.`;
  if (m.kind === 'switched' && m.to) return `Switched from ${nameOf(m.band)} to ${nameOf(m.to)}.`;
  if (m.from && m.toSide) return `${nameOf(m.band)}: from ${sideAfter(m.from)} to ${sideAfter(m.toSide)}.`;
  if (m.toSide) return `${nameOf(m.band)}: ${MARKER_SIDE_WORDS[m.toSide]}.`;
  return `${nameOf(m.band)}.`;
}
/** How many moves show before "Show more", as the life plan's part lists them. */
const SHOWN = 6;

/**
 * Your path this month, on a monthly or longer review for a band user (2026-12-01, round 12, workflow C; plan-final section 4): the band and
 * the side inside it at the period's start and its end (at your last check while it runs), then each move between band checks, dated. A
 * saved review keeps the part it was saved with, so it never changes later. Owner only.
 */
export function PathInPeriod({ path, when, current }: { path: ReviewPathPart; when: string; current: boolean }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const row = (m: ReviewPathMove, i: number) => (
    <li key={`${m.at}-${i}`} className="rounded-tile bg-card p-sm shadow-toy-soft">
      <span className="block text-subhead">{moveWords(m)}</span>
      <span className="block whitespace-nowrap text-caption text-ink-soft">{longDate(m.at)}</span>
    </li>
  );
  const more = path.moves.slice(SHOWN);
  return (
    <Section id="path-in-period-heading" title={`Your path ${when}`} lede={current ? 'Your band at the start and at your last check, then what moved.' : 'Your band at the start and the end, then what moved.'} action={<SeeAll to="/tower/plan">Your plan</SeeAll>}>
      {(path.start || path.end) && (
        <ul className="m-0 flex list-none flex-col gap-xs rounded-card bg-card p-md shadow-toy-soft" aria-label="Your band, start and end">
          {path.start && <li className="text-subhead">{`At the start: ${placeWords(path.start)}.`}</li>}
          {path.end && <li className="text-subhead">{`${current ? 'At your last check' : 'At the end'}: ${placeWords(path.end)}.`}</li>}
        </ul>
      )}
      {path.moves.length > 0 ? (
        <>
          <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0" aria-label="What moved, newest first">
            {path.moves.slice(0, SHOWN).map(row)}
          </ul>
          {more.length > 0 && (
            <Fold title={moreOpen ? 'Show fewer' : `Show ${more.length} more`} open={moreOpen} onOpenChange={setMoreOpen} closeLabel="Close the earlier moves" className="mt-xs">
              <ul className="m-0 flex list-none flex-col gap-xs p-0">{more.map((m, i) => row(m, i + SHOWN))}</ul>
            </Fold>
          )}
        </>
      ) : (
        <p className="mt-sm m-0 rounded-tile bg-card p-sm text-subhead text-ink-soft shadow-toy-soft">{path.checks === 0 ? (current ? 'No check in this period yet.' : 'No check in this period.') : 'Nothing moved in this period.'}</p>
      )}
      {path.earlier && <p className="mt-xs m-0 text-footnote text-ink-soft">Your earlier checks used the earlier way.</p>}
    </Section>
  );
}
