import { RELATIONSHIP_BY_KEY } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { addDays, DATE_PATTERN, isoWeekday } from './dates.ts';

// ---------------------------------------------------------------------------
// The strategy session: onboarding as a self-serve session. A map of levels, a placement per
// relationship (where you live, where you drop), fears and insecurities asked early, a scorecard, the
// person's real day, the focus pillars, a routine ramped from that day, practices and a contract. Since 2026-11-29 the session walks
// the map once as a scale and the focus is every relationship that needs work, any number (lifePlan.ts); the older shape still reads.
// The map builds on David Hawkins' scale of levels (its chart's name is a registered trademark, so the app says "the scale"): a
// shared order of levels, never a measurement.
// ---------------------------------------------------------------------------

export const MAP_BANDS = ['victim', 'empowerment', 'realization'] as const;
export type MapBand = (typeof MAP_BANDS)[number];
export const MAP_BAND_META: Record<MapBand, { name: string; blurb: string; from: number; to: number }> = {
  victim: { name: 'Stuck', blurb: 'Fear, blame or shame run the show.', from: 20, to: 199 },
  empowerment: { name: 'Owning it', blurb: 'You show up, keep promises, take what is yours.', from: 200, to: 399 },
  realization: { name: 'At ease', blurb: 'It flows. You give without keeping score.', from: 400, to: 540 },
};
export interface MapLevel {
  value: number;
  name: string;
  band: MapBand;
  /** What it sounds like in your own head. */
  sounds: string;
}
export const MAP_LEVELS: readonly MapLevel[] = [
  { value: 20, name: 'Shame', band: 'victim', sounds: 'I am the problem.' },
  { value: 30, name: 'Guilt', band: 'victim', sounds: 'I always mess this up.' },
  { value: 50, name: 'Apathy', band: 'victim', sounds: "What's the point." },
  { value: 75, name: 'Grief', band: 'victim', sounds: "It's gone and I can't get it back." },
  { value: 100, name: 'Fear', band: 'victim', sounds: "What if it goes wrong? I'll avoid it." },
  { value: 125, name: 'Desire', band: 'victim', sounds: 'I need this to feel okay.' },
  { value: 150, name: 'Anger', band: 'victim', sounds: "It's their fault." },
  { value: 175, name: 'Pride', band: 'victim', sounds: "I'm above this." },
  { value: 200, name: 'Courage', band: 'empowerment', sounds: "I'm scared and I'm doing it anyway." },
  { value: 250, name: 'Neutrality', band: 'empowerment', sounds: 'Fine either way.' },
  { value: 310, name: 'Willingness', band: 'empowerment', sounds: "I'll show up and do the work." },
  { value: 350, name: 'Acceptance', band: 'empowerment', sounds: 'This is mine to own.' },
  { value: 400, name: 'Inner light', band: 'realization', sounds: 'I can see how this works.' },
  { value: 440, name: 'Inner wisdom', band: 'realization', sounds: 'I know why, and I act from that.' },
  { value: 500, name: 'Inner love', band: 'realization', sounds: 'I act from care, not need.' },
  { value: 540, name: 'Oneness', band: 'realization', sounds: 'Your good is my good.' },
];
export const COURAGE = 200;
export const ACCEPTANCE = 350;
export const VOLATILE_GAP = 150;
export const levelByValue = (v: number): MapLevel | undefined => MAP_LEVELS.find((l) => l.value === v);

/** The statement for each band, per relationship. Health sits inside Yourself; work and wealth inside Servitude. */
export const BAND_STATEMENTS: Record<RelationshipKey, Record<MapBand, string>> = {
  self: { victim: 'Shame about my looks or body. I attack myself, numb out, and compare all the time.', empowerment: 'I keep promises to myself, hold routines through moods, and own my mistakes.', realization: 'Self-respect that needs no proof. Rest and discipline feel the same.' },
  lover_partner: { victim: 'I avoid approaching, or I stay from fear of being alone. Jealousy, control, neediness.', empowerment: 'I start honestly, say what I need, and survive a no without falling apart.', realization: 'I love without keeping score and give the other person room.' },
  friendship: { victim: 'I isolate or people-please. Envy. Friends of convenience.', empowerment: 'I show up, reach out first, and disagree honestly.', realization: "Friendship as service. I celebrate others' wins fully." },
  parent_child: { victim: 'Resentment, blame, duty out of guilt, harshness.', empowerment: 'Clear boundaries, responsibility, respectful contact.', realization: 'Gratitude and forgiveness. I teach by example, not lectures.' },
  servant_leader: { victim: 'I work from fear of loss, blame the boss, and let money worry drive my choices.', empowerment: 'I own outcomes, keep learning, and build income on purpose.', realization: 'Work as service. I lead by example. Wealth is a tool for others.' },
  guru: { victim: 'I reject all guidance, or depend on it blindly. I shop for validation.', empowerment: 'I ask for feedback, apply it, and stay coachable and critical.', realization: 'Student and teacher at once. I pass it on.' },
  divine: { victim: 'Fear of punishment, bargaining, no practice, or spiritual pride.', empowerment: 'A regular practice: prayer, mantra, reading. I am searching for meaning.', realization: 'Surrender and presence. The practice is a way of living.' },
};

export interface Placement {
  relationship: RelationshipKey;
  /** Where you usually live. */
  core: number;
  /** Where you drop under stress. */
  floor: number;
  /** For a core of 400 or more: what you did last week that shows it. Without it the core is capped at Acceptance. */
  evidence: string;
}
export interface PlacementFlags {
  core: number;
  floor: number;
  /** A floor under Courage: a required focus for month one. */
  required: boolean;
  /** A gap of more than 150 between floor and core: a weekly check. */
  volatile: boolean;
  capped: boolean;
}
/**
 * The placement rules, in one place. `required` marks a floor under Courage: the pillar the session suggests
 * starting with. The person still picks their own focus; nothing is forced on them.
 */
export function placementFlags(p: Placement): PlacementFlags {
  const capped = p.core >= 400 && p.evidence.trim().length < 10;
  const core = capped ? ACCEPTANCE : p.core;
  const floor = Math.min(p.floor, core);
  return { core, floor, required: floor < COURAGE, volatile: core - floor > VOLATILE_GAP, capped };
}

export const FEAR_OPTIONS = ['Trying new things', 'Being rejected', 'Being judged', 'Failing in public', 'Being alone', 'Losing money', 'Letting people down', 'Being seen'] as const;
export const DRIVES = ['yes', 'sometimes', 'no'] as const;
export type Drives = (typeof DRIVES)[number];
export interface Fear {
  text: string;
  relationship: RelationshipKey;
  drives: Drives;
}
export interface Insecurity {
  text: string;
  /** Out of 10, picked as one of the words in INSECURITY_WEIGHTS. */
  weight: number;
  relationship: RelationshipKey;
}
export const MAX_FEARS = 8;
export const MAX_INSECURITIES = 8;
/** How heavy an insecurity is, in words. Each keeps its number out of ten, so the focus rules are unchanged. */
export const INSECURITY_WEIGHTS = [
  { weight: 2, name: 'A little' },
  { weight: 5, name: 'Some' },
  { weight: 8, name: 'A lot' },
  { weight: 10, name: 'Very heavy' },
] as const;
/** The word for a weight out of ten: the nearest one, so older numbers read too. */
export function weightWord(weight: number): string {
  return [...INSECURITY_WEIGHTS].sort((a, b) => Math.abs(a.weight - weight) - Math.abs(b.weight - weight))[0]!.name;
}

export const SCORECARD = {
  health: ['sleep', 'nutrition', 'movement', 'positive_stress', 'negative_stress', 'emotional_control'],
  wealth: ['income', 'passive_income', 'learning', 'time'],
} as const;
export type ScoreKey = (typeof SCORECARD.health)[number] | (typeof SCORECARD.wealth)[number] | RelationshipKey;
export const SCORE_LABEL: Record<(typeof SCORECARD.health)[number] | (typeof SCORECARD.wealth)[number], string> = {
  sleep: 'Sleep',
  nutrition: 'Food',
  movement: 'Movement',
  positive_stress: 'Good stress, the kind that gets you up',
  negative_stress: 'Bad stress, the kind that wears you down',
  emotional_control: 'Control over your feelings',
  income: 'Income',
  passive_income: 'Money that comes in without your hours',
  learning: 'Learning',
  time: 'Time that is yours',
};
export type Scores = Partial<Record<ScoreKey, number>>;
/** What each star means on the scorecard, one star to five. */
export const STAR_WORDS = ['Very poor', 'Poor', 'Okay', 'Good', 'Great'] as const;
/** Stars from a score out of ten (two points a star), and back. */
export const starsOf = (score: number): number => Math.max(0, Math.min(5, Math.round(score / 2)));
export const scoreOfStars = (stars: number): number => Math.max(0, Math.min(10, Math.round(stars) * 2));

