import { formatCount, RELATIONSHIP_BY_KEY, RELATIONSHIPS } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { LIFE_AREA_ORDER } from './life.ts';
import type { LifeAreaKey } from './life.ts';

// ---------------------------------------------------------------------------
// The band finder (2026-12-01, round 12, workflow B; the founder: "one band for the whole person", his answers 1 to 6 to the plan of that
// day). The seven relationships ARE the seven bands, bottom to top in RELATIONSHIPS order: Servitude (red), Friends (orange), Family (yellow),
// Love (green), Yourself (blue), Teachers (indigo), Faith (violet). Each band holds the lessons below it, and after Faith the loop goes back
// to Love. This file holds the keys and the layout of the finder (seven sets of three, one word screen, one situation, a feeling tap only on a
// clear Teachers or Faith lead), its one check of the picks, its one scoring rule (run on the server; the screen runs it only to know whether
// to ask the feeling), the plan a band gives, the five areas suggested from a band, and the app’s OWN words for the reveal, the plan and the
// pilot. Never a word of his table: those live in the Worker only (apps/api/src/bandWords.ts, "Do not Share elsewhere"), and a route sends a
// key’s words to someone signed in. A test holds that no line of the bank is copied here.
//
// A subpath export, `@kreators/shared/band`, its own chunk (`shared-band`), never in the first download. A LEAF: it imports only core.ts and
// life.ts. Nothing in the barrel imports it at run time (session.ts and api.ts take types only, which are erased), and the life plan’s files
// may import it, since it imports none of them. Pure and tested (band.test.ts, with a seeded simulation of the scoring).
// ---------------------------------------------------------------------------

/** The seven bands, bottom to top: the seven relationships in their own order. */
export const BAND_KEYS: readonly RelationshipKey[] = RELATIONSHIPS.map((r) => r.key);
/** A lookup with no prototype, so a key a person typed ("constructor") finds nothing. */
const INDEX: Readonly<Record<string, number>> = Object.assign(Object.create(null) as Record<string, number>, Object.fromEntries(BAND_KEYS.map((k, i) => [k, i])));
/** True for one of the seven bands, read through own keys only. A list or a number is never a band. */
export function isBandKey(v: unknown): v is RelationshipKey {
  return typeof v === 'string' && Object.hasOwn(INDEX, v);
}
/** A band’s place, 0 (Servitude, the base) to 6 (Faith, the top); -1 for anything else. */
export const bandIndex = (k: RelationshipKey): number => (isBandKey(k) ? INDEX[k]! : -1);
const nameOf = (k: RelationshipKey): string => RELATIONSHIP_BY_KEY[k]?.name ?? '';

export type BandColour = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'indigo' | 'violet';
/** The colour word of each band, said beside its name ("the yellow band: Family"). */
export const BAND_COLOUR: Readonly<Record<RelationshipKey, BandColour>> = {
  servant_leader: 'red',
  friendship: 'orange',
  parent_child: 'yellow',
  lover_partner: 'green',
  self: 'blue',
  guru: 'indigo',
  divine: 'violet',
};
/** The two top bands: found only with a clear lead and a feeling that is not heavy. */
export const TOP_BANDS: readonly RelationshipKey[] = ['guru', 'divine'];
const isTop = (k: RelationshipKey) => TOP_BANDS.includes(k);

// ---------------------------------------------------------------------------
// Keys and layout
// ---------------------------------------------------------------------------

/** Two banks of lines: the first check (and every other one after) reads bank a, the next bank b. */
export type BankKey = 'a' | 'b';
/** The bank of the next run, from how many band checks came before it: an even count reads a, an odd one b. */
export const bankFor = (earlierChecks: number): BankKey => (Math.abs(Math.trunc(Number.isFinite(earlierChecks) ? earlierChecks : 0)) % 2 === 1 ? 'b' : 'a');

export type SetNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** One set of three: its number and its three bands in the order they show. */
export interface BandSet {
  n: SetNumber;
  bands: readonly [RelationshipKey, RelationshipKey, RelationshipKey];
}
/**
 * The seven sets (the lead’s call, the founder may change it): over the bands 1 (red) to 7 (violet) they make the layout where each band shows
 * three times and every pair of bands meets once ({1,2,4} {2,3,5} {3,4,6} {4,5,7} {5,6,1} {6,7,2} {7,1,3}), so no band gets more chances. The
 * order inside a set is fixed and mixed, so the lowest band comes first in only three of the seven.
 */
export const BAND_SETS: readonly BandSet[] = [
  { n: 1, bands: ['friendship', 'lover_partner', 'servant_leader'] },
  { n: 2, bands: ['self', 'friendship', 'parent_child'] },
  { n: 3, bands: ['parent_child', 'guru', 'lover_partner'] },
  { n: 4, bands: ['divine', 'lover_partner', 'self'] },
  { n: 5, bands: ['servant_leader', 'self', 'guru'] },
  { n: 6, bands: ['friendship', 'guru', 'divine'] },
  { n: 7, bands: ['parent_child', 'divine', 'servant_leader'] },
];
const SET_BY_N: Readonly<Record<string, BandSet>> = Object.assign(Object.create(null) as Record<string, BandSet>, Object.fromEntries(BAND_SETS.map((s) => [String(s.n), s])));
/** A set line’s key: `t.<bank>.<n>.<band>`. */
export const setKey = (bank: BankKey, n: SetNumber, band: RelationshipKey): string => `t.${bank}.${n}.${band}`;

/** The word screen’s question. */
export const WORD_STEM = 'w';
/** A band’s word (its gift, said as a compliment): `w.<band>`. */
export const wordKey = (band: RelationshipKey): string => `w.${band}`;
/** The order the seven words show in (the lead’s call). */
export const WORD_ORDER: readonly RelationshipKey[] = ['parent_child', 'divine', 'friendship', 'self', 'servant_leader', 'guru', 'lover_partner'];
/** Two words most like you, two least. */
export const WORD_PICKS = 2;

/** A situation’s question: `s.<bank>`. */
export const situationStem = (bank: BankKey): string => `s.${bank}`;
/** A band’s answer to the situation: `s.<bank>.<band>`. */
export const situationKey = (bank: BankKey, band: RelationshipKey): string => `s.${bank}.${band}`;
/** The situation shows the answers of the four bands leading after the sets. */
export const SITUATION_SIZE = 4;
/** The order the four answers show in: this list, cut to the four (the lead’s call). */
export const SITUATION_ORDER: readonly RelationshipKey[] = ['friendship', 'lover_partner', 'servant_leader', 'self', 'parent_child', 'divine', 'guru'];

export const FEELINGS = ['steady', 'curious', 'grateful', 'restless', 'numb', 'hopeless', 'ashamed'] as const;
export type FeelingKey = (typeof FEELINGS)[number];
/** The heavy feelings: one of these moves a clear Teachers or Faith lead down to the best lower band, so someone in a hard place starts lower. */
export const HEAVY_FEELINGS: readonly FeelingKey[] = ['numb', 'hopeless', 'ashamed'];
/** The order the feelings show in, the heavy ones spread out (the lead’s call). */
export const FEELING_ORDER: readonly FeelingKey[] = ['steady', 'numb', 'curious', 'hopeless', 'grateful', 'ashamed', 'restless'];
const isFeeling = (v: unknown): v is FeelingKey => typeof v === 'string' && (FEELINGS as readonly string[]).includes(v);
export const isHeavy = (f: FeelingKey): boolean => HEAVY_FEELINGS.includes(f);
/** The feeling tap’s question. */
export const FEELING_STEM = 'f';
export const feelingKey = (f: FeelingKey): string => `f.${f}`;

/** Where a person sits inside their band: 0 the shadow side, 1 turning, 2 the light side. Set by one pick; it moves only at a check. */
export type MarkerStep = 0 | 1 | 2;
export const MARKER_STEPS: readonly MarkerStep[] = [0, 1, 2];
/**
 * The order the three marker lines show in, per band (the lead’s call): never shadow to light or light to shadow, so the order gives nothing
 * away.
 */
export const MARKER_ORDER: Readonly<Record<RelationshipKey, readonly [MarkerStep, MarkerStep, MarkerStep]>> = {
  servant_leader: [1, 2, 0],
  friendship: [2, 0, 1],
  parent_child: [0, 2, 1],
  lover_partner: [1, 0, 2],
  self: [2, 0, 1],
  guru: [1, 2, 0],
  divine: [0, 2, 1],
};
/** The marker pick’s question: `m.<band>`. */
export const markerStem = (band: RelationshipKey): string => `m.${band}`;
/** A marker step’s name: `m.<band>.<step>.name`. Never sent in workflow B. */
export const markerNameKey = (band: RelationshipKey, step: MarkerStep): string => `m.${band}.${step}.name`;
/** A marker line: `m.<bank>.<band>.<step>`. */
export const markerLineKey = (bank: BankKey, band: RelationshipKey, step: MarkerStep): string => `m.${bank}.${band}.${step}`;
/** The marker as the export and All tables say it, never a step’s name: "Step 2 of 3". */
export const markerLabel = (step: MarkerStep): string => `Step ${step + 1} of 3`;

export type RevealPart = 'best' | 'catch' | 'way';
export const REVEAL_PARTS: readonly RevealPart[] = ['best', 'catch', 'way'];
/** A reveal part’s key: `r.<band>.<part>`. */
export const revealKey = (band: RelationshipKey, part: RevealPart): string => `r.${band}.${part}`;

