import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { BAND_COLOUR, BAND_KEYS } from '@kreators/shared/band';
import { fillVar, ON_FILL } from '../../lib/relFill';

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const colourOf = (k: RelationshipKey) => BAND_COLOUR[k];
const listOf = (xs: readonly string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The seven bands as a small picture (2026-12-01, round 12; plan-final 3b: "your seven bands as a small picture, the lead lit, no numbers"):
 * seven stacked bars, Servitude at the base, each with its name. The finding is filled in its colour with "Your picks" beside it; the
 * alternative is edged in its colour with "Close behind" (or "Also offered" when the two are not within a point). Every state is in words,
 * never colour alone. No number, no level, no line across it and nothing of the scale: one picture an image to a screen reader, with its
 * words in its label.
 */
export function BandPicture({ finding, alternative, closeBehind }: { finding: RelationshipKey; alternative: RelationshipKey | null; closeBehind: boolean }) {
  const altWord = closeBehind ? 'Close behind' : 'Also offered';
  const label = `The seven bands from ${listOf(BAND_KEYS.map(nameOf))}, Servitude at the base. Your picks point to ${colourOf(finding)}, ${nameOf(finding)}.${alternative ? ` ${altWord}: ${colourOf(alternative)}, ${nameOf(alternative)}.` : ''}`;
  // Servitude at the base: drawn top down from Faith.
  const topDown = [...BAND_KEYS].reverse();
  return (
    <div role="img" aria-label={label} className="flex flex-col gap-[4px]">
      {topDown.map((k) => {
        const r = RELATIONSHIP_BY_KEY[k];
        const lit = k === finding;
        const alt = k === alternative;
        return (
          <div
            key={k}
            className={`flex min-h-[28px] items-center justify-between gap-sm rounded-pill px-sm text-footnote ${lit ? 'font-semibold' : ''}`}
            style={lit ? { background: fillVar(r), color: ON_FILL } : alt ? { boxShadow: `inset 0 0 0 2px ${fillVar(r)}`, background: 'var(--card)' } : { background: 'var(--fill-2)' }}
          >
            <span className="flex min-w-0 items-center gap-xs">
              {!lit && <span className="size-[8px] shrink-0 rounded-pill" style={{ background: fillVar(r) }} />}
              <span className="truncate">{r.name}</span>
            </span>
            {lit && <span className="shrink-0">Your picks</span>}
            {alt && !lit && <span className="shrink-0 text-ink-soft">{altWord}</span>}
          </div>
        );
      })}
    </div>
  );
}
