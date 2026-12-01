import { LIFE_AREAS, RELATIONSHIP_BY_KEY, type LifeArea } from '@kreators/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { PeriodPanel } from '../components/PeriodPanel';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Gauge, MultiLine, PillBars } from '../components/Charts';
import { Hero } from '../components/Hero';
import { Ring } from '../components/Ring';
import { BackLink } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { Busy, Skeleton } from '../components/Skeleton';
import { api } from '../lib/api';
import { FIELD_LINE } from '../lib/ui';
import { useAuthed, useWellbeing } from '../lib/queries';
import { AppIcon } from '../components/AppIcon';
import { Icon } from '../components/Icon';
import { ArrowUpRight } from 'lucide-react';
import { EmergenceSlot } from '../components/EmergenceSlot';
import { AreaRankTagSlot, StartHereSlot } from '../components/AreaPanelSlot';
import { todayLocal, weekday } from '../lib/date';
import { sayStatus } from '../lib/sayStatus';
import { ErrorLine } from '../components/ErrorLine';
import { Fold } from '../components/Fold';
import { barWords } from '../lib/chartWords';

/** Five areas of a life on one screen, each part opening the place where you act on it. */
export function Life() {
  const q = useAuthed(['life'], api.life);
  const d = q.data;
  const wb = useWellbeing();
  const [minutes, setMinutes] = useState('30');
  const move = useMutation({
    mutationFn: () => api.log('move', { date: todayLocal(), value: Number(minutes) || 30 }),
    onSuccess: () => {
      sayStatus('Minutes logged.');
      return q.refetch();
    },
  });

  return (
    <Screen>
      <header className="pt-lg">
        <BackLink to="/apps">Apps</BackLink>
        <h1 className="text-large-title">Life</h1>
        {/* The middle sentence from sm only (2026-11-30, light text on a phone); the promise stays at every width. */}
        <p className="mt-xs m-0 text-subhead text-ink-soft">
          Physical, financial, mental, emotional and spiritual, scored from what you already log.<span className="hidden sm:inline"> Tap any part to go where you act on it.</span> Only you see this.
        </p>
        {/* While the score loads, a block of the hero's height holds its place (and one of the charts' fold row under it), so nothing under
            them jumps when it lands (the hero is 301px stacked on a phone and 184px side by side from sm). */}
        {q.isPending && (
          <Busy label="Loading your life score" className="mt-md">
            <Skeleton className="h-[301px] w-full rounded-card sm:h-[184px]" />
          </Busy>
        )}
        {d && (
          <Hero color="var(--color-r4)" deep="var(--deep-lover_partner)" className="mt-md" character="lover_partner" mood={d.overall >= 60 ? "excited" : d.overall >= 40 ? "happy" : "sleepy"}>
            <p className="m-0 text-eyebrow uppercase opacity-90">Life score</p>
            {/* A phone stacks the word and its line under the gauge, so they keep the card's width instead of a sliver beside it. */}
            <div className="mt-xs flex flex-col items-start gap-xs sm:flex-row sm:items-center sm:gap-md">
              <Gauge value={d.overall / 100} size={128} stroke={14} color="var(--color-on-fill)" track="rgba(255,255,255,0.3)" label={`Overall ${d.overall} of 100`}>
                <span className="text-figure-lg type-figure">{d.overall}</span>
              </Gauge>
              <div className="min-w-0">
                <p className="m-0 text-title1">{d.label}</p>
                <p className="prose-long mt-xs m-0 text-prose opacity-90">The average of the five areas. Parts with nothing logged do not count against{'\u00a0'}you.</p>
              </div>
            </div>
          </Hero>
        )}
      </header>

      {/* Start here (2026-11-29, the life plan's step 4), right under the hero since 2026-12-01 (round 12, the load audit's item 11, r11-34):
          the area ranked first today, its reason and its next step. Nothing until the plan has answered, nothing with no plan, and nothing
          for someone with a band (StartHere draws nothing for them: the five areas never reorder their work; their area cards keep
          LIFE_AREA_ORDER, each rank tag carrying the order their band set, the lead's call). */}
      {d && <StartHereSlot />}

      {/* The two weekly charts in one closed fold (round 12, item 11), its hint the week's biggest move, so the page opens on the score,
          where to start and the five areas. While the score loads, a row of the fold's height holds its place. */}
      {q.isPending && !wb.data && <Skeleton className="mt-md h-[44px] w-full rounded-tile" />}
      {(d || wb.data) && (
        <Fold className="mt-md" title="This week, as charts" hint={d ? biggestMove(d.areas) : undefined}>
          <div className="flex flex-col gap-md">
            {d && (
              <section className="rounded-card bg-card p-md shadow-toy-soft" aria-label="The five areas this week">
                <div className="flex items-baseline justify-between gap-sm">
                  {/* Kept whole up to the comma, so a narrow phone breaks it there (the rectangle rule). */}
                  <p className="m-0 text-headline">
                    <span className="inline-block">The five areas,</span> <span className="inline-block">this week</span>
                  </p>
                  <p className="m-0 text-caption text-ink-soft">
                    <span className="inline-block size-[10px] rounded-pill bg-r2" aria-hidden="true" /> down on last week
                  </p>
                </div>
                <div className="mt-sm">
                  <PillBars allLabels values={d.areas.map((a) => a.score)} max={100} labels={d.areas.map((a) => LIFE_AREAS[a.key].name)} colors={d.areas.map((a) => (Math.round(a.trend) < 0 ? 'var(--color-r2)' : RELATIONSHIP_BY_KEY[LIFE_AREAS[a.key].relationship].color))} color="var(--color-r4)" label={`Score per area: ${barWords(d.areas.map((a) => LIFE_AREAS[a.key].name), d.areas.map((a) => a.score))}`} height={120} />
                </div>
                <p className="mt-sm m-0 text-caption text-ink-soft">
                  {d.areas.filter((a) => Math.round(a.trend) !== 0).map((a) => `${LIFE_AREAS[a.key].name} ${Math.round(a.trend) > 0 ? 'up' : 'down'} ${Math.abs(Math.round(a.trend))}`).join(', ') || 'Same as last week so far.'}
                </p>
              </section>
            )}
            {wb.data && (
              <section className="rounded-card bg-card p-md shadow-toy-soft" aria-label="Sleep, calm and mood this week">
                <p className="m-0 text-headline">This week, day by day</p>
                <p className="mt-xs m-0 text-caption text-ink-soft">
                  Sleep, calm and mood as scores out of a hundred.<span className="hidden sm:inline"> The physical, mental and emotional areas are built from these.</span>
                </p>
                <div className="mt-sm">
                  <MultiLine
                    series={[
                      { values: wb.data.week.map((w) => (w.sleep === null ? null : (Math.max(4, Math.min(8, w.sleep)) - 4) * 25)), color: 'var(--color-r6)', label: 'Sleep' },
                      { values: wb.data.week.map((w) => (w.stress === null ? null : ((5 - w.stress) / 4) * 100)), color: 'var(--color-r2)', label: 'Calm' },
                      { values: wb.data.week.map((w) => (w.mood === null ? null : ((w.mood - 1) / 4) * 100)), color: 'var(--color-r3)', label: 'Mood' },
                    ]}
                    max={100}
                    labels={wb.data.week.map((w) => weekday(w.date))}
                    allLabels
                    height={160}
                    label="Sleep, calm and mood as scores out of a hundred for the last seven days"
                    empty="Log a night, a stress level or a mood and the lines appear."
                  />
                </div>
              </section>
            )}
          </div>
        </Fold>
      )}

      {q.isError && (
        <ErrorLine e="Could not load your dashboard. Try again in a moment." className="span-all mt-md" />
      )}

      {/* Each area's own numbers come with the score (the spacing pass, 2026-11-07: they had sat under Emerging, as if they were its cards);
          then By period, and Emerging after the numbers, as on every screen. */}
      {d?.areas.map((a) => (
        <AreaCard key={a.key} area={a} />
      ))}
      <PeriodPanel id="life-period" parts={['daily', 'notToDo', 'wellbeing', 'journal', 'finance', 'school']} />
      {/* Always shown here, as on Home (the founder, 2026-11-06: "previously there was emergence in life app, add it back"). */}
      <EmergenceSlot app="life" max={2} always />

      {/* Log movement, a fold that adds (2026-12-01, round 12, item 11): it keeps the id "move", so a part's link (/life#move, the
          Movement part) lands on it and opens it. */}
      <Fold id="move" className="mt-lg" title="Log movement" adds>
        <p className="m-0 text-subhead text-ink-soft">
          A walk, a run, a class.<span className="hidden sm:inline"> Minutes count toward the physical area, a hundred and fifty a week for full marks.</span>
        </p>
        <form
          className="mt-sm flex gap-xs"
          onSubmit={(e) => {
            e.preventDefault();
            move.mutate();
          }}
        >
          <input type="number" inputMode="numeric" required min={1} max={600} value={minutes} onChange={(e) => {
            // A new number is a new log: the button reads Add minutes again.
            move.reset();
            setMinutes(e.target.value);
          }} aria-label="Minutes" className={`${FIELD_LINE} min-w-0 flex-1`} />
          <Button type="submit" disabled={move.isPending}>
            {move.isSuccess ? 'Logged' : 'Add minutes'}
          </Button>
        </form>
        <ErrorLine e={move.error} className="mt-xs" />
      </Fold>
    </Screen>
  );
}

