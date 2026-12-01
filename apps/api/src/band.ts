import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { bandPickKeys, isBandKey, isCarryKey, mostKeys, RULE2_CLOSE, type BandBrief, type BandCheckView, type BandHow, type BandStageView, type BandWordItem, type BankKey, type MarkerStep, type SetPick, type StageHow, type WordPicks } from '@kreators/shared/band';
import { BAND_WORD_BY_KEY } from './bandWords';
import type { UserRow } from './env';

/**
 * The band finder's helpers (2026-12-01, round 12; the founder: "one band for the whole person"). The person's routes are routes/band.ts and
 * Admin's are routes/adminBand.ts; the rules (keys, scoring, the plan a band gives) are @kreators/shared/band, and the words are bandWords.ts,
 * which only these Worker files read. Nothing here holds a word of the founder's table: it hands a key's words to a route that asked for them.
 */

/**
 * Whether the whole flow is built (workflow C sets it true once the monthly band check and moving on are in). Admin's switch "Open the band
 * finder to everyone" stays refused while it is false (`bandOpenWhy` reads it), so nothing reaches everyone with only half of it.
 */
export const BAND_FLOW_READY = false;

/** A band check as stored (migration 0227). */
export interface BandCheckRow {
  id: string;
  user_id: string;
  ref: string;
  kind: 'onboard' | 'monthly';
  bank: string;
  words_hash: string;
  picks_json: string;
  scores_json: string;
  ranking_json: string;
  margin: number;
  clear: number;
  heavy: number | null;
  finding: string;
  alternative: string | null;
  confirmed: string | null;
  how: string | null;
  marker: number | null;
  stage_id: string | null;
  created_at: string;
  confirmed_at: string | null;
  marked_at: string | null;
  /** Migration 0234 (round 12 C): the rule it was scored by, rule 2's answers by key, the carried keys and the person's own lines. */
  rule?: number | null;
  answers_json?: string | null;
  carry_json?: string | null;
  carry_own_json?: string | null;
}

/** Rule 2's answers as kept (`answers_json`): every one a band key, a number or a flag, never a word. */
export interface StoredAnswers {
  pairs: { n: number; a: string; b: string; pick: string }[];
  scale: { band: string; v: number }[];
  days: string;
  stuck: string;
  own: string | null;
  agreeWith: 'both' | 'days' | 'stuck' | null;
  fromOwn: boolean;
  ownNamed: string | null;
  /** The finding from the picks alone (the direct answers weighing nothing), for the pilot's second rate. */
  picksOnly: string | null;
}

/** A band stage as stored (migration 0228). */
export interface BandStageRow {
  id: string;
  user_id: string;
  relationship: string;
  how: string;
  check_id: string | null;
  marker: number | null;
  circle_json: string | null;
  started_at: string;
  ended_at: string | null;
  ended_how: string | null;
}

const parsed = <T,>(s: string | null | undefined, fb: T): T => {
  try {
    return s ? (JSON.parse(s) as T) : fb;
  } catch {
    return fb;
  }
};
/** A stored band key read back, or null for anything else (a row only ever holds what the routes wrote; this keeps a bad one from leaking). */
export const bandOf = (v: unknown): RelationshipKey | null => (isBandKey(v) ? v : null);
const stepOf = (v: unknown): MarkerStep | null => (v === 0 || v === 1 || v === 2 ? v : null);
const howOf = (v: unknown): BandHow | null => (v === 'yes' || v === 'alternative' || v === 'picked' ? v : null);
const stageHowOf = (v: unknown): StageHow => (v === 'picked' || v === 'moved' ? v : 'finder');
/** A band's name for a sentence ("You said yes to Family on this check."). */
export const bandName = (k: RelationshipKey): string => RELATIONSHIP_BY_KEY[k].name;

