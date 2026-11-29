import { Hono } from 'hono';
import { ALIAS_WORDS, normalizeCode, type BlockedPerson, RELATIONSHIPS, RETENTION_DAYS, type BondChat, type BondMessage, type Friend, type Introduction } from '@kreators/shared';
import type { AppEnv, UserRow } from '../env';
import { bondLineShown } from '@kreators/shared/dataTables';
import { blockedByName, blockedEither, GONE_NOW, liveUser, nameOf, newId, notify, nowIso, oneOf, pageOf, paged, parseList, publicOf, str } from '../db';
import { endLinksOnBlock } from '../coaching';
import { memberBehindAlias } from './circles';
import { connectionsCameTrue } from '../invites';
import { blockAsksStmts } from '../blockAsks';

export const bond = new Hono<AppEnv>();

interface Row { id: string; requester_user_id: string; requester_name: string; recipient_user_id: string; recipient_name: string; context: string; status: Introduction['status']; created_at: string }
const SELECT = 'SELECT i.*, a.display_name AS requester_name, b.display_name AS recipient_name FROM introductions i JOIN users a ON a.id = i.requester_user_id JOIN users b ON b.id = i.recipient_user_id';
const toI = (r: Row): Introduction => ({ id: r.id, requesterId: r.requester_user_id, requesterName: nameOf({ display_name: r.requester_name }), recipientId: r.recipient_user_id, recipientName: nameOf({ display_name: r.recipient_name }), context: r.context, status: r.status, createdAt: r.created_at });

// Suggestions: people who opted in and were at an event you were at, or share a skill.
bond.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // Introductions page with prefix `in`; a block either way is left out in SQL, so a page is never short because of it.
  const inAsk = pageOf(c, 'in');
  const [intros, met, blocks] = await Promise.all([
    db
      .prepare(
        `${SELECT} WHERE (i.requester_user_id = ?1 OR i.recipient_user_id = ?1)
           AND NOT ${blockedByName('?1', 'CASE WHEN i.requester_user_id = ?1 THEN i.recipient_user_id ELSE i.requester_user_id END')}
         ORDER BY i.created_at DESC LIMIT ?2 OFFSET ?3`,
      )
      .bind(user.id, inAsk.limit, inAsk.offset)
      .all<Row>(),
    user.open_to_intros === 1
      ? db
          .prepare(
            `SELECT DISTINCT u.id, u.display_name, u.handle, u.skills, e.title AS event_title FROM event_registrations r JOIN users u ON u.id = r.user_id JOIN events e ON e.id = r.event_id
             WHERE r.event_id IN (SELECT event_id FROM event_registrations WHERE user_id = ?1 AND status IN ('registered','attended') UNION SELECT id FROM events WHERE host_user_id = ?1)
               AND r.status IN ('registered','attended') AND r.user_id != ?1 AND r.networking_opt_in = 1 AND u.open_to_intros = 1 AND NOT ${blockedByName('?1', 'u.id')} LIMIT 30`,
          )
          .bind(user.id)
          .all<{ id: string; display_name: string; handle: string | null; skills: string; event_title: string }>()
      : Promise.resolve({ results: [] }),
    db.prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ? AND by_name = 1').bind(user.id).all<{ blocked_id: string }>(),
  ]);
  const blocked = new Set(blocks.results.map((b) => b.blocked_id));
  const introPage = paged(intros.results, inAsk);
  return c.json({
    optedIn: user.open_to_intros === 1,
    intros: introPage.items.map(toI),
    introPage: introPage.page,
    suggestions: met.results.filter((m) => !blocked.has(m.id)).map((m) => ({ userId: m.id, name: nameOf(m), handle: m.handle, skills: parseList(m.skills).slice(0, 3), context: `Met at ${m.event_title}` })),
  });
});

bond.post('/intros', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  if (user.open_to_intros !== 1) return c.json({ error: 'switch introductions on first' }, 400);
  const body = await c.req.json<{ recipientId?: string; context?: string }>().catch(() => ({}) as Record<string, never>);
  const recipientId = str(body.recipientId, 64);
  if (!recipientId || recipientId === user.id) return c.json({ error: 'who do you want to meet?' }, 400);
  const target = await db.prepare('SELECT id, open_to_intros FROM users WHERE id = ?').bind(recipientId).first<{ id: string; open_to_intros: number }>();
  if (!target || target.open_to_intros !== 1) return c.json({ error: 'that person is not open to introductions' }, 400);
  if (await blockedEither(db, user.id, recipientId)) return c.json({ error: 'not possible' }, 400);
  const dup = await db.prepare("SELECT 1 FROM introductions WHERE requester_user_id = ? AND recipient_user_id = ? AND status = 'proposed'").bind(user.id, recipientId).first();
  if (dup) return c.json({ error: 'already proposed' }, 409);
  await db.prepare("INSERT INTO introductions (id, requester_user_id, recipient_user_id, context, status, consent_at, created_at) VALUES (?, ?, ?, ?, 'proposed', NULL, ?)").bind(newId(), user.id, recipientId, str(body.context, 500), nowIso()).run();
  await notify(db, recipientId, 'bond', `${nameOf(user)} would like an introduction`, str(body.context, 160), '/bond#bond-intros');
  return c.json({ ok: true }, 201);
});

