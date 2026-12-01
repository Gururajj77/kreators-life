import { LIFE_AREA_ORDER, LIFE_AREAS, levelByValue, MAP_BAND_META, MODULES, RELATIONSHIP_BY_KEY, RELATIONSHIPS, SCORE_LABEL, SCORECARD, weightWord, type Assessment, type Fear, type Insecurity, type RelationshipKey, type SessionResponse } from '@kreators/shared';
import { areaHome, checkIsDue, EXAMPLE_MARKS, rankSaysWhy, rankWord, ranksInOrder, type AreaInputs, type ExampleMark, type LifePlanProgress } from '@kreators/shared/lifePlan';
import { idealMoves } from '@kreators/shared/lifePlanCards';
import {
  areaFilledLine,
  areasFilled,
  areasHint,
  charted,
  daysHint,
  exampleSetLine,
  exampleSets,
  exampleSetTitle,
  examplesHint,
  firstCheckLine,
  focusHint,
  levelSeries,
  moveTag,
  movesOf,
  moveWords,
  nowLine,
  rankedAreas,
  rankLine,
  restLines,
  spanWords,
  stepsUp,
  walkHint,
  walkRows,
  wayHint,
  wayTaskLink,
  type DatedMove,
  type ExampleSet,
  type PillarWay,
  type StepUp,
} from '@kreators/shared/lifePlanMap';
import { levelLineFor } from '@kreators/shared/levelLines';
import { soundsHint, SOUND_LINE_BY_KEY, SOUND_LINE_KEYS, SOUND_MARKS, type SessionWords, type Sounds } from '@kreators/shared/sessionSounds';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Star } from 'lucide-react';
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../lib/api';
import { lifePlanApi, lifePlanKey, PLAN_STALE_MS, readAgain, useSessionWords } from '../lib/lifePlanApi';
import { useSession } from '../lib/store';
import { evenGrid, evenTile } from '../lib/bento';
import { lazyNamed } from '../lib/lazy';
import { clockOf, longDate } from '../lib/date';
import { useModules } from '../lib/modules';
import { isLifePlanKey, isSessionDayKey, useAuthed, useMe, useRereadLifePlan } from '../lib/queries';
import { AppIcon } from './AppIcon';
import { Avatar } from './Avatar';
import { Sparkline } from './Charts';
import { ErrorLine } from './ErrorLine';
import { Fold } from './Fold';
import { Icon } from './Icon';
import { LevelSteps } from './LevelSteps';
import { ScoreRow } from './LifeMap';
import { Ring } from './Ring';
import { RowCard } from './RowCard';
import { Section } from './Section';
import { Busy, Skeleton } from './Skeleton';
import { StatusTag } from './StatusTag';
import { WayForm } from './session/WayForm';

// ---------------------------------------------------------------------------
// The life map's three new parts (2026-11-29, the life plan's step 3; the rules are @kreators/shared/lifePlanMap): where you are now and the
// next step up, how you have moved between checks, and what you filled. One lazy chunk, drawn inside the life map (LifeMapPanel). The plan
// (GET /session?plan=1&ways=1, which spends Life's reads) is asked for only once the life map is near the screen, and the history
// (GET /session/progress) only once the movement part is, and only when there are two checks or more. Owner only, like the whole session.
// ---------------------------------------------------------------------------

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
// The session's areas card, for Change the order under What matters most (2026-12-01): fetched once that fold opens, so the life map's chunk
// never carries it or the chat parts it draws with.
const AreaCard = lazyNamed(() => import('./session/AreaCard'), 'AreaCard');

/** True once the element has come within a screen or so of the window, and then for good. */
function useNear<T extends Element>(): [(el: T | null) => void, boolean] {
  const [el, setEl] = useState<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el || near) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver((seen) => {
      if (seen.some((e) => e.isIntersecting)) setNear(true);
    }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [el, near]);
  return [setEl, near];
}
/**
 * The plan and the way up each pillar, one read for the life map's parts (react-query shares it). On the plan's five-minute rest like every
 * other reader of its key (2026-12-01, round 12, the lead's to-do list: before, the client's 30-second default read Life's twelve reads again
 * on a mount here sooner than `useLifePlan` would), still switched on only once the part is near the window and there is a session.
 */
function usePlan(date: string, near: boolean) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: lifePlanKey(date), queryFn: () => lifePlanApi.planWays(date), enabled: Boolean(token) && near, staleTime: PLAN_STALE_MS, refetchOnMount: readAgain, refetchOnWindowFocus: readAgain, refetchOnReconnect: readAgain });
}

// ---------------------------------------------------------------------------
// Where you are now, and the next step up
// ---------------------------------------------------------------------------

/** A link row inside a card: its words at the left, the arrow at the right, 44px tall. */
function WayRow({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="group toy toy-soft flex min-h-[44px] items-center gap-sm rounded-tile bg-paper px-sm py-xs text-subhead">
        <span className="min-w-0 flex-1">{children}</span>
        <Icon icon={ArrowUpRight} size={16} className="read-arrow shrink-0 text-ink-mute" />
      </Link>
    </li>
  );
}

