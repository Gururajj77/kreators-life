import type { DerivedLadder, RelationshipKey } from '@kreators/shared';
import { newId, nowIso, readyFromNow, shiftDate, type NodeRow } from './db';

// Building pyramids from derived ladders (2026-11-29: any number of focus pillars, so the strategy session's seven build in one go on Workers
// Free). Its own module, with no route imports, so routes/onboarding.ts reads it and a shared test can run it over node:sqlite
// (ladders.test.ts in packages/shared). The route keeps the reading of picks and answers.

/** A ladder's rows: the pillar, its principle, value goal, outcome and project, then the project's first tasks two days apart. */
export function ladderRows(userId: string, ladder: DerivedLadder, date: string): NodeRow[] {
  const now = nowIso();
  const mk = (kind: NodeRow['kind'], parent_id: string | null, title: string, due_date: string | null, sort: number): NodeRow => ({
    id: newId(),
    user_id: userId,
    due_time: null,
    estimate_min: null,
    kind,
    parent_id,
    relationship: ladder.relationship,
    title,
    note: '',
    status: 'active',
    xp: 0,
    due_date: null,
    do_date: kind === 'task' ? due_date : null,
    origin: kind === 'task' ? 'build' : null,
    completed_at: null,
    ready_at: kind === 'task' ? readyFromNow() : null,
    sort_order: sort,
    created_at: now,
    updated_at: now,
  });
  const pillar = mk('pillar', null, ladder.pillar, null, 0);
  const principle = mk('principle', pillar.id, ladder.principle, null, 0);
  const valueGoal = mk('value_goal', principle.id, ladder.valueGoal, null, 0);
  const outcome = mk('outcome', valueGoal.id, ladder.outcome, null, 0);
  const project = mk('project', outcome.id, ladder.project, null, 0);
  const tasks = ladder.tasks.map((t, i) => mk('task', project.id, t, shiftDate(date, i * 2), i));
  return [pillar, principle, valueGoal, outcome, project, ...tasks];
}

const NODE_COLUMNS = 'id, user_id, kind, parent_id, relationship, title, note, status, xp, due_date, completed_at, ready_at, sort_order, created_at, updated_at, do_date, origin';
const nodeValues = (r: NodeRow) => [r.id, r.user_id, r.kind, r.parent_id, r.relationship, r.title, r.note, r.status, r.xp, r.due_date, r.completed_at, r.ready_at, r.sort_order, r.created_at, r.updated_at, r.do_date ?? null, r.origin ?? null];

/** Statements a round trip: D1 runs each `db.batch` as one transaction, and fifty is the house size (`inBatches`). */
export const LADDER_BATCH = 50;
/**
 * Whole groups packed into batches of at most `size` statements, in order, a group never split across two (a group longer than `size` goes
 * alone). Seven ladders of eight statements are 48 and then 8, never 50 and 6.
 */
export function packWhole<T>(groups: readonly (readonly T[])[], size = LADDER_BATCH): T[][] {
  const out: T[][] = [];
  let cur: T[] = [];
  for (const g of groups) {
    if (!g.length) continue;
    if (cur.length && cur.length + g.length > size) {
      out.push(cur);
      cur = [];
    }
    cur.push(...g);
  }
  if (cur.length) out.push(cur);
  return out;
}

/**
 * Builds each ladder unless that pillar already stands on this floor. Each statement is guarded, so two taps at once build once: the pillar
 * goes in only while no live pillar of that relationship has its words, and every row under it only while its parent went in, so a pillar
 * that was already there leaves no orphan rows. A ladder whose pillar row changed nothing is one that already stood.
 *
 * Every ladder goes in one transaction with its own rows (2026-11-29, the fixer's review): ladders are packed whole into batches of at most
 * fifty statements (`packWhole`), so seven pyramids cost two round trips, never two a pillar, and a batch that fails leaves no pyramid half
 * built. Cut at fifty statements over the flat list, the seventh ladder's pillar and principle went in the first batch and the rest in the
 * second; with the second failed, a retry read that pillar as standing and skipped it for good, leaving it with no value goal, project or task.
 */
export async function buildLadders(db: D1Database, userId: string, ladders: readonly DerivedLadder[], date: string): Promise<{ built: NodeRow[][]; skipped: RelationshipKey[] }> {
  const sets = ladders.map((ladder) => ({ ladder, rows: ladderRows(userId, ladder, date) }));
  const groups = sets.map(({ ladder, rows }) => {
    const [pillar, ...under] = rows;
    return [
      db
        .prepare(`INSERT INTO nodes (${NODE_COLUMNS}) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM nodes WHERE user_id = ? AND relationship = ? AND kind = 'pillar' AND title = ? AND status != 'archived')`)
        .bind(...nodeValues(pillar!), userId, ladder.relationship, ladder.pillar),
      ...under.map((r) => db.prepare(`INSERT INTO nodes (${NODE_COLUMNS}) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM nodes WHERE id = ? AND user_id = ?)`).bind(...nodeValues(r), r.parent_id, userId)),
    ];
  });
  // Each ladder's pillar statement is the first of its group, so its place in the flat results is the sizes of the groups before it.
  const pillarAt: number[] = [];
  let n = 0;
  for (const g of groups) {
    pillarAt.push(n);
    n += g.length;
  }
  const res: D1Result[] = [];
  for (const batch of packWhole(groups)) res.push(...(await db.batch(batch)));
  const built: NodeRow[][] = [];
  const skipped: RelationshipKey[] = [];
  sets.forEach(({ ladder, rows }, i) => {
    if ((res[pillarAt[i]!]?.meta.changes ?? 0) > 0) built.push(rows);
    else skipped.push(ladder.relationship);
  });
  return { built, skipped };
}

/** One ladder, the realm screen's own: null when that pillar already stands. */
export async function buildLadder(db: D1Database, userId: string, ladder: DerivedLadder, date: string): Promise<NodeRow[] | null> {
  return (await buildLadders(db, userId, [ladder], date)).built[0] ?? null;
}