/** The picks as kept (`{ sets, words, situation }` by band key), read kindly: anything malformed reads as no picks. */
function picksOf(row: Pick<BandCheckRow, 'picks_json'>): { sets: SetPick[]; words: WordPicks } | null {
  const p = parsed<Record<string, unknown> | null>(row.picks_json, null);
  if (!p || !Array.isArray(p.sets) || !p.words || typeof p.words !== 'object') return null;
  const w = p.words as Record<string, unknown>;
  if (!Array.isArray(w.most) || !Array.isArray(w.least)) return null;
  return { sets: p.sets as SetPick[], words: w as unknown as WordPicks };
}

/** Rule 2's answers read back kindly: null for a rule-1 row or anything malformed. */
export function answersOf(row: Pick<BandCheckRow, 'answers_json'>): StoredAnswers | null {
  const a = parsed<Partial<StoredAnswers> | null>(row.answers_json ?? null, null);
  if (!a || typeof a !== 'object' || !Array.isArray(a.pairs) || !Array.isArray(a.scale)) return null;
  const agree = a.agreeWith === 'both' || a.agreeWith === 'days' || a.agreeWith === 'stuck' ? a.agreeWith : null;
  return { pairs: a.pairs, scale: a.scale, days: String(a.days ?? ''), stuck: String(a.stuck ?? ''), own: a.own ?? null, agreeWith: agree, fromOwn: a.fromOwn === true, ownNamed: a.ownNamed ?? null, picksOnly: a.picksOnly ?? null };
}
/** A kept list of strings (the carried keys, the own lines), or null when none was kept. */
const listOf = (s: string | null | undefined): string[] | null => {
  const v = parsed<unknown>(s ?? null, null);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : null;
};

/**
 * A check as the screens read it: never a word of the table, only band keys and the keys of the lines the person picked as most like them for
 * the band found (`mostKeys`), which the reveal asks the words route for, and, for its owner, their own carried lines (their words).
 * `closeBehind` is worked out again from the kept scores by the shared rule (within one point on rule 1, within two on rule 2).
 */
export function bandCheckView(row: BandCheckRow): BandCheckView {
  const finding = bandOf(row.finding) ?? 'servant_leader';
  const alternative = bandOf(row.alternative);
  const scores = parsed<Record<string, number>>(row.scores_json, {});
  const score = (k: RelationshipKey) => (typeof scores[k] === 'number' ? scores[k] : 0);
  const bank: BankKey = row.bank === 'b' ? 'b' : 'a';
  const picks = picksOf(row);
  const rule: 1 | 2 = row.rule === 2 ? 2 : 1;
  const ans = rule === 2 ? answersOf(row) : null;
  return {
    id: row.id,
    kind: row.kind === 'monthly' ? 'monthly' : 'onboard',
    bank,
    createdAt: row.created_at,
    finding,
    alternative,
    clear: row.clear === 1,
    closeBehind: alternative !== null && Math.abs(score(finding) - score(alternative)) <= (rule === 2 ? RULE2_CLOSE : 1),
    heavy: row.heavy === 1,
    mostKeys: picks ? mostKeys(picks, bank, finding) : [],
    confirmed: bandOf(row.confirmed),
    how: howOf(row.how),
    marker: stepOf(row.marker),
    stageId: row.stage_id,
    rule,
    days: bandOf(ans?.days),
    stuck: bandOf(ans?.stuck),
    own: bandOf(ans?.own),
    agreeWith: ans?.agreeWith ?? null,
    fromOwn: ans?.fromOwn ?? false,
    ownNamed: bandOf(ans?.ownNamed),
    carry: rule === 2 ? (listOf(row.carry_json) ?? []).filter(isCarryKey) : null,
    carryOwn: rule === 2 ? (listOf(row.carry_own_json) ?? []) : null,
  };
}

