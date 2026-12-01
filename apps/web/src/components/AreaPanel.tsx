import { LIFE_AREAS, RELATIONSHIP_BY_KEY, type LifeAreaKey, type RelationshipKey, type SessionResponse } from '@kreators/shared';
import { BAND_STATE_WORDS } from '@kreators/shared/band';
import { AREA_HOME, AREA_PILLARS } from '@kreators/shared/lifePlan';
import { areaFacts, areaPillarSteps, areaRankLede, areaRankOf, hasPlan, rankTagWords, rankTells, startHere, startHereOnHome, type AreaPillarStep } from '@kreators/shared/lifePlanAreas';
import { rankLine, rankSeries } from '@kreators/shared/lifePlanMap';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { lifePlanApi, useLifePlan } from '../lib/lifePlanApi';
import { useModules } from '../lib/modules';
import { useAuthed } from '../lib/queries';
import { AppIcon } from './AppIcon';
import { Avatar } from './Avatar';
import { Sparkline } from './Charts';
import { ErrorLine } from './ErrorLine';
import { Fold } from './Fold';
import { Icon } from './Icon';
import { Section, SeeAll } from './Section';
import { Busy, Skeleton } from './Skeleton';
import { StatusTag } from './StatusTag';

// ---------------------------------------------------------------------------
// The five areas in their own apps, and Start here (2026-11-29, the life plan's step 4; the rules are @kreators/shared/lifePlanAreas). One
// lazy chunk for four parts: the area panel in each area's home app (Fitness, Finance, Stress, Mood, Mindfulness), Life's Start here card and
// its rank tags, and Home's Start here line in the daily brief. All of them read one query (`useLifePlan`, the life map's own key), fetched
// only once one of them is drawn, so never in a screen's first paint and never inside Home's or Life's own reads. Owner only, like the session.
// ---------------------------------------------------------------------------

const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
/** The person's apps that are on (Home's rule: a widget belongs to its app). */
function useIsOn() {
  const { modules } = useModules();
  return (key: string) => modules.some((m) => m.key === key && m.on);
}
/** Where the life map lists the five areas as they rank today. */
const LIFE_MAP_AREAS = '/tower#life-map-now-heading';
/** The panel's room while the plan loads: its title and lead card, then one card a pillar (about 370px with one and 690px with three on a phone, the step-4 review). */
const PANEL_TOP_PX = 210;
const PILLAR_CARD_PX = 160;

/** A link row inside a card: its words at the left, the arrow at the right, 44px tall. */
function WayLink({ to, on = 'paper', className = '', children }: { to: string; on?: 'paper' | 'card'; className?: string; children: ReactNode }) {
  // On a paper row the link is a card, on a card it is paper, so it always shows its edge.
  return (
    <Link to={to} className={`group toy toy-soft flex min-h-[44px] items-center gap-sm rounded-tile ${on === 'paper' ? 'bg-card' : 'bg-paper'} px-sm py-xs text-subhead ${className}`}>
      <span className="min-w-0 flex-1">{children}</span>
      <Icon icon={ArrowUpRight} size={16} className="read-arrow shrink-0 text-ink-mute" />
    </Link>
  );
}

/**
 * Whether the onboard row came from the band finder (2026-12-01, round 12), read from the session answer `useLifePlan` already holds (it
 * re-renders this part when that lands), so Start here never holds a room it then gives back.
 */
function useBanded(date: string): boolean {
  const qc = useQueryClient();
  return Boolean(qc.getQueryData<SessionResponse>(['session', date])?.assessment?.band);
}

/** One pillar that holds the area up: where it is now and its next step up (two sentences, each kept whole), then the way there. */
function PillarStepRow({ step }: { step: AreaPillarStep }) {
  const k = step.relationship;
  return (
    <li data-pillar={k} className="rounded-tile bg-card p-sm shadow-toy-soft">
      <div className="flex items-center gap-sm">
        <Avatar relationship={k} size={36} decorative still />
        <span className="min-w-0 flex-1 text-card-title">{relName(k)}</span>
        {step.state === 'needs' && <StatusTag tone="warm">Needs work</StatusTag>}
        {/* With a band (2026-12-01, round 12): each pillar's place on the band's path, in words. */}
        {step.state === 'band' && step.band && <StatusTag tone="calm">{BAND_STATE_WORDS[step.band]}</StatusTag>}
      </div>
      {/* A band's state is the tag above alone (2026-12-01, fix-b2): its step line says the same words, so it is left out. */}
      {step.state !== 'band' && (
        <p className="mt-xs m-0 text-card-note text-ink-soft">
          {step.now && <span className="inline-block">{step.now}</span>} <span className="inline-block">{step.step}</span>
        </p>
      )}
      {step.way && (
        <WayLink to={step.way.to} on="card" className="mt-xs">
          <span className="text-ink-soft">{step.way.lead}</span>
          {step.way.title}
        </WayLink>
      )}
    </li>
  );
}

