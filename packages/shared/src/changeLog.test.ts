import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { CHANGE_AREAS, CHANGE_KIND_NAMES, CHANGE_KINDS, CHANGE_PRIORITIES, CHANGE_PRIORITY_META, CHANGE_STATUS_META, CHANGE_STATUSES, changeEntryProblem, changeLogProblems, FUNNEL_STEP_META, FUNNEL_STEPS } from './changeLog.ts';

const good = {
  id: '2026-11-29-changelog-1',
  date: '2026-11-29',
  area: 'Admin and Dev Tools',
  page: 'Dev Tools, Change log',
  issue: 'Changes were recorded only in notes.',
  change: 'Dev Tools shows the change log to a super admin.',
  reason: 'The founder asked for one clear record.',
  impact: 'Anyone on the team can see what changed and why.',
  priority: 'P2',
  validation: 'Typecheck and the shared tests.',
  outcome: 'passed',
  rollback: 'Revert the change in the listed files.',
  status: 'done',
  files: ['apps/web/src/components/ChangeLog.tsx'],
};

describe('the change log in Dev Tools (2026-11-29)', () => {
  it('takes a whole entry, with or without a kind', () => {
    expect(changeEntryProblem(good)).toBeNull();
    expect(changeEntryProblem({ ...good, kind: 'feature' })).toBeNull();
  });

  it('refuses an unknown field, a day not on the calendar and a value off the lists', () => {
    expect(changeEntryProblem({ ...good, owner: 'x' })).toMatch(/unknown field/);
    expect(changeEntryProblem({ ...good, date: '2026-11-31' })).toMatch(/real day/);
    // A month of 00 or 13 and a day of 00 make an Invalid Date, which used to throw from toISOString instead of saying so (round 3 review).
    for (const date of ['2026-13-01', '2026-00-10', '2026-11-00']) expect(changeEntryProblem({ ...good, date })).toMatch(/real day/);
    expect(changeEntryProblem({ ...good, priority: 'P4' })).toMatch(/priority/);
    expect(changeEntryProblem({ ...good, status: 'shipped' })).toMatch(/status/);
    expect(changeEntryProblem({ ...good, outcome: 'ok' })).toMatch(/outcome/);
    expect(changeEntryProblem({ ...good, kind: 'misc' })).toMatch(/kind/);
    expect(changeEntryProblem({ ...good, id: 'Has Spaces' })).toMatch(/id/);
    expect(changeEntryProblem([good])).toMatch(/object/);
  });

  it('refuses a missing or overlong field and a file outside the repo', () => {
    const { reason: _gone, ...noReason } = good;
    expect(changeEntryProblem(noReason)).toMatch(/reason is missing/);
    expect(changeEntryProblem({ ...good, issue: 'x'.repeat(401) })).toMatch(/over 400/);
    expect(changeEntryProblem({ ...good, files: ['/etc/passwd'] })).toMatch(/path/);
    expect(changeEntryProblem({ ...good, files: ['../secrets.json'] })).toMatch(/path/);
  });

  it('never lets an email address or something that looks like a key into the log', () => {
    expect(changeEntryProblem({ ...good, issue: 'Mail went to someone@example.com twice.' })).toMatch(/email/);
    expect(changeEntryProblem({ ...good, change: `Set the key to ${'a1B2'.repeat(12)}.` })).toMatch(/key or a token/);
  });

  it('reads the id and the file paths for an email or a key too, and 32 hex digits as a key (round 3 review)', () => {
    expect(changeEntryProblem({ ...good, files: ['someone@example.com'] })).toMatch(/file holds an email/);
    expect(changeEntryProblem({ ...good, files: [`${'sk'}_live_${'Ab3d'.repeat(6)}`] })).toMatch(/file holds something that looks like a key/);
    const hexId = '0123456789abcdef'.repeat(3);
    const idLine = changeEntryProblem({ ...good, id: hexId });
    expect(idLine).toMatch(/id holds something that looks like a key/);
    // The line never repeats what it found.
    expect(idLine).not.toContain(hexId);
    expect(changeEntryProblem({ ...good, issue: 'The key a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6 leaked.' })).toMatch(/issue holds something that looks like a key/);
    expect(changeEntryProblem({ ...good, issue: 'The key A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6 leaked.' })).toMatch(/key or a token/);
    // A long migration name is a path, not a key.
    expect(changeEntryProblem({ ...good, files: ['apps/api/migrations/0168_admin_guide_routine_price_table_groups.sql'] })).toBeNull();
  });

  it('counts an entry as done only when its check ran (round 3 review)', () => {
    expect(changeEntryProblem({ ...good, outcome: 'not run' })).toMatch(/done entry needs a check that ran/);
    expect(changeEntryProblem({ ...good, outcome: 'failed' })).toBeNull();
    expect(changeEntryProblem({ ...good, status: 'needs-approval', outcome: 'not run' })).toBeNull();
  });

  it('finds an id used twice in a whole log', () => {
    expect(changeLogProblems([good, { ...good, id: 'another-one' }])).toEqual([]);
    expect(changeLogProblems([good, good])).toEqual([`${good.id}: the id is used twice`]);
  });

  it('names every status, priority, kind and funnel step', () => {
    for (const s of CHANGE_STATUSES) expect(CHANGE_STATUS_META[s].name.length).toBeGreaterThan(0);
    for (const p of CHANGE_PRIORITIES) expect(CHANGE_PRIORITY_META[p].line.length).toBeGreaterThan(0);
    for (const k of CHANGE_KINDS) expect(CHANGE_KIND_NAMES[k].length).toBeGreaterThan(0);
    for (const s of FUNNEL_STEPS) expect(FUNNEL_STEP_META[s].name.length).toBeGreaterThan(0);
    expect(CHANGE_STATUSES).toEqual(['done', 'failed', 'needs-approval', 'needs-external', 'recommended']);
  });

  it('keeps the Worker’s seeded log clean: every entry passes and every id is its own', () => {
    const log = JSON.parse(readFileSync(new URL('../../../apps/api/src/changeLog/entries.json', import.meta.url), 'utf8')) as { id: string; area: string }[];
    expect(changeLogProblems(log)).toEqual([]);
    expect(log.length).toBeGreaterThan(600);
    // The whole-site pass of 2026-11-29 used the listed areas; a later entry may name its own.
    const areas = new Set<string>(CHANGE_AREAS);
    expect(log.filter((e) => !/^\d{4}-/.test(e.id)).every((e) => areas.has(e.area))).toBe(true);
  });
});

