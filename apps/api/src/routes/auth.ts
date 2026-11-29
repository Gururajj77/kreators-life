import { Hono } from 'hono';
import { birthDateProblem, deviceDayOr, normalizePhone, passwordProblem, phoneProblem, RELATIONSHIPS, MAX_DEVICES } from '@kreators/shared';
import { limited, limitHit, limitKey, safeEqual, sendEmail, tooMany, track } from '../ops';
import { recordAcceptance } from './legal';
import { isBootstrapAdmin, promoteBootstrapAdmin } from '../admins';
import { INVITE_GATE_LINE, INVITE_UNUSABLE, normalizeInviteCode } from '@kreators/shared/invites';
import { afterInviteJoin, inviteGate, inviteOnly, inviteWorks, payInviteOnSetup, releaseInvite, type GateAnswer } from '../invites';
import { LIMITS } from '../limits';
import type { AppEnv, UserRow } from '../env';
import { DELETED_NAME_PROBLEM, getUser, isDeletedName, newFriendCode, newHandle, newId, nowIso, randomCode, sessionUser, toUser } from '../db';
import { asStoredHash, bearerOf, reopenAccount, sessionKey, sessionRow } from '../sessions';

export const auth = new Hono<AppEnv>();

const enc = new TextEncoder();

export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 }, key, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

export { safeEqual };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 254;

/** 16 random bytes as hex: the salt under a password. */
export function randomHex(bytes = 16): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
}
// A salt and hash for a password nobody has, so an unknown email takes as long to answer as a wrong password.
const DECOY_SALT = 'decoy-salt-for-unknown-emails';

/** A session was not made: the account was closed or deleted between the checks and the insert (inactivity.ts runs beside the doors). */
export class SessionRefused extends Error {}

/**
 * The one place a session is made. The browser gets the token; the database keeps only its hash (sessions.ts). Making one is a use of
 * the account, so its last day of use moves to today and any warning that it is about to close is cleared, in the same round trip. The
 * insert asks that the account is open and not deleted in the same statement (a deleted member has no handle), so a sign-in that raced the
 * cron's close or delete never leaves a session on it: `SessionRefused` is thrown, and the door answers as for no account.
 */
export async function newSession(db: D1Database, userId: string): Promise<string> {
  const token = `${newId()}${newId().replace(/-/g, '')}`;
  const key = (await sessionKey(token)) as string;
  const now = nowIso();
  const today = now.slice(0, 10);
  const [made] = await db.batch([
    db.prepare('INSERT INTO sessions (token, user_id, created_at, last_seen_at) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM users WHERE id = ?2 AND closed_at IS NULL AND handle IS NOT NULL)').bind(key, userId, now, today),
    db.prepare('UPDATE users SET last_active_on = ?1, inactive_warned_at = NULL, inactive_mailed_at = NULL WHERE id = ?2 AND closed_at IS NULL AND handle IS NOT NULL AND (last_active_on IS NULL OR last_active_on < ?1 OR inactive_warned_at IS NOT NULL)').bind(today, userId),
  ]);
  if ((made?.meta.changes ?? 0) !== 1) throw new SessionRefused('that account is closed');
  // At most MAX_DEVICES at once: the oldest give way. Their tokens are kept for a while, as hashes, so that device can be told why it was signed out.
  const extra = await db
    .prepare('SELECT token FROM sessions WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT -1 OFFSET ?')
    .bind(userId, MAX_DEVICES)
    .all<{ token: string }>();
  if (extra.results.length > 0) {
    const gone = await Promise.all(extra.results.map(async (r) => ({ stored: r.token, hash: await asStoredHash(r.token) })));
    await db.batch(
      gone.flatMap((r) => [
        db.prepare('INSERT OR IGNORE INTO session_evictions (token, user_id, created_at) VALUES (?, ?, ?)').bind(r.hash, userId, now),
        // Both forms: a raw row read here may be rewritten to its hash before this lands (its own first use, or the cron's hashOldSessions).
        db.prepare('DELETE FROM sessions WHERE user_id = ? AND token IN (?, ?)').bind(userId, r.stored, r.hash),
      ]),
    );
  }
  return token;
}

