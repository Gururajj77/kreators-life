import { COURAGE, levelByValue, RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { seriesLevels, seriesWords, type LevelPoint } from '@kreators/shared/lifePlanMap';
import { useEffect, useRef, useState } from 'react';
import { longDate } from '../lib/date';

const H = 132;
const PAD = { t: 10, b: 10, l: 8, r: 12 };
/** Two axis names closer than this would touch, so the less telling one is left out (its level is still on the line, and in the words). */
// 14 (16 before, 2026-11-29): a 12px name centred 14px from the next still clears it, and Friends' Pride beside Courage keeps its name.
const LABEL_GAP = 14;

/** The block's own width in pixels, so the chart draws in real pixels and its words never stretch. */
function useWidth(fallback = 280): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(Math.max(80, Math.round(el.getBoundingClientRect().width) || fallback));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fallback]);
  return [ref, w];
}

/**
 * One relationship's floor (under stress) and core (most days) at each check, as a step chart (2026-11-29, the life plan's step 3): a level
 * holds from one check to the next, so the lines step, never curve between checks. The axis is named by level, drawn to scale on the map's
 * own values, over the span this relationship used (with Courage always in it), and the part under Courage is washed. Most days is a solid
 * line with open dots, under stress a dashed line with filled dots, both in the pillar's deep colour, so the two never rest on colour alone. A
 * check where it was set aside or not placed leaves a gap. Its words for a screen reader say every level and date.
 */
export function LevelSteps({ relationship, points }: { relationship: RelationshipKey; points: readonly LevelPoint[] }) {
  const [ref, w] = useWidth();
  const rel = RELATIONSHIP_BY_KEY[relationship];
  const levels = seriesLevels(points);
  const lo0 = levels[0] ?? COURAGE;
  const hi0 = levels[levels.length - 1] ?? COURAGE;
  const span0 = Math.max(50, hi0 - lo0);
  const lo = lo0 - span0 * 0.08;
  const hi = hi0 + span0 * 0.08;
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const n = points.length;
  const x = (i: number) => PAD.l + (n <= 1 ? 0.5 : i / (n - 1)) * (w - PAD.l - PAD.r);
  // The names on the axis: Courage, then the latest floor and core, then the rest, each kept only where it has room.
  const last = [...points].reverse().find((p) => p.floor !== null);
  const wanted = [COURAGE, last?.floor ?? null, last?.core ?? null, ...levels].filter((v): v is number => v !== null);
  const named: number[] = [];
  for (const v of wanted) if (!named.includes(v) && named.every((u) => Math.abs(y(u) - y(v)) >= LABEL_GAP)) named.push(v);
  const steps = (pick: (p: LevelPoint) => number | null) => {
    let d = '';
    let open = false;
    points.forEach((p, i) => {
      const v = pick(p);
      if (v === null) {
        open = false;
        return;
      }
      d += open ? ` V${y(v).toFixed(1)} H${x(i).toFixed(1)}` : ` M${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      // The level holds until the next check.
      const next = points[i + 1];
      if (next && pick(next) !== null) d += ` H${x(i + 1).toFixed(1)}`;
      open = true;
    });
    return d.trim();
  };
  const stroke = `var(--deep-${relationship})`;
  const courageY = y(COURAGE);
  const shown = n <= 2 ? [0, n - 1] : [0, Math.floor((n - 1) / 2), n - 1];
  return (
    <figure className="m-0 h-full rounded-tile bg-card p-sm shadow-toy-soft" data-pillar={relationship}>
      <figcaption className="text-headline">{rel.name}</figcaption>
      <ul className="mt-xs m-0 flex list-none flex-wrap gap-x-sm gap-y-xs p-0 text-caption text-ink-soft" aria-hidden="true">
        <li className="flex items-center gap-xs">
          <svg width="20" height="8" aria-hidden="true">
            <path d="M1 4H19" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          </svg>
          Most days
        </li>
        <li className="flex items-center gap-xs">
          <svg width="20" height="8" aria-hidden="true">
            <path d="M1 4H19" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeDasharray="5 4" />
          </svg>
          Under stress
        </li>
      </ul>
      <div role="img" aria-label={seriesWords(relationship, points, longDate)} className="mt-xs flex gap-xs">
        <div className="relative shrink-0 text-right text-caption text-ink-soft" style={{ height: H, minWidth: 48 }} aria-hidden="true">
          {/* Invisible copies in the flow give the column its widest name's width, so a long one (Inner wisdom) never spills past the card. */}
          {named.map((v) => (
            <span key={`w${v}`} className={`invisible block h-0 overflow-hidden leading-none whitespace-nowrap ${v === COURAGE ? 'font-semibold' : ''}`}>
              {levelByValue(v)?.name}
            </span>
          ))}
          {named.map((v) => (
            <span key={v} className={`absolute right-0 block -translate-y-1/2 leading-none whitespace-nowrap ${v === COURAGE ? 'font-semibold text-ink' : ''}`} style={{ top: y(v) }}>
              {levelByValue(v)?.name}
            </span>
          ))}
        </div>
        <div ref={ref} className="min-w-0 flex-1">
          <svg width="100%" height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true" className="block overflow-visible">
            {/* Below Courage, washed: where a floor needs work. */}
            {courageY < H - PAD.b && <rect x={PAD.l} y={courageY} width={w - PAD.l - PAD.r} height={Math.max(0, H - PAD.b - courageY)} fill="var(--color-line)" opacity="0.5" />}
            <line x1={PAD.l} x2={w - PAD.r} y1={courageY} y2={courageY} stroke="var(--color-ink-mute)" strokeWidth="1.5" />
            {named
              .filter((v) => v !== COURAGE)
              .map((v) => (
                <line key={v} x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth="1" />
              ))}
            <path d={steps((p) => p.floor)} fill="none" stroke={stroke} strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={steps((p) => p.core)} fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {points.map((p, i) =>
              p.floor === null ? null : (
                <g key={i}>
                  <circle cx={x(i)} cy={y(p.floor)} r="4.5" fill={stroke} />
                  {/* Opaque in both themes (the strong card, not the glass one), so the line and a filled floor dot under it never show through. */}
                  <circle cx={x(i)} cy={y(p.core ?? p.floor)} r="4.5" fill="var(--color-card-strong)" stroke={stroke} strokeWidth="2.5" />
                </g>
              ),
            )}
          </svg>
          <div className="mt-xs flex text-caption text-ink-soft" aria-hidden="true">
            {points.map((p, i) => (
              <span key={i} className={`flex-1 whitespace-nowrap ${i === 0 ? 'text-left' : i === n - 1 ? 'text-right' : 'text-center'}`}>
                {shown.includes(i) ? longDate(p.at) : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
