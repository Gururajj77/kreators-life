import { describe, expect, it } from 'vitest';
import {
  DEFAULT_REAL_DAY,
  judgeRoutineWeek,
  parseRoutineWeek,
  PENALTIES,
  rampRoutineBlocks,
  repairRoutineBlocks,
  routineFor,
  routineStreakLine,
  routineTimes,
  routineWeekToJudge,
  routineWeekWhole,
  routineWeekWords,
  TARGET_SLEEP,
  TARGET_WAKE,
  weekSunday,
  type RealDay,
  type RoutineBlock,
  type RoutineWeek,
} from './index';

// The weekly check (2026-11-29, the founder: "build them"): the ramp moves a kept week's wake-up and lights-out thirty minutes toward
// 6:30 and 11:30, never past them, and a short week costs only what its words say.

const day = (wake: string, sleep: string, workStart = '10:00', workEnd = '19:00'): RealDay => ({ ...DEFAULT_REAL_DAY, wake, sleep, workStart, workEnd, evening: '', gym: '' });
const clock = (hhmm: string) => hhmm;

describe('the ramp, one week at a time', () => {
  const days: RealDay[] = [day('08:00', '01:00'), day('09:30', '02:30'), day('07:00', '00:00'), day('10:30', '01:30', '11:00', '21:30'), day('06:45', '23:40'), day('08:00', '01:00', '09:00', '23:30')];
  it('one step on the saved routine is the routine the session would build a week later', () => {
    for (const d of days) {
      for (let k = 0; k < 6; k += 1) {
        const now = routineFor(d, k, [], []);
        const later = routineFor(d, k + 1, [], []);
        expect(rampRoutineBlocks(now.general, 'general').blocks).toEqual(repairRoutineBlocks(later.general, 'general'));
        expect(rampRoutineBlocks(now.exceptional, 'exceptional').blocks).toEqual(repairRoutineBlocks(later.exceptional, 'exceptional'));
      }
    }
  });
  it('moves thirty minutes earlier and says what moved', () => {
    const r = routineFor(day('08:00', '01:00'), 0, [], []);
    const out = rampRoutineBlocks(r.general);
    expect(out.wake).toEqual({ from: '08:00', to: '07:30' });
    expect(out.sleep).toEqual({ from: '01:00', to: '00:30' });
    expect(routineTimes(out.blocks)).toEqual({ wake: '07:30', sleep: '00:30' });
    const morning = out.blocks.find((b) => b.key === 'morning')!;
    expect([morning.start, morning.end]).toEqual(['07:30', '08:30']);
    expect(out.blocks.find((b) => b.key === 'sleep')!.end).toBe('07:30');
    // Work is the person's own and never moves.
    expect(out.blocks.find((b) => b.key === 'work')).toEqual(r.general.find((b) => b.key === 'work'));
  });
  it('stops at the targets and never passes them', () => {
    const near = routineFor(day('06:45', '23:40'), 0, [], []);
    const out = rampRoutineBlocks(near.general);
    expect(routineTimes(out.blocks)).toEqual({ wake: TARGET_WAKE, sleep: TARGET_SLEEP });
    const again = rampRoutineBlocks(out.blocks);
    expect(again.blocks).toBe(out.blocks);
    expect(again.wake).toBeNull();
    expect(again.sleep).toBeNull();
  });
  it('moves only the time that is still away from its target', () => {
    const r = routineFor(day('06:30', '01:00'), 0, [], []);
    const out = rampRoutineBlocks(r.general);
    expect(out.wake).toBeNull();
    expect(out.sleep).toEqual({ from: '01:00', to: '00:30' });
  });
  it('leaves an early riser where they are', () => {
    const r = routineFor(day('05:00', '22:00'), 0, [], []);
    const out = rampRoutineBlocks(r.general);
    expect(out.blocks).toBe(r.general);
    expect(out.wake).toBeNull();
    expect(out.sleep).toBeNull();
  });
  it('keeps a block the person moved, unless the earlier lights out would cut into it', () => {
    const r = routineFor(day('08:00', '01:00'), 0, [], []);
    const own = r.general.map((b): RoutineBlock => (b.key === 'nutrition' ? { ...b, start: '09:00', end: '19:30', note: 'My own note' } : b));
    const kept = rampRoutineBlocks(own).blocks.find((b) => b.key === 'nutrition')!;
    expect([kept.start, kept.end, kept.note]).toEqual(['09:00', '19:30', 'My own note']);
    // Learning moved by hand to end at lights out: one step earlier, it would run past it, so the pair is laid out again.
    const late = r.general.map((b): RoutineBlock => (b.key === 'skills' ? { ...b, start: '23:00', end: '01:00' } : b));
    const out = rampRoutineBlocks(late).blocks;
    const learning = out.find((b) => b.key === 'skills')!;
    const sleep = out.find((b) => b.key === 'sleep')!;
    const min = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
    const fromWake = (x: string) => (min(x) - min('07:30') + 1440) % 1440;
    expect(fromWake(learning.end)).toBeLessThanOrEqual(fromWake(sleep.start));
  });
  it('reads nothing it cannot use', () => {
    expect(rampRoutineBlocks([]).wake).toBeNull();
    expect(routineTimes([])).toBeNull();
  });
});

