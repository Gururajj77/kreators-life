import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { LIFE_AREA_ORDER } from './life';
import { areaPriority, movementBetween, parseStoredRanks, storedRanks, struggleWord, type AreaInputs, type PlanCheck, type StoredRank } from './lifePlan';
import { areaFacts, leadPartOf } from './lifePlanAreas';
import { oneAreaTapped } from './sessionSounds';

// Round 12's fixes to Change the order (2026-12-01, the review of the order builder's work): the ranks kept before a full order became the
// ranking are put right once (migration 0225), so no check shows a rank move nobody made; and under a full order the line that leads is the
// fact that says most, never the order's own line, which only repeats the rank.

const FOUNDER_ORDER: AreaInputs['order'] = ['mental', 'spiritual', 'emotional', 'financial', 'physical'];
// The founder's walk (order-bug.md): Family at Fear's floor, Servitude lower, nothing logged.
const PROBLEMS = [
  { relationship: 'parent_child' as const, floor: 30 },
  { relationship: 'servant_leader' as const, floor: 50 },
];
// What his onboard check kept under the older weighted rule: Emotional, Mental, Financial, Spiritual, Physical.
const OLD_KEPT: StoredRank[] = [
  { area: 'emotional', rank: 1, points: 63, struggle: null, score: null },
  { area: 'mental', rank: 2, points: 50, struggle: null, score: null },
  { area: 'financial', rank: 3, points: 38, struggle: null, score: null },
  { area: 'spiritual', rank: 4, points: 33, struggle: null, score: null },
  { area: 'physical', rank: 5, points: 10, struggle: null, score: null },
];
const check = (at: string, ranks: readonly StoredRank[] | null): PlanCheck => ({ at, placements: [], ranks });
const rankMoves = (a: PlanCheck, b: PlanCheck) => movementBetween(a, b).events.filter((e) => e.kind === 'rank');

