import { CLOSED_KEEP_DAYS, INACTIVE_CLOSE_DAYS, INACTIVE_WARN_DAYS } from '@kreators/shared';
import { siteUrl } from '@kreators/shared/siteMeta';
import type { Env } from './env';
import { liveUser, newId, noteStmt, shiftDate } from './db';
import { sendEmail } from './ops';
import { deleteAccount, StillClosing } from './account';
import type { Turn } from './cronTick';

/**
 * An account nobody uses (the founder, 2026-11-29: "yes with auto deletion of account if no activity until 1 year with option to still
 * recover data"). The account's last day of use (`users.last_active_on`) moves with every sign-in and once a day with the session's own
 * write (sessions.ts). After INACTIVE_WARN_DAYS with none, one inbox note and, for an account with an email, one private email (never
 * marketing; the link from PUBLIC_URL) say it closes in a month unless they sign in, and that they can download their data first. After
 * INACTIVE_CLOSE_DAYS, once that warning is a month old (for an account with an email, a month after its mail really went: a mail that did
 * not go is tried again once a day, and the account waits), it is closed: `closed_at` and `closed_why = 'inactive'`, its sessions refused with
 * reason 'closed' (kept, so a device-only account can come back), its public page not open and its leaderboard yes held as 2. For
 * CLOSED_KEEP_DAYS after that a sign-in (an email account) or POST /auth/reopen from the device (a device-only one) opens it again with
 * nothing lost (`reopenAccount` in sessions.ts). Then it is marked 'deleting' and deleted with the same `deleteAccount` as Profile's delete,
 * with a nameless line in `data_requests`; a delete that stops part way is marked, so the next tick goes on from where it stopped.
 *
 * Never for staff or an admin, nor for anyone with a paid credit plan still running. An hourly job (cron.ts): it reads first, three small
 * reads through their own partial indexes (migration 0182), takes nothing from a tick when there is nothing to do, and every write is guarded
 * on the state it read, with the note on a fixed id, so a run twice or stopped half way sends nothing twice.
 */

/** Read at most this many of each in a tick: an hourly job with a day's margin, so a backlog clears in a few hours. */
const WARN_A_TICK = 20;
const CLOSE_A_TICK = 40;
/** A delete reads and writes most of the person's tables: one a tick, and only with this many round trips in hand. */
const DELETE_TRIPS = 24;
/** Round trips one warning email can take: the outbox row, and its call out. */
const MAIL_TRIPS = 2;
/**
 * A warning whose email did not go (mail not set up yet, or the provider down at that tick) is tried again, at most once a day each and this
 * many a tick, and only while mail is set up (RESEND_API_KEY), so nothing is written for a try that cannot go. Until one goes, an account
 * with an email is not closed: the terms promise the warning by email (2026-11-29, the review of round 3).
 */
