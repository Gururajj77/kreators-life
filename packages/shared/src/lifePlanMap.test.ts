import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { awayPlacement, type Placement } from './index';
import { checkIsDue, lifePlanProgress, lifePlanView, movementBetween, placementsFromScale, type LifePlanProgress, type PlanCheck } from './lifePlan';
import {
  areaFilledLine,
  areasFilled,
  areasHint,
  charted,
  daysHint,
  exampleSetLine,
  exampleSets,
  exampleSetTitle,
  examplesHint,
  firstCheckLine,
  floorNow,
  focusHint,
  latestMoveFor,
  levelSeries,
  moveTag,
  movesOf,
  moveWords,
  nextStepWords,
  nowLine,
  ordinal,
  pillarMoveWords,
  pillarWays,
  rankedAreas,
  rankLine,
  rankSeries,
  restLines,
  seriesLevels,
  seriesWords,
  spanWords,
  stepsUp,
  walkHint,
  walkRows,
  wayHint,
  wayTaskLink,
  type WayLayerRow,
  type WayTaskRow,
} from './lifePlanMap';

// The life plan's step 3 (2026-11-29): the life map shows what was filled, where each relationship is now with its next step up and the way
// there, and what moved between checks. These are its rules.

const P = (relationship: Placement['relationship'], floor: number, core: number, evidence = ''): Placement => ({ relationship, floor, core, evidence });
const day = (at: string) => at.slice(0, 10);