// Contact details only move after the recipient says yes.
bond.post('/intros/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const i = await db.prepare(`${SELECT} WHERE i.id = ? AND i.recipient_user_id = ?`).bind(c.req.param('id'), user.id).first<Row>();
  if (!i) return c.json({ error: 'not found' }, 404);
  // A block by name either way reads as no ask, so a yes never sends one's email to the other across it (an ask from before blocks closed them).
  if (await blockedEither(db, user.id, i.requester_user_id)) return c.json({ error: 'not found' }, 404);
  const body = await c.req.json<{ status?: string }>().catch(() => ({}) as { status?: string });
  const status = oneOf(body.status, ['accepted', 'declined'] as const, 'declined');
  // Guarded on the ask still waiting (2026-11-14): two taps answer once, and an answered one never changes, since a yes already shared both addresses.
  const answered = await db.prepare("UPDATE introductions SET status = ?, consent_at = ? WHERE id = ? AND status = 'proposed'").bind(status, status === 'accepted' ? nowIso() : null, i.id).run();
  if (!answered.meta.changes) return c.json({ error: 'You already answered this one.' }, 409);
  if (status === 'accepted') {
    const me = await db.prepare('SELECT handle, email FROM users WHERE id = ?').bind(user.id).first<{ handle: string | null; email: string | null }>();
    const them = await db.prepare('SELECT handle, email FROM users WHERE id = ?').bind(i.requester_user_id).first<{ handle: string | null; email: string | null }>();
    await notify(db, i.requester_user_id, 'bond', `${nameOf({ display_name: i.recipient_name })} said yes`, me?.email ? `Reach them at ${me.email}${me.handle ? ` or /u/${me.handle}` : ''}` : me?.handle ? `Find them at /u/${me.handle}` : 'Say hello in the community.', '/bond#bond-intros');
    await notify(db, user.id, 'bond', `You are introduced to ${nameOf({ display_name: i.requester_name })}`, them?.email ? `Reach them at ${them.email}${them.handle ? ` or /u/${them.handle}` : ''}` : them?.handle ? `Find them at /u/${them.handle}` : 'Say hello in the community.', '/bond#bond-intros');
  }
  return c.json({ ok: true });
});

// Take back an introduction you asked for while it still waits (2026-11-14, All tables). The note already in their inbox keeps its words.
bond.delete('/intros/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const res = await db.prepare("DELETE FROM introductions WHERE id = ? AND requester_user_id = ? AND status = 'proposed'").bind(c.req.param('id'), user.id).run();
  if (!res.meta.changes) {
    const had = await db.prepare('SELECT 1 FROM introductions WHERE id = ? AND requester_user_id = ?').bind(c.req.param('id'), user.id).first();
    return had ? c.json({ error: 'They already answered, so it stays.' }, 409) : c.json({ error: 'not found' }, 404);
  }
  return c.json({ ok: true });
});

bond.post('/block', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<{ userId?: string; reason?: string }>().catch(() => ({}) as Record<string, never>);
  const id = str(body.userId, 64);
  if (!id || id === user.id) return c.json({ error: 'who?' }, 400);
  // Blocking ends any friendship or open request between the two, in either direction, and any coaching.
  const target = await db.prepare(`SELECT id FROM users WHERE id = ?`).bind(id).first<{ id: string }>();
  if (target) await endLinksOnBlock(db, user.id, nameOf(user), target.id);
  const now = nowIso();
  await db.batch([
    db.prepare('INSERT OR REPLACE INTO blocks (blocker_id, blocked_id, reason, created_at) VALUES (?, ?, ?, ?)').bind(user.id, id, str(body.reason, 300), now),
    db.prepare('DELETE FROM friendships WHERE (requester_id = ?1 AND recipient_id = ?2) OR (requester_id = ?2 AND recipient_id = ?1)').bind(user.id, id),
    // Every ask still waiting between the two goes with the block, at once and quietly, nobody told (blockAsks.ts, the one list, which a
    // block from a named post or line runs too).
    ...blockAsksStmts(db, user.id, id, now),
  ]);
  return c.json({ ok: true }, 201);
});

