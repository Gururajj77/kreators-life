import { describe, expect, it } from 'vitest';
import { COURAGE, IDENTITIES, LIFE_AREA_ORDER, MAP_LEVELS, RELATIONSHIPS, SETUP_BLOCKERS, SETUP_GOALS, type Placement } from './index';
import {
  areaInputsProblem,
  areaPriority,
  areaSuggestions,
  BLOCKER_AREAS,
  FOCUS_WHEN_NONE,
  GOAL_AREAS,
  IDENTITY_AREAS,
  levelAbove,
  problemRelationships,
  suggestedAreaInputs,
  suggestedFocus,
  suggestedPillars,
  workOrder,
} from './lifePlan';

// The strategy session's new order (2026-11-29): the setup chat's answers offered as suggestions for the areas card, the focus with any
// number of pillars, the next level up for a relationship that needs work, and the order to work through.

const place = (relationship: Placement['relationship'], core: number, floor: number): Placement => ({ relationship, core, floor, evidence: '' });

describe('the setup chat’s answers, as suggestions for the five areas', () => {
  it('suggests nothing when the setup said nothing, so the card starts empty', () => {
    const s = areaSuggestions(null);
    expect(s.any).toBe(false);
    expect(s.order).toEqual([]);
    expect(s.areas.map((a) => a.area)).toEqual([...LIFE_AREA_ORDER]);
    expect(suggestedAreaInputs(s)).toBeNull();
    expect(areaSuggestions({ goals: ['grow', 'life', 'plan', 'find_coach'], blockers: ['time', 'start'], identities: ['gamer', 'creator'] }).any).toBe(false);
  });

  it('names only real setup answers: every key in the maps is in the setup lists, and each maps to real areas', () => {
    const goals = new Set(SETUP_GOALS.map((g) => g.key));
    const blockers = new Set(SETUP_BLOCKERS.map((b) => b.key));
    const tags = new Set(IDENTITIES.map((i) => i.key));
    for (const k of Object.keys(GOAL_AREAS)) expect(goals.has(k)).toBe(true);
    for (const k of Object.keys(BLOCKER_AREAS)) expect(blockers.has(k)).toBe(true);
    for (const k of Object.keys(IDENTITY_AREAS)) expect(tags.has(k)).toBe(true);
    for (const list of [...Object.values(GOAL_AREAS), ...Object.values(BLOCKER_AREAS), ...Object.values(IDENTITY_AREAS)]) {
      expect(list.length).toBeGreaterThan(0);
      for (const a of list) expect(LIFE_AREA_ORDER).toContain(a);
    }
  });

  it('a goal counts twice and a tag once for what matters most, a tie keeps the founder’s order', () => {
    const s = areaSuggestions({ goals: ['money'], identities: ['student', 'runner'] });
    expect(s.order).toEqual(['financial', 'physical', 'mental', 'emotional', 'spiritual']);
    expect(areaInputsProblem({ order: s.order })).toBeNull();
    const tie = areaSuggestions({ identities: ['spiritual', 'runner'] });
    expect(tie.order.slice(0, 2)).toEqual(['physical', 'spiritual']);
  });

  it('says each reason in the setup’s own words, never invented', () => {
    const s = areaSuggestions({ goals: ['money'], blockers: ['cash'], identities: ['parent'] });
    const fin = s.areas.find((a) => a.area === 'financial')!;
    expect(fin.matters).toEqual(['In setup you said you want to sort out your money.']);
    expect(fin.struggleWhy).toEqual(['In setup you said money is tight.']);
    expect(s.areas.find((a) => a.area === 'emotional')!.matters).toEqual(['In setup you said you look after family.']);
    for (const a of s.areas) for (const line of [...a.matters, ...a.struggleWhy]) expect(line).toMatch(/^In setup you said [a-z].*\.$/);
  });

  it('one thing in the way suggests some struggle, two a big struggle, and the rest stay unrated', () => {
    const s = areaSuggestions({ blockers: ['sleep', 'energy', 'stress'] });
    expect(s.areas.find((a) => a.area === 'physical')!.struggle).toBe(4);
    expect(s.areas.find((a) => a.area === 'mental')!.struggle).toBe(3);
    expect(s.areas.find((a) => a.area === 'spiritual')!.struggle).toBeNull();
    const inputs = suggestedAreaInputs(s)!;
    expect(inputs).toEqual({ order: [], struggle: { physical: 4, mental: 3 } });
    expect(areaInputsProblem(inputs)).toBeNull();
  });

  it('ignores repeats, unknown answers and words like constructor', () => {
    const s = areaSuggestions({ goals: ['money', 'money', 'constructor', '__proto__'], blockers: ['toString', 'cash', 'cash'], identities: ['hasOwnProperty'] });
    expect(s.areas.find((a) => a.area === 'financial')!.matters).toHaveLength(1);
    expect(s.areas.find((a) => a.area === 'financial')!.struggle).toBe(3);
    expect(s.order[0]).toBe('financial');
  });
});

