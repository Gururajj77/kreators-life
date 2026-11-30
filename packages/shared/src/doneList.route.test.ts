import { describe, expect, it } from 'vitest';
import { doneList, DONE_PROJECTS_MAX } from '../../../apps/api/src/routes/doneList';
import { makeD1 } from '../../../scripts/smoke/d1-shim.mjs';

// GET /today/done-list run on node:sqlite (the round-10 review, 2026-11-30): a page turn reads one page, the period's numbers and the count
// only when asked; All time has no end; a row's day is its own, whatever the season; and the Project filter lists the asked project first.

type Shim = ReturnType<typeof makeD1>;
const TODAY = '2026-11-30';

function setUp(zone: string) {
  const d1: Shim = makeD1(':memory:');
  d1.raw.exec(`CREATE TABLE nodes (id TEXT PRIMARY KEY, user_id TEXT, kind TEXT, parent_id TEXT, relationship TEXT, title TEXT, note TEXT DEFAULT '', status TEXT,
      xp INTEGER DEFAULT 0, due_date TEXT, due_time TEXT, priority INTEGER, origin TEXT, remind INTEGER DEFAULT 0, for_review INTEGER DEFAULT 0, habit INTEGER,
      life_area TEXT, time_block_id TEXT, open_kind TEXT, hidden_until TEXT, do_date TEXT, repeat_json TEXT, spawned_from TEXT, estimate_min INTEGER,
      completed_at TEXT, ready_at TEXT, sort_order INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, added_by TEXT);
    CREATE INDEX idx_nodes_user_done ON nodes (user_id, kind, status, completed_at);
    CREATE TABLE subtasks (id TEXT PRIMARY KEY, user_id TEXT, task_id TEXT, title TEXT, done_at TEXT, sort_order INTEGER, created_at TEXT);
    CREATE INDEX idx_subtasks_task ON subtasks (task_id, sort_order);`);
  const ins = d1.raw.prepare(
    'INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, status, xp, due_date, completed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const project = (id: string, title: string, user = 'u1') => ins.run(id, user, 'project', null, 'self', title, 'active', 0, null, null, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z');
  const task = (id: string, parent: string, title: string, done: string, due: string | null = null, user = 'u1') => ins.run(id, user, 'task', parent, 'self', title, 'done', 20, due, done, '2026-01-01T00:00:00Z', done);
  // A parent app built from the route's own class, so this test needs no Hono of its own: it sets the person, as the session check does.
  const Parent = doneList.constructor as new () => typeof doneList;
  const app = new Parent();
  app.use('*', async (c, next) => {
    c.set('user', { id: 'u1', timezone: zone } as never);
    await next();
  });
  app.route('/', doneList);
  const get = async (q: string) => {
    const before = d1.stats.statements;
    const r = await app.request(`/?${q}`, {}, { DB: d1 } as never);
    return { status: r.status, body: (await r.json()) as Record<string, any>, statements: d1.stats.statements - before };
  };
  return { project, task, get };
}

describe('the Done tasks page reads the whole period only when asked', () => {
  const { project, task, get } = setUp('Asia/Kolkata');
  project('p1', 'Alpha project');
  task('a', 'p1', 'Morning walk', '2026-11-29T20:00:00Z', '2026-11-30');
  task('b', 'p1', 'Read a chapter', '2026-11-20T05:00:00Z', '2026-11-18');

  it('a page turn, a sort or a view reads the page alone: no numbers, no projects, no count', async () => {
    for (const q of ['kind=all&dlpage=2', 'kind=all&sort=priority', 'kind=all&view=project', `kind=week&date=${TODAY}`]) {
      const r = await get(`day=${TODAY}&${q}`);
      expect(r.status, q).toBe(200);
      expect(r.statements, q).toBe(1);
      expect(r.body.summary, q).toBeNull();
      expect(r.body.projects, q).toBeNull();
      expect(r.body.total, q).toBeNull();
    }
  });
  it('numbers=1 adds the period’s numbers, its comparison and its projects; count=1 adds how many match', async () => {
    const n = await get(`day=${TODAY}&kind=week&date=${TODAY}&numbers=1`);
    expect(n.statements).toBe(4);
    expect(n.body.summary.done).toBe(1);
    expect(typeof n.body.summary.before).toBe('number');
    expect(n.body.projects.map((p: { id: string }) => p.id)).toEqual(['p1']);
    expect(n.body.total).toBeNull();
    const c = await get(`day=${TODAY}&kind=all&count=1`);
    expect(c.statements).toBe(2);
    expect(c.body.total).toBe(2);
    expect(c.body.summary).toBeNull();
    // All time has nothing to set it beside, so its numbers are two reads.
    expect((await get(`day=${TODAY}&kind=all&numbers=1&count=1`)).statements).toBe(4);
  });
});

