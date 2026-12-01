-- 0225: the ranks a check kept, put right for the person's own order (2026-12-01, round 12; the founder's answer 3: the five areas are
-- reorderable and the person's order sticks). From this round a full order of the five is the ranking (areaPriority in
-- packages/shared/src/lifePlan.ts: rank = the person's place), but every check kept before it stored its ranks by the older weighted rule,
-- even when the order it read held all five. Left as they were, the first check after the deploy would show rank moves nobody made ("Mental:
-- second to first of your areas") in What moved, How you have moved and a month's review, which keeps them for good.
--
-- So, once: for every check whose area inputs hold all five areas in order (its own `areas_json`, else the newest earlier check's that has
-- one, as POST /session/assessment and PUT /session/check read them when the check was kept), each kept area's rank becomes its place in that
-- order. Its points, struggle and score stay as they are. A check whose inputs are one tap or none, or whose ranks already match, is not
-- touched, and a row that is not valid JSON is left alone (json_valid guards every read, so the migration never stops on one).
-- A later reorder (PUT /session/areas) still leaves the ranks a check kept as they were that day: this runs once, on the rows as they are now.
-- No new index: one pass over assessments, each earlier check read through assessments_user (user_id, created_at).
WITH checked AS (
  SELECT a.id AS id,
    CASE WHEN json_valid(a.area_rank_json) AND json_type(a.area_rank_json) = 'array' THEN a.area_rank_json END AS ranks,
    (SELECT CASE WHEN json_valid(x) THEN x END FROM (SELECT COALESCE(a.areas_json, (
      SELECT e.areas_json FROM assessments e
      WHERE e.user_id = a.user_id AND e.areas_json IS NOT NULL AND (e.created_at < a.created_at OR (e.created_at = a.created_at AND e.rowid < a.rowid))
      ORDER BY e.created_at DESC, e.rowid DESC LIMIT 1)) AS x)) AS inputs
  FROM assessments a
  WHERE a.area_rank_json IS NOT NULL
),
ordered_checks AS (
  SELECT id, ranks, inputs FROM checked
  WHERE ranks IS NOT NULL AND inputs IS NOT NULL
    AND (SELECT COUNT(DISTINCT o.value) FROM json_each(inputs, '$.order') o WHERE o.value IN ('physical', 'financial', 'mental', 'emotional', 'spiritual')) = 5
)
UPDATE assessments SET area_rank_json = (
  SELECT json_group_array(CASE WHEN r.type = 'object' THEN json_set(r.value, '$.rank', COALESCE(
    (SELECT o.key + 1 FROM json_each(f.inputs, '$.order') o WHERE o.value = json_extract(r.value, '$.area')),
    json_extract(r.value, '$.rank'))) ELSE r.value END)
  FROM ordered_checks f, json_each(f.ranks) r WHERE f.id = assessments.id
)
WHERE id IN (
  SELECT f.id FROM ordered_checks f, json_each(f.ranks) r
  WHERE r.type = 'object'
    AND (SELECT o.key + 1 FROM json_each(f.inputs, '$.order') o WHERE o.value = json_extract(r.value, '$.area')) IS NOT json_extract(r.value, '$.rank')
);
