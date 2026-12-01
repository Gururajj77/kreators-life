-- 0233: the Journal's morning and evening cards for a person with a band (2026-12-01, round 12; plan-final section 4, the founder's answer 6).
-- One row per person per day, like gratitude_days: which prompt each card showed (a key of apps/api/src/bandWords.ts, never its words), the
-- choice picked (0, 1, 2), the optional question shown (a key, or 'follow' for the evening prompt's own question) and the person's own line.
-- Owner only; journal data: in the export, kept through an erase of progress and Clear my pillars, gone with the account.
CREATE TABLE IF NOT EXISTS reflection_days (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,                                   -- the person's own day, YYYY-MM-DD, from their device
  band TEXT NOT NULL,                                  -- the band (a relationship key) the cards were for that day
  morning_key TEXT, morning_choice INTEGER CHECK (morning_choice IN (0, 1, 2)), morning_q TEXT, morning_text TEXT,
  evening_key TEXT, evening_choice INTEGER CHECK (evening_choice IN (0, 1, 2)), evening_q TEXT, evening_text TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  -- One day per person, and the index for the month line, Notice it's count and the export (user_id, day range).
  PRIMARY KEY (user_id, day)
);
-- An entry written from Your questions keeps the question's key (a key of bandWords.ts; never the words), so Journal can show the question
-- over it. An own line's question (Addendum A1) is the app's template round the person's own words, so it is the entry's title instead. NULL
-- for every other entry. No index: read with its own row.
ALTER TABLE journal_entries ADD COLUMN question_key TEXT;
