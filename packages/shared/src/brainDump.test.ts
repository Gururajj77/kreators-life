import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DUMP_COUNTS, DUMP_OPEN_COUNT, DUMP_TIDY_MAX, DUMPS_DONE_TIDY } from '../../../apps/api/src/brainDumpRead';
import { cleanDumpLine, DUMP_DONE_COUNT_MAX, DUMP_OPEN_MAX, DUMP_PASTE_MAX, DUMP_TITLE_MAX, DUMP_WORDS, dumpAddedLine, dumpCountLine, dumpDoneCount, dumpLines, dumpTitle } from './brainDump';
import { dataTableByKey, parseTableQuery, tableSql } from './dataTables';
import { DAILY_SECTIONS, dailySectionOfAnchor, RETENTION, RETENTION_DAYS } from './index';

// The Brain dump (2026-11-29, the founder: "when a task is added, allow dumping task that can later be pulled up by the weekly planner and
// assigned to a particular project ... these are just dumps"). One reader for a title, one for a paste, the caps, and the reads through their
// own indexes.

describe('Brain dump: a task in a line', () => {
  it('reads one title as plain words on one line, 1 to 140 letters', () => {
    expect(dumpTitle('  Call   the bank ')).toEqual({ title: 'Call the bank' });
    expect(dumpTitle('- Buy milk')).toEqual({ title: 'Buy milk' });
    expect(dumpTitle('a\u0000b​c')).toEqual({ title: 'abc' });
    expect(dumpTitle('x'.repeat(DUMP_TITLE_MAX))).toEqual({ title: 'x'.repeat(DUMP_TITLE_MAX) });
    expect(dumpTitle('x'.repeat(DUMP_TITLE_MAX + 1))).toEqual({ problem: DUMP_WORDS.long });
    expect(dumpTitle('   ')).toEqual({ problem: DUMP_WORDS.empty });
    expect(dumpTitle(12)).toEqual({ problem: DUMP_WORDS.notText });
    expect(dumpTitle(['Call'])).toEqual({ problem: DUMP_WORDS.notText });
    expect(dumpTitle('one\ntwo')).toHaveProperty('problem');
    // A number at the start of a task is kept unless it is a list mark.
    expect(cleanDumpLine('10 push-ups')).toBe('10 push-ups');
    expect(cleanDumpLine('2. Send the deck')).toBe('Send the deck');
    expect(cleanDumpLine('[ ] Book the venue')).toBe('Book the venue');
  });

  it('reads a paste as one dump a line, cleaned, skipping blanks and repeats, refused out loud past the limits', () => {
    expect(dumpLines('Call the bank\n\n- Buy milk\r\n* call the bank\n3) Pay rent')).toEqual({ lines: ['Call the bank', 'Buy milk', 'Pay rent'] });
    expect(dumpLines(['One', ' ', 'Two'])).toEqual({ lines: ['One', 'Two'] });
    expect(dumpLines('\n \n')).toEqual({ problem: DUMP_WORDS.empty });
    expect(dumpLines(Array.from({ length: DUMP_PASTE_MAX }, (_, i) => `Task ${i}`))).toHaveProperty('lines');
    expect(dumpLines(Array.from({ length: DUMP_PASTE_MAX + 1 }, (_, i) => `Task ${i}`))).toEqual({ problem: DUMP_WORDS.tooMany });
    expect(dumpLines(`Fine\n${'y'.repeat(DUMP_TITLE_MAX + 1)}`)).toEqual({ problem: `Line 2 is longer than ${DUMP_TITLE_MAX} letters.` });
    expect(dumpLines(['ok', 3])).toEqual({ problem: DUMP_WORDS.notText });
    expect(dumpLines(null)).toEqual({ problem: DUMP_WORDS.notText });
  });

  it('says what landed, and what did not fit, in plain words', () => {
    expect(dumpAddedLine([{ title: 'Call the bank' }], 0)).toBe('Added “Call the bank” to your brain dump.');
    expect(dumpAddedLine([{ title: 'a' }, { title: 'b' }], 0)).toBe('Added 2 tasks to your brain dump.');
    expect(dumpAddedLine([{ title: 'a' }], 2)).toBe(`Added “a” to your brain dump. 2 did not fit: it holds ${DUMP_OPEN_MAX}.`);
    expect(dumpCountLine(3)).toBe('3 in your brain dump');
    for (const w of Object.values(DUMP_WORDS)) expect(w).toMatch(/^[A-Z].*\.$/);
  });

  it('is one of Daily’s sections, so View can hide it and a link to it shows it', () => {
    expect(DAILY_SECTIONS.find((s) => s.key === 'dump')?.name).toBe('Brain dump');
    expect(dailySectionOfAnchor('#brain-dump')).toBe('dump');
  });
});