/** One relationship that needs work: where it is now, the next feeling up in its own words, and the way there through its own pyramid. */
function StepCard({ step, way }: { step: StepUp; way: PillarWay | null }) {
  const k = step.relationship;
  const up = step.next;
  // A task with a day opens on Daily; one with no day (Not scheduled yet) is on no tab of Daily, so it opens its pillar page's Tasks to do.
  const first = way?.task ? wayTaskLink(k, way.task) : null;
  return (
    <li data-pillar={k} className="rounded-tile bg-card p-sm shadow-toy-soft">
      <div className="flex items-start gap-sm">
        <Avatar relationship={k} size={36} decorative still />
        <span className="min-w-0 flex-1">
          <span className="block text-card-title">{relName(k)}</span>
          <span className="block text-card-note text-ink-soft">{nowLine(step)}</span>
        </span>
      </div>
      {up && (
        <p className="mt-xs m-0 rounded-tile bg-paper p-sm text-subhead">
          <span className="font-semibold">Next step up: {up.name}.</span> <span className="text-ink-soft">“{levelLineFor(k, up.value) ?? up.sounds}”</span>
        </p>
      )}
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0" aria-label={`The way up for ${relName(k)}`}>
        {way?.valueGoal || way?.project ? (
          <WayRow to={`/realm/${k}`}>
            {way.valueGoal && (
              <span className="block">
                <span className="text-ink-soft">Value goal: </span>
                {way.valueGoal.title}
              </span>
            )}
            {way.project && (
              <span className="block">
                <span className="text-ink-soft">Project: </span>
                {way.project.title}
              </span>
            )}
          </WayRow>
        ) : (
          <WayRow to={`/realm/${k}`}>Set up its pyramid</WayRow>
        )}
        {way?.task && first ? (
          <WayRow to={first.to}>
            <span className="text-ink-soft">{first.lead}</span>
            {way.task.title}
          </WayRow>
        ) : way?.project ? (
          <WayRow to={`/realm/${k}?add=1`}>Add a task to that project</WayRow>
        ) : null}
      </ul>
    </li>
  );
}

/**
 * Where each relationship is now (2026-11-29): every one that needs work, in the plan's order, with its floor and core by name, the next
 * feeling up and the way there; then a plain line for the ones at Courage or above, not on the map or set aside; then the five areas in their
 * one order, each with its rank today and the reason that says most about it, each opening its own app (`areaHome`).
 */