function AreaCard({ area }: { area: LifeArea }) {
  const meta = LIFE_AREAS[area.key];
  const rel = RELATIONSHIP_BY_KEY[meta.relationship];
  const trend = Math.round(area.trend);
  const tracked = area.parts.filter((p) => p.score !== null);
  const untracked = area.parts.filter((p) => p.score === null);
  return (
    <section className="mt-lg" aria-labelledby={`area-${area.key}`}>
      <div data-pillar={rel.key} className="rounded-card p-md" style={{ background: `var(--soft-${rel.key})` }}>
        <div className="flex items-center gap-sm">
          <Ring value={area.score / 100} size={72} stroke={8} color={rel.color} track="color-mix(in oklab, var(--color-ink) 14%, transparent)" label={`${meta.name} ${area.score} of 100`}>
            <span className="text-title3 type-figure">{area.score}</span>
          </Ring>
          <div className="min-w-0 flex-1">
            {/* On a laptop the title and its link share the top row, the link at the right. Its box is one title line tall and centres on
                it, so its 44px tap area never pushes the lines below down. Below that width the middle column is too narrow for both: the
                link went under the title, between it and its own line, so it sits at the card's foot instead (the spacing pass, 2026-11-07). */}
            <div className="flex items-center justify-between gap-x-sm">
              <h2 id={`area-${area.key}`} className="m-0 flex min-w-0 items-center gap-xs text-title2">
                <AppIcon name={meta.icon} size={24} />
                {meta.name}
              </h2>
              {/* Its rank today (the life plan, 2026-11-29): beside the title on a laptop, at the foot's left below it, where the row has room. */}
              <span className="hidden h-[26px] shrink-0 items-center lg:inline-flex">
                <AreaRankTagSlot area={area.key} />
              </span>
              <div className="ml-auto hidden h-[26px] shrink-0 items-center lg:flex">
                <AreaLink area={area} />
              </div>
            </div>
            {/* Each part up to a comma kept whole, so a narrow phone breaks the line there and never leaves a short one (the rectangle rule). */}
            <p className="m-0 text-subhead text-ink-soft">
              {meta.blurb.split(', ').map((part, i, all) => (
                <span key={part}>
                  {i > 0 && ' '}
                  <span className="inline-block">{i < all.length - 1 ? `${part},` : part}</span>
                </span>
              ))}
            </p>
            {trend !== 0 && (
              <p className="m-0 text-caption font-semibold" style={{ color: `var(--deep-${rel.key})` }}>
                {trend > 0 ? `up ${trend}` : `down ${Math.abs(trend)}`} on last week
              </p>
            )}
          </div>
          <Avatar relationship={rel.key} size={40} decorative still />
        </div>
        {/* The parts with a score, then the parts with nothing logged yet in one quiet fold (2026-12-01, round 12, item 11), so a card is as
            long as what it holds. */}
        {tracked.length > 0 && <PartList parts={tracked} color={rel.color} />}
        {untracked.length > 0 && (
          <Fold className={tracked.length > 0 ? 'mt-xs' : 'mt-sm'} title={`${untracked.length} more, not tracked yet`} closeLabel={`Close ${meta.name}'s parts not tracked yet`}>
            <PartList parts={untracked} color={rel.color} flush />
          </Fold>
        )}
        {/* It wraps, so on a 360px phone a long tag ("Second to work on") beside "Open emotional tools" drops the link whole to its own
            line at the right, never breaking it after its second word (2026-11-29, the step-4 review). */}
        <div className="mt-xs flex flex-wrap items-center justify-end gap-sm lg:hidden">
          <AreaRankTagSlot area={area.key} className="mr-auto" />
          <AreaLink area={area} />
        </div>
      </div>
    </section>
  );
}

