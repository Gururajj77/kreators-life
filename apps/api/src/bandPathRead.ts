import { DEFAULT_ZONE, parseAway, type RelationshipKey, type RoutineBlock } from '@kreators/shared';
import { isBandKey, mostKeys, type BankKey, type MarkerStep, type SetPick, type WordPicks } from '@kreators/shared/band';
import { checkIsDue, nextCheckFrom } from '@kreators/shared/lifePlan';
import { circleFrom, moveOffer, parseCircle, practiceLabel, type CircleCounts, type CircleView, type MoveOffer, type PathCheck } from '@kreators/shared/bandPath';
import { bandOf, type BandCheckRow, type BandStageRow } from './band';
import { resolveAccess } from './access';
import { dayInZone } from './db';
import type { UserRow } from './env';

/**
 * One read of a person's band path (2026-12-01, round 12, workflow C; plan-final section 6), for GET /band/path and moving on
 * (routes/bandPath.ts). Owner only in every statement. Never a word of the founder's table: the route turns keys into words.
 *
 * Two read trips: first the open stage (band_stages_open; its first day in the person's zone is worked out here, which SQLite cannot do),
 * then one turn of reads that batchedReads sends as one trip: the newest twelve band checks of any state (band_checks_user), one statement of
 * the circle's live counts, one of the pillars built, the checks of the earlier way, the newest set-aside list and the contract's monthly
 * review, the next open task in the band and in Yourself, and the newest routine. Then the circle's best so far (`circleFrom`): when a read
 * finds it higher, one guarded write keeps it (a race leaves the next read to write), so the circle never goes down.
 */

/** A band check as read here: B's row and the columns workflow C added (0234, c-finder's). */
export type PathCheckRow = BandCheckRow & { rule?: number | null; answers_json?: string | null; carry_json?: string | null; carry_own_json?: string | null };
/** The open stage as read here: B's row and its path's columns (0235). */
export type PathStageRow = BandStageRow & { see_key: string | null; see_at: string | null; offer_check: string | null };

interface TaskRow {
  id: string;
  title: string;
  do_date: string | null;
  due_date: string | null;
}
interface FactsRow {
  built_band: number;
  built_self: number;
  earlier_n: number;
  earlier_first: string | null;
  earlier_last: string | null;
  away_json: string | null;
  last_at: string | null;
  checks_n: number;
  next_monthly: string | null;
}
interface CountsRow {
  notice: number | null;
  practise: number | null;
  live: number | null;
}
/** What moving on reads beside the path (`opts.move`), for the onboard row it writes: as B's confirm reads them. */
export interface MoveRows {
  onboard: { fears_json: string; real_day_json: string } | null;
  newest: { insecurities_json: string; away_json: string | null } | null;
  areas: { areas_json: string | null } | null;
}

export interface PathRead {
  stage: PathStageRow;
  band: RelationshipKey;
  /** The stage's first day in the person's zone (YYYY-MM-DD). */
  startedDay: string;
  /** The newest twelve band checks of any state, newest first. */
  rows: PathCheckRow[];
  /** The same checks as the shared path rules read them. */
  checks: PathCheck[];
  /** The newest check's set-aside list (any kind of check). */
  away: RelationshipKey[];
  circle: CircleView;
  next: { band: TaskRow | null; self: TaskRow | null };
  built: { band: boolean; self: boolean };
  earlier: { count: number; first: string | null; last: string | null };
  routine: { id: string; general_json: string } | null;
  due: { dueOn: string | null; due: boolean };
  offer: MoveOffer | null;
  move: MoveRows | null;
}

const json = <T,>(s: string | null | undefined, fb: T): T => {
  try {
    return s ? (JSON.parse(s) as T) : fb;
  } catch {
    return fb;
  }
};
const stepOf = (v: unknown): MarkerStep | null => (v === 0 || v === 1 || v === 2 ? v : null);

