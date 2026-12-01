import { openTurn, type Turn } from '../cronTick';
import { Hono } from 'hono';
import { AFFILIATE_SHARE, CONTENT_KINDS, LINK_SOURCES, SHOP_FEE_BPS, detectPlatform, formatCount, type ContentItem, type Customer, type DmAutomation, type DmRequest, type DmSend, type Funnel, type FunnelStep, type Page, type PayoutSummary, type Sequence, type TrackedLink } from '@kreators/shared';
import type { AppEnv, Env } from '../env';
import { csvCell, GONE_NOW, inBatches, nameOf, newId, noteStmt, notify, nowIso, num, objectBody, oneOf, parseList, randomCode, str, pageOf, paged, TEN_A_PAGE } from '../db';
import { fetchMetrics } from '../social';
import { fetchT, isTimeout, SaidError, TIMEOUT } from '../http';
import { providerFor } from '../payments';
import { logEvent, sendEmail, track } from '../ops';
import { ORDER_SELECT, toOrder, type OrderRow } from './studio';

/** The creator's growth tools: tracked links, content attribution, Auto-DM, funnels, sequences, customers, refunds and payouts. Mounted at /studio. */
export const growth = new Hono<AppEnv>();

// ---- tracked links
interface LinkRow { id: string; code: string; product_id: string | null; product_title: string | null; source_type: TrackedLink['sourceType']; content_item_id: string | null; automation_id: string | null; label: string; created_at: string; clicks: number; checkouts: number; sales: number; revenue: number }
const LINK_SELECT = `SELECT l.*, p.title AS product_title,
  (SELECT COUNT(*) FROM link_clicks k WHERE k.link_id = l.id) AS clicks,
  (SELECT COUNT(*) FROM orders o WHERE o.source_link_id = l.id) AS checkouts,
  (SELECT COUNT(*) FROM orders o WHERE o.source_link_id = l.id AND o.status IN ('paid','test')) AS sales,
  (SELECT COALESCE(SUM(points),0) FROM orders o WHERE o.source_link_id = l.id AND o.status IN ('paid','test')) AS revenue
  FROM tracked_links l LEFT JOIN products p ON p.id = l.product_id`;
const toLink = (r: LinkRow): TrackedLink => ({ id: r.id, code: r.code, productId: r.product_id, productTitle: r.product_title, sourceType: r.source_type, contentItemId: r.content_item_id, automationId: r.automation_id, label: r.label, clicks: r.clicks, checkouts: r.checkouts, sales: r.sales, revenuePoints: r.revenue, createdAt: r.created_at });

growth.get('/links', async (c) => {
  // Results pages its links on `k` (2026-11-07: this read `page`, so Next never moved).
  const ask = pageOf(c, 'k');
  const rows = await c.env.DB.prepare(`${LINK_SELECT} WHERE l.owner_id = ? ORDER BY l.created_at DESC LIMIT ? OFFSET ?`).bind(c.get('user').id, ask.limit, ask.offset).all<LinkRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, links: pg.items.map(toLink) });
});

