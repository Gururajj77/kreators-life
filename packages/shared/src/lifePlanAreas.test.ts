import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { awayPlacement, LIFE_AREA_ORDER, MODULES, type LifeAreaKey, type RelationshipKey } from './index';
import { AREA_HOME, AREA_PILLARS, areaPriority, lifePlanView, placementsFromScale, type AreaInputs, type ProblemSignal } from './lifePlan';
import { areaFacts, areaNextStep, areaPillarSteps, areaRankLede, areaRankOf, appNameOf, hasPlan, leadPartOf, rankTagWords, startHere, startHereOnHome, topArea } from './lifePlanAreas';
import { wayTaskLink, type PillarWay } from './lifePlanMap';

// The life plan's step 4 (2026-11-29): each area of life lives in its own app with its rank, the pillars that hold it up and the next step,
// and Life and Home carry a Start here slot for the area ranked first. These are its rules.

const day = (at: string) => at.slice(0, 10);
// Family and Friends drop below Courage (Family lower), Yourself steady at Willingness, Love set aside, Servitude at Neutrality. Since
// 2026-12-01 the ones below Courage go bottom up (the founder: priority comes from the bottom), so Friends comes before Family.
const scale = { 100: ['parent_child' as const], 150: ['friendship' as const], 250: ['parent_child' as const, 'friendship' as const, 'servant_leader' as const], 310: ['self' as const] };
const onboard = { id: 'a1', kind: 'onboard', at: '2026-11-03T05:00:00Z', placements: [...placementsFromScale(scale), awayPlacement('lover_partner')], scale, away: ['lover_partner' as const] };
const inputs: AreaInputs = { order: ['emotional', 'financial', 'physical', 'mental', 'spiritual'], struggle: { emotional: 5, financial: 2 } };
const view = lifePlanView({ checks: [onboard], areas: { checkId: 'a1', at: onboard.at, inputs }, summary: null, checkCount: 1, dayOf: day });
const way = (relationship: RelationshipKey, parts: Partial<Omit<PillarWay, 'relationship'>> = {}): PillarWay => ({ relationship, valueGoal: null, project: null, task: null, ...parts });
const on = (keys: string[]) => (k: string) => keys.includes(k);

