import { CLEARED_TICK_LOCK, RELATIONSHIP_BY_KEY, type ClearPillarsResponse, type CoachSharePart, type RelationshipKey } from '@kreators/shared';
import { nameOf, nowIso } from './db';
import type { UserRow } from './env';

/** The words for an untick of a task whose pyramid was cleared: its tick and xp stay (routes/nodes.ts, and the assistant's Undo). One copy in shared, which every box that shows such a tick reads too. */
export const UNTICK_CLEARED = CLEARED_TICK_LOCK;

/** The strategy session's own tables, cleared with `session`, the band finder's runs and stages among them (2026-12-01, round 12, workflow B). */
const SESSION_CLEARS = ['placements', 'assessments', 'routines', 'routine_days', 'contracts', 'band_stages', 'band_checks'] as const;

/**
 * Clear my pillars (2026-12-01, the founder: "there is no way to clear all entries in the pillars section"; BAND-SPEC section 7, plan-final
 * section 5). POST /pillars/clear clears every pillar, and POST /pillars/:key/clear one (routes/pillars.ts). One `db.batch`, one round trip,
 * one transaction, every statement filtered by the person's own id:
 *
 * - Removes every pyramid (foundation, guiding principle, value goal, goal outcome and project nodes) and every task not ticked (open, let
 *   go, hidden), their subtasks with them (the foreign key's cascade, and an explicit delete before it, so no checklist is left whatever the
 *   database does with foreign keys), and the vibe check answers with the score they set (`relationship_scores.score`, never its xp).
 * - Keeps every ticked task: each is first moved out of its project (`parent_id` NULL, its pillar kept), so the cascade never takes it. It
 *   then reads under "No project" on the Done tasks page, keeps its xp and its subtasks, and is never unticked again (routes/nodes.ts:
 *   an untick would leave an open task with no project).
 * - With `session` (every pillar only): the strategy session's checks (assessments and their placements), the routine and its days, the
 *   contract, the band finder's runs and stages (round 12, workflow B), and the monthly check's reminder (`users.check_remind_at`). Never a
 *   live call ask (a paid service), never the check-in time (`users.reminder_time`, Inbox's own setting too), never a place on the band
 *   finder's pilot (the team asked it, and the person leaves it under the reveal or on the life map).
 * - Keeps each relationship's first pillar day (`relationship_scores.first_pillar_at`, migration 0231, stamped first in the batch), so a
 *   pillar's character keeps its grown form (2026-12-01, round 12, to-do cm-02).
 * - Never touches xp, points, the streak, badges (earned ones stay in `badge_awards`; the counts are read again, `stats_at` NULL, so a count
 *   such as projects cleared starts again from what is left), the journal, reviews, coach links and notes, Not to do, the Brain dump (a
 *   sorted dump's task may go: its second Sort already answers with none), focus rounds (they keep the task's title) or the inbox.
 * - Each active coach link gets one line in its log (action `pillars.clear`), first in the batch and only while something is there to clear,
 *   so a second send writes nothing and answers all at nothing (D1 runs one batch at a time). Only through a part that link shares (the
 *   round-12 review): "<name> cleared their pillars" (or "their Family pyramid") while it shares Pillars, "... their strategy session" while it
 *   shares the routine or the life map and the session went, both in one line when both hold; a link that shares none of them gets none.
 *
 * Rows read go through the person's own indexes (`idx_nodes_user_rel`, `idx_nodes_user_done`, `idx_subtasks_user`, `idx_answers_user`,
 * `assessments_user`, `idx_placements_user`, `routines_user`, `contracts_user`, `routine_days`' key, `coach_links_student`). Rows written are
 * every node removed times its indexes, so the route has its own small limit (`clearPillars`). No password: it is narrower than Erase
 * everything, takes nothing earned, and asks in a sheet first. What goes is counted inside the transaction before it goes (a DELETE's
 * RETURNING leaves out the rows its own cascade took first), and packages/shared/src/clearPillars.test.ts runs the batch over node:sqlite.
 */
