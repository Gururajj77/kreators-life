import { byKey, RELATIONSHIP_BY_KEY, RELATIONSHIPS } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { addDays, DATE_PATTERN, zonedToUtc } from './dates.ts';
import { LIFE_AREA_ORDER, LIFE_AREAS } from './life.ts';
import type { LifeAreaKey, LifeSummary } from './life.ts';
import { MODULES } from './modules.ts';
import { COURAGE, idealDayProblem, levelByValue, MAP_LEVELS, parseIdealDay, picksOfPlacement, placementFlags, placementFromPicks, settleScore, weightWord } from './session.ts';
import type { IdealDay, Insecurity, MapLevel, Placement } from './session.ts';
import { IDENTITY_BY_KEY, matchSetup, SETUP_BLOCKER_BY_KEY, SETUP_GOAL_BY_KEY } from './setup.ts';
import type { SetupAnswers } from './setup.ts';
// A type only: sessionSounds.ts reads this file at run time, so the two must never import each other's values (no cycle).
import type { Sounds } from './sessionSounds.ts';
// The band finder’s leaf (2026-12-01, round 12): it imports only core.ts and life.ts, so reading it here makes no cycle.
import { BAND_RANK_REASON } from './band.ts';
import type { MarkerStep } from './band.ts';

// ---------------------------------------------------------------------------
// The life plan (2026-11-29, the founder): the engine under the strategy session, the monthly check, Home and Life. One subpath export,
// `@kreators/shared/lifePlan`, its own chunk (`shared-life-plan`): it reads the rest of shared and nothing in the barrel imports it, like
// blockHints, so no cycle. Rules only, no model, pure and tested (lifePlan.test.ts).
//
// - Each of the five areas of life lives in its own app (`AREA_HOME`) and is served by some of the seven pillars (`AREA_PILLARS`).
// - The person says what matters most (the five in their order) and how much each is a struggle (1 to 5). Once they put all five in order,
//   that order IS the ranking and it sticks (2026-12-01, the founder: the five areas are reorderable and the person's order sticks); how
//   hard each is, its live score and the problem relationships stay as the reasons under each. Until then `areaPriority` suggests a ranking,
//   mixing what they said with the area's live score from its app and the problem relationships whose pillar serves it, with its reasons in
//   words. A tie goes to `LIFE_AREA_ORDER` (each area holds up the next, so an earlier one wins). Screens keep `LIFE_AREA_ORDER` for display
//   and show the rank.
// - The map is one walk of the sixteen feelings: for each, the relationships where it shows up, any number or none (`ScaleAnswers`). A
//   relationship with no tick has no placement. `placementFromPicks` (session.ts) stays the one rule from ticks to a core and a floor.
// - `problemRelationships` is every relationship with a feeling below Courage, any number, in the order to work on them: bottom up, from
//   Servitude to Faith (2026-12-01, the founder: priority comes from the bottom, and the five areas never reorder the relationships).
// - Three example situations, marked Often, Sometimes or Not really, take the place of one question about last week (`examplesNeeded`).
// - `movementBetween` says what moved between two checks, in level names ("Family: Fear to Courage").
// ---------------------------------------------------------------------------

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth'] as const;
const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
/** "first", "second"... for a rank from 1. */
export const rankWord = (rank: number): string => ORDINALS[rank - 1] ?? `number ${rank}`;
const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const areaName = (a: LifeAreaKey) => LIFE_AREAS[a].name;
const levelName = (v: number) => levelByValue(v)?.name ?? '';
/** Names in words: "Friends", "Friends and Family", "Friends, Family and Love". */
const listOf = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const AREA_BY_KEY: Record<string, LifeAreaKey> = byKey(LIFE_AREA_ORDER.map((a) => [a, a]));
const REL_BY_KEY: Record<string, RelationshipKey> = byKey(RELATIONSHIPS.map((r) => [r.key, r.key]));
const LEVEL_BY_KEY: Record<string, number> = byKey(MAP_LEVELS.map((l) => [String(l.value), l.value]));
const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
/** A stored JSON column or a sent object, read kindly: anything that does not parse is nothing. */
function jsonOf(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// a. Where each area lives, and the pillars that serve it
// ---------------------------------------------------------------------------

/**
 * Each area's home app (2026-11-29, the founder: "all areas need to live under respective apps for example emotional in mood and financial in
 * finance"). One constant, easy to change. When the home app is off for the person, `areaHome` falls back to the area's Life path
 * (`LIFE_AREAS[area].path`), then to Life itself.
 */
export const AREA_HOME: Readonly<Record<LifeAreaKey, { app: string; path: string }>> = byKey([
  ['physical', { app: 'fitness', path: '/fitness' }],
  ['financial', { app: 'finance', path: '/finance' }],
  ['mental', { app: 'stress', path: '/stress' }],
  ['emotional', { app: 'mood', path: '/mood' }],
  ['spiritual', { app: 'mindful', path: '/mindful' }],
]);
/** The pillars that serve each area. A pillar can serve two (Yourself holds up the body and the mind). */
export const AREA_PILLARS: Readonly<Record<LifeAreaKey, readonly RelationshipKey[]>> = byKey([
  ['physical', ['self']],
  ['financial', ['servant_leader']],
  ['mental', ['guru', 'self']],
  ['emotional', ['lover_partner', 'friendship', 'parent_child']],
  ['spiritual', ['divine']],
]);
/** The areas a pillar serves, in the one order of the five. */
export const areasOfPillar = (k: RelationshipKey): LifeAreaKey[] => LIFE_AREA_ORDER.filter((a) => AREA_PILLARS[a].includes(k));
/**
 * Where an area opens for this person: its home app while that app is on, else the app on its Life path (Wellbeing for Physical) while that
 * one is on, else Life while Life is on, else null, so a screen keeps the words without a link, as `briefPath` does, and never links into an
 * app that is off. `isOn` is the person's own apps (the screen's `useModules`, or the server's `appsOn`).
 */
export function areaHome(area: LifeAreaKey, isOn: (app: string) => boolean): { app: string; path: string } | null {
  const home = AREA_HOME[area];
  if (isOn(home.app)) return home;
  const lifePath = LIFE_AREAS[area].path;
  const onPath = MODULES.find((m) => m.path === lifePath);
  if (onPath && isOn(onPath.key)) return { app: onPath.key, path: lifePath };
  return isOn('life') ? { app: 'life', path: '/life' } : null;
}

// ---------------------------------------------------------------------------
// b. What the person says about the five areas
// ---------------------------------------------------------------------------

/** How much an area is a struggle, 1 to 5, in words. */
export const STRUGGLE_LEVELS = [
  { value: 1, name: 'Not a struggle' },
  { value: 2, name: 'A little hard' },
  { value: 3, name: 'Some struggle' },
  { value: 4, name: 'A big struggle' },
  { value: 5, name: 'The biggest struggle' },
] as const;
export const struggleWord = (v: number): string => STRUGGLE_LEVELS.find((s) => s.value === v)?.name ?? '';
export interface AreaInputs {
  /**
   * What matters most: the five areas in the person's order, most first, or (2026-11-30, the short strategy session) the one area that
   * matters most, tapped once. Empty when they did not say.
   */
  order: LifeAreaKey[];
  /** How much each area is a struggle, 1 (not at all) to 5 (the biggest). An area left out was not said. */
  struggle: Partial<Record<LifeAreaKey, number>>;
  /**
   * `'band'`: the order is the band finder’s suggestion (`areasFromBand`), not the person’s own (2026-12-01, round 12, workflow B; the
   * founder’s answer 3: suggested from the band, reorderable, and the person’s order sticks). Only with all five; absent for an order the
   * person gave. Until they move an area the order follows the band; once they move one it is theirs (PUT /session/areas).
   */
  source?: 'band';
}
/**
 * Why the area inputs cannot be kept, in words, or null. The one check, for the route and the screen: `order` is empty, the one area that
 * matters most (2026-11-30, the short strategy session's one tap; `areaPriority` gives it the first place's points and the rest none), or all
 * five areas, each once; two to four are refused. `struggle` holds only areas, each a whole number from 1 to 5. Keys are looked up through an
 * object with no prototype, so "constructor" is no area.
 */
export function areaInputsProblem(raw: unknown): string | null {
  const v = jsonOf(raw);
  if (!isObject(v)) return 'Send what matters most and how hard each area is.';
  if (v.order !== undefined && v.order !== null) {
    if (!Array.isArray(v.order)) return 'Put the five areas in order, most important first.';
    if (v.order.length > 0) {
      const seen = new Set<LifeAreaKey>();
      for (const x of v.order) {
        const a = typeof x === 'string' ? AREA_BY_KEY[x] : undefined;
        if (!a) return 'That is not one of the five areas.';
        if (seen.has(a)) return 'Put each area in the order once.';
        seen.add(a);
      }
      if (seen.size !== 1 && seen.size !== LIFE_AREA_ORDER.length) return 'Pick the one area that matters most, or put all five in order.';
    }
  }
  // An order from the band finder (2026-12-01, round 12): `source` absent or null for the person’s own, 'band' only with all five.
  if (v.source !== undefined && v.source !== null) {
    if (v.source !== 'band') return 'That order did not come from your band.';
    if (!Array.isArray(v.order) || v.order.length !== LIFE_AREA_ORDER.length) return 'An order from your band holds all five areas.';
  }
  if (v.struggle !== undefined && v.struggle !== null) {
    if (!isObject(v.struggle)) return 'Rate how hard each area is, from 1 to 5.';
    for (const [k, n] of Object.entries(v.struggle)) {
      if (!AREA_BY_KEY[k]) return 'That is not one of the five areas.';
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 5) return 'Rate how hard each area is, from 1 to 5.';
    }
  }
  return null;
}
/** The one reader of the area inputs, sent or stored: null when they break the check above or say nothing at all. */
export function parseAreaInputs(raw: unknown): AreaInputs | null {
  if (areaInputsProblem(raw)) return null;
  const v = jsonOf(raw) as Record<string, unknown>;
  const order = Array.isArray(v.order) ? (v.order as string[]).map((x) => AREA_BY_KEY[x]!) : [];
  const struggle: Partial<Record<LifeAreaKey, number>> = {};
  if (isObject(v.struggle)) for (const a of LIFE_AREA_ORDER) if (typeof v.struggle[a] === 'number') struggle[a] = v.struggle[a] as number;
  if (order.length === 0 && Object.keys(struggle).length === 0) return null;
  return v.source === 'band' ? { order, struggle, source: 'band' } : { order, struggle };
}