// Who I have blocked, and taking a block back. Anyone can do both, whatever their role.
// A block by name is listed by name. A block made from an anonymous post, reply or line (`block_aliases`, migration 0099) is listed
// as the made-up name it was made from, with no id or handle, and Unblock sends that row's own key, so the list never says who it was.
bond.get('/blocks', async (c) => {
  const ask = pageOf(c, 'bl');
  const rows = await c.env.DB.prepare(
    `SELECT b.blocked_id AS block_key, b.blocked_id AS user_id, b.created_at, u.display_name, u.handle, NULL AS alias FROM blocks b JOIN users u ON u.id = b.blocked_id WHERE b.blocker_id = ?1 AND b.by_name = 1
     UNION ALL
     SELECT a.id AS block_key, NULL AS user_id, a.created_at, NULL AS display_name, NULL AS handle, a.alias FROM block_aliases a WHERE a.blocker_id = ?1
     ORDER BY created_at DESC LIMIT ?2 OFFSET ?3`,
  )
    .bind(c.get('user').id, ask.limit, ask.offset)
    .all<{ block_key: string; user_id: string | null; created_at: string; display_name: string | null; handle: string | null; alias: string | null }>();
  const pg = paged(rows.results, ask);
  const blocked: BlockedPerson[] = pg.items.map((r) =>
    r.alias !== null
      ? { key: r.block_key, userId: '', name: r.alias, handle: null, anonymous: true, createdAt: r.created_at }
      : { key: r.block_key, userId: r.user_id ?? '', name: nameOf({ display_name: r.display_name ?? '' }), handle: r.handle, anonymous: false, createdAt: r.created_at },
  );
  return c.json({ page: pg.page, blocked });
});

