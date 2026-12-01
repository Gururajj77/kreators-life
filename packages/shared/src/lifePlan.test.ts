import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  awakeMinutes,
  AWAKE_MAX_MINUTES,
  AWAKE_MIN_MINUTES,
  awayPlacement,
  DEFAULT_REAL_DAY,
  idealDayProblem,
  LIFE_AREA_ORDER,
  MAP_LEVELS,
  parseIdealDay,
  placementFlags,
  placementFromPicks,
  rampRoutineBlocks,
  rampTime,
  rampToward,
  RELATIONSHIPS,
  repairRoutineBlocks,
  routineFor,
  routineTimes,
  routineTimesProblem,
  TARGET_SLEEP,
  TARGET_WAKE,
  type LifeSummary,
  type Placement,
  type RealDay,
  type RelationshipKey,
} from './index';
import {
  applyExamples,
  AREA_HOME,
  AREA_PILLARS,
  AREA_WEIGHTS,
  areaHome,
  areaInputsProblem,
  areaPriority,
  areasOfPillar,
  EXAMPLE_LEVEL_KEYS,
  exampleEvidence,
  examplesConfirm,
  examplesNeeded,
  examplesProblem,
  lifePlanProgress,
  lifePlanView,
  liveSignals,
  movementBetween,
  nextCheckOn,
  parseAreaInputs,
  parseExamples,
  parseScale,
  parseStoredRanks,
  picksFromScale,
  placementsFromScale,
  problemRelationships,
  PROGRESS_CHECKS,
  ranksInOrder,
  scaleFromPicks,
  scaleFromPlacements,
  scaleProblem,
  settleWithExamples,
  storedRanks,
  suggestedApps,
  suggestedPillars,
  type AreaInputs,
  type ExampleMarks,
  type PlanCheck,
} from './lifePlan';
import { EXAMPLE_KEYS, EXAMPLES } from './levelExamples';
import { oneAreaTapped } from './sessionSounds';

const P = (relationship: RelationshipKey, core: number, floor: number, evidence = ''): Placement => ({ relationship, core, floor, evidence });
/** A check's own day in India, as the server's `dayInZone` gives it. */
const inIndia = (at: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at));
const ALL_ON = () => true;

describe('where each area lives', () => {
  it('every area has a home app and pillars, and every pillar serves an area', () => {
    for (const a of LIFE_AREA_ORDER) {
      expect(AREA_HOME[a].app).toBeTruthy();
      expect(AREA_HOME[a].path.startsWith('/')).toBe(true);
      expect(AREA_PILLARS[a].length).toBeGreaterThan(0);
    }
    for (const r of RELATIONSHIPS) expect(areasOfPillar(r.key).length).toBeGreaterThan(0);
    expect(areasOfPillar('self')).toEqual(['physical', 'mental']);
    expect(AREA_HOME.emotional.app).toBe('mood');
    expect(AREA_HOME.financial.app).toBe('finance');
  });
  it('falls back to the area’s Life path, then to Life, when the home app is off', () => {
    expect(areaHome('physical', ALL_ON)).toEqual({ app: 'fitness', path: '/fitness' });
    expect(areaHome('physical', (k) => k === 'wellbeing')).toEqual({ app: 'wellbeing', path: '/wellbeing' });
    expect(areaHome('physical', (k) => k === 'life')).toEqual({ app: 'life', path: '/life' });
    expect(areaHome('emotional', (k) => k === 'life')).toEqual({ app: 'life', path: '/life' });
  });
  it('gives no link at all when Life is off too, so a screen never opens an app that is off', () => {
    expect(areaHome('emotional', () => false)).toBeNull();
    expect(areaHome('physical', () => false)).toBeNull();
  });
});

describe('what the person says about the five areas', () => {
  it('reads the order and the struggles, sent or stored', () => {
    const raw = { order: ['financial', 'physical', 'mental', 'emotional', 'spiritual'], struggle: { financial: 5, spiritual: 1 } };
    expect(areaInputsProblem(raw)).toBeNull();
    expect(parseAreaInputs(raw)).toEqual({ order: raw.order, struggle: { financial: 5, spiritual: 1 } });
    expect(parseAreaInputs(JSON.stringify(raw))).toEqual(parseAreaInputs(raw));
    expect(parseAreaInputs({ struggle: { mental: 3 } })).toEqual({ order: [], struggle: { mental: 3 } });
  });
  it('refuses an unknown key, a repeat, part of an order and a struggle out of range', () => {
    expect(areaInputsProblem({ order: ['physical', 'physical', 'mental', 'emotional', 'spiritual'] })).toMatch(/once/);
    expect(areaInputsProblem({ order: ['physical', 'mental'] })).toMatch(/all five/);
    expect(areaInputsProblem({ order: ['constructor', 'physical', 'mental', 'emotional', 'spiritual'] })).toMatch(/not one of the five/);
    expect(areaInputsProblem(JSON.parse('{"struggle":{"__proto__":3}}'))).toMatch(/not one of the five/);
    expect(areaInputsProblem({ struggle: { physical: 6 } })).toMatch(/1 to 5/);
    expect(areaInputsProblem({ struggle: { physical: 2.5 } })).toMatch(/1 to 5/);
    expect(areaInputsProblem({ order: 'physical' })).toBeTruthy();
    expect(areaInputsProblem([])).toBeTruthy();
    // One area tapped is what matters most (2026-11-30, the short strategy session); two to four stay refused.
    expect(parseAreaInputs({ order: ['physical'] })).toEqual({ order: ['physical'], struggle: {} });
    expect(parseAreaInputs({})).toBeNull();
    expect(parseAreaInputs('not json')).toBeNull();
  });
});

