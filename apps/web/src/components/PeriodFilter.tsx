import { DASHBOARD_PERIODS, PERIOD_META, periodFor, periodLabel, periodShift, type Period, type PeriodKind } from '@kreators/shared';

interface Props {
  /** The period picked; null is none yet (Emerging's last eight weeks), which needs `blank`. */
  period: Period | null;
  /** What the row under the pills says while no period is picked. */
  blank?: string;
  onChange: (p: Period) => void;
  /** The person's local date; nothing after its period can be picked. */
  today: string;
  /** The periods on offer: the dashboards' five unless given (Reviews adds the year). */
  kinds?: readonly PeriodKind[];
  /** Which period a tap on a kind opens: the one the day is in unless given (Reviews opens a half or a year by `reviewPeriodNow`). */
  pick?: (kind: PeriodKind, today: string) => Period;
  /** A seventh choice after the six, All time (the Done tasks page, 2026-11-30): pressed while `period` is null, `blank` under it then. */
  onAll?: () => void;
}

/**
 * The grid for a row of periods, by the room it has. Four: one row from 23rem, two by two below. Five (the dashboards, with the day): one
 * row from 30rem, below that three over two, each row filled, so no pill is ever left alone on a line. Six (Reviews, the day to the year,
 * 2026-11-07): one row from 36rem, where "Half year" still fits its sixth, and three over three below.
 */
export const periodGrid = (n: number) =>
  n === 7
    ? 'grid grid-cols-12 gap-xs @min-[52rem]:grid-cols-7'
    : n === 6
      ? 'grid grid-cols-3 gap-xs @min-[36rem]:grid-cols-6'
      : n === 5
        ? 'grid grid-cols-6 gap-xs @min-[30rem]:grid-cols-5'
        : 'grid grid-cols-4 gap-xs @max-[23rem]:grid-cols-2';
/** Seven (the six and All time, 2026-11-30): one row from 52rem, where "Half year" still fits its seventh, and four over three below, each row filled. */
export const periodCell = (i: number, n: number) =>
  n === 7 ? (i < 4 ? 'col-span-3 @min-[52rem]:col-span-1' : 'col-span-4 @min-[52rem]:col-span-1') : n === 5 ? (i < 3 ? 'col-span-2 @min-[30rem]:col-span-1' : 'col-span-3 @min-[30rem]:col-span-1') : '';

/** Day, week, month, quarter or half year (and the year in Reviews), and arrows to step through them. The same control on every dashboard and in Reviews. */
export function PeriodFilter({ period, blank, onChange, today, kinds = DASHBOARD_PERIODS, pick = periodFor, onAll }: Props) {
  const next = period ? periodShift(period, 1) : null;
  const cells = kinds.length + (onAll ? 1 : 0);
  const pillClass = (on: boolean, i: number) => `toy min-h-[36px] md:min-h-[44px] tap-pad min-w-0 rounded-pill border-2 px-xs text-subhead font-medium sm:px-md ${periodCell(i, cells)} ${on ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card text-ink'}`;
  const canNext = Boolean(next && next.start <= today);
  return (
    <div className="flex flex-col gap-xs">
      {/* The four periods span the full width in equal parts (2026-11-06, the founder: "make the top menu items span to full width,
          responsive"); four short words always fit one row, so no All overflow is needed. */}
      {/* Dynamic by the room it has, not the screen: one row of four while the row is 23rem or wider (in rem, so a larger text size
          asks for more room), two by two below that, so "Half year" never squeezes against its edge (five: see periodGrid). */}
      <div role="group" aria-label="Period" className="@container">
        <div className={periodGrid(cells)}>
        {kinds.map((k, i) => {
          const on = k === period?.kind;
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => onChange(pick(k, today))} className={pillClass(on, i)}>
              <span className="whitespace-nowrap">{PERIOD_META[k].short}</span>
            </button>
          );
        })}
        {onAll && (
          <button type="button" aria-pressed={period === null} onClick={onAll} className={pillClass(period === null, kinds.length)}>
            <span className="whitespace-nowrap">All time</span>
          </button>
        )}
        </div>
      </div>
      {!period || !next ? (
        <p className="m-0 flex min-h-[44px] items-center justify-center text-headline">{blank}</p>
      ) : (
      <div className="flex items-center justify-between gap-sm">
        <button type="button" onClick={() => onChange(periodShift(period, -1))} aria-label={`The ${PERIOD_META[period.kind].short.toLowerCase()} before`} className="toy toy-soft flex size-[44px] shrink-0 items-center justify-center rounded-pill bg-card text-headline">
          ‹
        </button>
        <p className="m-0 min-w-0 truncate text-center text-headline" aria-live="polite">{periodLabel(period)}</p>
        <button type="button" onClick={() => onChange(next)} disabled={!canNext} aria-label={`The ${PERIOD_META[period.kind].short.toLowerCase()} after`} className="toy toy-soft flex size-[44px] shrink-0 items-center justify-center rounded-pill bg-card text-headline disabled:opacity-40">
          ›
        </button>
      </div>
      )}
    </div>
  );
}
