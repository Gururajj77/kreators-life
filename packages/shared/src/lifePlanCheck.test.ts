import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { awayPlacement, mapNow, zonedToUtc, type Placement } from './index';
import {
  BAND_HALF_DAYS,
  CHECK_NOTE,
  CHECK_NOTE_MINUTES,
  checkDueOn,
  checkReminderStep,
  checkRemindAt,
  lifePlanView,
  monthlyOnOrAfter,
  movementBetween,
  moveUpNotes,
  HOLD_CHECKS,
  HOLD_GAP_DAYS,
  movingOn,
  RECHECK_DAYS,
  type PlanCheck,
} from './lifePlan';
import { startHere } from './lifePlanAreas';
import { firstCheckLine, rankMovesLine } from './lifePlanMap';

// The life plan's step 5 (2026-11-30): the monthly check, when it is due and the one note on that day, moving on to the next pillar once a
// focus pillar holds at Courage, and one inbox note for each move up. These are its rules.

const P = (relationship: Placement['relationship'], floor: number, core: number, evidence = ''): Placement => ({ relationship, floor, core, evidence });
const day = (at: string) => at.slice(0, 10);
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('when the monthly check is due', () => {
  it('steps the contract’s monthly review on by whole thirties, as GET /session does', () => {
    expect(monthlyOnOrAfter('2026-12-01', '2026-11-30')).toBe('2026-12-01');
    expect(monthlyOnOrAfter('2026-11-30', '2026-11-30')).toBe('2026-11-30');
    expect(monthlyOnOrAfter('2026-11-29', '2026-11-30')).toBe('2026-12-29');
    expect(monthlyOnOrAfter('2026-10-01', '2026-11-30')).toBe('2026-11-30');
    expect(monthlyOnOrAfter('2026-10-01', '2026-12-01')).toBe('2026-12-30');
    expect(monthlyOnOrAfter('not a day', '2026-11-30')).toBe('not a day');
  });
  it('is the contract’s monthly review, else thirty days after the last check’s own day, else none', () => {
    expect(checkDueOn({ lastCheckDay: '2026-11-01', nextMonthly: '2026-11-20', today: '2026-11-30' })).toBe('2026-12-20');
    expect(checkDueOn({ lastCheckDay: '2026-11-01', nextMonthly: null, today: '2026-11-30' })).toBe('2026-12-01');
    expect(checkDueOn({ lastCheckDay: '2026-10-01', nextMonthly: null, today: '2026-11-30' })).toBe('2026-10-31');
    expect(checkDueOn({ lastCheckDay: null, nextMonthly: null, today: '2026-11-30' })).toBeNull();
    // The plan view names the same day the reminder reads, with a contract and without.
    const onboard: PlanCheck = { id: 'a', kind: 'onboard', at: '2026-11-01T06:00:00.000Z', placements: [P('self', 250, 310)] };
    const view = lifePlanView({ checks: [onboard], areas: null, summary: null, checkCount: 1, dayOf: day });
    expect(view.nextCheck).toBe(checkDueOn({ lastCheckDay: '2026-11-01', nextMonthly: null, today: '2026-11-10' }));
    const withDeal = lifePlanView({ checks: [onboard], areas: null, summary: null, checkCount: 1, dayOf: day, monthly: monthlyOnOrAfter('2026-11-20', '2026-11-30') });
    expect(withDeal.nextCheck).toBe(checkDueOn({ lastCheckDay: '2026-11-01', nextMonthly: '2026-11-20', today: '2026-11-30' }));
  });
});