describe('the focus, any number of pillars', () => {
  const placements = [place('self', 310, 250), place('friendship', 100, 50), place('parent_child', 200, 100), place('servant_leader', 175, 150), place('lover_partner', 310, 310)];
  const problems = problemRelationships(placements);
  const areas = areaPriority(null, { problems });

  it('starts with every relationship that needs work, more than two', () => {
    const view = { problems, suggested: { pillars: suggestedPillars(problems, areas), apps: [] } };
    expect(suggestedFocus(view)).toEqual(problems.map((p) => p.relationship));
    expect(suggestedFocus(view)).toHaveLength(3);
  });

  it('with nothing below Courage, suggests the plan’s own first pillars', () => {
    const calm = [place('self', 310, 250), place('friendship', 310, 310)];
    const none = problemRelationships(calm);
    expect(none).toEqual([]);
    const view = { problems: none, suggested: { pillars: suggestedPillars(none, areaPriority(null, {})), apps: [] } };
    expect(suggestedFocus(view)).toEqual(view.suggested.pillars.slice(0, FOCUS_WHEN_NONE));
    expect(suggestedFocus(view)).toHaveLength(FOCUS_WHEN_NONE);
    // Only relationships on the map: one the walk never ticked is never suggested as a focus.
    const onMap = suggestedFocus(view, ['friendship']);
    expect(onMap).toEqual(['friendship']);
  });

  it('the next level up is one feeling higher on the map, and every feeling below Courage has one', () => {
    expect(levelAbove(100)?.name).toBe('Desire');
    expect(levelAbove(175)?.value).toBe(COURAGE);
    expect(levelAbove(540)).toBeNull();
    for (const l of MAP_LEVELS.filter((x) => x.value < COURAGE)) expect(levelAbove(l.value)!.value).toBeGreaterThan(l.value);
  });

  it('the order to work through puts what needs work first, each with why, then the rest by the area it holds up', () => {
    const order = workOrder({ problems, areas, suggested: { pillars: suggestedPillars(problems, areas), apps: [] } });
    expect(order.slice(0, 3).every((s) => s.needsWork)).toBe(true);
    expect(order.slice(0, 3).map((s) => s.relationship)).toEqual(problems.map((p) => p.relationship));
    expect(order[0]!.why).toBe(problems[0]!.reason);
    const rest = order.slice(3);
    expect(rest.length).toBeGreaterThan(0);
    for (const s of rest) expect(s.why).toMatch(/^At Courage or above\. It holds up (Physical|Financial|Mental|Emotional|Spiritual), your (first|second|third|fourth|fifth) area\.$/);
    expect(new Set(order.map((s) => s.relationship)).size).toBe(order.length);
    expect(order.length).toBeLessThanOrEqual(RELATIONSHIPS.length);
  });

  it('a relationship the walk never ticked says it is not on the map, never that it is at Courage', () => {
    const view = { problems, areas, suggested: { pillars: suggestedPillars(problems, areas), apps: [] } };
    const order = workOrder(view, placements.map((p) => p.relationship));
    const faith = order.find((s) => s.relationship === 'divine')!;
    expect(faith.needsWork).toBe(false);
    expect(faith.why).toMatch(/^Not on your map this time\. It holds up Spiritual, your (first|second|third|fourth|fifth) area\.$/);
    expect(order.find((s) => s.relationship === 'self')!.why).toMatch(/^At Courage or above\./);
  });
});
