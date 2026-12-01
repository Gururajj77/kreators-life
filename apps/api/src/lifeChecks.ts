import { DEFAULT_ZONE } from '@kreators/shared';
import { BAND_HALF_DAYS, CHECK_NOTE, checkDueOn, checkRemindAt, checkReminderStep } from '@kreators/shared/lifePlan';
import { BAND_HALF_TITLE, circleFrom, circleWords, parseCircle } from '@kreators/shared/bandPath';
import { dayInZone, noteStmt, shiftDate } from './db';
import type { Turn } from './cronTick';

/**
 * A band user's monthly check (2026-12-01, round 12, workflow C): the same note on the due day, in words for the band finder's quick picks
 * (the lead's call), and a halfway note fifteen days before it (plan-final 6; the lead's call 15), its body the circle's best so far in the
 * app's own words (`circleWords`), never a word of the founder's table. `check_remind_at` points at the halfway day's nine first, then the due
 * day's (`checkReminderStep`'s `half`).
 */
export const CHECK_NOTE_BAND = { ...CHECK_NOTE, body: 'A few quick picks, then see what changed.' } as const;
/** The halfway day of a check due on `due` (YYYY-MM-DD): BAND_HALF_DAYS before it. */
export const halfwayDay = (due: string): string => shiftDate(due, -BAND_HALF_DAYS);
/**
 * For a band user, a next look at a due day's nine comes first at that due day's halfway nine while it is still ahead, so every month's
 * halfway note can go, not only the first one's (checkReminderStep moves on to the next review's nine after a due note). A look already past
 * its halfway (the due day's nine just after the halfway note, or the hour's wait) stays as it is.
 */
export function halfFirst(remindAt: string | null, now: Date, zone: string): string | null {
  if (!remindAt) return remindAt;
  const dueDay = dayInZone(zone, new Date(remindAt));
  const half = checkRemindAt(halfwayDay(dueDay), zone);
  return Date.parse(half) > now.getTime() && Date.parse(half) < Date.parse(remindAt) ? half : remindAt;
}
/** The halfway note's body: the circle's best so far, from the stored counts alone (every quarter counted, since the cron reads no app access). */
export function halfNoteBody(circleJson: string | null | undefined): string {
  let best: unknown = null;
  try {
    best = circleJson ? JSON.parse(circleJson) : null;
  } catch {
    best = null;
  }
  const { view } = circleFrom({ see: 0, notice: 0, practise: 0, live: 0 }, parseCircle(best), { notice: false, practise: false });
  return circleWords(view.share);
}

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
  /** The open band stage as `<id>|<circle_json>`, or null for someone the band finder has not placed. */
  band_stage: string | null;
}

export async function remindLifeChecks(db: D1Database, now: Date, windowMin: number, turn: Turn): Promise<number> {
  const due = await db
    .prepare(
      `SELECT u.id AS user_id, u.timezone, u.check_remind_at,
              (SELECT a.created_at FROM assessments a WHERE a.user_id = u.id ORDER BY a.created_at DESC, a.rowid DESC LIMIT 1) AS last_at,
              (SELECT k.next_monthly FROM contracts k WHERE k.user_id = u.id ORDER BY k.signed_at DESC, k.rowid DESC LIMIT 1) AS next_monthly,
              (SELECT s.id || '|' || COALESCE(s.circle_json, '') FROM band_stages s WHERE s.user_id = u.id AND s.ended_at IS NULL) AS band_stage
       FROM users u WHERE u.check_remind_at IS NOT NULL AND u.check_remind_at <= ? ORDER BY u.check_remind_at LIMIT ?`,
    )
    .bind(now.toISOString(), A_TICK)
    .all<Row>();
  if (!due.results.length) return 0;
  const plans = due.results.map((r) => {
    const zone = r.timezone || DEFAULT_ZONE;
    const today = dayInZone(zone, now);
    // No check any more (an erase took them): nothing to remind, so the row is left alone from now on.
    if (!r.last_at) return { r, send: null, sendHalf: null, remindAt: null };
    const day = checkDueOn({ lastCheckDay: dayInZone(zone, new Date(r.last_at)), nextMonthly: r.next_monthly, today });
    const banded = r.band_stage !== null;
    const step = checkReminderStep({ due: day, today, now, zone, windowMin, contract: Boolean(r.next_monthly), half: banded });
    return { r, send: step.send, sendHalf: step.sendHalf ?? null, remindAt: banded ? halfFirst(step.remindAt, now, zone) : step.remindAt };
  });
  const share = await turn();
  // A full read may have left people behind it: say so, so the reminders' window reaches back to when the ticks fell behind (cron.ts) and
  // nobody past the first hour after nine is counted late and moved on unsent.
  if (due.results.length === A_TICK) share.more();
  const rows = share.fit(plans, 2);
  // Each person's claim and note are one group, and a group never splits across two batches.
  const groups: D1PreparedStatement[][] = [];
  const isNote = new Set<D1PreparedStatement>();
  for (const { r, send, sendHalf, remindAt } of rows) {
    // The claim: only from the value read, so a check kept in between (which sets its own time) is never written over.
    const group = [db.prepare('UPDATE users SET check_remind_at = ? WHERE id = ? AND check_remind_at = ?').bind(remindAt, r.user_id, r.check_remind_at)];
    // Each note lands only with the claim and only while no newer check was kept, under its fixed id, so a day is sent once.
    const guard = { sql: 'changes() = 1 AND NOT EXISTS (SELECT 1 FROM assessments a WHERE a.user_id = ? AND a.created_at > ?)', bind: [r.user_id, r.last_at] };
    if (send) {
      const words = r.band_stage !== null ? CHECK_NOTE_BAND : CHECK_NOTE;
      // note-link: /session?check=monthly
      const note = noteStmt(db, { id: `life-check-${r.user_id}-${send}`, userId: r.user_id, kind: 'reminder', title: words.title, body: words.body, link: words.link }, 'once', guard);
      isNote.add(note);
      group.push(note);
    } else if (sendHalf && r.band_stage !== null) {
      // A band user's halfway note (2026-12-01, round 12, workflow C): the circle's best so far in the app's words, linking to Pillars.
      const circle = r.band_stage.slice(r.band_stage.indexOf('|') + 1);
      // note-link: /tower
      const note = noteStmt(db, { id: `band-half-${r.user_id}-${sendHalf}`, userId: r.user_id, kind: 'reminder', title: BAND_HALF_TITLE, body: halfNoteBody(circle || null), link: '/tower' }, 'once', guard);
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
