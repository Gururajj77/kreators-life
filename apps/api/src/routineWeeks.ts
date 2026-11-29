import {
  DATE_PATTERN,
  DEFAULT_ZONE,
  judgeRoutineWeek,
  parseIdealDay,
  parseRoutineWeek,
  PENALTIES,
  rampRoutineBlocks,
  routineWeekToJudge,
  routineWeekWhole,
  routineWeekWords,
  zonedToUtc,
  type PenaltyKey,
  type RoutineBlock,
  type RoutineWeek,
} from '@kreators/shared';
import { dayInZone, noteStmt, shiftDate, startDay } from './db';
import type { Turn } from './cronTick';

/**
 * The strategy session's weekly check (2026-11-29, the founder: "build them"), a job in the cron's list. Owner only: each person's own
 * latest contract, routine and routine days, and a note to them alone.
 *
 * Once a person's Sunday is over in their zone (`contracts.ramp_at`), the week to it, Monday to Sunday, is read: the days the morning routine
 * was done (`routine_days.done`, every step ticked) against the contract's days. `judgeRoutineWeek` in shared is the one rule. A kept week
 * moves wake-up and lights-out thirty minutes toward the person's own ideal day (2026-11-29; 6:30am and 11:30pm when they gave none) on both kinds
 * of day (`rampRoutineBlocks`, never past them) and adds one to the routine streak; a short week moves nothing and costs what its choice
 * says (`PENALTIES`: the streak back to zero, or nothing more; a coach's list reads it in coaching.ts). The contract keeps what was found (`last_week_json`) and the next Sunday.
 *
 * One batch a person, each statement safe to run twice: the routine moves only from the exact words that were read and only while the
 * contract still waits on that week, the contract moves on only from the `ramp_at` it was read with (the claim, so a week is read once),
 * and the note has a fixed id (`routine-week-<user>-<sunday>`) and lands only with the claim, saying what the routine now holds. A week
 * more than a week gone is never read late (`routineWeekToJudge`). A row that is not the person's latest contract (one signed by a Worker
 * that did not know these columns, between the migration and the deploy or in a rollback) is never judged: its ramp_at is cleared and the
 * latest one's set from its own Sunday.
 */

/** People a tick reads: all in one read with their stored week's days, then up to four statements each, so this stays well inside a tick's share. */
const A_TICK = 50;
/** A contract signed this long ago with nothing read yet is one from before the check; its first empty week is read without a note. */
const NEW_CONTRACT_DAYS = 14;
/** Statements in one batch, as the tick's own `send` packs them. */
const PER_BATCH = 50;

/** The instant a day is over in a zone: the next midnight there. A zone the runtime does not know reads as UTC. */
export function rampAtFor(weekEnd: string, zone: string | null | undefined): string {
  return zonedToUtc(shiftDate(weekEnd, 1), 0, zone || DEFAULT_ZONE).toISOString();
}

/** A time for a note's sentence, in the app's own 12-hour words ("7:30am"); the screens write times in the person's own format. */
function noteClock(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}

const blocksOf = (raw: string | null): RoutineBlock[] => {
  try {
    const v = JSON.parse(raw || '[]') as unknown;
    return Array.isArray(v) ? (v as RoutineBlock[]) : [];
  } catch {
    return [];
  }
};

interface Due {
  id: string;
  user_id: string;
  min_days: number;
  penalty: string;
  next_weekly: string;
  ramp_at: string;
  weeks_kept: number;
  last_week_json: string | null;
  signed_at: string;
  timezone: string | null;
  routine_id: string | null;
  general_json: string | null;
  exceptional_json: string | null;
  /**
   * The ideal day in force (2026-11-29), the ramp's target: the newest any check gave, the onboard assessment or a monthly one, through
   * assessments_user (user_id, created_at), the rule GET /session and the plan read too; NULL when no check asked it.
   */
  ideal_day_json: string | null;
  /** The days the morning routine was done in the stored week (the seven days to `next_weekly`), read with the row. */
  kept_stored: number;
  /** The person's latest contract, and its weekly day: another one when this row was replaced without its ramp_at cleared. */
  latest_id: string | null;
  latest_next: string | null;
}

const COUNT_DAYS = 'SELECT COUNT(*) AS n FROM routine_days WHERE user_id = ? AND done = 1 AND day >= ? AND day <= ?';