// ---------------------------------------------------------------------------
// c. The ranking of the five areas
// ---------------------------------------------------------------------------

/** An area's live score from its app (GET /life's own, `lifeSummary`) and how many of its parts the person logged lately. */
export interface AreaSignal {
  score: number;
  logged: number;
}
/** A relationship below Courage, as the ranking reads it: the pillar and its floor. */
export interface ProblemSignal {
  relationship: RelationshipKey;
  floor: number;
}
export interface AreaSignals {
  live?: Partial<Record<LifeAreaKey, AreaSignal>>;
  problems?: readonly ProblemSignal[];
}
/**
 * How much each input weighs, in points. The parts of a rank add up to its points: what matters most (first 30, fifth 0), how hard it is
 * (5 of 5 is 30, 1 is 0; one left unrated beside rated ones is the middle, 15), the live score (100 of 100 is 0, 0 is 20; nothing logged counts as halfway, 10) and the problem relationships whose
 * pillar serves the area (one at Shame is 20, one just under Courage about 11; at most 20 in all).
 */
export const AREA_WEIGHTS = { matters: 30, struggle: 30, live: 20, problems: 20 } as const;
/** Logged parts at which an area's live score counts in full; one part counts half. */
export const AREA_LIVE_FULL = 2;
export interface AreaRankParts {
  matters: number;
  struggle: number;
  live: number;
  problems: number;
}
export interface AreaRank {
  area: LifeAreaKey;
  /** 1 is the area to work on first. */
  rank: number;
  /**
   * The parts added up: the suggestion's weighing. Without the person's own order of all five the highest points rank first, a tie to
   * LIFE_AREA_ORDER; with it, the rank is their place (`ordered`) and the points only say how the suggestion would have weighed it.
   */
  points: number;
  parts: AreaRankParts;
  /** Where the person put it in what matters most, from 1, or null. */
  mattersAt: number | null;
  /** How hard they said it is, 1 to 5, or null. */
  struggle: number | null;
  /** The live score that counted, or null when nothing is logged. */
  score: number | null;
  /** The problem relationships whose pillar serves it. */
  problems: RelationshipKey[];
  /** Why, in plain words, one line a part. */
  reasons: string[];
  /**
   * The one reason that says most about this rank, for a screen with room for one line (2026-11-29, the fixer's review): the line of the part
   * that adds the most points, among the parts that differ from area to area (how high it matters, a struggle rated, a score logged, a
   * relationship below Courage), a tie going to the struggle, then the map, then the score, then the order. "Nothing logged" and "did not
   * rate" are the same for every area, so they lead only when nothing else has a line. With the person's own order of all five the rank is
   * their place, which always matches the order's own line ("Second on what matters most to you."), so that line is left out of the pick
   * whenever a struggle, the map or a score says something about the area, and leads only when none does (2026-12-01, the round-12 review;
   * `leadPartOf` reads it the same way).
   */
  lead: string;
  /**
   * True when the person put all five in order, so this rank is their own place and sticks (2026-12-01, the founder: "the person's order
   * sticks"); absent or false for a suggested rank. A kept rank (`StoredRank`) does not carry it.
   */
  ordered?: boolean;
  /**
   * True when the order is the band finder’s suggestion (`AreaInputs.source === 'band'`, all five; 2026-12-01, round 12): the rank is the
   * area's place in that order, `mattersAt` is null and `ordered` absent, and `BAND_RANK_REASON` is its first reason (the lead when nothing
   * else tells). Absent otherwise.
   */
  byBand?: boolean;
}
/**
 * The signals from Life's summary: an area counts only once one of its parts holds what the person logged, and then only by the mean of
 * those logged parts (`LifeArea.loggedScore`), never the area's whole score, whose other parts (a pillar's xp, a count of nothing, invoices
 * none overdue) are defaults that say nothing about the person. Without it, a mood logged well would pull its area up the ranking.
 */
export function liveSignals(summary: Pick<LifeSummary, 'areas'> | null | undefined): Partial<Record<LifeAreaKey, AreaSignal>> {
  const out: Partial<Record<LifeAreaKey, AreaSignal>> = {};
  for (const a of summary?.areas ?? []) {
    const logged = Math.max(0, Math.floor(a.logged ?? 0));
    const score = a.loggedScore;
    if (AREA_BY_KEY[a.key] && logged > 0 && typeof score === 'number' && Number.isFinite(score)) out[a.key] = { score: Math.max(0, Math.min(100, Math.round(score))), logged };
  }
  return out;
}
/** How far under Courage a floor sits, 0 (just under) to 1 (Shame). */
const depthUnder = (floor: number) => Math.max(0, Math.min(1, (COURAGE - floor) / (COURAGE - 20)));
/** Which part's line leads when two add the same points. */
const LEAD_TIE: readonly (keyof AreaRankParts)[] = ['struggle', 'problems', 'live', 'matters'];
/**
 * The five areas in the order to work on them. Once the person put all five in order, that order IS the ranking (rank = their place) and it
 * sticks, whatever the struggle, the live scores and the map say (2026-12-01, the founder's answer 3: the five areas are reorderable and the
 * person's order sticks): those stay only as the reasons under each, the lead still the one that says most. Without a full order (the one
 * tap, or none) it is a suggestion: one score an area, from the person's own inputs and the live signals, each part a whole number of points
 * with its reason; the highest first, a tie to the earlier area in LIFE_AREA_ORDER, so a changed struggle, score or problem relationship can
 * move it. Pure: the same inputs give the same ranking.
 */
export function areaPriority(inputs: AreaInputs | null | undefined, signals: AreaSignals = {}): AreaRank[] {
  const order = inputs?.order ?? [];
  // The person's own order of all five: each area once (parseAreaInputs refuses anything else, but a caller may pass any list).
  const full = LIFE_AREA_ORDER.every((a) => order.includes(a));
  // The band finder’s suggested order (2026-12-01, round 12): the rank is the place, as for the person’s own, but nothing says it is what
  // matters most to them, so it adds no points and carries its own reason first.
  const byBand = full && inputs?.source === 'band';
  const W = AREA_WEIGHTS;
  const anyRated = LIFE_AREA_ORDER.some((a) => {
    const s = inputs?.struggle?.[a];
    return typeof s === 'number' && s >= 1 && s <= 5;
  });
  const rows = LIFE_AREA_ORDER.map((area, i) => {
    const reasons: string[] = [];
    // Each part's own line, when it says something about this area alone (the lead is picked from these).
    const telling: { part: keyof AreaRankParts; line: string }[] = [];
    const name = areaName(area);
    const at = order.indexOf(area);
    const mattersAt = !byBand && at >= 0 ? at + 1 : null;
    const matters = mattersAt ? Math.round((W.matters * (LIFE_AREA_ORDER.length - mattersAt)) / (LIFE_AREA_ORDER.length - 1)) : 0;
    if (byBand) reasons.push(BAND_RANK_REASON);
    if (mattersAt) reasons.push(`${cap(rankWord(mattersAt))} on what matters most to you.`);
    if (mattersAt) telling.push({ part: 'matters', line: reasons[reasons.length - 1]! });
    const s = inputs?.struggle?.[area];
    const struggleIn = typeof s === 'number' && s >= 1 && s <= 5 ? s : null;
    // An area left unrated beside others that were rated counts as the middle (some struggle), never as no struggle: skipping one because
    // it is hard to face must not read as "fine". With none rated, every area gets the same and the order does not change.
    const struggle = struggleIn ? Math.round((W.struggle * (struggleIn - 1)) / 4) : anyRated ? Math.round(W.struggle / 2) : 0;
    if (struggleIn) reasons.push(`You rated it ${struggleWord(struggleIn).toLowerCase()}.`);
    if (struggleIn) telling.push({ part: 'struggle', line: reasons[reasons.length - 1]! });
    else if (anyRated) reasons.push('You did not rate how hard it is, so it counts as some struggle.');
    const sig = signals.live?.[area];
    let live: number;
    if (sig) {
      const c = Math.min(1, sig.logged / AREA_LIVE_FULL);
      live = Math.round(W.live * ((1 - c) * 0.5 + (c * (100 - sig.score)) / 100));
      // Named as what it is (2026-11-29, the step-4 review): the mean of the logged parts only, so it never reads as Life's ring for the
      // area, which counts every part and sits right under Start here.
      reasons.push(`From ${c < 1 ? 'the one part' : 'what'} you logged this week, your ${name.toLowerCase()} score is ${sig.score} of 100.`);
      telling.push({ part: 'live', line: reasons[reasons.length - 1]! });
    } else {
      live = Math.round(W.live / 2);
      reasons.push(`Nothing logged for ${name.toLowerCase()} lately, so its score counts as halfway.`);
    }
    const mine = (signals.problems ?? []).filter((p) => AREA_PILLARS[area].includes(p.relationship));
    const problems = Math.min(W.problems, Math.round(mine.reduce((sum, p) => sum + W.problems * (0.5 + 0.5 * depthUnder(p.floor)), 0)));
    const problemKeys = RELATIONSHIPS.map((r) => r.key).filter((k) => mine.some((p) => p.relationship === k));
    if (problemKeys.length) reasons.push(`On your map, ${listOf(problemKeys.map(nameOf))} ${problemKeys.length === 1 ? 'drops' : 'drop'} below Courage.`);
    if (problemKeys.length) telling.push({ part: 'problems', line: reasons[reasons.length - 1]! });
    const parts = { matters, struggle, live, problems };
    // With the person's own order of all five, the order's own line ("First on what matters most to you.") only repeats the rank, so a
    // struggle, the map or a score leads whenever one tells (2026-12-01, the round-12 review); the order's line leads only when nothing else does.
    const pool = full && telling.some((t) => t.part !== 'matters') ? telling.filter((t) => t.part !== 'matters') : telling;
    const lead = pool.length ? pool.reduce((best, t) => (parts[t.part] > parts[best.part] || (parts[t.part] === parts[best.part] && LEAD_TIE.indexOf(t.part) < LEAD_TIE.indexOf(best.part)) ? t : best)).line : (reasons[0] ?? '');
    return { area, i, at, points: matters + struggle + live + problems, parts, mattersAt, struggle: struggleIn, score: sig ? sig.score : null, problems: problemKeys, reasons, lead };
  });
  if (byBand) {
    // The band’s place, never moved by the points, until the person moves an area (then it is their own order, above).
    return rows.sort((a, b) => a.at - b.at || a.i - b.i).map(({ i: _i, at: _at, ...r }, n) => ({ ...r, rank: n + 1, byBand: true }));
  }
  if (full) {
    // Their place, never moved by the points: the order they gave is the order to work on them.
    return rows.sort((a, b) => (a.mattersAt ?? 9) - (b.mattersAt ?? 9) || a.i - b.i).map(({ i: _i, at: _at, ...r }, at) => ({ ...r, rank: at + 1, ordered: true }));
  }
  return rows
    .sort((a, b) => b.points - a.points || a.i - b.i)
    .map(({ i: _i, at: _at, ...r }, at) => ({ ...r, rank: at + 1 }));
}
/** The ranking in the one order of the five, for screens that list them as always and show the rank beside each. */
export const ranksInOrder = (ranks: readonly AreaRank[]): AreaRank[] => LIFE_AREA_ORDER.map((a) => ranks.find((r) => r.area === a)).filter((r): r is AreaRank => Boolean(r));

