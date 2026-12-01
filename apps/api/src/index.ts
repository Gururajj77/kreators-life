import { Hono } from 'hono';
import type { MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv, Env, UserRow } from './env';
import { auth } from './routes/auth';
import { me } from './routes/me';
import { onboarding } from './routes/onboarding';
import { nodes } from './routes/nodes';
import { pillars } from './routes/pillars';
import { today } from './routes/today';
import { brainDump } from './routes/brainDump';
import { dayLinks } from './routes/dayLinks';
import { doneList } from './routes/doneList';
import { timeBlocks } from './routes/timeBlocks';
import insights from './routes/insights';
import { leaderboard } from './routes/leaderboard';
import { rewards } from './routes/rewards';
import { cards } from './routes/cards';
import { discover } from './routes/discover';
import { admin } from './routes/admin';
import { wellbeing } from './routes/wellbeing';
import { fitness } from './routes/fitness';
import { journal } from './routes/journal';
import { reflection } from './routes/reflection';
import { inbox } from './routes/inbox';
import { manageResources, resources } from './routes/resources';
import { community, moderate } from './routes/community';
import { bondChannels, communityChannels } from './routes/channels';
import { companionRoutes } from './routes/companion';
import { search } from './routes/search';
import { studio } from './routes/studio';
import { publicPage, store } from './routes/store';
import { explore } from './routes/explore';
import { manage } from './routes/manage';
import { myOrgInvites, orgs } from './routes/orgs';
import { army } from './routes/army';
import { school } from './routes/school';
import { cohortTalk } from './routes/cohortTalk';
import { work } from './routes/work';
import { party } from './routes/party';
import { club } from './routes/club';
import { win } from './routes/win';
import { bond } from './routes/bond';
import { tools } from './routes/tools';
import { proposals } from './routes/proposals';
import { support } from './routes/support';
import { growth } from './routes/growth';
import { buyer, certificates } from './routes/buyer';
import { go, webhooks } from './routes/go';
import { runScheduled } from './cron';
import { kyc } from './routes/kyc';
import { builder } from './routes/builder';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { rateLimit } from './ops';
import { isOpenDoor, ROUTE_LIMITS } from './limits';
import { legalPublic, meLegal } from './routes/legal';
import { vitalsPublic } from './routes/vitals';
import { adminGuideBypass, modulesForPath, resolveAccess } from './access';
import { MODULE_BY_KEY } from '@kreators/shared';
import { finance, publicInvoices } from './routes/finance';
import { internal } from './routes/internal';
import { circles } from './routes/circles';
import { life } from './routes/life';
import { home } from './routes/home';
import { reviews } from './routes/reviews';
import { market } from './routes/market';
import { run } from './routes/run';
import { strategist } from './routes/strategist';
import { session } from './routes/session';
import { band } from './routes/band';
import { bandPath } from './routes/bandPath';
import { assistantRoutes } from './routes/assistant';
import { feelings } from './routes/feelings';
import { credits } from './routes/credits';
import { discounts } from './routes/discounts';
import { coach, coachJoinPublic, myCoach } from './routes/coach';
import { tablesRoutes } from './routes/tables';
import { media, mediaPublic } from './routes/media';
import { reminders } from './routes/reminders';
import { agency, agencyPublic } from './routes/agency';
import { agencyLife, agencyLifePublic } from './routes/agencyLife';
import { agencyTeam, myTeams } from './routes/agencyTeam';
import { mySuggestions } from './routes/adminConnect';
import { agencyTeamGate } from './agencyTeamAccess';
import { portalDocGate, portalDocs } from './portalAccess';
import { refuseTeamSession } from './teamLinkAccess';
import { teamLinkOwner, teamLinkPublic } from './routes/teamLink';
import { kpis } from './routes/kpis';
import { calendarMe, calendarPublic } from './routes/calendar';
import { agencyDocs, contractsPublic } from './routes/agencyDocs';
import { agencyOther, docsPublic } from './routes/agencyOther';
import { connect } from './routes/connect';
import { activity } from './routes/activity';
import { booksPublic } from './routes/books';
import { eventsPublic } from './routes/eventsPublic';
import { invitesPublic, myInvites } from './routes/invites';
import { logger, writeClientError, writeLog } from './logs';
import { blockedPath, originAllowed, PAGE_HEADERS, TOKEN_PAGE } from './headers';
import { countingD1, guardedFetch, newTally, noteTick } from './d1Guard';
import { batchedReads } from './d1Batch';
import { EMAIL_FIRST, EMAIL_FIRST_ERROR, emailFirst } from './emailFirst';
import { afterAnswer, bearerOf, evictedWhy, refusedSession, sessionKey, sessionRow, touchDue, touchSession, userOf } from './sessions';

