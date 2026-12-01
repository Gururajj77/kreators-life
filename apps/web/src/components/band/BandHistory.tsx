import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { bandIndex } from '@kreators/shared/band';
import { MARKER_SIDE_WORDS, type MarkerSide } from '@kreators/shared/bandPath';
import { longDate } from '../../lib/date';
import type { BandPathView } from '../../lib/bandPathApi';

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
/** A side after "from" or "to": "the shadow side", "turning", "the light side". */
const sideAfter = (s: MarkerSide) => MARKER_SIDE_WORDS[s].replace(/^on /, '');
const LOVE: RelationshipKey = 'lover_partner';

/** The move between an older check and a newer one, in words, or null when nothing moved. Exported for Reviews' path, which words moves alike. */
export function bandMoveWords(older: { confirmed: RelationshipKey | null; side: MarkerSide | null }, newer: { confirmed: RelationshipKey | null; side: MarkerSide | null }): string | null {
  if (!older.confirmed || !newer.confirmed) return null;
  if (older.confirmed !== newer.confirmed) {
    // Up the bands, or after Faith the loop back to Love, is moving on; anything else is a switch the person said yes to.
    const up = bandIndex(newer.confirmed) > bandIndex(older.confirmed) || (older.confirmed === 'divine' && newer.confirmed === LOVE);
    return up ? `Moved on from ${nameOf(older.confirmed)} to ${nameOf(newer.confirmed)}.` : `Switched from ${nameOf(older.confirmed)} to ${nameOf(newer.confirmed)}.`;
  }
  if (older.side && newer.side && older.side !== newer.side) return `${nameOf(newer.confirmed)}: from ${sideAfter(older.side)} to ${sideAfter(newer.side)}.`;
  return null;
}

/**
 * How you’ve moved, on Your plan for a band user (2026-12-01, round 12, workflow C): each band check, newest first, with its day, its band
 * and where the person sat inside it (the side in the app's words; the marker's own name only to its owner, from the path), and between two
 * checks what moved, in words. Checks of the earlier way are one line: no move is ever counted across the two ways.
 */
export function BandHistory({ path }: { path: BandPathView }) {
  const rows = path.history.filter((h) => h.confirmed);
  const earlier = path.earlier;
  return (
    <div className="mt-md">
      <h4 className="m-0 text-headline">How you’ve moved</h4>
      {rows.length === 0 ? (
        <p className="mt-xs m-0 text-subhead text-ink-soft">Your first check is in. Moves show after your next one.</p>
      ) : (
        <ol className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
          {rows.map((h, i) => {
            const older = rows[i + 1];
            const moved = older ? bandMoveWords(older, h) : null;
            return (
              <li key={h.id} className="rounded-tile bg-paper p-sm text-subhead">
                <span className="block">
                  <span className="font-semibold">{nameOf(h.confirmed!)}</span>
                  {h.markerName ? `, ${h.markerName}` : h.side ? `, ${MARKER_SIDE_WORDS[h.side]}` : ''}
                </span>
                {moved && <span className="block text-ink-soft">{moved}</span>}
                <span className="block whitespace-nowrap text-caption text-ink-soft">
                  {longDate(h.day)}
                  {h.kind === 'monthly' ? ', monthly check' : ', strategy session'}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {earlier.count > 0 && earlier.first && earlier.last && (
        <p className="mt-xs m-0 text-footnote text-ink-soft">{`Your earlier checks, the earlier way: ${earlier.count}, from ${longDate(earlier.first)} to ${longDate(earlier.last)}.`}</p>
      )}
    </div>
  );
}
