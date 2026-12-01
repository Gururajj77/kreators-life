import { RELATIONSHIP_BY_KEY, RELATIONSHIPS } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { LIFE_AREA_ORDER, LIFE_AREAS } from './life.ts';
import type { LifeAreaKey } from './life.ts';
import { COURAGE, levelByValue, MAP_BANDS, MAP_LEVELS, minutesLabel, placementFlags } from './session.ts';
import type { Fear, IdealDay, Insecurity, MapBand, MapLevel, Placement, RealDay } from './session.ts';
import { taskHiddenOn } from './tasks.ts';
import { EXAMPLE_LEVEL_KEYS, examplesConfirm, levelAbove, rankWord, struggleWord } from './lifePlan.ts';
import type { AreaInputs, ExampleAnswers, ExampleLevelKey, ExampleMark, LifePlanProgress, LifePlanView, MovementEvent } from './lifePlan.ts';
import { cleanScale, clockShift } from './lifePlanCards.ts';

// ---------------------------------------------------------------------------
// The life map's view of the life plan (2026-11-29, the founder's step 3: "in your map show the data that was filled so that awareness is
// maintained by view", "one should be able to have clarity on moving up based on where they are now, and this movement should get accounted
// for and shown when progress occurs"). What was filled, where each relationship is now and its next step up, the way there through its own
// pyramid, and what moved between checks. Pure and tested (lifePlanMap.test.ts). A subpath export, `@kreators/shared/lifePlanMap`, in the
// engine's chunk (`shared-life-plan`): it reads the rest of shared and the engine, and nothing in the barrel imports it, so no cycle. The
// API reads `pillarWays`; the screens are components/LifePlanMap.tsx (the life map) and components/PillarPlanLine.tsx (a pillar page).
// ---------------------------------------------------------------------------

const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const areaName = (a: LifeAreaKey) => LIFE_AREAS[a].name;
const levelName = (v: number | null | undefined) => (typeof v === 'number' ? (levelByValue(v)?.name ?? '') : '');
const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
/** Names in words: "A", "A and B", "A, B and C". */
const listOf = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
/** "1st", "2nd", "3rd", "4th", "5th": the person's own order number beside an area. */
export const ordinal = (n: number): string => {
  const v = n % 100;
  const tail = v >= 11 && v <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][v % 10] ?? 'th');
  return `${n}${tail}`;
};

// ---------------------------------------------------------------------------
// 1. What was filled, kept in view
// ---------------------------------------------------------------------------

export interface AreaFilled {
  area: LifeAreaKey;
  /** Where the person put it in what matters most, from 1, or null when they gave no order. */
  at: number | null;
  /** How many areas they put in order: 5, 1 (the one that matters most, tapped once, 2026-11-30) or 0. */
  of?: number;
  /** How hard they said it is, 1 to 5, or null. */
  struggle: number | null;
  /** True when the order is the band finder’s suggestion, not the person’s own (`AreaInputs.source`, 2026-12-01, round 12). */
  suggested?: boolean;
}
/** The five areas as the person filled them, always in LIFE_AREA_ORDER (the founder's order on screens), each with its own order number. */
export const areasFilled = (inputs: AreaInputs | null | undefined): AreaFilled[] =>
  LIFE_AREA_ORDER.map((area) => {
    const i = inputs?.order.indexOf(area) ?? -1;
    const s = inputs?.struggle[area];
    const row: AreaFilled = { area, at: i >= 0 ? i + 1 : null, of: inputs?.order.length ?? 0, struggle: typeof s === 'number' && s >= 1 && s <= 5 ? s : null };
    return inputs?.source === 'band' ? { ...row, suggested: true } : row;
  });
