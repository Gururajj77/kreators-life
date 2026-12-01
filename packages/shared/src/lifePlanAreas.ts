import { RELATIONSHIP_BY_KEY, RELATIONSHIPS } from './core.ts';
import type { RelationshipKey } from './core.ts';
import { LIFE_AREA_ORDER, LIFE_AREAS } from './life.ts';
import type { LifeAreaKey } from './life.ts';
import { MODULES } from './modules.ts';
import { placementFlags } from './session.ts';
import { AREA_HOME, AREA_PILLARS, areaHome, levelAbove, rankSaysWhy, rankWord, struggleWord } from './lifePlan.ts';
import type { AreaRank, AreaRankParts, LifePlanView } from './lifePlan.ts';
import { nextStepWords, nowLine, ordinal, wayTaskLink } from './lifePlanMap.ts';
import type { PillarWay } from './lifePlanMap.ts';
// The band finder’s leaf (2026-12-01, round 12): it imports only core.ts and life.ts, so reading it here makes no cycle.
import { BAND_STATE_WORDS, planFromBand } from './band.ts';
import type { BandState } from './band.ts';

// ---------------------------------------------------------------------------
// The five areas in their own apps, and Start here (2026-11-29, the life plan's step 4; the founder: "all areas need to live under respective
// apps for example emotional in mood and financial in finance etc", and he accepted that the ranking moves what Home and Life put first).
// Each area's home app (`AREA_HOME`) shows its rank today, the reason that says most, what the person said, its live score and the pillars
// that hold it up, each with its next step up and the way there; Life opens its five areas with a Start here card for the area ranked first,
// and Home's daily brief carries one line for it. Lists keep LIFE_AREA_ORDER: "first" is a slot of its own, never a new order.
// Pure and tested (lifePlanAreas.test.ts). A subpath export, `@kreators/shared/lifePlanAreas`, in the engine's chunk (`shared-life-plan`): it
// reads the engine, the life map's view and the rest of shared, and nothing in the barrel imports it, so no cycle. The screens are
// components/AreaPanel.tsx (each area's app, Life's Start here and rank tags, Home's line), all reading one query (lib/lifePlanApi.ts).
// ---------------------------------------------------------------------------

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const relName = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const areaName = (a: LifeAreaKey) => LIFE_AREAS[a].name;
/** An app's name ("Mindfulness"), or null for a key that is no app. */
export const appNameOf = (key: string): string | null => MODULES.find((m) => m.key === key)?.name ?? null;

/** True once a check exists: the person has a plan (the strategy session's map, or a monthly check after it). */
export const hasPlan = (view: Pick<LifePlanView, 'checks'> | null | undefined): boolean => Boolean(view && view.checks > 0);
/**
 * Whether today's ranking says anything about the person: at least one area's rank rests on what they said, logged or placed
 * (`rankSaysWhy`). When none does, every area ties and the usual order alone decides, so a screen shows no ordinal for it (2026-11-29).
 */
export const rankTells = (view: Pick<LifePlanView, 'areas'>): boolean => view.areas.some(rankSaysWhy);
/** One area's rank today, or null. */
export const areaRankOf = (view: Pick<LifePlanView, 'areas'>, area: LifeAreaKey): AreaRank | null => view.areas.find((r) => r.area === area) ?? null;
/** The area ranked first today, or null with no ranking. */
export const topArea = (view: Pick<LifePlanView, 'areas'>): AreaRank | null => [...view.areas].sort((a, b) => a.rank - b.rank)[0] ?? null;
/** The small tag beside an area: "First to work on", the life map's own words. */
export const rankTagWords = (rank: number): string => `${cap(rankWord(rank))} to work on`;
/** The panel's line under its title: "Second of your five areas to work on today." */
export const areaRankLede = (rank: number): string => `${cap(rankWord(rank))} of your five areas to work on today.`;

/** The engine's own tie order for the lead (`areaPriority`'s LEAD_TIE): a struggle, then the map, then the score, then the order. */
const LEAD_TIE: readonly (keyof AreaRankParts)[] = ['struggle', 'problems', 'live', 'matters'];
/**
 * Which part the rank's lead line comes from, worked out the way `areaPriority` picks it (the part that adds the most points among those that
 * say something about this area alone, a tie by LEAD_TIE), or null when none does. So a screen leaves out the fact the lead already says.
 */
export function leadPartOf(r: Pick<AreaRank, 'mattersAt' | 'struggle' | 'score' | 'problems' | 'parts'> & { ordered?: boolean }): keyof AreaRankParts | null {
  const telling: (keyof AreaRankParts)[] = [];
  if (r.struggle !== null) telling.push('struggle');
  if (r.score !== null) telling.push('live');
  if (r.problems.length) telling.push('problems');
  // With the person's own order of all five, the order's line leads only when nothing else tells (areaPriority, 2026-12-01).
  if (r.mattersAt && !(r.ordered && telling.length)) telling.push('matters');
  if (!telling.length) return null;
  return telling.reduce((best, t) => (r.parts[t] > r.parts[best] || (r.parts[t] === r.parts[best] && LEAD_TIE.indexOf(t) < LEAD_TIE.indexOf(best)) ? t : best));
}
export interface AreaFact {
  key: 'struggle' | 'matters' | 'score';
  text: string;
}
/**
 * The small facts beside an area's lead line: what the person said (how hard it is, where it sits on what matters most) and its live score
 * when something is logged, never the one the lead already says, so no number or word is said twice.
 */