// Rule 2's keys (2026-12-01, round 12, workflow C; the founder: "mix and match more types of questions to be more decisive in recommending",
// "questions that directly answer how or where a person operates most of the time and where they feel stuck", "insecurities", then "give
// option to add own insecurities as well"). Each kind takes one of Discover's looks: this or that between two lines, a five-step scale, a
// list of the seven bands, and what you carry as toggles. The questions' words are bank items (bandWords.ts), never constants here: only
// their keys are.

/** The rule a new check is scored by (rule 1, B's, stays readable for the checks made with it). */
export const BAND_RULE = 2;
/** The this-or-that question: `pr`. */
export const PAIR_STEM = 'pr';
export type PairNumber = 1 | 2 | 3;
export type PairLine = 1 | 2;
/** A band's line in a pair: `pr.<bank>.<band>.<1|2>`. */
export const pairKey = (bank: BankKey, band: RelationshipKey, n: PairLine): string => `pr.${bank}.${band}.${n}`;
/** The scale's question: `sc`. */
export const SCALE_STEM = 'sc';
/** A band's core line on the scale: `sc.<bank>.<band>`. */
export const scaleKey = (bank: BankKey, band: RelationshipKey): string => `sc.${bank}.${band}`;
/** The scale's five steps, its two ends shown on the screen (Discover's own scale, word for word; a test holds them equal). */
export const BAND_SCALE = ['Not like me', 'A little like me', 'Somewhat like me', 'Quite like me', 'Very like me'] as const;
export type ScaleValue = 1 | 2 | 3 | 4 | 5;
/** The two direct questions' keys: where you spend most of your days, and where you feel most stuck. */
export const DIRECT_STEM = { days: 'd.days', stuck: 'd.stuck' } as const;
export type DirectKind = keyof typeof DIRECT_STEM;
/** A band's one plain line, its theme (the band list on the intro and the direct questions): `bl.<band>`. */
export const bandLineKey = (band: RelationshipKey): string => `bl.${band}`;
/** What you carry: the question `in`, and at a monthly check, for each line carried last time, `in.again`. */
export const CARRY_STEM = 'in';
export const CARRY_AGAIN_STEM = 'in.again';
/** A line a person may carry, written from a band's row: `in.<band>.<1|2>`. */
export const carryKey = (band: RelationshipKey, n: PairLine): string => `in.${band}.${n}`;
const CARRY_KEY_SET: Readonly<Record<string, true>> = Object.assign(
  Object.create(null) as Record<string, true>,
  Object.fromEntries(BAND_KEYS.flatMap((b) => [1, 2].map((n) => [`in.${b}.${n}`, true] as const))),
);
/** True for one of the fourteen carry keys, read through own keys only. */
export function isCarryKey(v: unknown): v is string {
  return typeof v === 'string' && Object.hasOwn(CARRY_KEY_SET, v);
}
/** The Journal's question for a carried line: `in.<band>.<n>` is `ji.<band>.<n>`; null for anything else. */
export const carryQuestionKey = (carry: string): string | null => (isCarryKey(carry) ? `ji.${carry.slice(3)}` : null);
/** Picked lines and the person's own together: at most three. */
export const CARRY_MAX = 3;
/** The two answers to the monthly check's question on each line carried last time (`in.again`; the app's own words). */
export const CARRY_AGAIN_CHOICES = ['Yes, still', 'Lighter now'] as const;
/** The longest a line of the person's own may be (the founder's Addendum A1: "give option to add own insecurities as well"). */
export const OWN_CARRY_MAX = 80;
/** A line of the person's own made plain: control characters out, spaces run together, trimmed. '' for anything not a string. */
export function cleanOwnInsecurity(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
/** Why a line of the person's own cannot be kept, in words, or null: one line of 1 to 80 letters (the one check, on the screen and the server). */
export function ownInsecurityProblem(v: unknown): string | null {
  const t = cleanOwnInsecurity(v);
  if (!t) return 'Write a few words first.';
  if (Array.from(t).length > OWN_CARRY_MAX) return `Keep it to ${OWN_CARRY_MAX} letters or fewer.`;
  return null;
}

/** The 93 keys a run of picks reads for a bank: every question of rule 2 with its lines, the band list and every line a person may carry. */
export function bandPickKeys(bank: BankKey): string[] {
  return [
    ...BAND_SETS.flatMap((s) => s.bands.map((b) => setKey(bank, s.n, b))),
    WORD_STEM,
    ...WORD_ORDER.map(wordKey),
    PAIR_STEM,
    ...BAND_KEYS.flatMap((b) => ([1, 2] as const).map((n) => pairKey(bank, b, n))),
    situationStem(bank),
    ...BAND_KEYS.map((b) => situationKey(bank, b)),
    SCALE_STEM,
    ...BAND_KEYS.map((b) => scaleKey(bank, b)),
    FEELING_STEM,
    ...FEELINGS.map(feelingKey),
    DIRECT_STEM.days,
    DIRECT_STEM.stuck,
    ...BAND_KEYS.map(bandLineKey),
    CARRY_STEM,
    CARRY_AGAIN_STEM,
    ...BAND_KEYS.flatMap((b) => ([1, 2] as const).map((n) => carryKey(b, n))),
  ];
}
/** The Journal's questions for the lines a person may carry (`ji.<band>.<1|2>`): read by the Journal's own route, never by the finder. */
export const carryQuestionKeys = (): string[] => BAND_KEYS.flatMap((b) => ([1, 2] as const).map((n) => `ji.${b}.${n}`));
/** The three reveal parts of a band. */
export const bandRevealKeys = (band: RelationshipKey): string[] => REVEAL_PARTS.map((p) => revealKey(band, p));
/** The marker pick of a band for a bank: its question and its three lines. */
export const bandMarkerKeys = (bank: BankKey, band: RelationshipKey): string[] => [markerStem(band), ...MARKER_STEPS.map((s) => markerLineKey(bank, band, s))];
/**
 * Every key the finder's flow can use for a bank (177): the 93 pick keys, the reveal, the marker with its steps' names, and the Journal's
 * questions for the lines a person may carry. For the tests.
 */
export function bandWordKeys(bank: BankKey): string[] {
  return [
    ...bandPickKeys(bank),
    ...BAND_KEYS.flatMap(bandRevealKeys),
    ...BAND_KEYS.flatMap((b) => bandMarkerKeys(bank, b)),
    ...BAND_KEYS.flatMap((b) => MARKER_STEPS.map((s) => markerNameKey(b, s))),
    ...carryQuestionKeys(),
  ];
}
/**
 * A key’s slot: the key with its band’s part as `*` (`r.parent_child.best` is `r.*.best`), so the words page can show the same slot of the
 * other six bands. Null for a question every band shares (`band` null) or a key that does not hold the band.
 */
export function slotOf(key: string, band: RelationshipKey | null): string | null {
  if (!band) return null;
  const parts = key.split('.');
  const at = parts.indexOf(band);
  if (at < 0) return null;
  parts[at] = '*';
  return parts.join('.');
}

// ---------------------------------------------------------------------------
// Picks, their one check, and the draft a screen keeps
// ---------------------------------------------------------------------------

export interface SetPick {
  n: SetNumber;
  most: RelationshipKey;
  least: RelationshipKey;
}
export interface WordPicks {
  most: [RelationshipKey, RelationshipKey];
  least: [RelationshipKey, RelationshipKey];
}
export interface MostLeast {
  most: RelationshipKey;
  least: RelationshipKey;
}
export interface BandPicks {
  sets: SetPick[];
  words: WordPicks;
  situation: MostLeast;
  feeling: FeelingKey | null;
}

const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const SETS_PROBLEM = 'Answer all seven sets: one line most like you and one least like you.';
const WORDS_PROBLEM = 'Pick two words most like you and two least like you.';
const SITUATION_PROBLEM = 'Pick the response most like you and the one least like you.';

/** The seven set picks, read kindly and checked, sorted by set; null when any is missing or wrong. */
function readSets(raw: unknown): SetPick[] | null {
  if (!Array.isArray(raw) || raw.length !== BAND_SETS.length) return null;
  const seen = new Set<number>();
  const out: SetPick[] = [];
  for (const x of raw) {
    if (!isObject(x)) return null;
    const n = x.n;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 7 || seen.has(n)) return null;
    const set = SET_BY_N[String(n)]!;
    if (!isBandKey(x.most) || !isBandKey(x.least) || x.most === x.least) return null;
    if (!set.bands.includes(x.most) || !set.bands.includes(x.least)) return null;
    seen.add(n);
    out.push({ n: n as SetNumber, most: x.most, least: x.least });
  }
  return out.sort((a, b) => a.n - b.n);
}
/** Two band keys, both different; null otherwise. */
function readTwo(raw: unknown): [RelationshipKey, RelationshipKey] | null {
  if (!Array.isArray(raw) || raw.length !== WORD_PICKS) return null;
  const [a, b] = raw as unknown[];
  if (!isBandKey(a) || !isBandKey(b) || a === b) return null;
  return [a, b];
}
function readWords(raw: unknown): WordPicks | null {
  if (!isObject(raw)) return null;
  const most = readTwo(raw.most);
  const least = readTwo(raw.least);
  if (!most || !least || most.some((b) => least.includes(b))) return null;
  return { most, least };
}

