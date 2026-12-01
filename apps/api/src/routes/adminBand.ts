import { Hono } from 'hono';
import type { RelationshipKey } from '@kreators/shared';
import {
  bandOpenWhy,
  isBandKey,
  slotOf,
  type BandHow,
  type BandPerson,
  type BandPilotPage,
  type BandPilotPerson,
  type BandReady,
  type BandSettingsView,
  type BandSibling,
  type BandWordReview,
  type BandWordRow,
  type BandWordsPage,
  type BankKey,
  type PilotCheckState,
} from '@kreators/shared/band';
import type { AppEnv, UserRow } from '../env';
import { isBootstrapAdmin } from '../admins';
import { answersOf, BAND_FLOW_READY, bankHash } from '../band';
import { BAND_NEITHER, BAND_WORD_STEPS, BAND_WORDS, bandWord, bandWordStep, type BandWord } from '../bandWords';
import { contentWords } from '../bandOverlap';
import { audit, DELETED_NAME, findPerson, liveUser, nameOf, nowIso, objectBody, str } from '../db';

/**
 * Admin, Band finder (2026-12-01, round 12 workflow B; the founder's answer 5: "nothing reaches everyone until he has read every line and
 * 8 of 10 people he coached match his own read"). Three parts, for a super admin signed in with a real session only (never the shared key):
 * - the words: every line of the bank (apps/api/src/bandWords.ts) grouped by step and band, the column it came from, the same slot in the
 *   other bands beside it, a review (OK, or Change with a note) held with the hash of what was read, so a line changed since reads as unread;
 *   only a founder's OK counts toward opening;
 * - the pilot: people the founder coached, each with his own read of their band; a person is counted only after their own yes and only on
 *   their first band check since they were added (or asked again) that was served the bank's current pick lines;
 * - the switch "Open the band finder to everyone", refused until the flow is built, every line is OK and 8 in every 10 pilot findings match.
 * The words reach only this page (no-store, as every authenticated answer). Audit lines never hold a band, a read or a finding: the pilot
 * row holds the read and goes with the person's account.
 */
export const adminBand = new Hono<AppEnv>();

const ONLY_SESSION = 'Only a super admin who is signed in can open the band finder tools. The admin key cannot.';
const NOBODY = 'We could not find that person.';
const NOT_ON = 'They are not on the pilot.';

// The door: a super admin's own session. admin.ts's door lets the shared key through and sets the user only from a session, so the key alone
// has no user here (the pattern of POST /admin/listings/event/:id/cancel).
adminBand.use('*', async (c, next) => {
  const user = c.get('user');
  if (user?.role !== 'admin') return c.json({ error: ONLY_SESSION }, 403);
  await next();
});

const founderOf = (env: { ADMIN_EMAILS?: string }, user: UserRow | undefined) => isBootstrapAdmin(env, user?.email);

// ---------------------------------------------------------------- hashes of the lines, kept for the isolate (the bank changes only with a deploy)
const enc = new TextEncoder();
async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** One line's hash: every part a person reads or the page shows, so a change to any of them reads as unread again. */
const lineHash = (w: BandWord) => sha256Hex(JSON.stringify([w.key, w.text, w.choices ?? null, w.follow ?? null, w.from, w.safety ?? null, w.skip ?? null, w.skipReason ?? null]));
let kept: Promise<Map<string, string>> | null = null;
function lineHashes(): Promise<Map<string, string>> {
  kept ??= Promise.all(BAND_WORDS.map(async (w) => [w.key, await lineHash(w)] as const)).then(
    (pairs) => new Map(pairs),
    (e: unknown) => {
      kept = null;
      throw e;
    },
  );
  return kept;
}
/** The hash of each bank's pick lines now (band.ts' bankHash, the one a band check keeps as `words_hash`). */
async function pickHashes(): Promise<Record<BankKey, string>> {
  const [a, b] = await Promise.all([bankHash('a'), bankHash('b')]);
  return { a, b };
}

// ---------------------------------------------------------------- the reads
interface ReviewRow { key: string; status: 'ok' | 'change'; note: string; hash: string; founder: number; reviewer_id: string | null; reviewed_at: string; reviewer_name: string | null }
const REVIEWS_SQL = 'SELECT w.key, w.status, w.note, w.hash, w.founder, w.reviewer_id, w.reviewed_at, r.display_name AS reviewer_name FROM band_word_reviews w LEFT JOIN users r ON r.id = w.reviewer_id';