describe('All time has no end', () => {
  it('keeps a tick made after the zone’s midnight when the device is a day behind', async () => {
    const { project, task, get } = setUp('Asia/Kolkata');
    project('p1', 'Alpha project');
    // 10pm Monday in New York is Tuesday 08:30 in India, the person's zone; the phone still says Monday.
    task('late-night', 'p1', 'Late call', '2026-12-01T03:00:00Z');
    task('earlier', 'p1', 'Earlier', '2026-11-30T05:00:00Z');
    const r = await get('day=2026-11-30&kind=all&numbers=1&count=1');
    expect(r.body.tasks.map((t: { id: string }) => t.id)).toEqual(['late-night', 'earlier']);
    expect(r.body.summary.done).toBe(2);
    expect(r.body.total).toBe(2);
  });
});

describe('a row’s own day is read in its own season', () => {
  it('files a summer tick near midnight on its own day while the window starts in winter', async () => {
    const { project, task, get } = setUp('Europe/London');
    project('p1', 'Alpha project');
    // 00:30 BST on 11 Jun is 23:30 UTC on 10 Jun; due 10 Jun, so it was late.
    task('june', 'p1', 'June task', '2026-06-10T23:30:00Z', '2026-06-10');
    const r = await get(`day=${TODAY}&kind=all`);
    const row = r.body.tasks[0];
    expect(row.doneDay).toBe('2026-06-11');
    expect(row.late).toBe(true);
    // The month's own window reads it the same way.
    expect((await get(`day=${TODAY}&kind=month&date=2026-06-01`)).body.tasks[0].doneDay).toBe('2026-06-11');
  });
});

describe('the Project filter', () => {
  it('lists the project asked for first, even past the cap', async () => {
    const { project, task, get } = setUp('Asia/Kolkata');
    for (let i = 0; i <= DONE_PROJECTS_MAX; i += 1) {
      const id = `p${String(i).padStart(3, '0')}`;
      project(id, `Project ${String(i).padStart(3, '0')}`);
      task(`t${i}`, id, `Task ${i}`, `2026-11-2${i % 5}T05:00:00Z`);
    }
    const last = `p${String(DONE_PROJECTS_MAX).padStart(3, '0')}`;
    const plain = await get(`day=${TODAY}&kind=all&numbers=1`);
    expect(plain.body.projects).toHaveLength(DONE_PROJECTS_MAX);
    expect(plain.body.projects.some((p: { id: string }) => p.id === last)).toBe(false);
    const asked = await get(`day=${TODAY}&kind=all&numbers=1&project=${last}`);
    expect(asked.body.projects[0].id).toBe(last);
    expect(asked.body.projects).toHaveLength(DONE_PROJECTS_MAX);
    // Nobody else's project, even by its id.
    project('theirs', 'Their project', 'u2');
    expect((await get(`day=${TODAY}&kind=all&numbers=1&project=theirs`)).body.projects.some((p: { id: string }) => p.id === 'theirs')).toBe(false);
  });
});
