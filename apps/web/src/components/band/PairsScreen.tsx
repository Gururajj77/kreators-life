import type { RelationshipKey } from '@kreators/shared';
import type { PairNumber } from '@kreators/shared/band';
import { useId } from 'react';

/** A tall tile for a whole line, a real radio inside (Discover's this or that, re-drawn here in plain ink so no band colour shows). */
export const tileClass = (on: boolean) =>
  `toy relative flex min-h-[64px] cursor-pointer items-center rounded-tile border-2 p-sm text-left text-callout has-[input:focus-visible]:outline-[3px] has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[color:var(--focus-ring,var(--deep-self))] ${on ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card text-ink'}`;

export interface PairShown {
  n: PairNumber;
  a: RelationshipKey;
  b: RelationshipKey;
  aText: string;
  bText: string;
}

/**
 * This or that (2026-12-01, round 12 C; the founder: "mix and match more types of questions", Discover's love languages the model): the three
 * pairs between the bands leading after the sets and the words, on one screen, each two lines in a real radio group of its own under the one
 * question. A pick only selects (an arrow key only moves it); the card's Next moves on. Plain ink: nothing hints at a band before the reveal.
 */
export function PairsScreen({ stem, pairs, picks, onPick }: { stem: string; pairs: readonly PairShown[]; picks: Partial<Record<PairNumber, RelationshipKey>>; onPick: (n: PairNumber, band: RelationshipKey) => void }) {
  const ids = useId();
  return (
    <div className="flex flex-col gap-sm">
      <p id={`${ids}-stem`} className="m-0 text-title3">
        {stem}
      </p>
      {pairs.map((p) => (
        <div key={p.n} role="radiogroup" aria-labelledby={`${ids}-stem`} className="flex flex-col gap-xs rounded-tile bg-card p-xs shadow-toy-soft">
          {(
            [
              [p.a, p.aText],
              [p.b, p.bText],
            ] as const
          ).map(([band, text]) => (
            <label key={band} className={tileClass(picks[p.n] === band)}>
              <input type="radio" name={`${ids}-pair-${p.n}`} value={band} checked={picks[p.n] === band} onChange={() => onPick(p.n, band)} className="sr-only" />
              <span>{text}</span>
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}
