import { describe, expect, it } from 'vitest';
import { appSuggestions, areaPriority, areaSuggestions, AREA_HOME } from './lifePlan';
import { MODULES } from './modules';
import { intakeLine, intakeProblem, MAX_SETUP_GOALS, matchSetup, parseIntake, parseSetup, setupSwitchable, SETUP_BLOCKERS, SETUP_GOALS } from './setup';

// The life plan's step 4 (2026-11-29): the setup chat's goals and what gets in the way, changed later on Profile (PATCH /me {intake}), and the
// apps that fit them suggested, never switched.

const switchable = MODULES.filter(setupSwitchable).map((m) => m.key);
const none = { identities: [], goals: [], blockers: [] };

describe('intakeProblem: what Profile may send', () => {
  it('takes the two lists from their own keys', () => {
    expect(intakeProblem({ goals: ['learn', 'money'], blockers: ['time'] })).toBeNull();
    expect(intakeProblem({ goals: [], blockers: [] })).toBeNull();
    expect(intakeProblem({ goals: SETUP_GOALS.slice(0, MAX_SETUP_GOALS).map((g) => g.key), blockers: SETUP_BLOCKERS.map((b) => b.key) })).toBeNull();
  });
  it('refuses out loud what parseSetup would quietly drop', () => {
    for (const bad of [null, 'learn', 3, ['learn'], { goals: 'learn' }, { goals: [1] }, { blockers: [null] }, { goals: ['constructor'] }, { goals: ['__proto__'] }, { blockers: ['toString'] }, { goals: ['learn', 'learn'] }, { blockers: ['time', 'time'] }, { goals: SETUP_GOALS.slice(0, MAX_SETUP_GOALS + 1).map((g) => g.key) }]) {
      expect(typeof intakeProblem(bad)).toBe('string');
    }
  });
  it('says each refusal in plain words', () => {
    expect(intakeProblem({ goals: ['learn', 'money', 'work', 'sell'], blockers: [] })).toBe(`Pick ${MAX_SETUP_GOALS} goals at most.`);
    expect(intakeProblem({ goals: [], blockers: ['nope'] })).toBe('That is not a thing that gets in the way you can pick.');
    expect(intakeProblem({ goals: ['learn', 'learn'], blockers: [] })).toBe('Each goal goes in once.');
  });
  it('refuses a body that leaves a list out, so a save never empties the list it did not send (2026-11-29, the step-4 review)', () => {
    expect(intakeProblem({ goals: ['earn'] })).toBe('Send the things that get in the way as a list.');
    expect(intakeProblem({ blockers: ['time'] })).toBe('Send the goals as a list.');
    expect(intakeProblem({})).toBe('Send the goals as a list.');
  });
  it('once it passes, parseSetup reads the two lists as they were sent, and a stored intake reads them back', () => {
    const sent = { goals: ['money', 'learn'], blockers: ['cash', 'stress'] };
    expect(intakeProblem(sent)).toBeNull();
    const read = parseSetup(sent);
    expect(read.goals).toEqual(sent.goals);
    expect(read.blockers).toEqual(sent.blockers);
    expect(parseIntake(JSON.stringify({ ...read, at: '2026-11-29T10:00:00.000Z' }))).toEqual({ goals: sent.goals, blockers: sent.blockers, at: '2026-11-29T10:00:00.000Z', base: null });
  });
  it('reads back what the setup chat last saved beside the lists, by parseSetup’s own rules, and nothing for a base that is not an object', () => {
    const stored = { goals: ['money'], blockers: [], at: '2026-11-29T10:00:00.000Z', base: { identities: ['student', 3], goals: ['learn', 'fly'], blockers: ['time'] } };
    expect(parseIntake(JSON.stringify(stored)).base).toEqual({ identities: ['student'], goals: ['learn'], blockers: ['time'] });
    for (const base of [null, 'learn', ['learn'], 3]) expect(parseIntake(JSON.stringify({ ...stored, base })).base).toBeNull();
    expect(parseIntake('{}').base).toBeNull();
  });
});

describe('intakeLine: what you came for, in the setup lists’ own words', () => {
  it('says the goals, then what gets in the way', () => {
    expect(intakeLine(['learn', 'work'], ['time', 'focus'])).toBe('You want to learn a skill and find paid work. Right now time is short and focus is hard.');
    expect(intakeLine(['money'], [])).toBe('You want to sort out your money.');
    expect(intakeLine([], ['sleep'])).toBe('Right now sleep is off.');
    expect(intakeLine([], [])).toBe('');
    expect(intakeLine(['constructor'], ['__proto__'])).toBe('');
  });
});

