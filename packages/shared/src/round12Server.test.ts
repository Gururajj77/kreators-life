import { describe, expect, it } from 'vitest';
import { SHOP_FEE_BPS, shopFeePercent } from './index';
import { insightsFor } from './insights';
import { GOLDEN_CASES, goldenFacts } from './insights.golden.fixtures';
import { cleanRefHost } from '../../../apps/api/src/routes/vitals';

// Round 12's to-do items on the server side (2026-12-01, workflow C, c-loose-server): the Shop's one fee, a visit's referring site, and
// Emerging never pointing at a hidden task. The routes themselves are checked by the smoke section "Round 12 to-dos, server".

describe('one Shop fee (to-do r3-17)', () => {
  it('is 500 basis points, read as 5%', () => {
    expect(SHOP_FEE_BPS).toBe(500);
    expect(shopFeePercent()).toBe('5%');
    expect(shopFeePercent(550)).toBe('5.5%');
    expect(shopFeePercent(525)).toBe('5.25%');
    expect(shopFeePercent(1000)).toBe('10%');
  });
});

describe('a visit’s referring site (to-do r3-21)', () => {
  it('keeps only another site’s host, lower case, with www. taken off', () => {
    expect(cleanRefHost('News.YCombinator.com', 'https://kreators.app')).toBe('news.ycombinator.com');
    expect(cleanRefHost('www.google.com', 'https://kreators.app')).toBe('google.com');
    expect(cleanRefHost('kreators.app', 'https://kreators.app')).toBeNull();
    expect(cleanRefHost('www.kreators.app', 'https://kreators.app')).toBeNull();
    expect(cleanRefHost('staging.kreators.app', 'https://kreators.app')).toBeNull();
    expect(cleanRefHost('example.org', 'https://example.org')).toBeNull();
  });
  it('refuses a path, a query, an address in numbers, one word, a long host and anything not a string', () => {
    for (const bad of ['https://google.com/search?q=me', 'google.com/x', '192.168.1.10', 'localhost', 'a'.repeat(61) + '.com', '', 42, null, undefined, ['google.com']]) expect(cleanRefHost(bad, 'https://kreators.app')).toBeNull();
  });
});

describe('Emerging never names or targets a hidden task (to-do inline-439)', () => {
  it('no card links to a hidden task, and Make it a habit never targets one', () => {
    const f = goldenFacts(GOLDEN_CASES.hidden!);
    const hidden = new Set(f.open.filter((o) => o.hidden).map((o) => o.id));
    expect(hidden.size).toBeGreaterThan(50);
    const all = insightsFor(f);
    for (const i of all) {
      const links = [i.action?.to, i.tie?.to].filter((x): x is string => typeof x === 'string');
      for (const to of links) expect(hidden.has(new URL(to, 'https://x').searchParams.get('task') ?? '')).toBe(false);
      if (i.habit?.openTaskId) expect(hidden.has(i.habit.openTaskId)).toBe(false);
    }
  });
  it('a group whose only open task is hidden offers no target and links to the pillar’s Hidden fold; a hidden copy that repeats still stops the habit card', () => {
    const base = goldenFacts(GOLDEN_CASES.heavy!);
    const today = base.today;
    // One task ticked on five days, one open copy hidden: no Make it a habit, and the plain habit card links to the Hidden fold.
    const ticks = [1, 2, 3, 4, 5].map((n) => ({ id: `w${n}`, title: 'Water the plants', relationship: 'self' as const, parentId: 'p4', completedAt: `${today.slice(0, 8)}0${n}T03:00:00.000Z`, repeats: false, habit: null, timeBlockId: null }));
    const one = (repeats: boolean) => ({ ...base, done: ticks, open: [{ id: 'hid', title: 'Water the plants', relationship: 'self' as const, parentId: 'p4', repeats, habit: null, openDay: today, hidden: true }], notToDoItems: [], notToDoMarks: [] });
    const card = insightsFor(one(false)).find((i) => i.key === 'habit' && i.relationship === 'self');
    expect(card?.habit?.openTaskId ?? null).toBeNull();
    expect(card?.habit?.projectId ?? null).toBeNull();
    expect(card?.action).toEqual({ label: 'Open the pillar', to: '/realm/self#pillar-hidden-tasks', kind: 'link' });
    // A hidden copy that repeats: the group already repeats, so no habit card at all.
    expect(insightsFor(one(true)).find((i) => i.key === 'habit' && i.relationship === 'self')).toBeUndefined();
  });
});