/**
 * Why the picks cannot be kept, in words, or null. The one check, in this order: an object; all seven sets (each set once, its most and least
 * two different lines of that set); two words most and two least (none in both); the situation’s most and least, two of the four it showed;
 * a feeling, when sent, one of the seven; and the feeling, when the picks need it. Every lookup reads own keys only, and a list or a number
 * where a key belongs is refused, never read.
 */
export function bandPicksProblem(raw: unknown): string | null {
  if (!isObject(raw)) return 'Send your picks.';
  const sets = readSets(raw.sets);
  if (!sets) return SETS_PROBLEM;
  const words = readWords(raw.words);
  if (!words) return WORDS_PROBLEM;
  const four = situationBands(sets);
  const sit = raw.situation;
  if (!isObject(sit) || !isBandKey(sit.most) || !isBandKey(sit.least) || sit.most === sit.least || !four.includes(sit.most) || !four.includes(sit.least)) return SITUATION_PROBLEM;
  if (raw.feeling !== undefined && raw.feeling !== null && !isFeeling(raw.feeling)) return 'Pick one of the feelings.';
  if (scoreBand({ sets, words, situation: { most: sit.most, least: sit.least } }).needsFeeling && !isFeeling(raw.feeling)) return 'Pick the feeling that comes up most.';
  return null;
}
/** The one reader of picks: null when `bandPicksProblem` says anything. A feeling the picks do not need is dropped (never kept). */
export function parseBandPicks(raw: unknown): BandPicks | null {
  if (bandPicksProblem(raw)) return null;
  const v = raw as Record<string, unknown>;
  const sets = readSets(v.sets)!;
  const words = readWords(v.words)!;
  const sit = v.situation as Record<string, unknown>;
  const situation: MostLeast = { most: sit.most as RelationshipKey, least: sit.least as RelationshipKey };
  const needs = scoreBand({ sets, words, situation }).needsFeeling;
  return { sets, words, situation, feeling: needs && isFeeling(v.feeling) ? v.feeling : null };
}

/** What a screen holds while the picks are being made: anything may still be missing. */
export interface BandDraft {
  sets: Partial<Record<SetNumber, Partial<MostLeast>>>;
  words: { most: RelationshipKey[]; least: RelationshipKey[] };
  situation: Partial<MostLeast>;
  feeling: FeelingKey | null;
}
/** The draft’s seven sets when every one is answered well, sorted by set; else null. */
function draftSets(d: BandDraft): SetPick[] | null {
  const out: SetPick[] = [];
  for (const s of BAND_SETS) {
    const p = d.sets?.[s.n];
    if (!p || !isBandKey(p.most) || !isBandKey(p.least) || p.most === p.least || !s.bands.includes(p.most) || !s.bands.includes(p.least)) return null;
    out.push({ n: s.n, most: p.most, least: p.least });
  }
  return out;
}
/**
 * The draft after a pick, with nothing left that the server would refuse (the screen calls it after every pick, so going Back never keeps a
 * stale pick): a situation pick stays only while all seven sets are answered and it is one of the four bands they lead with now, else it is
 * cleared; the feeling stays only while the whole draft is complete and needs it. Each situation pick is kept or cleared on its own, so
 * changing a set that leaves one of the two in the four keeps that one (the lead’s call).
 */
export function pruneBandDraft(d: BandDraft): BandDraft {
  const sets = draftSets(d);
  const four = sets ? situationBands(sets) : [];
  const situation: Partial<MostLeast> = {};
  if (sets) {
    if (d.situation?.most && four.includes(d.situation.most)) situation.most = d.situation.most;
    if (d.situation?.least && four.includes(d.situation.least) && d.situation.least !== situation.most) situation.least = d.situation.least;
  }
  const words = { most: [...(d.words?.most ?? [])], least: [...(d.words?.least ?? [])] };
  let feeling: FeelingKey | null = null;
  if (sets && situation.most && situation.least && d.feeling) {
    const w = readWords(words);
    if (w && scoreBand({ sets, words: w, situation: { most: situation.most, least: situation.least } }).needsFeeling) feeling = d.feeling;
  }
  return { sets: { ...d.sets }, words, situation, feeling };
}

// ---------------------------------------------------------------------------
// Scoring: one rule, run on the server
// ---------------------------------------------------------------------------

const zeros = (): Record<RelationshipKey, number> => Object.fromEntries(BAND_KEYS.map((k) => [k, 0])) as Record<RelationshipKey, number>;
/** Each band’s points from the sets: +1 each time it was picked most like you, -1 each time least. */
export function setScores(sets: readonly SetPick[]): Record<RelationshipKey, number> {
  const s = zeros();
  for (const p of sets) {
    if (isBandKey(p.most)) s[p.most] += 1;
    if (isBandKey(p.least)) s[p.least] -= 1;
  }
  return s;
}
/** The four bands the situation asks about: the sets' highest scores, a tie to the lower band, in rank order. */
export function situationBands(sets: readonly SetPick[]): RelationshipKey[] {
  const s = setScores(sets);
  return [...BAND_KEYS].sort((a, b) => s[b] - s[a] || bandIndex(a) - bandIndex(b)).slice(0, SITUATION_SIZE);
}
/** The four in the order they show (`SITUATION_ORDER`). */
export function situationShown(four: readonly RelationshipKey[]): RelationshipKey[] {
  return SITUATION_ORDER.filter((b) => four.includes(b));
}

export interface BandScore {
  /** The sets and the situation, per band. */
  scores: Record<RelationshipKey, number>;
  /** The word screen, per band: only a tie-breaker. */
  wordScores: Record<RelationshipKey, number>;
  /** The seven, first to last. */
  ranking: RelationshipKey[];
  /** The first band’s score less the second’s. */
  margin: number;
  /** A lead of two or more that the situation agrees with. */
  clear: boolean;
  /** A clear lead by Teachers or Faith: the feeling tap is asked. */
  needsFeeling: boolean;
}
/**
 * The score (the lead’s call, the founder may change it): the sets and the situation add +1 for a most and -1 for a least; the bands rank by
 * that, a tie to the band whose word got more (+1 most, -1 least), still level to the lower band. A lead is clear at a margin of two or more
 * when the situation’s most is the first band too.
 */
export function scoreBand(p: Pick<BandPicks, 'sets' | 'words' | 'situation'>): BandScore {
  const scores = setScores(p.sets);
  if (isBandKey(p.situation.most)) scores[p.situation.most] += 1;
  if (isBandKey(p.situation.least)) scores[p.situation.least] -= 1;
  const wordScores = zeros();
  for (const b of p.words.most) if (isBandKey(b)) wordScores[b] += 1;
  for (const b of p.words.least) if (isBandKey(b)) wordScores[b] -= 1;
  const ranking = [...BAND_KEYS].sort((a, b) => scores[b] - scores[a] || wordScores[b] - wordScores[a] || bandIndex(a) - bandIndex(b));
  const margin = scores[ranking[0]!] - scores[ranking[1]!];
  const clear = margin >= 2 && p.situation.most === ranking[0];
  return { scores, wordScores, ranking, margin, clear, needsFeeling: clear && isTop(ranking[0]!) };
}

export interface BandFinding {
  /** The band the picks point to. */
  finding: RelationshipKey;
  /** The band offered as "Closer to …", or null. */
  alternative: RelationshipKey | null;
  clear: boolean;
  /** The finding moved down because the feeling was heavy (never which feeling). */
  heavy: boolean;
  /** The alternative is within one point of the finding, so the reveal says it is close behind. */
  closeBehind: boolean;
}
/**
 * What the picks point to (the founder’s answer 2: the strongest pull, close calls to the lower band first, Teachers or Faith only with a clear
 * lead, a heavy feeling pulling lower):
 * - a clear lead is the finding; when it is Teachers or Faith and the feeling is heavy, the best lower band is the finding and the top band
 *   is offered as the alternative;
 * - the held lead (the lead’s call): a lead of two or more where only the situation disagreed keeps the first band, with no alternative,
 *   unless the first band is Teachers or Faith, which needs its feeling tap;
 * - else a close call: of the first two ranked bands below Teachers and Faith, the lower is the finding and the other the alternative.
 */
export function bandFinding(score: BandScore, feeling: FeelingKey | null): BandFinding {
  const first = score.ranking[0]!;
  const lower = score.ranking.filter((b) => !isTop(b));
  let finding: RelationshipKey;
  let alternative: RelationshipKey | null = null;
  let heavy = false;
  if (score.clear) {
    if (isTop(first) && feeling !== null && isFeeling(feeling) && isHeavy(feeling)) {
      finding = lower[0]!;
      alternative = first;
      heavy = true;
    } else finding = first;
  } else if (score.margin >= 2 && !isTop(first)) {
    finding = first;
  } else {
    const [a, b] = [lower[0]!, lower[1]!];
    finding = bandIndex(a) <= bandIndex(b) ? a : b;
    alternative = finding === a ? b : a;
  }
  const closeBehind = alternative !== null && Math.abs(score.scores[finding] - score.scores[alternative]) <= 1;
  return { finding, alternative, clear: score.clear, heavy, closeBehind };
}
/** The keys of the lines a person picked as most like them for a band: its set lines in set order, then its word. */
export function mostKeys(picks: Pick<BandPicks, 'sets' | 'words'>, bank: BankKey, band: RelationshipKey): string[] {
  const out = [...picks.sets].sort((a, b) => a.n - b.n).filter((p) => p.most === band).map((p) => setKey(bank, p.n, band));
  if (picks.words.most.includes(band)) out.push(wordKey(band));
  return out;
}

