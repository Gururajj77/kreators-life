-- 0183: an account with an email is closed only once its warning email really went out (2026-11-29, the review of round 3).
--
-- The inactivity job (inactivity.ts) tells an account a month ahead that it closes. Until now the stamp `inactive_warned_at` was written
-- whether or not the email went, so while mail is not set up, or Resend is down at that tick, an account with an email could be closed and
-- then deleted without one mail. `inactive_mailed_at` is written only when the provider took the mail ('sent'), and the close needs it to be
-- a month old for an account with an email. A warning whose mail did not go is tried again at most once a day; each try moves
-- `inactive_warned_at` to the try, so the month always runs from a mail that went. Cleared wherever `inactive_warned_at` is cleared (a use,
-- a sign-in, a reopen, the delete).
ALTER TABLE users ADD COLUMN inactive_mailed_at TEXT;

-- The daily retry finds the warned accounts with an email whose mail has not gone, oldest try first, without walking every account past the
-- warning cutoff: only those rows are in this index, so a quiet tick reads none.
CREATE INDEX idx_users_unmailed ON users (inactive_warned_at) WHERE inactive_warned_at IS NOT NULL AND inactive_mailed_at IS NULL AND closed_at IS NULL AND email IS NOT NULL;