export function LifePlanNow({ date, assessment }: { date: string; assessment: Assessment }) {
  const [ref, near] = useNear<HTMLDivElement>();
  const q = usePlan(date, near);
  const { modules } = useModules();
  const isOn = (key: string) => modules.some((m) => m.key === key && m.on);
  const plan = q.data?.plan;
  // The newest check's placements and set-aside list, the ones `problems` came from, so every line here reads one map (the onboard
  // assessment's only for an answer from before they rode with the plan).
  const steps = plan ? stepsUp(plan, plan.inputs.placements ?? assessment.placements, plan.inputs.away ?? assessment.away ?? []) : null;
  const rest = steps ? restLines(steps) : [];
  return (
    <div ref={ref}>
      <Section id="life-map-now-heading" title="Where you are now" lede="What needs work, one step up for each, and your five areas as they rank today.">
        {!plan || !steps ? (
          q.isError ? (
            <ErrorLine e="Where you are now did not load. Try again in a moment." />
          ) : (
            <Busy label="Loading where you are now" className="flex flex-col gap-xs">
              <Skeleton className="h-[132px] w-full" />
              <Skeleton className="h-[88px] w-full" />
            </Busy>
          )
        ) : (
          <>
            {steps.needs.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-xs p-0">
                {steps.needs.map((s) => (
                  <StepCard key={s.relationship} step={s} way={q.data?.ways?.find((w) => w.relationship === s.relationship) ?? null} />
                ))}
              </ul>
            )}
            {rest.length > 0 && (
              <ul className={`${steps.needs.length ? 'mt-sm' : ''} m-0 flex list-none flex-col gap-xs p-0 text-subhead text-ink-soft`}>
                {rest.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <h3 className="mt-md m-0 text-title3">Your five areas today</h3>
            {/* Once the person put all five in order the ranks are theirs and stay (2026-12-01); only a suggested order moves with what is logged. */}
            <p className="mt-xs m-0 text-subhead text-ink-soft">{plan.areas.some((r) => r.ordered) ? 'In your own order. Each opens the app that looks after it.' : 'Ranks move as what you log changes. Each opens the app that looks after it.'}</p>
            <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
              {ranksInOrder(plan.areas).map((r) => {
                const area = LIFE_AREAS[r.area];
                const home = areaHome(r.area, isOn);
                const app = home ? MODULES.find((m) => m.key === home.app)?.name : null;
                return (
                  <li key={r.area} data-pillar={area.relationship}>
                    <RowCard
                      to={home?.path}
                      lead={
                        <span aria-hidden="true" className="flex size-[36px] shrink-0 items-center justify-center rounded-pill" style={{ background: `var(--soft-${area.relationship})` }}>
                          <AppIcon name={area.icon} size={20} />
                        </span>
                      }
                      // The rank sits at the right of the title's own row, so the reason under it keeps the whole column beside the icon: as the
                      // card's corner it held the column to about 100px on a phone, four lines (2026-11-29).
                      title={
                        <span className="flex items-start justify-between gap-xs">
                          <span className="min-w-0">{area.name}</span>
                          <StatusTag tone="calm">{cap(rankWord(r.rank))} to work on</StatusTag>
                        </span>
                      }
                      sub={r.lead || r.reasons[0]}
                      facts={app ? <span className="text-caption text-ink-soft">Opens {app}</span> : null}
                    />
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// How you have moved
// ---------------------------------------------------------------------------

/** How many moves show before "Show more". */
const MOVES_SHOWN = 6;

function MoveList({ progress }: { progress: LifePlanProgress }) {
  return <MovesShown moves={movesOf(progress)} empty="Nothing moved between your checks yet." />;
}

/**
 * Moves between checks, newest first, each with its tag and date, six then Show N more: the life map's list, and (2026-11-30) a coach's view
 * of a student's plan, which hands in its own moves and its own empty line.
 */
export function MovesShown({ moves, empty }: { moves: readonly DatedMove[]; empty: string }) {
  const [moreOpen, setMoreOpen] = useState(false);
  if (moves.length === 0) return <p className="m-0 text-subhead text-ink-soft">{empty}</p>;
  const row = (m: (typeof moves)[number], i: number) => {
    const tag = moveTag(m.event);
    return (
      // The tag at the left, the words over their date beside it: one shape at every width, so the date never drops onto a line alone.
      <li key={`${m.checkId}-${i}`} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
        <StatusTag tone={tag.tone}>{tag.word}</StatusTag>
        <span className="min-w-0 flex-1">
          <span className="block text-subhead">{moveWords(m.event)}</span>
          <span className="block whitespace-nowrap text-caption text-ink-soft">{longDate(m.at)}</span>
        </span>
      </li>
    );
  };
  const more = moves.slice(MOVES_SHOWN);
  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-xs p-0" aria-label="What moved, newest first">
        {moves.slice(0, MOVES_SHOWN).map(row)}
      </ul>
      {more.length > 0 && (
        <Fold title={moreOpen ? 'Show fewer' : `Show ${more.length} more`} open={moreOpen} onOpenChange={setMoreOpen} closeLabel="Close the earlier moves" className="mt-xs">
          <ul className="m-0 flex list-none flex-col gap-xs p-0">{more.map((m, i) => row(m, i + MOVES_SHOWN))}</ul>
        </Fold>
      )}
    </>
  );
}

/** The columns of the charts' grid, by the block's own width: one on a phone and a tablet, two from a 48rem column. */
const CHART_COLS = { base: 1, '@3xl': 2 } as const;

function MovedBody({ progress }: { progress: LifePlanProgress }) {
  const keys = charted(progress);
  // Only the areas some check kept a rank for: checks made before ranks were kept (migration 0196) have none, and then the fold is not drawn,
  // since an empty list is not drawn either and the fold would open onto nothing.
  const areaRows = rankedAreas(progress);
  return (
    <>
      <MoveList progress={progress} />
      {(keys.length > 0 || areaRows.length > 0) && (
        <div className="mt-sm flex flex-col gap-xs">
          {/* No hint beside these two titles (2026-11-29): each chart's legend says under stress and most days, and beside a hint a phone broke
              the title mid-phrase ("check by / check"); alone it is one line. */}
          {keys.length > 0 && (
            <Fold title="Each relationship, check by check">
              <div className="@container">
                <div className={`grid gap-xs ${evenGrid(keys.length, CHART_COLS)}`}>
                  {keys.map((k, i) => (
                    <div key={k} className={evenTile(i, keys.length, CHART_COLS)}>
                      <LevelSteps relationship={k} points={levelSeries(progress, k)} />
                    </div>
                  ))}
                </div>
              </div>
            </Fold>
          )}
          {areaRows.length > 0 && (
            <Fold title="Your five areas, check by check">
              <ul className="m-0 flex list-none flex-col gap-xs p-0">
                {areaRows.map(({ area: key, ranks }) => {
                  const area = LIFE_AREAS[key];
                  return (
                    <li key={key} data-pillar={area.relationship} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                      <span className="min-w-0 flex-1">
                        <span className="block text-headline">{area.name}</span>
                        <span className="block text-card-note text-ink-soft">{rankLine(ranks)}</span>
                      </span>
                      {/* Higher is nearer first: a rank of 1 sits at the top. */}
                      <Sparkline values={ranks.map((x) => (x === null ? null : 6 - x))} max={5} color={`var(--deep-${area.relationship})`} width={88} height={32} />
                    </li>
                  );
                })}
              </ul>
            </Fold>
          )}
        </div>
      )}
      {progress.more && <p className="mt-xs m-0 text-caption text-ink-soft">Showing your last twelve checks.</p>}
    </>
  );
}

/**
 * How you have moved (2026-11-29): with one check, one line says when movement will show; from two, every move between the checks, newest
 * first and dated (up marked good, down said plainly), then each relationship's floor and core over the checks and the five areas' ranks.
 */
export function LifePlanMoved({ date }: { date: string }) {
  const [ref, near] = useNear<HTMLDivElement>();
  const plan = usePlan(date, near);
  const checks = plan.data?.plan.checks ?? 0;
  const q = useAuthed(['session', 'progress'], lifePlanApi.progress, near && checks >= 2);
  const lede = !plan.data ? 'What moved between your checks.' : checks <= 1 ? firstCheckLine(plan.data.plan.nextCheck, longDate, checkIsDue(plan.data.plan, date)) : 'Each check keeps where you were, so every step shows here.';
  return (
    <div ref={ref} id="life-map-moved" className="scroll-mt-[64px]">
      <Section id="life-map-moved-heading" title="How you have moved" lede={lede}>
        {plan.isError ? (
          <ErrorLine e="Your checks did not load. Try again in a moment." />
        ) : !plan.data ? (
          <Busy label="Loading how you have moved">
            <Skeleton className="h-[88px] w-full" />
          </Busy>
        ) : checks <= 1 ? null : q.data ? (
          <MovedBody progress={q.data} />
        ) : q.isError ? (
          <ErrorLine e="Your checks did not load. Try again in a moment." />
        ) : (
          <Busy label="Loading how you have moved" className="flex flex-col gap-xs">
            <Skeleton className="h-[56px] w-full" />
            <Skeleton className="h-[56px] w-full" />
          </Busy>
        )}
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// What you filled
// ---------------------------------------------------------------------------

type ExamplesModule = typeof import('@kreators/shared/levelExamples');
let examplesLoaded: ExamplesModule | null = null;
let examplesLoading: Promise<ExamplesModule> | null = null;
/** The example lines are their own chunk, fetched the first time this fold opens and kept for the tab; a failed fetch can be tried again. */
function loadExamples(): Promise<ExamplesModule> {
  examplesLoading ??= import('@kreators/shared/levelExamples').then(
    (m) => (examplesLoaded = m),
    (e: unknown) => {
      examplesLoading = null;
      throw e;
    },
  );
  return examplesLoading;
}
const MARK_TONE: Record<ExampleMark, 'info' | 'calm' | 'neutral'> = { often: 'info', sometimes: 'calm', not_really: 'neutral' };
const markName = (m: ExampleMark) => EXAMPLE_MARKS.find((x) => x.key === m)?.name ?? '';

/** Each set of three examples, as marked, with what the marks decided. */
function ExampleSets({ sets }: { sets: ExampleSet[] }) {
  const [lines, setLines] = useState<ExamplesModule | null>(examplesLoaded);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (lines) return;
    let live = true;
    setFailed(false);
    loadExamples().then(
      (m) => live && setLines(m),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [lines, tries]);
  if (failed)
    return (
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <p className="m-0 text-subhead" role="alert">
          The examples did not load.
        </p>
        <button type="button" onClick={() => setTries((n) => n + 1)} className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
          Try again
        </button>
      </div>
    );
  if (!lines)
    return (
      <Busy label="Loading the examples" className="flex flex-col gap-xs">
        {sets.map((s) => (
          <Skeleton key={`${s.relationship}-${s.key}`} className="h-[120px] w-full" />
        ))}
      </Busy>
    );
  return (
    <ul className="m-0 flex list-none flex-col gap-xs p-0">
      {sets.map((s) => {
        const said = lines.examplesFor(s.relationship, s.key);
        return (
          <li key={`${s.relationship}-${s.key}`} data-pillar={s.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <h3 className="m-0 text-headline">{exampleSetTitle(s)}</h3>
            <p className="mt-xs m-0 text-card-note text-ink-soft">{exampleSetLine(s)}</p>
            {said && (
              <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
                {said.map((line, i) => (
                  <li key={line} className="flex flex-wrap items-start justify-between gap-x-sm gap-y-xs">
                    <span className="min-w-0 flex-[1_1_14rem] text-subhead">“{line}”</span>
                    <StatusTag tone={MARK_TONE[s.marks[i]!]}>{markName(s.marks[i]!)}</StatusTag>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** One fact on a day's card: a small label over its value. */
function DayFact({ label, value }: { label: string; value: string }) {
  return (
    <li>
      <span className="block text-caption text-ink-soft">{label}</span>
      <span className="block text-subhead">{value}</span>
    </li>
  );
}

/** An average score as stars out of five: a score out of ten is two points a star (an older session rated in stars). */
function GaugeStars({ value, label, color }: { value: number | null; label: string; color: string }) {
  const stars = value === null ? null : Math.round((value / 2) * 10) / 10;
  return (
    <div className="flex flex-col items-center gap-xs rounded-tile bg-card p-sm shadow-toy-soft">
      <Ring value={stars === null ? 0 : stars / 5} size={64} stroke={7} color={color} label={`${label}, ${stars ?? 'not rated'} of 5 stars`}>
        <span className="inline-flex items-center gap-[2px] text-headline">
          {stars ?? '–'}
          <Icon icon={Star} size={14} filled color={color} />
        </span>
      </Ring>
      <span className="text-caption text-ink-soft">{label}</span>
    </div>
  );
}
const avg = (vals: (number | undefined)[]) => {
  const v = vals.filter((x): x is number => typeof x === 'number');
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};

/**
 * What you said in the short strategy session (2026-11-30): what weighed most, then each line asked with how often it sounded like you (or
 * Skipped), bottom up. Read from the newest check's own answers (`plan.inputs.sounds`, by key) and the Worker's words (GET /session/words).
 * The owner's alone: a coach's and AI chat's readings of the plan never carry it.
 */
function SaidSounds({ sounds, words }: { sounds: Sounds; words: SessionWords | null }) {
  if (!words) {
    return (
      <Busy label="Loading what you said" className="flex flex-col gap-xs">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-[44px] w-full" />
        ))}
      </Busy>
    );
  }
  const picks = words.weighing.filter((w) => sounds.weighing.includes(w.key)).map((w) => w.label);
  const asked = SOUND_LINE_KEYS.filter((k) => sounds.marks[k] || (sounds.skipped ?? []).includes(k));
  const groups = RELATIONSHIPS.map((r) => ({ k: r.key, lines: asked.filter((x) => SOUND_LINE_BY_KEY[x]?.relationship === r.key) })).filter((g) => g.lines.length > 0);
  return (
    <div className="flex flex-col gap-xs">
      <div className="rounded-tile bg-card p-sm shadow-toy-soft">
        <p className="m-0 text-eyebrow uppercase text-ink-soft">What weighed most</p>
        <p className="mt-xs m-0 text-subhead">{picks.length ? picks.map((p) => `${p}.`).join(' ') : 'Nothing big right then.'}</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-xs p-0">
        {groups.map((g) => (
          <li key={g.k} data-pillar={g.k} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <div className="flex items-center gap-sm">
              <Avatar relationship={g.k} size={28} decorative still />
              <span className="text-headline">{relName(g.k)}</span>
            </div>
            <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
              {g.lines.map((x) => {
                const m = sounds.marks[x];
                return (
                  <li key={x} className="flex flex-wrap items-start justify-between gap-x-sm gap-y-xs">
                    <span className="min-w-0 flex-[1_1_14rem] text-subhead">“{words.lines[x] ?? ''}”</span>
                    <StatusTag tone={m === 'often' ? 'info' : m === 'sometimes' ? 'calm' : 'neutral'}>{m ? (SOUND_MARKS.find((y) => y.key === m)?.name ?? '') : 'Skipped'}</StatusTag>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * What you filled (2026-11-29, the founder: "in your map show the data that was filled so that awareness is maintained by view"): each group
 * of answers as it was given, in a closed fold with a one-line summary beside its title, so the page stays short on a phone. A map placed one
 * by one (before the walk) shows what it has: where each was placed and its star ratings. What holds you back is changed here (Name what
 * holds you back, 2026-11-30); everything else only by running the session again.
 */
export function LifePlanFilled({ date, assessment: a }: { date: string; assessment: Assessment }) {
  const [ref, near] = useNear<HTMLDivElement>();
  const q = usePlan(date, near);
  const inputs = q.data?.plan.inputs ?? null;
  // The walk's spans from the newest check, the one its ticks came from (the onboard assessment's while the plan has not loaded or failed).
  const away = inputs?.away ?? a.away ?? [];
  const walked = Boolean(inputs?.scale);
  // A band check (2026-12-01, round 12, workflow B): no walk and no lines, but its five areas, in the order the band suggests until moved.
  const banded = Boolean(inputs?.band);
  // A check made with the short session's lines (2026-11-30): What you said shows what was said, in place of a walk worked out from it.
  const said = inputs?.sounds ?? null;
  const words = useSessionWords(Boolean(said));
  const qc = useQueryClient();
  const me = useMe();
  const rereadPlan = useRereadLifePlan();
  // Name what holds you back (2026-11-30): fears and what weighs, changed here through PUT /session/way, whose answer is the session kept now.
  // Guarded on both lists as the form read them (`from`), so a tab opened earlier answers 409 and reads them again (the verify pass, 2026-11-30).
  const wayOf = (res: SessionResponse) => (res.assessment ? { fears: res.assessment.fears, insecurities: res.assessment.insecurities } : null);
  // What weighs orders what needs work (`problemRelationships`), so after a save, or another tab's (a 409), the other session reads are read
  // again (never the day's own, just set or fetched), the plan is read again with its answer kept on screen (a reset folded this form away
  // with its Saved line and the keyboard's place; lib/queries.ts), and Home's brief, whose next step reads the plan, is marked stale.
  const afterWay = () => {
    void qc.invalidateQueries({ predicate: (x) => x.queryKey[0] === 'session' && !isLifePlanKey(x.queryKey) && !isSessionDayKey(x.queryKey, date) });
    void rereadPlan();
    void qc.invalidateQueries({ queryKey: ['brief'], refetchType: 'none' });
  };
  const saveWay = async (v: { fears: Fear[]; insecurities: Insecurity[] }, from: { fears: readonly Fear[]; insecurities: readonly Insecurity[] }) => {
    const res = await lifePlanApi.setWay({ ...v, from, date });
    qc.setQueryData(['session', date], res);
    afterWay();
    return wayOf(res);
  };
  const reloadWay = async () => {
    const res = await qc.fetchQuery({ queryKey: ['session', date], queryFn: () => api.session(date), staleTime: 0 });
    afterWay();
    return wayOf(res);
  };
  // Change the order (2026-12-01, the founder: "i cant change the order in the strategy session"; his answer 3: the person's order sticks):
  // the session's own AreaCard, inline under What matters most, saved through PUT /session/areas, which works on a signed plan too. It starts
  // from the person's own order when they gave all five, else from the order the plan suggests with the card untouched, so sending it with
  // no move keeps the one tap. Guarded on what this screen read (`from`): another tab's change answers 409, read again and said.
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderSaid, setOrderSaid] = useState('');
  const [orderError, setOrderError] = useState<unknown>(null);
  const orderSending = useRef(false);
  // The status line takes the keyboard's place after another tab's change (a 409): the card under the focused button is drawn again from
  // the order read now, so focus would fall to the page (the round-12 review).
  const orderSaidRef = useRef<HTMLParagraphElement>(null);
  const ownAreas = inputs?.areas ?? null;
  // An order a band suggested (`source: 'band'`) is never the person's own, so the card starts from it untouched (round 12, workflow B).
  const fromBand = ownAreas?.source === 'band';
  const ownFull = !fromBand && (ownAreas?.order.length ?? 0) === LIFE_AREA_ORDER.length;
  const suggestedOrder = q.data ? [...q.data.plan.areas].sort((x, y) => x.rank - y.rank).map((r) => r.area) : [];
  // A suggestion only when the ranks say something about the person; in a full tie the usual order is never offered as one (the round-12
  // review), so the card starts in it untouched, with Next.
  const orderSuggested = fromBand || (!ownFull && suggestedOrder.length === LIFE_AREA_ORDER.length && (q.data?.plan.areas.some(rankSaysWhy) ?? false));
  const orderStart: AreaInputs = {
    order: ownFull ? [...ownAreas!.order] : orderSuggested ? suggestedOrder : [],
    struggle: { ...(ownAreas?.struggle ?? {}) },
  };
  const saveOrder = async (v: AreaInputs) => {
    if (orderSending.current) return;
    orderSending.current = true;
    setOrderError(null);
    setOrderSaid('');
    try {
      // An empty order (a suggestion kept with no move) keeps the order already given; the server keeps it the same way.
      // An order the band suggested is sent only once moved: sent back untouched it would become the person's own.
      await lifePlanApi.setAreas({ order: v.order.length ? v.order : fromBand ? [] : (ownAreas?.order ?? []), struggle: v.struggle, from: ownAreas });
      setOrderOpen(false);
      await rereadPlan();
      void qc.invalidateQueries({ queryKey: ['brief'], refetchType: 'none' });
      setOrderSaid(v.order.length === LIFE_AREA_ORDER.length ? 'Saved. Your plan follows your order now.' : 'Saved.');
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        await rereadPlan();
        setOrderSaid('Changed somewhere else. Reloaded.');
        requestAnimationFrame(() => orderSaidRef.current?.focus({ preventScroll: true }));
      } else setOrderError(e);
    } finally {
      orderSending.current = false;
    }
  };
  const walk = walkRows(inputs?.scale ?? null, away, inputs?.placements ?? a.placements);
  const sets = exampleSets(inputs?.examples);
  const days = [
    {
      title: 'Your last day',
      facts: [
        { label: 'Up at', value: clockOf(a.realDay.wake) },
        { label: 'Lights out', value: clockOf(a.realDay.sleep) },
        ...(a.realDay.workStart && a.realDay.workEnd ? [{ label: 'Work', value: `${clockOf(a.realDay.workStart)} to ${clockOf(a.realDay.workEnd)}` }] : []),
        ...(a.realDay.gym ? [{ label: 'Gym', value: clockOf(a.realDay.gym) }] : []),
        ...(a.realDay.evening.trim() ? [{ label: 'Evenings', value: a.realDay.evening.trim() }] : []),
      ],
    },
    ...(a.idealDay
      ? [
          {
            title: 'Your ideal day',
            facts: [
              { label: 'Up at', value: clockOf(a.idealDay.wake) },
              { label: 'Lights out', value: clockOf(a.idealDay.sleep) },
              ...(a.idealDay.workStart && a.idealDay.workEnd ? [{ label: 'Work', value: `${clockOf(a.idealDay.workStart)} to ${clockOf(a.idealDay.workEnd)}` }] : []),
            ],
          },
        ]
      : []),
  ];
  // Two cards of words side by side only from a 32rem column (a phone and a tablet's column take one), by the block's own width.
  const dayCols = { base: 1, '@lg': 2 } as const;
  return (
    <div ref={ref}>
      <Section id="life-map-filled-heading" title="What you filled" lede="Your answers, as you gave them. Change what holds you back here, or run the session again.">
        {!q.data && !q.isError ? (
          <Busy label="Loading what you filled" className="flex flex-col gap-xs">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[44px] w-full" />
            ))}
          </Busy>
        ) : (
          <div className="flex flex-col gap-xs">
            {q.isError && <ErrorLine e="Some of your answers did not load. Try again in a moment." />}
            {(walked || said || banded) && (
              <Fold title="What matters most" hint={areasHint(inputs?.areas)}>
                <ul className="m-0 flex list-none flex-col gap-xs p-0" aria-label="The five areas, each with where you put it on what matters most">
                  {areasFilled(inputs?.areas).map((r) => (
                    <li key={r.area} data-pillar={LIFE_AREAS[r.area].relationship} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                      <span className="flex size-[36px] shrink-0 items-center justify-center rounded-pill text-headline type-figure" style={{ background: `var(--soft-${LIFE_AREAS[r.area].relationship})` }} aria-hidden="true">
                        {r.at ?? '–'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-headline">{LIFE_AREAS[r.area].name}</span>
                        <span className="block text-card-note text-ink-soft">{areaFilledLine(r)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {/* In the page before its words come, so they are said; it takes room only once it holds them. */}
                <p ref={orderSaidRef} tabIndex={-1} role="status" className="m-0 text-footnote text-ink-soft [&:not(:empty)]:mt-xs">
                  {orderSaid}
                </p>
                <Fold title="Change the order" open={orderOpen} onOpenChange={setOrderOpen} className="mt-sm">
                  <Suspense fallback={<Skeleton className="h-[480px] w-full" />}>
                    {/* Keyed on the order the person kept, never on the live suggestion: a read of the plan that moves the suggestion (a
                        mood logged in another tab, then a refocus) must not draw the card again and drop the moves in progress. Its titles
                        are h4s: the card sits two folds deep under What you filled (round-12 review). */}
                    <AreaCard key={JSON.stringify(ownAreas ?? null)} initial={orderStart} suggested={orderSuggested} headingLevel={4} intake={me.data?.user.intake ?? null} identities={me.data?.user.identities ?? []} onSend={(v: AreaInputs) => void saveOrder(v)} />
                  </Suspense>
                  {orderError !== null && <ErrorLine e={orderError} className="mt-xs" />}
                </Fold>
              </Fold>
            )}
            {said && (
              <Fold title="What you said" hint={soundsHint(said)}>
                <SaidSounds sounds={said} words={words.data ?? null} />
                {words.isError && <ErrorLine e="The lines did not load. Try again in a moment." className="mt-xs" />}
              </Fold>
            )}
            {!said && !banded && (
            <Fold title={walked ? 'Your map walk' : 'Your map'} hint={walkHint(walk)}>
              <ul className="m-0 flex list-none flex-col gap-xs p-0">
                {walk.map((w) => (
                  <li key={w.relationship} data-pillar={w.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
                    {/* The name keeps its width and the span takes the rest at the right, wrapping inside its own box, so it never drops onto a line alone. */}
                    <div className="flex items-center gap-sm">
                      <Avatar relationship={w.relationship} size={28} decorative still />
                      <span className="shrink-0 text-headline">{relName(w.relationship)}</span>
                      <span className="min-w-0 flex-1 text-right text-subhead text-ink-soft">{w.state === 'away' ? 'Set aside' : w.state === 'unplaced' ? 'Not on the map this time' : spanWords(w.floor!, w.core!)}</span>
                    </div>
                    {w.bands.length > 0 && (
                      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0 text-subhead" aria-label={`The feelings you ticked for ${relName(w.relationship)}`}>
                        {w.bands.map((b) => (
                          <li key={b.band}>
                            <span className="text-ink-soft">{MAP_BAND_META[b.band].name}: </span>
                            {b.levels.map((v) => levelByValue(v)?.name).join(', ')}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </Fold>
            )}
            {walked && (
              <Fold title="The examples" hint={examplesHint(sets)}>
                {sets.length ? <ExampleSets sets={sets} /> : <p className="m-0 text-subhead text-ink-soft">Nothing was placed at Inner light or higher, so no examples were asked.</p>}
              </Fold>
            )}
            <Fold title="What gets in the way" hint={wayHint(a.fears, a.insecurities)}>
              {a.fears.length + a.insecurities.length === 0 ? (
                <p className="m-0 text-subhead text-ink-soft">Nothing named. That is a fine answer.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-xs p-0">
                  {/* What was named over how much it drives or weighs, one shape at every width, so the second never drops onto a line alone. */}
                  {a.fears.map((f) => (
                    <li key={`f-${f.text}`} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                      <Avatar relationship={f.relationship} size={24} decorative still />
                      <span className="min-w-0 flex-1">
                        <span className="block text-subhead">{f.text}</span>
                        <span className="block text-caption text-ink-soft">{f.drives === 'yes' ? 'Drives decisions' : f.drives === 'sometimes' ? 'Sometimes drives them' : 'Does not drive them'}</span>
                      </span>
                    </li>
                  ))}
                  {a.insecurities.map((it, i) => (
                    <li key={`i-${it.text}-${i}`} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                      <Avatar relationship={it.relationship} size={24} decorative still />
                      <span className="min-w-0 flex-1">
                        <span className="block text-subhead">{it.text}</span>
                        <span className="block text-caption text-ink-soft">Weighs {weightWord(it.weight).toLowerCase()}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Fold title="Name what holds you back" adds className="mt-sm">
                <WayForm key={a.id} initial={{ fears: a.fears, insecurities: a.insecurities }} onSave={saveWay} onReload={reloadWay} />
              </Fold>
            </Fold>
            <Fold title="Your two days" hint={daysHint(a.realDay, a.idealDay)}>
              <div className="@container">
                <div className={`grid gap-xs ${evenGrid(days.length, dayCols)}`}>
                  {days.map((d, i) => (
                    <div key={d.title} className={`rounded-tile bg-card p-sm shadow-toy-soft ${evenTile(i, days.length, dayCols)}`}>
                      <h3 className="m-0 text-headline">{d.title}</h3>
                      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
                        {d.facts.map((f) => (
                          <DayFact key={f.label} label={f.label} value={f.value} />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-xs m-0 text-subhead text-ink-soft">{a.idealDay ? idealMoves(a.realDay, a.idealDay).join(' ') : 'No ideal day was given in this session.'}</p>
            </Fold>
            <Fold title="Your focus" hint={focusHint(a.focus)}>
              {a.focus.length === 0 ? (
                <p className="m-0 text-subhead text-ink-soft">No focus picked yet.</p>
              ) : (
                <>
                  <p className="m-0 text-subhead text-ink-soft">The pillars your plan is built around.</p>
                  <ul className="mt-xs m-0 flex list-none flex-wrap gap-xs p-0 fill-row-all">
                    {a.focus.map((k) => (
                      <li key={k} data-pillar={k}>
                        <Link to={`/realm/${k}`} className="toy flex min-h-[36px] md:min-h-[44px] tap-pad items-center justify-center gap-xs rounded-pill px-sm text-subhead font-medium" style={{ background: RELATIONSHIP_BY_KEY[k].color, color: RELATIONSHIP_BY_KEY[k].text }}>
                          <Avatar relationship={k} size={24} decorative still />
                          {RELATIONSHIP_BY_KEY[k].name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Fold>
            {Object.keys(a.scores).length > 0 && (
              <Fold title="Your star ratings" hint="From a session rated in stars">
                <div className="grid grid-cols-3 gap-xs">
                  <GaugeStars value={avg(SCORECARD.health.map((k) => a.scores[k]))} label="Health" color="var(--deep-self)" />
                  <GaugeStars value={avg(SCORECARD.wealth.map((k) => a.scores[k]))} label="Wealth" color="var(--deep-servant_leader)" />
                  <GaugeStars value={avg(RELATIONSHIPS.map((r) => a.scores[r.key]))} label="Relationships" color="var(--deep-friendship)" />
                </div>
                <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
                  {SCORECARD.health.map((k) => (
                    <ScoreRow key={k} label={SCORE_LABEL[k]} value={a.scores[k]} color="var(--deep-self)" />
                  ))}
                  {SCORECARD.wealth.map((k) => (
                    <ScoreRow key={k} label={SCORE_LABEL[k]} value={a.scores[k]} color="var(--deep-servant_leader)" />
                  ))}
                  {RELATIONSHIPS.map((r) => (
                    <ScoreRow key={r.key} label={r.name} value={a.scores[r.key]} color={r.color} />
                  ))}
                </ul>
              </Fold>
            )}
          </div>
        )}
      </Section>
    </div>
  );
}
