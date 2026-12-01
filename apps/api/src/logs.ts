import type { Context, MiddlewareHandler } from 'hono';
import type { AppEnv } from './env';

/**
 * The app's own log: what changed, where, by whom, and what went wrong. Super admins read it (Observability, Logs).
 * It keeps a line, never a request: no body, no query string, and ids in the path are replaced. The areas below are the person's own
 * and leave nothing but a bare server-error line, with no name and no path.
 */
export type LogLevel = 'info' | 'warn' | 'error';
// All tables (2026-11-13) holds the journal and every tracker, so its paths stay out of the log too.
const PRIVATE_AREAS = new Set(['journal', 'wellbeing', 'companion', 'discover', 'assistant', 'fitness', 'tables', 'band']);
/** Kreators Run's own movement tool writes the same wellbeing rows as Fitness, so its paths are private too, though the rest of /run is not. */
const isPrivatePath = (clean: string, area: string): boolean => PRIVATE_AREAS.has(area) || clean === '/run/move' || clean.startsWith('/run/move/');
/** Old lines go after thirty days (`tidyOld` in cron.ts). */
export const LOG_KEEP_DAYS = 30;
/** A plain read that takes longer than this is logged as a warning ("slow read"), so slow screens show up in Logs with their time. */
export const SLOW_READ_MS = 1500;

export interface LogLine {
  level: LogLevel;
  area: string;
  method?: string;
  path?: string;
  status?: number;
  ms?: number;
  actorId?: string | null;
  actorName?: string | null;
  message?: string;
}

/** The words under /inbox that are routes, not a note's id (/inbox/read-all, /inbox/archive-read, /inbox/archived). */
const INBOX_WORDS = new Set(['read-all', 'archive-read', 'archived']);

/** `/api/community/3f2a.../reply` becomes `/community/:id/reply`. */
export function cleanPath(path: string): string {
  const parts = path.replace(/^\/api/, '').split('/');
  // The address of a client link, agreement, invoice or document is its key: it never reaches the log (parts[0] is empty, so /public/agency/<token> is at 3).
  // A page of the app that holds one (/a/<token>, /k/, /i/, /d/) is named the same way.
  // A life coach's invite link (/public/coach-join/<token>, /me/coach/join/<token>, the page /coach/join/<token>) is the same, and so is a team link (/public/team-link/<token>, the page /t/<token>).
  // An invite code to join (/public/invite/<code>, the page /join/<code>) is a live key too (2026-11-10).
  // So is a private calendar link (/public/calendar/<token>.ics, the whole segment with its .ics): a switched-off feed's 404 polls would log it (2026-11-29).
  const invite = parts[1] === 'public' && (parts[2] === 'coach-join' || parts[2] === 'invite') ? 3 : parts[1] === 'me' && parts[2] === 'coach' && parts[3] === 'join' ? 4 : parts[1] === 'coach' && parts[2] === 'join' ? 3 : parts[1] === 'join' ? 2 : -1;
  const at = invite > 0 ? invite : parts[1] === 'public' && (parts[2] === 'agency' || parts[2] === 'contracts' || parts[2] === 'invoices' || parts[2] === 'team-link' || parts[2] === 'calendar') ? (parts[2] === 'agency' && parts[3] === 'doc' ? 4 : 3) : ['a', 'k', 'i', 'd', 't'].includes(parts[1] ?? '') ? 2 : -1;
  // A note's id says what it is about (`supp-<user>-morning-<day>`, `focus-<user>-<day>`, `task-<id>-<day>`), so under /inbox it is always `:id`;
  // and a segment holding a UUID anywhere is an id, not only one that starts with it.
  const note = parts[1] === 'inbox' && parts[2] && !INBOX_WORDS.has(parts[2]) ? 2 : -1;
  return parts
    .map((seg, i) => (i === at && seg ? ':token' : i === note || /[0-9a-f]{8}-[0-9a-f]{4}-/i.test(seg) || /^[0-9a-f]{16,}$/i.test(seg) || /^\d{5,}$/.test(seg) ? ':id' : seg))
    .join('/')
    .slice(0, 160);
}
export const areaOf = (clean: string): string => clean.split('/')[1] || 'core';