async function createLink(db: D1Database, ownerId: string, body: { productId?: string | null; sourceType?: string; contentItemId?: string | null; automationId?: string | null; label?: string }): Promise<LinkRow | null> {
  const productId = str(body.productId, 64) || null;
  if (productId) {
    const own = await db.prepare('SELECT 1 FROM products WHERE id = ? AND owner_id = ?').bind(productId, ownerId).first();
    if (!own) return null;
  }
  const id = newId();
  let code = randomCode(6).toLowerCase();
  for (let i = 0; i < 5; i += 1) {
    const taken = await db.prepare('SELECT 1 FROM tracked_links WHERE code = ?').bind(code).first();
    if (!taken) break;
    code = randomCode(6).toLowerCase();
  }
  await db
    .prepare('INSERT INTO tracked_links (id, owner_id, code, product_id, source_type, content_item_id, automation_id, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, ownerId, code, productId, oneOf(body.sourceType, LINK_SOURCES, 'other'), str(body.contentItemId, 64) || null, str(body.automationId, 64) || null, str(body.label, 80), nowIso())
    .run();
  return db.prepare(`${LINK_SELECT} WHERE l.id = ?`).bind(id).first<LinkRow>();
}

growth.post('/links', async (c) => {
  const body = await c.req.json<Record<string, string | null>>().catch(() => ({}) as Record<string, string | null>);
  const row = await createLink(c.env.DB, c.get('user').id, body);
  if (!row) return c.json({ error: 'that product is not yours' }, 400);
  await track(c.env.DB, c.get('user').id, 'link_created', { sourceType: row.source_type });
  return c.json({ link: toLink(row) }, 201);
});

// Rename a tracked link (2026-11-14, All tables). Its code, and where it opens, never change: the posts and DMs that carry it keep working.
growth.patch('/links/:id', async (c) => {
  const body = await objectBody(c);
  const label = str(body.label, 80);
  if (!label) return c.json({ error: 'a name for the link' }, 400);
  const res = await c.env.DB.prepare('UPDATE tracked_links SET label = ? WHERE id = ? AND owner_id = ?').bind(label, c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

growth.delete('/links/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM tracked_links WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

// ---- content items: your posts, with views and what they sold
interface ContentRow { id: string; platform: ContentItem['platform']; kind: ContentItem['kind']; url: string; caption: string; posted_at: string | null; views: number; likes: number; comments: number; synced_at: string | null; created_at: string; links: number; clicks: number; sales: number; revenue: number }
const CONTENT_SELECT = `SELECT ci.*,
  (SELECT COUNT(*) FROM tracked_links l WHERE l.content_item_id = ci.id) AS links,
  (SELECT COUNT(*) FROM link_clicks k JOIN tracked_links l ON l.id = k.link_id WHERE l.content_item_id = ci.id) AS clicks,
  (SELECT COUNT(*) FROM orders o JOIN tracked_links l ON l.id = o.source_link_id WHERE l.content_item_id = ci.id AND o.status IN ('paid','test')) AS sales,
  (SELECT COALESCE(SUM(o.points),0) FROM orders o JOIN tracked_links l ON l.id = o.source_link_id WHERE l.content_item_id = ci.id AND o.status IN ('paid','test')) AS revenue
  FROM content_items ci`;
const toContent = (r: ContentRow): ContentItem => ({ id: r.id, platform: r.platform, kind: r.kind, url: r.url, caption: r.caption, postedAt: r.posted_at, views: r.views, likes: r.likes, comments: r.comments, syncedAt: r.synced_at, links: r.links, clicks: r.clicks, sales: r.sales, revenuePoints: r.revenue, rpm: r.views > 0 ? Math.round((r.revenue / r.views) * 1000 * 10) / 10 : null, createdAt: r.created_at });

growth.get('/content', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const sort = c.req.query('sort') === 'views' ? 'ci.views DESC' : c.req.query('sort') === 'recent' ? 'ci.created_at DESC' : 'revenue DESC, clicks DESC';
  const ask = pageOf(c);
  const rows = await db.prepare(`${CONTENT_SELECT} WHERE ci.owner_id = ? ORDER BY ${sort} LIMIT ? OFFSET ?`).bind(user.id, ask.limit, ask.offset).all<ContentRow>();
  const pg = paged(rows.results, ask);
  const direct = await db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(points),0) AS points FROM orders WHERE owner_id = ? AND status IN ('paid','test') AND source_link_id IS NULL").bind(user.id).first<{ n: number; points: number }>();
  return c.json({ page: pg.page, items: pg.items.map(toContent), direct: { sales: direct?.n ?? 0, revenuePoints: direct?.points ?? 0 } });
});

growth.post('/content', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const url = str(body.url, 500);
  if (!/^https?:\/\//.test(url)) return c.json({ error: 'the public link to the post' }, 400);
  const id = newId();
  const platform = detectPlatform(url);
  const now = nowIso();
  try {
    await db
      .prepare('INSERT INTO content_items (id, owner_id, platform, external_id, kind, url, caption, thumbnail_url, posted_at, views, likes, comments, synced_at, created_at) VALUES (?, ?, ?, NULL, ?, ?, ?, NULL, ?, ?, ?, ?, NULL, ?)')
      .bind(id, user.id, platform, oneOf(body.kind, CONTENT_KINDS, platform === 'youtube' ? 'video' : 'post'), url, str(body.caption, 300), str(body.postedAt, 40) || null, num(body.views, 0, 0) ?? 0, num(body.likes, 0, 0) ?? 0, num(body.comments, 0, 0) ?? 0, now)
      .run();
  } catch {
    return c.json({ error: 'you already added that post' }, 409);
  }
  // Read the numbers from the platform where that is possible.
  const r = await fetchMetrics(url, c.env);
  if (r.reading) await db.prepare('UPDATE content_items SET views = ?, likes = ?, comments = ?, synced_at = ? WHERE id = ?').bind(r.reading.views, r.reading.likes, r.reading.comments, now, id).run();
  // Every post gets a tracked link to your page straight away.
  if (body.withLink !== false) await createLink(db, user.id, { productId: str(body.productId, 64) || null, sourceType: 'content', contentItemId: id, label: str(body.caption, 80) || 'Post link' });
  const row = await db.prepare(`${CONTENT_SELECT} WHERE ci.id = ?`).bind(id).first<ContentRow>();
  return c.json({ item: row ? toContent(row) : null, why: r.why }, 201);
});

growth.post('/content/:id/refresh', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const item = await db.prepare('SELECT * FROM content_items WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first<ContentRow>();
  if (!item) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const views = num(body.views, null, 0);
  let why: string;
  if (views === null) {
    const r = await fetchMetrics(item.url, c.env);
    if (!r.reading) return c.json({ error: r.why }, 400);
    await db.prepare('UPDATE content_items SET views = ?, likes = ?, comments = ?, synced_at = ? WHERE id = ?').bind(r.reading.views, r.reading.likes, r.reading.comments, nowIso(), item.id).run();
    why = r.why;
  } else {
    await db.prepare('UPDATE content_items SET views = ?, likes = ?, comments = ?, synced_at = ? WHERE id = ?').bind(views, num(body.likes, item.likes, 0) ?? item.likes, num(body.comments, item.comments, 0) ?? item.comments, nowIso(), item.id).run();
    why = 'saved what you typed';
  }
  const row = await db.prepare(`${CONTENT_SELECT} WHERE ci.id = ?`).bind(item.id).first<ContentRow>();
  return c.json({ item: row ? toContent(row) : null, why });
});

// Change a tracked post (2026-11-14, All tables): its caption, its kind, or its numbers as typed (views, likes, comments; any of them marks the
// numbers as read now). Each field alone keeps the rest; its link never changes, since the post is found by it.
growth.patch('/content/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await db.prepare('SELECT * FROM content_items WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first<ContentRow>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await objectBody(c);
  if ('kind' in body && !(CONTENT_KINDS as readonly string[]).includes(String(body.kind))) return c.json({ error: 'Pick a kind of post.' }, 400);
  const count = (k: 'views' | 'likes' | 'comments'): number | null => {
    if (!(k in body)) return prev[k];
    const n = Number(body[k]);
    return Number.isInteger(n) && n >= 0 && n <= 1e12 ? n : null;
  };
  const [views, likes, comments] = [count('views'), count('likes'), count('comments')];
  if (views === null || likes === null || comments === null) return c.json({ error: 'A whole number, 0 or more.' }, 400);
  const typed = ['views', 'likes', 'comments'].some((k) => k in body);
  const res = await db
    .prepare('UPDATE content_items SET caption = ?, kind = ?, views = ?, likes = ?, comments = ?, synced_at = ? WHERE id = ? AND owner_id = ?')
    .bind('caption' in body ? str(body.caption, 300) : prev.caption, 'kind' in body ? String(body.kind) : prev.kind, views, likes, comments, typed ? nowIso() : prev.synced_at, prev.id, user.id)
    .run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  const row = await db.prepare(`${CONTENT_SELECT} WHERE ci.id = ?`).bind(prev.id).first<ContentRow>();
  return c.json({ item: row ? toContent(row) : null });
});

growth.delete('/content/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM content_items WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

// ---- Auto-DM automations
interface AutoRow { id: string; content_item_id: string | null; content_caption: string | null; content_url: string | null; content_external_id: string | null; keywords_json: string; dm_message: string; public_replies_json: string; link_id: string; link_code: string; product_title: string | null; active: number; created_at: string; matched: number; sent: number; queued: number; failed: number; clicks: number; sales: number; revenue: number }
const AUTO_SELECT = `SELECT a.*, ci.caption AS content_caption, ci.url AS content_url, ci.external_id AS content_external_id, l.code AS link_code, p.title AS product_title,
  (SELECT COUNT(*) FROM dm_sends s WHERE s.automation_id = a.id) AS matched,
  (SELECT COUNT(*) FROM dm_sends s WHERE s.automation_id = a.id AND s.status = 'sent') AS sent,
  (SELECT COUNT(*) FROM dm_sends s WHERE s.automation_id = a.id AND s.status = 'queued') AS queued,
  (SELECT COUNT(*) FROM dm_sends s WHERE s.automation_id = a.id AND s.status = 'failed') AS failed,
  (SELECT COUNT(*) FROM link_clicks k WHERE k.link_id = a.link_id) AS clicks,
  (SELECT COUNT(*) FROM orders o WHERE o.source_link_id = a.link_id AND o.status IN ('paid','test')) AS sales,
  (SELECT COALESCE(SUM(points),0) FROM orders o WHERE o.source_link_id = a.link_id AND o.status IN ('paid','test')) AS revenue
  FROM dm_automations a JOIN tracked_links l ON l.id = a.link_id LEFT JOIN content_items ci ON ci.id = a.content_item_id LEFT JOIN products p ON p.id = l.product_id`;
const toAuto = (r: AutoRow): DmAutomation => ({ id: r.id, contentItemId: r.content_item_id, contentCaption: r.content_caption, keywords: parseList(r.keywords_json), dmMessage: r.dm_message, publicReplies: parseList(r.public_replies_json), linkId: r.link_id, linkCode: r.link_code, productTitle: r.product_title, active: r.active === 1, matched: r.matched, sent: r.sent, queued: r.queued, failed: r.failed, clicks: r.clicks, sales: r.sales, revenuePoints: r.revenue, createdAt: r.created_at });
interface SendRow { id: string; automation_id: string; recipient_handle: string; status: DmSend['status']; error: string; created_at: string }
const toSend = (r: SendRow): DmSend => ({ id: r.id, automationId: r.automation_id, recipientHandle: r.recipient_handle, status: r.status, error: r.error, createdAt: r.created_at });

growth.get('/automations', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // The sends log pages with prefix ds.
  const dsAsk = pageOf(c, 'ds');
  const [rows, sends] = await Promise.all([
    db.prepare(`${AUTO_SELECT} WHERE a.owner_id = ? ORDER BY a.created_at DESC`).bind(user.id).all<AutoRow>(),
    db.prepare('SELECT s.* FROM dm_sends s JOIN dm_automations a ON a.id = s.automation_id WHERE a.owner_id = ? ORDER BY s.created_at DESC, s.id LIMIT ? OFFSET ?').bind(user.id, dsAsk.limit, dsAsk.offset).all<SendRow>(),
  ]);
  const sp = paged(sends.results, dsAsk);
  return c.json({ automations: rows.results.map(toAuto), sends: sp.items.map(toSend), sendPage: sp.page, metaConnected: Boolean(c.env.META_ACCESS_TOKEN) });
});

growth.post('/automations', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const keywords = (Array.isArray(body.keywords) ? body.keywords : String(body.keywords ?? '').split(',')).map((k) => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 10);
  const dmMessage = str(body.dmMessage, 900);
  if (keywords.length === 0 || !dmMessage) return c.json({ error: 'at least one keyword and the message to send' }, 400);
  const contentItemId = str(body.contentItemId, 64) || null;
  if (contentItemId && !(await db.prepare('SELECT 1 FROM content_items WHERE id = ? AND owner_id = ?').bind(contentItemId, user.id).first())) return c.json({ error: 'that post is not yours' }, 400);
  const id = newId();
  const link = await createLink(db, user.id, { productId: str(body.productId, 64) || null, sourceType: 'automation', contentItemId, automationId: id, label: `Auto-DM ${keywords[0]}` });
  if (!link) return c.json({ error: 'that product is not yours' }, 400);
  const replies = Array.isArray(body.publicReplies) ? body.publicReplies.filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, 200)).filter(Boolean).slice(0, 5) : [];
  await db.prepare('INSERT INTO dm_automations (id, owner_id, content_item_id, keywords_json, dm_message, public_replies_json, link_id, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)').bind(id, user.id, contentItemId, JSON.stringify(keywords), dmMessage, JSON.stringify(replies), link.id, nowIso()).run();
  await track(db, user.id, 'automation_created');
  const row = await db.prepare(`${AUTO_SELECT} WHERE a.id = ?`).bind(id).first<AutoRow>();
  return c.json({ automation: row ? toAuto(row) : null }, 201);
});