describe('what was filled', () => {
  it('numbers each area by what matters most, always in the one order of the five', () => {
    const rows = areasFilled({ order: ['financial', 'physical', 'mental', 'emotional', 'spiritual'], struggle: { financial: 5, emotional: 4 } });
    expect(rows.map((r) => r.area)).toEqual(['physical', 'financial', 'mental', 'emotional', 'spiritual']);
    expect(rows.map((r) => r.at)).toEqual([2, 1, 3, 4, 5]);
    expect(areaFilledLine(rows[1]!)).toBe('1st on what matters. The biggest struggle.');
    expect(areaFilledLine(rows[0]!)).toBe('2nd on what matters. Not rated.');
    expect(areasHint({ order: ['financial', 'physical', 'mental', 'emotional', 'spiritual'], struggle: { financial: 5, emotional: 4 } })).toBe('Financial first, Financial hardest');
    expect(areasHint({ order: [], struggle: { mental: 4 } })).toBe('Mental hardest');
    expect(areasHint({ order: [], struggle: { mental: 1 } })).toBe('Nothing is a struggle');
    expect(areasHint(null)).toBe('Not given');
    expect(areaFilledLine(areasFilled(null)[0]!)).toBe('Not put in order. Not rated.');
  });
  it('says the order numbers the way a person reads them', () => {
    expect([1, 2, 3, 4, 5, 11, 12, 13, 21, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '5th', '11th', '12th', '13th', '21st', '22nd']);
  });
  it('lists the walk by relationship: the feelings ticked by band, top down, set aside and not on the map', () => {
    const scale = { 100: ['parent_child' as const], 200: ['parent_child' as const, 'friendship' as const], 250: ['parent_child' as const], 440: ['self' as const] };
    const placements = [P('parent_child', 100, 200), P('friendship', 200, 200), P('self', 440, 440), P('divine', 250, 250)];
    const rows = walkRows(scale, ['divine'], placements);
    expect(rows.map((r) => r.relationship)).toEqual(['servant_leader', 'friendship', 'parent_child', 'lover_partner', 'self', 'guru', 'divine']);
    const family = rows.find((r) => r.relationship === 'parent_child')!;
    expect(family.state).toBe('placed');
    expect(family.bands).toEqual([
      { band: 'empowerment', levels: [250, 200] },
      { band: 'victim', levels: [100] },
    ]);
    expect(family.needsWork).toBe(true);
    // A high placement with no evidence is read after the evidence rule, as the map shows it.
    expect(rows.find((r) => r.relationship === 'self')).toMatchObject({ state: 'placed', core: 350, floor: 350 });
    expect(rows.find((r) => r.relationship === 'divine')?.state).toBe('away');
    expect(rows.find((r) => r.relationship === 'guru')?.state).toBe('unplaced');
    expect(walkHint(rows)).toBe('1 below Courage, 1 set aside, 3 not on the map');
    expect(spanWords(100, 200)).toBe('Fear to Courage');
    expect(spanWords(200, 200)).toBe('Courage');
  });
  it('shows a map placed one by one (before the walk) as where each was placed', () => {
    const placements = [P('self', 310, 250), P('lover_partner', 350, 100), P('friendship', 310, 250), P('parent_child', 310, 310), P('servant_leader', 250, 200), P('guru', 350, 350), P('divine', 250, 250)];
    const rows = walkRows(null, [], placements);
    expect(rows.every((r) => r.state === 'placed' && r.bands.length === 0)).toBe(true);
    expect(walkHint(rows)).toBe('1 below Courage');
  });
  it('a pillar brought back from set aside is placed at Neutrality in the walk, as the plan and Where you are now read it', () => {
    // PUT /session/away keeps its Neutrality placement when it comes back ("It stays at Neutrality until you place it again"), with no tick.
    const scale = { 200: ['friendship' as const], 250: ['friendship' as const] };
    const placements = [...placementsFromScale(scale), awayPlacement('lover_partner')];
    const love = walkRows(scale, [], placements).find((r) => r.relationship === 'lover_partner')!;
    expect(love).toMatchObject({ state: 'placed', floor: 250, core: 250, bands: [], needsWork: false });
    expect(stepsUp({ problems: [] }, placements, []).steady).toContain('lover_partner');
    // Still set aside: the walk says so, and a relationship with no placement at all is not on the map.
    expect(walkRows(scale, ['lover_partner'], placements).find((r) => r.relationship === 'lover_partner')?.state).toBe('away');
    expect(walkRows(scale, [], placements).find((r) => r.relationship === 'guru')?.state).toBe('unplaced');
  });
  it('shows each set of examples as it was marked, and what it decided', () => {
    const sets = exampleSets({ guru: { 500: ['not_really', 'sometimes', 'not_really'] }, self: { 440: ['often', 'sometimes', 'not_really'] } });
    expect(sets.map((s) => [s.relationship, s.key, s.confirmed])).toEqual([
      ['self', '440', true],
      ['guru', '500', false],
    ]);
    expect(exampleSetTitle(sets[0]!)).toBe('Yourself at Inner wisdom');
    expect(exampleSetLine(sets[0]!)).toBe('2 of 3 happen, so it stays at Inner wisdom.');
    // One that happens takes "happens" (2026-11-29, the review of step 3).
    expect(exampleSetLine(sets[1]!)).toBe('1 of 3 happens, so it is held at Acceptance for now.');
    expect(exampleSetLine({ relationship: 'self', key: '440', marks: ['not_really', 'not_really', 'not_really'], confirmed: false })).toBe('0 of 3 happen, so it is held at Acceptance for now.');
    expect(exampleSetTitle({ relationship: 'friendship', key: 'courage' })).toBe('Friends, when it takes courage');
    expect(examplesHint(sets)).toBe('2 sets, 1 confirmed');
    expect(examplesHint([])).toBe('None asked');
  });
  it('sums up what gets in the way, the two days and the focus in a few words', () => {
    expect(wayHint([{ text: 'Being judged', relationship: 'self', drives: 'yes' }, { text: 'Being alone', relationship: 'friendship', drives: 'no' }], [{ text: 'money talk', weight: 8, relationship: 'servant_leader' }])).toBe('2 fears, 1 that weighs');
    expect(wayHint([], [])).toBe('Nothing named');
    expect(daysHint({ wake: '08:00', sleep: '00:30' }, { wake: '07:00', sleep: '00:00' })).toBe('Up 1 hr earlier, lights out 30 min earlier');
    expect(daysHint({ wake: '08:00', sleep: '00:30' }, { wake: '08:00', sleep: '00:30' })).toBe('Times stay as they are');
    expect(daysHint({ wake: '08:00', sleep: '00:30' }, null)).toBe('No ideal day given');
    expect(focusHint(['parent_child', 'friendship'])).toBe('Family and Friends');
    expect(focusHint([])).toBe('None picked yet');
  });
});

