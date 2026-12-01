-- 0235: a band stage's path (2026-12-01, round 12; plan-final section 6). see_key: the 7RP card's See it pick (a key c.<band>.<n>, never its
-- words); see_at when it was picked; offer_check: the check whose moving-on offer the person answered "Stay here a while", so the offer waits
-- for a newer check. circle_json (0228) now holds the circle's best counts so far. No index: read with the open stage (band_stages_open).
ALTER TABLE band_stages ADD COLUMN see_key TEXT;
ALTER TABLE band_stages ADD COLUMN see_at TEXT;
ALTER TABLE band_stages ADD COLUMN offer_check TEXT;