// The key is a person's id for a block by name, or a made-up name's own key. Lifting a made-up name ends the block only when no other
// name is left on it and it was not also made by name; lifting by name leaves the blocks behind made-up names in place, so the list
// never changes in a way that says who is behind a name. A block made inside a Bond chat (`chat_id`, migration 0188) holds up no `blocks`
// row, so only the other made-up names count as left: lifting the chat's block reopens that chat and nothing else.
bond.delete('/block/:key', async (c) => {
  const db = c.env.DB;
  const me = c.get('user').id;
  const key = c.req.param('key');
  const named = await db.prepare('SELECT blocked_id FROM block_aliases WHERE id = ? AND blocker_id = ?').bind(key, me).first<{ blocked_id: string }>();
  const left = 'EXISTS (SELECT 1 FROM block_aliases WHERE blocker_id = ?1 AND blocked_id = ?2 AND chat_id IS NULL)';
  if (named) {
    await db.batch([
      db.prepare('DELETE FROM block_aliases WHERE id = ? AND blocker_id = ?').bind(key, me),
      db.prepare(`DELETE FROM blocks WHERE blocker_id = ?1 AND blocked_id = ?2 AND by_name = 0 AND NOT ${left}`).bind(me, named.blocked_id),
    ]);
    return c.json({ ok: true });
  }
  await db.batch([
    db.prepare(`UPDATE blocks SET by_name = 0 WHERE blocker_id = ?1 AND blocked_id = ?2 AND ${left}`).bind(me, key),
    db.prepare(`DELETE FROM blocks WHERE blocker_id = ?1 AND blocked_id = ?2 AND NOT ${left}`).bind(me, key),
  ]);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Friends: a request, a yes, and then you are on each other's lists.
// ---------------------------------------------------------------------------

interface FriendRow { id: string; requester_id: string; recipient_id: string; status: string; created_at: string; name: string; handle: string | null; avatar_url: string }

const toFriend = (r: FriendRow, userId: string): Friend => ({
  userId: r.requester_id === userId ? r.recipient_id : r.requester_id,
  name: nameOf({ display_name: r.name }),
  handle: r.handle,
  avatarUrl: r.avatar_url ?? '',
  status: r.status === 'accepted' ? 'friends' : r.requester_id === userId ? 'sent' : 'pending',
  requestId: r.id,
  createdAt: r.created_at,
});
const FRIEND_SELECT = `SELECT f.id, f.requester_id, f.recipient_id, f.status, f.created_at, u.display_name AS name, u.handle, u.avatar_url
       FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ?1 THEN f.recipient_id ELSE f.requester_id END AND ${liveUser('u')}`;

// Open requests (pending and sent) and accepted friends are each a page at a time.
bond.get('/friends', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const ask = pageOf(c, 'fr');
  const openAsk = pageOf(c, 'op');
  const [openRows, friendRows] = await Promise.all([
    db.prepare(`${FRIEND_SELECT} WHERE (f.requester_id = ?1 OR f.recipient_id = ?1) AND f.status = 'pending' ORDER BY f.created_at DESC LIMIT ?2 OFFSET ?3`).bind(user.id, openAsk.limit, openAsk.offset).all<FriendRow>(),
    db.prepare(`${FRIEND_SELECT} WHERE (f.requester_id = ?1 OR f.recipient_id = ?1) AND f.status = 'accepted' ORDER BY f.created_at DESC LIMIT ?2 OFFSET ?3`).bind(user.id, ask.limit, ask.offset).all<FriendRow>(),
  ]);
  const pg = paged(friendRows.results, ask);
  const openPg = paged(openRows.results, openAsk);
  return c.json({ page: pg.page, open: openPg.items.map((r) => toFriend(r, user.id)), openPage: openPg.page, friends: pg.items.map((r) => toFriend(r, user.id)) });
});

/** Ask someone to be friends, or say yes if they asked first. Shared by the friend code, a page and an event. */
export async function requestFriend(db: D1Database, user: UserRow, id: string, via = ''): Promise<{ code: number; body: Record<string, unknown> }> {
  if (await blockedEither(db, user.id, id)) return { code: 400, body: { error: 'not possible' } };
  // A pair can hold a row each way (one declined, one asked since), so a friendship or an open ask is read before a no.
  const existing = await db.prepare("SELECT id, requester_id, status FROM friendships WHERE (requester_id = ?1 AND recipient_id = ?2) OR (requester_id = ?2 AND recipient_id = ?1) ORDER BY CASE status WHEN 'accepted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END LIMIT 1").bind(user.id, id).first<{ id: string; requester_id: string; status: string }>();
  if (existing?.status === 'accepted') return { code: 409, body: { error: 'already friends' } };
  if (existing?.status === 'pending') {
    // They asked first: asking back is a yes.
    if (existing.requester_id !== user.id) {
      await db.prepare("UPDATE friendships SET status = 'accepted', answered_at = ? WHERE id = ?").bind(nowIso(), existing.id).run();
      await notify(db, existing.requester_id, 'bond', `${nameOf(user)} is now your friend`, 'Say hello from Bond.', '/bond#bond-friends');
      // A friend suggestion the team made for these two came true, whichever door the yes came through.
      await connectionsCameTrue(db, 'friends', { pair: [user.id, existing.requester_id] });
      return { code: 200, body: { ok: true, status: 'friends' } };
    }
    return { code: 409, body: { error: 'already asked' } };
  }
  // An old no either way goes with the new ask, so the pair keeps one row.
  await db.batch([
    db.prepare("DELETE FROM friendships WHERE status = 'declined' AND ((requester_id = ?1 AND recipient_id = ?2) OR (requester_id = ?2 AND recipient_id = ?1))").bind(user.id, id),
    db.prepare("INSERT OR REPLACE INTO friendships (id, requester_id, recipient_id, status, created_at, answered_at) VALUES (?, ?, ?, 'pending', ?, NULL)").bind(newId(), user.id, id, nowIso()),
  ]);
  await notify(db, id, 'bond', `${nameOf(user)} would like to be friends`, via ? `You are both in ${via}. Accept or decline under Bond.` : 'Accept or decline under Bond.', '/bond#bond-friends');
  return { code: 201, body: { ok: true, status: 'sent' } };
}

bond.post('/friends', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<{ userId?: string; code?: string }>().catch(() => ({}) as { userId?: string; code?: string });
  // A friend code is shared on purpose, so it works even when the page is private; the switch for friend requests still applies.
  const code = typeof body.code === 'string' ? normalizeCode(body.code) : '';
  const target = code
    ? await db.prepare('SELECT id, public_json FROM users WHERE friend_code = ?').bind(code).first<{ id: string; public_json: string }>()
    : await db.prepare('SELECT id, public_json FROM users WHERE id = ?').bind(str(body.userId, 64)).first<{ id: string; public_json: string }>();
  if (!code && !str(body.userId, 64)) return c.json({ error: 'who?' }, 400);
  if (!target) return c.json({ error: code ? 'no one has that friend code' : 'no such person' }, 404);
  const id = target.id;
  if (id === user.id) return c.json({ error: code ? 'that is your own code' : 'who?' }, 400);
  // By code (typed, or a QR code's Add friend), a block either way reads exactly as a code nobody has, so it never tells anyone they are blocked
  // (2026-11-07, four-check; the page's own `add` answer says nobody alike).
  if (code && (await blockedEither(db, user.id, id))) return c.json({ error: 'no one has that friend code' }, 404);
  const tp = publicOf(target);
  if (!tp.allowFriendRequests || (!code && !tp.pagePublic)) return c.json({ error: 'this person is not taking friend requests' }, 403);
  const r = await requestFriend(db, user, id);
  return c.json(r.body, r.code as 400);
});

