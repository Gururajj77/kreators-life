import { byKey, RELATIONSHIP_BY_KEY, RELATIONSHIPS } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { LIFE_AREA_ORDER, LIFE_AREAS } from './life.ts';
import type { LifeAreaKey } from './life.ts';
import { levelByValue, MAP_LEVELS, minutesLabel } from './session.ts';
import type { IdealDay, RealDay } from './session.ts';
import { EXAMPLE_LEVEL_KEYS, EXAMPLE_MARKS, placementsFromScale, struggleWord } from './lifePlan.ts';
import type { AreaInputs, AreaSuggestions, ExampleAnswers, ExampleLevelKey, ExampleMark, ExampleMarks, ScaleAnswers } from './lifePlan.ts';

// ---------------------------------------------------------------------------
// The strategy session's new answer cards (2026-11-29, the founder's life plan), the rules behind them: the setup chat's suggestions for
// the five areas as lines and buttons (over the engine's one rule, `areaSuggestions`), the tap order of what matters most, a tick on the
// scale, the example marks, the ideal day's moves, and the line each card writes into the chat as the person's answer. Pure and tested (lifePlanCards.test.ts). A subpath export,
// `@kreators/shared/lifePlanCards`, in the same chunk as the engine (`shared-life-plan`): it reads the rest of shared and the engine, and
// nothing in the barrel imports it, so no cycle. The cards are components/session/*.tsx.
// ---------------------------------------------------------------------------

const areaName = (a: LifeAreaKey) => LIFE_AREAS[a].name;
const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const levelName = (v: number) => levelByValue(v)?.name ?? '';
/** Names in words: "A", "A and B", "A, B and C". */
const listOf = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const AREA_BY_KEY: Record<string, LifeAreaKey> = byKey(LIFE_AREA_ORDER.map((a) => [a, a]));
const REL_BY_KEY: Record<string, RelationshipKey> = byKey(RELATIONSHIPS.map((r) => [r.key, r.key]));

// ---------------------------------------------------------------------------
// The five areas: suggestions from the setup chat, and the tap order
// ---------------------------------------------------------------------------

export interface AreaHint {
  /** `order`, or `struggle:<area>`. */
  key: string;
  /** `order` puts the five in the order the setup points to; `struggle` rates one area. */
  kind: 'order' | 'struggle';
  /**
   * For a struggle hint, the area it rates; for an order hint that names one area ("Put Financial first"), that area, which it moves to the
   * top and nothing else.
   */
  area?: LifeAreaKey;
  /** For a struggle hint, the rating (from `areaSuggestions`: one thing named is some struggle, two a big one). */
  struggle?: number;
  /** For the order hint, all five in the suggested order. */
  order?: LifeAreaKey[];
  /** What the setup chat heard, one line an area: "Financial: you want to earn from what you make." */
  lines: string[];
  /** The button's words: "Use this order", "Put Financial first", "Set Mental to a big struggle". */
  action: string;
  /** The button's whole name for a screen reader, starting with its words: "Use this order: Physical, Financial, …"; a struggle's is its words. */
  label: string;
}
/** A reason from `areaSuggestions` ("In setup you said you run.") without its lead-in and stop, so several read as one line. */
const reasonTail = (line: string) => line.replace(/^In setup you said /, '').replace(/\.$/, '');
/**
 * The suggestion lines for the area card, built on the engine's one rule, `areaSuggestions` in lifePlan.ts (its maps from the setup chat's
 * goals, tags and blockers to the areas, and its reasons in the setup's own words): one order hint while any answer points to an area, its
 * lines naming each area it points to, then one struggle hint per area something gets in the way of. Suggestions only: nothing is used until
 * the person taps it (2026-11-29, the founder: "show them as suggestions").
 */