interface PilotRow {
  user_id: string; read: string; since: string; agreed_at: string | null; added_at: string;
  display_name: string; handle: string | null; avatar_url: string | null;
  c_id: string | null; c_bank: string | null; c_hash: string | null; c_finding: string | null; c_confirmed: string | null; c_how: string | null; c_ranking: string | null;
  /** Rule 2 (round 12 C): the answers' keys, read only for the picks-only finding and whether the own answer agreed; never a line. */
  c_rule: number | null; c_answers: string | null;
}
/**
 * Every pilot person with their first band check since `since` (through band_checks_user), newest added first. A person who has not said yes
 * yet has no check read at all (`p.agreed_at IS NOT NULL` in the join), so nothing of theirs reaches the team before their yes. Never their
 * picks (2026-12-01, fix-b2: PILOT_ASK says "Never the lines you pick"), so the check's `picks_json` is not even read here.
 */
const PILOT_SQL = `SELECT p.user_id, p.read, p.since, p.agreed_at, p.added_at, u.display_name, u.handle, u.avatar_url,
  c.id AS c_id, c.bank AS c_bank, c.words_hash AS c_hash, c.finding AS c_finding, c.confirmed AS c_confirmed, c.how AS c_how, c.ranking_json AS c_ranking,
  c.rule AS c_rule, c.answers_json AS c_answers
  FROM band_pilot p JOIN users u ON u.id = p.user_id
  LEFT JOIN band_checks c ON p.agreed_at IS NOT NULL AND c.id = (SELECT b.id FROM band_checks b WHERE b.user_id = p.user_id AND b.created_at >= p.since ORDER BY b.created_at, b.id LIMIT 1)
  WHERE ${liveUser('u')}`;
/** The pilot list shows the newest 200 added (the founder's pilot is ten or twenty people); the counts read the same rows. */
const PILOT_MAX = 200;

const readReviews = (db: D1Database) => db.prepare(REVIEWS_SQL).all<ReviewRow>();
const readPilot = (db: D1Database, userId?: string) =>
  userId
    ? db.prepare(`${PILOT_SQL} AND p.user_id = ?`).bind(userId).all<PilotRow>()
    : db.prepare(`${PILOT_SQL} ORDER BY p.added_at DESC, p.user_id LIMIT ?`).bind(PILOT_MAX).all<PilotRow>();

// ---------------------------------------------------------------- the pilot
const asBand = (v: unknown): RelationshipKey | null => (isBandKey(v) ? v : null);
const asHow = (v: unknown): BandHow | null => (v === 'yes' || v === 'alternative' || v === 'picked' ? v : null);
const asBank = (v: unknown): BankKey | null => (v === 'a' || v === 'b' ? v : null);
function asRanking(raw: string | null): RelationshipKey[] | null {
  try {
    const v: unknown = JSON.parse(raw ?? 'null');
    return Array.isArray(v) && v.every(isBandKey) ? v : null;
  } catch {
    return null;
  }
}
const toPerson = (u: { id: string; display_name: string; handle: string | null; avatar_url: string | null }): BandPerson => ({ userId: u.id, name: nameOf(u), handle: u.handle || null, avatarUrl: u.avatar_url || null });

/** What a pilot row shows: `asked` reads nothing more; `older` was served other pick lines than the bank's now, so it is not counted. */
function pilotPerson(r: PilotRow, hashes: Record<BankKey, string>): BandPilotPerson {
  const read = asBand(r.read) ?? 'self';
  const base = { ...toPerson({ id: r.user_id, display_name: r.display_name, handle: r.handle, avatar_url: r.avatar_url }), read, addedAt: r.added_at, since: r.since, agreed: Boolean(r.agreed_at) };
  const none = { finding: null, confirmed: null, how: null, match: null, ranking: null, picksOnly: null, picksOnlyMatch: null, own: null };
  const bank = asBank(r.c_bank);
  const finding = asBand(r.c_finding);
  let state: PilotCheckState = 'counted';
  if (!r.agreed_at) state = 'asked';
  else if (!r.c_id || !bank || !finding) state = 'none';
  else if (r.c_hash !== hashes[bank]) state = 'older';
  if (state !== 'counted' || !bank || !finding) return { ...base, state, ...none };
  const match = finding === read;
  // Rule 2: the picks alone, and whether the own answer agreed with the finding (keys and flags only; answersOf never returns a line).
  const ans = r.c_rule === 2 ? answersOf({ answers_json: r.c_answers }) : null;
  const picksOnly = asBand(ans?.picksOnly);
  const own: BandPilotPerson['own'] = !ans ? null : ans.fromOwn ? 'finding' : ans.agreeWith ? 'agreed' : 'differed';
  return { ...base, state, finding, confirmed: asBand(r.c_confirmed), how: asHow(r.c_how), match, ranking: match ? null : asRanking(r.c_ranking), picksOnly, picksOnlyMatch: picksOnly ? picksOnly === read : null, own };
}
// No pick tally (2026-12-01, fix-b2): the team never sees the lines a pilot person picked, not even as counts per line.