describe('the week rule', () => {
  it('a kept week adds to the streak and moves the times', () => {
    expect(judgeRoutineWeek({ kept: 5, minDays: 5, penalty: 'streak', weeksKept: 2, whole: true })).toEqual({ outcome: 'kept', weeksKept: 3, ramp: true });
    expect(judgeRoutineWeek({ kept: 7, minDays: 5, penalty: 'roster', weeksKept: 0, whole: true })).toEqual({ outcome: 'kept', weeksKept: 1, ramp: true });
  });
  it('a short week never moves the times; only the streak choice resets the streak', () => {
    expect(judgeRoutineWeek({ kept: 4, minDays: 5, penalty: 'streak', weeksKept: 3, whole: true })).toEqual({ outcome: 'short', weeksKept: 0, ramp: false });
    expect(judgeRoutineWeek({ kept: 4, minDays: 5, penalty: 'unlock', weeksKept: 3, whole: true })).toEqual({ outcome: 'short', weeksKept: 3, ramp: false });
    expect(judgeRoutineWeek({ kept: 0, minDays: 3, penalty: 'roster', weeksKept: 3, whole: true })).toEqual({ outcome: 'short', weeksKept: 3, ramp: false });
  });
  it('a week the contract did not cover whole counts for nothing', () => {
    expect(judgeRoutineWeek({ kept: 7, minDays: 5, penalty: 'streak', weeksKept: 0, whole: false })).toEqual({ outcome: 'part', weeksKept: 0, ramp: false });
  });
  it('a week is covered whole only when signed on or before its Monday (the one rule the check and a coach’s red week share)', () => {
    // The week of 16 to 22 November 2026: Monday the 16th.
    expect(routineWeekWhole('2026-11-16', '2026-11-22')).toBe(true);
    expect(routineWeekWhole('2026-11-01', '2026-11-22')).toBe(true);
    // Signed on the Thursday: at most four days could be kept, so the week did not count, and no coach sees it as short.
    expect(routineWeekWhole('2026-11-19', '2026-11-22')).toBe(false);
    expect(routineWeekWhole('2026-11-22', '2026-11-22')).toBe(false);
    // Signed after the week: never.
    expect(routineWeekWhole('2026-11-23', '2026-11-22')).toBe(false);
    expect(routineWeekWhole('not a day', '2026-11-22')).toBe(false);
  });
  it('a week ends on Sunday and is read once that Sunday is over, never late', () => {
    expect(weekSunday('2026-11-23')).toBe('2026-11-29');
    expect(weekSunday('2026-11-29')).toBe('2026-11-29');
    expect(weekSunday('2026-12-31')).toBe('2027-01-03');
    // Not yet: the person's Sunday is still going.
    expect(routineWeekToJudge('2026-11-29', '2026-11-29')).toBeNull();
    expect(routineWeekToJudge('2026-11-29', '2026-11-28')).toBeNull();
    // Monday: last week.
    expect(routineWeekToJudge('2026-11-29', '2026-11-30')).toBe('2026-11-29');
    expect(routineWeekToJudge('2026-11-29', '2026-12-06')).toBe('2026-11-29');
    // Weeks gone by while nothing read them: only the week that just ended.
    expect(routineWeekToJudge('2026-11-22', '2026-12-01')).toBe('2026-11-29');
    expect(routineWeekToJudge('2026-03-01', '2026-11-30')).toBe('2026-11-29');
    expect(routineWeekToJudge('not a day', '2026-11-30')).toBeNull();
  });
});