const app = new Hono<AppEnv>().basePath('/api');

// No CORS: the app and its API are one origin (the Worker serves both), so no other site is ever allowed to read an answer from a browser.
// A short id for every request. It goes back in X-Request-Id, in the body of a server error and in the log line, so a report can be traced.
app.use('*', async (c, next) => {
  c.set('requestId', Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join(''));
  await next();
  try {
    c.res.headers.set('X-Request-Id', c.get('requestId') ?? '');
    // An API answer is data for a page, never a page, so its address is never listed. An uploaded picture stays listable (an event's cover is its og:image).
    if (!c.req.path.startsWith('/api/public/media/')) c.res.headers.set('X-Robots-Tag', 'noindex');
  } catch {
    // a response with fixed headers keeps none
  }
});
// Defence in depth for a write: if a browser says which page it comes from, the page must be this site. Auth is a Bearer header, so a
// foreign page could not act as the person anyway. No Origin (scripts, webhooks, the smoke tests) passes; webhooks check their own signature.
app.use('*', async (c, next) => {
  if (c.req.method === 'GET' || c.req.method === 'HEAD' || c.req.method === 'OPTIONS') return next();
  const origin = c.req.header('Origin');
  if (!origin || c.req.path.startsWith('/api/webhooks/')) return next();
  if (originAllowed(origin, c.req.url, c.env.PUBLIC_URL)) return next();
  return c.json({ error: 'wrong origin' }, 403);
});
app.use(
  '*',
  secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] },
    strictTransportSecurity: 'max-age=63072000; includeSubDomains',
    xFrameOptions: 'DENY',
    referrerPolicy: 'strict-origin-when-cross-origin',
    permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
  }),
);
// Nothing a signed-in person is shown is kept by a browser or a proxy. Public answers keep whatever cache line their route set (media, calendar).
app.use('*', async (c, next) => {
  await next();
  // The path the router matched (decoded), never the raw address: /api/public/%69nvoices/<token> is the invoice link and is not kept either.
  const path = c.req.path;
  // A client's paper and a team or invite link answer as the person they were opened for, so they are never kept either; nor is an invite
  // code's check or the Invite only switch, which the team can change at any moment.
  const sensitive = path.startsWith('/api/auth/') || path.startsWith('/api/me/') || path === '/api/me' || /^\/api\/public\/(invoices|contracts|agency|team-link|coach-join|invite|join|waitlist)(\/|$)/.test(path);
  if (!sensitive && (path.startsWith('/api/public/') || c.res.headers.has('Cache-Control'))) return;
  try {
    c.res.headers.set('Cache-Control', 'no-store');
  } catch {
    // a response with fixed headers keeps its own
  }
});
// No honest body comes near the 100 MB Cloudflare lets through: a door with no session takes at most 1 MB (counted as it arrives when no length
// is sent), every other path at most 4 MB by its stated length alone (a course draft of forty lessons in Hindi is about 2.4 MB). /admin is
// counted as it arrives too, at 4 MB (a house template is whole paper), since its body is read (objectBodyOnly) before its door says no. The
// signed-in routes are never wrapped by Hono's bodyLimit, which replaces the Request when no length is sent, and rateLimit knows an All tables
// row call by that exact Request (tablesCalls), which never goes to /admin. Before the logger, so a refusal writes no line (2026-11-29).
const TOO_BIG = { error: 'that request is too big' } as const;
for (const p of ['/auth/*', '/public/*']) app.use(p, bodyLimit({ maxSize: 1024 * 1024, onError: (c) => c.json(TOO_BIG, 413) }));
app.use('/admin/*', bodyLimit({ maxSize: 4 * 1024 * 1024, onError: (c) => c.json(TOO_BIG, 413) }));
app.use('*', async (c, next) => (Number(c.req.header('Content-Length') ?? 0) > 4 * 1024 * 1024 ? c.json(TOO_BIG, 413) : next()));
// The app's own log of what changed, what was refused and what broke. See logs.ts.
app.use('*', logger());

