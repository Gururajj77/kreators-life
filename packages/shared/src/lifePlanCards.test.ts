import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_REAL_DAY, LIFE_AREA_ORDER, MAP_LEVELS, RELATIONSHIPS } from './index';
import { areaInputsProblem, areaSuggestions, examplesProblem, idealDayProblem, parseAreaInputs, parseExamples, parseScale, scaleProblem, type AreaInputs, type ScaleAnswers } from './lifePlan';
import {
  applyAreaHint,
  areaHints,
  areasSaid,
  cleanAsks,
  cleanScale,
  clockShift,
  daysSaid,
  exampleAnswersOf,
  exampleCount,
  exampleDraftFrom,
  examplesSaid,
  hintUsed,
  idealFrom,
  idealMoves,
  scaleSaid,
  scaleTicks,
  scaleWithout,
  tapAreaOrder,
  toggleScale,
  unplacedOn,
  type ExampleAsk,
} from './lifePlanCards';
import { examplesFor } from './levelExamples';

const EMPTY: AreaInputs = { order: [], struggle: {} };

describe('the area card: suggestions from the setup chat', () => {
  it('says nothing when the setup said nothing that points to an area', () => {
    expect(areaHints(areaSuggestions(null))).toEqual([]);
    expect(areaHints(areaSuggestions({ goals: ['grow', 'constructor'], blockers: ['time', '__proto__'], identities: ['gamer'] }))).toEqual([]);
    expect(areaHints(null)).toEqual([]);
  });
  it('offers the order the setup points to, with each reason in the setup words', () => {
    const hints = areaHints(areaSuggestions({ goals: ['earn', 'move'] }));
    const order = hints.find((h) => h.kind === 'order')!;
    expect(order.order).toEqual(['physical', 'financial', 'mental', 'emotional', 'spiritual']);
    expect(order.action).toBe('Use this order');
    expect(order.lines).toEqual(['Physical: you want to move more.', 'Financial: you want to earn from what you make.']);
    expect(order.label).toBe('Use this order: Physical, Financial, Mental, Emotional and Spiritual');
  });
  it('names the one area when only one is pointed to', () => {
    const [order] = areaHints(areaSuggestions({ identities: ['spiritual'] }));
    expect(order!.action).toBe('Put Spiritual first');
    expect(order!.lines).toEqual(['Spiritual: faith or practice matters to you.']);
    expect(order!.order![0]).toBe('spiritual');
  });
  it('rates an area from what gets in the way: one thing is some struggle, two a big one', () => {
    const hints = areaHints(areaSuggestions({ blockers: ['focus', 'stress', 'cash'] }));
    expect(hints.map((h) => h.key)).toEqual(['struggle:financial', 'struggle:mental']);
    const mental = hints.find((h) => h.area === 'mental')!;
    expect(mental.struggle).toBe(4);
    expect(mental.lines).toEqual(['Mental: focus is hard and stress gets in the way.']);
    expect(mental.action).toBe('Set Mental to a big struggle');
    expect(mental.label).toBe('Set Mental to a big struggle');
    expect(hints.find((h) => h.area === 'financial')!.struggle).toBe(3);
  });
  it('uses a suggestion only on a tap, and knows when it is in place', () => {
    const [order, struggle] = areaHints(areaSuggestions({ goals: ['money'], blockers: ['sleep'] }));
    expect(hintUsed(EMPTY, order!)).toBe(false);
    const a = applyAreaHint(EMPTY, order!);
    expect(a.order).toEqual(['financial', 'physical', 'mental', 'emotional', 'spiritual']);
    expect(hintUsed(a, order!)).toBe(true);
    const b = applyAreaHint(a, struggle!);
    expect(b.struggle).toEqual({ physical: 3 });
    expect(hintUsed(b, struggle!)).toBe(true);
    expect(a.struggle).toEqual({});
    expect(areaInputsProblem(b)).toBeNull();
  });
});