describe('where each relationship is now, and the next step up', () => {
  const view = { problems: [{ relationship: 'servant_leader' as const, floor: 150, lowCount: 1, weight: 0, areaRank: 1, areas: ['financial' as const], reason: 'Drops to Anger under stress, below Courage.' }, { relationship: 'parent_child' as const, floor: 100, lowCount: 1, weight: 0, areaRank: 2, areas: ['emotional' as const], reason: '' }] };
  const placements = [P('servant_leader', 150, 310), P('parent_child', 100, 200), P('friendship', 200, 250), P('lover_partner', 250, 250)];
  it('keeps the plan’s order, names where each is and one feeling up from its floor', () => {
    const s = stepsUp(view, placements, ['lover_partner']);
    expect(s.needs.map((n) => [n.relationship, n.floor, n.core, n.next?.name])).toEqual([
      ['servant_leader', 150, 310, 'Pride'],
      ['parent_child', 100, 200, 'Desire'],
    ]);
    expect(nowLine(s.needs[0]!)).toBe('Now: Anger under stress, Willingness most days.');
    expect(nowLine({ floor: 100, core: 100 })).toBe('Now: Fear, under stress and most days.');
    expect(s.steady).toEqual(['friendship']);
    expect(s.away).toEqual(['lover_partner']);
    expect(s.unplaced).toEqual(['self', 'guru', 'divine']);
    expect(restLines(s)).toEqual(['At Courage or above, even under stress: Friends.', 'Not on your map this time: Yourself, Teachers and Faith.', 'Set aside for now: Love.']);
  });
  it('says plainly when nothing needs work', () => {
    const s = stepsUp({ problems: [] }, [P('friendship', 200, 250), P('self', 250, 310)], []);
    expect(s.needs).toEqual([]);
    expect(restLines(s)[0]).toBe('Everything on your map stays at Courage or above, even under stress: Friends and Yourself.');
  });
  it('reads one map: the plan carries the newest check’s placements and set-aside list, and the parts read from them agree', () => {
    // The onboard map has Family at Fear to Neutrality and Love set aside; a monthly check moves Family's floor to Courage and asks no away.
    const scale1 = { 100: ['parent_child' as const], 150: ['friendship' as const], 250: ['parent_child' as const, 'friendship' as const] };
    const scale2 = { 150: ['friendship' as const], 200: ['parent_child' as const], 250: ['parent_child' as const, 'friendship' as const] };
    const onboard = { id: 'a1', kind: 'onboard', at: '2026-11-01T05:00:00Z', placements: [...placementsFromScale(scale1), awayPlacement('lover_partner')], scale: scale1, away: ['lover_partner' as const] };
    const monthly = { id: 'a2', kind: 'monthly', at: '2026-11-30T05:00:00Z', placements: placementsFromScale(scale2), scale: scale2, away: [] };
    const view = lifePlanView({ checks: [monthly, onboard], areas: null, summary: null, checkCount: 2, dayOf: day });
    expect(view.inputs.placements.find((p) => p.relationship === 'parent_child')).toMatchObject({ floor: 200, core: 250 });
    expect(view.inputs.away).toEqual([]);
    const s = stepsUp(view, view.inputs.placements, view.inputs.away);
    expect(s.needs.map((n) => n.relationship)).toEqual(view.problems.map((p) => p.relationship));
    expect(s.needs.map((n) => n.relationship)).toEqual(['friendship']);
    expect(s.steady).toContain('parent_child');
    // Love: neither placed nor set aside on the newest check, so not on the map, as the plan reads it.
    expect(s.unplaced).toContain('lover_partner');
    const walk = walkRows(view.inputs.scale, view.inputs.away, view.inputs.placements);
    const family = walk.find((r) => r.relationship === 'parent_child')!;
    expect([family.floor, family.core, family.needsWork]).toEqual([200, 250, false]);
    expect(walkHint(walk)).toBe('1 below Courage, 5 not on the map');
    // With only the onboard check, the same parts read it.
    const first = lifePlanView({ checks: [onboard], areas: null, summary: null, checkCount: 1, dayOf: day });
    expect(first.inputs.away).toEqual(['lover_partner']);
    expect(stepsUp(first, first.inputs.placements, first.inputs.away).needs.map((n) => n.relationship)).toEqual(first.problems.map((p) => p.relationship));
  });
});