describe('the week in words', () => {
  const week = (w: Partial<RoutineWeek>): RoutineWeek => ({ end: '2026-11-29', kept: 5, minDays: 5, outcome: 'kept', penalty: 'streak', weeksKept: 1, wake: null, sleep: null, ...w });
  it('says what moved, and only that', () => {
    expect(routineWeekWords(week({ wake: { from: '08:00', to: '07:30' }, sleep: { from: '01:00', to: '00:30' } }), clock).body).toBe('5 days kept, the deal is 5. Wake-up moved to 07:30 and lights-out to 00:30.');
    expect(routineWeekWords(week({ wake: { from: '07:00', to: '06:30' } }), clock).body).toBe('5 days kept, the deal is 5. Wake-up moved to 06:30. Lights-out is at its goal.');
    expect(routineWeekWords(week({}), clock).body).toBe('5 days kept, the deal is 5. Your times are at their goal, so they stay.');
    expect(routineWeekWords(week({}), clock).line.startsWith('Last week: ')).toBe(true);
  });
  it('a kept week whose times the person changed a moment before says so, never that they are at their goal', () => {
    const held = routineWeekWords(week({ held: true }), clock);
    expect(held.body).toBe('5 days kept, the deal is 5. You changed your times, so they stay as you set them.');
    expect(held.title).toBe('You kept your routine last week');
    expect(held.body).not.toMatch(/goal|moved/);
    // Read back, a held week keeps its mark and never a move; the mark means nothing on a week that was not kept.
    expect(parseRoutineWeek(JSON.stringify(week({ held: true })))).toEqual(week({ held: true }));
    expect(parseRoutineWeek(JSON.stringify(week({ held: true, wake: { from: '08:00', to: '07:30' } })))!.wake).toBeNull();
    expect(parseRoutineWeek(JSON.stringify(week({ outcome: 'short', kept: 1, held: true })))).toEqual(week({ outcome: 'short', kept: 1 }));
  });
  it('says what a short week cost, by the choice', () => {
    expect(routineWeekWords(week({ outcome: 'short', kept: 1, weeksKept: 0 }), clock).body).toBe('1 day kept, the deal is 5. Your times stay where they are. Your routine streak went back to zero.');
    expect(routineWeekWords(week({ outcome: 'short', kept: 3, penalty: 'unlock' }), clock).body).toBe('3 days kept, the deal is 5. Your times stay where they are.');
    expect(routineWeekWords(week({ outcome: 'short', kept: 3, penalty: 'roster' }), clock).body).toContain('life coach');
    expect(routineWeekWords(week({ outcome: 'part' }), clock).line).toBe('Your first week began before you signed, so it did not count.');
  });
  it('the streak reads as weeks in a row only where a short week resets it', () => {
    expect(routineStreakLine(3, 'streak')).toBe('Routine streak: 3 weeks in a row.');
    expect(routineStreakLine(0, 'streak')).toBe('Routine streak: no weeks in a row yet.');
    expect(routineStreakLine(1, 'roster')).toBe('Weeks kept: 1 week.');
    expect(routineStreakLine(0, 'unlock')).toBe('Weeks kept: none yet.');
  });
  it('no choice promises what the app does not do', () => {
    const words = PENALTIES.map((p) => `${p.name} ${p.blurb}`).join(' ').toLowerCase();
    expect(words).not.toMatch(/unlock|next app|does not open/);
    expect(PENALTIES.map((p) => p.key)).toEqual(['streak', 'unlock', 'roster']);
  });
  it('reads a saved week back, and nothing that is not one', () => {
    const w = week({ wake: { from: '08:00', to: '07:30' } });
    expect(parseRoutineWeek(JSON.stringify(w))).toEqual(w);
    expect(parseRoutineWeek(w)).toEqual(w);
    expect(parseRoutineWeek('{"end":"2026-11-29"}')).toBeNull();
    expect(parseRoutineWeek('not json')).toBeNull();
    expect(parseRoutineWeek(null)).toBeNull();
    expect(parseRoutineWeek({ ...w, outcome: 'great' })).toBeNull();
    expect(parseRoutineWeek({ ...w, wake: { from: '8am', to: '07:30' } })!.wake).toBeNull();
  });
});