/** The line beside the fold's title: "Financial first, Emotional hardest". */
export function areasHint(inputs: AreaInputs | null | undefined): string {
  const rows = areasFilled(inputs);
  const first = rows.find((r) => r.at === 1);
  const hardest = rows.filter((r) => r.struggle !== null).sort((a, b) => b.struggle! - a.struggle!)[0];
  const hard = hardest ? (hardest.struggle! > 1 ? `${areaName(hardest.area)} hardest` : 'nothing is a struggle') : '';
  // The band finder’s order (2026-12-01, round 12): never said as the person’s first, since they did not put it there.
  if (inputs?.source === 'band') return ['Suggested from your band', hard].filter(Boolean).join(', ');
  const bits = [first ? `${areaName(first.area)} first` : '', hard].filter(Boolean);
  return bits.length ? cap(bits.join(', ')) : 'Not given';
}
/** The line under an area: "3rd on what matters. A big struggle." */
export function areaFilledLine(row: AreaFilled): string {
  // One area tapped (2026-11-30, the short strategy session): it matters most, the other four were not picked, and nothing was rated.
  if (row.of === 1) return [row.at ? 'Matters most.' : 'Not picked.', row.struggle ? `${struggleWord(row.struggle)}.` : ''].filter(Boolean).join(' ');
  // The band finder’s order (2026-12-01, round 12): "2nd in the order from your band. Not rated."
  if (row.suggested && row.at) return [`${ordinal(row.at)} in the order from your band.`, row.struggle ? `${struggleWord(row.struggle)}.` : 'Not rated.'].join(' ');
  const bits = [row.at ? `${ordinal(row.at)} on what matters.` : 'Not put in order.', row.struggle ? `${struggleWord(row.struggle)}.` : 'Not rated.'];
  return bits.join(' ');
}

export interface WalkRow {
  relationship: RelationshipKey;
  /** `placed` on the map, `away` (set aside) or `unplaced` (no feeling ticked for it this time). */
  state: 'placed' | 'away' | 'unplaced';
  /** The feelings ticked for it, by band top down (At ease first), each band’s highest first; empty bands left out. Empty for a map placed one by one. */
  bands: { band: MapBand; levels: number[] }[];
  /** Where it drops under stress and where it usually sits, after the evidence rule; null when not placed. */
  floor: number | null;
  core: number | null;
  /** Its floor is below Courage. */
  needsWork: boolean;
}
/**
 * The map walk as it was filled, one row a relationship in the seven’s order: the feelings ticked for it by band, and the floor and core the
 * map gave it (from `placements`, the life map's own, after `placementFlags`). With no scale (a map placed one by one, before 2026-11-29) the
 * bands are empty and the rows say where each was placed.
 */
export function walkRows(scale: Parameters<typeof cleanScale>[0], away: readonly RelationshipKey[], placements: readonly Placement[]): WalkRow[] {
  const clean = scale ? cleanScale(scale) : null;
  const top = [...MAP_BANDS].reverse();
  return RELATIONSHIPS.map((r) => {
    const placed = placements.find((p) => p.relationship === r.key);
    const f = placed ? placementFlags(placed) : null;
    if (away.includes(r.key)) return { relationship: r.key, state: 'away', bands: [], floor: null, core: null, needsWork: false };
    const ticks = clean ? MAP_LEVELS.filter((l) => clean[String(l.value)]?.includes(r.key)).map((l) => l.value) : [];
    const bands = top.map((band) => ({ band, levels: ticks.filter((v) => levelByValue(v)?.band === band).sort((a, b) => b - a) })).filter((b) => b.levels.length > 0);
    // No placement for it: not on the map this time. A placement with no tick (a pillar brought back from set aside keeps its Neutrality
    // until it is placed again, PUT /session/away) is placed, with no bands, as the plan, the bar above and Where you are now read it.
    if (!f) return { relationship: r.key, state: 'unplaced', bands, floor: null, core: null, needsWork: false };
    return { relationship: r.key, state: 'placed', bands, floor: f.floor, core: f.core, needsWork: f.floor < COURAGE };
  });
}
/** "Fear to Neutrality", or one name when both are the same level. */
export const spanWords = (floor: number, core: number): string => (floor === core ? levelName(core) : `${levelName(floor)} to ${levelName(core)}`);
/** The line beside the walk's fold title: "2 below Courage, 1 set aside". */
export function walkHint(rows: readonly WalkRow[]): string {
  const needs = rows.filter((r) => r.needsWork).length;
  const away = rows.filter((r) => r.state === 'away').length;
  const off = rows.filter((r) => r.state === 'unplaced').length;
  return [needs ? `${needs} below Courage` : 'None below Courage', away ? `${away} set aside` : '', off ? `${off} not on the map` : ''].filter(Boolean).join(', ');
}