describe('the way up each pillar, from its own pyramid', () => {
  const L = (id: string, kind: string, relationship: string, parent: string | null, sort = 0, created = '2026-11-01T00:00:00Z'): WayLayerRow => ({ id, kind, relationship, title: `${kind} ${id}`, parent_id: parent, sort_order: sort, created_at: created });
  const T = (id: string, parent: string, sort = 0, hidden: string | null = null, doDate: string | null = '2026-11-29'): WayTaskRow => ({ id, title: `task ${id}`, parent_id: parent, do_date: doDate, due_date: null, hidden_until: hidden, sort_order: sort, created_at: '2026-11-01T00:00:00Z' });
  it('takes the first value goal, its project and that project’s first open task', () => {
    const layers = [L('vg1', 'value_goal', 'parent_child', 'pr1'), L('o1', 'outcome', 'parent_child', 'vg1'), L('p1', 'project', 'parent_child', 'o1')];
    const ways = pillarWays(layers, [T('t2', 'p1', 1), T('t1', 'p1', 0)], '2026-11-29');
    expect(ways).toEqual([{ relationship: 'parent_child', valueGoal: { id: 'vg1', title: 'value_goal vg1' }, project: { id: 'p1', title: 'project p1' }, task: { id: 't1', title: 'task t1', doDate: '2026-11-29', dueDate: null } }]);
  });
  it('a value goal with an open task wins, a task hidden today never leads, and a pillar with no layers is left out', () => {
    const layers = [
      L('vg1', 'value_goal', 'self', null, 0),
      L('o1', 'outcome', 'self', 'vg1'),
      L('p1', 'project', 'self', 'o1'),
      L('vg2', 'value_goal', 'self', null, 1),
      L('o2', 'outcome', 'self', 'vg2'),
      L('p2', 'project', 'self', 'o2'),
    ];
    const tasks = [T('h', 'p1', 0, '9999-12-31'), T('t', 'p2', 0)];
    const ways = pillarWays(layers, tasks, '2026-11-29');
    expect(ways).toHaveLength(1);
    expect(ways[0]).toMatchObject({ valueGoal: { id: 'vg2' }, project: { id: 'p2' }, task: { id: 't' } });
    // Hidden until yesterday: back today, so it leads again.
    expect(pillarWays(layers, [T('h', 'p1', 0, '2026-11-28'), T('t', 'p2', 0)], '2026-11-29')[0]).toMatchObject({ valueGoal: { id: 'vg1' }, task: { id: 'h' } });
  });
  it('with no open task, the project still shows and the task is null', () => {
    const ways = pillarWays([L('vg', 'value_goal', 'guru', null), L('o', 'outcome', 'guru', 'vg'), L('p', 'project', 'guru', 'o')], [], '2026-11-29');
    expect(ways[0]).toMatchObject({ project: { id: 'p' }, task: null });
    // A project by hand, with no value goal over it, is still the way.
    expect(pillarWays([L('p', 'project', 'divine', null)], [T('t', 'p')], '2026-11-29')[0]).toMatchObject({ valueGoal: null, project: { id: 'p' }, task: { id: 't' } });
  });
  it('a first task with a day opens on Daily; one with no day opens its pillar page, since no tab of Daily shows it', () => {
    const layers = [L('p', 'project', 'parent_child', null)];
    const undated = pillarWays(layers, [T('u', 'p', 0, null, null)], '2026-11-29')[0]!.task!;
    expect(undated).toEqual({ id: 'u', title: 'task u', doDate: null, dueDate: null });
    expect(wayTaskLink('parent_child', undated)).toEqual({ to: '/realm/parent_child#do-heading', lead: 'First task: ' });
    const dated = pillarWays(layers, [T('d', 'p')], '2026-11-29')[0]!.task!;
    expect(wayTaskLink('parent_child', dated)).toEqual({ to: '/today?task=d', lead: 'First task, on Daily: ' });
    // A due day alone is a day too: Daily finds it on the tab that day puts it on.
    expect(wayTaskLink('parent_child', { id: 'x', doDate: null, dueDate: '2026-12-01' }).to).toBe('/today?task=x');
  });
});

