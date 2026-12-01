import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { movementBetween, moveUpNotes, type PlanCheck } from './lifePlan';
import { rankMovesLine } from './lifePlanMap';

// The review of the life plan's steps 5 and 6 (2026-11-30): what each fix in the monthly check's chat and the brief holds to, so the same
// mistake fails a test next time. The rules themselves are tested in lifePlanCheck.test.ts and lifePlanWords.test.ts; these read the wiring.

const web = (path: string) => readFileSync(new URL(`../../../apps/web/src/${path}`, import.meta.url), 'utf8');
const api = (path: string) => readFileSync(new URL(`../../../apps/api/src/${path}`, import.meta.url), 'utf8');
const chat = web('screens/SessionChat.tsx');
const goMoved = chat.slice(chat.indexOf('const goMoved = '), chat.indexOf('const goBuildNext = '));

describe('what moved, said once and only as the inbox has it', () => {
  it('the card draws the map’s moves, and the areas’ new ranks are said once, in the line after it', () => {
    expect(goMoved).toMatch(/const onMap = events\.filter\(\(e\) => e\.kind !== 'rank'\)/);
    expect(goMoved).toMatch(/<MovedCard events=\{onMap\} \/>/);
    expect(goMoved).not.toMatch(/<MovedCard events=\{events\} \/>/);
    // A rank-only change says nothing moved on the map, then the rank line.
    expect(goMoved).toMatch(/onMap\.length\s*\?/);
    expect(goMoved).toMatch(/rankMovesLine\(events\)/);
  });
  it('“moved up, noted in your inbox” names only the relationships the server wrote a note for', () => {
    expect(goMoved).toMatch(/new Set\(moveUpNotes\(plan\?\.movement\)\.map\(\(n\) => n\.relationship\)\)/);
    // The floor rose and the core fell: a valid map, and no note for it, so the chat must not say one was written.
    const a: PlanCheck = { id: 'a', at: '2026-10-01T06:00:00Z', placements: [{ relationship: 'parent_child', floor: 100, core: 350, evidence: '' }] };
    const b: PlanCheck = { id: 'b', at: '2026-11-01T06:00:00Z', placements: [{ relationship: 'parent_child', floor: 200, core: 250, evidence: '' }] };
    const m = movementBetween(a, b);
    expect(m.events.some((e) => e.kind === 'floor' && e.better === true)).toBe(true);
    expect(moveUpNotes(m)).toEqual([]);
    expect(rankMovesLine(m.events)).toBe('');
  });
});

describe('the monthly check’s chat', () => {
  it('a focus changed in another tab says so in plain words, never the server’s code word', () => {
    const save = chat.slice(chat.indexOf('const saveFocus = '), chat.indexOf('const goCheckDone = '));
    expect(save).toMatch(/e instanceof ApiError && e\.status === 409 \? 'Your focus changed somewhere else\. Here it is now\.'/);
  });
  it('a kept check clears Change my last answer, so no undo sends it a second time', () => {
    const submit = chat.slice(chat.indexOf('const submitCheck = '), chat.indexOf('const goMoved = '));
    expect(submit).toMatch(/setHistory\(\[\]\);\s*goMoved\(next\);/);
    // And the refocus is guarded on the focus kept now, which a pillar set aside has left.
    expect(submit).toMatch(/const checkFocus = r\.assessment\?\.focus \?\? data\.checkFocus;/);
  });
  it('a check finished on an earlier day starts again on arrival; one finished today stays', () => {
    expect(chat).toMatch(/if \(monthly && chat\.stage\.part === 'done' && chat\.data\.plan\?\.lastCheck !== todayLocal\(\)\) startOver\(\);[\s\S]{0,200}\}, \[scope\]\);/);
  });
  it('leaving the full session for the check forgets the session’s chat before anything is written into it', () => {
    const answer = chat.slice(chat.indexOf('const answer = '), chat.indexOf("if (s.part === 'account')"));
    const forget = answer.indexOf('forgetKept(scope);');
    expect(forget).toBeGreaterThan(-1);
    expect(forget).toBeLessThan(answer.indexOf('setHistory('));
    expect(forget).toBeLessThan(answer.indexOf('you(label)'));
    expect(answer).toMatch(/c\.stage\.part === 'hello' && value === 'check'/);
  });
});

describe('the brief reads the plan only where its line can show', () => {
  it('never while every area’s own app is on, since Start here then shows on Home whatever area leads', () => {
    // A band plan reads none of it either (2026-12-01, round 12, workflow B: Start here leaves Home for a band user), so `!banded && ` may lead.
    expect(api('routes/home.ts')).toMatch(/const planHere = (?:!banded && )?checks > 0 && !apps\.includes\('life'\) && !Object\.values\(AREA_HOME\)\.every\(\(h\) => apps\.includes\(h\.app\)\);/);
  });
  it('and says due by the one rule, from the contract’s review as stored', () => {
    expect(api('routes/home.ts')).toMatch(/checkIsDue\(\{ checks, dueOn: nextCheckFrom\(contract\?\.next_monthly \?\? null, lastCheck\) \}, date\)/);
    expect(web('components/LifePlanMap.tsx')).toMatch(/firstCheckLine\(plan\.data\.plan\.nextCheck, longDate, checkIsDue\(plan\.data\.plan, date\)\)/);
  });
});

describe('the monthly check’s reminder says when it left people waiting', () => {
  it('a full read calls more(), so the reminders’ window reaches back while the ticks are behind', () => {
    expect(api('lifeChecks.ts')).toMatch(/if \(due\.results\.length === A_TICK\) share\.more\(\);/);
  });
});