// A body that is JSON but not an object (null, a bare word, a number, a list) is the sender's mistake: one 400, so no route reads a field
// of null and answers 500 (objectBody in db.ts is the same rule inside a route). Hono keeps the body as text, so each route still reads it, and
// a body that is not JSON at all goes on to the route as before. The upload (raw bytes), the webhooks and the speed beacon read their own body.
// Registered twice: on the doors with no session after their limits, and on everything else after the session check and its limits, so a
// limit still counts the request first and a request with no session still answers 401 (no line in Logs) before its body is looked at.
const readsRawBody = (path: string) => path.startsWith('/api/webhooks/') || path === '/api/media/upload' || path === '/api/public/vitals';
const objectBodyOnly: MiddlewareHandler<AppEnv> = async (c, next) => {
  const method = c.req.method;
  if ((method !== 'POST' && method !== 'PUT' && method !== 'PATCH' && method !== 'DELETE') || readsRawBody(c.req.path)) return next();
  const body: unknown = await c.req.json().catch(() => undefined);
  if (body !== undefined && (body === null || typeof body !== 'object' || Array.isArray(body))) return c.json({ error: 'that request was not a JSON object' }, 400);
  return next();
};

app.get('/health', (c) => c.json({ ok: true, at: new Date().toISOString() }));
// Abuse limits on the doors that take no session, per address. The numbers live in limits.ts. They are registered first, so a limit runs before the door it guards.
for (const r of ROUTE_LIMITS) if (isOpenDoor(r.path)) app.on(r.method, r.path, rateLimit(r.limit, r.by, r.when));
for (const p of ['/auth/*', '/public/*', '/admin/*']) app.use(p, objectBodyOnly);
// A screen that broke in someone's browser says so here: a short message and where, never who. Limited per address.
app.post('/public/client-error', async (c) => {
  const body = await c.req.json<{ message?: unknown; path?: unknown }>().catch(() => ({}) as { message?: unknown; path?: unknown });
  await writeClientError(c, body);
  return c.json({ ok: true });
});
app.route('/auth', auth);
// Admin uses its own key, or an admin's session. Public pages need no session.
app.route('/admin', admin);
app.route('/public', legalPublic);
app.route('/public', vitalsPublic);
app.route('/public/explore', explore);
app.route('/public/events', eventsPublic);
app.route('/public/media', mediaPublic);
// A team link session (the client's own team, teamLinkAccess.ts) never reaches the client link or any paper: a request carrying one is a 404.
for (const prefix of ['/public/agency', '/public/contracts', '/public/invoices']) {
  app.use(prefix, refuseTeamSession);
  app.use(`${prefix}/*`, refuseTeamSession);
}
// A client with a password on their link needs a live portal session for their agreement and invoice links too (portalAccess.ts).
for (const kind of ['contract', 'invoice', 'doc'] as const) {
  const prefix = kind === 'contract' ? '/public/contracts' : kind === 'invoice' ? '/public/invoices' : '/public/agency/doc';
  app.use(`${prefix}/:token`, portalDocGate(kind));
  app.use(`${prefix}/:token/*`, portalDocGate(kind));
}
app.route('/public', portalDocs);
app.route('/public/certificates', certificates);
app.route('/public/invoices', publicInvoices);
app.route('/public/agency/doc', docsPublic);
app.route('/public/agency', agencyLifePublic);
app.route('/public/agency', agencyPublic);
app.route('/public/team-link', teamLinkPublic);
app.route('/public/contracts', contractsPublic);
app.route('/public/calendar', calendarPublic);
app.route('/public/books', booksPublic);
app.route('/public/coach-join', coachJoinPublic);
// Joining by invite: whether a code is needed, whether one works, and the waitlist. Before publicPage, whose /:handle would take /join.
app.route('/public', invitesPublic);
app.route('/public', publicPage);
// Webhooks verify their own signatures.
app.route('/webhooks', webhooks);

// All tables: a member's tables open to a super admin's own session only. The shared admin key never opens them, and says so plainly.
app.use('/tables/admin/*', async (c, next) => {
  if (c.req.header('X-Admin-Key') && !(c.req.header('Authorization') ?? '').startsWith('Bearer ')) return c.json({ error: 'The admin key cannot open a member’s tables. Sign in as an admin.' }, 403);
  await next();
});

