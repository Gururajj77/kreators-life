import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIFE_AREA_ORDER, matchSetup, MODULES, RELATIONSHIPS, setupSwitchable, type RelationshipKey } from './index';
import { AREA_HOME, AREA_PILLARS, appSuggestions, areaPriority, lifePlanView, placementsFromScale, rankSaysWhy } from './lifePlan';
import { areaFacts, areaPillarSteps, rankTells, startHere } from './lifePlanAreas';

// The step-4 review of the life plan (2026-11-29): what each fix holds to, so the same mistake fails a test next time.

const day = (at: string) => at.slice(0, 10);
const all = RELATIONSHIPS.map((r) => r.key);
const web = (path: string) => readFileSync(new URL(`../../../apps/web/src/${path}`, import.meta.url), 'utf8');
const switchable = MODULES.filter((m) => setupSwitchable(m)).map((m) => m.key);

// An older check with no area inputs, all seven placed at Willingness most days and Neutrality under stress, nothing logged: a full tie.
const tied = (() => {
  const scale = { 250: [...all], 310: [...all] } as Record<number, RelationshipKey[]>;
  const check = { id: 'old', kind: 'onboard', at: '2026-10-01T05:00:00Z', placements: placementsFromScale(scale), scale, away: [] as RelationshipKey[] };
  return lifePlanView({ checks: [check], areas: null, summary: null, checkCount: 1, dayOf: day });
})();

describe('a ranking won by the usual order alone is never shown as a priority', () => {
  it('every area ties, so no rank says why, and Start here and the plan’s suggested app both stay quiet', () => {
    expect(tied.checks).toBe(1);
    expect(tied.areas.every((r) => r.points === tied.areas[0]!.points)).toBe(true);
    expect(tied.areas.some(rankSaysWhy)).toBe(false);
    expect(rankTells(tied)).toBe(false);
    expect(startHere(tied, [], () => true)).toBeNull();
    expect(appSuggestions({ setup: { identities: [], goals: [], blockers: [] }, ranks: tied.areas, available: switchable, shown: () => false })).toEqual([]);
  });
  it('one thing said is enough for the ranking to tell, and Start here names a first place that rests on it', () => {
    const ranks = areaPriority({ order: [], struggle: { mental: 5 } });
    expect(rankTells({ areas: ranks })).toBe(true);
    const view = { ...tied, areas: ranks };
    expect(startHere(view, [], () => true)?.area).toBe('mental');
  });
  it('a first place whose reason is as true of every area is not Start here, even while another area says something', () => {
    // Financial rated easy: every other area counts as some struggle, so physical is first by the usual order among four.
    const ranks = areaPriority({ order: [], struggle: { financial: 1 } });
    expect(ranks[0]!.area).toBe('physical');
    expect(rankSaysWhy(ranks[0]!)).toBe(false);
    expect(startHere({ ...tied, areas: ranks }, [], () => true)).toBeNull();
  });
  it('the panel has no ordinal line and Life no rank tags while the ranking does not tell', () => {
    const panel = web('components/AreaPanel.tsx');
    expect(panel).toMatch(/lede=\{rankTells\(view\) \? areaRankLede\(r\.rank\) : undefined\}/);
    expect(panel).toMatch(/hasPlan\(view\) && rankTells\(view\) \? areaRankOf\(view, area\) : null/);
  });
});

describe('the live score is named as what it is', () => {
  it('says it comes from what was logged, so it never reads as Life’s ring for the area', () => {
    const live = areaPriority({ order: [], struggle: {} }, { live: { emotional: { score: 75, logged: 1 } } }).find((r) => r.area === 'emotional')!;
    expect(live.lead).toBe('From the one part you logged this week, your emotional score is 75 of 100.');
    const [r] = areaPriority({ order: ['emotional'], struggle: {} }, { live: { emotional: { score: 75, logged: 2 } } });
    expect(areaFacts(r!).find((f) => f.key === 'score')?.text).toBe('From what you logged: 75 of 100');
    for (const x of areaPriority({ order: [], struggle: {} }, { live: { physical: { score: 40, logged: 2 } } })) expect(x.reasons.join(' ')).not.toMatch(/score this week is/);
  });
});

