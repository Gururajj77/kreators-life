import { DEFAULT_ZONE, periodFor, periodShift, zonedToUtc } from '@kreators/shared';
import { FUNNEL_SCAN_MAX, FUNNEL_STEPS, FUNNEL_WEEKS, type FunnelStep, type GrowthFunnelResponse, type GrowthFunnelWeek } from '@kreators/shared/changeLog';
import { dayInZone, liveUser } from './db';

/**
 * The growth funnel in Dev Tools (2026-11-29, the founder: "analytics and measurement that is reliable and privacy-conscious"): for the
 * accounts made in each of the last eight weeks, how many went on to each step. Counts only and nameless, from facts the app already keeps,
 * so there is no new tracking and nothing a visitor's browser sends:
 * - with an email: `users.email` (a device-only account has none);
 * - set up: `users.onboarded_at`; came through an event: `users.attendee_event`; came with an invite code: `invite_codes.used_by`;
 * - ticked a first task: a task with status done; used it on three days: a Daily check-in or a task's tick on three different days, the
 *   rule the invite referral pays on (invites.ts), read on India's clock;
 * - finished the strategy session: a signed contract, the part that makes the session a plan.
 *
 * Workers Free: one statement for the counts and one for the cap, sent in one round trip (batchedReads). Both read only the accounts made
 * since the first week's Monday, newest first, through idx_users_created (migration 0191), at most FUNNEL_SCAN_MAX of them; every step past
 * the row itself is an EXISTS or a LIMIT through an index on the person (idx_invite_codes_used_by, idx_nodes_user_kind,
 * idx_xp_user_source and idx_nodes_user_done, contracts_user), and the three-days count stops at the third day it finds.
 * (Until 0191 it read the newest 5,000 accounts by rowid, whatever their age; round 3's review asked for the range.)
 * Weeks run Monday to Sunday in DEFAULT_ZONE, the one fallback zone, so a week is the same for everyone who reads it.
 */
export async function growthFunnel(db: D1Database, now = new Date()): Promise<GrowthFunnelResponse> {
  const thisWeek = periodFor('week', dayInZone(DEFAULT_ZONE, now));
  const weeks = Array.from({ length: FUNNEL_WEEKS }, (_, i) => periodShift(thisWeek, i - (FUNNEL_WEEKS - 1)));
  const starts = weeks.map((w) => zonedToUtc(w.start, 0, DEFAULT_ZONE).toISOString());
  const first = starts[0] ?? now.toISOString();
  // India's clock as SQLite's date() modifier ("+330 minutes"), read from the zone rule itself, never typed in.
  const day = dayInZone(DEFAULT_ZONE, now);
  const shiftMin = Math.round((Date.parse(`${day}T00:00:00.000Z`) - zonedToUtc(day, 0, DEFAULT_ZONE).getTime()) / 60_000);
  const shift = `${shiftMin >= 0 ? '+' : ''}${shiftMin} minutes`;
  // The week a row falls in (0 the oldest, 7 this week), tried newest first: ?2 is this week's start, ?3 the week before, and so on; the
  // last of them is the first week's Monday, which the range below starts from, so every row read falls in a week.
  const newestFirst = [...starts].reverse();
  const weekCase = `CASE ${newestFirst.map((_, j) => `WHEN created_at >= ?${2 + j} THEN ${FUNNEL_WEEKS - 1 - j}`).join(' ')} ELSE -1 END`;
  const fromParam = `?${1 + newestFirst.length}`;
  const [counts, edge] = await Promise.all([
    db
      .prepare(
        `SELECT wk, COUNT(*) AS made,
           COALESCE(SUM(email IS NOT NULL), 0) AS email,
           COALESCE(SUM(onboarded_at IS NOT NULL), 0) AS setup,
           COALESCE(SUM(attendee_event IS NOT NULL), 0) AS event,
           COALESCE(SUM(EXISTS (SELECT 1 FROM invite_codes i WHERE i.used_by = u.id)), 0) AS invite,
           COALESCE(SUM(EXISTS (SELECT 1 FROM nodes n WHERE n.user_id = u.id AND n.kind = 'task' AND n.status = 'done')), 0) AS task,
           COALESCE(SUM((SELECT COUNT(*) FROM (SELECT DISTINCT d FROM (
               SELECT date(x.created_at, ?1) AS d FROM xp_events x WHERE x.user_id = u.id AND x.source = 'checkin'
               UNION ALL SELECT date(n.completed_at, ?1) FROM nodes n WHERE n.user_id = u.id AND n.kind = 'task' AND n.status = 'done' AND n.completed_at IS NOT NULL
             ) LIMIT 3)) >= 3), 0) AS three_days,
           COALESCE(SUM(EXISTS (SELECT 1 FROM contracts c WHERE c.user_id = u.id)), 0) AS session
         FROM (SELECT id, email, onboarded_at, attendee_event, display_name, ${weekCase} AS wk FROM users
               WHERE created_at >= ${fromParam} ORDER BY created_at DESC LIMIT ${FUNNEL_SCAN_MAX}) u
         WHERE u.wk >= 0 AND ${liveUser('u')}
         GROUP BY wk`,
      )
      .bind(shift, ...newestFirst)
      .all<{ wk: number; made: number; email: number; setup: number; event: number; invite: number; task: number; three_days: number; session: number }>(),
    // Whether more accounts were made in the window than the scan reads: one more than its allowance, counted from the index alone. Then
    // the oldest weeks are short, and the screen says so.
    db.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM users WHERE created_at >= ?1 LIMIT ${FUNNEL_SCAN_MAX + 1})`).bind(first).first<{ n: number }>(),
  ]);
  const zero = () => Object.fromEntries(FUNNEL_STEPS.map((s) => [s, 0])) as Record<FunnelStep, number>;
  const out: GrowthFunnelWeek[] = weeks.map((w) => ({ start: w.start, end: w.end, counts: zero() }));
  const totals = zero();
  for (const r of counts.results) {
    const week = out[r.wk];
    if (!week) continue;
    const row: Record<FunnelStep, number> = { made: r.made, email: r.email, setup: r.setup, event: r.event, invite: r.invite, task: r.task, threeDays: r.three_days, session: r.session };
    for (const s of FUNNEL_STEPS) {
      week.counts[s] = Number(row[s]) || 0;
      totals[s] += week.counts[s];
    }
  }
  return { weeks: out, totals, capped: (edge?.n ?? 0) > FUNNEL_SCAN_MAX };
}
