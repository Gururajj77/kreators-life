import { formatCount, RELATIONSHIP_BY_KEY } from '@kreators/shared';
import { FUNNEL_SCAN_MAX, FUNNEL_STEP_META, FUNNEL_STEPS, FUNNEL_WEEKS, type GrowthFunnelResponse } from '@kreators/shared/changeLog';
import { useQuery } from '@tanstack/react-query';
import { MultiLine, PillBars, StatTile } from './Charts';
import { ErrorLine } from './ErrorLine';
import { Section } from './Section';
import { Skeleton } from './Skeleton';
import { request } from '../lib/api';
import { evenGrid, evenTile } from '../lib/bento';
import { shortDate } from '../lib/date';

/**
 * Dev Tools' growth funnel (2026-11-29, the founder: "analytics and measurement that is reliable and privacy-conscious"): the accounts made
 * in the last eight weeks and how many went on to each step, counts only and nameless, from facts the app already keeps (no new tracking;
 * growthFunnel.ts on the server says where each step comes from). Tiles first, then one small chart of three steps a week.
 */

// Four across only from the laptop: at 768 the column beside the sidebar is 464px, so a tablet takes the phone's two (the round 3 review).
const COLS = { base: 2, lg: 4 } as const;
/** A share in whole percents that never rounds a real count away: 2 of 623 reads "under 1%", never "0%", and 622 of 623 "over 99%", never "100%". */
const pct = (n: number, of: number) => {
  if (!of || n <= 0) return '0%';
  if (n >= of) return '100%';
  const p = Math.round((n / of) * 100);
  return p < 1 ? 'under 1%' : p > 99 ? 'over 99%' : `${p}%`;
};
/**
 * A tile's hint as two kept parts, the share and what it counts: side by side where they fit, else the share's line ends at its comma
 * and the words take the next whole (a rectangle, never "0%, joined through / an event page"; round 3, 2026-11-29).
 */
const hintOf = (share: string, line: string) => (
  <>
    <span className="inline-block">{share},</span> <span className="inline-block">{line}</span>
  </>
);
const LINES = [
  { step: 'made', color: RELATIONSHIP_BY_KEY.guru.color },
  { step: 'setup', color: RELATIONSHIP_BY_KEY.self.color },
  { step: 'threeDays', color: RELATIONSHIP_BY_KEY.friendship.color },
] as const;

export function GrowthFunnel() {
  const d = useQuery({ queryKey: ['growth-funnel'], queryFn: () => request<GrowthFunnelResponse>('/internal/funnel') });
  const data = d.data;
  const made = data?.totals.made ?? 0;
  return (
    <Section id="obs-funnel" title="Growth funnel" lede={`Accounts made in the last ${FUNNEL_WEEKS} weeks, and how far they went. Counts only.`}>
      {d.isPending && <Skeleton className="h-[240px]" />}
      {d.isError && <ErrorLine e={d.error instanceof Error ? d.error.message : 'Could not load the funnel. Refresh the page to try again.'} />}
      {data && (
        <>
          <div className={`grid gap-xs ${evenGrid(FUNNEL_STEPS.length, COLS)}`}>
            {FUNNEL_STEPS.map((s, i) => (
              <StatTile
                key={s}
                label={FUNNEL_STEP_META[s].name}
                value={formatCount(data.totals[s])}
                hint={s === 'made' ? FUNNEL_STEP_META[s].line : hintOf(pct(data.totals[s], made), FUNNEL_STEP_META[s].line)}
                className={evenTile(i, FUNNEL_STEPS.length, COLS)}
              />
            ))}
          </div>
          <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
            <MultiLine
              series={LINES.map((l) => ({ label: FUNNEL_STEP_META[l.step].name, color: l.color, values: data.weeks.map((w) => w.counts[l.step]) }))}
              max={Math.max(1, ...data.weeks.map((w) => w.counts.made))}
              // The first week and the last only: eight dates in a phone's card wrapped to two lines a slot ("26 / Oct") and left blank
              // slots, and a middle label could not sit on a week of an even count. The chart's name below reads every week.
              labels={data.weeks.length > 1 ? [shortDate(data.weeks[0]!.start), shortDate(data.weeks.at(-1)!.start)] : data.weeks.map((w) => shortDate(w.start))}
              height={160}
              label={`By week, from ${shortDate(data.weeks[0]?.start ?? '')}: ${LINES.map((l) => `${FUNNEL_STEP_META[l.step].name} ${data.weeks.map((w) => formatCount(w.counts[l.step])).join(', ')}`).join('; ')}`}
              empty="No accounts made in these weeks"
            />
          </div>
          <p className="mt-sm m-0 text-caption text-ink-soft">
            {data.capped ? `Counted from the newest ${formatCount(FUNNEL_SCAN_MAX)} accounts, so the oldest weeks are short. ` : ''}Weeks run Monday to Sunday, India time. Deleted accounts are left out.
          </p>
          {/* An older Worker during a deploy sends no visits; the block waits for one that does. */}
          {data.visits && <Visits data={data} />}
        </>
      )}
    </Section>
  );
}