// ---------------------------------------------------------------------------
// Rule 2: more kinds of question, scored on the server (2026-12-01, round 12, workflow C)
// ---------------------------------------------------------------------------

export interface PairPick {
  n: PairNumber;
  /** The two bands in the order they showed. */
  a: RelationshipKey;
  b: RelationshipKey;
  pick: RelationshipKey;
}
export interface ScalePick {
  band: RelationshipKey;
  v: ScaleValue;
}
/** Every answer of a rule-2 run, by band key and number: never a word. `own` holds the person's own lines (their words). */
export interface BandAnswers extends BandPicks {
  pairs: PairPick[];
  scale: ScalePick[];
  /** Where you spend most of your days. */
  days: RelationshipKey;
  /** Where you feel most stuck. */
  stuck: RelationshipKey;
  /** The keys of the lines the person carries; [] for None of these. */
  carry: string[];
  /** Lines of the person's own (Addendum A1): never scored, never shown to anyone else. */
  own: string[];
}
/** A rule-2 run as the screen sends it. */
export interface BandAnswersBody extends Omit<BandPicksBody, 'kind'> {
  kind: 'onboard' | 'monthly';
  pairs: PairPick[];
  scale: ScalePick[];
  days: RelationshipKey;
  stuck: RelationshipKey;
  carry: string[];
  own?: string[];
}

/**
 * The three pairs (the lead's call, the founder may change it): among the three bands that lead after the sets and the words (`pairBands`),
 * the first against the second, the first against the third, the second against the third. Each band shows in exactly two pairs, its line 1
 * in its first and its line 2 in its second, and the lower band shows first in two of the three, so the order gives nothing away.
 */
export const PAIR_LAYOUT: readonly { n: PairNumber; ranks: readonly [0 | 1 | 2, 0 | 1 | 2]; lines: readonly [PairLine, PairLine]; lowerFirst: boolean }[] = [
  { n: 1, ranks: [0, 1], lines: [1, 1], lowerFirst: true },
  { n: 2, ranks: [0, 2], lines: [2, 1], lowerFirst: false },
  { n: 3, ranks: [1, 2], lines: [2, 2], lowerFirst: true },
];
/** Rule 2's weights and thresholds (the lead's call, set from the seeded simulation in band.test.ts): whole numbers, so the margin stays whole. */
export const RULE2_WEIGHTS = { set: 2, situation: 2, pair: 2, scale: 1, days: 1, stuck: 1 } as const;
/** A lead this far ahead, with the situation agreeing, is clear. */
export const RULE2_CLEAR = 4;
/** An alternative this close to the finding is "close behind". */
export const RULE2_CLOSE = 2;

const wordScoresOf = (words: { most: readonly RelationshipKey[]; least: readonly RelationshipKey[] }): Record<RelationshipKey, number> => {
  const w = zeros();
  for (const b of words.most) if (isBandKey(b)) w[b] += 1;
  for (const b of words.least) if (isBandKey(b)) w[b] -= 1;
  return w;
};
const ranked = (s: Record<RelationshipKey, number>, w: Record<RelationshipKey, number>): RelationshipKey[] =>
  [...BAND_KEYS].sort((a, b) => s[b] - s[a] || w[b] - w[a] || bandIndex(a) - bandIndex(b));
/** The three bands the pairs are between: the sets' scores first, then the words', then the lower band. */
export function pairBands(sets: readonly SetPick[], words: { most: readonly RelationshipKey[]; least: readonly RelationshipKey[] }): RelationshipKey[] {
  return ranked(setScores(sets), wordScoresOf(words)).slice(0, 3);
}
/** The three pairs as they show: each pair's two bands in display order, with the key of the line each shows. */
export function pairsShown(sets: readonly SetPick[], words: { most: readonly RelationshipKey[]; least: readonly RelationshipKey[] }, bank: BankKey): { n: PairNumber; a: RelationshipKey; b: RelationshipKey; aKey: string; bKey: string }[] {
  const top = pairBands(sets, words);
  return PAIR_LAYOUT.map((l) => {
    const x = { band: top[l.ranks[0]]!, line: l.lines[0] };
    const y = { band: top[l.ranks[1]]!, line: l.lines[1] };
    const xLower = bandIndex(x.band) < bandIndex(y.band);
    const [first, second] = xLower === l.lowerFirst ? [x, y] : [y, x];
    return { n: l.n, a: first.band, b: second.band, aKey: pairKey(bank, first.band, first.line), bKey: pairKey(bank, second.band, second.line) };
  });
}
/** The running score before the scale and the direct questions: the sets, the situation and the pairs, at rule 2's weights. */
function runningScores(p: { sets: readonly SetPick[]; situation?: Partial<MostLeast> | null; pairs?: readonly PairPick[]; scale?: readonly ScalePick[] }): Record<RelationshipKey, number> {
  const s = zeros();
  for (const x of p.sets) {
    if (isBandKey(x.most)) s[x.most] += RULE2_WEIGHTS.set;
    if (isBandKey(x.least)) s[x.least] -= RULE2_WEIGHTS.set;
  }
  if (p.situation?.most && isBandKey(p.situation.most)) s[p.situation.most] += RULE2_WEIGHTS.situation;
  if (p.situation?.least && isBandKey(p.situation.least)) s[p.situation.least] -= RULE2_WEIGHTS.situation;
  for (const x of p.pairs ?? []) if (isBandKey(x.pick)) s[x.pick] += RULE2_WEIGHTS.pair;
  for (const x of p.scale ?? []) if (isBandKey(x.band)) s[x.band] += (x.v - 3) * RULE2_WEIGHTS.scale;
  return s;
}
/** The two bands whose core line the scale asks about: the running score's top two (then the words, then the lower band), drawn lower first. */
export function scaleBands(p: Pick<BandAnswers, 'sets' | 'words' | 'situation' | 'pairs'>): RelationshipKey[] {
  return ranked(runningScores(p), wordScoresOf(p.words))
    .slice(0, 2)
    .sort((a, b) => bandIndex(a) - bandIndex(b));
}

/** Rule 2's score: B's shape, plus the person's own answer (the lower of where they spend their days and where they feel stuck). */
export interface AnswersScore extends BandScore {
  rule: 2;
  own: RelationshipKey;
  days: RelationshipKey;
  stuck: RelationshipKey;
}
/**
 * Rule 2's score (the lead's call, the founder may change it; set from the simulation): each set and the situation add 2 for a most and take
 * 2 for a least, each pair adds 2 to the line picked, the scale adds its step less 3, and where you spend your days and where you feel stuck
 * add 1 each. The ranking breaks a tie by the words, then the lower band. A lead of 4 or more that the situation agrees with is clear. The
 * person's own answer is the lower of the two direct answers (close calls go lower first), and the feeling is asked whenever a top band could
 * be named: a clear Teachers or Faith lead, or an own answer of Teachers or Faith. With `direct: false` the direct answers weigh nothing (the
 * pilot's "picks alone").
 */
export function scoreAnswers(a: Omit<BandAnswers, 'carry' | 'feeling' | 'own'>, opts: { direct?: boolean } = {}): AnswersScore {
  const direct = opts.direct !== false;
  const scores = runningScores(a);
  if (direct) {
    if (isBandKey(a.days)) scores[a.days] += RULE2_WEIGHTS.days;
    if (isBandKey(a.stuck)) scores[a.stuck] += RULE2_WEIGHTS.stuck;
  }
  const wordScores = wordScoresOf(a.words);
  const ranking = ranked(scores, wordScores);
  const margin = scores[ranking[0]!] - scores[ranking[1]!];
  const clear = margin >= RULE2_CLEAR && a.situation.most === ranking[0];
  const own = bandIndex(a.days) <= bandIndex(a.stuck) ? a.days : a.stuck;
  const needsFeeling = (clear && isTop(ranking[0]!)) || (direct && isTop(own));
  return { scores, wordScores, ranking, margin, clear, needsFeeling, rule: 2, own, days: a.days, stuck: a.stuck };
}

/** What rule 2 found, with how the person's own answer was weighed against the picks. */
export interface AnswersFinding extends BandFinding {
  /** The person's own answer (the lower of the two direct answers). */
  own: RelationshipKey;
  /** The finding matched both direct answers, one of them, or neither; null when the finding came from the own answer. */
  agreeWith: 'both' | 'days' | 'stuck' | null;
  /** The finding is the person's own answer, lower than the picks' (a close call goes lower first). */
  fromOwn: boolean;
  /** An own answer only said on the reveal, never offered as Closer to: a top band, or any band beside a heavy feeling. */
  ownNamed: RelationshipKey | null;
}
/**
 * What the answers point to (the founder's answer 2: the strongest pull, close calls to the lower band first, Teachers or Faith only with a
 * clear lead, a heavy feeling pulling lower; then his ask of 2026-12-01, the person's own answer reconciled with the picks by one rule):
 * - from the picks as B's rule does, at rule 2's thresholds (a clear lead, the held lead, else the lower of the first two below the top);
 * - then the own answer, when it differs: a top band is only named (and not even named beside a heavy feeling); beside a heavy feeling it is
 *   named; against a clear or held lead it is offered as Closer to; on a close call the lower of the two is the finding and the other the
 *   alternative.
 * With `reconcile: false` the own answer is left out (the pilot's "picks alone").
 */
