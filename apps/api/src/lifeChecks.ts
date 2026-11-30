import { DEFAULT_ZONE } from '@kreators/shared';
import { CHECK_NOTE, checkDueOn, checkReminderStep } from '@kreators/shared/lifePlan';
import { dayInZone, noteStmt } from './db';
import type { Turn } from './cronTick';

/**
 * The life plan's monthly check reminder (2026-11-30, its step 5), a job in the cron's list. Owner only: each person's own checks and
 * contract, and a note to them alone.
 *
 * `users.check_remind_at` (migration 0208) says when to look at someone next: nine in the morning, in their zone, on the day their check is
 * due. It is set when a check is kept or a contract signed (routes/session.ts) and only wakes the job: the due day is worked out again from
 * the source each time (`checkDueOn`: the contract's monthly review stepped on as GET /session steps it, else thirty days after the last
 * check's own day), so a time written in an older zone is put right. On the day, from nine, one inbox note within the reminder window
 * (`checkReminderStep`, never sent late), id `life-check-<user>-<due day>`, kind `reminder`, to `/session?check=monthly`; then the next
 * monthly review's nine with a contract, else nothing more until the next check.
 *
 * Every read comes before the turn (cronTick's rule), all in one statement with the person's newest check and latest contract beside them.
 * Each person is one or two statements in one batch, safe to run twice: the time moves on only from the value read (the claim), and the
 * note lands only with that claim (`changes() = 1`) and only while no newer check was kept, under its fixed id, so a day is sent once.
 */

/** People a tick reads: one statement with their newest check and contract, then at most two statements each. */
const A_TICK = 100;
/** Statements in one batch, as the tick's own `send` packs them. */
const PER_BATCH = 50;

interface Row {
  user_id: string;
  timezone: string | null;
  check_remind_at: string;
  last_at: string | null;
  next_monthly: string | null;
}

export async function remindLifeChecks(db: D1Database, now: Date, windowMin: number, turn: Turn): Promise<number> {
  const due = await db
    .prepare(
      `SELECT u.id AS user_id, u.timezone, u.check_remind_at,
              (SELECT a.created_at FROM assessments a WHERE a.user_id = u.id ORDER BY a.created_at DESC, a.rowid DESC LIMIT 1) AS last_at,
              (SELECT k.next_monthly FROM contracts k WHERE k.user_id = u.id ORDER BY k.signed_at DESC, k.rowid DESC LIMIT 1) AS next_monthly
       FROM users u WHERE u.check_remind_at IS NOT NULL AND u.check_remind_at <= ? ORDER BY u.check_remind_at LIMIT ?`,
    )
    .bind(now.toISOString(), A_TICK)
    .all<Row>();
  if (!due.results.length) return 0;
  const plans = due.results.map((r) => {
    const zone = r.timezone || DEFAULT_ZONE;
    const today = dayInZone(zone, now);
    // No check any more (an erase took them): nothing to remind, so the row is left alone from now on.
    if (!r.last_at) return { r, send: null, remindAt: null };
    const day = checkDueOn({ lastCheckDay: dayInZone(zone, new Date(r.last_at)), nextMonthly: r.next_monthly, today });
    return { r, ...checkReminderStep({ due: day, today, now, zone, windowMin, contract: Boolean(r.next_monthly) }) };
  });
  const share = await turn();
  // A full read may have left people behind it: say so, so the reminders' window reaches back to when the ticks fell behind (cron.ts) and
  // nobody past the first hour after nine is counted late and moved on unsent.
  if (due.results.length === A_TICK) share.more();
  const rows = share.fit(plans, 2);
  // Each person's claim and note are one group, and a group never splits across two batches.
  const groups: D1PreparedStatement[][] = [];
  const isNote = new Set<D1PreparedStatement>();
  for (const { r, send, remindAt } of rows) {
    // The claim: only from the value read, so a check kept in between (which sets its own time) is never written over.
    const group = [db.prepare('UPDATE users SET check_remind_at = ? WHERE id = ? AND check_remind_at = ?').bind(remindAt, r.user_id, r.check_remind_at)];
    if (send) {
      // note-link: /session?check=monthly
      const note = noteStmt(db, { id: `life-check-${r.user_id}-${send}`, userId: r.user_id, kind: 'reminder', title: CHECK_NOTE.title, body: CHECK_NOTE.body, link: CHECK_NOTE.link }, 'once', {
        sql: 'changes() = 1 AND NOT EXISTS (SELECT 1 FROM assessments a WHERE a.user_id = ? AND a.created_at > ?)',
        bind: [r.user_id, r.last_at],
      });
      isNote.add(note);
      group.push(note);
    }
    groups.push(group);
  }
  let chunk: D1PreparedStatement[] = [];
  const chunks: D1PreparedStatement[][] = [chunk];
  for (const g of groups) {
    if (chunk.length + g.length > PER_BATCH) chunks.push((chunk = []));
    chunk.push(...g);
  }
  let sent = 0;
  for (const c of chunks) {
    if (!c.length) continue;
    if (share.left() <= 0) {
      share.more();
      break;
    }
    const results = await share.send(c);
    sent += results.filter((res, i) => isNote.has(c[i]!) && res.meta.changes).length;
  }
  return sent;
}
