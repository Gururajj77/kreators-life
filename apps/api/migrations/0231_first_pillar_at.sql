-- 0231: a pillar's character keeps its grown form after Clear my pillars (2026-12-01, round 12; the to-do list's cm-02, the founder's
-- standing rule). The first day each relationship had a pillar, kept apart from the nodes, so clearing the pyramids never takes the age back.
-- Stamped by clearPillars.ts inside its own batch, before the delete, from the pillars about to go (so every way a pillar was made counts:
-- the vibe check, the template, the layer sheet, the assistant); an erase of progress clears it with the scores. Archived pillars never
-- count, as GET /me's age reads none. No index: read with its own row (relationship_scores' primary key).
ALTER TABLE relationship_scores ADD COLUMN first_pillar_at TEXT;
UPDATE relationship_scores SET first_pillar_at = (SELECT MIN(n.created_at) FROM nodes n WHERE n.user_id = relationship_scores.user_id
  AND n.relationship = relationship_scores.relationship AND n.kind = 'pillar' AND n.status != 'archived') WHERE first_pillar_at IS NULL;