export function answerFinding(sc: AnswersScore, feeling: FeelingKey | null, opts: { reconcile?: boolean } = {}): AnswersFinding {
  const first = sc.ranking[0]!;
  const lower = sc.ranking.filter((b) => !isTop(b));
  const heavyFelt = feeling !== null && isFeeling(feeling) && isHeavy(feeling);
  let finding: RelationshipKey;
  let alternative: RelationshipKey | null = null;
  let heavy = false;
  let lead = false;
  if (sc.clear) {
    if (isTop(first) && heavyFelt) {
      finding = lower[0]!;
      alternative = first;
      heavy = true;
    } else {
      finding = first;
      lead = true;
    }
  } else if (sc.margin >= RULE2_CLEAR && !isTop(first)) {
    finding = first;
    lead = true;
  } else {
    const [x, y] = [lower[0]!, lower[1]!];
    finding = bandIndex(x) <= bandIndex(y) ? x : y;
    alternative = finding === x ? y : x;
  }
  const own = sc.own;
  let ownNamed: RelationshipKey | null = null;
  let fromOwn = false;
  if (opts.reconcile !== false && own !== finding) {
    if (isTop(own)) ownNamed = heavyFelt ? null : own;
    else if (heavy) ownNamed = own;
    else if (lead) alternative = own;
    else {
      const lo = bandIndex(own) < bandIndex(finding) ? own : finding;
      const hi = lo === own ? finding : own;
      finding = lo;
      alternative = hi;
      fromOwn = finding === own;
    }
  }
  const agreeWith = fromOwn || opts.reconcile === false ? null : finding === sc.days && finding === sc.stuck ? 'both' : finding === sc.days ? 'days' : finding === sc.stuck ? 'stuck' : null;
  const closeBehind = alternative !== null && Math.abs(sc.scores[finding] - sc.scores[alternative]) <= RULE2_CLOSE;
  return { finding, alternative, clear: sc.clear, heavy, closeBehind, own, agreeWith, fromOwn, ownNamed };
}
/** The six lines offered under the question on what you carry (`in`): two for each of the three bands rule 2 ranks first, in rank order. */
export function carryLines(p: Omit<BandAnswers, 'carry' | 'feeling' | 'own'>): string[] {
  return scoreAnswers(p)
    .ranking.slice(0, 3)
    .flatMap((b) => [carryKey(b, 1), carryKey(b, 2)]);
}

const PAIRS_PROBLEM = 'Pick one line in each pair.';
const SCALE_PROBLEM = 'Say how much each line sounds like you.';
const DIRECT_PROBLEM = 'Pick where you spend most of your days, and where you feel most stuck.';
const CARRY_PROBLEM = 'Pick up to three you carry, or None of these.';

/** The three pair picks, each pair the one shown for its number, each pick one of its two; null otherwise. */
function readPairs(raw: unknown, sets: readonly SetPick[], words: WordPicks): PairPick[] | null {
  if (!Array.isArray(raw) || raw.length !== PAIR_LAYOUT.length) return null;
  const shown = pairsShown(sets, words, 'a');
  const out: PairPick[] = [];
  const seen = new Set<number>();
  for (const x of raw) {
    if (!isObject(x)) return null;
    const n = x.n;
    if (n !== 1 && n !== 2 && n !== 3) return null;
    if (seen.has(n)) return null;
    const want = shown.find((s) => s.n === n)!;
    if (!isBandKey(x.a) || !isBandKey(x.b) || !isBandKey(x.pick)) return null;
    const same = (x.a === want.a && x.b === want.b) || (x.a === want.b && x.b === want.a);
    if (!same || (x.pick !== want.a && x.pick !== want.b)) return null;
    seen.add(n);
    out.push({ n, a: want.a, b: want.b, pick: x.pick });
  }
  return out.sort((p, q) => p.n - q.n);
}
/** The two scale answers, on the two bands the scale asks about, each a whole step 1 to 5; null otherwise. */
function readScale(raw: unknown, p: Pick<BandAnswers, 'sets' | 'words' | 'situation' | 'pairs'>): ScalePick[] | null {
  if (!Array.isArray(raw) || raw.length !== 2) return null;
  const want = scaleBands(p);
  const out: ScalePick[] = [];
  for (const x of raw) {
    if (!isObject(x) || !isBandKey(x.band) || !want.includes(x.band) || out.some((o) => o.band === x.band)) return null;
    const v = x.v;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 5) return null;
    out.push({ band: x.band, v: v as ScaleValue });
  }
  return out.sort((a, b) => bandIndex(a.band) - bandIndex(b.band));
}
/** The carried keys: a list of 0 to 3 distinct keys, each offered now or carried last time; null otherwise. */
function readCarry(raw: unknown, offered: readonly string[]): string[] | null {
  if (!Array.isArray(raw) || raw.length > CARRY_MAX) return null;
  const out: string[] = [];
  for (const k of raw) {
    if (!isCarryKey(k) || !offered.includes(k) || out.includes(k)) return null;
    out.push(k);
  }
  return out;
}
/** The person's own lines, each cleaned and checked: the list, or the words of what is wrong. Not sent reads as none. */
function readOwn(raw: unknown): string[] | string {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw) || raw.length > CARRY_MAX) return CARRY_PROBLEM;
  const out: string[] = [];
  for (const x of raw) {
    const problem = ownInsecurityProblem(x);
    if (problem) return problem;
    const t = cleanOwnInsecurity(x);
    if (out.some((o) => o.toLowerCase() === t.toLowerCase())) return 'Write each of your own lines once.';
    out.push(t);
  }
  return out;
}

/**
 * Why a rule-2 run cannot be kept, in words, or null. The one check, in this order: B's four (an object, the seven sets, the words, the
 * situation) word for word; the three pairs as they were shown; the scale on its two bands; both direct answers; a feeling, when sent, one
 * of the seven, and the feeling when the answers need it; then what you carry (offered now, or carried last time: `lastCarry`) and the
 * person's own lines, at most three in all. Every lookup reads own keys only, and a list or a number where a key belongs is refused.
 */
export function bandAnswersProblem(raw: unknown, opts: { lastCarry?: readonly string[] } = {}): string | null {
  if (!isObject(raw)) return 'Send your picks.';
  const sets = readSets(raw.sets);
  if (!sets) return SETS_PROBLEM;
  const words = readWords(raw.words);
  if (!words) return WORDS_PROBLEM;
  const four = situationBands(sets);
  const sit = raw.situation;
  if (!isObject(sit) || !isBandKey(sit.most) || !isBandKey(sit.least) || sit.most === sit.least || !four.includes(sit.most) || !four.includes(sit.least)) return SITUATION_PROBLEM;
  const situation: MostLeast = { most: sit.most, least: sit.least };
  const pairs = readPairs(raw.pairs, sets, words);
  if (!pairs) return PAIRS_PROBLEM;
  const scale = readScale(raw.scale, { sets, words, situation, pairs });
  if (!scale) return SCALE_PROBLEM;
  if (!isBandKey(raw.days) || !isBandKey(raw.stuck)) return DIRECT_PROBLEM;
  if (raw.feeling !== undefined && raw.feeling !== null && !isFeeling(raw.feeling)) return 'Pick one of the feelings.';
  const base = { sets, words, situation, pairs, scale, days: raw.days, stuck: raw.stuck };
  if (scoreAnswers(base).needsFeeling && !isFeeling(raw.feeling)) return 'Pick the feeling that comes up most.';
  const offered = [...carryLines(base), ...(opts.lastCarry ?? []).filter(isCarryKey)];
  const carry = readCarry(raw.carry, offered);
  if (!carry) return CARRY_PROBLEM;
  const own = readOwn(raw.own);
  if (typeof own === 'string') return own;
  if (carry.length + own.length > CARRY_MAX) return CARRY_PROBLEM;
  return null;
}
/** The one reader of a rule-2 run: null when `bandAnswersProblem` says anything. A feeling the answers do not need is dropped. */
export function parseBandAnswers(raw: unknown, opts: { lastCarry?: readonly string[] } = {}): BandAnswers | null {
  if (bandAnswersProblem(raw, opts)) return null;
  const v = raw as Record<string, unknown>;
  const sets = readSets(v.sets)!;
  const words = readWords(v.words)!;
  const sit = v.situation as Record<string, unknown>;
  const situation: MostLeast = { most: sit.most as RelationshipKey, least: sit.least as RelationshipKey };
  const pairs = readPairs(v.pairs, sets, words)!;
  const scale = readScale(v.scale, { sets, words, situation, pairs })!;
  const base = { sets, words, situation, pairs, scale, days: v.days as RelationshipKey, stuck: v.stuck as RelationshipKey };
  const needs = scoreAnswers(base).needsFeeling;
  const offered = [...carryLines(base), ...(opts.lastCarry ?? []).filter(isCarryKey)];
  return { ...base, feeling: needs && isFeeling(v.feeling) ? v.feeling : null, carry: readCarry(v.carry, offered)!, own: readOwn(v.own) as string[] };
}