describe('Brain dump: reads through their own indexes (migration 0194)', () => {
  const migration = readFileSync(new URL('../../../apps/api/migrations/0194_brain_dump.sql', import.meta.url), 'utf8');
  const routes = readFileSync(new URL('../../../apps/api/src/brainDumpRead.ts', import.meta.url), 'utf8');
  const open = /DUMPS_OPEN = '([^']+)'/.exec(routes)![1]!;
  const done = /DUMPS_DONE = '([^']+)'/.exec(routes)![1]!;
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE users (id TEXT PRIMARY KEY);');
  db.exec(migration);
  // Numbered binds as named ones, as the other plan tests do (node:sqlite reads ?2 before ?1 out of place).
  const named = (sql: string, binds: readonly (string | number)[]) => ({ sql: sql.replace(/\?(\d+)/g, '@p$1'), args: Object.fromEntries(binds.map((v, i) => [`p${i + 1}`, v])) });
  const run = (sql: string, ...binds: (string | number)[]) => {
    const n = named(sql, binds);
    return db.prepare(n.sql).all(n.args) as Record<string, unknown>[];
  };
  const plan = (sql: string, ...binds: (string | number)[]) => (run(`EXPLAIN QUERY PLAN ${sql}`, ...binds) as { detail: string }[]).map((r) => r.detail).join(' | ');

  it('lists, counts and caps the open ones and pages the done ones without sorting or walking the rest', () => {
    const list = plan(`SELECT id, title, created_at, done_at FROM ${open} ORDER BY created_at DESC LIMIT ?2 OFFSET ?3`, 'u1', 11, 0);
    expect(list).toMatch(/idx_task_dumps_open/);
    expect(list).not.toMatch(/TEMP B-TREE/);
    const doneList = plan(`SELECT id FROM ${done} ORDER BY done_at DESC LIMIT ?2 OFFSET ?3`, 'u1', 11, 0);
    expect(doneList).toMatch(/idx_task_dumps_done/);
    expect(doneList).not.toMatch(/TEMP B-TREE/);
    expect(plan(`SELECT COUNT(*) FROM ${open}`, 'u1')).toMatch(/idx_task_dumps_open/);
    expect(plan('DELETE FROM task_dumps INDEXED BY idx_task_dumps_sorted WHERE user_id = ?1 AND sorted_at IS NOT NULL AND sorted_at < ?2', 'u1', '2026-01-01')).toMatch(/idx_task_dumps_sorted/);
  });

  it('holds the cap inside the insert, and All tables reads only the person’s rows that are not sorted, newest first', () => {
    db.exec("INSERT INTO users (id) VALUES ('u1'), ('u2');");
    const ins = `INSERT INTO task_dumps (id, user_id, title, created_at, updated_at) SELECT ?2, ?1, ?3, ?4, ?4 WHERE (SELECT COUNT(*) FROM ${open}) < ?5 RETURNING id`;
    expect(run(ins, 'u1', 'a', 'First', '2026-11-29T10:00:00.002Z', 2)).toHaveLength(1);
    expect(run(ins, 'u1', 'b', 'Second', '2026-11-29T10:00:00.001Z', 2)).toHaveLength(1);
    expect(run(ins, 'u1', 'c', 'Third', '2026-11-29T10:00:00.000Z', 2)).toHaveLength(0);
    expect(run(ins, 'u2', 'd', 'Not mine', '2026-11-29T11:00:00.000Z', 2)).toHaveLength(1);
    db.exec("UPDATE task_dumps SET sorted_at = '2026-11-29T12:00:00Z', sorted_node_id = 'n1' WHERE id = 'b';");
    const t = dataTableByKey.brainDump!;
    const s = tableSql(t, parseTableQuery(t, {}), { view: 'owner', ownerId: 'u1', viewerId: 'u1', today: '2026-11-29', zone: 'Asia/Kolkata' });
    const binds = s.binds as (string | number)[];
    expect(run(s.sql, ...binds).map((r) => r._id)).toEqual(['a']);
    expect(plan(s.sql, ...binds)).toMatch(/idx_task_dumps_user/);
  });
});

