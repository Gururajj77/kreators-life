import type { RelationshipKey } from '@kreators/shared';
import { circleWords, quarterWords, type CircleQuarter, type CircleView, type QuarterKey } from '@kreators/shared/bandPath';

/** Why a quarter is off, in words (a quarter whose app is off is left out of the circle, plan-final section 6). */
const OFF_WORDS: Readonly<Partial<Record<QuarterKey, string>>> = { notice: 'Off while Journal is hidden', practise: 'Off while you have no routine' };
const offWords = (k: QuarterKey) => OFF_WORDS[k] ?? 'Off for now';

const SIZE = 120;
const C = SIZE / 2;
const R = 46;
const STROKE = 12;
/** Each quarter keeps a small gap from the next, so the four read as four. */
const GAP = 8;
const SPAN = 90 - GAP;

/** A point on the circle, angles in degrees clockwise from the top. */
function at(deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [C + R * Math.cos(rad), C + R * Math.sin(rad)];
}
/** An arc from one angle to another, clockwise. */
function arc(from: number, to: number): string {
  const [x1, y1] = at(from);
  const [x2, y2] = at(to);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** One quarter's count in words: "3 of 7", or why it is off. */
export const quarterCount = (q: CircleQuarter) => (q.off ? offWords(q.key) : `${q.done} of ${q.of}`);

/**
 * The band's circle (2026-12-01, round 12, workflow C; plan-final section 6): four quarters, See it, Notice it, Practise it and Live it, each
 * filling as its things are done, never going down (the server keeps the best counts). A quarter that is off is drawn dashed and named so.
 * One picture with every quarter in its name, and the same in words beside it, so nothing is said by colour alone. Static: nothing moves.
 */
export function BandCircle({ band, circle, className = '' }: { band: RelationshipKey; circle: CircleView; className?: string }) {
  const label = `Your circle. ${circle.quarters.map((q) => `${quarterWords(q.key, band).name}: ${quarterCount(q)}`).join('. ')}. ${circleWords(circle.share)}`;
  return (
    <div data-pillar={band} className={`band-circle flex items-center gap-md ${className}`}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} className="shrink-0">
        {circle.quarters.map((q, i) => {
          const start = i * 90 + GAP / 2;
          const end = start + SPAN;
          const share = q.off || q.of <= 0 ? 0 : Math.max(0, Math.min(1, q.done / q.of));
          return (
            <g key={q.key}>
              <path d={arc(start, end)} fill="none" stroke={q.off ? 'var(--color-ink-mute)' : 'var(--color-line)'} strokeWidth={q.off ? 2 : STROKE} strokeDasharray={q.off ? '4 4' : undefined} strokeLinecap="round" />
              {share > 0 && <path d={arc(start, start + Math.max(2, SPAN * share))} fill="none" stroke={`var(--deep-${band})`} strokeWidth={STROKE} strokeLinecap="round" />}
            </g>
          );
        })}
      </svg>
      <ul className="m-0 flex min-w-0 flex-1 list-none flex-col gap-xs p-0 text-subhead">
        {circle.quarters.map((q) => {
          const w = quarterWords(q.key, band);
          return (
            <li key={q.key} className="min-w-0">
              <span className="font-semibold">{w.name}:</span> <span className={q.off ? 'text-ink-soft' : ''}>{quarterCount(q)}</span>
              <span className="hidden text-footnote text-ink-soft sm:block">{w.how}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