// ---------------------------------------------------------------- the words page
/** A line's bank, when its step has two (`t.a.3.parent_child`, `s.b`, `m.a.self.2`), else null. */
function bankOf(key: string): BankKey | null {
  const [head, second] = key.split('.');
  // The this-or-that and scale lines are banked too (2026-12-01, round 12 C), so "Closest other band" compares them within their own bank.
  return (head === 't' || head === 's' || head === 'm' || head === 'pr' || head === 'sc') && (second === 'a' || second === 'b') ? second : null;
}
/** Everything an item shows, for "Closest other band": the text, its choices (not the shared Neither) and its question. */
const fullText = (w: BandWord) => [w.text, ...(w.choices ?? []).filter((c) => c !== BAND_NEITHER), w.follow ?? ''].join(' ');
const shape = (key: string) => key.split('.').length;

function review(r: ReviewRow | undefined, hash: string): BandWordReview | null {
  if (!r) return null;
  const gone = !r.reviewer_id || r.reviewer_name === null || r.reviewer_name === DELETED_NAME;
  return { status: r.status === 'ok' ? 'ok' : 'change', note: r.note, reviewedAt: r.reviewed_at, current: r.hash === hash, founder: r.founder === 1, reviewer: gone ? 'A former admin' : nameOf({ display_name: r.reviewer_name ?? '' }) };
}
const counts = (r: BandWordReview | null) => Boolean(r && r.status === 'ok' && r.current && r.founder);

/** What a row holds that only the bank decides (its hash, slot, siblings and closest line): worked out once for the isolate, since the bank
 *  changes only with a deploy, so a request pays only for the reviews and the pilot (Workers Free's CPU limit). */
type StaticRow = Omit<BandWordRow, 'review'>;
let staticKept: Promise<StaticRow[]> | null = null;
function staticRows(): Promise<StaticRow[]> {
  staticKept ??= lineHashes().then(
    (hashes) => {
      // Each item's step, bank, slot, kind of key and content words, read once.
      const meta = BAND_WORDS.map((w) => ({ w, step: bandWordStep(w.key) ?? 'sets', bank: bankOf(w.key), slot: slotOf(w.key, w.band), shape: shape(w.key), words: contentWords(fullText(w)) }));
      const bySlot = new Map<string, typeof meta>();
      for (const m of meta) if (m.slot && m.w.band) bySlot.set(m.slot, [...(bySlot.get(m.slot) ?? []), m]);
      return meta.map(({ w, step, bank, slot, shape: kind, words }): StaticRow => {
        // Siblings: a set line's two set-mates, then the other bands' lines of the same slot, then (a set line) the other bands' set lines of
        // the same bank written from a column it shares. Each key once, the first reason it is listed winning.
        const siblings: BandSibling[] = [];
        const seen = new Set<string>([w.key]);
        const sib = (o: BandWord, same: BandSibling['same']) => {
          if (seen.has(o.key)) return;
          seen.add(o.key);
          siblings.push({ key: o.key, band: o.band, text: o.text, same });
        };
        const setLine = /^t\.[ab]\.[1-7]\./.exec(w.key);
        if (setLine) for (const m of meta) if (m.w.key.startsWith(setLine[0])) sib(m.w, 'set');
        if (slot && w.band) for (const m of bySlot.get(slot) ?? []) if (m.w.band !== w.band) sib(m.w, 'slot');
        if (setLine && w.band)
          for (const m of meta) if (m.w.band && m.w.band !== w.band && m.step === 'sets' && m.bank === bank && m.w.from.some((f) => w.from.includes(f))) sib(m.w, 'column');
        // The other band's line of the same step, bank and kind of key sharing the most content words; none when no line shares two.
        let closest: BandWordRow['closest'] = null;
        if (w.band)
          for (const m of meta) {
            if (!m.w.band || m.w.band === w.band || m.step !== step || m.bank !== bank || m.shape !== kind) continue;
            const shared = [...words].filter((x) => m.words.has(x));
            if (shared.length >= 2 && shared.length > (closest?.shared.length ?? 1)) closest = { key: m.w.key, band: m.w.band, shared };
          }
        return {
          key: w.key,
          step,
          band: w.band,
          slot,
          text: w.text,
          ...(w.choices ? { choices: w.choices } : {}),
          ...(w.follow ? { follow: w.follow } : {}),
          from: [...w.from],
          ...(w.safety ? { safety: w.safety } : {}),
          ...(w.skip ? { skip: true as const, skipReason: w.skipReason ?? '' } : {}),
          hash: hashes.get(w.key) ?? '',
          siblings,
          closest,
        };
      });
    },
    (e: unknown) => {
      staticKept = null;
      throw e;
    },
  );
  return staticKept;
}

