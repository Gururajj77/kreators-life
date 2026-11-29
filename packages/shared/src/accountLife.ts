// ---------------------------------------------------------------------------
// How long a sign-in and an account last without use (the founder, 2026-11-29: "yes with auto deletion of account if no activity until
// 1 year with option to still recover data"). The server's session check, the cron's inactivity job and the screens read these.
// ---------------------------------------------------------------------------

/** A session of an account with an email ends after this many days with no use. A device-only account's session never ends this way: it is the only way in. */
export const SESSION_IDLE_DAYS = 90;
/** After this many days with no use, the account is told once (an inbox note and a private email) that it closes in a month. */
export const INACTIVE_WARN_DAYS = 335;
/** After this many days with no use, and once that warning is a month old, the account is closed. */
export const INACTIVE_CLOSE_DAYS = 365;
/** A closed account can be opened again for this many days, with nothing lost. Then it is deleted. */
export const CLOSED_KEEP_DAYS = 30;

/** Why a device was signed out, as the server says it on a 401 (`reason`) and the sign-in screen explains it. */
export const SIGNED_OUT_REASONS = ['devices', 'expired', 'closed', 'everywhere'] as const;
export type SignedOutReason = (typeof SIGNED_OUT_REASONS)[number];
const REASON_BY_KEY: Record<string, SignedOutReason> = Object.assign(Object.create(null) as Record<string, SignedOutReason>, Object.fromEntries(SIGNED_OUT_REASONS.map((r) => [r, r])));
/** A reason the server sent, or null for anything else (an own key only, so "constructor" is nothing). */
export const signedOutReasonOf = (v: unknown): SignedOutReason | null => (typeof v === 'string' ? (REASON_BY_KEY[v] ?? null) : null);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = (d: string): number => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));

/** Whole days from one YYYY-MM-DD to a later one (negative when it is earlier). */
function daysFrom(from: string, to: string): number {
  return Math.round((dayMs(to) - dayMs(from)) / 86_400_000);
}

/**
 * Whether a session last used on `seenDay` has ended by `today` (both UTC days). Only an account with an email ends this way, after
 * `SESSION_IDLE_DAYS` with no use; a session never seen counts from the day it was made (`madeDay`).
 */
export function sessionIdleEnded(hasEmail: boolean, seenDay: string | null, madeDay: string, today: string): boolean {
  if (!hasEmail) return false;
  const from = seenDay && DAY.test(seenDay) ? seenDay : madeDay.slice(0, 10);
  if (!DAY.test(from) || !DAY.test(today)) return false;
  return daysFrom(from, today) > SESSION_IDLE_DAYS;
}

/** Where an account stands on `today` (a UTC day) by its last day of use and its stamps: the one reading of the inactivity rule. */
export type AccountStage = 'open' | 'warn' | 'close' | 'closed' | 'delete';
export function accountStage(a: { lastActiveOn: string | null; warnedAt: string | null; closedAt: string | null; exempt: boolean }, today: string): AccountStage {
  if (a.closedAt) return daysFrom(a.closedAt.slice(0, 10), today) >= CLOSED_KEEP_DAYS ? 'delete' : 'closed';
  if (a.exempt || !a.lastActiveOn || !DAY.test(a.lastActiveOn)) return 'open';
  const idle = daysFrom(a.lastActiveOn, today);
  if (idle >= INACTIVE_CLOSE_DAYS && a.warnedAt && daysFrom(a.warnedAt.slice(0, 10), today) >= CLOSED_KEEP_DAYS) return 'close';
  if (idle >= INACTIVE_WARN_DAYS && !a.warnedAt) return 'warn';
  return 'open';
}

/**
 * The day a form that makes an account counts age on: the device's own day when it is a real day within one day of the server's UTC day
 * (so someone just past midnight in India is not a day younger), else the UTC day. Anything else a device sends is not trusted.
 */
export function deviceDayOr(sent: unknown, utcDay: string): string {
  if (typeof sent !== 'string' || !DAY.test(sent)) return utcDay;
  const back = new Date(dayMs(sent)).toISOString().slice(0, 10);
  if (back !== sent) return utcDay;
  return Math.abs(daysFrom(utcDay, sent)) <= 1 ? sent : utcDay;
}