/** A score of 8 or more (four stars or five) over a floor under Courage gets one behaviour question. Fewer than four days in seven caps it at 6. */
export function settleScore(score: number, floor: number, daysInSeven: number | null): number {
  if (score < 8 || floor >= COURAGE) return score;
  if (daysInSeven === null) return score;
  return daysInSeven < 4 ? Math.min(score, 6) : score;
}

export interface RealDay {
  wake: string;
  sleep: string;
  workStart: string;
  workEnd: string;
  evening: string;
  gym: string;
}
export const DEFAULT_REAL_DAY: RealDay = { wake: '08:30', sleep: '00:30', workStart: '10:00', workEnd: '18:30', evening: '', gym: '' };

/** The suggested focus, up to two pillars: every floor under Courage first, then the lowest cores weighted by insecurity. The person can change it. */
export function pickFocus(placements: Placement[], insecurities: Insecurity[], away: readonly RelationshipKey[] = []): RelationshipKey[] {
  // A pillar that is not part of the person's life right now is never suggested.
  const flagged = placements.filter((p) => !away.includes(p.relationship)).map((p) => ({ key: p.relationship, f: placementFlags(p) }));
  const required = flagged.filter((x) => x.f.required).sort((a, b) => a.f.floor - b.f.floor).map((x) => x.key);
  if (required.length >= 2) return required.slice(0, 2);
  const weight = (k: RelationshipKey) => insecurities.filter((i) => i.relationship === k).reduce((a, i) => a + i.weight, 0);
  const rest = flagged
    .filter((x) => !required.includes(x.key))
    .sort((a, b) => a.f.core - weight(a.key) * 10 - (b.f.core - weight(b.key) * 10))
    .map((x) => x.key);
  return [...required, ...rest].slice(0, 2);
}

/**
 * The seven in the order to work on them: floors under Courage first (lowest first), then the lowest cores weighted by
 * what weighs there. A pillar that is not part of the person's life right now is left out.
 */
export function priorityOrder(placements: Placement[], insecurities: Insecurity[], away: readonly RelationshipKey[] = []): { key: RelationshipKey; why: string }[] {
  const name = (v: number) => levelByValue(v)?.name ?? '';
  const weight = (k: RelationshipKey) => insecurities.filter((i) => i.relationship === k).reduce((a, i) => a + i.weight, 0);
  const rows = placements.filter((p) => !away.includes(p.relationship)).map((p) => ({ key: p.relationship, f: placementFlags(p), w: weight(p.relationship) }));
  const required = rows.filter((r) => r.f.required).sort((a, b) => a.f.floor - b.f.floor);
  const rest = rows.filter((r) => !r.f.required).sort((a, b) => a.f.core - a.w * 10 - (b.f.core - b.w * 10));
  return [
    ...required.map((r) => ({ key: r.key, why: `Drops to ${name(r.f.floor)} under stress, below Courage. A good place to start.` })),
    ...rest.map((r) => ({ key: r.key, why: `${r.f.volatile ? 'A big drop under stress, so check it each week' : `Usually at ${name(r.f.core)}`}${r.w ? ', and something you named weighs here' : ''}.` })),
  ];
}

/**
 * The pillars a person can say are not part of their life right now: love, teachers and faith. Such a pillar is placed at
 * Neutrality for both levels, is never suggested as a focus or put in the order to work on, and gets no pyramid unless the
 * person picks it later. It can be turned back on from the life map.
 */
export const OPTIONAL_PILLARS: readonly RelationshipKey[] = ['lover_partner', 'guru', 'divine'];
/** Where a pillar that is not part of someone's life sits: Neutrality, "fine either way". */
export const AWAY_LEVEL = 250;
export const isOptionalPillar = (k: RelationshipKey): boolean => OPTIONAL_PILLARS.includes(k);
export const awayPlacement = (relationship: RelationshipKey): Placement => ({ relationship, core: AWAY_LEVEL, floor: AWAY_LEVEL, evidence: '' });
/** The away list as it is kept: only the optional pillars, each once, in their own order. */
export function parseAway(input: unknown): RelationshipKey[] {
  const given = new Set(Array.isArray(input) ? input.filter((x): x is string => typeof x === 'string') : []);
  return OPTIONAL_PILLARS.filter((k) => given.has(k));
}

/**
 * A placement from the levels a person ticked ("Pick all that you feel"). The core is the band picked most often (a tie goes
 * to the higher band), at the middle of the picks in that band (the higher of two); the floor is the lowest pick. The shape
 * is the same Placement, so `placementFlags` and the server read it as before. Nothing ticked gives null.
 */
export function placementFromPicks(relationship: RelationshipKey, picks: readonly number[], evidence = ''): Placement | null {
  const levels = [...new Set(picks)].filter((v) => levelByValue(v)).sort((a, b) => a - b);
  if (levels.length === 0) return null;
  const count = (b: MapBand) => levels.filter((v) => levelByValue(v)!.band === b).length;
  // MAP_BANDS runs low to high, so reading it backwards lets the higher band win a tie.
  const band = [...MAP_BANDS].reverse().reduce((best, b) => (count(b) > count(best) ? b : best), MAP_BANDS[MAP_BANDS.length - 1]!);
  const inBand = levels.filter((v) => levelByValue(v)!.band === band);
  const core = inBand[Math.floor(inBand.length / 2)]!;
  return { relationship, core, floor: levels[0]!, evidence };
}
/** The ticks to start a placement's picker from: its floor and its core. */
export const picksOfPlacement = (p: Pick<Placement, 'core' | 'floor'>): number[] => [...new Set([p.floor, p.core])].filter((v) => levelByValue(v)).sort((a, b) => a - b);

/**
 * Words people use for each level of the map, for "Say it in your own words". Rules only, no model: a phrase found in what
 * someone typed suggests its level, and the person ticks the ones that fit. Longer phrases are read first and used up,
 * so "hate myself" reads as Shame and not also as Anger.
 */