function buildRows(base: StaticRow[], reviews: ReviewRow[]): BandWordRow[] {
  const byKey = new Map(reviews.map((r) => [r.key, r]));
  return base.map((r) => ({ ...r, review: review(byKey.get(r.key), r.hash) }));
}

function pageOf(rows: BandWordRow[]): BandWordsPage {
  const steps = BAND_WORD_STEPS.map((s) => ({ key: s.key as string, title: s.title as string, items: rows.filter((r) => r.step === s.key) }));
  return { steps, ok: rows.filter((r) => counts(r.review)).length, total: rows.length };
}

/** The page's rows, the pilot and the counts, from one round trip of reads (batchedReads sends the two together). */
async function everything(db: D1Database) {
  const [reviews, pilot, base, picks] = await Promise.all([readReviews(db), readPilot(db), staticRows(), pickHashes()]);
  const people = pilot.results.map((r) => pilotPerson(r, picks));
  const rows = buildRows(base, reviews.results);
  return { rows, people, picks };
}

function readyOf(rows: BandWordRow[], people: ReturnType<typeof pilotPerson>[]): BandReady {
  const counted = people.filter((p) => p.state === 'counted');
  return {
    flowReady: BAND_FLOW_READY,
    wordsOk: rows.filter((r) => counts(r.review)).length,
    wordsTotal: rows.length,
    pilotWithFinding: counted.length,
    pilotMatches: counted.filter((p) => p.match).length,
  };
}

// ---------------------------------------------------------------- routes: the words
adminBand.get('/words', async (c) => {
  const { rows } = await everything(c.env.DB);
  return c.json(pageOf(rows));
});

adminBand.put('/words/:key', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const item = bandWord(c.req.param('key'));
  if (!item) return c.json({ error: 'That line is not in the bank.' }, 404);
  const body = await objectBody<{ status?: unknown; note?: unknown; hash?: unknown }>(c);
  const status = body.status === 'ok' || body.status === 'change' ? body.status : null;
  if (!status) return c.json({ error: 'Say OK, or say what to change.' }, 400);
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (note.length > 500) return c.json({ error: 'Keep the note under 500 letters.' }, 400);
  if (status === 'change' && !note) return c.json({ error: 'Say what to change.' }, 400);
  const hash = (await lineHashes()).get(item.key) ?? '';
  if (body.hash !== hash) {
    const { rows } = await everything(db);
    return c.json({ error: 'This line changed since you read it. Here it is now.', row: rows.find((r) => r.key === item.key) }, 409);
  }
  // One row per line, the newest read: who read it, whether they are a founder, and the hash of the words they read.
  await db
    .prepare(
      `INSERT INTO band_word_reviews (key, status, note, hash, founder, reviewer_id, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET status = excluded.status, note = excluded.note, hash = excluded.hash, founder = excluded.founder, reviewer_id = excluded.reviewer_id, reviewed_at = excluded.reviewed_at`,
    )
    .bind(item.key, status, note, hash, founderOf(c.env, user) ? 1 : 0, user?.id ?? null, nowIso())
    .run();
  const { rows } = await everything(db);
  const page = pageOf(rows);
  return c.json({ row: rows.find((r) => r.key === item.key), ok: page.ok, total: page.total });
});

// ---------------------------------------------------------------- routes: the pilot
adminBand.get('/person', async (c) => {
  const u = await findPerson(c.env.DB, str(c.req.query('who'), 200));
  if (!u) return c.json({ error: NOBODY }, 404);
  return c.json({ person: toPerson(u) });
});

adminBand.get('/pilot', async (c) => {
  const { people } = await everything(c.env.DB);
  const counted = people.filter((p) => p.state === 'counted');
  const alone = counted.filter((p) => p.picksOnly !== null);
  const page: BandPilotPage = { people, withFinding: counted.length, matches: counted.filter((p) => p.match).length, picksOnlyMatches: alone.filter((p) => p.picksOnlyMatch).length, picksOnlyCounted: alone.length };
  return c.json(page);
});

async function onePerson(db: D1Database, userId: string): Promise<BandPilotPerson | null> {
  const [rows, picks] = await Promise.all([readPilot(db, userId), pickHashes()]);
  const r = rows.results[0];
  return r ? pilotPerson(r, picks) : null;
}