export function areaHints(s: AreaSuggestions | null | undefined): AreaHint[] {
  if (!s?.any) return [];
  const out: AreaHint[] = [];
  const pointed = s.order.filter((a) => (s.areas.find((x) => x.area === a)?.matters.length ?? 0) > 0);
  if (s.order.length === LIFE_AREA_ORDER.length && pointed.length) {
    const lines = pointed.map((a) => `${areaName(a)}: ${listOf(s.areas.find((x) => x.area === a)!.matters.map(reasonTail))}.`);
    const action = pointed.length === 1 ? `Put ${areaName(pointed[0]!)} first` : 'Use this order';
    out.push({ key: 'order', kind: 'order', ...(pointed.length === 1 ? { area: pointed[0]! } : {}), order: [...s.order], lines, action, label: pointed.length === 1 ? action : `Use this order: ${listOf(s.order.map(areaName))}` });
  }
  for (const a of s.areas) {
    if (a.struggle === null || a.struggleWhy.length === 0) continue;
    const word = struggleWord(a.struggle);
    // The area in the button's own words, so two suggestions never read the same (the walk, 2026-11-29: two read "Set to Some struggle").
    const action = `Set ${areaName(a.area)} to ${word.toLowerCase()}`;
    out.push({ key: `struggle:${a.area}`, kind: 'struggle', area: a.area, struggle: a.struggle, lines: [`${areaName(a.area)}: ${listOf(a.struggleWhy.map(reasonTail))}.`], action, label: action });
  }
  return out;
}
/** With four in order, the fifth can only go last, so it is put there: one tap fewer. */
function withLast(order: LifeAreaKey[]): LifeAreaKey[] {
  if (order.length !== LIFE_AREA_ORDER.length - 1) return order;
  const left = LIFE_AREA_ORDER.find((a) => !order.includes(a));
  return left ? [...order, left] : order;
}
/**
 * One tap on an area in the tap order of what matters most: an area not yet numbered takes the next number (and with four numbered the last
 * one takes fifth by itself); a numbered one is taken out and those after it move up one, never filled again by itself.
 */
export function tapAreaOrder(order: readonly LifeAreaKey[], area: LifeAreaKey): LifeAreaKey[] {
  if (!AREA_BY_KEY[area]) return [...order];
  if (order.includes(area)) return order.filter((a) => a !== area);
  return withLast([...order, area]);
}
/** All five once: the order given, then the rest in the one order of the five. */
const allFive = (order: readonly LifeAreaKey[]): LifeAreaKey[] => [...order.filter((a, i) => AREA_BY_KEY[a] && order.indexOf(a) === i), ...LIFE_AREA_ORDER.filter((a) => !order.includes(a))];
/**
 * The inputs with a suggestion used: the order hint sets all five in its order, or, when it names one area ("Put Financial first"), moves
 * only that one to the top and keeps every other move the person made (2026-11-29, the fixer's review); a struggle hint sets its area's
 * rating.
 */
export function applyAreaHint(inputs: AreaInputs, hint: AreaHint): AreaInputs {
  if (hint.kind === 'order' && hint.area && AREA_BY_KEY[hint.area]) return { order: [hint.area, ...allFive(inputs.order).filter((a) => a !== hint.area)], struggle: { ...inputs.struggle } };
  if (hint.kind === 'order') return { order: hint.order?.length === LIFE_AREA_ORDER.length ? [...hint.order] : [...inputs.order], struggle: { ...inputs.struggle } };
  if (!hint.area || typeof hint.struggle !== 'number') return { order: [...inputs.order], struggle: { ...inputs.struggle } };
  return { order: [...inputs.order], struggle: { ...inputs.struggle, [hint.area]: hint.struggle } };
}
/** True while a suggestion's change is in place, so its button reads as used. */
export function hintUsed(inputs: AreaInputs, hint: AreaHint): boolean {
  if (hint.kind === 'order' && hint.area) return inputs.order[0] === hint.area;
  if (hint.kind === 'order') return Boolean(hint.order?.length) && hint.order!.length === inputs.order.length && hint.order!.every((a, i) => inputs.order[i] === a);
  return Boolean(hint.area) && inputs.struggle[hint.area!] === hint.struggle;
}
/**
 * The area card's answer as the person's line in the chat: "Most to least: Financial, Mental, Physical, Emotional and Spiritual.", then on a
 * line of its own "Financial is a big struggle, and Mental is some struggle." Struggles are said hardest first; one not rated is left out.
 */
