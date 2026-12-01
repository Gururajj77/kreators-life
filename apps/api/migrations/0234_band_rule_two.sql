-- 0234: the band finder asks more kinds of question (2026-12-01, round 12; the founder: "mix and match more types of questions", "questions that
-- directly answer how or where a person operates", "insecurities", then "give option to add own insecurities as well"). Rule 2 scores them
-- (packages/shared/src/band.ts); older rows stay rule 1.
-- answers_json: { pairs, scale, days, stuck, picksOnly } by band key and number; carry_json: the keys of the lines the person carries, '[]' for
-- None of these, NULL when not asked. Never a word of the table. carry_own_json: the person's own lines (their words, never the table's), owner
-- only: in their export, never a coach's, AI chat's or a super admin's, gone with an erase, Clear my pillars' session switch and the account.
-- No index: read with their own row.
ALTER TABLE band_checks ADD COLUMN rule INTEGER NOT NULL DEFAULT 1 CHECK (rule IN (1, 2));
ALTER TABLE band_checks ADD COLUMN answers_json TEXT;
ALTER TABLE band_checks ADD COLUMN carry_json TEXT;
ALTER TABLE band_checks ADD COLUMN carry_own_json TEXT;
