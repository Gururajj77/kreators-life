import { Hono } from 'hono';
import { AFFILIATE_SHARE, INVITE_NOT_FOUND, PRODUCT_KINDS, statusesFor, type Availability, type AvailabilityOverride, type Booking, type Coupon, type Lead, type Lesson, type Order, type Product, type ProductInvite, type ProductKind, type ProductStatus, type StudioAnalytics, type Testimonial, parseFaq } from '@kreators/shared';
import { formatCount, isUnlockBadgeKey, money, PRODUCT_MONEY_MAX } from '@kreators/shared';
import { PRODUCT_POINTS_MAX } from '@kreators/shared/dataTables';
import type { AppEnv, UserRow } from '../env';
import { audit, badLink, blockedByName, csvCell, DELETED_NAME, GONE_NOW, LINK_PROBLEM, nameOf, newId, noteStmt, notify, nowIso, objectBody, parseList, pageOf, paged, TEN_A_PAGE, personBy, httpUrl, str } from '../db';
import { logEvent, sendEmail, track } from '../ops';
import { parseQuiz } from './buyer';
import { cleanQuiz } from '../quiz';

export const studio = new Hono<AppEnv>();

export interface ProductRow {
  id: string;
  owner_id: string;
  owner_name: string;
  owner_handle: string | null;
  kind: ProductKind;
  title: string;
  description: string;
  price_points: number;
  price_cents: number;
  currency: string;
  url: string | null;
  starts_at: string | null;
  duration_min: number | null;
  capacity: number | null;
  meeting_url: string | null;
  status: ProductStatus;
  cover: string;
  sort_order: number;
  created_at: string;
  sold: number;
  rating: number | null;
  pwyw: number;
  intake_json: string;
  replay_url: string | null;
  replay_points: number;
  bundle_json: string;
  locked_body: string;
  faq_json?: string;
  response_days: number | null;
  lead_magnet: number;
  min_points: number;
  min_xp: number;
  badge: string;
  certificate: number;
  buffer_min: number;
  notice_hours: number;
  max_days_ahead: number;
  period_months: number | null;
}

export const PRODUCT_SELECT = `SELECT p.*, u.display_name AS owner_name, u.handle AS owner_handle,
  (SELECT COUNT(*) FROM orders o WHERE o.product_id = p.id AND o.status IN ('paid','test')) AS sold,
  (SELECT AVG(rating) FROM testimonials t WHERE t.product_id = p.id AND t.approved = 1) AS rating
  FROM products p JOIN users u ON u.id = p.owner_id`;

/** The locked body, the replay link, the download link and the joining link only leave the server for people entitled to them (a buyer,
 * the owner). A `link` product's address is its public button, so it is always sent. */
export const toProduct = (r: ProductRow, reveal = false): Product => ({
  pwyw: r.pwyw === 1,
  intake: parseList(r.intake_json),
  faq: parseFaq(r.faq_json),
  replayUrl: reveal ? r.replay_url : null,
  replayPoints: r.replay_points,
  bundleIds: parseList(r.bundle_json),
  lockedBody: reveal ? r.locked_body : '',
  responseDays: r.response_days,
  leadMagnet: r.lead_magnet === 1,
  minPoints: r.min_points,
  minXp: r.min_xp,
  badge: r.badge,
  certificate: r.certificate === 1,
  bufferMin: r.buffer_min ?? 0,
  noticeHours: r.notice_hours ?? 2,
  maxDaysAhead: r.max_days_ahead ?? 30,
  periodMonths: r.period_months ?? null,
  id: r.id,
  ownerId: r.owner_id,
  ownerName: nameOf({ display_name: r.owner_name }),
  ownerHandle: r.owner_handle,
  kind: r.kind,
  title: r.title,
  description: r.description,
  pricePoints: r.price_points,
  priceCents: r.price_cents,
  currency: r.currency,
  url: reveal || r.kind === 'link' ? r.url : null,
  startsAt: r.starts_at,
  durationMin: r.duration_min,
  capacity: r.capacity,
  meetingUrl: reveal ? r.meeting_url : null,
  status: r.status,
  cover: r.cover,
  sortOrder: r.sort_order,
  createdAt: r.created_at,
  sold: r.sold,
  rating: r.rating === null ? null : Math.round(r.rating * 10) / 10,
});

export interface LessonRow {
  id: string;
  product_id: string;
  title: string;
  body: string;
  video_url: string | null;
  sort_order: number;
  drip_days: number;
  quiz_json: string;
  pass_score: number;
}
export const toLesson = (r: LessonRow, reveal = true): Lesson => ({ id: r.id, productId: r.product_id, title: r.title, body: r.body, videoUrl: r.video_url, sortOrder: r.sort_order, dripDays: r.drip_days, quiz: reveal ? parseQuiz(r.quiz_json) : parseQuiz(r.quiz_json).map((q) => ({ ...q, answer: -1 })), passScore: r.pass_score });

export interface OrderRow {
  id: string;
  owner_id: string;
  buyer_id: string;
  buyer_name: string;
  product_id: string;
  product_title: string;
  product_kind: ProductKind;
  points: number;
  cents: number;
  currency: string;
  status: Order['status'];
  coupon_code: string | null;
  affiliate_code: string | null;
  provider: string;
  provider_order_id: string | null;
  paid_at: string | null;
  expires_at: string | null;
  source_link_id: string | null;
  source_label: string | null;
  click_id: string | null;
  platform_fee_points: number;
  intake_json: string;
  variant: string;
  refunded_at: string | null;
  created_at: string;
  /** The price before a discount code (0 on an order made without one), and what the code took off. The platform pays that difference. */
  list_cents?: number;
  list_points?: number;
  discount_cents?: number;
  discount_points?: number;
}
export const ORDER_SELECT = `SELECT o.*, b.display_name AS buyer_name, p.title AS product_title, p.kind AS product_kind, COALESCE(NULLIF(l.label, ''), l.code) AS source_label FROM orders o JOIN users b ON b.id = o.buyer_id JOIN products p ON p.id = o.product_id LEFT JOIN tracked_links l ON l.id = o.source_link_id`;
export const toOrder = (r: OrderRow): Order => ({
  id: r.id, buyerId: r.buyer_id, buyerName: nameOf({ display_name: r.buyer_name }), productId: r.product_id, productTitle: r.product_title, productKind: r.product_kind, points: r.points, cents: r.cents, currency: r.currency, status: r.status, couponCode: r.coupon_code, affiliateCode: r.affiliate_code,
  provider: r.provider ?? 'points', providerOrderId: r.provider_order_id ?? null, paidAt: r.paid_at ?? null, expiresAt: r.expires_at ?? null,
  sourceLinkId: r.source_link_id, sourceLabel: r.source_label, clickId: r.click_id, platformFeePoints: r.platform_fee_points ?? 0, intake: parseList(r.intake_json), variant: r.variant ?? '', refundedAt: r.refunded_at, createdAt: r.created_at,
  discountCents: r.discount_cents ?? 0, discountPoints: r.discount_points ?? 0,
});