describe('movement, accounted for and shown', () => {
  const check = (id: string, at: string, placements: Placement[], ranks: PlanCheck['ranks'] = null, away: PlanCheck['away'] = []): PlanCheck & { id: string; kind: string } => ({ id, kind: id === 'c1' ? 'onboard' : 'monthly', at, placements, ranks, away });
  const r = (area: 'physical' | 'financial' | 'mental' | 'emotional' | 'spiritual', rank: number) => ({ area, rank, points: 0, struggle: null, score: null });
  const c1 = check('c1', '2026-10-01T10:00:00Z', [P('parent_child', 100, 250), P('friendship', 200, 250)], [r('financial', 1), r('emotional', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)]);
  const c2 = check('c2', '2026-11-01T10:00:00Z', [P('parent_child', 200, 250), P('friendship', 150, 250)], [r('emotional', 1), r('financial', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)]);
  const c3 = check('c3', '2026-11-29T10:00:00Z', [P('parent_child', 200, 310), P('friendship', 150, 250), P('divine', 250, 250)], [r('emotional', 1), r('financial', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)], ['divine']);
  const progress: LifePlanProgress = lifePlanProgress([c3, c2, c1]);
  it('lists every move, newest check first, each with its check’s date', () => {
    const moves = movesOf(progress);
    expect(moves.map((m) => [day(m.at), m.event.text])).toEqual([
      ['2026-11-29', 'Family, most days: Neutrality to Willingness'],
      ['2026-11-29', 'Faith: set aside'],
      ['2026-11-01', 'Friends: Courage to Anger'],
      ['2026-11-01', 'Family: Fear to Courage'],
      ['2026-11-01', 'Financial: first to second of your areas'],
      ['2026-11-01', 'Emotional: second to first of your areas'],
    ]);
  });
  it('marks a move up good and says a move down plainly, never red', () => {
    const up = movementBetween(c1, c2).events.find((e) => e.relationship === 'parent_child')!;
    const down = movementBetween(c1, c2).events.find((e) => e.relationship === 'friendship')!;
    expect(moveTag(up)).toEqual({ tone: 'good', word: 'Above Courage' });
    expect(moveTag(down)).toEqual({ tone: 'neutral', word: 'Down' });
    expect(moveTag({ kind: 'core', relationship: 'self', from: 250, to: 310, better: true, text: '' })).toEqual({ tone: 'good', word: 'Up' });
    expect(moveTag({ kind: 'rank', area: 'physical', from: 2, to: 1, better: null, text: '' }).tone).toBe('info');
    expect(moveTag({ kind: 'unplaced', relationship: 'divine', from: 250, to: null, better: null, text: 'Faith: set aside' }).word).toBe('Set aside');
    for (const e of movesOf(progress)) expect(['good', 'neutral', 'info']).toContain(moveTag(e.event).tone);
  });
  it('says which side a move is on: under stress for a floor, most days for a core', () => {
    const words = movesOf(progress).map((m) => moveWords(m.event));
    expect(words).toContain('Family, under stress: Fear to Courage');
    expect(words).toContain('Friends, under stress: Courage to Anger');
    expect(words).toContain('Family, most days: Neutrality to Willingness');
    expect(words).toContain('Faith: set aside');
    // The engine's own text is left as it is.
    expect(movesOf(progress).some((m) => m.event.text === 'Family: Fear to Courage')).toBe(true);
  });
  it('a pillar page’s next step up reads the newest check, the one its last move reads, of any kind', () => {
    // The onboard placement says Fear; the newest (monthly) check moved Family's floor to Courage.
    const onboardFamily = P('parent_child', 100, 250);
    expect(floorNow(progress, onboardFamily)).toBe(200);
    expect(nextStepWords(floorNow(progress, onboardFamily))).toBe('Next step up: Neutrality.');
    expect(pillarMoveWords(latestMoveFor(progress, 'parent_child'), 3, day)).toMatch(/^Last move/);
    // The history not loaded yet, or the newest check did not place it: the placement's own floor, after the evidence rule.
    expect(floorNow(null, onboardFamily)).toBe(100);
    expect(floorNow(progress, P('guru', 150, 250))).toBe(150);
    expect(floorNow(null, P('self', 440, 440))).toBe(350);
    // Set aside on the newest check: its rule Neutrality is never its floor.
    expect(floorNow(progress, P('divine', 100, 250))).toBe(100);
  });
  it('gives each relationship its floor and core at each check, oldest first, with a gap where it was set aside', () => {
    expect(levelSeries(progress, 'parent_child').map((p) => [p.floor, p.core])).toEqual([
      [100, 250],
      [200, 250],
      [200, 310],
    ]);
    expect(levelSeries(progress, 'divine')).toEqual([
      { at: c1.at, floor: null, core: null, away: false },
      { at: c2.at, floor: null, core: null, away: false },
      { at: c3.at, floor: null, core: null, away: true },
    ]);
    expect(charted(progress)).toEqual(['friendship', 'parent_child']);
    expect(seriesLevels(levelSeries(progress, 'friendship'))).toEqual([150, 200, 250]);
    expect(seriesWords('parent_child', levelSeries(progress, 'parent_child'), day)).toBe('Family over 3 checks. Under stress: Fear on 2026-10-01, then Courage on 2026-11-01, then Courage on 2026-11-29. Most days: Neutrality on 2026-10-01, then Neutrality on 2026-11-01, then Willingness on 2026-11-29.');
  });
  it('gives each area its rank at each check, and says where it is now', () => {
    expect(rankSeries(progress, 'emotional')).toEqual([2, 1, 1]);
    // The ranks kept with each check, never "now": the live rank beside them moves as what is logged changes (2026-11-29, the review).
    expect(rankLine(rankSeries(progress, 'emotional'))).toBe('First at your last check, as before.');
    expect(rankLine([1, 2])).toBe('Second at your last check, first before.');
    expect(rankLine([3])).toBe('Third at your last check.');
    expect(rankLine([4, 2]).toLowerCase()).not.toContain('now');
    expect(rankLine([null])).toBe('');
  });
  it('lists only the areas some check kept a rank for, so checks from before ranks were kept draw no empty fold', () => {
    expect(rankedAreas(progress).map((x) => x.area)).toEqual(['physical', 'financial', 'mental', 'emotional', 'spiritual']);
    expect(rankedAreas(progress).find((x) => x.area === 'emotional')?.ranks).toEqual([2, 1, 1]);
    // Two checks made before migration 0196: no ranks on either.
    const old = lifePlanProgress([check('o2', '2026-10-20T10:00:00Z', [P('friendship', 200, 250)]), check('c1', '2026-10-01T10:00:00Z', [P('friendship', 150, 250)])]);
    expect(rankedAreas(old)).toEqual([]);
  });
  it('with one check, says when movement will show', () => {
    expect(firstCheckLine('2026-12-29', (d) => d, false)).toBe('Movement shows after your next check, due on 2026-12-29.');
    expect(firstCheckLine(null, (d) => d, false)).toBe('Movement shows after your next check.');
    // Due by the one rule (checkIsDue): the line never names a day gone by (the review).
    expect(firstCheckLine('2026-10-31', (d) => d, true)).toBe('Your next check is due now. Do your monthly check to see what moved.');
    expect(firstCheckLine('2026-11-30', (d) => d, true)).toBe('Your next check is due now. Do your monthly check to see what moved.');
  });
  it('says the check is due the day after a missed review, as Home’s brief does, never a month away (the review of steps 5 and 6)', () => {
    // One check on 1 Nov, a contract signed that day, so its review is stored for 1 Dec; on 2 Dec nobody has checked.
    const one = [{ id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [] }];
    const view = lifePlanView({ checks: one, areas: null, summary: null, checkCount: 1, dayOf: (at) => at.slice(0, 10), monthly: '2026-12-31', dueMonthly: '2026-12-01' });
    expect(view.nextCheck).toBe('2026-12-31');
    expect(view.dueOn).toBe('2026-12-01');
    expect(checkIsDue(view, '2026-12-02')).toBe(true);
    expect(firstCheckLine(view.nextCheck, (d) => d, checkIsDue(view, '2026-12-02'))).toBe('Your next check is due now. Do your monthly check to see what moved.');
    expect(firstCheckLine(view.nextCheck, (d) => d, checkIsDue(view, '2026-11-30'))).toBe('Movement shows after your next check, due on 2026-12-31.');
  });
  it('gives a pillar page its newest move and its next step up, in plain words', () => {
    expect(latestMoveFor(progress, 'parent_child')?.event.kind).toBe('core');
    expect(pillarMoveWords(latestMoveFor(progress, 'parent_child'), 3, day)).toBe('Last move, 2026-11-29: up from Neutrality to Willingness most days.');
    expect(pillarMoveWords(latestMoveFor(progress, 'friendship'), 3, day)).toBe('Last move, 2026-11-01: down from Courage to Anger under stress.');
    expect(pillarMoveWords(latestMoveFor(progress, 'divine'), 3, day)).toBe('Last move, 2026-11-29: set aside.');
    expect(pillarMoveWords(null, 1, day)).toBe('Moves show after your next check.');
    expect(pillarMoveWords(null, 2, day)).toBe('No move yet between your checks.');
    expect(nextStepWords(150)).toBe('Next step up: Pride.');
    expect(nextStepWords(540)).toBe('You are at the top of the map.');
  });
  it('never blames: a move down is a fact, with no word of fault', () => {
    const words = [...movesOf(progress).map((m) => moveTag(m.event).word), pillarMoveWords(latestMoveFor(progress, 'friendship'), 3, day)].join(' ');
    expect(words).not.toMatch(/\b(fail|failed|bad|worse|wrong|slipped|lost|blame)\b/i);
  });
});

describe('its chunk', () => {
  it('nothing in the barrel imports it, so its chunk never cycles with shared', () => {
    const barrel = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    const files = [...barrel.matchAll(/from '\.\/([a-zA-Z]+)\.ts'/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(readFileSync(new URL(`./${f}.ts`, import.meta.url), 'utf8')).not.toMatch(/from '\.\/lifePlanMap(\.ts)?'/);
  });
});
