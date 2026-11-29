import { Hono } from 'hono';
import { bountyPayout, detectPlatform, type Bounty, type BountySubmission, type SocialMetric } from '@kreators/shared';
import type { AppEnv } from '../env';
import { audit, blockedByName, can, liveUser, nameOf, newId, notify, notifyMany, nowIso, num, oneOf, str, pageOf, paged, TEN_A_PAGE } from '../db';
import { fetchMetrics } from '../social';

/** Win: content rewards. A brand funds a pool; creators post videos; verified views turn into points. */
export const win = new Hono<AppEnv>();

interface BRow {
  id: string; organization_name: string | null; brand_name: string; title: string; brief: string; deliverable: string; budget_points: number; rate_per_thousand: number; max_payout_points: number; min_views: number; reward_rule: string; eligibility: string; platform: string; starts_at: string; ends_at: string; status: Bounty['status']; featured: number; version: number; created_at: string; submissions: number; paid_points: number;
}
const SELECT = `SELECT b.*, o.name AS organization_name,
  (SELECT COUNT(*) FROM bounty_submissions s WHERE s.bounty_id = b.id) AS submissions,
  (SELECT COALESCE(SUM(payout_points), 0) FROM bounty_submissions s WHERE s.bounty_id = b.id AND s.status = 'paid') AS paid_points
  FROM bounties b LEFT JOIN organizations o ON o.id = b.organization_id`;
interface SRow { id: string; bounty_id: string; bounty_title: string; user_id: string; user_name: string; url: string; platform: string; status: BountySubmission['status']; latest_views: number; latest_engagement: number; evidence_views: number | null; evidence_note: string; payout_points: number; reviewer_id: string | null; dispute_note: string; created_at: string; updated_at: string; rate_per_thousand: number; max_payout_points: number; min_views: number }
const S_SELECT = 'SELECT s.*, u.display_name AS user_name, b.title AS bounty_title, b.rate_per_thousand, b.max_payout_points, b.min_views FROM bounty_submissions s JOIN users u ON u.id = s.user_id JOIN bounties b ON b.id = s.bounty_id';
interface MRow { id: string; submission_id: string; views: number; likes: number; comments: number; shares: number; source: SocialMetric['source']; note: string; fetched_at: string }
const toMetric = (m: MRow): SocialMetric => ({ id: m.id, views: m.views, likes: m.likes, comments: m.comments, shares: m.shares, source: m.source, note: m.note, fetchedAt: m.fetched_at });
const rule = (r: Pick<SRow, 'rate_per_thousand' | 'max_payout_points' | 'min_views'>) => ({ ratePerThousand: r.rate_per_thousand, maxPayoutPoints: r.max_payout_points, minViews: r.min_views });
const toS = (r: SRow, metrics: MRow[] = []): BountySubmission => ({
  id: r.id, bountyId: r.bounty_id, bountyTitle: r.bounty_title, userId: r.user_id, userName: nameOf({ display_name: r.user_name }), url: r.url, platform: detectPlatform(r.url), status: r.status, latestViews: r.latest_views, latestEngagement: r.latest_engagement,
  evidenceViews: r.evidence_views, evidenceNote: r.evidence_note, payoutPoints: r.payout_points, estimatedPoints: bountyPayout(r.evidence_views ?? r.latest_views, rule(r)), disputeNote: r.dispute_note, metrics: metrics.filter((m) => m.submission_id === r.id).map(toMetric), createdAt: r.created_at, updatedAt: r.updated_at,
});
const toB = (r: BRow, mine: BountySubmission | null): Bounty => ({
  id: r.id, organizationName: r.organization_name ?? 'Kreators', brandName: r.brand_name || r.organization_name || 'Kreators', title: r.title, brief: r.brief, deliverable: r.deliverable, budgetPoints: r.budget_points, ratePerThousand: r.rate_per_thousand, maxPayoutPoints: r.max_payout_points, minViews: r.min_views, rewardRule: r.reward_rule, eligibility: r.eligibility, platform: r.platform,
  startsAt: r.starts_at, endsAt: r.ends_at, status: r.status, featured: r.featured === 1, version: r.version, submissions: r.submissions, paidPoints: r.paid_points, mine, createdAt: r.created_at,
});

