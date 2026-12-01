import { Hono } from 'hono';
import {
  affirmationFor,
  BREATHING,
  CONTRACT_MIN_DAYS_DEFAULT,
  DEFAULT_REAL_DAY,
  DEFAULT_ZONE,
  DRIVES,
  isRelationshipKey,
  levelByValue,
  MANTRAS,
  MAX_FEARS,
  MAX_INSECURITIES,
  OWN_MANTRA_MAX,
  AWAY_LEVEL,
  idealDayProblem,
  awayPlacement,
  parseAway,
  parseIdealDay,
  parseRoutineBlocks,
  repairRoutineBlocks,
  routineTimesProblem,
  parseRoutineWeek,
  PENALTIES,
  pickFocus,
  placementFlags,
  RELATIONSHIPS,
  routineFor,
  SCORECARD,
  type Assessment,
  type Contract,
  type Fear,
  type Insecurity,
  type Placement,
  type Practices,
  type RealDay,
  type RelationshipKey,
  type Routine,
  type BlockKey,
  type RoutineBlock,
  type RoutineDay,
  type Scores,
  type SessionResponse,
} from '@kreators/shared';
import {
  applyExamples,
  areaInputsProblem,
  checkRemindAt,
  monthlyOnOrAfter,
  movementBetween,
  moveUpNotes,
  RECHECK_DAYS,
  areaPriority,
  examplesProblem,
  lifePlanProgress,
  lifePlanView,
  liveSignals,
  parseAreaInputs,
  parseExamples,
  parseScale,
  parseStoredRanks,
  placementsFromScale,
  problemRelationships,
  PROGRESS_CHECKS,
  scaleProblem,
  settleWithExamples,
  storedRanks,
  suggestedFocus,
  picksFromScale,
  type AreaInputs,
  type ExampleAnswers,
  type LifePlanView,
  type ScaleAnswers,
} from '@kreators/shared/lifePlan';
import { pillarWays, type PillarWay, type WayLayerRow, type WayTaskRow } from '@kreators/shared/lifePlanMap';
import { areasFromBand, bandFocus, focusIsBand, isBandKey, type MarkerStep } from '@kreators/shared/band';
import { practiceLabel } from '@kreators/shared/bandPath';
import { halfwayDay } from '../lifeChecks';
import { parseSounds, placementsFromSounds, readBack, soundsPlaceNothing, soundsProblem, WEIGHING_KEYS, type Sounds } from '@kreators/shared/sessionSounds';
import { HOLDS_UP, RELATIONSHIP_ABOUT, SOUND_LINE_TEXT, WEIGHING_LABELS, type SessionWords } from '../sessionWords';
import type { AppEnv, UserRow } from '../env';
import { BEFORE_JOINED, beforeStart, currencyOf, DATE_RE, dayInZone, newId, noteStmt, nowIso, num, oneOf, personDay, shiftDate, startDay, str, objectBody } from '../db';
import { localDay } from '../coaching';
import { askForCall, callPaymentsLive, openCall, withdrawCall } from '../liveCall';
import { rampAtFor } from '../routineWeeks';
import { lifeSummary } from './life';
import { aiMayRead, aiMayReadLifePlan, viaAssistant } from '../aiOpen';

/** The strategy session: the assessment, the plan it produces, and the morning routine day by day. */
export const session = new Hono<AppEnv>();

interface ARow {
  id: string;
  kind: Assessment['kind'];
  fears_json: string;
  insecurities_json: string;
  scores_json: string;
  real_day_json: string;
  focus_json: string;
  away_json?: string;
  /** The life plan's inputs (migration 0196, 2026-11-29): each NULL on a check made before them, read by its one reader in lifePlan.ts. */
  areas_json?: string | null;
  scale_json?: string | null;
  examples_json?: string | null;
  ideal_day_json?: string | null;
  area_rank_json?: string | null;
  /** The short strategy session's answers (migration 0220, 2026-11-30): the weighing picks and the lines' marks, by key. NULL for a map walk. */
  sounds_json?: string | null;
  /** The band finder's onboard row (migration 0229, 2026-12-01, round 12): the band check it came from and the band. NULL on every older row. */
  band_check_id?: string | null;
  band?: string | null;
  created_at: string;
}
interface PRow { relationship: RelationshipKey; core_level: number; floor_level: number; evidence: string }
interface RRow { id: string; assessment_id: string; ramp_step: number; general_json: string; exceptional_json: string; practices_json: string; created_at: string }
interface CRow { min_days: number; checkin_time: string; penalty: Contract['penalty']; next_weekly: string; next_monthly: string; signed_name: string; signed_at: string; weeks_kept?: number; last_week_json?: string | null }
interface DRow { day: string; day_type: RoutineDay['dayType']; steps_json: string; blocks_json: string; done: number }
const json = <T,>(s: string, fb: T): T => {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fb;
  }
};
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = (v: unknown, fb: string) => (typeof v === 'string' && TIME_RE.test(v) ? v : fb);
/**
 * The ideal day in force (2026-11-29): the newest one any check gave, the onboard assessment or a monthly one, through assessments_user
 * (user_id, created_at) newest first. The life map, the plan and the weekly ramp (routineWeeks.ts reads the same rule) all aim at this one.
 */
const IDEAL_DAY_IN_FORCE = 'SELECT ideal_day_json FROM assessments WHERE user_id = ? AND ideal_day_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1';

/** A saved routine's two days as they were read, and as they should read once put right. */
interface RoutineFix { id: string; generalJson: string; exceptionalJson: string; general: RoutineBlock[]; exceptional: RoutineBlock[] }
/**
 * A saved routine as it should read: a Food and water, People or Learning block that runs backwards on the person's day (a
 * routine made before 2026-11-14 when work ended after nine, or the person woke up in the evening) is put right by
 * repairRoutineBlocks, and nothing else moves. `fix` is set only when something did.
 */
function routineRead(r: RRow): { general: RoutineBlock[]; exceptional: RoutineBlock[]; fix: RoutineFix | null } {
  const savedGeneral = json<RoutineBlock[]>(r.general_json, []);
  const savedExceptional = json<RoutineBlock[]>(r.exceptional_json, []);
  const general = repairRoutineBlocks(savedGeneral, 'general');
  const exceptional = repairRoutineBlocks(savedExceptional, 'exceptional');
  const fix = general !== savedGeneral || exceptional !== savedExceptional ? { id: r.id, generalJson: r.general_json, exceptionalJson: r.exceptional_json, general, exceptional } : null;
  return { general, exceptional, fix };
}
/**
 * Keeps a repair once, guarded on the exact words it read, so a newer edit from another tab is never written over. One round
 * trip, and only for a routine that needed one; a failed write leaves the answer as it is, put right again next time.
 */
async function keepRoutineFix(db: D1Database, userId: string, fix: RoutineFix): Promise<void> {
  try {
    await db
      .prepare('UPDATE routines SET general_json = ?, exceptional_json = ? WHERE id = ? AND user_id = ? AND general_json = ? AND exceptional_json = ?')
      .bind(JSON.stringify(fix.general), JSON.stringify(fix.exceptional), fix.id, userId, fix.generalJson, fix.exceptionalJson)
      .run();
  } catch {
    // Read again next time; the answer already carries the repaired times.
  }
}

/** Everything the session holds for one person on a date. Also read for a student by their life coach, who gets only the parts that student shares. */
export async function latest(db: D1Database, userId: string, date: string): Promise<SessionResponse> {
  return (await latestRead(db, userId, date)).res;
}

/**
 * The contract's next weekly and monthly review as of `date`, worked out on read with no write (they are stored once, at signing, and were
 * shown long past): a weekly day gone by becomes the next Sunday on or after `date` (the signing rule), and a monthly one steps on by whole
 * thirties until it is on or after `date`.
 */
export function nextReviews(weekly: string, monthly: string, date: string): { weekly: string; monthly: string } {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  const w = DATE_RE.test(weekly) && weekly >= date ? weekly : shiftDate(date, dow === 0 ? 0 : 7 - dow);
  // The monthly one by the shared rule the cron's reminder reads too (`monthlyOnOrAfter`), so both name one day.
  return { weekly: w, monthly: DATE_RE.test(monthly) ? monthlyOnOrAfter(monthly, date) : monthly };
}

/**
 * latest, with the routine's repair to keep when it needed one (GET /session keeps it; a coach's read never writes). With `newest` (the
 * owner's own read, never a coach's or a call the assistant makes) it also answers `latestCheck`, the newest check's map, in the same first
 * batch, so it costs no round trip (2026-11-30, the life plan's step 5). `newest` needs the account's zone, the one its `day` is read in, so a
 * caller that forgets it is a type error rather than India's day said quietly (round 11).
 */
