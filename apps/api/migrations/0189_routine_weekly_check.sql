-- 0189: the strategy session's weekly check (2026-11-29, the founder: "build them"). Three columns on contracts and one index. Nothing
-- else is rewritten; a contract's words, days, penalty and signature stay as they were signed.

-- When the weekly check (routineWeeks.ts, a job in the cron's list) next reads this contract: the instant the person's Sunday (the
-- contract's next_weekly) is over in their zone. It is also the check's claim: the batch that reads a week moves it on only from the
-- value it read, so a week is read once however often the cron runs. NULL on a contract a newer one replaced, so only the person's
-- latest contract is ever read.
ALTER TABLE contracts ADD COLUMN ramp_at TEXT;
-- The routine streak: weeks kept since signing. With the "The streak breaks" choice a short week puts it back to zero.
ALTER TABLE contracts ADD COLUMN weeks_kept INTEGER NOT NULL DEFAULT 0;
-- What the check found for the last week it read (RoutineWeek in shared session.ts), for Daily's routine card and the life map.
ALTER TABLE contracts ADD COLUMN last_week_json TEXT;

-- Each person's latest contract starts being read the morning after its stored weekly day (UTC midnight; the check reads the person's
-- own day before it judges, and sets the exact instant for their zone from then on). A weekly day long gone reads only the week that just
-- ended (routineWeekToJudge), never weeks before this check existed.
UPDATE contracts SET ramp_at = strftime('%Y-%m-%dT%H:%M:%fZ', next_weekly, '+1 day')
WHERE next_weekly GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  AND NOT EXISTS (SELECT 1 FROM contracts n WHERE n.user_id = contracts.user_id AND (n.signed_at > contracts.signed_at OR (n.signed_at = contracts.signed_at AND n.rowid > contracts.rowid)));

-- The check's read on every tick: only the contracts whose week is over, soonest first. Partial, so a quiet tick reads nothing and the
-- many replaced contracts (ramp_at NULL) are never in it.
CREATE INDEX IF NOT EXISTS idx_contracts_ramp_at ON contracts (ramp_at) WHERE ramp_at IS NOT NULL;