// Switch an Auto-DM on or off (Auto-DM sends `active`), and since 2026-11-14 (All tables) change its keywords (a list, or words split at
// commas, up to 10) or the message it sends (up to 900), each alone keeping the rest, with POST's own rules. Its link and post stay.
growth.patch('/automations/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await db.prepare('SELECT active, keywords_json, dm_message FROM dm_automations WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first<{ active: number; keywords_json: string; dm_message: string }>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await objectBody(c);
  const keywords = 'keywords' in body ? (Array.isArray(body.keywords) ? body.keywords : String(body.keywords ?? '').split(',')).map((k) => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 10) : null;
  if (keywords && keywords.length === 0) return c.json({ error: 'at least one keyword' }, 400);
  const dmMessage = 'dmMessage' in body ? str(body.dmMessage, 900) : prev.dm_message;
  if (!dmMessage) return c.json({ error: 'the message to send' }, 400);
  const res = await db
    .prepare('UPDATE dm_automations SET active = ?, keywords_json = ?, dm_message = ? WHERE id = ? AND owner_id = ?')
    .bind('active' in body ? (body.active === false ? 0 : 1) : prev.active, keywords ? JSON.stringify(keywords) : prev.keywords_json, dmMessage, c.req.param('id'), user.id)
    .run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

growth.delete('/automations/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM dm_automations WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

/**
 * Run an incoming comment against a creator's automations. Used by the Meta webhook and by the simulator.
 *
 * Only the automations of the account the comment came on ever fire (2026-12-01, round 12, to-do r3-16). The simulator names its owner (the
 * person signed in). The webhook names none (`ownerId` null): it may fire only the automations of an owner who connected and verified the
 * Instagram account the comment arrived on (the payload's `entry.id`), and kreators.app has no per-creator Meta linking yet (only the
 * server-wide `META_ACCESS_TOKEN`), so until it does the webhook fires nothing. Matching a post by its media id or address alone would let
 * anyone fire another creator's Auto-DM, or claim their post first, so neither is ever done; `content_items.external_id` stays unfilled.
 */
export async function handleComment(db: D1Database, env: Env, ownerId: string | null, comment: { id: string; text: string; mediaUrl?: string | null; mediaExternalId?: string | null; fromId: string; fromHandle: string }): Promise<{ matched: number }> {
  if (!ownerId) return { matched: 0 };
  const text = comment.text.toLowerCase();
  const rows = await db.prepare(`${AUTO_SELECT} WHERE a.owner_id = ? AND a.active = 1`).bind(ownerId).all<AutoRow>();
  let matched = 0;
  for (const a of rows.results) {
    // The post the automation watches came with the row (AUTO_SELECT's join), so there is no read per automation.
    if (a.content_item_id && comment.mediaUrl && a.content_url !== null && a.content_url !== comment.mediaUrl && a.content_external_id !== comment.mediaExternalId) continue;
    const words = parseList(a.keywords_json);
    if (!words.some((w) => text.includes(w))) continue;
    matched += 1;
    const link = `/go/${a.link_code}`;
    let status: DmSend['status'] = 'queued';
    let error = '';
    if (env.META_ACCESS_TOKEN && comment.id && !comment.id.startsWith('sim_')) {
      // A private reply to the comment, which is what Meta allows for comment triggers.
      try {
        // One try: a second private reply could message the same person twice.
        const res = await fetchT(`https://graph.facebook.com/v21.0/${encodeURIComponent(comment.id)}/private_replies`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: `${a.dm_message}\n${link}`, access_token: env.META_ACCESS_TOKEN }),
        }, TIMEOUT.quick);
        if (res.ok) status = 'sent';
        else {
          status = 'failed';
          error = `Meta answered ${res.status}`;
        }
      } catch (e) {
        status = 'failed';
        error = isTimeout(e) ? 'Meta took too long to answer; check before sending it again' : 'could not reach Meta';
      }
    } else if (!env.META_ACCESS_TOKEN) error = 'no Meta token on the server; send it by hand';
    try {
      await db
        .prepare('INSERT INTO dm_sends (id, automation_id, external_comment_id, recipient_external_id, recipient_handle, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(newId(), a.id, comment.id, comment.fromId, comment.fromHandle, status, error, nowIso())
        .run();
    } catch {
      // Already handled this comment, or already messaged this person for this automation.
    }
  }
  return { matched };
}