// Everything below needs a device session.
app.use('*', async (c, next) => {
  const token = bearerOf(c.req.header('Authorization'));
  if (!token) return c.json({ error: 'unauthorized' }, 401);
  // The token is kept only as its hash (sessions.ts); a row from before 2026-11-29 still holds it raw until its first use rewrites it.
  const key = await sessionKey(token);
  if (!key) return c.json({ error: 'unauthorized' }, 401);
  // A gated path also needs the person's organizations (the module gate below). Read beside the session in the same turn, the two go out as one
  // round trip (batchedReads) instead of one after the other; an unknown token finds none, and a core path reads nothing more.
  const gated = modulesForPath(c.req.path) !== null;
  const [row, orgs] = await Promise.all([
    sessionRow(c.env.DB, key, token),
    gated
      ? c.env.DB.prepare("SELECT m.organization_id FROM sessions s JOIN organization_members m ON m.user_id = s.user_id AND m.status = 'active' WHERE s.token IN (?1, ?2)")
          .bind(key, token)
          .all<{ organization_id: string }>()
      : null,
  ]);
  if (!row) {
    // A token that was signed out (a newer device, 90 days unused, Sign out everywhere) says why, so that device can explain it.
    const why = await evictedWhy(c.env.DB, key, token);
    return c.json(why ? { error: 'unauthorized', reason: why } : { error: 'unauthorized' }, 401);
  }
  // A closed account (a year unused, inactivity.ts) and a session of an email account unused for 90 days are refused, each saying why.
  const today = new Date().toISOString().slice(0, 10);
  const refused = await refusedSession(c.env.DB, row, key, today);
  if (refused) return c.json(refused, 401);
  c.set('user', userOf(row));
  if (orgs) c.set('orgIds', orgs.results.map((r) => r.organization_id));
  await next();
  // Once a day per session, after the answer and never failing it: the day it was used, the account's last day of use, and the hash in place
  // of a raw token. No round trip on every other request.
  if (touchDue(row, key, today)) afterAnswer(c, touchSession(c.env.DB, row, key, today));
});

// A switched-off module is refused here, not only hidden by the client: the global flag, an override,
// the rollout and the minimum role all count. The person's own on/off is a preference the client keeps.
app.use('*', async (c, next) => {
  // The path the router matched (Hono decodes it), never the raw address, or /api/%6Aournal would reach /journal while the gate read no app.
  const path = c.req.path;
  const keys = modulesForPath(path);
  if (!keys) return next();
  if (adminGuideBypass(path, c.get('user').role)) return next();
  const { access } = await resolveAccess(c.env.DB, c.get('user'), c.get('orgIds'));
  // Kept for the request, so a route that also asks which apps are on for this same person (All tables' `needs`) reads it once.
  c.set('gateAccess', access);
  if (keys.some((k) => access[k]?.available)) return next();
  const name = MODULE_BY_KEY[keys[0] ?? '']?.name ?? 'That app';
  return c.json({ error: `${name} is not available on your account.`, module: keys[0] }, 403);
});

// An account with no email (a device session) makes nothing other people can see (emailFirst.ts, 2026-11-29): one list, refused here before
// the per-person limits, so a refusal spends none of them. Its own apps never reach this.
for (const r of EMAIL_FIRST) app.on(r.method, r.path, emailFirst(r.when));
// A pillar's 7RP reference asks for an email and setup done (2026-12-01, round 12, to-do inline-894; before Invite only is switched off): a
// device session or an account mid-setup is refused here, before its limit and before the card's words are loaded, so nothing of it is built.
app.get('/pillars/:key/reference', async (c, next) => {
  const user = c.get('user');
  if (!user.email) return c.json({ error: EMAIL_FIRST_ERROR, reason: 'email' }, 403);
  if (!user.onboarded_at) return c.json({ error: 'Finish setting up first. The 7RP reference opens once your setup is done.' }, 403);
  return next();
});
// The rest of the limits, per person. Same file.
for (const r of ROUTE_LIMITS) if (!isOpenDoor(r.path)) app.on(r.method, r.path, rateLimit(r.limit, r.by, r.when));
app.use('*', objectBodyOnly);

// The Agency team gate: a member working on someone's Agency (the X-Agency-Team header) is checked against their row and the allowlist on
// every request, then acts as the owner with the answer cut down. No header, no change. After the limits, so a member's work counts as theirs.
app.use('/agency', agencyTeamGate);
app.use('/agency/*', agencyTeamGate);

