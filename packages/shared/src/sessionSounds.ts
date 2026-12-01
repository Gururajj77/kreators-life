import { byKey, RELATIONSHIP_BY_KEY, RELATIONSHIPS } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { DEFAULT_PILLAR, QUESTION_BY_ID } from './pillars.ts';
import { AWAY_LEVEL, awayPlacement, COURAGE, levelByValue, placementFlags } from './session.ts';
import type { Placement } from './session.ts';
import { EXAMPLE_MARKS } from './lifePlan.ts';
import type { AreaInputs, ExampleMark } from './lifePlan.ts';

// ---------------------------------------------------------------------------
// The short strategy session (2026-11-30, the founder: "the strategy session is too much work right now and too confusing, lets make it simpler
// by asking the right questions, how i do it when i take offline strategy is I ask questions and then prompt them to see where they are stuck
// based on their response i suggest which relationships need work"). The rules only: what weighs on the person (up to three picks, each
// pointing to one or two of the seven), a few everyday lines marked Often, Sometimes or Not really, and from those the same placements every
// reader of the map already reads. Pure and tested (sessionSounds.test.ts).
//
// The WORDS of the lines, of the weighing choices, of what each relationship is about and of what it holds up are not here: they come from
// the founder's own table, which says "Do not Share elsewhere", so they live in the Worker (apps/api/src/sessionWords.ts) and reach only a
// signed-in person through GET /session/words, never a file under /assets/. This file holds their keys, the feeling each line points to,
// the weights and the rules, nothing a person reads of his table.
//
// A subpath export, `@kreators/shared/sessionSounds`, in the engine's chunk (`shared-life-plan`): it reads the rest of shared and the
// engine, and nothing in the barrel imports it, so no cycle.
// ---------------------------------------------------------------------------

