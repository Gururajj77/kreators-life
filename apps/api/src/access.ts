import { ADMIN_GUIDE_COHORT, ADMIN_GUIDE_PROGRAM, MODULES, roleRank, rolloutBucket, type ModuleAccess, type ModuleSetting, type Role } from '@kreators/shared';
import type { UserRow } from './env';
import { orgIdsOf, parseModules } from './db';

/**
 * Which module each API prefix belongs to, so a switched-off module is refused on the server and not
 * only hidden by the client. A prefix that is not here is the core and always open. A two-segment
 * prefix (studio/links) wins over its one-segment parent (studio). A route opens when any of the
 * listed modules is available to the person: the wellbeing route serves every tracker, and the
 * proposals route serves TV and Fund.
 */
export const MODULE_FOR_PREFIX: Record<string, readonly string[]> = {
  school: ['school'],
  work: ['work'],
  army: ['army'],
  win: ['win'],
  agency: ['agency'],
  party: ['party'],
  run: ['run'],
  community: ['community'],
  // Chat channels: a Community channel needs Community, a Bond channel needs Bond. Said out loud, though the parent prefix would give the same.
  'community/channels': ['community'],
  'bond/channels': ['bond'],
  club: ['club'],
  leaderboard: ['leaderboard'],
  cards: ['cards'],
  discover: ['discover'],
  bond: ['bond'],
  // Photos, the conversation and who to meet inside an event: open when either events app is.
  connect: ['party', 'run'],
  circles: ['circles'],
  life: ['life'],
  wellbeing: ['wellbeing', 'mood', 'sleep', 'stress', 'mindful', 'life'],
  // Movement and the daily eating check-in (2026-11-07). Kreators Run's own tool writes the same movement log through /run/move, gated by Run.
  fitness: ['fitness'],
  journal: ['journal'],
  reviews: ['reviews'],
  companion: ['companion'],
  // The coach's side and the directory. The student's own side (answers, what they share, ending a link) lives
  // under /me/coach, which is core, so switching Coaching off never stops anyone from saying no or ending it.
  coach: ['coaching'],
  // All tables (2026-11-13): the person's own tables are their own app; a coach's view of a student's shared tables is Coaching's; a
  // super admin's read of a member's tables is Admin's (the route checks the admin role again, and the shared key never reaches it).
  tables: ['tables'],
  'tables/coach': ['coaching'],
  'tables/admin': ['admin'],
  // Not listed on purpose: `time-blocks` (time blocks, day templates and the weekly pattern, docs/time-blocks.md). It is core like
  // /today, which reads it for every Daily, so it is always open.
  // Not listed on purpose: `me/teams` (an Agency team invite's answer, leaving, and a client member's read-only view). It is core like
  // /me/coach, so a person can always say no or leave a team even when Agency is off for them. The owner's side, /agency/team, is gated by `agency`.
  // Not listed on purpose: `me/suggestions` (the answer to a friend suggestion the team made in Admin, Connect people). Core, on the Profile tab.
  // Not listed on purpose: `me/org-invites` (the answer to a brand's ask onto its team, 2026-11-10) and `orgs` (a brand's own team). Core, on the Profile tab and in Army.
  // Not listed on purpose: `pillars` (the 7RP reference card on each pillar page, 2026-11-30, routes/pillars.ts). Core like /nodes: a
  // signed-in session only, its words only in the Worker.
  // Not listed on purpose: `band` (the band finder, 2026-12-01, routes/band.ts). Core like /session, which it replaces for those it lets in:
  // its own gate (a super admin, the pilot, or everyone once Admin opens it) is read on every route, and its words stay in the Worker.
  assistant: ['assistant'],
  // The feelings reader in the strategy session: the assistant's model, so the assistant's switch.
  'assistant/feelings': ['assistant'],
  studio: ['shop'],
  'studio/links': ['content', 'automations'],
  'studio/content': ['content', 'automations'],
  'studio/brands': ['content'],
  'studio/automations': ['automations'],
  'studio/funnels': ['automations'],
  'studio/sequences': ['automations'],
  'studio/leads': ['audience'],
  'studio/broadcasts': ['audience'],
  kyc: ['shop'],
  market: ['store'],
  finance: ['finance'],
  resources: ['knowledge'],
  tools: ['tools'],
  proposals: ['tv', 'fund'],
  manage: ['manage'],
  // A guide's tools (hide, pin, held first posts) belong to Community, so a creator who holds Moderation reaches them (2026-11-05).
  'manage/community': ['community'],
  internal: ['observability'],
  // Not listed on purpose: `discounts` (a signed-in person asking whether a code works) is core. It serves plans and top-ups, which belong to no
  // module, and it only prices an item; each area's own checkout (store, school, party, credits) is gated like any other route.
  // Also not listed on purpose: `public` (the client's side of Agency: /public/agency/:token, its onboarding form, the password ask,
  // and the agreement, invoice and document links, and the team link for the client's own team at /public/team-link). A client has no
  // account, so no module can be checked for them; each of those routes asks requirePortalAccess (or requireTeamLinkAccess) instead, and
  // the owner's own side (/agency/clients/:id, its /team-link and the rest) is gated by `agency` above.
};