export interface BookingRow {
  id: string;
  product_id: string;
  product_title: string;
  owner_id: string;
  owner_name: string;
  buyer_id: string;
  buyer_name: string;
  starts_at: string;
  ends_at: string;
  status: Booking['status'];
  meeting_url: string | null;
  note: string;
  intake_json: string;
  created_at: string;
}
export const BOOKING_SELECT = `SELECT k.*, p.title AS product_title, ow.display_name AS owner_name, b.display_name AS buyer_name FROM bookings k JOIN products p ON p.id = k.product_id JOIN users ow ON ow.id = k.owner_id JOIN users b ON b.id = k.buyer_id`;
export const toBooking = (r: BookingRow): Booking => ({ id: r.id, productId: r.product_id, productTitle: r.product_title, ownerId: r.owner_id, ownerName: nameOf({ display_name: r.owner_name }), buyerId: r.buyer_id, buyerName: nameOf({ display_name: r.buyer_name }), startsAt: r.starts_at, endsAt: r.ends_at, status: r.status, meetingUrl: r.meeting_url, note: r.note, intake: parseList(r.intake_json), createdAt: r.created_at });

interface TestimonialRow {
  id: string;
  product_id: string;
  product_title: string;
  author_name: string;
  rating: number;
  body: string;
  approved: number;
  created_at: string;
}
export const TESTIMONIAL_SELECT = `SELECT t.*, p.title AS product_title, a.display_name AS author_name FROM testimonials t JOIN products p ON p.id = t.product_id JOIN users a ON a.id = t.author_id`;
export const toTestimonial = (r: TestimonialRow): Testimonial => ({ id: r.id, productId: r.product_id, productTitle: r.product_title, authorName: nameOf({ display_name: r.author_name }), rating: r.rating, body: r.body, approved: r.approved === 1, createdAt: r.created_at });

const int = (v: unknown, fallback: number | null, lo = 0, hi = 1_000_000): number | null => {
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : fallback;
};

/**
 * A money price past PRODUCT_MONEY_MAX (₹10,00,000) is refused in words. Studio had capped a price at ₹10,000 by holding it there quietly;
 * the founder raised it (2026-11-14: "remove the cap", then "stop under 10lacs"), and a price is never saved as a number it was not.
 */
const tooDear = (v: unknown): boolean => v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) > PRODUCT_MONEY_MAX;
const TOO_DEAR = `That price is too high. The most is ${formatCount(PRODUCT_MONEY_MAX / 100)}.`;
/**
 * A points price past PRODUCT_POINTS_MAX (1,000,000) is refused in words too (2026-12-01, round 12, to-do inline-474): `int()` held it there
 * quietly, saving a larger price as 1,000,000 points. All tables refuses it the same way (dataTables.ts).
 */
const tooManyPoints = (v: unknown): boolean => v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) > PRODUCT_POINTS_MAX;
const TOO_MANY_POINTS = `That points price is too high. The most is ${formatCount(PRODUCT_POINTS_MAX)} points.`;

const list = (v: unknown, max: number, len: number): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, len)).filter(Boolean).slice(0, max) : []);

/** Only your own products can go in a bundle, and never a private course: a bundle is sold to anyone, and a private course is invite only. */
async function ownedIds(db: D1Database, ownerId: string, v: unknown): Promise<string[]> {
  const ids = list(v, 12, 64);
  if (ids.length === 0) return [];
  const rows = await db.prepare(`SELECT id FROM products WHERE owner_id = ? AND kind != 'bundle' AND status != 'private' AND id IN (${ids.map(() => '?').join(',')})`).bind(ownerId, ...ids).all<{ id: string }>();
  return rows.results.map((r) => r.id);
}

async function ownProduct(db: D1Database, ownerId: string, id: string): Promise<ProductRow | null> {
  return db.prepare(`${PRODUCT_SELECT} WHERE p.id = ? AND p.owner_id = ?`).bind(id, ownerId).first<ProductRow>();
}

/** A super admin (role admin) sees and changes every product of every creator in every state; nobody else is let past an owner check. */
export const isSuperAdmin = (user: Pick<UserRow, 'role'> | null | undefined): boolean => user?.role === 'admin';

/**
 * Who may change a product and its invites, the one rule with two callers (2026-11-10, the founder's "fix all these properly"): its owner
 * or an admin in Studio, and Connect people asks the same before anyone on staff invites to a private course or takes an invite back, so
 * Cohorts reaches only the private courses that staff member owns. Null is the admin key.
 */
export const mayEditProduct = (user: Pick<UserRow, 'id' | 'role'> | null, row: Pick<ProductRow, 'owner_id'>): boolean => user === null || isSuperAdmin(user) || user.id === row.owner_id;
/** The words for anyone else who tries to invite, the same from the course's own route and from Connect people. */
export const COURSE_INVITER_ONLY = 'Only the course’s owner, or an admin, invites people.';

/** A product this person may open and change in Studio: their own, or any product for an admin (mayEditProduct). */
async function editableProduct(db: D1Database, user: UserRow, id: string): Promise<ProductRow | null> {
  const row = await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).bind(id).first<ProductRow>();
  return row && mayEditProduct(user, row) ? row : null;
}

/** A course whose invites this person may change: 404 for one they cannot see, 403 in the one rule's words for one they can see but not change. */
async function courseToInviteTo(db: D1Database, user: UserRow, id: string): Promise<{ row: ProductRow } | { code: 403 | 404; error: string }> {
  const row = await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).bind(id).first<ProductRow>();
  if (!row || !(await canSeeProduct(db, user, row))) return { code: 404, error: 'not found' };
  if (!mayEditProduct(user, row)) return { code: 403, error: COURSE_INVITER_ONLY };
  return { row };
}

/**
 * Who may see a product's page and buy it, the one rule (the public page, checkout and the price check all ask it): a live product
 * is for anyone; any other state only for its owner and an admin, and a private course also for the people invited to it. Anyone
 * else gets the same 404 as a product that does not exist.
 */
export async function canSeeProduct(db: D1Database, viewer: UserRow | null, row: Pick<ProductRow, 'id' | 'owner_id' | 'status' | 'kind'>): Promise<boolean> {
  if (row.status === 'live') return true;
  if (!viewer) return false;
  if (viewer.id === row.owner_id || isSuperAdmin(viewer)) return true;
  if (row.status !== 'private' || row.kind !== 'course') return false;
  return Boolean(await db.prepare('SELECT 1 FROM product_invites WHERE product_id = ? AND user_id = ?').bind(row.id, viewer.id).first());
}