export const MAP_LEVEL_WORDS: Record<number, readonly string[]> = {
  20: ['shame', 'ashamed', 'embarrassed', 'humiliated', 'worthless', 'hate myself', 'not good enough', 'i am the problem', "i'm the problem", 'disgusted with myself'],
  30: ['guilt', 'guilty', 'my fault', 'blame myself', 'regret', 'mess up', 'messed up', 'let them down', 'let people down', 'let everyone down', 'feel bad about'],
  50: ['apathy', 'pointless', "what's the point", 'what is the point', 'numb', "don't care", 'do not care', 'dont care', 'hopeless', 'give up', 'gave up', 'empty', "can't be bothered", 'cannot be bothered', 'unmotivated', 'no energy', 'lazy'],
  75: ['grief', 'grieving', 'sad', 'sadness', 'heartbroken', 'heartbreak', 'i miss', 'miss them', 'miss her', 'miss him', 'lost them', 'loss', 'lonely', 'cry', 'crying', 'mourning'],
  100: ['fear', 'afraid', 'scared', 'anxious', 'anxiety', 'worry', 'worried', 'nervous', 'panic', 'avoid', 'avoiding', 'dread', 'overthink', 'overthinking', 'terrified'],
  125: ['desire', 'crave', 'craving', 'desperate', 'envy', 'envious', 'jealous', 'jealousy', 'never enough', 'longing', 'obsessed', 'need approval', 'validation', 'want more', 'clingy', 'needy'],
  150: ['anger', 'angry', 'mad at', 'furious', 'resent', 'resentment', 'annoyed', 'irritated', 'frustrated', 'frustration', 'rage', 'their fault', 'his fault', 'her fault', 'blame them', 'hate', 'bitter'],
  175: ['pride', 'better than', 'above this', 'above it', 'superior', 'arrogant', 'ego', 'show off', 'showing off', "don't need anyone", 'do not need anyone', 'know better', 'look down on'],
  200: ['courage', 'brave', 'do it anyway', 'doing it anyway', 'try anyway', 'trying anyway', 'keep trying', 'step up', 'stepping up', 'face it', 'facing it', 'push through', 'pushing through'],
  250: ['neutral', 'fine', 'okay', 'alright', 'all right', 'so-so', 'not bad', 'either way', 'it is what it is', 'meh', 'ok'],
  310: ['willing', 'show up', 'showing up', 'working on', 'work on it', 'effort', 'ready', 'committed', 'motivated', 'keen', 'putting in', 'trying hard', 'doing the work'],
  350: ['accept', 'acceptance', 'own it', 'owning it', 'responsible', 'responsibility', 'my part', 'let go', 'letting go', 'at peace with', 'it is mine'],
  400: ['understand', 'i see how', 'makes sense', 'clear', 'clarity', 'curious', 'learning a lot', 'figured out'],
  440: ['wise', 'wisdom', 'i know why', 'purpose', 'insight', 'meaningful', 'meaning'],
  500: ['love', 'loving', 'care', 'caring', 'kind', 'kindness', 'grateful', 'gratitude', 'thankful', 'warm', 'close to', 'connected', 'give freely'],
  540: ['oneness', 'one with', 'at peace', 'peaceful', 'joy', 'joyful', 'bliss', 'whole', 'surrender', 'unity', 'your good is my good'],
};
const NEGATED = /\b(?:not|never|no|isn't|isnt|aren't|wasn't|don't|doesn't|didn't|hardly|rarely)\s+(?:\w+\s+)?$/;
/** The levels a line someone typed points to, lowest first, at most four. A word after "not" or "never" does not count. */
export function readFeelings(text: string): number[] {
  let t = ` ${text.slice(0, 600).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ')} `;
  const phrases = Object.entries(MAP_LEVEL_WORDS)
    .flatMap(([v, words]) => words.map((w) => ({ w, v: Number(v) })))
    .sort((a, b) => b.w.length - a.w.length);
  const found = new Set<number>();
  for (const { w, v } of phrases) {
    const re = new RegExp(`(?<=[ ])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[ ])`, 'g');
    t = t.replace(re, (m, at: number) => {
      // A phrase that holds its own "not" or "don't" is read as it is; a plain word after one is not.
      if (!/\b(?:not|don't|dont|no|never)\b/.test(w) && NEGATED.test(t.slice(0, at))) return m;
      found.add(v);
      return ' '.repeat(m.length);
    });
  }
  return [...found].sort((a, b) => a - b).slice(0, 4);
}

/**
 * "Read with AI": the same suggestion, from a model, for someone with a plan and only through a model that keeps
 * nothing (`POST /assistant/feelings`). The rules above stay the default and free. The words are never stored or
 * logged; what comes back is only level numbers, and the person still ticks the ones that fit.
 */
export interface FeelingsReadResult {
  /** Level values from MAP_LEVELS, lowest first, at most four. */
  levels: number[];
  /** The model that read it, said under the suggestion. */
  model: string;
  credits: { spent: number; left: number };
}
/** The most characters of someone's words the AI reader sends. */
export const FEELINGS_TEXT_MAX = 600;
/** What the feelings reader tells the model: the level names and their lines, and to answer with numbers only. */
export function feelingsPrompt(relationship?: string): string {
  const lines = MAP_LEVELS.map((l) => `${l.value} ${l.name}: "${l.sounds}"`).join('\n');
  return `You read how someone feels${relationship ? ` about ${relationship}` : ''} and match it to levels on a map of feelings. The levels are:\n${lines}\n\nCall suggest_levels with the one to four level numbers their words point to most. A feeling they say they do not have does not count. Never write anything else.`;
}
/**
 * The levels in a model's answer: the `levels` of a suggest_levels call, or numbers in plain text. Only values in
 * MAP_LEVELS count, each once, lowest first, at most four. Anything else is dropped.
 */
export function feelingsFromModel(answer: unknown): number[] {
  let raw: unknown[] = [];
  if (typeof answer === 'string') raw = answer.match(/\b\d{2,3}\b/g)?.map(Number) ?? [];
  else if (Array.isArray(answer)) raw = answer;
  else if (answer && typeof answer === 'object' && Array.isArray((answer as { levels?: unknown }).levels)) raw = (answer as { levels: unknown[] }).levels;
  const found = new Set<number>();
  for (const v of raw) {
    const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d{2,3}\s*$/.test(v) ? Number(v) : NaN;
    if (Number.isInteger(n) && levelByValue(n)) found.add(n);
  }
  return [...found].sort((a, b) => a - b).slice(0, 4);
}

export const BLOCK_KEYS = ['morning', 'nutrition', 'work', 'skills', 'social', 'sleep'] as const;
export type BlockKey = (typeof BLOCK_KEYS)[number];
export interface RoutineBlock {
  key: BlockKey;
  name: string;
  start: string;
  end: string;
  /** Only the morning block has steps; the day is done when every one is ticked. */
  steps: string[];
  /** The minutes each morning step takes, in the same order. Older routines may not have them. */
  minutes?: number[];
  note: string;
}
export interface Routine {
  general: RoutineBlock[];
  exceptional: RoutineBlock[];
}
export type DayType = 'general' | 'exceptional';
export const TARGET_WAKE = '06:30';
export const TARGET_SLEEP = '23:30';
export const RAMP_MINUTES = 30;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return ((h ?? 0) * 60 + (m ?? 0) + 24 * 60) % (24 * 60);
};
const toHHMM = (min: number) => {
  const m = ((min % (24 * 60)) + 24 * 60) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** Thirty minutes a week from the real time toward the target, never past it. A time already earlier than the target stays where it is. */
export function rampTime(real: string, target: string, weeksCompliant: number, direction: 'earlier'): string {
  void direction;
  const day = 24 * 60;
  // How far earlier the target is than the real time, going back round the clock; more than half a day means the person is already earlier.
  const gap = (((toMin(real) - toMin(target)) % day) + day) % day;
  if (gap > day / 2) return toHHMM(toMin(real));
  return toHHMM(toMin(target) + Math.max(0, gap - RAMP_MINUTES * Math.max(0, weeksCompliant)));
}

/**
 * The ideal day (2026-11-29, the founder: "its better to ask last day vs ideal day so a person can move towards it"): the session asks for
 * the last day as it went (the real day, `RealDay`, which the routine starts from) and the day the person would like, and the weekly ramp
 * moves wake-up and lights out toward their own ideal times instead of TARGET_WAKE and TARGET_SLEEP, which stay the fallback for an
 * assessment with no ideal day. Work's ideal times are kept to show beside the last day; the routine keeps the person's own work hours.
 * An empty work time means "the same as now".
 */
export interface IdealDay {
  wake: string;
  sleep: string;
  workStart: string;
  workEnd: string;
}
/**
 * How long a day may be awake, wake-up to lights out, in minutes: 12 to 20 hours (2026-11-29, the fixer's review). An ideal day outside it
 * is refused, and no weekly step of the ramp may leave the routine outside it, so lights out at 11:00 typed for 11pm, or the same time for
 * both, never walks the night into the morning.
 */
export const AWAKE_MIN_MINUTES = 12 * 60;
export const AWAKE_MAX_MINUTES = 20 * 60;
/** Minutes awake from wake-up forward to lights out; the same time for both is 0. */
export const awakeMinutes = (wake: string, sleep: string): number => (((toMin(sleep) - toMin(wake)) % (24 * 60)) + 24 * 60) % (24 * 60);
/** How far a waking day sits outside AWAKE_MIN_MINUTES to AWAKE_MAX_MINUTES, in minutes; 0 inside it. */
const offAwake = (wake: string, sleep: string) => {
  const m = awakeMinutes(wake, sleep);
  return m < AWAKE_MIN_MINUTES ? AWAKE_MIN_MINUTES - m : m > AWAKE_MAX_MINUTES ? m - AWAKE_MAX_MINUTES : 0;
};
const IDEAL_CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
function idealObject(raw: unknown): Record<string, unknown> | null {
  let v: unknown = raw;
  if (typeof raw === 'string') {
    try {
      v = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
/** Why an ideal day cannot be kept, in words, or null: the one check, for the route and the screen. */
export function idealDayProblem(raw: unknown): string | null {
  const o = idealObject(raw);
  const clock = (x: unknown) => typeof x === 'string' && IDEAL_CLOCK.test(x);
  if (!o || !clock(o.wake) || !clock(o.sleep)) return 'Give the wake-up and lights out of your ideal day as times, like 06:30.';
  if (offAwake(o.wake as string, o.sleep as string) > 0) return 'Your ideal day needs 12 to 20 hours between wake-up and lights out. Check AM and PM.';
  return null;
}
/** The one reader of an ideal day, sent or stored: wake-up and lights out as HH:MM with 12 to 20 hours awake, else null; a work time that is not one reads as empty. */
export function parseIdealDay(raw: unknown): IdealDay | null {
  if (idealDayProblem(raw)) return null;
  const o = idealObject(raw)!;
  const clock = (x: unknown) => (typeof x === 'string' && IDEAL_CLOCK.test(x) ? x : '');
  return { wake: o.wake as string, sleep: o.sleep as string, workStart: clock(o.workStart), workEnd: clock(o.workEnd) };
}
/**
 * Thirty minutes a week from the real time toward the person's own ideal time, the shorter way round the clock, never past it: someone up
 * at 9:00 who would like 7:00 moves earlier, someone up at 5:00 who would like 6:30 moves later. Their own ideal, so either way is toward it.
 */
export function rampToward(real: string, target: string, weeksCompliant: number): string {
  const day = 24 * 60;
  const ahead = (((toMin(target) - toMin(real)) % day) + day) % day;
  const step = RAMP_MINUTES * Math.max(0, Math.floor(weeksCompliant) || 0);
  if (ahead === 0) return toHHMM(toMin(real));
  // The target is `ahead` minutes later, or `day - ahead` minutes earlier; the shorter way wins (half a day goes earlier, as the app always did).
  if (ahead < day / 2) return toHHMM(toMin(real) + Math.min(step, ahead));
  return toHHMM(toMin(real) - Math.min(step, day - ahead));
}
/**
 * Whether kept weeks will move anything (2026-11-29, the fixer's review): with an ideal day, only while its wake-up or lights out differs from
 * the last day's; with none, the ramp toward 6:30 and 11:30 always can. An ideal day left as the last day's copy moves nothing, so the chat,
 * the contract and the life map say the times stay instead of promising a move.
 */
export function idealDayMoves(real: Pick<RealDay, 'wake' | 'sleep'> | null | undefined, ideal: Pick<IdealDay, 'wake' | 'sleep'> | null | undefined): boolean {
  if (!ideal) return true;
  if (!real) return true;
  const same = (a: string, b: string) => IDEAL_CLOCK.test(a) && IDEAL_CLOCK.test(b) && toMin(a) === toMin(b);
  return !(same(real.wake, ideal.wake) && same(real.sleep, ideal.sleep));
}
/**
 * Wake-up and lights out after some kept weeks: toward the person's ideal day when there is one, else toward 6:30 and 11:30 and only earlier.
 * Toward an ideal day it goes one week at a time, and a week's step is taken only while the waking day stays 12 to 20 hours long (or comes
 * nearer to that than it was): both times, else wake-up alone, else lights out alone, else neither. The two times can go opposite ways round
 * the clock, and without this a step could run lights out through the night into wake-up.
 */
function rampedTimes(real: Pick<RealDay, 'wake' | 'sleep'>, weeksCompliant: number, ideal?: Pick<IdealDay, 'wake' | 'sleep'> | null): { wake: string; sleep: string } {
  if (!ideal) return { wake: rampTime(real.wake, TARGET_WAKE, weeksCompliant, 'earlier'), sleep: rampTime(real.sleep, TARGET_SLEEP, weeksCompliant, 'earlier') };
  let wake = toHHMM(toMin(real.wake));
  let sleep = toHHMM(toMin(real.sleep));
  const weeks = Math.max(0, Math.floor(weeksCompliant) || 0);
  for (let i = 0; i < weeks; i += 1) {
    const w = rampToward(wake, ideal.wake, 1);
    const s = rampToward(sleep, ideal.sleep, 1);
    const now = offAwake(wake, sleep);
    const step = ([[w, s], [w, sleep], [wake, s]] as const).find(([a, b]) => (a !== wake || b !== sleep) && offAwake(a, b) <= now);
    if (!step) break;
    [wake, sleep] = step;
  }
  return { wake, sleep };
}
/**
 * The coach's template anchors (Strategy Session App Product Spec, the routine table): the last meal by eight, people until
 * nine, nine to eleven for learning and reflection. They hold whenever the person's day allows them.
 */
const LAST_MEAL = '20:00';
const PEOPLE_UNTIL = '21:00';
const LEARNING_UNTIL = '23:00';
/** The template's gap from the last meal to lights out (20:00 against 23:30). */
const LAST_MEAL_BEFORE_SLEEP = 210;
/** Food and water's note: the template's own while the last meal is at eight, and words that hold for any time once it moved. */
export const FOOD_NOTE = 'Water through the day. Last meal by eight.';
export const FOOD_NOTE_MOVED = 'Water through the day. Last meal by the end of this block.';
const foodNoteFor = (end: string) => (end === LAST_MEAL ? FOOD_NOTE : FOOD_NOTE_MOVED);

export interface DaySpan {
  start: string;
  end: string;
}
/** Where Food and water, People and Learning sit on one day, and whether the template's own times held. */
export interface DayLayout {
  food: DaySpan;
  people: DaySpan;
  learning: DaySpan;
  /** Learning on an exceptional day: the last hour of it at most. */
  learningShort: DaySpan;
  template: { food: boolean; evening: boolean };
}

/**
 * The one rule for the times of Food and water, People and Learning, used by routineFor and by repairRoutineBlocks. It works
 * in minutes since wake-up (t), on a waking day that runs from wake-up to lights out (D; lights out at the wake-up time is a
 * whole day). The morning is the first hour, work keeps the person's own times, lights out keeps theirs.
 * - Food and water starts an hour after wake-up and ends at eight while eight is at least an hour into it and not after
 *   lights out; otherwise it ends three and a half hours before lights out, never under an hour long and never past lights out.
 * - People then Learning: the template (people from the end of work to nine, learning nine to eleven, an exceptional day ten
 *   to eleven) while work ends at least half an hour before nine and eleven falls before lights out. Otherwise the evening
 *   after work up to eleven, or up to half an hour before lights out when eleven is past lights out or less than an hour
 *   after work (so work that ends at half past eleven still leaves its evening after it): Learning takes up to two hours at
 *   its end, People at least half an hour before it. With no hour after work, the stretch before work (its last two and a
 *   half hours at most). With no hour on either side, the last hour of the waking day. An exceptional day's Learning is the
 *   last hour of it at most.
 */
export function dayLayout(day: Pick<RealDay, 'wake' | 'sleep' | 'workStart' | 'workEnd'>): DayLayout {
  const DAY = 24 * 60;
  const w = toMin(day.wake);
  const t = (x: string) => (((toMin(x) - w) % DAY) + DAY) % DAY;
  const at = (m: number) => toHHMM(w + m);
  const D = t(day.sleep) || DAY;
  // Food and water.
  const t20 = t(LAST_MEAL);
  const foodHolds = t20 >= 120 && t20 <= D;
  const food = { start: at(60), end: foodHolds ? LAST_MEAL : at(Math.max(60, Math.min(D, Math.max(120, D - LAST_MEAL_BEFORE_SLEEP)))) };
  // People then Learning.
  const tWorkEnd = t(day.workEnd);
  const t21 = t(PEOPLE_UNTIL);
  const t23 = t(LEARNING_UNTIL);
  const split = (a: number, b: number) => {
    const learn = Math.min(120, b - a - 30);
    return { people: { start: at(a), end: at(b - learn) }, learning: { start: at(b - learn), end: at(b) }, learningShort: { start: at(b - Math.min(60, learn)), end: at(b) } };
  };
  const eveningHolds = tWorkEnd + 30 <= t21 && t21 < t23 && t23 <= D;
  let evening: Pick<DayLayout, 'people' | 'learning' | 'learningShort'>;
  if (eveningHolds) {
    evening = { people: { start: day.workEnd, end: PEOPLE_UNTIL }, learning: { start: PEOPLE_UNTIL, end: LEARNING_UNTIL }, learningShort: { start: '22:00', end: LEARNING_UNTIL } };
  } else {
    const a = Math.max(tWorkEnd, 60);
    // Eleven ends the evening only while it leaves an hour after work; past that the evening runs to half an hour before lights out.
    const b = t23 <= D && t23 - a >= 60 ? t23 : D - 30;
    const beforeWork = Math.min(t(day.workStart), D);
    if (b - a >= 60) evening = split(a, b);
    else if (beforeWork - 60 >= 60) evening = split(Math.max(60, beforeWork - 150), beforeWork);
    else {
      const from = Math.max(0, D - 60);
      const mid = Math.max(from, D - 30);
      const learning = { start: at(mid), end: at(D) };
      evening = { people: { start: at(from), end: at(mid) }, learning, learningShort: learning };
    }
  }
  return { food, ...evening, template: { food: foodHolds, evening: eveningHolds } };
}

/**
 * Names in words, joined the way a sentence lists them (2026-11-29, the fixer's review, now that any number of pillars can be the focus):
 * "friends", "friends and family", "friends, family and love". Past three, a line names none and says what they are instead
 * (`NAMES_IN_A_LINE`), so a note never reads "for friends or family or love or yourself".
 */
export function namesInWords(names: readonly string[], word: 'and' | 'or'): string {
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${word} ${names[names.length - 1]}`;
}
/** The most names a routine note or the default line says one by one. */
export const NAMES_IN_A_LINE = 3;
/** The People block's note: the relationships below Courage first, else the focus, by name while there are few enough. */
function peopleNote(exposure: readonly string[], focus: readonly string[]): string {
  if (exposure.length > NAMES_IN_A_LINE) return 'One small scary thing a day in a relationship below Courage. Log it.';
  if (exposure.length) return `One small scary thing a day for ${namesInWords(exposure, 'and')}. Log it.`;
  if (focus.length > NAMES_IN_A_LINE) return 'One real conversation a day in a relationship you are working on.';
  if (focus.length) return `One real conversation a day for ${namesInWords(focus, 'or')}.`;
  return 'One real conversation a day.';
}
/** The Learning and reflection block's note, from the coach's template. */
const SKILLS_NOTE = 'A lesson, then the journal: mood, stress, where you were on the map today.';
/**
 * The same note for a plan signed on a band check (2026-12-01, round 12, fix-b1): a band user has no map, and the life map hides its parts
 * for them, so the note never sends them looking for one.
 */
const SKILLS_NOTE_BAND = 'A lesson, then a few lines in your journal about how today went.';
/**
 * The routine from the coach's template, ramped from the person's real day (the last day as it went), toward their ideal day when they gave
 * one (`ideal`), else toward 6:30 and 11:30. `band` is set for a plan signed on a band check, whose notes never name the map. Pure, so it
 * can be tested.
 */
/**
 * The band's practice step's minutes (2026-12-01, round 12, workflow C): `PRACTICE_MINUTES` in @kreators/shared/bandPath, written here since
 * the barrel never imports that leaf at run time (bandPath.test.ts holds the two equal).
 */
const PRACTICE_STEP_MINUTES = 5;
/**
 * `opts.practice` (2026-12-01, round 12, workflow C): a band plan's practice step, by its label only ("Family’s practice", `practiceLabel` in
 * @kreators/shared/bandPath; never the practice's words, which are the founder's table's): the general morning gets it right after the
 * breathing step, five minutes; the exceptional morning is unchanged. `opts.band` keeps fix-b1's Learning and reflection note.
 */
export function routineFor(day: RealDay, weeksCompliant: number, focus: RelationshipKey[], placements: Placement[], ideal?: Pick<IdealDay, 'wake' | 'sleep'> | null, opts: { band?: boolean; practice?: string | null } = {}): Routine {
  const { wake, sleep } = rampedTimes({ wake: day.wake || DEFAULT_REAL_DAY.wake, sleep: day.sleep || DEFAULT_REAL_DAY.sleep }, weeksCompliant, ideal);
  const w = toMin(wake);
  const workStart = day.workStart || DEFAULT_REAL_DAY.workStart;
  const workEnd = day.workEnd || DEFAULT_REAL_DAY.workEnd;
  const lay = dayLayout({ wake, sleep, workStart, workEnd });
  const exposure = placements.filter((p) => placementFlags(p).required).map((p) => RELATIONSHIP_BY_KEY[p.relationship].name.toLowerCase());
  const morningSteps = ['Mantra, five to ten minutes', 'Three breathing rounds', 'Two minutes of seeing the day go well', 'Ten minutes of movement', 'One page of reading'];
  const morningMinutes = [10, 3, 2, 10, 5];
  const practice = typeof opts.practice === 'string' ? opts.practice.trim() : '';
  if (practice && !morningSteps.includes(practice)) {
    morningSteps.splice(2, 0, practice);
    morningMinutes.splice(2, 0, PRACTICE_STEP_MINUTES);
  }
  const general: RoutineBlock[] = [
    { key: 'morning', name: 'Morning routine', start: wake, end: toHHMM(w + 60), steps: morningSteps, minutes: morningMinutes, note: 'Done only when every step is ticked.' },
    { key: 'nutrition', name: 'Food and water', start: lay.food.start, end: lay.food.end, steps: [], note: foodNoteFor(lay.food.end) },
    { key: 'work', name: 'Work', start: workStart, end: workEnd, steps: [], note: day.gym ? `Gym at ${day.gym}, before dinner.` : 'Gym before dinner if you train.' },
    { key: 'social', name: 'People', start: lay.people.start, end: lay.people.end, steps: [], note: peopleNote(exposure, focus.map((k) => RELATIONSHIP_BY_KEY[k].name.toLowerCase())) },
    { key: 'skills', name: 'Learning and reflection', start: lay.learning.start, end: lay.learning.end, steps: [], note: opts.band ? SKILLS_NOTE_BAND : SKILLS_NOTE },
    { key: 'sleep', name: 'Lights out', start: sleep, end: wake, steps: [], note: 'Evening line on the way down.' },
  ];
  const exceptional: RoutineBlock[] = general.map((b) =>
    b.key === 'morning' ? { ...b, end: toHHMM(w + 20), steps: ['Mantra, five minutes', 'One breathing round', 'Five minutes of movement'], minutes: [5, 1, 5], note: 'The short form for a day that is not yours.' } : b.key === 'skills' ? { ...b, start: lay.learningShort.start, note: 'Just the journal tonight.' } : b,
  );
  return { general, exceptional };
}

/** How much a routine can hold once edited: morning steps, and the words in a step or a note. */
export const ROUTINE_STEPS_MAX = 10;
export const ROUTINE_STEP_MAX = 80;
export const ROUTINE_NOTE_MAX = 160;
export const ROUTINE_STEP_MINUTES_MAX = 120;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** How long a block runs, start to end, in minutes. A block that runs past midnight, like lights out, wraps. */
export function blockMinutes(b: Pick<RoutineBlock, 'start' | 'end'>): number {
  const d = toMin(b.end) - toMin(b.start);
  return d >= 0 ? d : d + 24 * 60;
}
/** The minutes a block's steps add up to. */
export function stepsMinutes(b: Pick<RoutineBlock, 'steps' | 'minutes'>): number {
  return b.steps.reduce((a, _, i) => a + (b.minutes?.[i] ?? 0), 0);
}
/** Minutes in words: "45 min", "1 hr", "1 hr 30 min". */
export function minutesLabel(n: number): string {
  const h = Math.floor(n / 60);
  const m = n % 60;
  return h ? (m ? `${h} hr ${m} min` : `${h} hr`) : `${m} min`;
}
/**
 * The one check on an edited routine, for the editor and for PATCH /session/routine: the six blocks in the
 * routine's own order (a block that is not sent keeps what it had), times as HH:MM, a note per block, and the morning's steps
 * with their minutes, one to ROUTINE_STEPS_MAX, each named once. The other blocks keep no steps.
 */
export function parseRoutineBlocks(input: unknown, current: RoutineBlock[]): RoutineBlock[] {
  const given = Array.isArray(input) ? input : [];
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  // The routine's own order, which is the day's order; a block it somehow lacks joins at the end.
  const order = [...current.map((b) => b.key), ...BLOCK_KEYS.filter((k) => !current.some((b) => b.key === k))];
  return order.map((key) => {
    const was = current.find((b) => b.key === key) ?? { key, name: key, start: '00:00', end: '00:00', steps: [], note: '' };
    const raw = given.find((g): g is Record<string, unknown> => Boolean(g) && typeof g === 'object' && (g as { key?: unknown }).key === key);
    if (!raw) return was;
    const time = (v: unknown, fallback: string) => (typeof v === 'string' && HHMM.test(v) ? v : fallback);
    const block: RoutineBlock = { key, name: was.name, start: time(raw.start, was.start), end: time(raw.end, was.end), steps: [], note: typeof raw.note === 'string' ? text(raw.note, ROUTINE_NOTE_MAX) : was.note };
    // Food and water's note follows its end while it is still one of the app's own two, so a moved end never says "by eight";
    // a note the person wrote stays theirs.
    if (key === 'nutrition' && (block.note === FOOD_NOTE || block.note === FOOD_NOTE_MOVED)) block.note = foodNoteFor(block.end);
    if (key !== 'morning') return block;
    const minutes = Array.isArray(raw.minutes) ? raw.minutes : [];
    const seen = new Set<string>();
    const kept = (Array.isArray(raw.steps) ? raw.steps : [])
      .map((st, i) => ({ step: text(st, ROUTINE_STEP_MAX), mins: Math.max(0, Math.min(ROUTINE_STEP_MINUTES_MAX, Math.round(Number(minutes[i]) || 0))) }))
      .filter((x) => x.step && !seen.has(x.step.toLowerCase()) && seen.add(x.step.toLowerCase()))
      .slice(0, ROUTINE_STEPS_MAX);
    // The morning always keeps at least one step, or the day could never be done.
    if (kept.length === 0) return { ...block, steps: was.steps, ...(was.minutes ? { minutes: was.minutes } : {}) };
    return { ...block, steps: kept.map((x) => x.step), minutes: kept.map((x) => x.mins) };
  });
}

/** The blocks whose times must run forward on the person's day. Morning, work and lights out are the person's own and are never refused. */
export const ROUTINE_TIMED_KEYS: readonly BlockKey[] = ['nutrition', 'social', 'skills'];
const isClock = (v: unknown): v is string => typeof v === 'string' && HHMM.test(v);
const blockIn = (blocks: readonly RoutineBlock[], key: BlockKey): RoutineBlock | undefined =>
  blocks.find((b): b is RoutineBlock => Boolean(b) && typeof b === 'object' && (b as { key?: unknown }).key === key);
/** The day a saved routine describes: wake-up from the morning's start (else lights out's end), lights out, and work. */
function routineDayOf(blocks: readonly RoutineBlock[]): Pick<RealDay, 'wake' | 'sleep' | 'workStart' | 'workEnd'> | null {
  const morning = blockIn(blocks, 'morning');
  const sleep = blockIn(blocks, 'sleep');
  const work = blockIn(blocks, 'work');
  const wake = [morning?.start, sleep?.end].find(isClock);
  if (!wake) return null;
  return {
    wake,
    sleep: isClock(sleep?.start) ? sleep.start : wake,
    workStart: isClock(work?.start) ? work.start : DEFAULT_REAL_DAY.workStart,
    workEnd: isClock(work?.end) ? work.end : DEFAULT_REAL_DAY.workEnd,
  };
}
/**
 * A block runs backwards when its end comes before its start on the day counted from wake-up, so a block that crosses
 * midnight inside the waking day is fine. With lights out at the wake-up time the day is a whole day, and an end at wake-up is its end.
 */
function runsBackwards(day: Pick<RealDay, 'wake' | 'sleep'>, b: RoutineBlock | undefined): boolean {
  if (!b || !isClock(b.start) || !isClock(b.end)) return false;
  const DAY = 24 * 60;
  const w = toMin(day.wake);
  const t = (x: string) => (((toMin(x) - w) % DAY) + DAY) % DAY;
  const whole = t(day.sleep) === 0;
  const end = t(b.end) === 0 && whole ? DAY : t(b.end);
  return end < t(b.start);
}
/** A timed block that runs backwards, and which of its times to change. */
export interface RoutineTimesIssue {
  block: RoutineBlock;
  /**
   * The start when it falls while the person is asleep (after lights out and before wake-up, as when the morning moved later
   * than Food and water's start): no end can fix that. Otherwise the end, which comes before the start.
   */
  field: 'start' | 'end';
  /** Wake-up as the routine's own blocks give it (the morning's start), for "Pick a start after …". */
  wake: string;
}
/** The first of Food and water, People or Learning (in the routine's own order) that runs backwards, and which time to change. */
export function routineTimesIssue(blocks: readonly RoutineBlock[]): RoutineTimesIssue | null {
  if (!Array.isArray(blocks)) return null;
  const day = routineDayOf(blocks);
  if (!day) return null;
  const block = blocks.find((b) => Boolean(b) && typeof b === 'object' && ROUTINE_TIMED_KEYS.includes(b.key) && runsBackwards(day, b));
  if (!block) return null;
  const DAY = 24 * 60;
  const w = toMin(day.wake);
  const t = (x: string) => (((toMin(x) - w) % DAY) + DAY) % DAY;
  const D = t(day.sleep) || DAY;
  return { block, field: t(block.start) > D ? 'start' : 'end', wake: day.wake };
}
/** The first of Food and water, People or Learning (in the routine's own order) whose end comes before its start, if any. */
export function routineBackwardsBlock(blocks: readonly RoutineBlock[]): RoutineBlock | null {
  return routineTimesIssue(blocks)?.block ?? null;
}
/**
 * The one check on edited routine times, for PATCH /session/routine (the editor words the same with the times in the person's
 * own format): the block named and the time to change, or null.
 */
export function routineTimesProblem(blocks: readonly RoutineBlock[]): string | null {
  const issue = routineTimesIssue(blocks);
  if (!issue) return null;
  const name = issue.block.name || 'This block';
  return issue.field === 'start' ? `${name} starts while you are asleep. Pick a start after you wake up.` : `${name} ends before it starts. Pick an end after its start.`;
}
/**
 * A block the template left empty before 2026-11-14, read only by what it wrote: People from the end of work to 21:00 when work
 * ended at 21:00, and Food from an hour after wake-up to 20:00 when the morning started at 19:00. A block a person set to
 * nothing at another time is theirs and stays.
 */
const emptyFromTemplate = (b: RoutineBlock | undefined, at: string, anchor: string | undefined, anchorAt: string): boolean =>
  Boolean(b) && b!.start === at && b!.end === at && anchor === anchorAt;
/**
 * A saved routine put right: a Food and water, People or Learning block that runs backwards on the person's own day (as the
 * routine's own blocks describe it) is laid out again by dayLayout. People and Learning are a pair, so both move when either
 * runs backwards, keeping their names and notes; Food's note moves only while it is one of the app's own two. The empty
 * blocks the same old template left (People 21:00 to 21:00 when work ended at 21:00, Food 20:00 to 20:00 for someone up
 * at 19:00) are laid out the same way. Nothing else moves, and a block that runs forward is never touched. A block laid out
 * where it already was keeps its own object, and a routine that needs nothing is returned as it came, the same array, so a
 * repair is kept once and never again.
 */
export function repairRoutineBlocks(blocks: RoutineBlock[], dayType: DayType = 'general'): RoutineBlock[] {
  if (!Array.isArray(blocks)) return blocks;
  const day = routineDayOf(blocks);
  if (!day) return blocks;
  const food = blockIn(blocks, 'nutrition');
  const people = blockIn(blocks, 'social');
  const fixFood = runsBackwards(day, food) || emptyFromTemplate(food, LAST_MEAL, blockIn(blocks, 'morning')?.start, '19:00');
  const fixPair = runsBackwards(day, people) || runsBackwards(day, blockIn(blocks, 'skills')) || emptyFromTemplate(people, PEOPLE_UNTIL, blockIn(blocks, 'work')?.end, PEOPLE_UNTIL);
  if (!fixFood && !fixPair) return blocks;
  const lay = dayLayout(day);
  const moved = (b: RoutineBlock, span: DaySpan, note = b.note): RoutineBlock => (b.start === span.start && b.end === span.end && b.note === note ? b : { ...b, start: span.start, end: span.end, note });
  const next = blocks.map((b) => {
    if (!b || typeof b !== 'object') return b;
    if (fixFood && b.key === 'nutrition') return moved(b, lay.food, b.note === FOOD_NOTE || b.note === FOOD_NOTE_MOVED ? foodNoteFor(lay.food.end) : b.note);
    if (fixPair && b.key === 'social') return moved(b, lay.people);
    if (fixPair && b.key === 'skills') return moved(b, dayType === 'exceptional' ? lay.learningShort : lay.learning);
    return b;
  });
  return next.every((b, i) => b === blocks[i]) ? blocks : next;
}

export const MANTRAS = [
  { key: 'om_namah_shivaya', name: 'Om Namah Shivaya', blurb: 'For the material path: work, money, the body.' },
  { key: 'hare_krishna', name: 'Hare Krishna', blurb: 'For the spiritual path: practice, surrender, meaning.' },
  { key: 'own', name: 'My own mantra', blurb: 'Words of your own.' },
  { key: 'none', name: 'No mantra yet', blurb: 'Breathing and reading only.' },
] as const;
export const OWN_MANTRA_MAX = 80;
export const BREATHING = [
  { key: 'box', name: 'Box breathing', blurb: 'In four, hold four, out four, hold four.' },
  { key: '478', name: 'Four seven eight', blurb: 'In four, hold seven, out eight.' },
  { key: 'nostril', name: 'Alternate nostril', blurb: 'One side in, the other out, slow.' },
  { key: 'pranayam', name: 'Pranayam', blurb: 'Slow, deep breaths into the belly, the breath out longer than the breath in.' },
] as const;
export interface Practices {
  mantra: (typeof MANTRAS)[number]['key'];
  /** The words, when the mantra is your own. */
  ownMantra?: string;
  breathing: (typeof BREATHING)[number]['key'];
  affirmation: string;
  reading: string;
}
/** The mantra in words: a known one's name, your own words in quotes, or none yet. */
export function mantraLine(p: Pick<Practices, 'mantra' | 'ownMantra'>): string {
  const own = p.ownMantra?.trim();
  if (p.mantra === 'own') return own ? `“${own}”` : 'No mantra yet';
  return MANTRAS.find((m) => m.key === p.mantra)?.name ?? 'No mantra yet';
}

/** One line to say on waking and before sleep, from the focus. */
export function affirmationFor(focus: RelationshipKey[]): string {
  const names = focus.map((k) => RELATIONSHIP_BY_KEY[k].name.toLowerCase());
  if (names.length === 0) return 'I show up today, scared or not.';
  if (names.length > NAMES_IN_A_LINE) return 'I show up today in every relationship I am working on, scared or not. Courage first; the rest follows.';
  return `I show up for ${namesInWords(names, 'and')} today, scared or not. Courage first; the rest follows.`;
}

/**
 * What a short week costs, the contract's one choice (2026-11-29, the founder: "build them"). Every short week leaves wake-up and lights-out
 * where they are (only a kept week moves them, `judgeRoutineWeek`); each choice says what else happens, and the weekly check (routineWeeks.ts
 * in the API) does exactly that. `streak` puts the routine streak (`weeksKept`) back to zero. `roster` shows the week as below the plan on a
 * life coach's list (coaching.ts `rosterRow`), only while that coach sees the routine. The key `unlock` once promised that "the next app
 * does not open until a full week is in"; nothing in the app opens apps by the week, so its words say what it does: nothing more.
 */
export const PENALTIES = [
  { key: 'streak', name: 'The streak breaks', blurb: 'A short week puts your routine streak back to zero.' },
  { key: 'unlock', name: 'Only the times wait', blurb: 'Nothing else changes. Your times move again once you keep a week.' },
  { key: 'roster', name: 'The coach sees it', blurb: 'If a life coach sees your routine, a short week shows on their list.' },
] as const;
export type PenaltyKey = (typeof PENALTIES)[number]['key'];
export interface Contract {
  minDays: number;
  checkinTime: string;
  penalty: PenaltyKey;
  nextWeekly: string;
  nextMonthly: string;
  /**
   * The monthly review as stored, never stepped on (2026-11-30, round 11): the day checkIsDue's `dueOn` names, so Pillars' check card says
   * due on the same days the life map does, whatever zone the device is in. The session's own routes send it; a coach's view does not.
   */
  monthlyDue?: string;
  signedName: string;
  signedAt: string;
  /** The routine streak: weeks kept since signing; with the `streak` choice a short week puts it back to zero (so it counts weeks in a row). */
  weeksKept?: number;
  /** What the weekly check found for the last week it read, or null before the first. */
  lastWeek?: RoutineWeek | null;
}
export const CONTRACT_MIN_DAYS_DEFAULT = 5;

// ---------------------------------------------------------------------------
// The weekly check (2026-11-29, the founder: "build them"): the ramp and what a short week costs
// ---------------------------------------------------------------------------

/** A time that moved: what it was and what it is now, as HH:MM. */
export interface TimeMove {
  from: string;
  to: string;
}
/** kept: at least the contract's days were kept. short: fewer. part: the week began before the contract was signed, so it did not count. */
export const ROUTINE_WEEK_OUTCOMES = ['kept', 'short', 'part'] as const;
export type RoutineWeekOutcome = (typeof ROUTINE_WEEK_OUTCOMES)[number];
/** One week as the weekly check read it, kept on the contract (`last_week_json`) for Daily's routine card and the life map. */
export interface RoutineWeek {
  /** The Sunday it ended on; the week is the seven days to it, Monday to Sunday. */
  end: string;
  /** Days the morning routine was done (every step ticked), out of seven. */
  kept: number;
  minDays: number;
  outcome: RoutineWeekOutcome;
  penalty: PenaltyKey;
  /** The routine streak after the week. */
  weeksKept: number;
  /** Wake-up and lights-out on a normal day, when they moved. */
  wake: TimeMove | null;
  sleep: TimeMove | null;
  /** A kept week whose ramp found the routine changed by the person a moment before it wrote: their times stay as they set them. */
  held?: boolean;
}

/** The Sunday a week ends on, for any day in it (a Sunday is its own). */
export function weekSunday(day: string): string {
  return addDays(day, 7 - isoWeekday(day));
}
/**
 * Which week the check reads now, from the week end the contract holds and the person's own today: null while that Sunday has not
 * ended yet; else that week, unless it is more than a week gone (the check did not run, or a contract signed before 2026-11-29), and
 * then only the week that just ended, so old weeks are never judged late.
 */
export function routineWeekToJudge(storedEnd: string, today: string): string | null {
  if (!DATE_PATTERN.test(storedEnd) || !DATE_PATTERN.test(today) || storedEnd >= today) return null;
  const lastSunday = weekSunday(addDays(today, -7));
  return storedEnd < lastSunday ? lastSunday : storedEnd;
}
/**
 * Whether the contract covered a week whole: signed (the day in the person's own zone, `startDay`) on or before its Monday. The weekly
 * check counts only such a week, and a life coach's list marks a red week by the same rule, so the two never disagree.
 */
export function routineWeekWhole(signedDay: string, weekEnd: string): boolean {
  return DATE_PATTERN.test(signedDay) && DATE_PATTERN.test(weekEnd) && signedDay <= addDays(weekEnd, -6);
}
/**
 * The one week rule. A week counts only when the contract covered all of it (`whole`: signed on or before its Monday). A kept week
 * (`kept` days at or over `minDays`) adds one to the streak and moves the times; a short one moves nothing, and with the `streak`
 * choice puts the streak back to zero. A week that did not count changes nothing.
 */
export function judgeRoutineWeek(w: { kept: number; minDays: number; penalty: PenaltyKey; weeksKept: number; whole: boolean }): { outcome: RoutineWeekOutcome; weeksKept: number; ramp: boolean } {
  const streak = Math.max(0, Math.floor(w.weeksKept) || 0);
  if (!w.whole) return { outcome: 'part', weeksKept: streak, ramp: false };
  if (w.kept >= w.minDays) return { outcome: 'kept', weeksKept: streak + 1, ramp: true };
  return { outcome: 'short', weeksKept: w.penalty === 'streak' ? 0 : streak, ramp: false };
}
/** Whether a block runs outside the waking day counted from wake-up: it starts or ends after lights out. */
function pastLightsOut(day: Pick<RealDay, 'wake' | 'sleep'>, b: RoutineBlock | undefined): boolean {
  if (!b || !isClock(b.start) || !isClock(b.end)) return false;
  const DAY = 24 * 60;
  const w = toMin(day.wake);
  const t = (x: string) => (((toMin(x) - w) % DAY) + DAY) % DAY;
  const D = t(day.sleep) || DAY;
  const end = t(b.end) === 0 && D === DAY ? DAY : t(b.end);
  return t(b.start) > D || end > D;
}
const sameSpan = (b: RoutineBlock | undefined, s: DaySpan) => Boolean(b) && b!.start === s.start && b!.end === s.end;
/**
 * One week's step of the ramp on a saved routine (one day type): wake-up and lights-out each move RAMP_MINUTES earlier toward
 * TARGET_WAKE and TARGET_SLEEP and never past them (`rampTime` with one week). The morning keeps its length; lights out ends at the new
 * wake-up when it ended at the old one. Food and water, People and Learning move with the day while they sit where the app laid them out
 * (`dayLayout`); a block the person moved stays theirs, unless it would now run past lights out, when it is laid out again (People and
 * Learning as a pair). Nothing else changes. Pure, so the tests read it; a routine already at its targets comes back as it was.
 * With the person's own ideal day (`ideal`, 2026-11-29) the two times move toward their ideal wake-up and lights out instead, either way
 * round the clock and never past them (`rampToward`); 6:30 and 11:30 stay the targets for an assessment with no ideal day.
 */
export function rampRoutineBlocks(blocks: RoutineBlock[], dayType: DayType = 'general', ideal?: Pick<IdealDay, 'wake' | 'sleep'> | null): { blocks: RoutineBlock[]; wake: TimeMove | null; sleep: TimeMove | null } {
  const day = Array.isArray(blocks) ? routineDayOf(blocks) : null;
  if (!day) return { blocks, wake: null, sleep: null };
  const { wake: wakeTo, sleep: sleepTo } = rampedTimes(day, 1, ideal);
  if (wakeTo === day.wake && sleepTo === day.sleep) return { blocks, wake: null, sleep: null };
  const next = { ...day, wake: wakeTo, sleep: sleepTo };
  const before = dayLayout(day);
  const after = dayLayout(next);
  const earlier = (((toMin(day.wake) - toMin(wakeTo)) % (24 * 60)) + 24 * 60) % (24 * 60);
  const food = blockIn(blocks, 'nutrition');
  const people = blockIn(blocks, 'social');
  const learning = blockIn(blocks, 'skills');
  const learnSpan = (lay: DayLayout) => (dayType === 'exceptional' ? lay.learningShort : lay.learning);
  const foodMoves = sameSpan(food, before.food);
  const pairMoves = sameSpan(people, before.people) && sameSpan(learning, learnSpan(before));
  let out = blocks.map((b): RoutineBlock => {
    if (!b || typeof b !== 'object') return b;
    if (b.key === 'morning') return { ...b, start: wakeTo, end: toHHMM(toMin(b.end) - earlier) };
    if (b.key === 'sleep') return { ...b, start: sleepTo, end: b.end === day.wake ? wakeTo : b.end };
    if (b.key === 'nutrition' && foodMoves) return { ...b, start: after.food.start, end: after.food.end, note: b.note === FOOD_NOTE || b.note === FOOD_NOTE_MOVED ? foodNoteFor(after.food.end) : b.note };
    if (b.key === 'social' && pairMoves) return { ...b, start: after.people.start, end: after.people.end };
    if (b.key === 'skills' && pairMoves) return { ...b, start: learnSpan(after).start, end: learnSpan(after).end };
    return b;
  });
  // A block of the person's own that the earlier lights out would now cut into is laid out again, as a repair would.
  const outFood = pastLightsOut(next, blockIn(out, 'nutrition'));
  const outPair = pastLightsOut(next, blockIn(out, 'social')) || pastLightsOut(next, blockIn(out, 'skills'));
  if (outFood || outPair) {
    out = out.map((b) => {
      if (outFood && b.key === 'nutrition') return { ...b, start: after.food.start, end: after.food.end, note: b.note === FOOD_NOTE || b.note === FOOD_NOTE_MOVED ? foodNoteFor(after.food.end) : b.note };
      if (outPair && b.key === 'social') return { ...b, start: after.people.start, end: after.people.end };
      if (outPair && b.key === 'skills') return { ...b, start: learnSpan(after).start, end: learnSpan(after).end };
      return b;
    });
  }
  return {
    blocks: repairRoutineBlocks(out, dayType),
    wake: wakeTo === day.wake ? null : { from: day.wake, to: wakeTo },
    sleep: sleepTo === day.sleep ? null : { from: day.sleep, to: sleepTo },
  };
}
/** Wake-up and lights-out as a routine's own blocks hold them (the morning's start and lights out's start). */
export function routineTimes(blocks: readonly RoutineBlock[]): { wake: string; sleep: string } | null {
  const day = Array.isArray(blocks) ? routineDayOf(blocks) : null;
  return day ? { wake: day.wake, sleep: day.sleep } : null;
}
/** "Weeks kept" for most choices; with `streak` a short week resets it, so it reads as weeks in a row. */
export function routineStreakLine(weeksKept: number, penalty: PenaltyKey): string {
  const n = Math.max(0, Math.floor(weeksKept) || 0);
  const weeks = `${n} ${n === 1 ? 'week' : 'weeks'}`;
  if (penalty === 'streak') return n === 0 ? 'Routine streak: no weeks in a row yet.' : `Routine streak: ${weeks} in a row.`;
  return n === 0 ? 'Weeks kept: none yet.' : `Weeks kept: ${weeks}.`;
}
/**
 * The week in words, for the inbox note (title and body) and, after "Last week:", for Daily's routine card and the life map. `clock`
 * writes a time (the screens pass the person's own format; the note its own 12-hour one). Never a number the week does not hold.
 */
export function routineWeekWords(w: RoutineWeek, clock: (hhmm: string) => string): { title: string; body: string; line: string } {
  const days = `${w.kept} ${w.kept === 1 ? 'day' : 'days'} kept, the deal is ${w.minDays}.`;
  if (w.outcome === 'part') {
    const body = 'That week began before you signed, so it did not count. Each week now runs Monday to Sunday.';
    return { title: 'Your routine weeks start now', body, line: 'Your first week began before you signed, so it did not count.' };
  }
  if (w.outcome === 'kept') {
    const moved = w.held ? 'You changed your times, so they stay as you set them.' : w.wake && w.sleep ? `Wake-up moved to ${clock(w.wake.to)} and lights-out to ${clock(w.sleep.to)}.` : w.wake ? `Wake-up moved to ${clock(w.wake.to)}. Lights-out is at its goal.` : w.sleep ? `Lights-out moved to ${clock(w.sleep.to)}. Wake-up is at its goal.` : 'Your times are at their goal, so they stay.';
    const body = `${days} ${moved}`;
    return { title: 'You kept your routine last week', body, line: `Last week: ${body}` };
  }
  const cost = w.penalty === 'streak' ? ' Your routine streak went back to zero.' : w.penalty === 'roster' ? ' If a life coach sees your routine, it shows on their list.' : '';
  const body = `${days} Your times stay where they are.${cost}`;
  return { title: 'Last week fell short', body, line: `Last week: ${body}` };
}
/** A saved week read back kindly: null for anything that is not one. */
export function parseRoutineWeek(raw: unknown): RoutineWeek | null {
  let v: unknown = raw;
  if (typeof raw === 'string') {
    try {
      v = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const move = (m: unknown): TimeMove | null => {
    const x = m && typeof m === 'object' ? (m as Record<string, unknown>) : null;
    return x && isClock(x.from) && isClock(x.to) ? { from: x.from, to: x.to } : null;
  };
  const whole = (n: unknown, max: number) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max ? n : null);
  const kept = whole(o.kept, 7);
  const minDays = whole(o.minDays, 7);
  const weeksKept = whole(o.weeksKept, 100000);
  const outcome = ROUTINE_WEEK_OUTCOMES.find((k) => k === o.outcome);
  const penalty = PENALTIES.find((p) => p.key === o.penalty)?.key;
  if (typeof o.end !== 'string' || !DATE_PATTERN.test(o.end) || kept === null || minDays === null || weeksKept === null || !outcome || !penalty) return null;
  const held = o.held === true && outcome === 'kept';
  return { end: o.end, kept, minDays, outcome, penalty, weeksKept, wake: held ? null : move(o.wake), sleep: held ? null : move(o.sleep), ...(held ? { held: true } : {}) };
}

export interface Assessment {
  id: string;
  kind: 'onboard' | 'monthly' | 'quarterly' | 'biannual';
  placements: (Placement & PlacementFlags)[];
  fears: Fear[];
  insecurities: Insecurity[];
  scores: Scores;
  realDay: RealDay;
  focus: RelationshipKey[];
  /** The optional pillars the person said are not part of their life right now (`OPTIONAL_PILLARS`), placed at Neutrality. */
  away?: RelationshipKey[];
  /** The day the person would like (2026-11-29), the weekly ramp's target; `realDay` is the last day as it went. Null before it was asked. */
  idealDay?: IdealDay | null;
  /**
   * Set on a check the band finder made (2026-12-01, round 12, migration 0229): the band check it came from and the band the person said yes
   * to. Only on the owner's own reads (GET /session and the owner routes, never a coach's `latest()` or a call AI chat makes); null or absent
   * on every older check, which reads as before. Screens read "banded" from `band`.
   */
  bandCheckId?: string | null;
  band?: RelationshipKey | null;
  createdAt: string;
}
export interface RoutineDay {
  day: string;
  dayType: DayType;
  steps: string[];
  /** The other blocks ticked that day, by key (never the morning, whose steps are ticked one by one). Pays nothing and never moves `done`. */
  blocks?: BlockKey[];
  done: boolean;
}
export interface SessionResponse {
  assessment: Assessment | null;
  routine: (Routine & { id: string; rampStep: number; practices: Practices; createdAt: string }) | null;
  contract: Contract | null;
  today: RoutineDay | null;
  /** Days this week the morning routine was fully done, out of seven. */
  week: { done: number; days: (boolean | null)[] };
  /**
   * The newest check, onboard or monthly (2026-11-30, the life plan's step 5): its placements after the evidence rule and the pillars it set
   * aside, the map the plan's `inputs` read. Only to the owner (never a coach or a call the assistant makes); null with no check.
   * `day` is that check's own calendar day in the account's zone (`users.timezone`, YYYY-MM-DD), the day the plan's `lastCheck` and `dueOn`
   * count from (`nextCheckFrom`), so Pillars' Do your monthly check card names the same due day as the server with no contract, whatever zone
   * the device is in (2026-11-30, round 11). An answer from before it has none.
   */
  latestCheck?: {
    id: string;
    kind: Assessment['kind'];
    at: string;
    day?: string;
    placements: (Placement & PlacementFlags)[];
    away: RelationshipKey[];
    /** The band of a check the band finder made (2026-12-01, round 12), else null or absent. */
    band?: RelationshipKey | null;
  } | null;
}
/**
 * The map as it stands now: the newest check's placements and set-aside list, else the onboard assessment's (an answer from before they rode
 * with the session, or a coach's). Pillar pages, Pillars and the life map read one map through this (2026-11-30, the life plan's step 5).
 */
export function mapNow(res: Pick<SessionResponse, 'assessment' | 'latestCheck'> | null | undefined): { placements: (Placement & PlacementFlags)[]; away: RelationshipKey[] } | null {
  if (res?.latestCheck) return { placements: res.latestCheck.placements, away: res.latestCheck.away };
  if (res?.assessment) return { placements: res.assessment.placements, away: res.assessment.away ?? [] };
  return null;
}