describe('an area’s rank and its reasons', () => {
  it('names the rank as the life map does and as the panel’s line', () => {
    expect(rankTagWords(1)).toBe('First to work on');
    expect(rankTagWords(3)).toBe('Third to work on');
    expect(areaRankLede(2)).toBe('Second of your five areas to work on today.');
    expect(topArea(view)?.area).toBe('emotional');
    expect(areaRankOf(view, 'spiritual')?.rank).toBeGreaterThan(1);
    expect(hasPlan(view)).toBe(true);
    expect(hasPlan({ checks: 0 })).toBe(false);
    expect(hasPlan(null)).toBe(false);
  });
  it('knows which part the lead comes from, the engine’s own pick, across many inputs', () => {
    const orders: LifeAreaKey[][] = [[], [...LIFE_AREA_ORDER], [...LIFE_AREA_ORDER].reverse(), ['mental', 'spiritual', 'physical', 'emotional', 'financial']];
    const struggles: Partial<Record<LifeAreaKey, number>>[] = [{}, { physical: 5 }, { mental: 1, emotional: 4 }, { financial: 3, spiritual: 5, physical: 2 }, { physical: 1, financial: 1, mental: 1, emotional: 1, spiritual: 1 }];
    const lives = [{}, { mental: { score: 20, logged: 2 } }, { emotional: { score: 90, logged: 1 }, physical: { score: 0, logged: 3 } }];
    const problems: ProblemSignal[][] = [[], [{ relationship: 'parent_child', floor: 20 }], [{ relationship: 'self', floor: 175 }, { relationship: 'divine', floor: 100 }]];
    let n = 0;
    for (const order of orders)
      for (const struggle of struggles)
        for (const live of lives)
          for (const p of problems)
            for (const r of areaPriority({ order, struggle }, { live, problems: p })) {
              const part = leadPartOf(r);
              const line = r.lead;
              if (part === 'matters') expect(line).toMatch(/on what matters most to you\.$/);
              else if (part === 'struggle') expect(line).toMatch(/^You rated it /);
              else if (part === 'live') expect(line).toMatch(/^From (what|the one part) you logged this week, your \w+ score is \d+ of 100\.$/);
              else if (part === 'problems') expect(line).toMatch(/^On your map, /);
              else expect(line).toBe(r.reasons[0] ?? '');
              n++;
            }
    expect(n).toBe(orders.length * struggles.length * lives.length * problems.length * 5);
  });
  it('lists what the person said and the live score beside the lead, never what the lead already says', () => {
    // A one tap (a suggested ranking): the part that adds most leads, here the order, and the rest are facts beside it.
    const [r] = areaPriority({ order: ['mental'], struggle: { mental: 4 } }, { live: { mental: { score: 62, logged: 2 } } });
    expect(r!.area).toBe('mental');
    expect(leadPartOf(r!)).toBe('matters');
    expect(areaFacts(r!).map((f) => f.text)).toEqual(['You said: a big struggle', 'From what you logged: 62 of 100']);
    // The person's own order of all five (2026-12-01, the round-12 review): the struggle leads, never the order's own line, which would only
    // repeat the rank; the order is a fact beside it, said once.
    const [o] = areaPriority({ order: ['mental', 'physical', 'financial', 'emotional', 'spiritual'], struggle: { mental: 4 } }, { live: { mental: { score: 62, logged: 2 } } });
    expect(o!.ordered).toBe(true);
    expect(leadPartOf(o!)).toBe('struggle');
    expect(o!.lead).toBe('You rated it a big struggle.');
    expect(areaFacts(o!).map((f) => f.key)).toEqual(['matters', 'score']);
    const [s] = areaPriority({ order: [], struggle: { spiritual: 5 } });
    expect(leadPartOf(s!)).toBe('struggle');
    expect(areaFacts(s!)).toEqual([]);
    const live = areaPriority({ order: [], struggle: {} }, { live: { financial: { score: 10, logged: 2 } } }).find((x) => x.area === 'financial')!;
    expect(leadPartOf(live)).toBe('live');
    expect(areaFacts(live).some((f) => f.key === 'score')).toBe(false);
    for (const x of view.areas) {
      const words = areaFacts(x).map((f) => f.text).join(' ');
      if (x.score !== null) expect(`${x.lead} ${words}`.match(new RegExp(`\\b${x.score} of 100`, 'g'))?.length).toBe(1);
    }
  });
});