describe('migration 0225: the ranks kept before a full order was the ranking', () => {
  const sql = readFileSync(new URL('../../../apps/api/migrations/0225_area_ranks_own_order.sql', import.meta.url), 'utf8');
  const setUp = () => {
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE TABLE assessments (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, created_at TEXT NOT NULL, areas_json TEXT, area_rank_json TEXT); CREATE INDEX assessments_user ON assessments (user_id, created_at);');
    const add = (id: string, user: string, at: string, areas: unknown, ranks: unknown) =>
      db.prepare('INSERT INTO assessments (id, user_id, kind, created_at, areas_json, area_rank_json) VALUES (?, ?, ?, ?, ?, ?)').run(id, user, 'onboard', at, typeof areas === 'string' || areas === null ? (areas as string | null) : JSON.stringify(areas), typeof ranks === 'string' ? ranks : JSON.stringify(ranks));
    const ranksOf = (id: string) => parseStoredRanks((db.prepare('SELECT area_rank_json AS r FROM assessments WHERE id = ?').get(id) as { r: string }).r);
    const raw = (id: string) => (db.prepare('SELECT area_rank_json AS r FROM assessments WHERE id = ?').get(id) as { r: string }).r;
    return { db, add, ranksOf, raw };
  };

  it('without it, the founder’s next one tap shows four rank moves he never made (the finding)', () => {
    const next = storedRanks(areaPriority(oneAreaTapped('mental', { order: FOUNDER_ORDER, struggle: {} }), { problems: PROBLEMS }));
    const moves = rankMoves(check('2026-11-01T00:00:00Z', OLD_KEPT), check('2026-12-01T00:00:00Z', next));
    expect(moves.map((m) => m.text)).toEqual(['Financial: third to fourth of your areas', 'Mental: second to first of your areas', 'Emotional: first to third of your areas', 'Spiritual: fourth to second of your areas']);
  });

  it('with it, the same check beside the next one tap shows no rank move, and keeps each area’s points', () => {
    const { db, add, ranksOf } = setUp();
    add('a1', 'u1', '2026-11-01T00:00:00Z', { order: FOUNDER_ORDER, struggle: {} }, OLD_KEPT);
    db.exec(sql);
    const kept = ranksOf('a1')!;
    expect(kept.map((r) => r.area)).toEqual(FOUNDER_ORDER);
    expect(kept.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
    for (const r of kept) expect(r.points).toBe(OLD_KEPT.find((o) => o.area === r.area)!.points);
    const next = storedRanks(areaPriority(oneAreaTapped('mental', { order: FOUNDER_ORDER, struggle: {} }), { problems: PROBLEMS }));
    expect(rankMoves(check('2026-11-01T00:00:00Z', kept), check('2026-12-01T00:00:00Z', next))).toEqual([]);
  });

  it('a check with no areas of its own reads the newest earlier check’s, as the route did when it kept it', () => {
    const { db, add, ranksOf } = setUp();
    add('a1', 'u1', '2026-11-01T00:00:00Z', { order: FOUNDER_ORDER, struggle: { physical: 3 } }, OLD_KEPT);
    add('a2', 'u1', '2026-11-15T00:00:00Z', null, OLD_KEPT);
    add('b1', 'u2', '2026-11-20T00:00:00Z', null, OLD_KEPT);
    db.exec(sql);
    expect(ranksOf('a2')!.map((r) => r.area)).toEqual(FOUNDER_ORDER);
    // Another person's check is never read: u2 has no areas, so it stays as kept.
    expect(ranksOf('b1')!.map((r) => r.area)).toEqual(OLD_KEPT.map((r) => r.area));
  });

  it('leaves a one tap, a check with no order, a row that is not JSON and a ranking that already matches, and runs twice the same', () => {
    const { db, add, ranksOf, raw } = setUp();
    add('t1', 'u1', '2026-11-01T00:00:00Z', { order: ['mental'], struggle: {} }, OLD_KEPT);
    add('s1', 'u2', '2026-11-01T00:00:00Z', { order: [], struggle: { mental: 5 } }, OLD_KEPT);
    add('x1', 'u3', '2026-11-01T00:00:00Z', 'not json', OLD_KEPT);
    add('x2', 'u4', '2026-11-01T00:00:00Z', { order: FOUNDER_ORDER, struggle: {} }, 'not json');
    add('m1', 'u5', '2026-11-01T00:00:00Z', { order: [...LIFE_AREA_ORDER], struggle: {} }, LIFE_AREA_ORDER.map((area, i) => ({ area, rank: i + 1, points: 0, struggle: null, score: null })));
    const before = ['t1', 's1', 'x1', 'x2', 'm1'].map(raw);
    db.exec(sql);
    expect(['t1', 's1', 'x1', 'x2', 'm1'].map(raw)).toEqual(before);
    expect(ranksOf('t1')!.map((r) => r.area)).toEqual(OLD_KEPT.map((r) => r.area));
    add('a1', 'u6', '2026-11-01T00:00:00Z', { order: FOUNDER_ORDER, struggle: {} }, OLD_KEPT);
    db.exec(sql);
    const once = raw('a1');
    db.exec(sql);
    expect(raw('a1')).toBe(once);
    expect((db.prepare('SELECT changes() AS n').get() as { n: number }).n).toBe(0);
  });
});

describe('under a full order the lead is the fact that says most, never only the rank again', () => {
  it('with nothing else telling, the order’s line leads; with a struggle, the map or a score, that leads instead', () => {
    // The founder's walk: Spiritual has no struggle, no score and no relationship below Courage, so its order line leads.
    const walked = areaPriority({ order: FOUNDER_ORDER, struggle: {} }, { problems: PROBLEMS });
    const at = (a: string) => walked.find((r) => r.area === a)!;
    expect(at('spiritual').lead).toBe('Second on what matters most to you.');
    expect(leadPartOf(at('spiritual'))).toBe('matters');
    // Financial holds up Servitude, below Courage: the map leads, and the order is a fact beside it, said once.
    expect(at('financial').lead).toMatch(/^On your map, Servitude drops below Courage\.$/);
    expect(leadPartOf(at('financial'))).toBe('problems');
    expect(areaFacts(at('financial')).map((f) => f.key)).toEqual(['matters']);
    // A struggle rated leads over the order, even for the first area, whose order part adds the most points.
    const rated = areaPriority({ order: FOUNDER_ORDER, struggle: { mental: 2, physical: 4 } }, { live: { emotional: { score: 40, logged: 2 } } });
    const of = (a: string) => rated.find((r) => r.area === a)!;
    expect(of('mental').lead).toBe(`You rated it ${struggleWord(2).toLowerCase()}.`);
    expect(of('emotional').lead).toMatch(/^From what you logged this week, your emotional score is 40 of 100\.$/);
    expect(of('physical').lead).toBe(`You rated it ${struggleWord(4).toLowerCase()}.`);
    for (const r of rated) {
      // The lead never repeats the rank while another part tells, and leadPartOf names the part the lead came from.
      const part = leadPartOf(r);
      if (r.struggle !== null || r.score !== null || r.problems.length) expect(part).not.toBe('matters');
      expect(areaFacts(r).some((f) => f.key === part)).toBe(false);
    }
  });
  it('a suggested ranking (no full order) keeps the older rule: the part that adds most leads, the order’s line included', () => {
    const tapped = areaPriority({ order: ['mental'], struggle: {} }, { problems: PROBLEMS });
    const mental = tapped.find((r) => r.area === 'mental')!;
    expect(mental.ordered).toBeUndefined();
    expect(mental.lead).toBe('First on what matters most to you.');
    expect(leadPartOf(mental)).toBe('matters');
  });
});