// The student's side of coaching is core, so it is mounted before the rest of /me and never gated.
app.route('/me/coach', myCoach);
// An Agency team member's answers, leaving and a client member's view: core like /me/coach, so a person can always say no or leave.
app.route('/me/teams', myTeams);
app.route('/me/suggestions', mySuggestions);
// A brand's ask onto its team (2026-11-10): the person's yes or no, core like /me/suggestions, so Army being off never stops a no.
app.route('/me/org-invites', myOrgInvites);
// The codes of someone who may make them (an admin, staff, or Inviter): core, so it never depends on an app being on.
app.route('/me/invites', myInvites);
app.route('/me/calendar', calendarMe);
app.route('/me/legal', meLegal);
app.route('/me/activity', activity);
app.route('/me', me);
app.route('/onboarding', onboarding);
app.route('/session', session);
// The band finder (2026-12-01, round 12): core, behind its own gate (a super admin, the pilot, or everyone once Admin opens it), routes/band.ts.
app.route('/band', band);
// The band's path (2026-12-01, round 12, workflow C): Pillars' and Your plan's read, See it, moving on; core, keyed on an open band stage, routes/bandPath.ts.
app.route('/band', bandPath);
app.route('/nodes', nodes);
// A pillar page's 7RP reference (2026-11-30): the founder's table, read only by someone signed in, core (pillarReference.ts).
app.route('/pillars', pillars);
// The Brain dump (2026-11-29) before the rest of Daily, so its paths are never read as one of /today's.
app.route('/today/dump', brainDump);
// The day in your apps (2026-11-29): one fact per app that is on, for one day, for Journal's and Daily's strip. Core and owner only.
app.route('/today/day-links', dayLinks);
// The Done tasks page (2026-11-30): every ticked task by period, with its numbers, filters, sorts and views. Core and owner only.
app.route('/today/done-list', doneList);
app.route('/today', today);
app.route('/time-blocks', timeBlocks);
// Emerging: patterns from the person's own rows, core and owner only (no line in MODULE_FOR_PREFIX).
app.route('/insights', insights);
app.route('/leaderboard', leaderboard);
app.route('/rewards', rewards);
app.route('/cards', cards);
app.route('/discover', discover);
app.route('/wellbeing', wellbeing);
app.route('/fitness', fitness);
// The Journal's morning and evening cards and Your questions (2026-12-01, round 12), before the rest of the Journal so its paths are never read
// as an entry's id. Under /journal, so Journal's switch gates them and their log lines stay private (routes/reflection.ts).
app.route('/journal/reflection', reflection);
app.route('/journal', journal);
app.route('/inbox', inbox);
app.route('/resources', resources);
// Channels sit under their own app, so the module gate reads Community for one and Bond for the other.
app.route('/community/channels', communityChannels);
app.route('/bond/channels', bondChannels);
app.route('/community', community);
// The Companion reads the person's day through the app's own routes, like the assistant, so it gets the app to call into.
app.route('/companion', companionRoutes((req, env, ctx) => app.fetch(req, env, ctx)));
app.route('/search', search);
app.route('/studio', studio);
app.route('/studio', growth);
app.route('/store', store);
app.route('/store', buyer);
// Before `manage`: its staff-only check covers every path under /manage, and a guide's tools answer here first (a creator who holds
// Moderation is a guide, not staff).
app.route('/manage/community', moderate);
app.route('/manage', manage);
app.route('/manage/resources', manageResources);
app.route('/orgs', orgs);
app.route('/army', army);
// A cohort's discussion sits under /school/cohorts, so the module gate reads School for it.
app.route('/school/cohorts', cohortTalk);
app.route('/school', school);
app.route('/work', work);
app.route('/party', party);
app.route('/club', club);
app.route('/win', win);
app.route('/bond', bond);
app.route('/media', media);
app.route('/reminders', reminders);
app.route('/connect', connect);
app.route('/tools', tools);
app.route('/proposals', proposals);
app.route('/support', support);
app.route('/finance', finance);
app.route('/internal', internal);
app.route('/circles', circles);
app.route('/life', life);
app.route('/home', home);
app.route('/reviews/kpis', kpis);
app.route('/reviews', reviews);
app.route('/agency/team', agencyTeam);
app.route('/agency/docs', agencyOther);
app.route('/agency', agency);
app.route('/agency', agencyLife);
app.route('/agency', teamLinkOwner);
app.route('/agency', agencyDocs);
app.route('/market', market);
app.route('/run', run);
app.route('/kyc', kyc);
app.route('/studio', builder);
app.route('/studio', strategist);
// The assistant calls the app's own routes as the person, so it gets the app itself to call into.
app.route('/assistant/feelings', feelings);
app.route('/assistant', assistantRoutes((req, env, ctx) => app.fetch(req, env, ctx)));
app.route('/credits', credits);
app.route('/discounts', discounts);
app.route('/coach', coach);
// All tables (2026-11-13): every list of a person's data as a table, a coach's view of what a student shares, and a super admin's read.
// Edits and archive actions are sent to the app's own routes as the person, so the router gets the app to call into, like the assistant.
app.route('/tables', tablesRoutes((req, env, ctx) => app.fetch(req, env, ctx)));

