import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type React from 'react';
import { Link } from 'react-router';
import { tie } from '../lib/text';

/**
 * The kit's chart vocabulary, drawn in SVG with the theme's tokens so every one works in light and dark.
 * Smooth area lines with a soft fill, tall pill bars, gauges, donuts, and the small marks that sit on tracker rows.
 * Colours come in as CSS values, never hex. The packed bubbles, the month grid and the emoji row are in ChartsMore.tsx,
 * since only lazy screens draw them and this file is in the first download (Home imports it).
 */

type Pt = readonly [number, number];

/**
 * A smooth curve through the points, the way the kit draws heart rate and mood. Monotone cubic
 * (Fritsch and Carlson), so the curve never swings below a run of zeros or above a plateau.
 */
function smooth(pts: Pt[]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0]![0]} ${pts[0]![1]}`;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = pts[i + 1]![0] - pts[i]![0];
    m[i] = dx[i] === 0 ? 0 : (pts[i + 1]![1] - pts[i]![1]) / dx[i]!;
  }
  const t: number[] = [];
  t[0] = m[0]!;
  t[n - 1] = m[n - 2]!;
  for (let i = 1; i < n - 1; i += 1) {
    if (m[i - 1]! * m[i]! <= 0) t[i] = 0;
    else {
      const w1 = 2 * dx[i]! + dx[i - 1]!;
      const w2 = dx[i]! + 2 * dx[i - 1]!;
      t[i] = (w1 + w2) / (w1 / m[i - 1]! + w2 / m[i]!);
    }
  }
  let d = `M${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i]! / 3;
    const c1: Pt = [pts[i]![0] + h, pts[i]![1] + t[i]! * h];
    const c2: Pt = [pts[i + 1]![0] - h, pts[i + 1]![1] - t[i + 1]! * h];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${pts[i + 1]![0]} ${pts[i + 1]![1]}`;
  }
  return d;
}

const polar = (cx: number, cy: number, r: number, deg: number): Pt => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  const [sx, sy] = polar(cx, cy, r, from);
  const [ex, ey] = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${sx.toFixed(2)} ${sy.toFixed(2)} A${r} ${r} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

/** A small smooth line with a soft fill under it, for tracker rows. Missing days are skipped. */
export function Sparkline({ values, max, color, width = 72, height = 28 }: { values: (number | null)[]; max: number; color: string; width?: number; height?: number }) {
  const id = useId();
  const pts = values.map((v, i) => [Math.round((i / Math.max(1, values.length - 1)) * width), v === null ? null : Math.round(height - (Math.min(v, max) / max) * (height - 6) - 3)] as const);
  const have = pts.filter((p): p is readonly [number, number] => p[1] !== null);
  const line = smooth(have);
  const last = have.at(-1);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {have.length > 1 && <path d={`${line} L${last![0]} ${height} L${have[0]![0]} ${height} Z`} fill={`url(#${id})`} />}
      {have.length > 1 ? <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /> : <path d={`M0 ${height - 3} L${width} ${height - 3}`} fill="none" stroke="var(--color-line)" strokeWidth="2" strokeLinecap="round" />}
      {last && <circle cx={last[0]} cy={last[1]} r="3.5" fill={color} />}
    </svg>
  );
}

