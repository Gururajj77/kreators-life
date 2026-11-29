import { CLOSED_KEEP_DAYS, sessionIdleEnded, type SignedOutReason } from '@kreators/shared';
import type { UserRow } from './env';
import { noteStmt } from './notes';
import type { Turn } from './cronTick';

/**
 * Sign-in sessions (2026-11-29, the founder: "do best practice"). A token is kept only as its SHA-256 hash, written `h:<hex>` in
 * `sessions.token`, so a copy of the database signs nobody in. Rows written before this hold the raw token; every lookup asks for both forms
 * on the primary key, and the first use rewrites a raw row to its hash (`touchSession`), so the deploy signed nobody out. `session_evictions`
 * keeps the hash too. A token the browser sends is two UUIDs (`newSession` in routes/auth.ts); anything else, a stored `h:` key sent back
 * included, is no session, so a leaked hash can never be used as a token.
 *
 * A session of an account with an email ends after SESSION_IDLE_DAYS with no use; a device-only account's never does, since it is the only
 * way in. Use is a UTC day stamp written at most once a day per session, after the answer (`touchSession`), with the account's own last day
 * of use beside it (inactivity.ts reads that). A closed account keeps its sessions, refused with reason 'closed', so a device-only account
 * can come back through POST /auth/reopen.
 */

const enc = new TextEncoder();
/** What a browser holds: hex and dashes, as `newSession` makes it. */
const TOKEN_RE = /^[0-9a-f-]{32,100}$/i;