/** An area's parts, each a link to where you act on it, with its score and a bar. */
function PartList({ parts, color, flush = false }: { parts: LifeArea['parts']; color: string; flush?: boolean }) {
  return (
    <ul className={`${flush ? '' : 'mt-sm '}flex list-none flex-col gap-xs p-0 m-0`}>
      {parts.map((p) => (
        <li key={p.label}>
          <Link to={p.path} className="group toy toy-soft flex items-center gap-sm rounded-tile bg-card p-sm" title={p.hint}>
            <span className="min-w-0 flex-1">
              <span className="block text-card-title">{p.label}</span>
              <span className="block text-card-note text-ink-soft">{p.value}</span>
            </span>
            <span className="w-[96px] shrink-0">
              <span className="block text-right text-caption text-ink-soft">{p.score === null ? 'no data' : p.score}</span>
              <span className="mt-xs block h-[6px] overflow-hidden rounded-pill bg-line" aria-hidden="true">
                <span className="block h-full rounded-pill" style={{ width: `${p.score ?? 0}%`, background: color }} />
              </span>
            </span>
            <Icon icon={ArrowUpRight} size={18} strokeWidth={3} className="transition-transform motion-safe:group-hover:translate-x-xs motion-safe:group-hover:-translate-y-xs shrink-0 text-ink-mute" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The fold's hint (round 12, item 11): the area that moved most since last week, or that nothing moved. */
function biggestMove(areas: readonly LifeArea[]): string {
  const top = areas.reduce<LifeArea | null>((best, a) => (Math.abs(Math.round(a.trend)) > Math.abs(Math.round(best?.trend ?? 0)) ? a : best), null);
  if (!top) return 'Same as last week so far';
  const n = Math.round(top.trend);
  return `${LIFE_AREAS[top.key].name} ${n > 0 ? 'up' : 'down'} ${Math.abs(n)}`;
}

function AreaLink({ area }: { area: LifeArea }) {
  const meta = LIFE_AREAS[area.key];
  const rel = RELATIONSHIP_BY_KEY[meta.relationship];
  return (
    <Link to={meta.path} className="inline-flex min-h-[44px] items-center text-subhead font-semibold underline-offset-4 hover:underline" style={{ color: `var(--deep-${rel.key})` }}>
      Open {meta.name.toLowerCase()} tools
    </Link>
  );
}