// The round-4 review (2026-11-29): the done count stops short of every dump ever ticked, and a sorted dump keeps no words.
describe('Brain dump: what a read and a sort keep (review 2026-11-29)', () => {
  const migration = readFileSync(new URL('../../../apps/api/migrations/0194_brain_dump.sql', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../../../apps/api/src/routes/brainDump.ts', import.meta.url), 'utf8');
  const read = readFileSync(new URL('../../../apps/api/src/brainDumpRead.ts', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE users (id TEXT PRIMARY KEY); CREATE TABLE nodes (id TEXT PRIMARY KEY, user_id TEXT);');
  db.exec(migration);
  db.exec("INSERT INTO users (id) VALUES ('u1'), ('u2');");
  const named = (sql: string, binds: readonly (string | number)[]) => ({ sql: sql.replace(/\?(\d+)/g, '@p$1'), args: Object.fromEntries(binds.map((v, i) => [`p${i + 1}`, v])) });
  const all = (sql: string, ...binds: (string | number)[]) => {
    const n = named(sql, binds);
    return db.prepare(n.sql).all(n.args) as Record<string, unknown>[];
  };
  const plan = (sql: string, ...binds: (string | number)[]) => (all(`EXPLAIN QUERY PLAN ${sql}`, ...binds) as { detail: string }[]).map((r) => r.detail).join(' | ');

  it('counts the open ones whole and the done ones only to DUMP_DONE_COUNT_MAX + 1, each through its own index', () => {
    const ins = db.prepare('INSERT INTO task_dumps (id, user_id, title, created_at, updated_at, done_at) VALUES (?, ?, ?, ?, ?, ?)');
    for (let i = 0; i < 300; i += 1) ins.run(`d${i}`, 'u1', `Done ${i}`, '2026-11-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z', `2026-11-02T00:00:${String(i % 60).padStart(2, '0')}.000Z`);
    for (let i = 0; i < 3; i += 1) ins.run(`o${i}`, 'u1', `Open ${i}`, '2026-11-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z', null);
    ins.run('x', 'u2', 'Theirs', '2026-11-01T00:00:00.000Z', '2026-11-01T00:00:00.000Z', '2026-11-02T00:00:00.000Z');
    expect(all(DUMP_COUNTS, 'u1')[0]).toEqual({ open: 3, done: DUMP_DONE_COUNT_MAX + 1 });
    expect(all(DUMP_COUNTS, 'u2')[0]).toEqual({ open: 0, done: 1 });
    expect(all(DUMP_OPEN_COUNT, 'u1')[0]).toEqual({ open: 3 });
    const counts = plan(DUMP_COUNTS, 'u1');
    expect(counts).toMatch(/idx_task_dumps_open/);
    expect(counts).toMatch(/idx_task_dumps_done/);
    // An add's answer reads only the open count, and nothing in the route counts every done dump.
    expect(DUMP_OPEN_COUNT).not.toMatch(/done_at IS NOT NULL/);
    for (const src of [route, read]) expect(src).not.toMatch(/COUNT\(\*\) FROM \$\{DUMPS_DONE\}/);
    expect(route).not.toMatch(/countsSql/);
    expect([0, 1, DUMP_DONE_COUNT_MAX, DUMP_DONE_COUNT_MAX + 1].map(dumpDoneCount)).toEqual(['0', '1', String(DUMP_DONE_COUNT_MAX), `${DUMP_DONE_COUNT_MAX}+`]);
  });

  it('clears a dump’s words when it is sorted, so a task deleted later leaves none of them behind', () => {
    const claim = /db\.prepare\("(UPDATE task_dumps SET [^"]*sorted_node_id = \?4[^"]*)"\)/.exec(route)?.[1];
    expect(claim).toBeDefined();
    db.exec("INSERT INTO task_dumps (id, user_id, title, created_at, updated_at) VALUES ('s1', 'u1', 'Call Dr. Rao about the results', '2026-11-29T00:00:00.000Z', '2026-11-29T00:00:00.000Z'); INSERT INTO nodes (id, user_id) VALUES ('n1', 'u1');");
    const n = named(claim!, ['u1', 's1', '2026-11-29T01:00:00.000Z', 'n1']);
    expect(db.prepare(n.sql).run(n.args).changes).toBe(1);
    expect(all("SELECT title, sorted_at, sorted_node_id FROM task_dumps WHERE id = 's1'")[0]).toEqual({ title: '', sorted_at: '2026-11-29T01:00:00.000Z', sorted_node_id: 'n1' });
    // A second claim finds it sorted and changes nothing.
    expect(db.prepare(n.sql).run(n.args).changes).toBe(0);
  });
});

// The screen's side of the review (2026-11-29), read from its source, since a component's behaviour has no unit of its own here: a paste
// never takes typed words, a dump write reads only the dump's queries, a failed first read says so, and the keyboard lands after a row goes.
describe('Brain dump: the screen keeps typed words, focus and its reads (review 2026-11-29)', () => {
  const screen = readFileSync(new URL('../../../apps/web/src/components/BrainDump.tsx', import.meta.url), 'utf8');
  const plan = readFileSync(new URL('../../../apps/web/src/components/WeekPlanBody.tsx', import.meta.url), 'utf8');

  it('clears the field only of the words it sent, never on a paste', () => {
    expect(screen).not.toMatch(/setText\(''\)/);
    expect(screen).toMatch(/send\(pasted, false\)/);
    expect(screen).toMatch(/setText\(\(t\) => \(t === v\.typed \? '' : t\)\)/);
  });

  it('reads all of Daily again only for a sort, which makes a task', () => {
    expect(screen.match(/useRefreshAll\(/g) ?? []).toHaveLength(1);
    expect(screen).toMatch(/useRefreshAll\(\{ insights: true \}\)/);
    expect(screen).toMatch(/invalidateQueries\(\{ queryKey: DUMP_KEY \}\)/);
  });

  it('says a failed first read under the field, and lands the keyboard after a sort or a Bring back', () => {
    expect(screen).toMatch(/q\.isError && !q\.data && !hasList/);
    expect(screen).toMatch(/landAfter\(refresh\(\), \['brain-dump'\]\)/);
    expect(screen).toMatch(/landAfter\(refresh\(\), \['brain-dump-done', 'brain-dump'\]\)/);
    expect(screen).toMatch(/id="brain-dump-done"/);
  });

  it('reads the list again when another tab already sorted, ticked or removed a dump, and Keep counts one sorted elsewhere as sorted', () => {
    expect(screen.match(/changedElsewhere\(e\)/g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(plan).toMatch(/e instanceof ApiError && e\.status === 409 && e\.data\.node/);
  });
});

// The founder's yes of 2026-11-30: a done dump is deleted ninety days after it was ticked off, by the cron's hourly tidy-up, through the
// done-only index of migration 0215, bounded, and never one brought back or sorted. The statement itself runs here on node:sqlite.
describe('Brain dump: done ones go after ninety days (2026-11-30)', () => {
  const sql = (n: string) => readFileSync(new URL(`../../../apps/api/migrations/${n}`, import.meta.url), 'utf8');
  const cron = readFileSync(new URL('../../../apps/api/src/cron.ts', import.meta.url), 'utf8');
  const screen = readFileSync(new URL('../../../apps/web/src/components/BrainDump.tsx', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE users (id TEXT PRIMARY KEY);');
  db.exec(sql('0194_brain_dump.sql'));
  db.exec(sql('0215_brain_dump_done_tidy.sql'));
  const named = (s: string) => s.replace(/\?(\d+)/g, '@p$1');
  const tidy = (cut: string, max: number) => db.prepare(named(DUMPS_DONE_TIDY)).run({ p1: cut, p2: max });

  it('keeps ninety days, from one list, and the tidy-up reads it', () => {
    expect(RETENTION_DAYS.doneDumps).toBe(90);
    expect(RETENTION.some((r) => /Brain dump/.test(r.category) && /Ninety days/.test(r.keep))).toBe(true);
    expect(cron).toMatch(/db\.prepare\(DUMPS_DONE_TIDY\)\.bind\(ago\(RETENTION_DAYS\.doneDumps\), DUMP_TIDY_MAX\)/);
    // The Done fold says so in one quiet line, from the same number.
    expect(screen).toMatch(/RETENTION_DAYS\.doneDumps/);
  });

  it('deletes only done dumps ticked before the cut, oldest first and bounded, never an open, brought back or sorted one', () => {
    db.exec("INSERT INTO users (id) VALUES ('u1'), ('u2');");
    const add = db.prepare('INSERT INTO task_dumps (id, user_id, title, created_at, updated_at, done_at, sorted_at, sorted_node_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const at = '2026-01-01T00:00:00.000Z';
    add.run('old1', 'u1', 'Old one', at, at, '2026-07-01T00:00:00.000Z', null, null);
    add.run('old2', 'u2', 'Old two', at, at, '2026-07-02T00:00:00.000Z', null, null);
    add.run('old3', 'u2', 'Old three', at, at, '2026-07-03T00:00:00.000Z', null, null);
    add.run('recent', 'u1', 'Ticked last week', at, at, '2026-11-25T00:00:00.000Z', null, null);
    add.run('open', 'u1', 'Still open', at, at, null, null, null);
    add.run('sorted', 'u1', '', at, at, '2026-07-01T00:00:00.000Z', '2026-07-01T00:00:00.000Z', 'n1');
    const cut = '2026-09-01T00:00:00.000Z';
    expect(Number(tidy(cut, 2).changes)).toBe(2);
    const left = () => (db.prepare('SELECT id FROM task_dumps ORDER BY id').all() as { id: string }[]).map((r) => r.id);
    expect(left()).toEqual(['old3', 'open', 'recent', 'sorted']);
    expect(Number(tidy(cut, 1000).changes)).toBe(1);
    // Safe to run again: nothing more goes.
    expect(Number(tidy(cut, 1000).changes)).toBe(0);
    expect(left()).toEqual(['open', 'recent', 'sorted']);
  });

  it('finds them through the done-only index, never the table or another index', () => {
    const plan = (db.prepare(`EXPLAIN QUERY PLAN ${named(DUMPS_DONE_TIDY)}`).all({ p1: '2026-09-01', p2: 10 }) as { detail: string }[]).map((r) => r.detail).join(' | ');
    expect(plan).toMatch(/idx_task_dumps_done_at/);
    expect(plan).not.toMatch(/SCAN task_dumps(?! USING)/);
    expect(DUMP_TIDY_MAX).toBeGreaterThan(0);
  });
});
