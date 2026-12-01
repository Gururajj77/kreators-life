import { Hono } from 'hono';
import { DEFAULT_ZONE, DONE_PAGE_SIZE, DONE_PAGE_SIZES, LIFE_AREA_ORDER, type LifeAreaKey, type RelationshipKey } from '@kreators/shared';
import { DONE_LIST_PREFIX, DONE_NO_PROJECT, DONE_PILLAR_ORDER, DONE_SEARCH_MAX, doneComparePeriod, doneListPeriod, parseDoneKind, parseDoneSort, parseDoneView, type DoneListProject, type DoneListResponse, type DoneListSummary, type DoneListTask, type DoneSort, type DoneView } from '@kreators/shared/doneList';
import type { AppEnv } from '../env';
import { DATE_RE, dayInZone, likeFit, pageOf, paged, personDay, toNode, type NodeRow } from '../db';
import { dayPlan, loadBlocking } from '../timeBlocks';
import { readTaskCut, tagsNeedBlocks } from '../taskCut';
import { periodWindow } from './reviews';

/**
 * The Done tasks page (2026-11-30, the founder: "put all done tasks in a different page for review or reflection linked in daily itself,
 * right now i dont see a way to check all completed tasks list with appropriate filters or tags or sorts"). GET /today/done-list answers one
 * period of the person's ticked tasks (a day to a year, or All time): the period's numbers, a page of the tasks that match the filters, how
 * many match, and the projects to filter by. Mounted at /today/done-list, so it is core like the rest of Daily; owner only, every statement
 * filtering by the session user. Writes nothing.
 *
 * Workers Free: every read walks `idx_nodes_user_done` (user_id, kind, status, completed_at) over the period's range, and the reads go out
 * together, so `batchedReads` sends them as one round trip (one more, first, only when a time block tag asks for the person's blocks).
 * The page is LIMIT size + 1 and is read on every ask. The rest walk the whole period, so they are read only when asked (the round-10 review,
 * 2026-11-30: a page turn, a sort or a view re-read every tick of All time four times): `numbers=1` adds the period's numbers (one
 * aggregate), the comparison (one COUNT) and the projects to filter by (a lookup by id of the projects those tasks sit under), which the
 * screen asks for only when the period changes or a write marked them stale, and `count=1` adds how many match, which it asks for only on
 * the first load and after a filter or a search changes (as All tables counts). Without them those fields are null. Every value a person
 * typed (the search, a project id) is bound; everything else written into the SQL comes from a fixed list (the cuts, the pillars, the
 * areas, the sorts) or is a number the server worked out (the zone's offset).
 */
export const doneList = new Hono<AppEnv>();

/** A project id's shape (the person's own ids are found by the owner filter). */
const PROJECT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
/** The projects the Project filter lists, the one asked for first (as All tables' project list holds). */
export const DONE_PROJECTS_MAX = 200;
/** All time has no end: a tick made after the person's own midnight (a device a day behind their zone) still counts. */
const NO_END = '9999-12-31T23:59:59.999Z';
/** The seven in their own order, as SQL (keys from a fixed list). */
const PILLAR_RANK_SQL = (col: string) => `CASE ${col} ${DONE_PILLAR_ORDER.map((k, i) => `WHEN '${k}' THEN ${i}`).join(' ')} ELSE 9 END`;
/** Inside a group, the order the person picked; the id last, so a page never shuffles rows that tie. */
const SORT_SQL: Record<DoneSort, string> = {
  newest: 'n.completed_at DESC, n.id ASC',
  oldest: 'n.completed_at ASC, n.id ASC',
  priority: 'COALESCE(n.priority, 4) ASC, n.completed_at DESC, n.id ASC',
  pillar: `${PILLAR_RANK_SQL('n.relationship')} ASC, n.completed_at DESC, n.id ASC`,
  xp: 'n.xp DESC, n.completed_at DESC, n.id ASC',
};
/** The view orders first, so each group's rows come together. By day with the newest or oldest sort is the done order itself (a fixed offset
 *  keeps a stamp's day in step with the stamp), which is the index's own order, so nothing is sorted. */
function orderSql(view: DoneView, sort: DoneSort, day: string): string {
  if (view === 'day') return sort === 'newest' || sort === 'oldest' ? SORT_SQL[sort] : `${day} DESC, ${SORT_SQL[sort]}`;
  if (view === 'pillar') return `${PILLAR_RANK_SQL('n.relationship')} ASC, ${SORT_SQL[sort]}`;
  return `CASE WHEN p.id IS NULL THEN 1 ELSE 0 END, p.title COLLATE NOCASE ASC, n.parent_id ASC, ${SORT_SQL[sort]}`;
}