export function areasSaid(inputs: AreaInputs): string {
  const bits: string[] = [];
  // One area tapped (2026-11-30, the short strategy session) is what matters most, never an order of one.
  if (inputs.order.length === 1) bits.push(`Matters most: ${areaName(inputs.order[0]!)}.`);
  else if (inputs.order.length) bits.push(`Most to least: ${listOf(inputs.order.map(areaName))}.`);
  const rated = LIFE_AREA_ORDER.map((a, i) => ({ a, i, s: inputs.struggle[a] }))
    .filter((x): x is { a: LifeAreaKey; i: number; s: number } => typeof x.s === 'number' && x.s >= 1 && x.s <= 5)
    .sort((x, y) => y.s - x.s || x.i - y.i);
  if (rated.length) {
    const said = rated.map((x) => `${areaName(x.a)} is ${struggleWord(x.s).toLowerCase()}`);
    bits.push(`${said.length > 1 ? `${said.slice(0, -1).join(', ')}, and ${said[said.length - 1]}` : said[0]}.`);
  }
  // The two sentences on lines of their own (the chat's bubble keeps a typed line break), so the order and the struggles never wrap into one
  // ragged block (the walk, 2026-11-29: a line at 79% of the one above it at 360 and 390).
  return bits.join('\n') || 'No order or struggles given.';
}

// ---------------------------------------------------------------------------
// The scale walk
// ---------------------------------------------------------------------------

/** The scale in the one shape `parseScale` reads: levels in map order, each list in the seven's order, empty levels left out, no prototype. */
function tidyScale(by: Map<number, Set<RelationshipKey>>): ScaleAnswers {
  const out: ScaleAnswers = byKey([]);
  for (const l of MAP_LEVELS) {
    const set = by.get(l.value);
    const keys = RELATIONSHIPS.map((r) => r.key).filter((k) => set?.has(k));
    if (keys.length) out[String(l.value)] = keys;
  }
  return out;
}
function scaleMap(scale: ScaleAnswers | null | undefined): Map<number, Set<RelationshipKey>> {
  const by = new Map<number, Set<RelationshipKey>>();
  for (const l of MAP_LEVELS) {
    const list = scale && Object.hasOwn(scale, String(l.value)) ? scale[String(l.value)] : undefined;
    if (!Array.isArray(list)) continue;
    by.set(l.value, new Set(list.filter((k): k is RelationshipKey => typeof k === 'string' && Boolean(REL_BY_KEY[k]))));
  }
  return by;
}
/** The scale read kindly from anything (a kept answer, an older one): only the sixteen levels and the seven keys, tidied. */
export const cleanScale = (scale: ScaleAnswers | null | undefined): ScaleAnswers => tidyScale(scaleMap(scale));
/** One tap on a relationship under a feeling: ticked if it was not, unticked if it was. */
export function toggleScale(scale: ScaleAnswers | null | undefined, level: number, relationship: RelationshipKey): ScaleAnswers {
  const by = scaleMap(scale);
  if (!levelByValue(level) || !REL_BY_KEY[relationship]) return tidyScale(by);
  const set = by.get(level) ?? new Set<RelationshipKey>();
  if (set.has(relationship)) set.delete(relationship);
  else set.add(relationship);
  by.set(level, set);
  return tidyScale(by);
}
/** The scale without the pillars set aside: a set-aside pillar keeps no tick, so it is never placed. */
export function scaleWithout(scale: ScaleAnswers | null | undefined, away: readonly RelationshipKey[]): ScaleAnswers {
  const by = scaleMap(scale);
  for (const set of by.values()) for (const k of away) set.delete(k);
  return tidyScale(by);
}
/** How many ticks the scale holds in all. */
export const scaleTicks = (scale: ScaleAnswers | null | undefined): number => [...scaleMap(scale).values()].reduce((n, s) => n + s.size, 0);
/** The relationships with no tick anywhere that are not set aside: they will not be placed. */
export function unplacedOn(scale: ScaleAnswers | null | undefined, away: readonly RelationshipKey[] = []): RelationshipKey[] {
  const ticked = new Set([...scaleMap(scale).values()].flatMap((s) => [...s]));
  return RELATIONSHIPS.map((r) => r.key).filter((k) => !ticked.has(k) && !away.includes(k));
}
/**
 * The walk's answer as the person's line: each of the seven in order, "Family: Fear to Courage" (where it drops to, then where it usually
 * sits, by `placementFromPicks`), "Love: set aside" or "Faith: not on the map".
 */
