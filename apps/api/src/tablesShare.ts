import { andList, coachTableKeys, dataTableByKey, tableSwitchKey } from '@kreators/shared/dataTables';

/**
 * All tables (2026-11-13): which of a student's tables a coach may open. Stored in `coach_links.share_json` as `tables`, each key the
 * student's own yes for that one coach, off until they turn it on. Only keys the registry knows are ever saved or read, and never a table
 * with other people's details (2026-11-14, `tableReach`): the list form drops one, the one-table form refuses it (routes/coach.ts).
 */

/** The tables a share holds, cleaned: known keys a coach may be shown only, each once, in the registry's order. */
export const sharedTables = (raw: unknown): string[] => coachTableKeys(raw);

/** "started sharing the tables Tasks and Mood; stopped sharing the table Journal entries", or '' when nothing changed. Names only, never contents. */
export function tablesChange(before: readonly string[], after: readonly string[]): string {
  const name = (k: string) => dataTableByKey[k]?.name ?? k;
  const said = (verb: string, keys: string[]) => (keys.length ? `${verb} ${keys.length === 1 ? 'the table' : 'the tables'} ${andList(keys.map(name))}` : '');
  const on = after.filter((k) => !before.includes(k));
  const off = before.filter((k) => !after.includes(k));
  return [said('started sharing', on), said('stopped sharing', off)].filter(Boolean).join('; ');
}

/**
 * The settings inside an app that are on for this person, as `switch:<key>` (TABLE_SWITCHES in dataTables.ts): Business metrics, Reviews' own
 * switch, whose tables list and open only while it is on, as its routes answer only then; and (round 12) the band finder taken, whose two
 * tables list only for someone with a band check. One statement of two keyed reads; started in the same turn as a route's other reads, the
 * batch binding sends it with them. Added to the person's apps on wherever All tables reads them for the
 * person themself (their own list and pages, AI chat's, GET /me); a coach or an admin never reaches these tables, so never reads them.
 */
export async function tableSwitchesOn(db: D1Database, userId: string): Promise<string[]> {
  // Since 2026-12-01 (round 12) also whether the person has taken the band finder: its two tables list only then. Still one read, the band's
  // EXISTS through band_checks_user (user_id, created_at).
  // And (round 12, workflow C) the Journal's morning and evening cards: their table lists for someone with a reflection or a band check, so a
  // reflection kept through an erase or Clear my pillars still lists, opens and deletes. Both EXISTS through a primary key or band_checks_user.
  // GET /me reads this on every screen, so a Worker deployed a moment before migration 0227 falls back to Business metrics alone rather than
  // failing the account's read (one more trip, only then).
  const r = await db
    .prepare(
      'SELECT (SELECT enabled FROM kpi_prefs WHERE user_id = ?1) AS kpis, EXISTS (SELECT 1 FROM band_checks WHERE user_id = ?1) AS band, ' +
        '(EXISTS (SELECT 1 FROM reflection_days WHERE user_id = ?1) OR EXISTS (SELECT 1 FROM band_checks WHERE user_id = ?1)) AS reflections',
    )
    .bind(userId)
    .first<{ kpis: number | null; band: number; reflections: number }>()
    // A Worker a moment ahead of migration 0233 reads the band without the reflections, and one ahead of 0227 Business metrics alone.
    .catch(() =>
      db
        .prepare('SELECT (SELECT enabled FROM kpi_prefs WHERE user_id = ?1) AS kpis, EXISTS (SELECT 1 FROM band_checks WHERE user_id = ?1) AS band, 0 AS reflections')
        .bind(userId)
        .first<{ kpis: number | null; band: number; reflections: number }>()
        .catch(() => db.prepare('SELECT enabled AS kpis, 0 AS band, 0 AS reflections FROM kpi_prefs WHERE user_id = ?').bind(userId).first<{ kpis: number | null; band: number; reflections: number }>()),
    );
  return [
    ...(r?.kpis === 1 ? [tableSwitchKey('businessMetrics')] : []),
    ...(r?.band === 1 ? [tableSwitchKey('band')] : []),
    ...(r?.reflections === 1 ? [tableSwitchKey('reflections')] : []),
  ];
}
