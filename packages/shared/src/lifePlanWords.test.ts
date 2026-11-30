import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { briefFor, LIFE_AREA_ORDER, planWeek, sortTasks, type BriefFacts, type PlanTask, type Placement, type RelationshipKey } from './index';
import { checkIsDue, lifePlanProgress, lifePlanView, nextCheckFrom, placementsFromScale, type AreaInputs, type PlanCheck } from './lifePlan';
import { dataTableByKey } from './dataTables';
import { EXAMPLES } from './levelExamples';
import { LIFE_PLAN_AI_TABLE, LIFE_PLAN_AI_TABLES, lifePlanForAi, reviewPlanFor } from './lifePlanWords';

// The life plan's step 6 (2026-11-30): the one plan read across the app, by the person and by data: AI chat's words, Home's brief, Plan my
// week, Daily's By context and a review's own part. These are its rules.

const day = (at: string) => at.slice(0, 10);
const P = (relationship: RelationshipKey, floor: number, core: number, evidence = ''): Placement => ({ relationship, floor, core, evidence });
// Kept ranks with points that tell them apart, as areaPriority's are; a full tie (equal points, no struggle, no score) says no rank.
const r = (area: (typeof LIFE_AREA_ORDER)[number], rank: number) => ({ area, rank, points: 60 - 10 * rank, struggle: null, score: null });

// Family and Friends below Courage (Family at Fear), Yourself steady, ranked by what matters most and a struggle.
const scale = { 100: ['parent_child' as const], 150: ['friendship' as const], 250: ['parent_child' as const, 'friendship' as const], 310: ['self' as const] };
const inputs: AreaInputs = { order: ['emotional', 'financial', 'physical', 'mental', 'spiritual'], struggle: { emotional: 5 } };
const onboard = { id: 'a1', kind: 'onboard', at: '2026-10-01T05:00:00Z', placements: placementsFromScale(scale), scale, ranks: [r('emotional', 1), r('financial', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)] };
const monthly = { id: 'a2', kind: 'monthly', at: '2026-11-02T05:00:00Z', placements: [P('parent_child', 200, 250), P('friendship', 150, 250), P('self', 310, 310)], ranks: [r('financial', 1), r('emotional', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)] };
const one = lifePlanView({ checks: [onboard], areas: { checkId: 'a1', at: onboard.at, inputs }, summary: null, checkCount: 1, dayOf: day });
const two = lifePlanView({ checks: [monthly, onboard], areas: { checkId: 'a1', at: onboard.at, inputs }, summary: null, checkCount: 2, dayOf: day });