adminBand.post('/pilot', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ who?: unknown; read?: unknown }>(c);
  const read = asBand(body.read);
  if (!read) return c.json({ error: 'Pick your own read of their band.' }, 400);
  const u = await findPerson(db, str(body.who, 200));
  if (!u) return c.json({ error: NOBODY }, 404);
  const now = nowIso();
  // Asked, not yet in: nothing of theirs is shown to the team until they say yes in the session (PUT /band/pilot).
  const added = await db
    .prepare('INSERT OR IGNORE INTO band_pilot (user_id, read, added_by, since, agreed_at, added_at, updated_at) VALUES (?, ?, ?, ?, NULL, ?, ?)')
    .bind(u.id, read, user?.id ?? null, now, now, now)
    .run();
  if (added.meta.changes !== 1) return c.json({ error: 'They are on the pilot already.' }, 409);
  await audit(db, user?.id ?? null, 'band.pilot.add', 'user', u.id, '', '');
  return c.json({ person: await onePerson(db, u.id) }, 201);
});

adminBand.patch('/pilot/:userId', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const userId = c.req.param('userId');
  const body = await objectBody<{ read?: unknown; again?: unknown }>(c);
  const now = nowIso();
  if (body.read !== undefined) {
    const read = asBand(body.read);
    if (!read) return c.json({ error: 'Pick your own read of their band.' }, 400);
    const moved = await db.prepare('UPDATE band_pilot SET read = ?, updated_at = ? WHERE user_id = ?').bind(read, now, userId).run();
    if (moved.meta.changes !== 1) return c.json({ error: NOT_ON }, 404);
    // The read is the founder's own view of their band: the audit line says a read changed, never which.
    await audit(db, user?.id ?? null, 'band.pilot.read', 'user', userId, '', '');
  } else if (body.again === true) {
    // Ask them again: their next band check from now is the one that counts.
    const moved = await db.prepare('UPDATE band_pilot SET since = ?, updated_at = ? WHERE user_id = ?').bind(now, now, userId).run();
    if (moved.meta.changes !== 1) return c.json({ error: NOT_ON }, 404);
    await audit(db, user?.id ?? null, 'band.pilot.again', 'user', userId, '', '');
  } else return c.json({ error: 'Send your read, or ask them again.' }, 400);
  const person = await onePerson(db, userId);
  if (!person) return c.json({ error: NOT_ON }, 404);
  return c.json({ person });
});

adminBand.delete('/pilot/:userId', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const userId = c.req.param('userId');
  // Their stage and checks stay theirs; the team simply stops seeing them.
  const gone = await db.prepare('DELETE FROM band_pilot WHERE user_id = ?').bind(userId).run();
  if (gone.meta.changes !== 1) return c.json({ error: NOT_ON }, 404);
  await audit(db, user?.id ?? null, 'band.pilot.remove', 'user', userId, '', '');
  return c.json({ ok: true });
});

// ---------------------------------------------------------------- routes: the switch
async function settingsView(db: D1Database, founder: boolean): Promise<BandSettingsView> {
  const [row, all] = await Promise.all([db.prepare('SELECT open, changed_at FROM band_settings WHERE id = 1').first<{ open: number; changed_at: string | null }>(), everything(db)]);
  const ready = readyOf(all.rows, all.people);
  const why = bandOpenWhy(ready);
  return { open: row?.open === 1, changedAt: row?.changed_at ?? null, ready, canOpen: founder && why === null, why, founder };
}

adminBand.get('/settings', async (c) => c.json(await settingsView(c.env.DB, founderOf(c.env, c.get('user')))));

adminBand.put('/settings', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const founder = founderOf(c.env, user);
  const body = await objectBody<{ open?: unknown }>(c);
  if (typeof body.open !== 'boolean') return c.json({ error: 'Say whether it is open or closed.' }, 400);
  if (body.open) {
    const view = await settingsView(db, founder);
    if (view.why) return c.json({ error: view.why, ready: view.ready }, 409);
    if (!founder) return c.json({ error: 'Only a founder can open the band finder to everyone.' }, 403);
  }
  const to = body.open ? 1 : 0;
  // Guarded on the state it moves from, so two taps move it once and write one audit line.
  const moved = await db.prepare('UPDATE band_settings SET open = ?, changed_at = ? WHERE id = 1 AND open = ?').bind(to, nowIso(), 1 - to).run();
  if (moved.meta.changes === 1) await audit(db, user?.id ?? null, 'band.gate', 'band_settings', '1', to ? 'closed' : 'open', to ? 'open' : 'closed');
  return c.json(await settingsView(db, founder));
});
