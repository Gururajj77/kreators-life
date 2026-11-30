import { DUMP_DONE_COUNT_MAX, DUMP_PLAN_MAX, type TaskDump, type WeekPlanDumps } from '@kreators/shared/brainDump';
import type { MonthProject } from '@kreators/shared';

// The Brain dump's reads that other routes make (2026-11-29): Plan my week's section and Home's count. Its own routes are routes/brainDump.ts.
// A module of its own, with no route imports, so routes/today.ts and routes/home.ts read it without a cycle through routes/nodes.ts.

/** A dump's row as the reads select it. */
export interface DumpRow {
  id: string;
  title: string;
  created_at: string;
  done_at: string | null;
  sorted_at?: string | null;
  sorted_node_id?: string | null;
}
export const toDump = (r: DumpRow): TaskDump => ({ id: r.id, title: r.title, createdAt: r.created_at, doneAt: r.done_at ?? null });

/** The person's open dumps (?1 is the person), through their own partial index: the cap and the counts read at most DUMP_OPEN_MAX entries. */
export const DUMPS_OPEN = 'task_dumps INDEXED BY idx_task_dumps_open WHERE user_id = ?1 AND done_at IS NULL AND sorted_at IS NULL';
/** The person's done dumps, ticked off without being sorted. */
export const DUMPS_DONE = 'task_dumps INDEXED BY idx_task_dumps_done WHERE user_id = ?1 AND done_at IS NOT NULL AND sorted_at IS NULL';
/**
 * The cron's tidy-up of done dumps (2026-11-30, the founder's yes: deleted ninety days after they were ticked off, RETENTION_DAYS.doneDumps).
 * ?1 the cut (an ISO instant), ?2 how many at most in one hour. Across every person by the day each was ticked, through the done-only index
 * of migration 0215, oldest first, so a quiet hour reads none and a backlog goes DUMP_TIDY_MAX an hour. A dump brought back (done_at NULL)
 * or sorted is never touched. A DELETE, so running it twice changes nothing more.
 */
export const DUMPS_DONE_TIDY = 'DELETE FROM task_dumps WHERE id IN (SELECT id FROM task_dumps INDEXED BY idx_task_dumps_done_at WHERE done_at IS NOT NULL AND sorted_at IS NULL AND done_at < ?1 ORDER BY done_at LIMIT ?2)';
/** The most done dumps one tidy-up deletes (one an hour): 24,000 a day, well past what people tick off, and a small write each hour. */
export const DUMP_TIDY_MAX = 1000;

/** How many open dumps wait (at most DUMP_OPEN_MAX, by the cap), for an add's answer. */
export const DUMP_OPEN_COUNT = `SELECT COUNT(*) AS open FROM ${DUMPS_OPEN}`;
/**
 * Both counts for the list (2026-11-29). Done dumps have no cap (tick one, dump the next, for a year), so the done count stops at
 * DUMP_DONE_COUNT_MAX + 1 entries of its index, never every dump the person ever ticked: the fold shows "99+" past it.
 */
export const DUMP_COUNTS = `SELECT (SELECT COUNT(*) FROM ${DUMPS_OPEN}) AS open, (SELECT COUNT(*) FROM (SELECT 1 FROM ${DUMPS_DONE} LIMIT ${DUMP_DONE_COUNT_MAX + 1})) AS done`;

/**
 * Plan my week's "From your brain dump" (GET /today/week-plan): the newest open dumps (up to DUMP_PLAN_MAX), how many are open, and the
 * person's active projects for the picker (up to 100, as the month calendar reads them). Called inside the route's Promise.all, so its three
 * reads ride the same round trip; nothing is written.
 */
export function planDumps(db: D1Database, userId: string): Promise<WeekPlanDumps> {
  return Promise.all([
    db.prepare(`SELECT id, title, created_at, done_at FROM ${DUMPS_OPEN} ORDER BY created_at DESC LIMIT ?2`).bind(userId, DUMP_PLAN_MAX).all<DumpRow>(),
    db.prepare(`SELECT COUNT(*) AS n FROM ${DUMPS_OPEN}`).bind(userId).first<{ n: number }>(),
    db.prepare("SELECT id, title, relationship FROM nodes WHERE user_id = ? AND kind = 'project' AND status = 'active' ORDER BY relationship ASC, sort_order ASC, created_at ASC LIMIT 100").bind(userId).all<MonthProject>(),
  ]).then(([rows, n, projects]) => ({ items: rows.results.map(toDump), total: Number(n?.n ?? 0), projects: projects.results }));
}

/** Home's Daily card: how many open dumps wait, for its "N in your brain dump" line. Through the partial index, so at most 200 entries. */
export const dumpCountStmt = (db: D1Database, userId: string) => db.prepare(`SELECT COUNT(*) AS n FROM ${DUMPS_OPEN}`).bind(userId);