/** A rank as a check keeps it (`assessments.area_rank_json`): numbers only, so a later change of words never rewrites history. */
export interface StoredRank {
  area: LifeAreaKey;
  rank: number;
  points: number;
  struggle: number | null;
  score: number | null;
}
export const storedRanks = (ranks: readonly AreaRank[]): StoredRank[] => ranks.map((r) => ({ area: r.area, rank: r.rank, points: r.points, struggle: r.struggle, score: r.score }));
/** A kept ranking read back kindly: each area once, a rank from 1 to 5, else nothing. */
export function parseStoredRanks(raw: unknown): StoredRank[] | null {
  const v = jsonOf(raw);
  if (!Array.isArray(v)) return null;
  const seen = new Set<LifeAreaKey>();
  const out: StoredRank[] = [];
  for (const x of v) {
    if (!isObject(x)) continue;
    const area = typeof x.area === 'string' ? AREA_BY_KEY[x.area] : undefined;
    const rank = typeof x.rank === 'number' && Number.isInteger(x.rank) && x.rank >= 1 && x.rank <= 5 ? x.rank : null;
    if (!area || !rank || seen.has(area)) continue;
    seen.add(area);
    const n = (y: unknown, lo: number, hi: number) => (typeof y === 'number' && Number.isFinite(y) && y >= lo && y <= hi ? Math.round(y) : null);
    out.push({ area, rank, points: n(x.points, 0, 1000) ?? 0, struggle: n(x.struggle, 1, 5), score: n(x.score, 0, 100) });
  }
  return out.length ? out.sort((a, b) => a.rank - b.rank) : null;
}

// ---------------------------------------------------------------------------
// d. The scale: the sixteen feelings, each with the relationships where it shows up
// ---------------------------------------------------------------------------

/**
 * One walk of the map (2026-11-29, the founder: "each relationship does not need to have the 16 level scale placement, it is rather the scale
 * that defines which relationship may need to be worked upon"): for each feeling (a level's value as text, "100" for Fear), the relationships
 * where it shows up. Any number, none allowed. The same ticks as the per-relationship picker, turned the other way.
 */
export type ScaleAnswers = Partial<Record<string, RelationshipKey[]>>;
/** Why a scale cannot be kept, or null: only the sixteen levels, each a list of the seven keys. */
export function scaleProblem(raw: unknown): string | null {
  const v = jsonOf(raw);
  if (!isObject(v)) return 'Send the feelings, each with the relationships where it shows up.';
  for (const [level, list] of Object.entries(v)) {
    if (LEVEL_BY_KEY[level] === undefined) return 'That is not one of the feelings on the map.';
    if (!Array.isArray(list)) return 'List the relationships for each feeling.';
    for (const k of list) if (typeof k !== 'string' || !REL_BY_KEY[k]) return 'That is not one of the seven relationships.';
  }
  return null;
}
/** The one reader of the scale, sent or stored: levels in map order, each relationship once a level, empty levels left out. Null when it breaks the check. */
export function parseScale(raw: unknown): ScaleAnswers | null {
  if (scaleProblem(raw)) return null;
  const v = jsonOf(raw) as Record<string, string[]>;
  const out: ScaleAnswers = byKey([]);
  for (const l of MAP_LEVELS) {
    const list = v[String(l.value)];
    if (!Array.isArray(list)) continue;
    const keys = RELATIONSHIPS.map((r) => r.key).filter((k) => list.includes(k));
    if (keys.length) out[String(l.value)] = keys;
  }
  return out;
}
/** Each relationship's ticks from the scale, lowest first; a relationship with none is left out. */
export function picksFromScale(scale: ScaleAnswers): Partial<Record<RelationshipKey, number[]>> {
  const out: Partial<Record<RelationshipKey, number[]>> = {};
  for (const l of MAP_LEVELS) for (const k of scale[String(l.value)] ?? []) (out[k] ??= []).push(l.value);
  return out;
}
/** The scale from each relationship's ticks (to start a walk again from a saved map). */
export function scaleFromPicks(picks: Partial<Record<RelationshipKey, readonly number[]>>): ScaleAnswers {
  const out: ScaleAnswers = byKey([]);
  for (const l of MAP_LEVELS) {
    const keys = RELATIONSHIPS.map((r) => r.key).filter((k) => picks[k]?.includes(l.value));
    if (keys.length) out[String(l.value)] = keys;
  }
  return out;
}
/** The scale a saved map starts from: each placement's floor and core (`picksOfPlacement`). */
export const scaleFromPlacements = (placements: readonly Pick<Placement, 'relationship' | 'core' | 'floor'>[]): ScaleAnswers =>
  scaleFromPicks(Object.fromEntries(placements.map((p) => [p.relationship, picksOfPlacement(p)])) as Partial<Record<RelationshipKey, number[]>>);
/**
 * The placements a scale gives, in the seven's order: each relationship with at least one tick, through `placementFromPicks` (the one rule),
 * so every reader of placements reads them as before. A relationship with no tick has no placement.
 */
export function placementsFromScale(scale: ScaleAnswers, evidence: Partial<Record<RelationshipKey, string>> = {}): Placement[] {
  const picks = picksFromScale(scale);
  return RELATIONSHIPS.map((r) => placementFromPicks(r.key, picks[r.key] ?? [], evidence[r.key] ?? '')).filter((p): p is Placement => Boolean(p));
}

// ---------------------------------------------------------------------------
// The problem relationships
// ---------------------------------------------------------------------------

export interface ProblemRelationship {
  relationship: RelationshipKey;
  /** The lowest feeling, under Courage. */
  floor: number;
  /** How many of the feelings ticked for it are under Courage. */
  lowCount: number;
  /** What weighs there, the insecurities named for it added up (each out of ten). */
  weight: number;
  /** The best rank among the areas its pillar serves, or null with no ranking: a reason only, never the order (2026-12-01). */
  areaRank: number | null;
  areas: LifeAreaKey[];
  reason: string;
}
/**
 * Every relationship with a feeling below Courage (its floor, after `placementFlags`), any number, never only two (2026-11-29, the founder:
 * "the problem relationships that need fixing can be more than 2"). The scale decides which relationships are problems, and the order to work
 * on them is bottom up, the seven's own order from Servitude to Faith, then how low the floor is (2026-12-01, the founder: priority comes from
 * the bottom, each relationship holds up the one above it, and the five areas never reorder the relationships). The area ranking no longer
 * leads it: `areaRank` stays only as a reason ("It holds up Financial, your second area."). A pillar set aside (`away`) is never one.
 */