describe('the area card: the tap order', () => {
  it('numbers each tap, puts the fifth in by itself, and takes one out with the rest moving up', () => {
    let o = tapAreaOrder([], 'mental');
    o = tapAreaOrder(o, 'financial');
    expect(o).toEqual(['mental', 'financial']);
    o = tapAreaOrder(o, 'physical');
    o = tapAreaOrder(o, 'spiritual');
    expect(o).toEqual(['mental', 'financial', 'physical', 'spiritual', 'emotional']);
    o = tapAreaOrder(o, 'financial');
    expect(o).toEqual(['mental', 'physical', 'spiritual', 'emotional']);
    expect(tapAreaOrder(o, 'financial')).toEqual(['mental', 'physical', 'spiritual', 'emotional', 'financial']);
  });
  it('ignores a key that is no area', () => {
    expect(tapAreaOrder(['mental'], 'constructor' as never)).toEqual(['mental']);
  });
  it('sends what the engine reads, and says it in words', () => {
    const v: AreaInputs = { order: ['financial', 'mental', 'physical', 'emotional', 'spiritual'], struggle: { mental: 3, financial: 4 } };
    expect(parseAreaInputs(v)).toEqual(v);
    expect(areasSaid(v)).toBe('Most to least: Financial, Mental, Physical, Emotional and Spiritual.\nFinancial is a big struggle, and Mental is some struggle.');
    expect(areasSaid({ order: [...LIFE_AREA_ORDER], struggle: { physical: 1 } })).toBe('Most to least: Physical, Financial, Mental, Emotional and Spiritual.\nPhysical is not a struggle.');
  });
});

describe('the scale walk', () => {
  it('builds exactly the shape parseScale reads, in map order', () => {
    let s: ScaleAnswers = {};
    s = toggleScale(s, 200, 'parent_child');
    s = toggleScale(s, 100, 'parent_child');
    s = toggleScale(s, 100, 'servant_leader');
    expect(scaleProblem(s)).toBeNull();
    expect(JSON.parse(JSON.stringify(s))).toEqual({ '100': ['servant_leader', 'parent_child'], '200': ['parent_child'] });
    expect(parseScale(JSON.stringify(s))).toEqual(s);
    expect(Object.keys(s)).toEqual(['100', '200']);
  });
  it('a second tap unticks, and an empty level goes', () => {
    const s = toggleScale(toggleScale({}, 400, 'self'), 400, 'self');
    expect(s).toEqual({});
    expect(scaleTicks(s)).toBe(0);
  });
  it('ignores a level or a relationship that is not on the map', () => {
    expect(toggleScale({}, 999, 'self')).toEqual({});
    expect(toggleScale({}, 100, 'constructor' as never)).toEqual({});
    expect(cleanScale({ '100': ['self', 'nobody' as never], '7': ['self'], constructor: ['self'] } as ScaleAnswers)).toEqual({ '100': ['self'] });
  });
  it('leaves a set-aside pillar with no tick, and says who is not placed', () => {
    const s = toggleScale(toggleScale({}, 75, 'divine'), 250, 'friendship');
    expect(scaleWithout(s, ['divine'])).toEqual({ '250': ['friendship'] });
    expect(unplacedOn(s, ['lover_partner'])).toEqual(['servant_leader', 'parent_child', 'self', 'guru']);
  });
  it('says each relationship in words: drop to usual, set aside, or not on the map', () => {
    let s: ScaleAnswers = {};
    s = toggleScale(s, 100, 'parent_child');
    s = toggleScale(s, 200, 'parent_child');
    s = toggleScale(s, 310, 'friendship');
    expect(scaleSaid(s, ['lover_partner'])).toBe('Servitude: not on the map. Friends: Willingness. Family: Fear to Courage. Love: set aside. Yourself: not on the map. Teachers: not on the map. Faith: not on the map.');
  });
  it('covers all sixteen feelings and the seven', () => {
    let s: ScaleAnswers = {};
    for (const l of MAP_LEVELS) for (const r of RELATIONSHIPS) s = toggleScale(s, l.value, r.key);
    expect(scaleTicks(s)).toBe(MAP_LEVELS.length * RELATIONSHIPS.length);
    expect(parseScale(s)).toEqual(s);
  });
});