growth.post('/automations/:id/simulate', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const a = await db.prepare('SELECT id FROM dm_automations WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first();
  if (!a) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<{ comment?: string; handle?: string }>().catch(() => ({}) as Record<string, never>);
  const handle = str(body.handle, 40) || 'test_viewer';
  const r = await handleComment(db, c.env, user.id, { id: `sim_${newId()}`, text: str(body.comment, 300), fromId: `sim_${handle}`, fromHandle: handle });
  return c.json(r);
});

// ---- funnels: a chain of steps, each with how many people reached it
interface FunnelRow { id: string; name: string; steps_json: string; created_at: string }

/** The one read that counts a step, or null for a kind that has none (it counts 0). */
function stepQuery(db: D1Database, ownerId: string, step: FunnelStep): D1PreparedStatement | null {
  switch (step.kind) {
    case 'content':
      return db.prepare('SELECT views AS n FROM content_items WHERE id = ? AND owner_id = ?').bind(step.ref, ownerId);
    case 'automation':
      return db.prepare('SELECT COUNT(*) AS n FROM dm_sends s JOIN dm_automations a ON a.id = s.automation_id WHERE a.id = ? AND a.owner_id = ?').bind(step.ref, ownerId);
    case 'link':
      return db.prepare('SELECT COUNT(*) AS n FROM link_clicks k JOIN tracked_links l ON l.id = k.link_id WHERE l.id = ? AND l.owner_id = ?').bind(step.ref, ownerId);
    case 'lead':
      return db.prepare('SELECT COUNT(*) AS n FROM leads WHERE owner_id = ?').bind(ownerId);
    case 'product':
      return db.prepare("SELECT COUNT(*) AS n FROM orders WHERE product_id = ? AND owner_id = ? AND status IN ('paid','test')").bind(step.ref, ownerId);
    case 'broadcast':
      return db.prepare('SELECT sent AS n FROM broadcasts WHERE id = ? AND owner_id = ?').bind(step.ref, ownerId);
    default:
      return null;
  }
}

/** Funnels with every step counted: all the counts of all the funnels in one round trip a fifty, not one read per step. */
async function toFunnels(db: D1Database, ownerId: string, rows: readonly FunnelRow[]): Promise<Funnel[]> {
  const all = rows.map((r) => {
    let steps: FunnelStep[] = [];
    try {
      const v = JSON.parse(r.steps_json) as unknown;
      if (Array.isArray(v)) steps = v.filter((x): x is FunnelStep => Boolean(x && typeof x === 'object' && 'kind' in x && 'ref' in x));
    } catch {
      steps = [];
    }
    return { r, steps: steps.map((s) => ({ s, q: stepQuery(db, ownerId, s) })) };
  });
  const asks = all.flatMap(({ steps }) => steps.flatMap(({ q }) => (q ? [q] : [])));
  const got = await inBatches<{ n: number }>(db, asks);
  let k = 0;
  return all.map(({ r, steps }) => ({
    id: r.id,
    name: r.name,
    steps: steps.map(({ s, q }) => ({ ...s, count: q ? (got[k++]?.results[0]?.n ?? 0) : 0 })),
    createdAt: r.created_at,
  }));
}