describe('AI chat’s words for the life plan', () => {
  it('has the five areas in the founder’s order with their ranks and lead reasons', () => {
    const w = lifePlanForAi(one, ['parent_child'], '2026-10-05')!;
    expect(w.areas).toHaveLength(5);
    expect(w.areas.map((l) => l.split(':')[0])).toEqual(['Physical', 'Financial', 'Mental', 'Emotional', 'Spiritual']);
    expect(w.areas[3]).toMatch(/^Emotional: first of five to work on\. You rated it the biggest struggle\.$/);
    expect(w.focus).toBe('Their focus: Family.');
    expect(w.about).toMatch(/One check so far\./);
  });
  it('names every relationship that needs work with where it is and its next step up', () => {
    const w = lifePlanForAi(one, [], '2026-10-05')!;
    expect(w.needsWork[0]).toMatch(/^Family: Fear under stress, Neutrality most days\. Next step up: Desire\. For them it sounds like: “[^”]+”$/);
    expect(w.needsWork.some((l) => l.startsWith('Friends:'))).toBe(true);
    expect(w.needsWork.some((l) => l.startsWith('Yourself:'))).toBe(false);
    expect(w.focus).toBe('No focus picked yet.');
    expect(w.moves).toEqual(['Moves show after the next check.']);
  });
  it('says the latest moves with the check’s day, and the next check', () => {
    const w = lifePlanForAi(two, ['parent_child', 'friendship'], '2026-11-03')!;
    expect(w.moves).toContain('2026-11-02: Family, under stress: Fear to Courage (above courage).');
    // A rank's move is never said: the ranks a check kept lean on Life's scores (the review of steps 5 and 6).
    expect(w.moves.some((m) => /of your areas/.test(m))).toBe(false);
    expect(w.nextCheck).toBe('The next monthly check is on 2026-12-02.');
    expect(w.focus).toBe('Their focus: Family and Friends.');
    expect(lifePlanForAi(two, [], '2026-12-02')!.nextCheck).toMatch(/^The monthly check is due now\./);
  });
  it('never hands over the walk’s ticks, an example line, a mark or a score on its own', () => {
    const withExamples = lifePlanView({
      checks: [{ ...onboard, examples: { parent_child: { courage: ['often', 'not_really', 'sometimes'] as const } } }],
      areas: { checkId: 'a1', at: onboard.at, inputs },
      summary: { areas: [{ key: 'emotional', score: 40, loggedScore: 40, logged: 2 } as never] },
      checkCount: 1,
      dayOf: day,
    });
    const said = JSON.stringify(lifePlanForAi(withExamples, ['parent_child'], '2026-10-05'));
    const lines = Object.values(EXAMPLES).flatMap((byKey) => Object.values(byKey).flat());
    expect(lines.some((l) => said.includes(l))).toBe(false);
    expect(said).not.toMatch(/"100"|"150"|"310"|often|sometimes|not.really/i);
    expect(said).not.toMatch(/\bscale\b|\bexamples\b|idealDay|ways/);
  });
  it('is null with no check, and says a full tie plainly', () => {
    expect(lifePlanForAi({ ...one, checks: 0 }, [], '2026-10-05')).toBeNull();
    const tie = lifePlanView({ checks: [{ ...onboard, placements: [P('self', 310, 310)], scale: { 310: ['self'] } }], areas: null, summary: null, checkCount: 1, dayOf: day });
    expect(lifePlanForAi(tie, [], '2026-10-05')!.areas).toEqual(['The five areas tie today: nothing the person said, logged or placed ranks one above another yet.']);
    expect(lifePlanForAi(tie, [], '2026-10-05')!.needsWork).toEqual(['None: every relationship on the map is at Courage or above.']);
  });
  it('never hands over a number made from what was logged, the journal’s tagged feelings among them (the review of steps 5 and 6)', () => {
    // Only the emotional area has a logged part (a journal feeling), and nothing else tells the areas apart.
    const logged = lifePlanView({ checks: [{ ...onboard, placements: [P('self', 310, 310)], scale: { 310: ['self'] } }], areas: null, summary: { areas: [{ key: 'emotional', score: 25, loggedScore: 25, logged: 1 } as never] }, checkCount: 1, dayOf: day });
    expect(logged.areas[0]!.lead).toMatch(/score is 25 of 100/);
    const words = lifePlanForAi(logged, [], '2026-10-05')!;
    for (const line of words.areas) expect(line).not.toMatch(/of 100|logged/);
    expect(JSON.stringify(words)).not.toMatch(/\b25\b/);
  });
  it('is opened by the Life map and Life map answers tables’ Show to AI chat switches together, and both switches say so', () => {
    expect(LIFE_PLAN_AI_TABLE).toBe('lifeMapAnswers');
    expect([...LIFE_PLAN_AI_TABLES].sort()).toEqual(['lifeMap', 'lifeMapAnswers']);
    for (const key of LIFE_PLAN_AI_TABLES) {
      expect(dataTableByKey[key]?.aiAlso).toMatch(/life plan/);
      expect(dataTableByKey[key]?.aiAlso).toMatch(/keeps nothing/);
    }
  });
  it('is a subpath export read by the API only, never through the barrel', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { exports: Record<string, string> };
    expect(pkg.exports['./lifePlanWords']).toBe('./src/lifePlanWords.ts');
    expect(readFileSync(new URL('./index.ts', import.meta.url), 'utf8')).not.toMatch(/lifePlanWords/);
  });
});

