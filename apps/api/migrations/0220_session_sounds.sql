-- 0220: the short strategy session (2026-11-30, the founder: "the strategy session is too much work right now and too confusing, lets make it
-- simpler by asking the right questions"). What the person said in it, kept as they said it: up to three things that weigh on them and how
-- often each everyday line sounded like them (Sounds, parseSounds in packages/shared/src/sessionSounds.ts), by key only, never the lines'
-- words, which live in the Worker (apps/api/src/sessionWords.ts). The placements rows are still written from it (placementsFromSounds), so
-- every reader of the map reads them as before; this column lets the life map show what was said and the next check start from it.
-- NULL on every check made by walking the map and on every check made before it, so every older row reads as before; nothing is rewritten.
-- Owner only, in the export (SELECT * FROM assessments), gone with the account and with an erase of progress, as the assessments always
-- were; never in a coach's or AI chat's reading of the plan. No index: read only with its own row, newest first through assessments_user.
ALTER TABLE assessments ADD COLUMN sounds_json TEXT;
