import { RELATIONSHIP_BY_KEY } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { LIFE_AREA_ORDER, LIFE_AREAS } from './life.ts';
import type { LifeAreaKey } from './life.ts';
import { levelByValue, placementFlags } from './session.ts';
import type { ReviewPlanPart } from './periods.ts';
import { checkIsDue, levelAbove, lifePlanProgress, lifePlanView, rankSaysWhy, rankWord } from './lifePlan.ts';
import type { LifePlanProgress, LifePlanView } from './lifePlan.ts';
import { movesOf, moveTag, moveWords } from './lifePlanMap.ts';
import type { CoachLifePlan } from './coaching.ts';
import { levelLineFor } from './levelLines.ts';
import { BAND_RANK_REASON, isBandKey, planFromBand } from './band.ts';
import type { MarkerStep } from './band.ts';
// A band's path (2026-12-01, round 12, workflow C): the marker as a side, the only form a coach or AI chat reads. A leaf, so no cycle.
import { MARKER_SIDE_WORDS, markerSide } from './bandPath.ts';

// ---------------------------------------------------------------------------
// The one life plan, read across the app (2026-11-30, the life plan's step 6 of 6; the founder: "ideally everything in the super app should
// be interconnected and talk to each other and be accessible to each other both by user and by data"). Two readings of the plan in words,
// worked out once on the server: what AI chat may read of it (`lifePlanForAi`, the assistant's and the Companion's `read_life_plan`), and the
// part of a review that says what the plan did inside the review's period (`reviewPlanFor`, kept in the review's snapshot). Pure and tested
// (lifePlanWords.test.ts). A subpath export, `@kreators/shared/lifePlanWords`, read by the API only (no screen imports it, so it is in no
// chunk of the web app); it reads the engine and the life map's view, and nothing in the barrel imports it, so no cycle.
// ---------------------------------------------------------------------------

// Who opens the plan to AI chat (2026-11-30, the founder's yes to "one clear switch on the life map itself, Let AI chat read my life plan,
// off by default"): `users.ai_life_plan` alone (migration 0216; LIFE_PLAN_AI_SWITCH and LIFE_PLAN_AI_READ in the barrel's assistant.ts), read
// by the assistant's toolsOn and GET /session's door. It replaced the rule that both the Life map and the Life map answers tables be shown
// to AI chat; those two switches open only their own rows. The plan is still read only by a model that keeps nothing, since its ranks lean
// on Life's scores from mood, sleep and stress. Who already had both tables shown got the new switch on in the migration.

/**
 * A reason line from the live part of an area's rank (what was logged this week, or that nothing was): built from Life's summary, which reads
 * the journal's tagged feelings, mood, sleep, stress and money whatever app is on or table is shown, so AI chat never gets it (2026-11-30, the
 * review of steps 5 and 6). The words are areaPriority's own.
 */
const liveReason = (line: string): boolean => (line.startsWith('From ') && / score is \d+ of 100\.$/.test(line)) || line.startsWith('Nothing logged for ');
/**
 * An area’s reason as a coach or AI chat reads it: never one made from what was logged (`liveReason`), and never the band finder’s "Suggested
 * from your band." (2026-12-01, round 12, workflow B: a coach and AI chat never read the word band until workflow C opens it behind today’s
 * switches), so a band plan’s area says its rank alone.
 */
const sharedReason = (r: { lead: string; reasons: readonly string[] }): string => [r.lead, ...r.reasons].find((x) => x && !liveReason(x) && x !== BAND_RANK_REASON) ?? '';
/**
 * An area's reason as its coach reads it (the round-10 review, 2026-11-30): `areaPriority` words each reason for the person ("You rated it
 * the biggest struggle."), and on the coach's page "you" is the coach, so the student is "they": "They rated it the biggest struggle.",
 * "First on what matters most to them.", "On their map, Family drops below Courage."
 */
export const aboutThem = (line: string): string =>
  line
    .replace(/^You /, 'They ')
    .replace(/ to you\.$/, ' to them.')
    .replace(/^On your map\b/, 'On their map');