describe('the monthly check, due', () => {
  it('reads the contract’s review day first, else a month after the last check', () => {
    expect(nextCheckFrom('2026-12-01', '2026-11-01')).toBe('2026-12-01');
    expect(nextCheckFrom(null, '2026-11-01')).toBe('2026-12-01');
    expect(nextCheckFrom('nope', null)).toBeNull();
  });
  it('is due once its due day has come, and never with no check', () => {
    expect(checkIsDue({ checks: 1, dueOn: '2026-12-01' }, '2026-11-30')).toBe(false);
    expect(checkIsDue({ checks: 1, dueOn: '2026-12-01' }, '2026-12-01')).toBe(true);
    // A contract's review that went by without a check stays due: dueOn is the stored day, never stepped on.
    expect(checkIsDue({ checks: 1, dueOn: '2026-12-01' }, '2026-12-05')).toBe(true);
    expect(checkIsDue({ checks: 0, dueOn: '2026-12-01' }, '2027-01-01')).toBe(false);
    expect(checkIsDue({ checks: 1, dueOn: null }, '2027-01-01')).toBe(false);
  });
  it('follows the contract’s day, never thirty days since the last check, when the plan was signed again (the review of steps 5 and 6)', () => {
    // Last check on 1 Nov; on 26 Nov the plan was signed again with no new check, so the review is stored for 26 Dec.
    const signed = lifePlanView({ checks: [{ id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [] }], areas: null, summary: null, checkCount: 1, dayOf: day, monthly: '2026-12-26', dueMonthly: '2026-12-26' });
    expect(checkIsDue(signed, '2026-12-01')).toBe(false);
    expect(checkIsDue(signed, '2026-12-26')).toBe(true);
    expect(lifePlanForAi(signed, [], '2026-12-01')!.nextCheck).toBe('The next monthly check is on 2026-12-26.');
    // No contract: a month after the last check's day.
    const none = lifePlanView({ checks: [{ id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [] }], areas: null, summary: null, checkCount: 1, dayOf: day });
    expect(none.dueOn).toBe('2026-12-01');
    expect(checkIsDue(none, '2026-12-01')).toBe(true);
    // A missed review says since when, and how: the monthly check, never the whole session.
    const missed = lifePlanView({ checks: [{ id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [] }], areas: null, summary: null, checkCount: 1, dayOf: day, monthly: '2026-12-31', dueMonthly: '2026-12-01' });
    expect(lifePlanForAi(missed, [], '2026-12-02')!.nextCheck).toBe('The monthly check is due now, since 2026-12-01. They do it with Do your monthly check on the life map, under Pillars.');
  });
});

describe('Home’s brief and the life plan', () => {
  const base: BriefFacts = {
    hour: 9, checkedIn: true, streak: 0, bestStreak: 0, level: 1, xpToNext: 10, tasksDue: 0, tasksOverdue: 0, doneWeek: 0, doneWeekBefore: 0, smallActDone: true, notToDoSlipped: 0,
    routineWeek: null, contractDays: null, sleepAvg: null, sleepAvgBefore: null, moodAvg: null, moodAvgBefore: null, stressAvg: null, nextEvent: null, coachNotes: 0, coachAsks: 0, reviewDue: false, apps: [],
  };
  it('adds the monthly check once it is due, linking to the check', () => {
    const b = briefFor({ ...base, lifePlan: { checkDue: true } });
    expect(b.actions[0]).toEqual({ key: 'plan-check', tone: 'neutral', text: 'Your monthly check is due. Walk your map again to see what moved.', to: '/session?check=monthly' });
    expect(briefFor({ ...base, lifePlan: { checkDue: false } }).actions.some((a) => a.key === 'plan-check')).toBe(false);
  });
  it('adds the first area’s next step only when it is given, which the server does only where Start here cannot show', () => {
    const b = briefFor({ ...base, lifePlan: { checkDue: false, next: { text: 'Start with Emotional. Next for Family: Call Mum', to: '/today?task=t1' } } });
    expect(b.actions.find((a) => a.key === 'plan-next')).toEqual({ key: 'plan-next', tone: 'neutral', text: 'Start with Emotional. Next for Family: Call Mum', to: '/today?task=t1' });
    expect(briefFor(base).actions.some((a) => a.key.startsWith('plan-'))).toBe(false);
  });
});