describe('the pillars under an area keep the seven’s own order', () => {
  it('with none below Courage, emotional lists Friends, Family, Love and mental Yourself, Teachers', () => {
    expect(areaPillarSteps('emotional', tied).map((s) => s.relationship)).toEqual(['friendship', 'parent_child', 'lover_partner']);
    expect(areaPillarSteps('mental', tied).map((s) => s.relationship)).toEqual(['self', 'guru']);
    const at = (k: RelationshipKey) => all.indexOf(k);
    for (const a of LIFE_AREA_ORDER) {
      const keys = areaPillarSteps(a, tied).map((s) => s.relationship);
      expect(keys).toEqual([...AREA_PILLARS[a]].sort((x, y) => at(x) - at(y)));
    }
  });
});

describe('the apps suggested are only what an answer brought', () => {
  const setup = { identities: ['creator'], goals: ['earn'], blockers: [] as string[] };
  it('never offers again an app the setup chat offered for the same answers, though it is hidden now', () => {
    const offered = matchSetup(setup, switchable).apps.map((a) => a.key);
    expect(offered).toContain('army');
    // Without `since` every pick that is hidden comes back (the old way): Army unticked in the chat stood at the top of Apps.
    expect(appSuggestions({ setup, ranks: null, available: switchable, shown: () => false }).map((s) => s.key)).toContain('army');
    expect(appSuggestions({ setup, since: setup, ranks: null, available: switchable, shown: () => false })).toEqual([]);
  });
  it('a changed answer brings only what it gives a new reason', () => {
    const after = { ...setup, goals: ['earn', 'money'] };
    const got = appSuggestions({ setup: after, since: setup, ranks: null, available: switchable, shown: () => false });
    expect(got.map((s) => s.key)).toEqual(['finance']);
    expect(got[0]!.why).toMatch(/money/);
    const before = matchSetup(setup, switchable);
    const was = new Set([...before.apps, ...before.more].map((a) => `${a.key}\n${a.why}`));
    for (const s of got) expect(was.has(`${s.key}\n${s.why}`)).toBe(false);
  });
  it('the plan’s first area still suggests its app, whatever the setup offered', () => {
    const ranks = areaPriority({ order: ['spiritual'], struggle: { spiritual: 5 } });
    expect(appSuggestions({ setup, since: setup, ranks, available: switchable, shown: () => false })).toEqual([{ key: AREA_HOME.spiritual.app, why: 'For Spiritual, your first area to work on.', from: 'plan', basis: 'plan:spiritual' }]);
  });
  it('Apps measures against what the setup chat last saved, Profile against what it opened with and reads no plan', () => {
    const apps = web('screens/Apps.tsx');
    expect(apps).toMatch(/user\.intake\.base \?\? \{ identities: user\.identities, goals: user\.intake\.goals, blockers: user\.intake\.blockers \}/);
    expect(apps).toMatch(/since=\{since\}/);
    const came = web('components/WhatYouCameFor.tsx');
    expect(came).toMatch(/since=\{opened\.current\} plan=\{false\}/);
  });
});