app.notFound((c) => c.json({ error: 'not found' }, 404));
app.onError((err, c) => {
  const requestId = c.get('requestId') ?? '';
  if (err instanceof HTTPException) return err.getResponse();
  // A body that is not JSON is the sender's mistake, not ours. Its message can quote the start of the body, so it is neither logged nor sent back.
  if (err instanceof SyntaxError) {
    c.set('logNote', `[${requestId}] SyntaxError: a body that is not valid JSON`);
    return c.json({ error: 'that request was not valid JSON', requestId }, 400);
  }
  console.error(requestId, err);
  c.set('logNote', `[${requestId}] ${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`.slice(0, 300));
  // The answer never carries the error's text, a stack or a query: only a plain line and the id to quote.
  return c.json({ error: 'something broke on our side', requestId }, 500);
});

// /go/:code lives outside /api so links stay short. The Worker runs first for /api/* and /go/*.
const root = new Hono<AppEnv>();
root.route('/', go);
root.route('/', app);
// A route that does not exist answers with one plain JSON line, like the rest of the API (the sub-app's own notFound is not inherited when it is mounted).
root.notFound((c) => c.json({ error: 'not found' }, 404));
// The Worker's own pages outside /api (the sitemap, a short link, a page head that failed past its own fallback) answer an error as the
// API does: a plain line and an id to quote, never the error's text (the sub-app's onError covers only /api).
root.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse();
  const requestId = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
  console.error(requestId, err);
  return c.json({ error: 'something broke on our side', requestId }, 500, { 'X-Request-Id': requestId, 'Cache-Control': 'no-store' });
});

/** The words the Worker itself answers with for a page (not an API answer): the same headers as the static files get from _headers. */
function withPageHeaders(res: Response): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(PAGE_HEADERS)) out.headers.set(k, v);
  return out;
}
// One path segment only after /events, /u and /p, as wrangler.jsonc's run_worker_first sends them; a deeper path still goes to the static files.
const GO_PATHS = /^\/(?:go\/|out\/|__scheduled)|^\/$|^\/sitemap\.xml$|^\/events(?:\/[^/]+)?$|^\/u\/[^/]+$|^\/p\/[^/]+$/;

/**
 * Everything the Worker sees. /api/* is the API (its own headers). A path that holds nothing (hidden files, backups, dumps, config) answers 404
 * and never the app shell. The short links, the site home, the events pages, a public page (/u/<handle>) and a product (/p/<id>) are the
 * Worker's own pages, which write their own head (routes/go.ts). Anything else that reached the Worker only because
 * of a "run first" pattern is handed on to the static files.
 */
async function handle(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const { pathname } = new URL(req.url);
  if (pathname === '/api' || pathname.startsWith('/api/')) return root.fetch(req, env, ctx);
  if (blockedPath(pathname)) return withPageHeaders(new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }));
  if (pathname === '/.well-known' || pathname.startsWith('/.well-known/')) return wellKnown(req, env, pathname);
  if (!GO_PATHS.test(pathname) && env.ASSETS) {
    const out = withPageHeaders(await env.ASSETS.fetch(req));
    // A page opened by a key in its address is never listed (TOKEN_PAGE; _headers says the same for the answers the Worker never sees).
    if (TOKEN_PAGE.test(pathname)) out.headers.set('X-Robots-Tag', 'noindex');
    return out;
  }
  return withPageHeaders(await root.fetch(req, env, ctx));
}