/** The measured pixel width of a block, so charts draw in real pixels and nothing stretches. */
function useWidth(fallback = 320): [React.RefObject<HTMLDivElement | null>, number] {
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

const clampN = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const PAD = { l: 8, r: 12, t: 12, b: 12 };
/** The plot floor sits this far above the axis, so a run of zeros draws as its own line, not on top of the axis. */
const FLOOR = 4;

/** A whole-number axis with an odd span would put a rounded label (1.5 shown as "2") on its middle gridline, so its top goes up by one and the middle is a whole value. */
const evenTop = (min: number, max: number) => (Number.isInteger(min) && Number.isInteger(max) && Math.abs(max - min) % 2 === 1 ? max + 1 : max);

/** The frame every line chart sits in: a y axis with three labels, a baseline, dashed gridlines, and x labels under it. Drawn whether or not there is data. */
function Frame({ width, height, min, max, yFormat, labels, shown, onFill, axes, children, empty, measureRef }: { width: number; height: number; min: number; max: number; yFormat: (v: number) => string; labels?: string[]; shown: Set<number>; onFill: boolean; axes: boolean; children: ReactNode; empty: string | null; measureRef: React.RefObject<HTMLDivElement | null> }) {
  const axisColor = onFill ? 'rgba(255,255,255,0.75)' : 'var(--color-ink-mute)';
  const gridColor = onFill ? 'rgba(255,255,255,0.35)' : 'var(--color-line)';
  const span = Math.max(1e-6, max - min);
  const y = (v: number) => PAD.t + (1 - (clampN(v, min, max) - min) / span) * (height - PAD.t - PAD.b - FLOOR);
  const ticks = [max, (max + min) / 2, min];
  return (
    <>
      {axes && (
        <div className="relative shrink-0 text-right text-caption" style={{ height, minWidth: 24 }} aria-hidden="true">
          {/* Invisible copies in the flow give the column the widest label's width, so a long one (₹12,34,567) never spills past the card. */}
          {ticks.map((t, i) => (
            <span key={`w${i}`} className="invisible block h-0 overflow-hidden leading-none whitespace-nowrap">
              {yFormat(t)}
            </span>
          ))}
          {ticks.map((t, i) => (
            <span key={i} className={`absolute right-0 block -translate-y-1/2 leading-none whitespace-nowrap ${onFill ? 'text-on-fill opacity-85' : 'text-ink-soft'}`} style={{ top: y(t) }}>
              {yFormat(t)}
            </span>
          ))}
        </div>
      )}
      <div ref={measureRef} className="relative min-w-0 flex-1">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" className="block overflow-visible">
          {axes && ticks.slice(0, 2).map((t, i) => <line key={i} x1={PAD.l} x2={width - PAD.r} y1={y(t)} y2={y(t)} stroke={gridColor} strokeWidth="1.5" strokeDasharray="4 6" />)}
          {axes ? (
            <path d={`M${PAD.l} ${PAD.t} V${height - PAD.b} H${width - PAD.r}`} fill="none" stroke={axisColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d={`M${PAD.l} ${height - PAD.b} H${width - PAD.r}`} fill="none" stroke={gridColor} strokeWidth="2" strokeLinecap="round" />
          )}
          {children}
        </svg>
        {empty && (
          // A small chart with no axes (inside a metric card) keeps only a little side room, so a short line like "No moods yet" never breaks.
          <p className={`pointer-events-none absolute inset-x-0 m-0 ${axes ? 'px-lg' : 'px-xs'} text-center text-subhead ${onFill ? 'text-on-fill' : 'text-ink-soft'}`} style={{ top: (PAD.t + height - PAD.b) / 2, transform: 'translateY(-50%)' }} aria-hidden="true">
            {empty}
          </p>
        )}
        {labels && (
          <div className="mt-xs flex">
            {labels.map((l, i) => (
              <span key={i} className={`flex-1 text-caption ${onFill ? 'text-on-fill opacity-85' : 'text-ink-soft'} ${i === 0 ? 'text-left' : i === labels.length - 1 ? 'text-right' : 'text-center'}`}>
                {shown.has(i) ? l : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/**
 * The kit's area line: a smooth curve over a soft gradient inside a visible frame (y axis with labels,
 * baseline, gridlines). The latest point is marked. The frame shows even when nothing is logged yet.
 */
export function AreaLine({ values, max: maxIn, min = 0, color, label, labels, height = 140, thick = 3, onFill = false, axes = true, yFormat = (v) => String(Math.round(v)), empty = 'Nothing logged yet', allLabels = false }: { values: (number | null)[]; max: number; min?: number; color: string; label: string; labels?: string[]; height?: number; thick?: number; onFill?: boolean; axes?: boolean; yFormat?: (v: number) => string; empty?: string; allLabels?: boolean }) {
  const id = useId();
  const [ref, w] = useWidth();
  const max = evenTop(min, maxIn);
  const span = Math.max(1e-6, max - min);
  const x = (i: number) => PAD.l + (i / Math.max(1, values.length - 1)) * (w - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (clampN(v, min, max) - min) / span) * (height - PAD.t - PAD.b - FLOOR);
  const have = values.map((v, i) => (v === null ? null : ([x(i), y(v)] as const))).filter((p): p is readonly [number, number] => p !== null);
  const line = smooth(have);
  const last = have.at(-1);
  const shown = new Set(labels ? (allLabels ? labels.map((_, i) => i) : [0, Math.floor((labels.length - 1) / 2), labels.length - 1]) : []);
  return (
    // An empty chart says so in its name too: the line drawn over it is hidden from a screen reader (a chart asked for no line keeps its label).
    <div role="img" aria-label={have.length || !empty ? label : `${label}. ${empty}`} className="flex gap-xs">
      <Frame measureRef={ref} width={w} height={height} min={min} max={max} yFormat={yFormat} labels={labels} shown={shown} onFill={onFill} axes={axes} empty={have.length === 0 ? empty : null}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={onFill ? 0.45 : 0.3} />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {have.length > 1 && <path d={`${line} L${last![0]} ${height - PAD.b} L${have[0]![0]} ${height - PAD.b} Z`} fill={`url(#${id})`} />}
        {have.length > 1 && <path d={line} fill="none" stroke={color} strokeWidth={thick} strokeLinecap="round" strokeLinejoin="round" />}
        {last && <circle cx={last[0]} cy={last[1]} r="5" fill={onFill ? 'white' : 'var(--color-card)'} stroke={color} strokeWidth="3" />}
      </Frame>
    </div>
  );
}

/** Several smooth lines on one frame, each with a soft fill, and a legend above. For money in against money out, or mood, sleep and calm together. */
export function MultiLine({ series, max: maxIn, min = 0, labels, height = 160, label, yFormat = (v) => String(Math.round(v)), empty = 'Nothing logged yet', allLabels = false }: { series: { values: (number | null)[]; color: string; label: string }[]; max: number; min?: number; labels?: string[]; height?: number; label: string; yFormat?: (v: number) => string; empty?: string; allLabels?: boolean }) {
  const id = useId();
  const [ref, w] = useWidth();
  const n = Math.max(1, ...series.map((s) => s.values.length));
  const max = evenTop(min, maxIn);
  const span = Math.max(1e-6, max - min);
  const x = (i: number) => PAD.l + (i / Math.max(1, n - 1)) * (w - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (clampN(v, min, max) - min) / span) * (height - PAD.t - PAD.b - FLOOR);
  const shown = new Set(labels ? (allLabels ? labels.map((_, i) => i) : [0, Math.floor((labels.length - 1) / 2), labels.length - 1]) : []);
  const any = series.some((s) => s.values.some((v) => v !== null));
  return (
    <div role="img" aria-label={any ? label : `${label}. ${empty}`}>
      <ul className="m-0 flex list-none flex-wrap gap-sm p-0 text-caption text-ink-soft">
        {series.map((s) => (
          <li key={s.label} className="flex items-center gap-xs">
            <span className="block h-[4px] w-[16px] rounded-pill" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>
      <div className="mt-xs flex gap-xs">
        <Frame measureRef={ref} width={w} height={height} min={min} max={max} yFormat={yFormat} labels={labels} shown={shown} onFill={false} axes empty={any ? null : empty}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={i} id={`${id}-${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity="0.22" />
                <stop offset="1" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {series.map((s, i) => {
            const have = s.values.map((v, j) => (v === null ? null : ([x(j), y(v)] as const))).filter((p): p is readonly [number, number] => p !== null);
            if (have.length === 0) return null;
            const line = smooth(have);
            const last = have.at(-1)!;
            return (
              <g key={i}>
                {have.length > 1 && <path d={`${line} L${last[0]} ${height - PAD.b} L${have[0]![0]} ${height - PAD.b} Z`} fill={`url(#${id}-${i})`} />}
                {have.length > 1 && <path d={line} fill="none" stroke={s.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                <circle cx={last[0]} cy={last[1]} r="4.5" fill="var(--color-card)" stroke={s.color} strokeWidth="3" />
              </g>
            );
          })}
        </Frame>
      </div>
    </div>
  );
}

/**
 * The kit's tall pill bars: every day is a full-height pale track, the value fills it from the bottom.
 * A colour per bar lets a down day read orange against up days in green.
 */
export function PillBars({ values, max, labels, colors, color, label, height = 120, allLabels = false, dots, onFill = false }: { values: (number | null)[]; max: number; labels: string[]; colors?: (string | undefined)[]; color: string; label: string; height?: number; allLabels?: boolean; dots?: (number | boolean)[]; onFill?: boolean }) {
  // Up to sixteen bars name every other one (a label never wraps; it spills over the empty cell beside it); more than that, the
  // first, middle and last.
  const n = values.length;
  const shown = new Set(allLabels ? values.map((_, i) => i) : n <= 16 ? values.map((_, i) => i).filter((i) => i % 2 === 0) : [0, Math.floor((n - 1) / 2), n - 1]);
  return (
    <div role="img" aria-label={label}>
      <div className="flex items-end gap-xs" style={{ height }}>
        {values.map((v, i) => {
          // No day logged at all is a short, plainly empty stub, never a full-height tinted pill that reads as a bar with data in it.
          if (v === null) return <div key={i} className="relative flex flex-1 flex-col justify-end" style={{ height: 8 }} aria-hidden="true"><span className="block w-full rounded-pill" style={{ height: 8, background: 'var(--color-line)' }} /></div>;
          const fill = Math.max(0.08, Math.min(1, v / Math.max(1e-6, max)));
          const c = colors?.[i] ?? color;
          return (
            <div key={i} className="relative flex h-full flex-1 flex-col justify-end overflow-hidden rounded-pill" style={{ background: onFill ? 'rgba(255,255,255,0.22)' : `color-mix(in oklab, ${c} 18%, var(--color-card))` }}>
              {dots && dots[i] ? <span className="absolute top-xs left-1/2 size-[6px] -translate-x-1/2 rounded-pill" style={{ background: c }} aria-hidden="true" /> : null}
              <span className="block w-full rounded-pill" style={{ height: `${Math.round(fill * 100)}%`, background: c }} />
            </div>
          );
        })}
      </div>
      {/* No label shown, no row: an empty row left 8px of nothing under the bars. */}
      {[...shown].some((i) => labels[i]) && <div className="mt-xs flex gap-xs">
        {values.map((_, i) => (
          <span key={i} className={`flex min-w-0 flex-1 justify-center whitespace-nowrap text-caption ${onFill ? 'text-on-fill opacity-80' : 'text-ink-soft'}`}>
            {shown.has(i) ? labels[i] : ''}
          </span>
        ))}
      </div>}
    </div>
  );
}

/**
 * Horizontal bars with a label and a value on each row, for the seven floors or the five areas. The list is one image whose name is
 * `label`, so a caller spells its rows into `label` ("Pillar levels: Servitude level 3, …"); the rows are `role="none"`, since an
 * image's children are never read, and inside a link the label is the link's name too.
 */
export function HBars({ rows, label, stacked = false }: { rows: { key: string; label: ReactNode; value: number; text: string; color: string; lead?: ReactNode }[]; label: string; /** Long labels: each label and its value on a line of their own, the bar under them at the full width. */ stacked?: boolean }) {
  if (stacked)
    return (
      <ul role="img" aria-label={label} className="flex list-none flex-col gap-sm p-0 m-0">
        {rows.map((r) => (
          <li key={r.key} role="none">
            <span className="flex items-baseline justify-between gap-sm">
              <span className="min-w-0 text-balance text-subhead">{r.label}</span>
              <span className="shrink-0 text-subhead tabular-nums text-ink-soft">{r.text}</span>
            </span>
            <span className="mt-xs block h-[12px] overflow-hidden rounded-pill bg-line">
              <span className="block h-full rounded-pill" style={{ width: `${Math.round(Math.max(0, Math.min(1, r.value)) * 100)}%`, background: r.color }} />
            </span>
          </li>
        ))}
      </ul>
    );
  // One grid for every row (each row a subgrid), so the values share one column as wide as the widest and every bar ends on one
  // line, whatever "1,370 people" or "219 people" needs.
  const lead = rows.some((r) => r.lead);
  return (
    <ul role="img" aria-label={label} className={`grid list-none items-center gap-x-sm gap-y-xs p-0 m-0 ${lead ? 'grid-cols-[auto_96px_minmax(0,1fr)_minmax(64px,auto)] sm:grid-cols-[auto_136px_minmax(0,1fr)_minmax(64px,auto)]' : 'grid-cols-[96px_minmax(0,1fr)_minmax(64px,auto)] sm:grid-cols-[136px_minmax(0,1fr)_minmax(64px,auto)]'}`}>
      {rows.map((r) => (
        <li key={r.key} role="none" className="col-span-full grid grid-cols-subgrid items-center">
          {lead && <span className="flex">{r.lead}</span>}
          <span className="min-w-0 text-balance break-words text-subhead">{typeof r.label === 'string' ? tie(r.label) : r.label}</span>
          <span className="h-[12px] min-w-0 overflow-hidden rounded-pill bg-line">
            <span className="block h-full rounded-pill" style={{ width: `${Math.round(Math.max(0, Math.min(1, r.value)) * 100)}%`, background: r.color }} />
          </span>
          {/* The value keeps one line ("797 people"), at the right of its column. */}
          <span className="whitespace-nowrap text-right text-caption tabular-nums text-ink-soft">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The kit's gauge: a three-quarter arc that fills with the value, the number inside.
 * On a coloured fill pass white as the colour and a translucent white track.
 */
export function Gauge({ value, size = 160, stroke = 14, color, track, label, children }: { value: number; size?: number; stroke?: number; color: string; track?: string; label: string; children?: ReactNode }) {
  const v = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const from = 225;
  const sweep = 270;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <path d={arc(cx, cy, r, from, from + sweep)} fill="none" stroke={track ?? `color-mix(in oklab, ${color} 18%, transparent)`} strokeWidth={stroke} strokeLinecap="round" />
        {v > 0 && <path d={arc(cx, cy, r, from, from + Math.max(2, sweep * v))} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />}
        {v > 0 && (() => {
          const [px, py] = polar(cx, cy, r, from + Math.max(2, sweep * v));
          return <circle cx={px} cy={py} r={stroke * 0.5 + 2} fill={color} stroke="rgba(0,0,0,0.12)" strokeWidth="1" />;
        })()}
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center">{children}</div>}
    </div>
  );
}

/** The kit's donut: segments with small gaps and a label in the middle. */
export function Donut({ segments, size = 160, stroke = 22, label, children, track }: { segments: { value: number; color: string; label: string }[]; size?: number; stroke?: number; label: string; children?: ReactNode; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const gap = segments.filter((s) => s.value > 0).length > 1 ? c * 0.015 : 0;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track ?? 'var(--color-line)'} strokeWidth={stroke} />
        {total > 0 &&
          segments.map((s, i) => {
            const len = Math.max(0, (s.value / total) * c - gap);
            const el = len > 0 ? <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} /> : null;
            offset += (s.value / total) * c;
            return el;
          })}
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center text-center">{children}</div>}
    </div>
  );
}

/** The legend that goes with a donut: a dot, a name, a value. */
export function Legend({ items }: { items: { color: string; label: string; text: string }[] }) {
  return (
    <ul className="flex list-none flex-col gap-xs p-0 m-0">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-xs text-subhead">
          <span className="block size-[10px] shrink-0 rounded-pill" style={{ background: it.color }} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{it.label}</span>
          <span className="shrink-0 text-ink-soft">{it.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** One number with its name, and a hint on what moved it. Tap to go where it comes from. */
/**
 * A long figure with nowhere to break steps down a size, so a tile's edge never cuts a digit off (₹1,00,00,00 reads ten lakh, not a crore): nine or ten characters on a phone or a tablet,
 * eleven or more at every width. A figure longer than that breaks rather than clips.
 */
const figureSize = (value: ReactNode): string => {
  if (typeof value !== 'string' || /\s/.test(value) || value.length < 9) return 'text-title1';
  return value.length >= 11 ? 'text-title2' : 'text-title2 lg:text-title1';
};

export function StatTile({ label, value, hint, tone, to, children, className = '', onClick, pressed }: { label: string; value: ReactNode; hint?: ReactNode; tone?: string; to?: string; children?: ReactNode; className?: string; onClick?: () => void; pressed?: boolean }) {
  const inner = (
    <>
      <span className="block text-eyebrow uppercase text-ink-soft">{label}</span>
      <span className={`mt-xs block ${figureSize(value)} type-figure leading-none [overflow-wrap:anywhere]`}>{value}</span>
      {hint && <span className="mt-xs block text-caption text-ink-soft">{hint}</span>}
      {children}
    </>
  );
  const cls = `block min-h-[96px] rounded-tile p-sm text-ink ${className}`;
  const style = { background: tone ?? 'var(--color-card)' };
  if (onClick)
    return (
      <button type="button" onClick={onClick} aria-pressed={pressed} className={`${cls} toy toy-soft flex w-full flex-col items-stretch justify-start text-left ${pressed ? 'ring-2 ring-ink' : ''}`} style={style}>
        {inner}
      </button>
    );
  return to ? (
    <Link to={to} className={`${cls} toy toy-soft`} style={style}>
      {inner}
    </Link>
  ) : (
    <div className={`${cls} shadow-toy-soft`} style={style}>
      {inner}
    </div>
  );
}

/** Seven dots for seven days: filled when something was logged. */
export function WeekDots({ days, color, label }: { days: boolean[]; color: string; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex items-center gap-xs">
      {days.map((on, i) => (
        <span key={i} className="block size-[10px] rounded-pill" style={{ background: on ? color : 'var(--color-line)' }} />
      ))}
    </span>
  );
}

/** A level out of five as five short segments, like the kit's stress bar. */
export function Segments({ value, max = 5, color, label }: { value: number | null; max?: number; color: string; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex items-center gap-xs">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="block h-[8px] w-[12px] rounded-pill" style={{ background: value !== null && i < value ? color : 'var(--color-line)' }} />
      ))}
    </span>
  );
}