export interface ExampleSet {
  relationship: RelationshipKey;
  key: ExampleLevelKey;
  marks: ExampleMark[];
  /** Two of the three happen, often or sometimes. */
  confirmed: boolean;
}
/** The example answers as they were marked, in the seven's order and the levels' order. */
export function exampleSets(examples: ExampleAnswers | null | undefined): ExampleSet[] {
  const out: ExampleSet[] = [];
  for (const r of RELATIONSHIPS) {
    const by = examples?.[r.key];
    if (!by) continue;
    for (const k of EXAMPLE_LEVEL_KEYS) {
      const marks = by[k];
      if (marks && marks.length === 3) out.push({ relationship: r.key, key: k, marks: [...marks], confirmed: examplesConfirm(marks) });
    }
  }
  return out;
}
/** A set's title: "Family at Inner light", or "Family, when it takes courage". */
export const exampleSetTitle = (s: Pick<ExampleSet, 'relationship' | 'key'>): string => (s.key === 'courage' ? `${relName(s.relationship)}, when it takes courage` : `${relName(s.relationship)} at ${levelName(Number(s.key))}`);
/** What the marks decided: "2 of 3 happen, so it stays at Inner light." or "1 of 3 happens, so it is held at Acceptance." */
export function exampleSetLine(s: ExampleSet): string {
  const n = s.marks.filter((m) => m === 'often' || m === 'sometimes').length;
  const said = `${n} of 3 ${n === 1 ? 'happens' : 'happen'}`;
  if (s.key === 'courage') return s.confirmed ? `${said}, so your rating stands.` : `${said}, so your rating was set lower.`;
  return s.confirmed ? `${said}, so it stays at ${levelName(Number(s.key))}.` : `${said}, so it is held at Acceptance for now.`;
}
/** The line beside the examples' fold title: "2 sets, 1 confirmed", or "None asked". */
export function examplesHint(sets: readonly ExampleSet[]): string {
  if (sets.length === 0) return 'None asked';
  const kept = sets.filter((s) => s.confirmed).length;
  return `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}, ${kept} confirmed`;
}
/** The line beside the fears' fold title: "2 fears, 1 that weighs", or "Nothing named". */
export function wayHint(fears: readonly Fear[], insecurities: readonly Insecurity[]): string {
  const f = fears.length;
  const i = insecurities.length;
  if (!f && !i) return 'Nothing named';
  return [f ? `${f} ${f === 1 ? 'fear' : 'fears'}` : '', i ? `${i} that ${i === 1 ? 'weighs' : 'weigh'}` : ''].filter(Boolean).join(', ');
}
/** The line beside the days' fold title: "Up 1 hr earlier, lights out 30 min earlier", "Times stay as they are" or "No ideal day given". */
export function daysHint(last: Pick<RealDay, 'wake' | 'sleep'>, ideal: Pick<IdealDay, 'wake' | 'sleep'> | null | undefined): string {
  if (!ideal) return 'No ideal day given';
  const say = (what: string, d: number | null) => (d === null || d === 0 ? '' : `${what} ${minutesLabel(Math.abs(d))} ${d < 0 ? 'earlier' : 'later'}`);
  const bits = [say('up', clockShift(last.wake, ideal.wake)), say('lights out', clockShift(last.sleep, ideal.sleep))].filter(Boolean);
  return bits.length ? cap(bits.join(', ')) : 'Times stay as they are';
}
/** The line beside the focus fold's title: "Family and Friends", or "None picked yet". */
export const focusHint = (focus: readonly RelationshipKey[]): string => (focus.length ? listOf(focus.map(relName)) : 'None picked yet');

