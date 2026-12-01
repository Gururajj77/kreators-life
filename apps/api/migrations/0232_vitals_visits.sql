-- 0232: cookieless visit counts with no new beacon (2026-12-01, round 12; to-do r3-21). The vitals note says whether it was the first view of
-- a visit and, for a visit from another site, that site's host (lower case, 64 letters at most). Still no id, address, agent or cookie.
-- No index: Dev Tools reads the last eight weeks through idx_web_vitals_created.
ALTER TABLE web_vitals ADD COLUMN first INTEGER NOT NULL DEFAULT 0 CHECK (first IN (0, 1));
ALTER TABLE web_vitals ADD COLUMN ref_host TEXT;
