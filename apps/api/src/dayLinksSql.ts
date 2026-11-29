/**
 * The day in your apps' Journal read (GET /today/day-links, routes/dayLinks.ts), in a file of its own with no imports, so a shared test runs
 * the very statement on node:sqlite. ?1 the person, ?2 and ?3 the day's UTC window from their own midnight, ?4 the day.
 *
 * Entries filed on the person's own day, and gratitude lines with words in them, counted in SQL, so no word leaves the database. Every
 * writer stores `lines_json` as a list of `{ prompt, text }` objects, but an older or hand-changed row may hold something else: json_valid
 * checks only the whole document, and json_extract on a plain text item (`["thanks"]`, or an object's string values) raises "malformed
 * JSON", which would fail the whole batch and every card with it (the review of 2026-11-29). So an item counts only when it is an object
 * whose text has words; the CASE keeps json_extract from ever seeing anything else.
 */
export const JOURNAL_DAY_SQL = `SELECT (SELECT COUNT(*) FROM journal_entries WHERE user_id = ?1 AND created_at >= ?2 AND created_at < ?3) AS entries,
  (SELECT COUNT(*) FROM gratitude_days g, json_each(CASE WHEN json_valid(g.lines_json) THEN g.lines_json ELSE '[]' END) j
     WHERE g.user_id = ?1 AND g.day = ?4
       AND CASE WHEN j.type = 'object' THEN trim(COALESCE(json_extract(j.value, '$.text'), '')) ELSE '' END != '') AS lines`;
