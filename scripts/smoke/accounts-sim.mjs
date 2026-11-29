// The accounts rules of 2026-11-29 and their review (round 3), with no server: the Worker and the cron bundled by esbuild (as cron-stress.mjs
// does) over every migration in node:sqlite (d1-shim.mjs). Part one runs the cron: the closing mail and its retry, the note a racing use
// takes back, a backlog of deletes, the hourly rewrite of raw session tokens and the sweep of sessions unused for 90 days. Part two runs the
// Worker: every door to an account not open to others (a lead, a tap, the sitemap, buying, booking, an offer, a seat, a club, a coach), a
// closed device account's sign-up, and the races with the cron's delete and with a raw row's rewrite, each made to land at the worst moment.
// Run: node scripts/smoke/accounts-sim.mjs (prints one line a check; exits 1 on any FAIL).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

console.log('-- part one: the cron');
await (async () => {
const { makeD1 } = await import(path.join(ROOT, 'scripts/smoke/d1-shim.mjs'));
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'accounts-sim-cron-'));
const require = createRequire(fs.realpathSync(path.join(ROOT, 'apps/api/node_modules/wrangler/package.json')));
const esbuild = require('esbuild');
await esbuild.build({ absWorkingDir: path.join(ROOT, 'apps/api'), entryPoints: { cron: path.join(ROOT, 'apps/api/src/cron.ts') }, bundle: true, format: 'esm', platform: 'node', target: 'node22', outdir: WORK, splitting: true, outExtension: { '.js': '.mjs' }, external: ['cloudflare:*'], logLevel: 'error', banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
const { runScheduled } = await import(path.join(WORK, 'cron.mjs'));
const d = makeD1(path.join(WORK, 'd.db'));
const mig = path.join(ROOT, 'apps/api/migrations');
d.raw.exec('BEGIN');
for (const f of fs.readdirSync(mig).filter((x) => x.endsWith('.sql')).sort()) d.raw.exec(fs.readFileSync(path.join(mig, f), 'utf8'));
d.raw.exec('COMMIT');
let mail = 'ok';
let mailCalls = 0;
globalThis.fetch = async (url) => {
  if (String(url).includes('resend.com')) {
    mailCalls += 1;
    return new Response('{}', { status: mail === 'ok' ? 200 : 500 });
  }
  throw new Error('no network in the sim');
};
const ok = (name, v, x = '') => {
  console.log(`${v ? 'ok  ' : 'FAIL'} ${name}${v ? '' : ' ' + JSON.stringify(x)}`);
  if (!v) process.exitCode = 1;
};
const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const at = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const hashOf = (t) => `h:${createHash('sha256').update(t).digest('hex')}`;
const ins = d.raw.prepare("INSERT INTO users (id, display_name, created_at, email, handle, friend_code, timezone, onboarded_at, last_active_on, role, leaderboard_opt_in) VALUES (?, ?, ?, ?, ?, ?, 'Asia/Kolkata', ?, ?, 'user', 0)");
const u = (id) => d.raw.prepare('SELECT id, email, inactive_warned_at w, inactive_mailed_at m, closed_at c, closed_why why, last_active_on l, display_name n FROM users WHERE id = ?').get(id);
const run = async (env) => {
  d.stats.trips = 0;
  const r = await runScheduled(env, '* * * * *');
  return { trips: d.stats.trips, r };
};

// ---- accounts 0: no mail set up -> email account warned but never closed; device account closes.
ins.run('e1', 'E1', at(800), 'e1@x.test', 'he1', 'FE1', at(800), day(340));
ins.run('d1', 'D1', at(800), null, 'hd1', 'FD1', at(800), day(340));
let t = await run({ DB: d });
ok('warn: both stamped', u('e1').w && u('d1').w, [u('e1'), u('d1')]);
ok('warn: no mail set up, not marked mailed', u('e1').m === null, u('e1'));
ok('warn: outbox says skipped', d.raw.prepare("SELECT status FROM email_outbox WHERE user_id = 'e1'").get()?.status === 'skipped');
// a month and a day on
d.raw.prepare("UPDATE users SET last_active_on = ?, inactive_warned_at = ? WHERE id IN ('e1','d1')").run(day(370), at(31));
t = await run({ DB: d });
ok('close: device account closed', u('d1').c && u('d1').why === 'inactive', u('d1'));
ok('close: email account never mailed stays open', !u('e1').c, u('e1'));
// mail set up but failing: a retry is tried, fails, stamp moves to now so it waits a day
mail = 'fail';
mailCalls = 0;
t = await run({ DB: d, RESEND_API_KEY: 'k' });
ok('retry: tried once', mailCalls === 1, mailCalls);
ok('retry: failed mail not marked, try moved to now', u('e1').m === null && u('e1').w > at(1) && !u('e1').c, u('e1'));
t = await run({ DB: d, RESEND_API_KEY: 'k' });
ok('retry: not tried again the same day', mailCalls === 1, mailCalls);
// a day on, the provider works
d.raw.prepare("UPDATE users SET inactive_warned_at = ? WHERE id = 'e1'").run(at(1.5));
mail = 'ok';
const before = d.raw.prepare("SELECT body, created_at FROM notifications WHERE user_id = 'e1' AND id LIKE 'inactive-%'").get();
t = await run({ DB: d, RESEND_API_KEY: 'k' });
const e1 = u('e1');
ok('retry: sent and marked', e1.m && e1.m === e1.w && !e1.c, e1);
// (the sim moved last_active_on to make a year pass, so the renewed note has that stretch's id; in life the stretch's day stays put)
const after = d.raw.prepare("SELECT title, created_at, read_at FROM notifications WHERE user_id = 'e1' AND id LIKE 'inactive-%' ORDER BY created_at DESC").get();
ok('retry: note said again with the new day', after && after.created_at > before.created_at && after.read_at === null, [before, after]);
// a month after the mail -> closes
d.raw.prepare("UPDATE users SET inactive_warned_at = ?, inactive_mailed_at = ? WHERE id = 'e1'").run(at(31), at(31));
t = await run({ DB: d, RESEND_API_KEY: 'k' });
ok('close: email account closes a month after its mail', u('e1').c && u('e1').why === 'inactive', u('e1'));

// fresh warning with mail working -> marked at once
ins.run('e2', 'E2', at(800), 'e2@x.test', 'he2', 'FE2', at(800), day(340));
t = await run({ DB: d, RESEND_API_KEY: 'k' });
ok('warn with mail: marked mailed', u('e2').m && u('e2').m === u('e2').w, u('e2'));

// ---- accounts 7: the person comes back between the read and the stamp -> no note
ins.run('e3', 'E3', at(800), null, 'he3', 'FE3', at(800), day(340));
{
  const orig = d.batch.bind(d);
  let fired = false;
  d.batch = async (list) => {
    if (!fired && list.some((s) => /SET inactive_warned_at = \?1 WHERE id = \?2 AND inactive_warned_at IS NULL/.test(s.sql) && s.args[1] === 'e3')) {
      fired = true;
      d.raw.prepare("UPDATE users SET last_active_on = ?, inactive_warned_at = NULL WHERE id = 'e3'").run(day(0));
    }
    return orig(list);
  };
  t = await run({ DB: d });
  d.batch = orig;
  ok('race: stamp missed', fired && !u('e3').w, [fired, u('e3')]);
  ok('race: no closing note left', !d.raw.prepare("SELECT 1 FROM notifications WHERE user_id = 'e3' AND id LIKE 'inactive-%'").get());
}

// ---- accounts 2: a backlog of deletes -> the hourly jobs come back next tick
for (const id of ['g1', 'g2', 'g3']) {
  ins.run(id, id, at(900), null, `h${id}`, `F${id}`, at(900), day(500));
  d.raw.prepare("UPDATE users SET closed_at = ?, closed_why = 'inactive' WHERE id = ?").run(at(40), id);
}
d.raw.exec("DELETE FROM cron_state WHERE key = 'hourly_left'");
t = await run({ DB: d });
const left = d.raw.prepare("SELECT value FROM cron_state WHERE key = 'hourly_left'").get();
const deleted = ['g1', 'g2', 'g3'].filter((id) => u(id).n === 'Deleted member').length;
ok('backlog: one deleted and the hourly jobs asked back', deleted === 1 && left, [deleted, left, t.r]);
t = await run({ DB: d });
t = await run({ DB: d });
ok('backlog: all three gone after three ticks', ['g1', 'g2', 'g3'].every((id) => u(id).n === 'Deleted member'), ['g1', 'g2', 'g3'].map(u));
t = await run({ DB: d });
ok('backlog: cleared, hourly_left gone', !d.raw.prepare("SELECT value FROM cron_state WHERE key = 'hourly_left'").get(), d.raw.prepare('SELECT * FROM cron_state').all());

// ---- accounts 1 / cross 1: raw tokens rewritten to their hash; garbage token goes; evictions too
ins.run('s1', 'S1', at(10), 's1@x.test', 'hs1', 'FS1', at(10), day(0));
ins.run('s2', 'S2', at(10), null, 'hs2', 'FS2', at(10), day(0));
const raws = [];
for (let i = 0; i < 60; i++) {
  const raw = `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, '')}`;
  raws.push(raw);
  d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(raw, i % 2 ? 's1' : 's2', at(5), day(5));
}
d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run('bad token!', 's2', at(5), day(5));
const evRaw = `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, '')}`;
d.raw.prepare('INSERT INTO session_evictions (token, user_id, created_at) VALUES (?, ?, ?)').run(evRaw, 's1', at(1));
d.raw.exec("DELETE FROM cron_state WHERE key = 'hourly_left'");
t = await run({ DB: d });
const rawLeft = () => d.raw.prepare("SELECT COUNT(*) n FROM sessions WHERE token < 'h:'").get().n;
ok('hash: fifty a run, asks to come back', rawLeft() === 11 && d.raw.prepare("SELECT 1 FROM cron_state WHERE key = 'hourly_left'").get(), rawLeft());
t = await run({ DB: d });
ok('hash: all raw rows gone, garbage too', rawLeft() === 0 && !d.raw.prepare("SELECT 1 FROM sessions WHERE token = 'bad token!'").get(), rawLeft());
ok('hash: every raw token now its hash', raws.every((r) => d.raw.prepare('SELECT 1 FROM sessions WHERE token = ?').get(hashOf(r))));
ok('hash: eviction rewritten', d.raw.prepare('SELECT 1 FROM session_evictions WHERE token = ?').get(hashOf(evRaw)) && !d.raw.prepare('SELECT 1 FROM session_evictions WHERE token = ?').get(evRaw));
t = await run({ DB: d });
const quiet = t.trips;
ok('hash: a quiet run reads nothing more', !d.raw.prepare("SELECT 1 FROM cron_state WHERE key = 'hourly_left'").get(), d.raw.prepare('SELECT * FROM cron_state').all());

// ---- accounts 3: idle email sessions swept to evictions as 'expired'; device-only ones kept; a raw idle row hashed first
const idleRaw = `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, '')}`;
d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(hashOf('idle-email'), 's1', at(200), day(91));
d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(idleRaw, 's1', at(200), day(95));
d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(hashOf('edge-email'), 's1', at(200), day(90));
d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(hashOf('idle-device'), 's2', at(200), day(300));
t = await run({ DB: d });
const has = (k) => Boolean(d.raw.prepare('SELECT 1 FROM sessions WHERE token = ?').get(k));
const ev = (k) => d.raw.prepare('SELECT reason FROM session_evictions WHERE token = ?').get(k)?.reason;
ok('idle: 91 days unused on an email account goes, told expired', !has(hashOf('idle-email')) && ev(hashOf('idle-email')) === 'expired');
ok('idle: a raw idle row is hashed, then goes the same hour', !has(idleRaw) && !has(hashOf(idleRaw)) && ev(hashOf(idleRaw)) === 'expired' && !ev(idleRaw));
ok('idle: 90 days exactly stays (sessionIdleEnded says > 90)', has(hashOf('edge-email')));
ok('idle: a device-only session never goes this way', has(hashOf('idle-device')));
ok('quiet tick trips', quiet <= 30, quiet);
console.log('quiet trips', quiet);

})();