describe('the one note on the day', () => {
  const zone = 'Asia/Kolkata';
  const nine = zonedToUtc('2026-11-30', CHECK_NOTE_MINUTES, zone);
  const at = (minutesAfterNine: number) => new Date(nine.getTime() + minutesAfterNine * 60_000);
  it('waits for nine on the due day, in the person’s zone', () => {
    expect(checkRemindAt('2026-11-30', zone)).toBe(nine.toISOString());
    expect(nine.toISOString()).toBe('2026-11-30T03:30:00.000Z');
    expect(checkReminderStep({ due: '2026-12-15', today: '2026-11-30', now: at(30), zone, windowMin: 60, contract: true })).toEqual({ send: null, remindAt: checkRemindAt('2026-12-15', zone) });
    expect(checkReminderStep({ due: '2026-11-30', today: '2026-11-30', now: at(-120), zone, windowMin: 60, contract: true })).toEqual({ send: null, remindAt: nine.toISOString() });
  });
  it('sends once within the hour after nine, then waits for the next monthly review, or nothing more with no contract', () => {
    expect(checkReminderStep({ due: '2026-11-30', today: '2026-11-30', now: at(10), zone, windowMin: 60, contract: true })).toEqual({ send: '2026-11-30', remindAt: checkRemindAt('2026-12-30', zone) });
    expect(checkReminderStep({ due: '2026-11-30', today: '2026-11-30', now: at(10), zone, windowMin: 60, contract: false })).toEqual({ send: '2026-11-30', remindAt: null });
    expect(RECHECK_DAYS).toBe(30);
  });
  it('is never sent late: past the window, or a day gone by, moves on with no note', () => {
    expect(checkReminderStep({ due: '2026-11-30', today: '2026-11-30', now: at(90), zone, windowMin: 60, contract: true })).toEqual({ send: null, remindAt: checkRemindAt('2026-12-30', zone) });
    // While the ticks were behind, the window reaches back further, and the note still goes.
    expect(checkReminderStep({ due: '2026-11-30', today: '2026-11-30', now: at(90), zone, windowMin: 120, contract: true }).send).toBe('2026-11-30');
    expect(checkReminderStep({ due: '2026-11-20', today: '2026-11-30', now: at(10), zone, windowMin: 60, contract: false })).toEqual({ send: null, remindAt: null });
    expect(checkReminderStep({ due: null, today: '2026-11-30', now: at(10), zone, windowMin: 60, contract: false })).toEqual({ send: null, remindAt: null });
  });
  it('never waits on the same instant twice', () => {
    // A due day still to come whose nine has passed (the clock and the zone disagree) waits an hour, never the instant it read.
    const odd = checkReminderStep({ due: '2026-12-01', today: '2026-11-30', now: new Date('2026-12-02T00:00:00.000Z'), zone: 'UTC', windowMin: 60, contract: true });
    expect(odd.send).toBeNull();
    expect(Date.parse(odd.remindAt!)).toBeGreaterThan(Date.parse('2026-12-02T00:00:00.000Z'));
  });
  it('the note names nothing private and opens the monthly check', () => {
    expect(CHECK_NOTE.link).toBe('/session?check=monthly');
    expect(`${CHECK_NOTE.title} ${CHECK_NOTE.body}`).not.toMatch(/Fear|Courage|Family|score/);
  });
});