async function metricsFor(db: D1Database, submissionIds: string[]): Promise<MRow[]> {
  if (submissionIds.length === 0) return [];
  // A query takes at most 100 bound values, so a long list goes in chunks of 80, all in one batch (one round trip).
  const chunks: string[][] = [];
  for (let i = 0; i < submissionIds.length; i += 80) chunks.push(submissionIds.slice(i, i + 80));
  const found = await db.batch<MRow>(chunks.map((ids) => db.prepare(`SELECT * FROM social_metrics WHERE submission_id IN (${ids.map(() => '?').join(',')}) ORDER BY fetched_at`).bind(...ids)));
  return found.flatMap((r) => r.results);
}

win.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const reviewer = can(user, 'review');
  const finance = can(user, 'finance');
  const ask = pageOf(c);
  const queueAsk = pageOf(c, 'q');
  // My submissions are a page at a time (prefix `me`, ten by default, 2026-11-07). The cards on this page of rewards still carry mine,
  // read for just those rewards, and what I earned is summed whole.
  const meAsk = pageOf(c, 'me', TEN_A_PAGE);
  const [bs, mineRows, onPage, earnedRow, queue] = await Promise.all([
    db.prepare(`${SELECT} WHERE b.status = 'open' OR b.id IN (SELECT bounty_id FROM bounty_submissions WHERE user_id = ?) ORDER BY b.featured DESC, b.ends_at LIMIT ? OFFSET ?`).bind(user.id, ask.limit, ask.offset).all<BRow>(),
    db.prepare(`${S_SELECT} WHERE s.user_id = ? ORDER BY s.created_at DESC, s.id LIMIT ? OFFSET ?`).bind(user.id, meAsk.limit, meAsk.offset).all<SRow>(),
    db
      .prepare(`${S_SELECT} WHERE s.user_id = ?1 AND s.bounty_id IN (SELECT b.id FROM bounties b WHERE b.status = 'open' OR b.id IN (SELECT bounty_id FROM bounty_submissions WHERE user_id = ?1) ORDER BY b.featured DESC, b.ends_at LIMIT ?2 OFFSET ?3)`)
      .bind(user.id, ask.limit, ask.offset)
      .all<SRow>(),
    db.prepare("SELECT COALESCE(SUM(payout_points), 0) AS n FROM bounty_submissions WHERE user_id = ? AND status = 'paid'").bind(user.id).first<{ n: number }>(),
    reviewer || finance
      ? db.prepare(`${S_SELECT} WHERE s.status IN ('submitted','verified','disputed') ORDER BY s.created_at LIMIT ? OFFSET ?`).bind(queueAsk.limit, queueAsk.offset).all<SRow>()
      : Promise.resolve({ results: [] as SRow[] }),
  ]);
  const mine = paged(mineRows.results, meAsk);
  const metrics = await metricsFor(db, [...new Set([...mine.items, ...onPage.results, ...queue.results].map((s) => s.id))]);
  const byB = new Map(onPage.results.map((s) => [s.bounty_id, toS(s, metrics)]));
  const earned = earnedRow?.n ?? 0;
  const pg = paged(bs.results, ask);
  const qpg = paged(queue.results, queueAsk);
  return c.json({ page: pg.page, bounties: pg.items.map((b) => toB(b, byB.get(b.id) ?? null)), mine: mine.items.map((s) => toS(s, metrics)), minePage: mine.page, queuePage: qpg.page, queue: qpg.items.map((s) => toS(s, metrics)), earned, reviewer, finance, canCreate: reviewer || can(user, 'talent') });
});