console.log('-- part two: the Worker');
await (async () => {
// a closed device account's sign-up, and Sign out everywhere racing a raw row's rewrite.
const { makeD1 } = await import(path.join(ROOT, 'scripts/smoke/d1-shim.mjs'));
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'accounts-sim-worker-'));
const require = createRequire(fs.realpathSync(path.join(ROOT, 'apps/api/node_modules/wrangler/package.json')));
const esbuild = require('esbuild');
await esbuild.build({ absWorkingDir: path.join(ROOT, 'apps/api'), entryPoints: { worker: path.join(ROOT, 'apps/api/src/index.ts') }, bundle: true, format: 'esm', platform: 'node', target: 'node22', outdir: WORK, outExtension: { '.js': '.mjs' }, external: ['cloudflare:*'], logLevel: 'error', banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
const worker = (await import(path.join(WORK, 'worker.mjs'))).default;
const d = makeD1(path.join(WORK, 'd.db'));
for (const f of fs.readdirSync(path.join(ROOT, 'apps/api/migrations')).filter((x) => x.endsWith('.sql')).sort()) d.raw.exec(fs.readFileSync(path.join(ROOT, 'apps/api/migrations', f), 'utf8'));
d.raw.exec("UPDATE signup_settings SET value = '0' WHERE key = 'invite_only'");
const pending = [];
const ctx = { waitUntil: (p) => pending.push(p), passThroughOnException() {} };
const env = { DB: d, ADMIN_KEY: 'k' };
let n = 0;
const call = async (method, p, body, token, root = '/api') => {
  const res = await worker.fetch(new Request(`http://127.0.0.1:8788${root}${p}`, { method, headers: { 'content-type': 'application/json', 'CF-Connecting-IP': `10.8.8.${(n++ % 200) + 1}`, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env, ctx);
  await Promise.all(pending.splice(0));
  const t = await res.text();
  let j;
  try { j = JSON.parse(t); } catch { j = t; }
  return { s: res.status, j };
};
const ok = (name, v, x = '') => {
  console.log(`${v ? 'ok  ' : 'FAIL'} ${name}${v ? '' : ' ' + JSON.stringify(x).slice(0, 400)}`);
  if (!v) process.exitCode = 1;
};
const hashOf = (t) => `h:${createHash('sha256').update(t).digest('hex')}`;
const now = new Date().toISOString();
const PW = 'Meadow-77-pass';
const signup = async (email, name) => (await call('POST', '/auth/signup', { email, password: PW, displayName: name, phone: '+91 98765 43210', birthDate: '1990-01-01', acceptTerms: true })).j;
const close = (id) => d.raw.prepare("UPDATE users SET closed_at = ?, closed_why = 'inactive' WHERE id = ?").run(now, id);
const open = (id) => d.raw.prepare('UPDATE users SET closed_at = NULL, closed_why = NULL WHERE id = ?').run(id);

const A = await signup('seller@x.test', 'Seller');
const B = await signup('buyer@x.test', 'Buyer');
d.raw.prepare(`UPDATE users SET points = 500, modules = '{"party":true,"run":true,"store":true,"coaching":true,"shop":true}', onboarded_at = ? WHERE id IN (?, ?)`).run(now, A.user.id, B.user.id);
const handle = d.raw.prepare('SELECT handle FROM users WHERE id = ?').get(A.user.id).handle;
d.raw.prepare(`UPDATE users SET public_json = '{"pagePublic":true}' WHERE id = ?`).run(A.user.id);
const prod = await call('POST', '/studio/products', { title: 'A guide', status: 'live', pricePoints: 5 }, A.token);
ok('product made', prod.s === 201, prod);
const productId = prod.j.product?.id ?? prod.j.id;
d.raw.prepare("INSERT INTO events (id, title, host_user_id, starts_at, ends_at, created_at, visibility, status) VALUES ('ev1', 'Meet', ?, ?, ?, ?, 'public', 'published')").run(A.user.id, new Date(Date.now() + 864e5).toISOString(), new Date(Date.now() + 2 * 864e5).toISOString(), now);
d.raw.prepare("INSERT INTO run_clubs (id, name, host_user_id, created_at) VALUES ('rc1', 'Club', ?, ?)").run(A.user.id, now);
d.raw.prepare("INSERT INTO preowned_listings (id, seller_id, title, condition, price_cents, created_at, updated_at, status) VALUES ('pl1', ?, 'Cam', 'lightly_used', 1000, ?, ?, 'live')").run(A.user.id, now, now);
d.raw.prepare(`UPDATE users SET permissions = '["coach"]' WHERE id = ?`).run(A.user.id);

// While open, the doors work.
ok('lead open', (await call('POST', `/public/${handle}/lead`, { name: 'V', email: 'v@x.test' })).s === 201);
ok('click open', (await call('POST', `/public/${handle}/click`, { ref: 'x' })).s === 200);
ok('event page open', (await call('GET', '/public/events/ev1')).s === 200);
ok('events list has it', (await call('GET', '/public/events')).j.events?.some?.((e) => e.id === 'ev1'), (await call('GET', '/public/events')).j);
const dir0 = await call('GET', '/coach/directory', undefined, B.token);
ok('directory has the coach', dir0.j.coaches?.some((c) => c.coach.id === A.user.id), dir0);
const sm0 = await call('GET', '/sitemap.xml', undefined, undefined, '');
const ex0 = await call('GET', '/public/explore', undefined, undefined);
ok('explore has the event while open', JSON.stringify(ex0.j).includes('"ev1"'), ex0.s);
ok('sitemap lists the page', typeof sm0.j === 'string' && sm0.j.includes(`/u/${handle}`), [sm0.s, String(sm0.j).slice(0, 200)]);

// Closed: every door refuses, the page reads not open.
close(A.user.id);
const page = await call('GET', `/public/${handle}`);
ok('page reads not open', page.s === 200 && page.j.isPrivate === true, page);
ok('lead refused', (await call('POST', `/public/${handle}/lead`, { name: 'V', email: 'v2@x.test' })).s === 404);
ok('no lead kept', d.raw.prepare("SELECT COUNT(*) n FROM leads WHERE email = 'v2@x.test'").get().n === 0);
ok('click refused', (await call('POST', `/public/${handle}/click`, { ref: 'x' })).s === 404);
const co = await call('POST', `/store/${productId}/checkout`, { pay: 'points' }, B.token);
ok('checkout refused', co.s === 409 && /not open just now/.test(co.j.error), co);
ok('no points moved', d.raw.prepare('SELECT points FROM users WHERE id = ?').get(B.user.id).points === 500);
const rs = await call('POST', '/party/events/ev1/rsvp', {}, B.token);
ok('rsvp refused', rs.s === 409 && /takes no new guests/.test(rs.j.error), rs);
ok('event page not found', (await call('GET', '/public/events/ev1')).s === 404);
ok('events list leaves it out', !(await call('GET', '/public/events')).j.events?.some?.((e) => e.id === 'ev1'));
ok('arrive not found', (await call('POST', '/party/events/ev1/arrive', {}, B.token)).s === 404);
const cj = await call('POST', '/run/clubs/rc1/join', {}, B.token);
ok('club join refused', cj.s === 409 && /no new members/.test(cj.j.error), cj);
const of = await call('POST', '/market/listings/pl1/offers', { cents: 900 }, B.token);
ok('offer refused', of.s === 409, of);
const dir1 = await call('GET', '/coach/directory', undefined, B.token);
ok('directory leaves the coach out', !dir1.j.coaches?.some((c) => c.coach.id === A.user.id), dir1);
const ask = await call('POST', `/coach/ask/${A.user.id}`, {}, B.token);
ok('coach ask refused', ask.s === 409, ask);
const sm1 = await call('GET', '/sitemap.xml', undefined, undefined, '');
ok('sitemap leaves the page out', typeof sm1.j === 'string' && !sm1.j.includes(`/u/${handle}`), String(sm1.j).slice(0, 300));
const ex = await call('GET', '/public/explore', undefined, undefined);
ok('explore leaves the event out', ex.s === 200 && !JSON.stringify(ex.j).includes('"ev1"'), ex.s);

// A device account (no email) reads the same way for a lead.
const dev = (await call('POST', '/auth/anon', {})).j;
const dh = d.raw.prepare('SELECT handle FROM users WHERE id = ?').get(dev.user.id).handle;
d.raw.prepare(`UPDATE users SET public_json = '{"pagePublic":true}' WHERE id = ?`).run(dev.user.id);
ok('device page takes no lead', (await call('POST', `/public/${dh}/lead`, { name: 'V', email: 'v3@x.test' })).s === 404);

// Opened again: everything comes back as it was.
open(A.user.id);
const co2 = await call('POST', `/store/${productId}/checkout`, { pay: 'points' }, B.token);
ok('checkout works again', co2.s === 200 || co2.s === 201, co2);
ok('event page back', (await call('GET', '/public/events/ev1')).s === 200);

// accounts 6: a closed device account signs up -> the same account, opened, with the email.
const dv = (await call('POST', '/auth/anon', {})).j;
d.raw.prepare("UPDATE users SET closed_at = ?, closed_why = 'inactive' WHERE id = ?").run(now, dv.user.id);
const up = await call('POST', '/auth/signup', { email: 'back@x.test', password: PW, phone: '+91 98765 43210', birthDate: '1990-01-01', acceptTerms: true }, dv.token);
const dvRow = d.raw.prepare('SELECT email, closed_at FROM users WHERE id = ?').get(dv.user.id);
ok('closed device signup keeps the account', up.s === 201 && up.j.user?.id === dv.user.id && dvRow.email === 'back@x.test' && dvRow.closed_at === null, [up, dvRow]);
ok('no second account made', d.raw.prepare("SELECT COUNT(*) n FROM users WHERE email = 'back@x.test'").get().n === 1);
// a device account whose delete has begun: a new account, as before
const dz = (await call('POST', '/auth/anon', {})).j;
d.raw.prepare("UPDATE users SET closed_at = ?, closed_why = 'deleting' WHERE id = ?").run(now, dz.user.id);
const up2 = await call('POST', '/auth/signup', { email: 'fresh@x.test', password: PW, phone: '+91 98765 43210', birthDate: '1990-01-01', acceptTerms: true }, dz.token);
ok('deleting device signup makes a new account', up2.s === 201 && up2.j.user?.id !== dz.user.id, up2);

// accounts 5: the cron marks 'deleting' between the sign-in's read and its reopen -> no session.
const C = await signup('gone@x.test', 'Gone');
close(C.user.id);
// Runs `then` once, right after the first query whose words match (alone, or inside a batch): the moment a racing write lands.
const wrap = (match, then) => {
  const origPrepare = d.prepare;
  const origBatch = d.batch;
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    d.prepare = origPrepare;
    d.batch = origBatch;
    then();
  };
  const hook = (st) => {
    for (const m of ['all', 'first', 'run']) {
      const f = st[m].bind(st);
      st[m] = async (...a) => {
        const r = await f(...a);
        fire();
        return r;
      };
    }
    const bind = st.bind.bind(st);
    st.bind = (...a) => hook(bind(...a));
    return st;
  };
  d.prepare = (sql) => (match.test(sql) ? hook(origPrepare(sql)) : origPrepare(sql));
  d.batch = async (list) => {
    const r = await origBatch(list);
    if (list.some((x) => match.test(x.sql))) fire();
    return r;
  };
};
wrap(/^SELECT \* FROM users WHERE email = \?$/, () => d.raw.prepare("UPDATE users SET closed_why = 'deleting' WHERE id = ?").run(C.user.id));
const sessionsBefore = d.raw.prepare('SELECT COUNT(*) n FROM sessions WHERE user_id = ?').get(C.user.id).n;
const si = await call('POST', '/auth/signin', { email: 'gone@x.test', password: PW });
ok('signin racing the delete mark answers no account', si.s === 401 && !si.j.token, si);
ok('no session made', d.raw.prepare('SELECT COUNT(*) n FROM sessions WHERE user_id = ?').get(C.user.id).n === sessionsBefore);
ok('the race really ran (marked deleting before the reopen)', d.raw.prepare('SELECT closed_why w FROM users WHERE id = ?').get(C.user.id).w === 'deleting');
// a closed account signs in normally -> reopened
const D = await signup('back2@x.test', 'Back');
close(D.user.id);
const si2 = await call('POST', '/auth/signin', { email: 'back2@x.test', password: PW });
ok('closed account signs in and opens', si2.s === 200 && si2.j.reopened === true, si2);
// newSession on a deleted husk is refused
d.raw.prepare("UPDATE users SET handle = NULL, display_name = 'Deleted member', email = NULL WHERE id = ?").run(C.user.id);
d.raw.prepare("UPDATE users SET closed_at = NULL, closed_why = NULL WHERE id = ?").run(C.user.id);

// reset racing the delete mark: password unchanged, no session
const E = await signup('reset@x.test', 'Reset');
close(E.user.id);
const tok = 'a'.repeat(64);
d.raw.prepare('INSERT INTO password_resets (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)').run('pr1', E.user.id, createHash('sha256').update(tok).digest('hex'), now, new Date(Date.now() + 6e5).toISOString());
const hashBefore = d.raw.prepare('SELECT password_hash FROM users WHERE id = ?').get(E.user.id).password_hash;
wrap(/^SELECT \* FROM users WHERE id = \?/, () => d.raw.prepare("UPDATE users SET closed_why = 'deleting' WHERE id = ?").run(E.user.id));
const rr = await call('POST', '/auth/reset', { token: tok, password: 'Brand-new-99-pass' });
ok('reset racing the delete mark refused', rr.s === 400 && !rr.j.token, rr);
ok('password unchanged', d.raw.prepare('SELECT password_hash FROM users WHERE id = ?').get(E.user.id).password_hash === hashBefore);

// accounts 4: Sign out everywhere while another device's raw row is rewritten to its hash in between.
const F = await signup('every@x.test', 'Every');
const raw = `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, '')}`;
d.raw.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(raw, F.user.id, now, now.slice(0, 10));
wrap(/^SELECT token FROM sessions WHERE user_id = \?$/, () => d.raw.prepare('UPDATE sessions SET token = ? WHERE token = ?').run(hashOf(raw), raw));
const ev = await call('POST', '/me/sign-out-everywhere', { here: false }, F.token);
const after = await call('GET', '/me', undefined, raw);
ok('sign out everywhere catches a row rewritten in between', ev.s === 200 && after.s === 401 && after.j.reason === 'everywhere', [ev, after]);
ok('the race really ran (row was rewritten, then removed)', !d.raw.prepare('SELECT 1 FROM sessions WHERE token IN (?, ?)').get(raw, hashOf(raw)) && d.raw.prepare("SELECT reason FROM session_evictions WHERE token = ?").get(hashOf(raw))?.reason === 'everywhere');

})();
