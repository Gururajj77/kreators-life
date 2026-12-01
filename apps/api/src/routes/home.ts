import { Hono } from 'hono';
import { latestExtras, latestProfile, settingsOf } from './discover';
import { briefFor, briefPath, DEFAULT_ZONE, formatCount, LOCALE, gettingStarted, isAutoHandle, levelProgress, monthShift, nudgeFor, parseCoachShare, periodFor, RELATIONSHIPS, zonedToUtc, type BriefLine, type DailyBrief, type HomeFloor, type HomeResponse, type HomeUpNext, type RelationshipKey } from '@kreators/shared';
import type { AppEnv } from '../env';
import { can, currencyOf, DATE_RE, dayInZone, hiddenByBlock, liveUser, nameOf, nowIso, parseList, personDay, shiftDate, streakNow, objectBody } from '../db';
import { resolveAccess } from '../access';
import { isCoach, LINK, type LinkRow } from '../coaching';
import { lifeSummary } from './life';
import { summaryFor } from './wellbeing';
import { dumpCountStmt } from '../brainDumpRead';
import { nextReviews, planForBrief } from './session';
import { AREA_HOME, checkIsDue, nextCheckFrom } from '@kreators/shared/lifePlan';
import { startHere, startHereOnHome } from '@kreators/shared/lifePlanAreas';
import { isBandKey } from '@kreators/shared/band';
import { circleFrom, parseCircle, type BriefBand } from '@kreators/shared/bandPath';

/**
 * One screen that answers "how am I doing" before "what do I do": the numbers and their trend,
 * today's three, the floors, the five areas, money and sales when those modules are on, and what is next.
 */
export const home = new Hono<AppEnv>();

/** A plain day for a note, not a raw ISO string ("chat opens 2026-11-04"), on the person's own calendar (the Worker's zone is UTC). */
const dayOf = (iso: string, zone: string) => {
  try {
    return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone: zone });
  } catch {
    // A zone the runtime does not know reads as the default, as dayInZone does.
    return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone: DEFAULT_ZONE });
  }
};

/** The team's lines on the brief: one kept answer for every staff member (board_cache, migration 0118), five minutes old at most. */
const TEAM_BRIEF_KEY = 'team-brief';
const TEAM_BRIEF_KEEP_MS = 5 * 60_000;

