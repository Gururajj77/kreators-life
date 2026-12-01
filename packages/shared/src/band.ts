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

/** The 45 keys a run of picks reads for a bank: the seven sets, the word screen, the situation and the feeling tap, each with its question. */
export function bandPickKeys(bank: BankKey): string[] {
  return [
    ...BAND_SETS.flatMap((s) => s.bands.map((b) => setKey(bank, s.n, b))),
    WORD_STEM,
    ...WORD_ORDER.map(wordKey),
    situationStem(bank),
    ...BAND_KEYS.map((b) => situationKey(bank, b)),
    FEELING_STEM,
    ...FEELINGS.map(feelingKey),
  ];
}
/** The three reveal parts of a band. */
export const bandRevealKeys = (band: RelationshipKey): string[] => REVEAL_PARTS.map((p) => revealKey(band, p));
/** The marker pick of a band for a bank: its question and its three lines. */
export const bandMarkerKeys = (bank: BankKey, band: RelationshipKey): string[] => [markerStem(band), ...MARKER_STEPS.map((s) => markerLineKey(bank, band, s))];
/** Every key this workflow’s flow can use for a bank (115), the marker steps' names included: for the tests. */
export function bandWordKeys(bank: BankKey): string[] {
  return [
    ...bandPickKeys(bank),
    ...BAND_KEYS.flatMap(bandRevealKeys),
    ...BAND_KEYS.flatMap((b) => bandMarkerKeys(bank, b)),
    ...BAND_KEYS.flatMap((b) => MARKER_STEPS.map((s) => markerNameKey(b, s))),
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
  if (p.band === SELF) return `So we'd start with Yourself. Then ${nameOf(p.next)}.`;
  const head = `So we'd start with ${name}, with Yourself alongside.`;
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
  `For now, let's start with the ${colourName(band)}. Your picks also leaned toward ${BAND_COLOUR[top]}, ${nameOf(top)}.`;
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
export const BAND_AREAS_LEAD = "Here's the order I suggest for your five areas, from your band.";
/** What a pilot person is asked first, before anything of theirs reaches the team. */
export const PILOT_ASK = [
  "You're helping test a new way to find where you are.",
  'The team will see which band your picks point to, how they ranked the seven, and which band you say yes to. Never the lines you pick.',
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
export type BandWordsFor = 'picks' | 'reveal' | 'marker';
export interface BandWordsAnswer {
  for: BandWordsFor;
  bank: BankKey;
  checkId: string | null;
  items: Record<string, BandWordItem>;
  familySafety: string | null;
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
}
export interface BandPilotPage {
  people: BandPilotPerson[];
  withFinding: number;
  matches: number;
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
  const needs = [
    ...(r.flowReady ? [] : ['the monthly band check is built']),
    'a founder has read every line and said OK',
    `at least ${BAND_OPEN_MIN_PILOT} pilot people have a finding with at least ${BAND_OPEN_MATCH_PER_TEN} in every 10 matching your read`,
  ];
  const once = `${needs.slice(0, -1).join(', ')}, and ${needs[needs.length - 1]}`;
  return `Not yet. It opens once ${once}. Now: ${formatCount(r.wordsOk)} of ${formatCount(r.wordsTotal)} lines OK, ${formatCount(r.pilotWithFinding)} people with a finding, ${formatCount(r.pilotMatches)} of them matching.`;
}