win.get('/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const b = await db.prepare(`${SELECT} WHERE b.id = ?`).bind(c.req.param('id')).first<BRow>();
  if (!b) return c.json({ error: 'not found' }, 404);
  const staff = can(user, 'review') || can(user, 'finance');
  const ask = pageOf(c);
  // The person's own entry, everyone's entries (staff only) and this reward's board do not depend on each other: read together.
  // Neither everyone's entries nor the board lists a deleted member (`liveUser`); the rows stay for the books.
  const [mine, all, board] = await Promise.all([
    db.prepare(`${S_SELECT} WHERE s.bounty_id = ? AND s.user_id = ?`).bind(b.id, user.id).first<SRow>(),
    staff ? db.prepare(`${S_SELECT} WHERE s.bounty_id = ? AND ${liveUser('u')} ORDER BY s.latest_views DESC LIMIT ? OFFSET ?`).bind(b.id, ask.limit, ask.offset).all<SRow>() : Promise.resolve({ results: [] as SRow[] }),
    // The leaderboard of this reward shows names and views only, never payouts, and nobody a block by name stands between, either way.
    db
      .prepare(
        `SELECT u.display_name, s.latest_views, s.status FROM bounty_submissions s JOIN users u ON u.id = s.user_id WHERE s.bounty_id = ?1 AND s.status != 'rejected' AND ${liveUser('u')} AND NOT ${blockedByName('?2', 's.user_id')} ORDER BY s.latest_views DESC LIMIT 10`,
      )
      .bind(b.id, user.id)
      .all<{ display_name: string; latest_views: number; status: string }>(),
  ]);
  const [metrics, allMetrics] = await Promise.all([metricsFor(db, mine ? [mine.id] : []), staff ? metricsFor(db, all.results.map((s) => s.id)) : Promise.resolve([])]);
  const pg = paged(all.results, ask);
  return c.json({ bounty: toB(b, mine ? toS(mine, metrics) : null), page: pg.page, submissions: pg.items.map((s) => toS(s, allMetrics)), board: board.results.map((r) => ({ name: nameOf(r), views: r.latest_views, status: r.status })) });
});

// Staff launch a reward. Brands launch through Army or the admin's listings page.
win.post('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  if (!can(user, 'review') && !can(user, 'talent')) return c.json({ error: 'staff launch content rewards' }, 403);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const title = str(body.title, 120);
  if (!title) return c.json({ error: 'title required' }, 400);
  const id = newId();
  const now = nowIso();
  await db
    .prepare("INSERT INTO bounties (id, created_by, organization_id, title, brief, budget_points, reward_rule, eligibility, platform, starts_at, ends_at, status, version, created_at, brand_name, deliverable, rate_per_thousand, max_payout_points, min_views, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 1, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, user.id, str(body.organizationId, 64) || null, title, str(body.brief, 5000), num(body.budgetPoints, 0, 0) ?? 0, str(body.rewardRule, 1000), str(body.eligibility, 1000), str(body.platform, 60), str(body.startsAt, 40) || now, str(body.endsAt, 40) || new Date(Date.now() + 30 * 86_400_000).toISOString(), now, str(body.brandName, 80), str(body.deliverable, 80, 'Short video') || 'Short video', num(body.ratePerThousand, 0, 0) ?? 0, num(body.maxPayoutPoints, 0, 0) ?? 0, num(body.minViews, 1000, 0) ?? 1000, body.featured === true ? 1 : 0)
    .run();
  await audit(db, user.id, 'bounty.create', 'bounty', id, '', title);
  return c.json({ ok: true, id }, 201);
});