export async function judgeRoutineWeeks(db: D1Database, now: Date, turn: Turn): Promise<number> {
  // Every read comes before the turn (cronTick's rule), so the whole share goes to the writes: the stored week's days come with the row.
  const due = await db
    .prepare(
      `SELECT c.id, c.user_id, c.min_days, c.penalty, c.next_weekly, c.ramp_at, c.weeks_kept, c.last_week_json, c.signed_at, u.timezone,
              r.id AS routine_id, r.general_json, r.exceptional_json, l.id AS latest_id, l.next_weekly AS latest_next,
              (SELECT a.ideal_day_json FROM assessments a WHERE a.user_id = c.user_id AND a.ideal_day_json IS NOT NULL ORDER BY a.created_at DESC, a.rowid DESC LIMIT 1) AS ideal_day_json,
              (SELECT COUNT(*) FROM routine_days d WHERE d.user_id = c.user_id AND d.done = 1 AND d.day >= date(c.next_weekly, '-6 days') AND d.day <= c.next_weekly) AS kept_stored
       FROM contracts c JOIN users u ON u.id = c.user_id
       LEFT JOIN routines r ON r.id = (SELECT r2.id FROM routines r2 WHERE r2.user_id = c.user_id ORDER BY r2.created_at DESC LIMIT 1)
       LEFT JOIN contracts l ON l.id = (SELECT n.id FROM contracts n WHERE n.user_id = c.user_id ORDER BY n.signed_at DESC, n.rowid DESC LIMIT 1)
       WHERE c.ramp_at IS NOT NULL AND c.ramp_at <= ? ORDER BY c.ramp_at LIMIT ?`,
    )
    .bind(now.toISOString(), A_TICK)
    .all<Due>();
  if (!due.results.length) return 0;
  // Each person's own week end and today, in their zone; a Sunday not over yet there (their zone changed since) only waits. A row that is
  // not the person's latest contract (one signed while the check's columns were in but its code was not, so nothing cleared this one's
  // ramp_at) judges nothing: the check moves to the latest contract instead.
  const plans = due.results.map((r) => {
    const zone = r.timezone || DEFAULT_ZONE;
    const today = dayInZone(zone, now);
    const replaced = Boolean(r.latest_id && r.latest_id !== r.id);
    return { r, zone, today, replaced, end: replaced ? null : routineWeekToJudge(r.next_weekly, today), days: Number(r.kept_stored) || 0 };
  });
  // A week judged in place of the stored one (that one is more than a week gone) is counted here, together: one round trip, and only then.
  const late = await Promise.all(plans.map((p) => (p.end && p.end !== p.r.next_weekly ? db.prepare(COUNT_DAYS).bind(p.r.user_id, shiftDate(p.end, -6), p.end).first<{ n: number }>() : Promise.resolve(null))));
  late.forEach((n, i) => {
    if (n) plans[i]!.days = Number(n.n) || 0;
  });
  const share = await turn();
  const rows = share.fit(plans, 4);
  // Each person's statements stay in one batch (one transaction), so a tick that stops never moves a routine without its claim.
  const groups: D1PreparedStatement[][] = [];
  let judged = 0;
  for (const p of rows) {
    const stmts: D1PreparedStatement[] = [];
    groups.push(stmts);
    const { r, zone, today, end, days } = p;
    if (p.replaced) {
      // Only from the value read, and the latest one only while nothing set it: the next tick reads the latest, from its own Sunday.
      stmts.push(db.prepare('UPDATE contracts SET ramp_at = NULL WHERE id = ? AND user_id = ? AND ramp_at = ?').bind(r.id, r.user_id, r.ramp_at));
      if (r.latest_id && r.latest_next && DATE_PATTERN.test(r.latest_next)) {
        stmts.push(db.prepare('UPDATE contracts SET ramp_at = ? WHERE id = ? AND user_id = ? AND ramp_at IS NULL').bind(rampAtFor(r.latest_next, zone), r.latest_id, r.user_id));
      }
      continue;
    }
    if (!end) {
      // Not over yet where they are: wait for their own midnight, never sooner (and never in a loop on the same instant).
      const at = rampAtFor(r.next_weekly >= today ? r.next_weekly : today, zone);
      const later = at > now.toISOString() ? at : new Date(now.getTime() + 60 * 60_000).toISOString();
      stmts.push(db.prepare('UPDATE contracts SET ramp_at = ? WHERE id = ? AND user_id = ? AND ramp_at = ?').bind(later, r.id, r.user_id, r.ramp_at));
      continue;
    }
    judged += 1;
    const penalty: PenaltyKey = PENALTIES.find((x) => x.key === r.penalty)?.key ?? 'streak';
    const whole = routineWeekWhole(startDay(r.signed_at, zone), end);
    const verdict = judgeRoutineWeek({ kept: days, minDays: r.min_days, penalty, weeksKept: r.weeks_kept, whole });
    const general = blocksOf(r.general_json);
    const exceptional = blocksOf(r.exceptional_json);
    // Toward the person's own ideal wake-up and lights out when they gave an ideal day, else toward 6:30am and 11:30pm.
    const ideal = parseIdealDay(r.ideal_day_json);
    const g = verdict.ramp && r.routine_id ? rampRoutineBlocks(general, 'general', ideal) : null;
    const x = verdict.ramp && r.routine_id ? rampRoutineBlocks(exceptional, 'exceptional', ideal) : null;
    const moved = Boolean(g && x && (g.blocks !== general || x.blocks !== exceptional));
    const week: RoutineWeek = { end, kept: days, minDays: r.min_days, outcome: verdict.outcome, penalty, weeksKept: verdict.weeksKept, wake: g?.wake ?? x?.wake ?? null, sleep: g?.sleep ?? x?.sleep ?? null };
    // The person changed their routine between the read and the write: the edit stays, and the week says so (never "at their goal").
    const held: RoutineWeek = { ...week, wake: null, sleep: null, held: true };
    const nextEnd = shiftDate(end, 7);
    const newG = moved ? JSON.stringify(g!.blocks) : '';
    const newX = moved ? JSON.stringify(x!.blocks) : '';
    if (moved) {
      // Only from the words that were read, and only while the contract still waits on this week: a routine edited a moment ago, or a
      // week another tick has read, is left alone.
      stmts.push(
        db
          .prepare('UPDATE routines SET general_json = ?, exceptional_json = ?, ramp_step = ramp_step + 1 WHERE id = ? AND user_id = ? AND general_json = ? AND exceptional_json = ? AND EXISTS (SELECT 1 FROM contracts k WHERE k.id = ? AND k.ramp_at = ?)')
          .bind(newG, newX, r.routine_id, r.user_id, r.general_json, r.exceptional_json, r.id, r.ramp_at),
      );
    }
    // The claim. What it keeps says the times moved only when the routine now holds them.
    stmts.push(
      db
        .prepare(
          `UPDATE contracts SET next_weekly = ?, ramp_at = ?, weeks_kept = ?,
             last_week_json = CASE WHEN ? = 0 OR EXISTS (SELECT 1 FROM routines t WHERE t.id = ? AND t.general_json = ? AND t.exceptional_json = ?) THEN ? ELSE ? END
           WHERE id = ? AND user_id = ? AND ramp_at = ?`,
        )
        .bind(nextEnd, rampAtFor(nextEnd, zone), verdict.weeksKept, moved ? 1 : 0, r.routine_id, newG, newX, JSON.stringify(week), JSON.stringify(held), r.id, r.user_id, r.ramp_at),
    );
    // One note a week. A short week with nothing kept says so once, not every week after: never after another such week, nor for a
    // contract from before this check whose first read week is empty.
    const before = parseRoutineWeek(r.last_week_json);
    const old = !before && startDay(r.signed_at, zone) < shiftDate(today, -NEW_CONTRACT_DAYS);
    const quiet = verdict.outcome === 'short' && days === 0 && ((before?.outcome === 'short' && before.kept === 0) || old);
    if (!quiet) {
      // The note says what the batch did: it lands only once this contract waits on the next week (never for a contract a newer one
      // replaced a moment ago), and when the times were to move, in the words of what the routine now holds.
      const claimed = { sql: 'EXISTS (SELECT 1 FROM contracts k WHERE k.id = ? AND k.user_id = ? AND k.next_weekly = ? AND k.ramp_at IS NOT NULL)', bind: [r.id, r.user_id, nextEnd] };
      const holds = 'EXISTS (SELECT 1 FROM routines t WHERE t.id = ? AND t.general_json = ? AND t.exceptional_json = ?)';
      const note = (w: RoutineWeek, when: { sql: string; bind: unknown[] }) => {
        const words = routineWeekWords(w, noteClock);
        return noteStmt(db, { id: `routine-week-${r.user_id}-${end}`, userId: r.user_id, kind: 'reminder', title: words.title, body: words.body, link: '/today#routine' }, 'once', when);
      };
      if (moved) {
        stmts.push(note(week, { sql: `${claimed.sql} AND ${holds}`, bind: [...claimed.bind, r.routine_id, newG, newX] }));
        stmts.push(note(held, { sql: `${claimed.sql} AND NOT ${holds}`, bind: [...claimed.bind, r.routine_id, newG, newX] }));
      } else stmts.push(note(week, claimed));
    }
  }
  let chunk: D1PreparedStatement[] = [];
  const chunks: D1PreparedStatement[][] = [chunk];
  for (const g of groups) {
    if (chunk.length + g.length > PER_BATCH) chunks.push((chunk = []));
    chunk.push(...g);
  }
  for (const c of chunks) {
    if (!c.length) continue;
    if (share.left() <= 0) {
      share.more();
      break;
    }
    await share.send(c);
  }
  return judged;
}