/** What a refused new account hears: no code at all, or a code that does not work (one answer for every reason). */
const gateRefusal = (g: Extract<GateAnswer, { ok: false }>) => (g.reason === 'invite' ? { error: INVITE_GATE_LINE, reason: 'invite' } : { error: INVITE_UNUSABLE, reason: 'invite-unusable' });

// Anonymous device session. Progress lives on the device until an email is attached. While Invite only is on (Admin, Invites) it is a new
// account, so it needs a code that works: claimed before the account is made, given back if making it fails, and the account is credited
// to the code's maker (an invite beats a ref).
auth.post('/anon', async (c) => {
  const db = c.env.DB;
  const id = newId();
  const now = nowIso();
  const body = await c.req.json<{ ref?: string; invite?: string }>().catch(() => ({}) as { ref?: string; invite?: string });
  const gate = await inviteGate(db, body.invite, id);
  if (!gate.ok) return c.json(gateRefusal(gate), 403);
  const ref = gate.referral ?? (typeof body.ref === 'string' && body.ref.trim() ? body.ref.trim().toUpperCase().slice(0, 12) : null);
  try {
    await db.batch([
      // Off the leaderboard until the person says yes (Help and the privacy page promise an opt-in); the column's old default is 1.
      db.prepare('INSERT INTO users (id, created_at, referral_code, referred_by, handle, friend_code, leaderboard_opt_in) VALUES (?, ?, ?, ?, ?, ?, 0)').bind(id, now, randomCode(), ref, newHandle(), newFriendCode()),
      ...RELATIONSHIPS.map((r) =>
        db.prepare('INSERT INTO relationship_scores (user_id, relationship, score, xp) VALUES (?, ?, 0, 0)').bind(id, r.key),
      ),
    ]);
  } catch (e) {
    if (gate.invite) await releaseInvite(db, gate.invite.code, id);
    throw e;
  }
  if (gate.invite) await afterInviteJoin(db, gate.invite);
  const token = await newSession(db, id);
  const user = await getUser(db, id);
  return c.json({ token, user: user ? toUser(user) : null }, 201);
});