describe('the pillars that hold an area up', () => {
  it('puts the ones below Courage first, in the plan’s order (bottom up), then the rest, and says each one’s next step up', () => {
    const steps = areaPillarSteps('emotional', view);
    expect(steps.map((s) => [s.relationship, s.state])).toEqual([
      ['friendship', 'needs'],
      ['parent_child', 'needs'],
      ['lover_partner', 'away'],
    ]);
    expect(steps[1]).toMatchObject({ now: 'Now: Fear under stress, Neutrality most days.', step: 'Next step up: Desire.' });
    expect(steps[2]).toMatchObject({ now: null, step: 'Set aside for now.', way: null });
    // With no pyramid, one that needs work offers to set its pyramid up; a steady one offers nothing.
    expect(steps[1]!.way).toEqual({ kind: 'pyramid', to: '/realm/parent_child', lead: '', title: 'Set up its pyramid' });
    const physical = areaPillarSteps('physical', view);
    expect(physical).toEqual([{ relationship: 'self', state: 'steady', now: 'Now: Willingness, under stress and most days.', step: 'Next step up: Acceptance.', way: null }]);
    // The ones not below Courage keep the seven pillars' own order (Yourself before Teachers), never AREA_PILLARS' (the step-4 review).
    expect(areaPillarSteps('mental', view).map((s) => [s.relationship, s.state])).toEqual([
      ['self', 'steady'],
      ['guru', 'unplaced'],
    ]);
    expect(areaPillarSteps('mental', view)[1]!.step).toBe('Not on your map this time.');
  });
  it('covers every pillar an area names, each once', () => {
    for (const a of LIFE_AREA_ORDER) expect(areaPillarSteps(a, view).map((s) => s.relationship).sort()).toEqual([...AREA_PILLARS[a]].sort());
  });
  it('takes the way up from the pillar’s own pyramid: its first task, else its project, else its value goal', () => {
    const task = { id: 't1', title: 'Call Mum', doDate: '2026-11-29', dueDate: null };
    const ways = [way('parent_child', { project: { id: 'p1', title: 'Weekly calls' }, task }), way('friendship', { project: { id: 'p2', title: 'See friends' } }), way('servant_leader', { valueGoal: { id: 'v1', title: 'Steady money' } })];
    const steps = areaPillarSteps('emotional', view, ways);
    expect(steps[1]!.way).toEqual({ kind: 'task', to: wayTaskLink('parent_child', task).to, lead: 'First task, on Daily: ', title: 'Call Mum' });
    expect(steps[0]!.way).toEqual({ kind: 'project', to: '/realm/friendship?add=1', lead: 'Add a task to: ', title: 'See friends' });
    expect(areaPillarSteps('financial', view, ways)[0]!.way).toEqual({ kind: 'pyramid', to: '/realm/servant_leader', lead: 'Value goal: ', title: 'Steady money' });
  });
});

describe('an area’s next step', () => {
  const task = { id: 't1', title: 'Call Mum', doDate: null, dueDate: null };
  it('is the first task of the pillar to work on first', () => {
    const next = areaNextStep('emotional', view, [way('parent_child', { project: { id: 'p1', title: 'Calls' }, task }), way('friendship', { project: { id: 'p2', title: 'x' }, task: { ...task, id: 't2', title: 'Text Sam' } })]);
    expect(next).toEqual({ relationship: 'friendship', text: 'Next for Friends: Text Sam', to: '/realm/friendship#do-heading' });
  });
  it('is the next feeling up for one below Courage with no task yet, opening its pillar page', () => {
    expect(areaNextStep('emotional', view)).toEqual({ relationship: 'friendship', text: 'Next step up for Friends: Pride.', to: '/realm/friendship' });
    expect(areaNextStep('emotional', view, [way('friendship', { project: { id: 'p1', title: 'Calls' } })]).to).toBe('/realm/friendship?add=1');
  });
  it('falls to any pillar’s task, then a project, then logging in the area’s own app', () => {
    expect(areaNextStep('mental', view, [way('self', { project: { id: 'p', title: 'Sleep' }, task })]).text).toBe('Next for Yourself: Call Mum');
    expect(areaNextStep('physical', view, [way('self', { project: { id: 'p', title: 'Sleep by eleven' } })]).text).toBe('Next for Yourself: add a task to Sleep by eleven');
    // The fixture put all five in order, so its ranks are the person's own and stay (2026-12-01): no "rank moves" line.
    expect(areaNextStep('physical', view, [], 'Fitness')).toEqual({ relationship: null, text: 'Log in Fitness today.', to: null });
    expect(areaNextStep('physical', view).text).toBe('Log what you do today.');
    // With one tap (a suggested ranking), the rank still moves with what is logged.
    const tapped = lifePlanView({ checks: [onboard], areas: { checkId: 'a1', at: onboard.at, inputs: { order: ['emotional'], struggle: {} } }, summary: null, checkCount: 1, dayOf: day });
    expect(areaNextStep('physical', tapped, [], 'Fitness').text).toBe('Log in Fitness today. Its rank moves with what you log.');
  });
});

