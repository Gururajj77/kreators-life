import { Hono } from 'hono';
import { ADMIN_GUIDE_PROGRAM, attendeeXpLocked, BADGES, DEFAULT_ZONE, type AdminCoachAsk, type AdminCoachLink, EVENT_TYPES, HONOR_BY_KEY, isPaidPlan, type AdminAttendeeCode, type AttendeeCodeApp, isRole, MAX_CREDIT_GRANT, PLAN_DAYS, LISTING_TYPES, MODULE_BY_KEY, MODULES, OPPORTUNITY_TYPES, PERMISSIONS, TOOL_CATEGORIES, type AdminRedemption, type AdminUser, type AuditLog, type FlagOverride, type ListingType, type ModuleSetting, type Permission } from '@kreators/shared';
import { forgetAccessContext, resolveAccess } from '../access';
import { listingsFor } from './explore';
import { deleteAccount, StillClosing } from '../account';
import { ORDER_SELECT, toOrder, type OrderRow } from './studio';
import { refundOrder } from './growth';
import { handlePaymentEvent } from './go';
import { handleComment } from './growth';
import { providerFor } from '../payments';
import { toKyc, type KycRow } from './kyc';
import { logEvent, sendEmail, track } from '../ops';
import { DATE_RE, DELETED_NAME, likeFit, liveUser, notify, noteStmt, objectBody, pageOf, paged, httpUrl, parseModules, inBatches } from '../db';
import type { AdminFunnel, AdminKyc, AdminOrder, OrderEvent, OutboxEmail, WebhookEvent } from '@kreators/shared';
import type { Context } from 'hono';
import type { AppEnv, UserRow } from '../env';
import { actorOf, audit, badgesNow, can, getUser, nameOf, newId, nowIso, num, oneOf, parseList, sessionUser, str } from '../db';
import { accountOf, addCredits, setPlan } from '../credits';
import { setEventCode, setRunCode } from '../attendee';
import { endLinkStatements, LINK, linkById, type LinkRow, endLink } from '../coaching';
import { closeInvite, linkProblem } from './coach';
import { toRedemption, type RedemptionRow } from './rewards';
import { adminDiscounts } from './adminDiscounts';
import { adminAgency } from './adminAgency';
import { adminConnect, teamCoachLink } from './adminConnect';
import { adminInvites } from './invites';
import { adminBand } from './adminBand';
import { revokeIfCannotInvite } from '../invites';
import { cancelEventSeats } from './party';
import { routeTurn } from '../cronTick';
import { ROUTE_TRIPS, tripsOf } from '../d1Batch';

export const admin = new Hono<AppEnv>();

// A single shared secret. Set it with `wrangler secret put ADMIN_KEY`
// (or ADMIN_KEY in apps/api/.dev.vars locally). Unset means no key opens anything.
// Either the shared admin key, or a signed-in person whose role is admin. The key is compared once, at its door
// (`adminKey` in limits.ts, wired in index.ts before this route, `adminKeyDoor` in ops.ts), which leaves this flag.
admin.use('*', async (c, next) => {
  const user = await sessionUser(c);
  if (user) c.set('user', user);
  if (c.get('adminKeyOk')) return next();
  if (user?.role === 'admin') return next();
  if (!c.env.ADMIN_KEY && !user) return c.json({ error: 'admin is not enabled on this deployment' }, 503);
  return c.json({ error: 'Wrong admin key, or this account is not an admin.' }, 403);
});


/** Rows that need an author get the signed-in admin, else the first admin account, else the key itself. */
async function authorFor(c: { get: (k: 'user') => UserRow | undefined; env: { DB: D1Database } }): Promise<string> {
  const actor = actorOf(c);
  if (actor) return actor;
  const first = await c.env.DB.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1").first<{ id: string }>();
  return first?.id ?? 'admin-key';
}

/**
 * A date and time a script or the screen sent, stored as an ISO stamp: null when none was sent, undefined when it is not a date. The rows
 * that hold one are compared as text with an ISO stamp (an override's end, a reward's close), so 'tomorrow' would never end.
 */