bond.post('/friends/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await db.prepare('SELECT id, requester_id, recipient_id, status FROM friendships WHERE id = ?1 AND (requester_id = ?2 OR recipient_id = ?2)').bind(c.req.param('id'), user.id).first<{ id: string; requester_id: string; recipient_id: string; status: string }>();
  if (!row) return c.json({ error: 'not found' }, 404);
  // Only a request someone sent you, still waiting, is answered here; the rest say why (All tables' Edit, 2026-11-14).
  if (row.status === 'accepted') return c.json({ error: 'You are already friends.' }, 409);
  if (row.recipient_id !== user.id) return c.json({ error: 'Only a request someone sent you can be answered here.' }, 409);
  if (row.status !== 'pending') return c.json({ error: 'You already answered this one.' }, 409);
  const body = await c.req.json<{ status?: string }>().catch(() => ({}) as { status?: string });
  const status = oneOf(body.status, ['accepted', 'declined'] as const, 'declined');
  // Guarded on the request still waiting, so two taps answer it, and tell them, once.
  const answered = await db.prepare("UPDATE friendships SET status = ?, answered_at = ? WHERE id = ? AND status = 'pending'").bind(status, nowIso(), row.id).run();
  if (!answered.meta.changes) return c.json({ error: 'You already answered this one.' }, 409);
  if (status === 'accepted') {
    await notify(db, row.requester_id, 'bond', `${nameOf(user)} said yes`, 'You are friends now. Say hello from Bond.', '/bond#bond-friends');
    await connectionsCameTrue(db, 'friends', { pair: [user.id, row.requester_id] });
  }
  return c.json({ ok: true });
});

bond.delete('/friends/:userId', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const res = await db.prepare('DELETE FROM friendships WHERE (requester_id = ?1 AND recipient_id = ?2) OR (requester_id = ?2 AND recipient_id = ?1)').bind(user.id, c.req.param('userId')).run();
  // Gone already (another tab, or a second send): said, never a quiet yes, so All tables counts it once.
  if (!res.meta.changes) return c.json({ error: 'That friendship or request was ended a moment ago.' }, 409);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Anonymous chats: two people, two aliases, no names. Started from a friend, a person you met,
// or someone at your circle table (by alias, so the id never reaches the browser).
//
// A chat belongs to the place it started (2026-11-29, migration 0185): a chat opened from Bond (a friend, a page, someone met) is one thread
// for the pair, and each circle table the two shared is another, each under its own aliases, so nothing ties an alias at a table to a name.
// A line its writer deletes leaves the chat for both sides at once; its words are kept, hidden, for thirty days so a report inside that time
// carries them to the team, then the cron's tidy-up removes them. Either side can block the other from inside the chat, behind the alias they
// see there, which closes that chat both ways and touches nothing else (migration 0188: no `blocks` row, so no named line and no other
// thread of the two ever changes with it, and nothing ties the alias to a name).
// ---------------------------------------------------------------------------

interface ChatRow { id: string; a_user_id: string; b_user_id: string; a_alias: string; b_alias: string; source: string; context: string; created_at: string; last_message_at: string | null; last_body: string | null; last_at: string | null }
/**
 * What a line needs to reach `reader` (SQL, a numbered parameter): not deleted by its writer, and not written by the other side after they
 * closed the chat on the reader (`bondLineShown`: nobody reads someone who blocked them). A deleted line is left out of every read but a
 * report's team note (inside its thirty days).
 */
const shownTo = (reader: string) => `m.deleted_at IS NULL AND ${bondLineShown(reader, 'm', 'c')}`;
/** A chat with its last line and that line's time as the reader sees them, so the list never shows a time for a line it does not show. */
const chatSelect = (reader: string) =>
  `SELECT c.*, (SELECT m.body FROM bond_messages m WHERE m.chat_id = c.id AND ${shownTo(reader)} ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_body,
   (SELECT m.created_at FROM bond_messages m WHERE m.chat_id = c.id AND ${shownTo(reader)} ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_at FROM bond_chats c`;

function toChat(r: ChatRow, userId: string): BondChat {
  const mine = r.a_user_id === userId;
  return { id: r.id, myAlias: mine ? r.a_alias : r.b_alias, theirAlias: mine ? r.b_alias : r.a_alias, source: r.source, lastMessageAt: r.last_at, lastBody: (r.last_body ?? '').slice(0, 80), createdAt: r.created_at };
}

function aliasPair(seed: string): [string, string] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const w1 = ALIAS_WORDS[h % ALIAS_WORDS.length]!;
  const w2 = ALIAS_WORDS[(h + 5) % ALIAS_WORDS.length]!;
  const c1 = RELATIONSHIPS[h % RELATIONSHIPS.length]!.character;
  const c2 = RELATIONSHIPS[(h + 3) % RELATIONSHIPS.length]!.character;
  return [`${w1} ${c1}`, `${w2} ${c2}`];
}
/** A new thread's aliases, never one the pair already goes by in another of their threads, so two threads never look like one person. */
function freshAliases(id: string, taken: ReadonlySet<string>): [string, string] {
  let pair = aliasPair(id);
  for (let n = 1; n < 12 && (taken.has(pair[0]) || taken.has(pair[1]) || pair[0] === pair[1]); n++) pair = aliasPair(`${id}:${n}`);
  return pair;
}