export function problemRelationships(
  placements: readonly Placement[],
  opts: { picks?: Partial<Record<RelationshipKey, readonly number[]>>; insecurities?: readonly Insecurity[]; ranks?: readonly { area: LifeAreaKey; rank: number }[]; away?: readonly RelationshipKey[] } = {},
): ProblemRelationship[] {
  const away = opts.away ?? [];
  const rankOf = (a: LifeAreaKey) => opts.ranks?.find((r) => r.area === a)?.rank ?? null;
  const rows = placements
    .filter((p) => !away.includes(p.relationship))
    .map((p) => ({ p, f: placementFlags(p), seat: RELATIONSHIPS.findIndex((r) => r.key === p.relationship) }))
    .filter((x) => x.f.floor < COURAGE)
    .map(({ p, f, seat }) => {
      const picks = opts.picks?.[p.relationship];
      const lowCount = picks?.length ? new Set(picks.filter((v) => v < COURAGE)).size || 1 : new Set([f.floor, f.core].filter((v) => v < COURAGE)).size;
      const weight = (opts.insecurities ?? []).filter((i) => i.relationship === p.relationship).reduce((s, i) => s + i.weight, 0);
      const areas = areasOfPillar(p.relationship);
      const ranks = areas.map(rankOf).filter((r): r is number => r !== null);
      const areaRank = ranks.length ? Math.min(...ranks) : null;
      const bits = [`Drops to ${levelName(f.floor)} under stress, below Courage.`];
      if (lowCount > 1) bits.push(`${lowCount} of the feelings you ticked here are below Courage.`);
      if (weight > 0) bits.push(`Something you named weighs here (${weightWord(weight).toLowerCase()}).`);
      if (areaRank !== null) {
        const top = areas.find((a) => rankOf(a) === areaRank)!;
        bits.push(`It holds up ${areaName(top)}, your ${rankWord(areaRank)} area.`);
      }
      return { relationship: p.relationship, floor: f.floor, lowCount, weight, areaRank, areas, reason: bits.join(' '), seat };
    });
  return rows
    .sort((a, b) => a.seat - b.seat || a.floor - b.floor)
    .map(({ seat: _seat, ...r }) => r);
}

// ---------------------------------------------------------------------------
// e. Three examples in place of one question about last week
// ---------------------------------------------------------------------------

/** The levels that have examples (the same keys as `EXAMPLE_KEYS` in levelExamples.ts; a shared test holds them together). */
export const EXAMPLE_LEVEL_KEYS = ['400', '440', '500', '540', 'courage'] as const;
export type ExampleLevelKey = (typeof EXAMPLE_LEVEL_KEYS)[number];
/** How often an example happens: a pattern that keeps coming back counts, not only last week. */
export const EXAMPLE_MARKS = [
  { key: 'often', name: 'Often' },
  { key: 'sometimes', name: 'Sometimes' },
  { key: 'not_really', name: 'Not really' },
] as const;
export type ExampleMark = (typeof EXAMPLE_MARKS)[number]['key'];
export type ExampleMarks = readonly [ExampleMark, ExampleMark, ExampleMark];
/** Each relationship's marks, by the level asked about. */
export type ExampleAnswers = Partial<Record<RelationshipKey, Partial<Record<ExampleLevelKey, ExampleMarks>>>>;
/** Two of the three happening, often or sometimes, confirm. */
export const EXAMPLES_TO_CONFIRM = 2;
const MARK_BY_KEY: Record<string, ExampleMark> = byKey(EXAMPLE_MARKS.map((m) => [m.key, m.key]));
const EXAMPLE_KEY_BY_KEY: Record<string, ExampleLevelKey> = byKey(EXAMPLE_LEVEL_KEYS.map((k) => [k, k]));
export const examplesConfirm = (marks: readonly ExampleMark[] | null | undefined): boolean => (marks ?? []).filter((m) => m === 'often' || m === 'sometimes').length >= EXAMPLES_TO_CONFIRM;
/** Why example answers cannot be kept, or null: a relationship, a level that has examples, and three marks. */
export function examplesProblem(raw: unknown): string | null {
  const v = jsonOf(raw);
  if (!isObject(v)) return 'Send how often each example happens.';
  for (const [rel, byLevel] of Object.entries(v)) {
    if (!REL_BY_KEY[rel]) return 'That is not one of the seven relationships.';
    if (!isObject(byLevel)) return 'Send how often each example happens.';
    for (const [level, marks] of Object.entries(byLevel)) {
      if (!EXAMPLE_KEY_BY_KEY[level]) return 'Those examples are not on the map.';
      if (!Array.isArray(marks) || marks.length !== 3 || marks.some((m) => typeof m !== 'string' || !MARK_BY_KEY[m])) return 'Mark each of the three examples: often, sometimes or not really.';
    }
  }
  return null;
}
/** The one reader of example answers, sent or stored: null when they break the check, empty relationships left out. */
export function parseExamples(raw: unknown): ExampleAnswers | null {
  if (examplesProblem(raw)) return null;
  const v = jsonOf(raw) as Record<string, Record<string, string[]>>;
  const out: ExampleAnswers = {};
  for (const r of RELATIONSHIPS) {
    const byLevel = v[r.key];
    if (!byLevel) continue;
    const kept: Partial<Record<ExampleLevelKey, ExampleMarks>> = {};
    for (const k of EXAMPLE_LEVEL_KEYS) if (Array.isArray(byLevel[k])) kept[k] = byLevel[k]!.map((m) => MARK_BY_KEY[m]!) as unknown as ExampleMarks;
    if (Object.keys(kept).length) out[r.key] = kept;
  }
  return out;
}
export interface ExampleCheck {
  relationship: RelationshipKey;
  key: ExampleLevelKey;
  /** `high`: placed at Inner light or higher. `rating`: four stars or more over a feeling below Courage. */
  why: 'high' | 'rating';
}
/** The examples a map asks about: each relationship placed at Inner light or higher (its level's three), and each high rating over a floor under Courage (the three Courage ones). */
export function examplesNeeded(placements: readonly Placement[], scores: Partial<Record<string, number>> = {}): ExampleCheck[] {
  const out: ExampleCheck[] = [];
  for (const p of placements) {
    const high = EXAMPLE_KEY_BY_KEY[String(p.core)];
    if (p.core >= 400 && high) out.push({ relationship: p.relationship, key: high, why: 'high' });
    if ((scores[p.relationship] ?? 0) >= 8 && placementFlags(p).floor < COURAGE) out.push({ relationship: p.relationship, key: 'courage', why: 'rating' });
  }
  return out;
}
/** The evidence line a confirmed high placement keeps (`placements.evidence`), so `placementFlags` reads it as before; empty when not confirmed. */
export function exampleEvidence(marks: readonly ExampleMark[]): string {
  if (!examplesConfirm(marks)) return '';
  const n = marks.filter((m) => m === 'often' || m === 'sometimes').length;
  return `${n} of 3 examples happen for me, often or sometimes.`;
}
/**
 * The placements with the examples applied: a relationship placed at Inner light or higher whose three examples were marked keeps an
 * evidence line when two or more happen, and none when fewer do, so `placementFlags` caps it at Acceptance as the evidence rule always did.
 * One with no marks keeps the evidence it came with (an older client's typed line).
 */
export function applyExamples(placements: readonly Placement[], examples: ExampleAnswers | null | undefined): Placement[] {
  return placements.map((p) => {
    const key = EXAMPLE_KEY_BY_KEY[String(p.core)];
    const marks = p.core >= 400 && key ? examples?.[p.relationship]?.[key] : undefined;
    return marks ? { ...p, evidence: exampleEvidence(marks) } : { ...p };
  });
}
/**
 * A high rating over a floor under Courage, settled: with the three Courage examples marked, two happening keep the score and fewer settle it
 * as `settleScore` does for fewer than four courageous days; with none marked, the old question's days decide.
 */
export function settleWithExamples(score: number, floor: number, marks: readonly ExampleMark[] | null | undefined, daysInSeven: number | null): number {
  if (marks && marks.length === 3) return examplesConfirm(marks) ? score : settleScore(score, floor, 0);
  return settleScore(score, floor, daysInSeven);
}

// ---------------------------------------------------------------------------
// g. Movement between two checks
// ---------------------------------------------------------------------------

/** A check: the onboard assessment or a monthly one, as the engine reads it. */
export interface PlanCheck {
  id?: string;
  kind?: string;
  at: string;
  placements: readonly Placement[];
  ranks?: readonly StoredRank[] | null;
  /**
   * The pillars set aside on this check. Their placement is Neutrality by rule (`awayPlacement`), never a level the person picked, so it is
   * never read as a move: setting one aside is not progress, and bringing one back is not a drop.
   */
  away?: readonly RelationshipKey[];
  /**
   * The band of a check the band finder made (2026-12-01, round 12), else null or absent. Such a check holds no placements, so no move is read
   * across it until workflow C defines how a band moves (`movementBetween` answers no events when either check has one).
   */
  band?: RelationshipKey | null;
}
export interface MovementEvent {
  kind: 'floor' | 'core' | 'placed' | 'unplaced' | 'rank' | 'struggle';
  relationship?: RelationshipKey;
  area?: LifeAreaKey;
  /** Levels, ranks or struggles as numbers; null for a side that has none. */
  from: number | null;
  to: number | null;
  /** True when it moved the good way (a level up, a struggle down), false the other way, null when it is neither (a rank, a new placement). */
  better: boolean | null;
  /** A floor that came up to Courage or over: a relationship that is no longer below it. */
  crossedCourage?: boolean;
  text: string;
}
export interface Movement {
  from: string;
  to: string;
  events: MovementEvent[];
  /** Relationships whose floor rose to Courage or over since the check before. */
  cleared: RelationshipKey[];
}
/**
 * What moved from one check to the next, in plain events: each relationship's floor and core in level names ("Family: Fear to Courage",
 * "Family, most days: Willingness to Acceptance"), a relationship placed or no longer placed, and each area's rank and struggle. Levels are
 * read after `placementFlags`, so a capped core moves only when the cap does. Nothing moved gives no events. A pillar set aside on either
 * check has no floor or core event and is never cleared: set aside now, it reads "set aside"; set aside before and placed now, it reads
 * as placed.
 */
