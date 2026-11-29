-- 0184: sessions unused for 90 days are removed, not only refused (2026-11-29, the review of round 3).
--
-- RETENTION says a session of an account with an email is kept until 90 days pass without a visit. The session check refused such a session
-- only when it was sent again, and nothing removed one that never was, so it stayed (and held one of the account's device places) for as
-- long as the account lived. The cron's hourly tidy-up (`tidyOld` in cron.ts) now moves them to `session_evictions` as 'expired' and deletes
-- them. This index lets it find them by their last day of use, so a quiet hour reads none of the rest.
CREATE INDEX idx_sessions_seen ON sessions (last_seen_at);