describe('the focus pillars come first', () => {
  const T = (id: string, relationship: RelationshipKey, priority: PlanTask['priority'] = null, extra: Partial<PlanTask> = {}): PlanTask => ({ id, title: id, relationship, estimateMin: 30, priority, doDate: null, dueDate: null, ...extra });
  it('in Plan my week, after priority and before a task made from a pillar, and the sheet says so', () => {
    const tasks = [T('pillar', 'self', null, { fromPillar: true }), T('focus', 'parent_child'), T('p1', 'servant_leader', 1), T('plain', 'divine')];
    const plan = planWeek('2026-11-30', tasks, 240, undefined, ['parent_child']);
    const order = plan.suggestions.map((s) => s.id);
    expect(order.indexOf('p1')).toBeLessThan(order.indexOf('focus'));
    expect(order.indexOf('focus')).toBeLessThan(order.indexOf('pillar'));
    expect(order.indexOf('pillar')).toBeLessThan(order.indexOf('plain'));
    expect(plan.suggestions.find((s) => s.id === 'focus')!.reason).toBe('In your focus');
    expect(plan.focusLine).toBe('Tasks in your focus come first after priority: Family.');
    const without = planWeek('2026-11-30', tasks, 240);
    expect(without.focusLine).toBeUndefined();
    expect(without.suggestions.find((s) => s.id === 'focus')!.reason).toBe('It had no day yet');
  });
  it('in Daily’s By context, right after the lead pillar and its second, never above a higher priority', () => {
    const N = (id: string, relationship: RelationshipKey, priority: 0 | 1 | 2 | 3 | null = 2) => ({ id, relationship, priority, doDate: '2026-11-30', dueDate: null, dueTime: null });
    const list = [N('rest', 'divine'), N('focus', 'parent_child'), N('second', 'friendship'), N('lead', 'self'), N('top', 'divine', 0)];
    const ctx = { lead: 'self' as const, second: 'friendship' as const, focus: ['parent_child' as const] };
    expect(sortTasks(list, 'context', ctx).map((t) => t.id)).toEqual(['top', 'lead', 'second', 'focus', 'rest']);
    // Without a focus nothing changes; Priority and Day ignore it.
    expect(sortTasks(list, 'context', { lead: 'self', second: 'friendship' }).map((t) => t.id)).toEqual(['top', 'lead', 'second', 'rest', 'focus']);
    expect(sortTasks(list, 'priority', ctx).map((t) => t.id)).toEqual(sortTasks(list, 'priority', { lead: 'self' }).map((t) => t.id));
  });
});