/**
 * The files a store app's links are read from (scripts/seo/build-static.mjs writes them only once their values are set, docs/store-porting.md),
 * with their type: the iOS one has no extension, and dist/_headers never applies to an answer the Worker hands on.
 */
const WELL_KNOWN_TYPES: Readonly<Record<string, string>> = Object.assign(Object.create(null) as Record<string, string>, {
  '/.well-known/assetlinks.json': 'application/json',
  '/.well-known/apple-app-site-association': 'application/json',
});

/**
 * /.well-known/* (run first by wrangler.jsonc, 2026-11-29): a file the build wrote there is handed on as it is, and an address with no file
 * answers a real 404, never the app shell the static files give any missing path (not_found_handling): Android's and Apple's checks read a
 * 200 shell as a broken file, and a crawler would list it. The shell is told apart by its type, since nothing kept under /.well-known/ is a
 * page; the conditional headers are dropped so a shell kept from before is never confirmed with a 304.
 */
async function wellKnown(req: Request, env: Env, pathname: string): Promise<Response> {
  const missing = () => withPageHeaders(new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }));
  if (req.method !== 'GET' && req.method !== 'HEAD') return missing();
  if (pathname === '/.well-known/security.txt') {
    const text = securityTxt(env);
    return text ? withPageHeaders(new Response(req.method === 'HEAD' ? null : text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })) : missing();
  }
  if (!env.ASSETS) return missing();
  const headers = new Headers(req.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');
  const res = await env.ASSETS.fetch(new Request(req.url, { method: req.method, headers }));
  if (!res.ok || (res.headers.get('Content-Type') ?? '').includes('text/html')) return missing();
  const out = withPageHeaders(res);
  const type = WELL_KNOWN_TYPES[pathname];
  if (type) out.headers.set('Content-Type', type);
  return out;
}

/** How far ahead security.txt says it expires (RFC 9116 advises under a year): about six months, worked out on each answer. */
const SECURITY_TXT_DAYS = 180;
/**
 * /.well-known/security.txt (2026-12-01, round 12, to-do r3-11): where to report a security problem, built from the business's own email
 * (`BUSINESS_EMAIL`, a Worker variable, never written in code), with `Expires` about six months ahead, `Canonical` from PUBLIC_URL (else
 * https://kreators.app) and `Preferred-Languages: en`. No `Policy:` line until a real disclosure policy exists. Null while the email is unset
 * or not an email, so the address answers a real 404 and never an invented contact.
 */
function securityTxt(env: Env, now = new Date()): string | null {
  const email = (env.BUSINESS_EMAIL ?? '').trim();
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)) return null;
  const base = (env.PUBLIC_URL || 'https://kreators.app').replace(/[\r\n]/g, '').replace(/\/+$/, '');
  const expires = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + SECURITY_TXT_DAYS)).toISOString();
  return [`Contact: mailto:${email}`, `Expires: ${expires}`, 'Preferred-Languages: en', `Canonical: ${base}/.well-known/security.txt`, ''].join('\n');
}

/** One request: the binding gathers independent reads into one round trip (d1Batch.ts). */
const answer =(req: Request, env: Env, ctx: ExecutionContext) => handle(req, { ...env, DB: batchedReads(env.DB) }, ctx);

export default {
  // D1_GUARD is set only on the test server (d1Guard.ts); in production this looks at one property and goes straight to the answer.
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => (env.D1_GUARD ? guardedFetch(req, env, ctx, answer) : answer(req, env, ctx)),
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    // Under the guard the tick is counted, and /__scheduled answers only once it is done.
    if (env.D1_GUARD) {
      const tally = newTally();
      const counted = { ...env, DB: countingD1(env.DB, tally) };
      const done = tick(event, counted).then(() => noteTick(tally, event.cron));
      ctx.waitUntil(done);
      await done;
      return;
    }
    ctx.waitUntil(tick(event, env));
  },
};

function tick(event: ScheduledEvent, env: Env) {
  return (
      runScheduled(env, event.cron)
        .then(async (r) => {
          console.log('scheduled', JSON.stringify(r));
          const did = Object.entries(r).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join(', ');
          // A quiet run leaves no line; one that did something says what, and the old lines are tidied away.
          if (did) await writeLog(env.DB, { level: 'info', area: 'cron', message: did });
        })
        .catch((err) => writeLog(env.DB, { level: 'error', area: 'cron', message: err instanceof Error ? `${err.name}: ${err.message}` : String(err) }))
  );
}