/** The stored form of a token the browser sent, or null when it cannot be one. */
export async function sessionKey(token: string): Promise<string | null> {
  if (!TOKEN_RE.test(token)) return null;
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(token));
  return `h:${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/** A key as `sessions.token` holds it (a hash, or a raw token from before 2026-11-29), always as the hash: what `session_evictions` keeps. */
export async function asStoredHash(stored: string): Promise<string> {
  if (stored.startsWith('h:')) return stored;
  return (await sessionKey(stored)) ?? stored;
}

/** The Bearer token on a request, or ''. */
export const bearerOf = (header: string | undefined): string => (header && header.startsWith('Bearer ') ? header.slice(7).trim() : '');

/** The account and its session in one row: the session's own columns under names no users column has. */
export type SessionRow = UserRow & { session_key: string; session_seen: string | null; session_made: string };

/** One read on the primary key: the hashed form, and the raw form for a row written before the hash (`sessionKey` never lets a hash through as raw). */
export function sessionRow(db: D1Database, key: string, token: string): Promise<SessionRow | null> {
  return db
    .prepare('SELECT u.*, s.token AS session_key, s.last_seen_at AS session_seen, s.created_at AS session_made FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token IN (?1, ?2)')
    .bind(key, token)
    .first<SessionRow>();
}

/** The account alone, as the routes read it (`c.get('user')`): the session's columns taken off. */
export function userOf(row: SessionRow): UserRow {
  const { session_key: _k, session_seen: _s, session_made: _m, ...user } = row;
  return user as UserRow;
}

/** When a closed account is deleted: CLOSED_KEEP_DAYS after it was closed. */
export const closedUntil = (closedAt: string): string => new Date(Date.parse(closedAt) + CLOSED_KEEP_DAYS * 86_400_000).toISOString();

/** Whether this session may be used today, by the account's state and the session's last use. */
export function sessionOpen(row: SessionRow, today: string): boolean {
  return !row.closed_at && !sessionIdleEnded(Boolean(row.email), row.session_seen, row.session_made, today);
}

/**
 * Why a found session is refused, as the 401's body, or null when it may be used. A closed account says so, with whether it is device-only
 * (its screen offers to open it again) and until when that works. A session idle too long is moved to `session_evictions` as 'expired', so
 * the next try says the same.
 */
export async function refusedSession(db: D1Database, row: SessionRow, key: string, today: string): Promise<Record<string, unknown> | null> {
  if (row.closed_at) return { error: 'unauthorized', reason: 'closed' satisfies SignedOutReason, device: !row.email, until: closedUntil(row.closed_at) };
  if (!sessionIdleEnded(Boolean(row.email), row.session_seen, row.session_made, today)) return null;
  await db
    .batch([
      db.prepare("INSERT OR IGNORE INTO session_evictions (token, user_id, created_at, reason) VALUES (?, ?, ?, 'expired')").bind(key, row.id, new Date().toISOString()),
      // Both forms: the cron may have rewritten a raw row to its hash since it was read (hashOldSessions).
      db.prepare('DELETE FROM sessions WHERE token IN (?, ?)').bind(key, row.session_key),
    ])
    .catch(() => undefined);
  return { error: 'unauthorized', reason: 'expired' satisfies SignedOutReason };
}

/** Why a token that finds no session was signed out, if it was: the device limit (rows before 2026-11-29 have no reason), 90 days unused, or Sign out everywhere. */
export async function evictedWhy(db: D1Database, key: string, token: string): Promise<SignedOutReason | null> {
  const row = await db.prepare('SELECT reason FROM session_evictions WHERE token IN (?1, ?2) LIMIT 1').bind(key, token).first<{ reason: string | null }>();
  if (!row) return null;
  return row.reason === 'expired' || row.reason === 'everywhere' ? row.reason : 'devices';
}

/** Whether the once-a-day write is due: not yet seen today, or still held under its raw token. */
export const touchDue = (row: SessionRow, key: string, today: string): boolean => row.session_seen !== today || row.session_key !== key;

/**
 * The once-a-day write, sent after the answer: the session's day (and its hash, the first time a raw row is used) and the account's own
 * last day of use, which also clears a warning that it is about to close. Two statements in one round trip. A deleted account has no handle,
 * so a request that deleted the account writes nothing back onto it.
 */
export function touchSession(db: D1Database, row: SessionRow, key: string, today: string): Promise<unknown> {
  return db.batch([
    db.prepare('UPDATE sessions SET token = ?1, last_seen_at = ?2 WHERE token = ?3').bind(key, today, row.session_key),
    db
      .prepare('UPDATE users SET last_active_on = ?1, inactive_warned_at = NULL, inactive_mailed_at = NULL WHERE id = ?2 AND closed_at IS NULL AND handle IS NOT NULL AND (last_active_on IS NULL OR last_active_on < ?1 OR inactive_warned_at IS NOT NULL)')
      .bind(today, row.id),
  ]);
}

/**
 * Rows written before the hash (2026-11-29) hold the token itself until that device is used again, and one never used again would keep it
 * for good (a device-only account's never ends by idle), so a copy of the database could open it. The cron's hourly job rewrites them to
 * their hash, HASH_A_RUN a run from each table, coming back on the next tick while more are left (the review of round 3). Every token a
 * browser holds is hex and dashes, and every stored hash starts 'h:', which sorts after any hex digit, so `token < 'h:'` is a range on the
 * primary key that reads only raw rows, and nothing at all once they are gone. A row whose token could never be sent (`sessionKey` refuses
 * it) is no way in, so it goes. The device keeps working: every lookup asks for the hash. Each row is two statements, safe to send twice:
 * the rewrite (OR IGNORE, should the hashed row be there already) and the raw row's delete, which then finds it only when the rewrite could not.
 */
const HASH_A_RUN = 50;
export async function hashOldSessions(db: D1Database, turn: Turn): Promise<number> {
  const [live, evicted] = await Promise.all([
    db.prepare(`SELECT token FROM sessions WHERE token < 'h:' LIMIT ${HASH_A_RUN}`).all<{ token: string }>(),
    db.prepare(`SELECT token FROM session_evictions WHERE token < 'h:' LIMIT ${HASH_A_RUN}`).all<{ token: string }>(),
  ]);
  if (!live.results.length && !evicted.results.length) return 0;
  const share = await turn();
  const rows = [...live.results.map((r) => ({ raw: r.token, table: 'sessions' as const })), ...evicted.results.map((r) => ({ raw: r.token, table: 'session_evictions' as const }))];
  const keyed = await Promise.all(share.fit(rows, 2).map(async (r) => ({ ...r, key: await sessionKey(r.raw) })));
  if (live.results.length === HASH_A_RUN || evicted.results.length === HASH_A_RUN) share.more();
  await share.send(
    keyed.flatMap(({ raw, key, table }) => [
      ...(key ? [db.prepare(`UPDATE OR IGNORE ${table} SET token = ?1 WHERE token = ?2`).bind(key, raw)] : []),
      db.prepare(`DELETE FROM ${table} WHERE token = ?`).bind(raw),
    ]),
  );
  return keyed.length;
}

/** Work that must not hold the answer up or fail it: kept alive after the answer where the platform allows, and its errors swallowed. */
export function afterAnswer(c: { readonly executionCtx: { waitUntil(p: Promise<unknown>): void } }, work: Promise<unknown>): void {
  const quiet = work.catch(() => undefined);
  try {
    c.executionCtx.waitUntil(quiet);
  } catch {
    // no execution context (a test): the write still runs on its own
  }
}

/**
 * Open an account that was closed after a year unused (inactivity.ts), with nothing lost: a sign-in, a password reset, or POST /auth/reopen
 * from the device that holds a device-only account's session. Guarded on the state it reads, so two at once open it once, and never once the
 * month is over and the delete has begun ('deleting'). The leaderboard's yes, held as 2 while closed, comes back. One note says so, once a day.
 */
export async function reopenAccount(db: D1Database, userId: string): Promise<boolean> {
  const now = new Date().toISOString();
  const done = await db
    .prepare("UPDATE users SET closed_at = NULL, closed_why = NULL, inactive_warned_at = NULL, inactive_mailed_at = NULL, last_active_on = ?1, leaderboard_opt_in = CASE WHEN leaderboard_opt_in = 2 THEN 1 ELSE leaderboard_opt_in END WHERE id = ?2 AND closed_why = 'inactive'")
    .bind(now.slice(0, 10), userId)
    .run();
  if ((done.meta.changes ?? 0) !== 1) return false;
  await noteStmt(db, { id: `reopened-${userId}-${now.slice(0, 10)}`, userId, kind: 'reminder', title: 'Your account is open again', body: 'Nothing was lost. Everything is where you left it.', link: '/home', at: now }, 'once').run();
  return true;
}