/** The area's rank at each check, read (GET /session/progress, shared with the life map) only once its fold is opened. */
function RankHistory({ area }: { area: LifeAreaKey }) {
  const q = useAuthed(['session', 'progress'], lifePlanApi.progress);
  if (q.isError) return <ErrorLine e="Its ranks did not load. Try again in a moment." />;
  if (!q.data) {
    return (
      <Busy label="Loading its ranks">
        <Skeleton className="h-[64px] w-full" />
      </Busy>
    );
  }
  // Only the checks made the same way as the newest one (2026-12-01, fix-b2): a band check's order is never set against an older check's ranks,
  // the rule reviewPlanFor keeps.
  const side = Boolean(q.data.checks[0]?.band);
  const ranks = rankSeries({ ...q.data, checks: q.data.checks.filter((c) => Boolean(c.band) === side) }, area);
  const line = rankLine(ranks);
  if (!line) return <p className="m-0 text-subhead text-ink-soft">Your checks kept no ranks yet. The next one will.</p>;
  return (
    <div className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
      <p className="m-0 min-w-0 flex-1 text-subhead">{line}</p>
      {/* Higher is nearer first: a rank of 1 sits at the top. */}
      <Sparkline values={ranks.map((x) => (x === null ? null : 6 - x))} max={5} color={`var(--deep-${LIFE_AREAS[area].relationship})`} width={88} height={32} />
    </div>
  );
}

/**
 * The area panel in an area's home app (2026-11-29): its rank today and the reason that says most, what the person said and its live score
 * (each left out when the reason already says it), the pillars that hold it up with each one's next step up and the way there, and its rank
 * check by check in a closed fold. With no plan yet, one quiet line inviting the strategy session; while the plan loads, its room.
 */