describe('the three examples', () => {
  const asks: ExampleAsk[] = [
    { relationship: 'parent_child', key: '500' },
    { relationship: 'self', key: 'courage' },
  ];
  it('keeps only real asks, each once', () => {
    expect(cleanAsks([...asks, asks[0]!, { relationship: 'self', key: '350' as never }, { relationship: 'nobody' as never, key: '400' }])).toEqual(asks);
  });
  it('every ask a card can be given has its three lines', () => {
    for (const a of asks) expect(examplesFor(a.relationship, a.key)).toHaveLength(3);
  });
  it('counts what is marked and sends only full sets, in the shape the engine reads', () => {
    const draft = exampleDraftFrom(asks, null);
    expect(exampleCount(asks, draft)).toEqual({ marked: 0, total: 6 });
    draft['parent_child:500'] = ['often', 'not_really', 'sometimes'];
    draft['self:courage'] = ['often', null, null];
    expect(exampleCount(asks, draft)).toEqual({ marked: 4, total: 6 });
    const value = exampleAnswersOf(asks, draft);
    expect(value).toEqual({ parent_child: { '500': ['often', 'not_really', 'sometimes'] } });
    expect(examplesProblem(value)).toBeNull();
    expect(parseExamples(JSON.stringify(value))).toEqual(value);
  });
  it('starts again from a kept answer (Change my last answer)', () => {
    const draft = exampleDraftFrom(asks, { self: { courage: ['not_really', 'often', 'often'] } });
    expect(draft).toEqual({ 'parent_child:500': [null, null, null], 'self:courage': ['not_really', 'often', 'often'] });
  });
  it('says how many happen, in words', () => {
    const value = { parent_child: { '500': ['often', 'not_really', 'sometimes'] }, self: { courage: ['not_really', 'not_really', 'often'] } } as const;
    // One that happens takes "happens" (2026-11-29, the review of step 3).
    expect(examplesSaid(asks, value)).toBe('Family: 2 of 3 happen for me. Yourself, when it takes courage: 1 of 3 happens for me.');
  });
});

describe('the last day and the ideal day', () => {
  it('moves the shorter way round the clock, as the ramp does', () => {
    expect(clockShift('08:30', '06:30')).toBe(-120);
    expect(clockShift('05:00', '06:30')).toBe(90);
    expect(clockShift('00:30', '23:00')).toBe(-90);
    expect(clockShift('23:00', '00:30')).toBe(90);
    expect(clockShift('12:00', '00:00')).toBe(-720);
    expect(clockShift('07:00', '07:00')).toBe(0);
    expect(clockShift('7:00', '07:00')).toBeNull();
  });
  it('says what the ideal day moves', () => {
    expect(idealMoves({ wake: '08:30', sleep: '00:30' }, { wake: '07:00', sleep: '23:30' })).toEqual(['Wake-up 1 hr 30 min earlier.', 'Lights out 1 hr earlier.']);
    expect(idealMoves({ wake: '05:00', sleep: '22:00' }, { wake: '05:30', sleep: '22:00' })).toEqual(['Wake-up 30 min later.']);
    expect(idealMoves({ wake: '07:00', sleep: '23:00' }, { wake: '07:00', sleep: '23:00' })).toEqual(['Wake-up and lights out stay as they are.']);
  });
  it('starts the ideal day from the last day, which passes the one check', () => {
    const ideal = idealFrom(DEFAULT_REAL_DAY);
    expect(ideal).toEqual({ wake: DEFAULT_REAL_DAY.wake, sleep: DEFAULT_REAL_DAY.sleep, workStart: DEFAULT_REAL_DAY.workStart, workEnd: DEFAULT_REAL_DAY.workEnd });
    expect(idealDayProblem(ideal)).toBeNull();
  });
  it('says both days in the screen own clock', () => {
    const clock = (t: string) => `[${t}]`;
    expect(daysSaid({ wake: '08:30', sleep: '00:30', workStart: '10:00', workEnd: '18:30' }, { wake: '07:00', sleep: '23:00', workStart: '', workEnd: '' }, clock)).toBe('Last day: up at [08:30], lights out [00:30], work [10:00] to [18:30]. Ideal day: up at [07:00], lights out [23:00].');
  });
});

describe('the cards file', () => {
  it('nothing in the barrel imports it, so its chunk never cycles with shared', () => {
    const barrel = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    const files = [...barrel.matchAll(/from '\.\/([a-zA-Z]+)\.ts'/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(readFileSync(new URL(`./${f}.ts`, import.meta.url), 'utf8')).not.toMatch(/from '\.\/(lifePlanCards|levelExamples)(\.ts)?'/);
  });
  it('the example lines stay a leaf, so their chunk imports nothing', () => {
    expect(readFileSync(new URL('./levelExamples.ts', import.meta.url), 'utf8')).not.toMatch(/^import /m);
  });
});