describe('a move up is noted once, a move down never', () => {
  const onboard: PlanCheck = { id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [P('parent_child', 100, 250), P('friendship', 250, 310), P('self', 200, 310), P('guru', 150, 250)] };
  it('one note a relationship that rose, its title the floor’s move', () => {
    const later: PlanCheck = { id: 'b', at: '2026-12-01T06:00:00.000Z', placements: [P('parent_child', 200, 250), P('friendship', 150, 310), P('self', 200, 350), P('guru', 175, 200)] };
    const notes = moveUpNotes(movementBetween(onboard, later));
    expect(notes.map((n) => n.relationship)).toEqual(['parent_child', 'self']);
    expect(notes[0]!.title).toBe('Family rose from Fear to Courage');
    expect(notes[0]!.body).toBe('Under stress it now holds at Courage, no longer below Courage. See how you have moved on your life map.');
    // A core that rose alone is named by the core.
    expect(notes[1]!.title).toBe('Yourself rose from Willingness to Acceptance');
    expect(notes[1]!.body).toBe('Most days it sits at Acceptance now. See how you have moved on your life map.');
  });
  it('never for a move down, a mix of up and down, a pillar set aside or one placed for the first time', () => {
    const later: PlanCheck = { id: 'b', at: '2026-12-01T06:00:00.000Z', placements: [P('parent_child', 50, 250), P('friendship', 250, 310), awayPlacement('guru'), P('divine', 200, 250)], away: ['guru'] };
    expect(moveUpNotes(movementBetween(onboard, later))).toEqual([]);
    const mixed: PlanCheck = { id: 'c', at: '2026-12-01T06:00:00.000Z', placements: [P('parent_child', 150, 200)] };
    expect(moveUpNotes(movementBetween(onboard, mixed))).toEqual([]);
    expect(moveUpNotes(null)).toEqual([]);
  });
});