// Change a reward after launch. Every change bumps the version and tells everyone who already entered,
// so nobody posts against rules that moved. The pool can never drop under what was already paid.
win.patch('/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const b = await db.prepare(`${SELECT} WHERE b.id = ?`).bind(c.req.param('id')).first<BRow & { created_by: string }>();
  if (!b) return c.json({ error: 'not found' }, 404);
  if (b.created_by !== user.id && !can(user, 'review') && !can(user, 'talent')) return c.json({ error: 'staff change rewards' }, 403);
  // A reward whose pool was paid out stays as it ended (2026-11-14, for All tables): Win's own page offers no change then, and any save here
  // once turned "Pool paid out" into "Closed".
  if (b.status === 'paid') return c.json({ error: 'Its pool was paid out, so it stays as it ended.' }, 409);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const next = {
    title: str(body.title, 120, b.title) || b.title,
    brief: str(body.brief, 5000, b.brief),
    deliverable: str(body.deliverable, 80, b.deliverable) || b.deliverable,
    platform: str(body.platform, 60, b.platform),
    brand_name: str(body.brandName, 80, b.brand_name),
    eligibility: str(body.eligibility, 1000, b.eligibility),
    reward_rule: str(body.rewardRule, 1000, b.reward_rule),
    ends_at: str(body.endsAt, 40, b.ends_at) || b.ends_at,
    budget_points: num(body.budgetPoints, b.budget_points, 0) ?? b.budget_points,
    rate_per_thousand: num(body.ratePerThousand, b.rate_per_thousand, 0) ?? b.rate_per_thousand,
    max_payout_points: num(body.maxPayoutPoints, b.max_payout_points, 0) ?? b.max_payout_points,
    min_views: num(body.minViews, b.min_views, 0) ?? b.min_views,
    status: oneOf(body.status, ['open', 'closed'] as const, b.status as 'open' | 'closed'),
  };
  if (Number.isNaN(Date.parse(next.ends_at))) return c.json({ error: 'that closing time does not look right' }, 400);
  if (next.budget_points > 0 && next.budget_points < b.paid_points) return c.json({ error: `the pool cannot drop under the ${b.paid_points} points already paid` }, 400);
  const labels: Record<keyof typeof next, string> = { title: 'title', brief: 'brief', deliverable: 'deliverable', platform: 'platform', brand_name: 'brand', eligibility: 'who can enter', reward_rule: 'rules', ends_at: 'closing time', budget_points: 'pool', rate_per_thousand: 'rate per thousand views', max_payout_points: 'cap per creator', min_views: 'minimum views', status: 'status' };
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((k) => String(next[k]) !== String(b[k as keyof BRow]));
  if (changed.length === 0) return c.json({ ok: true, version: b.version, changed: [] });
  const version = b.version + 1;
  await db
    .prepare('UPDATE bounties SET title = ?, brief = ?, deliverable = ?, platform = ?, brand_name = ?, eligibility = ?, reward_rule = ?, ends_at = ?, budget_points = ?, rate_per_thousand = ?, max_payout_points = ?, min_views = ?, status = ?, version = ? WHERE id = ?')
    .bind(next.title, next.brief, next.deliverable, next.platform, next.brand_name, next.eligibility, next.reward_rule, next.ends_at, next.budget_points, next.rate_per_thousand, next.max_payout_points, next.min_views, next.status, version, b.id)
    .run();
  const what = changed.map((k) => labels[k]).join(', ');
  await audit(db, user.id, 'bounty.edit', 'bounty', b.id, `v${b.version}`, `v${version}: ${what}`);
  // Everyone who entered hears about it, once per change.
  const entrants = await db.prepare('SELECT DISTINCT user_id FROM bounty_submissions WHERE bounty_id = ?').bind(b.id).all<{ user_id: string }>();
  await notifyMany(db, entrants.results.map((e) => e.user_id), 'win', `${next.title} changed (version ${version})`, `Changed: ${what}. Read the reward again before you post.`, `/win/${b.id}`);
  return c.json({ ok: true, version, changed: changed.map((k) => labels[k]) });
});