/** The open stage, by the one-open-stage index. */
export const OPEN_STAGE = 'SELECT * FROM band_stages WHERE user_id = ? AND ended_at IS NULL';
/** The newest check of any state, as moving on and `moveOffer` read it (newest first by created_at, then rowid). */
export const NEWEST_CHECK_ID = 'SELECT id FROM band_checks WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1';

/**
 * The next open task in one relationship: the open-task predicate Daily reads (an active task, not hidden on the day), through the partial
 * index of open tasks (idx_nodes_user_open_day: kind = 'task' AND status = 'active'), so no done task is visited. A dated task first, by its
 * day, then the undated ones (Not scheduled yet), oldest first.
 */
const NEXT_TASK = `SELECT id, title, do_date, due_date FROM nodes INDEXED BY idx_nodes_user_open_day
  WHERE user_id = ?1 AND kind = 'task' AND status = 'active' AND relationship = ?2 AND (hidden_until IS NULL OR hidden_until < ?3)
  ORDER BY COALESCE(do_date, due_date) IS NULL, COALESCE(do_date, due_date), created_at LIMIT 1`;

/**
 * A stored check as the shared path rules read it: its day in the person's zone, what was confirmed and the marker. A malformed band reads
 * as none, so it never counts toward moving on.
 */
export function pathCheckOf(r: PathCheckRow, zone: string): PathCheck {
  return {
    id: r.id,
    at: r.created_at,
    day: dayInZone(zone, new Date(r.created_at)),
    kind: r.kind === 'monthly' ? 'monthly' : 'onboard',
    confirmed: bandOf(r.confirmed),
    marker: stepOf(r.marker),
    stageId: r.stage_id,
  };
}

/** The picks as kept, read kindly (`{ sets, words }`): anything malformed reads as none. */
export function picksOf(r: Pick<PathCheckRow, 'picks_json'>): { sets: SetPick[]; words: WordPicks } | null {
  const p = json<Record<string, unknown> | null>(r.picks_json, null);
  if (!p || !Array.isArray(p.sets) || !p.words || typeof p.words !== 'object') return null;
  const w = p.words as Record<string, unknown>;
  if (!Array.isArray(w.most) || !Array.isArray(w.least)) return null;
  return { sets: p.sets as SetPick[], words: w as unknown as WordPicks };
}
/** The keys of the lines a check's picks hold as most like the person for a band (B's `mostKeys`), or none. */
export function mostOf(r: PathCheckRow, band: RelationshipKey): string[] {
  const picks = picksOf(r);
  const bank: BankKey = r.bank === 'b' ? 'b' : 'a';
  return picks ? mostKeys(picks, bank, band) : [];
}
/** The carried lines' keys a check kept (`carry_json`, 0234), or none; never a key that is not a carry key. */
export function carryOf(r: PathCheckRow): string[] {
  const v = json<unknown>(r.carry_json ?? null, []);
  return Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && /^in\.[a-z_]+\.[12]$/.test(k)) : [];
}
/** The person's own carried lines (Addendum A1: their words, owner only), or none. */
export function carryOwnOf(r: PathCheckRow): string[] {
  const v = json<unknown>(r.carry_own_json ?? null, []);
  return Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim()) : [];
}

/** The general morning's steps of a stored routine, or none. */
export function morningSteps(generalJson: string | null | undefined): string[] {
  const blocks = json<RoutineBlock[]>(generalJson ?? null, []);
  return Array.isArray(blocks) ? (blocks.find((b) => b && b.key === 'morning')?.steps ?? []).filter((s): s is string => typeof s === 'string') : [];
}

/**
 * The path, or null without an open stage. Whether Journal is on for the person is read beside the stage (Notice it counts Journal's cards,
 * so its quarter is left out while Journal is off; the gate's own `on`, as Home's brief reads it). `move`: also read the rows moving on writes
 * from (B's confirm reads the same three).
 */