const REL_KEYS = RELATIONSHIPS.map((r) => r.key);
const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const levelName = (v: number) => levelByValue(v)?.name ?? '';
const listOf = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
function jsonOf(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// 1. What weighs on you most (the first step: up to three picks)
// ---------------------------------------------------------------------------

/** The choices of the first step, by key. Their words are the Worker's (GET /session/words), in this order. */
export const WEIGHING_KEYS = ['money', 'start', 'fit', 'home', 'love', 'doubt', 'health', 'guide', 'lost'] as const;
export type WeighingKey = (typeof WEIGHING_KEYS)[number];
/** At most three picks. */
export const WEIGHING_MAX = 3;
/**
 * The relationships each choice points to, 1 or 2 each (2026-11-30, the founder's table: "Deep shame in body or health" sits under Servant
 * Leader and "overspending, fear of lack" under Family, so health points to Yourself and Servitude and money to Servitude and Family; the
 * lead's call, the founder may change it). Looked up through an object with no prototype, so "constructor" is no choice.
 */
export const WEIGHING_POINTS: Readonly<Record<WeighingKey, Partial<Record<RelationshipKey, 1 | 2>>>> = byKey([
  ['money', { servant_leader: 2, parent_child: 1 }],
  ['start', { servant_leader: 1, self: 1 }],
  ['fit', { friendship: 2 }],
  ['home', { parent_child: 2 }],
  ['love', { lover_partner: 2 }],
  ['doubt', { self: 2 }],
  ['health', { self: 2, servant_leader: 1 }],
  ['guide', { guru: 2 }],
  ['lost', { guru: 1, divine: 2 }],
]);
const WEIGHING_BY_KEY: Record<string, WeighingKey> = byKey(WEIGHING_KEYS.map((k) => [k, k]));
/** A relationship's weight from the picks: the sum of what each pick gives it, at most 3. A relationship no pick reaches is left out. */
export function weighingWeights(keys: readonly string[]): Partial<Record<RelationshipKey, number>> {
  const out: Partial<Record<RelationshipKey, number>> = {};
  for (const raw of new Set(keys)) {
    const k = WEIGHING_BY_KEY[raw];
    if (!k) continue;
    for (const [rel, w] of Object.entries(WEIGHING_POINTS[k]) as [RelationshipKey, number][]) out[rel] = Math.min(3, (out[rel] ?? 0) + w);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2. Does this sound like you? (the lines, three a relationship)
// ---------------------------------------------------------------------------

/** How often a line sounds like you: the examples' own three marks, so the screens share one radio. */
export const SOUND_MARKS = EXAMPLE_MARKS;
export type SoundMark = ExampleMark;
const MARK_BY_KEY: Record<string, SoundMark> = byKey(EXAMPLE_MARKS.map((m) => [m.key, m.key]));
const yes = (m: SoundMark | undefined) => m === 'often' || m === 'sometimes';

/**
 * The feeling below Courage each line points to, three lines a relationship (`<relationship>.<1-3>`, keys never reused). Line 1 is the scan
 * line every relationship gets, line 2 the one a weighing pick or a low last check adds, line 3 the one asked only when lines 1 and 2 disagree.
 */
export const SOUND_LINE_LEVELS: Readonly<Record<RelationshipKey, readonly [number, number, number]>> = byKey([
  ['servant_leader', [100, 50, 30]],
  ['friendship', [125, 20, 100]],
  ['parent_child', [100, 30, 125]],
  ['lover_partner', [125, 100, 75]],
  ['self', [100, 20, 50]],
  ['guru', [125, 150, 100]],
  ['divine', [50, 175, 125]],
]);
/** Every line's key, bottom up (Servitude first), each relationship's three in order. */
export const SOUND_LINE_KEYS: readonly string[] = REL_KEYS.flatMap((k) => [1, 2, 3].map((n) => `${k}.${n}`));
export interface SoundLine {
  key: string;
  relationship: RelationshipKey;
  /** 1, 2 or 3. */
  n: 1 | 2 | 3;
  /** The feeling on the map it points to, below Courage. */
  level: number;
}
export const SOUND_LINE_BY_KEY: Readonly<Record<string, SoundLine>> = byKey(
  REL_KEYS.flatMap((k) => ([1, 2, 3] as const).map((n) => [`${k}.${n}`, { key: `${k}.${n}`, relationship: k, n, level: SOUND_LINE_LEVELS[k][n - 1]! }] as const)),
);
const lineKey = (k: RelationshipKey, n: 1 | 2 | 3) => `${k}.${n}`;

/** What the person said: up to three weighing picks and how often each line asked sounded like them. A line asked and skipped is in `skipped`. */
export interface Sounds {
  weighing: WeighingKey[];
  marks: Partial<Record<string, SoundMark>>;
  /** Lines asked and skipped ("Skip this one"): never read as anything, kept so the life map can say so. */
  skipped?: string[];
}

/**
 * Why the lines cannot be kept, in words, or null. The one check, for the route and the screen; keys are looked up through objects with no
 * prototype, so "constructor" is no choice and no line. `weighing` may be left out (none); `marks` must hold at least one line.
 */
export function soundsProblem(raw: unknown): string | null {
  const v = jsonOf(raw);
  if (!isObject(v)) return 'Send what weighs on you and how often each line sounds like you.';
  if (v.weighing !== undefined && v.weighing !== null) {
    if (!Array.isArray(v.weighing) || v.weighing.length > WEIGHING_MAX || new Set(v.weighing).size !== v.weighing.length) return 'Pick up to three things that weigh on you.';
    for (const w of v.weighing) if (typeof w !== 'string' || !WEIGHING_BY_KEY[w]) return 'That is not one of the choices.';
  }
  if (!isObject(v.marks)) return 'Mark each line often, sometimes or not really.';
  for (const [k, m] of Object.entries(v.marks)) {
    if (!SOUND_LINE_BY_KEY[k]) return 'That is not one of the lines.';
    if (typeof m !== 'string' || !MARK_BY_KEY[m]) return 'Mark each line often, sometimes or not really.';
  }
  if (v.skipped !== undefined && v.skipped !== null) {
    if (!Array.isArray(v.skipped)) return 'That is not one of the lines.';
    for (const k of v.skipped) {
      if (typeof k !== 'string' || !SOUND_LINE_BY_KEY[k]) return 'That is not one of the lines.';
      if (k in v.marks) return 'A line is either marked or skipped, not both.';
    }
  }
  if (Object.keys(v.marks).length === 0) return 'Mark at least one line.';
  return null;
}
/** The one reader of the lines, sent or stored: picks in their own order, marks and skips in the lines' order. Null when it breaks the check. */
export function parseSounds(raw: unknown): Sounds | null {
  if (soundsProblem(raw)) return null;
  const v = jsonOf(raw) as Record<string, unknown>;
  const picked = Array.isArray(v.weighing) ? (v.weighing as string[]) : [];
  const weighing = WEIGHING_KEYS.filter((k) => picked.includes(k));
  const given = v.marks as Record<string, string>;
  const marks: Partial<Record<string, SoundMark>> = byKey([]);
  for (const k of SOUND_LINE_KEYS) if (typeof given[k] === 'string') marks[k] = MARK_BY_KEY[given[k]!]!;
  const skips = Array.isArray(v.skipped) ? (v.skipped as string[]) : [];
  const skipped = SOUND_LINE_KEYS.filter((k) => skips.includes(k) && !(k in marks));
  return { weighing, marks, ...(skipped.length ? { skipped } : {}) };
}

/** What `linesToAsk` reads. Every part but `weighing` is optional. */
export interface LinesInput {
  weighing: readonly string[];
  /** The pillars set aside this time (love, teachers or faith): none of their lines is asked. */
  away?: readonly RelationshipKey[];
  /** The marks given so far: a relationship's line 3 joins once its lines 1 and 2 are marked and disagree. */
  marks?: Partial<Record<string, SoundMark>>;
  /** The newest check's lines (a monthly check, `plan.inputs.sounds`): a line marked Often or Sometimes then is always asked again. */
  last?: Sounds | null;
  /** The newest check's placements as kept (`plan.inputs.placements`): a relationship below Courage then gets lines 1 and 2. */
  previous?: readonly Placement[];
  /** The pillars set aside on that check (`plan.inputs.away`): their placement there was the rule's, so it is not read. */
  previousAway?: readonly RelationshipKey[];
}
/** The previous check's placement of a relationship, unless it was set aside then. */
const previousOf = (k: RelationshipKey, previous: readonly Placement[] | undefined, previousAway: readonly RelationshipKey[] | undefined): Placement | undefined =>
  (previousAway ?? []).includes(k) ? undefined : (previous ?? []).find((p) => p.relationship === k);

/**
 * The lines to ask, in order: bottom up (Servitude first), never a pillar set aside. Every relationship gets its line 1 (the scan line). It
 * gets line 2 too when a weighing pick points to it, when it was below Courage on the last check, or when line 1 or 2 was marked Often or
 * Sometimes last time. Line 3 is asked only when lines 1 and 2 were both asked and marked and they disagree (one Often or Sometimes, one Not
 * really), or when it was marked Often or Sometimes last time (the lead's call of 2026-11-30, the founder may change it). Call it again after
 * each mark: a line 3 can join. The screen never shows or says the count.
 */
export function linesToAsk(input: LinesInput): string[] {
  const weights = weighingWeights(input.weighing);
  const away = input.away ?? [];
  const marks = input.marks ?? {};
  const lastMarks = input.last?.marks ?? {};
  const out: string[] = [];
  for (const k of REL_KEYS) {
    if (away.includes(k)) continue;
    const prev = previousOf(k, input.previous, input.previousAway);
    const lowBefore = prev ? placementFlags(prev).floor < COURAGE : false;
    const two = (weights[k] ?? 0) >= 1 || lowBefore || yes(lastMarks[lineKey(k, 1)]) || yes(lastMarks[lineKey(k, 2)]);
    out.push(lineKey(k, 1));
    if (two) out.push(lineKey(k, 2));
    const m1 = marks[lineKey(k, 1)];
    const m2 = marks[lineKey(k, 2)];
    const disagree = two && m1 !== undefined && m2 !== undefined && yes(m1) !== yes(m2);
    if (disagree || yes(lastMarks[lineKey(k, 3)])) out.push(lineKey(k, 3));
  }
  return out;
}
/** The next line to ask: the first of `linesToAsk` neither marked nor skipped yet, or null when every line is answered. */
export function nextLineToAsk(input: LinesInput & { skipped?: readonly string[] }): string | null {
  const marks = input.marks ?? {};
  const skipped = input.skipped ?? [];
  return linesToAsk(input).find((k) => !(k in marks) && !skipped.includes(k)) ?? null;
}

// ---------------------------------------------------------------------------
// 3. From the lines to the map's placements
// ---------------------------------------------------------------------------

/** Where a relationship sits when the lines say nothing low and nothing earlier says otherwise: Neutrality, both most days and under stress. */
export const SOUNDS_STEADY = AWAY_LEVEL;

/**
 * The placements the lines give (the lead's call of 2026-11-30, the founder may change it), so every reader of the map (the plan, the life
 * map, Daily's By context, Plan my week, Emerging, a coach, the monthly check) reads them as before:
 *
 * - A pillar set aside: `awayPlacement`, Neutrality by rule.
 * - Every line of a relationship skipped, and no placement before: no placement at all (the round-11 review), so it reads "Not placed" as a
 *   walk with no tick does, never "Steady": a skip says nothing, least of all that a relationship is fine.
 * - Any line Often or Sometimes: the floor is the lowest of those lines' feelings; the core is the highest feeling of the Often lines, or
 *   Courage when only Sometimes was said, but a last core at Courage or above is kept (with its evidence line) when only Sometimes was said,
 *   so a half-sure month never shows a drop most days. Never a placement at Inner light or higher from the lines.
 * - Every marked line Not really: the last placement kept whole, or Neutrality both for someone new. One that was below Courage last time
 *   rises to Courage under stress only when at least two lines were marked Not really (the core the last one when it was Neutrality or
 *   above, else Neutrality), never on one tap of one line.
 * - Nothing marked (every line skipped): the last placement kept whole, or none (above).
 * - No false Up (the spec's rule): while a relationship was below Courage last time and still is, the lines can tell only that it did not
 *   cross Courage, not how far it moved, so neither its floor nor its core rises; a lower line is read as said.
 *
 * `previous` is the newest check before this one as kept (`plan.inputs.placements` on the screen, the route's own read on the server, both
 * raw), `previousAway` its set-aside list.
 */
export function placementsFromSounds(sounds: Pick<Sounds, 'marks'>, away: readonly RelationshipKey[] = [], previous: readonly Placement[] = [], previousAway: readonly RelationshipKey[] = []): Placement[] {
  return REL_KEYS.map((k): Placement | null => {
    if (away.includes(k)) return awayPlacement(k);
    const prev = previousOf(k, previous, previousAway);
    const prevF = prev ? placementFlags(prev) : null;
    const levels = ([1, 2, 3] as const).map((n) => ({ level: SOUND_LINE_LEVELS[k][n - 1]!, mark: sounds.marks[lineKey(k, n)] }));
    const often = levels.filter((l) => l.mark === 'often').map((l) => l.level);
    const some = levels.filter((l) => l.mark === 'sometimes').map((l) => l.level);
    const notReally = levels.filter((l) => l.mark === 'not_really').length;
    if (often.length || some.length) {
      let floor = Math.min(...often, ...some);
      let core = often.length ? Math.max(...often) : COURAGE;
      let evidence = '';
      if (!often.length && prev && prev.core >= COURAGE) {
        core = prev.core;
        evidence = prev.evidence;
      }
      if (prev && prevF && prevF.floor < COURAGE) {
        if (floor > prevF.floor) floor = prevF.floor;
        if (core > prevF.core) {
          core = prev.core;
          evidence = prev.evidence;
        }
      }
      return { relationship: k, core: Math.max(core, floor), floor, evidence };
    }
    if (prev && prevF) {
      if (prevF.floor >= COURAGE || notReally < 2) return { relationship: k, core: prev.core, floor: prev.floor, evidence: prev.evidence };
      const keep = prev.core >= SOUNDS_STEADY;
      return { relationship: k, core: keep ? prev.core : SOUNDS_STEADY, floor: COURAGE, evidence: keep ? prev.evidence : '' };
    }
    // Someone new: a line marked Not really says Neutrality both; every line skipped says nothing, so the relationship is not placed.
    return notReally > 0 ? { relationship: k, core: SOUNDS_STEADY, floor: SOUNDS_STEADY, evidence: '' } : null;
  }).filter((p): p is Placement => p !== null);
}
/**
 * Why the lines place nothing, in words, or null (the round-11 review): with every line of every relationship kept skipped and no placement
 * before, or only lines of a pillar set aside marked, the map would hold no relationship the person kept. The route refuses such a check.
 */
export function soundsPlaceNothing(placements: readonly Placement[], away: readonly RelationshipKey[] = []): string | null {
  return placements.some((p) => !away.includes(p.relationship)) ? null : 'Mark at least one line for a relationship you keep.';
}

// ---------------------------------------------------------------------------
// 4. What I hear (the read-back), drawn from the server's answer
// ---------------------------------------------------------------------------

export interface ReadBackRow {
  relationship: RelationshipKey;
  /** `needs` work (below Courage under stress, read from the placement first, never the marks alone), `steady`, or set `away`. */
  state: 'needs' | 'steady' | 'away';
  /** After the evidence rule (`placementFlags`). */
  floor: number;
  core: number;
  /** The lines to quote, Often first then Sometimes, at most two, by key; their words come from GET /session/words. */
  quotes: string[];
}
export interface ReadBack {
  /** Every placed relationship, bottom up (Servitude first), as the pyramid is drawn from its base; one not placed has no row ("Not placed"). */
  rows: ReadBackRow[];
  /** The ones that need work, bottom up. */
  needs: RelationshipKey[];
  /** The lowest that needs work, where the plan starts (the lead's call of 2026-11-30), or null. */
  first: RelationshipKey | null;
  /** True when any line was marked Often: the read-back then carries `SOUNDS_CARE_LINE`. */
  care: boolean;
  /**
   * How many relationships not set aside had no line marked this time, and how many were not set aside (2026-12-01, the lead's to-do list
   * r11-20): when most went unmarked and nothing needs work, the lead says it heard only the lines marked, never a strong start. Only for a
   * check made with the lines; absent on a walked map and on a read-back kept before, which then reads as before.
   */
  unmarked?: number;
  kept?: number;
}
/** The care line (the lead's call of 2026-11-30), shown once on the read-back when any line was marked Often. */
export const SOUNDS_CARE_LINE = 'If something here feels heavy, talk to someone you trust. In India, Tele-MANAS is free on 14416.';
/** The read-back from the placements the server kept and the lines it read (null for a check made by walking the map: no quotes, no care). */
export function readBack(placements: readonly Placement[], sounds: Pick<Sounds, 'marks'> | null | undefined, away: readonly RelationshipKey[] = []): ReadBack {
  const marks = sounds?.marks ?? {};
  const rows = REL_KEYS.map((k): ReadBackRow | null => {
    const p = placements.find((x) => x.relationship === k);
    if (!p) return null;
    const f = placementFlags(p);
    const state = away.includes(k) ? 'away' : f.floor < COURAGE ? 'needs' : 'steady';
    const quotes = state === 'away' ? [] : [...([1, 2, 3] as const).filter((n) => marks[lineKey(k, n)] === 'often'), ...([1, 2, 3] as const).filter((n) => marks[lineKey(k, n)] === 'sometimes')].slice(0, 2).map((n) => lineKey(k, n));
    return { relationship: k, state, floor: f.floor, core: f.core, quotes };
  }).filter((r): r is ReadBackRow => Boolean(r));
  const needs = rows.filter((r) => r.state === 'needs').map((r) => r.relationship);
  const out: ReadBack = { rows, needs, first: needs[0] ?? null, care: Object.values(marks).some((m) => m === 'often') };
  if (!sounds) return out;
  const here = REL_KEYS.filter((k) => !away.includes(k));
  const unmarked = here.filter((k) => !([1, 2, 3] as const).some((n) => Boolean(marks[lineKey(k, n)]))).length;
  return { ...out, unmarked, kept: here.length };
}
/** The lead when most lines went unmarked and nothing needs work (2026-12-01, r11-20): it heard only the lines marked. */
export const READ_BACK_FEW_LEAD = 'Here’s what I hear from the lines you marked.';
/**
 * The read-back in words (the spec's own lines, not the founder's table): the lead, why the plan starts where it does (bottom up: each
 * relationship holds up the one above it, his note), and the aim. Names are said bottom up, never counted.
 */
export function readBackWords(rb: Pick<ReadBack, 'needs'> & Partial<Pick<ReadBack, 'unmarked' | 'kept'>>): { lead: string; why: string; aim: string } {
  const names = rb.needs.map(relName);
  const first = names[0];
  const why = 'Each relationship holds up the one above it. I’ll pick where to start from what matters most to you.';
  const aim = 'The aim: stay at Courage or above, even on hard days.';
  // Most relationships went unmarked (r11-20): a strong start would claim what the lines never said.
  const few = typeof rb.unmarked === 'number' && typeof rb.kept === 'number' && rb.kept > 0 && rb.unmarked * 2 > rb.kept;
  if (!first && few) return { lead: READ_BACK_FEW_LEAD, why, aim };
  if (!first) return { lead: 'Here’s what I hear. Nothing drops below Courage right now. That’s a strong start.', why, aim };
  if (names.length === 1) return { lead: `Here’s what I hear. ${first} needs work right now.`, why: `Each relationship holds up the one above it, so steadying ${first} lifts the ones above it too.`, aim: 'The aim: back to Courage, even on hard days.' };
  return { lead: `Here’s what I hear. These relationships need work right now: ${listOf(names)}.`, why: `Each relationship holds up the one above it. So we start with the lowest, ${first}: a steadier base makes the rest easier.`, aim: 'The aim: back to Courage, even on hard days.' };
}
/** One row's first line: "Family: drops to Guilt under stress". */
export const readBackRowLine = (row: Pick<ReadBackRow, 'relationship' | 'floor'>): string => `${relName(row.relationship)}: drops to ${levelName(row.floor)} under stress`;

/**
 * The person's own line in the chat after the lines card, by relationship, never a count: "Often: Servitude and Yourself. Sometimes: Family.
 * The rest: not really." A relationship counts as Often when any of its lines was, else Sometimes when any was. A relationship whose lines
 * were all skipped is said as skipped, never folded into "the rest" (the round-11 review: "not really" would misquote the person). Then any
 * pillar set aside.
 */
export function soundsSaid(sounds: Pick<Sounds, 'marks' | 'skipped'>, away: readonly RelationshipKey[] = []): string {
  const marksOf = (k: RelationshipKey) => ([1, 2, 3] as const).map((n) => sounds.marks[lineKey(k, n)]);
  const here = REL_KEYS.filter((k) => !away.includes(k));
  const often = here.filter((k) => marksOf(k).includes('often'));
  const some = here.filter((k) => !often.includes(k) && marksOf(k).includes('sometimes'));
  const notReally = here.filter((k) => !often.includes(k) && !some.includes(k) && marksOf(k).includes('not_really'));
  const skippedRel = here.filter((k) => !marksOf(k).some(Boolean) && ([1, 2, 3] as const).some((n) => (sounds.skipped ?? []).includes(lineKey(k, n))));
  const bits: string[] = [];
  if (often.length) bits.push(`Often: ${listOf(often.map(relName))}.`);
  if (some.length) bits.push(`Sometimes: ${listOf(some.map(relName))}.`);
  if (!skippedRel.length) {
    if (!often.length && !some.length) bits.push('Not really, for each one.');
    else if (notReally.length) bits.push('The rest: not really.');
  } else {
    if (notReally.length) bits.push(`Not really: ${listOf(notReally.map(relName))}.`);
    bits.push(`Skipped: ${listOf(skippedRel.map(relName))}.`);
  }
  if (away.length) bits.push(`${listOf(away.map(relName))} ${away.length === 1 ? 'is' : 'are'} set aside.`);
  return bits.join(' ');
}
/** The life map fold's summary of a check made with the lines: "Often for Servitude and Yourself", else Sometimes, else "Not really for each". */
export function soundsHint(sounds: Pick<Sounds, 'marks'> | null | undefined): string {
  if (!sounds) return 'Not given';
  const rel = (k: string) => SOUND_LINE_BY_KEY[k]?.relationship;
  const by = (m: SoundMark) => REL_KEYS.filter((k) => Object.entries(sounds.marks).some(([line, v]) => v === m && rel(line) === k));
  const often = by('often');
  if (often.length) return `Often for ${listOf(often.map(relName))}`;
  const some = by('sometimes');
  if (some.length) return `Sometimes for ${listOf(some.map(relName))}`;
  return 'Not really for each';
}

// ---------------------------------------------------------------------------
// 5. Signing: the first pyramid, and the usual day
// ---------------------------------------------------------------------------

/**
 * The first pyramid to build (the lead's call of 2026-11-30, the founder may change it): the lowest relationship on the pyramid (Servitude
 * first) in the focus whose pillar is not built yet, or null when every focus pillar is.
 */
export function firstToBuild(focus: readonly RelationshipKey[], built: readonly RelationshipKey[]): RelationshipKey | null {
  return REL_KEYS.find((k) => focus.includes(k) && !built.includes(k)) ?? null;
}
/**
 * The one answer that builds a relationship's pyramid from its template with no questions: its foundation question (`<key>.f`) answered with
 * the default foundation (`DEFAULT_PILLAR`), so the pillar reads as asked and `deriveLadder` gives the same ladder as no answer at all (the
 * gentle starter tasks). Sent with POST /onboarding, then POST /onboarding/build.
 */
export function defaultFoundationAnswer(k: RelationshipKey): { questionId: string; value: number } {
  const q = QUESTION_BY_ID[`${k}.f`];
  const at = q?.options?.findIndex((o) => o.pillar === DEFAULT_PILLAR[k]) ?? -1;
  return { questionId: `${k}.f`, value: Math.max(0, at) };
}
/**
 * What GET /session/words answers: the words the short session shows from the founder's table, served by the Worker to a signed-in person
 * only (apps/api/src/sessionWords.ts holds them). The shape lives here so the screens and the Worker agree; the words never do.
 */
export interface SessionWords {
  /** The first step's choices, in WEIGHING_KEYS' order. */
  weighing: { key: WeighingKey; label: string }[];
  /** Each line's words by its key (SOUND_LINE_KEYS). */
  lines: Readonly<Record<string, string>>;
  /** What each relationship is about, one line. */
  about: Readonly<Record<RelationshipKey, string>>;
  /** What each relationship holds up: from it to the one above it, and for Faith the loop back to the heart. */
  holdsUp: Readonly<Record<RelationshipKey, string>>;
}

/** The times the days card starts from for someone new: the starting Sleep block's (23:00 to 07:00). */
export const USUAL_DAY = { wake: '07:00', sleep: '23:00' } as const;

/**
 * What matters most, one tap (the round-11 review): the area tapped first, and the rest of the earlier order behind it when the earlier check
 * put all five in order, with its struggles carried. `areaPriority` gives what-matters-most points only to the areas listed, so an order of one
 * would take the other four's points away and the ranks would move with nothing changed; a tap of the same first area now moves no rank. With
 * no earlier order (someone new, or one picked with one tap), it is the one area.
 */
export function oneAreaTapped(area: AreaInputs['order'][number], before: AreaInputs | null | undefined): AreaInputs {
  const prev = before?.order ?? [];
  const order = prev.length === 5 && prev.includes(area) ? [area, ...prev.filter((a) => a !== area)] : [area];
  return { order, struggle: { ...(before?.struggle ?? {}) } };
}