const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const areaName = (a: LifeAreaKey) => LIFE_AREAS[a].name;
const levelName = (v: number | null | undefined) => (typeof v === 'number' ? (levelByValue(v)?.name ?? '') : '');
const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const listOf = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** What AI chat reads of the life plan: plain sentences only, never the walk's ticks, the example lines or a score on its own. */
export interface LifePlanForAi {
  about: string;
  /** The five areas in their one order (LIFE_AREA_ORDER), each with today's rank and the reason that says most. */
  areas: string[];
  /** Every relationship that needs work, in the plan's order, with where it is now and its next step up. */
  needsWork: string[];
  focus: string;
  /** What moved between the last two checks, each with the check's day. */
  moves: string[];
  nextCheck: string;
  /**
   * The band they work on and where they sit inside it, as a side (2026-12-01, round 12, workflow C; the founder's plan: coaches and AI chat
   * "see your band and marker only"): "They work on Family now, with Yourself alongside. Inside it, they are turning." Never the circle, a
   * pick, a carried line, a reflection or a marker step's name. Absent with no band.
   */
  band?: string;
}

/** The band in one line for AI chat (workflow C): the plan's band and Yourself alongside, then the side, never a step's name. */
export function bandLineForAi(stage: { band: RelationshipKey; marker: MarkerStep | null }): string {
  const plan = planFromBand(stage.band);
  const head = plan.alongside ? `They work on ${relName(stage.band)} now, with ${relName(plan.alongside)} alongside.` : `They work on ${relName(stage.band)} now.`;
  return stage.marker === null ? head : `${head} Inside it, they are ${MARKER_SIDE_WORDS[markerSide(stage.marker)]}.`;
}

/**
 * The life plan as AI chat reads it (2026-11-30): the five areas in the founder's order with their ranks and lead reasons, every relationship
 * that needs work with its next step up (in that relationship's own words when there are some), the focus, the latest moves and the next
 * check. Never the scale's answers (which feelings were ticked where), the example lines or their marks, the ideal day or the way through a
 * pyramid. `focus` is the person's confirmed focus (the onboard map's), `today` their own day. Null with no check yet. `band` is the open band
 * stage (2026-12-01, round 12, workflow C; `view.bandStage` unless given): the band and its side, in `band`.
 */
export function lifePlanForAi(view: LifePlanView, focus: readonly RelationshipKey[], today: string, band: LifePlanView['bandStage'] = view.bandStage ?? null): LifePlanForAi | null {
  if (view.checks < 1) return null;
  const ranked = view.areas.some(rankSaysWhy);
  const areas = ranked
    ? LIFE_AREA_ORDER.map((a) => view.areas.find((r) => r.area === a))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .map((r) => `${areaName(r.area)}: ${rankWord(r.rank)} of five to work on. ${sharedReason(r)}`.trim())
    : ['The five areas tie today: nothing the person said, logged or placed ranks one above another yet.'];
  const needsWork = view.problems.map((p) => {
    const placed = view.inputs.placements.find((x) => x.relationship === p.relationship);
    const f = placed ? placementFlags(placed) : { floor: p.floor, core: p.floor };
    const now = f.floor === f.core ? `${levelName(f.floor)}, under stress and most days` : `${levelName(f.floor)} under stress, ${levelName(f.core)} most days`;
    const up = levelAbove(f.floor);
    const own = up ? levelLineFor(p.relationship, up.value) : null;
    const step = up ? `Next step up: ${up.name}.${own ? ` For them it sounds like: “${own}”` : ''}` : 'It is at the top of the map.';
    return `${relName(p.relationship)}: ${now}. ${step}`;
  });
  // A band plan (2026-12-01, round 12, workflow B) has no map placements and no moves yet. Its needs list says so in one neutral line (fix-b2),
  // so an empty list is never read as "none needs work"; the word band is never in it.
  const banded = Boolean(view.inputs.band);
  const placedCount = view.inputs.placements.filter((p) => !view.inputs.away.includes(p.relationship)).length;
  if (needsWork.length === 0)
    needsWork.push(banded ? 'None listed: their newest check doesn’t place any relationship on the map.' : placedCount ? 'None: every relationship on the map is at Courage or above.' : 'Nothing is placed on the map yet.');
  // Never a rank's move: the ranks a check kept lean on Life's scores, which AI chat is not given (see `liveReason`).
  const moved = (view.movement?.events ?? []).filter((e) => e.kind !== 'rank');
  const on = view.lastCheck ?? '';
  const moves = banded
    ? []
    : moved.length
      ? moved.map((e) => `${on ? `${on}: ` : ''}${moveWords(e)} (${moveTag(e).word.toLowerCase()}).`)
      : [view.checks <= 1 ? 'Moves show after the next check.' : 'Nothing moved between the last two checks.'];
  const due = checkIsDue(view, today);
  // A band user's Pillars has no pillar cards: the due card sits above the bands (2026-12-01, round 12, workflow C).
  const where = banded || band ? 'above the bands on Pillars' : 'above their pillar cards on Pillars';
  const nextCheck = due
    ? `The monthly check is due now${view.dueOn && view.dueOn < today ? `, since ${view.dueOn}` : ''}. They do it with Do your monthly check, ${where}.`
    : view.nextCheck
      ? `The next monthly check is on ${view.nextCheck}.`
      : 'No next check is set yet.';
  return {
    about: `Their life plan from the strategy session, as it stands on ${today}. ${view.checks === 1 ? 'One check so far.' : `${view.checks} checks so far, the last on ${on || 'an earlier day'}.`} Rank 1 is the area to work on first.`,
    areas,
    needsWork,
    focus: focus.length ? `Their focus: ${listOf(focus.map(relName))}.` : 'No focus picked yet.',
    moves,
    nextCheck,
    ...(band && isBandKey(band.band) ? { band: bandLineForAi(band) } : {}),
  };
}