export async function readPath(db: D1Database, user: UserRow, opts: { today: string; orgIds?: string[]; move?: boolean }): Promise<PathRead | null> {
  const userId = user.id;
  const zone = user.timezone || DEFAULT_ZONE;
  // The /band paths have no module line (core), so the module gate read no access for this request: read it here, in the first trip.
  const [stage, gate] = await Promise.all([db.prepare(OPEN_STAGE).bind(userId).first<PathStageRow>(), resolveAccess(db, user, opts.orgIds)]);
  const band = stage ? bandOf(stage.relationship) : null;
  if (!stage || !band) return null;
  const journalOn = gate.access.journal?.on === true;
  const startedDay = dayInZone(zone, new Date(stage.started_at));
  const counts = [
    journalOn
      ? '(SELECT COUNT(*) FROM (SELECT 1 FROM reflection_days WHERE user_id = ?1 AND day >= ?2 AND (morning_key IS NOT NULL OR evening_key IS NOT NULL) LIMIT 7)) AS notice'
      : 'NULL AS notice',
    // routine_days' primary key (user_id, day) serves the range.
    '(SELECT COUNT(*) FROM (SELECT 1 FROM routine_days WHERE user_id = ?1 AND day >= ?2 AND done = 1 LIMIT 10)) AS practise',
    // Tasks ticked in the band's relationship since the stage began, through idx_nodes_user_done (user_id, kind, status, completed_at).
    "(SELECT COUNT(*) FROM (SELECT 1 FROM nodes INDEXED BY idx_nodes_user_done WHERE user_id = ?1 AND kind = 'task' AND status = 'done' AND completed_at >= ?3 AND relationship = ?4 LIMIT 10)) AS live",
  ];
  const [checks, live, facts, nextBand, nextSelf, routine, onboard, newest, areas] = await Promise.all([
    db.prepare('SELECT * FROM band_checks WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 12').bind(userId).all<PathCheckRow>(),
    db.prepare(`SELECT ${counts.join(', ')}`).bind(userId, startedDay, stage.started_at, band).first<CountsRow>(),
    // Each through the person's own index: nodes by idx_nodes_user_kind, assessments by assessments_user, contracts by contracts_user.
    db
      .prepare(
        `SELECT
          EXISTS (SELECT 1 FROM nodes WHERE user_id = ?1 AND kind = 'pillar' AND relationship = ?2 AND status != 'archived') AS built_band,
          EXISTS (SELECT 1 FROM nodes WHERE user_id = ?1 AND kind = 'pillar' AND relationship = 'self' AND status != 'archived') AS built_self,
          (SELECT COUNT(*) FROM assessments WHERE user_id = ?1 AND band_check_id IS NULL) AS earlier_n,
          (SELECT MIN(created_at) FROM assessments WHERE user_id = ?1 AND band_check_id IS NULL) AS earlier_first,
          (SELECT MAX(created_at) FROM assessments WHERE user_id = ?1 AND band_check_id IS NULL) AS earlier_last,
          (SELECT away_json FROM assessments WHERE user_id = ?1 ORDER BY created_at DESC, rowid DESC LIMIT 1) AS away_json,
          (SELECT created_at FROM assessments WHERE user_id = ?1 ORDER BY created_at DESC, rowid DESC LIMIT 1) AS last_at,
          (SELECT COUNT(*) FROM assessments WHERE user_id = ?1) AS checks_n,
          (SELECT next_monthly FROM contracts WHERE user_id = ?1 ORDER BY signed_at DESC, rowid DESC LIMIT 1) AS next_monthly`,
      )
      .bind(userId, band)
      .first<FactsRow>(),
    db.prepare(NEXT_TASK).bind(userId, band, opts.today).first<TaskRow>(),
    band === 'self' ? Promise.resolve(null) : db.prepare(NEXT_TASK).bind(userId, 'self', opts.today).first<TaskRow>(),
    db.prepare('SELECT id, general_json FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(userId).first<{ id: string; general_json: string }>(),
    opts.move
      ? db.prepare("SELECT fears_json, real_day_json FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC, rowid DESC LIMIT 1").bind(userId).first<{ fears_json: string; real_day_json: string }>()
      : Promise.resolve(null),
    opts.move ? db.prepare('SELECT insecurities_json, away_json FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(userId).first<{ insecurities_json: string; away_json: string | null }>() : Promise.resolve(null),
    opts.move ? db.prepare('SELECT areas_json FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(userId).first<{ areas_json: string | null }>() : Promise.resolve(null),
  ]);

  // The circle (plan-final 6): See it is the session, plus the shadow line picked on the 7RP card; Notice it, days with a card on Journal;
  // Practise it, mornings with the routine done; Live it, tasks ticked in the band's relationship. Notice it is off while Journal is, and
  // Practise it while there is no routine yet (a band confirmed but no plan signed): an off quarter is left out of the share.
  const liveCounts: CircleCounts = {
    see: 1 + (stage.see_key ? 1 : 0),
    notice: Number(live?.notice ?? 0) || 0,
    practise: Number(live?.practise ?? 0) || 0,
    live: Number(live?.live ?? 0) || 0,
  };
  const { view: circle, best, rose } = circleFrom(liveCounts, parseCircle(json<unknown>(stage.circle_json, null)), { notice: !journalOn, practise: !routine });
  if (rose) {
    // Guarded on what was read, so two reads at once keep one write; a lost race leaves the next read to write (it reads the newer best).
    await db
      .prepare('UPDATE band_stages SET circle_json = ? WHERE id = ? AND user_id = ? AND ended_at IS NULL AND circle_json IS ?')
      .bind(JSON.stringify(best), stage.id, userId, stage.circle_json ?? null)
      .run();
  }

  const away = parseAway(json<unknown>(facts?.away_json ?? null, []));
  const pathChecks = checks.results.map((r) => pathCheckOf(r, zone));
  const lastDay = facts?.last_at ? dayInZone(zone, new Date(facts.last_at)) : null;
  // The monthly check's due day by the plan's one rule (the contract's monthly review as stored, else thirty days after the last check).
  const dueOn = nextCheckFrom(facts?.next_monthly ?? null, lastDay);
  const offer = moveOffer({ id: stage.id, relationship: band, offerCheck: stage.offer_check }, pathChecks, circle, away);
  return {
    stage,
    band,
    startedDay,
    rows: checks.results,
    checks: pathChecks,
    away,
    circle,
    next: { band: nextBand ?? null, self: nextSelf ?? null },
    built: { band: Number(facts?.built_band) === 1, self: band === 'self' ? Number(facts?.built_band) === 1 : Number(facts?.built_self) === 1 },
    earlier: {
      count: Number(facts?.earlier_n) || 0,
      first: facts?.earlier_first ? dayInZone(zone, new Date(facts.earlier_first)) : null,
      last: facts?.earlier_last ? dayInZone(zone, new Date(facts.earlier_last)) : null,
    },
    routine: routine ?? null,
    due: { dueOn, due: checkIsDue({ checks: Number(facts?.checks_n) || 0, dueOn }, opts.today) },
    offer,
    move: opts.move ? { onboard: onboard ?? null, newest: newest ?? null, areas: areas ?? null } : null,
  };
}

/** Whether a stored routine's general morning holds a band's practice step (its label, never the practice's words). */
export function holdsPractice(generalJson: string | null | undefined, band: RelationshipKey): boolean {
  return morningSteps(generalJson).includes(practiceLabel(band));
}

/** The band a key's own band part names (`c.<band>.<n>`, `in.<band>.<n>`), through the band keys' own check; else null. */
export function bandOfKey(key: string): RelationshipKey | null {
  const b = key.split('.')[1];
  return isBandKey(b) ? b : null;
}