async function chatFor(db: D1Database, id: string, userId: string): Promise<ChatRow | null> {
  return db.prepare(`${chatSelect('?2')} WHERE c.id = ?1 AND (c.a_user_id = ?2 OR c.b_user_id = ?2)`).bind(id, userId).first<ChatRow>();
}

/**
 * Whether a chat is closed for writing, and by whom, as SQL over `c` (the chat) with ?2 the person asking. The other side's block by name (any
 * chat; a table's chat also any block of theirs, as opening it reads), or either side's block from inside this chat (`block_aliases.chat_id`,
 * migration 0188). The asker's own other blocks are never read: in a chat under an alias they would say who it is. So a block by name closes
 * the chat only for the one blocked, and the lines its maker writes after it never reach them (`bondLineShown`).
 */
const OTHER = 'CASE WHEN c.a_user_id = ?2 THEN c.b_user_id ELSE c.a_user_id END';
const THEY_CLOSED = `(EXISTS (SELECT 1 FROM blocks k WHERE k.blocker_id = ${OTHER} AND k.blocked_id = ?2 AND (c.source = 'circle' OR k.by_name = 1))
  OR EXISTS (SELECT 1 FROM block_aliases ba WHERE ba.blocker_id = ${OTHER} AND ba.blocked_id = ?2 AND ba.chat_id = c.id))`;
const I_CLOSED = `EXISTS (SELECT 1 FROM block_aliases ba WHERE ba.blocker_id = ?2 AND ba.blocked_id = ${OTHER} AND ba.chat_id = c.id)`;

bond.get('/chats', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const ask = pageOf(c, 'ch');
  // Newest first by the last line this person sees, so a line hidden from them never moves a chat up their list.
  const rows = await db.prepare(`${chatSelect('?1')} WHERE c.a_user_id = ?1 OR c.b_user_id = ?1 ORDER BY COALESCE(last_at, c.created_at) DESC LIMIT ?2 OFFSET ?3`).bind(user.id, ask.limit, ask.offset).all<ChatRow>();
  const pg = paged(rows.results, ask);
  return c.json({ page: pg.page, chats: pg.items.map((r) => toChat(r, user.id)) });
});

bond.post('/chats', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await c.req.json<{ userId?: string; groupId?: string; alias?: string; source?: string }>().catch(() => ({}) as Record<string, never>);
  let other = str(body.userId, 64);
  let source = 'bond';
  let context = '';
  if (!other && body.groupId && body.alias) {
    const groupId = str(body.groupId, 64);
    other = (await memberBehindAlias(db, groupId, user.id, str(body.alias, 60))) ?? '';
    source = 'circle';
    // Each table the two shared is a thread of its own (migration 0185).
    context = `circle:${groupId}`;
  }
  if (!other || other === user.id) return c.json({ error: 'who do you want to talk to?' }, 400);
  // A circle's alias says nobody's name, so the asker's own block by name is not read here: refusing on it would say who the alias is. The other person's block still holds.
  const refused = source === 'circle' ? await db.prepare('SELECT 1 AS x FROM blocks WHERE blocker_id = ? AND blocked_id = ?').bind(other, user.id).first() : await blockedEither(db, user.id, other);
  if (refused) return c.json({ error: 'not possible' }, 400);
  const [a, b] = user.id < other ? [user.id, other] : [other, user.id];
  // The reads go as one round trip; the checks run in order, and before the thread this place already has is answered. The pair's other
  // threads are read only for their aliases, so a new one never wears the same made-up name.
  const [them, friends, threads] = await Promise.all([
    source === 'bond' ? db.prepare('SELECT public_json FROM users WHERE id = ?').bind(other).first<{ public_json: string }>() : Promise.resolve(null),
    source === 'bond' ? db.prepare("SELECT 1 FROM friendships WHERE status = 'accepted' AND ((requester_id = ?1 AND recipient_id = ?2) OR (requester_id = ?2 AND recipient_id = ?1))").bind(user.id, other).first() : Promise.resolve(null),
    db.prepare(`${chatSelect('?3')} WHERE c.a_user_id = ?1 AND c.b_user_id = ?2`).bind(a, b, user.id).all<ChatRow>(),
  ]);
  // A chat from a page or a friend list needs the other person's say-so and an accepted friendship, checked even when the thread is already
  // there. A table chat is covered by the circle.
  if (source === 'bond') {
    if (!them || !publicOf(them).allowChats || !publicOf(them).pagePublic) return c.json({ error: 'this person is not taking chats' }, 403);
    if (!friends) return c.json({ error: 'add them as a friend first' }, 403);
  }
  const existing = threads.results.find((t) => t.context === context);
  if (existing) return c.json({ chat: toChat(existing, user.id) });
  const id = newId();
  const [aliasA, aliasB] = freshAliases(id, new Set(threads.results.flatMap((t) => [t.a_alias, t.b_alias])));
  const made = await db
    .prepare('INSERT INTO bond_chats (id, a_user_id, b_user_id, a_alias, b_alias, source, context, created_at, last_message_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT (a_user_id, b_user_id, context) DO NOTHING')
    .bind(id, a, b, aliasA, aliasB, source, context, nowIso())
    .run();
  if (!made.meta.changes) {
    // Two taps at once: the other one made this place's thread, so it is answered by the same rules, with no second note.
    const theirs = await db.prepare(`${chatSelect('?4')} WHERE c.a_user_id = ?1 AND c.b_user_id = ?2 AND c.context = ?3`).bind(a, b, context, user.id).first<ChatRow>();
    if (!theirs) return c.json({ error: 'not possible' }, 400);
    return c.json({ chat: toChat(theirs, user.id) });
  }
  await notify(db, other, 'bond', 'Someone opened a chat with you', 'Under an alias, from Bond. Say hello if you like.', `/bond/chats/${id}`);
  const row = await chatFor(db, id, user.id);
  return c.json({ chat: row ? toChat(row, user.id) : null }, 201);
});