/** What a screen holds while a rule-2 run is being answered: anything may still be missing. */
export interface AnswersDraft extends BandDraft {
  /** Each pair's pick with the two bands it was between, so a pick is kept only while that same pair still shows. */
  pairs: Partial<Record<PairNumber, { a: RelationshipKey; b: RelationshipKey; pick: RelationshipKey }>>;
  scale: Partial<Record<RelationshipKey, ScaleValue>>;
  days: RelationshipKey | null;
  stuck: RelationshipKey | null;
  carry: string[];
  carryNone: boolean;
  /** Lines of the person's own (Addendum A1), as written. */
  own: string[];
  /** At a monthly check, each line carried last time: 0 still carrying it, 1 lighter now. A picked line by its key, an own line as `own:<words>`. */
  again: Record<string, 0 | 1>;
}
/** A kept pair pick, only while it was made on the same two bands as the pair now shown. */
function samePair(kept: { a: RelationshipKey; b: RelationshipKey; pick: RelationshipKey } | undefined, now: { a: RelationshipKey; b: RelationshipKey }): RelationshipKey | null {
  if (!kept) return null;
  const same = (kept.a === now.a && kept.b === now.b) || (kept.a === now.b && kept.b === now.a);
  return same && (kept.pick === now.a || kept.pick === now.b) ? kept.pick : null;
}
export const EMPTY_ANSWERS: AnswersDraft = { sets: {}, words: { most: [], least: [] }, situation: {}, feeling: null, pairs: {}, scale: {}, days: null, stuck: null, carry: [], carryNone: false, own: [], again: {} };
/** A draft's answers read the way the server reads them, each part null until it and what it rests on are complete. */
export function readAnswersDraft(d: AnswersDraft): {
  sets: SetPick[] | null;
  words: WordPicks | null;
  situation: MostLeast | null;
  pairs: PairPick[] | null;
  scale: ScalePick[] | null;
  base: Omit<BandAnswers, 'carry' | 'feeling' | 'own'> | null;
} {
  const sets = draftSets(d);
  const words = readWords({ most: d.words?.most ?? [], least: d.words?.least ?? [] });
  const four = sets ? situationBands(sets) : [];
  const situation: MostLeast | null = sets && d.situation?.most && d.situation.least && four.includes(d.situation.most) && four.includes(d.situation.least) && d.situation.most !== d.situation.least ? { most: d.situation.most, least: d.situation.least } : null;
  let pairs: PairPick[] | null = null;
  if (sets && words) {
    const shown = pairsShown(sets, words, 'a');
    const got = shown.map((s) => ({ n: s.n, a: s.a, b: s.b, pick: samePair(d.pairs?.[s.n], s) })).filter((p): p is PairPick => p.pick === p.a || p.pick === p.b);
    pairs = got.length === shown.length ? got : null;
  }
  let scale: ScalePick[] | null = null;
  if (sets && words && situation && pairs) {
    const bands = scaleBands({ sets, words, situation, pairs });
    const got = bands.map((b) => ({ band: b, v: d.scale?.[b] })).filter((x): x is ScalePick => x.v === 1 || x.v === 2 || x.v === 3 || x.v === 4 || x.v === 5);
    scale = got.length === bands.length ? got : null;
  }
  const base = sets && words && situation && pairs && scale && isBandKey(d.days) && isBandKey(d.stuck) ? { sets, words, situation, pairs, scale, days: d.days, stuck: d.stuck } : null;
  return { sets, words, situation, pairs, scale, base };
}
/**
 * The draft after a pick, with nothing left that the server would refuse (the screen calls it after every pick, so going Back never keeps a
 * stale answer): B's pruning of the situation, then a pair pick only while its pair still shows, a scale step only for a band the scale still
 * asks about, the feeling only while the answers need it, and a carried key only while it is offered (or was carried last time). The
 * person's own lines stay, cleaned, and the picked and own lines together never pass three.
 */
export function pruneAnswersDraft(d: AnswersDraft, opts: { lastCarry?: readonly string[] } = {}): AnswersDraft {
  const b = pruneBandDraft({ sets: d.sets ?? {}, words: d.words ?? { most: [], least: [] }, situation: d.situation ?? {}, feeling: null });
  const sets = draftSets(b);
  const words = readWords(b.words);
  const pairs: AnswersDraft['pairs'] = {};
  if (sets && words) {
    for (const s of pairsShown(sets, words, 'a')) {
      const pick = samePair(d.pairs?.[s.n], s);
      if (pick) pairs[s.n] = { a: s.a, b: s.b, pick };
    }
  }
  const step: AnswersDraft = { ...b, pairs, scale: {}, days: isBandKey(d.days) ? d.days : null, stuck: isBandKey(d.stuck) ? d.stuck : null, carry: [], carryNone: false, own: [], again: { ...(d.again ?? {}) }, feeling: null };
  const read = readAnswersDraft(step);
  if (read.sets && read.words && read.situation && read.pairs) {
    for (const band of scaleBands({ sets: read.sets, words: read.words, situation: read.situation, pairs: read.pairs })) {
      const v = d.scale?.[band];
      if (v === 1 || v === 2 || v === 3 || v === 4 || v === 5) step.scale[band] = v;
    }
  }
  const own: string[] = [];
  for (const line of d.own ?? []) {
    const t = cleanOwnInsecurity(line);
    if (t && !ownInsecurityProblem(t) && !own.some((o) => o.toLowerCase() === t.toLowerCase()) && own.length < CARRY_MAX) own.push(t);
  }
  step.own = own;
  const full = readAnswersDraft(step).base;
  if (full) {
    if (d.feeling && isFeeling(d.feeling) && scoreAnswers(full).needsFeeling) step.feeling = d.feeling;
    const offered = [...carryLines(full), ...(opts.lastCarry ?? []).filter(isCarryKey)];
    for (const k of d.carry ?? []) if (offered.includes(k) && !step.carry.includes(k) && step.carry.length + own.length < CARRY_MAX) step.carry.push(k);
  }
  step.carryNone = Boolean(d.carryNone) && step.carry.length === 0 && own.length === 0;
  return step;
}

// ---------------------------------------------------------------------------
// The plan a band gives
// ---------------------------------------------------------------------------

/** Each relationship’s state in a band plan, always said in words on a screen, never by colour alone. */
export type BandState = 'now' | 'alongside' | 'next' | 'later' | 'base' | 'loop';
export interface BandPlan {
  band: RelationshipKey;
  /** Yourself, or null when the band is Yourself. */
  alongside: RelationshipKey | null;
  next: RelationshipKey;
  later: RelationshipKey[];
  base: RelationshipKey[];
  states: Record<RelationshipKey, BandState>;
  /** The band and Yourself, or Yourself alone. */
  focus: RelationshipKey[];
}
const LOVE: RelationshipKey = 'lover_partner';
const SELF: RelationshipKey = 'self';
/**
 * The plan a band gives (the founder’s model): working on the band now, with Yourself alongside (nothing extra when the band is Yourself);
 * then the bands above in order, and after Faith the loop back to Love; the bands below are the base. Love is "loop" once the band is above it.
 */
export function planFromBand(band: RelationshipKey): BandPlan {
  const i = bandIndex(band);
  const loveAt = bandIndex(LOVE);
  const path = [...BAND_KEYS.slice(i + 1), LOVE];
  const alongside = band === SELF ? null : SELF;
  const base = BAND_KEYS.slice(0, i).filter((k) => !(k === LOVE && i > loveAt) && k !== alongside);
  const states = {} as Record<RelationshipKey, BandState>;
  for (const k of BAND_KEYS) {
    if (k === band) states[k] = 'now';
    else if (k === alongside) states[k] = 'alongside';
    else if (k === LOVE && i > loveAt) states[k] = 'loop';
    else if (bandIndex(k) > i) states[k] = k === path[0] ? 'next' : 'later';
    else states[k] = 'base';
  }
  return { band, alongside, next: path[0]!, later: path.slice(1), base, states, focus: alongside ? [band, alongside] : [band] };
}
/** The focus a band sets: the band and Yourself, or Yourself alone. */
export const bandFocus = (band: RelationshipKey): RelationshipKey[] => planFromBand(band).focus;
/** True when a focus is exactly the band’s: the same relationships, each once, in any order. */
export function focusIsBand(focus: readonly unknown[], band: RelationshipKey): boolean {
  if (!Array.isArray(focus)) return false;
  const want = bandFocus(band);
  if (focus.length !== want.length) return false;
  const seen = new Set<string>();
  for (const k of focus) {
    if (!isBandKey(k) || seen.has(k) || !want.includes(k)) return false;
    seen.add(k);
  }
  return true;
}
/** Each state in words. */
export const BAND_STATE_WORDS: Readonly<Record<BandState, string>> = {
  now: 'Working on now',
  alongside: 'Alongside',
  next: 'Next',
  later: 'Later',
  base: 'Your base',
  loop: 'The loop back',
};

/** Friends and Teachers read as many: "Friends come next." */
const PLURAL: readonly RelationshipKey[] = ['friendship', 'guru'];
const listOf = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
/** The plan in one line (the lead’s call on the forms for Love, Yourself and Faith): "Work on Family, with Yourself alongside. Love is next." */
export function bandPlanLine(p: BandPlan): string {
  const name = nameOf(p.band);
  if (p.band === SELF) return `Work on Yourself. ${nameOf(p.next)} ${PLURAL.includes(p.next) ? 'come' : 'is'} next.`;
  const head = `Work on ${name}, with Yourself alongside.`;
  if (p.band === LOVE) return `${head} Then Yourself becomes your main focus.`;
  if (p.band === 'divine') return `${head} Then the loop back to Love.`;
  return `${head} ${nameOf(p.next)} ${PLURAL.includes(p.next) ? 'come' : 'is'} next.`;
}
/** The reveal’s line on where to start: "So we’d start with Family, with Yourself alongside. Then Love." */
export function bandStartLine(p: BandPlan): string {
  const name = nameOf(p.band);
  if (p.band === SELF) return `So we’d start with Yourself. Then ${nameOf(p.next)}.`;
  const head = `So we’d start with ${name}, with Yourself alongside.`;
  if (p.band === LOVE) return `${head} Then Yourself as your main focus.`;
  if (p.band === 'divine') return `${head} Then the loop back to Love.`;
  return `${head} Then ${nameOf(p.next)}.`;
}
/**
 * What comes after next, in one line, or null when nothing does (Faith): "Later: Yourself as your main focus, then Teachers and Faith, and
 * back to Love." Yourself, alongside now, reads as your main focus later; the last Love is the loop back.
 */