/** The modules an API path under /api belongs to, or null for the core. */
export function modulesForPath(path: string): readonly string[] | null {
  const parts = path.replace(/^\/api\//, '').split('/').filter(Boolean);
  const two = parts.length > 1 ? `${parts[0]}/${parts[1]}` : '';
  // Own keys only: the map is a plain literal, so /api/constructor or /api/__proto__ would find Object's own and the gate would throw.
  const own = (k: string) => (Object.hasOwn(MODULE_FOR_PREFIX, k) ? MODULE_FOR_PREFIX[k] : undefined);
  return own(two) ?? own(parts[0] ?? '') ?? null;
}

/**
 * The Admin guide is a School cohort only admins can open (scripts/admin-guide). An admin reaches it, and its discussion, whatever
 * School's flag, rollout or minimum role says, so the guide never shuts on the team. That covers editing it from /admin/guide too:
 * adding a lesson to its program, and changing, moving or removing a lesson (`/school/items/...`, which an admin may do to any lesson
 * anyway; the route still checks accessTo). Everyone else goes through the gate as before.
 */
export function adminGuideBypass(path: string, role: Role | string): boolean {
  if (role !== 'admin') return false;
  const rest = path.replace(/^\/api\//, '/');
  const under = (base: string) => rest === base || rest.startsWith(`${base}/`);
  return under(`/school/cohorts/${ADMIN_GUIDE_COHORT}`) || under(`/school/programs/${ADMIN_GUIDE_PROGRAM}`) || under('/school/items');
}

interface SettingRow {
  key: string;
  enabled: number;
  min_role: string;
  rollout: number;
}
interface OverrideRow {
  flag_key: string;
  subject_type: string;
  subject_id: string;
  enabled: number;
  expires_at: string | null;
}

export interface AccessContext {
  settings: Record<string, ModuleSetting>;
  overrides: OverrideRow[];
}

/**
 * The flags and overrides are the same for everyone and change only when an admin saves one, yet the module gate reads them on
 * every gated request. This worker instance keeps the last read for a few seconds, and the admin routes that write a flag or an
 * override drop it at once (`forgetAccessContext`), so a change shows on the next request here and within ACCESS_TTL_MS elsewhere.
 */
export const ACCESS_TTL_MS = 5_000;
let kept: { at: number; ctx: AccessContext } | null = null;
/** Call after writing module_settings or flag_overrides. */
export function forgetAccessContext(): void {
  kept = null;
}

/** The global flags and live overrides, read once. The same context scores one person or every account. */
export async function loadAccessContext(db: D1Database): Promise<AccessContext> {
  if (kept && Date.now() - kept.at < ACCESS_TTL_MS) return kept.ctx;
  const ctx = await readAccessContext(db);
  kept = { at: Date.now(), ctx };
  return ctx;
}

async function readAccessContext(db: D1Database): Promise<AccessContext> {
  const [rows, ovs] = await Promise.all([
    db.prepare('SELECT * FROM module_settings').all<SettingRow>(),
    db.prepare('SELECT flag_key, subject_type, subject_id, enabled, expires_at FROM flag_overrides WHERE expires_at IS NULL OR expires_at > ?').bind(new Date().toISOString()).all<OverrideRow>(),
  ]);
  const settings: Record<string, ModuleSetting> = {};
  for (const r of rows.results) {
    const minRole = (['user', 'sub_admin', 'admin'] as const).includes(r.min_role as Role) ? (r.min_role as Role) : 'user';
    settings[r.key] = { key: r.key, enabled: r.enabled === 1, minRole, rollout: r.rollout ?? 100 };
  }
  return { settings, overrides: ovs.results };
}

/**
 * Flag, then override, then rollout, then role, then the person's own toggle. `knownOrgIds` is the person's organizations when the caller
 * already read them (the session check reads them beside the session for a gated path), so they are not read a second time.
 */
export async function resolveAccess(db: D1Database, user: UserRow, knownOrgIds?: string[]): Promise<{ settings: Record<string, ModuleSetting>; access: Record<string, ModuleAccess>; orgIds: string[] }> {
  const [orgIds, ctx] = await Promise.all([knownOrgIds ?? orgIdsOf(db, user.id), loadAccessContext(db)]);
  return { settings: ctx.settings, access: accessFor(user, ctx, orgIds), orgIds };
}

/** The keys of the apps on for a person: the gate's own `on` (available, and not hidden by them), never only `available`. All tables reads a table's `needs` against it. */
export const appsOn = (access: Record<string, ModuleAccess>): string[] => Object.keys(access).filter((k) => access[k]?.on === true);

/**
 * Which apps are on for each of these people (a coach's students, the other side of a link), by id: every organization they are in, read in
 * one statement whatever their number, and the flags this worker keeps a few seconds. Started in the same turn as a route's other reads, the
 * batch binding sends it with them as one round trip.
 */
export async function appsOnForMany(db: D1Database, people: readonly Pick<UserRow, 'id' | 'role' | 'modules'>[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (people.length === 0) return out;
  const ids = [...new Set(people.map((p) => p.id))];
  const [rows, ctx] = await Promise.all([
    db.prepare("SELECT user_id, organization_id FROM organization_members WHERE status = 'active' AND user_id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all<{ user_id: string; organization_id: string }>(),
    loadAccessContext(db),
  ]);
  const orgs = new Map<string, string[]>();
  for (const r of rows.results) orgs.set(r.user_id, [...(orgs.get(r.user_id) ?? []), r.organization_id]);
  for (const p of people) if (!out.has(p.id)) out.set(p.id, appsOn(accessFor(p, ctx, orgs.get(p.id) ?? [])));
  return out;
}

/** Pure: which modules one person can see and has on, given the loaded context. */
export function accessFor(user: Pick<UserRow, 'id' | 'role' | 'modules'>, ctx: AccessContext, orgIds: string[]): Record<string, ModuleAccess> {
  const { settings, overrides: ovs } = ctx;
  const mine = parseModules(user.modules);
  const access: Record<string, ModuleAccess> = {};
  for (const m of MODULES) {
    const g = settings[m.key];
    let enabled = g?.enabled ?? true;
    let reason: ModuleAccess['reason'] = 'ok';
    const minRole = g?.minRole ?? m.minRole;
    const rollout = g?.rollout ?? 100;
    // The most specific override wins: person, then their organizations, then their role.
    const ov =
      ovs.find((o) => o.flag_key === m.key && o.subject_type === 'user' && o.subject_id === user.id) ??
      ovs.find((o) => o.flag_key === m.key && o.subject_type === 'organization' && orgIds.includes(o.subject_id)) ??
      ovs.find((o) => o.flag_key === m.key && o.subject_type === 'role' && o.subject_id === user.role);
    if (ov) {
      enabled = ov.enabled === 1;
      if (!enabled) reason = 'override';
    } else if (!enabled) reason = 'disabled';
    else if (rollout < 100 && rolloutBucket(user.id, m.key) >= rollout) {
      enabled = false;
      reason = 'rollout';
    }
    if (enabled && roleRank(user.role) < roleRank(minRole)) {
      enabled = false;
      reason = 'role';
    }
    const on = enabled && (m.locked ? true : (mine[m.key] ?? m.defaultOn));
    access[m.key] = { available: enabled, on, reason };
  }
  return access;
}