bond.get('/chats/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const chatId = c.req.param('id');
  const [row, state] = await Promise.all([
    chatFor(db, chatId, user.id),
    db.prepare(`SELECT ${THEY_CLOSED} AS they, ${I_CLOSED} AS mine FROM bond_chats c WHERE c.id = ?1 AND (c.a_user_id = ?2 OR c.b_user_id = ?2)`).bind(chatId, user.id).first<{ they: number; mine: number }>(),
  ]);
  if (!row) return c.json({ error: 'not your chat' }, 404);
  // The newest 300 lines, shown oldest first, so a long chat never stops showing what was just said. A deleted line is gone for both sides,
  // and a line the other side wrote after closing the chat on this person never reaches them.
  const msgs = await db
    .prepare(`SELECT m.id, m.user_id, m.body, m.created_at FROM bond_messages m JOIN bond_chats c ON c.id = m.chat_id WHERE m.chat_id = ?1 AND ${shownTo('?2')} ORDER BY m.created_at DESC, m.rowid DESC LIMIT 300`)
    .bind(row.id, user.id)
    .all<{ id: string; user_id: string; body: string; created_at: string }>();
  const chat = toChat(row, user.id);
  const messages: BondMessage[] = msgs.results.reverse().map((m) => ({ id: m.id, alias: m.user_id === user.id ? chat.myAlias : chat.theirAlias, body: m.body, mine: m.user_id === user.id, createdAt: m.created_at }));
  // Closed: this person cannot write. `blockedByMe` says it was their own block here (which closes it for both), so the screen can say how to
  // lift it; otherwise the other side closed it on them, and the screen says only that they can no longer write.
  return c.json({ chat, messages, closed: Boolean(state?.they || state?.mine), blockedByMe: Boolean(state?.mine) });
});

bond.post('/chats/:id/messages', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const chatId = c.req.param('id');
  // Closed when the other side blocked the writer (their block by name; a table chat's any block of theirs; or a block from inside this chat),
  // or the writer blocked them from inside it. The writer's own other blocks are never read: in a chat under an alias they would say who it is.
  const [row, refused] = await Promise.all([
    chatFor(db, chatId, user.id),
    db.prepare(`SELECT 1 AS x FROM bond_chats c WHERE c.id = ?1 AND (c.a_user_id = ?2 OR c.b_user_id = ?2) AND (${THEY_CLOSED} OR ${I_CLOSED})`).bind(chatId, user.id).first(),
  ]);
  if (!row) return c.json({ error: 'not your chat' }, 404);
  if (refused) return c.json({ error: 'not possible' }, 400);
  const body = await c.req.json<{ body?: string }>().catch(() => ({}) as { body?: string });
  const text = str(body.body, 1000);
  if (!text) return c.json({ error: 'say something' }, 400);
  const now = nowIso();
  const id = newId();
  await db.batch([
    db.prepare('INSERT INTO bond_messages (id, chat_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, row.id, user.id, text, now),
    db.prepare('UPDATE bond_chats SET last_message_at = ? WHERE id = ?').bind(now, row.id),
  ]);
  return c.json({ ok: true, id }, 201);
});

/**
 * Delete a line you wrote (2026-11-14, All tables; 2026-11-29, from the chat too): only your own. It leaves the chat for both sides at once and
 * nobody is told; its words are kept hidden for thirty days for safety (a report inside that time carries them to the team), then the tidy-up
 * removes them (RETENTION_DAYS.chatDeletedLines). Guarded on the line not being deleted yet, so two taps delete it once. The chat's time on the
 * list goes back to the last line still in it, in the same batch, so a deleted line never leaves its time behind (or none, for a chat it emptied).
 */