/**
 * The life plan as a coach reads it (2026-11-30, the founder's yes to "let a coach see them behind that same switch": the Life map answers
 * part a student shares with one coach). Built here from the checks themselves, never from Life's summary (`summary: null`), so a rank and
 * its reason come only from what the student said (what matters most, how hard each area is) and placed on the map: Life's scores read mood,
 * sleep, stress, money and the journal's tagged feelings, which this part does not share. A reason made from what was logged is left out
 * as for AI chat (`liveReason`), and so is a rank's move, since a check kept its ranks with the scores of that day. Every relationship below
 * Courage on the newest check with its floor, its core and the next feeling up; and every other move between the checks, newest first.
 * Never the scale's ticks, the example lines or their marks, the ideal day, or the fears' and weights' words. `checks` newest first (one more
 * than PROGRESS_CHECKS when there are more), `dayOf` the student's own day of an instant, `monthly` the contract's next review. Null with
 * no check yet.
 */
export function lifePlanForCoach(input: {
  checks: Parameters<typeof lifePlanView>[0]['checks'];
  areas: Parameters<typeof lifePlanView>[0]['areas'];
  checkCount: number;
  dayOf: (at: string) => string;
  monthly?: string | null;
  /**
   * The open band stage (2026-12-01, round 12, workflow C): its band, its marker step and when it started (`band_stages.started_at`). The
   * coach reads the band and the side only, never a step's name.
   */
  band?: { band: RelationshipKey; marker: MarkerStep | null; since: string } | null;
}): CoachLifePlan | null {
  const view = lifePlanView({ checks: input.checks, areas: input.areas, summary: null, checkCount: input.checkCount, dayOf: input.dayOf, monthly: input.monthly ?? null });
  if (view.checks < 1 || input.checks.length < 1) return null;
  const tied = !view.areas.some(rankSaysWhy);
  const areas = tied
    ? []
    : LIFE_AREA_ORDER.map((a) => view.areas.find((r) => r.area === a))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .map((r) => ({ area: r.area, rank: r.rank, lead: aboutThem(sharedReason(r)) }));
  const needsWork = view.problems.map((p) => {
    const placed = view.inputs.placements.find((x) => x.relationship === p.relationship);
    const f = placed ? placementFlags(placed) : { floor: p.floor, core: p.floor };
    return { relationship: p.relationship, floor: f.floor, core: Math.max(f.floor, f.core), next: levelAbove(f.floor)?.value ?? null };
  });
  const progress = lifePlanProgress(input.checks.map((c) => ({ ...c, kind: c.kind ?? '' })));
  // A band plan (2026-12-01, round 12, workflow B): no map moves; since workflow C its next check is the view's like any plan's.
  const banded = Boolean(view.inputs.band);
  const moves = banded
    ? []
    : movesOf(progress)
        .filter((m) => m.event.kind !== 'rank')
        .map((m) => ({ at: m.at, event: m.event }));
  // `mapless` (fix-b2, 2026-12-01) tells the coach's screen the empty lists mean no map, never that nothing needs work.
  const stage = input.band && isBandKey(input.band.band) ? { band: input.band.band, side: input.band.marker === null ? null : markerSide(input.band.marker), since: input.band.since } : null;
  return {
    checks: view.checks,
    lastCheck: view.lastCheck,
    nextCheck: view.nextCheck,
    tied,
    areas,
    needsWork: banded ? [] : needsWork,
    moves,
    more: progress.more,
    ...(banded ? { mapless: true as const } : {}),
    ...(stage ? { band: stage } : {}),
  };
}

