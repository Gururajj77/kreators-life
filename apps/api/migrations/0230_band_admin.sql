-- 0230: Admin's Band finder (2026-12-01, round 12; the founder's answer 5: nothing reaches everyone until he has read every line and 8 of 10
-- people he coached match his own read). A pilot person is asked first and is counted only after their yes. Never in All tables.
CREATE TABLE IF NOT EXISTS band_pilot (
  user_id TEXT PRIMARY KEY,
  read TEXT NOT NULL,                                  -- the founder's own read of their band (a band key)
  added_by TEXT,                                       -- the super admin who added them; NULL once that account is deleted
  since TEXT NOT NULL,                                 -- the pilot counts their first band check from here ("Ask them again" moves it)
  agreed_at TEXT,                                      -- their yes to the pilot; NULL while asked (nothing of theirs is shown to the team then)
  added_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
-- The delete finds the rows an admin added, to clear who added them, without reading the whole list.
CREATE INDEX IF NOT EXISTS band_pilot_added_by ON band_pilot (added_by) WHERE added_by IS NOT NULL;
-- The one switch. No person column: who changed it is in the audit log (band.gate).
CREATE TABLE IF NOT EXISTS band_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  open INTEGER NOT NULL DEFAULT 0 CHECK (open IN (0, 1)),
  changed_at TEXT
);
INSERT OR IGNORE INTO band_settings (id, open, changed_at) VALUES (1, 0, NULL);
-- A super admin's read of each line of the bank: OK, or Change with a note, and the hash of the words read, so a line changed since reads as
-- unread again. One row per key, the newest read. Only a founder's OK counts toward opening (founder = 1).
CREATE TABLE IF NOT EXISTS band_word_reviews (
  key TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('ok', 'change')),
  note TEXT NOT NULL DEFAULT '',
  hash TEXT NOT NULL,
  founder INTEGER NOT NULL DEFAULT 0 CHECK (founder IN (0, 1)),
  reviewer_id TEXT,
  reviewed_at TEXT NOT NULL
);
-- The export and the delete find one reviewer's rows without reading all of them.
CREATE INDEX IF NOT EXISTS band_word_reviews_reviewer ON band_word_reviews (reviewer_id) WHERE reviewer_id IS NOT NULL;