// Submit the public link to your video. One per person per reward; resubmitting replaces the link.
win.post('/:id/submit', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const b = await db.prepare(`${SELECT} WHERE b.id = ? AND b.status = 'open'`).bind(c.req.param('id')).first<BRow>();
  if (!b) return c.json({ error: 'this reward is not open' }, 404);
  if (new Date(b.ends_at).getTime() < Date.now()) return c.json({ error: 'the window has closed' }, 400);
  const body = await c.req.json<{ url?: string }>().catch(() => ({}) as { url?: string });
  const url = str(body.url, 500);
  if (!/^https?:\/\//.test(url)) return c.json({ error: 'a public link to your post' }, 400);
  const platform = detectPlatform(url);
  if (b.platform && b.platform.toLowerCase() !== 'any' && !b.platform.toLowerCase().includes(platform)) return c.json({ error: `this reward wants ${b.platform} posts` }, 400);
  const now = nowIso();
  // A paid post is paid for good: sending it again would reset it to submitted and pay it twice.
  const before = await db.prepare('SELECT status FROM bounty_submissions WHERE bounty_id = ? AND user_id = ?').bind(b.id, user.id).first<{ status: string }>();
  if (before?.status === 'paid') return c.json({ error: 'this post was already paid' }, 400);
  // The upsert holds the same rule itself, so a send landing just after a payout never puts a paid entry back to submitted.
  const sent = await db
    .prepare("INSERT INTO bounty_submissions (id, bounty_id, user_id, url, platform, status, latest_views, latest_engagement, evidence_views, evidence_note, payout_points, reviewer_id, dispute_note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'submitted', 0, 0, NULL, '', 0, NULL, '', ?, ?) ON CONFLICT(bounty_id, user_id) DO UPDATE SET url = excluded.url, platform = excluded.platform, status = 'submitted', updated_at = excluded.updated_at WHERE bounty_submissions.status != 'paid'")
    .bind(newId(), b.id, user.id, url, platform, now, now)
    .run();
  if (sent.meta.changes === 0) return c.json({ error: 'this post was already paid' }, 400);
  const s = await db.prepare(`${S_SELECT} WHERE s.bounty_id = ? AND s.user_id = ?`).bind(b.id, user.id).first<SRow>();
  // Try to read the numbers right away where the platform allows it.
  if (s) await recordAuto(db, c.env, s);
  const fresh = await db.prepare(`${S_SELECT} WHERE s.id = ?`).bind(s?.id ?? '').first<SRow>();
  return c.json({ submission: fresh ? toS(fresh, await metricsFor(db, [fresh.id])) : null }, 201);
});

async function recordAuto(db: D1Database, env: { YOUTUBE_API_KEY?: string }, s: SRow): Promise<{ ok: boolean; why: string }> {
  const r = await fetchMetrics(s.url, env);
  if (!r.reading) return { ok: false, why: r.why };
  await record(db, s.id, r.reading, 'auto', r.why, null);
  return { ok: true, why: r.why };
}

async function record(db: D1Database, submissionId: string, m: { views: number; likes: number; comments: number; shares: number }, source: SocialMetric['source'], note: string, by: string | null) {
  const now = nowIso();
  await db.batch([
    db.prepare('INSERT INTO social_metrics (id, submission_id, views, likes, comments, shares, source, note, recorded_by, fetched_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(newId(), submissionId, m.views, m.likes, m.comments, m.shares, source, note, by, now),
    db.prepare('UPDATE bounty_submissions SET latest_views = ?, latest_engagement = ?, updated_at = ? WHERE id = ?').bind(m.views, m.likes + m.comments + m.shares, now, submissionId),
  ]);
}

// Refresh or report the numbers. Auto where possible; otherwise the creator reports and a reviewer confirms.
win.post('/submissions/:id/metrics', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const s = await db.prepare(`${S_SELECT} WHERE s.id = ?`).bind(c.req.param('id')).first<SRow>();
  if (!s) return c.json({ error: 'not found' }, 404);
  const staff = can(user, 'review');
  if (s.user_id !== user.id && !staff) return c.json({ error: 'not your submission' }, 403);
  if (s.status === 'paid') return c.json({ error: 'already paid' }, 400);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const views = num(body.views, null, 0);
  let why = '';
  if (views === null) {
    const r = await recordAuto(db, c.env, s);
    if (!r.ok) return c.json({ error: r.why }, 400);
    why = r.why;
  } else {
    const last = await db.prepare('SELECT MAX(fetched_at) AS t FROM social_metrics WHERE submission_id = ? AND source = ?').bind(s.id, staff ? 'staff' : 'manual').first<{ t: string | null }>();
    if (!staff && last?.t && Date.now() - new Date(last.t).getTime() < 6 * 3600_000) return c.json({ error: 'you can report new numbers every six hours' }, 429);
    await record(db, s.id, { views, likes: num(body.likes, 0, 0) ?? 0, comments: num(body.comments, 0, 0) ?? 0, shares: num(body.shares, 0, 0) ?? 0 }, staff ? 'staff' : 'manual', str(body.note, 500), user.id);
    if (staff) await db.prepare('UPDATE bounty_submissions SET evidence_views = ?, reviewer_id = ? WHERE id = ?').bind(views, user.id, s.id).run();
    why = staff ? 'confirmed by a reviewer' : 'reported, waiting for a reviewer to confirm';
  }
  const fresh = await db.prepare(`${S_SELECT} WHERE s.id = ?`).bind(s.id).first<SRow>();
  return c.json({ submission: fresh ? toS(fresh, await metricsFor(db, [fresh.id])) : null, why });
});