describe('the ranking of the five areas', () => {
  const inputs: AreaInputs = { order: ['physical', 'financial', 'mental', 'emotional', 'spiritual'], struggle: { physical: 2, financial: 2, mental: 2, emotional: 2, spiritual: 2 } };
  it('with nothing said, nothing logged and nothing low, keeps the founder’s order: each area holds up the next', () => {
    const ranks = areaPriority(null);
    expect(ranks.map((r) => r.area)).toEqual([...LIFE_AREA_ORDER]);
    expect(new Set(ranks.map((r) => r.points)).size).toBe(1);
    expect(ranks.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(ranksInOrder(ranks).map((r) => r.area)).toEqual([...LIFE_AREA_ORDER]);
  });
  it('is the same every time for the same inputs, and its parts add up to its points', () => {
    const a = areaPriority(inputs, { live: { mental: { score: 40, logged: 2 } } });
    const b = areaPriority(inputs, { live: { mental: { score: 40, logged: 2 } } });
    expect(a).toEqual(b);
    for (const r of a) {
      expect(r.points).toBe(r.parts.matters + r.parts.struggle + r.parts.live + r.parts.problems);
      expect(r.reasons.length).toBeGreaterThan(0);
      for (const line of r.reasons) expect(line).toMatch(/^[A-Z].*\.$/);
    }
  });
  it('what matters most leads, first to fifth', () => {
    const ranks = areaPriority({ order: ['spiritual', 'emotional', 'mental', 'financial', 'physical'], struggle: {} });
    expect(ranks.map((r) => r.area)).toEqual(['spiritual', 'emotional', 'mental', 'financial', 'physical']);
    expect(ranks[0]!.parts.matters).toBe(AREA_WEIGHTS.matters);
    expect(ranks[4]!.parts.matters).toBe(0);
  });
  it('moves when a struggle changes, while the person has not put all five in order (one tap, or none)', () => {
    // 2026-12-01: this case used the full order below and pinned the weighted ranking moving under it. The founder's answer 3 (the person's
    // order sticks) made a full order the ranking itself, so the suggestion's moves are held here with the one tap instead.
    const tap: AreaInputs = { order: ['physical'], struggle: inputs.struggle };
    const before = areaPriority(tap);
    const after = areaPriority({ ...tap, struggle: { ...tap.struggle, spiritual: 5 } });
    expect(before[0]!.area).toBe('physical');
    expect(before.find((r) => r.area === 'spiritual')!.rank).toBe(5);
    expect(after.find((r) => r.area === 'spiritual')!.rank).toBe(2);
    expect(after.find((r) => r.area === 'spiritual')!.reasons.join(' ')).toMatch(/the biggest struggle/);
    expect(after.some((r) => r.ordered)).toBe(false);
    // With nothing said about what matters, the struggles alone decide.
    expect(areaPriority({ order: [], struggle: { mental: 5, physical: 3 } }).map((r) => r.area).slice(0, 2)).toEqual(['mental', 'physical']);
  });
  it('a full order in, the same order out, whatever the struggles, the live scores and the map say (2026-12-01, the founder: the order sticks)', () => {
    const orders: AreaInputs['order'][] = [
      ['mental', 'spiritual', 'emotional', 'financial', 'physical'],
      ['spiritual', 'physical', 'financial', 'emotional', 'mental'],
      [...LIFE_AREA_ORDER].reverse(),
      [...LIFE_AREA_ORDER],
    ];
    const struggles: AreaInputs['struggle'][] = [{}, { physical: 5, spiritual: 1 }, { mental: 1, emotional: 5, financial: 5, spiritual: 4, physical: 3 }];
    const lives = [{}, { emotional: { score: 5, logged: 3 }, mental: { score: 99, logged: 2 } }, { physical: { score: 0, logged: 1 } }];
    const problems = [[], [{ relationship: 'parent_child' as const, floor: 20 }, { relationship: 'servant_leader' as const, floor: 30 }], [{ relationship: 'divine' as const, floor: 20 }, { relationship: 'self' as const, floor: 175 }]];
    for (const order of orders)
      for (const struggle of struggles)
        for (const live of lives)
          for (const p of problems) {
            const ranks = areaPriority({ order, struggle }, { live, problems: p });
            expect(ranks.map((r) => r.area)).toEqual(order);
            expect(ranks.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
            for (const r of ranks) {
              expect(r.ordered).toBe(true);
              expect(r.mattersAt).toBe(r.rank);
              // The struggle, the score and the map stay as reasons under each.
              expect(r.reasons[0]).toMatch(/on what matters most to you\.$/);
              if (r.struggle !== null) expect(r.reasons.join(' ')).toMatch(/You rated it /);
              if (r.problems.length) expect(r.reasons.join(' ')).toMatch(/On your map, /);
            }
          }
    // The founder's walk (order-bug, 2026-12-01): Mental moved first, Family and Servitude low on the map, nothing logged. The weighted
    // ranking put Emotional first and Mental second; his order now comes back exactly.
    const walked = areaPriority(
      { order: ['mental', 'spiritual', 'emotional', 'financial', 'physical'], struggle: {} },
      { problems: [{ relationship: 'parent_child', floor: 30 }, { relationship: 'servant_leader', floor: 50 }] },
    );
    expect(walked.map((r) => r.area)).toEqual(['mental', 'spiritual', 'emotional', 'financial', 'physical']);
  });
  it('keeps a full order through the monthly check’s one tap (oneAreaTapped keeps the rest behind the tapped area)', () => {
    const before: AreaInputs = { order: ['mental', 'spiritual', 'emotional', 'financial', 'physical'], struggle: { emotional: 5 } };
    const problems = [{ relationship: 'parent_child' as const, floor: 20 }];
    // The same first area tapped again: the same five, the same ranking.
    const same = oneAreaTapped('mental', before);
    expect(areaPriority(same, { problems }).map((r) => r.area)).toEqual(before.order);
    // Another one tapped: it goes first and the rest keep the person's order.
    expect(areaPriority(oneAreaTapped('financial', before), { problems }).map((r) => r.area)).toEqual(['financial', 'mental', 'spiritual', 'emotional', 'physical']);
  });
  it('an area left unrated beside rated ones counts as some struggle, never as none', () => {
    const ranks = areaPriority({ order: [], struggle: { physical: 2 } });
    const physical = ranks.find((r) => r.area === 'physical')!;
    const financial = ranks.find((r) => r.area === 'financial')!;
    expect(physical.parts.struggle).toBe(8);
    expect(financial.parts.struggle).toBe(Math.round(AREA_WEIGHTS.struggle / 2));
    expect(financial.reasons.join(' ')).toMatch(/did not rate how hard it is, so it counts as some struggle/);
    expect(ranks.at(-1)!.area).toBe('physical');
    // With none rated, every area gets the same, so the order does not change.
    expect(areaPriority({ order: [], struggle: {} }).every((r) => r.parts.struggle === 0)).toBe(true);
  });
  it('moves when a live score changes, and counts it half from one logged part', () => {
    const flat: AreaInputs = { order: [], struggle: {} };
    const low = areaPriority(flat, { live: { emotional: { score: 10, logged: 2 } } });
    expect(low[0]!.area).toBe('emotional');
    const high = areaPriority(flat, { live: { emotional: { score: 95, logged: 2 } } });
    expect(high.at(-1)!.area).toBe('emotional');
    const half = areaPriority(flat, { live: { emotional: { score: 10, logged: 1 } } }).find((r) => r.area === 'emotional')!;
    const full = low.find((r) => r.area === 'emotional')!;
    expect(half.parts.live).toBeLessThan(full.parts.live);
    expect(half.parts.live).toBeGreaterThan(AREA_WEIGHTS.live / 2);
    expect(half.reasons.join(' ')).toMatch(/From the one part you logged this week, your emotional score is 10 of 100\./);
  });
  it('moves when a problem relationship serves an area, more for a lower one, never past its share', () => {
    const flat: AreaInputs = { order: [], struggle: {} };
    const none = areaPriority(flat);
    const fam = areaPriority(flat, { problems: [{ relationship: 'parent_child', floor: 20 }] });
    expect(none[0]!.area).toBe('physical');
    expect(fam[0]!.area).toBe('emotional');
    const deep = fam.find((r) => r.area === 'emotional')!;
    const shallow = areaPriority(flat, { problems: [{ relationship: 'parent_child', floor: 175 }] }).find((r) => r.area === 'emotional')!;
    expect(deep.parts.problems).toBe(AREA_WEIGHTS.problems);
    expect(shallow.parts.problems).toBeLessThan(deep.parts.problems);
    const three = areaPriority(flat, { problems: [{ relationship: 'parent_child', floor: 20 }, { relationship: 'friendship', floor: 20 }, { relationship: 'lover_partner', floor: 20 }] }).find((r) => r.area === 'emotional')!;
    expect(three.parts.problems).toBe(AREA_WEIGHTS.problems);
    expect(three.problems).toEqual(['friendship', 'parent_child', 'lover_partner']);
    expect(deep.reasons.join(' ')).toMatch(/On your map, Family drops below Courage\./);
  });
  it('reads Life’s summary only where something was logged', () => {
    const summary = { areas: LIFE_AREA_ORDER.map((key, i) => ({ key, score: 30 + i, loggedScore: 60 + i, trend: 0, parts: [], logged: key === 'financial' ? 0 : i })) } as unknown as Pick<LifeSummary, 'areas'>;
    const live = liveSignals(summary);
    expect(Object.keys(live).sort()).toEqual(['emotional', 'mental', 'spiritual']);
    expect(live.mental).toEqual({ score: 62, logged: 2 });
    expect(liveSignals(null)).toEqual({});
  });
  it('counts only the logged parts, so logging an area well never pushes it up the ranking', () => {
    // A new account logs a mood of 4.5 all week: Life's emotional score is mean(88 for mood, 0 for the people pillars' xp) = 44, but the
    // logged part alone is 88. And 60 mindful minutes: spiritual is mean(100, 0 small acts, 0 teachers and faith) = 33, the logged part 100.
    const summary = {
      areas: LIFE_AREA_ORDER.map((key) => ({ key, score: key === 'emotional' ? 44 : key === 'spiritual' ? 33 : 50, loggedScore: key === 'emotional' ? 88 : key === 'spiritual' ? 100 : null, trend: 0, parts: [], logged: key === 'emotional' || key === 'spiritual' ? 1 : 0 })),
    } as unknown as Pick<LifeSummary, 'areas'>;
    const ranks = areaPriority(null, { live: liveSignals(summary) });
    const halfway = AREA_WEIGHTS.live / 2;
    for (const a of ['emotional', 'spiritual'] as const) expect(ranks.find((r) => r.area === a)!.parts.live).toBeLessThan(halfway);
    expect(ranks.slice(-2).map((r) => r.area).sort()).toEqual(['emotional', 'spiritual']);
    // An area whose logged parts hold no score yet (an eating check-in with too little said) says nothing either.
    const none = { areas: [{ key: 'physical', score: 50, loggedScore: null, trend: 0, parts: [], logged: 1 }] } as unknown as Pick<LifeSummary, 'areas'>;
    expect(liveSignals(none)).toEqual({});
  });
  it('keeps numbers only for history, and reads them back kindly', () => {
    const kept = storedRanks(areaPriority(inputs));
    expect(parseStoredRanks(JSON.stringify(kept))).toEqual(kept);
    expect(parseStoredRanks('[{"area":"constructor","rank":1}]')).toBeNull();
    expect(parseStoredRanks(null)).toBeNull();
  });
});

describe('the scale', () => {
  it('turns the walk into each relationship’s ticks and placements by the one rule', () => {
    const scale = { '100': ['parent_child', 'friendship'], '200': ['parent_child'], '310': ['friendship', 'self'], '500': ['self'] };
    expect(scaleProblem(scale)).toBeNull();
    const parsed = parseScale(scale)!;
    const picks = picksFromScale(parsed);
    expect(picks).toEqual({ parent_child: [100, 200], friendship: [100, 310], self: [310, 500] });
    const placed = placementsFromScale(parsed);
    expect(placed.map((p) => p.relationship)).toEqual(['friendship', 'parent_child', 'self']);
    for (const p of placed) expect(p).toEqual(placementFromPicks(p.relationship, picks[p.relationship]!));
    expect(placed.some((p) => p.relationship === 'divine')).toBe(false);
    expect(scaleFromPicks(picks)).toEqual(parsed);
  });
  it('allows a feeling with no relationship, drops repeats, and refuses what is not on the map', () => {
    expect(parseScale({ '20': [], '100': ['self', 'self'] })).toEqual({ '100': ['self'] });
    expect(scaleProblem({ '99': ['self'] })).toMatch(/feelings on the map/);
    expect(scaleProblem({ constructor: ['self'] })).toMatch(/feelings on the map/);
    expect(scaleProblem({ '100': ['boss'] })).toMatch(/seven relationships/);
    expect(scaleProblem({ '100': 'self' })).toBeTruthy();
    expect(parseScale({ '100': ['constructor'] })).toBeNull();
    expect(Object.keys(parseScale({})!)).toEqual([]);
  });
  it('starts a new walk from a saved map', () => {
    const scale = scaleFromPlacements([P('self', 350, 100), P('guru', 250, 250)]);
    expect(picksFromScale(scale)).toEqual({ self: [100, 350], guru: [250] });
    expect(Object.keys(scale).every((k) => MAP_LEVELS.some((m) => String(m.value) === k))).toBe(true);
  });
});

describe('the problem relationships', () => {
  const map = [P('servant_leader', 310, 150), P('friendship', 250, 100), P('parent_child', 310, 20), P('lover_partner', 200, 200), P('self', 350, 100), P('guru', 400, 250), P('divine', 250, 100)];
  // 2026-12-01: these three cases pinned the old order (how low first, then the area ranking leading). The founder's call: priority comes
  // from the bottom and the five areas never reorder the relationships, so they now hold the order bottom up, with the count, what weighs and
  // the area's rank kept only as reasons.
  it('lists every relationship below Courage, more than two, bottom up from Servitude', () => {
    const out = problemRelationships(map);
    expect(out.map((p) => p.relationship)).toEqual(['servant_leader', 'friendship', 'parent_child', 'self', 'divine']);
    expect(out.find((p) => p.relationship === 'parent_child')!.reason).toMatch(/^Drops to Shame under stress, below Courage\./);
  });
  it('how many low feelings, what weighs there and the rank of the area it serves are reasons, never the order', () => {
    const bottomUp = ['servant_leader', 'friendship', 'parent_child', 'self', 'divine'];
    const picks = { self: [50, 100, 350], friendship: [100, 250], divine: [100, 250] };
    const byCount = problemRelationships(map, { picks });
    expect(byCount.map((p) => p.relationship)).toEqual(bottomUp);
    expect(byCount.find((p) => p.relationship === 'self')!.lowCount).toBe(2);
    const byWeight = problemRelationships(map, { insecurities: [{ text: 'faith', weight: 8, relationship: 'divine' }] });
    expect(byWeight.map((p) => p.relationship)).toEqual(bottomUp);
    expect(byWeight.find((p) => p.relationship === 'divine')!.reason).toMatch(/weighs here \(a lot\)/);
    const ranks = areaPriority({ order: ['spiritual', 'physical', 'mental', 'emotional', 'financial'], struggle: {} });
    const byArea = problemRelationships(map, { ranks });
    expect(byArea.map((p) => p.relationship)).toEqual(bottomUp);
    expect(byArea.find((p) => p.relationship === 'divine')!.areaRank).toBe(1);
    expect(byArea.find((p) => p.relationship === 'divine')!.reason).toMatch(/holds up Spiritual, your first area/);
  });
  it('the area ranking never moves which problem relationship is suggested first', () => {
    const placements = [P('divine', 250, 20), P('servant_leader', 250, 175)];
    const unranked = problemRelationships(placements);
    expect(unranked.map((p) => p.relationship)).toEqual(['servant_leader', 'divine']);
    const ranks = areaPriority({ order: ['spiritual', 'physical', 'mental', 'emotional', 'financial'], struggle: { spiritual: 5 } }, { problems: unranked });
    expect(ranks[0]!.area).toBe('spiritual');
    const ranked = problemRelationships(placements, { ranks });
    expect(ranked.map((p) => p.relationship)).toEqual(['servant_leader', 'divine']);
    expect(suggestedPillars(ranked, ranks)[0]).toBe('servant_leader');
  });
  it('never lists a pillar set aside, nor a capped high core’s floor that sits over Courage', () => {
    expect(problemRelationships(map, { away: ['divine'] }).some((p) => p.relationship === 'divine')).toBe(false);
    expect(problemRelationships([P('guru', 540, 400)])).toEqual([]);
  });
});

describe('three examples in place of one question about last week', () => {
  it('asks about the same levels the examples file has, and the file has three for each', () => {
    expect([...EXAMPLE_LEVEL_KEYS]).toEqual([...EXAMPLE_KEYS]);
    for (const r of RELATIONSHIPS) for (const k of EXAMPLE_LEVEL_KEYS) expect(EXAMPLES[r.key][k]).toHaveLength(3);
  });
  it('asks for a placement at Inner light or higher, and for a high rating over a floor under Courage', () => {
    const need = examplesNeeded([P('self', 440, 400), P('friendship', 310, 100), P('guru', 350, 300)], { friendship: 8, guru: 9, self: 4 });
    expect(need).toEqual([
      { relationship: 'self', key: '440', why: 'high' },
      { relationship: 'friendship', key: 'courage', why: 'rating' },
    ]);
  });
  it('two of three happening often or sometimes confirm; fewer cap the placement as the evidence rule does', () => {
    const yes: ExampleMarks = ['often', 'not_really', 'sometimes'];
    const no: ExampleMarks = ['sometimes', 'not_really', 'not_really'];
    expect(examplesConfirm(yes)).toBe(true);
    expect(examplesConfirm(no)).toBe(false);
    expect(exampleEvidence(no)).toBe('');
    const [kept] = applyExamples([P('self', 500, 400)], { self: { '500': yes } });
    expect(placementFlags(kept!)).toMatchObject({ core: 500, capped: false });
    const [capped] = applyExamples([P('self', 500, 400, 'I typed a long line about it.')], { self: { '500': no } });
    expect(placementFlags(capped!)).toMatchObject({ core: 350, capped: true });
    const [untouched] = applyExamples([P('self', 500, 400, 'I typed a long line about it.')], { self: { '440': yes } });
    expect(untouched!.evidence).toBe('I typed a long line about it.');
  });
  it('settles a high rating over a low floor by the Courage examples, else by the old days question', () => {
    expect(settleWithExamples(9, 100, ['often', 'often', 'not_really'], null)).toBe(9);
    expect(settleWithExamples(9, 100, ['not_really', 'often', 'not_really'], 7)).toBe(6);
    expect(settleWithExamples(9, 100, undefined, 2)).toBe(6);
    expect(settleWithExamples(9, 100, undefined, 5)).toBe(9);
    expect(settleWithExamples(9, 250, ['not_really', 'not_really', 'not_really'], null)).toBe(9);
  });
  it('reads marks, sent or stored, and refuses what is not one', () => {
    const raw = { self: { '500': ['often', 'sometimes', 'not_really'] } };
    expect(examplesProblem(raw)).toBeNull();
    expect(parseExamples(JSON.stringify(raw))).toEqual(raw);
    expect(examplesProblem({ self: { '500': ['often', 'often'] } })).toMatch(/three/);
    expect(examplesProblem({ self: { '350': ['often', 'often', 'often'] } })).toMatch(/not on the map/);
    expect(examplesProblem({ boss: { '500': ['often', 'often', 'often'] } })).toMatch(/seven/);
    expect(examplesProblem({ self: { '500': ['always', 'often', 'often'] } })).toMatch(/often, sometimes or not really/);
  });
});

describe('the last day and the ideal day', () => {
  const day = (wake: string, sleep: string, workStart = '10:00', workEnd = '19:00'): RealDay => ({ ...DEFAULT_REAL_DAY, wake, sleep, workStart, workEnd, evening: '', gym: '' });
  it('reads an ideal day, wake-up and lights out needed', () => {
    expect(parseIdealDay({ wake: '06:30', sleep: '22:30', workStart: '09:00', workEnd: '17:00' })).toEqual({ wake: '06:30', sleep: '22:30', workStart: '09:00', workEnd: '17:00' });
    expect(parseIdealDay('{"wake":"07:00","sleep":"23:00","workStart":"nine"}')).toEqual({ wake: '07:00', sleep: '23:00', workStart: '', workEnd: '' });
    expect(parseIdealDay({ wake: '7am', sleep: '23:00' })).toBeNull();
    expect(parseIdealDay(null)).toBeNull();
  });
  it('refuses an ideal day with under 12 or over 20 hours awake: the same time twice, or 11:00 typed for 11pm', () => {
    expect(awakeMinutes('06:30', '23:00')).toBe(990);
    expect(awakeMinutes('06:30', '06:30')).toBe(0);
    for (const [wake, sleep] of [['06:30', '06:30'], ['06:30', '11:00'], ['06:30', '07:00'], ['06:00', '03:00']]) {
      expect(parseIdealDay({ wake, sleep })).toBeNull();
      expect(idealDayProblem({ wake, sleep })).toMatch(/12 to 20 hours/);
    }
    expect(idealDayProblem({ wake: '7am', sleep: '23:00' })).toMatch(/as times/);
    // A night shift is a real day: up at 2pm, lights out at 6am.
    expect(parseIdealDay({ wake: '14:00', sleep: '06:00' })).toMatchObject({ wake: '14:00', sleep: '06:00' });
    expect(parseIdealDay({ wake: '06:30', sleep: '18:30' })).not.toBeNull();
    expect(parseIdealDay({ wake: '06:30', sleep: '02:30' })).not.toBeNull();
  });
  it('no week of the ramp leaves the day under 12 or over 20 hours awake, even toward an ideal it should never have kept', () => {
    // The founder's slip: up at 7:00, lights out 0:30, work 9:30 to 18:00, an ideal of 6:30 and 11:00 (AM by mistake). Before the guard,
    // week 12 put lights out at wake-up and week 21 slept 19.5 hours.
    const real = day('07:00', '00:30', '09:30', '18:00');
    const ideals = [{ wake: '06:30', sleep: '11:00' }, { wake: '06:30', sleep: '06:30' }, { wake: '19:00', sleep: '11:00' }, { wake: '07:00', sleep: '23:00' }];
    for (const ideal of ideals) {
      for (const dayType of ['general', 'exceptional'] as const) {
        let blocks = routineFor(real, 0, [], [])[dayType];
        for (let week = 1; week <= 30; week += 1) {
          blocks = rampRoutineBlocks(blocks, dayType, ideal).blocks;
          const t = routineTimes(blocks)!;
          const awake = awakeMinutes(t.wake, t.sleep);
          expect(awake, `${ideal.wake}-${ideal.sleep} week ${week}`).toBeGreaterThanOrEqual(AWAKE_MIN_MINUTES);
          expect(awake, `${ideal.wake}-${ideal.sleep} week ${week}`).toBeLessThanOrEqual(AWAKE_MAX_MINUTES);
          expect(routineTimesProblem(blocks)).toBeNull();
        }
        // The session's own build of a later week agrees with the weekly steps.
        for (let k = 0; k < 30; k += 1) expect(rampRoutineBlocks(routineFor(real, k, [], [], ideal)[dayType], dayType, ideal).blocks).toEqual(repairRoutineBlocks(routineFor(real, k + 1, [], [], ideal)[dayType], dayType));
      }
    }
    // A sound ideal is still reached.
    let ok = routineFor(real, 0, [], []).general;
    for (let week = 0; week < 10; week += 1) ok = rampRoutineBlocks(ok, 'general', { wake: '07:00', sleep: '23:00' }).blocks;
    expect(routineTimes(ok)).toEqual({ wake: '07:00', sleep: '23:00' });
  });
  it('moves toward the ideal, either way round the clock, thirty minutes a week, never past it', () => {
    expect(rampToward('09:00', '07:00', 0)).toBe('09:00');
    expect(rampToward('09:00', '07:00', 1)).toBe('08:30');
    expect(rampToward('09:00', '07:00', 9)).toBe('07:00');
    expect(rampToward('05:00', '06:30', 1)).toBe('05:30');
    expect(rampToward('05:00', '06:30', 9)).toBe('06:30');
    expect(rampToward('00:30', '22:30', 1)).toBe('00:00');
    expect(rampToward('00:30', '22:30', 2)).toBe('23:30');
    expect(rampToward('00:30', '22:30', 9)).toBe('22:30');
    expect(rampToward('22:00', '22:00', 3)).toBe('22:00');
  });
  it('builds from the last day as it went, the same as before on the first week', () => {
    const d = day('09:00', '01:00');
    expect(routineFor(d, 0, [], [], { wake: '07:00', sleep: '23:00' })).toEqual(routineFor(d, 0, [], []));
    expect(routineTimes(routineFor(d, 2, [], [], { wake: '07:00', sleep: '23:00' }).general)).toEqual({ wake: '08:00', sleep: '00:00' });
  });
  it('the weekly ramp heads for the person’s own ideal and stops there', () => {
    const ideal = { wake: '07:30', sleep: '00:00' };
    let blocks = routineFor(day('09:00', '01:00'), 0, [], []).general;
    for (let i = 0; i < 6; i += 1) blocks = rampRoutineBlocks(blocks, 'general', ideal).blocks;
    expect(routineTimes(blocks)).toEqual({ wake: '07:30', sleep: '00:00' });
    expect(rampRoutineBlocks(blocks, 'general', ideal).wake).toBeNull();
    // Without an ideal day the targets are 6:30 and 11:30, as before.
    let plain = routineFor(day('09:00', '01:00'), 0, [], []).general;
    for (let i = 0; i < 9; i += 1) plain = rampRoutineBlocks(plain, 'general').blocks;
    expect(routineTimes(plain)).toEqual({ wake: TARGET_WAKE, sleep: TARGET_SLEEP });
    expect(rampTime('05:00', TARGET_WAKE, 3, 'earlier')).toBe('05:00');
  });
  it('one step on the saved routine is the routine the session would build a week later, toward an ideal day too', () => {
    const ideals = [{ wake: '07:00', sleep: '23:00' }, { wake: '06:00', sleep: '22:30' }, { wake: '08:00', sleep: '00:30' }];
    for (const d of [day('08:00', '01:00'), day('09:30', '02:30'), day('05:00', '21:30')]) {
      for (const ideal of ideals) {
        for (let k = 0; k < 5; k += 1) {
          const now = routineFor(d, k, [], [], ideal);
          const later = routineFor(d, k + 1, [], [], ideal);
          expect(rampRoutineBlocks(now.general, 'general', ideal).blocks).toEqual(repairRoutineBlocks(later.general, 'general'));
          expect(rampRoutineBlocks(now.exceptional, 'exceptional', ideal).blocks).toEqual(repairRoutineBlocks(later.exceptional, 'exceptional'));
        }
      }
    }
  });
});

describe('movement between checks', () => {
  const prev: PlanCheck = { at: '2026-10-29T10:00:00.000Z', placements: [P('parent_child', 250, 100), P('self', 310, 250), P('guru', 350, 200)], ranks: [{ area: 'physical', rank: 1, points: 50, struggle: 4, score: 40 }, { area: 'financial', rank: 2, points: 40, struggle: 3, score: null }] };
  it('says each move in level names, and which relationships rose to Courage', () => {
    const latest: PlanCheck = { at: '2026-11-28T10:00:00.000Z', placements: [P('parent_child', 250, 200), P('self', 350, 250), P('lover_partner', 310, 310)], ranks: [{ area: 'physical', rank: 2, points: 40, struggle: 2, score: 60 }, { area: 'financial', rank: 1, points: 45, struggle: 3, score: null }] };
    const m = movementBetween(prev, latest);
    const texts = m.events.map((e) => e.text);
    expect(texts).toContain('Family: Fear to Courage');
    expect(texts).toContain('Yourself, most days: Willingness to Acceptance');
    expect(texts).toContain('Love: placed at Willingness');
    expect(texts).toContain('Teachers: not placed this time');
    expect(texts).toContain('Physical: first to second of your areas');
    expect(texts).toContain('Physical: a big struggle to a little hard');
    expect(m.cleared).toEqual(['parent_child']);
    expect(m.events.find((e) => e.kind === 'floor')).toMatchObject({ relationship: 'parent_child', from: 100, to: 200, better: true, crossedCourage: true });
    expect(m.events.find((e) => e.kind === 'struggle')!.better).toBe(true);
    expect(m.events.find((e) => e.kind === 'rank')!.better).toBeNull();
  });
  it('nothing moved gives no events', () => {
    expect(movementBetween(prev, { ...prev, at: '2026-11-28T10:00:00.000Z' }).events).toEqual([]);
  });
  it('setting a pillar aside is never progress, and bringing it back is never a drop', () => {
    const fear: PlanCheck = { at: '2026-10-29T10:00:00.000Z', placements: [P('lover_partner', 250, 100)] };
    const aside: PlanCheck = { at: '2026-11-28T10:00:00.000Z', placements: [awayPlacement('lover_partner')], away: ['lover_partner'] };
    const set = movementBetween(fear, aside);
    expect(set.cleared).toEqual([]);
    expect(set.events).toEqual([expect.objectContaining({ kind: 'unplaced', relationship: 'lover_partner', better: null, text: 'Love: set aside' })]);
    const back = movementBetween(aside, { ...fear, at: '2026-12-28T10:00:00.000Z' });
    expect(back.events).toEqual([expect.objectContaining({ kind: 'placed', relationship: 'lover_partner', better: null, text: 'Love: placed at Fear to Neutrality' })]);
    expect(movementBetween(aside, { ...aside, at: '2026-12-28T10:00:00.000Z' }).events).toEqual([]);
    // The history marks its Neutrality as the rule's, not a level.
    const levels = lifePlanProgress([{ ...aside, id: 'b', kind: 'monthly' }, { ...fear, id: 'a', kind: 'onboard' }]).checks[0]!.levels;
    expect(levels).toEqual([{ relationship: 'lover_partner', core: 250, floor: 250, capped: false, away: true }]);
  });
});

describe('what the plan answers', () => {
  it('ranks, lists the problems, suggests pillars and apps, and says when the next check is due', () => {
    const latest = { id: 'b', kind: 'monthly', at: '2026-11-28T10:00:00.000Z', placements: [P('parent_child', 250, 200), P('friendship', 250, 50), P('divine', 250, 100)], ranks: null };
    const first = { id: 'a', kind: 'onboard', at: '2026-10-29T10:00:00.000Z', placements: [P('parent_child', 250, 100), P('friendship', 250, 50)], ranks: null };
    const view = lifePlanView({ checks: [latest, first], areas: { checkId: 'a', at: first.at, inputs: { order: ['financial', 'physical', 'mental', 'emotional', 'spiritual'], struggle: { financial: 5 } } }, summary: null, checkCount: 2, dayOf: inIndia });
    expect(view.areas[0]!.area).toBe('financial');
    expect(view.problems.map((p) => p.relationship)).toEqual(['friendship', 'divine']);
    expect(view.suggested.pillars.slice(0, 3)).toEqual(['friendship', 'divine', 'servant_leader']);
    expect(view.suggested.apps[0]).toBe('finance');
    expect(view.movement!.cleared).toEqual(['parent_child']);
    expect(view.lastCheck).toBe('2026-11-28');
    expect(view.nextCheck).toBe(nextCheckOn('2026-11-28'));
    expect(view.nextCheck).toBe('2026-12-28');
  });
  it('dates the last check on the person’s own day, never the UTC day, and takes the contract’s monthly review when there is one', () => {
    // 01:00 in India on 30 November is 19:30 UTC on the 29th.
    const late = { id: 'c', kind: 'monthly', at: '2026-11-29T19:30:00.000Z', placements: [P('self', 250, 250)], ranks: null };
    const view = lifePlanView({ checks: [late], areas: null, summary: null, checkCount: 1, dayOf: inIndia });
    expect(view.lastCheck).toBe('2026-11-30');
    expect(view.nextCheck).toBe('2026-12-30');
    expect(lifePlanView({ checks: [late], areas: null, summary: null, checkCount: 1, dayOf: inIndia, monthly: '2026-12-21' }).nextCheck).toBe('2026-12-21');
    expect(lifePlanView({ checks: [], areas: null, summary: null, checkCount: 0, dayOf: inIndia }).nextCheck).toBeNull();
  });
  it('reads the newest check’s own answer about what weighs, an empty list included', () => {
    const onboard = { id: 'a', kind: 'onboard', at: '2026-10-29T10:00:00.000Z', placements: [P('parent_child', 250, 100), P('friendship', 250, 100)], ranks: null, insecurities: [{ text: 'home', weight: 10, relationship: 'parent_child' as const }] };
    const monthly = { ...onboard, id: 'b', kind: 'monthly', at: '2026-11-28T10:00:00.000Z', insecurities: [] };
    const view = lifePlanView({ checks: [monthly, onboard], areas: null, summary: null, fallback: { insecurities: onboard.insecurities }, checkCount: 2, dayOf: inIndia });
    expect(view.problems.find((p) => p.relationship === 'parent_child')!.weight).toBe(0);
    expect(view.problems.map((p) => p.reason).join(' ')).not.toMatch(/weighs here/);
    // With no check yet, the fallback is all there is.
    expect(lifePlanView({ checks: [onboard], areas: null, summary: null, checkCount: 1, dayOf: inIndia }).problems.find((p) => p.relationship === 'parent_child')!.reason).toMatch(/weighs here/);
  });
  it('suggests no pillar set aside, and every app in rank order', () => {
    const ranks = areaPriority(null);
    expect(suggestedPillars([], ranks, ['divine'])).not.toContain('divine');
    expect(suggestedApps(ranks)).toEqual(LIFE_AREA_ORDER.map((a) => AREA_HOME[a].app));
  });
  it('the history holds each check’s levels after the evidence rule and what moved since the one before', () => {
    const checks = Array.from({ length: PROGRESS_CHECKS + 1 }, (_, i) => ({ id: `c${i}`, kind: i === PROGRESS_CHECKS ? 'onboard' : 'monthly', at: `2026-${String(12 - Math.floor(i / 2)).padStart(2, '0')}-0${(i % 2) + 1}T00:00:00.000Z`, placements: [P('self', 400, i % 2 ? 100 : 200)] }));
    const out = lifePlanProgress(checks);
    expect(out.checks).toHaveLength(PROGRESS_CHECKS);
    expect(out.more).toBe(true);
    expect(out.checks[0]!.levels[0]).toEqual({ relationship: 'self', core: 350, floor: 200, capped: true, away: false });
    expect(out.checks[0]!.moved.map((e) => e.text)).toEqual(['Yourself: Fear to Courage']);
    expect(lifePlanProgress(checks.slice(-1)).checks[0]!.moved).toEqual([]);
  });
});

describe('the leaf stays apart', () => {
  it('nothing in the barrel imports it, so its chunk never cycles with shared', () => {
    const barrel = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    const files = [...barrel.matchAll(/from '\.\/([a-zA-Z]+)\.ts'/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) expect(readFileSync(new URL(`./${f}.ts`, import.meta.url), 'utf8')).not.toMatch(/from '\.\/lifePlan(\.ts)?'/);
  });
});