export async function clearPillars(db: D1Database, user: Pick<UserRow, 'id' | 'display_name'>, opts: { relationship: RelationshipKey | null; session: boolean }): Promise<ClearPillarsResponse> {
  const one = opts.relationship;
  const session = one === null && opts.session;
  const now = nowIso();
  // `?1` the person, `?2` the pillar for one pillar: each statement binds exactly what it names.
  const rel = one ? ' AND relationship = ?2' : '';
  const binds = (...more: unknown[]) => (one ? [user.id, one, ...more] : [user.id, ...more]);
  const at = (n: number) => `?${(one ? 2 : 1) + n}`;
  const pillarsThere = [
    `EXISTS (SELECT 1 FROM nodes WHERE user_id = ?1${rel} AND NOT (kind = 'task' AND status = 'done'))`,
    `EXISTS (SELECT 1 FROM onboarding_answers WHERE user_id = ?1${rel})`,
  ].join(' OR ');
  const sessionThere = session ? SESSION_CLEARS.map((t) => `EXISTS (SELECT 1 FROM ${t} WHERE user_id = ?1)`).join(' OR ') : '';
  // A coach hears of it only through a part the student shares with them (the round-12 review; the privacy page: "only the parts you switch
  // on"): the pillars through Pillars, the session through the routine or the life map. A part is on unless stored as false, as
  // parseCoachShare reads it, and a share that is not JSON reads as every part on.
  const on = (part: CoachSharePart) => `(CASE WHEN json_valid(l.share_json) THEN json_type(l.share_json, '$.${part}') IS NOT 'false' ELSE 1 END)`;
  const showPillars = `(${on('pillars')} AND (${pillarsThere}))`;
  const showSession = session ? `((${on('routine')} OR ${on('lifeMap')}) AND (${sessionThere}))` : '0';
  const who = nameOf(user);
  const pillarsLabel = one ? `${who} cleared their ${RELATIONSHIP_BY_KEY[one].name} pyramid` : `${who} cleared their pillars`;
  const stmts: D1PreparedStatement[] = [
    // The first day each relationship had a pillar, kept on its score row before the pillars go (2026-12-01, round 12, to-do cm-02; migration
    // 0231), so a character keeps its grown form after a clear: GET /me reads its age from the earlier of this and a live pillar. A stamp
    // already there stays; archived pillars never count, as GET /me's age reads none. First in the batch, while every pillar is still there.
    db
      .prepare(
        `UPDATE relationship_scores SET first_pillar_at = COALESCE(first_pillar_at, (SELECT MIN(n.created_at) FROM nodes n WHERE n.user_id = ?1
           AND n.relationship = relationship_scores.relationship AND n.kind = 'pillar' AND n.status != 'archived')) WHERE user_id = ?1${rel}`,
      )
      .bind(...binds()),
    // The coach's line, read before anything goes (a second send finds nothing and writes none), naming only what that coach sees.
    db
      .prepare(
        `INSERT INTO coach_log (id, link_id, coach_id, student_id, actor_id, action, label, target_id, before_json, after_json, created_at)
         SELECT lower(hex(randomblob(16))), l.id, l.coach_id, l.student_id, ?1, 'pillars.clear',
           CASE WHEN ${showPillars} AND ${showSession} THEN ${at(3)} WHEN ${showPillars} THEN ${at(1)} ELSE ${at(4)} END, NULL, '', '', ${at(2)}
         FROM coach_links l WHERE l.student_id = ?1 AND l.status = 'active' AND (${showPillars} OR ${showSession})`,
      )
      .bind(...binds(pillarsLabel.slice(0, 300), now, `${who} cleared their pillars and strategy session`.slice(0, 300), `${who} cleared their strategy session`.slice(0, 300))),
    // Ticked tasks leave their projects first, so the delete below (and its cascade) never takes one.
    db.prepare(`UPDATE nodes SET parent_id = NULL, updated_at = ${at(1)} WHERE user_id = ?1 AND kind = 'task' AND status = 'done' AND parent_id IS NOT NULL${rel}`).bind(...binds(now)),
    // What goes, counted inside the transaction before it goes: a DELETE's RETURNING leaves out the rows its own cascade took first (a task
    // under a foundation removed a moment earlier in the same statement), so it cannot count them.
    db.prepare(`SELECT COALESCE(SUM(kind = 'pillar'), 0) AS pyramids, COALESCE(SUM(kind = 'task'), 0) AS tasks FROM nodes WHERE user_id = ?1 AND NOT (kind = 'task' AND status = 'done')${rel}`).bind(...binds()),
    db.prepare(`DELETE FROM subtasks WHERE user_id = ?1 AND task_id IN (SELECT id FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status != 'done'${rel})`).bind(...binds()),
    db.prepare(`DELETE FROM nodes WHERE user_id = ?1 AND NOT (kind = 'task' AND status = 'done')${rel}`).bind(...binds()),
    db.prepare(`DELETE FROM onboarding_answers WHERE user_id = ?1${rel}`).bind(...binds()),
    db.prepare(`UPDATE relationship_scores SET score = 0 WHERE user_id = ?1 AND score != 0${rel}`).bind(...binds()),
    // The kept counts are read again on the next /me (a cleared project no longer counts); badges already earned stay.
    db.prepare(`UPDATE users SET stats_at = NULL${session ? ', check_remind_at = NULL' : ''} WHERE id = ?1`).bind(user.id),
    ...(session ? SESSION_CLEARS.map((t) => db.prepare(`DELETE FROM ${t} WHERE user_id = ?1`).bind(user.id)) : []),
  ];
  const out = await db.batch(stmts);
  // out[0] the age stamp, out[1] the coach's line, out[2] the ticks moved, out[3] the count, out[6] the answers, out[9] on the session's.
  const gone = (out[3]?.results?.[0] ?? {}) as { pyramids?: number | null; tasks?: number | null };
  return {
    pyramids: Number(gone.pyramids ?? 0),
    tasks: Number(gone.tasks ?? 0),
    answers: out[6]?.meta.changes ?? 0,
    session: session && out.slice(9).some((r) => (r.meta.changes ?? 0) > 0),
  };
}