describe('moving on after a check', () => {
  const onboard: PlanCheck = { id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [P('parent_child', 100, 250), P('friendship', 150, 310), P('servant_leader', 175, 250)] };
  // Family came up to Courage on the second check, and held there on the third (2026-11-30, the founder's yes: two checks in a row).
  const second: PlanCheck = { id: 'b', at: '2026-12-01T06:00:00.000Z', placements: [P('parent_child', 200, 250), P('friendship', 150, 310), P('servant_leader', 175, 250)] };
  const third: PlanCheck = { id: 'c', at: '2026-12-31T06:00:00.000Z', placements: [P('parent_child', 200, 310), P('friendship', 150, 310), P('servant_leader', 175, 250)] };
  it('waits for two checks in a row at Courage: the first time it only reached Courage, and stays in the focus', () => {
    expect(HOLD_CHECKS).toBe(2);
    const view = lifePlanView({ checks: [second, onboard], areas: null, summary: null, checkCount: 2, dayOf: day });
    expect(movingOn(view, ['parent_child'])).toEqual({ holding: [], reached: ['parent_child'], next: null });
  });
  it('offers the next relationship that needs work once a focus pillar held at Courage on the last two checks', () => {
    const view = lifePlanView({ checks: [third, second, onboard], areas: null, summary: null, checkCount: 3, dayOf: day });
    const on = movingOn(view, ['parent_child']);
    expect(on.holding).toEqual(['parent_child']);
    expect(on.reached).toEqual([]);
    expect(on.next?.relationship).toBe(view.problems[0]!.relationship);
    expect(on.next?.needsWork).toBe(true);
    // Never one already in the focus.
    expect(movingOn(view, ['parent_child', view.problems[0]!.relationship]).next?.relationship).toBe(view.problems[1]!.relationship);
  });
  it('two checks too close together are one look: a second check minutes, or under three weeks, after the first only reaches Courage', () => {
    // The round-10 review (2026-11-30): the life map offers Do your monthly check at any time, so the same map walked again a minute later
    // must not count as two checks in a row.
    expect(HOLD_GAP_DAYS).toBe(21);
    const again: PlanCheck = { ...second, id: 'c', at: '2026-12-01T06:01:00.000Z' };
    expect(movingOn(lifePlanView({ checks: [again, second, onboard], areas: null, summary: null, checkCount: 3, dayOf: day }), ['parent_child'])).toEqual({ holding: [], reached: ['parent_child'], next: null });
    const soon: PlanCheck = { ...second, id: 'c', at: '2026-12-21T06:00:00.000Z' };
    expect(movingOn(lifePlanView({ checks: [soon, second, onboard], areas: null, summary: null, checkCount: 3, dayOf: day }), ['parent_child']).holding).toEqual([]);
    const threeWeeks: PlanCheck = { ...second, id: 'c', at: '2026-12-22T06:00:00.000Z' };
    expect(movingOn(lifePlanView({ checks: [threeWeeks, second, onboard], areas: null, summary: null, checkCount: 3, dayOf: day }), ['parent_child']).holding).toEqual(['parent_child']);
  });
  it('a floor that held but moved inside Courage or above still holds; one that dipped under it in between starts again', () => {
    const higher: PlanCheck = { id: 'c', at: '2026-12-31T06:00:00.000Z', placements: [P('parent_child', 250, 310), P('friendship', 150, 310)] };
    expect(movingOn(lifePlanView({ checks: [higher, second], areas: null, summary: null, checkCount: 3, dayOf: day }), ['parent_child']).holding).toEqual(['parent_child']);
    const dipped: PlanCheck = { id: 'c', at: '2026-12-31T06:00:00.000Z', placements: [P('parent_child', 175, 250), P('friendship', 150, 310)] };
    const back: PlanCheck = { id: 'd', at: '2027-01-30T06:00:00.000Z', placements: [P('parent_child', 200, 250), P('friendship', 150, 310)] };
    expect(movingOn(lifePlanView({ checks: [back, dipped, second], areas: null, summary: null, checkCount: 4, dayOf: day }), ['parent_child'])).toEqual({ holding: [], reached: ['parent_child'], next: null });
  });
  it('one check alone, at Courage or not, never offers moving on', () => {
    const view = lifePlanView({ checks: [onboard], areas: null, summary: null, checkCount: 1, dayOf: day });
    expect(movingOn(view, ['parent_child'])).toEqual({ holding: [], reached: [], next: null });
    const steadyFirst: PlanCheck = { id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [P('parent_child', 200, 250)] };
    expect(movingOn(lifePlanView({ checks: [steadyFirst], areas: null, summary: null, checkCount: 1, dayOf: day }), ['parent_child'])).toEqual({ holding: [], reached: ['parent_child'], next: null });
  });
  it('holds with nothing offered when nothing else needs work', () => {
    const steady: PlanCheck = { id: 'b', at: '2026-12-01T06:00:00.000Z', placements: [P('parent_child', 200, 250)] };
    const steadier: PlanCheck = { id: 'c', at: '2026-12-31T06:00:00.000Z', placements: [P('parent_child', 200, 250)] };
    const all = lifePlanView({ checks: [steadier, steady, onboard], areas: null, summary: null, checkCount: 3, dayOf: day });
    expect(movingOn(all, ['parent_child'])).toEqual({ holding: ['parent_child'], reached: [], next: null });
  });
  it('a pillar set aside, or placed for the first time on the newest map, never holds', () => {
    const later: PlanCheck = { id: 'b', at: '2026-12-01T06:00:00.000Z', placements: [P('friendship', 150, 310), awayPlacement('lover_partner')], away: ['lover_partner'] };
    const view = lifePlanView({ checks: [later, onboard], areas: null, summary: null, checkCount: 2, dayOf: day });
    expect(movingOn(view, ['lover_partner', 'parent_child']).holding).toEqual([]);
    // Love was set aside before and is back at Courage now: it reached Courage this time, not two checks in a row.
    const backNow: PlanCheck = { id: 'c', at: '2026-12-31T06:00:00.000Z', placements: [P('friendship', 150, 310), P('lover_partner', 250, 310)] };
    expect(movingOn(lifePlanView({ checks: [backNow, later], areas: null, summary: null, checkCount: 3, dayOf: day }), ['lover_partner'])).toEqual({ holding: [], reached: ['lover_partner'], next: null });
  });
});