export function scaleSaid(scale: ScaleAnswers | null | undefined, away: readonly RelationshipKey[] = []): string {
  const placed = new Map(placementsFromScale(scaleWithout(scale, away)).map((p) => [p.relationship, p]));
  return RELATIONSHIPS.map((r) => {
    if (away.includes(r.key)) return `${r.name}: set aside`;
    const p = placed.get(r.key);
    if (!p) return `${r.name}: not on the map`;
    return p.core === p.floor ? `${r.name}: ${levelName(p.core)}` : `${r.name}: ${levelName(p.floor)} to ${levelName(p.core)}`;
  })
    .map((x) => `${x}.`)
    .join(' ');
}

// ---------------------------------------------------------------------------
// The three examples
// ---------------------------------------------------------------------------

/** One set of three examples to ask about: a relationship and the level's key (from `examplesNeeded`). */
export interface ExampleAsk {
  relationship: RelationshipKey;
  key: ExampleLevelKey;
}
/** The marks a card holds while it is answered: three a set, each a mark or null, by `<relationship>:<key>`. */
export type ExampleDraft = Record<string, (ExampleMark | null)[]>;
export const exampleDraftKey = (ask: ExampleAsk) => `${ask.relationship}:${ask.key}`;
const MARK_BY_KEY: Record<string, ExampleMark> = byKey(EXAMPLE_MARKS.map((m) => [m.key, m.key]));
const EXAMPLE_KEY_BY_KEY: Record<string, ExampleLevelKey> = byKey(EXAMPLE_LEVEL_KEYS.map((k) => [k, k]));
/** The asks kept to the real ones, each once, in the order given. */
export function cleanAsks(asks: readonly ExampleAsk[]): ExampleAsk[] {
  const seen = new Set<string>();
  return asks.filter((a) => {
    const id = exampleDraftKey(a);
    if (!REL_BY_KEY[a.relationship] || !EXAMPLE_KEY_BY_KEY[a.key] || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
/** A draft from a kept answer (Change my last answer): each ask's three marks, or three blanks. */
export function exampleDraftFrom(asks: readonly ExampleAsk[], initial: ExampleAnswers | null | undefined): ExampleDraft {
  const out: ExampleDraft = {};
  for (const a of cleanAsks(asks)) {
    const kept = initial?.[a.relationship]?.[a.key];
    out[exampleDraftKey(a)] = [0, 1, 2].map((i) => {
      const m = kept?.[i];
      return typeof m === 'string' && MARK_BY_KEY[m] ? MARK_BY_KEY[m]! : null;
    });
  }
  return out;
}
/** How many of the lines are marked, of how many. */
export function exampleCount(asks: readonly ExampleAsk[], draft: ExampleDraft): { marked: number; total: number } {
  const clean = cleanAsks(asks);
  const marked = clean.reduce((n, a) => n + (draft[exampleDraftKey(a)] ?? []).slice(0, 3).filter((m) => m && MARK_BY_KEY[m]).length, 0);
  return { marked, total: clean.length * 3 };
}
/** The answers in the shape `parseExamples` reads, only for sets with all three marked. */
export function exampleAnswersOf(asks: readonly ExampleAsk[], draft: ExampleDraft): ExampleAnswers {
  const out: ExampleAnswers = {};
  for (const a of cleanAsks(asks)) {
    const marks = (draft[exampleDraftKey(a)] ?? []).slice(0, 3);
    if (marks.length !== 3 || marks.some((m) => !m || !MARK_BY_KEY[m])) continue;
    (out[a.relationship] ??= {})[a.key] = marks as unknown as ExampleMarks;
  }
  return out;
}
/** The examples' answer as the person's line: "Family: 2 of 3 happen for me. Friends: 1 of 3 happens for me." */
export function examplesSaid(asks: readonly ExampleAsk[], answers: ExampleAnswers): string {
  return cleanAsks(asks)
    .map((a) => {
      const marks = answers[a.relationship]?.[a.key];
      if (!marks) return null;
      const n = marks.filter((m) => m === 'often' || m === 'sometimes').length;
      const where = a.key === 'courage' ? `${relName(a.relationship)}, when it takes courage` : relName(a.relationship);
      return `${where}: ${n} of 3 ${n === 1 ? 'happens' : 'happen'} for me`;
    })
    .filter((x): x is string => Boolean(x))
    .map((x) => `${x}.`)
    .join(' ');
}

// ---------------------------------------------------------------------------
// The last day and the ideal day
// ---------------------------------------------------------------------------

const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;
const minutesOf = (hhmm: string): number | null => {
  const m = CLOCK.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
/**
 * How far a time moves to reach another, in minutes, the shorter way round the clock (as the ramp moves it, `rampToward`): plus is later,
 * minus is earlier, half a day goes earlier. Null when either is not a time.
 */
export function clockShift(from: string, to: string): number | null {
  const a = minutesOf(from);
  const b = minutesOf(to);
  if (a === null || b === null) return null;
  const day = 24 * 60;
  const ahead = (((b - a) % day) + day) % day;
  if (ahead === 0) return 0;
  return ahead < day / 2 ? ahead : -(day - ahead);
}
/** The ideal day's first draft: the last day's own times, which the person then moves. */
export const idealFrom = (last: Pick<RealDay, 'wake' | 'sleep' | 'workStart' | 'workEnd'>): IdealDay => ({ wake: last.wake, sleep: last.sleep, workStart: last.workStart, workEnd: last.workEnd });
/**
 * What the ideal day moves, in words, for the line under it: "Wake-up 1 hr 30 min earlier." and "Lights out 30 min earlier.", or one line
 * saying both stay as they are. Only wake-up and lights out, since the routine keeps the person's own work hours.
 */
export function idealMoves(last: Pick<RealDay, 'wake' | 'sleep'>, ideal: Pick<IdealDay, 'wake' | 'sleep'>): string[] {
  const line = (what: string, d: number | null) => (d === null || d === 0 ? null : `${what} ${minutesLabel(Math.abs(d))} ${d < 0 ? 'earlier' : 'later'}.`);
  const out = [line('Wake-up', clockShift(last.wake, ideal.wake)), line('Lights out', clockShift(last.sleep, ideal.sleep))].filter((x): x is string => Boolean(x));
  return out.length ? out : ['Wake-up and lights out stay as they are.'];
}
/**
 * The days' answer as the person's line, each time shown by `clock` (the screen's own format): "Last day: up at 8:30am, …, gym 7:00pm,
 * evenings: a show. Ideal day: …". The gym time and the last hour are said only when given.
 */
export function daysSaid(last: Pick<RealDay, 'wake' | 'sleep' | 'workStart' | 'workEnd'> & Partial<Pick<RealDay, 'gym' | 'evening'>>, ideal: IdealDay, clock: (hhmm: string) => string): string {
  const work = (s: string, e: string) => (s && e ? `, work ${clock(s)} to ${clock(e)}` : '');
  const gym = last.gym && CLOCK.test(last.gym) ? `, gym ${clock(last.gym)}` : '';
  const evening = last.evening?.trim() ? `, evenings: ${last.evening.trim()}` : '';
  return `Last day: up at ${clock(last.wake)}, lights out ${clock(last.sleep)}${work(last.workStart, last.workEnd)}${gym}${evening}. Ideal day: up at ${clock(ideal.wake)}, lights out ${clock(ideal.sleep)}${work(ideal.workStart, ideal.workEnd)}.`;
}
