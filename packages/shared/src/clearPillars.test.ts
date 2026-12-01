import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { clearPillars } from '../../../apps/api/src/clearPillars';

// Clear my pillars (2026-12-01, apps/api/src/clearPillars.ts) over node:sqlite: the real batch, one transaction, with the tables it reads and
// writes cut to the columns it names. It proves what the smoke section checks through the routes: every pyramid and task not ticked goes with
// its subtasks and answers, every ticked task stays out of its project, the coach's line is written once, one pillar leaves the rest, the
// session goes only when asked, and another person is never touched.

/**
 * A stand-in for D1: each batch one transaction; a SELECT or a statement with RETURNING answers its rows, as D1 does. Numbered binds go in as named ones,
 * as the other plan tests do (node:sqlite takes no list for ?1, ?2).
 */
function fakeD1(sqlite: DatabaseSync) {
  const db = {
    prepare(sql: string) {
      const st = sqlite.prepare(sql.replace(/\?(\d+)/g, '@p$1'));
      return { bind: (...args: unknown[]) => ({ sql, st, args: Object.fromEntries(args.map((v, i) => [`p${i + 1}`, v])) as Record<string, never> }) };
    },
    async batch(stmts: { sql: string; st: ReturnType<DatabaseSync['prepare']>; args: Record<string, never> }[]) {
      sqlite.exec('BEGIN');
      try {
        const out = stmts.map((s) => {
          if (/RETURNING/.test(s.sql) || /^\s*SELECT/.test(s.sql)) {
            const rows = s.st.all(s.args);
            return { results: rows, meta: { changes: rows.length } };
          }
          return { results: [], meta: { changes: Number(s.st.run(s.args).changes) } };
        });
        sqlite.exec('COMMIT');
        return out;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db as unknown as D1Database;
}

function setUp() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');
  sqlite.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY, stats_at TEXT, check_remind_at TEXT, reminder_time TEXT, xp INTEGER);
    CREATE TABLE nodes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, parent_id TEXT REFERENCES nodes(id) ON DELETE CASCADE, relationship TEXT NOT NULL, title TEXT, status TEXT NOT NULL DEFAULT 'active', xp INTEGER NOT NULL DEFAULT 0, updated_at TEXT, created_at TEXT);
    CREATE TABLE subtasks (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, task_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, title TEXT);
    CREATE TABLE onboarding_answers (user_id TEXT NOT NULL, question_id TEXT, relationship TEXT NOT NULL, value INTEGER);
    CREATE TABLE relationship_scores (user_id TEXT NOT NULL, relationship TEXT NOT NULL, score INTEGER NOT NULL, xp INTEGER NOT NULL, first_pillar_at TEXT, PRIMARY KEY (user_id, relationship));
    CREATE TABLE placements (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
    CREATE TABLE assessments (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
    CREATE TABLE routines (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
    CREATE TABLE routine_days (user_id TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (user_id, day));
    CREATE TABLE contracts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
    -- The band finder's runs and stages (2026-12-01, round 12, workflow B), cut to the columns Clear my pillars reads.
    CREATE TABLE band_checks (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
    CREATE TABLE band_stages (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, ended_at TEXT);
    CREATE TABLE band_pilot (user_id TEXT PRIMARY KEY);
    CREATE TABLE call_requests (id TEXT PRIMARY KEY, user_id TEXT);
    CREATE TABLE coach_links (id TEXT PRIMARY KEY, coach_id TEXT NOT NULL, student_id TEXT NOT NULL, status TEXT NOT NULL, share_json TEXT);
    CREATE TABLE coach_log (id TEXT PRIMARY KEY, link_id TEXT, coach_id TEXT NOT NULL, student_id TEXT NOT NULL, actor_id TEXT, action TEXT NOT NULL, label TEXT NOT NULL, target_id TEXT, before_json TEXT NOT NULL DEFAULT '', after_json TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
  `);
  const run = (sql: string, ...args: unknown[]) => sqlite.prepare(sql).run(...(args as never[]));
  for (const u of ['u1', 'u2']) {
    run("INSERT INTO users (id, stats_at, check_remind_at, reminder_time, xp) VALUES (?, '2026-12-01T00:00:00Z', '2026-12-30T03:30:00Z', '21:00', 120)", u);
    // A pyramid on two pillars each: foundation down to project, an open task, a let-go task, a ticked task, each with a subtask.
    for (const rel of ['self', 'guru']) {
      const p = `${u}-${rel}`;
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, created_at) VALUES (?, ?, 'pillar', NULL, ?, 'F', '2026-10-01T00:00:00.000Z')", `${p}-pillar`, u, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title) VALUES (?, ?, 'principle', ?, ?, 'P')", `${p}-principle`, u, `${p}-pillar`, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title) VALUES (?, ?, 'value_goal', ?, ?, 'V')", `${p}-vg`, u, `${p}-principle`, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title) VALUES (?, ?, 'outcome', ?, ?, 'O')", `${p}-outcome`, u, `${p}-vg`, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, status) VALUES (?, ?, 'project', ?, ?, 'Proj', 'done')", `${p}-project`, u, `${p}-outcome`, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title) VALUES (?, ?, 'task', ?, ?, 'Open')", `${p}-open`, u, `${p}-project`, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, status) VALUES (?, ?, 'task', ?, ?, 'Let go', 'archived')", `${p}-letgo`, u, `${p}-project`, rel);
      run("INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, status, xp) VALUES (?, ?, 'task', ?, ?, 'Done', 'done', 20)", `${p}-done`, u, `${p}-project`, rel);
      run("INSERT INTO subtasks (id, user_id, task_id, title) VALUES (?, ?, ?, 'open step')", `${p}-s1`, u, `${p}-open`);
      run("INSERT INTO subtasks (id, user_id, task_id, title) VALUES (?, ?, ?, 'done step')", `${p}-s2`, u, `${p}-done`);
      run("INSERT INTO onboarding_answers (user_id, question_id, relationship, value) VALUES (?, 'q', ?, 3)", u, rel);
      run('INSERT INTO relationship_scores (user_id, relationship, score, xp) VALUES (?, ?, 40, 60)', u, rel);
    }
    for (const t of ['placements', 'assessments', 'routines', 'contracts', 'call_requests']) run(`INSERT INTO ${t} (id, user_id) VALUES (?, ?)`, `${u}-${t}`, u);
    run("INSERT INTO routine_days (user_id, day) VALUES (?, '2026-11-30')", u);
  }
  run("INSERT INTO coach_links (id, coach_id, student_id, status) VALUES ('l1', 'k1', 'u1', 'active'), ('l2', 'k2', 'u1', 'ended')");
  const n = (sql: string, ...args: unknown[]) => (sqlite.prepare(sql).get(...(args as never[])) as { n: number }).n;
  return { sqlite, db: fakeD1(sqlite), n };
}
const person = { id: 'u1', display_name: 'Asha' };

describe('Clear my pillars over a real batch', () => {
  it('every pillar: the pyramids and tasks not ticked go, the ticks stay out of their projects, and the session stays unless asked', async () => {
    const { db, n } = setUp();
    const r = await clearPillars(db, person, { relationship: null, session: false });
    expect(r).toEqual({ pyramids: 2, tasks: 4, answers: 2, session: false });
    // Only the ticked tasks are left, out of their projects, their pillars and xp kept; their subtasks stay, the others went.
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1'")).toBe(2);
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND kind = 'task' AND status = 'done' AND parent_id IS NULL AND xp = 20")).toBe(2);
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND relationship = 'guru'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM subtasks WHERE user_id = 'u1'")).toBe(2);
    expect(n("SELECT COUNT(*) AS n FROM subtasks WHERE user_id = 'u1' AND title = 'open step'")).toBe(0);
    // The answers and the score they set go; the pillar's xp never moves.
    expect(n("SELECT COUNT(*) AS n FROM onboarding_answers WHERE user_id = 'u1'")).toBe(0);
    expect(n("SELECT COUNT(*) AS n FROM relationship_scores WHERE user_id = 'u1' AND score = 0 AND xp = 60")).toBe(2);
    // The session stays with the switch off, and the kept counts are read again.
    for (const t of ['placements', 'assessments', 'routines', 'contracts', 'routine_days']) expect(n(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = 'u1'`)).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM users WHERE id = 'u1' AND stats_at IS NULL AND check_remind_at IS NOT NULL AND reminder_time = '21:00' AND xp = 120")).toBe(1);
    // One line for the active coach link, none for the ended one.
    expect(n("SELECT COUNT(*) AS n FROM coach_log WHERE link_id = 'l1' AND action = 'pillars.clear' AND label = 'Asha cleared their pillars' AND actor_id = 'u1'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM coach_log WHERE link_id = 'l2'")).toBe(0);
    // The other person is untouched.
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u2'")).toBe(16);
    expect(n("SELECT COUNT(*) AS n FROM subtasks WHERE user_id = 'u2'")).toBe(4);
    expect(n("SELECT COUNT(*) AS n FROM onboarding_answers WHERE user_id = 'u2'")).toBe(2);
    expect(n("SELECT COUNT(*) AS n FROM users WHERE id = 'u2' AND stats_at IS NOT NULL")).toBe(1);
  });

  it('a second send clears nothing and writes no second line', async () => {
    const { db, n } = setUp();
    await clearPillars(db, person, { relationship: null, session: false });
    const again = await clearPillars(db, person, { relationship: null, session: false });
    expect(again).toEqual({ pyramids: 0, tasks: 0, answers: 0, session: false });
    expect(n("SELECT COUNT(*) AS n FROM coach_log WHERE action = 'pillars.clear'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1'")).toBe(2);
  });

  it('with the session: the checks, routine, days and contract go, never a live call ask or the check-in time', async () => {
    const { db, n } = setUp();
    const r = await clearPillars(db, person, { relationship: null, session: true });
    expect(r).toEqual({ pyramids: 2, tasks: 4, answers: 2, session: true });
    for (const t of ['placements', 'assessments', 'routines', 'contracts', 'routine_days']) expect(n(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = 'u1'`)).toBe(0);
    expect(n("SELECT COUNT(*) AS n FROM call_requests WHERE user_id = 'u1'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM users WHERE id = 'u1' AND check_remind_at IS NULL AND reminder_time = '21:00'")).toBe(1);
    for (const t of ['placements', 'assessments', 'routines', 'contracts', 'routine_days']) expect(n(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = 'u2'`)).toBe(1);
    // A session already cleared, sent again, says nothing went.
    expect((await clearPillars(db, person, { relationship: null, session: true })).session).toBe(false);
  });

  it('a coach hears of it only through a part the student shares with them (the round-12 review)', async () => {
    const { sqlite, db, n } = setUp();
    // k3 sees nothing of the pillars, the routine or the life map; k4 sees only the routine; k5's share is not JSON (every part on); k6 sees
    // the pillars and the life map.
    sqlite.exec(`INSERT INTO coach_links (id, coach_id, student_id, status, share_json) VALUES
      ('l3', 'k3', 'u1', 'active', '{"daily":true,"pillars":false,"routine":false,"lifeMap":false}'),
      ('l4', 'k4', 'u1', 'active', '{"pillars":false,"routine":true,"lifeMap":false}'),
      ('l5', 'k5', 'u1', 'active', 'not json'),
      ('l6', 'k6', 'u1', 'active', '{"pillars":true,"routine":false,"lifeMap":true}')`);
    const label = (link: string) => (sqlite.prepare('SELECT label FROM coach_log WHERE link_id = ?').all(link) as { label: string }[]).map((r) => r.label);
    // One pyramid: only a link that shares Pillars hears it.
    await clearPillars(db, person, { relationship: 'self', session: false });
    expect(label('l3')).toEqual([]);
    expect(label('l4')).toEqual([]);
    expect(label('l5')).toEqual(['Asha cleared their Yourself pyramid']);
    expect(label('l6')).toEqual(['Asha cleared their Yourself pyramid']);
    sqlite.exec('DELETE FROM coach_log');
    // Every pillar with the session: each link hears only what it shares.
    await clearPillars(db, person, { relationship: null, session: true });
    expect(label('l1')).toEqual(['Asha cleared their pillars and strategy session']);
    expect(label('l3')).toEqual([]);
    expect(label('l4')).toEqual(['Asha cleared their strategy session']);
    expect(label('l5')).toEqual(['Asha cleared their pillars and strategy session']);
    expect(label('l6')).toEqual(['Asha cleared their pillars and strategy session']);
    expect(n("SELECT COUNT(*) AS n FROM coach_log WHERE link_id = 'l2'")).toBe(0);
  });

  it('a session already gone tells a routine-only coach nothing more', async () => {
    const { sqlite, db } = setUp();
    sqlite.exec(`INSERT INTO coach_links (id, coach_id, student_id, status, share_json) VALUES ('l4', 'k4', 'u1', 'active', '{"pillars":false,"routine":true,"lifeMap":false}')`);
    for (const t of ['placements', 'assessments', 'routines', 'contracts', 'routine_days']) sqlite.exec(`DELETE FROM ${t} WHERE user_id = 'u1'`);
    await clearPillars(db, person, { relationship: null, session: true });
    expect(sqlite.prepare("SELECT COUNT(*) AS n FROM coach_log WHERE link_id = 'l4'").get()).toEqual({ n: 0 });
    expect(sqlite.prepare("SELECT label FROM coach_log WHERE link_id = 'l1'").get()).toEqual({ label: 'Asha cleared their pillars' });
  });

  // 2026-12-01, round 12, workflow B: the band finder's runs and stages are the strategy session's too.
  it('the band finder: with the session switch on its runs and stages go, off they stay, and a place on the pilot always stays', async () => {
    const { sqlite, db, n } = setUp();
    for (const u of ['u1', 'u2']) sqlite.exec(`INSERT INTO band_checks (id, user_id) VALUES ('${u}-c', '${u}'); INSERT INTO band_stages (id, user_id) VALUES ('${u}-s', '${u}'); INSERT INTO band_pilot (user_id) VALUES ('${u}')`);
    await clearPillars(db, person, { relationship: null, session: false });
    for (const t of ['band_checks', 'band_stages', 'band_pilot']) expect(n(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = 'u1'`)).toBe(1);
    const r = await clearPillars(db, person, { relationship: null, session: true });
    expect(r.session).toBe(true);
    for (const t of ['band_checks', 'band_stages']) expect(n(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = 'u1'`)).toBe(0);
    expect(n("SELECT COUNT(*) AS n FROM band_pilot WHERE user_id = 'u1'")).toBe(1);
    for (const t of ['band_checks', 'band_stages', 'band_pilot']) expect(n(`SELECT COUNT(*) AS n FROM ${t} WHERE user_id = 'u2'`)).toBe(1);
    // A band stage alone still counts as a session to clear, and to tell a coach who shares the routine.
    sqlite.exec(`INSERT INTO band_stages (id, user_id) VALUES ('u1-s2', 'u1'); DELETE FROM coach_log; INSERT INTO coach_links (id, coach_id, student_id, status, share_json) VALUES ('l4', 'k4', 'u1', 'active', '{"pillars":false,"routine":true,"lifeMap":false}')`);
    expect((await clearPillars(db, person, { relationship: null, session: true })).session).toBe(true);
    expect(sqlite.prepare("SELECT label FROM coach_log WHERE link_id = 'l4'").get()).toEqual({ label: 'Asha cleared their strategy session' });
  });

  // 2026-12-01, round 12, to-do cm-02 (migration 0231): the first pillar's day stays on the score row, so the character keeps its grown form.
  it('keeps the first pillar day: stamped before the pyramids go, never moved later, one pillar alone, archived pillars never counted', async () => {
    const { sqlite, db, n } = setUp();
    const at = (u: string, rel: string) => (sqlite.prepare('SELECT first_pillar_at AS d FROM relationship_scores WHERE user_id = ? AND relationship = ?').get(u, rel) as { d: string | null }).d;
    // An archived pillar made earlier never counts; a second live pillar made later does not move the day.
    sqlite.exec(`INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, status, created_at) VALUES
      ('u1-self-old', 'u1', 'pillar', NULL, 'self', 'Old', 'archived', '2026-01-01T00:00:00.000Z'),
      ('u1-self-two', 'u1', 'pillar', NULL, 'self', 'Two', 'active', '2026-11-01T00:00:00.000Z')`);
    await clearPillars(db, person, { relationship: 'self', session: false });
    expect(at('u1', 'self')).toBe('2026-10-01T00:00:00.000Z');
    expect(at('u1', 'guru')).toBe(null);
    expect(at('u2', 'self')).toBe(null);
    // A pyramid built again later and cleared again: the first day stays the first.
    sqlite.exec(`INSERT INTO nodes (id, user_id, kind, parent_id, relationship, title, created_at) VALUES ('u1-self-new', 'u1', 'pillar', NULL, 'self', 'New', '2026-11-20T00:00:00.000Z')`);
    await clearPillars(db, person, { relationship: null, session: false });
    expect(at('u1', 'self')).toBe('2026-10-01T00:00:00.000Z');
    expect(at('u1', 'guru')).toBe('2026-10-01T00:00:00.000Z');
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND kind = 'pillar'")).toBe(0);
    // With nothing left to stamp, a second send keeps it.
    await clearPillars(db, person, { relationship: null, session: false });
    expect(at('u1', 'self')).toBe('2026-10-01T00:00:00.000Z');
  });

  it('one pillar: only its pyramid, tasks and answers go; the other pillar and the session stay', async () => {
    const { db, n } = setUp();
    const r = await clearPillars(db, person, { relationship: 'self', session: true });
    expect(r).toEqual({ pyramids: 1, tasks: 2, answers: 1, session: false });
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND relationship = 'self'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND relationship = 'self' AND parent_id IS NULL AND status = 'done'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND relationship = 'guru'")).toBe(8);
    expect(n("SELECT COUNT(*) AS n FROM nodes WHERE user_id = 'u1' AND relationship = 'guru' AND kind = 'task' AND status = 'done' AND parent_id IS NOT NULL")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM onboarding_answers WHERE user_id = 'u1' AND relationship = 'guru'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM relationship_scores WHERE user_id = 'u1' AND relationship = 'guru' AND score = 40")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM assessments WHERE user_id = 'u1'")).toBe(1);
    expect(n("SELECT COUNT(*) AS n FROM coach_log WHERE action = 'pillars.clear' AND label = 'Asha cleared their Yourself pyramid'")).toBe(1);
  });
});