/**
 * Visits beside the funnel (2026-12-01, round 12, the to-do list's r3-21): the first views of a visit in the eight weeks, set beside the
 * accounts made and set up, the first views a week, and the other sites that sent the most. From the page speed note the browser already
 * sends (lib/vitals.ts), so there is no new beacon; nothing names a person, and a browser with Do Not Track or Global Privacy Control sends
 * nothing, so the counts are a floor.
 */
function Visits({ data }: { data: GrowthFunnelResponse }) {
  const v = data.visits;
  const tiles = [
    { label: 'Visits', value: formatCount(v.total), hint: 'first views, a floor' },
    { label: FUNNEL_STEP_META.made.name, value: formatCount(data.totals.made), hint: v.total ? hintOf(pct(data.totals.made, v.total), 'of visits') : 'no visits counted yet' },
    { label: FUNNEL_STEP_META.setup.name, value: formatCount(data.totals.setup), hint: v.total ? hintOf(pct(data.totals.setup, v.total), 'of visits') : 'no visits counted yet' },
  ];
  return (
    <section className="mt-md" aria-labelledby="obs-visits">
      <h3 id="obs-visits" className="m-0 text-headline">
        Visits
      </h3>
      <p className="mt-xs m-0 text-caption text-ink-soft">The first view of each visit, from the page speed note. Browsers that ask not to be tracked send none.</p>
      <div className={`mt-sm grid gap-xs ${evenGrid(tiles.length, COLS)}`}>
        {tiles.map((t, i) => (
          <StatTile key={t.label} label={t.label} value={t.value} hint={t.hint} className={evenTile(i, tiles.length, COLS)} />
        ))}
      </div>
      <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
        <PillBars
          values={data.weeks.map((w) => w.visits)}
          max={Math.max(1, ...data.weeks.map((w) => w.visits))}
          labels={data.weeks.map((w) => shortDate(w.start))}
          color={RELATIONSHIP_BY_KEY.guru.color}
          height={96}
          label={`First views by week, from ${shortDate(data.weeks[0]?.start ?? '')}: ${data.weeks.map((w) => formatCount(w.visits)).join(', ')}`}
        />
      </div>
      <h4 className="mt-sm m-0 text-subhead font-semibold">Other sites that sent them</h4>
      {v.referrers.length ? (
        <ul className="mt-xs flex list-none flex-col gap-xs p-0 m-0">
          {v.referrers.map((r) => (
            <li key={r.host} className="flex items-baseline justify-between gap-sm text-subhead">
              <span className="min-w-0 [overflow-wrap:anywhere]">{r.host}</span>
              <span className="shrink-0 text-ink-soft type-figure">{formatCount(r.n)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-xs m-0 text-subhead text-ink-soft">None yet. A visit from a link elsewhere names its site here.</p>
      )}
      {v.capped && <p className="mt-xs m-0 text-caption text-ink-soft">Counted from the newest notes only, so the oldest weeks are short.</p>}
    </section>
  );
}