// Attach an email and password to the current device session, so progress
// survives a new phone. Without a session, it creates a fresh account.
auth.post('/signup', async (c) => {
  const db = c.env.DB;
  const body = await c.req.json<{ email?: string; password?: string; displayName?: string; phone?: string; birthDate?: string; acceptTerms?: boolean; invite?: string; today?: string }>().catch(() => ({}) as Record<string, never>);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!EMAIL_RE.test(email) || email.length > EMAIL_MAX) return c.json({ error: 'that email does not look right' }, 400);
  // The box next to the button: the terms are agreed to on purpose, never by default.
  if (body.acceptTerms !== true) return c.json({ error: 'tick the box to agree to the terms of use and the privacy policy' }, 400);
  const weak = passwordProblem(password, email);
  if (weak) return c.json({ error: weak.charAt(0).toLowerCase() + weak.slice(1) }, 400);
  // A phone number and a date of birth, both required; nobody under MIN_AGE gets an account.
  const phoneBad = phoneProblem(typeof body.phone === 'string' ? body.phone : '');
  if (phoneBad) return c.json({ error: phoneBad.charAt(0).toLowerCase() + phoneBad.slice(1) }, 400);
  const phone = normalizePhone(body.phone as string);
  const birthDate = typeof body.birthDate === 'string' ? body.birthDate.trim() : '';
  // Age on the person's own day (2026-11-29): the device's date when it is within a day of the server's, so just past midnight in India
  // nobody is a day younger than they are; anything else the device sends is not trusted.
  const ageBad = birthDateProblem(birthDate, deviceDayOr(body.today, nowIso().slice(0, 10)));
  if (ageBad) return c.json({ error: ageBad.charAt(0).toLowerCase() + ageBad.slice(1) }, 400);
  let user = await sessionUser(c);
  if (!user) {
    // A device-only account closed after a year unused (inactivity.ts) whose device signs up: the email goes onto that account, opened again
    // with nothing lost, as its "Open my account again" would, never onto a new one that leaves it to be deleted at the end of its month. The
    // session is the proof, as on POST /auth/reopen. Once its delete has begun ('deleting') it is gone, and a new account is made as before.
    const bearer = bearerOf(c.req.header('Authorization'));
    const key = bearer ? await sessionKey(bearer) : null;
    const held = key ? await sessionRow(db, key, bearer) : null;
    if (held?.closed_at && !held.email && held.closed_why === 'inactive' && (await reopenAccount(db, held.id))) user = await getUser(db, held.id);
  }
  if (user && user.email) user = null; // already an account; make a new one rather than overwrite
  // A new account while Invite only is on: the code is looked at first (the safety review, 2026-11-10), before "that email already has
  // an account" and before the password is hashed, so without a code that works this door says nothing about who has an account and
  // costs no hashing. The code is only used further down, once the account is about to be made.
  if (!user && !isBootstrapAdmin(c.env, email) && (await inviteOnly(db))) {
    if (typeof body.invite !== 'string' || body.invite.trim() === '') return c.json(gateRefusal({ ok: false, reason: 'invite' }), 403);
    const code = normalizeInviteCode(body.invite);
    if (!code || !(await inviteWorks(db, code))) return c.json(gateRefusal({ ok: false, reason: 'invite-unusable' }), 403);
  }
  const taken = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first<{ id: string }>();
  if (taken) return c.json({ error: 'that email already has an account. Sign in instead.' }, 409);

  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 40) : '';
  if (isDeletedName(displayName)) return c.json({ error: DELETED_NAME_PROBLEM }, 400);

  let token: string;
  if (user) {
    await db
      .prepare('UPDATE users SET email = ?, password_hash = ?, password_salt = ?, phone = ?, birth_date = ?, display_name = CASE WHEN display_name = \'\' THEN ? ELSE display_name END WHERE id = ?')
      .bind(email, hash, salt, phone, birthDate, displayName, user.id)
      .run();
    // A device account that joined with a code and finished setup before it had an email: the referral pays now (invites.ts).
    await payInviteOnSetup(db, user.id);
    token = (c.req.header('Authorization') ?? '').slice(7).trim();
  } else {
    // A new account: while Invite only is on it needs a code that works, claimed before the account is made. A founder's address passes
    // with no code and never uses one (ADMIN_EMAILS), so the founders can never be locked out. Adding an email to a device session
    // (above) needs none: that account already exists.
    const id = newId();
    const now = nowIso();
    const gate = await inviteGate(db, body.invite, id, isBootstrapAdmin(c.env, email));
    if (!gate.ok) return c.json(gateRefusal(gate), 403);
    try {
      await db.batch([
        // Off the leaderboard until the person opts in, as above.
        db
          .prepare('INSERT INTO users (id, created_at, email, password_hash, password_salt, display_name, referral_code, referred_by, phone, birth_date, handle, friend_code, leaderboard_opt_in) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)')
          .bind(id, now, email, hash, salt, displayName, randomCode(), gate.referral, phone, birthDate, newHandle(), newFriendCode()),
        ...RELATIONSHIPS.map((r) =>
          db.prepare('INSERT INTO relationship_scores (user_id, relationship, score, xp) VALUES (?, ?, 0, 0)').bind(id, r.key),
        ),
      ]);
    } catch (e) {
      if (gate.invite) await releaseInvite(db, gate.invite.code, id);
      throw e;
    }
    if (gate.invite) await afterInviteJoin(db, gate.invite);
    user = await getUser(db, id);
    token = await newSession(db, id);
  }
  if (user) await promoteBootstrapAdmin(db, c.env, { ...user, email });
  if (user) await recordAcceptance(db, user.id, 'signup');
  const fresh = user ? await getUser(db, user.id) : null;
  if (user) await track(c.env.DB, user.id, 'creator_signed_up', { method: 'email' });
  return c.json({ token, user: fresh ? toUser(fresh) : null }, 201);
});