// ---------------------------------------------------------------------------
// 2. Where each relationship is now, and the next step up
// ---------------------------------------------------------------------------

export interface StepUp {
  relationship: RelationshipKey;
  /** Where it drops under stress (the latest check's, below Courage) and where it usually sits. */
  floor: number;
  core: number;
  /** One feeling higher than the floor (`levelAbove`), or null at the top. */
  next: MapLevel | null;
  reason: string;
}
export interface StepsUp {
  /** Every relationship that needs work, in the plan's order (`problemRelationships`). */
  needs: StepUp[];
  /** Placed, not set aside, at Courage or above even under stress. */
  steady: RelationshipKey[];
  /** No feeling ticked for it this time. */
  unplaced: RelationshipKey[];
  /** Set aside for now. */
  away: RelationshipKey[];
}
/**
 * Where each relationship is now, in the plan's order to work on them: every one that needs work with its floor, its core (from the life
 * map's placements, after `placementFlags`) and the next feeling up from its floor; then the ones that hold at Courage or above, the ones not
 * on the map and the ones set aside, each in the seven's order.
 */
export function stepsUp(view: Pick<LifePlanView, 'problems'>, placements: readonly Placement[], away: readonly RelationshipKey[]): StepsUp {
  const flags = new Map(placements.map((p) => [p.relationship, placementFlags(p)]));
  const needs = view.problems
    .filter((p) => !away.includes(p.relationship))
    .map((p) => ({ relationship: p.relationship, floor: p.floor, core: Math.max(p.floor, flags.get(p.relationship)?.core ?? p.floor), next: levelAbove(p.floor), reason: p.reason }));
  const needy = new Set(needs.map((n) => n.relationship));
  const keys = RELATIONSHIPS.map((r) => r.key);
  return {
    needs,
    steady: keys.filter((k) => !away.includes(k) && !needy.has(k) && flags.has(k)),
    unplaced: keys.filter((k) => !away.includes(k) && !needy.has(k) && !flags.has(k)),
    away: keys.filter((k) => away.includes(k)),
  };
}
/** "Now: Fear under stress, Neutrality most days." */
export const nowLine = (s: Pick<StepUp, 'floor' | 'core'>): string => (s.floor === s.core ? `Now: ${levelName(s.floor)}, under stress and most days.` : `Now: ${levelName(s.floor)} under stress, ${levelName(s.core)} most days.`);
/** The plain lines under the list: who holds at Courage or above, who is not on the map, who is set aside. */
export function restLines(s: StepsUp): string[] {
  const names = (ks: readonly RelationshipKey[]) => listOf(ks.map(relName));
  return [
    s.steady.length ? (s.needs.length ? `At Courage or above, even under stress: ${names(s.steady)}.` : `Everything on your map stays at Courage or above, even under stress: ${names(s.steady)}.`) : '',
    s.unplaced.length ? `Not on your map this time: ${names(s.unplaced)}.` : '',
    s.away.length ? `Set aside for now: ${names(s.away)}.` : '',
  ].filter(Boolean);
}

/** A pyramid's layers as the life map reads them (GET /session?plan=1&ways=1): active value goals, goal outcomes and projects. */
export interface WayLayerRow {
  id: string;
  kind: string;
  relationship: string;
  title: string;
  parent_id: string | null;
  sort_order: number;
  created_at: string;
}
/** An open task under a project, with its two days and when it is hidden until. */
export interface WayTaskRow {
  id: string;
  title: string;
  parent_id: string | null;
  do_date: string | null;
  due_date: string | null;
  hidden_until: string | null;
  sort_order: number;
  created_at: string;
}
export interface PillarWay {
  relationship: RelationshipKey;
  valueGoal: { id: string; title: string } | null;
  project: { id: string; title: string } | null;
  /** The first open task under the project that is not hidden today, with its do and due days (both null: Not scheduled yet), or null. */
  task: { id: string; title: string; doDate: string | null; dueDate: string | null } | null;
}
/**
 * Where a way's first task opens, and the words before its title. A task with a day opens on Daily (`/today?task=`, which finds it on the tab
 * its day puts it on); one with no day is not on any of Daily's tabs, so it opens its pillar page's Tasks to do, which lists every open task.
 */