describe('what moved, said in words', () => {
  it('names each area whose rank changed, in the one order of the five', () => {
    const a: PlanCheck = { id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [], ranks: [{ area: 'physical', rank: 1, points: 50, struggle: null, score: null }, { area: 'financial', rank: 3, points: 30, struggle: null, score: null }] };
    const b: PlanCheck = { id: 'b', at: '2026-12-01T06:00:00.000Z', placements: [], ranks: [{ area: 'physical', rank: 3, points: 30, struggle: null, score: null }, { area: 'financial', rank: 1, points: 50, struggle: null, score: null }] };
    expect(rankMovesLine(movementBetween(a, b).events)).toBe('Your areas moved too. Physical is your third area now, first before. Financial is your first area now, third before.');
    expect(rankMovesLine([])).toBe('');
  });
  it('the life map’s line points to the monthly check once it is due', () => {
    expect(firstCheckLine('2026-11-30', (d) => d, true)).toBe('Your next check is due now. Do your monthly check to see what moved.');
  });
});

describe('one map everywhere', () => {
  it('reads the newest check’s map, else the onboard one', () => {
    const flagged = (p: Placement) => ({ ...p, core: p.core, floor: p.floor, required: p.floor < 200, volatile: false, capped: false });
    const assessment = { id: 'a', kind: 'onboard' as const, placements: [flagged(P('parent_child', 100, 250))], fears: [], insecurities: [], scores: {}, realDay: { wake: '07:00', sleep: '23:00', workStart: '09:00', workEnd: '18:00' }, focus: [], away: ['divine' as const], createdAt: '2026-11-01T06:00:00.000Z' };
    expect(mapNow({ assessment, latestCheck: null })?.placements[0]?.floor).toBe(100);
    expect(mapNow({ assessment, latestCheck: null })?.away).toEqual(['divine']);
    const latestCheck = { id: 'b', kind: 'monthly' as const, at: '2026-12-01T06:00:00.000Z', placements: [flagged(P('parent_child', 200, 250))], away: [] };
    expect(mapNow({ assessment, latestCheck })?.placements[0]?.floor).toBe(200);
    expect(mapNow({ assessment, latestCheck })?.away).toEqual([]);
    expect(mapNow({ assessment: null })).toBeNull();
  });
  it('the pillar page, Pillars and the life map read it', () => {
    for (const f of ['../../../apps/web/src/screens/Realm.tsx', '../../../apps/web/src/screens/Tower.tsx', '../../../apps/web/src/components/LifeMapPanel.tsx']) expect(read(f)).toMatch(/mapNow\(/);
  });
});

describe('Home’s Start here line on a phone', () => {
  it('keeps the area’s name and the next step as two parts', () => {
    const view = lifePlanView({ checks: [{ id: 'a', at: '2026-11-01T06:00:00.000Z', placements: [P('parent_child', 100, 250)] }], areas: { checkId: 'a', at: '2026-11-01T06:00:00.000Z', inputs: { order: ['emotional', 'physical', 'financial', 'mental', 'spiritual'], struggle: { emotional: 5 } } }, summary: null, checkCount: 1, dayOf: day });
    const s = startHere(view, [], () => true)!;
    expect(s.head).toBe('Start with Emotional.');
    expect(s.line).toBe(`${s.head} ${s.next.text}`);
    expect(read('../../../apps/web/src/components/AreaPanel.tsx')).toMatch(/<span className="block md:inline-block">\{s\.head\}<\/span> <span className="md:inline-block">\{s\.next\.text\}<\/span>/);
  });
});

describe('the wiring', () => {
  it('the cron runs the reminder as a timed job, through the claim and a fixed id', () => {
    const cron = read('../../../apps/api/src/cron.ts');
    expect(cron).toMatch(/reminders\('lifeChecks', \(w, turn\) => remindLifeChecks\(w\.db, w\.now, w\.windowMin, turn\)\)/);
    const job = read('../../../apps/api/src/lifeChecks.ts');
    expect(job).toMatch(/id: `life-check-\$\{r\.user_id\}-\$\{send\}`/);
    expect(job).toMatch(/kind: 'reminder'/);
    expect(job).toMatch(/check_remind_at = \? WHERE id = \? AND check_remind_at = \?/);
    expect(job).toMatch(/changes\(\) = 1 AND NOT EXISTS/);
  });
  it('a check moves the contract’s monthly review on, guarded, and notes each move up on a fixed id', () => {
    const route = read('../../../apps/api/src/routes/session.ts');
    expect(route).toMatch(/UPDATE contracts SET next_monthly = \? WHERE id = \? AND user_id = \? AND next_monthly = \?/);
    expect(route).toMatch(/id: `life-up-\$\{id\}-\$\{u\.relationship\}`/);
    expect(route).toMatch(/link: '\/tower#life-map-moved'/);
    expect(route).toMatch(/session\.put\('\/focus'/);
  });
  it('the migration keeps its index partial, with its reason', () => {
    const sql = read('../../../apps/api/migrations/0208_monthly_check.sql');
    expect(sql).toMatch(/ALTER TABLE users ADD COLUMN check_remind_at TEXT;/);
    expect(sql).toMatch(/-- The reminder's read on every tick[^\n]*\n[^\n]*\nCREATE INDEX IF NOT EXISTS idx_users_check_remind ON users \(check_remind_at\) WHERE check_remind_at IS NOT NULL;/);
  });
  it('the session chat has the monthly check as a mode of its own', () => {
    const chat = read('../../../apps/web/src/screens/SessionChat.tsx');
    expect(chat).toMatch(/params\.get\('check'\) === 'monthly'/);
    expect(chat).toMatch(/kind: 'monthly'/);
    expect(chat).toMatch(/session\$\{monthly \? '-check' : ''\}/);
  });
});

// A band user's halfway note (2026-12-01, round 12, workflow C; C-CONTRACT 5.4): looked at first on the halfway day's nine, one note within
// the window, never late, then the due day's nine as before. Everyone else reads exactly as before.
describe('the halfway note, for a band user', () => {
  const zone = 'Asia/Kolkata';
  const due = '2026-12-31';
  const half = '2026-12-16';
  const nineOn = (d: string) => zonedToUtc(d, CHECK_NOTE_MINUTES, zone);
  const after = (d: string, minutes: number) => new Date(nineOn(d).getTime() + minutes * 60_000);
  const step = (today: string, now: Date, more: { half?: boolean; windowMin?: number } = {}) => checkReminderStep({ due, today, now, zone, windowMin: 60, contract: true, half: true, ...more });
  it('waits for the halfway day’s nine first', () => {
    expect(BAND_HALF_DAYS).toBe(15);
    expect(step('2026-12-10', after('2026-12-10', 0))).toEqual({ send: null, remindAt: nineOn(half).toISOString(), sendHalf: null });
    expect(step(half, after(half, -30))).toEqual({ send: null, remindAt: nineOn(half).toISOString(), sendHalf: null });
  });
  it('sends the halfway note once inside the window, then waits for the due day’s nine', () => {
    expect(step(half, after(half, 10))).toEqual({ send: null, remindAt: nineOn(due).toISOString(), sendHalf: half });
    expect(step(half, after(half, 90), { windowMin: 120 }).sendHalf).toBe(half);
  });
  it('is never sent late: past the window, or a day gone by', () => {
    expect(step(half, after(half, 90))).toEqual({ send: null, remindAt: nineOn(due).toISOString(), sendHalf: null });
    expect(step('2026-12-20', after('2026-12-20', 10))).toEqual({ send: null, remindAt: nineOn(due).toISOString(), sendHalf: null });
  });
  it('from the due day’s nine reads as the monthly note always has', () => {
    expect(step(due, after(due, 10))).toEqual({ send: due, remindAt: checkRemindAt('2027-01-30', zone) });
    // Everyone else: no halfway at all, the shape unchanged.
    expect(checkReminderStep({ due, today: half, now: after(half, 10), zone, windowMin: 60, contract: true })).toEqual({ send: null, remindAt: nineOn(due).toISOString() });
  });
});