export async function writeLog(db: D1Database, line: LogLine): Promise<void> {
  try {
    await db
      .prepare('INSERT INTO app_logs (at, level, area, method, path, status, ms, actor_id, actor_name, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(new Date().toISOString(), line.level, line.area.slice(0, 40), line.method ?? '', line.path ?? '', line.status ?? 0, Math.round(line.ms ?? 0), line.actorId ?? null, line.actorName ?? null, (line.message ?? '').slice(0, 300))
      .run();
  } catch {
    // a log line must never break the request it describes
  }
}

/**
 * Wraps every API call. A change (anything but a read), a refusal, a failure: a line. A plain read that worked: nothing, so the log stays
 * readable, unless it took SLOW_READ_MS or more (then a warning with its time). Sign-in failures count (they show who is trying), a missing session does not (it is every signed-out visitor).
 * Nor do a sign-out, a read with no session that found nothing or was refused (404, 403), or a refusal more than LOG_OVER past its limit (2026-11-29).
 */
export const logger = (): MiddlewareHandler<AppEnv> => async (c, next) => {
  const started = Date.now();
  await next();
  const method = c.req.method;
  if (method === 'OPTIONS') return;
  // The path the router matched (decoded), so /api/%6Aournal is the journal's private area like /api/journal.
  const clean = cleanPath(c.req.path);
  if (clean === '/health' || clean.startsWith('/internal/logs') || clean === '/public/client-error' || clean === '/public/vitals') return;
  // A refusal far past its limit (`logSkip`, set by `rateLimit` in ops.ts) leaves no line: the first LOG_OVER refusals of that key did.
  if (c.get('logSkip')) return;
  const status = c.res.status;
  const area = areaOf(clean);
  const user = c.get('user') as { id: string; display_name: string } | undefined;
  // Signing out needs no session and names nobody, and a read with no session that found nothing or was refused (404 or 403: a typed address,
  // a crawler on a dead public link) is not a change or a refusal of anyone: neither is a line, so a visitor without an account cannot spend
  // the day's writes through the log (2026-11-29). The alerts count failed sign-ins, 429s and server errors, which still write.
  // A sign-out that broke (5xx) still writes its error line, so the alert for server errors counts it. A try of the shared admin key on
  // /admin is never skipped: its door (adminKeyDoor in ops.ts) holds each address to a few guesses, and Logs is where wrong ones show.
  const keyTry = area === 'admin' && Boolean(c.req.header('X-Admin-Key'));
  if ((method === 'POST' && clean === '/auth/signout' && status < 500) || (!user && !keyTry && (status === 404 || status === 403) && (method === 'GET' || method === 'HEAD'))) return;
  const note = (c.get('logNote') as string | undefined) ?? '';
  const took = Date.now() - started;
  let level: LogLevel = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
  let message = note;
  // Hono answers a HEAD with the GET route, so a HEAD is a read too (a link checker, an uptime probe).
  if (level === 'info' && (method === 'GET' || method === 'HEAD')) {
    // A read that worked is not a line, unless it was slow.
    if (took < SLOW_READ_MS) return;
    level = 'warn';
    message = note || 'slow read';
  }
  if (status === 401 && !clean.startsWith('/auth/')) return;
  const run = (p: Promise<void>) => {
    try {
      c.executionCtx.waitUntil(p);
    } catch {
      void p;
    }
  };
  if (isPrivatePath(clean, area)) {
    if (level === 'error') run(writeLog(c.env.DB, { level, area: 'private', status, ms: Date.now() - started, message: 'a server error in a private area' }));
    return;
  }
  // A team member working on someone's Agency is named, not the owner whose agency it is.
  const team = c.get('team');
  run(writeLog(c.env.DB, { level, area, method, path: clean, status, ms: took, actorId: team?.memberId ?? user?.id ?? null, actorName: team?.memberName ?? user?.display_name ?? null, message }));
};

/** What the browser reports when a screen breaks. No person, no body: a short message and the screen it happened on. */
export async function writeClientError(c: Context<AppEnv>, body: { message?: unknown; path?: unknown }): Promise<void> {
  const message = typeof body.message === 'string' ? body.message.replace(/\s+/g, ' ').slice(0, 200) : '';
  const path = typeof body.path === 'string' ? cleanPath(body.path.split('?')[0]!.split('#')[0]!) : '';
  if (!message) return;
  await writeLog(c.env.DB, { level: 'error', area: 'client', method: 'GET', path, message });
}