export function areaFacts(r: AreaRank): AreaFact[] {
  const lead = leadPartOf(r);
  const out: AreaFact[] = [];
  if (r.struggle !== null && lead !== 'struggle') out.push({ key: 'struggle', text: `You said: ${struggleWord(r.struggle).toLowerCase()}` });
  if (r.mattersAt && lead !== 'matters') out.push({ key: 'matters', text: `${ordinal(r.mattersAt)} on what matters to you` });
  // The mean of the logged parts only, so it is named as that and never read as Life's ring for the area (2026-11-29, the step-4 review).
  if (r.score !== null && lead !== 'live') out.push({ key: 'score', text: `From what you logged: ${r.score} of 100` });
  return out;
}

export interface AreaWay {
  /** `task`: its first open task. `project`: a project with no open task. `pyramid`: no project yet. */
  kind: 'task' | 'project' | 'pyramid';
  to: string;
  /** The words before the title ("First task, on Daily: "), or empty. */
  lead: string;
  title: string;
}
export interface AreaPillarStep {
  relationship: RelationshipKey;
  /**
   * `needs`: below Courage. `steady`: placed at Courage or above. `unplaced`: no feeling ticked for it this time. `away`: set aside. `band`: a
   * band plan (2026-12-01, round 12), whose state in the plan is `band`.
   */
  state: 'needs' | 'steady' | 'unplaced' | 'away' | 'band';
  /** On a band plan, the relationship’s state in it (now, alongside, next, later, base, loop), said in words by `BAND_STATE_WORDS`. */
  band?: BandState;
  /** "Now: Fear under stress, Neutrality most days.", or null when it is not on the map. */
  now: string | null;
  /** "Next step up: Desire.", "You are at the top of the map.", "Not on your map this time." or "Set aside for now." */
  step: string;
  /** The way up through its own pyramid, or null (a steady one with no pyramid, one not placed, one set aside). */
  way: AreaWay | null;
}
/** The way up one pillar, from its pyramid (`pillarWays`): its first task, else adding one to its project, else setting it up (only while it needs work). */
function wayOf(k: RelationshipKey, way: PillarWay | null, needs: boolean): AreaWay | null {
  if (way?.task) {
    const link = wayTaskLink(k, way.task);
    return { kind: 'task', to: link.to, lead: link.lead, title: way.task.title };
  }
  if (way?.project) return { kind: 'project', to: `/realm/${k}?add=1`, lead: 'Add a task to: ', title: way.project.title };
  if (way?.valueGoal) return { kind: 'pyramid', to: `/realm/${k}`, lead: 'Value goal: ', title: way.valueGoal.title };
  return needs ? { kind: 'pyramid', to: `/realm/${k}`, lead: '', title: 'Set up its pyramid' } : null;
}
/**
 * The pillars that hold an area up (`AREA_PILLARS`), each with where it is now, its next step up and the way there: the ones below Courage
 * first, in the plan's order to work on them, then the rest in AREA_PILLARS' order. Read from the newest check (`inputs.placements` and
 * `inputs.away`), after the evidence rule, so it says what the life map says.
 */
export function areaPillarSteps(area: LifeAreaKey, view: Pick<LifePlanView, 'problems' | 'inputs'>, ways: readonly PillarWay[] = []): AreaPillarStep[] {
  const mine = AREA_PILLARS[area];
  const needy = view.problems.map((p) => p.relationship).filter((k) => mine.includes(k));
  // The rest keep the seven pillars' own order (Friends, Family, Love), never AREA_PILLARS' (2026-11-29, the step-4 review).
  const at = (k: RelationshipKey) => RELATIONSHIPS.findIndex((r) => r.key === k);
  const order = [...needy, ...mine.filter((k) => !needy.includes(k)).sort((a, b) => at(a) - at(b))];
  const away = view.inputs.away ?? [];
  // A band plan (2026-12-01, round 12, workflow B): no map placements, so each pillar says its state in the plan instead, and the way up
  // shows for the band and Yourself (as for one that needs work) and for any other pillar with a pyramid.
  const plan = view.inputs.band ? planFromBand(view.inputs.band) : null;
  return order.map((k): AreaPillarStep => {
    if (away.includes(k)) return { relationship: k, state: 'away', now: null, step: 'Set aside for now.', way: null };
    if (plan) {
      const state = plan.states[k];
      return { relationship: k, state: 'band', band: state, now: null, step: `${BAND_STATE_WORDS[state]}.`, way: wayOf(k, ways.find((w) => w.relationship === k) ?? null, state === 'now' || state === 'alongside') };
    }
    const p = (view.inputs.placements ?? []).find((x) => x.relationship === k);
    if (!p) return { relationship: k, state: 'unplaced', now: null, step: 'Not on your map this time.', way: null };
    const f = placementFlags(p);
    const needs = needy.includes(k);
    return { relationship: k, state: needs ? 'needs' : 'steady', now: nowLine(f), step: nextStepWords(f.floor), way: wayOf(k, ways.find((w) => w.relationship === k) ?? null, needs) };
  });
}