auth.post('/signin', async (c) => {
  const db = c.env.DB;
  const body = await c.req.json<{ email?: string; password?: string }>().catch(() => ({}) as Record<string, never>);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const wrong = { error: 'no account with that email and password' };
  if (!EMAIL_RE.test(email) || email.length > EMAIL_MAX || !password || password.length > 1024) return c.json(wrong, 401);
  // One account can only be tried so often, whatever the address it is tried from. The words say how long (`tooMany`), and a refusal far past
  // the limit leaves no line in Logs, as on every other limit.
  const emailHit = await limitHit(db, `signin-email:${await limitKey(c.env, email)}`, LIMITS.signinEmail.max, LIMITS.signinEmail.windowSec);
  if (emailHit !== 'ok') {
    if (emailHit === 'flood') c.set('logSkip', true);
    return tooMany(c, LIMITS.signinEmail.windowSec);
  }
  const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>();
  if (!user || !user.password_hash || !user.password_salt) {
    await hashPassword(password, DECOY_SALT);
    return c.json(wrong, 401);
  }
  const hash = await hashPassword(password, user.password_salt);
  if (!safeEqual(hash, user.password_hash)) return c.json(wrong, 401);
  // An account closed after a year unused (inactivity.ts) opens again on a sign-in, with nothing lost, until its month is over and the
  // delete has begun: then it answers as an account that is not here.
  if (user.closed_why === 'deleting') return c.json(wrong, 401);
  // The row was read before the hashing above, and the cron may have begun the delete since: a reopen that missed is read again, and passes
  // only when another sign-in opened it at the same moment. The session's own insert asks once more (`SessionRefused`).
  const reopened = user.closed_at ? await reopenAccount(db, user.id) : false;
  if (user.closed_at && !reopened) {
    const now = await getUser(db, user.id);
    if (!now || now.closed_at || now.email !== user.email) return c.json(wrong, 401);
  }
  let token: string;
  try {
    token = await newSession(db, user.id);
  } catch (e) {
    if (e instanceof SessionRefused) return c.json(wrong, 401);
    throw e;
  }
  const promoted = await promoteBootstrapAdmin(db, c.env, user);
  const fresh = promoted || reopened ? await getUser(db, user.id) : user;
  return c.json({ token, user: toUser(fresh ?? user), ...(reopened ? { reopened: true } : {}) });
});

const RESET_MINUTES = 30;

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Forgot the password: an email in, a one-time reset link out. The answer is the same whether or not
// the email has an account, so this cannot be used to find out who is here.
auth.post('/forgot', async (c) => {
  const db = c.env.DB;
  const body = await c.req.json<{ email?: string }>().catch(() => ({}) as { email?: string });
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > EMAIL_MAX) return c.json({ error: 'that email does not look right' }, 400);
  if (await limited(db, `forgot-email:${await limitKey(c.env, email)}`, LIMITS.forgotEmail.max, LIMITS.forgotEmail.windowSec)) return c.json({ ok: true, minutes: RESET_MINUTES });
  const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>();
  if (user && user.password_hash) {
    // The link is built from the site's own configured address, never from the Host header of the request. (Without PUBLIC_URL, as in local development, the request's own origin is the only choice left.)
    const base = (c.env.PUBLIC_URL ?? '').trim().replace(/\/+$/, '') || new URL(c.req.url).origin;
    // After the answer (2026-11-29, as the waitlist does): a known account and an unknown email answer at the same moment, so the time says
    // nothing about who is here. The reset row and the mail still happen; a failed mail was never told to the caller.
    const after = (async () => {
      const now = new Date();
      const token = randomHex(32);
      await db.batch([
        db.prepare('UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL').bind(now.toISOString(), user.id),
        db.prepare('INSERT INTO password_resets (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)').bind(newId(), user.id, await sha256Hex(token), now.toISOString(), new Date(now.getTime() + RESET_MINUTES * 60_000).toISOString()),
      ]);
      const link = `${base}/signin/reset?token=${token}`;
      await sendEmail(db, c.env, {
        private: true,
        userId: user.id,
        to: email,
        subject: 'Reset your kreators.app password',
        body: `Tap this link to choose a new password. It works once, for ${RESET_MINUTES} minutes.\n\n${link}\n\nIf you did not ask for it, ignore this mail. Your password stays as it is.`,
      });
    })().catch(() => undefined);
    try {
      c.executionCtx.waitUntil(after);
    } catch {
      await after;
    }
  }
  return c.json({ ok: true, minutes: RESET_MINUTES });
});

