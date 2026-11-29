-- Accounts (2026-11-29, the founder): a session of an account with an email ends after 90 days without use, an account nobody uses for a
-- year is closed and then deleted a month later unless it is opened again, and a session token is kept only as its hash.
--
-- Hashing needs no step here: SQLite has no SHA-256, so the Worker rewrites each session to 'h:' + SHA-256 of its token the first time
-- it is used after this (sessions.ts), looking up both forms on the primary key until then, so nobody is signed out by the deploy.

-- The UTC day a session was last used, written at most once a day (sessions.ts). Every session open now counts as used today, so the
-- 90 days start from the deploy, never from the day a session was made.
ALTER TABLE sessions ADD COLUMN last_seen_at TEXT;
UPDATE sessions SET last_seen_at = date('now');

-- Why a device was signed out: NULL for the device limit (the rows written before this), 'expired' after 90 days unused, 'everywhere'
-- for Sign out everywhere on the Profile tab.
ALTER TABLE session_evictions ADD COLUMN reason TEXT;

-- The UTC day of the account's last use (written with the session's daily write and at every sign-in), when it was told it closes in a
-- month, and when and why it was closed ('inactive', or 'deleting' once the month is over and the delete has begun).
ALTER TABLE users ADD COLUMN last_active_on TEXT;
ALTER TABLE users ADD COLUMN inactive_warned_at TEXT;
ALTER TABLE users ADD COLUMN closed_at TEXT;
ALTER TABLE users ADD COLUMN closed_why TEXT;
-- Every account alive now counts as used today, so nobody is warned before a year has passed from the deploy. A deleted member has no handle.
UPDATE users SET last_active_on = date('now') WHERE handle IS NOT NULL;

-- The cron's inactivity job finds who to warn and who to close by their last day of use, among accounts still open, so a quiet tick reads
-- only the accounts past the cutoff, never every account.
CREATE INDEX idx_users_last_active ON users (last_active_on) WHERE closed_at IS NULL;
-- And who to delete, among the few closed accounts.
CREATE INDEX idx_users_closed ON users (closed_at) WHERE closed_at IS NOT NULL;