describe('Start here', () => {
  it('is nothing without a plan', () => {
    const none = lifePlanView({ checks: [], areas: null, summary: null, checkCount: 0, dayOf: day });
    expect(startHere(none, [], () => true)).toBeNull();
  });
  it('names the area ranked first, the reason that says most, its next step and where it opens', () => {
    const s = startHere(view, [], on(['mood', 'life']))!;
    expect(s.area).toBe('emotional');
    expect(s.lead).toBe(view.areas[0]!.lead);
    expect(s.home).toEqual(AREA_HOME.emotional);
    expect(s.homeName).toBe('Mood');
    expect(s.line).toBe('Start with Emotional. Next step up for Friends: Pride.');
  });
  it('falls back to where the area opens when its own app is off, and never links an app that is off', () => {
    expect(startHere(view, [], on(['life']))!.home).toEqual({ app: 'life', path: '/life' });
    expect(startHere(view, [], on([]))!.home).toBeNull();
    // Physical first, its own app off: the next step never names Fitness.
    const body = lifePlanView({ checks: [onboard], areas: { checkId: 'a1', at: onboard.at, inputs: { order: [...LIFE_AREA_ORDER], struggle: { physical: 5 } } }, summary: null, checkCount: 1, dayOf: day });
    expect(startHere(body, [], on(['life']))!.next.text).toBe('Log what you do today.');
    expect(startHere(body, [], on(['fitness']))!.next.text).toBe('Log in Fitness today.');
  });
  it('shows on Home only while Life or the area’s own app is on', () => {
    expect(startHereOnHome('financial', on(['life']))).toBe(true);
    expect(startHereOnHome('financial', on(['finance']))).toBe(true);
    expect(startHereOnHome('financial', on(['mood', 'stress']))).toBe(false);
  });
  it('lives in the five home apps, each a real app', () => {
    expect(LIFE_AREA_ORDER.map((a) => appNameOf(AREA_HOME[a].app))).toEqual(['Fitness', 'Finance', 'Stress', 'Mood', 'Mindfulness']);
    // Each panel is drawn on its app's own path, the one the Start here link opens.
    for (const a of LIFE_AREA_ORDER) expect(MODULES.find((m) => m.key === AREA_HOME[a].app)?.path).toBe(AREA_HOME[a].path);
    expect(appNameOf('nothing')).toBeNull();
  });
  it('each screen that is an area’s home draws its panel, and nothing else does', () => {
    const screen = { physical: 'Fitness', financial: 'Finance', mental: 'Stress', emotional: 'Mood', spiritual: 'Mindful' } as const;
    for (const a of LIFE_AREA_ORDER) {
      const src = readFileSync(new URL(`../../../apps/web/src/screens/${screen[a]}.tsx`, import.meta.url), 'utf8');
      expect(src).toContain(`<AreaPanelSlot area="${a}" />`);
      // After the screen's numbers (By period) and before Emerging.
      expect(src.indexOf('<PeriodPanel')).toBeLessThan(src.indexOf('<AreaPanelSlot'));
      expect(src.indexOf('<AreaPanelSlot')).toBeLessThan(src.indexOf('<EmergenceSlot'));
    }
  });
});

describe('where it lives in the code', () => {
  it('is a subpath export in the engine’s chunk that nothing in the barrel imports', () => {
    const barrel = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(barrel).not.toMatch(/lifePlanAreas/);
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { exports: Record<string, string> };
    expect(pkg.exports['./lifePlanAreas']).toBe('./src/lifePlanAreas.ts');
    const vite = readFileSync(new URL('../../../apps/web/vite.config.ts', import.meta.url), 'utf8');
    expect(vite).toMatch(/lifePlanAreas\.ts'\)\) return 'shared-life-plan'/);
  });
  it('words a person reads stay plain: no cause, no blame, no claim', () => {
    const src = readFileSync(new URL('./lifePlanAreas.ts', import.meta.url), 'utf8');
    const strings = [...src.matchAll(/`([^`]*)`|'([^'\n]*)'/g)].map((m) => m[1] ?? m[2] ?? '').join(' ');
    expect(strings).not.toMatch(/\b(because of|causes?|fail(ed|ing)?|should|must|guarantee|cure)\b/i);
  });
});