// ---- overview
studio.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const days: string[] = [];
  for (let i = 13; i >= 0; i -= 1) days.push(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10));
  const [products, orders, counts, byProduct, orderDays] = await Promise.all([
    db.prepare(`${PRODUCT_SELECT} WHERE p.owner_id = ? ORDER BY p.sort_order ASC, p.created_at DESC`).bind(user.id).all<ProductRow>(),
    db.prepare(`${ORDER_SELECT} WHERE o.owner_id = ? ORDER BY o.created_at DESC LIMIT 20`).bind(user.id).all<OrderRow>(),
    db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM page_events WHERE owner_id = ?1 AND kind = 'view') AS views,
          (SELECT COUNT(*) FROM page_events WHERE owner_id = ?1 AND kind = 'click') AS clicks,
          (SELECT COUNT(*) FROM follows WHERE owner_id = ?1) AS followers,
          (SELECT COUNT(*) FROM leads WHERE owner_id = ?1) AS leads,
          (SELECT COUNT(*) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test')) AS orders,
          (SELECT COALESCE(SUM(points),0) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test')) AS points,
          (SELECT COALESCE(SUM(cents),0) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test')) AS cents,
          (SELECT COALESCE(SUM(amount),0) FROM points_ledger WHERE user_id = ?1 AND reason = 'affiliate') AS affiliate,
          (SELECT COUNT(*) FROM orders WHERE owner_id = ?1 AND status IN ('paid','test') AND source_link_id IS NOT NULL) AS attributed`,
      )
      .bind(user.id)
      .first<{ views: number; clicks: number; followers: number; leads: number; orders: number; points: number; cents: number; affiliate: number; attributed: number }>(),
    db
      .prepare(`SELECT p.id, p.title, COUNT(o.id) AS orders, COALESCE(SUM(o.points),0) AS points FROM products p LEFT JOIN orders o ON o.product_id = p.id AND o.status IN ('paid','test') WHERE p.owner_id = ? GROUP BY p.id ORDER BY orders DESC LIMIT 10`)
      .bind(user.id)
      .all<{ id: string; title: string; orders: number; points: number }>(),
    db.prepare("SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS n FROM orders WHERE owner_id = ? AND status IN ('paid','test') AND created_at >= ? GROUP BY d").bind(user.id, `${days[0]}T00:00:00`).all<{ d: string; n: number }>(),
  ]);
  const ordersByDay = new Map(orderDays.results.map((r) => [r.d, r.n]));
  const analytics: StudioAnalytics = {
    views: counts?.views ?? 0,
    clicks: counts?.clicks ?? 0,
    followers: counts?.followers ?? 0,
    leads: counts?.leads ?? 0,
    orders: counts?.orders ?? 0,
    pointsEarned: counts?.points ?? 0,
    centsEarned: counts?.cents ?? 0,
    affiliatePoints: counts?.affiliate ?? 0,
    attributed: counts?.attributed ?? 0,
    direct: (counts?.orders ?? 0) - (counts?.attributed ?? 0),
    byProduct: byProduct.results.map((r) => ({ productId: r.id, title: r.title, orders: r.orders, points: r.points })),
    days: days.map((d) => ({ date: d, orders: ordersByDay.get(d) ?? 0 })),
  };
  return c.json({ products: products.results.map((r) => toProduct(r)), orders: orders.results.map(toOrder), analytics, handle: user.handle, referralCode: user.referral_code });
});

// ---- products
studio.post('/products', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const kind = typeof body.kind === 'string' && (PRODUCT_KINDS as readonly string[]).includes(body.kind) ? (body.kind as ProductKind) : 'digital';
  const title = str(body.title, 120);
  if (!title) return c.json({ error: 'title required' }, 400);
  if (badLink(body.url)) return c.json({ error: LINK_PROBLEM }, 400);
  // The joining and recording links are refused out loud like the download link, never quietly saved as nothing.
  if (badLink(body.meetingUrl)) return c.json({ error: `the joining link must be ${LINK_PROBLEM}` }, 400);
  if (badLink(body.replayUrl)) return c.json({ error: `the recording link must be ${LINK_PROBLEM}` }, 400);
  if (tooDear(body.priceCents)) return c.json({ error: TOO_DEAR }, 400);
  if (tooManyPoints(body.pricePoints)) return c.json({ error: TOO_MANY_POINTS }, 400);
  const id = newId();
  const now = nowIso();
  await db
    .prepare(
      `INSERT INTO products (id, owner_id, kind, title, description, price_points, price_cents, currency, url, starts_at, duration_min, capacity, meeting_url, status, cover, sort_order, created_at, updated_at, pwyw, intake_json, replay_url, replay_points, bundle_json, locked_body, response_days, lead_magnet, certificate, buffer_min, notice_hours, max_days_ahead, period_months, min_points, badge)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id, user.id, kind, title, str(body.description, 2000), int(body.pricePoints, 0, 0, PRODUCT_POINTS_MAX) ?? 0, int(body.priceCents, 0, 0, PRODUCT_MONEY_MAX) ?? 0, str(body.currency, 3, 'INR').toUpperCase() || 'INR',
      httpUrl(body.url, 500) || null, str(body.startsAt, 40) || null, int(body.durationMin, kind === 'session' ? 30 : null, 5, 600), int(body.capacity, null, 1),
      httpUrl(body.meetingUrl, 500) || null, body.status === 'live' ? 'live' : 'draft', str(body.cover, 8, ''), 0, now, now,
      body.pwyw === true ? 1 : 0, JSON.stringify(list(body.intake, 8, 200)), httpUrl(body.replayUrl, 500) || null, int(body.replayPoints, 0) ?? 0, JSON.stringify(await ownedIds(db, user.id, body.bundleIds)), str(body.lockedBody, 20000), int(body.responseDays, kind === 'dm' ? 3 : null, 1, 30), body.leadMagnet === true ? 1 : 0, body.certificate === true ? 1 : 0,
      int(body.bufferMin, 0, 0, 120) ?? 0, int(body.noticeHours, 2, 0, 720) ?? 2, int(body.maxDaysAhead, 30, 1, 365) ?? 30, kind === 'membership' ? int(body.periodMonths, null, 1, 36) : null,
      int(body.minPoints, 0, 0) ?? 0, isUnlockBadgeKey(str(body.badge, 40)) ? str(body.badge, 40) : '',
    )
    .run();
  if (int(body.minXp, 0, 0)) await db.prepare('UPDATE products SET min_xp = ? WHERE id = ?').bind(int(body.minXp, 0, 0), id).run();
  if (parseFaq(body.faq).length > 0) await db.prepare('UPDATE products SET faq_json = ? WHERE id = ?').bind(JSON.stringify(parseFaq(body.faq)), id).run();
  await track(db, user.id, 'product_created', { kind, pricePoints: int(body.pricePoints, 0) ?? 0 });
  const row = await ownProduct(db, user.id, id);
  // The owner's own answer, so it carries every link they just saved.
  return c.json({ product: row ? toProduct(row, true) : null }, 201);
});

studio.get('/products/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await editableProduct(db, user, c.req.param('id'));
  if (!row) return c.json({ error: 'not found' }, 404);
  const orderAsk = pageOf(c, 'o');
  const bookingAsk = pageOf(c, 'b');
  const [lessons, orders, bookings, testimonials] = await Promise.all([
    db.prepare('SELECT * FROM lessons WHERE product_id = ? ORDER BY sort_order ASC, created_at ASC').bind(row.id).all<LessonRow>(),
    db.prepare(`${ORDER_SELECT} WHERE o.product_id = ? ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).bind(row.id, orderAsk.limit, orderAsk.offset).all<OrderRow>(),
    db.prepare(`${BOOKING_SELECT} WHERE k.product_id = ? ORDER BY k.starts_at DESC LIMIT ? OFFSET ?`).bind(row.id, bookingAsk.limit, bookingAsk.offset).all<BookingRow>(),
    db.prepare(`${TESTIMONIAL_SELECT} WHERE t.product_id = ? ORDER BY t.created_at DESC`).bind(row.id).all<TestimonialRow>(),
  ]);
  const opg = paged(orders.results, orderAsk);
  const bpg = paged(bookings.results, bookingAsk);
  return c.json({ product: toProduct(row, true), lessons: lessons.results.map((l) => toLesson(l)), orderPage: opg.page, orders: opg.items.map(toOrder), bookingPage: bpg.page, bookings: bpg.items.map(toBooking), testimonials: testimonials.results.map(toTestimonial) });
});

studio.patch('/products/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await editableProduct(db, user, c.req.param('id'));
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  if (badLink(body.url)) return c.json({ error: LINK_PROBLEM }, 400);
  // The joining and recording links are refused out loud like the download link, never quietly saved as nothing.
  if (badLink(body.meetingUrl)) return c.json({ error: `the joining link must be ${LINK_PROBLEM}` }, 400);
  if (badLink(body.replayUrl)) return c.json({ error: `the recording link must be ${LINK_PROBLEM}` }, 400);
  if (tooDear(body.priceCents)) return c.json({ error: TOO_DEAR }, 400);
  if (tooManyPoints(body.pricePoints)) return c.json({ error: TOO_MANY_POINTS }, 400);
  // Private is for courses only; every other kind is Draft, Live or Archived.
  if ('status' in body && body.status !== prev.status && !(statusesFor(prev.kind) as readonly unknown[]).includes(body.status)) {
    return c.json({ error: body.status === 'private' ? 'Only a course can be private.' : 'That is not a state this product can be in.' }, 400);
  }
  const status: ProductStatus = (statusesFor(prev.kind) as readonly unknown[]).includes(body.status) ? (body.status as ProductStatus) : prev.status;
  // A bundle is sold to anyone, so a course inside one cannot turn private: the bundle would hand it out.
  if (status === 'private' && prev.status !== 'private') {
    const inBundle = await db.prepare("SELECT title FROM products WHERE owner_id = ? AND kind = 'bundle' AND bundle_json LIKE ? LIMIT 1").bind(prev.owner_id, `%"${prev.id}"%`).first<{ title: string }>();
    if (inBundle) return c.json({ error: `This course is in the bundle "${inBundle.title}". Take it out of the bundle first.` }, 409);
  }
  await db
    .prepare(
      `UPDATE products SET title = ?, description = ?, price_points = ?, price_cents = ?, currency = ?, url = ?, starts_at = ?, duration_min = ?, capacity = ?, meeting_url = ?, status = ?, cover = ?, sort_order = ?, updated_at = ?,
         pwyw = ?, intake_json = ?, replay_url = ?, replay_points = ?, bundle_json = ?, locked_body = ?, response_days = ?, lead_magnet = ?, certificate = ?, buffer_min = ?, notice_hours = ?, max_days_ahead = ?, period_months = ?, min_points = ?, badge = ? WHERE id = ?`,
    )
    .bind(
      str(body.title, 120, prev.title) || prev.title, str(body.description, 2000, prev.description), int(body.pricePoints, prev.price_points, 0, PRODUCT_POINTS_MAX) ?? prev.price_points, int(body.priceCents, prev.price_cents, 0, PRODUCT_MONEY_MAX) ?? prev.price_cents,
      str(body.currency, 3, prev.currency).toUpperCase() || prev.currency, 'url' in body ? httpUrl(body.url, 500) || null : prev.url, 'startsAt' in body ? str(body.startsAt, 40) || null : prev.starts_at,
      'durationMin' in body ? int(body.durationMin, prev.duration_min, 5, 600) : prev.duration_min, 'capacity' in body ? int(body.capacity, prev.capacity, 1) : prev.capacity,
      'meetingUrl' in body ? httpUrl(body.meetingUrl, 500) || null : prev.meeting_url, status, str(body.cover, 8, prev.cover) || prev.cover, int(body.sortOrder, prev.sort_order) ?? prev.sort_order, nowIso(),
      typeof body.pwyw === 'boolean' ? (body.pwyw ? 1 : 0) : prev.pwyw, 'intake' in body ? JSON.stringify(list(body.intake, 8, 200)) : prev.intake_json, 'replayUrl' in body ? httpUrl(body.replayUrl, 500) || null : prev.replay_url, int(body.replayPoints, prev.replay_points) ?? prev.replay_points,
      'bundleIds' in body ? JSON.stringify(await ownedIds(db, prev.owner_id, body.bundleIds)) : prev.bundle_json, 'lockedBody' in body ? str(body.lockedBody, 20000) : prev.locked_body, 'responseDays' in body ? int(body.responseDays, prev.response_days, 1, 30) : prev.response_days,
      typeof body.leadMagnet === 'boolean' ? (body.leadMagnet ? 1 : 0) : prev.lead_magnet, typeof body.certificate === 'boolean' ? (body.certificate ? 1 : 0) : prev.certificate,
      int(body.bufferMin, prev.buffer_min, 0, 120) ?? prev.buffer_min, int(body.noticeHours, prev.notice_hours, 0, 720) ?? prev.notice_hours, int(body.maxDaysAhead, prev.max_days_ahead, 1, 365) ?? prev.max_days_ahead, 'periodMonths' in body ? int(body.periodMonths, prev.period_months, 1, 36) : prev.period_months,
      'minPoints' in body ? (int(body.minPoints, prev.min_points, 0) ?? prev.min_points) : prev.min_points, 'badge' in body ? (isUnlockBadgeKey(str(body.badge, 40)) ? str(body.badge, 40) : '') : prev.badge, prev.id,
    )
    .run();
  if ('minXp' in body) await db.prepare('UPDATE products SET min_xp = ? WHERE id = ?').bind(int(body.minXp, 0, 0) ?? 0, prev.id).run();
  if ('faq' in body) await db.prepare('UPDATE products SET faq_json = ? WHERE id = ?').bind(JSON.stringify(parseFaq(body.faq)), prev.id).run();
  // An admin changing someone else's product leaves a line in the audit log.
  if (prev.owner_id !== user.id) await audit(db, user.id, 'product.update', 'product', prev.id, { status: prev.status }, { status });
  const row = await editableProduct(db, user, prev.id);
  return c.json({ product: row ? toProduct(row, true) : null });
});

studio.delete('/products/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await editableProduct(db, user, c.req.param('id'));
  if (!row) return c.json({ error: 'not found' }, 404);
  // Deleting for good is the last step and only from Archived (the founder, 2026-11-06): archive it first, then delete it.
  if (row.status !== 'archived') return c.json({ error: 'Archive it first. Only an archived product can be deleted for good.' }, 409);
  // A product that has been sold is kept: deleting it would take the paid orders and the buyers' access with it.
  const sold = await db.prepare('SELECT 1 FROM orders WHERE product_id = ? LIMIT 1').bind(row.id).first();
  if (sold) return c.json({ error: 'People have bought this, so it stays archived to keep their orders and access.' }, 409);
  const res = await db.prepare("DELETE FROM products WHERE id = ? AND status = 'archived'").bind(row.id).run();
  if (res.meta.changes === 0) return c.json({ error: 'not found' }, 404);
  if (row.owner_id !== user.id) await audit(db, user.id, 'product.delete', 'product', row.id, { title: row.title, owner: row.owner_id }, '');
  return c.json({ ok: true });
});

// ---- invites to a private course: the owner or an admin adds people by email, @username or friend code; each is told in the inbox.
interface InviteRow { user_id: string; display_name: string; handle: string | null; created_at: string }
const toInvite = (r: InviteRow): ProductInvite => ({ userId: r.user_id, name: nameOf(r), handle: r.handle, createdAt: r.created_at });
const INVITE_SELECT = 'SELECT i.user_id, u.display_name, u.handle, i.created_at FROM product_invites i JOIN users u ON u.id = i.user_id';

studio.get('/products/:id/invites', async (c) => {
  const db = c.env.DB;
  const row = await editableProduct(db, c.get('user'), c.req.param('id'));
  if (!row) return c.json({ error: 'not found' }, 404);
  const ask = pageOf(c, 'i');
  const rows = await db.prepare(`${INVITE_SELECT} WHERE i.product_id = ? AND u.display_name != ? ORDER BY i.created_at DESC LIMIT ? OFFSET ?`).bind(row.id, DELETED_NAME, ask.limit, ask.offset).all<InviteRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, invites: pg.items.map(toInvite) });
});

studio.post('/products/:id/invites', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const found = await courseToInviteTo(db, user, c.req.param('id'));
  if (!('row' in found)) return c.json({ error: found.error }, found.code);
  const row = found.row;
  if (row.kind !== 'course') return c.json({ error: 'Only a course can be private.' }, 400);
  if (row.status !== 'private') return c.json({ error: 'Make the course private first, then invite people.' }, 409);
  const body = await c.req.json<{ who?: unknown }>().catch(() => ({}) as { who?: unknown });
  const who = str(body.who, 120);
  if (!who) return c.json({ error: 'Type an email, @username or friend code.' }, 400);
  const target = await personBy(db, who);
  // A block either way reads like nobody, so an invite never tells someone they were blocked.
  const blocked = target
    ? await db.prepare(`SELECT 1 AS x WHERE ${blockedByName('?1', '?2')} OR ${blockedByName('?3', '?2')}`).bind(user.id, target.id, row.owner_id).first()
    : null;
  if (!target || target.display_name === DELETED_NAME || blocked) return c.json({ error: INVITE_NOT_FOUND }, 404);
  if (target.id === row.owner_id) return c.json({ error: 'That is the course owner. They can always open it.' }, 400);
  const r = await inviteToCourse(db, row, target, user.id);
  return c.json({ invite: r.invite, already: !r.added }, r.added ? 201 : 200);
});

/**
 * The one invite to a private course, with two callers: its owner or an admin above, and the team's Connect people in Admin
 * (routes/adminConnect.ts). The caller checked the course is private, the person, a block and the owner. The note names the price, so a
 * course that costs points or money is never bought for anyone: they see it and decide.
 */
export async function inviteToCourse(db: D1Database, row: ProductRow, target: UserRow, actorId: string | null): Promise<{ added: boolean; invite: ProductInvite | null }> {
  const res = await db.prepare('INSERT OR IGNORE INTO product_invites (product_id, user_id, invited_by, created_at) VALUES (?, ?, ?, ?)').bind(row.id, target.id, actorId, nowIso()).run();
  const price = [row.price_points > 0 ? `${formatCount(row.price_points)} points` : '', row.price_cents > 0 ? money(row.price_cents, row.currency) : ''].filter(Boolean).join(' or ');
  if (res.meta.changes > 0) await notify(db, target.id, 'invite', `You are invited to ${row.title}`, `${nameOf({ display_name: row.owner_name })} invited you to a private course.${price ? ` It costs ${price}, paid only if you buy it.` : ''}`, `/p/${row.id}`);
  if (row.owner_id !== actorId) await audit(db, actorId, 'product.invite', 'product', row.id, '', { userId: target.id });
  const out = await db.prepare(`${INVITE_SELECT} WHERE i.product_id = ? AND i.user_id = ?`).bind(row.id, target.id).first<InviteRow>();
  return { added: res.meta.changes > 0, invite: out ? toInvite(out) : null };
}

/** Take a course invite back, the one way: the owner or an admin below, and the team's Withdraw in Connect people. */
export async function uninviteFromCourse(db: D1Database, row: Pick<ProductRow, 'id' | 'owner_id'>, userId: string, actorId: string | null): Promise<boolean> {
  const res = await db.prepare('DELETE FROM product_invites WHERE product_id = ? AND user_id = ?').bind(row.id, userId).run();
  if (res.meta.changes === 0) return false;
  if (row.owner_id !== actorId) await audit(db, actorId, 'product.uninvite', 'product', row.id, { userId }, '');
  return true;
}

studio.delete('/products/:id/invites/:userId', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const found = await courseToInviteTo(db, user, c.req.param('id'));
  if (!('row' in found)) return c.json({ error: found.error }, found.code);
  const row = found.row;
  if (!(await uninviteFromCourse(db, row, c.req.param('userId'), user.id))) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

// ---- lessons
studio.post('/products/:id/lessons', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const product = await ownProduct(db, user.id, c.req.param('id'));
  if (!product) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const title = str(body.title, 140);
  if (!title) return c.json({ error: 'title required' }, 400);
  if (badLink(body.videoUrl)) return c.json({ error: `the video link must be ${LINK_PROBLEM}` }, 400);
  const next = await db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM lessons WHERE product_id = ?').bind(product.id).first<{ n: number }>();
  const id = newId();
  await db.prepare('INSERT INTO lessons (id, product_id, title, body, video_url, sort_order, drip_days, created_at, quiz_json, pass_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, product.id, title, str(body.body, 20000), httpUrl(body.videoUrl, 500) || null, next?.n ?? 0, int(body.dripDays, 0, 0, 365) ?? 0, nowIso(), JSON.stringify(cleanQuiz(body.quiz)), int(body.passScore, 0, 0, 100) ?? 0)
    .run();
  const row = await db.prepare('SELECT * FROM lessons WHERE id = ?').bind(id).first<LessonRow>();
  return c.json({ lesson: row ? toLesson(row) : null }, 201);
});

studio.patch('/lessons/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await db.prepare('SELECT l.* FROM lessons l JOIN products p ON p.id = l.product_id WHERE l.id = ? AND p.owner_id = ?').bind(c.req.param('id'), user.id).first<LessonRow>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  if (badLink(body.videoUrl)) return c.json({ error: `the video link must be ${LINK_PROBLEM}` }, 400);
  await db.prepare('UPDATE lessons SET title = ?, body = ?, video_url = ?, sort_order = ?, drip_days = ?, quiz_json = ?, pass_score = ? WHERE id = ?')
    .bind(str(body.title, 140, prev.title) || prev.title, str(body.body, 20000, prev.body), 'videoUrl' in body ? httpUrl(body.videoUrl, 500) || null : prev.video_url, int(body.sortOrder, prev.sort_order) ?? prev.sort_order, int(body.dripDays, prev.drip_days, 0, 365) ?? prev.drip_days, 'quiz' in body ? JSON.stringify(cleanQuiz(body.quiz)) : prev.quiz_json, int(body.passScore, prev.pass_score, 0, 100) ?? prev.pass_score, prev.id)
    .run();
  const row = await db.prepare('SELECT * FROM lessons WHERE id = ?').bind(prev.id).first<LessonRow>();
  return c.json({ lesson: row ? toLesson(row) : null });
});

studio.delete('/lessons/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM lessons WHERE id = ? AND product_id IN (SELECT id FROM products WHERE owner_id = ?)').bind(c.req.param('id'), c.get('user').id).run();
  if (res.meta.changes === 0) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

// ---- coupons
interface CouponRow { id: string; code: string; percent_off: number; product_id: string | null; max_uses: number | null; uses: number; expires_at: string | null }
const toCoupon = (r: CouponRow): Coupon => ({ id: r.id, code: r.code, percentOff: r.percent_off, productId: r.product_id, maxUses: r.max_uses, uses: r.uses, expiresAt: r.expires_at });

studio.get('/coupons', async (c) => {
  // A product's editor asks for its own coupons and the ones for every product (`?product=`), a page at a time (prefix `cp`, ten by default, 2026-11-07).
  // With no product it is every coupon, paged the same way.
  const ask = pageOf(c, 'cp', TEN_A_PAGE);
  const product = c.req.query('product');
  const rows = product
    ? await c.env.DB.prepare('SELECT * FROM coupons WHERE owner_id = ? AND (product_id = ? OR product_id IS NULL) ORDER BY created_at DESC, id LIMIT ? OFFSET ?').bind(c.get('user').id, product, ask.limit, ask.offset).all<CouponRow>()
    : await c.env.DB.prepare('SELECT * FROM coupons WHERE owner_id = ? ORDER BY created_at DESC, id LIMIT ? OFFSET ?').bind(c.get('user').id, ask.limit, ask.offset).all<CouponRow>();
  const pg = paged(rows.results, ask);
  return c.json({ coupons: pg.items.map(toCoupon), page: pg.page });
});

studio.post('/coupons', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const code = str(body.code, 24).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const percent = int(body.percentOff, 10, 1, 100) ?? 10;
  if (!code) return c.json({ error: 'code required' }, 400);
  const id = newId();
  try {
    await db.prepare('INSERT INTO coupons (id, owner_id, code, percent_off, product_id, max_uses, uses, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)')
      .bind(id, user.id, code, percent, str(body.productId, 64) || null, int(body.maxUses, null, 1), str(body.expiresAt, 40) || null, nowIso())
      .run();
  } catch {
    return c.json({ error: 'you already have a coupon with that code' }, 409);
  }
  const row = await db.prepare('SELECT * FROM coupons WHERE id = ?').bind(id).first<CouponRow>();
  return c.json({ coupon: row ? toCoupon(row) : null }, 201);
});

// How many uses a coupon allows (2026-11-14, All tables): never under the uses already made, null for no limit. Its code and its percent never
// change: a new deal is a new code. Guarded in the write, so a use at checkout in between is counted.
studio.patch('/coupons/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody(c);
  if (!('maxUses' in body)) return c.json({ error: 'Say how many uses it allows.' }, 400);
  const max = body.maxUses === null ? null : Number(body.maxUses);
  if (max !== null && (!Number.isInteger(max) || max < 1 || max > 1_000_000)) return c.json({ error: 'A whole number of uses, 1 or more, or no limit.' }, 400);
  const res = await db.prepare('UPDATE coupons SET max_uses = ?1 WHERE id = ?2 AND owner_id = ?3 AND (?1 IS NULL OR uses <= ?1)').bind(max, c.req.param('id'), user.id).run();
  if (!res.meta.changes) {
    const row = await db.prepare('SELECT uses FROM coupons WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first<{ uses: number }>();
    return row ? c.json({ error: `It was used ${formatCount(row.uses)} times already, so it allows at least that many.` }, 409) : c.json({ error: 'not found' }, 404);
  }
  return c.json({ ok: true });
});

studio.delete('/coupons/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM coupons WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

// ---- availability (for session products)
interface AvailRow { id: string; weekday: number; start_min: number; end_min: number }
const toAvail = (r: AvailRow): Availability => ({ id: r.id, weekday: r.weekday, startMin: r.start_min, endMin: r.end_min });

studio.get('/availability', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM availability WHERE owner_id = ? ORDER BY weekday, start_min').bind(c.get('user').id).all<AvailRow>();
  return c.json({ availability: rows.results.map(toAvail) });
});

studio.post('/availability', async (c) => {
  const body = await c.req.json<Record<string, unknown>>().catch(() => ({}) as Record<string, unknown>);
  const weekday = int(body.weekday, null, 0, 6);
  const startMin = int(body.startMin, null, 0, 1439);
  const endMin = int(body.endMin, null, 1, 1440);
  if (weekday === null || startMin === null || endMin === null || endMin <= startMin) return c.json({ error: 'give a weekday and a start before the end' }, 400);
  const id = newId();
  await c.env.DB.prepare('INSERT INTO availability (id, owner_id, weekday, start_min, end_min) VALUES (?, ?, ?, ?, ?)').bind(id, c.get('user').id, weekday, startMin, endMin).run();
  return c.json({ availability: { id, weekday, startMin, endMin } satisfies Availability }, 201);
});

// Date overrides: block a day, or give it its own hours. An empty list of ranges blocks the whole day.
interface OverrideRow { id: string; date: string; ranges_json: string }
const toOverride = (r: OverrideRow): AvailabilityOverride => {
  let ranges: { startMin: number; endMin: number }[] = [];
  try {
    const v = JSON.parse(r.ranges_json || '[]') as unknown;
    if (Array.isArray(v)) ranges = v.filter((x): x is { startMin: number; endMin: number } => Boolean(x && typeof x === 'object' && 'startMin' in x && 'endMin' in x));
  } catch {
    ranges = [];
  }
  return { id: r.id, date: r.date, ranges };
};

studio.get('/availability/overrides', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM availability_overrides WHERE owner_id = ? AND date >= ? ORDER BY date').bind(c.get('user').id, new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)).all<OverrideRow>();
  return c.json({ overrides: rows.results.map(toOverride) });
});

studio.put('/availability/overrides/:date', async (c) => {
  const date = c.req.param('date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.json({ error: 'date as YYYY-MM-DD' }, 400);
  const body = await c.req.json<{ ranges?: unknown }>().catch(() => ({}) as { ranges?: unknown });
  const ranges = (Array.isArray(body.ranges) ? body.ranges : [])
    .map((x) => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {}))
    .map((x) => ({ startMin: int(x.startMin, 0, 0, 1439) ?? 0, endMin: int(x.endMin, 0, 1, 1440) ?? 0 }))
    .filter((x) => x.endMin > x.startMin)
    .slice(0, 6);
  await c.env.DB.prepare('INSERT OR REPLACE INTO availability_overrides (id, owner_id, date, ranges_json) VALUES (COALESCE((SELECT id FROM availability_overrides WHERE owner_id = ?1 AND date = ?2), ?3), ?1, ?2, ?4)').bind(c.get('user').id, date, newId(), JSON.stringify(ranges)).run();
  return c.json({ override: { id: date, date, ranges } satisfies AvailabilityOverride });
});

studio.delete('/availability/overrides/:date', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM availability_overrides WHERE owner_id = ? AND date = ?').bind(c.get('user').id, c.req.param('date')).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

// Sales: every order, filterable, as JSON or a CSV file.
studio.get('/orders', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const status = c.req.query('status') ?? '';
  const from = c.req.query('from') ?? '';
  const to = c.req.query('to') ?? '';
  const where = [`o.owner_id = ?`];
  const binds: unknown[] = [user.id];
  if (status) {
    where.push('o.status = ?');
    binds.push(status);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
    where.push('o.created_at >= ?');
    binds.push(`${from}T00:00:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    where.push('o.created_at <= ?');
    binds.push(`${to}T23:59:59`);
  }
  const csv = c.req.query('format') === 'csv';
  // The sales list pages on `s` (2026-11-07: this read `page`, so Next never moved).
  const ask = pageOf(c, 's');
  // The CSV takes the whole run (up to a thousand rows); the screen takes a page.
  const rows = csv
    ? await db.prepare(`${ORDER_SELECT} WHERE ${where.join(' AND ')} ORDER BY o.created_at DESC LIMIT 1000`).bind(...binds).all<OrderRow>()
    : await db.prepare(`${ORDER_SELECT} WHERE ${where.join(' AND ')} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).bind(...binds, ask.limit, ask.offset).all<OrderRow>();
  const pg = paged(rows.results, ask);
  const orders = (csv ? rows.results : pg.items).map(toOrder);
  if (c.req.query('format') === 'csv') {
    // A word cell that starts like a formula gets a leading quote (csvCell in db.ts, the rule All tables' download keeps), so a spreadsheet
    // never runs what a buyer typed as their name; number columns stay as they are.
    const csv = ['order_id,date,product,kind,buyer,status,points,cents,currency,provider,coupon,affiliate,source,fee_points', ...orders.map((o) => [o.id, o.createdAt, o.productTitle, o.productKind, o.buyerName, o.status, o.points, o.cents, o.currency, o.provider, o.couponCode, o.affiliateCode, o.sourceLabel, o.platformFeePoints].map(csvCell).join(','))].join('\n');
    return c.body(csv, 200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="sales.csv"' });
  }
  // The page goes with the list (2026-11-07: it was left out, so the sales Pager never showed past the first 25).
  return c.json({ page: pg.page, orders });
});

/** A clock time as minutes after midnight ("09:30" is 570, "24:00" a day's end), or null. */
const minutesOf = (v: unknown): number | null => {
  if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(v)) return null;
  return Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
};

// Change a weekly window of session hours (2026-11-14, All tables): its weekday, its start (`from`) or its end (`until`), each as a clock time,
// each alone keeping the rest, the end always after the start. Sessions already booked keep their times.
studio.patch('/availability/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await db.prepare('SELECT * FROM availability WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).first<AvailRow>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await objectBody(c);
  const weekday = 'weekday' in body ? Number(body.weekday) : prev.weekday;
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return c.json({ error: 'Pick a day of the week.' }, 400);
  const start = 'from' in body ? minutesOf(body.from) : prev.start_min;
  const end = 'until' in body ? minutesOf(body.until) : prev.end_min;
  if (start === null || end === null || start > 1439) return c.json({ error: 'Pick a time.' }, 400);
  if (end <= start) return c.json({ error: 'The end comes after the start.' }, 400);
  const res = await db.prepare('UPDATE availability SET weekday = ?, start_min = ?, end_min = ? WHERE id = ? AND owner_id = ?').bind(weekday, start, end, prev.id, user.id).run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ availability: { id: prev.id, weekday, startMin: start, endMin: end } satisfies Availability });
});

studio.delete('/availability/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM availability WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: GONE_NOW }, 409);
  return c.json({ ok: true });
});

// ---- bookings (owner side)
studio.get('/bookings', async (c) => {
  const ask = pageOf(c, 'b');
  const rows = await c.env.DB.prepare(`${BOOKING_SELECT} WHERE k.owner_id = ? ORDER BY k.starts_at DESC LIMIT ? OFFSET ?`).bind(c.get('user').id, ask.limit, ask.offset).all<BookingRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, bookings: pg.items.map(toBooking) });
});

studio.post('/bookings/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const prev = await db.prepare(`${BOOKING_SELECT} WHERE k.id = ? AND k.owner_id = ?`).bind(c.req.param('id'), user.id).first<BookingRow>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<{ status?: string; meetingUrl?: string }>().catch(() => ({}) as { status?: string; meetingUrl?: string });
  const status = body.status === 'confirmed' || body.status === 'cancelled' || body.status === 'done' ? body.status : prev.status;
  if (badLink(body.meetingUrl)) return c.json({ error: `the meeting link must be ${LINK_PROBLEM}` }, 400);
  const meetingUrl = typeof body.meetingUrl === 'string' ? httpUrl(body.meetingUrl, 500) || null : prev.meeting_url;
  // One way only (2026-11-14, All tables): a cancelled or finished session stays as it is, and a session is confirmed before it is done, as
  // Shop offers it. The write is guarded on the state it read, so two taps or two tabs tell the buyer once.
  if (status !== prev.status) {
    if (prev.status === 'cancelled' || prev.status === 'done') return c.json({ error: 'A cancelled or finished session stays as it is.' }, 409);
    if (status === 'done' && prev.status !== 'confirmed') return c.json({ error: 'Confirm the session before you mark it done.' }, 409);
  }
  const moved = await db.prepare('UPDATE bookings SET status = ?, meeting_url = ? WHERE id = ? AND status = ?').bind(status, meetingUrl, prev.id, prev.status).run();
  if (!moved.meta.changes) return c.json({ error: 'That session changed just now. Look again.' }, 409);
  if (status !== prev.status) {
    const when = new Date(prev.starts_at).toUTCString();
    await notify(db, prev.buyer_id, 'booking', status === 'confirmed' ? `Your session with ${nameOf(user)} is confirmed` : status === 'cancelled' ? `Your session with ${nameOf(user)} was cancelled` : `Session marked done`, when, '/library#bk-heading');
    await logEvent(db, 'booking', prev.id, `booking.${status}`);
    if (status === 'confirmed') {
      await track(db, user.id, 'booking_confirmed', { leadTimeHours: Math.round((new Date(prev.starts_at).getTime() - Date.now()) / 3600_000) });
      const buyer = await db.prepare('SELECT email FROM users WHERE id = ?').bind(prev.buyer_id).first<{ email: string | null }>();
      await sendEmail(db, c.env, { userId: prev.buyer_id, to: buyer?.email, subject: `Confirmed: ${prev.product_title} with ${nameOf(user)}`, body: `${when}${meetingUrl ? `\nJoin: ${meetingUrl}` : ''}\n\nManage it under My purchases.` });
    }
  }
  const row = await db.prepare(`${BOOKING_SELECT} WHERE k.id = ?`).bind(prev.id).first<BookingRow>();
  return c.json({ booking: row ? toBooking(row) : null });
});

// ---- leads, testimonials, broadcasts, audience
interface LeadRow { id: string; name: string; email: string; message: string; source: string; created_at: string }
studio.get('/leads', async (c) => {
  const ask = pageOf(c, 'l');
  const all = await c.env.DB.prepare('SELECT * FROM leads WHERE owner_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(c.get('user').id, ask.limit, ask.offset).all<LeadRow>();
  const pg = paged(all.results, ask);
  const rows = { results: pg.items };
  const leads: Lead[] = rows.results.map((r) => ({ id: r.id, name: r.name, email: r.email, message: r.message, source: r.source, createdAt: r.created_at }));
  return c.json({ page: pg.page, leads });
});

// Delete a lead (2026-11-14, the founder's yes in All tables): their name, email and message go from Audience. Owner only; a lead already gone
// answers 404, so a second send changes nothing.
studio.delete('/leads/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM leads WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

studio.get('/testimonials', async (c) => {
  const ask = pageOf(c, 'r');
  const rows = await c.env.DB.prepare(`${TESTIMONIAL_SELECT} WHERE t.owner_id = ? ORDER BY t.created_at DESC LIMIT ? OFFSET ?`).bind(c.get('user').id, ask.limit, ask.offset).all<TestimonialRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, testimonials: pg.items.map(toTestimonial) });
});

studio.post('/testimonials/:id', async (c) => {
  const body = await c.req.json<{ approved?: boolean }>().catch(() => ({}) as { approved?: boolean });
  await c.env.DB.prepare('UPDATE testimonials SET approved = ? WHERE id = ? AND owner_id = ?').bind(body.approved ? 1 : 0, c.req.param('id'), c.get('user').id).run();
  return c.json({ ok: true });
});

studio.post('/broadcasts', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<{ title?: string; body?: string; audience?: string }>().catch(() => ({}) as Record<string, never>);
  const title = str(body.title, 120);
  const text = str(body.body, 2000);
  if (!title || !text) return c.json({ error: 'title and message required' }, 400);
  const audience = body.audience === 'buyers' ? 'buyers' : 'followers';
  // A block by name either way keeps the note from that person: a block cannot undo an order and does not remove a follow, so it is read here.
  const people = audience === 'buyers'
    ? await db.prepare(`SELECT DISTINCT o.buyer_id AS id FROM orders o WHERE o.owner_id = ?1 AND o.status IN ('paid','test') AND NOT ${blockedByName('?1', 'o.buyer_id')}`).bind(user.id).all<{ id: string }>()
    : await db.prepare(`SELECT f.follower_id AS id FROM follows f WHERE f.owner_id = ?1 AND NOT ${blockedByName('?1', 'f.follower_id')}`).bind(user.id).all<{ id: string }>();
  const id = newId();
  const now = nowIso();
  const link = user.handle ? `/u/${user.handle}` : null;
  await db.batch([
    db.prepare('INSERT INTO broadcasts (id, owner_id, title, body, audience, sent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, user.id, title, text, audience, people.results.length, now),
    ...people.results.map((p) =>
      noteStmt(db, { userId: p.id, kind: 'broadcast', title: `${nameOf(user)}: ${title}`, body: text.slice(0, 300), link, at: now }),
    ),
  ]);
  return c.json({ sent: people.results.length }, 201);
});

// Delete your own copy of a broadcast you sent (2026-11-14, the founder's yes in All tables). The notes it put in people's inboxes are theirs
// and stay, with the words they were sent with.
studio.delete('/broadcasts/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM broadcasts WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), c.get('user').id).run();
  if (!res.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

studio.get('/audience', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // Followers page on `f` (the screen always sent `fpage`; before 2026-11-07 the route read `page`, so Next never moved), what you sent on `bc`, ten by default.
  const ask = pageOf(c, 'f');
  const bcAsk = pageOf(c, 'bc', TEN_A_PAGE);
  const [followersAll, broadcasts, affiliates] = await Promise.all([
    db.prepare('SELECT u.display_name AS name, u.handle, f.created_at FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.owner_id = ? ORDER BY f.created_at DESC LIMIT ? OFFSET ?').bind(user.id, ask.limit, ask.offset).all<{ name: string; handle: string | null; created_at: string }>(),
    db.prepare('SELECT id, title, body, audience, sent, created_at FROM broadcasts WHERE owner_id = ? ORDER BY created_at DESC, id LIMIT ? OFFSET ?').bind(user.id, bcAsk.limit, bcAsk.offset).all<{ id: string; title: string; body: string; audience: string; sent: number; created_at: string }>(),
    db.prepare("SELECT COUNT(*) AS referred FROM users WHERE referred_by = ?").bind(user.referral_code ?? '').first<{ referred: number }>(),
  ]);
  const followers = paged(followersAll.results, ask);
  const sent = paged(broadcasts.results, bcAsk);
  return c.json({
    page: followers.page,
    followers: followers.items.map((f) => ({ name: nameOf({ display_name: f.name }), handle: f.handle, since: f.created_at })),
    broadcasts: sent.items.map((b) => ({ id: b.id, title: b.title, body: b.body, audience: b.audience, sent: b.sent, createdAt: b.created_at })),
    broadcastsPage: sent.page,
    referralCode: user.referral_code,
    referred: affiliates?.referred ?? 0,
    affiliateShare: AFFILIATE_SHARE,
  });
});