/** A stage as the screens read it. */
export function stageView(row: Pick<BandStageRow, 'id' | 'relationship' | 'how' | 'marker' | 'check_id' | 'started_at'>): BandStageView {
  return { id: row.id, relationship: bandOf(row.relationship) ?? 'servant_leader', how: stageHowOf(row.how), marker: stepOf(row.marker), checkId: row.check_id, startedAt: row.started_at };
}

interface GateRow {
  open: number | null;
  pilot: string | null;
  agreed_at: string | null;
  stage_id: string | null;
  relationship: string | null;
  how: string | null;
  check_id: string | null;
  marker: number | null;
  started_at: string | null;
}

/**
 * Who the band finder lets in, the open stage and the pilot state, with whether the switch is open, in one statement (the settings row, the
 * person's pilot row and their open stage, each by its key). A super admin, someone on the pilot (asked or said yes) or everyone once the
 * switch is open; never staff unless on the pilot. Any error (the migration not yet applied) reads as nobody let in, so GET /me never breaks.
 */
export async function bandGate(db: D1Database, user: Pick<UserRow, 'id' | 'role'>): Promise<{ brief: BandBrief; open: boolean }> {
  try {
    const r = await db
      .prepare(
        `SELECT (SELECT open FROM band_settings WHERE id = 1) AS open, p.user_id AS pilot, p.agreed_at,
           s.id AS stage_id, s.relationship, s.how, s.check_id, s.marker, s.started_at
         FROM (SELECT 1) AS one
         LEFT JOIN band_pilot p ON p.user_id = ?1
         LEFT JOIN band_stages s ON s.user_id = ?1 AND s.ended_at IS NULL`,
      )
      .bind(user.id)
      .first<GateRow>();
    const open = r?.open === 1;
    const pilot = r?.pilot ? (r.agreed_at ? 'yes' : 'ask') : null;
    const stage =
      r?.stage_id && r.relationship && r.how && r.started_at
        ? stageView({ id: r.stage_id, relationship: r.relationship, how: r.how, marker: r.marker, check_id: r.check_id, started_at: r.started_at })
        : null;
    return { brief: { may: user.role === 'admin' || open || pilot !== null, stage, pilot }, open };
  } catch {
    return { brief: { may: false, stage: null, pilot: null }, open: false };
  }
}

/** The band brief GET /me carries (`user.band`): the gate, the open stage and the pilot state. */
export async function bandBrief(db: D1Database, user: Pick<UserRow, 'id' | 'role'>): Promise<BandBrief> {
  return (await bandGate(db, user)).brief;
}

const hashes = new Map<BankKey, Promise<string>>();
/**
 * The hash of a bank's pick lines (SHA-256 hex of `[key, text, choices]` for each of its 45 keys), kept per isolate. A check keeps the hash it
 * was served (`band_checks.words_hash`), so Admin's pilot counts a finding only when it was made on the lines as they read now.
 */
export function bankHash(bank: BankKey): Promise<string> {
  const kept = hashes.get(bank);
  if (kept) return kept;
  const made = (async () => {
    const rows = bandPickKeys(bank).map((k) => {
      const w = BAND_WORD_BY_KEY[k];
      return [k, w?.text ?? null, w?.choices ?? null];
    });
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(rows)));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  })();
  hashes.set(bank, made);
  return made;
}

/**
 * The words of the keys a step needs, and only what the screen draws: the text, a prompt's choices and Family's safety mark. Never the column
 * a line came from, a left-out question or its reason, nor an evening card's follow-up (workflow C asks for those through its own routes). A
 * key the bank does not hold is left out.
 */
export function bandWordsFor(keys: readonly string[]): Record<string, BandWordItem> {
  const out: Record<string, BandWordItem> = {};
  for (const k of keys) {
    const w = BAND_WORD_BY_KEY[k];
    if (!w || w.skip) continue;
    out[k] = { text: w.text, ...(w.choices ? { choices: w.choices } : {}), ...(w.safety ? { safety: w.safety } : {}) };
  }
  return out;
}