describe('a review’s part of the life plan', () => {
  const check = (id: string, at: string, placements: Placement[], ranks: PlanCheck['ranks']): PlanCheck & { id: string; kind: string } => ({ id, kind: id === 'c1' ? 'onboard' : 'monthly', at, placements, ranks, away: [] });
  const c1 = check('c1', '2026-10-01T10:00:00Z', [P('parent_child', 100, 250)], [r('financial', 1), r('emotional', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)]);
  const c2 = check('c2', '2026-11-03T10:00:00Z', [P('parent_child', 200, 250)], [r('emotional', 1), r('financial', 2), r('physical', 3), r('mental', 4), r('spiritual', 5)]);
  const progress = lifePlanProgress([c2, c1]);
  it('gives each area’s rank at the start and the end, and the moves the checks inside it found', () => {
    const part = reviewPlanFor(progress, { start: '2026-11-01', end: '2026-11-30' }, day)!;
    expect(part.checks).toBe(1);
    expect(part.areas.map((a) => a.area)).toEqual([...LIFE_AREA_ORDER]);
    expect(part.areas.find((a) => a.area === 'emotional')).toEqual({ area: 'emotional', start: 2, end: 1, text: 'Emotional: second at the start, first at the end.' });
    expect(part.areas.find((a) => a.area === 'physical')!.text).toBe('Physical: third at the start and at the end.');
    expect(part.moves).toContainEqual({ day: '2026-11-03', text: 'Family, under stress: Fear to Courage', tag: 'Above Courage', tone: 'good' });
  });
  it('says the first check’s ranks when the period began before any, and nothing before the first check', () => {
    const october = reviewPlanFor(progress, { start: '2026-10-01', end: '2026-10-31' }, day)!;
    expect(october.checks).toBe(1);
    expect(october.areas[1]).toEqual({ area: 'financial', start: null, end: 1, text: 'Financial: first after your check.' });
    expect(october.moves).toEqual([]);
    expect(reviewPlanFor(progress, { start: '2026-09-01', end: '2026-09-30' }, day)).toBeNull();
  });
  it('a period with no check inside keeps the ranks of the one before at both ends', () => {
    const december = reviewPlanFor(progress, { start: '2026-12-01', end: '2026-12-31' }, day)!;
    expect(december.checks).toBe(0);
    expect(december.moves).toEqual([]);
    expect(december.areas.find((a) => a.area === 'emotional')!.text).toBe('Emotional: first at the start and at the end.');
  });
  it('a period still running names its end as the last check, and a check inside it as checks when there are several (the review of steps 5 and 6)', () => {
    const now = reviewPlanFor(progress, { start: '2026-11-01', end: '2026-11-30' }, day, { current: true })!;
    expect(now.areas.find((a) => a.area === 'emotional')!.text).toBe('Emotional: second at the start, first at your last check.');
    expect(now.areas.find((a) => a.area === 'physical')!.text).toBe('Physical: third at the start and at your last check.');
    const both = reviewPlanFor(lifePlanProgress([c2, c1]), { start: '2026-10-01', end: '2026-12-31' }, day)!;
    expect(both.checks).toBe(2);
    expect(both.areas[0]!.text).toBe('Physical: third after your checks.');
  });
  it('a year of monthly checks keeps its start ranks and counts every check, read up to the period’s end (the review of steps 5 and 6)', () => {
    // A check every 30 days from 10 Dec 2025: Emotional leads until June, Physical after. Twelve fall in 2026, one before and one after.
    const year: (PlanCheck & { id: string; kind: string })[] = [];
    for (let i = 0; i < 14; i += 1) {
      const at = new Date(Date.parse('2025-12-10T06:00:00Z') + i * 30 * 86_400_000).toISOString();
      const lead = i < 6 ? 'emotional' : 'physical';
      const order = [lead, ...LIFE_AREA_ORDER.filter((a) => a !== lead)];
      year.unshift(check(`y${i}`, at, [P('self', i < 6 ? 150 : 200, 250)], order.map((a, k) => r(a, k + 1))));
    }
    const inYear = year.filter((c) => c.at.startsWith('2026')).length;
    expect(inYear).toBe(12);
    // Read as the review reads it: every check before the midnight after 31 Dec, never the life map's twelve newest.
    const upToEnd = year.filter((c) => c.at < '2027-01-01T00:00:00Z');
    const part = reviewPlanFor(lifePlanProgress(upToEnd, upToEnd.length), { start: '2026-01-01', end: '2026-12-31' }, day)!;
    expect(part.checks).toBe(12);
    expect(part.areas.find((a) => a.area === 'emotional')!.text).toBe('Emotional: first at the start, fourth at the end.');
    expect(part.areas.find((a) => a.area === 'physical')!.text).toBe('Physical: second at the start, first at the end.');
    // The twelve newest, as the life map holds them, would have lost the check before 1 January.
    expect(reviewPlanFor(lifePlanProgress(year), { start: '2026-01-01', end: '2026-12-31' }, day)!.areas[0]!.text).toMatch(/after your checks\.$/);
  });
  it('a check whose ranks all tie says no rank, never the usual order as a priority (the review of steps 5 and 6)', () => {
    const tied = (id: string, at: string) => check(id, at, [P('self', 310, 310)], LIFE_AREA_ORDER.map((a, k) => ({ area: a, rank: k + 1, points: 40, struggle: null, score: null })));
    const part = reviewPlanFor(lifePlanProgress([tied('t2', '2026-11-03T10:00:00Z'), tied('t1', '2026-10-01T10:00:00Z')]), { start: '2026-11-01', end: '2026-11-30' }, day)!;
    expect(part.checks).toBe(1);
    expect(part.areas).toEqual([]);
    // A told end beside a tied start says only where the area ended.
    const mixed = reviewPlanFor(lifePlanProgress([c2, tied('t1', '2026-10-01T10:00:00Z')]), { start: '2026-11-01', end: '2026-11-30' }, day)!;
    expect(mixed.areas.find((a) => a.area === 'emotional')!.text).toBe('Emotional: first after your check.');
  });
});