home.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // The person's own today when the device sends none (never the server's UTC day: the hidden tasks' "until tomorrow" reads it).
  // A sent day is checked as a real calendar day (DATE_RE): 2026-13-45 once threw in shiftDate and answered 500.
  const asked = c.req.query('date') ?? '';
  const date = DATE_RE.test(asked) ? asked : dayInZone(user.timezone);
  const hourRaw = Number(c.req.query('hour'));
  const hour = Number.isFinite(hourRaw) && hourRaw >= 0 && hourRaw <= 23 ? Math.floor(hourRaw) : new Date().getUTCHours();
  const month = date.slice(0, 7);
  const nowIso = new Date().toISOString();
  const soon = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  const days: string[] = [];
  for (let i = 13; i >= 0; i -= 1) days.push(new Date(new Date(`${date}T00:00:00Z`).getTime() - i * 86_400_000).toISOString().slice(0, 10));
  // The xp and ticks of each day are counted on the person's own day (2026-11-13: with the UTC day, xp earned after midnight in India
  // read as yesterday's until 05:30, and Home's "today" said 0), from their midnight fourteen days back.
  const zone = user.timezone || DEFAULT_ZONE;
  const sinceLocal = zonedToUtc(days[0] as string, 0, zone).toISOString();
  // Each day's own midnight through zonedToUtc (never one offset for all fourteen: across a clock change the days before it would
  // shift by an hour; review 2026-11-13). The SQL turns an instant into its day's index 0 to 13 by these thirteen boundaries.
  const bounds = days.slice(1).map((d) => zonedToUtc(d, 0, zone).toISOString());
  const dayIndexSql = (col: string) => `CASE ${bounds.map((_, i) => `WHEN ${col} < ?${i + 3} THEN ${i}`).join(' ')} ELSE ${bounds.length} END`;

  const [xpRows, taskRows, floors, pillars, sparkDone, waiting, doneRecently, unread, fin, dues, overdue, dueSoon, shopCounts, orderDays, events, bookings, circles, life, wb, journalDays, chat, srcRows, reads, runs, dumps] = await Promise.all([
    db.prepare(`SELECT ${dayIndexSql('created_at')} AS i, SUM(amount) AS xp FROM xp_events WHERE user_id = ?1 AND created_at >= ?2 GROUP BY i`).bind(user.id, sinceLocal, ...bounds).all<{ i: number; xp: number }>(),
    db.prepare(`SELECT ${dayIndexSql('completed_at')} AS i, COUNT(*) AS n FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status = 'done' AND completed_at >= ?2 GROUP BY i`).bind(user.id, sinceLocal, ...bounds).all<{ i: number; n: number }>(),
    db.prepare('SELECT relationship, xp FROM relationship_scores WHERE user_id = ?').bind(user.id).all<{ relationship: RelationshipKey; xp: number }>(),
    db.prepare("SELECT relationship, COUNT(*) AS n FROM nodes INDEXED BY idx_nodes_user_done WHERE user_id = ? AND kind = 'pillar' AND status = 'active' GROUP BY relationship").bind(user.id).all<{ relationship: RelationshipKey; n: number }>(),
    db.prepare('SELECT relationship FROM spark_completions WHERE user_id = ? AND date = ?').bind(user.id, date).first<{ relationship: RelationshipKey }>(),
    // The tasks waiting, and the open business (2026-11-07) for the count on Close the unfinished, in one read. The open count is what
    // Daily's Unfinished view lists: a kind, and a day that has come or no day at all (four-check: one given a later day had kept counting).
    // A task hidden on the day (2026-11-12) counts in neither, as on Daily.
    db
      .prepare("SELECT COALESCE(SUM(CASE WHEN do_date IS NULL OR do_date <= ?1 THEN 1 ELSE 0 END), 0) AS n, COALESCE(SUM(CASE WHEN open_kind IN ('unfinished', 'unresolved', 'undecided') AND (COALESCE(do_date, due_date) IS NULL OR COALESCE(do_date, due_date) <= ?1) THEN 1 ELSE 0 END), 0) AS open FROM nodes WHERE user_id = ?2 AND kind = 'task' AND status = 'active' AND (hidden_until IS NULL OR hidden_until < ?1)")
      .bind(date, user.id)
      .first<{ n: number; open: number }>(),
    db.prepare("SELECT COUNT(*) AS n FROM nodes WHERE user_id = ? AND kind = 'task' AND status = 'done' AND completed_at >= ?").bind(user.id, new Date(Date.now() - 86_400_000).toISOString()).first<{ n: number }>(),
    db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL').bind(user.id).first<{ n: number }>(),
    // The month as a range ('2026-11' to '2026-12', exactly the rows LIKE '2026-11%' finds), so idx_fin_tx_user_date reads only that month.
    db.prepare('SELECT kind, currency, SUM(amount_cents) AS cents, COUNT(*) AS n FROM finance_transactions WHERE user_id = ? AND date >= ? AND date < ? GROUP BY kind, currency').bind(user.id, month, monthShift(month, 1)).all<{ kind: 'income' | 'expense'; currency: string; cents: number; n: number }>(),
    db.prepare("SELECT direction, SUM(amount_cents) AS cents FROM finance_dues WHERE user_id = ? AND status = 'open' GROUP BY direction").bind(user.id).all<{ direction: 'owe' | 'owed'; cents: number }>(),
    db.prepare("SELECT COUNT(*) AS n FROM invoices WHERE user_id = ? AND status = 'sent' AND due_date IS NOT NULL AND due_date < ?").bind(user.id, date).first<{ n: number }>(),
    db.prepare("SELECT COUNT(*) AS n FROM finance_dues WHERE user_id = ? AND status = 'open' AND direction = 'owe' AND due_date IS NOT NULL AND due_date <= ?").bind(user.id, soon).first<{ n: number }>(),
    // The views and followers are counted only for someone with a product, the one case the Shop card shows them (a busy page with no
    // product paid a growing count on every Home open). A CASE reads its THEN only when its WHEN holds.
    db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM products WHERE owner_id = ?1 AND status != 'archived') AS products,
          (SELECT COUNT(*) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test') AND created_at >= ?2) AS orders,
          (SELECT COALESCE(SUM(points),0) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test') AND created_at >= ?2) AS points,
          (SELECT COALESCE(SUM(cents),0) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test') AND created_at >= ?2) AS cents,
          (SELECT currency FROM orders WHERE owner_id = ?1 AND cents > 0 ORDER BY created_at DESC LIMIT 1) AS currency,
          (SELECT CASE WHEN EXISTS (SELECT 1 FROM products WHERE owner_id = ?1 AND status != 'archived') THEN (SELECT COUNT(*) FROM page_events WHERE owner_id = ?1 AND kind = 'view') ELSE 0 END) AS views,
          (SELECT CASE WHEN EXISTS (SELECT 1 FROM products WHERE owner_id = ?1 AND status != 'archived') THEN (SELECT COUNT(*) FROM follows WHERE owner_id = ?1) ELSE 0 END) AS followers`,
      )
      .bind(user.id, `${month}-01T00:00:00`)
      .first<{ products: number; orders: number; points: number; cents: number; currency: string | null; views: number; followers: number }>(),
    // Orders by the person's own day, the xp read's day index (the UTC date put a sale after midnight in India on the day before).
    db.prepare(`SELECT ${dayIndexSql('created_at')} AS i, COUNT(*) AS n FROM orders WHERE owner_id = ?1 AND status IN ('paid','test') AND created_at >= ?2 GROUP BY i`).bind(user.id, sinceLocal, ...bounds).all<{ i: number; n: number }>(),
    db
      .prepare("SELECT e.id, e.title, e.starts_at FROM event_registrations r JOIN events e ON e.id = r.event_id WHERE r.user_id = ? AND r.status = 'registered' AND e.starts_at >= ? AND e.status = 'published' ORDER BY e.starts_at ASC LIMIT 3")
      .bind(user.id, nowIso)
      .all<{ id: string; title: string; starts_at: string }>(),
    db
      .prepare("SELECT b.id, b.starts_at, b.buyer_id, p.title FROM bookings b JOIN products p ON p.id = b.product_id WHERE (b.buyer_id = ?1 OR b.owner_id = ?1) AND b.status IN ('requested','confirmed') AND b.starts_at >= ?2 ORDER BY b.starts_at ASC LIMIT 3")
      .bind(user.id, nowIso)
      .all<{ id: string; starts_at: string; buyer_id: string; title: string }>(),
    db
      .prepare('SELECT g.id, g.name, g.chat_opens_at, e.title, e.starts_at FROM circle_members m JOIN circle_groups g ON g.id = m.group_id JOIN circle_events e ON e.id = g.event_id WHERE m.user_id = ? AND e.starts_at >= ? ORDER BY e.starts_at ASC LIMIT 2')
      .bind(user.id, nowIso)
      .all<{ id: string; name: string; chat_opens_at: string; title: string; starts_at: string }>(),
    lifeSummary(db, user.id, personDay(c.req.query('date'), user.timezone), currencyOf(user)),
    summaryFor(db, user.id, date, streakNow(user.streak, user.last_checkin, date)),
    // Journal entries of the last sixty days, folded below onto the person's own day (Journal files an entry on their day in their zone).
    db.prepare('SELECT created_at FROM journal_entries WHERE user_id = ? AND created_at >= ?').bind(user.id, zonedToUtc(shiftDate(date, -60), 0, zone).toISOString()).all<{ created_at: string }>(),
    db.prepare("SELECT COUNT(*) AS n FROM chat_messages WHERE user_id = ? AND role = 'user'").bind(user.id).first<{ n: number }>(),
    db.prepare('SELECT source, SUM(amount) AS xp FROM xp_events WHERE user_id = ? AND created_at >= ? GROUP BY source').bind(user.id, sinceLocal).all<{ source: string; xp: number }>(),
    db.prepare('SELECT id, title, kind, tags FROM resources WHERE published = 1 ORDER BY created_at DESC LIMIT 2').all<{ id: string; title: string; kind: string; tags: string }>(),
    // From the person's clubs to each club's runs (CROSS JOIN and INDEXED BY keep that order): starting from every run still to come
    // on the platform read them all for someone in no club.
    db.prepare("SELECT r.id, r.title, r.starts_at, r.club_id FROM run_members m CROSS JOIN runs r INDEXED BY idx_runs_club ON r.club_id = m.club_id WHERE m.user_id = ? AND m.status = 'member' AND r.status = 'published' AND r.starts_at >= ? ORDER BY r.starts_at ASC LIMIT 3").bind(user.id, new Date().toISOString()).all<{ id: string; title: string; starts_at: string; club_id: string }>(),
    // The Brain dump's open tasks (2026-11-29), for the Daily card's "N in your brain dump" line: through its partial index, at most 200.
    dumpCountStmt(db, user.id).first<{ n: number }>(),
  ]);

  const xpByDay = new Map(xpRows.results.map((r) => [days[Number(r.i)] as string, r.xp]));
  const tasksByDay = new Map(taskRows.results.map((r) => [days[Number(r.i)] as string, r.n]));
  const series = days.map((d) => ({ date: d, xp: xpByDay.get(d) ?? 0, tasks: tasksByDay.get(d) ?? 0 }));
  const xpToday = xpByDay.get(date) ?? 0;
  const xpWeek = series.slice(-7).reduce((s, d) => s + d.xp, 0);
  const lp = levelProgress(user.xp);
  const pillarsOf = new Map(pillars.results.map((p) => [p.relationship, p.n]));
  const floorList: HomeFloor[] = RELATIONSHIPS.map((r) => {
    const xp = floors.results.find((f) => f.relationship === r.key)?.xp ?? 0;
    const p = levelProgress(xp);
    return { relationship: r.key, level: p.level, xp, pct: p.pct, built: (pillarsOf.get(r.key) ?? 0) > 0 };
  });
  const hasFloor = floorList.some((f) => f.built);

  const checkedIn = user.last_checkin === date;
  const taskDone = (doneRecently?.n ?? 0) > 0;
  const tasksWaiting = waiting?.n ?? 0;
  const weakest = [...floorList].sort((a, b) => a.xp - b.xp)[0]?.relationship ?? 'self';
  const sparkRelationship = sparkDone?.relationship ?? weakest;
  const today: HomeResponse['today'] = {
    checkedIn,
    sparkDone: Boolean(sparkDone),
    sparkRelationship,
    taskDone,
    tasksWaiting,
    openBusiness: Number(waiting?.open ?? 0),
    brainDump: Number(dumps?.n ?? 0),
    streak: streakNow(user.streak, user.last_checkin, date),
    doneCount: Number(checkedIn) + Number(Boolean(sparkDone)) + Number(taskDone),
  };

  const income = fin.results.filter((f) => f.kind === 'income').reduce((s, f) => s + f.cents, 0);
  const expense = fin.results.filter((f) => f.kind === 'expense').reduce((s, f) => s + f.cents, 0);
  const owedToMe = dues.results.find((d) => d.direction === 'owed')?.cents ?? 0;
  const iOwe = dues.results.find((d) => d.direction === 'owe')?.cents ?? 0;
  const hasMoney = fin.results.length > 0 || dues.results.length > 0 || (overdue?.n ?? 0) > 0;
  const money: HomeResponse['money'] = hasMoney
    ? { currency: fin.results[0]?.currency ?? 'INR', incomeCents: income, expenseCents: expense, owedToMeCents: owedToMe, iOweCents: iOwe, overdueInvoices: overdue?.n ?? 0, dueSoon: dueSoon?.n ?? 0 }
    : null;

  const ordersByDay = new Map(orderDays.results.map((r) => [days[Number(r.i)] as string, r.n]));
  const shop: HomeResponse['shop'] =
    shopCounts && shopCounts.products > 0
      ? {
          products: shopCounts.products,
          ordersMonth: shopCounts.orders,
          pointsMonth: shopCounts.points,
          centsMonth: shopCounts.cents,
          currency: shopCounts.currency ?? 'INR',
          views: shopCounts.views,
          followers: shopCounts.followers,
          days: days.map((d) => ({ date: d, orders: ordersByDay.get(d) ?? 0 })),
        }
      : null;

  const upNext: HomeUpNext[] = [
    ...events.results.map((e) => ({ kind: 'event' as const, title: e.title, at: e.starts_at, path: `/party/${e.id}` })),
    ...runs.results.map((r) => ({ kind: 'run' as const, title: r.title, at: r.starts_at, path: `/run/clubs/${r.club_id}` })),
    ...bookings.results.map((b) => ({ kind: (b.buyer_id === user.id ? 'session' : 'booking') as 'session' | 'booking', title: b.title, at: b.starts_at, path: b.buyer_id === user.id ? '/library' : '/shop/bookings' })),
    ...circles.results.map((g) => ({
      kind: 'circle' as const,
      title: `${g.title}, ${g.name}`,
      at: g.starts_at,
      path: `/circles/${g.id}`,
      note: new Date(g.chat_opens_at).getTime() <= Date.now() ? 'chat is open' : `chat opens ${dayOf(g.chat_opens_at, zone)}`,
    })),
  ]
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, 4);

  // Journal: entries this month, the run of days with an entry ending today or yesterday, and the last seven days as dots.
  const journalByDay = new Map<string, number>();
  for (const r of journalDays.results) {
    const d = dayInZone(zone, new Date(r.created_at));
    journalByDay.set(d, (journalByDay.get(d) ?? 0) + 1);
  }
  const entriesMonth = [...journalByDay].filter(([d]) => d.startsWith(month)).reduce((s, [, n]) => s + n, 0);
  let streakDays = 0;
  for (let i = journalByDay.has(date) ? 0 : 1; ; i += 1) {
    const d = new Date(new Date(`${date}T00:00:00Z`).getTime() - i * 86_400_000).toISOString().slice(0, 10);
    if (!journalByDay.has(d)) break;
    streakDays += 1;
    if (streakDays > 365) break;
  }
  const last7 = days.slice(-7);
  const trackers: HomeResponse['trackers'] = {
    score: wb.score,
    label: wb.label,
    mood: { today: wb.week.find((w) => w.date === date)?.mood ?? null, week: wb.week.map((w) => w.mood) },
    sleep: { latest: wb.parts.find((p) => p.kind === 'sleep')?.latest ?? null, avg7: wb.parts.find((p) => p.kind === 'sleep')?.avg7 ?? null, week: wb.week.map((w) => w.sleep) },
    stress: { latest: wb.parts.find((p) => p.kind === 'stress')?.latest ?? null, week: wb.week.map((w) => w.stress) },
    mindful: { minutesWeek: wb.week.reduce((s, w) => s + w.mindful, 0), week: wb.week.map((w) => w.mindful) },
    journal: { entriesMonth, streakDays, week: last7.map((d) => journalByDay.has(d)), days14: days.map((d) => journalByDay.has(d)) },
  };

  // The ledger's sources: checkin, spark, task (and its cap and undo), done (ripples to the rungs above), project_clear and project_reopen.
  const bucket = (src: string): 'checkin' | 'spark' | 'task' | 'ripple' | 'other' => (src === 'checkin' ? 'checkin' : src === 'spark' ? 'spark' : src.startsWith('task') ? 'task' : src === 'done' || src.startsWith('project') ? 'ripple' : 'other');
  const xpBySource = (['checkin', 'spark', 'task', 'ripple', 'other'] as const).map((k) => ({ source: k, xp: srcRows.results.filter((r) => bucket(r.source) === k).reduce((s, r) => s + r.xp, 0) })).filter((x) => x.xp > 0);

  const res: HomeResponse = {
    date,
    trackers,
    xpBySource,
    companion: { messages: chat?.n ?? 0 },
    resources: reads.results.map((r) => ({ id: r.id, title: r.title, kind: r.kind, tag: parseList(r.tags)[0] ?? '' })),
    today,
    xp: { total: user.xp, today: xpToday, week: xpWeek, level: lp.level, into: lp.into, span: lp.span },
    points: user.points,
    days: series,
    floors: floorList,
    life: { overall: life.overall, label: life.label, areas: life.areas.map((a) => ({ key: a.key, score: a.score, trend: a.trend })) },
    money,
    shop,
    upNext,
    unread: unread?.n ?? 0,
    nudge: nudgeFor({ checkedIn, sparkDone: Boolean(sparkDone), taskDone, tasksWaiting, hasFloor, xpToday, streak: streakNow(user.streak, user.last_checkin, date), hour }),
  };
  return c.json(res);
});

/** A stored JSON value read kindly: anything that does not parse reads as none. */
const parsedJson = (s: string | null | undefined): unknown => {
  try {
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
};

/** The average of one tracker over a span of days, or null when nothing was logged. */
const avgOf = (rows: { kind: string; date: string; value: number }[], kind: string, from: string, to: string) => {
  const v = rows.filter((r) => r.kind === kind && r.date >= from && r.date <= to).map((r) => r.value);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/**
 * The daily brief and the first-week checklist. The brief's rules are briefFor in shared; this gathers the facts for
 * the person's own today, plus lines about their students for a life coach and about waiting work for the team.
 */
home.get('/brief', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const asked = c.req.query('date') ?? '';
  const date = DATE_RE.test(asked) ? asked : dayInZone(user.timezone);
  const hourRaw = Number(c.req.query('hour'));
  const hour = Number.isFinite(hourRaw) && hourRaw >= 0 && hourRaw <= 23 ? Math.floor(hourRaw) : new Date().getUTCHours();
  const week = shiftDate(date, -6);
  const weekBefore = shiftDate(date, -13);
  const now = nowIso();
  const soon = new Date(Date.now() + 48 * 3600_000).toISOString();
  const lastWeek = periodFor('week', shiftDate(periodFor('week', date).start, -1));
  const [{ access }, counts, wb, next, contract, firsts, dSet, dProfile] = await Promise.all([
    resolveAccess(db, user),
    db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM nodes INDEXED BY idx_nodes_user_open_day WHERE user_id = ?1 AND kind = 'task' AND status = 'active' AND COALESCE(do_date, due_date) = ?2 AND (hidden_until IS NULL OR hidden_until < ?2)) AS due,
          (SELECT COUNT(*) FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status = 'active' AND (COALESCE(do_date, due_date) < ?2 OR due_date < ?2) AND (hidden_until IS NULL OR hidden_until < ?2)) AS overdue,
          (SELECT COUNT(*) FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status = 'done' AND completed_at >= ?3) AS done_week,
          (SELECT COUNT(*) FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status = 'done' AND completed_at >= ?4 AND completed_at < ?3) AS done_before,
          (SELECT COUNT(*) FROM spark_completions WHERE user_id = ?1 AND date = ?2) AS act,
          (SELECT COUNT(*) FROM not_to_do_days WHERE user_id = ?1 AND day = ?5 AND status = 'slipped') AS slipped,
          (SELECT COUNT(*) FROM routine_days WHERE user_id = ?1 AND day >= ?6 AND day <= ?2 AND done = 1) AS routine,
          (SELECT COUNT(*) FROM coach_notes WHERE student_id = ?1 AND created_at >= ?7) AS notes,
          (SELECT COUNT(*) FROM coach_links WHERE student_id = ?1 AND status = 'pending' AND asked_by != 'student') AS asks,
          (SELECT COUNT(*) FROM reviews WHERE user_id = ?1 AND kind = 'week' AND period_start = ?8) AS reviewed,
          EXISTS (SELECT 1 FROM band_stages WHERE user_id = ?1 AND ended_at IS NULL) AS banded,
          (SELECT relationship FROM band_stages WHERE user_id = ?1 AND ended_at IS NULL) AS band_rel,
          (SELECT circle_json FROM band_stages WHERE user_id = ?1 AND ended_at IS NULL) AS band_circle`,
      )
      .bind(user.id, date, `${week}T00:00:00`, `${weekBefore}T00:00:00`, shiftDate(date, -1), week, new Date(Date.now() - 2 * 86_400_000).toISOString(), lastWeek.start)
      .first<{ due: number; overdue: number; done_week: number; done_before: number; act: number; slipped: number; routine: number; notes: number; asks: number; reviewed: number; banded: number; band_rel: string | null; band_circle: string | null }>(),
    db.prepare("SELECT kind, date, value FROM wellbeing_logs WHERE user_id = ? AND kind IN ('sleep','mood','stress') AND date >= ? AND date <= ?").bind(user.id, weekBefore, date).all<{ kind: string; date: string; value: number }>(),
    db
      .prepare(
        `SELECT title, starts_at, link FROM (
           SELECT e.title, e.starts_at, '/party/' || e.id AS link FROM events e JOIN event_registrations r ON r.event_id = e.id WHERE r.user_id = ?1 AND r.status = 'registered' AND e.status = 'published' AND e.starts_at > ?2 AND e.starts_at <= ?3
           UNION ALL SELECT e.title, e.starts_at, '/circles/' || g.id FROM circle_events e JOIN circle_groups g ON g.event_id = e.id JOIN circle_members m ON m.group_id = g.id WHERE m.user_id = ?1 AND e.starts_at > ?2 AND e.starts_at <= ?3
           UNION ALL SELECT r.title, r.starts_at, '/run/clubs/' || r.club_id FROM runs r JOIN run_members m ON m.club_id = r.club_id AND m.status = 'member' AND m.user_id = ?1 WHERE r.status = 'published' AND r.starts_at > ?2 AND r.starts_at <= ?3
         ) ORDER BY starts_at LIMIT 1`,
      )
      .bind(user.id, now, soon)
      .first<{ title: string; starts_at: string; link: string }>(),
    // The contract's next reviews ride along (2026-11-30, the life plan's step 6): the monthly one is the next check's day.
    db.prepare('SELECT min_days, next_weekly, next_monthly FROM contracts WHERE user_id = ? ORDER BY signed_at DESC LIMIT 1').bind(user.id).first<{ min_days: number; next_weekly: string; next_monthly: string }>(),
    db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM (SELECT 1 FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status = 'done' LIMIT 1)) AS tasks,
          (SELECT COUNT(*) FROM spark_completions WHERE user_id = ?1) AS acts,
          (SELECT COUNT(*) FROM assessments WHERE user_id = ?1) AS sessions,
          (SELECT MAX(created_at) FROM assessments WHERE user_id = ?1) AS last_check,
          (SELECT COUNT(*) FROM event_registrations WHERE user_id = ?1) + (SELECT COUNT(*) FROM circle_signups WHERE user_id = ?1) + (SELECT COUNT(*) FROM run_members WHERE user_id = ?1 AND status = 'member') AS people`,
      )
      .bind(user.id)
      .first<{ tasks: number; acts: number; sessions: number; last_check: string | null; people: number }>(),
    // What Discover taught the app: read with the rest, since neither waits on the others.
    settingsOf(db, user.id),
    latestProfile(db, user.id),
  ]);
  const apps = Object.entries(access)
    .filter(([, a]) => a.on)
    .map(([k]) => k);
  // Agency and channel facts are read only for the apps that are on, all owner-scoped (the session's id), counts and names only.
  const agencyOn = apps.includes('agency');
  const scopes = [apps.includes('community') ? 'community' : null, apps.includes('bond') ? 'bond' : null].filter((x): x is string => x !== null);
  const fortnight = new Date(Date.now() - 14 * 86_400_000).toISOString();
  // Fitness, Kreators Run and Journal (2026-11-07): one statement holding only the parts whose app is on, counts only (never a note, an
  // extra or a line of gratitude), the person's own rows by the session's id.
  const moveOn = apps.includes('fitness') || apps.includes('run');
  // The open band stage (2026-12-01, round 12, workflow C), from the first batch: its band and the circle's best so far.
  const bandRel = counts && isBandKey(counts.band_rel) ? counts.band_rel : null;
  const bodyParts = [
    ...(moveOn
      ? [
          "(SELECT COUNT(*) FROM wellbeing_logs WHERE user_id = ?1 AND kind = 'move' AND date = ?2) AS moved",
          "(SELECT COALESCE(SUM(value), 0) FROM wellbeing_logs WHERE user_id = ?1 AND kind = 'move' AND date >= ?3 AND date <= ?2) AS move_week",
        ]
      : []),
    ...(apps.includes('fitness') ? ["(SELECT COUNT(*) FROM wellbeing_logs WHERE user_id = ?1 AND kind = 'eat' AND date = ?2) AS ate"] : []),
    ...(apps.includes('journal') ? ['(SELECT COUNT(*) FROM gratitude_days WHERE user_id = ?1 AND day = ?2) AS grat'] : []),
    // A band user's morning and evening cards on Journal today (2026-12-01, round 12, workflow C): 1 the morning, 2 the evening, 3 both, by
    // reflection_days' primary key; only whether they were answered, never which line or what was written.
    ...(apps.includes('journal') && bandRel ? ['(SELECT (morning_key IS NOT NULL) + 2 * (evening_key IS NOT NULL) FROM reflection_days WHERE user_id = ?1 AND day = ?2) AS reflected'] : []),
  ];
  // The life plan (2026-11-30, step 6): its next check from what this batch already read (the contract's monthly review, else a month after
  // the last check), and, only while Life is off, the plan itself, so the brief can give the first area's next step where Home's Start here
  // line (drawn on the client while Life or that area's app is on) cannot. Its reads ride this second batch; nobody with Life on pays them.
  const checks = firsts?.sessions ?? 0;
  const monthly = contract ? nextReviews(contract.next_weekly, contract.next_monthly, date).monthly : null;
  const lastCheck = firsts?.last_check ? dayInZone(user.timezone, new Date(firsts.last_check)) : null;
  // Not when every area's own app is on: Start here then shows on Home whatever area leads, so the brief's line could never show and its
  // reads (Life's summary and up to 1,500 pyramid rows) would be paid for nothing on every Home open.
  // Someone the band finder placed (2026-12-01, round 12) never gets the first area's step: the five areas leave Home for them (BAND-SPEC 3),
  // so their plan is never read here. The monthly band check's line shows while it is due, as for anyone (workflow C, the contract's 5.4).
  const banded = counts?.banded === 1;
  const planHere = !banded && checks > 0 && !apps.includes('life') && !Object.values(AREA_HOME).every((h) => apps.includes(h.app));
  const [changes, monthMade, unread, waitingAgency, bodyDay, planRead] = await Promise.all([
    agencyOn
      ? db
          .prepare(
            "SELECT COUNT(*) AS n, COUNT(DISTINCT i.client_id) AS clients, MIN(i.client_id) AS client_id FROM agency_notes n JOIN agency_items i ON i.id = n.item_id AND i.user_id = n.user_id WHERE n.user_id = ? AND n.kind = 'change' AND n.created_at >= ? AND i.stage = 'making'",
          )
          .bind(user.id, fortnight)
          .first<{ n: number; clients: number; client_id: string | null }>()
      : Promise.resolve(null),
    agencyOn
      ? db.prepare('SELECT y.client_id, y.n, k.name FROM agency_cycles y JOIN agency_clients k ON k.id = y.client_id AND k.user_id = y.user_id WHERE y.user_id = ? AND y.day = ? ORDER BY y.created_at DESC LIMIT 1').bind(user.id, date).first<{ client_id: string; n: number; name: string }>()
      : Promise.resolve(null),
    scopes.length
      ? db
          .prepare(
            `SELECT COUNT(*) AS n, COUNT(DISTINCT ch.id) AS channels, MIN(ch.id) AS channel_id, MIN(ch.scope) AS scope
             FROM channel_members m JOIN channels ch ON ch.id = m.channel_id AND ch.archived_at IS NULL
             JOIN channel_messages x ON x.channel_id = m.channel_id AND x.created_at > m.last_read_at AND x.user_id != m.user_id AND x.deleted_at IS NULL
             WHERE m.user_id = ?1 AND m.status = 'member' AND ch.scope IN (SELECT value FROM json_each(?2))
               AND NOT ${hiddenByBlock('?1', 'x.user_id', 'x.anonymous')}`,
          )
          .bind(user.id, JSON.stringify(scopes))
          .first<{ n: number; channels: number; channel_id: string | null; scope: string | null }>()
      : Promise.resolve(null),
    // What else waits on the person across Agency today: one query of counts, the person's own rows, by the session's id.
    agencyOn
      ? db
          .prepare(
            `SELECT
              (SELECT COUNT(*) FROM agency_items i JOIN agency_clients k ON k.id = i.client_id AND k.user_id = i.user_id WHERE i.user_id = ?1 AND i.stage NOT IN ('approved', 'published') AND i.due_date IS NOT NULL AND i.due_date <= ?2 AND k.status != 'ended') AS due,
              (SELECT COUNT(DISTINCT i.client_id) FROM agency_items i JOIN agency_clients k ON k.id = i.client_id AND k.user_id = i.user_id WHERE i.user_id = ?1 AND i.stage NOT IN ('approved', 'published') AND i.due_date IS NOT NULL AND i.due_date <= ?2 AND k.status != 'ended') AS due_clients,
              (SELECT MIN(i.client_id) FROM agency_items i JOIN agency_clients k ON k.id = i.client_id AND k.user_id = i.user_id WHERE i.user_id = ?1 AND i.stage NOT IN ('approved', 'published') AND i.due_date IS NOT NULL AND i.due_date <= ?2 AND k.status != 'ended') AS due_client,
              (SELECT COUNT(*) FROM invoices WHERE user_id = ?1 AND status = 'sent' AND agency_client_id IS NOT NULL AND due_date IS NOT NULL AND due_date < ?2) AS overdue,
              (SELECT COUNT(*) FROM agency_retainers WHERE user_id = ?1 AND status = 'chosen') AS chosen,
              (SELECT r.client_id FROM agency_retainers r WHERE r.user_id = ?1 AND r.status = 'chosen' ORDER BY r.chosen_at LIMIT 1) AS chosen_client,
              (SELECT k.name FROM agency_retainers r JOIN agency_clients k ON k.id = r.client_id AND k.user_id = r.user_id WHERE r.user_id = ?1 AND r.status = 'chosen' ORDER BY r.chosen_at LIMIT 1) AS chosen_name,
              (SELECT COUNT(*) FROM agency_contracts WHERE user_id = ?1 AND status = 'sent') AS unsigned`,
          )
          .bind(user.id, date)
          .first<{ due: number; due_clients: number; due_client: string | null; overdue: number; chosen: number; chosen_client: string | null; chosen_name: string | null; unsigned: number }>()
      : Promise.resolve(null),
    bodyParts.length
      ? db
          .prepare(`SELECT ${bodyParts.join(', ')}`)
          // ?3 (the week's first day) only when the movement parts are in, so the count of bindings matches the statement.
          .bind(...(moveOn ? [user.id, date, week] : [user.id, date]))
          .first<{ moved?: number; move_week?: number; ate?: number; grat?: number; reflected?: number | null }>()
      : Promise.resolve(null),
    planHere ? planForBrief(db, user, date, monthly, contract?.next_monthly ?? null) : Promise.resolve(null),
  ]);
  const isOn = (app: string) => apps.includes(app);
  const shownHere = planRead ? startHere(planRead.view, planRead.ways, isOn) : null;
  // Only a step Start here cannot show, and only one that opens where it is done (a task, a pillar page).
  const planNext = !banded && shownHere && !startHereOnHome(shownHere.area, isOn) && shownHere.next.to ? { text: shownHere.line, to: shownHere.next.to } : null;
  // Due by the one rule (checkIsDue): the contract's monthly review as stored, which a missed check leaves in the past, else a month after the last check.
  const lifePlan = checks > 0 ? { checkDue: checkIsDue({ checks, dueOn: nextCheckFrom(contract?.next_monthly ?? null, lastCheck) }, date), next: planNext } : undefined;
  // Home's one band line (2026-12-01, round 12, workflow C): the band, the circle from its stored best alone (the live counts are Pillars'
  // own read), and whether today's morning and evening cards were answered while Journal is on. The screen words it with the device's clock
  // (`bandHomeLine`), so this answer holds no words.
  const reflected = bodyDay?.reflected;
  const bandLine: BriefBand | null = bandRel
    ? {
        band: bandRel,
        circle: circleFrom({ see: 0, notice: 0, practise: 0, live: 0 }, parseCircle(parsedJson(counts?.band_circle)), { notice: !apps.includes('journal'), practise: false }).view,
        reflected: apps.includes('journal') ? { morning: ((reflected ?? 0) & 1) === 1, evening: ((reflected ?? 0) & 2) === 2 } : null,
      }
    : null;
  const lp = levelProgress(user.xp);
  const when = next ? new Date(next.starts_at) : null;
  const hoursAway = when ? Math.round((when.getTime() - Date.now()) / 3600_000) : 0;
  // The event's own day in the person's zone: 24 to 48 hours away is often the day after tomorrow, never "tomorrow" by hours alone.
  const eventDay = when ? dayInZone(user.timezone, when) : '';
  // What Discover taught the app: only the person's own latest result, and only while their next-steps switch is on.
  const base = briefFor({
    discover: { taken: Boolean(dProfile), profile: dSet.steps ? dProfile : null, extras: dSet.steps ? await latestExtras(db, user.id, dSet.mind) : null },
    hour,
    ...(moveOn ? { move: { today: (bodyDay?.moved ?? 0) > 0, week: Math.round(bodyDay?.move_week ?? 0) } } : {}),
    ...(apps.includes('fitness') ? { eatToday: (bodyDay?.ate ?? 0) > 0 } : {}),
    ...(apps.includes('journal') ? { gratitudeToday: (bodyDay?.grat ?? 0) > 0 } : {}),
    ...(lifePlan ? { lifePlan } : {}),
    checkedIn: user.last_checkin === date,
    streak: streakNow(user.streak, user.last_checkin, date),
    bestStreak: user.best_streak,
    level: lp.level,
    xpToNext: Math.max(0, lp.span - lp.into),
    tasksDue: counts?.due ?? 0,
    tasksOverdue: counts?.overdue ?? 0,
    doneWeek: counts?.done_week ?? 0,
    doneWeekBefore: counts?.done_before ?? 0,
    smallActDone: (counts?.act ?? 0) > 0,
    notToDoSlipped: counts?.slipped ?? 0,
    routineWeek: contract ? (counts?.routine ?? 0) : null,
    contractDays: contract?.min_days ?? null,
    sleepAvg: avgOf(wb.results, 'sleep', week, date),
    sleepAvgBefore: avgOf(wb.results, 'sleep', weekBefore, shiftDate(week, -1)),
    moodAvg: avgOf(wb.results, 'mood', week, date),
    moodAvgBefore: avgOf(wb.results, 'mood', weekBefore, shiftDate(week, -1)),
    stressAvg: avgOf(wb.results, 'stress', week, date),
    nextEvent: next ? { title: next.title, when: hoursAway <= 1 ? 'within the hour' : hoursAway < 24 ? `in ${hoursAway} hours` : eventDay <= shiftDate(date, 1) ? 'tomorrow' : 'the day after tomorrow', to: next.link } : null,
    coachNotes: counts?.notes ?? 0,
    coachAsks: counts?.asks ?? 0,
    reviewDue: (counts?.reviewed ?? 0) === 0,
    reviewWeek: lastWeek.start,
    apps,
    agency: agencyOn
      ? {
          changeAsks: changes?.n ?? 0,
          changeClientId: changes && changes.clients === 1 ? changes.client_id : null,
          monthMade: monthMade ? { clientId: monthMade.client_id, clientName: monthMade.name, n: monthMade.n } : null,
          piecesDueToday: waitingAgency?.due ?? 0,
          piecesClientId: waitingAgency && waitingAgency.due_clients === 1 ? waitingAgency.due_client : null,
          invoicesOverdue: waitingAgency?.overdue ?? 0,
          retainersChosen: waitingAgency?.chosen ?? 0,
          retainerChosen: waitingAgency?.chosen_client && waitingAgency.chosen_name ? { clientId: waitingAgency.chosen_client, clientName: waitingAgency.chosen_name } : null,
          agreementsUnsigned: waitingAgency?.unsigned ?? 0,
        }
      : undefined,
    channels: unread
      ? { unread: unread.n, to: unread.channels === 1 && unread.channel_id ? (unread.scope === 'community' ? `/community?tab=channels&channel=${unread.channel_id}` : `/bond?channel=${unread.channel_id}#bond-channels`) : null }
      : undefined,
  });

  // A life coach: students who have gone quiet or came in under their deal, and asks to answer. Only from what each shares.
  let coach: BriefLine[] | null = null;
  if (isCoach(user)) {
    coach = [];
    const rows = await db.prepare(`${LINK} WHERE l.coach_id = ? AND l.status IN ('active','pending') ORDER BY l.created_at LIMIT 100`).bind(user.id).all<LinkRow>();
    const asks = rows.results.filter((r) => r.status === 'pending' && r.asked_by === 'student').length;
    if (asks) coach.push({ key: 'asks', tone: 'neutral', text: asks === 1 ? 'A student asked you to coach them.' : `${asks} students asked you to coach them.`, to: '/coaching' });
    for (const r of rows.results.filter((x) => x.status === 'active')) {
      const share = parseCoachShare(r.share_json);
      const quiet = r.s_last_checkin ? Math.floor((Date.parse(date) - Date.parse(r.s_last_checkin)) / 86_400_000) : null;
      if (share.daily && (quiet === null || quiet >= 2)) coach.push({ key: `quiet-${r.student_id}`, tone: 'watch', text: quiet === null ? `${nameOf({ display_name: r.s_name })} has not checked in yet.` : `${nameOf({ display_name: r.s_name })} has not checked in for ${quiet} days.`, to: `/coaching/students/${r.student_id}` });
      if (coach.length >= 3) break;
    }
  }

  // The team: what waits for the jobs this person holds.
  let team: BriefLine[] | null = null;
  if (user.role !== 'user') {
    team = [];
    // The four counts read whole tables (no index serves them) and are the same for all the team, so they are kept for five minutes in
    // board_cache, one row all staff share (the leaderboard's way; any account delete empties it). Kept with the week they count from.
    type TeamCounts = { coach_asks: number; held: number; tickets: number; joined: number };
    const keptTeam = await db.prepare('SELECT json, at FROM board_cache WHERE key = ?').bind(TEAM_BRIEF_KEY).first<{ json: string; at: string }>();
    let t: TeamCounts | null = null;
    if (keptTeam && Date.now() - Date.parse(keptTeam.at) < TEAM_BRIEF_KEEP_MS) {
      try {
        const v = JSON.parse(keptTeam.json) as { week?: string; counts?: TeamCounts };
        if (v.week === week && v.counts) t = v.counts;
      } catch {
        // read them again
      }
    }
    if (!t) {
      t = await db
        .prepare(
          `SELECT
            (SELECT COUNT(*) FROM coach_profiles p JOIN users u ON u.id = p.user_id WHERE p.asked_at IS NOT NULL AND u.permissions NOT LIKE '%"coach"%') AS coach_asks,
            (SELECT COUNT(*) FROM community_posts WHERE held_at IS NOT NULL AND hidden_at IS NULL) AS held,
            (SELECT COUNT(*) FROM support_tickets WHERE status = 'open') AS tickets,
            (SELECT COUNT(*) FROM users u WHERE u.created_at >= ? AND ${liveUser()}) AS joined`,
        )
        .bind(`${week}T00:00:00`)
        .first<TeamCounts>();
      if (t) {
        await db
          .prepare('INSERT INTO board_cache (key, json, at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json, at = excluded.at')
          .bind(TEAM_BRIEF_KEY, JSON.stringify({ week, counts: t }), new Date().toISOString())
          .run();
      }
    }
    if (user.role === 'admin' && t?.coach_asks) team.push({ key: 'coach-asks', tone: 'neutral', text: `${formatCount(t.coach_asks)} ${t.coach_asks === 1 ? 'person asks' : 'people ask'} to be a life coach.`, to: '/admin?tab=coaches' });
    if (t?.held) team.push({ key: 'held', tone: 'watch', text: `${formatCount(t.held)} first ${t.held === 1 ? 'post waits' : 'posts wait'} for a guide’s okay.`, to: '/community' });
    if (can(user, 'support') && t?.tickets) team.push({ key: 'tickets', tone: 'watch', text: `${formatCount(t.tickets)} help ${t.tickets === 1 ? 'request is' : 'requests are'} open.`, to: '/help' });
    if (t?.joined) team.push({ key: 'joined', tone: 'good', text: `${formatCount(t.joined)} people joined in the last seven days.`, to: '/manage' });
    team = team.slice(0, 3);
  }

  // The coach's and the team's lines follow the brief's rule too: no link into an app that is off for this person.
  const linked = (xs: BriefLine[] | null) => xs?.map((x) => ({ ...x, to: briefPath(x.to, apps) })) ?? null;
  const brief: DailyBrief = { ...base, coach: linked(coach), team: linked(team), band: bandLine };
  const ageDays = Math.floor((Date.now() - Date.parse(user.created_at)) / 86_400_000);
  const started = gettingStarted(
    {
      checkin: Boolean(user.last_checkin),
      task: (firsts?.tasks ?? 0) > 0,
      act: (firsts?.acts ?? 0) > 0,
      interests: parseList(user.interests).length >= 2,
      handle: !isAutoHandle(user.handle),
      people: (firsts?.people ?? 0) > 0,
      session: (firsts?.sessions ?? 0) > 0,
    },
    ageDays,
    Boolean(user.getting_started_hidden_at),
  );
  return c.json({ brief, gettingStarted: started });
});

// Fold the first-week checklist into its small toggle, or open it again.
home.put('/getting-started', async (c) => {
  const body = await objectBody<{ folded?: boolean }>(c);
  await c.env.DB.prepare('UPDATE users SET getting_started_hidden_at = ? WHERE id = ?').bind(body.folded === false ? null : nowIso(), c.get('user').id).run();
  return c.json({ ok: true });
});
