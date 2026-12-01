import { formatCount, RELATIONSHIP_BY_KEY } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { BAND_COLOUR, BAND_STATE_WORDS, bandIndex, isBandKey, planFromBand, setKey } from './band.ts';
import type { BandPlan, BankKey, MarkerStep, SetPick, StageHow } from './band.ts';

// ---------------------------------------------------------------------------
// A band's path (2026-12-01, round 12, workflow C; the founder's plan of that day, sections 4 and 6, with his answers 1 to 6): what a person
// with a confirmed band sees every day and every month around the band finder. Where they sit inside the band as a side (shadow, turning,
// light), the circle of four quarters (See it, Notice it, Practise it, Live it) that fills as they do them and never goes down, moving on
// once the light side holds on two checks three weeks apart, the same-bank comparison two checks apart, the routine's practice by its
// label, the Journal's morning and evening cards and Your questions by key, Home's one line, a pillar page's state line, and Reviews' path.
//
// The app's OWN words only, never a word of the founder's table: those live in the Worker (apps/api/src/bandWords.ts, "Do not Share
// elsewhere") and reach a signed-in person by key through a session route. Everything here is a key, a rule or a line the app writes.
//
// A subpath export, `@kreators/shared/bandPath`, in the band finder's chunk (`shared-band`), never in the first download. A leaf: it imports
// core.ts and band.ts (which imports only core.ts and life.ts) and nothing else at run time; barrel files may take its types only (`import
// type`, erased), so nothing in the barrel pulls it in. Pure and tested (bandPath.test.ts).
// ---------------------------------------------------------------------------

const nameOf = (k: RelationshipKey): string => RELATIONSHIP_BY_KEY[k]?.name ?? '';
/** Friends and Teachers read as many ("Friends are your base", "Teachers open now"). */
const PLURAL: readonly RelationshipKey[] = ['friendship', 'guru'];
const isPlural = (k: RelationshipKey) => PLURAL.includes(k);
/** A name's possessive with the curly apostrophe: "Family’s", "Friends’", "Teachers’". */
const possessive = (k: RelationshipKey): string => {
  const n = nameOf(k);
  return n.endsWith('s') ? `${n}’` : `${n}’s`;
};
const SELF: RelationshipKey = 'self';
const LOVE: RelationshipKey = 'lover_partner';
const isObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Whole days from one calendar day to another (YYYY-MM-DD, no zone), or NaN for anything else. */
function dayGap(from: string, to: string): number {
  if (!DAY_RE.test(from) || !DAY_RE.test(to)) return Number.NaN;
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
/** A calendar day moved by whole days (no zone). */
function dayShift(day: string, by: number): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t + by * 86_400_000).toISOString().slice(0, 10) : day;
}
/** A number's place in a cycle of `n`, never negative. */
const mod = (i: number, n: number): number => ((i % n) + n) % n;
const WORD_NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;
const countWord = (n: number): string => WORD_NUMBERS[n] ?? formatCount(n);

// ---------------------------------------------------------------------------
// Where you sit inside your band: the marker as a side
// ---------------------------------------------------------------------------

/** The marker's three steps as a side, the only form a coach, AI chat, a review or the export reads (a step's name is the table's words). */
export type MarkerSide = 'shadow' | 'turning' | 'light';
/** Step 0 is the shadow side, 1 turning, 2 the light side. */
export const markerSide = (step: MarkerStep): MarkerSide => (step === 0 ? 'shadow' : step === 1 ? 'turning' : 'light');
/** A side said after "they are" or "you are": "on the shadow side", "turning", "on the light side". */
export const MARKER_SIDE_WORDS: Readonly<Record<MarkerSide, string>> = { shadow: 'on the shadow side', turning: 'turning', light: 'on the light side' };
/** A side said after "from" or "to": "the shadow side", "turning", "the light side". */
export const MARKER_SIDE_NAMES: Readonly<Record<MarkerSide, string>> = { shadow: 'the shadow side', turning: 'turning', light: 'the light side' };

// ---------------------------------------------------------------------------
// The circle: four quarters that fill as you do them, and never go down
// ---------------------------------------------------------------------------

export type QuarterKey = 'see' | 'notice' | 'practise' | 'live';
export const QUARTER_KEYS: readonly QuarterKey[] = ['see', 'notice', 'practise', 'live'];
/**
 * How much fills each quarter (the founder's plan, section 6): See it is the session and the shadow line picked on the 7RP card; Notice it,
 * seven days with a morning or evening card; Practise it, ten mornings with the routine done; Live it, ten tasks ticked in the band's
 * relationship.
 */
