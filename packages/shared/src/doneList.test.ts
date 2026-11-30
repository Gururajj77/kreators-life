import { describe, expect, it } from 'vitest';
import { DONE_LIST_KINDS, DONE_PILLAR_ORDER, DONE_SORTS, DONE_SORT_WORDS, DONE_VIEWS, DONE_VIEW_WORDS, doneComparePeriod, doneGroupKey, doneGroups, doneListPeriod, onTimeShare, parseDoneKind, parseDoneSort, parseDoneView } from './doneList';
import { PERIOD_KINDS, RELATIONSHIPS, periodFor, type RelationshipKey } from './index';

describe('the Done tasks page (2026-11-30)', () => {
  it('reads a period, a sort and a view only from its own lists, never from what a key inherits', () => {
    expect(DONE_LIST_KINDS).toEqual([...PERIOD_KINDS, 'all']);
    for (const k of DONE_LIST_KINDS) expect(parseDoneKind(k)).toBe(k);
    for (const bad of ['constructor', 'toString', '__proto__', 'weeks', '', 7, null, undefined, ['week']]) expect(parseDoneKind(bad), String(bad)).toBeNull();
    expect(parseDoneSort('constructor')).toBe('newest');
    expect(parseDoneSort(['xp'])).toBe('newest');
    for (const s of DONE_SORTS) expect(parseDoneSort(s)).toBe(s);
    expect(parseDoneView('toString')).toBe('day');
    for (const v of DONE_VIEWS) expect(parseDoneView(v)).toBe(v);
    for (const s of DONE_SORTS) expect(DONE_SORT_WORDS[s].length).toBeGreaterThan(0);
    for (const v of DONE_VIEWS) expect(DONE_VIEW_WORDS[v]).toMatch(/^By /);
  });

  it('refuses a period that has not started and reads All time as no period', () => {
    expect(doneListPeriod('all', '2026-11-30', '2026-11-30')).toEqual({ period: null, future: false });
    expect(doneListPeriod('week', '2026-11-30', '2026-11-30')).toEqual({ period: periodFor('week', '2026-11-30'), future: false });
    // Next week, tomorrow and next month have not started; this month and this year have.
    expect(doneListPeriod('week', '2026-12-07', '2026-11-30').future).toBe(true);
    expect(doneListPeriod('day', '2026-12-01', '2026-11-30').future).toBe(true);
    expect(doneListPeriod('month', '2026-12-01', '2026-11-30').future).toBe(true);
    expect(doneListPeriod('year', '2026-12-31', '2026-11-30').future).toBe(false);
    expect(doneListPeriod('day', '2026-11-29', '2026-11-30')).toEqual({ period: { kind: 'day', start: '2026-11-29', end: '2026-11-29' }, future: false });
  });

  it('sets a closed period beside the whole one before, and a running one beside as many of its first days', () => {
    // A closed week: the whole week before.
    expect(doneComparePeriod(periodFor('week', '2026-11-18'), '2026-11-30')).toEqual({ period: { kind: 'week', start: '2026-11-09', end: '2026-11-15' }, part: false });
    // Monday 30 Nov opens the week: Monday 23 Nov alone.
    expect(doneComparePeriod(periodFor('week', '2026-11-30'), '2026-11-30')).toEqual({ period: { kind: 'week', start: '2026-11-23', end: '2026-11-23' }, part: true });
    // A Wednesday: Monday to Wednesday the week before.
    expect(doneComparePeriod(periodFor('week', '2026-12-02'), '2026-12-02')).toEqual({ period: { kind: 'week', start: '2026-11-23', end: '2026-11-25' }, part: true });
    // The last day of a week is the whole week before.
    expect(doneComparePeriod(periodFor('week', '2026-12-06'), '2026-12-06').part).toBe(false);
    // Today against yesterday, whole.
    expect(doneComparePeriod(periodFor('day', '2026-11-30'), '2026-11-30')).toEqual({ period: { kind: 'day', start: '2026-11-29', end: '2026-11-29' }, part: false });
    // 30 March against February, which has fewer days: the whole of February, never into March.
    expect(doneComparePeriod(periodFor('month', '2026-03-30'), '2026-03-30')).toEqual({ period: { kind: 'month', start: '2026-02-01', end: '2026-02-28' }, part: false });
    // 10 March against 1 to 10 February.
    expect(doneComparePeriod(periodFor('month', '2026-03-10'), '2026-03-10')).toEqual({ period: { kind: 'month', start: '2026-02-01', end: '2026-02-10' }, part: true });
  });

  it('puts a page of rows under one heading for each run of a day, a pillar or a project', () => {
    const row = (id: string, doneDay: string, relationship: RelationshipKey, parentId: string | null) => ({ id, doneDay, relationship, parentId });
    const rows = [row('a', '2026-11-30', 'self', 'p1'), row('b', '2026-11-30', 'self', 'p2'), row('c', '2026-11-29', 'guru', 'p2'), row('d', '2026-11-29', 'guru', null)];
    expect(doneGroups(rows, 'day').map((g) => [g.key, g.tasks.map((t) => t.id)])).toEqual([
      ['2026-11-30', ['a', 'b']],
      ['2026-11-29', ['c', 'd']],
    ]);
    expect(doneGroups(rows, 'pillar').map((g) => g.key)).toEqual(['self', 'guru']);
    expect(doneGroups(rows, 'project').map((g) => g.key)).toEqual(['p1', 'p2', '']);
    expect(doneGroupKey(rows[3]!, 'project')).toBe('');
    expect(doneGroups([], 'day')).toEqual([]);
    // Every row lands in exactly one group, in the order sent.
    expect(doneGroups(rows, 'project').flatMap((g) => g.tasks.map((t) => t.id))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps the seven in their own order and says the share done on time only when a task had a due day', () => {
    expect(DONE_PILLAR_ORDER).toEqual(RELATIONSHIPS.map((r) => r.key));
    expect(onTimeShare({ onTime: 0, late: 0 })).toBeNull();
    expect(onTimeShare({ onTime: 3, late: 1 })).toBe(0.75);
  });
});