const RETRY_A_TICK = 10;
const RETRY_EVERY_MS = 86_400_000;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** A day in words for a sentence the server writes: "29 December 2027". */
const inWords = (day: string): string => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1] ?? ''} ${day.slice(0, 4)}`;

/** Who the rule touches: never staff or an admin, nor anyone whose paid plan is still running. `now` names the parameter that holds the time now. */
const covered = (now: string) => `u.role = 'user' AND NOT EXISTS (SELECT 1 FROM credit_accounts a WHERE a.user_id = u.id AND a.plan != 'none' AND (a.plan_until IS NULL OR a.plan_until > ${now}))`;

/** The note and the email that say it closes in a month. The note links to the Profile tab's Your data card, where the export is. */
function warning(closesOn: string, hasEmail: boolean, site: string): { title: string; body: string; subject: string; mail: string } {
  const when = inWords(closesOn);
  const keep = hasEmail ? 'Sign in before then to keep it.' : 'Open the app on this device before then to keep it.';
  return {
    title: `Your account closes on ${when}`,
    subject: `Your kreators.app account closes on ${when}`,
    body: `We have not seen you here for almost a year. ${keep} You can download your data first, under Your data on your Profile tab.`,
    mail: [
      `We have not seen you on kreators.app for almost a year, so your account closes on ${when}.`,
      `Sign in before then to keep it: ${site}/signin`,
      'You can download your data first, under Your data on your Profile tab.',
      `After it closes, signing in within ${CLOSED_KEEP_DAYS} days opens it again with nothing lost. After that it is deleted.`,
    ].join('\n\n'),
  };
}

export async function runInactivity(db: D1Database, env: Env, now: Date, turn: Turn): Promise<number> {
  const at = now.toISOString();
  const today = at.slice(0, 10);
  const warnBy = shiftDate(today, -INACTIVE_WARN_DAYS);
  const closeBy = shiftDate(today, -INACTIVE_CLOSE_DAYS);
  const monthAgo = new Date(now.getTime() - CLOSED_KEEP_DAYS * 86_400_000).toISOString();
  const dayAgo = new Date(now.getTime() - RETRY_EVERY_MS).toISOString();
  // All four reads go out together (batchedReads): whom to warn, whom to close (an account with an email only a month after its mail went),
  // the one closed longest past its month (or a delete that stopped) and whether a second waits behind it, and the warnings whose mail to try again.
  const [warn, close, goneRows, retry] = await Promise.all([
    db
      .prepare(`SELECT u.id, u.email, u.last_active_on FROM users u INDEXED BY idx_users_last_active WHERE u.closed_at IS NULL AND u.last_active_on <= ?1 AND u.inactive_warned_at IS NULL AND u.handle IS NOT NULL AND ${liveUser('u')} AND ${covered('?2')} ORDER BY u.last_active_on LIMIT ${WARN_A_TICK}`)
      .bind(warnBy, at)
      .all<{ id: string; email: string | null; last_active_on: string }>(),
    db
      .prepare(`SELECT u.id FROM users u INDEXED BY idx_users_last_active WHERE u.closed_at IS NULL AND u.last_active_on <= ?1 AND u.inactive_warned_at <= ?2 AND (u.email IS NULL OR u.inactive_mailed_at <= ?2) AND ${liveUser('u')} AND ${covered('?3')} ORDER BY u.last_active_on LIMIT ${CLOSE_A_TICK}`)
      .bind(closeBy, monthAgo, at)
      .all<{ id: string }>(),
    db
      .prepare(`SELECT u.id FROM users u INDEXED BY idx_users_closed WHERE u.closed_at IS NOT NULL AND (u.closed_why = 'deleting' OR (u.closed_why = 'inactive' AND u.closed_at <= ?1)) AND ${covered('?2')} ORDER BY u.closed_at LIMIT 2`)
      .bind(monthAgo, at)
      .all<{ id: string }>(),
    env.RESEND_API_KEY
      ? db
          .prepare(`SELECT u.id, u.email, u.last_active_on, u.inactive_warned_at FROM users u INDEXED BY idx_users_unmailed WHERE u.inactive_warned_at IS NOT NULL AND u.inactive_mailed_at IS NULL AND u.closed_at IS NULL AND u.email IS NOT NULL AND u.inactive_warned_at < ?1 AND u.last_active_on <= ?2 AND ${liveUser('u')} AND ${covered('?3')} ORDER BY u.inactive_warned_at LIMIT ${RETRY_A_TICK}`)
          .bind(dayAgo, warnBy, at)
          .all<{ id: string; email: string; last_active_on: string; inactive_warned_at: string }>()
      : Promise.resolve({ results: [] as { id: string; email: string; last_active_on: string; inactive_warned_at: string }[] }),
  ]);
  const gone = goneRows.results[0] ?? null;
  if (!warn.results.length && !close.results.length && !gone && !retry.results.length) return 0;
  const mailing = retry.results.length > 0 || warn.results.some((r) => r.email);
  const share = await turn(gone ? DELETE_TRIPS : mailing ? 3 + MAIL_TRIPS : 2);
  let done = 0;
  const site = siteUrl(env.PUBLIC_URL);

  // First the delete, which needs the most room: the one closed longest, its month over. Marked first, so a sign-in can no longer open it,
  // and a stop part way goes on next tick.
  if (gone) {
    if (share.left() < DELETE_TRIPS) share.more();
    else {
      const mark = await db
        .prepare("UPDATE users SET closed_why = 'deleting' WHERE id = ?1 AND role = 'user' AND (closed_why = 'deleting' OR (closed_why = 'inactive' AND closed_at <= ?2))")
        .bind(gone.id, monthAgo)
        .run();
      if ((mark.meta.changes ?? 0) === 1) {
        try {
          await deleteAccount(db, gone.id, env);
          // Logged without a name, as Profile's delete is: the date, what was done, and why.
          await db.prepare("INSERT INTO data_requests (id, kind, requested_at, completed_at, outcome) VALUES (?, 'delete', ?, ?, 'account deleted after a year unused')").bind(newId(), at, new Date().toISOString()).run();
          done += 1;
          // One delete fits a tick. When another waits, the hourly jobs come back on the next tick (about 96 a day), not in an hour, so a
          // backlog (every account alive at the deploy reaches its year on one day) clears in days, not months past their thirty.
          if (goneRows.results.length > 1) share.more();
        } catch (e) {
          if (!(e instanceof StillClosing)) throw e;
          share.more();
        }
      }
    }
  }

  // Close (one statement each, guarded on the stamps it read). Whom to close and whom to warn never overlap: a close needs a warning a month old.
  if (close.results.length && share.left() > 0) {
    const rows = share.fit(close.results, 1);
    const res = await share.send([
      ...rows.map((r) =>
        db
          .prepare(
            "UPDATE users SET closed_at = ?1, closed_why = 'inactive', leaderboard_opt_in = CASE WHEN leaderboard_opt_in = 1 THEN 2 ELSE leaderboard_opt_in END WHERE id = ?2 AND closed_at IS NULL AND last_active_on <= ?3 AND inactive_warned_at <= ?4 AND (email IS NULL OR inactive_mailed_at <= ?4) AND role = 'user'",
          )
          .bind(at, r.id, closeBy, monthAgo),
      ),
      // The boards are kept a few hours (board_cache): a closed account leaves them now, as an account delete makes them.
      db.prepare('DELETE FROM board_cache'),
    ]);
    done += res.slice(0, rows.length).filter((x) => (x.meta.changes ?? 0) === 1).length;
  }

  // Warn: the stamp, the note and a check in one trip (the note on a fixed id per stretch of quiet; the check takes the note back when the
  // stamp missed because the person used the app since the read at the top of the tick), then the email only for a stamp that landed. A
  // warning whose mail did not go is tried again (`retry`): its stamp moves to now first, guarded on the one read, so one try a day goes out
  // however often the job runs, and the month before closing runs from that try. A mail the provider took is marked (`inactive_mailed_at`)
  // in one trip after them all; only that mark lets an account with an email close.
  if ((warn.results.length || retry.results.length) && share.left() > 0) {
    // Room for each mail is kept before the stamps go: up to two trips for the stamps, one for the marks, then MAIL_TRIPS a mail.
    let mailRoom = Math.max(0, Math.floor((share.left() - 3) / MAIL_TRIPS));
    const fresh = [...warn.results.filter((r) => !r.email), ...warn.results.filter((r) => r.email).slice(0, mailRoom)];
    mailRoom -= fresh.filter((r) => r.email).length;
    const again = retry.results.slice(0, Math.max(0, mailRoom));
    if (fresh.length < warn.results.length || again.length < retry.results.length) share.more();
    type Item = { id: string; email: string | null; last_active_on: string; tried: string | null };
    // Three statements a fresh warning and one a retry, counted as three each, so both always fit.
    const items = share.fit<Item>([...fresh.map((r) => ({ ...r, tried: null })), ...again.map((r) => ({ id: r.id, email: r.email, last_active_on: r.last_active_on, tried: r.inactive_warned_at }))], 3);
    const month = shiftDate(today, CLOSED_KEEP_DAYS);
    const words = items.map((r) => {
      // It closes a year after the last use, and never sooner than a month after this warning (or this try at its mail).
      const year = shiftDate(r.last_active_on, INACTIVE_CLOSE_DAYS);
      return { r, noteId: `inactive-${r.id}-${r.last_active_on}`, w: warning(year > month ? year : month, Boolean(r.email), site) };
    });
    // The note goes again when the person used the app since the read: then no stamp of this stretch holds.
    const unsaid = (noteId: string, r: Item) =>
      db.prepare('DELETE FROM notifications WHERE id = ?1 AND user_id = ?2 AND NOT EXISTS (SELECT 1 FROM users WHERE id = ?2 AND inactive_warned_at IS NOT NULL AND last_active_on = ?3)').bind(noteId, r.id, r.last_active_on);
    const note = (noteId: string, r: Item, w: ReturnType<typeof warning>, mode: 'once' | 'renew') =>
      noteStmt(db, { id: noteId, userId: r.id, kind: 'reminder', title: w.title, body: w.body, link: '/you#your-data', at }, mode);
    const stmts: D1PreparedStatement[] = [];
    const stampAt: number[] = [];
    for (const { r, noteId, w } of words) {
      stampAt.push(stmts.length);
      if (r.tried) stmts.push(db.prepare('UPDATE users SET inactive_warned_at = ?1 WHERE id = ?2 AND inactive_warned_at = ?3 AND inactive_mailed_at IS NULL AND closed_at IS NULL AND last_active_on <= ?4').bind(at, r.id, r.tried, warnBy));
      else stmts.push(db.prepare('UPDATE users SET inactive_warned_at = ?1 WHERE id = ?2 AND inactive_warned_at IS NULL AND closed_at IS NULL AND last_active_on <= ?3').bind(at, r.id, warnBy), note(noteId, r, w, 'once'), unsaid(noteId, r));
    }
    const res = await share.send(stmts);
    const mailed: typeof words = [];
    for (let i = 0; i < words.length; i++) {
      const landed = (res[stampAt[i] as number]?.meta.changes ?? 0) === 1;
      if (!landed) continue;
      const item = words[i] as (typeof words)[number];
      if (!item.r.tried) done += 1;
      if (!item.r.email) continue;
      share.outbound();
      // Private: it holds a sign-in link, so the outbox keeps a note in its place. Never marketing. Only 'sent' counts: 'skipped' (no mail
      // set up) and 'failed' (the provider said no, or could not be reached) are tried again tomorrow.
      const sent = await sendEmail(db, env, { private: true, userId: item.r.id, to: item.r.email, subject: item.w.subject, body: item.w.mail }).catch(() => 'failed' as const);
      if (sent === 'sent') mailed.push(item);
    }
    if (mailed.length) {
      await share.send(
        mailed.flatMap(({ r, noteId, w }) => [
          db.prepare('UPDATE users SET inactive_mailed_at = ?1 WHERE id = ?2 AND inactive_warned_at = ?1 AND inactive_mailed_at IS NULL').bind(at, r.id),
          // A late mail moves the closing day, so its note is said again with the day the mail says.
          ...(r.tried ? [note(noteId, r, w, 'renew'), unsaid(noteId, r)] : []),
        ]),
      );
      done += mailed.filter((m) => m.r.tried).length;
    }
  }
  return done;
}
