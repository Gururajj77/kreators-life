-- 0229: an onboard check made by the band finder (2026-12-01, round 12). The confirm writes an assessments row of kind 'onboard' so the
-- routine, the contract, Daily's By context, Plan my week and the plan keep reading the one row they always read: its focus is the band and
-- Yourself, it holds no placements, and these columns say it came from the band finder. NULL on every older row, so they read as before.
-- No index: read with their own row, newest first through assessments_user.
ALTER TABLE assessments ADD COLUMN band_check_id TEXT;
ALTER TABLE assessments ADD COLUMN band TEXT;
