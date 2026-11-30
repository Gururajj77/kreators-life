-- 0208: the life plan's monthly check (2026-11-30, its step 5; the founder accepted "a monthly re-check that moves you to the next pillar
-- or area"). One column on users and one index. Nothing else is rewritten.

-- When the monthly check's reminder (lifeChecks.ts, a job in the cron's list) next looks at this person: nine in the morning, in their zone,
-- on the day their check is due (the contract's monthly review, else thirty days after their last check). It is only a wake-up time: the
-- cron works the due day out again from the checks and the contract each time it looks, so a time written in an older zone or a backfill
-- is put right, never trusted. It is also the claim: the batch that sends the note moves it on only from the value it read, so a day's note
-- goes once however often the cron runs. NULL for someone with no check, and after a check due with no contract has been reminded.
ALTER TABLE users ADD COLUMN check_remind_at TEXT;

-- Everyone who already has a check is looked at on the first tick after this migration, which sets their exact time (or clears it when
-- the check is long past with no contract), a hundred people a tick.
UPDATE users SET check_remind_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE check_remind_at IS NULL AND id IN (SELECT user_id FROM assessments);

-- The reminder's read on every tick: only the people whose time has come, soonest first. Partial, so a quiet tick reads nothing and the
-- many people with no check are never in it.
CREATE INDEX IF NOT EXISTS idx_users_check_remind ON users (check_remind_at) WHERE check_remind_at IS NOT NULL;
