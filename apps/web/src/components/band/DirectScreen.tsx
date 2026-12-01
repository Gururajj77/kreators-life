import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { BAND_KEYS } from '@kreators/shared/band';
import { useId } from 'react';
import { fillVar } from '../../lib/relFill';
import { tileClass } from './PairsScreen';

/**
 * A direct question (2026-12-01, round 12 C; the founder: "why cant it have questions that directly answer how or where a person operates
 * most of the time and where they feel stuck?"): the seven bands as one radio list, Faith at the top and Servitude at the base, each with its
 * colour dot, its name and its one plain line from the Worker. Asked after every indirect pick, so it never steers them; the one place before
 * the reveal that names the bands. A pick only selects; the card's Next moves on.
 */
export function DirectScreen({ stem, value, lineOf, onPick }: { stem: string; value: RelationshipKey | null; lineOf: (band: RelationshipKey) => string; onPick: (band: RelationshipKey) => void }) {
  const ids = useId();
  return (
    <div>
      <p id={`${ids}-stem`} className="m-0 text-title3">
        {stem}
      </p>
      <div role="radiogroup" aria-labelledby={`${ids}-stem`} className="mt-sm flex flex-col gap-xs">
        {[...BAND_KEYS].reverse().map((k) => {
          const r = RELATIONSHIP_BY_KEY[k];
          const on = value === k;
          return (
            <label key={k} className={`${tileClass(on)} gap-sm`}>
              <input type="radio" name={`${ids}-band`} value={k} checked={on} onChange={() => onPick(k)} className="sr-only" />
              <span aria-hidden="true" className="size-[12px] shrink-0 rounded-pill" style={{ background: fillVar(r) }} />
              <span className="min-w-0">
                <span className="block text-headline">{r.name}</span>
                <span className={`block text-subhead ${on ? 'text-on-ink' : 'text-ink-soft'}`}>{lineOf(k)}</span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
