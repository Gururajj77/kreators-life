import { Hono } from 'hono';
import { CARD_GAME_BY_KEY, REWARD_BY_KEY, REWARDS, unlockFor, type Redemption, type RewardsResponse } from '@kreators/shared';
import { haveFor } from '../unlocks';
import type { AppEnv } from '../env';
import { getUser, newId, nowIso, pageOf, paged, parseModules } from '../db';

export const rewards = new Hono<AppEnv>();

export interface RedemptionRow {
  id: string;
  user_id: string;
  reward_key: string;
  points: number;
  status: Redemption['status'];
  note: string;
  created_at: string;
  updated_at: string;
}

export function toRedemption(r: RedemptionRow): Redemption {
  return { id: r.id, rewardKey: r.reward_key, points: r.points, status: r.status, note: r.note, createdAt: r.created_at };
}

rewards.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  // Reservations are served a page at a time (prefix `r`: `rpage`, `rsize`), never a bare LIMIT; the two reads run together.
  const ask = pageOf(c, 'r');
  const [rows, owned] = await Promise.all([
    db
      .prepare('SELECT * FROM redemptions WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?')
      .bind(user.id, ask.limit, ask.offset)
      .all<RedemptionRow>(),
    db.prepare('SELECT game_key FROM card_unlocks WHERE user_id = ?').bind(user.id).all<{ game_key: string }>(),
  ]);
  const { items, page } = paged(rows.results, ask);
  const res: RewardsResponse = { points: user.points, games: owned.results.map((r) => r.game_key), rewards: [...REWARDS], redemptions: items.map(toRedemption) };
  // `redemptionsPage` says whether older reservations exist; RewardsResponse in shared does not name it yet (see the stream notes).
  return c.json({ ...res, redemptionsPage: page });
});

// Reserve a reward. Points leave the balance now; the thing itself ships later.
rewards.post('/:key/redeem', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const reward = REWARD_BY_KEY[c.req.param('key')];
  if (!reward) return c.json({ error: 'no such reward' }, 404);
  if (reward.game && (await db.prepare('SELECT 1 AS x FROM card_unlocks WHERE user_id = ? AND game_key = ?').bind(user.id, reward.game).first())) return c.json({ error: 'you already have this game' }, 409);
  // A game can ask for more than points: an xp floor and a badge. A super admin is never locked out.
  if (reward.game && CARD_GAME_BY_KEY[reward.game]) {
    const g = CARD_GAME_BY_KEY[reward.game]!;
    const gate = unlockFor({ minPoints: 0, minXp: g.minXp, badge: g.badge ?? '' }, await haveFor(db, user));
    if (!gate.ok) return c.json({ error: gate.why, unlock: gate }, 403);
  }
  if (user.points < reward.cost) return c.json({ error: `you need ${reward.cost - user.points} more points` }, 400);

  const now = nowIso();
  const id = newId();
  // A card game is not posted to anyone: it opens in the app for good, right away. It also switches the Games app on.
  if (reward.kind === 'unlock' && reward.game) {
    const mine = parseModules(user.modules);
    mine.cards = true;
    // The unlock row is the claim, and the points, the redemption and the ledger line follow it in the same batch (one transaction): the
    // claim lands only while the balance holds the price, and only once per game (card_unlocks' key), so two unlocks sent together take
    // the points once and the take and its records never part. The redemption id is new for each request, so each EXISTS names only
    // this request's claim.
    const ours = 'SELECT 1 FROM card_unlocks WHERE user_id = ? AND game_key = ? AND redemption_id = ?';
    const [claim] = await db.batch([
      db
        .prepare('INSERT OR IGNORE INTO card_unlocks (user_id, game_key, redemption_id, unlocked_at) SELECT ?, ?, ?, ? WHERE (SELECT points FROM users WHERE id = ?) >= ?')
        .bind(user.id, reward.game, id, now, user.id, reward.cost),
      db
        .prepare(`UPDATE users SET points = points - ?, modules = ? WHERE id = ? AND points >= ? AND EXISTS (${ours})`)
        .bind(reward.cost, JSON.stringify(mine), user.id, reward.cost, user.id, reward.game, id),
      db
        .prepare(`INSERT INTO redemptions (id, user_id, reward_key, points, status, note, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (${ours})`)
        .bind(id, user.id, reward.key, reward.cost, 'fulfilled', 'Unlocked', now, now, user.id, reward.game, id),
      db
        .prepare(`INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) SELECT ?, ?, ?, ?, ? WHERE EXISTS (${ours})`)
        .bind(user.id, -reward.cost, 'redeem', id, now, user.id, reward.game, id),
    ]);
    if (claim?.meta.changes !== 1) {
      if (await db.prepare('SELECT 1 AS x FROM card_unlocks WHERE user_id = ? AND game_key = ?').bind(user.id, reward.game).first()) return c.json({ error: 'you already have this game' }, 409);
      return c.json({ error: `you need ${reward.cost} points` }, 400);
    }
    const fresh = await getUser(db, user.id);
    const row = await db.prepare('SELECT * FROM redemptions WHERE id = ?').bind(id).first<RedemptionRow>();
    return c.json({ redemption: row ? toRedemption(row) : null, points: fresh?.points ?? user.points, game: reward.game }, 201);
  }
  const took = await db.prepare('UPDATE users SET points = points - ? WHERE id = ? AND points >= ?').bind(reward.cost, user.id, reward.cost).run();
  if (took.meta.changes !== 1) return c.json({ error: `you need ${reward.cost} points` }, 400);
  try {
    await db.batch([
      db
        .prepare('INSERT INTO redemptions (id, user_id, reward_key, points, status, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, user.id, reward.key, reward.cost, 'reserved', '', now, now),
      db
        .prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(user.id, -reward.cost, 'redeem', id, now),
    ]);
  } catch (err) {
    // Nothing of the batch stayed, so the points taken above go back before the error answers.
    await db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(reward.cost, user.id).run();
    throw err;
  }
  const fresh = await getUser(db, user.id);
  const row = await db.prepare('SELECT * FROM redemptions WHERE id = ?').bind(id).first<RedemptionRow>();
  return c.json({ redemption: row ? toRedemption(row) : null, points: fresh?.points ?? user.points }, 201);
});

rewards.post('/redemptions/:id/cancel', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const row = await db
    .prepare('SELECT * FROM redemptions WHERE id = ? AND user_id = ?')
    .bind(c.req.param('id'), user.id)
    .first<RedemptionRow>();
  if (!row) return c.json({ error: 'not found' }, 404);
  if (row.status !== 'reserved') return c.json({ error: 'only reserved rewards can be cancelled' }, 400);
  const now = nowIso();
  // The status moves first and only from reserved, so two cancels at once refund once.
  const moved = await db.prepare("UPDATE redemptions SET status = 'cancelled', updated_at = ? WHERE id = ? AND status = 'reserved'").bind(now, row.id).run();
  if (moved.meta.changes !== 1) return c.json({ error: 'only reserved rewards can be cancelled' }, 400);
  await db.batch([
    db.prepare('UPDATE users SET points = points + ? WHERE id = ?').bind(row.points, user.id),
    db
      .prepare('INSERT INTO points_ledger (user_id, amount, reason, ref, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(user.id, row.points, 'refund', row.id, now),
  ]);
  const fresh = await getUser(db, user.id);
  return c.json({ ok: true, points: fresh?.points ?? user.points });
});