export function AreaPanel({ area }: { area: LifeAreaKey }) {
  const { plan, has, failed } = useLifePlan();
  const meta = LIFE_AREAS[area];
  if (failed || has === null) return null;
  if (!has) {
    return (
      <p className="mt-lg m-0 text-footnote text-ink-soft">
        The{' '}
        <Link to="/session" className="underline underline-offset-4">
          strategy session
        </Link>{' '}
        ranks your five areas and shows where your {meta.name.toLowerCase()} area fits.
      </p>
    );
  }
  const view = plan.data?.plan;
  if (!view) {
    // About the panel's own height (the title and the lead card, then a card a pillar), so what sits under it hardly moves when it lands.
    return (
      <Busy label={`Loading your ${meta.name.toLowerCase()} area`} className="mt-lg">
        <Skeleton className="w-full rounded-card" style={{ height: PANEL_TOP_PX + PILLAR_CARD_PX * AREA_PILLARS[area].length }} />
      </Busy>
    );
  }
  const r = hasPlan(view) ? areaRankOf(view, area) : null;
  if (!r) return null;
  const facts = areaFacts(r);
  const steps = areaPillarSteps(area, view, plan.data?.ways ?? []);
  // A ranking that rests on nothing the person said, logged or placed is the usual order alone: no ordinal is said for it.
  return (
    <Section id={`area-plan-${area}`} title={`Your ${meta.name.toLowerCase()} area`} lede={rankTells(view) ? areaRankLede(r.rank) : undefined} action={<SeeAll to={LIFE_MAP_AREAS}>Life map</SeeAll>}>
      <div data-pillar={meta.relationship} className="rounded-card bg-card p-md shadow-toy-soft">
        <p className="m-0 text-body">{r.lead || r.reasons[0]}</p>
        {facts.length > 0 && (
          <ul className="fill-row-all mt-xs m-0 flex list-none flex-wrap gap-xs p-0" aria-label="What you said and logged">
            {/* Each tag fills its share of the line, as fill-row-all's pills do, so a wide card never leaves one tag stranded mid-line. */}
            {facts.map((f) => (
              <li key={f.key} className="flex">
                <StatusTag tone={f.key === 'score' ? 'info' : 'calm'} className="flex-1 justify-center">
                  {f.text}
                </StatusTag>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* The rank's own history sits right under the rank it explains, never after the pillars, where it would read as the last one's. */}
      {/* Not while the plan comes from the band finder (fix-b2): its ranks are the band's order, and moves across it are workflow C's. */}
      {view.checks >= 2 && !view.inputs.band && (
        <Fold title="Its rank, check by check" closeLabel={`Close the ${meta.name.toLowerCase()} rank by check`} className="mt-xs">
          <RankHistory area={area} />
        </Fold>
      )}
      {/* The pillars sit under the card, each a card of its own, so no card holds more than a few lines on a phone. */}
      <h3 className="mt-md m-0 text-headline">The pillars that hold it up</h3>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {steps.map((s) => (
          <PillarStepRow key={s.relationship} step={s} />
        ))}
      </ul>
    </Section>
  );
}

/**
 * Life's Start here card (2026-11-29), at the top of the five areas: the area ranked first today, the reason that says most and its next
 * step, which opens where it is done, with a link to the app the area lives in. The five cards under it keep their one order.
 */
export function StartHere() {
  const { date, plan, has, failed } = useLifePlan();
  const isOn = useIsOn();
  const banded = useBanded(date);
  if (failed || !has) return null;
  // Start here by area leaves for someone with a band (2026-12-01, round 12, the founder's answer 3: the five areas never reorder the work).
  if (banded || plan.data?.plan.inputs.band) return null;
  if (!plan.data) {
    return (
      <Busy label="Loading where to start" className="mt-lg">
        <Skeleton className="h-[176px] w-full rounded-card" />
      </Busy>
    );
  }
  const s = startHere(plan.data.plan, plan.data.ways ?? [], isOn);
  if (!s) return null;
  const meta = LIFE_AREAS[s.area];
  // On Life itself a link back to Life says nothing: only the area's own app (or the Life path it falls back to) is linked.
  const open = s.home && s.home.app !== 'life' ? s.home : null;
  return (
    <section className="mt-lg" aria-labelledby="life-start-heading">
      <div data-pillar={meta.relationship} className="rounded-card bg-card p-md shadow-toy-soft">
        <h2 id="life-start-heading" className="m-0 flex items-center gap-xs text-title2">
          <AppIcon name={meta.icon} size={24} />
          Start with {meta.name}
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">{s.lead}</p>
        {s.next.to ? (
          <WayLink to={s.next.to} on="card" className="mt-sm">
            {s.next.text}
          </WayLink>
        ) : (
          <p className="mt-sm m-0 text-subhead">{s.next.text}</p>
        )}
        {open && s.homeName && (
          <div className="mt-xs flex justify-end">
            <Link to={open.path} className="inline-flex min-h-[44px] items-center text-subhead font-semibold underline-offset-4 hover:underline" style={{ color: `var(--deep-${meta.relationship})` }}>
              Open {s.homeName}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

/** An area's rank today as a small tag on Life's area card ("First to work on"), or nothing with no plan. */
export function AreaRankTag({ area, className = '' }: { area: LifeAreaKey; className?: string }) {
  const { plan } = useLifePlan();
  const view = plan.data?.plan;
  // No tag while the ranking rests on nothing the person said, logged or placed: the five would read First to Fifth in the usual order.
  const r = view && hasPlan(view) && rankTells(view) ? areaRankOf(view, area) : null;
  if (!r) return null;
  return (
    <StatusTag tone="calm" className={className}>
      {rankTagWords(r.rank)}
    </StatusTag>
  );
}

/**
 * Home's Start here line (2026-11-29), in the daily brief under its next steps: the area ranked first today and its next step, opening the app
 * the area lives in. Only while Life or that area's app is on, and the plan is not even read while neither Life nor any area's app is.
 */
export function HomeStartHere() {
  const isOn = useIsOn();
  const could = isOn('life') || Object.values(AREA_HOME).some((h) => isOn(h.app));
  // The plan is never read for someone with a band (fix-b2, 2026-12-01): Start here leaves Home for them, so the read would draw nothing.
  const { date, plan, has, failed } = useLifePlan(could, { band: false });
  const banded = useBanded(date);
  if (!could || failed || !has || banded) return null;
  if (!plan.data) {
    // The room is held only while Life is on, when the line nearly always lands; with only an area's app on it may not (that app can be
    // off for the area ranked first), and a held room that then goes would shrink the brief. The line is the brief's last group either way.
    if (!isOn('life')) return null;
    return (
      <Busy label="Loading where to start" className="mt-sm">
        <Skeleton className="h-[88px] w-full" />
      </Busy>
    );
  }
  // No Start here by area on Home for someone with a band (2026-12-01, round 12: the five areas leave Home).
  if (plan.data.plan.inputs.band) return null;
  const s = startHere(plan.data.plan, plan.data.ways ?? [], isOn);
  if (!s || !s.home || !startHereOnHome(s.area, isOn)) return null;
  const rel = RELATIONSHIP_BY_KEY[LIFE_AREAS[s.area].relationship];
  return (
    <div className="mt-sm">
      <p className="m-0 text-eyebrow uppercase text-ink-soft">Start here</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0" aria-label="Start here">
        <li>
          {/* The line names the step, so it opens where the step is done, as Life's card does; a step that is the app itself opens the app. */}
          <Link to={s.next.to ?? s.home.path} className="toy toy-soft flex min-h-[44px] items-start gap-sm rounded-tile bg-paper p-sm">
            {/* The dot sits on the middle of the first line, as the brief's own lines draw it. */}
            <span className="flex h-[1lh] shrink-0 items-center text-subhead" aria-hidden="true">
              <span className="size-[10px] rounded-pill" style={{ background: rel.color }} />
            </span>
            {/* Two kept parts (2026-11-30): on a phone the area's name ends its own line on purpose, then the next step; wider, the two share
                a line while they fit and break between them when they do not. */}
            <span className="min-w-0 flex-1 text-subhead">
              <span className="block md:inline-block">{s.head}</span> <span className="md:inline-block">{s.next.text}</span>
            </span>
          </Link>
        </li>
      </ul>
    </div>
  );
}
