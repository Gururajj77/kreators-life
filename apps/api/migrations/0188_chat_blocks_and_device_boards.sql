-- 0188 (2026-11-29, the round-3 review): two things that told other people more than an alias or a device account should.
--
-- 1. A block made from inside a Bond chat stays inside that chat. Until now it went through Community's block behind a made-up name, which
-- also writes a `blocks` row; every read of a line hides a writer who blocked the viewer through that row (hiddenByBlock in db.ts), so the
-- person blocked saw the blocker's named posts, replies and lines vanish the moment the chat closed, and every circle thread between the two
-- closed with it. That tied the chat's alias to a name. Now the block is only its `block_aliases` row, marked with the chat it was made in:
-- it closes that one chat both ways (THEY_CLOSED and I_CLOSED in routes/bond.ts) and nothing else. A row with a `chat_id` is never read as a
-- block on anonymous writing either, since a chat opened from a friend knows who is behind it: blocking there and watching which anonymous
-- posts vanish would say who wrote them. NULL is a block behind an anonymous writer's made-up name, as before.
-- No index: every read of it goes through the UNIQUE (blocker_id, blocked_id, alias) index's first two columns.
ALTER TABLE block_aliases ADD COLUMN chat_id TEXT REFERENCES bond_chats(id) ON DELETE CASCADE;

-- Blocks made from inside a chat before this: the made-up name is the other side's alias in a chat between the two. Bond's aliases are two
-- words and never hold a digit, while an anonymous writer's always ends in two digits (anonAliasFrom), so no other block is matched.
UPDATE block_aliases
SET chat_id = (
  SELECT c.id FROM bond_chats c
  WHERE (c.a_user_id = block_aliases.blocker_id AND c.b_user_id = block_aliases.blocked_id AND c.b_alias = block_aliases.alias)
     OR (c.b_user_id = block_aliases.blocker_id AND c.a_user_id = block_aliases.blocked_id AND c.a_alias = block_aliases.alias)
  ORDER BY c.created_at
  LIMIT 1
)
WHERE chat_id IS NULL;

-- The `blocks` rows only those chat blocks held up go: a row not made by name stands only while a block behind an anonymous name remains.
DELETE FROM blocks
WHERE by_name = 0
  AND NOT EXISTS (SELECT 1 FROM block_aliases ba WHERE ba.blocker_id = blocks.blocker_id AND ba.blocked_id = blocks.blocked_id AND ba.chat_id IS NULL);

-- 2. An account kept only on a device (no email) shows on no board. The column started at 1 for every account until today, so device
-- accounts were on the leaderboard without ever choosing it, though they make nothing others can see until they add an email
-- (emailFirst.ts). Help and the privacy page always said a new account starts opted out; turning the switch on needs an email.
-- Accounts with an email keep the state they had.
UPDATE users SET leaderboard_opt_in = 0 WHERE email IS NULL AND leaderboard_opt_in = 1;
