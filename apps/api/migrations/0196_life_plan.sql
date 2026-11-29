-- 0196: the life plan's engine (2026-11-29, the founder: the scale defines which relationships need work, three examples in place of one
-- question about last week, the last day against an ideal day, the five areas ranked by what matters and where the person struggles, and
-- movement shown when progress happens). Five columns on assessments, each NULL on a check made before them, so every older row reads as
-- before; nothing is rewritten. Each is read by its one reader in packages/shared/src/lifePlan.ts (parseIdealDay in session.ts), owner only,
-- in the export (SELECT * FROM assessments), gone with the account and with an erase of progress, as the assessments always were.
-- No new index: a check is read newest first through assessments_user (user_id, created_at), and its placements through the
-- (assessment_id, relationship) unique index.

-- What matters most (the five areas in the person's order) and how much each is a struggle, 1 to 5 (AreaInputs, parseAreaInputs). The live
-- ranking is worked out on read from the newest of these and Life's signals.
ALTER TABLE assessments ADD COLUMN areas_json TEXT;
-- The map walked once: each of the sixteen feelings with the relationships where it shows up (ScaleAnswers, parseScale). The placements
-- rows are still written from it through placementFromPicks, so every reader of placements reads them as before.
ALTER TABLE assessments ADD COLUMN scale_json TEXT;
-- The three example situations marked Often, Sometimes or Not really, by relationship and level (ExampleAnswers, parseExamples). Kept as
-- marks only, never the example's words, which live in code (levelExamples.ts).
ALTER TABLE assessments ADD COLUMN examples_json TEXT;
-- The day the person would like: wake-up, lights out, work start and end (IdealDay, parseIdealDay). The weekly ramp moves toward its
-- wake-up and lights out; real_day_json stays the last day as it went, which the routine starts from.
ALTER TABLE assessments ADD COLUMN ideal_day_json TEXT;
-- The area ranking at the moment of the check, numbers only (StoredRank: area, rank, points, struggle, score), so the history shows how
-- the ranking changed without a later change of wording rewriting it.
ALTER TABLE assessments ADD COLUMN area_rank_json TEXT;
