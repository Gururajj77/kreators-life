-- 0227: the band finder (2026-12-01, round 12; the founder: "one band for the whole person"). One row per run: what was picked (band keys
-- only, never a word: the words live in the Worker, apps/api/src/bandWords.ts), each band's score, the ranking, the finding and what the person
-- confirmed. Owner only; in the export; gone with the account, an erase of progress and Clear my pillars with its session switch on.
CREATE TABLE IF NOT EXISTS band_checks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  ref TEXT NOT NULL,                                   -- the device's name for this run, so picks sent twice keep one row
  kind TEXT NOT NULL CHECK (kind IN ('onboard', 'monthly')),
  bank TEXT NOT NULL CHECK (bank IN ('a', 'b')),
  words_hash TEXT NOT NULL,                            -- the hash of the bank's pick lines this run was served (Admin's pilot counts only current lines)
  picks_json TEXT NOT NULL,                            -- { sets, words, situation } by band key
  scores_json TEXT NOT NULL,                           -- { <band>: score } for all seven
  ranking_json TEXT NOT NULL,                          -- the seven, first to last
  margin INTEGER NOT NULL,
  clear INTEGER NOT NULL CHECK (clear IN (0, 1)),
  heavy INTEGER CHECK (heavy IN (0, 1)),               -- NULL when the feeling was not asked; never which feeling (data minimisation)
  finding TEXT NOT NULL,
  alternative TEXT,
  confirmed TEXT,
  how TEXT CHECK (how IN ('yes', 'alternative', 'picked')),
  marker INTEGER CHECK (marker IN (0, 1, 2)),
  stage_id TEXT,
  created_at TEXT NOT NULL,
  confirmed_at TEXT,
  marked_at TEXT
);
-- Picks sent twice (a slow network, two taps) find the first row instead of making a second, which would also flip the bank.
CREATE UNIQUE INDEX IF NOT EXISTS band_checks_ref ON band_checks (user_id, ref);
-- The person's checks newest first (GET /band, the bank count, the confirm's newest-check guard, the band table switch's EXISTS), and the first
-- after a date for Admin's pilot list.
CREATE INDEX IF NOT EXISTS band_checks_user ON band_checks (user_id, created_at);