// scripts/changelog/add.mjs, the one way into the log, run on a copy in a temporary folder (CHANGELOG_FILE), as the lead runs it over a
// round's logs (2026-11-29, the round 3 review): the same files run twice add nothing, a typo in a date is a plain line and not a crash, a
// done entry counts only once its checks ran, a flipped status is dated the day it flipped, and a done entry names only files that exist.
describe('adding to the change log (scripts/changelog/add.mjs)', () => {
  const ADD = fileURLToPath(new URL('../../../scripts/changelog/add.mjs', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'changelog-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const logFile = join(dir, 'entries.json');
  const run = (...args: string[]) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', ADD, ...args], { env: { ...process.env, CHANGELOG_FILE: logFile }, encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
      const x = e as { status: number; stdout: string; stderr: string };
      return { code: x.status, out: `${x.stdout}${x.stderr}` };
    }
  };
  const write = (name: string, list: unknown) => {
    const f = join(dir, name);
    writeFileSync(f, JSON.stringify(list));
    return f;
  };
  const logged = () => JSON.parse(readFileSync(logFile, 'utf8')) as Record<string, unknown>[];
  const { id: _id, ...noId } = good;
  const entry = { ...noId, files: ['scripts/changelog/add.mjs'] };

  it('gives an entry with no id one from its place, so the same files run twice, or named twice, add nothing', () => {
    writeFileSync(logFile, JSON.stringify([{ ...good, id: 'seed-1', files: [] }]));
    const f = write('round-log.json', [entry, { ...entry, issue: 'A second change.' }]);
    expect(run(f).code).toBe(0);
    expect(logged().map((e) => e.id)).toEqual(['seed-1', '2026-11-29-round-1', '2026-11-29-round-2']);
    const again = run(f, f);
    expect(again.code).toBe(0);
    expect(again.out).toMatch(/Added 0 and changed 0, and 2 already in the log/);
    expect(logged()).toHaveLength(3);
  });

  it('says a date that is not on the calendar in a line, and writes nothing', () => {
    const before = readFileSync(logFile, 'utf8');
    const r = run(write('typo-log.json', [{ ...entry, date: '2026-13-01' }]));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/Nothing was written[\s\S]*date must be a real day/);
    expect(r.out).not.toMatch(/RangeError/);
    expect(readFileSync(logFile, 'utf8')).toBe(before);
  });

  it('takes a done entry only once its checks ran: --ran sets the outcome and adds the words', () => {
    const f = write('waiting-log.json', [{ ...entry, issue: 'A third change.', outcome: 'not run', validation: 'Typecheck; the smoke section waits for the lead' }]);
    const refused = run(f);
    expect(refused.code).toBe(1);
    expect(refused.out).toMatch(/done entry needs a check that ran[\s\S]*--ran/);
    expect(run('--ran', 'The smoke run passed.', f).code).toBe(0);
    const e = logged().find((x) => x.id === '2026-11-29-waiting-1')!;
    expect(e.outcome).toBe('passed');
    expect(e.validation).toBe('Typecheck; the smoke section waits for the lead. The smoke run passed.');
    expect(run('--ran', 'The smoke run passed.', f).out).toMatch(/already in the log/);
  });

  it('dates a flipped status today, in India, unless the entry gives a day, and needs --update to change words', () => {
    writeFileSync(logFile, JSON.stringify([{ ...good, id: 'seed-2', date: '2026-11-01', status: 'needs-approval', outcome: 'not run', files: [] }]));
    const f = write('flip.json', [{ id: 'seed-2', status: 'done', outcome: 'passed', files: ['scripts/changelog/add.mjs'] }]);
    expect(run(f).out).toMatch(/already in the log with other words \(use --update/);
    expect(run('--update', f).code).toBe(0);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    expect(logged()[0]).toMatchObject({ id: 'seed-2', status: 'done', date: today });
  });

  it('refuses a done entry that names a file not in the tree', () => {
    const r = run(write('gone-log.json', [{ ...entry, issue: 'A fourth change.', files: ['apps/api/migrations/0999_not_here.sql'] }]));
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/0999_not_here\.sql is not there/);
  });
});