export function wayTaskLink(k: RelationshipKey, task: Pick<NonNullable<PillarWay['task']>, 'id' | 'doDate' | 'dueDate'>): { to: string; lead: string } {
  return task.doDate || task.dueDate ? { to: `/today?task=${encodeURIComponent(task.id)}`, lead: 'First task, on Daily: ' } : { to: `/realm/${k}#do-heading`, lead: 'First task: ' };
}
const byOrder = (a: { sort_order: number; created_at: string; id: string }, b: { sort_order: number; created_at: string; id: string }) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
/**
 * The way up each pillar, from its own pyramid: its first value goal, a project under it and that project's first open task, in the pyramid's
 * own order (sort order, then when made, as GET /nodes lists them). A value goal whose projects have an open task wins over one with none;
 * a project with an open task wins over one without. A task hidden today is never the first. A pillar with neither a value goal nor a
 * project has no way yet and is left out.
 */
export function pillarWays(layers: readonly WayLayerRow[], tasks: readonly WayTaskRow[], today: string): PillarWay[] {
  const openOf = (projectId: string) => tasks.filter((t) => t.parent_id === projectId && !taskHiddenOn(t.hidden_until, today)).sort(byOrder)[0] ?? null;
  const out: PillarWay[] = [];
  for (const r of RELATIONSHIPS) {
    const mine = layers.filter((l) => l.relationship === r.key);
    const goals = mine.filter((l) => l.kind === 'value_goal').sort(byOrder);
    const outcomes = mine.filter((l) => l.kind === 'outcome');
    const projects = mine.filter((l) => l.kind === 'project').sort(byOrder);
    if (!goals.length && !projects.length) continue;
    const under = (goalId: string) => projects.filter((p) => outcomes.some((o) => o.id === p.parent_id && o.parent_id === goalId));
    const pick = (list: readonly WayLayerRow[]) => list.find((p) => openOf(p.id)) ?? list[0] ?? null;
    const goal = goals.find((g) => under(g.id).some((p) => openOf(p.id))) ?? goals.find((g) => under(g.id).length > 0) ?? goals[0] ?? null;
    const project = (goal && pick(under(goal.id))) || pick(projects);
    const task = project ? openOf(project.id) : null;
    out.push({
      relationship: r.key,
      valueGoal: goal ? { id: goal.id, title: goal.title } : null,
      project: project ? { id: project.id, title: project.title } : null,
      task: task ? { id: task.id, title: task.title, doDate: task.do_date ?? null, dueDate: task.due_date ?? null } : null,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Movement, accounted for and shown
// ---------------------------------------------------------------------------

export interface DatedMove {
  /** The check it was found on, and when. */
  checkId: string;
  at: string;
  event: MovementEvent;
}
/** Every move between the checks, newest check first, each check's moves in the engine's order. */
export const movesOf = (progress: Pick<LifePlanProgress, 'checks'>): DatedMove[] => progress.checks.flatMap((c) => c.moved.map((event) => ({ checkId: c.id, at: c.at, event })));
/**
 * The tag beside a move: up (good), down (said plainly, never red), placed, set aside, or a new rank. A floor that came up to Courage says
 * so. A rank is neither good nor bad, so it is neutral.
 */
export function moveTag(e: MovementEvent): { tone: 'good' | 'neutral' | 'info'; word: string } {
  if (e.crossedCourage) return { tone: 'good', word: 'Above Courage' };
  if (e.kind === 'floor' || e.kind === 'core') return e.better ? { tone: 'good', word: 'Up' } : { tone: 'neutral', word: 'Down' };
  if (e.kind === 'struggle') return e.better ? { tone: 'good', word: 'Easier' } : { tone: 'neutral', word: 'Harder' };
  if (e.kind === 'placed') return { tone: 'info', word: 'Placed' };
  if (e.kind === 'unplaced') return { tone: 'neutral', word: /set aside/.test(e.text) ? 'Set aside' : 'Not placed' };
  return { tone: 'info', word: 'New rank' };
}
/**
 * A move's words in the list: a floor's move names its side as a core's does ("Family, under stress: Fear to Courage" beside "Family, most
 * days: …"), so the two lines of one relationship never read alike; anything else is the engine's own text.
 */
export function moveWords(e: MovementEvent): string {
  if (e.kind === 'floor' && e.relationship && typeof e.from === 'number' && typeof e.to === 'number') return `${relName(e.relationship)}, under stress: ${levelName(e.from)} to ${levelName(e.to)}`;
  return e.text;
}
/**
 * What a check moved in the five areas' ranks, said once in the monthly check (2026-11-30, the life plan's step 5): "Your areas moved too.
 * Financial is your first area now, third before." One sentence an area, in the one order of the five; empty when no rank moved.
 */
export function rankMovesLine(events: readonly MovementEvent[]): string {
  const moved = LIFE_AREA_ORDER.map((a) => events.find((e) => e.kind === 'rank' && e.area === a && typeof e.from === 'number' && typeof e.to === 'number')).filter((e): e is MovementEvent => Boolean(e));
  if (!moved.length) return '';
  return ['Your areas moved too.', ...moved.map((e) => `${areaName(e.area!)} is your ${rankWord(e.to!)} area now, ${rankWord(e.from!)} before.`)].join(' ');
}
export interface LevelPoint {
  at: string;
  /** Null on a check where it was not placed or was set aside. */
  floor: number | null;
  core: number | null;
  away: boolean;
}
/** One relationship's floor and core at each check, oldest first. */
export function levelSeries(progress: Pick<LifePlanProgress, 'checks'>, k: RelationshipKey): LevelPoint[] {
  return [...progress.checks].reverse().map((c) => {
    const l = c.levels.find((x) => x.relationship === k);
    const away = Boolean(l?.away);
    return { at: c.at, floor: l && !away ? l.floor : null, core: l && !away ? l.core : null, away };
  });
}
/** The relationships placed on at least one check (not set aside), in the seven's order: the ones that get a chart. */
export const charted = (progress: Pick<LifePlanProgress, 'checks'>): RelationshipKey[] => RELATIONSHIPS.map((r) => r.key).filter((k) => levelSeries(progress, k).some((p) => p.floor !== null));
/** The levels a chart names on its axis: Courage, and every floor and core the relationship had, low to high. */
export const seriesLevels = (points: readonly LevelPoint[]): number[] => [...new Set([COURAGE, ...points.flatMap((p) => [p.floor, p.core]).filter((v): v is number => v !== null)])].sort((a, b) => a - b);
/** A chart's words for a screen reader: "Family over 3 checks. Under stress: Fear on 3 Nov 26, then Courage on 3 Dec 26. Most days: …". */
export function seriesWords(k: RelationshipKey, points: readonly LevelPoint[], date: (at: string) => string): string {
  const say = (pick: (p: LevelPoint) => number | null) =>
    points
      .map((p) => {
        const v = pick(p);
        return `${v === null ? (p.away ? 'set aside' : 'not placed') : levelName(v)} on ${date(p.at)}`;
      })
      .join(', then ');
  return `${relName(k)} over ${points.length} ${points.length === 1 ? 'check' : 'checks'}. Under stress: ${say((p) => p.floor)}. Most days: ${say((p) => p.core)}.`;
}
/** An area's rank at each check, oldest first (null on a check that kept none). */
export const rankSeries = (progress: Pick<LifePlanProgress, 'checks'>, area: LifeAreaKey): (number | null)[] => [...progress.checks].reverse().map((c) => c.ranks?.find((r) => r.area === area)?.rank ?? null);
/**
 * The areas some check kept a rank for, in LIFE_AREA_ORDER, each with its ranks oldest first: the rows of "Your five areas, check by check".
 * Empty when every check is from before ranks were kept (migration 0196), and then that fold is not drawn, so it never opens onto nothing.
 */
export const rankedAreas = (progress: Pick<LifePlanProgress, 'checks'>): { area: LifeAreaKey; ranks: (number | null)[] }[] =>
  LIFE_AREA_ORDER.map((area) => ({ area, ranks: rankSeries(progress, area) })).filter((x) => x.ranks.some((v) => v !== null));
/**
 * "Second at your last check, fourth before." or "Second at your last check, as before." from an area's ranks oldest first; empty with none.
 * These are the ranks kept with each check, never "now": the live rank beside them (Your five areas today) moves as what is logged changes.
 */
export function rankLine(ranks: readonly (number | null)[]): string {
  const have = ranks.filter((r): r is number => r !== null);
  const last = have[have.length - 1];
  if (last === undefined) return '';
  const before = have[have.length - 2];
  const at = `${cap(rankWord(last))} at your last check`;
  if (before === undefined) return `${at}.`;
  return before === last ? `${at}, as before.` : `${at}, ${rankWord(before)} before.`;
}
/**
 * The line while there is one check: "Movement shows after your next check, due on 29 Dec 26." Once the check is due (`due`, from
 * `checkIsDue`, the one rule Home's brief and AI chat read too, so a contract's review that went by without a check stays due) it says the
 * check is due now and how (the monthly check, `/session?check=monthly`, 2026-11-30).
 */
export function firstCheckLine(nextCheck: string | null | undefined, date: (day: string) => string, due: boolean): string {
  if (due) return 'Your next check is due now. Do your monthly check to see what moved.';
  if (!nextCheck) return 'Movement shows after your next check.';
  return `Movement shows after your next check, due on ${date(nextCheck)}.`;
}

/**
 * The newest move for one relationship: the newest check that moved it, its floor's move first, else its core's, else being placed or set
 * aside. Null when nothing moved it.
 */
export function latestMoveFor(progress: Pick<LifePlanProgress, 'checks'>, k: RelationshipKey): DatedMove | null {
  const order: MovementEvent['kind'][] = ['floor', 'core', 'placed', 'unplaced'];
  for (const c of progress.checks) {
    const mine = c.moved.filter((e) => e.relationship === k && order.includes(e.kind)).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    if (mine[0]) return { checkId: c.id, at: c.at, event: mine[0] };
  }
  return null;
}
/**
 * A pillar's floor now: the newest check's, the one its Last move reads (any kind, a monthly check too), else its placement's after the
 * evidence rule (the history not loaded, or the newest check did not place it). So a pillar page's next step up and its last move describe
 * one map (2026-11-29, the review of step 3).
 */
export function floorNow(progress: Pick<LifePlanProgress, 'checks'> | null | undefined, p: Placement): number {
  const newest = progress?.checks[0]?.levels.find((l) => l.relationship === p.relationship && !l.away);
  return newest ? newest.floor : placementFlags(p).floor;
}
/** A pillar page's next step up, from its floor (`floorNow`): "Next step up: Anger." or, at the top, "You are at the top of the map." */
export function nextStepWords(floor: number): string {
  const up = levelAbove(floor);
  return up ? `Next step up: ${up.name}.` : 'You are at the top of the map.';
}
/**
 * A pillar page's latest move, in plain words with no blame: "Last move, 3 Nov 26: up from Fear to Desire under stress." A move down says
 * "down" and nothing more. With one check, it says when moves show; with more and nothing moved, it says so.
 */
export function pillarMoveWords(move: DatedMove | null, checks: number, date: (at: string) => string): string {
  if (!move) return checks <= 1 ? 'Moves show after your next check.' : 'No move yet between your checks.';
  const e = move.event;
  const when = `Last move, ${date(move.at)}:`;
  if (e.kind === 'floor' || e.kind === 'core') return `${when} ${e.better ? 'up' : 'down'} from ${levelName(e.from)} to ${levelName(e.to)} ${e.kind === 'floor' ? 'under stress' : 'most days'}.`;
  if (e.kind === 'placed') return `${when} placed on the map.`;
  return `${when} ${/set aside/.test(e.text) ? 'set aside' : 'not on the map that check'}.`;
}