// The reset link lands here with the new password. The token is claimed first, every session is
// signed out, and the person comes back in with a fresh one.
auth.post('/reset', async (c) => {
  const db = c.env.DB;
  const body = await c.req.json<{ token?: string; password?: string }>().catch(() => ({}) as { token?: string; password?: string });
  const raw = typeof body.token === 'string' ? body.token.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const gone = { error: 'that link has expired or was already used. Ask for a new one.' };
  if (!/^[0-9a-f]{64}$/.test(raw)) return c.json(gone, 400);
  const now = nowIso();
  const row = await db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').bind(await sha256Hex(raw)).first<{ id: string; user_id: string; expires_at: string; used_at: string | null }>();
  if (!row || row.used_at || row.expires_at < now) return c.json(gone, 400);
  const user = await getUser(db, row.user_id);
  if (!user || !user.email || user.closed_why === 'deleting') return c.json(gone, 400);
  const weak = passwordProblem(password, user.email);
  if (weak) return c.json({ error: weak.charAt(0).toLowerCase() + weak.slice(1) }, 400);
  const claimed = await db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ? AND used_at IS NULL').bind(now, row.id).run();
  if (!claimed.meta.changes) return c.json(gone, 400);
  // A reset is a sign-in, so an account closed after a year unused opens again here, before the password changes: one the cron began to
  // delete since the read above keeps its password and hears the link no longer works (another reset opening it at once still passes).
  if (user.closed_at && !(await reopenAccount(db, user.id))) {
    const fresh = await getUser(db, user.id);
    if (!fresh || fresh.closed_at || fresh.email !== user.email) return c.json(gone, 400);
  }
  const salt = randomHex(16);
  const [changed] = await db.batch([
    db.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ? AND closed_at IS NULL AND email = ?').bind(await hashPassword(password, salt), salt, user.id, user.email),
    db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
  ]);
  if ((changed?.meta.changes ?? 0) !== 1) return c.json(gone, 400);
  // A short note that the password changed, so a change nobody asked for is noticed. A failed mail never stops the reset.
  await sendEmail(db, c.env, { userId: user.id, to: user.email, subject: 'Your kreators.app password was changed', body: 'Your password was just changed and every device was signed out.\n\nIf this was you, there is nothing to do. If it was not, reset your password again from the sign-in page and write to us.' }).catch(() => undefined);
  let token: string;
  try {
    token = await newSession(db, user.id);
  } catch (e) {
    if (e instanceof SessionRefused) return c.json(gone, 400);
    throw e;
  }
  const fresh = await getUser(db, user.id);
  return c.json({ token, user: fresh ? toUser(fresh) : null });
});

auth.post('/signout', async (c) => {
  const token = bearerOf(c.req.header('Authorization'));
  const key = token ? await sessionKey(token) : null;
  if (key) await c.env.DB.prepare('DELETE FROM sessions WHERE token IN (?1, ?2)').bind(key, token).run();
  return c.json({ ok: true });
});

// A device-only account closed after a year unused (inactivity.ts) opens again from the device that holds its session: the session is its
// only way in, so it was kept. Within the month after it closed, with nothing lost. An account with an email signs in instead (the
// password is the proof); one whose month is over is being deleted. Its own limit, per address (`reopen`).
auth.post('/reopen', async (c) => {
  const db = c.env.DB;
  const token = bearerOf(c.req.header('Authorization'));
  const key = token ? await sessionKey(token) : null;
  const row = key ? await sessionRow(db, key, token) : null;
  if (!row) return c.json({ error: 'unauthorized' }, 401);
  if (!row.closed_at) return c.json({ ok: true, reopened: false });
  if (row.email) return c.json({ error: 'Sign in with your email and password to open your account again.', reason: 'signin' }, 403);
  if (row.closed_why !== 'inactive') return c.json({ error: 'This account was closed more than a month ago, so it is being deleted.' }, 410);
  const reopened = await reopenAccount(db, row.id);
  if (reopened) await db.prepare('UPDATE sessions SET token = ?1, last_seen_at = ?2 WHERE token = ?3').bind(key, nowIso().slice(0, 10), row.session_key).run();
  const fresh = await getUser(db, row.id);
  return c.json({ ok: true, reopened, user: fresh ? toUser(fresh) : null });
});