// Verification first, then a finance payout. Nothing is automatic, and nothing exceeds the pool.
win.post('/submissions/:id/review', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const s = await db.prepare(`${S_SELECT} WHERE s.id = ?`).bind(c.req.param('id')).first<SRow>();
  if (!s) return c.json({ error: 'not found' }, 404);
  // Someone else verifies and pays your own entry, as School refuses reviewing your own hand-in.
  if (s.user_id === user.id) return c.json({ error: 'Someone else reviews your own entry.' }, 403);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const status = oneOf(body.status, ['verified', 'rejected', 'paid'] as const, 'verified');
  if (status === 'paid') {
    if (!can(user, 'finance')) return c.json({ error: 'finance pays out' }, 403);
    if (s.status !== 'verified') return c.json({ error: 'verify it first' }, 400);
    const b = await db.prepare(`${SELECT} WHERE b.id = ?`).bind(s.bounty_id).first<BRow>();
    if (!b) return c.json({ error: 'not found' }, 404);
    const suggested = s.payout_points > 0 ? s.payout_points : bountyPayout(s.evidence_views ?? 0, rule(s));
    const points = num(body.payoutPoints, suggested, 0) ?? suggested;
    if (points <= 0) return c.json({ error: 'nothing to pay at these numbers' }, 400);
    const left = b.budget_points > 0 ? b.budget_points - b.paid_points : Number.MAX_SAFE_INTEGER;
    if (points > left) return c.json({ error: `only ${Math.max(0, left)} points are left in this pool` }, 400);
    const now = nowIso();
    // The status moves first and only from verified, so two finance taps at once pay once. The pool is checked again inside the same
    // statement, from what is paid at that moment, so two payouts on two entries of one reward at once never take it past its budget.
    const moved = await db
      .prepare(`UPDATE bounty_submissions SET status = 'paid', payout_points = ?1, reviewer_id = ?2, updated_at = ?3 WHERE id = ?4 AND status = 'verified'
        AND (?5 <= 0 OR (SELECT COALESCE(SUM(p.payout_points), 0) FROM bounty_submissions p WHERE p.bounty_id = ?6 AND p.status = 'paid') + ?1 <= ?5)`)
      .bind(points, user.id, now, s.id, b.budget_points, s.bounty_id)
      .run();
    if (moved.meta.changes !== 1) {
      const after = await db
        .prepare("SELECT status, (SELECT COALESCE(SUM(p.payout_points), 0) FROM bounty_submissions p WHERE p.bounty_id = ?1 AND p.status = 'paid') AS paid FROM bounty_submissions WHERE id = ?2")
        .bind(s.bounty_id, s.id)
        .first<{ status: string; paid: number }>();
      if (after?.status === 'verified') return c.json({ error: `only ${Math.max(0, b.budget_points - after.paid)} points are left in this pool` }, 400);
      return c.json({ error: 'verify it first' }, 400);
    }
    await db.batch([
      db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(points, s.user_id),
      db.prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').bind(s.user_id, points, 'bounty', s.id, now),
    ]);
    if (b.budget_points > 0 && b.paid_points + points >= b.budget_points) await db.prepare("UPDATE bounties SET status = 'paid' WHERE id = ?").bind(b.id).run();
    await audit(db, user.id, 'bounty.payout', 'bounty_submission', s.id, s.payout_points, points);
    await notify(db, s.user_id, 'win', `Paid: ${s.bounty_title}`, `${points} points for ${s.evidence_views ?? s.latest_views} verified views`, '/win#mine-heading');
    return c.json({ ok: true, points });
  }
  if (!can(user, 'review')) return c.json({ error: 'reviewers verify submissions' }, 403);
  // A paid entry is paid for good: setting it back to verified would queue it to be paid again, and to rejected would reopen the pool.
  if (s.status === 'paid') return c.json({ error: 'This entry was already paid.' }, 409);
  const evidenceViews = num(body.evidenceViews, s.evidence_views ?? s.latest_views, 0);
  const payout = status === 'verified' ? (num(body.payoutPoints, null, 0) ?? bountyPayout(evidenceViews ?? 0, rule(s))) : 0;
  const reviewed = await db.prepare("UPDATE bounty_submissions SET status = ?, evidence_views = ?, evidence_note = ?, payout_points = ?, reviewer_id = ?, updated_at = ? WHERE id = ? AND status != 'paid'")
    .bind(status, evidenceViews, str(body.evidenceNote, 1000, s.evidence_note), payout, user.id, nowIso(), s.id)
    .run();
  if (reviewed.meta.changes !== 1) return c.json({ error: 'This entry was already paid.' }, 409);
  if (evidenceViews !== null && evidenceViews !== s.latest_views) await record(db, s.id, { views: evidenceViews, likes: 0, comments: 0, shares: 0 }, 'staff', 'confirmed during review', user.id);
  await audit(db, user.id, 'bounty.review', 'bounty_submission', s.id, s.status, status);
  await notify(db, s.user_id, 'win', `${s.bounty_title}: ${status}`, status === 'verified' ? `${payout} points queued for payout` : str(body.evidenceNote, 160), '/win#mine-heading');
  return c.json({ ok: true });
});