growth.get('/funnels', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const rows = await db.prepare('SELECT * FROM funnels WHERE owner_id = ? ORDER BY created_at DESC').bind(user.id).all<FunnelRow>();
  const funnels = await toFunnels(db, user.id, rows.results);
  return c.json({ funnels });
});

growth.post('/funnels', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<{ name?: string; steps?: unknown }>().catch(() => ({}) as Record<string, never>);
  const name = str(body.name, 80);
  const steps = Array.isArray(body.steps) ? body.steps.filter((s): s is FunnelStep => Boolean(s && typeof s === 'object' && 'kind' in s && 'ref' in s)).slice(0, 8).map((s) => ({ kind: s.kind, ref: String(s.ref).slice(0, 64), label: String(s.label ?? '').slice(0, 80) })) : [];
  if (!name || steps.length < 2) return c.json({ error: 'a name and at least two steps' }, 400);
  const id = newId();
  await db.prepare('INSERT INTO funnels (id, owner_id, name, steps_json, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, user.id, name, JSON.stringify(steps), nowIso()).run();
  const row = await db.prepare('SELECT * FROM funnels WHERE id = ?').bind(id).first<FunnelRow>();
  return c.json({ funnel: row ? ((await toFunnels(db, user.id, [row]))[0] ?? null) : null }, 201);
});