bond.delete('/chats/:id/messages/:mid', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await chatFor(db, c.req.param('id'), user.id);
  if (!row) return c.json({ error: 'not your chat' }, 404);
  const [res] = await db.batch([
    db.prepare('UPDATE bond_messages SET deleted_at = ? WHERE id = ? AND chat_id = ? AND user_id = ? AND deleted_at IS NULL').bind(nowIso(), c.req.param('mid'), row.id, user.id),
    db.prepare('UPDATE bond_chats SET last_message_at = (SELECT MAX(m.created_at) FROM bond_messages m WHERE m.chat_id = ?1 AND m.deleted_at IS NULL) WHERE id = ?1').bind(row.id),
  ]);
  if (!res?.meta.changes) {
    const line = await db.prepare('SELECT user_id, deleted_at FROM bond_messages WHERE id = ? AND chat_id = ?').bind(c.req.param('mid'), row.id).first<{ user_id: string; deleted_at: string | null }>();
    if (!line || (line.user_id !== user.id && line.deleted_at)) return c.json({ error: 'not found' }, 404);
    if (line.user_id !== user.id) return c.json({ error: 'Only your own lines can be deleted. The other side’s words stay.' }, 403);
    return c.json({ error: GONE_NOW }, 409);
  }
  return c.json({ ok: true });
});

/**
 * Block the other side from inside a chat (2026-11-29), behind the alias you see here: one `block_aliases` row marked with this chat (migration
 * 0188), and nothing else. Bond's list shows that alias, never who it is. It closes this chat for both, its history stays, and nobody is told.
 * It writes no `blocks` row, since every read of a line hides the writer of one from the person blocked: their named posts and every other
 * thread of theirs would change the moment this chat closed, and say who the alias is. Nor is it read as a block on anonymous writing
 * (hiddenByBlock), since a chat opened from a friend knows who is behind it. Lifted from Bond's People you blocked, by the alias.
 */
bond.post('/chats/:id/block', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await chatFor(db, c.req.param('id'), user.id);
  if (!row) return c.json({ error: 'not your chat' }, 404);
  const mine = row.a_user_id === user.id;
  // Twice is once (the alias is unique for the pair, so a second tap finds the row there).
  await db
    .prepare('INSERT OR IGNORE INTO block_aliases (id, blocker_id, blocked_id, alias, created_at, chat_id) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(newId(), user.id, mine ? row.b_user_id : row.a_user_id, mine ? row.b_alias : row.a_alias, nowIso(), row.id)
    .run();
  return c.json({ ok: true }, 201);
});

/** How many of a chat's newest lines a report carries to the team, deleted ones among them. */
const REPORT_LINES = 60;

/**
 * Tell the team about a chat (2026-11-29). It goes to the help queue like any report; the ticket's own words say only which chat and why, and
 * the chat's newest lines go in its team note (migration 0187), which only the support queue shows: the lines their writers deleted in the last
 * thirty days are among them, marked, and nobody else ever sees those words. Both sides stay aliases there too.
 */
bond.post('/chats/:id/report', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await chatFor(db, c.req.param('id'), user.id);
  if (!row) return c.json({ error: 'not your chat' }, 404);
  const why = await c.req.json<{ note?: unknown }>().then((b) => str(b.note, 300)).catch(() => '');
  // A deleted line counts only inside its thirty days, even before the tidy-up has removed an older one.
  const since = new Date(Date.now() - RETENTION_DAYS.chatDeletedLines * 86_400_000).toISOString();
  const lines = await db
    .prepare('SELECT user_id, body, created_at, deleted_at FROM bond_messages WHERE chat_id = ? AND (deleted_at IS NULL OR deleted_at >= ?) ORDER BY created_at DESC, rowid DESC LIMIT ?')
    .bind(row.id, since, REPORT_LINES)
    .all<{ user_id: string; body: string; created_at: string; deleted_at: string | null }>();
  const chat = toChat(row, user.id);
  const note = lines.results
    .reverse()
    .map((m) => `${m.created_at.slice(0, 16).replace('T', ' ')} UTC, ${m.user_id === user.id ? `${chat.myAlias} (who reported)` : chat.theirAlias}${m.deleted_at ? `, deleted by its writer ${m.deleted_at.slice(0, 10)}` : ''}: ${m.body}`)
    .join('\n')
    .slice(0, 12000);
  const now = nowIso();
  await db
    .prepare("INSERT INTO support_tickets (id, user_id, subject, body, status, reply, replied_by, created_at, updated_at, team_note) VALUES (?, ?, ?, ?, 'open', '', NULL, ?, ?, ?)")
    .bind(newId(), user.id, 'Report: a Bond chat', `Bond chat ${row.id}, where they go by ${chat.theirAlias}.${why ? `\nWhy: ${why}` : ''}`, now, now, note)
    .run();
  return c.json({ ok: true }, 201);
});