export function bandLaterLine(p: BandPlan): string | null {
  if (p.later.length === 0) return null;
  const items = [...p.later];
  const loop = items[items.length - 1] === LOVE ? items.pop() : undefined;
  const at = items.indexOf(SELF);
  const before = at >= 0 ? items.slice(0, at) : items;
  const after = at >= 0 ? items.slice(at + 1) : [];
  const groups = [before.length ? listOf(before.map(nameOf)) : '', at >= 0 ? 'Yourself as your main focus' : '', after.length ? listOf(after.map(nameOf)) : ''].filter(Boolean);
  const text = groups.join(', then ');
  if (!loop) return `Later: ${text}.`;
  return text ? `Later: ${text}, and back to Love.` : 'Later: the loop back to Love.';
}
/** The bands below, in one line, or null with none (Servitude): "Your base: Servitude and Friends." */
export function bandBaseLine(p: BandPlan): string | null {
  return p.base.length ? `Your base: ${listOf(p.base.map(nameOf))}.` : null;
}

// ---------------------------------------------------------------------------
// The five areas of life, suggested from a band
// ---------------------------------------------------------------------------

/** The areas each band’s pillar holds up, in the one order of the five: lifePlan’s `areasOfPillar`, copied so this file stays a leaf (a test holds them equal). */
export const BAND_AREAS: Readonly<Record<RelationshipKey, readonly LifeAreaKey[]>> = {
  servant_leader: ['financial'],
  friendship: ['emotional'],
  parent_child: ['emotional'],
  lover_partner: ['emotional'],
  self: ['physical', 'mental'],
  guru: ['mental'],
  divine: ['spiritual'],
};
/**
 * The five areas in the order suggested from a band (the founder’s answer 3; the lead’s call on the rule): the areas the band’s pillar holds
 * up, then Yourself’s, then the areas of the bands on its path (next, then later, the loop’s Love included), then the rest in
 * LIFE_AREA_ORDER, each once.
 */
export function areasFromBand(band: RelationshipKey): LifeAreaKey[] {
  const plan = planFromBand(band);
  const out: LifeAreaKey[] = [];
  const add = (a: LifeAreaKey) => {
    if (!out.includes(a)) out.push(a);
  };
  for (const k of [band, SELF, plan.next, ...plan.later]) (BAND_AREAS[k] ?? []).forEach(add);
  LIFE_AREA_ORDER.forEach(add);
  return out;
}
/** The reason under each area while the order is the band’s suggestion. */
export const BAND_RANK_REASON = 'Suggested from your band.';

// ---------------------------------------------------------------------------
// The reveal’s and the pilot’s own words (the app’s own, never his table’s)
// ---------------------------------------------------------------------------

export const BAND_INTRO = 'Each one shows three lines. Tap the one most like you and the one least like you. They may all fit, or none. That is fine. Go with your first feeling.';
const colourName = (k: RelationshipKey) => `${BAND_COLOUR[k]} band: ${nameOf(k)}`;
const capWord = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
/** "Your picks point to the yellow band: Family." */
export const revealOpener = (band: RelationshipKey): string => `Your picks point to the ${colourName(band)}.`;
/** When a heavy feeling moved a top band down: "For now, let’s start with the green band: Love. Your picks also leaned toward indigo, Teachers." */
export const revealOpenerHeavy = (band: RelationshipKey, top: RelationshipKey): string =>
  `For now, let’s start with the ${colourName(band)}. Your picks also leaned toward ${BAND_COLOUR[top]}, ${nameOf(top)}.`;
/**
 * The intro's lead over the seven bands, each with its one plain line, before any pick (the founder, 2026-12-01: "why is the band list not
 * shown?"; the lead's words, the founder may change them). Drawn top down with Servitude at the base, in plain ink, nothing saying which pick
 * belongs to which band.
 */
export const BAND_LIST_LEAD = 'Here are the seven bands, with Servitude at the base. Each one holds up the one above it.';
/** The reveal when the picks and both direct answers agree (the founder's words, 2026-12-01): "Your picks and your own answer both point to the yellow band: Family." */
export const revealAgreeOpener = (band: RelationshipKey): string => `Your picks and your own answer both point to the ${colourName(band)}.`;
/** The reveal when the picks and one direct answer agree (the lead's words). */
export const revealAgreeOneOpener = (band: RelationshipKey, which: DirectKind): string =>
  `Your picks and where you ${which === 'days' ? 'spend most of your days' : 'feel most stuck'} both point to the ${colourName(band)}.`;
/** The reveal when the finding is the person's own answer, lower than the picks' band (the lead's words): "Your own answer points to the red band: Servitude. Your picks lean to green, Love." */
export const revealOwnOpener = (own: RelationshipKey, picks: RelationshipKey): string => `Your own answer points to the ${colourName(own)}. Your picks lean to ${BAND_COLOUR[picks]}, ${nameOf(picks)}.`;
/** The own answer said after the opener (the lead's words): "Your own answer was green, Love." */
export const ownAnswerLine = (band: RelationshipKey): string => `Your own answer was ${BAND_COLOUR[band]}, ${nameOf(band)}.`;
/** The other direct answer, when the reveal said one agreed (the lead's words): "Where you feel most stuck was red, Servitude." */
export const directAnswerLine = (which: DirectKind, band: RelationshipKey): string =>
  `${which === 'days' ? 'Where you spend most of your days' : 'Where you feel most stuck'} was ${BAND_COLOUR[band]}, ${nameOf(band)}.`;
/**
 * The reveal's first line and the line on the own answer under it (the contract's 6.2, first match wins): a heavy feeling's opener (the care
 * line comes before the card), the own answer's, both direct answers agreeing, one of them agreeing, else B's opener; then the own answer
 * when it is named or offered as Closer to. A rule-1 check reads B's opener alone.
 */
export function revealWords(c: Pick<BandCheckView, 'finding' | 'alternative' | 'heavy' | 'own' | 'agreeWith' | 'fromOwn' | 'ownNamed'> & { days?: RelationshipKey | null; stuck?: RelationshipKey | null }): { opener: string; own: string | null } {
  if (c.heavy && c.alternative) return { opener: revealOpenerHeavy(c.finding, c.alternative), own: c.ownNamed ? ownAnswerLine(c.ownNamed) : null };
  if (c.fromOwn && c.alternative) return { opener: revealOwnOpener(c.finding, c.alternative), own: null };
  if (c.agreeWith === 'both') return { opener: revealAgreeOpener(c.finding), own: null };
  if (c.agreeWith === 'days' || c.agreeWith === 'stuck') {
    const other: DirectKind = c.agreeWith === 'days' ? 'stuck' : 'days';
    const band = other === 'days' ? c.days : c.stuck;
    return { opener: revealAgreeOneOpener(c.finding, c.agreeWith), own: band && band !== c.finding ? directAnswerLine(other, band) : null };
  }
  const named = c.ownNamed ?? (c.own && c.own !== c.finding && c.own === c.alternative ? c.own : null);
  return { opener: revealOpener(c.finding), own: named ? ownAnswerLine(named) : null };
}
// The monthly band check's reveal when the picks lean away from the band being worked on (C's 6.3; the lead's words, the founder may change
// them): the person stays by default; a lower reading is a switch only on their yes, and its circle starts again; a higher one is never one
// tap (moving up is the moving-on offer's).
/** "This time your picks lean to orange, Friends." */
export const monthlyLeanLine = (band: RelationshipKey): string => `This time your picks lean to ${BAND_COLOUR[band]}, ${nameOf(band)}.`;
/** "Stay with Family" */
export const stayWithLabel = (band: RelationshipKey): string => `Stay with ${nameOf(band)}`;
/** "Move to orange, Friends" */
export const moveToLabel = (band: RelationshipKey): string => `Move to ${BAND_COLOUR[band]}, ${nameOf(band)}`;
/** "Your circle starts again with Friends." */
export const circleAgainLine = (band: RelationshipKey): string => `Your circle starts again with ${nameOf(band)}.`;
export const REVEAL_LIVE = 'This is where you mostly live right now, and where you most often get stuck.';
export const REVEAL_PICKED = 'You picked these as most like you:';
/** "Green, Love, is close behind. Either could be you on another day." */
export const closeBehindLine = (alt: RelationshipKey): string => `${capWord(BAND_COLOUR[alt])}, ${nameOf(alt)}, is close behind. Either could be you on another day.`;
/** "Closer to green, Love" */
export const closerToLabel = (alt: RelationshipKey): string => `Closer to ${BAND_COLOUR[alt]}, ${nameOf(alt)}`;
/** The closed fold that holds the three parts. */
export const REVEAL_MEANS = 'What this band means';
export const REVEAL_PART_LABEL: Readonly<Record<RevealPart, string>> = { best: 'At its best', catch: 'Where it catches you', way: 'The way up' };
export const REVEAL_YOURS = 'Your picks are a starting point. You know yourself best.';
export const REVEAL_CAPTION = 'This compares your picks with each other, not with other people. A band is a way to reflect, not a label or a score.';
export const BAND_AREAS_LEAD = 'Here’s the order I suggest for your five areas, from your band.';
/** What a pilot person is asked first, before anything of theirs reaches the team. */
export const PILOT_ASK = [
  'You’re helping test a new way to find where you are.',
  'The team will see which band your picks point to, how they ranked the seven, whether your own answer agreed, and which band you say yes to. Never the lines you pick.',
  'You can leave the pilot any time, under the band reveal or on your life map.',
] as const;
export const PILOT_LINE = 'You are on the band finder pilot. The team sees your finding and the band you chose, never your picks.';
// The care line is SOUNDS_CARE_LINE from '@kreators/shared/sessionSounds', word for word; this file does not copy it.