export function movementBetween(prev: PlanCheck, latest: PlanCheck): Movement {
  // A band check (2026-12-01, round 12) holds no placements and its ranks are the band’s order: nothing is read as a move across it, either way,
  // until workflow C says how a band moves.
  if (prev.band || latest.band) return { from: prev.at, to: latest.at, events: [], cleared: [] };
  const events: MovementEvent[] = [];
  const cleared: RelationshipKey[] = [];
  const flagsOf = (c: PlanCheck) => new Map(c.placements.map((p) => [p.relationship, placementFlags(p)]));
  const before = flagsOf(prev);
  const after = flagsOf(latest);
  for (const r of RELATIONSHIPS) {
    const awayBefore = (prev.away ?? []).includes(r.key);
    const awayNow = (latest.away ?? []).includes(r.key);
    const a = awayBefore ? undefined : before.get(r.key);
    const b = awayNow ? undefined : after.get(r.key);
    if (awayBefore && awayNow) continue;
    if (awayNow) {
      events.push({ kind: 'unplaced', relationship: r.key, from: a?.floor ?? null, to: null, better: null, text: `${r.name}: set aside` });
      continue;
    }
    if (!a && !b) continue;
    if (!a && b) {
      events.push({ kind: 'placed', relationship: r.key, from: null, to: b.floor, better: null, text: `${r.name}: placed at ${b.floor === b.core ? levelName(b.core) : `${levelName(b.floor)} to ${levelName(b.core)}`}` });
      continue;
    }
    if (a && !b) {
      events.push({ kind: 'unplaced', relationship: r.key, from: a.floor, to: null, better: null, text: `${r.name}: not placed this time` });
      continue;
    }
    if (a!.floor !== b!.floor) {
      const crossed = a!.floor < COURAGE && b!.floor >= COURAGE;
      if (crossed) cleared.push(r.key);
      events.push({ kind: 'floor', relationship: r.key, from: a!.floor, to: b!.floor, better: b!.floor > a!.floor, ...(crossed ? { crossedCourage: true } : {}), text: `${r.name}: ${levelName(a!.floor)} to ${levelName(b!.floor)}` });
    }
    if (a!.core !== b!.core) events.push({ kind: 'core', relationship: r.key, from: a!.core, to: b!.core, better: b!.core > a!.core, text: `${r.name}, most days: ${levelName(a!.core)} to ${levelName(b!.core)}` });
  }
  for (const area of LIFE_AREA_ORDER) {
    const a = prev.ranks?.find((x) => x.area === area);
    const b = latest.ranks?.find((x) => x.area === area);
    if (!a || !b) continue;
    if (a.rank !== b.rank) events.push({ kind: 'rank', area, from: a.rank, to: b.rank, better: null, text: `${areaName(area)}: ${rankWord(a.rank)} to ${rankWord(b.rank)} of your areas` });
    if (a.struggle !== null && b.struggle !== null && a.struggle !== b.struggle) events.push({ kind: 'struggle', area, from: a.struggle, to: b.struggle, better: b.struggle < a.struggle, text: `${areaName(area)}: ${struggleWord(a.struggle).toLowerCase()} to ${struggleWord(b.struggle).toLowerCase()}` });
  }
  return { from: prev.at, to: latest.at, events, cleared };
}

// ---------------------------------------------------------------------------
// What the ranking moves: the pillars and apps it suggests, and the monthly check
// ---------------------------------------------------------------------------

/**
 * The pillars to work on, suggested: every problem relationship in its order, then the pillars that serve the areas in rank order, each once,
 * never one set aside. The person still picks; nothing is forced.
 */
export function suggestedPillars(problems: readonly ProblemRelationship[], ranks: readonly AreaRank[], away: readonly RelationshipKey[] = []): RelationshipKey[] {
  const out: RelationshipKey[] = [];
  const add = (k: RelationshipKey) => {
    if (!away.includes(k) && !out.includes(k)) out.push(k);
  };
  problems.forEach((p) => add(p.relationship));
  [...ranks].sort((a, b) => a.rank - b.rank).forEach((r) => AREA_PILLARS[r.area].forEach(add));
  return out;
}
/** The home apps of the areas, in rank order: what the setup and Home suggest first. */
export const suggestedApps = (ranks: readonly AreaRank[]): string[] => [...ranks].sort((a, b) => a.rank - b.rank).map((r) => AREA_HOME[r.area].app);
/** Days from one check to the next: the monthly check. */
export const RECHECK_DAYS = 30;
/** The day the next check is due, from the day of the last one (YYYY-MM-DD), or null for a day that is not one. */
export const nextCheckOn = (lastDay: string): string | null => (DATE_PATTERN.test(lastDay) ? addDays(lastDay, RECHECK_DAYS) : null);
/**
 * The next check's day, one rule for the plan view and Home's brief (2026-11-30, the life plan's step 6): the contract's monthly review when
 * there is a contract (`monthly`, as GET /session works it out), else RECHECK_DAYS after the last check's own day, else none.
 */
export function nextCheckFrom(monthly: string | null | undefined, lastDay: string | null | undefined): string | null {
  if (monthly && DATE_PATTERN.test(monthly)) return monthly;
  return lastDay && DATE_PATTERN.test(lastDay) ? nextCheckOn(lastDay) : null;
}
/**
 * Whether the monthly check is due on `today` (the person's own day): one rule for Home's brief, the life map and AI chat (2026-11-30, the
 * review of steps 5 and 6). A check exists and its due day (`dueOn`) has come: the contract's monthly review as stored, which moves only when
 * a check is kept or the plan is signed, so one that went by without a check stays due; else RECHECK_DAYS after the last check's own day.
 * Never thirty days since the last check while a contract names a later day, so a plan signed again with no new check is due on its own day.
 */
export function checkIsDue(view: Pick<LifePlanView, 'checks' | 'dueOn'>, today: string): boolean {
  if (view.checks < 1 || !DATE_PATTERN.test(today)) return false;
  return Boolean(view.dueOn && DATE_PATTERN.test(view.dueOn) && view.dueOn <= today);
}

// ---------------------------------------------------------------------------
// The monthly check (2026-11-30, the life plan's step 5; the founder accepted "a monthly re-check that moves you to the next pillar or
// area"): when it is due, the cron's one note on that day, what moves on after it, and the notes for each move up.
// ---------------------------------------------------------------------------

/**
 * The contract's monthly review on or after a day: the stored date stepped on by whole RECHECK_DAYS until it is not before `date`. It is
 * stored at signing and moved on after each check, so GET /session's date and the cron's reminder name one day.
 */