export const CIRCLE_OF: Readonly<Record<QuarterKey, number>> = { see: 2, notice: 7, practise: 10, live: 10 };
/** Each quarter's name and what fills it, in the app's own words. */
export function quarterWords(k: QuarterKey, band: RelationshipKey): { name: string; how: string } {
  switch (k) {
    case 'see':
      return { name: 'See it', how: 'The session, and the shadow line you pick on the 7RP card.' };
    case 'notice':
      return { name: 'Notice it', how: 'Days with a morning or evening card on Journal.' };
    case 'practise':
      return { name: 'Practise it', how: 'Mornings with your routine done.' };
    case 'live':
      return { name: 'Live it', how: `Tasks you tick in ${nameOf(band)}.` };
  }
}
export interface CircleCounts {
  see: number;
  notice: number;
  practise: number;
  live: number;
}
export interface CircleQuarter {
  key: QuarterKey;
  done: number;
  of: number;
  /** Its app is off for the person (Journal for Notice it, the routine for Practise it): drawn dashed and left out of `share`. */
  off: boolean;
}
export interface CircleView {
  quarters: CircleQuarter[];
  /** 0 to 1, over the quarters that are on. */
  share: number;
  /** Every quarter that is on is full. */
  full: boolean;
}
/** A stage's kept best counts (`band_stages.circle_json`, a JSON string or an object), read through own keys: whole numbers 0 to the quarter's size. */
export function parseCircle(raw: unknown): Partial<CircleCounts> {
  let v: unknown = raw;
  if (typeof raw === 'string') {
    try {
      v = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!isObject(v)) return {};
  const out: Partial<CircleCounts> = {};
  for (const k of QUARTER_KEYS) {
    if (!Object.hasOwn(v, k)) continue;
    const n = v[k];
    if (typeof n === 'number' && Number.isInteger(n) && n >= 0) out[k] = Math.min(n, CIRCLE_OF[k]);
  }
  return out;
}
/**
 * The circle from what was counted now (`live`) and the best kept so far (`best`): each quarter holds the higher of the two, so it never goes
 * down (an untick, a hidden app or a quiet week takes nothing back). `rose` says a quarter went past its kept best, so the read writes the new
 * best once (a guarded write). A quarter whose app is off is shown `off` and left out of `share`.
 */
export function circleFrom(live: CircleCounts, best: Partial<CircleCounts>, off: { notice: boolean; practise: boolean }): { view: CircleView; best: CircleCounts; rose: boolean } {
  const next = {} as CircleCounts;
  let rose = false;
  for (const k of QUARTER_KEYS) {
    const now = Number.isFinite(live[k]) ? Math.max(0, Math.min(Math.trunc(live[k]), CIRCLE_OF[k])) : 0;
    const kept = best[k] ?? 0;
    next[k] = Math.max(now, kept);
    if (next[k] > kept) rose = true;
  }
  const quarters: CircleQuarter[] = QUARTER_KEYS.map((key) => ({ key, done: next[key], of: CIRCLE_OF[key], off: (key === 'notice' && off.notice) || (key === 'practise' && off.practise) }));
  const on = quarters.filter((q) => !q.off);
  const share = on.length ? on.reduce((a, q) => a + Math.min(q.done, q.of) / q.of, 0) / on.length : 0;
  return { view: { quarters, share, full: on.length > 0 && on.every((q) => q.done >= q.of) }, best: next, rose };
}
/** The circle in words, by whole quarters of what is on. */
export function circleWords(share: number): string {
  const q = Math.max(0, Math.min(4, Math.floor((Number.isFinite(share) ? share : 0) * 4 + 1e-9)));
  return ['Your circle has started.', 'Your circle is a quarter full.', 'Your circle is half full.', 'Your circle is three quarters full.', 'Your circle is full.'][q]!;
}

// ---------------------------------------------------------------------------
// Moving on (the founder's answer 4): two checks in a row on the band's light side, three weeks or more apart. The circle never blocks it.
// ---------------------------------------------------------------------------

/** One band check as the path reads it (newest first in every list): its own day in the person's zone, and the stage it confirmed into. */
export interface PathCheck {
  id: string;
  at: string;
  day: string;
  kind: 'onboard' | 'monthly';
  confirmed: RelationshipKey | null;
  marker: MarkerStep | null;
  stageId: string | null;
}
/** The fewest days between the two light checks (the same three weeks as the earlier way's HOLD_GAP_DAYS; a test holds them equal). */
export const MOVE_GAP_DAYS = 21;
export interface MoveOffer {
  stageId: string;
  from: RelationshipKey;
  to: RelationshipKey;
  /** The newest check, which the offer rests on (POST /band/move and "Stay here a while" send it back). */
  checkId: string;
  /** The quarters still open, each with how many more fill it; empty when the circle is full. */
  left: { key: QuarterKey; more: number }[];
}
/**
 * Whether to offer moving on, and to where (one rule, run on the server; the screen draws what it answers). Offered when the two newest
 * confirmed and marked checks are both this stage's, both read its light side, and lie 21 days or more apart, unless the person said "Stay
 * here a while" to this very check (`offerCheck`). A newer check still open or unmarked hides it until it is confirmed and marked. The way
 * on is the plan's next band, passing over a Love, Teachers or Faith the person set aside (the lead's call); after Faith comes the loop back
 * to Love. Null when there is nowhere to go.
 */
export function moveOffer(stage: { id: string; relationship: RelationshipKey; offerCheck: string | null }, checks: readonly PathCheck[], circle: CircleView, away: readonly RelationshipKey[]): MoveOffer | null {
  const c = checks.filter((x) => x.confirmed !== null && x.marker !== null);
  const c0 = c[0];
  const c1 = c[1];
  if (!c0 || !c1 || checks[0]?.id !== c0.id) return null;
  for (const x of [c0, c1]) if (x.stageId !== stage.id || x.confirmed !== stage.relationship || x.marker !== 2) return null;
  if (!(dayGap(c1.day, c0.day) >= MOVE_GAP_DAYS)) return null;
  if (stage.offerCheck === c0.id) return null;
  let to = planFromBand(stage.relationship).next;
  for (let i = 0; i < 7 && away.includes(to); i++) to = planFromBand(to).next;
  if (away.includes(to) || to === stage.relationship || !isBandKey(to)) return null;
  const left = circle.quarters.filter((q) => !q.off && q.done < q.of).map((q) => ({ key: q.key, more: q.of - q.done }));
  return { stageId: stage.id, from: stage.relationship, to, checkId: c0.id, left };
}
/** The offer in one line (the founder's plan, word for word): "Family looks steady now. Move on to Love?" */
export const moveOfferLine = (o: Pick<MoveOffer, 'from' | 'to'>): string => `${nameOf(o.from)} ${isPlural(o.from) ? 'look' : 'looks'} steady now. Move on to ${nameOf(o.to)}?`;
const QUARTER_UNIT: Readonly<Record<QuarterKey, [string, string]>> = { see: ['pick', 'picks'], notice: ['day', 'days'], practise: ['morning', 'mornings'], live: ['task', 'tasks'] };
/** What is still open in the circle, so the person decides with it in view; null when the circle is full. "Still open in your circle: Notice it, 3 more days; Live it, 4 more tasks. You decide." */
export function moveLeftLine(o: Pick<MoveOffer, 'left'>, band: RelationshipKey): string | null {
  if (o.left.length === 0) return null;
  const parts = o.left.map((l) => `${quarterWords(l.key, band).name}, ${formatCount(l.more)} more ${QUARTER_UNIT[l.key][l.more === 1 ? 0 : 1]}`);
  return `Still open in your circle: ${parts.join('; ')}. You decide.`;
}
export const MOVE_YES = 'Yes, move me on';
export const MOVE_STAY = 'Stay here a while';
/** A lower reading than last time (the founder's plan, word for word). Never red, nothing taken back. */
export const LOWER_READING = 'Seeing more of the shadow is part of the work.';
/** The halfway note's title (the plan's "around day 15, a halfway note"); its body is `circleWords` of the stored best. */
export const BAND_HALF_TITLE = 'Halfway to your monthly check';
/**
 * The words once a person moved on (the lead's call), built from the new plan's states: the band left is your base (or, for Yourself, stays
 * alongside; for Love passed on upward, comes back round in the loop), and Yourself stays alongside unless the new band is Yourself. After
 * Faith it is the loop back to Love. `title` and `body` are the inbox note's; `chat` the session's line after the celebration.
 */
export function moveDoneLines(from: RelationshipKey, to: RelationshipKey): { title: string; body: string; chat: string } {
  const plan = planFromBand(to);
  const F = nameOf(from);
  const T = nameOf(to);
  const stays = plan.alongside && plan.alongside !== from ? 'Yourself stays alongside.' : '';
  if (bandIndex(to) < bandIndex(from) && to === LOVE) {
    return { title: `You’re back at ${T}`, body: [`The loop back to ${T} starts.`, stays].filter(Boolean).join(' '), chat: [`The loop back to ${T} opens now.`, stays].filter(Boolean).join(' ') };
  }
  const state = plan.states[from];
  const was =
    state === 'base'
      ? { body: `${F} ${isPlural(from) ? 'are' : 'is'} your base now.`, chat: `${F} ${isPlural(from) ? 'are' : 'is'} your base` }
      : state === 'alongside'
        ? { body: 'Yourself stays alongside.', chat: 'Yourself stays alongside' }
        : state === 'loop'
          ? { body: `${F} comes back round later, on the loop back.`, chat: `${F} comes back round later` }
          : { body: `${F} ${isPlural(from) ? 'come' : 'comes'} again later.`, chat: `${F} ${isPlural(from) ? 'come' : 'comes'} again later` };
  const opens = `${T} ${isPlural(to) ? 'open' : 'opens'} now.`;
  const also = stays && state !== 'alongside' ? stays : '';
  const chat = also ? `${opens} ${was.chat}, and Yourself stays alongside.` : `${opens} ${was.chat}.`;
  return { title: `You moved on to ${T}`, body: [was.body, also].filter(Boolean).join(' '), chat };
}

/**
 * How the person is moving inside their band, in one line (the founder's plan: "In Family’s band, turning, for two checks"): the newest
 * marked check of this stage gives the side, and the checks in a row on that side say for how long. With no marked check yet, only the band.
 */
export function movingLine(band: RelationshipKey, checks: readonly PathCheck[], stageId: string): string {
  const mine = checks.filter((c) => c.stageId === stageId && c.marker !== null);
  // Yourself reads as a person, not a place: "Working on Yourself, turning." (the lead's call).
  const head = band === SELF ? 'Working on Yourself' : `In ${possessive(band)} band`;
  const first = mine[0];
  if (!first || first.marker === null) return `${head}.`;
  const side = markerSide(first.marker);
  let run = 0;
  for (const c of mine) {
    if (c.marker === null || markerSide(c.marker) !== side) break;
    run++;
  }
  return run > 1 ? `${head}, ${MARKER_SIDE_WORDS[side]}, for ${countWord(run)} checks.` : `${head}, ${MARKER_SIDE_WORDS[side]}.`;
}
/** True when this stage's newest marked check reads lower than the one before it (`LOWER_READING` is said then). */
export function lowerReading(checks: readonly PathCheck[], stageId: string): boolean {
  const mine = checks.filter((c) => c.stageId === stageId && c.marker !== null);
  const [a, b] = mine;
  return Boolean(a && b && a.marker !== null && b.marker !== null && a.marker < b.marker);
}

// ---------------------------------------------------------------------------
// The same-bank comparison, two checks apart (the founder's plan: "In March you picked ‘…’ as most like you. Today, least.")
// ---------------------------------------------------------------------------

export interface Flip {
  /** The set line's key (`t.<bank>.<n>.<band>`); its words come from the Worker. */
  key: string;
  then: 'most' | 'least';
  now: 'most' | 'least';
  thenAt: string;
}
/**
 * The set lines a person picked one way then and the other way now, from two checks on the same bank of lines (every second check). At most
 * two, the stage band's own first, then by set. Checks on different banks show different lines, so they compare nothing.
 */
export function flipsBetween(now: { bank: BankKey; sets: readonly SetPick[] }, then: { bank: BankKey; sets: readonly SetPick[]; at: string }, band: RelationshipKey): Flip[] {
  if (now.bank !== then.bank) return [];
  const out: (Flip & { band: RelationshipKey; n: number })[] = [];
  for (const p of [...now.sets].sort((a, b) => a.n - b.n)) {
    const q = then.sets.find((x) => x.n === p.n);
    if (!q) continue;
    if (q.most === p.least) out.push({ key: setKey(now.bank, p.n, p.least), then: 'most', now: 'least', thenAt: then.at, band: p.least, n: p.n });
    if (q.least === p.most) out.push({ key: setKey(now.bank, p.n, p.most), then: 'least', now: 'most', thenAt: then.at, band: p.most, n: p.n });
  }
  const sorted = [...out.filter((f) => f.band === band), ...out.filter((f) => f.band !== band)];
  return sorted.slice(0, 2).map(({ key, then: t, now: n, thenAt }) => ({ key, then: t, now: n, thenAt }));
}
/**
 * A flip in words, the line's own words quoted without their full stop: "In March you picked ‘…’ as most like you. Today, least." `thenMonth`
 * is the month's name the screen worked out with the person's date settings; null for the same month: "Earlier this month you picked …".
 */
export function flipLine(f: Pick<Flip, 'then' | 'now'>, text: string, thenMonth: string | null): string {
  const quoted = text.trim().replace(/[.!?]+$/, '');
  const when = thenMonth ? `In ${thenMonth}` : 'Earlier this month';
  return `${when} you picked ‘${quoted}’ as ${f.then} like you. Today, ${f.now}.`;
}
/** The monthly check's opener (the founder's plan, word for word): "Last time: yellow." */
export const lastTimeLine = (band: RelationshipKey): string => `Last time: ${BAND_COLOUR[band]}.`;

// ---------------------------------------------------------------------------
// The routine's practice, by its label (the practice's words are the table's, so the routine keeps only the label)
// ---------------------------------------------------------------------------

/** The step the general morning gets for a band: "Family’s practice", "Friends’ practice"; Yourself's is "Your own practice" (the lead's call). */
export const practiceLabel = (band: RelationshipKey): string => (band === SELF ? 'Your own practice' : `${possessive(band)} practice`);
const LABEL_BAND: Readonly<Record<string, RelationshipKey>> = Object.assign(
  Object.create(null) as Record<string, RelationshipKey>,
  Object.fromEntries(Object.keys(RELATIONSHIP_BY_KEY).map((k) => [practiceLabel(k as RelationshipKey), k as RelationshipKey])),
);
/** The band whose practice label a step is, else null. */
export function practiceBandOf(step: string): RelationshipKey | null {
  return typeof step === 'string' && Object.hasOwn(LABEL_BAND, step) ? LABEL_BAND[step]! : null;
}
/** The practice step's minutes (session.ts' routineFor uses the same; a test holds them equal). */
export const PRACTICE_MINUTES = 5;
/** The routine's own numbers this leaf may not import from the barrel (session.ts; a test holds them equal). */
const BREATHING_STEP = 'Three breathing rounds';
const STEPS_MAX = 10;
/**
 * A stored routine's general morning with the band's practice (moving on, a monthly switch): an older band's label is replaced where it
 * stands (the person may have moved it); with none, the label goes right after the breathing step (else last); `band` null takes it out.
 * Every other step, its minutes and every other block stay as they are. A full morning (ROUTINE_STEPS_MAX steps) gets nothing new, so a
 * person's own step is never pushed out (the lead's call; Daily then shows no practice row).
 */
export function withBandPractice<B extends { key: string; steps: string[]; minutes?: number[] }>(blocks: readonly B[], band: RelationshipKey | null): B[] {
  return blocks.map((b) => {
    if (b.key !== 'morning') return b;
    const steps = [...b.steps];
    const mins = b.minutes ? steps.map((_, i) => b.minutes![i] ?? 0) : undefined;
    const label = band ? practiceLabel(band) : null;
    const at = steps.findIndex((s) => practiceBandOf(s) !== null);
    if (at >= 0) {
      if (label && steps[at] === label && steps.filter((s) => practiceBandOf(s) !== null).length === 1) return b;
      // Every practice label goes, then the one for this band takes the first one's place.
      const keep = steps.map((s, i) => ({ s, m: mins?.[i] ?? 0 })).filter((x) => practiceBandOf(x.s) === null);
      if (label) keep.splice(Math.min(at, keep.length), 0, { s: label, m: PRACTICE_MINUTES });
      return { ...b, steps: keep.map((x) => x.s), ...(mins ? { minutes: keep.map((x) => x.m) } : {}) };
    }
    if (!label || steps.length >= STEPS_MAX) return b;
    const breath = steps.indexOf(BREATHING_STEP);
    const put = breath >= 0 ? breath + 1 : steps.length;
    steps.splice(put, 0, label);
    mins?.splice(put, 0, PRACTICE_MINUTES);
    return { ...b, steps, ...(mins ? { minutes: mins } : {}) };
  });
}

// ---------------------------------------------------------------------------
// The Journal's morning and evening cards and Your questions (by key; the words are the Worker's)
// ---------------------------------------------------------------------------

/** The longest line a person may add under a card. */
export const REFLECTION_TEXT_MAX = 280;
/** The morning card shows before noon (answered or not), and until 5pm while not answered; the evening card from 5pm. */
export const MORNING_UNTIL = '12:00';
export const EVENING_FROM = '17:00';
const DAY_ZERO = '2026-01-01';
/** Whole days from 1 January 2026 (calendar arithmetic, no zone): the day's turn in every rotation here. 0 for anything that is no day. */
export const dayIndex = (day: string): number => {
  const n = dayGap(DAY_ZERO, day);
  return Number.isFinite(n) ? n : 0;
};
/** The founder's ten questions, shortened, that are offered: never one the bank marks `skip` (a test reads the bank). */
export const MORNING_QS = ['jq.m.1', 'jq.m.2', 'jq.m.4', 'jq.m.5'] as const;
export const NIGHT_QS = ['jq.n.1', 'jq.n.2', 'jq.n.3', 'jq.n.5'] as const;
export interface ReflectionKeys {
  morning: string;
  evening: string;
  /** Whom the evening card is about: the band, or Yourself on its turn. */
  eveningAbout: RelationshipKey;
  morningQ: string;
  eveningQ: string;
}
/**
 * The day's two prompts and their optional questions, by key (the lead's call: "lines change as your marker moves"). The morning turns
 * through the band's six lines a day at a time. The evening is about the band and Yourself, taking turns (Yourself on odd days, unless the band
 * is Yourself); the band's evening line is the one for its marker step, so a month compares like with like, and Yourself's turns through its
 * six. His questions turn a day at a time, four each.
 */
export function reflectionKeysFor(day: string, band: RelationshipKey, step: MarkerStep | null): ReflectionKeys {
  const i = dayIndex(day);
  const selfTurn = band !== SELF && mod(i, 2) === 1;
  return {
    morning: `jm.${band}.${1 + mod(i, 6)}`,
    evening: selfTurn ? `je.self.${1 + mod(Math.floor(i / 2), 6)}` : `je.${band}.${(step ?? 0) + 1}`,
    eveningAbout: selfTurn ? SELF : band,
    morningQ: MORNING_QS[mod(i, 4)]!,
    eveningQ: NIGHT_QS[mod(i, 4)]!,
  };
}
/** Which card shows at a time of day (the device's clock, HH:MM): the morning card before noon, then only while not answered; the evening from 5pm. */
export function reflectionShows(hhmm: string, done: { morning: boolean; evening: boolean }): { morning: boolean; evening: boolean } {
  const t = /^\d{2}:\d{2}$/.test(hhmm) ? hhmm : '00:00';
  if (t < MORNING_UNTIL) return { morning: true, evening: false };
  if (t < EVENING_FROM) return { morning: !done.morning, evening: false };
  return { morning: false, evening: true };
}
export interface ReflectionMonthRow {
  day: string;
  evening_key: string | null;
  evening_choice: number | null;
}
/**
 * The evening line's month (the founder's plan: "<the shadow choice>: 9 evenings in week 1, 3 in week 4"): the shadow choice of one evening
 * line counted in each week of the 28 days ending today, week 1 the oldest. Null until the stage is three weeks old and the line was answered
 * three times in those 28 days. The screen words it with the choice's own words from the Worker.
 */
export function monthLine(rows: readonly ReflectionMonthRow[], key: string, today: string, stageDays: number): { weeks: [number, number, number, number] } | null {
  if (!(stageDays >= 21) || !DAY_RE.test(today)) return null;
  const start = dayShift(today, -27);
  const mine = rows.filter((r) => r.evening_key === key && typeof r.evening_choice === 'number' && DAY_RE.test(r.day) && r.day >= start && r.day <= today);
  if (mine.length < 3) return null;
  const weeks: [number, number, number, number] = [0, 0, 0, 0];
  for (const r of mine) {
    if (r.evening_choice !== 1) continue;
    const w = Math.min(3, Math.max(0, Math.floor(dayGap(start, r.day) / 7))) as 0 | 1 | 2 | 3;
    weeks[w] += 1;
  }
  return { weeks };
}
/** The evening prompt's own question for its shadow choice, as a key the Worker reads (`je.<band>.<n>.f`). */
export const followKey = (eveningKey: string): string => `${eveningKey}.f`;
/** The title a journal entry starts with when written from Your questions (the lead's call); the question is kept by key, never in the words. */
export const JOURNAL_QUESTION_TITLE = 'A question to sit with';
const CARRY_KEY = /^in\.([a-z_]+)\.([12])$/;
/** A carried line's journal question key: `in.<band>.<n>` to `ji.<band>.<n>`, else null. */
const carryQuestion = (carry: string): string | null => {
  const m = CARRY_KEY.exec(typeof carry === 'string' ? carry : '');
  return m && isBandKey(m[1]) ? `ji.${m[1]}.${m[2]}` : null;
};
/**
 * The app's own questions for a line the person carries in their own words (the founder's Addendum A1): never the table's words, so they live
 * here. `{own}` is the person's line, quoted. Two of them a line, turning week by week.
 */
export const OWN_QUESTION_TEMPLATES = [
  'When did ‘{own}’ show up today?',
  'What would you do today if ‘{own}’ weren’t true?',
  'What helped, even a little, the last time ‘{own}’ came up?',
] as const;
const OWN_KEY = /^own\.([0-2])\.([0-2])$/;
/** A question's key for a line of the person's own: `own.<line>.<template>`. */
export const ownQuestionKey = (line: number, template: number): string => `own.${line}.${template}`;
/** The words of an own line's question from its key and the person's own lines, or null for any other key or a line not there. */
export function ownQuestionText(key: string, own: readonly string[]): string | null {
  const m = OWN_KEY.exec(typeof key === 'string' ? key : '');
  if (!m) return null;
  const line = own[Number(m[1])];
  const tpl = OWN_QUESTION_TEMPLATES[Number(m[2])];
  if (typeof line !== 'string' || !line.trim() || !tpl) return null;
  return tpl.replace('{own}', line.trim().replace(/[.!?]+$/, ''));
}
/** True for an own line's question key. */
export const isOwnQuestionKey = (key: string): boolean => OWN_KEY.test(typeof key === 'string' ? key : '');
/** The fewest and most questions in Your questions. */
export const QUESTIONS_MIN = 5;
export const QUESTIONS_MAX = 7;
/**
 * Your questions on the Journal (the founder's ask 4c: "probable questions list generated for journals"), five to seven keys, by rules, no
 * repeats: each carried line's question (up to three); one question for each line the person carries in their own words; the follow of the
 * band's evening line for their marker step; the shadow step's follow too when they picked two or more of the band's lines as most like them
 * and are not on the shadow side (`mostBand`, the lead's call); Yourself's evening follow for the week when they picked a Yourself line as most
 * like them; then three of his questions from where the week puts them; then each own line's second question; then more of his until five.
 * Cut to seven.
 */
export function questionKeysFor(input: { band: RelationshipKey; step: MarkerStep | null; carry: readonly string[]; mostSelf: boolean; mostBand: number; today: string; own?: readonly string[] }): string[] {
  const week = Math.floor(dayIndex(input.today) / 7);
  const out: string[] = [];
  const add = (k: string | null) => {
    if (k && !out.includes(k)) out.push(k);
  };
  for (const c of input.carry.slice(0, 3)) add(carryQuestion(c));
  const own = (input.own ?? []).slice(0, 3).filter((l) => typeof l === 'string' && l.trim() !== '');
  own.forEach((_, i) => add(ownQuestionKey(i, mod(week + i, OWN_QUESTION_TEMPLATES.length))));
  const step = input.step ?? 0;
  add(followKey(`je.${input.band}.${step + 1}`));
  if (input.mostBand >= 2 && step !== 0) add(followKey(`je.${input.band}.1`));
  if (input.band !== SELF && input.mostSelf) add(followKey(`je.self.${1 + mod(week, 6)}`));
  const his = [...MORNING_QS, ...NIGHT_QS];
  const start = mod(week, his.length);
  const ordered = [...his.slice(start), ...his.slice(0, start)];
  ordered.slice(0, 3).forEach(add);
  own.forEach((_, i) => add(ownQuestionKey(i, mod(week + i + 1, OWN_QUESTION_TEMPLATES.length))));
  for (const k of ordered.slice(3)) {
    if (out.length >= QUESTIONS_MIN) break;
    add(k);
  }
  return out.slice(0, QUESTIONS_MAX);
}

// ---------------------------------------------------------------------------
// Home's one line, a pillar page's state line, the brief
// ---------------------------------------------------------------------------

export type ReflectionWaiting = 'morning' | 'evening' | null;
/**
 * Home's one line for a person with a band (the founder's plan, word for word in its first form): "Family: tonight’s reflection is waiting.
 * Your circle is half full." While no card waits: "Family: your circle is half full." The screen works out `waiting` from its own clock.
 */
export function bandHomeLine(band: RelationshipKey, waiting: ReflectionWaiting, circle: Pick<CircleView, 'share'> | null): string {
  const name = nameOf(band);
  const circleLine = circle ? circleWords(circle.share) : null;
  if (waiting) {
    const card = waiting === 'evening' ? 'tonight’s reflection is waiting.' : 'this morning’s reflection is waiting.';
    return circleLine ? `${name}: ${card} ${circleLine}` : `${name}: ${card}`;
  }
  if (circleLine) return `${name}: ${circleLine[0]!.toLowerCase()}${circleLine.slice(1)}`;
  return `${name}: you’re working on it now.`;
}
/**
 * A relationship's state in a band plan in one line, for its pillar page (the founder's plan: "Working on now, Turning", "Your base", "Next,
 * after Family"): the band with its marker's name when the Worker sent one; Yourself alongside the band; the next one after the band; later;
 * your base; Love as the loop back after Faith.
 */
export function bandStateLine(plan: BandPlan, rel: RelationshipKey, markerName: string | null): string {
  const band = nameOf(plan.band);
  switch (plan.states[rel]) {
    case 'now':
      return markerName ? `${BAND_STATE_WORDS.now}, ${markerName}` : BAND_STATE_WORDS.now;
    case 'alongside':
      return `${BAND_STATE_WORDS.alongside} ${band}`;
    case 'next':
      return `${BAND_STATE_WORDS.next}, after ${band}`;
    case 'later':
      return BAND_STATE_WORDS.later;
    case 'base':
      return BAND_STATE_WORDS.base;
    case 'loop':
      return `${BAND_STATE_WORDS.loop}, after ${band}`;
    default:
      return '';
  }
}
/** The daily brief's band part (GET /home/brief): the band, the circle from its kept best, and which cards were answered today (null while Journal is off). */
export interface BriefBand {
  band: RelationshipKey;
  circle: CircleView | null;
  reflected: { morning: boolean; evening: boolean } | null;
}

// ---------------------------------------------------------------------------
// Reviews' "Your path this month"
// ---------------------------------------------------------------------------

export interface ReviewPathMove {
  /** The instant it happened (the screen words it with lib/date.ts). */
  at: string;
  /** `marker`: the side moved inside one band; `moved`: moved on to the next band; `switched`: a new band from the finder or the person's pick. */
  kind: 'marker' | 'moved' | 'switched';
  band: RelationshipKey;
  to?: RelationshipKey;
  from?: MarkerSide | null;
  toSide?: MarkerSide | null;
}
export interface ReviewPathPart {
  /** The band and side at the period's start (null when no band yet) and at its end. Sides only, never a step's name. */
  start: { band: RelationshipKey; side: MarkerSide | null } | null;
  end: { band: RelationshipKey; side: MarkerSide | null } | null;
  /** Newest first. */
  moves: ReviewPathMove[];
  /** Band checks confirmed inside the period. */
  checks: number;
  /** A check of the earlier way fell inside the period too. */
  earlier: boolean;
}
type PathStage = { id?: string; relationship: RelationshipKey; how: StageHow; startedAt: string; endedAt: string | null; marker?: MarkerStep | null };
/**
 * The band inside one review's period (a month or longer), from the person's band checks and stages: the band and side at its start and its
 * end, every move inside it (a side moved, a move on, a new band), how many checks it held, and whether a check of the earlier way fell in it.
 * Kept in the review's snapshot, so a saved review never changes. Null when no band check or stage touches the period. `dayOf` turns an
 * instant into the person's own day; `opts.earlier` the days of their checks made the earlier way.
 */
export function reviewPathFor(
  checks: readonly PathCheck[],
  stages: readonly PathStage[],
  period: { start: string; end: string },
  dayOf: (at: string) => string,
  opts: { current?: boolean; earlier?: readonly string[] } = {},
): ReviewPathPart | null {
  const span = stages
    .filter((s) => isBandKey(s.relationship))
    .map((s) => ({ s, from: dayOf(s.startedAt), to: s.endedAt ? dayOf(s.endedAt) : null }))
    .sort((a, b) => a.s.startedAt.localeCompare(b.s.startedAt));
  const marked = checks.filter((c) => c.confirmed !== null).sort((a, b) => a.at.localeCompare(b.at));
  const inside = (d: string) => d >= period.start && d <= period.end;
  const touches = span.some((x) => x.from <= period.end && (x.to === null || x.to >= period.start)) || marked.some((c) => inside(c.day));
  if (!touches) return null;
  /** The checks of a stage: by its id when both carry one, else by its band inside its days. */
  const ofStage = (x: (typeof span)[number]) =>
    marked.filter((c) => (x.s.id && c.stageId ? c.stageId === x.s.id : c.confirmed === x.s.relationship && c.day >= x.from && (x.to === null || c.day <= x.to)));
  const sideAt = (x: (typeof span)[number], day: string): MarkerSide | null => {
    const last = [...ofStage(x)].reverse().find((c) => c.day <= day && c.marker !== null);
    if (last?.marker !== undefined && last.marker !== null) return markerSide(last.marker);
    return x.s.marker !== undefined && x.s.marker !== null && x.from <= day ? markerSide(x.s.marker) : null;
  };
  const atStart = [...span].reverse().find((x) => x.from < period.start && (x.to === null || x.to >= period.start));
  const atEnd = [...span].reverse().find((x) => x.from <= period.end && (x.to === null || x.to > period.end));
  const moves: ReviewPathMove[] = [];
  span.forEach((x, i) => {
    if (!inside(x.from) || i === 0) return;
    const prev = span[i - 1]!;
    if (x.s.how === 'moved') moves.push({ at: x.s.startedAt, kind: 'moved', band: prev.s.relationship, to: x.s.relationship });
    else if (prev.s.relationship !== x.s.relationship) moves.push({ at: x.s.startedAt, kind: 'switched', band: prev.s.relationship, to: x.s.relationship });
  });
  for (const x of span) {
    const mine = ofStage(x).filter((c) => c.marker !== null);
    for (let i = 1; i < mine.length; i++) {
      const a = mine[i - 1]!;
      const b = mine[i]!;
      if (!inside(b.day) || a.marker === b.marker) continue;
      moves.push({ at: b.at, kind: 'marker', band: x.s.relationship, from: markerSide(a.marker!), toSide: markerSide(b.marker!) });
    }
  }
  moves.sort((a, b) => b.at.localeCompare(a.at));
  return {
    start: atStart ? { band: atStart.s.relationship, side: sideAt(atStart, dayShift(period.start, -1)) } : null,
    end: atEnd ? { band: atEnd.s.relationship, side: sideAt(atEnd, period.end) } : null,
    moves,
    checks: marked.filter((c) => inside(c.day)).length,
    earlier: (opts.earlier ?? []).some((d) => typeof d === 'string' && inside(d)),
  };
}
/** A move in words, for Your plan's history and Reviews' path: "Family: from the shadow side to turning.", "Moved on from Family to Love.", "Changed from Family to Friends." */
export function pathMoveWords(m: Pick<ReviewPathMove, 'kind' | 'band' | 'to' | 'from' | 'toSide'>): string {
  if (m.kind === 'moved' && m.to) return m.to === LOVE && bandIndex(m.band) > bandIndex(LOVE) ? `Moved on from ${nameOf(m.band)} to the loop back to Love.` : `Moved on from ${nameOf(m.band)} to ${nameOf(m.to)}.`;
  if (m.kind === 'switched' && m.to) return `Changed from ${nameOf(m.band)} to ${nameOf(m.to)}.`;
  if (m.kind === 'marker' && m.from && m.toSide) return `${nameOf(m.band)}: from ${MARKER_SIDE_NAMES[m.from]} to ${MARKER_SIDE_NAMES[m.toSide]}.`;
  return `${nameOf(m.band)}.`;
}
/** A band and side in words: "Family, turning", "Love, on the light side"; the band alone with no side yet. */
export const bandSideWords = (p: { band: RelationshipKey; side: MarkerSide | null }): string => (p.side ? `${nameOf(p.band)}, ${MARKER_SIDE_WORDS[p.side]}` : nameOf(p.band));