function stampOf(v: unknown): string | null | undefined {
  const t = str(v, 40);
  if (!t) return null;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

interface UserListRow extends UserRow {
  honor_keys: string | null;
  granted_badges: string | null;
  coach_asked_at: string | null;
  ca_plan: string | null;
  ca_plan_until: string | null;
  ca_plan_credits: number | null;
  ca_extra_credits: number | null;
}

function toAdminUser(r: UserListRow): AdminUser {
  const live = isPaidPlan(r.ca_plan) && (!r.ca_plan_until || r.ca_plan_until > nowIso());
  return {
    id: r.id,
    displayName: r.display_name,
    focus: r.creator_type,
    xp: r.xp,
    points: r.points,
    streak: r.streak,
    isPro: r.is_pro === 1,
    createdAt: r.created_at,
    honors: r.honor_keys ? r.honor_keys.split(',') : [],
    grantedBadges: r.granted_badges ? r.granted_badges.split(',') : [],
    role: r.role,
    email: r.email,
    handle: r.handle,
    permissions: parseList(r.permissions).filter((p): p is Permission => (PERMISSIONS as readonly string[]).includes(p)),
    // A plan whose time is up reads as none here; it is closed for good the next time the account is read.
    plan: live ? (r.ca_plan as AdminUser['plan']) : 'none',
    planUntil: live ? r.ca_plan_until : null,
    planCredits: live ? (r.ca_plan_credits ?? 0) : 0,
    extraCredits: r.ca_extra_credits ?? 0,
    coachAskedAt: r.coach_asked_at ?? null,
  };
}

admin.post('/users/:id/permissions', async (c) => {
  const db = c.env.DB;
  const body = await objectBody<{ permissions?: unknown }>(c);
  // The whole list, every name a real one: a missing list or a typo would otherwise save fewer, and taking Life coach away ends every link.
  // An empty list is still the way to clear them.
  if (!Array.isArray(body.permissions) || body.permissions.some((p) => !(PERMISSIONS as readonly string[]).includes(String(p))))
    return c.json({ error: `permissions is a list of: ${PERMISSIONS.join(', ')}` }, 400);
  const perms = Array.isArray(body.permissions) ? body.permissions.filter((p): p is Permission => (PERMISSIONS as readonly string[]).includes(String(p))) : [];
  const prev = await getUser(db, c.req.param('id'));
  if (!prev) return c.json({ error: 'not found' }, 404);
  // Taking Inviter away also takes back the unused codes they made (invites.ts), in the same batch.
  await db.batch([db.prepare('UPDATE users SET permissions = ? WHERE id = ?').bind(JSON.stringify(perms), prev.id), revokeIfCannotInvite(db, prev.id, actorOf(c))]);
  await audit(db, actorOf(c), 'user.permissions', 'user', prev.id, parseList(prev.permissions), perms);
  // Life coach is the one permission the person hears about: given, it answers their ask; taken, their students are told.
  const was = parseList(prev.permissions).includes('coach');
  const now = perms.includes('coach');
  if (!was && now) {
    await db.prepare('UPDATE coach_profiles SET asked_at = NULL WHERE user_id = ?').bind(prev.id).run();
    // A new coach lands on Coaching with it on, whatever the setup chat did with it; they can still switch it off.
    await db.prepare('UPDATE users SET modules = ? WHERE id = ?').bind(JSON.stringify({ ...parseModules(prev.modules), coaching: true }), prev.id).run();
    await notify(db, prev.id, 'coach', 'You are a life coach now', 'Your badge says Life coach. Open Coaching for your first steps; each student has to say yes.', '/coaching');
  } else if (was && !now) {
    const open = await db.prepare(`${LINK} WHERE l.coach_id = ? AND l.status IN ('pending','active')`).bind(prev.id).all<LinkRow>();
    // Every student's link in a few trips: a coach can have a hundred, and one invocation has fifty.
    await inBatches(db, open.results.flatMap((l) => endLinkStatements(db, l, { id: null, name: 'The team' })));
    await closeInvite(db, prev.id);
    await notify(db, prev.id, 'coach', 'You are no longer a life coach', open.results.length ? 'Your students were told, and you no longer see their progress.' : '', '/coaching');
  }
  const fresh = await loadUser(db, prev.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

// ---- life coaches: the asks to become one, every link between a coach and a student, and linking two people
const COACH_LINK_SELECT = `SELECT l.id, l.coach_id, l.student_id, l.status, l.asked_by, l.created_at, l.ended_at, c.display_name AS coach_name, s.display_name AS student_name
  FROM coach_links l JOIN users c ON c.id = l.coach_id JOIN users s ON s.id = l.student_id`;
interface AdminLinkRow { id: string; coach_id: string; student_id: string; status: AdminCoachLink['status']; asked_by: AdminCoachLink['askedBy']; created_at: string; ended_at: string | null; coach_name: string; student_name: string }
const toAdminLink = (r: AdminLinkRow): AdminCoachLink => ({ id: r.id, coachId: r.coach_id, coachName: nameOf({ display_name: r.coach_name }), studentId: r.student_id, studentName: nameOf({ display_name: r.student_name }), status: r.status, askedBy: r.asked_by, createdAt: r.created_at, endedAt: r.ended_at });

admin.get('/coaching/links', async (c) => {
  const ask = pageOf(c);
  const want = c.req.query('status') ?? '';
  const status = ['pending', 'active', 'declined', 'ended'].includes(want) ? want : '';
  const q = (c.req.query('q') ?? '').trim();
  const rows = await c.env.DB.prepare(`${COACH_LINK_SELECT} WHERE (?1 = '' OR l.status = ?1) AND (?2 = '' OR c.display_name LIKE ?3 OR s.display_name LIKE ?3) ORDER BY l.created_at DESC, l.id LIMIT ?4 OFFSET ?5`)
    .bind(status, q, `%${likeFit(q.replace(/[%_]/g, ''))}%`, ask.limit, ask.offset)
    .all<AdminLinkRow>();
  const pg = paged(rows.results, ask);
  return c.json({ links: pg.items.map(toAdminLink), page: pg.page });
});

// Every life coach, for the link form: who they are and how many students they have.
admin.get('/coaching/coaches', async (c) => {
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare(
    `SELECT u.id, u.display_name, u.handle, u.email, (SELECT COUNT(*) FROM coach_links x WHERE x.coach_id = u.id AND x.status = 'active') AS students
     FROM users u WHERE u.permissions LIKE '%"coach"%' ORDER BY u.display_name COLLATE NOCASE, u.id LIMIT ? OFFSET ?`,
  )
    .bind(ask.limit, ask.offset)
    .all<{ id: string; display_name: string; handle: string | null; email: string | null; students: number }>();
  const pg = paged(rows.results, ask);
  return c.json({ coaches: pg.items.map((r) => ({ id: r.id, name: nameOf(r), handle: r.handle, email: r.email, students: r.students })), page: pg.page });
});

// People who asked to be made a life coach. Saying yes is giving the Life coach permission, above.
admin.get('/coaching/asks', async (c) => {
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare(
    `SELECT u.id, u.display_name, u.email, u.handle, p.about, p.asked_at FROM coach_profiles p JOIN users u ON u.id = p.user_id
     WHERE p.asked_at IS NOT NULL AND u.permissions NOT LIKE '%"coach"%' ORDER BY p.asked_at ASC, u.id LIMIT ? OFFSET ?`,
  )
    .bind(ask.limit, ask.offset)
    .all<{ id: string; display_name: string; email: string | null; handle: string | null; about: string; asked_at: string }>();
  const pg = paged(rows.results, ask);
  const asks: AdminCoachAsk[] = pg.items.map((r) => ({ userId: r.id, name: nameOf(r), email: r.email, handle: r.handle, about: r.about, askedAt: r.asked_at }));
  return c.json({ asks, page: pg.page });
});

admin.post('/coaching/asks/:id/decline', async (c) => {
  const db = c.env.DB;
  const row = await db.prepare('SELECT user_id FROM coach_profiles WHERE user_id = ? AND asked_at IS NOT NULL').bind(c.req.param('id')).first<{ user_id: string }>();
  if (!row) return c.json({ error: 'not found' }, 404);
  await db.prepare('UPDATE coach_profiles SET asked_at = NULL WHERE user_id = ?').bind(row.user_id).run();
  await audit(db, actorOf(c), 'coach.ask.decline', 'user', row.user_id);
  await notify(db, row.user_id, 'coach', 'Not a life coach for now', 'The team said no to coaching for now. You can ask again later from Coaching.', '/coaching');
  return c.json({ ok: true });
});

// Link a coach and a student: ask the student (they say yes or no) or, when they agreed outside the app, link them now.
admin.post('/coaching/links', async (c) => {
  const db = c.env.DB;
  const body = await objectBody<{ coachId?: unknown; student?: unknown; mode?: unknown }>(c);
  const coachRow = typeof body.coachId === 'string' ? await getUser(db, body.coachId) : null;
  if (!coachRow || !can(coachRow, 'coach')) return c.json({ error: 'Pick a life coach.' }, 400);
  const who = typeof body.student === 'string' ? body.student.trim().toLowerCase() : '';
  const student = who
    ? await db.prepare('SELECT * FROM users WHERE id = ? OR email = ? OR handle = ?').bind(who, who, who.replace(/^@/, '')).first<UserRow>()
    : null;
  // A deleted member keeps its id; it reads as no account, as in Connect people.
  if (!student || student.display_name === DELETED_NAME) return c.json({ error: 'No account has that email, handle or id.' }, 404);
  const bad = await linkProblem(db, coachRow.id, student.id);
  if (bad) return c.json({ error: bad.error }, bad.status);
  const now = body.mode === 'link';
  // The same action Connect people takes (routes/adminConnect.ts); this older door stays for a tab of the older Admin.
  const link = await teamCoachLink(db, actorOf(c), coachRow, student, now);
  if (!link) return c.json({ error: 'There is already an ask waiting between them.' }, 409);
  await audit(db, actorOf(c), now ? 'coach.link' : 'coach.ask', 'coach_link', link.id, '', { coach: coachRow.id, student: student.id });
  const row = await db.prepare(`${COACH_LINK_SELECT} WHERE l.id = ?`).bind(link.id).first<AdminLinkRow>();
  return c.json({ link: row ? toAdminLink(row) : null }, 201);
});

admin.delete('/coaching/links/:id', async (c) => {
  const db = c.env.DB;
  const link = await linkById(db, c.req.param('id'));
  if (!link) return c.json({ error: 'not found' }, 404);
  if (link.status === 'pending' || link.status === 'active') {
    await endLink(db, link, { id: null, name: 'The team' });
    await audit(db, actorOf(c), 'coach.end', 'coach_link', link.id, link.status, 'ended');
  }
  return c.json({ ok: true });
});

admin.post('/users/:id/role', async (c) => {
  const db = c.env.DB;
  const body = await objectBody<{ role?: string }>(c);
  if (!isRole(body.role)) return c.json({ error: 'role must be user, sub_admin or admin' }, 400);
  if (c.get('user')?.id === c.req.param('id')) return c.json({ error: 'you cannot change your own role' }, 400);
  const before = await getUser(db, c.req.param('id'));
  if (!before) return c.json({ error: 'not found' }, 404);
  // A role that can no longer make codes takes back the unused ones (invites.ts), in the same batch.
  await db.batch([db.prepare('UPDATE users SET role = ? WHERE id = ?').bind(body.role, c.req.param('id')), revokeIfCannotInvite(db, c.req.param('id'), actorOf(c))]);
  await audit(db, actorOf(c), 'user.role', 'user', c.req.param('id'), before.role, body.role);
  const fresh = await loadUser(db, c.req.param('id'));
  if (!fresh) return c.json({ error: 'not found' }, 404);
  return c.json({ user: toAdminUser(fresh) });
});

// ---- feature flags: a global switch, a minimum role, a rollout percentage, and targeted overrides
interface SettingRow { key: string; enabled: number; min_role: string; rollout: number }
interface OverrideRow { id: string; flag_key: string; subject_type: FlagOverride['subjectType']; subject_id: string; enabled: number; expires_at: string | null; reason: string; created_by: string | null; created_at: string }
const toOverride = (r: OverrideRow): FlagOverride => ({ id: r.id, flagKey: r.flag_key, subjectType: r.subject_type, subjectId: r.subject_id, enabled: r.enabled === 1, expiresAt: r.expires_at, reason: r.reason, createdBy: r.created_by ?? '', createdAt: r.created_at });

async function allSettings(db: D1Database): Promise<ModuleSetting[]> {
  const rows = await db.prepare('SELECT * FROM module_settings').all<SettingRow>();
  return MODULES.map((m) => {
    const r = rows.results.find((x) => x.key === m.key);
    return { key: m.key, enabled: r ? r.enabled === 1 : true, minRole: r && isRole(r.min_role) ? r.min_role : m.minRole, rollout: r?.rollout ?? 100 };
  });
}

admin.get('/modules', async (c) => c.json({ settings: await allSettings(c.env.DB) }));

admin.get('/flags', async (c) => {
  const db = c.env.DB;
  const ask = pageOf(c);
  const [settings, ovs, counts] = await Promise.all([
    allSettings(db),
    db.prepare('SELECT * FROM flag_overrides ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(ask.limit, ask.offset).all<OverrideRow>(),
    db.prepare('SELECT flag_key, COUNT(*) AS n FROM flag_overrides GROUP BY flag_key').all<{ flag_key: string; n: number }>(),
  ]);
  const pg = paged(ovs.results, ask);
  return c.json({ settings, page: pg.page, overrides: pg.items.map(toOverride), overrideCounts: Object.fromEntries(counts.results.map((r) => [r.flag_key, r.n])) });
});

async function setFlag(c: Context<AppEnv>) {
  const db = c.env.DB;
  const key = c.req.param('key') ?? '';
  const m = MODULE_BY_KEY[key];
  if (!m) return c.json({ error: 'no such module' }, 404);
  const body = await objectBody<{ enabled?: boolean; minRole?: string; rollout?: number }>(c);
  const prev = await db.prepare('SELECT * FROM module_settings WHERE key = ?').bind(key).first<SettingRow>();
  const enabled = typeof body.enabled === 'boolean' ? body.enabled : prev ? prev.enabled === 1 : true;
  const minRole = isRole(body.minRole) ? body.minRole : prev && isRole(prev.min_role) ? prev.min_role : m.minRole;
  const rollout = num(body.rollout, prev?.rollout ?? 100, 0, 100) ?? 100;
  await db.prepare('INSERT OR REPLACE INTO module_settings (key, enabled, min_role, rollout) VALUES (?, ?, ?, ?)').bind(key, enabled ? 1 : 0, minRole, rollout).run();
  forgetAccessContext();
  const setting: ModuleSetting = { key, enabled, minRole, rollout };
  await audit(db, actorOf(c), 'flag.set', 'module', key, prev ?? '', setting);
  return c.json({ setting });
}
admin.post('/modules/:key', setFlag);
admin.post('/flags/:key', setFlag);

admin.post('/flags/:key/overrides', async (c) => {
  const db = c.env.DB;
  const key = c.req.param('key');
  if (!MODULE_BY_KEY[key]) return c.json({ error: 'no such module' }, 404);
  const body = await objectBody<Record<string, unknown>>(c);
  const subjectType = oneOf(body.subjectType, ['user', 'role', 'organization'] as const, 'user');
  const subjectId = str(body.subjectId, 80);
  if (!subjectId) return c.json({ error: 'who is this for?' }, 400);
  // The core of the app cannot be switched off for anyone, so an override cannot try.
  if (MODULE_BY_KEY[key]?.locked && body.enabled === false) return c.json({ error: 'That part of the app is always on.' }, 400);
  const expiresAt = stampOf(body.expiresAt);
  if (expiresAt === undefined) return c.json({ error: 'a valid date and time' }, 400);
  const id = newId();
  await db
    .prepare('INSERT INTO flag_overrides (id, flag_key, subject_type, subject_id, enabled, expires_at, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, key, subjectType, subjectId, body.enabled === false ? 0 : 1, expiresAt, str(body.reason, 200), actorOf(c), nowIso())
    .run();
  forgetAccessContext();
  await audit(db, actorOf(c), 'flag.override', 'module', key, '', { subjectType, subjectId, enabled: body.enabled !== false, expiresAt });
  const row = await db.prepare('SELECT * FROM flag_overrides WHERE id = ?').bind(id).first<OverrideRow>();
  return c.json({ override: row ? toOverride(row) : null }, 201);
});

admin.delete('/flags/overrides/:id', async (c) => {
  const db = c.env.DB;
  const prev = await db.prepare('SELECT * FROM flag_overrides WHERE id = ?').bind(c.req.param('id')).first<OverrideRow>();
  if (!prev) return c.json({ error: 'not found' }, 404);
  await db.prepare('DELETE FROM flag_overrides WHERE id = ?').bind(prev.id).run();
  forgetAccessContext();
  await audit(db, actorOf(c), 'flag.override.remove', 'module', prev.flag_key, toOverride(prev), '');
  return c.json({ ok: true });
});

// What one person actually sees, after every rule.
admin.get('/flags/preview/:userId', async (c) => {
  const user = await getUser(c.env.DB, c.req.param('userId'));
  if (!user) return c.json({ error: 'not found' }, 404);
  // That person's own overrides beside the access, every one (not the Flags tab's page), so People's Reset and a tick find and remove an older row.
  const [r, own] = await Promise.all([
    resolveAccess(c.env.DB, user),
    c.env.DB.prepare("SELECT * FROM flag_overrides WHERE subject_type = 'user' AND subject_id = ? ORDER BY created_at DESC LIMIT 200").bind(user.id).all<OverrideRow>(),
  ]);
  return c.json({ name: nameOf(user), role: user.role, access: r.access, overrides: own.results.map(toOverride) });
});

admin.get('/audit', async (c) => {
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare('SELECT a.*, u.display_name AS actor_name FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id ORDER BY a.created_at DESC LIMIT ? OFFSET ?').bind(ask.limit, ask.offset).all<{ id: string; actor_user_id: string | null; actor_name: string | null; action: string; resource_type: string; resource_id: string | null; before_summary: string; after_summary: string; created_at: string }>();
  const pg = paged(rows.results, ask);
  const logs: AuditLog[] = pg.items.map((r) => ({ id: r.id, actorId: r.actor_user_id, actorName: r.actor_name ? nameOf({ display_name: r.actor_name }) : r.actor_user_id ? 'Someone' : 'Admin key', action: r.action, resourceType: r.resource_type, resourceId: r.resource_id, before: r.before_summary, after: r.after_summary, createdAt: r.created_at }));
  return c.json({ page: pg.page, logs });
});

// ---- discount codes the team makes (routes/adminDiscounts.ts)
admin.route('/discounts', adminDiscounts);
// ---- house templates for Agency, made by the super admin (routes/adminAgency.ts)
admin.route('/agency', adminAgency);
// ---- Connect people: every kind of connection the team makes, in one place (routes/adminConnect.ts)
admin.route('/connect', adminConnect);
// ---- Invites: the Invite only switch, every code and the waitlist (routes/invites.ts)
admin.route('/invites', adminInvites);
// ---- Band finder: the words bank's review, the pilot and the switch to open it (routes/adminBand.ts; a super admin's session only)
admin.route('/band', adminBand);

// ---- orders: search, the timeline, a refund
interface AdminOrderRow extends OrderRow { owner_name: string; owner_handle: string | null; buyer_email: string | null; platform_fee_points: number; provider_payment_id: string | null }
const ADMIN_ORDER_SELECT = `${ORDER_SELECT.replace('FROM orders o', ', ow.display_name AS owner_name, ow.handle AS owner_handle, b.email AS buyer_email FROM orders o JOIN users ow ON ow.id = o.owner_id')}`;
const toAdminOrder = (r: AdminOrderRow): AdminOrder => ({ ...toOrder(r), ownerName: nameOf({ display_name: r.owner_name }), ownerHandle: r.owner_handle, buyerEmail: r.buyer_email });

admin.get('/orders', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  const status = c.req.query('status') ?? '';
  const where: string[] = [];
  const binds: unknown[] = [];
  if (q) {
    where.push('(o.id LIKE ? OR o.provider_order_id LIKE ? OR o.provider_payment_id LIKE ? OR b.email LIKE ? OR b.display_name LIKE ? OR ow.handle LIKE ? OR p.title LIKE ?)');
    const starts = `${likeFit(q, 49)}%`;
    const within = `%${likeFit(q)}%`;
    binds.push(starts, starts, starts, within, within, within, within);
  }
  if (status) {
    where.push('o.status = ?');
    binds.push(status);
  }
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare(`${ADMIN_ORDER_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).bind(...binds, ask.limit, ask.offset).all<AdminOrderRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, orders: pg.items.map(toAdminOrder) });
});

admin.get('/orders/:id', async (c) => {
  const db = c.env.DB;
  const row = await db.prepare(`${ADMIN_ORDER_SELECT} WHERE o.id = ?`).bind(c.req.param('id')).first<AdminOrderRow>();
  if (!row) return c.json({ error: 'not found' }, 404);
  const [events, hooks] = await Promise.all([
    db.prepare("SELECT * FROM timeline_events WHERE entity = 'order' AND entity_id = ? ORDER BY created_at").bind(row.id).all<{ id: string; type: string; data_json: string; created_at: string }>(),
    row.provider_order_id ? db.prepare('SELECT id, provider, type, processed_at, error, received_at FROM webhook_events WHERE payload LIKE ? ORDER BY received_at').bind(`%${row.provider_order_id}%`).all<{ id: string; provider: string; type: string; processed_at: string | null; error: string | null; received_at: string }>() : Promise.resolve({ results: [] }),
  ]);
  const timeline: OrderEvent[] = events.results.map((e) => ({ id: e.id, type: e.type, data: e.data_json, createdAt: e.created_at }));
  const webhooks: WebhookEvent[] = hooks.results.map((h) => ({ id: h.id, provider: h.provider, type: h.type, processedAt: h.processed_at, error: h.error, receivedAt: h.received_at }));
  return c.json({ order: toAdminOrder(row), timeline, webhooks });
});

admin.post('/orders/:id/refund', async (c) => {
  const db = c.env.DB;
  const row = await db.prepare(`${ADMIN_ORDER_SELECT} WHERE o.id = ?`).bind(c.req.param('id')).first<AdminOrderRow>();
  if (!row) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ reason?: string }>(c);
  const problem = await refundOrder(db, c.env, row, actorOf(c) ?? 'admin-key', str(body.reason, 300) || 'refunded by admin');
  if (problem) return c.json({ error: problem }, 400);
  await audit(db, actorOf(c), 'order.refund', 'order', row.id, row.status, 'refunded');
  const fresh = await db.prepare(`${ADMIN_ORDER_SELECT} WHERE o.id = ?`).bind(row.id).first<AdminOrderRow>();
  return c.json({ order: fresh ? toAdminOrder(fresh) : null });
});

// ---- webhooks: what came in, and a replay
admin.get('/webhooks', async (c) => {
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare('SELECT id, provider, type, processed_at, error, received_at FROM webhook_events ORDER BY received_at DESC LIMIT ? OFFSET ?').bind(ask.limit, ask.offset).all<{ id: string; provider: string; type: string; processed_at: string | null; error: string | null; received_at: string }>();
  const pg = paged(rows.results, ask);
  const webhooks: WebhookEvent[] = pg.items.map((h) => ({ id: h.id, provider: h.provider, type: h.type, processedAt: h.processed_at, error: h.error, receivedAt: h.received_at }));
  return c.json({ page: pg.page, webhooks });
});

admin.post('/webhooks/:id/replay', async (c) => {
  const db = c.env.DB;
  const row = await db.prepare('SELECT * FROM webhook_events WHERE id = ?').bind(c.req.param('id')).first<{ id: string; provider: string; payload: string }>();
  if (!row) return c.json({ error: 'not found' }, 404);
  // The cron empties a payload after its retention (cron.ts), and there is nothing left to run.
  if (!row.payload) return c.json({ error: 'This event is too old to run again. Its payload was cleared.' }, 409);
  let outcome = '';
  // The live webhook's rule (go.ts): an outcome that is not paid, failed, refunded, ignored or already is kept as the error, and so is a throw,
  // so a replay that failed again never reads as cleanly processed.
  let error: string | null = null;
  try {
    const json = JSON.parse(row.payload) as unknown;
    if (row.provider === 'razorpay') {
      outcome = await handlePaymentEvent(db, c.env, providerFor(c.env).parseWebhook(json));
      if (!['paid', 'failed', 'refunded'].includes(outcome) && !outcome.startsWith('ignored') && !outcome.startsWith('already')) error = outcome;
    } else {
      const payload = json as { entry?: { changes?: { field?: string; value?: { id?: string; text?: string; media?: { id?: string }; from?: { id?: string; username?: string } } }[] }[] };
      let matched = 0;
      for (const entry of payload.entry ?? []) for (const ch of entry.changes ?? []) if (ch.field === 'comments' && ch.value?.id && ch.value.text) matched += (await handleComment(db, c.env, null, { id: ch.value.id, text: ch.value.text, mediaExternalId: ch.value.media?.id ?? null, fromId: ch.value.from?.id ?? 'unknown', fromHandle: ch.value.from?.username ?? '' })).matched;
      outcome = `${matched} matched`;
    }
  } catch (e) {
    error = outcome = e instanceof Error ? e.message : 'failed';
  }
  const processedAt = nowIso();
  const stored = error ? error.slice(0, 500) : null;
  await db.prepare('UPDATE webhook_events SET processed_at = ?, error = ? WHERE id = ?').bind(processedAt, stored, row.id).run();
  await audit(db, actorOf(c), 'webhook.replay', 'webhook', row.id, '', outcome);
  return c.json({ outcome, error: stored, processedAt });
});

// ---- KYC queue
admin.get('/kyc', async (c) => {
  const status = c.req.query('status') ?? 'pending';
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare('SELECT k.*, u.display_name, u.email FROM kyc_profiles k JOIN users u ON u.id = k.user_id WHERE k.status = ? ORDER BY k.submitted_at LIMIT ? OFFSET ?').bind(status, ask.limit, ask.offset).all<KycRow & { display_name: string; email: string | null }>();
  const pg = paged(rows.results, ask);
  const kyc: AdminKyc[] = pg.items.map((r) => ({ ...toKyc(r), userId: r.user_id, userName: nameOf(r), email: r.email }));
  return c.json({ page: pg.page, kyc });
});

admin.post('/kyc/:userId', async (c) => {
  const db = c.env.DB;
  const body = await objectBody<{ status?: string; note?: string }>(c);
  // Said plainly, never read as a no: a no sends the person a note and an email.
  if (body.status !== 'approved' && body.status !== 'rejected') return c.json({ error: 'status must be approved or rejected' }, 400);
  const status = body.status;
  const res = await db.prepare("UPDATE kyc_profiles SET status = ?, note = ?, decided_at = ?, decided_by = ? WHERE user_id = ? AND status = 'pending'").bind(status, str(body.note, 300), nowIso(), actorOf(c), c.req.param('userId')).run();
  if (res.meta.changes === 0) return c.json({ error: 'nothing pending for that person' }, 404);
  await logEvent(db, 'kyc', c.req.param('userId'), `kyc.${status}`);
  if (status === 'approved') await track(db, c.req.param('userId'), 'kyc_approved');
  await audit(db, actorOf(c), 'kyc.decide', 'user', c.req.param('userId'), 'pending', status);
  await notify(db, c.req.param('userId'), 'kyc', status === 'approved' ? 'Payout details approved' : 'Payout details need another look', str(body.note, 160), '/shop/customers#kyc-heading');
  const u = await db.prepare('SELECT email FROM users WHERE id = ?').bind(c.req.param('userId')).first<{ email: string | null }>();
  await sendEmail(db, c.env, { userId: c.req.param('userId'), to: u?.email, subject: status === 'approved' ? 'Your payout details are approved' : 'Your payout details need another look', body: str(body.note, 500) || (status === 'approved' ? 'Payouts can now be sent to the account you gave.' : 'Please check the details and send them again.') });
  return c.json({ ok: true });
});

// ---- email outbox
admin.get('/outbox', async (c) => {
  const ask = pageOf(c);
  const rows = await c.env.DB.prepare('SELECT id, to_email, subject, status, error, created_at FROM email_outbox ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(ask.limit, ask.offset).all<{ id: string; to_email: string; subject: string; status: OutboxEmail['status']; error: string; created_at: string }>();
  const pg = paged(rows.results, ask);
  const outbox: OutboxEmail[] = pg.items.map((r) => ({ id: r.id, to: r.to_email, subject: r.subject, status: r.status, error: r.error, createdAt: r.created_at }));
  return c.json({ page: pg.page, outbox });
});

// ---- funnels, from our own tables
admin.get('/funnels', async (c) => {
  const db = c.env.DB;
  const one = async (sql: string) => (await db.prepare(sql).first<{ n: number }>())?.n ?? 0;
  // Every count started in the same turn, so batchedReads sends them as one round trip (one after another they were nineteen).
  const n = await Promise.all(
    [
      `SELECT COUNT(*) AS n FROM users u WHERE u.onboarded_at IS NOT NULL AND ${liveUser()}`,
      'SELECT COUNT(*) AS n FROM users WHERE email IS NOT NULL',
      "SELECT COUNT(*) AS n FROM users WHERE handle IS NOT NULL AND handle NOT LIKE 'user!_%' ESCAPE '!'",
      "SELECT COUNT(DISTINCT owner_id) AS n FROM products WHERE status = 'live'",
      "SELECT COUNT(DISTINCT owner_id) AS n FROM orders WHERE status IN ('paid','test')",
      "SELECT COUNT(*) AS n FROM analytics_events WHERE name = 'checkout_started'",
      "SELECT COUNT(*) AS n FROM analytics_events WHERE name = 'payment_succeeded'",
      "SELECT COUNT(*) AS n FROM analytics_events WHERE name = 'payment_failed'",
      "SELECT COUNT(*) AS n FROM analytics_events WHERE name = 'refund_issued'",
      'SELECT COUNT(DISTINCT owner_id) AS n FROM content_items',
      'SELECT COUNT(*) AS n FROM tracked_links',
      'SELECT COUNT(*) AS n FROM link_clicks',
      "SELECT COUNT(*) AS n FROM orders WHERE source_link_id IS NOT NULL AND status IN ('paid','test')",
      'SELECT COUNT(*) AS n FROM circle_signups',
      'SELECT COUNT(*) AS n FROM circle_members',
      'SELECT COUNT(DISTINCT user_id) AS n FROM circle_messages',
      'SELECT COUNT(*) AS n FROM circle_members WHERE revealed = 1',
      "SELECT COUNT(*) AS n FROM kyc_profiles WHERE status != 'none'",
      "SELECT COUNT(*) AS n FROM kyc_profiles WHERE status = 'approved'",
    ].map(one),
  );
  const funnels: AdminFunnel[] = [
    {
      name: 'Signup to first sale',
      steps: [
        { label: 'Finished the vibe check', count: n[0] ?? 0 },
        { label: 'Added an email', count: n[1] ?? 0 },
        { label: 'Published a page', count: n[2] ?? 0 },
        { label: 'Has a live product', count: n[3] ?? 0 },
        { label: 'Made a sale', count: n[4] ?? 0 },
      ],
    },
    {
      name: 'Checkout to paid',
      steps: [
        { label: 'Checkout started', count: n[5] ?? 0 },
        { label: 'Paid', count: n[6] ?? 0 },
        { label: 'Failed', count: n[7] ?? 0 },
        { label: 'Refunded', count: n[8] ?? 0 },
      ],
    },
    {
      name: 'Attribution',
      steps: [
        { label: 'Creators with a post', count: n[9] ?? 0 },
        { label: 'Links created', count: n[10] ?? 0 },
        { label: 'Clicks', count: n[11] ?? 0 },
        { label: 'Attributed sales', count: n[12] ?? 0 },
      ],
    },
    {
      name: 'Circles',
      steps: [
        { label: 'Signed up', count: n[13] ?? 0 },
        { label: 'Seated', count: n[14] ?? 0 },
        { label: 'Said something', count: n[15] ?? 0 },
        { label: 'Revealed', count: n[16] ?? 0 },
      ],
    },
    {
      name: 'Payout readiness',
      steps: [
        { label: 'KYC submitted', count: n[17] ?? 0 },
        { label: 'KYC approved', count: n[18] ?? 0 },
      ],
    },
  ];
  return c.json({ funnels });
});

// ---- listings: what the public site shows, created and published from here
admin.get('/listings', async (c) => {
  const type = c.req.query('type');
  const ask = pageOf(c);
  const all = await listingsFor(c.env.DB, { q: c.req.query('q') ?? '', type: (LISTING_TYPES as readonly string[]).includes(type ?? '') ? (type as ListingType) : undefined, includeHidden: true, limit: ask.offset + ask.limit });
  const pg = paged(all.slice(ask.offset), ask);
  // Which events on this page have guests (2026-11-29): Hide is refused for them, and a super admin's row offers Cancel event instead. One read.
  const eventIds = pg.items.filter((l) => l.type === 'event').map((l) => l.id);
  const seated = eventIds.length
    ? await c.env.DB.prepare("SELECT j.value AS id FROM json_each(?1) j WHERE EXISTS (SELECT 1 FROM event_registrations r WHERE r.event_id = j.value AND r.status IN ('registered','attended','waitlisted'))").bind(JSON.stringify(eventIds)).all<{ id: string }>()
    : { results: [] as { id: string }[] };
  return c.json({ page: pg.page, listings: pg.items, eventsWithGuests: seated.results.map((r) => r.id), superAdmin: c.get('user')?.role === 'admin' });
});

admin.post('/listings', async (c) => {
  const db = c.env.DB;
  const body = await objectBody<Record<string, unknown>>(c);
  if (!(LISTING_TYPES as readonly string[]).includes(String(body.type))) return c.json({ error: `type must be one of: ${LISTING_TYPES.join(', ')}` }, 400);
  const type = body.type as ListingType;
  const title = str(body.title, 140);
  if (!title) return c.json({ error: 'title required' }, 400);
  const author = await authorFor(c);
  const id = newId();
  const now = nowIso();
  const publish = body.publish !== false;
  if (type === 'reward') {
    const startsAt = stampOf(body.startsAt);
    const ends = stampOf(body.endsAt);
    if (startsAt === undefined || ends === undefined) return c.json({ error: 'a valid date and time' }, 400);
    const endsAt = ends ?? new Date(Date.now() + 30 * 86_400_000).toISOString();
    await db
      .prepare("INSERT INTO bounties (id, created_by, organization_id, title, brief, budget_points, reward_rule, eligibility, platform, starts_at, ends_at, status, version, created_at, brand_name, deliverable, rate_per_thousand, max_payout_points, min_views, featured) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, author, title, str(body.brief, 5000), num(body.budgetPoints, 0, 0) ?? 0, str(body.rewardRule, 1000), str(body.eligibility, 1000), str(body.platform, 60), startsAt ?? now, endsAt, publish ? 'open' : 'closed', now, str(body.brandName, 80), str(body.deliverable, 80, 'Short video') || 'Short video', num(body.ratePerThousand, 0, 0) ?? 0, num(body.maxPayoutPoints, 0, 0) ?? 0, num(body.minViews, 1000, 0) ?? 1000, body.featured === true ? 1 : 0)
      .run();
  } else if (type === 'opportunity') {
    const deadline = str(body.deadline, 10);
    if (deadline && !DATE_RE.test(deadline)) return c.json({ error: 'a real day, like 2026-12-31' }, 400);
    await db
      .prepare('INSERT INTO opportunities (id, organization_id, created_by, title, description, opportunity_type, skills_required, location_mode, location_text, compensation_min, compensation_max, currency, deliverables, deadline, status, eligibility, created_at, published_at, featured) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, author, title, str(body.description, 5000), oneOf(body.opportunityType, OPPORTUNITY_TYPES, 'gig'), JSON.stringify(Array.isArray(body.skillsRequired) ? body.skillsRequired.filter((x): x is string => typeof x === 'string').slice(0, 10) : []), oneOf(body.locationMode, ['remote', 'on_site', 'hybrid'] as const, 'remote'), str(body.locationText, 120), num(body.compensationMin, null, 0), num(body.compensationMax, null, 0), str(body.currency, 3, 'INR').toUpperCase(), str(body.deliverables, 2000), deadline || null, publish ? 'published' : 'draft', str(body.eligibility, 1000), now, publish ? now : null, body.featured === true ? 1 : 0)
      .run();
  } else if (type === 'event') {
    const start = new Date(str(body.startsAt, 40) || Date.now() + 7 * 86_400_000);
    if (Number.isNaN(start.getTime())) return c.json({ error: 'a valid start time' }, 400);
    // An event without a zone takes its host's, then India's.
    const hostZone = str(body.timezone, 60) || (await db.prepare('SELECT timezone FROM users WHERE id = ?').bind(author).first<{ timezone: string | null }>())?.timezone || DEFAULT_ZONE;
    await db
      .prepare('INSERT INTO events (id, title, description, event_type, host_user_id, venue, online_url, timezone, starts_at, ends_at, capacity, price_points, visibility, status, created_at, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, title, str(body.description, 3000), oneOf(body.eventType, EVENT_TYPES, 'meetup'), author, str(body.venue, 200), httpUrl(body.onlineUrl, 500) || null, hostZone, start.toISOString(), new Date(start.getTime() + (num(body.minutes, 120, 15, 7 * 24 * 60) ?? 120) * 60_000).toISOString(), num(body.capacity, null, 1, 100000), num(body.pricePoints, 0, 0) ?? 0, 'public', publish ? 'published' : 'draft', now, body.featured === true ? 1 : 0)
      .run();
  } else if (type === 'program') {
    await db
      .prepare('INSERT INTO programs (id, name, description, price_points, price_cents, currency, delivery_mode, published, outcomes, prerequisites, created_by, created_at, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, title, str(body.description, 5000), num(body.pricePoints, 0, 0) ?? 0, num(body.priceCents, 0, 0) ?? 0, str(body.currency, 3, 'INR').toUpperCase(), oneOf(body.deliveryMode, ['online', 'in_person', 'hybrid'] as const, 'online'), publish ? 1 : 0, str(body.outcomes, 2000), str(body.prerequisites, 1000), author, now, body.featured === true ? 1 : 0)
      .run();
  } else if (type === 'tool') {
    const url = str(body.url, 500);
    if (!/^https?:\/\//.test(url)) return c.json({ error: 'a link to the tool' }, 400);
    await db.prepare('INSERT INTO tools (id, name, category, url, description, affiliate, verified, suggested_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, title, oneOf(body.category, TOOL_CATEGORIES, 'Editing'), url, str(body.description, 500), body.affiliate === true ? 1 : 0, publish ? 1 : 0, author, now).run();
  } else if (type === 'circle') {
    const start = new Date(str(body.startsAt, 40) || Date.now() + 7 * 86_400_000);
    if (Number.isNaN(start.getTime())) return c.json({ error: 'a valid start time' }, 400);
    const city = str(body.city, 80);
    if (!city) return c.json({ error: 'which city?' }, 400);
    await db
      .prepare('INSERT INTO circle_events (id, title, city, area, starts_at, venue_hint, group_size, status, repeat, series_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, title, city, str(body.area, 80), start.toISOString(), str(body.venueHint, 200), num(body.groupSize, 5, 3, 8) ?? 5, publish ? 'open' : 'cancelled', body.repeat === 'weekly' ? 'weekly' : 'none', id, author, now)
      .run();
  } else {
    return c.json({ error: 'campaigns are created by brands in Army, then made public from their page' }, 400);
  }
  await audit(db, actorOf(c), 'listing.create', type, id, '', title);
  const [listing] = await listingsFor(db, { id, type, includeHidden: true, limit: 1 });
  return c.json({ listing: listing ?? null }, 201);
});

// Publish, close or feature any listing. Live reads the row's state first and moves only what that state allows, so one tap or a bulk
// Publish never reopens a reward whose pool was paid out or a circle that already has its tables, and never brings a cancelled event back.
// Hide never cancels an event: an event with guests is cancelled by its host from Party, which gives tickets back and tells them, and one
// with none goes back to draft, so it can be published again. A row already off the public site is left as it is.
const EVENT_SEATS = (event: string) => `EXISTS (SELECT 1 FROM event_registrations r WHERE r.event_id = ${event} AND r.status IN ('registered','attended','waitlisted'))`;
// Hide is refused while an event has guests, ended or not (2026-11-29, the founder: "refuse hide except when super admin cancels it"). A super
// admin cancels it instead (POST /listings/event/:id/cancel below), which gives tickets back and tells every guest; the key and anyone else get this.
const EVENT_HAS_GUESTS = 'This event has guests, so it cannot be hidden. A super admin can cancel it instead: tickets come back and every guest is told.';
admin.patch('/listings/:type/:id', async (c) => {
  const db = c.env.DB;
  const asked = c.req.param('type');
  if (!(LISTING_TYPES as readonly string[]).includes(asked)) return c.json({ error: 'not found' }, 404);
  const type = asked as ListingType;
  const id = c.req.param('id');
  const body = await objectBody<{ live?: boolean; featured?: boolean }>(c);
  const stmts: D1PreparedStatement[] = [];
  const now = nowIso();
  // The one statement whose 0 changes means the state moved under us (a guest signed up between the read and the write).
  let hideEvent = -1;
  if (typeof body.live === 'boolean') {
    const live = body.live;
    if (type === 'reward') {
      const b = await db.prepare('SELECT status FROM bounties WHERE id = ?').bind(id).first<{ status: string }>();
      if (!b) return c.json({ error: 'not found' }, 404);
      // Publish is refused; Hide is already true of it (it is off the site), so a bulk Hide that includes one goes on past it.
      if (b.status === 'paid' && live) return c.json({ error: 'Its pool was paid out, so it stays as it ended.' }, 409);
      if (b.status !== 'paid') stmts.push(db.prepare("UPDATE bounties SET status = ? WHERE id = ? AND status != 'paid'").bind(live ? 'open' : 'closed', id));
    }
    if (type === 'opportunity') stmts.push(db.prepare("UPDATE opportunities SET status = ?, published_at = CASE WHEN ? THEN COALESCE(published_at, ?) ELSE published_at END WHERE id = ?").bind(live ? 'published' : 'closed', live ? 1 : 0, now, id));
    if (type === 'event') {
      const e = await db.prepare(`SELECT e.status, e.ends_at, ${EVENT_SEATS('e.id')} AS seats FROM events e WHERE e.id = ?`).bind(id).first<{ status: string; ends_at: string; seats: number }>();
      if (!e) return c.json({ error: 'not found' }, 404);
      if (live) {
        // Party's own rule: a cancelled event stays as it is, its guests already told and refunded.
        if (e.status === 'cancelled') return c.json({ error: 'A cancelled event stays as it is.' }, 409);
        stmts.push(db.prepare("UPDATE events SET status = 'published' WHERE id = ? AND status != 'cancelled'").bind(id));
      } else if (e.status === 'published' && e.seats) {
        return c.json({ error: EVENT_HAS_GUESTS }, 409);
      } else if (e.status === 'published' && !e.seats) {
        // 'draft' is what the create above writes for an event not yet published.
        hideEvent = stmts.push(db.prepare(`UPDATE events SET status = 'draft' WHERE id = ? AND status = 'published' AND NOT ${EVENT_SEATS('events.id')}`).bind(id)) - 1;
      }
    }
    if (type === 'program') {
      // A program's state is its visibility, and published only mirrors public (school.ts reads them together). Live writes both:
      // public, or back to draft. A private or archived program (the Admin guide is private) is changed from its School page,
      // never here, so one tap or a bulk Publish can never list a private program for everyone.
      const p = await db.prepare('SELECT visibility FROM programs WHERE id = ?').bind(id).first<{ visibility: string | null }>();
      if (!p) return c.json({ error: 'not found' }, 404);
      if (id === ADMIN_GUIDE_PROGRAM || p.visibility === 'private' || p.visibility === 'archived')
        return c.json({ error: 'This program is private or archived. Change its state from its page on School.' }, 400);
      stmts.push(db.prepare('UPDATE programs SET published = ?, visibility = ? WHERE id = ?').bind(live ? 1 : 0, live ? 'public' : 'draft', id));
    }
    if (type === 'tool') stmts.push(db.prepare('UPDATE tools SET verified = ? WHERE id = ?').bind(live ? 1 : 0, id));
    if (type === 'campaign') stmts.push(db.prepare('UPDATE campaigns SET public = ? WHERE id = ?').bind(live ? 1 : 0, id));
    if (type === 'circle') {
      const e = await db.prepare('SELECT status, starts_at FROM circle_events WHERE id = ?').bind(id).first<{ status: string; starts_at: string }>();
      if (!e) return c.json({ error: 'not found' }, 404);
      if (live) {
        // A matched circle was seated: opening it again would seat everyone a second time (matchEvent reads only 'open').
        if (e.status === 'matched') return c.json({ error: 'This circle already has its tables, so it cannot be opened again.' }, 409);
        if (e.status === 'done' || (e.status === 'cancelled' && e.starts_at <= now)) return c.json({ error: 'This circle is over. Make a new one.' }, 409);
        stmts.push(db.prepare("UPDATE circle_events SET status = 'open' WHERE id = ? AND status = 'cancelled' AND starts_at > ?").bind(id, now));
      } else stmts.push(db.prepare("UPDATE circle_events SET status = 'cancelled' WHERE id = ? AND status = 'open'").bind(id));
    }
  }
  if (typeof body.featured === 'boolean' && type !== 'tool' && type !== 'campaign' && type !== 'circle') {
    const table = { reward: 'bounties', opportunity: 'opportunities', event: 'events', program: 'programs' }[type];
    stmts.push(db.prepare(`UPDATE ${table} SET featured = ? WHERE id = ?`).bind(body.featured ? 1 : 0, id));
  }
  const done = stmts.length ? await db.batch(stmts) : [];
  // Every change that landed is in the audit log, and nothing is written there for an id that is not a listing (Admin lists public
  // events only, so a private one a script changed still gets its line).
  const wrote = done.some((r) => (r.meta.changes ?? 0) > 0);
  if (hideEvent >= 0 && !done[hideEvent]?.meta.changes) {
    if (wrote) await audit(db, actorOf(c), 'listing.update', type, id, '', body);
    return c.json({ error: EVENT_HAS_GUESTS }, 409);
  }
  const [listing] = await listingsFor(db, { id, type, includeHidden: true, limit: 1 });
  if (listing || wrote) await audit(db, actorOf(c), 'listing.update', type, id, '', body);
  if (!listing) return c.json({ error: 'not found' }, 404);
  return c.json({ listing });
});

/**
 * A super admin cancels a Party event that has guests (2026-11-29, the founder: "refuse hide except when super admin cancels it, name it cancel
 * and notify all guests when done"). Only a signed-in admin's own session, never the shared ADMIN_KEY. It is Party's own cancel: the status moves
 * first, guarded, then `cancelEventSeats` gives each guest's ticket points back and tells them, twelve to a transaction, safe to run again; what one
 * request cannot reach in its round trips the cron finishes (`finishCancelledEvents`), so `done` says whether every guest has been told yet. The
 * host is told once, and the cancel is in the audit log. An event that is over or marked done is never cancelled: its guests came.
 */
admin.post('/listings/event/:id/cancel', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  if (user?.role !== 'admin') return c.json({ error: 'Only a super admin who is signed in can cancel an event. The admin key cannot.' }, 403);
  const row = await db.prepare(`SELECT e.id, e.title, e.status, e.ends_at, e.host_user_id, ${EVENT_SEATS('e.id')} AS seats FROM events e WHERE e.id = ?`).bind(c.req.param('id')).first<{ id: string; title: string; status: string; ends_at: string; host_user_id: string; seats: number }>();
  if (!row) return c.json({ error: 'not found' }, 404);
  if (row.status === 'done' || (row.status !== 'cancelled' && row.ends_at < nowIso())) return c.json({ error: 'This event is over, so it stays as it ended. Its guests came.' }, 409);
  if (row.status !== 'cancelled') {
    const moved = await db.prepare("UPDATE events SET status = 'cancelled' WHERE id = ? AND status IN ('published','draft')").bind(row.id).run();
    if (moved.meta.changes === 1) {
      await audit(db, user.id, 'event.cancel', 'event', row.id, row.status, 'cancelled');
      if (row.host_user_id !== user.id)
        await noteStmt(db, { id: `cancelled-host-${row.id}`, userId: row.host_user_id, kind: 'party', title: `The team cancelled your event: ${row.title}`, body: 'Every guest gets back the points they paid for a ticket, and a note.', link: `/party/${row.id}`, at: nowIso() }, 'once').run();
    }
  }
  // Every seat still open (a second tap, or a run that stopped, goes on from where it was).
  const done = await cancelEventSeats(db, row, await routeTurn(db, () => tripsOf(db), ROUTE_TRIPS)());
  // Seats still open after this request: none once every guest has their points back and their note.
  const left = done ? 0 : ((await db.prepare("SELECT COUNT(*) AS n FROM event_registrations WHERE event_id = ? AND status IN ('registered','attended','waitlisted')").bind(row.id).first<{ n: number }>())?.n ?? 0);
  return c.json({ ok: true, done: left === 0, left });
});

const USER_SELECT = `SELECT u.*, (SELECT GROUP_CONCAT(honor_key) FROM honors h WHERE h.user_id = u.id) AS honor_keys, (SELECT GROUP_CONCAT(badge_key) FROM badge_grants g WHERE g.user_id = u.id) AS granted_badges,
  (SELECT cp.asked_at FROM coach_profiles cp WHERE cp.user_id = u.id) AS coach_asked_at,
  ca.plan AS ca_plan, ca.plan_until AS ca_plan_until, ca.plan_credits AS ca_plan_credits, ca.extra_credits AS ca_extra_credits
  FROM users u LEFT JOIN credit_accounts ca ON ca.user_id = u.id`;

admin.get('/users', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  const ask = pageOf(c);
  const rows = q
    ? await c.env.DB.prepare(`${USER_SELECT} WHERE ${liveUser()} AND (u.display_name LIKE ? OR u.id LIKE ? OR u.email LIKE ? OR u.handle LIKE ?) ORDER BY u.xp DESC LIMIT ? OFFSET ?`)
        .bind(`%${likeFit(q)}%`, `${likeFit(q, 49)}%`, `%${likeFit(q)}%`, `%${likeFit(q)}%`, ask.limit, ask.offset)
        .all<UserListRow>()
    : await c.env.DB.prepare(`${USER_SELECT} WHERE ${liveUser()} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`).bind(ask.limit, ask.offset).all<UserListRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, users: pg.items.map(toAdminUser) });
});

async function loadUser(db: D1Database, id: string): Promise<UserListRow | null> {
  return db.prepare(`${USER_SELECT} WHERE u.id = ?`).bind(id).first<UserListRow>();
}

// Pro is a plan now: on starts Pro for a period (unless a plan is already running), off ends whatever plan there is.
// Delete a person's account from the People list. Same erase as the person's own "delete my account": details gone, money rows kept
// anonymised. An admin is never deleted from here (take the role away first), and nobody deletes the account they are using.
admin.delete('/users/:id', async (c) => {
  const db = c.env.DB;
  const target = await getUser(db, c.req.param('id'));
  if (!target) return c.json({ error: 'not found' }, 404);
  if (target.id === actorOf(c)) return c.json({ error: 'That is your own account. Delete it from your Profile.' }, 400);
  if (target.role === 'admin') return c.json({ error: 'An admin cannot be deleted here. Change the role first.' }, 400);
  try {
    await deleteAccount(db, target.id, c.env);
  } catch (e) {
    if (e instanceof StillClosing) return c.json({ error: e.message, again: true }, 409);
    throw e;
  }
  // The name is never written here: the log outlives the account, and the account's whole point now is that the name is gone.
  await audit(db, actorOf(c), 'user.delete', 'user', target.id, { role: target.role }, '');
  return c.json({ ok: true });
});

admin.post('/users/:id/pro', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ pro?: unknown }>(c);
  // A missing or mistyped switch never reads as off, which would end whatever plan the person has.
  if (typeof body.pro !== 'boolean') return c.json({ error: 'pro must be true or false' }, 400);
  const pro = body.pro;
  const before = await accountOf(db, user.id);
  if (!pro) await setPlan(db, user.id, 'none', 0, actorOf(c));
  else if (!isPaidPlan(before.plan)) await setPlan(db, user.id, 'pro', PLAN_DAYS, actorOf(c));
  // A plan already running is left as it is, so it leaves no line.
  if (!pro || !isPaidPlan(before.plan)) await audit(db, actorOf(c), 'user.pro', 'user', user.id, before.plan, pro);
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

// Start a plan (Pro, Pro Max, Ultra) for a number of days, or end it with none. Its credits are granted fresh and
// whatever was left of the last plan's credits expires. Admins only, until payments do this.
admin.post('/users/:id/plan', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ plan?: unknown; days?: unknown }>(c);
  if (body.plan !== 'none' && !isPaidPlan(body.plan)) return c.json({ error: 'plan must be none, pro, pro_max or ultra' }, 400);
  const days = Math.round(Number(body.days ?? PLAN_DAYS));
  if (!Number.isFinite(days) || days < 1 || days > 366) return c.json({ error: 'days must be from 1 to 366' }, 400);
  const before = await accountOf(db, user.id);
  await setPlan(db, user.id, body.plan, days, actorOf(c));
  await audit(db, actorOf(c), 'user.plan', 'user', user.id, { plan: before.plan, until: before.plan_until }, { plan: body.plan, days });
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

// Add extra credits, which stay until used. Positive whole numbers only; the note says why.
admin.post('/users/:id/credits', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ credits?: unknown; note?: unknown }>(c);
  const credits = Number(body.credits);
  if (!Number.isInteger(credits) || credits < 1 || credits > MAX_CREDIT_GRANT) return c.json({ error: `credits must be a whole number from 1 to ${MAX_CREDIT_GRANT}` }, 400);
  const note = str(body.note, 200) || 'Added by the team';
  const before = await accountOf(db, user.id);
  await addCredits(db, user.id, credits, 'admin', note, actorOf(c));
  await audit(db, actorOf(c), 'user.credits', 'user', user.id, before.extra_credits, { credits, note });
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

admin.post('/users/:id/honors', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ key?: string; note?: string }>(c);
  const honor = body.key ? HONOR_BY_KEY[body.key] : undefined;
  if (!honor || honor.source !== 'admin') return c.json({ error: 'not an admin-given honor' }, 400);
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
  await db
    .prepare('INSERT OR REPLACE INTO honors (user_id, honor_key, note, awarded_at) VALUES (?, ?, ?, ?)')
    .bind(user.id, honor.key, note, nowIso())
    .run();
  await audit(db, actorOf(c), 'user.honor', 'user', user.id, '', { honor: honor.key, note });
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

admin.delete('/users/:id/honors/:key', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const gone = await db.prepare('DELETE FROM honors WHERE user_id = ? AND honor_key = ?').bind(user.id, c.req.param('key')).run();
  if (gone.meta.changes) await audit(db, actorOf(c), 'user.honor.revoke', 'user', user.id, c.req.param('key'), {});
  const fresh = await loadUser(db, user.id);
  if (!fresh) return c.json({ error: 'not found' }, 404);
  return c.json({ user: toAdminUser(fresh) });
});

admin.post('/users/:id/points', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ amount?: number; note?: string }>(c);
  const amount = Math.trunc(Number(body.amount));
  // A safe whole number, so a huge one is never bound as a float into the integer points column. The ceiling is the 1,000,000 of PRODUCT_POINTS_MAX.
  if (!Number.isSafeInteger(amount) || amount === 0) return c.json({ error: 'amount must be a non-zero whole number' }, 400);
  if (Math.abs(amount) > 1_000_000) return c.json({ error: 'at most 1000000 at a time' }, 400);
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
  // The history never says more than the person actually moved: taking away more than they have only takes what is there, as xp does below.
  const moved = amount < 0 ? -Math.min(-amount, Math.max(0, user.points)) : amount;
  if (moved === 0) return c.json({ error: 'They have no points to take.' }, 400);
  // Guarded on the balance it read, and the ledger row lands only with the move, so the two always agree.
  const res = await db.batch([
    db.prepare('UPDATE users SET points = points + ?1 WHERE id = ?2 AND points + ?1 >= 0').bind(moved, user.id),
    db
      .prepare("INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) SELECT ?, ?, 'admin', ?, ? WHERE changes() = 1")
      .bind(user.id, moved, note, nowIso()),
  ]);
  if (!res[0]?.meta.changes) return c.json({ error: 'Their points changed just now. Look again and try once more.' }, 409);
  await audit(db, actorOf(c), 'user.points', 'user', user.id, user.points, { amount: moved, note });
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

// Give or take xp by hand. It moves the person's level and the leaderboard, and the reason is kept in the audit log and the xp history.
admin.post('/users/:id/xp', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ amount?: number; note?: string }>(c);
  const amount = Math.trunc(Number(body.amount));
  if (!Number.isFinite(amount) || amount === 0) return c.json({ error: 'amount must be a non-zero whole number' }, 400);
  if (Math.abs(amount) > 100_000) return c.json({ error: 'at most 100000 at a time' }, 400);
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
  // The history never says more than the person actually moved: taking away more than they have only takes what is there.
  const moved = amount < 0 ? -Math.min(-amount, user.xp) : amount;
  await db.batch([
    db.prepare('UPDATE users SET xp = MAX(0, xp + ?) WHERE id = ?').bind(amount, user.id),
    db.prepare('INSERT INTO xp_events (user_id, relationship, source, source_id, amount, created_at) VALUES (?, NULL, ?, ?, ?, ?)').bind(user.id, 'admin', note || null, moved, nowIso()),
  ]);
  await audit(db, actorOf(c), 'user.xp', 'user', user.id, user.xp, { amount: moved, note });
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

// Give a badge by hand: any of the app's own badges, on top of the ones the person earned.
admin.post('/users/:id/badges', async (c) => {
  const db = c.env.DB;
  const user = await getUser(db, c.req.param('id'));
  if (!user) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ key?: string; note?: string }>(c);
  const badge = BADGES.find((b) => b.key === body.key);
  if (!badge) return c.json({ error: 'not a badge' }, 400);
  if ((await badgesNow(db, user.id)).includes(badge.key)) return c.json({ error: 'they already have that badge' }, 409);
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
  await db.prepare('INSERT OR REPLACE INTO badge_grants (user_id, badge_key, note, awarded_at) VALUES (?, ?, ?, ?)').bind(user.id, badge.key, note, nowIso()).run();
  await audit(db, actorOf(c), 'user.badge', 'user', user.id, '', { badge: badge.key, note });
  const fresh = await loadUser(db, user.id);
  return c.json({ user: fresh ? toAdminUser(fresh) : null });
});

// Take back a badge that was given by hand. A badge the person earned themselves is not touched.
admin.delete('/users/:id/badges/:key', async (c) => {
  const db = c.env.DB;
  const gone = await db.prepare('DELETE FROM badge_grants WHERE user_id = ? AND badge_key = ?').bind(c.req.param('id'), c.req.param('key')).run();
  if (gone.meta.changes) await audit(db, actorOf(c), 'user.badge.revoke', 'user', c.req.param('id'), c.req.param('key'), {});
  const fresh = await loadUser(db, c.req.param('id'));
  if (!fresh) return c.json({ error: 'not found' }, 404);
  return c.json({ user: toAdminUser(fresh) });
});

// ---- attendee codes: every event with guests, across Party, Run and Circles, recent and upcoming
interface AttendeeRow { app: AttendeeCodeApp; thing_id: string; title: string; host_name: string; starts_at: string; status: string; xp: number | null; code: string | null; claims: number; guests: number }
const ATTENDEE_EVENTS = `WITH every_event AS (
  SELECT 'party' AS app, e.id AS thing_id, e.title, COALESCE(u.display_name, '') AS host_name, e.starts_at, e.status, a.xp AS xp, a.code AS code,
    (SELECT COUNT(*) FROM attendee_claims x WHERE x.app = 'party' AND x.thing_id = e.id) AS claims,
    (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status IN ('registered','attended')) AS guests
  FROM events e LEFT JOIN users u ON u.id = e.host_user_id LEFT JOIN attendee_codes a ON a.app = 'party' AND a.thing_id = e.id
  WHERE e.ends_at >= ?1
  UNION ALL
  SELECT 'run', r.id, r.title, COALESCE(u.display_name, ''), r.starts_at, r.status, r.xp, r.code,
    (SELECT COUNT(*) FROM run_entries x WHERE x.run_id = r.id AND x.status = 'logged'),
    (SELECT COUNT(*) FROM run_members m WHERE m.club_id = r.club_id AND m.status = 'member')
  FROM runs r JOIN run_clubs k ON k.id = r.club_id LEFT JOIN users u ON u.id = k.host_user_id
  WHERE r.ends_at >= ?1
  UNION ALL
  SELECT 'circles', e.id, e.title, COALESCE(u.display_name, ''), e.starts_at, e.status, a.xp, a.code,
    (SELECT COUNT(*) FROM attendee_claims x WHERE x.app = 'circles' AND x.thing_id = e.id),
    (SELECT COUNT(*) FROM circle_members m JOIN circle_groups g ON g.id = m.group_id WHERE g.event_id = e.id)
  FROM circle_events e LEFT JOIN users u ON u.id = e.created_by LEFT JOIN attendee_codes a ON a.app = 'circles' AND a.thing_id = e.id
  WHERE e.starts_at >= ?1
)`;
const toAttendee = (r: AttendeeRow): AdminAttendeeCode => ({ app: r.app, thingId: r.thing_id, title: r.title, hostName: r.host_name || 'Team', startsAt: r.starts_at, status: r.status, xp: r.xp, code: r.code, locked: attendeeXpLocked(r.starts_at), claims: r.claims, guests: r.guests });

// Upcoming and the last week's events, soonest first, with their xp and code. Filter by app and by title.
admin.get('/attendee-codes', async (c) => {
  const ask = pageOf(c);
  const want = c.req.query('app');
  const app = want === 'party' || want === 'run' || want === 'circles' ? want : '';
  const q = (c.req.query('q') ?? '').trim();
  const rows = await c.env.DB.prepare(`${ATTENDEE_EVENTS} SELECT * FROM every_event WHERE (?2 = '' OR app = ?2) AND (?3 = '' OR title LIKE ?4) ORDER BY starts_at ASC, thing_id ASC LIMIT ?5 OFFSET ?6`)
    .bind(new Date(Date.now() - 7 * 86_400_000).toISOString(), app, q, `%${likeFit(q.replace(/[%_]/g, ''))}%`, ask.limit, ask.offset)
    .all<AttendeeRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, codes: pg.items.map(toAttendee) });
});

// Set any event's xp (before it starts) and code (any time): the same rules a host has, from the admin panel.
admin.put('/attendee-codes/:app/:id', async (c) => {
  const db = c.env.DB;
  const app = c.req.param('app');
  const id = c.req.param('id');
  const body = await objectBody<{ xp?: unknown; code?: unknown; fresh?: unknown }>(c);
  let before: unknown = '';
  let after: unknown = '';
  if (app === 'run') {
    const run = await db.prepare('SELECT r.id, r.starts_at, r.xp, r.code, r.status, k.host_user_id AS host FROM runs r LEFT JOIN run_clubs k ON k.id = r.club_id WHERE r.id = ?').bind(id).first<{ id: string; starts_at: string; xp: number; code: string; status: string; host: string | null }>();
    if (!run) return c.json({ error: 'not found' }, 404);
    if (run.status === 'cancelled') return c.json({ error: 'This run was cancelled.' }, 400);
    // A typed word is checked against the club host's other events, as the host's own change is (attendee.ts, round 12).
    const set = await setRunCode(db, run, body, run.host);
    if ('error' in set) return c.json({ error: set.error }, set.status);
    before = { xp: run.xp };
    after = { xp: set.xp, newCode: set.code !== run.code };
  } else if (app === 'party' || app === 'circles') {
    const row = await db.prepare(app === 'party' ? 'SELECT id, starts_at, status, host_user_id AS host FROM events WHERE id = ?' : 'SELECT id, starts_at, status, created_by AS host FROM circle_events WHERE id = ?').bind(id).first<{ id: string; starts_at: string; status: string; host: string | null }>();
    if (!row) return c.json({ error: 'not found' }, 404);
    if (row.status === 'cancelled') return c.json({ error: 'This event was cancelled.' }, 400);
    const prev = await db.prepare('SELECT xp, code FROM attendee_codes WHERE app = ? AND thing_id = ?').bind(app, id).first<{ xp: number; code: string }>();
    const set = await setEventCode(db, app, id, row.starts_at, actorOf(c), body, false, row.host);
    if ('error' in set) return c.json({ error: set.error }, set.status);
    before = prev ? { xp: prev.xp } : '';
    after = { xp: set.row.xp, newCode: set.row.code !== prev?.code };
  } else return c.json({ error: 'app must be party, run or circles' }, 400);
  // The same resource names the hosts' own changes use, so one event's history reads as one.
  await audit(db, actorOf(c), 'attendee_code.set', app === 'party' ? 'event' : app === 'circles' ? 'circle' : 'run', id, before, after);
  // The host hears about it: a code they show, or xp they promised, changed under them.
  const host =
    app === 'party'
      ? await db.prepare('SELECT host_user_id AS id, NULL AS club_id FROM events WHERE id = ?').bind(id).first<{ id: string; club_id: string | null }>()
      : app === 'run'
        ? await db.prepare('SELECT k.host_user_id AS id, r.club_id FROM runs r JOIN run_clubs k ON k.id = r.club_id WHERE r.id = ?').bind(id).first<{ id: string; club_id: string | null }>()
        : null;
  // A run's code is on its card on the club's page; a Party event's on its own page.
  if (host?.id && host.id !== actorOf(c)) await notify(db, host.id, app === 'run' ? 'run' : 'party', 'The team changed your attendee code', 'Open the event to see the code and the xp before you show it.', app === 'run' ? (host.club_id ? `/run/clubs/${host.club_id}` : '/run') : `/party/${id}`);
  // The same row the list shows, whatever its date (the first value is the list's date floor).
  const fresh = await db.prepare(`${ATTENDEE_EVENTS} SELECT * FROM every_event WHERE app = ?2 AND thing_id = ?3`).bind('0000', app, id).first<AttendeeRow>();
  return c.json({ code: fresh ? toAttendee(fresh) : null });
});

interface AdminRedemptionRow extends RedemptionRow {
  user_name: string;
}

admin.get('/redemptions', async (c) => {
  const status = c.req.query('status');
  const where = status ? 'WHERE r.status = ?' : '';
  const ask = pageOf(c);
  const stmt = c.env.DB.prepare(
    `SELECT r.*, u.display_name AS user_name FROM redemptions r JOIN users u ON u.id = r.user_id ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
  );
  const rows = await (status ? stmt.bind(status, ask.limit, ask.offset) : stmt.bind(ask.limit, ask.offset)).all<AdminRedemptionRow>();
  const pg = paged(rows.results, ask);
  const list: AdminRedemption[] = pg.items.map((r) => ({ ...toRedemption(r), userId: r.user_id, userName: r.user_name || 'Anonymous climber' }));
  return c.json({ page: pg.page, redemptions: list });
});

admin.post('/redemptions/:id', async (c) => {
  const db = c.env.DB;
  const row = await db.prepare('SELECT * FROM redemptions WHERE id = ?').bind(c.req.param('id')).first<RedemptionRow>();
  if (!row) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ status?: string; note?: string }>(c);
  if (body.status !== 'fulfilled' && body.status !== 'cancelled') return c.json({ error: 'status must be fulfilled or cancelled' }, 400);
  if (row.status !== 'reserved') return c.json({ error: `already ${row.status}` }, 400);
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : row.note;
  const now = nowIso();
  // The status moves first, guarded, and only the call that moved it refunds: two admin taps, or an admin and the person's own
  // cancel at once, give the points back once, and a fulfil cannot land on a redemption that was just cancelled.
  const moved = await db.prepare("UPDATE redemptions SET status = ?, note = ?, updated_at = ? WHERE id = ? AND status = 'reserved'").bind(body.status, note, now, row.id).run();
  if (moved.meta.changes !== 1) {
    const now2 = await db.prepare('SELECT status FROM redemptions WHERE id = ?').bind(row.id).first<{ status: string }>();
    return c.json({ error: `already ${now2?.status ?? 'changed'}` }, 400);
  }
  if (body.status === 'cancelled') {
    await db.batch([
      db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(row.points, row.user_id),
      db
        .prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(row.user_id, row.points, 'refund', row.id, now),
    ]);
  }
  await audit(db, actorOf(c), 'redemption.status', 'redemption', row.id, row.status, body.status);
  const fresh = await db.prepare('SELECT * FROM redemptions WHERE id = ?').bind(row.id).first<RedemptionRow>();
  return c.json({ redemption: fresh ? toRedemption(fresh) : null });
});