export function monthlyOnOrAfter(stored: string, date: string): string {
  if (!DATE_PATTERN.test(stored) || !DATE_PATTERN.test(date) || stored >= date) return stored;
  const gap = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${stored}T00:00:00Z`)) / 86_400_000);
  return addDays(stored, Math.ceil(gap / RECHECK_DAYS) * RECHECK_DAYS);
}
/**
 * The day the monthly check is due as of `today` (the person's own day): the contract's monthly review, stepped on as GET /session steps it,
 * else RECHECK_DAYS after the last check's own day (`nextCheckFrom`, the plan view's rule), else none.
 */
export const checkDueOn = (input: { lastCheckDay: string | null; nextMonthly: string | null; today: string }): string | null =>
  nextCheckFrom(input.nextMonthly && DATE_PATTERN.test(input.nextMonthly) ? monthlyOnOrAfter(input.nextMonthly, input.today) : null, input.lastCheckDay);
/** The monthly check's note goes from nine in the morning on its day, in the person's zone. */
export const CHECK_NOTE_MINUTES = 9 * 60;
/** Nine on a day in a zone, as the instant the cron next looks at someone (`users.check_remind_at`). */
export const checkRemindAt = (day: string, zone: string): string => zonedToUtc(day, CHECK_NOTE_MINUTES, zone).toISOString();
/** The note itself, the same for everyone: it names no relationship and no level. */
export const CHECK_NOTE = {
  title: 'Your monthly check is due',
  body: 'A few quick taps and a few lines, then see what moved since last time.',
  link: '/session?check=monthly',
} as const;
export interface CheckReminderStep {
  /** The due day to send the note for now, or null for no note this time. */
  send: string | null;
  /** When to look at this person next (an ISO instant), or null for not until another check is kept. */
  remindAt: string | null;
  /**
   * A band user's halfway note (2026-12-01, round 12, workflow C; the founder's plan: "around day 15, a halfway note"): the halfway day to send
   * it for now, or null. Present only when `half` was asked.
   */
  sendHalf?: string | null;
}
/** How many days before the monthly check's due day a band user's halfway note goes (the lead's call: day 15 of a month of thirty). */
export const BAND_HALF_DAYS = 15;
/**
 * One person's monthly check reminder, as the cron reads it (the one rule, pure): before nine on the due day it only waits for nine there;
 * from nine, one note within the window (`windowMin`, an hour unless the ticks fell behind), never sent late; then, with a contract, the
 * next monthly review's nine, else nothing more until the next check (the plan's next check never moves on without a contract). A day
 * already gone by sends nothing.
 *
 * `half` (a band user only, 2026-12-01, round 12, workflow C): before the due day's nine the person is looked at first on the halfway day's
 * nine (BAND_HALF_DAYS before the due day), when one note (`sendHalf`) goes within the window, never late, and then at the due day's nine as
 * before. Everyone else reads exactly as before.
 */
export function checkReminderStep(input: { due: string | null; today: string; now: Date; zone: string; windowMin: number; contract: boolean; half?: boolean }): CheckReminderStep {
  const { due, today, now, zone } = input;
  if (!due || !DATE_PATTERN.test(due) || !DATE_PATTERN.test(today)) return { send: null, remindAt: null };
  const at = zonedToUtc(due, CHECK_NOTE_MINUTES, zone).getTime();
  if (input.half && now.getTime() < at) {
    const h = addDays(due, -BAND_HALF_DAYS);
    const hAt = zonedToUtc(h, CHECK_NOTE_MINUTES, zone).getTime();
    if (now.getTime() < hAt) return { send: null, remindAt: new Date(hAt).toISOString(), sendHalf: null };
    const onTime = h === today && now.getTime() - hAt <= input.windowMin * 60_000;
    return { send: null, remindAt: new Date(at).toISOString(), sendHalf: onTime ? h : null };
  }
  if (due > today || now.getTime() < at) {
    // Never the same instant again in a loop: a zone the clock disagrees with waits an hour.
    return { send: null, remindAt: new Date(at > now.getTime() ? at : now.getTime() + 60 * 60_000).toISOString() };
  }
  const late = due < today || now.getTime() - at > input.windowMin * 60_000;
  return { send: late ? null : due, remindAt: input.contract ? checkRemindAt(addDays(due, RECHECK_DAYS), zone) : null };
}

/** One inbox note for a relationship that moved up between two checks (never one that moved down). */
export interface MoveUpNote {
  relationship: RelationshipKey;
  title: string;
  body: string;
}
/**
 * The notes a check writes for each move up (2026-11-30, the founder: "this movement should get accounted for and shown when progress
 * occurs"): one a relationship whose floor or core rose and neither fell, its title the floor's move when the floor rose ("Family rose from
 * Fear to Courage"), else the core's. A move down, a relationship set aside or placed for the first time, a rank and a struggle write none.
 */
export function moveUpNotes(movement: Pick<Movement, 'events'> | null | undefined): MoveUpNote[] {
  const out: MoveUpNote[] = [];
  for (const r of RELATIONSHIPS) {
    const mine = (movement?.events ?? []).filter((e) => e.relationship === r.key && (e.kind === 'floor' || e.kind === 'core') && typeof e.from === 'number' && typeof e.to === 'number');
    if (!mine.some((e) => e.better === true) || mine.some((e) => e.better === false)) continue;
    const floor = mine.find((e) => e.kind === 'floor');
    const core = mine.find((e) => e.kind === 'core');
    const lead = floor ?? core!;
    const bits = [
      floor ? (floor.crossedCourage ? `Under stress it now holds at ${levelName(floor.to!)}, no longer below Courage.` : `Under stress it now drops only to ${levelName(floor.to!)}.`) : '',
      core ? `Most days it sits at ${levelName(core.to!)} now.` : '',
      'See how you have moved on your life map.',
    ].filter(Boolean);
    out.push({ relationship: r.key, title: `${r.name} rose from ${levelName(lead.from!)} to ${levelName(lead.to!)}`, body: bits.join(' ') });
  }
  return out;
}

/** What the monthly check offers once it is kept: the focus pillars that hold at Courage now, and the next one to work on. */
export interface MovingOn {
  /**
   * Focus pillars whose floor held at Courage or above on both of the last two checks (placed, not set aside on either): the ones that
   * hold, so the focus card leaves them unticked and the next one is offered.
   */
  holding: RelationshipKey[];
  /**
   * Focus pillars at Courage or above on the newest check but not on the one before (or with no check before it, or one less than
   * HOLD_GAP_DAYS earlier): they reached Courage this time, so they stay in the focus, with one line saying so, until a second check in a row,
   * three weeks or more on, finds them there.
   */
  reached: RelationshipKey[];
  /** The next relationship that needs work in the work order and is not in the focus, offered only while a focus pillar holds; else null. */
  next: WorkStep | null;
}
/** How many checks in a row a focus pillar's floor must sit at Courage or above before moving on is offered (2026-11-30, the founder). */
export const HOLD_CHECKS = 2;
/**
 * How many days apart the last two checks must be for the floor to count as holding (the round-10 review, 2026-11-30): the founder's reason
 * for two checks is "one good month can be luck, two in a row means it holds", and the life map offers Do your monthly check at any time,
 * so a second check minutes after the first would otherwise count. Three weeks is the review's suggestion, the founder's call to change.
 */
export const HOLD_GAP_DAYS = 21;
/** Whole days between two checks' instants (their UTC days), or null when either is not a stamp. */
function daysApart(from: string, to: string): number | null {
  const a = Date.parse(`${from.slice(0, 10)}T00:00:00.000Z`);
  const b = Date.parse(`${to.slice(0, 10)}T00:00:00.000Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : null;
}
/**
 * Whether a relationship's floor was at Courage or above on the check before the newest, read from what moved between the two (`movement`,
 * the view's last two checks, after `placementFlags` like the newest): a floor that moved says where it was, one placed this time or set
 * aside on either check was not there, and one with no move at all sat where it sits now. No check before (no movement) is not there either,
 * and neither is a check before that came less than HOLD_GAP_DAYS earlier: two checks a minute apart are one look, not two months.
 */
function heldBefore(movement: Movement | null | undefined, k: RelationshipKey, floorNow: number): boolean {
  if (!movement) return false;
  const gap = daysApart(movement.from, movement.to);
  if (gap === null || gap < HOLD_GAP_DAYS) return false;
  const mine = movement.events.filter((e) => e.relationship === k);
  if (mine.some((e) => e.kind === 'placed' || e.kind === 'unplaced')) return false;
  const floor = mine.find((e) => e.kind === 'floor');
  const before = floor ? floor.from : floorNow;
  return typeof before === 'number' && before >= COURAGE;
}
/**
 * Moving on after a check (2026-11-30, the founder accepted "a monthly re-check that moves you to the next pillar or area", then said yes to
 * "wait for two checks in a row at Courage before suggesting you move on": one good month can be luck, two in a row means it holds): once a
 * focus pillar's floor has held at Courage or above even under stress on the last HOLD_CHECKS checks, the next relationship that needs work
 * in the order to work through (`workOrder`) that is not in the focus yet. A focus pillar that reached Courage only this time is `reached`:
 * it stays in the focus. It only offers; the person picks, and nothing moves by itself.
 */
export function movingOn(view: Pick<LifePlanView, 'problems' | 'areas' | 'suggested' | 'inputs' | 'movement'>, focus: readonly RelationshipKey[]): MovingOn {
  const away = view.inputs.away ?? [];
  const placed = (view.inputs.placements ?? []).filter((p) => !away.includes(p.relationship));
  const holding: RelationshipKey[] = [];
  const reached: RelationshipKey[] = [];
  for (const k of focus) {
    const p = placed.find((x) => x.relationship === k);
    const floor = p ? placementFlags(p).floor : null;
    if (floor === null || floor < COURAGE) continue;
    (heldBefore(view.movement, k, floor) ? holding : reached).push(k);
  }
  if (!holding.length) return { holding, reached, next: null };
  const next = workOrder(view, placed.map((p) => p.relationship)).find((s) => s.needsWork && !focus.includes(s.relationship)) ?? null;
  return { holding, reached, next };
}

/** How many pillars the focus suggests when nothing drops below Courage: the plan's own first ones. */
export const FOCUS_WHEN_NONE = 2;
/**
 * The focus a check suggests, one rule for the route and the session (2026-11-29, the founder: "the problem relationships that need fixing
 * can be more than 2"): every relationship that needs work, any number, in the plan's order; with none below Courage, the plan's own first
 * FOCUS_WHEN_NONE pillars. With `placed` (the relationships the map placed and did not set aside), only those, since a focus pillar must be on
 * the map (POST /session/plan keeps no other). The person still unticks any, keeping at least one.
 */
export function suggestedFocus(view: Pick<LifePlanView, 'problems' | 'suggested'>, placed?: readonly RelationshipKey[]): RelationshipKey[] {
  if (view.problems.length) return view.problems.map((p) => p.relationship);
  return view.suggested.pillars.filter((k) => !placed || placed.includes(k)).slice(0, FOCUS_WHEN_NONE);
}
/** The next feeling up the map from a level: what the next step looks like for a relationship that needs work. Null at the top. */
export const levelAbove = (value: number): MapLevel | null => [...MAP_LEVELS].sort((a, b) => a.value - b.value).find((l) => l.value > value) ?? null;
export interface WorkStep {
  relationship: RelationshipKey;
  /** True for a relationship below Courage. */
  needsWork: boolean;
  why: string;
}
/**
 * The order to work through the pillars, with why: every one that needs work first, with its own reason, then the rest by the best rank of
 * the area each holds up ("It holds up Financial, your second area."). Never a pillar set aside (`suggestedPillars` leaves them out). With
 * `placed`, the relationships the map placed, one the walk left with no tick says so instead of "At Courage or above", which it never said.
 */
export function workOrder(view: Pick<LifePlanView, 'problems' | 'areas' | 'suggested'>, placed?: readonly RelationshipKey[]): WorkStep[] {
  const rankOf = (a: LifeAreaKey) => view.areas.find((r) => r.area === a)?.rank ?? null;
  return view.suggested.pillars.map((k) => {
    const problem = view.problems.find((p) => p.relationship === k);
    if (problem) return { relationship: k, needsWork: true, why: problem.reason };
    const ranked = areasOfPillar(k)
      .map((a) => ({ a, rank: rankOf(a) }))
      .filter((x): x is { a: LifeAreaKey; rank: number } => x.rank !== null)
      .sort((x, y) => x.rank - y.rank)[0];
    const lead = placed && !placed.includes(k) ? 'Not on your map this time.' : 'At Courage or above.';
    return { relationship: k, needsWork: false, why: ranked ? `${lead} It holds up ${areaName(ranked.a)}, your ${rankWord(ranked.rank)} area.` : lead };
  });
}

