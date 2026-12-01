-- 0228: the band being worked on (2026-12-01, round 12). A stage opens when a person confirms a band that is not their open stage's and ends
-- when another opens (workflow C adds moving on). The marker is where they sit inside it (0 the shadow side, 1 turning, 2 the light side).
-- circle_json is workflow C's, NULL until C writes it.
CREATE TABLE IF NOT EXISTS band_stages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  relationship TEXT NOT NULL,
  how TEXT NOT NULL CHECK (how IN ('finder', 'picked', 'moved')),
  check_id TEXT,
  marker INTEGER CHECK (marker IN (0, 1, 2)),
  circle_json TEXT,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  ended_how TEXT CHECK (ended_how IN ('replaced', 'moved'))
);
-- One open band per person: the confirm closes the open one and opens the next in one batch, so a second open row is refused.
CREATE UNIQUE INDEX IF NOT EXISTS band_stages_open ON band_stages (user_id) WHERE ended_at IS NULL;
-- The person's stages in order (the export, All tables' default sort, workflow C's history).
CREATE INDEX IF NOT EXISTS band_stages_user ON band_stages (user_id, started_at);