async function latestRead(db: D1Database, userId: string, date: string, opts: { newest: true; zone: string } | { newest?: false; zone?: string } = {}): Promise<{ res: SessionResponse; fix: RoutineFix | null; storedMonthly: string | null }> {
  // Independent reads go out together, so the assistant's get_routine and the screens cost one trip here, not four.
  const [a, r, c, days, ideal, newest] = await Promise.all([
    db.prepare("SELECT * FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(userId).first<ARow>(),
    db.prepare('SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(userId).first<RRow>(),
    db.prepare('SELECT * FROM contracts WHERE user_id = ? ORDER BY signed_at DESC LIMIT 1').bind(userId).first<CRow>(),
    db.prepare('SELECT day, day_type, steps_json, blocks_json, done FROM routine_days WHERE user_id = ? AND day > ? AND day <= ?').bind(userId, shiftDate(date, -7), date).all<DRow>(),
    // The ideal day in force: the newest any check gave (a monthly one may change it), the one the weekly ramp aims at (routineWeeks.ts).
    db.prepare(IDEAL_DAY_IN_FORCE).bind(userId).first<{ ideal_day_json: string | null }>(),
    opts.newest ? newestCheckRead(db, userId, opts.zone) : null,
  ]);
  let assessment: Assessment | null = null;
  if (a) {
    const ps = await db.prepare('SELECT relationship, core_level, floor_level, evidence FROM placements WHERE assessment_id = ?').bind(a.id).all<PRow>();
    assessment = {
      id: a.id,
      kind: a.kind,
      placements: ps.results.map((p) => {
        const base: Placement = { relationship: p.relationship, core: p.core_level, floor: p.floor_level, evidence: p.evidence };
        return { ...base, ...placementFlags(base) };
      }),
      fears: json<Fear[]>(a.fears_json, []),
      insecurities: json<Insecurity[]>(a.insecurities_json, []),
      scores: json<Scores>(a.scores_json, {}),
      realDay: json<RealDay>(a.real_day_json, DEFAULT_REAL_DAY),
      focus: json<RelationshipKey[]>(a.focus_json, []),
      away: parseAway(json<unknown>(a.away_json ?? '[]', [])),
      idealDay: parseIdealDay(ideal?.ideal_day_json ?? null),
      createdAt: a.created_at,
      // Whether this row came from the band finder, and its band (2026-12-01, round 12): the owner's own reads only (`newest`), never a
      // coach's `latest()`, so a coach never learns of a band in this workflow. Only on a band row, so everyone else's answer keeps its shape.
      ...(opts.newest && a.band_check_id && isBandKey(a.band) ? { bandCheckId: a.band_check_id, band: a.band } : {}),
    };
  }
  const byDay = new Map(days.results.map((d) => [d.day, d]));
  const today = byDay.get(date);
  const week = Array.from({ length: 7 }, (_, i) => shiftDate(date, i - 6)).map((d) => (byDay.has(d) ? byDay.get(d)!.done === 1 : null));
  const blocks = r ? routineRead(r) : null;
  const reviews = c ? nextReviews(c.next_weekly, c.next_monthly, date) : null;
  const res: SessionResponse = {
    assessment,
    routine: r && blocks ? { id: r.id, rampStep: r.ramp_step, general: blocks.general, exceptional: blocks.exceptional, practices: json<Practices>(r.practices_json, { mantra: 'none', breathing: 'box', affirmation: '', reading: '' }), createdAt: r.created_at } : null,
    // The weekly check's streak and its last week (routineWeeks.ts), for Daily's routine card and the life map.
    contract: c ? { minDays: c.min_days, checkinTime: c.checkin_time, penalty: c.penalty, nextWeekly: reviews?.weekly ?? c.next_weekly, nextMonthly: reviews?.monthly ?? c.next_monthly, monthlyDue: c.next_monthly, signedName: c.signed_name, signedAt: c.signed_at, weeksKept: c.weeks_kept ?? 0, lastWeek: parseRoutineWeek(c.last_week_json ?? null) } : null,
    today: today ? { day: today.day, dayType: today.day_type, steps: json<string[]>(today.steps_json, []), blocks: json<BlockKey[]>(today.blocks_json, []), done: today.done === 1 } : null,
    week: { done: week.filter((d) => d === true).length, days: week },
    ...(opts.newest ? { latestCheck: newest } : {}),
  };
  // The monthly review as stored, never stepped on: the day a missed check fell due (`dueOn`, checkIsDue's one rule).
  return { res, fix: blocks?.fix ?? null, storedMonthly: c?.next_monthly ?? null };
}
/**
 * The owner's own read of the session, with the newest check's map (`latestCheck`, its own day in the account's zone), for every route the
 * person calls themselves.
 */
const ownLatest = async (db: D1Database, user: Pick<UserRow, 'id' | 'timezone'>, date: string, newest: boolean): Promise<SessionResponse> => (await latestRead(db, user.id, date, { newest, zone: user.timezone })).res;

/**
 * The person's day: the one the device sent when it is a real day no further ahead than tomorrow in their zone, else today in
 * their own zone, never the server's UTC date (which is a day behind for the first hours of an Indian morning).
 */
const dateOf = (v: string | undefined, zone: string) => {
  const own = localDay(zone);
  return v && DATE_RE.test(v) && v <= shiftDate(own, 1) ? v : own;
};

/**
 * Why a routine day cannot be ticked or changed, or null (2026-11-14, the founder: routine days may change on ANY PAST DAY, never a day still to
 * come; Daily still ticks only today, the change is for All tables). The day must be a real calendar day, today or any day before it. The
 * person's today is their device's (`today`, else the day sent itself, as Daily and the assistant send only their own today), within a day of
 * their zone's, as everywhere (`personDay`); so a device a zone ahead still ticks its own today, and a day two or more ahead is refused out loud.
 */
function routineDayProblem(date: unknown, today: unknown, zone: string, joined?: string): string | null {
  if (typeof date !== 'string' || !DATE_RE.test(date)) return 'Pick a real day, like 2026-11-02.';
  const own = personDay(typeof today === 'string' ? today : date, zone);
  if (date > own) return 'A day still to come cannot be ticked yet.';
  // A tick or a change is never for a day before the account began (the review of 2026-11-14); clearing one passes no `joined`.
  return joined && beforeStart(date, joined, own) ? BEFORE_JOINED : null;
}

// ---------------------------------------------------------------------------
// The life plan (2026-11-29; the rules are @kreators/shared/lifePlan). A check is any assessment, the onboard one or a monthly one, newest
// first by created_at then rowid, which the assessments_user index (user_id, created_at) serves. Owner only in every statement.
// ---------------------------------------------------------------------------

// `sounds_json` (2026-11-30, the short strategy session) rides every reading of the checks; the coach's (`coachPlanReads`, `lifePlanForCoach`)
// and AI chat's (`lifePlanForAi`) builders return only their own fields, never `inputs`, so it never reaches either (sessionSounds.test.ts).
// `band` (2026-12-01, round 12) says a check came from the band finder; the plan reads it only to count no move across a band check (the
// movement guard in lifePlan.ts) and never hands it to a coach or AI chat.
const CHECK_COLUMNS = 'id, kind, created_at, insecurities_json, away_json, areas_json, scale_json, examples_json, ideal_day_json, area_rank_json, sounds_json, band';
type CheckRow = Pick<ARow, 'id' | 'kind' | 'created_at' | 'insecurities_json' | 'away_json' | 'areas_json' | 'scale_json' | 'examples_json' | 'ideal_day_json' | 'area_rank_json' | 'sounds_json' | 'band'>;
/**
 * The placements of the newest checks. `+user_id` keeps the owner filter off the planner's index choice, so SQLite reads through the
 * (assessment_id, relationship) unique index, seven rows a check, instead of every placement the person ever made through idx_placements_user.
 */
const PLACEMENTS_OF_CHECKS = 'SELECT assessment_id, relationship, core_level, floor_level, evidence FROM placements WHERE +user_id = ?1 AND assessment_id IN (SELECT id FROM assessments WHERE user_id = ?1 ORDER BY created_at DESC, rowid DESC LIMIT ?2)';
interface CheckPRow extends PRow {
  assessment_id: string;
}
/** A kept check as the engine reads it, each column through its one reader. */
function checksOf(rows: readonly CheckRow[], ps: readonly CheckPRow[]) {
  return rows.map((a) => ({
    id: a.id,
    kind: a.kind,
    at: a.created_at,
    placements: ps.filter((p) => p.assessment_id === a.id).map((p): Placement => ({ relationship: p.relationship, core: p.core_level, floor: p.floor_level, evidence: p.evidence })),
    ranks: parseStoredRanks(a.area_rank_json ?? null),
    scale: parseScale(a.scale_json ?? null),
    examples: parseExamples(a.examples_json ?? null),
    sounds: parseSounds(a.sounds_json ?? null),
    idealDay: parseIdealDay(a.ideal_day_json ?? null),
    insecurities: json<Insecurity[]>(a.insecurities_json ?? '[]', []),
    away: parseAway(json<unknown>(a.away_json ?? '[]', [])),
    band: isRelationshipKey(a.band) ? a.band : null,
  }));
}
/**
 * The newest check's map (2026-11-30, the life plan's step 5): its placements after the evidence rule and the pillars it set aside, the ones the
 * plan's `inputs` carry, so a pillar page, Pillars and the life map read one map with no plan read. Two reads through assessments_user and the
 * placements' (assessment_id, relationship) index, sent in the session's first batch. `day` is the check's own day in the account's zone
 * (`dayInZone`, the plan's own `dayOf`), and the check is the newest of any kind in the plan's own order, so it is the day the plan's
 * `lastCheck` and `dueOn` count from (`nextCheckFrom`): Pillars' card with no contract names the server's due day, not the device's guess
 * (round 11). The zone is the session user's, already read, so it costs no trip.
 */
async function newestCheckRead(db: D1Database, userId: string, zone: string): Promise<NonNullable<SessionResponse['latestCheck']> | null> {
  const [row, ps] = await Promise.all([
    db.prepare('SELECT id, kind, created_at, away_json, band FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(userId).first<{ id: string; kind: Assessment['kind']; created_at: string; away_json: string | null; band: string | null }>(),
    db.prepare(PLACEMENTS_OF_CHECKS).bind(userId, 1).all<CheckPRow>(),
  ]);
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    at: row.created_at,
    day: dayInZone(zone, new Date(row.created_at)),
    placements: ps.results
      .filter((p) => p.assessment_id === row.id)
      .map((p) => {
        const base: Placement = { relationship: p.relationship, core: p.core_level, floor: p.floor_level, evidence: p.evidence };
        return { ...base, ...placementFlags(base) };
      }),
    away: parseAway(json<unknown>(row.away_json ?? '[]', [])),
    // Only on a check the band finder made (2026-12-01, round 12), so everyone else's answer keeps its shape.
    ...(isBandKey(row.band) ? { band: row.band } : {}),
  };
}
/**
 * What the life plan reads, all in one turn so batchedReads sends it as one trip with whatever else the route reads then (GET /session's own
 * four): the newest `n` checks and their placements, the newest area inputs (which may be on an older check), how many checks there are, and
 * Life's summary of the five areas (`lifeSummary`, GET /life's own reading, never a second formula).
 */
async function planReads(db: D1Database, user: UserRow, date: string, n: number, opts: { journal?: boolean } = {}) {
  const [rows, ps, inputs, count, summary, stage] = await Promise.all([
    db.prepare(`SELECT ${CHECK_COLUMNS} FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?`).bind(user.id, n).all<CheckRow>(),
    db.prepare(PLACEMENTS_OF_CHECKS).bind(user.id, n).all<CheckPRow>(),
    db.prepare('SELECT id, created_at, areas_json FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ id: string; created_at: string; areas_json: string }>(),
    db.prepare('SELECT COUNT(*) AS n FROM assessments WHERE user_id = ?').bind(user.id).first<{ n: number }>(),
    lifeSummary(db, user.id, date, currencyOf(user), opts),
    // The open band stage (2026-12-01, round 12, workflow C): the band and where the person sits inside it, a step only (never a step's name),
    // through band_stages_open, in the same turn, so the plan costs no trip more.
    db.prepare(OPEN_BAND_STAGE).bind(user.id).first<StageRow>(),
  ]);
  const areas = inputs ? parseAreaInputs(inputs.areas_json) : null;
  return {
    checks: checksOf(rows.results, ps.results),
    areas: inputs && areas ? { checkId: inputs.id, at: inputs.created_at, inputs: areas } : null,
    count: Number(count?.n) || 0,
    summary,
    stage: stageOf(stage),
  };
}
/** The open band stage's band, its marker (a step, never a name) and when it began, owner only, through band_stages_open. */
const OPEN_BAND_STAGE = 'SELECT relationship, marker, started_at FROM band_stages WHERE user_id = ? AND ended_at IS NULL';
interface StageRow {
  relationship: string;
  marker: number | null;
  started_at: string;
}
const stageOf = (r: StageRow | null | undefined): { band: RelationshipKey; marker: MarkerStep | null; since: string } | null =>
  r && isBandKey(r.relationship) ? { band: r.relationship, marker: r.marker === 0 || r.marker === 1 || r.marker === 2 ? r.marker : null, since: r.started_at } : null;
/**
 * The plan view: the live ranking, the problem relationships and the latest movement, with the onboard assessment as the fallback for what a
 * monthly check did not ask (its ideal day is the one in force). A check's day is the person's own (`dayInZone`), and the next check is the
 * contract's monthly review when there is a contract, the date the life map shows.
 */
function planOf(read: Awaited<ReturnType<typeof planReads>>, res: SessionResponse, zone: string, storedMonthly: string | null): LifePlanView {
  const assessment = res.assessment;
  const view = lifePlanView({
    checks: read.checks,
    areas: read.areas,
    summary: read.summary,
    fallback: assessment ? { insecurities: assessment.insecurities, idealDay: assessment.idealDay ?? null, away: assessment.away ?? [] } : undefined,
    checkCount: read.count,
    dayOf: (at) => dayInZone(zone, new Date(at)),
    monthly: res.contract?.nextMonthly ?? null,
    dueMonthly: storedMonthly,
  });
  // The open band stage rides the view (2026-12-01, round 12, workflow C): its band and marker step, for the owner and for AI chat's
  // read_life_plan alike, which says the band and its side in words, never a step's name.
  return { ...view, bandStage: read.stage ? { band: read.stage.band, marker: read.stage.marker } : null };
}

/**
 * The way up each pillar for the life map (2026-11-29, the life plan's step 3): each pillar's first value goal, a project under it and that
 * project's first open task (`pillarWays`, the one rule). Two reads, both the person's own and both narrow: the active value goals, goal
 * outcomes and projects through idx_nodes_user_kind (user_id, kind, status), a few rows a pillar; and the open tasks through the partial index
 * of open tasks only (idx_nodes_user_open_day), so no done task is ever read, however many a long-kept habit leaves under its project. The
 * caps only guard a very large pyramid; a person's open tasks are far fewer.
 */
const WAY_LAYERS = "SELECT id, kind, relationship, title, parent_id, sort_order, created_at FROM nodes WHERE user_id = ? AND kind IN ('value_goal', 'outcome', 'project') AND status = 'active' LIMIT 500";
// do_date and due_date say where the first task opens: a dated one on Daily, an undated one (Not scheduled yet) on its pillar page.
const WAY_TASKS = "SELECT id, title, parent_id, do_date, due_date, hidden_until, sort_order, created_at FROM nodes INDEXED BY idx_nodes_user_open_day WHERE user_id = ? AND kind = 'task' AND status = 'active' AND parent_id IS NOT NULL LIMIT 1000";
async function waysRead(db: D1Database, userId: string, date: string): Promise<PillarWay[]> {
  const [layers, tasks] = await Promise.all([db.prepare(WAY_LAYERS).bind(userId).all<WayLayerRow>(), db.prepare(WAY_TASKS).bind(userId).all<WayTaskRow>()]);
  return pillarWays(layers.results, tasks.results, date);
}

/**
 * Everything the session holds. With `?plan=1` it also answers `plan` (LifePlanView): the live area ranking worked out on read from the latest
 * inputs and Life's signals, so it changes as the data does, every problem relationship and the latest movement. Asked for, so Daily's routine
 * card and the assistant never pay for Life's reads: GET /session is two round trips (three when a routine is put right), with the plan too,
 * since its reads go out in the same batch as the session's first four. With `&ways=1` too (the life map's own read, 2026-11-29) it also
 * answers `ways`, the way up each pillar, whose two reads ride the same batch, so it is still two round trips.
 */
session.get('/', async (c) => {
  const user = c.get('user');
  const db = c.env.DB;
  const date = dateOf(c.req.query('date'), user.timezone);
  // A call the assistant makes gets the plan only through read_life_plan's door (2026-11-30, step 6): while the person has said Let AI chat
  // read my life plan (`users.ai_life_plan`, the founder's yes of 2026-11-30, in place of the two tables' switches) and only for a model that
  // keeps nothing (`ai=private`), the rule read_journal follows, since the plan holds Life's area scores, which come from mood, sleep and
  // stress. Then the journal's tagged feelings count in its ranking only while Journal entries is shown too. Otherwise it is left out, as
  // before. Never the ways: AI chat reads the plan's words, never the way through a pyramid.
  const wantPlan = c.req.query('plan') === '1' && aiMayReadLifePlan(c);
  const wantWays = wantPlan && c.req.query('ways') === '1' && !viaAssistant(c);
  // The newest check's map rides the first batch for the owner (`latestCheck`, 2026-11-30, step 5), never for a call the assistant makes.
  const [{ res, fix, storedMonthly }, plan, ways] = await Promise.all([latestRead(db, user.id, date, { newest: !viaAssistant(c), zone: user.timezone }), wantPlan ? planReads(db, user, date, 2, { journal: aiMayRead(c, 'journal') }) : null, wantWays ? waysRead(db, user.id, date) : null]);
  // A routine that needed putting right is kept once, so Daily, the life map, the assistant and the Companion all read it.
  if (fix) await keepRoutineFix(db, user.id, fix);
  if (!plan) return c.json(res);
  const view = planOf(plan, res, user.timezone, storedMonthly);
  // What the short session said (`inputs.sounds`, 2026-11-30) and the read-back drawn from it stay with the owner: a call AI chat makes gets
  // the plan without them (its read_life_plan words never carry them either), and the read-back is the server's, never the device's.
  if (viaAssistant(c)) return c.json({ ...res, plan: { ...view, inputs: { ...view.inputs, sounds: null } } });
  return c.json({ ...res, plan: view, readBack: readBack(view.inputs.placements, view.inputs.sounds, view.inputs.away), ...(ways ? { ways } : {}) });
});

/**
 * The short strategy session's words (2026-11-30): the first step's choices, the lines, what each relationship is about and what it holds up.
 * They are written from the founder's own table, which says "Do not Share elsewhere", so they live in the Worker (sessionWords.ts) and reach
 * only a signed-in person here: never a web chunk, the public site, an email, a log line or AI chat (refused). No database trip; no limit,
 * like GET /session, since the words are the same for everyone and a limit would write a row on every read.
 */
session.get('/words', (c) => {
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot read these words.' }, 403);
  const words: SessionWords = { weighing: WEIGHING_KEYS.map((key) => ({ key, label: WEIGHING_LABELS[key] })), lines: SOUND_LINE_TEXT, about: RELATIONSHIP_ABOUT, holdsUp: HOLDS_UP };
  return c.json(words);
});

/**
 * The history of the checks (2026-11-29): newest first, at most PROGRESS_CHECKS, each with its date, the levels per relationship (after the
 * evidence rule), the area ranks it kept and what moved since the one before. One round trip through the assessments_user index and the
 * placements' (assessment_id, relationship) unique index; one more check is read than shown, so the last one shown has its movement and `more` is true.
 */
session.get('/progress', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // Its ranks keep Life's area scores (mood, sleep and stress among them), so the assistant has no door here.
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot read your progress here.' }, 403);
  return c.json(await progressRead(db, user.id));
});

/**
 * The checks' history as GET /session/progress answers it: the twelve newest. Two reads in one turn, so they ride whatever batch the caller
 * sends then; owner only in both statements. A review reads its own period's checks instead (`progressBefore`).
 */
export async function progressRead(db: D1Database, userId: string) {
  const n = PROGRESS_CHECKS + 1;
  const [rows, ps] = await Promise.all([
    db.prepare(`SELECT ${CHECK_COLUMNS} FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?`).bind(userId, n).all<CheckRow>(),
    db.prepare(PLACEMENTS_OF_CHECKS).bind(userId, n).all<CheckPRow>(),
  ]);
  return lifePlanProgress(checksOf(rows.results, ps.results));
}

/**
 * What a life coach's view of the plan reads (2026-11-30, the founder's yes: behind the student's Life map answers switch for that coach;
 * `lifePlanForCoach` builds it): the newest PROGRESS_CHECKS checks and one more (for the moves between them), the newest area inputs and how
 * many checks there are. Never Life's summary, so the ranks come from what the student said and placed alone. Four reads in one turn, so
 * they ride the coach page's own batch beside `latest`; owner only in every statement (the student's id), through assessments_user and the
 * placements' (assessment_id, relationship) unique index.
 */
export async function coachPlanReads(db: D1Database, studentId: string) {
  const n = PROGRESS_CHECKS + 1;
  const [rows, ps, inputs, count, stage] = await Promise.all([
    db.prepare(`SELECT ${CHECK_COLUMNS} FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?`).bind(studentId, n).all<CheckRow>(),
    db.prepare(PLACEMENTS_OF_CHECKS).bind(studentId, n).all<CheckPRow>(),
    db.prepare('SELECT id, created_at, areas_json FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(studentId).first<{ id: string; created_at: string; areas_json: string }>(),
    db.prepare('SELECT COUNT(*) AS n FROM assessments WHERE user_id = ?').bind(studentId).first<{ n: number }>(),
    // The student's open band stage (2026-12-01, round 12, workflow C): the band, the marker as a step and when it began; the coach gets the
    // band and the side only (`lifePlanForCoach`), never the circle, a pick, a carried line or a step's name. Same turn.
    db.prepare(OPEN_BAND_STAGE).bind(studentId).first<StageRow>(),
  ]);
  const areas = inputs ? parseAreaInputs(inputs.areas_json) : null;
  return {
    checks: checksOf(rows.results, ps.results),
    areas: inputs && areas ? { checkId: inputs.id, at: inputs.created_at, inputs: areas } : null,
    count: Number(count?.n) || 0,
    stage: stageOf(stage),
  };
}

/**
 * The checks a review's period needs (2026-11-30, the review of steps 5 and 6): every one kept before `until` (an ISO instant, the person's
 * midnight after the period's last day), newest first, up to REVIEW_CHECKS, so the check before the period's first day is there even for a
 * year of monthly checks and an older period keeps its own (the life map's twelve newest would leave them out). Two reads in one turn, owner
 * only in both, through the assessments_user index and the placements' (assessment_id, relationship) unique index.
 */
const REVIEW_CHECKS = 40;
const PLACEMENTS_OF_CHECKS_BEFORE = 'SELECT assessment_id, relationship, core_level, floor_level, evidence FROM placements WHERE +user_id = ?1 AND assessment_id IN (SELECT id FROM assessments WHERE user_id = ?1 AND created_at < ?3 ORDER BY created_at DESC, rowid DESC LIMIT ?2)';
export async function progressBefore(db: D1Database, userId: string, until: string) {
  const [rows, ps] = await Promise.all([
    db.prepare(`SELECT ${CHECK_COLUMNS} FROM assessments WHERE user_id = ? AND created_at < ? ORDER BY created_at DESC, rowid DESC LIMIT ?`).bind(userId, until, REVIEW_CHECKS).all<CheckRow>(),
    db.prepare(PLACEMENTS_OF_CHECKS_BEFORE).bind(userId, REVIEW_CHECKS, until).all<CheckPRow>(),
  ]);
  return lifePlanProgress(checksOf(rows.results, ps.results), REVIEW_CHECKS);
}

/**
 * The plan and the ways up each pillar for Home's brief (2026-11-30, step 6), read only for someone with a check while Life is off, so the
 * brief can give the first area's next step where Home's Start here line cannot show. The plan's reads and the ways' two go out in one turn,
 * so they ride the brief's own batch. `monthly` is the contract's next review as GET /session works it out (`nextReviews`), `stored` the same
 * review as stored (`dueOn`). The onboard fallback is left out: with a check, the newest one holds every part the brief reads.
 */
export async function planForBrief(db: D1Database, user: UserRow, date: string, monthly: string | null, stored: string | null): Promise<{ view: LifePlanView; ways: PillarWay[] }> {
  const [read, ways] = await Promise.all([planReads(db, user, date, 2), waysRead(db, user.id, date)]);
  const view = lifePlanView({ checks: read.checks, areas: read.areas, summary: read.summary, checkCount: read.count, dayOf: (at) => dayInZone(user.timezone, new Date(at)), monthly, dueMonthly: stored });
  return { view, ways };
}

/**
 * The live call with a coach, a paid service (liveCall.ts). GET is the person's open ask, if any. POST is the yes from the
 * contract card: it keeps the ask (one open per person), tells the admins once, and carries a provider order to pay with
 * only while payments are live; otherwise it says plainly that nothing was charged. Owner only; never part of what a
 * coach reads through `latest`.
 */
session.get('/call', async (c) => c.json({ request: await openCall(c.env.DB, c.get('user').id), live: callPaymentsLive(c.env) }));
session.post('/call', async (c) => {
  try {
    return c.json(await askForCall(c.env.DB, c.env, c.get('user')), 201);
  } catch (e) {
    // As app.onError does: the cause goes to the log under the request's id, and the answer is one plain line, never the error's own text.
    const requestId = c.get('requestId') ?? '';
    console.error(requestId, e);
    c.set('logNote', `[${requestId}] ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`.slice(0, 300));
    return c.json({ error: 'The ask for a live call did not go through. Nothing was charged; try again.', requestId }, 502);
  }
});
/**
 * Withdraw an ask that is still only an ask (2026-11-14, All tables, the owner's own): guarded on `asked`, so two taps withdraw it once and the
 * team is told once. One with a payment window open, paid, booked or done stays for the books (409 in words). Limit `checkout`.
 */
session.post('/call/:id/withdraw', async (c) => {
  const got = await withdrawCall(c.env.DB, c.get('user'), c.req.param('id'));
  if (got === 'gone') return c.json({ error: 'not found' }, 404);
  if (got === 'already') return c.json({ error: 'It is cancelled already.' }, 409);
  if (got === 'moved') return c.json({ error: 'It is being paid for, paid or booked, so it stays. Write to the team about it.' }, 409);
  return c.json({ ok: true });
});

/** The last day as it went, read kindly: real times or the defaults, a line about the evening and an optional gym time. */
function realDayOf(raw: unknown): RealDay {
  const rd = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { wake: time(rd.wake, DEFAULT_REAL_DAY.wake), sleep: time(rd.sleep, DEFAULT_REAL_DAY.sleep), workStart: time(rd.workStart, DEFAULT_REAL_DAY.workStart), workEnd: time(rd.workEnd, DEFAULT_REAL_DAY.workEnd), evening: str(rd.evening, 200), gym: time(rd.gym, '') };
}
/** Fears as kept: each with words and a relationship, how much it drives decisions (sometimes unless said), at most MAX_FEARS. Read kindly. */
function readFears(raw: unknown): Fear[] {
  return (Array.isArray(raw) ? raw : [])
    .map((f) => (f && typeof f === 'object' ? (f as Record<string, unknown>) : {}))
    .filter((f) => isRelationshipKey(f.relationship) && str(f.text, 120))
    .map((f) => ({ text: str(f.text, 120), relationship: f.relationship as RelationshipKey, drives: oneOf(f.drives, DRIVES, 'sometimes') }))
    .slice(0, MAX_FEARS);
}
/** What weighs as kept: each with words, a relationship and a weight out of ten (five unless said), at most MAX_INSECURITIES. Read kindly. */
function readInsecurities(raw: unknown): Insecurity[] {
  return (Array.isArray(raw) ? raw : [])
    .map((i) => (i && typeof i === 'object' ? (i as Record<string, unknown>) : {}))
    .filter((i) => isRelationshipKey(i.relationship) && str(i.text, 120))
    .map((i) => ({ text: str(i.text, 120), weight: num(i.weight, 5, 0, 10) ?? 5, relationship: i.relationship as RelationshipKey }))
    .slice(0, MAX_INSECURITIES);
}
/**
 * Why a list of fears or of what weighs cannot be kept from the life map's editor (PUT /session/way, 2026-11-30), in words, or null: a list,
 * at most its MAX, each with words of up to 120 letters and one of the seven, a fear's drive yes, sometimes or no, a weight a whole number from
 * 0 to 10. The older readers above stay kind for the session's own body; this route refuses out loud.
 */
function wayProblem(raw: unknown, kind: 'fears' | 'insecurities'): string | null {
  const max = kind === 'fears' ? MAX_FEARS : MAX_INSECURITIES;
  if (!Array.isArray(raw)) return kind === 'fears' ? 'Send what holds you back as a list.' : 'Send what weighs on you as a list.';
  if (raw.length > max) return `Name up to ${max}.`;
  for (const x of raw) {
    const o = (x && typeof x === 'object' && !Array.isArray(x) ? x : null) as Record<string, unknown> | null;
    if (!o || typeof o.text !== 'string' || !o.text.trim()) return 'Say each one in a few words.';
    if (o.text.trim().length > 120) return 'Keep each one under 120 letters.';
    if (!isRelationshipKey(o.relationship)) return 'Pick the relationship each one touches.';
    if (kind === 'fears' && o.drives !== undefined && !(typeof o.drives === 'string' && (DRIVES as readonly string[]).includes(o.drives))) return 'Say yes, sometimes or no for how much it drives your choices.';
    if (kind === 'insecurities' && o.weight !== undefined && !(typeof o.weight === 'number' && Number.isInteger(o.weight) && o.weight >= 0 && o.weight <= 10)) return 'Pick how much it weighs.';
  }
  return null;
}
/** The practices as kept, from the session's plan or the life map's editor: a known mantra (your own needs its words), a breathing, the line, the page. */
function readPractices(raw: unknown, focus: RelationshipKey[]): Practices {
  const pr = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const mantra = oneOf(pr.mantra, MANTRAS.map((m) => m.key) as unknown as readonly Practices['mantra'][], 'none');
  const ownMantra = str(pr.ownMantra, OWN_MANTRA_MAX);
  return {
    // A mantra of your own needs its words; without them it is no mantra yet.
    mantra: mantra === 'own' && !ownMantra ? 'none' : mantra,
    ...(mantra === 'own' && ownMantra ? { ownMantra } : {}),
    breathing: oneOf(pr.breathing, BREATHING.map((b) => b.key) as unknown as readonly Practices['breathing'][], 'box'),
    affirmation: str(pr.affirmation, 240) || affirmationFor(focus),
    reading: str(pr.reading, 120),
  };
}
/** Why practices from the life map's editor cannot be kept (PUT /session/practices), in words, or null. Each part may be left out. */
function practicesProblem(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return 'Send your practices.';
  const pr = raw as Record<string, unknown>;
  const text = (v: unknown, max: number) => v === undefined || (typeof v === 'string' && v.trim().length <= max);
  if (pr.mantra !== undefined && !(typeof pr.mantra === 'string' && MANTRAS.some((m) => m.key === pr.mantra))) return 'Pick one of the mantras, your own, or none yet.';
  if (pr.breathing !== undefined && !(typeof pr.breathing === 'string' && BREATHING.some((b) => b.key === pr.breathing))) return 'Pick one of the ways to breathe.';
  if (!text(pr.ownMantra, OWN_MANTRA_MAX)) return `Keep your mantra under ${OWN_MANTRA_MAX} letters.`;
  if (!text(pr.affirmation, 240)) return 'Keep the line under 240 letters.';
  if (!text(pr.reading, 120)) return 'Keep the page to read under 120 letters.';
  return null;
}

/**
 * The assessment: the map (the short session's lines, the scale walked once, or an older client's seven placements), what weighs, the areas,
 * the days. The rules run here, not in the browser, and the answer carries the read-back the screen draws (`readBack`, never the device's own).
 */
session.post('/assessment', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const kind = oneOf(body.kind, ['onboard', 'monthly', 'quarterly', 'biannual'] as const, 'onboard');
  // The life plan's inputs (2026-11-29), each optional so an older client keeps working: the scale (the sixteen feelings, each with the
  // relationships where it shows up), the three examples, what matters most and how hard each area is, and the ideal day. Each is checked by
  // its one reader and refused out loud; nothing half-read is kept. Since 2026-11-30 the short session sends `sounds` instead of a map: what
  // weighs (up to three picks) and how often each line sounded like the person; the server turns them into the same placements.
  const sent = (v: unknown) => v !== undefined && v !== null;
  if (sent(body.sounds) && (sent(body.scale) || sent(body.examples) || (Array.isArray(body.placements) && body.placements.length > 0))) return c.json({ error: 'Send the lines or the map walk, not both.' }, 400);
  const problem = (sent(body.sounds) && soundsProblem(body.sounds)) || (sent(body.scale) && scaleProblem(body.scale)) || (sent(body.examples) && examplesProblem(body.examples)) || (sent(body.areas) && areaInputsProblem(body.areas)) || null;
  if (problem) return c.json({ error: problem }, 400);
  // An ideal day needs real times and 12 to 20 hours awake, so lights out typed as 11:00 for 11pm is refused, never ramped into the morning.
  const idealWhy = sent(body.idealDay) ? idealDayProblem(body.idealDay) : null;
  if (idealWhy) return c.json({ error: idealWhy }, 400);
  const idealDay = sent(body.idealDay) ? parseIdealDay(body.idealDay) : null;
  const sounds: Sounds | null = sent(body.sounds) ? parseSounds(body.sounds) : null;
  const scale: ScaleAnswers | null = sent(body.scale) ? parseScale(body.scale) : null;
  const examples: ExampleAnswers | null = sent(body.examples) ? parseExamples(body.examples) : null;
  const areas: AreaInputs | null = sent(body.areas) ? parseAreaInputs(body.areas) : null;
  let placements: Placement[] = [];
  if (sounds) {
    // Placed below, once the check before this one is read: the lines carry its placements forward where they say nothing new.
  } else if (scale) {
    // The scale: a relationship with no tick has no placement; the ticks become a core and a floor through placementFromPicks, the one rule.
    placements = placementsFromScale(scale);
  } else {
    for (const raw of Array.isArray(body.placements) ? body.placements : []) {
      const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      if (!isRelationshipKey(p.relationship)) continue;
      const core = num(p.core, null, 20, 540);
      const floor = num(p.floor, null, 20, 540);
      if (core === null || floor === null || !levelByValue(core) || !levelByValue(floor)) continue;
      placements.push({ relationship: p.relationship, core, floor, evidence: str(p.evidence, 500) });
    }
  }
  // "Not part of my life right now": love, teachers or faith, placed at Neutrality whatever was sent, and never suggested.
  const away = parseAway(body.away);
  for (const k of away) {
    const at = placements.findIndex((p) => p.relationship === k);
    if (at >= 0) placements[at] = awayPlacement(k);
    else placements.push(awayPlacement(k));
  }
  if (sounds) {
    // The lines place each relationship they say something of (placementsFromSounds), checked once the check before this one is read.
  } else if (scale) {
    if (!placements.some((p) => !away.includes(p.relationship))) return c.json({ error: 'Tick at least one feeling for one of the seven relationships.' }, 400);
  } else if (new Set(placements.map((p) => p.relationship)).size !== RELATIONSHIPS.length) return c.json({ error: 'place every one of the seven relationships' }, 400);
  // A placement at Inner light or higher whose three examples were marked keeps an evidence line only when two or more happen, so the
  // evidence rule (placementFlags) caps it at Acceptance otherwise, as it always did.
  placements = applyExamples(placements, examples);
  // The check before this one and Life's live signals, for the ranking kept with it and for what a later check did not ask. One round trip.
  const date = dateOf(undefined, user.timezone);
  // With the person's latest contract, whose monthly review moves on once this check is kept (2026-11-30, the life plan's step 5): in the
  // same turn, so still one round trip.
  // And, for a later check that sets a pillar aside, the onboard map's focus, which Daily's By context and Plan my week read (the review of
  // steps 5 and 6): the pillar leaves it in the same batch as the check, as PUT /away does. Still one round trip.
  // A check made with the lines (2026-11-30) reads the latest onboard row too, for the fears it carries forward; still the same turn. So does
  // any check that leaves the fears out (the round-11 verify pass: the deep path's map walk sends none, since they are named on the life map).
  const carryFears = sounds !== null || body.fears === undefined;
  // And whether a band stage is open (2026-12-01, round 12): someone the band finder placed takes it again, never the short session's lines,
  // which would write an onboard check over their band. Still the same turn.
  const [before, deal, onboard, banded] = await Promise.all([
    planReads(db, user, date, 1),
    db.prepare('SELECT id, next_monthly FROM contracts WHERE user_id = ? ORDER BY signed_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ id: string; next_monthly: string }>(),
    (kind !== 'onboard' && away.length) || carryFears ? db.prepare("SELECT id, focus_json, fears_json, real_day_json FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(user.id).first<{ id: string; focus_json: string; fears_json: string; real_day_json: string }>() : null,
    db.prepare('SELECT 1 AS yes FROM band_stages WHERE user_id = ? AND ended_at IS NULL LIMIT 1').bind(user.id).first<{ yes: number }>(),
  ]);
  if (banded) return c.json({ error: 'We changed how we find where you are. Open the strategy session again.', reason: 'band' }, 409);
  // The lines place each relationship not set aside that they say something of, carrying the check before this one forward where they say
  // nothing new (and never a false Up, placementsFromSounds): the same placements every reader of the map already reads.
  if (sounds) placements = placementsFromSounds(sounds, away, before.checks[0]?.placements ?? [], before.checks[0]?.away ?? []);
  // A relationship whose lines were all skipped, with no placement before, is not placed (the round-11 review); a check that places none the
  // person keeps (only a set-aside pillar's lines marked) is refused in words, so the map always holds one.
  const nothing = sounds ? soundsPlaceNothing(placements, away) : null;
  if (nothing) return c.json({ error: nothing }, 400);
  // A later check that sets a pillar aside takes it out of the onboard map's focus (never a new onboard check: its own focus is set below).
  const trimFocus = kind !== 'onboard' && away.length > 0 && onboard !== null;
  const onboardFocus = trimFocus ? json<RelationshipKey[]>(onboard?.focus_json ?? '[]', []) : [];
  const focusLeft = onboardFocus.filter((k) => !away.includes(k));
  // Fears and what weighs are named on the life map now (PUT /session/way), never in the session: a check made with the lines, or one that
  // leaves the fears out (Walk the whole map, onboard or monthly), carries the fears of the latest onboard check forward, so "Start again" and
  // the deep path never empty what the person named. Fears sent with a map walk (an older client) are kept as sent, an empty list as "none".
  const fears: Fear[] = readFears(carryFears ? json<unknown>(onboard?.fears_json ?? '[]', []) : body.fears);
  // What weighs, as the person named it. Any check that did not send it (no `insecurities` in the body), onboard or later, carries the newest
  // check's list forward (the round-11 verify pass: the walk's onboard check had emptied it), so an empty list on a check is always a real
  // "none" and the plan reads the newest check's own answer.
  const carried = body.insecurities === undefined;
  const named: unknown = carried ? before.checks[0]?.insecurities : body.insecurities;
  const insecurities: Insecurity[] = readInsecurities(named);
  // Scores: every slider is 0 to 10; a high relationship score over a low floor is settled by its three Courage examples when they were
  // marked, else by the older behaviour answer.
  const rawScores = (body.scores && typeof body.scores === 'object' ? body.scores : {}) as Record<string, unknown>;
  const behaviour = (body.behaviour && typeof body.behaviour === 'object' ? body.behaviour : {}) as Record<string, unknown>;
  const scores: Scores = {};
  const flagged = new Map(placements.map((p) => [p.relationship, placementFlags(p)]));
  for (const k of [...SCORECARD.health, ...SCORECARD.wealth, ...RELATIONSHIPS.map((r) => r.key)]) {
    const v = num(rawScores[k], null, 0, 10);
    if (v === null) continue;
    const floor = flagged.get(k as RelationshipKey)?.floor;
    scores[k] = floor === undefined ? v : settleWithExamples(v, floor, examples?.[k as RelationshipKey]?.courage, num(behaviour[k], null, 0, 7));
  }
  // A check made with the lines and no days sent (the round-11 review: "Start again" saves the lines before Your days) carries the last onboard
  // check's own day, never the default 8:30am and 12:30am the person never typed, which signing would build their routine from.
  const realDay = realDayOf(!sent(body.realDay) && sounds && onboard ? json<unknown>(onboard.real_day_json, null) : body.realDay);
  // The ranking at this moment, kept with the check (numbers only), so the history shows how it moved: the newest area inputs (this check's,
  // else an earlier one's), Life's live signals and this map's problem relationships.
  const inputs = areas ?? before.areas?.inputs ?? null;
  const problems = problemRelationships(placements, { picks: scale ? picksFromScale(scale) : undefined, insecurities, away });
  const ranks = areaPriority(inputs, { live: liveSignals(before.summary), problems });
  const id = newId();
  const now = nowIso();
  const kept = (v: unknown) => (v === null || v === undefined ? null : JSON.stringify(v));
  const check = { id, kind, at: now, placements, ranks: storedRanks(ranks), scale, examples, sounds, idealDay, insecurities, away };
  // The plan as it stands with this check, worked out from what was read before the write, so it costs no more trips.
  const planWith = (res: SessionResponse | null) =>
    lifePlanView({
      checks: [check, ...before.checks],
      areas: areas ? { checkId: id, at: now, inputs: areas } : before.areas,
      summary: before.summary,
      fallback: res?.assessment ? { insecurities: res.assessment.insecurities, idealDay: res.assessment.idealDay ?? null, away: res.assessment.away ?? [] } : undefined,
      checkCount: before.count + 1,
      dayOf: (at) => dayInZone(user.timezone, new Date(at)),
      monthly: res?.contract?.nextMonthly ?? null,
    });
  // One suggestion, one rule (suggestedFocus): a check with the new inputs (the scale or the areas) suggests every relationship that needs
  // work, any number (2026-11-29, the founder: "can be more than 2"), or the plan's own first pillars when none is below Courage; an older
  // client's seven placements keep pickFocus, floors under Courage first, two at most as that client always showed.
  const focus = scale || areas || sounds ? suggestedFocus(planWith(null), placements.map((p) => p.relationship).filter((k) => !away.includes(k))) : pickFocus(placements, insecurities, away);
  // The monthly check (2026-11-30, step 5): the next one is due thirty days after this check's own day, in the person's zone. The contract's
  // monthly review moves there, guarded on the date read so two checks at once move it once, and the reminder wakes at nine that day.
  const zone = user.timezone || DEFAULT_ZONE;
  const nextMonthly = shiftDate(dayInZone(zone, new Date(now)), RECHECK_DAYS);
  // One inbox note for each relationship that moved up since the check before, never one that moved down, on a fixed id per check.
  const ups = before.checks[0] ? moveUpNotes(movementBetween(before.checks[0], check)) : [];
  await db.batch([
    db
      .prepare('INSERT INTO assessments (id, user_id, kind, fears_json, insecurities_json, scores_json, real_day_json, focus_json, away_json, areas_json, scale_json, examples_json, ideal_day_json, area_rank_json, sounds_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, user.id, kind, JSON.stringify(fears), JSON.stringify(insecurities), JSON.stringify(scores), JSON.stringify(realDay), JSON.stringify(focus), JSON.stringify(away), kept(areas), kept(scale), kept(examples), kept(idealDay), JSON.stringify(storedRanks(ranks)), kept(sounds), now),
    ...placements.map((p) => db.prepare('INSERT INTO placements (id, assessment_id, user_id, relationship, core_level, floor_level, core_band, floor_band, evidence, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(newId(), id, user.id, p.relationship, p.core, p.floor, levelByValue(p.core)!.band, levelByValue(p.floor)!.band, p.evidence, now)),
    ...(deal ? [db.prepare('UPDATE contracts SET next_monthly = ? WHERE id = ? AND user_id = ? AND next_monthly = ?').bind(nextMonthly, deal.id, user.id, deal.next_monthly)] : []),
    // Guarded on the focus read, so a focus changed in another tab meanwhile is never written over.
    ...(trimFocus && onboard && focusLeft.length !== onboardFocus.length ? [db.prepare('UPDATE assessments SET focus_json = ? WHERE id = ? AND user_id = ? AND focus_json = ?').bind(JSON.stringify(focusLeft), onboard.id, user.id, onboard.focus_json)] : []),
    db.prepare('UPDATE users SET check_remind_at = ? WHERE id = ?').bind(checkRemindAt(nextMonthly, zone), user.id),
    ...ups.map((u) => noteStmt(db, { id: `life-up-${id}-${u.relationship}`, userId: user.id, kind: 'reminder', title: u.title, body: u.body, link: '/tower#life-map-moved' }, 'once')),
  ]);
  const res = await ownLatest(db, user, date, !viaAssistant(c));
  return c.json({ ...res, suggestedFocus: focus, plan: planWith(res), readBack: readBack(placements, sounds, away) }, 201);
});

/**
 * Set one optional pillar aside, or bring it back, on the latest map (from the life map under Pillars). Set aside, it sits at
 * Neutrality and leaves the focus; brought back, it keeps Neutrality until the person places it again. The Neutrality row is written
 * whether or not the map had one (a map walked as a scale has no row for a relationship it never ticked).
 * When a monthly check is newer than the onboard map, the choice reaches it too (2026-11-29), so the plan, which reads the newest check,
 * never suggests a pillar the life map shows set aside: there only its away list changes, and its placement stays the person's own answer,
 * so the movement never reads setting aside as progress (it skips a pillar away on either check) and bringing one back restores what they said.
 */
session.put('/away', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const k = parseAway([body.relationship])[0];
  if (!k) return c.json({ error: 'only love, teachers or faith can be set aside' }, 400);
  const [a, newest] = await Promise.all([
    db.prepare("SELECT * FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(user.id).first<ARow>(),
    db.prepare('SELECT id, away_json FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ id: string; away_json: string | null }>(),
  ]);
  if (!a) return c.json({ error: 'do the assessment first' }, 400);
  // A band row (2026-12-01, round 12): the band itself is never set aside, and another pillar set aside or brought back changes only the away
  // list. It holds no placements, so no Neutrality row is written, and its focus (the band and Yourself) never names Love, Teachers or Faith
  // unless one of them is the band.
  const bandRow = Boolean(a.band_check_id);
  if (bandRow && a.band === k) return c.json({ error: 'Your band cannot be set aside.' }, 409);
  const on = body.away === true;
  const toggled = (raw: string | null | undefined) => {
    const was = parseAway(json<unknown>(raw ?? '[]', []));
    return parseAway(on ? [...was, k] : was.filter((x) => x !== k));
  };
  const focus = json<RelationshipKey[]>(a.focus_json, []).filter((x) => !on || x !== k);
  const band = levelByValue(AWAY_LEVEL)!.band;
  await db.batch([
    db.prepare('UPDATE assessments SET away_json = ?, focus_json = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(toggled(a.away_json)), bandRow ? a.focus_json : JSON.stringify(focus), a.id, user.id),
    ...(on && !bandRow
      ? [
          db
            .prepare(
              "INSERT INTO placements (id, assessment_id, user_id, relationship, core_level, floor_level, core_band, floor_band, evidence, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?) ON CONFLICT (assessment_id, relationship) DO UPDATE SET core_level = excluded.core_level, floor_level = excluded.floor_level, core_band = excluded.core_band, floor_band = excluded.floor_band, evidence = '' WHERE placements.user_id = excluded.user_id",
            )
            .bind(newId(), a.id, user.id, k, AWAY_LEVEL, AWAY_LEVEL, band, band, nowIso()),
        ]
      : []),
    ...(newest && newest.id !== a.id ? [db.prepare('UPDATE assessments SET away_json = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(toggled(newest.away_json)), newest.id, user.id)] : []),
  ]);
  return c.json(await ownLatest(db, user, dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone), !viaAssistant(c)));
});

/**
 * Change the focus after a monthly check (2026-11-30, the life plan's step 5: "a monthly re-check that moves you to the next pillar or area"):
 * the pillars to work on now, any number of the newest map's own placed relationships (never one set aside or not placed), at least one, on
 * the onboard assessment that holds the confirmed focus. The person picks it; nothing moves by itself. The routine, practices and contract
 * stay as they were. `from` is the focus the screen read: a focus changed since (another tab, the life map) answers 409 with the one kept,
 * and the write is guarded on the stored words too, so two saves at once land once. Limit `prefs`.
 */
session.put('/focus', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  if (!Array.isArray(body.focus)) return c.json({ error: 'Send the pillars to focus on as a list.' }, 400);
  if (!Array.isArray(body.from)) return c.json({ error: 'Send the focus you read.' }, 400);
  const [a, newest] = await Promise.all([
    db.prepare("SELECT id, focus_json, away_json, band_check_id FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(user.id).first<{ id: string; focus_json: string; away_json: string | null; band_check_id: string | null }>(),
    newestCheckRead(db, user.id, user.timezone),
  ]);
  if (!a || !newest) return c.json({ error: 'do the assessment first' }, 400);
  // A band row's focus is the band and Yourself (2026-12-01, round 12): it changes only with a new run of the band finder.
  if (a.band_check_id) return c.json({ error: 'Your band sets your focus. Take the band finder again to change it.' }, 409);
  const placed = new Set(newest.placements.map((p) => p.relationship).filter((k) => !newest.away.includes(k)));
  const focus = [...new Set(body.focus.filter(isRelationshipKey))].filter((k) => placed.has(k));
  if (focus.length === 0) return c.json({ error: 'pick at least one pillar to focus on' }, 400);
  const kept = json<RelationshipKey[]>(a.focus_json, []);
  const read = [...new Set(body.from.filter(isRelationshipKey))];
  const same = (x: readonly string[], y: readonly string[]) => x.length === y.length && x.every((k) => y.includes(k));
  if (!same(read, kept)) return c.json({ error: 'changed', focus: kept }, 409);
  const wrote = await db.prepare('UPDATE assessments SET focus_json = ? WHERE id = ? AND user_id = ? AND focus_json = ?').bind(JSON.stringify(focus), a.id, user.id, a.focus_json).run();
  if (!wrote.meta.changes) return c.json({ error: 'changed', focus: kept }, 409);
  return c.json(await ownLatest(db, user, dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone), !viaAssistant(c)));
});

/**
 * Change the newest check (2026-11-30, the short strategy session). The short session saves the lines first (POST /session/assessment) and
 * draws the read-back from that answer (the lead's call: one source, never the device's own reading), so what comes after it (what matters
 * most, the days) and an answer said again ("Not quite", "Change my last answer") amend that same check here instead of making a second one.
 * Only the newest check and only the person's own; never an onboard check whose plan is signed (409: run the session again). Each part is
 * optional and refused out loud as POST does; one left out keeps what the check holds, and sending the lines replaces a walk and the other way
 * round. The placements are worked out again from the check before it, with the ranking, the suggested focus and the move-up notes (a stale
 * one goes, in the same batch). The write is guarded on every column it read, and each statement after it on the state it wrote, so two tabs
 * change it once (409 `changed`). Four round trips, as POST. Limit `setup`.
 */
session.put('/check', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const id = typeof body.id === 'string' ? body.id : '';
  if (!/^[\w-]{1,64}$/.test(id)) return c.json({ error: 'Send the check you are changing.' }, 400);
  const sent = (v: unknown) => v !== undefined && v !== null;
  if (sent(body.placements)) return c.json({ error: 'Run the session again to place each relationship.' }, 400);
  if (sent(body.sounds) && (sent(body.scale) || sent(body.examples))) return c.json({ error: 'Send the lines or the map walk, not both.' }, 400);
  if (body.away !== undefined && !Array.isArray(body.away)) return c.json({ error: 'Send the pillars set aside as a list.' }, 400);
  const problem =
    (sent(body.sounds) && soundsProblem(body.sounds)) ||
    (sent(body.scale) && scaleProblem(body.scale)) ||
    (sent(body.examples) && examplesProblem(body.examples)) ||
    (sent(body.areas) && areaInputsProblem(body.areas)) ||
    (sent(body.idealDay) && idealDayProblem(body.idealDay)) ||
    null;
  if (problem) return c.json({ error: problem }, 400);
  const mapSent = sent(body.sounds) || sent(body.scale) || sent(body.examples) || body.away !== undefined;
  if (!mapSent && !sent(body.areas) && !sent(body.idealDay) && !sent(body.realDay)) return c.json({ error: 'Send what you are changing.' }, 400);
  const date = dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone);
  // One turn, so one round trip: the newest two checks with Life's signals, the check itself, and whether a plan was signed on it.
  const [read, row, signed] = await Promise.all([
    planReads(db, user, date, 2),
    db.prepare('SELECT * FROM assessments WHERE id = ? AND user_id = ?').bind(id, user.id).first<ARow>(),
    db.prepare('SELECT id FROM contracts WHERE assessment_id = ? AND user_id = ? LIMIT 1').bind(id, user.id).first<{ id: string }>(),
  ]);
  if (!row) return c.json({ error: 'not found' }, 404);
  // Only the newest check changes: one kept since (another tab, a monthly check) reads as a change somewhere else.
  const stored = read.checks[0];
  if (!stored || stored.id !== row.id) return c.json({ error: 'changed' }, 409);
  if (row.kind === 'onboard' && signed) return c.json({ error: 'Your plan is signed. Run the session again from your life map to change it.' }, 409);
  // A band row (2026-12-01, round 12): only the days change here. Its map is the band (no placements, no lines), its areas change through
  // PUT /session/areas and its focus is the band and Yourself, so the focus, the ranks it kept and the move-up notes stay as they are.
  const bandRow = Boolean(row.band_check_id);
  if (bandRow && (mapSent || sent(body.areas))) return c.json({ error: 'On a band check, only your days change here.' }, 400);
  const before = read.checks[1] ?? null;
  const sounds: Sounds | null = sent(body.sounds) ? parseSounds(body.sounds) : sent(body.scale) ? null : (stored.sounds ?? null);
  const scale: ScaleAnswers | null = sent(body.scale) ? parseScale(body.scale) : sent(body.sounds) ? null : (stored.scale ?? null);
  const examples: ExampleAnswers | null = sent(body.sounds) ? null : sent(body.examples) ? parseExamples(body.examples) : sent(body.scale) ? null : (stored.examples ?? null);
  if (sent(body.examples) && !scale) return c.json({ error: 'Send the examples with the map walk.' }, 400);
  if (body.away !== undefined && !sounds && !scale) return c.json({ error: 'Run the session again to change this map.' }, 400);
  const away = Array.isArray(body.away) ? parseAway(body.away) : [...(stored.away ?? [])];
  // A pillar set aside on a later check leaves the onboard focus in the same batch (POST's trimFocus, PUT /away); this route keeps no such
  // trim, so it sets nothing new aside on a monthly check (the round-11 review): the life map's Part of your life? does that.
  if (row.kind !== 'onboard' && away.some((k) => !(stored.away ?? []).includes(k))) return c.json({ error: 'To set a pillar aside, use Part of your life? on your life map.' }, 400);
  let placements: Placement[] = stored.placements.map((p) => ({ ...p }));
  if (mapSent && sounds) {
    placements = placementsFromSounds(sounds, away, before?.placements ?? [], before?.away ?? []);
    const nothing = soundsPlaceNothing(placements, away);
    if (nothing) return c.json({ error: nothing }, 400);
  } else if (mapSent && scale) {
    placements = placementsFromScale(scale);
    for (const k of away) {
      const at = placements.findIndex((p) => p.relationship === k);
      if (at >= 0) placements[at] = awayPlacement(k);
      else placements.push(awayPlacement(k));
    }
    if (!placements.some((p) => !away.includes(p.relationship))) return c.json({ error: 'Tick at least one feeling for one of the seven relationships.' }, 400);
    placements = applyExamples(placements, examples);
  }
  const areas: AreaInputs | null = sent(body.areas) ? parseAreaInputs(body.areas) : parseAreaInputs(row.areas_json ?? null);
  const olderAreas = read.areas && read.areas.checkId !== row.id ? read.areas : null;
  const idealDay = sent(body.idealDay) ? parseIdealDay(body.idealDay) : parseIdealDay(row.ideal_day_json ?? null);
  const realDay = sent(body.realDay) ? realDayOf(body.realDay) : json<RealDay>(row.real_day_json, DEFAULT_REAL_DAY);
  const insecurities = stored.insecurities ?? [];
  const problems = problemRelationships(placements, { picks: scale ? picksFromScale(scale) : undefined, insecurities, away });
  const ranks = areaPriority(areas ?? olderAreas?.inputs ?? null, { live: liveSignals(read.summary), problems });
  const check = { id: row.id, kind: row.kind, at: row.created_at, placements, ranks: storedRanks(ranks), scale, examples, sounds, idealDay, insecurities, away, band: stored.band ?? null };
  const planWith = (res: SessionResponse | null) =>
    lifePlanView({
      checks: before ? [check, before] : [check],
      areas: areas ? { checkId: row.id, at: row.created_at, inputs: areas } : olderAreas,
      summary: read.summary,
      fallback: res?.assessment ? { insecurities: res.assessment.insecurities, idealDay: res.assessment.idealDay ?? null, away: res.assessment.away ?? [] } : undefined,
      checkCount: read.count,
      dayOf: (at) => dayInZone(user.timezone, new Date(at)),
      monthly: res?.contract?.nextMonthly ?? null,
    });
  const placed = placements.map((p) => p.relationship).filter((k) => !away.includes(k));
  const focus = !bandRow && (sounds || scale || areas) ? suggestedFocus(planWith(null), placed) : json<RelationshipKey[]>(row.focus_json, []);
  // The move-up notes follow the check as it is now: a move up it no longer shows goes, one it shows now is written or its words renewed.
  // None for a band row, whose map holds no levels to move.
  const ups = before && !bandRow ? moveUpNotes(movementBetween(before, check)) : [];
  const was = before && !bandRow ? moveUpNotes(movementBetween(before, stored)) : [];
  const stale = was.filter((w) => !ups.some((u) => u.relationship === w.relationship));
  const fresh = ups.filter((u) => !was.some((w) => w.relationship === u.relationship && w.title === u.title && w.body === u.body));
  const kept = (v: unknown) => (v === null || v === undefined ? null : JSON.stringify(v));
  const next = {
    away: JSON.stringify(away),
    areas: kept(areas),
    scale: kept(scale),
    examples: kept(examples),
    sounds: kept(sounds),
    ideal: kept(idealDay),
    real: JSON.stringify(realDay),
    // A band row keeps its focus, its ranks and its areas byte for byte, so only the days move.
    focus: bandRow ? row.focus_json : JSON.stringify(focus),
    ranks: bandRow ? (row.area_rank_json ?? null) : JSON.stringify(storedRanks(ranks)),
    ...(bandRow ? { away: row.away_json ?? JSON.stringify(away), areas: row.areas_json ?? null } : {}),
  };
  // 'Newest' and 'not signed' were checked when read; they hold at the write too (the round-11 review): a check kept in another tab, or a plan
  // signed on this onboard check, between the read and the batch leaves this one as it is (409), never rewritten with its notes. Read through
  // assessments_user (user_id, created_at) and the person's few contracts.
  const still = {
    sql: `NOT EXISTS (SELECT 1 FROM assessments n WHERE n.user_id = ? AND n.id != ? AND n.created_at >= ?)${row.kind === 'onboard' ? ' AND NOT EXISTS (SELECT 1 FROM contracts k WHERE k.assessment_id = ? AND k.user_id = ?)' : ''}`,
    bind: [user.id, row.id, row.created_at, ...(row.kind === 'onboard' ? [row.id, user.id] : [])],
  };
  // Each statement after the guarded update runs only while the check holds what this request wrote, and is still the newest and unsigned.
  const wrote = { sql: `EXISTS (SELECT 1 FROM assessments WHERE id = ? AND user_id = ? AND area_rank_json IS ? AND focus_json IS ? AND sounds_json IS ? AND scale_json IS ? AND examples_json IS ? AND away_json IS ?) AND ${still.sql}`, bind: [row.id, user.id, next.ranks, next.focus, next.sounds, next.scale, next.examples, next.away, ...still.bind] };
  const now = nowIso();
  const out = await db.batch([
    db
      .prepare(
        `UPDATE assessments SET away_json = ?, areas_json = ?, scale_json = ?, examples_json = ?, sounds_json = ?, ideal_day_json = ?, real_day_json = ?, focus_json = ?, area_rank_json = ? WHERE id = ? AND user_id = ? AND away_json IS ? AND areas_json IS ? AND scale_json IS ? AND examples_json IS ? AND sounds_json IS ? AND ideal_day_json IS ? AND real_day_json IS ? AND focus_json IS ? AND area_rank_json IS ? AND ${still.sql}`,
      )
      .bind(next.away, next.areas, next.scale, next.examples, next.sounds, next.ideal, next.real, next.focus, next.ranks, row.id, user.id, row.away_json ?? null, row.areas_json ?? null, row.scale_json ?? null, row.examples_json ?? null, row.sounds_json ?? null, row.ideal_day_json ?? null, row.real_day_json, row.focus_json, row.area_rank_json ?? null, ...still.bind),
    ...(mapSent
      ? placements.map((p) =>
          db
            .prepare(
              `INSERT INTO placements (id, assessment_id, user_id, relationship, core_level, floor_level, core_band, floor_band, evidence, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${wrote.sql} ON CONFLICT (assessment_id, relationship) DO UPDATE SET core_level = excluded.core_level, floor_level = excluded.floor_level, core_band = excluded.core_band, floor_band = excluded.floor_band, evidence = excluded.evidence WHERE placements.user_id = excluded.user_id`,
            )
            .bind(newId(), row.id, user.id, p.relationship, p.core, p.floor, levelByValue(p.core)!.band, levelByValue(p.floor)!.band, p.evidence, now, ...wrote.bind),
        )
      : []),
    // A walk said again may leave a relationship with no tick: its old placement goes with the old ticks.
    ...(mapSent && placements.length < RELATIONSHIPS.length
      ? [db.prepare(`DELETE FROM placements WHERE assessment_id = ? AND user_id = ? AND relationship NOT IN (${placements.map(() => '?').join(', ')}) AND ${wrote.sql}`).bind(row.id, user.id, ...placements.map((p) => p.relationship), ...wrote.bind)]
      : []),
    ...stale.map((u) => db.prepare(`DELETE FROM notifications WHERE id = ? AND user_id = ? AND ${wrote.sql}`).bind(`life-up-${row.id}-${u.relationship}`, user.id, ...wrote.bind)),
    ...fresh.map((u) => noteStmt(db, { id: `life-up-${row.id}-${u.relationship}`, userId: user.id, kind: 'reminder', title: u.title, body: u.body, link: '/tower#life-map-moved' }, 'renew', wrote)),
  ]);
  if (!out[0]?.meta.changes) return c.json({ error: 'changed' }, 409);
  const res = await ownLatest(db, user, date, !viaAssistant(c));
  return c.json({ ...res, suggestedFocus: focus, plan: planWith(res), readBack: readBack(placements, sounds, away) });
});

/**
 * Change the practices from the life map (2026-11-30, the short strategy session: they left the session for "Change my practices" under Your
 * routine): the latest routine's mantra, breathing, line and page, read by the same reader as POST /session/plan and refused out loud
 * (`practicesProblem`). Owner only in every statement; guarded on the practices the form read (`from`) and on the read here, so a tab opened
 * before another tab saved answers 409 `changed`. Limit `prefs`.
 */
session.put('/practices', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const problem = practicesProblem(body.practices);
  if (problem) return c.json({ error: problem }, 400);
  const [r, a] = await Promise.all([
    db.prepare('SELECT id, practices_json FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id).first<{ id: string; practices_json: string }>(),
    db.prepare("SELECT focus_json FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(user.id).first<{ focus_json: string }>(),
  ]);
  if (!r) return c.json({ error: 'Run the strategy session first.' }, 400);
  const focus = json<RelationshipKey[]>(a?.focus_json ?? '[]', []);
  // What the form read (`from`, the verify pass of 2026-11-30): a tab opened before another tab saved sends older practices, so it answers
  // 409 and reads them again instead of writing over that save. Both sides go through the one reader, so a key's order never counts. A body
  // without `from` (an older tab) is guarded only on the read below.
  if (body.from !== undefined) {
    if (practicesProblem(body.from)) return c.json({ error: 'Send the practices you read.' }, 400);
    if (JSON.stringify(readPractices(body.from, focus)) !== JSON.stringify(readPractices(json<unknown>(r.practices_json, {}), focus))) return c.json({ error: 'changed' }, 409);
  }
  const practices = readPractices(body.practices, focus);
  const wrote = await db.prepare('UPDATE routines SET practices_json = ? WHERE id = ? AND user_id = ? AND practices_json = ?').bind(JSON.stringify(practices), r.id, user.id, r.practices_json).run();
  if (!wrote.meta.changes) return c.json({ error: 'changed' }, 409);
  return c.json(await ownLatest(db, user, dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone), !viaAssistant(c)));
});

/**
 * Name what holds you back, from the life map (2026-11-30, the short strategy session: fears and what weighs left the session for the life
 * map's What gets in the way). The onboard check's fears and what weighs, and the newest check's what weighs when it is a later one (the plan
 * reads the newest), in one batch. Each list is optional (one left out stays as it is) and refused out loud (`wayProblem`). Owner only in
 * every statement; guarded on both lists as the form read them (`from`) and on the read here, so a tab opened before another tab saved
 * answers 409 `changed`. Limit `prefs`.
 */
session.put('/way', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  if (body.fears === undefined && body.insecurities === undefined) return c.json({ error: 'Send what holds you back, what weighs on you, or both.' }, 400);
  const problem = (body.fears !== undefined && wayProblem(body.fears, 'fears')) || (body.insecurities !== undefined && wayProblem(body.insecurities, 'insecurities')) || null;
  if (problem) return c.json({ error: problem }, 400);
  const [a, newest] = await Promise.all([
    db.prepare("SELECT id, fears_json, insecurities_json FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(user.id).first<{ id: string; fears_json: string; insecurities_json: string }>(),
    db.prepare('SELECT id, insecurities_json FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ id: string; insecurities_json: string }>(),
  ]);
  if (!a) return c.json({ error: 'Do the strategy session first.' }, 400);
  // Both lists as the form read them (`from`, the verify pass of 2026-11-30): a tab opened before another tab saved answers 409 and reads
  // them again. Compared through the readers, so a key's order never counts; a body without `from` is guarded only on the read above.
  if (body.from !== undefined) {
    const f = (body.from && typeof body.from === 'object' && !Array.isArray(body.from) ? body.from : {}) as Record<string, unknown>;
    if (!Array.isArray(f.fears) || !Array.isArray(f.insecurities)) return c.json({ error: 'Send both lists as you read them.' }, 400);
    const same =
      JSON.stringify(readFears(f.fears)) === JSON.stringify(readFears(json<unknown>(a.fears_json, []))) &&
      JSON.stringify(readInsecurities(f.insecurities)) === JSON.stringify(readInsecurities(json<unknown>(a.insecurities_json, [])));
    if (!same) return c.json({ error: 'changed' }, 409);
  }
  const fears = body.fears !== undefined ? JSON.stringify(readFears(body.fears)) : a.fears_json;
  const insecurities = body.insecurities !== undefined ? JSON.stringify(readInsecurities(body.insecurities)) : a.insecurities_json;
  const out = await db.batch([
    db.prepare('UPDATE assessments SET fears_json = ?, insecurities_json = ? WHERE id = ? AND user_id = ? AND fears_json = ? AND insecurities_json = ?').bind(fears, insecurities, a.id, user.id, a.fears_json, a.insecurities_json),
    ...(body.insecurities !== undefined && newest && newest.id !== a.id
      ? [db.prepare('UPDATE assessments SET insecurities_json = ? WHERE id = ? AND user_id = ? AND insecurities_json = ? AND changes() = 1').bind(insecurities, newest.id, user.id, newest.insecurities_json)]
      : []),
  ]);
  if (!out[0]?.meta.changes) return c.json({ error: 'changed' }, 409);
  return c.json(await ownLatest(db, user, dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone), !viaAssistant(c)));
});

/**
 * Change the order of the five areas, and how hard each is, at any time, a signed plan included (2026-12-01, the founder: "i cant change the
 * order in the strategy session right now"; his answer 3: the five areas are reorderable and the person's order sticks). PUT /session/check
 * refuses an onboard check once its plan is signed, so this door writes only the area inputs (`areas_json`): on the check the plan reads them
 * from (the newest that holds them, `planReads`), else the newest onboard check. Nothing else of the check moves: the ranks it kept
 * (`area_rank_json`) stay as they were that day, like its other numbers, while the plan's live ranking (GET /session?plan=1) reads the new
 * order at once and the next check keeps it. An order left out or empty keeps the order kept (the one tap); a struggle left out keeps the
 * ratings. `from` is what the screen read (the plan's `inputs.areas`, or null): a change since, in another tab or a newer check, answers 409
 * `changed` with what is kept, and the write is guarded on the stored words and on no newer check holding area inputs. Owner only in every
 * statement, never a call AI chat makes. Two round trips. Limit `prefs`.
 */
session.put('/areas', async (c) => {
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot change your order of the five areas.' }, 403);
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  // `{ band: true, from }` (2026-12-01, round 12) puts back the order suggested from the person's band ("Use the order from your band").
  const useBand = body.band === true;
  if (!useBand && body.order === undefined && body.struggle === undefined) return c.json({ error: 'Send your order of the five areas, how hard each one is, or both.' }, 400);
  const problem = useBand ? null : areaInputsProblem({ order: body.order ?? [], struggle: body.struggle ?? {} });
  if (problem) return c.json({ error: problem }, 400);
  if (body.from === undefined || (body.from !== null && areaInputsProblem(body.from))) return c.json({ error: 'Send the order you read.' }, 400);
  type AreasRow = { id: string; created_at: string; areas_json: string | null; band: string | null };
  const [withAreas, onboard] = await Promise.all([
    db.prepare('SELECT id, created_at, areas_json, band FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<AreasRow>(),
    db.prepare("SELECT id, created_at, areas_json, band FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC, rowid DESC LIMIT 1").bind(user.id).first<AreasRow>(),
  ]);
  const target = withAreas ?? onboard;
  if (!target) return c.json({ error: 'Do the strategy session first.' }, 400);
  // parseAreaInputs keeps the order as given and the ratings in the five's one order, so the same answer is always the same words.
  const stored = parseAreaInputs(target.areas_json ?? null);
  const said = (a: AreaInputs | null) => JSON.stringify(a ?? null);
  if (said(body.from === null ? null : parseAreaInputs(body.from)) !== said(stored)) return c.json({ error: 'changed', areas: stored }, 409);
  // The band's suggestion (`source: 'band'`, the contract's 5.1) holds until the person moves an area: an empty or missing order (a struggle
  // only, or Keep this order) keeps it, a sent order of five is the person's own and sticks, and `{ band: true }` puts the suggestion back,
  // only on a row the band finder made.
  let next: AreaInputs;
  if (useBand) {
    if (!isBandKey(target.band)) return c.json({ error: 'That order did not come from your band.' }, 400);
    next = parseAreaInputs({ order: areasFromBand(target.band), struggle: stored?.struggle ?? {}, source: 'band' }) ?? { order: areasFromBand(target.band), struggle: {}, source: 'band' };
  } else {
    const sent = parseAreaInputs({ order: body.order ?? [], struggle: body.struggle ?? {} });
    const order = sent?.order.length ? sent.order : (stored?.order ?? []);
    const struggle = body.struggle === undefined ? (stored?.struggle ?? {}) : (sent?.struggle ?? {});
    const keepBand = stored?.source === 'band' && !sent?.order.length;
    next = parseAreaInputs({ order, struggle, ...(keepBand ? { source: 'band' } : {}) }) ?? { order: [], struggle: {} };
  }
  const wrote = await db
    .prepare('UPDATE assessments SET areas_json = ? WHERE id = ? AND user_id = ? AND areas_json IS ? AND NOT EXISTS (SELECT 1 FROM assessments n WHERE n.user_id = ? AND n.id != ? AND n.areas_json IS NOT NULL AND n.created_at >= ?)')
    .bind(JSON.stringify(next), target.id, user.id, target.areas_json ?? null, user.id, target.id, target.created_at)
    .run();
  if (!wrote.meta.changes) {
    // Changed between the read and the write: answer with what the plan reads now.
    const now = await db.prepare('SELECT areas_json FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ areas_json: string }>();
    return c.json({ error: 'changed', areas: parseAreaInputs(now?.areas_json ?? null) }, 409);
  }
  return c.json({ areas: next });
});

/** The plan: the focus the person settled on, the routine ramped from their day, the practices, and the signed contract. */
session.post('/plan', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const a = await db.prepare("SELECT * FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC LIMIT 1").bind(user.id).first<ARow>();
  if (!a) return c.json({ error: 'do the assessment first' }, 400);
  const ps = await db.prepare('SELECT relationship, core_level, floor_level, evidence FROM placements WHERE assessment_id = ?').bind(a.id).all<PRow>();
  const placements: Placement[] = ps.results.map((p) => ({ relationship: p.relationship, core: p.core_level, floor: p.floor_level, evidence: p.evidence }));
  // The focus is the person's pick, any number of their own placed relationships (2026-11-29, the founder: the relationships that need work
  // "can be more than 2"; two at most before), never one set aside, at least one. A floor under Courage is only where the session suggests
  // starting. A key that is not placed on this map (a scale map leaves out a relationship with no tick) or is set aside is left out.
  const away = parseAway(json<unknown>(a.away_json ?? '[]', []));
  // A band row (2026-12-01, round 12): the focus is the band and Yourself, signed as it stands; nothing else is offered, and the row holds no
  // placements, so the placed-relationship filter does not apply.
  const bandOfRow = isBandKey(a.band) && a.band_check_id ? a.band : null;
  if (bandOfRow && !focusIsBand(Array.isArray(body.focus) ? body.focus : [], bandOfRow)) return c.json({ error: 'Your band sets the focus. Sign it as it stands.' }, 400);
  const placed = new Set(placements.map((p) => p.relationship).filter((k) => !away.includes(k)));
  const focus = bandOfRow ? bandFocus(bandOfRow) : [...new Set((Array.isArray(body.focus) ? body.focus : []).filter(isRelationshipKey))].filter((k) => placed.has(k));
  if (focus.length === 0) return c.json({ error: 'pick at least one pillar to focus on' }, 400);
  const realDay = json<RealDay>(a.real_day_json, DEFAULT_REAL_DAY);
  // Built from the last day as it went; the weekly check later moves it toward the person's own ideal day when they gave one.
  // A band row's notes never name the map, which a band user does not have (fix-b1). Its general morning carries the band's practice by its
  // label after the breathing rounds (2026-12-01, round 12, workflow C: "Family’s practice", never the practice's words; Daily reads them).
  const routine: Routine = routineFor(realDay, 0, focus, bandOfRow ? [] : placements, parseIdealDay(a.ideal_day_json ?? null), { band: bandOfRow !== null, practice: bandOfRow ? practiceLabel(bandOfRow) : null });
  const practices = readPractices(body.practices, focus);
  const ct = (body.contract && typeof body.contract === 'object' ? body.contract : {}) as Record<string, unknown>;
  const signedName = str(ct.signedName, 80);
  if (!signedName) return c.json({ error: 'type your name to sign' }, 400);
  const today = dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone);
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const nextWeekly = shiftDate(today, dow === 0 ? 7 : 7 - dow);
  const nextMonthly = shiftDate(today, 30);
  const checkinTime = time(ct.checkinTime, '21:00');
  const now = nowIso();
  await db.batch([
    db.prepare('UPDATE assessments SET focus_json = ? WHERE id = ?').bind(JSON.stringify(focus), a.id),
    db.prepare('INSERT INTO routines (id, user_id, assessment_id, ramp_step, general_json, exceptional_json, practices_json, created_at) VALUES (?, ?, ?, 0, ?, ?, ?, ?)').bind(newId(), user.id, a.id, JSON.stringify(routine.general), JSON.stringify(routine.exceptional), JSON.stringify(practices), now),
    // The weekly check reads only the newest contract: the older ones stop being read, and the new one is read once its first Sunday is over.
    db.prepare('UPDATE contracts SET ramp_at = NULL WHERE user_id = ? AND ramp_at IS NOT NULL').bind(user.id),
    db.prepare('INSERT INTO contracts (id, user_id, assessment_id, min_days, checkin_time, penalty, next_weekly, next_monthly, signed_name, signed_at, ramp_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(newId(), user.id, a.id, num(ct.minDays, CONTRACT_MIN_DAYS_DEFAULT, 1, 7) ?? CONTRACT_MIN_DAYS_DEFAULT, checkinTime, oneOf(ct.penalty, PENALTIES.map((p) => p.key) as unknown as readonly Contract['penalty'][], 'streak'), nextWeekly, nextMonthly, signedName, now, rampAtFor(nextWeekly, user.timezone)),
    // The contract's check-in time is the daily reminder: one time, one place. Its monthly review is when the monthly check's reminder
    // wakes, at nine that day in the person's zone (2026-11-30, step 5).
    // A band user (2026-12-01, round 12, workflow C) is reminded as anyone is, and first looked at on the halfway day's nine, so the halfway
    // note can go (lifeChecks.ts; the lead's call 15), then the due day's.
    db.prepare('UPDATE users SET reminder_time = ?, check_remind_at = ? WHERE id = ?').bind(checkinTime, checkRemindAt(bandOfRow ? halfwayDay(nextMonthly) : nextMonthly, user.timezone || DEFAULT_ZONE), user.id),
  ]);
  return c.json(await ownLatest(db, user, today, !viaAssistant(c)), 201);
});

/**
 * Change my deal (2026-12-01, round 12, workflow B's settled question; C-CONTRACT 4.5): the days a week, the check-in time and what a short
 * week costs, on the latest contract, and nothing else. It never signs the plan again, never makes a new routine and never touches the
 * routine streak (`weeks_kept`), the signing, the next weekly or monthly review or the weekly check's `ramp_at`; a change applies from the
 * next weekly check. Each value is checked out loud (a 400 in words, never a quiet default). `from` is the deal the screen read: a deal
 * changed somewhere else since answers 409 `changed` with the deal as it stands, and the two writes ride one batch, the reminder's guarded on
 * the new deal being there, so a lost race moves neither. Two round trips; owner only; never AI chat; limit `prefs`.
 */
const DEAL_DAYS_PROBLEM = 'Pick from 1 to 7 days a week.';
const DEAL_TIME_PROBLEM = 'Pick a check-in time.';
const DEAL_PENALTY_PROBLEM = 'Pick what a short week costs.';
function dealOf(v: unknown): { minDays: number; checkinTime: string; penalty: Contract['penalty'] } | string {
  const o = (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
  const minDays = o.minDays;
  if (typeof minDays !== 'number' || !Number.isInteger(minDays) || minDays < 1 || minDays > 7) return DEAL_DAYS_PROBLEM;
  if (typeof o.checkinTime !== 'string' || !TIME_RE.test(o.checkinTime)) return DEAL_TIME_PROBLEM;
  const penalty = typeof o.penalty === 'string' ? PENALTIES.find((p) => p.key === o.penalty)?.key : undefined;
  if (!penalty) return DEAL_PENALTY_PROBLEM;
  return { minDays, checkinTime: o.checkinTime, penalty };
}
session.put('/contract', async (c) => {
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot change your deal.' }, 403);
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const next = dealOf(body);
  if (typeof next === 'string') return c.json({ error: next }, 400);
  const from = dealOf(body.from);
  if (typeof from === 'string') return c.json({ error: 'Send the deal you read as from.' }, 400);
  const date = dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone);
  const LATEST = 'SELECT id, min_days, checkin_time, penalty, next_weekly, next_monthly, signed_name, signed_at, weeks_kept, last_week_json FROM contracts WHERE user_id = ? ORDER BY signed_at DESC, rowid DESC LIMIT 1';
  const shown = (k: CRow & { id: string }): Contract => {
    const reviews = nextReviews(k.next_weekly, k.next_monthly, date);
    return { minDays: k.min_days, checkinTime: k.checkin_time, penalty: k.penalty, nextWeekly: reviews.weekly, nextMonthly: reviews.monthly, monthlyDue: k.next_monthly, signedName: k.signed_name, signedAt: k.signed_at, weeksKept: k.weeks_kept ?? 0, lastWeek: parseRoutineWeek(k.last_week_json ?? null) };
  };
  const k = await db.prepare(LATEST).bind(user.id).first<CRow & { id: string }>();
  if (!k) return c.json({ error: 'Sign your plan first.' }, 400);
  if (k.min_days !== from.minDays || k.checkin_time !== from.checkinTime || k.penalty !== from.penalty) return c.json({ error: 'changed', contract: shown(k) }, 409);
  const out = await db.batch([
    db
      .prepare('UPDATE contracts SET min_days = ?, checkin_time = ?, penalty = ? WHERE id = ? AND user_id = ? AND min_days = ? AND checkin_time = ? AND penalty = ?')
      .bind(next.minDays, next.checkinTime, next.penalty, k.id, user.id, from.minDays, from.checkinTime, from.penalty),
    // The check-in time is the daily reminder (one time, one place, as at signing), moved only while the new deal is the one stored.
    db
      .prepare('UPDATE users SET reminder_time = ? WHERE id = ? AND EXISTS (SELECT 1 FROM contracts WHERE id = ? AND user_id = ? AND min_days = ? AND checkin_time = ? AND penalty = ?)')
      .bind(next.checkinTime, user.id, k.id, user.id, next.minDays, next.checkinTime, next.penalty),
  ]);
  if (!out[0]?.meta.changes) {
    // Changed between the read and the write: answer with the deal as it stands now.
    const now = await db.prepare(LATEST).bind(user.id).first<CRow & { id: string }>();
    return c.json({ error: 'changed', contract: now ? shown(now) : null }, 409);
  }
  return c.json({ contract: shown({ ...k, min_days: next.minDays, checkin_time: next.checkinTime, penalty: next.penalty }) });
});

/** A day of the routine: which morning steps were done. Done only when every step of that day type is ticked. */
/** Edit the routine: each block's times, the morning steps and their minutes, and a note per block, through parseRoutineBlocks. */
session.patch('/routine', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const r = await db.prepare('SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id).first<RRow>();
  if (!r) return c.json({ error: 'no routine yet; run the strategy session first' }, 400);
  // The saved routine is put right first, so a save never writes a block that runs backwards back.
  const { general, exceptional } = routineRead(r);
  const next = {
    general: body.general === undefined ? general : parseRoutineBlocks(body.general, general),
    exceptional: body.exceptional === undefined ? exceptional : parseRoutineBlocks(body.exceptional, exceptional),
  };
  // An edit that makes Food and water, People or Learning end before it starts is refused in words, and nothing is saved.
  const problem = (body.general !== undefined && routineTimesProblem(next.general)) || (body.exceptional !== undefined && routineTimesProblem(next.exceptional)) || null;
  if (problem) return c.json({ error: problem }, 400);
  await db.prepare('UPDATE routines SET general_json = ?, exceptional_json = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(next.general), JSON.stringify(next.exceptional), r.id, user.id).run();
  return c.json(await ownLatest(db, user, dateOf(typeof body.date === 'string' ? body.date : undefined, user.timezone), !viaAssistant(c)));
});

session.post('/day', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  // Any past day, never one still to come (routineDayProblem); a body with no day ticks the person's own today.
  if (body.date !== undefined) {
    const problem = routineDayProblem(body.date, body.today, user.timezone, startDay(user.created_at, user.timezone));
    if (problem) return c.json({ error: problem }, 400);
  }
  const day = typeof body.date === 'string' ? body.date : localDay(user.timezone);
  const dayType = oneOf(body.dayType, ['general', 'exceptional'] as const, 'general');
  const r = await db.prepare('SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id).first<RRow>();
  if (!r) return c.json({ error: 'no routine yet; run the strategy session first' }, 400);
  const blocks = json<RoutineBlock[]>(dayType === 'general' ? r.general_json : r.exceptional_json, []);
  const morning = blocks.find((b) => b.key === 'morning')?.steps ?? [];
  const steps = (Array.isArray(body.steps) ? body.steps : []).filter((s): s is string => typeof s === 'string' && morning.includes(s));
  const done = morning.length > 0 && morning.every((s) => steps.includes(s)) ? 1 : 0;
  // The other blocks ticked that day: only keys this day type has, never the morning. A body with no `blocks` (the assistant's
  // tick_routine, an older tab) leaves the day's block ticks as they are.
  const others = new Set(blocks.filter((b) => b.key !== 'morning').map((b) => b.key));
  const sentBlocks = Array.isArray(body.blocks) ? [...new Set(body.blocks.filter((k): k is BlockKey => typeof k === 'string' && others.has(k as BlockKey)))] : null;
  await db
    .prepare(
      `INSERT INTO routine_days (user_id, day, day_type, steps_json, blocks_json, done, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, day) DO UPDATE SET day_type = excluded.day_type, steps_json = excluded.steps_json, done = excluded.done, updated_at = excluded.updated_at${sentBlocks ? ', blocks_json = excluded.blocks_json' : ''}`,
    )
    .bind(user.id, day, dayType, JSON.stringify(steps), JSON.stringify(sentBlocks ?? []), done, nowIso())
    .run();
  return c.json(await ownLatest(db, user, day, !viaAssistant(c)));
});

/**
 * Change one routine day that was ticked (2026-11-14, All tables, the owner's own; any past day, never one still to come). What a cell can hold:
 * `done` (the morning: every step of that day's kind ticked, or none, the other blocks as they were) and `dayType` (counted as a normal or an
 * exceptional day; the ticks kept are those the new kind has, as the routine reads now). Owner only, in the statement; guarded on the row as it
 * was read, so two tabs change it once (409 for the second). It pays nothing, as ticking never did. Limit `prefs`.
 */
session.patch('/day/:date', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const date = c.req.param('date');
  const body = await objectBody<Record<string, unknown>>(c);
  const problem = routineDayProblem(date, body.today, user.timezone, startDay(user.created_at, user.timezone));
  if (problem) return c.json({ error: problem }, 400);
  if (body.done !== undefined && typeof body.done !== 'boolean') return c.json({ error: 'Pick yes or no.' }, 400);
  if (body.dayType !== undefined && body.dayType !== 'general' && body.dayType !== 'exceptional') return c.json({ error: 'Pick a normal day or an exceptional day.' }, 400);
  if (body.done === undefined && body.dayType === undefined) return c.json({ error: 'Send whether the morning was done, or the kind of day.' }, 400);
  const [row, r] = await Promise.all([
    db.prepare('SELECT day, day_type, steps_json, blocks_json, done, updated_at FROM routine_days WHERE user_id = ? AND day = ?').bind(user.id, date).first<DRow & { updated_at: string }>(),
    db.prepare('SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id).first<RRow>(),
  ]);
  if (!row) return c.json({ error: 'not found' }, 404);
  if (!r) return c.json({ error: 'no routine yet; run the strategy session first' }, 400);
  const dayType = (body.dayType as RoutineDay['dayType'] | undefined) ?? row.day_type;
  const blocks = json<RoutineBlock[]>(dayType === 'general' ? r.general_json : r.exceptional_json, []);
  const morning = blocks.find((b) => b.key === 'morning')?.steps ?? [];
  if (body.done === true && morning.length === 0) return c.json({ error: 'That kind of day has no morning steps to tick.' }, 400);
  const others = new Set(blocks.filter((b) => b.key !== 'morning').map((b) => b.key));
  const kept = json<unknown[]>(row.steps_json, []).filter((s): s is string => typeof s === 'string' && morning.includes(s));
  const steps = body.done === true ? [...morning] : body.done === false ? [] : kept;
  const ticked = json<unknown[]>(row.blocks_json, []).filter((k): k is BlockKey => typeof k === 'string' && others.has(k as BlockKey));
  const done = morning.length > 0 && morning.every((s) => steps.includes(s)) ? 1 : 0;
  const res = await db
    .prepare('UPDATE routine_days SET day_type = ?, steps_json = ?, blocks_json = ?, done = ?, updated_at = ? WHERE user_id = ? AND day = ? AND updated_at = ?')
    .bind(dayType, JSON.stringify(steps), JSON.stringify(ticked), done, nowIso(), user.id, date, row.updated_at)
    .run();
  if (!res.meta.changes) return c.json({ error: 'It changed somewhere else just now. Look again and change it then.' }, 409);
  return c.json({ day: { day: date, dayType, steps, blocks: ticked, done: done === 1 } satisfies RoutineDay });
});

/**
 * Clear one routine day (2026-11-14, All tables, the owner's own): its ticks go, any past day, never one still to come (the device's today in
 * `?day=`). It paid nothing, so nothing is taken back; the week it sits in counts it as not done. Owner only, in the statement; a second send
 * answers 404. Limit `prefs`.
 */
session.delete('/day/:date', async (c) => {
  const user = c.get('user');
  const date = c.req.param('date');
  const problem = routineDayProblem(date, c.req.query('day'), user.timezone);
  if (problem) return c.json({ error: problem }, 400);
  const res = await c.env.DB.prepare('DELETE FROM routine_days WHERE user_id = ? AND day = ?').bind(user.id, date).run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});
