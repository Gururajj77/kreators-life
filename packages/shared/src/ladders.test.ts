import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { buildLadders, LADDER_BATCH, packWhole } from '../../../apps/api/src/ladders';
import { deriveLadder, RELATIONSHIPS } from './index';

// Building pyramids (2026-11-29, the fixer's review of step 2): seven focus pillars are 56 statements, more than one batch. Each ladder must go
// in one transaction with its own rows, so a batch that fails leaves no pyramid half built and a retry builds it whole. Cut at fifty over the
// flat list, the seventh ladder's pillar and principle went in the first batch; with the second batch failed, the retry read that pillar as
// standing, skipped it and answered 201, leaving Faith with no value goal, project or task for good.

const COLS = 'id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT, parent_id TEXT REFERENCES nodes(id) ON DELETE CASCADE, relationship TEXT, title TEXT, note TEXT, status TEXT, xp INTEGER, due_date TEXT, completed_at TEXT, ready_at TEXT, sort_order INTEGER, created_at TEXT, updated_at TEXT, do_date TEXT, origin TEXT';

/** A stand-in for D1 over node:sqlite: each `batch` is one transaction, and the batch numbered `failAt` fails as a dropped one would. */
function fakeD1(sqlite: DatabaseSync, failAt: number | null = null) {
  const batches: number[] = [];
  const db = {
    prepare(sql: string) {
      const st = sqlite.prepare(sql);
      return { bind: (...args: unknown[]) => ({ st, args }) };
    },
    async batch(stmts: { st: ReturnType<DatabaseSync['prepare']>; args: unknown[] }[]) {
      batches.push(stmts.length);
      if (failAt !== null && batches.length === failAt) throw new Error('D1_ERROR: the connection dropped');
      sqlite.exec('BEGIN');
      try {
        const out = stmts.map((s) => ({ meta: { changes: Number(s.st.run(...(s.args as never[])).changes) } }));
        sqlite.exec('COMMIT');
        return out;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return { db: db as unknown as D1Database, batches };
}

const ALL = RELATIONSHIPS.map((r) => r.key);
const ladders = () => ALL.map((k) => deriveLadder(k, {}));

describe('Building pyramids: each ladder in one transaction', () => {
  it('packs whole groups into batches of at most fifty, never splitting one', () => {
    const groups = Array.from({ length: 7 }, (_, g) => Array.from({ length: 8 }, (_, i) => `${g}:${i}`));
    const out = packWhole(groups);
    expect(out.map((b) => b.length)).toEqual([48, 8]);
    for (const b of out) expect(b.length).toBeLessThanOrEqual(LADDER_BATCH);
    // No group's items land in two batches, and the order is kept.
    for (const g of groups) expect(out.filter((b) => b.some((x) => g.includes(x))).length).toBe(1);
    expect(out.flat()).toEqual(groups.flat());
    expect(packWhole([['a'], [], ['b', 'c']], 2)).toEqual([['a'], ['b', 'c']]);
    // A group longer than the batch goes alone rather than split.
    expect(packWhole([['a'], ['b', 'c', 'd'], ['e']], 2)).toEqual([['a'], ['b', 'c', 'd'], ['e']]);
    expect(packWhole([])).toEqual([]);
  });

  it('every ladder of the seven is eight statements, so seven need two batches', () => {
    for (const l of ladders()) expect(5 + l.tasks.length).toBe(8);
  });

  it('a second batch that fails leaves no pyramid half built, and the retry builds the missing one whole', async () => {
    const sqlite = new DatabaseSync(':memory:');
    sqlite.exec('PRAGMA foreign_keys = ON');
    sqlite.exec(`CREATE TABLE nodes (${COLS})`);
    const first = fakeD1(sqlite, 2);
    await expect(buildLadders(first.db, 'u1', ladders(), '2026-11-29')).rejects.toThrow(/dropped/);
    expect(first.batches).toEqual([48, 8]);
    const count = (sql: string) => (sqlite.prepare(sql).get() as { n: number }).n;
    // Six whole pyramids stand and the seventh is not there at all: no pillar with nothing under it.
    expect(count("SELECT COUNT(*) AS n FROM nodes WHERE kind = 'pillar'")).toBe(6);
    expect(count('SELECT COUNT(*) AS n FROM nodes')).toBe(48);
    const retry = fakeD1(sqlite);
    const again = await buildLadders(retry.db, 'u1', ladders(), '2026-11-29');
    expect(again.built.map((rows) => rows[0]!.relationship)).toEqual([ALL[6]]);
    expect(again.skipped).toEqual(ALL.slice(0, 6));
    for (const k of ALL) {
      const kinds = (sqlite.prepare('SELECT kind FROM nodes WHERE user_id = ? AND relationship = ?').all('u1', k) as { kind: string }[]).map((r) => r.kind).sort();
      expect(kinds).toEqual(['outcome', 'pillar', 'principle', 'project', 'task', 'task', 'task', 'value_goal']);
    }
    expect(count('SELECT COUNT(*) AS n FROM nodes n WHERE parent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM nodes p WHERE p.id = n.parent_id)')).toBe(0);
    // And building once more changes nothing: every pillar stands, so all seven are skipped.
    const third = await buildLadders(fakeD1(sqlite).db, 'u1', ladders(), '2026-11-29');
    expect(third.built).toEqual([]);
    expect(third.skipped).toEqual(ALL);
    expect(count('SELECT COUNT(*) AS n FROM nodes')).toBe(56);
  });
});