// ---------------------------------------------------------------------------
// h. What the setup chat said, offered as suggestions for the five areas
// ---------------------------------------------------------------------------

/**
 * The areas a setup goal points to (2026-11-29, the founder: "allow the setup chats answers to be updated later based on the goals later, but
 * show them as suggestions"). Only where the goal's own words (SETUP_GOALS) meet an area's own words (LIFE_AREAS): money, paid work, selling
 * and invoices are Financial; learning is Mental; meeting people is Emotional (the people close to you); moving and eating are Physical; feeling
 * better day to day is mood, sleep and stress, so Emotional, Physical and Mental. A goal with no clear area (growing an audience, working on
 * yourself, planning the week, a coach) suggests none. Looked up through objects with no prototype.
 */
export const GOAL_AREAS: Readonly<Record<string, readonly LifeAreaKey[]>> = byKey([
  ['earn', ['financial']],
  ['work', ['financial']],
  ['sell', ['financial']],
  ['clients', ['financial']],
  ['money', ['financial']],
  ['learn', ['mental']],
  ['people', ['emotional']],
  ['health', ['physical', 'mental', 'emotional']],
  ['move', ['physical']],
  ['eat', ['physical']],
]);
/** The area each thing that gets in the way weighs on (SETUP_BLOCKERS): focus and stress the mind, energy and sleep the body, being alone the heart, money the wallet. Time and not knowing where to start weigh on none. */
export const BLOCKER_AREAS: Readonly<Record<string, readonly LifeAreaKey[]>> = byKey([
  ['focus', ['mental']],
  ['stress', ['mental']],
  ['energy', ['physical']],
  ['sleep', ['physical']],
  ['alone', ['emotional']],
  ['cash', ['financial']],
]);
/** The areas a tag points to (IDENTITIES), only where the tag says it plainly: studying and reading are learning, a business or a living is money, moving is the body, family is the heart, yoga and faith are stillness. */
export const IDENTITY_AREAS: Readonly<Record<string, readonly LifeAreaKey[]>> = byKey([
  ['student', ['mental']],
  ['reader', ['mental']],
  ['founder', ['financial']],
  ['agency_owner', ['financial']],
  ['freelancer', ['financial']],
  ['earning', ['financial']],
  ['full_time', ['financial']],
  ['runner', ['physical']],
  ['gym', ['physical']],
  ['swimmer', ['physical']],
  ['parent', ['emotional']],
  ['yogi', ['physical', 'spiritual']],
  ['spiritual', ['spiritual']],
]);
/** What the setup chat holds, as the session reads it: the goals and blockers (`users.intake_json`) and the tags (`users.identities`). */
export interface SetupSaid {
  goals?: readonly string[];
  blockers?: readonly string[];
  identities?: readonly string[];
}
/** How each setup answer is said in a reason: its own words in the setup lists (`to` for a goal, `because` for a blocker or a tag), so a reason is never invented. */
const SETUP_WORDS = {
  goal: (k: string) => SETUP_GOAL_BY_KEY[k]?.to ?? null,
  blocker: (k: string) => SETUP_BLOCKER_BY_KEY[k]?.because ?? null,
  identity: (k: string) => IDENTITY_BY_KEY[k]?.because ?? null,
};
export interface AreaSuggestion {
  area: LifeAreaKey;
  /** Why it may matter most, one line a goal or tag that points to it. */
  matters: string[];
  /** A suggested struggle from what gets in the way: one thing is Some struggle (3), two or more A big struggle (4); null when none was named. */
  struggle: number | null;
  /** Why, one line a thing that gets in the way. */
  struggleWhy: string[];
}
export interface AreaSuggestions {
  /** The five in a suggested order of what matters most: a goal counts twice a tag, each shared out over the areas it names, a tie to LIFE_AREA_ORDER; empty when nothing points to any. */
  order: LifeAreaKey[];
  /** One per area, in LIFE_AREA_ORDER. */
  areas: AreaSuggestion[];
  /** True when the setup said anything that points to an area. */
  any: boolean;
}
/**
 * The setup chat's answers as suggestions for the areas card (2026-11-29): which areas may matter most and which may be a struggle, each with
 * the reason in the person's own setup words. Pure, never invented: an answer with no area in the maps above suggests nothing, and nothing is
 * kept until the person says yes to it on the card.
 */
export function areaSuggestions(said: SetupSaid | null | undefined): AreaSuggestions {
  const words = SETUP_WORDS;
  const matters = new Map<LifeAreaKey, { points: number; why: string[] }>(LIFE_AREA_ORDER.map((a) => [a, { points: 0, why: [] }]));
  const struggle = new Map<LifeAreaKey, string[]>(LIFE_AREA_ORDER.map((a) => [a, []]));
  const seen = (list: readonly string[] | undefined) => [...new Set((list ?? []).filter((x): x is string => typeof x === 'string'))];
  // A goal is worth 12 and a tag 6, shared out over the areas each names, so "health" (three areas) never outweighs "money" (one) just
  // by naming more of them (12 and 6 divide by one, two and three, so the points stay whole).
  const add = (areas: readonly LifeAreaKey[] | undefined, points: number, line: string | null) => {
    if (!areas || !line || areas.length === 0) return;
    const share = Math.floor(points / areas.length);
    for (const a of areas) {
      const m = matters.get(a)!;
      m.points += share;
      if (!m.why.includes(line)) m.why.push(line);
    }
  };
  for (const g of seen(said?.goals)) {
    const to = words.goal(g);
    add(GOAL_AREAS[g], 12, to ? `In setup you said you want to ${to}.` : null);
  }
  for (const t of seen(said?.identities)) {
    const because = words.identity(t);
    add(IDENTITY_AREAS[t], 6, because ? `In setup you said ${because}.` : null);
  }
  for (const b of seen(said?.blockers)) {
    const because = words.blocker(b);
    if (!because) continue;
    for (const a of BLOCKER_AREAS[b] ?? []) struggle.get(a)!.push(`In setup you said ${because}.`);
  }
  const any = LIFE_AREA_ORDER.some((a) => matters.get(a)!.points > 0 || struggle.get(a)!.length > 0);
  const pointsAny = LIFE_AREA_ORDER.some((a) => matters.get(a)!.points > 0);
  const order = pointsAny ? LIFE_AREA_ORDER.map((a, i) => ({ a, i, p: matters.get(a)!.points })).sort((x, y) => y.p - x.p || x.i - y.i).map((x) => x.a) : [];
  return {
    order,
    any,
    areas: LIFE_AREA_ORDER.map((area) => {
      const why = struggle.get(area)!;
      return { area, matters: matters.get(area)!.why, struggle: why.length === 0 ? null : why.length === 1 ? 3 : 4, struggleWhy: why };
    }),
  };
}
/** The suggestions as the inputs the areas card starts from, or null when the setup suggested nothing. The person changes any of it. */
export function suggestedAreaInputs(s: AreaSuggestions): AreaInputs | null {
  if (!s.any) return null;
  const struggle: Partial<Record<LifeAreaKey, number>> = {};
  for (const a of s.areas) if (a.struggle !== null) struggle[a.area] = a.struggle;
  return { order: s.order, struggle };
}

/**
 * One app suggested to show (2026-11-29, the life plan's step 4). `basis` is what it stands on (the setup's reason, or the plan's first area),
 * so an app set aside on a device stays aside only while it stands on the same thing: a new answer that fits it again brings it back.
 */
export interface AppSuggestion {
  key: string;
  /** Why, in one line: matchSetup's own reason, or the plan's first area. */
  why: string;
  from: 'setup' | 'plan';
  basis: string;
}
/**
 * Whether a rank says anything about the person: a place in what matters most, a struggle rated, a score logged or a relationship below
 * Courage. With none of these the rank is the usual order alone (a full tie), so no screen presents it as a priority (Start here, an area's
 * ordinal line, a rank tag, the plan's suggested app; 2026-11-29, the step-4 review).
 */
export const rankSaysWhy = (r: Pick<AreaRank, 'mattersAt' | 'struggle' | 'score' | 'problems'> & { byBand?: boolean }): boolean =>
  r.byBand === true || r.mattersAt !== null || r.struggle !== null || r.score !== null || r.problems.length > 0;
/**
 * The apps to suggest showing (2026-11-29, the founder: "allow the setup chats answers to be updated later based on the goals later, but show
 * them as suggestions", and his yes to the ranking moving which apps are suggested): the apps `matchSetup` picks for the answers as they are
 * now, each with its own reason (only ones an answer weighs, never the start-anywhere picks of too little to go on), then the home app of the
 * plan's first area (`AREA_HOME`), but only when that first place says something about the person, never one won by the usual order alone.
 * Each app once, and only an app the person may show (`available`: the setup's switchable apps open to them) that is not shown now. Pure; it
 * switches nothing, a screen offers each with an outline Show.
 *
 * `since` (2026-11-29, the step-4 review) is the answers the setup rows are measured against: an app `matchSetup` already offered for them
 * (its picks or its could-fit-too) with the same reason is left out, so an app the person unticked in the setup chat, or hid later, is never
 * offered again until a changed answer gives it a new reason. Apps passes the answers the setup chat last saved (`Intake.base`), Profile
 * the answers it opened with, so it lists only what the change brought.
 */
