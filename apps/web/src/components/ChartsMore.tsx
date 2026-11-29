import { LOCALE, MOODS } from '@kreators/shared';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { Icon } from './Icon';
import { MoodFace } from './MoodFace';
import { fullDay } from '../lib/date';

/**
 * The rest of the kit's charts (see Charts.tsx): packed bubbles, the month grid and the emoji row. Only lazy screens draw them (Mood,
 * Journal, Fitness, Stress, Wellbeing and Reviews' calendar), so they live apart from Charts.tsx, which is in the first download.
 * Import them from here, never through Charts.tsx, or they land in the entry again.
 */

/** A mood's name ("Happy") for a face's spoken name, so a screen reader hears the mood, not only the day. */
const moodName = (v: number) => MOODS.find((m) => m.value === Math.round(v))?.name;

/** The kit's bubble chart: the biggest value sits in the middle, the rest pack around it. */
export function Bubbles({ items, size = 260, label, onFill = false }: { items: { label: string; value: number; color: string }[]; size?: number; label: string; onFill?: boolean }) {
  const sorted = [...items].filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const vmax = sorted[0]?.value ?? 1;
  const rMax = size * 0.24;
  const placed: { x: number; y: number; r: number; item: (typeof sorted)[number] }[] = [];
  for (const item of sorted) {
    const r = Math.max(18, rMax * Math.sqrt(item.value / vmax));
    if (placed.length === 0) {
      placed.push({ x: 0, y: 0, r, item });
      continue;
    }
    let done = false;
    for (let dist = r + placed[0]!.r; !done && dist < size; dist += 4) {
      for (let a = 0; a < 360 && !done; a += 12) {
        const x = dist * Math.cos((a * Math.PI) / 180);
        const y = dist * Math.sin((a * Math.PI) / 180);
        if (placed.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + 3)) {
          placed.push({ x, y, r, item });
          done = true;
        }
      }
    }
  }
  const minX = Math.min(...placed.map((p) => p.x - p.r), 0);
  const maxX = Math.max(...placed.map((p) => p.x + p.r), 0);
  const minY = Math.min(...placed.map((p) => p.y - p.r), 0);
  const maxY = Math.max(...placed.map((p) => p.y + p.r), 0);
  const scale = Math.min(1, size / Math.max(1, maxX - minX, maxY - minY));
  const ox = size / 2 - ((minX + maxX) / 2) * scale;
  const oy = size / 2 - ((minY + maxY) / 2) * scale;
  // Nothing to draw: one short line, never a tall empty square (2026-11-05). The card around it already pads it (no second padding, 2026-11-08).
  if (placed.length === 0)
    return <p className={`m-0 text-center text-subhead ${onFill ? 'text-on-fill' : 'text-ink-soft'}`}>Nothing named yet.</p>;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" height={size} role="img" aria-label={label} className="block">
      {placed.map((p) => {
        const rr = p.r * scale;
        return (
          <g key={p.item.label} transform={`translate(${(ox + p.x * scale).toFixed(1)} ${(oy + p.y * scale).toFixed(1)})`}>
            <circle r={rr} fill={p.item.color} opacity={onFill ? 0.9 : 1} />
            <text textAnchor="middle" dominantBaseline="central" fontSize={Math.max(11, Math.min(20, rr / 2.2))} fontWeight="500" fill="white" style={{ fontFamily: 'var(--font-display)' }}>
              {p.item.value}
            </text>
            {rr >= 30 && (
              <text y={Math.max(14, rr / 2.2) + 2} textAnchor="middle" dominantBaseline="hanging" fontSize="11" fontWeight="500" fill="white" opacity="0.9">
                {p.item.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The kit's month grid: a dot per day, coloured when something was logged. Weeks start on Sunday. */
export function CalendarGrid({
  month,
  marks,
  label,
  today,
  onFill = false,
  onPick,
  onMonth,
  maxDate,
  selected,
  dots,
  dotLabel,
}: {
  month: string;
  /** `label` says what the mark means in words ("a review written"); without one a day reads "has an entry" (a mood names its mood).
   *  `shape: 'square'` draws the day as a rounded square in place of the circle, so two kinds of mark differ by more than their colour
   *  (WCAG 1.4.1, 2026-11-29: Fitness's eating-only days), the day's number kept. */
  marks: Record<string, { color: string; icon?: LucideIcon; mood?: number; label?: string; shape?: 'round' | 'square' }>;
  /** A small dot under a day's mark, for a second thing the day holds (Journal: gratitude written), said in words by `dotLabel`. */
  dots?: Record<string, boolean>;
  dotLabel?: string;
  label: string;
  today?: string;
  onFill?: boolean;
  /** Makes every day a button: tap one to add, edit or change what that day holds. */
  onPick?: (date: string) => void;
  /** Adds previous and next month buttons; it is given the new month as YYYY-MM. */
  onMonth?: (month: string) => void;
  /** The last day that can be picked, usually today. Later days are shown but cannot be tapped. */
  maxDate?: string;
  selected?: string | null;
}) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y ?? 2026, (m ?? 1) - 1, 1);
  const daysIn = new Date(y ?? 2026, m ?? 1, 0).getDate();
  // Monday-first, like Daily's month calendar (CLAUDE.md: "Use Monday everywhere").
  const lead = (first.getDay() + 6) % 7;
  const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  const pad = (n: number) => String(n).padStart(2, '0');
  const shift = (by: number) => {
    const d = new Date(y ?? 2026, (m ?? 1) - 1 + by, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const name = first.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  const nextBlocked = Boolean(maxDate && shift(1) > maxDate.slice(0, 7));
  const arrow = `toy toy-flat flex size-[44px] items-center justify-center rounded-pill ${onFill ? 'text-on-fill' : 'text-ink-soft hover:text-ink'} disabled:opacity-40`;
  const ring = (key: string) => (key === today || key === selected ? { outline: `2px solid ${onFill ? 'white' : 'var(--color-ink)'}`, outlineOffset: 2 } : undefined);
  return (
    <div role={onPick ? 'group' : 'img'} aria-label={label}>
      {onMonth && (
        <div className="mb-xs flex items-center justify-between">
          <button type="button" className={arrow} onClick={() => onMonth(shift(-1))} aria-label="Previous month">
            <Icon icon={ChevronLeft} size={16} strokeWidth={3} />
          </button>
          <span className={`text-headline ${onFill ? 'text-on-fill' : ''}`} aria-live="polite">{name}</span>
          <button type="button" className={arrow} onClick={() => onMonth(shift(1))} disabled={nextBlocked} aria-label="Next month">
            <Icon icon={ChevronRight} size={16} strokeWidth={3} />
          </button>
        </div>
      )}
      {/* No column gap on a phone and the grid reaches 8px into the card's padding on each side, so each day's button is at
          least 44px wide at 390px even inside a padded card; the gap comes back from sm. */}
      <div className="-mx-xs grid grid-cols-7 gap-y-xs sm:mx-0 sm:gap-x-xs">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          // Each day's button says its whole day, so the letters over the columns are not read as stray letters.
          <span key={i} aria-hidden="true" className={`text-center text-caption ${onFill ? 'text-on-fill opacity-80' : 'text-ink-soft'}`}>
            {d}
          </span>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <span key={`b${i}`} />;
          const key = `${month}-${pad(day)}`;
          const mark = marks[key];
          const face = mark?.mood ? (
            <span className="flex size-[28px] items-center justify-center rounded-pill" style={ring(key)} title={key}>
              <MoodFace value={mark.mood} size={28} />
            </span>
          ) : (
            <span
              className={`flex size-[28px] items-center justify-center ${mark?.shape === 'square' ? 'rounded-[8px]' : 'rounded-pill'} text-caption type-figure leading-none ${key === today ? 'font-semibold' : ''}`}
              style={{
                background: mark ? mark.color : onFill ? 'rgba(0,0,0,0.2)' : 'var(--color-paper)',
                color: mark ? 'white' : onFill ? 'white' : 'var(--color-ink-soft)',
                ...ring(key),
              }}
              title={key}
            >
              {mark?.icon ? <Icon icon={mark.icon} size={14} strokeWidth={3} /> : day}
            </span>
          );
          const dotted = Boolean(dots?.[key]);
          const cell = dotted ? (
            <span className="relative flex">
              {face}
              <span aria-hidden="true" className="absolute -bottom-[6px] left-1/2 size-[6px] -translate-x-1/2 rounded-pill" style={{ background: onFill ? 'var(--color-on-fill)' : 'var(--color-ink)' }} />
            </span>
          ) : (
            face
          );
          const blocked = Boolean(maxDate && key > maxDate);
          // What the day holds, in words: an entry, the second thing a dot marks, or both, so a dot-only day never reads "nothing yet".
          // A mood calendar names the day's mood ("Happy") in place of "has an entry", so a month reads without opening each day.
          const holds = [mark ? mark.label || (mark.mood && moodName(mark.mood)) || 'has an entry' : '', dotted && dotLabel ? dotLabel : ''].filter(Boolean).join(', ');
          if (!onPick) {
            return (
              <span key={key} className="flex items-center justify-center">
                {cell}
              </span>
            );
          }
          return (
            <button
              key={key}
              type="button"
              disabled={blocked}
              onClick={() => onPick(key)}
              // Today and the picked day were only an outline: today is the current date, the picked one says so after its day.
              aria-current={key === today ? 'date' : undefined}
              aria-label={`${fullDay(key)}${key === selected ? ', selected' : ''}, ${holds ? `${holds}. Open it` : blocked ? 'not yet' : 'nothing yet. Add one'}`}
              className={`toy toy-flat flex min-h-[44px] items-center justify-center rounded-pill ${blocked ? 'opacity-40' : ''}`}
            >
              {cell}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The kit's mood history: a face per day (`MoodFace`, never an emoji); a day with no mood is an empty circle. */
export function EmojiRow({ items, onFill = false, size = 36 }: { items: { label: string; color: string | null; mood?: number | null }[]; onFill?: boolean; size?: number }) {
  return (
    <ul className="flex list-none justify-between gap-xs p-0 m-0">
      {items.map((it, i) => (
        <li key={i} className="flex flex-1 flex-col items-center gap-xs">
          {it.mood ? (
            // The face is named by its mood ("Happy"); the day is the caption under it.
            <MoodFace value={it.mood} size={size} label={moodName(it.mood) ?? it.label} />
          ) : (
            <span role="img" className="flex items-center justify-center rounded-pill" style={{ width: size, height: size, background: it.color ?? (onFill ? 'rgba(255,255,255,0.18)' : 'var(--color-paper)') }} aria-label="not logged" />
          )}
          <span className={`text-caption ${onFill ? 'text-on-fill opacity-80' : 'text-ink-soft'}`}>{it.label}</span>
        </li>
      ))}
    </ul>
  );
}