doneList.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const zone = user.timezone || DEFAULT_ZONE;
  const device = c.req.query('day');
  if (device !== undefined && !DATE_RE.test(device)) return c.json({ error: 'Send today as a real day, like 2026-11-30.' }, 400);
  // The person's own today: the device's when it is within a day of their zone's, else their zone's, never the server's UTC day.
  const today = personDay(device, zone);
  const kindAsk = c.req.query('kind');
  const kind = kindAsk === undefined || kindAsk === '' ? 'week' : parseDoneKind(kindAsk);
  if (!kind) return c.json({ error: 'Pick a day, a week, a month, a quarter, a half year, a year or all time.' }, 400);
  const dateAsk = c.req.query('date');
  if (dateAsk !== undefined && dateAsk !== '' && !DATE_RE.test(dateAsk)) return c.json({ error: 'Pick a real day, like 2026-11-30.' }, 400);
  const { period, future } = doneListPeriod(kind, dateAsk || today, today);
  if (future) return c.json({ error: 'That period has not started yet.' }, 400);

  // The window in UTC stamps from the person's own midnight; All time reaches back to the first tick and has no end (a device a day behind
  // the person's zone sends yesterday, whose midnight would leave today's ticks out). In SQL a stamp's own day in their zone is read by the
  // zone's offset at the window's start (All time: today's), as Reviews reads it: near enough for the order of By day and the period's on
  // time and late counts. A row's own day, its late mark and whether it can be unticked are read exactly, in JS, per stamp (`dayInZone`),
  // since in a zone that changes its clocks a tick within an hour of midnight in the other season would land on the next day.
  const win = periodWindow(period ?? { kind: 'day', start: today, end: today }, zone);
  const fromTs = period ? win.fromTs : '';
  const toTs = period ? win.toTs : NO_END;
  const day = win.localDay('n.completed_at');
  const wantNumbers = c.req.query('numbers') === '1';
  const wantCount = c.req.query('count') === '1';
  const sort = parseDoneSort(c.req.query('sort'));
  const view = parseDoneView(c.req.query('view'));
  const ask = pageOf(c, DONE_LIST_PREFIX, { sizes: DONE_PAGE_SIZES, fallback: DONE_PAGE_SIZE });

  // The cuts: Daily's own (the area and the tags a person tapped, readTaskCut), the project picked and a search of the titles. A block tag
  // reads the person's blocks first, placing a timed task by today's slots (near enough, as Past due and Done today do: a block picked by
  // hand is exact whatever the day).
  const tagsAsk = c.req.query('tags');
  const blocking = tagsNeedBlocks(tagsAsk) ? await loadBlocking(db, user.id, [today]) : null;
  const cut = readTaskCut((k) => c.req.query(k), blocking ? { blocks: blocking.blocks, slots: dayPlan(blocking, today).slots } : null);
  const projectAsk = c.req.query('project') ?? '';
  // "No project" (2026-12-01): the ticks whose pyramid was cleared sit under none (Clear my pillars, clearPillars.ts).
  const project = projectAsk === DONE_NO_PROJECT ? DONE_NO_PROJECT : PROJECT_ID_RE.test(projectAsk) ? projectAsk : '';
  const q = (c.req.query('q') ?? '').trim().slice(0, DONE_SEARCH_MAX).replace(/[%_]/g, '');
  const like = q ? `%${likeFit(q)}%` : '';
  // The typed values are bound, numbered after the window's three, and only those the cut uses (D1 takes exactly as many as the SQL names).
  const extra: string[] = [];
  const at = (v: string) => `?${3 + extra.push(v)}`;
  const listCut = `${cut.sql('n.')}${project === DONE_NO_PROJECT ? ' AND n.parent_id IS NULL' : project ? ` AND n.parent_id = ${at(project)}` : ''}${like ? ` AND n.title LIKE ${at(like)}` : ''}`;
  const base = `FROM nodes AS n INDEXED BY idx_nodes_user_done WHERE n.user_id = ?1 AND n.kind = 'task' AND n.status = 'done' AND n.completed_at >= ?2 AND n.completed_at < ?3`;
  const binds = [user.id, fromTs, toTs, ...extra];
  const limitAt = `?${binds.length + 1}`;
  const offsetAt = `?${binds.length + 2}`;

  const pillarCols = DONE_PILLAR_ORDER.map((k) => `SUM(CASE WHEN n.relationship = '${k}' THEN 1 ELSE 0 END) AS "r_${k}"`).join(', ');
  const areaCols = LIFE_AREA_ORDER.map((k) => `SUM(CASE WHEN n.life_area = '${k}' THEN 1 ELSE 0 END) AS "a_${k}"`).join(', ');
  const compare = period ? doneComparePeriod(period, today) : null;
  const compareWin = compare ? periodWindow(compare.period, zone) : null;

  const none = Promise.resolve(null);
  // The page: read on every ask.
  const pageRead = db
    .prepare(
      `SELECT n.*, p.title AS project_title,
              (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = n.id AND s.user_id = ?1) AS sub_total,
              (SELECT COUNT(s.done_at) FROM subtasks s WHERE s.task_id = n.id AND s.user_id = ?1) AS sub_done
       FROM nodes AS n INDEXED BY idx_nodes_user_done
       LEFT JOIN nodes AS p ON p.id = n.parent_id AND p.user_id = ?1
       WHERE n.user_id = ?1 AND n.kind = 'task' AND n.status = 'done' AND n.completed_at >= ?2 AND n.completed_at < ?3${listCut}
       ORDER BY ${orderSql(view, sort, day)} LIMIT ${limitAt} OFFSET ${offsetAt}`,
    )
    .bind(...binds, ask.limit, ask.offset)
    .all<NodeRow & { project_title: string | null; sub_total: number; sub_done: number }>();
  // How many match: only with `count=1`.
  const countRead = wantCount ? db.prepare(`SELECT COUNT(*) AS n ${base}${listCut}`).bind(...binds).first<{ n: number }>() : none;
  // The period's numbers, the whole period whatever the filters, only with `numbers=1`. Late is ticked on a day after the due day, in the
  // person's zone (by the window's one offset, as Reviews counts it); the habit rule is Reviews' own (`taskIsHabit`: the person's pick, else
  // repeating), so the two pages agree.
  const sumsRead = wantNumbers
    ? db
        .prepare(
          `SELECT COUNT(*) AS done, COALESCE(SUM(n.xp), 0) AS xp, ${pillarCols}, ${areaCols},
                  SUM(CASE WHEN n.life_area IS NULL THEN 1 ELSE 0 END) AS a_none,
                  SUM(CASE WHEN n.due_date IS NOT NULL AND ${day} <= n.due_date THEN 1 ELSE 0 END) AS on_time,
                  SUM(CASE WHEN n.due_date IS NOT NULL AND ${day} > n.due_date THEN 1 ELSE 0 END) AS late,
                  SUM(CASE WHEN n.priority IN (0, 1) THEN 1 ELSE 0 END) AS top,
                  SUM(CASE WHEN COALESCE(n.habit, CASE WHEN n.repeat_json IS NOT NULL THEN 1 ELSE 0 END) = 1 THEN 1 ELSE 0 END) AS habits,
                  SUM(CASE WHEN n.for_review = 1 THEN 1 ELSE 0 END) AS review,
                  SUM(CASE WHEN n.parent_id IS NULL THEN 1 ELSE 0 END) AS no_project
           ${base}`,
        )
        .bind(user.id, fromTs, toTs)
        .first<Record<string, number | null>>()
    : none;
  const beforeRead = wantNumbers && compareWin ? db.prepare(`SELECT COUNT(*) AS n ${base}`).bind(user.id, compareWin.fromTs, compareWin.toTs).first<{ n: number }>() : none;
  // The projects those tasks sit under, and the one asked for first (a pillar page's link can name one with nothing in this period), by id.
  const projectsRead = wantNumbers
    ? db
        .prepare(
          `SELECT id, title, relationship FROM nodes WHERE user_id = ?1 AND kind = 'project'
             AND id IN (SELECT n.parent_id ${base} AND n.parent_id IS NOT NULL UNION SELECT ?4)
           ORDER BY id = ?4 DESC, title COLLATE NOCASE ASC, id ASC LIMIT ${DONE_PROJECTS_MAX}`,
        )
        .bind(user.id, fromTs, toTs, project)
        .all<DoneListProject>()
    : none;
  const [rows, count, sums, before, projects] = await Promise.all([pageRead, countRead, sumsRead, beforeRead, projectsRead]);

  const { items, page } = paged(rows.results, ask);
  const tasks: DoneListTask[] = items.map((r) => {
    // The person's own day of this tick, by the zone's offset at that moment (never the window's one offset).
    const doneDay = r.completed_at ? dayInZone(zone, new Date(r.completed_at)) : today;
    return {
      ...toNode(r),
      subtaskTotal: r.sub_total ?? 0,
      subtaskDone: r.sub_done ?? 0,
      doneDay,
      late: Boolean(r.due_date && doneDay > r.due_date),
      projectTitle: r.project_title ?? null,
    };
  });
  let summary: DoneListSummary | null = null;
  if (sums) {
    const num = (k: string) => Number(sums[k] ?? 0);
    summary = {
      done: num('done'),
      before: before ? (before.n ?? 0) : null,
      beforePart: Boolean(compare?.part),
      xp: num('xp'),
      byPillar: Object.fromEntries(DONE_PILLAR_ORDER.map((k) => [k, num(`r_${k}`)])) as Record<RelationshipKey, number>,
      byArea: { ...(Object.fromEntries(LIFE_AREA_ORDER.map((k) => [k, num(`a_${k}`)])) as Record<LifeAreaKey, number>), none: num('a_none') },
      onTime: num('on_time'),
      late: num('late'),
      noDue: num('done') - num('on_time') - num('late'),
      topDone: num('top'),
      habitTicks: num('habits'),
      forReview: num('review'),
    };
  }
  const res: DoneListResponse = { kind, period, today, summary, tasks, page, total: count ? (count.n ?? 0) : null, projects: projects ? projects.results : null, noProject: sums ? Number(sums.no_project ?? 0) > 0 : null, sort, view, tags: cut.key };
  return c.json(res);
});