export function appSuggestions(input: { setup: SetupAnswers; since?: SetupAnswers | null; ranks?: readonly AreaRank[] | null; available: readonly string[]; shown: (key: string) => boolean }): AppSuggestion[] {
  const out: AppSuggestion[] = [];
  const add = (s: AppSuggestion) => {
    if (!input.available.includes(s.key) || input.shown(s.key) || out.some((o) => o.key === s.key)) return;
    out.push(s);
  };
  const { setup, since } = input;
  const before = since ? matchSetup(since, input.available) : null;
  const offered = new Set(before ? [...before.apps, ...before.more].map((a) => `${a.key}\n${a.why}`) : []);
  if (setup.identities.length + setup.goals.length + setup.blockers.length > 0) {
    for (const a of matchSetup(setup, input.available).apps) if (a.score > 0 && !offered.has(`${a.key}\n${a.why}`)) add({ key: a.key, why: a.why, from: 'setup', basis: `setup:${a.why}` });
  }
  const first = [...(input.ranks ?? [])].sort((a, b) => a.rank - b.rank)[0];
  if (first && rankSaysWhy(first)) add({ key: AREA_HOME[first.area].app, why: `For ${areaName(first.area)}, your first area to work on.`, from: 'plan', basis: `plan:${first.area}` });
  return out;
}

// ---------------------------------------------------------------------------
// What GET /session?plan=1 and GET /session/progress answer
// ---------------------------------------------------------------------------

/** The latest inputs, as the person gave them. */
export interface LifePlanInputs {
  /** The check the latest inputs came from, and when. */
  checkId: string | null;
  at: string | null;
  areas: AreaInputs | null;
  /**
   * The check the area inputs came from (they may be an older check's), so the short session's Carry on asks what matters most again unless
   * this check holds its own (the round-11 review). Null with none.
   */
  areasFrom?: string | null;
  idealDay: IdealDay | null;
  scale: ScaleAnswers | null;
  examples: ExampleAnswers | null;
  /**
   * What the newest check said in the short strategy session (2026-11-30): its weighing picks and how often each line sounded like the person,
   * by key, never the words (those are the Worker's, GET /session/words). Null for a check made by walking the map. Only to the owner: GET
   * /session leaves it out for a call AI chat makes, and the coach's and AI chat's readings never carry `inputs`.
   */
  sounds: Sounds | null;
  /**
   * The newest check's placements and the pillars it set aside: what `problems` was read from, so the life map's other parts (each one's
   * core, the steady and set-aside lists, the walk's spans) say the same as the plan once a later check exists (2026-11-29, the review of
   * step 3). Empty with no check; `away` falls back to the onboard assessment's like `problems` does.
   */
  placements: Placement[];
  away: RelationshipKey[];
  /**
   * The band of the newest check when the band finder made it (2026-12-01, round 12), else null. Screens read a band plan from it: the areas
   * follow the band’s order until moved, and its monthly check falls due like any other (workflow C, 2026-12-01). Optional only so an
   * answer from before it still reads.
   */
  band?: RelationshipKey | null;
}
export interface LifePlanView {
  inputs: LifePlanInputs;
  /** The live ranking, by priority: worked out on read from the latest inputs and the live signals, so it changes as the data does. */
  areas: AreaRank[];
  /** Every relationship below Courage on the latest check, in the order to work on them. */
  problems: ProblemRelationship[];
  /** What moved between the last two checks, or null with fewer than two. */
  movement: Movement | null;
  suggested: { pillars: RelationshipKey[]; apps: string[] };
  /** How many checks there are, the last one's day and when the next is due. */
  checks: number;
  lastCheck: string | null;
  /** The next check's day shown: the contract's monthly review stepped on to today or later, else a month after the last check. */
  nextCheck: string | null;
  /**
   * The day the check fell or falls due (`checkIsDue` reads it): the contract's monthly review as stored, never stepped on, so it stays in
   * the past while a missed check waits; else RECHECK_DAYS after the last check's day. Equal to `nextCheck` until that day goes by.
   */
  dueOn: string | null;
  /**
   * The open band stage (2026-12-01, round 12, workflow C): the band being worked on and where the person sits inside it, as a step, never
   * its name (the name is the founder's table's words). Set by GET /session from the open `band_stages` row, for the owner and for AI chat
   * when the plan is open to it; absent or null with no band. `lifePlanForAi` reads it as a side.
   */
  bandStage?: { band: RelationshipKey; marker: MarkerStep | null } | null;
}
export interface ProgressCheck {
  id: string;
  kind: string;
  at: string;
  /** `away`: set aside on this check, so its Neutrality is the rule's, not a level the person picked. */
  levels: { relationship: RelationshipKey; core: number; floor: number; capped: boolean; away: boolean }[];
  ranks: StoredRank[] | null;
  /** What moved since the check before it (none for the first; none across a band check, `movementBetween`). */
  moved: MovementEvent[];
  /** The band of a check the band finder made (2026-12-01, round 12); absent on every other check. */
  band?: RelationshipKey | null;
}
export interface LifePlanProgress {
  /** Newest first, at most PROGRESS_CHECKS. */
  checks: ProgressCheck[];
  more: boolean;
}
/** How many checks the progress answer holds: a year of monthly ones. */
export const PROGRESS_CHECKS = 12;

/**
 * The view from what the server read: the checks newest first, the latest inputs, and Life's summary. Pure, so the tests read it.
 * `dayOf` turns a check's instant into the person's own calendar day (the server passes `dayInZone` with their zone), never the UTC day an
 * instant's first ten letters would give. `monthly` is the contract's next monthly review when there is a contract: one date for the
 * monthly check, the one the life map shows; without a contract the next check is RECHECK_DAYS after the last one's day.
 */
export function lifePlanView(input: {
  checks: readonly (PlanCheck & { id: string; scale?: ScaleAnswers | null; examples?: ExampleAnswers | null; sounds?: Sounds | null; idealDay?: IdealDay | null; insecurities?: readonly Insecurity[]; away?: readonly RelationshipKey[] })[];
  areas: { checkId: string; at: string; inputs: AreaInputs } | null;
  summary: Pick<LifeSummary, 'areas'> | null;
  fallback?: { insecurities?: readonly Insecurity[]; idealDay?: IdealDay | null; away?: readonly RelationshipKey[] };
  checkCount: number;
  dayOf: (at: string) => string;
  monthly?: string | null;
  /** The contract's monthly review as stored, not stepped on (`dueOn`); `monthly` when not given. */
  dueMonthly?: string | null;
  /** The open band stage, passed through to `bandStage` when given (2026-12-01, round 12, workflow C). */
  bandStage?: LifePlanView['bandStage'];
}): LifePlanView {
  const latest = input.checks[0] ?? null;
  const prev = input.checks[1] ?? null;
  const away = latest?.away ?? input.fallback?.away ?? [];
  // The newest check's own answer, an empty list included (a check that did not ask carries the one before forward when it is kept).
  const insecurities = latest ? (latest.insecurities ?? []) : (input.fallback?.insecurities ?? []);
  const picks = latest?.scale ? picksFromScale(latest.scale) : undefined;
  const placements = latest?.placements ?? [];
  const unranked = problemRelationships(placements, { picks, insecurities, away });
  const areas = areaPriority(input.areas?.inputs ?? null, { live: liveSignals(input.summary), problems: unranked });
  const problems = problemRelationships(placements, { picks, insecurities, away, ranks: areas });
  const own = latest ? input.dayOf(latest.at) : null;
  const lastDay = own && DATE_PATTERN.test(own) ? own : null;
  const monthly = input.monthly && DATE_PATTERN.test(input.monthly) ? input.monthly : null;
  const stored = input.dueMonthly === undefined ? monthly : input.dueMonthly && DATE_PATTERN.test(input.dueMonthly) ? input.dueMonthly : null;
  // A band check (2026-12-01, round 12) is a check like any other for when the next one falls due (workflow C, the monthly band check): the
  // contract's monthly review, else RECHECK_DAYS after the newest check's own day, a monthly band row included.
  const band = latest?.band ?? null;
  return {
    inputs: {
      checkId: latest?.id ?? null,
      at: latest?.at ?? null,
      areas: input.areas?.inputs ?? null,
      areasFrom: input.areas?.checkId ?? null,
      idealDay: latest?.idealDay ?? input.fallback?.idealDay ?? null,
      scale: latest?.scale ?? null,
      examples: latest?.examples ?? null,
      sounds: latest?.sounds ?? null,
      placements: [...placements],
      away: [...away],
      band,
    },
    areas,
    problems,
    movement: latest && prev ? movementBetween(prev, latest) : null,
    suggested: { pillars: suggestedPillars(problems, areas, away), apps: suggestedApps(areas) },
    checks: input.checkCount,
    lastCheck: lastDay,
    nextCheck: nextCheckFrom(monthly, lastDay),
    dueOn: nextCheckFrom(stored, lastDay),
    ...(input.bandStage !== undefined ? { bandStage: input.bandStage } : {}),
  };
}
/**
 * The progress answer from the checks newest first (with one more than `max` when there are more). `max` is PROGRESS_CHECKS for the life map;
 * a review reads its own period's checks and passes how many it read, so none it needs is cut (2026-11-30, the review of steps 5 and 6).
 */
export function lifePlanProgress(checks: readonly (PlanCheck & { id: string; kind: string })[], max: number = PROGRESS_CHECKS): LifePlanProgress {
  const shown = checks.slice(0, max);
  return {
    checks: shown.map((c, i) => {
      const older = checks[i + 1];
      return {
        id: c.id,
        kind: c.kind,
        at: c.at,
        levels: c.placements.map((p) => {
          const f = placementFlags(p);
          return { relationship: p.relationship, core: f.core, floor: f.floor, capped: f.capped, away: (c.away ?? []).includes(p.relationship) };
        }),
        ranks: c.ranks ? [...c.ranks] : null,
        moved: older ? movementBetween(older, c).events : [],
        ...(c.band ? { band: c.band } : {}),
      };
    }),
    more: checks.length > max,
  };
}
/** An ideal day read kindly, and its one check, re-exported so the screens that read the plan need only this chunk. */
export { idealDayProblem, parseIdealDay };