describe('where the parts sit and read', () => {
  it('the suggestions read the one plan query, gated on GET /session, never a second key', () => {
    const src = web('components/AppSuggestions.tsx');
    expect(src).toMatch(/useLifePlan\(/);
    expect(src).not.toMatch(/api\.sessionPlan|\['session', day, 'plan'\]|useQuery\(/);
  });
  it('the plan rests after an ordinary write, like Emerging, and a plan-making write forgets it', () => {
    const q = web('lib/queries.ts');
    expect(q).toMatch(/q\.queryKey\[0\] !== 'insights' && !isLifePlanKey\(q\.queryKey\)/);
    expect(q).toMatch(/isLifePlanKey\(q\.queryKey\), refetchType: 'none'/);
    const api = web('lib/lifePlanApi.ts');
    // Where the reader is `useLifePlan` (the areas' parts), a mount, the tab's focus and a reconnect read the plan again only past its rest or
    // after a read that failed (round 11), never on being marked stale alone: the rule never tests `isInvalidated`, and none of the three is
    // left at its default or at `rested` alone. (The life map's own parts read the same key through `usePlan`, on the same five-minute rest with `readAgain` since 2026-12-01.)
    expect(api).toMatch(/const readAgain = \(q: \{ state: \{ status: string; dataUpdatedAt: number \} \}\) => q\.state\.status === 'error' \|\| rested\(q\);/);
    expect(api).toMatch(/refetchOnMount: readAgain, refetchOnWindowFocus: readAgain, refetchOnReconnect: readAgain \}\)/);
    expect(api).not.toMatch(/refetchOnMount: rested|refetchOnWindowFocus: rested|refetchOnReconnect: rested|isInvalidated \|\|/);
    expect(api.match(/refetchOn(Mount|WindowFocus|Reconnect):/g)).toHaveLength(3);
    // A change on the life map that moves the plan reads the plan on screen again with its answer kept, and drops the kept ones no switched-on
    // read holds; the set-aside switch uses it and never forgets the plan, so the parts above never drop to a skeleton.
    expect(q).toMatch(/export function useRereadLifePlan\(\) \{\n\s*const qc = useQueryClient\(\);\n\s*return \(\) => rereadLifePlan\(qc\);\n\}/);
    expect(q).toMatch(/qc\.removeQueries\(\{ predicate: \(q\) => isLifePlanKey\(q\.queryKey\), type: 'inactive' \}\);\n\s*return qc\.invalidateQueries\(\{ predicate: \(q\) => isLifePlanKey\(q\.queryKey\), refetchType: 'active' \}\);/);
    const panel = web('components/LifeMapPanel.tsx');
    expect(panel).toMatch(/const rereadPlan = useRereadLifePlan\(\);/);
    expect(panel.split('void rereadPlan();')).toHaveLength(2);
    expect(panel).toMatch(/const setAway = useMutation\(/);
    expect(panel).toMatch(/const savePractices/);
    expect(panel.indexOf('void rereadPlan();')).toBeGreaterThan(panel.indexOf('const setAway = useMutation('));
    expect(panel.indexOf('void rereadPlan();')).toBeLessThan(panel.indexOf('const savePractices'));
    expect(panel).not.toMatch(/forgetPlan|useForgetLifePlan/);
    // A write that makes a new plan still forgets the kept one, so the next screen reads the new ranks at once.
    expect(web('screens/SessionChat.tsx')).toMatch(/useRefreshAll\(\{ plan: true \}\)/);
    expect(web('screens/SessionChat.tsx')).toMatch(/void forgetPlan\(\);/);
  });
  it('Home’s line opens where its step is done, as Life’s card does', () => {
    expect(web('components/AreaPanel.tsx')).toMatch(/<Link to=\{s\.next\.to \?\? s\.home\.path\}/);
  });
  it('the rank’s history sits under the rank, before the pillars, and the panel holds about its own height while it loads', () => {
    const panel = web('components/AreaPanel.tsx');
    expect(panel.indexOf('Its rank, check by check')).toBeLessThan(panel.indexOf('The pillars that hold it up</h3>'));
    expect(panel).toMatch(/PANEL_TOP_PX \+ PILLAR_CARD_PX \* AREA_PILLARS\[area\]\.length/);
    expect(panel).toMatch(/shows where your \{meta\.name\.toLowerCase\(\)\} area fits\./);
    expect(panel).toMatch(/if \(!isOn\('life'\)\) return null;/);
  });
  it('Apps hides the suggestions while the hidden apps panel is open, Life’s area foot wraps, and Profile says the goals once', () => {
    expect(web('screens/Apps.tsx')).toMatch(/\{!selecting && !showHidden && since && <AppSuggestions/);
    expect(web('screens/Life.tsx')).toMatch(/mt-xs flex flex-wrap items-center justify-end gap-sm lg:hidden/);
    expect(web('screens/You.tsx')).toMatch(/identityLine\(\{ \.\.\.setup, goals: \[\] \}\)/);
  });
});