/**
 * The life plan inside one review's period (2026-11-30, the founder: "this movement should get accounted for and shown when progress
 * occurs"): each area's rank at the period's start (the newest check before its first day) and at its end (the newest check on or before its
 * last day), and every move the checks inside it found, newest first, in the life map's words. From the checks GET /session/progress reads
 * (`checks` newest first); `dayOf` turns a check's instant into the person's own day. Null when no check was made by the period's end, so a
 * review from before the plan says nothing of it.
 */
export function reviewPlanFor(progress: Pick<LifePlanProgress, 'checks'>, period: { start: string; end: string }, dayOf: (at: string) => string, opts: { current?: boolean } = {}): ReviewPlanPart | null {
  const dated = progress.checks.map((c) => ({ c, day: dayOf(c.at) }));
  const byEnd = dated.filter((x) => x.day <= period.end);
  if (byEnd.length === 0) return null;
  const inside = byEnd.filter((x) => x.day >= period.start);
  // A check whose ranks all tie (nothing said, logged or placed told the areas apart) kept the usual order only, so it says no rank: no
  // screen shows that order as a priority (the step-4 rule, `rankSaysWhy`). A kept rank holds points, struggle and score, never what matters.
  // A band check (2026-12-01, round 12, workflow B) keeps the band’s order, every area at the same points: that order is still a priority the
  // person was shown, so it tells. A start and an end are compared only when both are band checks or neither is: a rank never "moves" across
  // the change from the old way of finding where you are to the band.
  const told = (c: LifePlanProgress['checks'][number]) =>
    Boolean(c.ranks?.length) && (Boolean(c.band) || !c.ranks!.every((r) => r.points === c.ranks![0]!.points && r.struggle === null && r.score === null));
  const after = byEnd.find((x) => told(x.c));
  const before = dated.find((x) => x.day < period.start && told(x.c) && Boolean(x.c.band) === Boolean(after?.c.band));
  const rankAt = (x: (typeof dated)[number] | undefined, a: LifeAreaKey) => x?.c.ranks?.find((r) => r.area === a)?.rank ?? null;
  // A period still running has no end yet: its last ranks are the last check's (2026-11-30, the review of steps 5 and 6).
  const atEnd = opts.current ? 'at your last check' : 'at the end';
  const yours = inside.length > 1 ? 'your checks' : 'your check';
  const areas = LIFE_AREA_ORDER.map((area) => {
    const start = rankAt(before, area);
    const end = rankAt(after, area);
    const name = areaName(area);
    const text =
      end === null
        ? ''
        : start === null
          ? `${name}: ${rankWord(end)} after ${yours}.`
          : start === end
            ? `${name}: ${rankWord(end)} at the start and ${atEnd}.`
            : `${name}: ${rankWord(start)} at the start, ${rankWord(end)} ${atEnd}.`;
    return { area, start, end, text };
  }).filter((a) => a.end !== null);
  const moves = inside.flatMap((x) =>
    x.c.moved.map((e) => {
      const tag = moveTag(e);
      return { day: x.day, text: cap(moveWords(e)), tag: tag.word, tone: tag.tone };
    }),
  );
  return { checks: inside.length, areas, moves };
}
