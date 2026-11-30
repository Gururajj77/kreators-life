-- 0216: one clear switch for AI chat on the life plan (2026-11-30, the founder's yes to "Let AI chat read my life plan", off by default, on
-- the life map and under AI chat on the Profile tab). The person's consent, kept on their own row: 1 while the assistant and the Companion
-- may read the plan's words through read_life_plan (still only on a model that keeps nothing), 0 otherwise. It replaces the older rule that
-- opened the plan once both the Life map and the Life map answers tables were shown to AI chat; those two switches go on opening only their
-- own tables. A column of its own, not a key in ai_tables_json, since that list holds All tables' tables and Share all and Share none set it
-- whole. Read with the session's own row (SELECT u.*), so asking costs no round trip. No index: it is only ever read by the person's id.
ALTER TABLE users ADD COLUMN ai_life_plan INTEGER NOT NULL DEFAULT 0;

-- Nothing anyone allowed stops: whoever had both tables shown to AI chat (the old door) gets the new switch on. The list is written only by
-- the app as JSON.stringify of table keys, so each key sits in quotes; LIKE reads it without json_each, which would stop the migration on a
-- row that is not valid JSON.
UPDATE users SET ai_life_plan = 1 WHERE ai_tables_json IS NOT NULL AND ai_tables_json LIKE '%"lifeMap"%' AND ai_tables_json LIKE '%"lifeMapAnswers"%';