// ---------------------------------------------------------------------------
// What the routes send and take (the API’s boundary)
// ---------------------------------------------------------------------------

export type BandHow = 'yes' | 'alternative' | 'picked';
export type StageHow = 'finder' | 'picked' | 'moved';
export type PilotState = 'ask' | 'yes';
export interface BandStageView {
  id: string;
  relationship: RelationshipKey;
  how: StageHow;
  marker: MarkerStep | null;
  checkId: string | null;
  startedAt: string;
}
export interface BandCheckView {
  id: string;
  kind: 'onboard' | 'monthly';
  bank: BankKey;
  createdAt: string;
  finding: RelationshipKey;
  alternative: RelationshipKey | null;
  clear: boolean;
  closeBehind: boolean;
  /** The finding moved down because of a heavy feeling (never which feeling). */
  heavy: boolean;
  /** `mostKeys(picks, bank, finding)`. */
  mostKeys: string[];
  confirmed: RelationshipKey | null;
  how: BandHow | null;
  marker: MarkerStep | null;
  stageId: string | null;
  /** The rule it was scored by: 1 (workflow B's picks) or 2 (round 12 C's, with the pairs, the scale, the direct questions and what you carry). */
  rule: 1 | 2;
  /** Rule 2: the two direct answers, and the person's own answer (the lower of them); null on rule 1. */
  days: RelationshipKey | null;
  stuck: RelationshipKey | null;
  own: RelationshipKey | null;
  /** Rule 2: the finding matched both direct answers, one of them, or neither. */
  agreeWith: 'both' | 'days' | 'stuck' | null;
  /** Rule 2: the finding is the own answer, lower than the picks'. */
  fromOwn: boolean;
  /** Rule 2: an own answer only said, never offered as Closer to. */
  ownNamed: RelationshipKey | null;
  /** Rule 2: the keys of the lines carried ([] for None of these); null on rule 1. */
  carry: string[] | null;
  /** Rule 2: the person's own lines (their words, the owner's only); null on rule 1. */
  carryOwn: string[] | null;
}
/** On GET /me: whether the finder is open to the person, their open band stage, and where they stand on the pilot. */
export interface BandBrief {
  may: boolean;
  stage: BandStageView | null;
  pilot: PilotState | null;
}
/** GET /band: the brief, the newest checks first (at most 12), and the bank the next run reads. */
export interface BandView extends BandBrief {
  checks: BandCheckView[];
  nextBank: BankKey;
}
export interface BandWordItem {
  text: string;
  choices?: readonly [string, string, string];
  safety?: 'family';
}
export type BandWordsFor = 'picks' | 'reveal' | 'marker' | 'carry' | 'compare';
/** A set line picked most like you on one check and least on another of the same bank (`compare`). */
export interface BandFlip {
  key: string;
  then: 'most' | 'least';
  now: 'most' | 'least';
  thenAt: string;
}
export interface BandWordsAnswer {
  for: BandWordsFor;
  bank: BankKey;
  checkId: string | null;
  items: Record<string, BandWordItem>;
  familySafety: string | null;
  /** `carry`: the keys the check before carried and this one did not ("Lighter now"). */
  lighter?: string[];
  /** `compare`: the set lines that flipped against the check two before, of the same bank (at most two). */
  flips?: BandFlip[];
  /** `marker` with `stage=`: the moved stage it is for. */
  stageId?: string | null;
}
export interface BandPicksBody {
  ref: string;
  kind: 'onboard';
  bank: BankKey;
  sets: SetPick[];
  words: WordPicks;
  situation: MostLeast;
  feeling?: FeelingKey | null;
}
export interface BandCheckAnswer {
  check: BandCheckView;
  duplicate?: true;
}
export interface BandConfirmBody {
  how: BandHow;
  band?: RelationshipKey;
}
export interface BandConfirmAnswer {
  check: BandCheckView;
  stage: BandStageView;
  assessmentId: string;
  awayBack: RelationshipKey | null;
}
export interface BandMarkerBody {
  step: MarkerStep;
}
export interface BandMarkerAnswer {
  check: BandCheckView;
  stage: BandStageView;
}
export interface BandPilotBody {
  agree: boolean;
}

// Admin, Band finder (a super admin with a real session)
export type BandWordStatus = 'ok' | 'change';
export interface BandWordReview {
  status: BandWordStatus;
  note: string;
  reviewedAt: string;
  /** The words still read as they did when this review was made. */
  current: boolean;
  /** Made by a founder: only a founder’s OK counts. */
  founder: boolean;
  reviewer: string;
}
export interface BandSibling {
  key: string;
  band: RelationshipKey | null;
  text: string;
  same: 'set' | 'column' | 'slot';
}
export interface BandWordRow {
  key: string;
  step: string;
  band: RelationshipKey | null;
  slot: string | null;
  text: string;
  choices?: readonly [string, string, string];
  follow?: string;
  from: string[];
  safety?: 'family';
  skip?: true;
  skipReason?: string;
  hash: string;
  review: BandWordReview | null;
  siblings: BandSibling[];
  closest: { key: string; band: RelationshipKey; shared: string[] } | null;
  // No pilot counts per line (2026-12-01, round 12 fix-b2): PILOT_ASK promises "Never the lines you pick", and with a small pilot (or one
  // person moved by Ask them again) a line's count was that person's pick. The team sees a finding, a confirm and a mismatch's ranking only.
}
export interface BandWordsPage {
  steps: { key: string; title: string; items: BandWordRow[] }[];
  ok: number;
  total: number;
}
export interface BandPerson {
  userId: string;
  name: string;
  handle: string | null;
  avatarUrl: string | null;
}
export type PilotCheckState = 'asked' | 'none' | 'counted' | 'older';
export interface BandPilotPerson extends BandPerson {
  read: RelationshipKey;
  addedAt: string;
  since: string;
  agreed: boolean;
  state: PilotCheckState;
  finding: RelationshipKey | null;
  confirmed: RelationshipKey | null;
  how: BandHow | null;
  match: boolean | null;
  /** Only on a counted check that does not match the read. */
  ranking: RelationshipKey[] | null;
  /**
   * Rule 2 (round 12 C, 2026-12-01): the finding from the picks alone (the two direct answers weighing nothing, no reconcile), whether it
   * matches the read, and whether the person's own answer agreed with the finding, differed from it, or was the finding. Keys only, never a
   * line or a direct answer; null on a rule-1 check.
   */
  picksOnly: RelationshipKey | null;
  picksOnlyMatch: boolean | null;
  own: 'agreed' | 'differed' | 'finding' | null;
}
export interface BandPilotPage {
  people: BandPilotPerson[];
  withFinding: number;
  matches: number;
  /** Of the counted findings made with rule 2, how many the picks alone would have matched: so the founder sees whether the lines work by themselves. */
  picksOnlyMatches: number;
  picksOnlyCounted: number;
}
export interface BandReady {
  flowReady: boolean;
  wordsOk: number;
  wordsTotal: number;
  pilotWithFinding: number;
  pilotMatches: number;
}
export interface BandSettingsView {
  open: boolean;
  changedAt: string | null;
  ready: BandReady;
  canOpen: boolean;
  why: string | null;
  founder: boolean;
}
/** The pilot opens the finder to everyone only with at least this many people with a finding... */
export const BAND_OPEN_MIN_PILOT = 10;
/** ...and at least this many in every ten of them matching the founder’s own read (the founder’s answer 5: 8 of 10). */
export const BAND_OPEN_MATCH_PER_TEN = 8;
/**
 * Why the switch cannot open the finder to everyone yet, in words, or null when it can: the rest of the flow is built (workflow C), a
 * founder read every line and said OK, and the pilot has enough people with a finding, enough of them matching his read.
 */
export function bandOpenWhy(r: BandReady): string | null {
  const enough = r.pilotWithFinding >= BAND_OPEN_MIN_PILOT && r.pilotMatches * 10 >= r.pilotWithFinding * BAND_OPEN_MATCH_PER_TEN;
  if (r.flowReady && r.wordsOk === r.wordsTotal && enough) return null;
  // Light enough for a phone (2026-12-01, workflow B's settled question; the lead's words): 21 words, 28 with the first sentence, which shows
  // only while the rest of the flow is not on yet. band.test.ts pins both and their word counts.
  const flow = r.flowReady ? '' : 'The monthly band check isn’t on yet. ';
  return `${flow}Not yet: every line OK and ${BAND_OPEN_MATCH_PER_TEN} of 10 pilot people matching. Now ${formatCount(r.wordsOk)} of ${formatCount(r.wordsTotal)} OK, ${formatCount(r.pilotMatches)} of ${formatCount(r.pilotWithFinding)} matching.`;
}