/**
 * Withdraw an entry before it is reviewed (2026-11-14, the founder's yes, from All tables): the entrant's own, only while it waits for review,
 * with its numbers, in one guarded batch, so a second send takes nothing twice (409 in words, or 404 for someone else's). An entry a reviewer
 * verified, paid or rejected stays. It can be entered again while the reward is open.
 */
win.delete('/submissions/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  const waiting = "SELECT 1 FROM bounty_submissions s WHERE s.id = ?1 AND s.user_id = ?2 AND s.status = 'submitted'";
  const [, gone] = await db.batch([
    db.prepare(`DELETE FROM social_metrics WHERE submission_id = ?1 AND EXISTS (${waiting})`).bind(id, user.id),
    db.prepare("DELETE FROM bounty_submissions WHERE id = ?1 AND user_id = ?2 AND status = 'submitted'").bind(id, user.id),
  ]);
  if (gone?.meta.changes) return c.json({ ok: true });
  const still = await db.prepare('SELECT status FROM bounty_submissions WHERE id = ? AND user_id = ?').bind(id, user.id).first<{ status: string }>();
  if (!still) return c.json({ error: 'not found' }, 404);
  return c.json({ error: 'A reviewer has looked at it, so it stays.' }, 409);
});

win.post('/submissions/:id/dispute', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<{ note?: string }>().catch(() => ({}) as { note?: string });
  const res = await db.prepare("UPDATE bounty_submissions SET status = 'disputed', dispute_note = ?, updated_at = ? WHERE id = ? AND user_id = ? AND status = 'rejected'").bind(str(body.note, 1000), nowIso(), c.req.param('id'), user.id).run();
  if (res.meta.changes === 0) return c.json({ error: 'only a rejected submission of yours can be disputed' }, 400);
  return c.json({ ok: true });
});

// Brands make a campaign public so it shows on the site. Staff and the owning brand can.
win.post('/campaigns/:id/public', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const camp = await db.prepare('SELECT id, organization_id FROM campaigns WHERE id = ?').bind(c.req.param('id')).first<{ id: string; organization_id: string }>();
  if (!camp) return c.json({ error: 'not found' }, 404);
  const member = await db.prepare("SELECT 1 FROM organization_members WHERE organization_id = ? AND user_id = ? AND status = 'active'").bind(camp.organization_id, user.id).first();
  if (!member && !can(user, 'talent')) return c.json({ error: 'not your organization' }, 403);
  const body = await c.req.json<{ public?: boolean }>().catch(() => ({}) as { public?: boolean });
  await db.prepare('UPDATE campaigns SET public = ? WHERE id = ?').bind(body.public === false ? 0 : 1, camp.id).run();
  return c.json({ ok: true });
});
