-- 0185: Bond chats by where they started, and a deleted line kept hidden for a while (2026-11-29, the founder: "apply best practice and also
-- allow blocking and storing chat history and deleting past message but keeping them for security reasons").
--
-- Before this a pair of people had one chat (UNIQUE (a_user_id, b_user_id)), so a chat two friends opened could be the same thread, under the
-- same made-up names, as one they once opened at a circle table: whoever knew one side by name could read who sat behind an alias. Now a chat
-- belongs to the place it started (`context`): '' for a chat opened from Bond (a friend, a page, someone met at an event), and
-- 'circle:<group id>' for one opened at a circle table, each its own thread under its own aliases.
--
-- Every chat and line is kept as it was: the ids, both aliases, who wrote what and when, and last_message_at (the chat list's order). A chat
-- opened at a circle table is tied to the table both people shared, the latest one whose chat had opened by the time the chat was made, else
-- the latest they shared; one whose table is gone keeps 'circle:' and stays its own thread. No row a person can see is lost.
--
-- `bond_messages.deleted_at`: a line its writer deleted leaves the chat for both sides at once, but its words are kept, hidden, for thirty days,
-- so a report about the chat inside that time carries them to the team (support_tickets.team_note, migration 0187). Then the cron's tidy-up
-- removes the row (RETENTION_DAYS.chatDeletedLines). The export lists the person's own deleted lines until then; deleting the account removes them.
--
-- The old table is rebuilt, since SQLite cannot drop a UNIQUE. bond_messages refers to bond_chats, so it is rebuilt too and dropped first: the new
-- lines table refers to the new chats table, and renaming that one to bond_chats carries the reference with it, so dropping the old chats table
-- deletes nothing through ON DELETE CASCADE. defer_foreign_keys holds the checks to the end, as 0101 and 0127 do.
PRAGMA defer_foreign_keys = true;

CREATE TABLE bond_chats_new (
  id TEXT PRIMARY KEY,
  a_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  b_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  a_alias TEXT NOT NULL,
  b_alias TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'bond',
  context TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_message_at TEXT,
  UNIQUE (a_user_id, b_user_id, context)
);

INSERT INTO bond_chats_new (id, a_user_id, b_user_id, a_alias, b_alias, source, context, created_at, last_message_at)
SELECT
  c.id, c.a_user_id, c.b_user_id, c.a_alias, c.b_alias, c.source,
  CASE WHEN c.source = 'circle' THEN 'circle:' || COALESCE(
    (SELECT m1.group_id FROM circle_members m1
       JOIN circle_members m2 ON m2.group_id = m1.group_id AND m2.user_id = c.b_user_id
       JOIN circle_groups g ON g.id = m1.group_id
      WHERE m1.user_id = c.a_user_id AND g.chat_opens_at <= c.created_at
      ORDER BY g.chat_opens_at DESC LIMIT 1),
    (SELECT m1.group_id FROM circle_members m1
       JOIN circle_members m2 ON m2.group_id = m1.group_id AND m2.user_id = c.b_user_id
       JOIN circle_groups g ON g.id = m1.group_id
      WHERE m1.user_id = c.a_user_id
      ORDER BY g.chat_opens_at DESC LIMIT 1),
    '') ELSE '' END,
  c.created_at, c.last_message_at
FROM bond_chats c;

CREATE TABLE bond_messages_new (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL REFERENCES bond_chats_new(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  deleted_at TEXT
);

INSERT INTO bond_messages_new (id, chat_id, user_id, body, created_at, deleted_at)
SELECT id, chat_id, user_id, body, created_at, NULL FROM bond_messages;

DROP TABLE bond_messages;
DROP TABLE bond_chats;
ALTER TABLE bond_chats_new RENAME TO bond_chats;
ALTER TABLE bond_messages_new RENAME TO bond_messages;

-- The person's chats, newest first, from either side (as before).
CREATE INDEX idx_bond_chats_a ON bond_chats(a_user_id, last_message_at);
CREATE INDEX idx_bond_chats_b ON bond_chats(b_user_id, last_message_at);
-- A chat's lines in order (as before).
CREATE INDEX idx_bond_messages_chat ON bond_messages(chat_id, created_at);
-- The tidy-up finds deleted lines past their thirty days without reading every line: only deleted ones are in it.
CREATE INDEX idx_bond_messages_deleted ON bond_messages(deleted_at) WHERE deleted_at IS NOT NULL;

PRAGMA defer_foreign_keys = false;