describe('appSuggestions: the apps that fit, suggested and never switched', () => {
  it('suggests nothing with nothing said and no plan', () => {
    expect(appSuggestions({ setup: none, ranks: null, available: switchable, shown: () => false })).toEqual([]);
  });
  it('gives matchSetup’s own picks for the answers as they are now, each with its reason', () => {
    const setup = { identities: [], goals: ['money'], blockers: ['cash'] };
    const picks = matchSetup(setup, switchable).apps.filter((a) => a.score > 0);
    const got = appSuggestions({ setup, ranks: null, available: switchable, shown: () => false });
    expect(got.map((s) => s.key)).toEqual(picks.map((a) => a.key));
    expect(got[0]).toEqual({ key: 'finance', why: picks[0]!.why, from: 'setup', basis: `setup:${picks[0]!.why}` });
  });
  it('leaves out an app already shown and one the person may not have', () => {
    const setup = { identities: [], goals: ['money'], blockers: ['cash'] };
    const got = appSuggestions({ setup, ranks: null, available: switchable.filter((k) => k !== 'work'), shown: (k) => k === 'finance' });
    expect(got.some((s) => s.key === 'finance' || s.key === 'work')).toBe(false);
  });
  it('never offers the start-anywhere picks of too little to go on', () => {
    expect(appSuggestions({ setup: { identities: [], goals: [], blockers: ['time'] }, ranks: null, available: switchable, shown: () => false })).toEqual([]);
  });
  it('adds the home app of the plan’s first area when the person said or logged something for it', () => {
    const ranks = areaPriority({ order: ['spiritual', 'physical', 'financial', 'mental', 'emotional'], struggle: { spiritual: 5 } });
    expect(ranks[0]!.area).toBe('spiritual');
    expect(appSuggestions({ setup: none, ranks, available: switchable, shown: () => false })).toEqual([{ key: AREA_HOME.spiritual.app, why: 'For Spiritual, your first area to work on.', from: 'plan', basis: 'plan:spiritual' }]);
  });
  it('never takes a first place won by the usual order alone', () => {
    expect(appSuggestions({ setup: none, ranks: areaPriority(null), available: switchable, shown: () => false })).toEqual([]);
  });
  it('moves with the ranking: a new first area suggests its own app', () => {
    const before = areaPriority({ order: [], struggle: { physical: 5 } });
    const after = areaPriority({ order: [], struggle: { physical: 1, financial: 5 } });
    expect(appSuggestions({ setup: none, ranks: before, available: switchable, shown: () => false })[0]?.key).toBe(AREA_HOME.physical.app);
    expect(appSuggestions({ setup: none, ranks: after, available: switchable, shown: () => false })[0]?.key).toBe(AREA_HOME.financial.app);
  });
  it('lists each app once, the setup’s reason first', () => {
    const ranks = areaPriority({ order: ['financial'], struggle: { financial: 5 } });
    const got = appSuggestions({ setup: { identities: [], goals: ['money'], blockers: [] }, ranks, available: switchable, shown: () => false });
    expect(got.filter((s) => s.key === 'finance')).toHaveLength(1);
    expect(got.find((s) => s.key === 'finance')?.from).toBe('setup');
  });
  it('stands on its reason, so a new answer that fits the app again is a new suggestion', () => {
    const a = appSuggestions({ setup: { identities: [], goals: ['money'], blockers: [] }, ranks: null, available: switchable, shown: () => false }).find((s) => s.key === 'finance');
    const b = appSuggestions({ setup: { identities: [], goals: ['money'], blockers: ['cash'] }, ranks: null, available: switchable, shown: () => false }).find((s) => s.key === 'finance');
    expect(a && b && a.basis !== b.basis).toBe(true);
  });
});

describe('an edited intake reaches the strategy session through the one rule', () => {
  it('areaSuggestions reads the new goals and blockers, with no second copy of the rules', () => {
    expect(areaSuggestions({ goals: ['learn'], blockers: [] }).order[0]).toBe('mental');
    const edited = parseSetup({ goals: ['money'], blockers: ['cash'] });
    const s = areaSuggestions({ goals: edited.goals, blockers: edited.blockers });
    expect(s.order[0]).toBe('financial');
    expect(s.areas.find((a) => a.area === 'financial')?.struggle).toBe(3);
  });
});