export interface AreaNext {
  /** The pillar the step is for, or null for a step in the area's own app. */
  relationship: RelationshipKey | null;
  text: string;
  /** Where it opens (Daily, a pillar page), or null when the step is the app itself. */
  to: string | null;
}
/**
 * An area's next step, from the plan's ways: the pillar to work on first (below Courage first) and its first task; one below Courage with no
 * task yet takes its next step up, opening its pillar page; else any pillar's first task, then adding a task to a project; with no pyramid at
 * all, logging in the area's own app (`appName`, null when that app is off).
 */
export function areaNextStep(area: LifeAreaKey, view: Pick<LifePlanView, 'problems' | 'inputs'>, ways: readonly PillarWay[] = [], appName: string | null = null): AreaNext {
  const all = areaPillarSteps(area, view, ways);
  // A band plan (2026-12-01, round 12, workflow B): the band and Yourself first (as the ones that need work), the rest after them, and never
  // the next step up from a floor, since a band plan places nothing on the map.
  const mainNow = (s: AreaPillarStep) => s.band === 'now' || s.band === 'alongside';
  const banded = Boolean(view.inputs.band);
  const steps = banded
    ? [...all.filter((s) => s.state === 'band' && mainNow(s)), ...all.filter((s) => s.state === 'band' && !mainNow(s))]
    : all.filter((s) => s.state === 'needs' || s.state === 'steady');
  const task = (s: AreaPillarStep): AreaNext => ({ relationship: s.relationship, text: `Next for ${relName(s.relationship)}: ${s.way!.title}`, to: s.way!.to });
  const first = steps[0];
  if (first?.way?.kind === 'task') return task(first);
  if (!banded && first?.state === 'needs') {
    const floor = placementFlags((view.inputs.placements ?? []).find((p) => p.relationship === first.relationship)!).floor;
    const up = levelAbove(floor);
    return { relationship: first.relationship, text: up ? `Next step up for ${relName(first.relationship)}: ${up.name}.` : `${relName(first.relationship)} is at the top of the map.`, to: first.way?.to ?? `/realm/${first.relationship}` };
  }
  const withTask = steps.find((s) => s.way?.kind === 'task');
  if (withTask) return task(withTask);
  const withProject = steps.find((s) => s.way?.kind === 'project');
  if (withProject) return { relationship: withProject.relationship, text: `Next for ${relName(withProject.relationship)}: add a task to ${withProject.way!.title}`, to: withProject.way!.to };
  // Once the person put all five in order the rank is theirs and stays (2026-12-01), so only a suggested rank is said to move with a log.
  const tail = (view.inputs.areas?.order.length ?? 0) === LIFE_AREA_ORDER.length ? '' : ' Its rank moves with what you log.';
  return { relationship: null, text: appName ? `Log in ${appName} today.${tail}` : `Log what you do today.${tail}`, to: null };
}

export interface StartHere {
  area: LifeAreaKey;
  rank: AreaRank;
  /** The reason that says most. */
  lead: string;
  next: AreaNext;
  /** Where the area opens for this person (`areaHome`), or null when nothing it lives in is on. */
  home: { app: string; path: string } | null;
  /** That place's name ("Finance"), or null. */
  homeName: string | null;
  /** Home's one line: "Start with Emotional. Next for Family: Call Mum". */
  line: string;
  /** Its first part, "Start with Emotional.", which a phone keeps on a line of its own before the next step (2026-11-30). */
  head: string;
}
/**
 * The Start here slot: the area ranked first today, the reason that says most, its next step and where it opens. Null with no plan, and
 * null when the first place says nothing about the person (`rankSaysWhy`: won by the usual order alone, its reason as true of every area;
 * 2026-11-29, the step-4 review, the rule `appSuggestions` already kept). `isOn` is the person's own apps; the next step names the area's own
 * app only while it is on.
 */
export function startHere(view: Pick<LifePlanView, 'checks' | 'areas' | 'problems' | 'inputs'>, ways: readonly PillarWay[], isOn: (app: string) => boolean): StartHere | null {
  if (!hasPlan(view)) return null;
  const top = topArea(view);
  if (!top || !rankSaysWhy(top)) return null;
  const own = AREA_HOME[top.area].app;
  const next = areaNextStep(top.area, view, ways, isOn(own) ? appNameOf(own) : null);
  const home = areaHome(top.area, isOn);
  const head = `Start with ${areaName(top.area)}.`;
  return { area: top.area, rank: top, lead: top.lead || top.reasons[0] || '', next, home, homeName: home ? appNameOf(home.app) : null, line: `${head} ${next.text}`, head };
}
/** Home shows its Start here line only while Life or the area's own app is on (Home's rule: a widget belongs to its app). */
export const startHereOnHome = (area: LifeAreaKey, isOn: (app: string) => boolean): boolean => isOn('life') || isOn(AREA_HOME[area].app);