// Rename a funnel (2026-11-14, All tables); its steps change in Auto-DM.
growth.patch('/funnels/:id', async (c) => {
  const body = await objectBody(c);
  const name = str(body.name, 80);
  if (!name) return c.json({ error: 'a name for the funnel' }, 400);
  const res = await c.env.DB.prepare('UPDATE funnels SET name = ? WHERE id = ? AND owner_id = ?').bind(name, c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

growth.delete('/funnels/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM funnels WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

// ---- post-purchase sequences
interface SeqRow { id: string; product_id: string | null; product_title: string | null; delay_days: number; title: string; body: string; active: number; created_at: string; sent: number }
const SEQ_SELECT = 'SELECT q.*, p.title AS product_title, (SELECT COUNT(*) FROM sequence_sends s WHERE s.sequence_id = q.id) AS sent FROM sequences q LEFT JOIN products p ON p.id = q.product_id';
const toSeq = (r: SeqRow): Sequence => ({ id: r.id, productId: r.product_id, productTitle: r.product_title, delayDays: r.delay_days, title: r.title, body: r.body, active: r.active === 1, sent: r.sent, createdAt: r.created_at });

growth.get('/sequences', async (c) => {
  const rows = await c.env.DB.prepare(`${SEQ_SELECT} WHERE q.owner_id = ? ORDER BY q.delay_days`).bind(c.get('user').id).all<SeqRow>();
  return c.json({ sequences: rows.results.map(toSeq) });
});

growth.post('/sequences', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const title = str(body.title, 120);
  const text = str(body.body, 2000);
  if (!title || !text) return c.json({ error: 'a title and a message' }, 400);
  const productId = str(body.productId, 64) || null;
  if (productId && !(await db.prepare('SELECT 1 FROM products WHERE id = ? AND owner_id = ?').bind(productId, user.id).first())) return c.json({ error: 'that product is not yours' }, 400);
  const id = newId();
  await db.prepare('INSERT INTO sequences (id, owner_id, product_id, delay_days, title, body, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').bind(id, user.id, productId, num(body.delayDays, 1, 0, 365) ?? 1, title, text, nowIso()).run();
  const row = await db.prepare(`${SEQ_SELECT} WHERE q.id = ?`).bind(id).first<SeqRow>();
  return c.json({ sequence: row ? toSeq(row) : null }, 201);
});

// Switch an after-purchase message on or off (Auto-DM sends `active`), and since 2026-11-14 (All tables) change its title (up to 120), its
// words (up to 2,000) or the days after buying (0 to 365), each alone keeping the rest, with POST's own rules. A message already sent stays sent.
growth.patch('/sequences/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await db.prepare('SELECT active, title, body, delay_days FROM sequences WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first<{ active: number; title: string; body: string; delay_days: number }>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await objectBody(c);
  const title = 'title' in body ? str(body.title, 120) : prev.title;
  const text = 'body' in body ? str(body.body, 2000) : prev.body;
  if (!title || !text) return c.json({ error: 'a title and a message' }, 400);
  const days = 'delayDays' in body ? Number(body.delayDays) : prev.delay_days;
  if (!Number.isInteger(days) || days < 0 || days > 365) return c.json({ error: 'A number of days from 0 to 365.' }, 400);
  const res = await db
    .prepare('UPDATE sequences SET active = ?, title = ?, body = ?, delay_days = ? WHERE id = ? AND owner_id = ?')
    .bind('active' in body ? (body.active === false ? 0 : 1) : prev.active, title, text, days, c.req.param('id'), user.id)
    .run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

growth.delete('/sequences/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM sequences WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

/** Deliver every due sequence message. Called by the cron. */
export async function runSequences(db: D1Database, turn: Turn = openTurn(db)): Promise<number> {
  const due = await db
    .prepare(
      `SELECT q.id AS sequence_id, q.title, q.body, q.owner_id, o.id AS order_id, o.buyer_id, u.display_name AS owner_name, u.handle
       FROM sequences q JOIN orders o ON o.owner_id = q.owner_id AND (q.product_id IS NULL OR q.product_id = o.product_id) AND o.status IN ('paid','test')
       JOIN users u ON u.id = q.owner_id
       WHERE q.active = 1 AND o.created_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || q.delay_days || ' days')
         AND NOT EXISTS (SELECT 1 FROM sequence_sends s WHERE s.sequence_id = q.id AND s.order_id = o.id)
       LIMIT 200`,
    )
    .all<{ sequence_id: string; title: string; body: string; owner_id: string; order_id: string; buyer_id: string; owner_name: string; handle: string | null }>();
  if (!due.results.length) return 0;
  const share = await turn();
  // The mark and the note go together, fifty statements to a trip, and the note's id holds what the mark holds, so a stop never loses a message or sends one twice.
  const sent = await share.send(
    share.fit(due.results, 2).flatMap((d) => [
      db.prepare('INSERT OR IGNORE INTO sequence_sends (sequence_id, order_id, sent_at) VALUES (?, ?, ?)').bind(d.sequence_id, d.order_id, nowIso()),
      noteStmt(db, { id: `sequence-${d.sequence_id}-${d.order_id}`, userId: d.buyer_id, kind: 'sequence', title: `${nameOf({ display_name: d.owner_name })}: ${d.title}`, body: d.body.slice(0, 300), link: d.handle ? `/u/${d.handle}` : '/library' }, 'once'),
    ]),
  );
  return sent.length / 2;
}

// ---- customers, refunds, payouts, priority DMs
// A buyer is shown to the creator by name and @username only, never their account email (2026-11-29, the founder: "apply best practice"; data
// minimisation). A deleted member reads as the app names one, with no handle. A lead keeps the email it gave the creator on purpose.
const CUSTOMER_SELECT = `SELECT u.id, u.display_name, u.handle, COUNT(o.id) AS orders, COALESCE(SUM(o.points),0) AS points, COALESCE(SUM(o.cents),0) AS cents, MIN(o.created_at) AS first_at, MAX(o.created_at) AS last_at,
         (SELECT COALESCE(l.label, l.code) FROM orders o2 LEFT JOIN tracked_links l ON l.id = o2.source_link_id WHERE o2.buyer_id = u.id AND o2.owner_id = ?1 ORDER BY o2.created_at LIMIT 1) AS source
       FROM orders o JOIN users u ON u.id = o.buyer_id WHERE o.owner_id = ?1 AND o.status IN ('paid','test') GROUP BY u.id ORDER BY last_at DESC`;
interface CustomerRow { id: string; display_name: string; handle: string | null; orders: number; points: number; cents: number; first_at: string; last_at: string; source: string | null }
const toCustomer = (r: CustomerRow): Customer => ({ userId: r.id, name: nameOf(r), handle: r.handle, orders: r.orders, points: r.points, cents: r.cents, firstAt: r.first_at, lastAt: r.last_at, source: r.source ?? 'profile direct' });

growth.get('/customers', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  if (c.req.query('format') === 'csv') {
    // The download takes the whole run (up to five hundred rows); the screen takes a page.
    const rows = await db.prepare(`${CUSTOMER_SELECT} LIMIT 500`).bind(user.id).all<CustomerRow>();
    const customers = rows.results.map(toCustomer);
    // A word cell that starts like a formula gets a leading quote (csvCell in db.ts, the rule All tables' download keeps), so a spreadsheet
    // never runs what a buyer typed as their name; number columns stay as they are.
    const csv = ['name,handle,orders,points,cents,first_purchase,last_purchase,source', ...customers.map((x) => [x.name, x.handle, x.orders, x.points, x.cents, x.firstAt, x.lastAt, x.source].map(csvCell).join(','))].join('\n');
    return c.body(csv, 200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="customers.csv"' });
  }
  const ask = pageOf(c);
  const rows = await db.prepare(`${CUSTOMER_SELECT} LIMIT ?2 OFFSET ?3`).bind(user.id, ask.limit, ask.offset).all<CustomerRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, customers: pg.items.map(toCustomer) });
});

/** How the seller's own refund starts its answer when they no longer hold what the sale paid them; the route answers it with 409. */
const SHORT_OF_POINTS = 'You need ';

/** Full refund. Points go back to the buyer and come out of the seller and any affiliate; money goes back through the provider.
 *
 * `sellerMustCover` is the seller's own refund (2026-11-29): the points this sale paid them must still be there, taken first with a guarded
 * update, so a seller who spent them cannot refund for free and mint the buyer's points back out of nothing. The affiliate's share is taken
 * the same way; when the affiliate no longer holds it, the seller covers it too. A refund from the team (Admin, Orders) keeps the older rule,
 * where a balance stops at zero. */
export async function refundOrder(db: D1Database, env: Env, o: OrderRow & { platform_fee_points: number; provider_payment_id?: string | null }, actorId: string, reason: string, opts: { sellerMustCover?: boolean } = {}): Promise<string | null> {
  if (o.status === 'refunded') return 'already refunded';
  if (o.status === 'pending' || o.status === 'failed' || o.status === 'expired') return 'nothing was paid on this order';
  const now = nowIso();
  // The buyer gets back what they paid. The seller was credited on the list price (a discount code is paid by the platform), so that is what comes back from them.
  const settled = (o.list_points ?? 0) > 0 ? (o.list_points ?? 0) : o.points;
  // Checkout keeps an affiliate code only when it paid a share, so the share is counted from the code alone: an affiliate who has left since
  // still had it, and the seller never did, so it never comes back from the seller.
  const share = o.affiliate_code && settled > 0 ? Math.round(settled * AFFILIATE_SHARE) : 0;
  const sellerGot = settled - share - (o.platform_fee_points ?? 0);
  const affiliate = share > 0 && o.affiliate_code ? await db.prepare('SELECT id FROM users WHERE referral_code = ?').bind(o.affiliate_code).first<{ id: string }>() : null;
  // On the seller's own refund the points are taken before anything else moves, and given back if the refund stops later.
  let fromSeller = 0;
  let fromAffiliate = 0;
  const giveBack = async () => {
    if (fromSeller > 0) await db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(fromSeller, o.owner_id).run();
    if (fromAffiliate > 0 && affiliate) await db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(fromAffiliate, affiliate.id).run();
  };
  if (opts.sellerMustCover && settled > 0) {
    if (affiliate && share > 0) {
      const took = await db.prepare('UPDATE users SET points = points - ? WHERE id = ? AND points >= ?').bind(share, affiliate.id, share).run();
      if (took.meta.changes === 1) fromAffiliate = share;
    }
    // What the seller must hold: their part, and the affiliate's share when the affiliate's account is there but no longer holds it.
    const need = Math.max(0, sellerGot) + (affiliate && share > 0 && fromAffiliate === 0 ? share : 0);
    if (need > 0) {
      const took = await db.prepare('UPDATE users SET points = points - ? WHERE id = ? AND points >= ?').bind(need, o.owner_id, need).run();
      if (took.meta.changes !== 1) {
        await giveBack();
        const have = await db.prepare('SELECT points FROM users WHERE id = ?').bind(o.owner_id).first<{ points: number }>();
        const short = Math.max(1, need - (have?.points ?? 0));
        return `${SHORT_OF_POINTS}${formatCount(short)} more points to refund this order. Ask the team to help.`;
      }
      fromSeller = need;
    }
  }
  if (o.provider === 'razorpay' && o.cents > 0) {
    // Without the provider's keys the test provider would answer as if the money went back, so the order would read refunded with none sent.
    if (providerFor(env).name !== 'razorpay') {
      await giveBack();
      return 'payments are not set up on this deployment, so the money cannot be sent back from here';
    }
    if (!o.provider_payment_id) {
      await giveBack();
      return 'no payment id on this order yet';
    }
    try {
      await providerFor(env).refund(o.provider_payment_id, o.cents);
    } catch (e) {
      await giveBack();
      // Only the lines payments.ts wrote for the person are shown; anything else (a network failure, a body that is not JSON) is the fixed line.
      if (!(e instanceof SaidError)) console.error('refund failed', o.id, e instanceof Error ? e.name : '');
      return e instanceof SaidError ? e.message : 'the provider refused the refund';
    }
  }
  // The order moves to refunded first, so two refunds at once credit the buyer once.
  const flipped = await db.prepare("UPDATE orders SET status = 'refunded', refunded_at = ?, refund_reason = ? WHERE id = ? AND status != 'refunded'").bind(now, reason, o.id).run();
  if (flipped.meta.changes !== 1) {
    await giveBack();
    return 'already refunded';
  }
  const stmts: D1PreparedStatement[] = [];
  if (o.points > 0 || settled > 0) {
    if (o.points > 0) {
      stmts.push(
        db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(o.points, o.buyer_id),
        db.prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').bind(o.buyer_id, o.points, 'refund', o.id, now),
      );
    }
    if (opts.sellerMustCover) {
      // The balances already moved above; only the ledger lines are written here.
      stmts.push(db.prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').bind(o.owner_id, fromSeller > 0 ? -fromSeller : 0, 'refund_out', o.id, now));
      if (affiliate && fromAffiliate > 0) stmts.push(db.prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').bind(affiliate.id, -fromAffiliate, 'refund_out', o.id, now));
    } else {
      stmts.push(
        db.prepare('UPDATE users SET points = MAX(0, points - ?) WHERE id = ?').bind(sellerGot, o.owner_id),
        db.prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').bind(o.owner_id, -sellerGot, 'refund_out', o.id, now),
      );
      if (affiliate && share > 0) {
        stmts.push(
          db.prepare('UPDATE users SET points = MAX(0, points - ?) WHERE id = ?').bind(share, affiliate.id),
          db.prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)').bind(affiliate.id, -share, 'refund_out', o.id, now),
        );
      }
    }
  }
  // Only open bookings are cancelled: the one that used this order, and (for a booking made before a booking named its order) the buyer's
  // open ones of this product. A finished session stays done, and an open booking that used another purchase of it stays open.
  stmts.push(db.prepare("UPDATE bookings SET status = 'cancelled' WHERE status IN ('requested','confirmed') AND (order_id = ? OR (order_id IS NULL AND product_id = ? AND buyer_id = ?))").bind(o.id, o.product_id, o.buyer_id));
  stmts.push(db.prepare("UPDATE dm_requests SET status = 'refunded' WHERE order_id = ?").bind(o.id));
  await db.batch(stmts);
  await logEvent(db, 'order', o.id, 'order.refunded', { by: actorId, reason });
  await track(db, actorId, 'refund_issued', { points: o.points, cents: o.cents, reason });
  await notify(db, o.buyer_id, 'refund', `Refunded: ${o.product_title}`, o.points > 0 ? `${o.points} points are back in your balance.` : o.cents > 0 && o.provider === 'razorpay' ? 'The money is on its way back to the card or account you paid with.' : 'Your test-mode order was reversed.', '/library');
  const buyer = await db.prepare('SELECT email FROM users WHERE id = ?').bind(o.buyer_id).first<{ email: string | null }>();
  await sendEmail(db, env, { userId: o.buyer_id, to: buyer?.email, subject: `Refunded: ${o.product_title}`, body: reason ? `Reason: ${reason}` : 'Your order was refunded in full.' });
  return null;
}

growth.post('/orders/:id/refund', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const o = await db.prepare(`${ORDER_SELECT} WHERE o.id = ? AND o.owner_id = ?`).bind(c.req.param('id'), user.id).first<OrderRow & { platform_fee_points: number; provider_payment_id: string | null; owner_id: string }>();
  if (!o) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<{ reason?: string }>().catch(() => ({}) as { reason?: string });
  const problem = await refundOrder(db, c.env, o, user.id, str(body.reason, 300), { sellerMustCover: true });
  // A seller who no longer holds what the sale paid them is told so (409); the team can still refund it from Admin.
  if (problem) return c.json({ error: problem }, problem.startsWith(SHORT_OF_POINTS) ? 409 : 400);
  const fresh = await db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).bind(o.id).first<OrderRow>();
  return c.json({ order: fresh ? toOrder(fresh) : null });
});

growth.get('/payouts', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // The rows page with prefix po; the totals are added up in SQL over every order, so they never depend on the page.
  // Every sum is of what the seller was settled on: the list price when a team code was used (the platform paid what it took off, and the
  // fee was charged on the list price), else the points paid, the rule refundOrder reads too.
  // An affiliate's share is a fifth of that, rounded per order like the row shows it (a fifth of a whole number never ends in .5).
  const poAsk = pageOf(c, 'po');
  const settledSql = 'CASE WHEN o.list_points > 0 THEN o.list_points ELSE o.points END';
  const share = `CASE WHEN o.affiliate_code IS NOT NULL AND o.affiliate_code != '' THEN CAST(ROUND(${settledSql} * ${AFFILIATE_SHARE}) AS INTEGER) ELSE 0 END`;
  const [rows, sums] = await Promise.all([
    db.prepare(`${ORDER_SELECT} WHERE o.owner_id = ? ORDER BY o.created_at DESC, o.id LIMIT ? OFFSET ?`).bind(user.id, poAsk.limit, poAsk.offset).all<OrderRow & { platform_fee_points: number }>(),
    db
      .prepare(
        `SELECT
          COALESCE(SUM(CASE WHEN o.status = 'refunded' THEN ${settledSql} ELSE 0 END), 0) AS refunded,
          COALESCE(SUM(CASE WHEN o.status != 'refunded' THEN ${settledSql} ELSE 0 END), 0) AS gross,
          COALESCE(SUM(CASE WHEN o.status != 'refunded' THEN COALESCE(o.platform_fee_points, 0) ELSE 0 END), 0) AS fee,
          COALESCE(SUM(CASE WHEN o.status != 'refunded' THEN ${share} ELSE 0 END), 0) AS affiliate,
          COALESCE(SUM(CASE WHEN o.status != 'refunded' THEN o.cents ELSE 0 END), 0) AS cents
         FROM orders o WHERE o.owner_id = ?`,
      )
      .bind(user.id)
      .first<{ refunded: number; gross: number; fee: number; affiliate: number; cents: number }>(),
  ]);
  const pg = paged(rows.results, poAsk);
  const gross = sums?.gross ?? 0;
  const fee = sums?.fee ?? 0;
  const affiliate = sums?.affiliate ?? 0;
  const summary: PayoutSummary & { page: Page } = { feeBps: user.fee_bps ?? SHOP_FEE_BPS, grossPoints: gross, feePoints: fee, affiliatePoints: affiliate, netPoints: gross - affiliate - fee, refundedPoints: sums?.refunded ?? 0, testCents: sums?.cents ?? 0, rows: [], page: pg.page };
  for (const r of pg.items) {
    const settled = (r.list_points ?? 0) > 0 ? (r.list_points ?? 0) : r.points;
    const aff = r.affiliate_code ? Math.round(settled * AFFILIATE_SHARE) : 0;
    const f = r.platform_fee_points ?? 0;
    summary.rows.push({ orderId: r.id, productTitle: r.product_title, buyerName: nameOf({ display_name: r.buyer_name }), points: settled, fee: f, affiliate: aff, net: settled - aff - f, status: r.status, createdAt: r.created_at });
  }
  return c.json(summary);
});

interface DmReqRow { id: string; product_id: string; product_title: string; owner_name: string; buyer_name: string; question: string; answer: string; status: DmRequest['status']; due_at: string; answered_at: string | null; created_at: string }
export const DM_SELECT = 'SELECT d.*, p.title AS product_title, ow.display_name AS owner_name, b.display_name AS buyer_name FROM dm_requests d JOIN products p ON p.id = d.product_id JOIN users ow ON ow.id = d.owner_id JOIN users b ON b.id = d.buyer_id';
export const toDmRequest = (r: DmReqRow): DmRequest => ({ id: r.id, productId: r.product_id, productTitle: r.product_title, ownerName: nameOf({ display_name: r.owner_name }), buyerName: nameOf({ display_name: r.buyer_name }), question: r.question, answer: r.answer, status: r.status, dueAt: r.due_at, answeredAt: r.answered_at, createdAt: r.created_at });

growth.get('/dm', async (c) => {
  // The questions still to answer come whole (each is paid and waits on you); the answered ones are a page at a time,
  // newest first (prefix `an`, ten by default, 2026-11-07).
  const db = c.env.DB;
  const ask = pageOf(c, 'an', TEN_A_PAGE);
  const [open, done] = await Promise.all([
    db.prepare(`${DM_SELECT} WHERE d.owner_id = ? AND d.status = 'open' ORDER BY d.due_at, d.id`).bind(c.get('user').id).all<DmReqRow>(),
    db.prepare(`${DM_SELECT} WHERE d.owner_id = ? AND d.status != 'open' ORDER BY COALESCE(d.answered_at, d.due_at) DESC, d.id LIMIT ? OFFSET ?`).bind(c.get('user').id, ask.limit, ask.offset).all<DmReqRow>(),
  ]);
  const pg = paged(done.results, ask);
  return c.json({ requests: [...open.results, ...pg.items].map(toDmRequest), answeredPage: pg.page });
});

growth.post('/dm/:id/answer', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const r = await db.prepare(`${DM_SELECT} WHERE d.id = ? AND d.owner_id = ?`).bind(c.req.param('id'), user.id).first<DmReqRow & { buyer_id: string }>();
  if (!r) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<{ answer?: string }>().catch(() => ({}) as { answer?: string });
  const answer = str(body.answer, 4000);
  if (!answer) return c.json({ error: 'write the answer' }, 400);
  // Only a question still waiting (2026-11-14, the route gap All tables found): an answered one keeps the answer the buyer was told, and a
  // refunded one is closed. Guarded in the write, so two taps or two tabs answer and tell the buyer once.
  const res = await db.prepare("UPDATE dm_requests SET answer = ?, status = 'answered', answered_at = ? WHERE id = ? AND status = 'open'").bind(answer, nowIso(), r.id).run();
  if (!res.meta.changes) return c.json({ error: 'This question was already answered or refunded, so it stays as it is.' }, 409);
  await notify(db, r.buyer_id, 'dm', `${nameOf(user)} answered your question`, answer.slice(0, 160), '/library#dm-heading');
  return c.json({ ok: true });
});
