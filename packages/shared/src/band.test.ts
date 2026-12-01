import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  areasFromBand,
  BAND_AREAS,
  BAND_KEYS,
  BAND_RANK_REASON,
  BAND_SETS,
  bandBaseLine,
  bandFinding,
  bandFocus,
  bandIndex,
  bandLaterLine,
  bandMarkerKeys,
  bandOpenWhy,
  bandPickKeys,
  bandPicksProblem,
  bandPlanLine,
  bandRevealKeys,
  bandStartLine,
  bandWordKeys,
  bankFor,
  closeBehindLine,
  closerToLabel,
  FEELING_ORDER,
  FEELINGS,
  focusIsBand,
  HEAVY_FEELINGS,
  isBandKey,
  MARKER_ORDER,
  markerLabel,
  mostKeys,
  parseBandPicks,
  planFromBand,
  pruneBandDraft,
  revealOpener,
  revealOpenerHeavy,
  scoreBand,
  setKey,
  setScores,
  situationBands,
  situationShown,
  slotOf,
  TOP_BANDS,
  WORD_ORDER,
  type BandDraft,
  type BandPicks,
  type BankKey,
  type FeelingKey,
  type SetNumber,
  type SetPick,
  type WordPicks,
  answerFinding,
  BAND_SCALE,
  bandAnswersProblem,
  CARRY_MAX,
  carryLines,
  carryQuestionKey,
  carryQuestionKeys,
  cleanOwnInsecurity,
  EMPTY_ANSWERS,
  isCarryKey,
  ownInsecurityProblem,
  PAIR_LAYOUT,
  pairBands,
  pairsShown,
  parseBandAnswers,
  pruneAnswersDraft,
  readAnswersDraft,
  revealWords,
  RULE2_CLEAR,
  scaleBands,
  scoreAnswers,
  type AnswersDraft,
  type BandAnswers,
  type ScaleValue,
} from './band';
import { EQ_SCALE } from './discover';
import type { RelationshipKey } from './core';
import { LIFE_AREA_ORDER } from './life';
import { areaInputsProblem, areaPriority, areasOfPillar, lifePlanProgress, lifePlanView, movementBetween, parseAreaInputs, rankSaysWhy } from './lifePlan';
import type { PlanCheck } from './lifePlan';
import { areaNextStep, areaPillarSteps } from './lifePlanAreas';
import { areaFilledLine, areasFilled, areasHint } from './lifePlanMap';
import { lifePlanForAi, lifePlanForCoach, reviewPlanFor } from './lifePlanWords';
import { BAND_MARKER_OPTIONS, dataTableByKey, TABLE_SWITCHES } from './dataTables';
import { DEFAULT_REAL_DAY, routineFor, type Placement } from './session';
// The words live in the Worker only (the founder's table says "Do not Share elsewhere"); the test reads them from there.
import { BAND_WORD_BY_KEY, BAND_WORDS } from '../../../apps/api/src/bandWords';

// The band finder's model (2026-12-01, round 12, workflow B): B-CONTRACT.md section 3's cases, each with its expected result, then a seeded
// simulation of the scoring, then the guards the band adds to the life plan's files (section 5).

const SL: RelationshipKey = 'servant_leader';
const FR: RelationshipKey = 'friendship';
const FA: RelationshipKey = 'parent_child';
const LO: RelationshipKey = 'lover_partner';
const YO: RelationshipKey = 'self';
const TE: RelationshipKey = 'guru';
const FT: RelationshipKey = 'divine';

const sets = (...rows: [SetNumber, RelationshipKey, RelationshipKey][]): SetPick[] => rows.map(([n, most, least]) => ({ n, most, least }));
const words = (most: [RelationshipKey, RelationshipKey], least: [RelationshipKey, RelationshipKey]): WordPicks => ({ most, least });

/** Priya, 29 (plan-final section 3): Family by a clear lead. */
const PRIYA_SETS = sets([1, LO, SL], [2, FA, FR], [3, FA, TE], [4, FT, YO], [5, YO, SL], [6, FR, TE], [7, FA, SL]);
const PRIYA: BandPicks = { sets: PRIYA_SETS, words: words([FA, LO], [TE, SL]), situation: { most: FA, least: FT }, feeling: null };
/** Teachers leads the sets by three and the situation agrees: a clear Teachers lead, which needs the feeling tap. */
const GURU_SETS = sets([1, FR, SL], [2, YO, FA], [3, TE, LO], [4, YO, LO], [5, TE, SL], [6, TE, FR], [7, FA, SL]);
const GURU: Omit<BandPicks, 'feeling'> = { sets: GURU_SETS, words: words([YO, FR], [SL, LO]), situation: { most: TE, least: FA } };

describe('the band finder: keys and layout', () => {
  it('reads the seven bands bottom to top, through own keys only', () => {
    expect(BAND_KEYS).toEqual([SL, FR, FA, LO, YO, TE, FT]);
    expect(BAND_KEYS.map(bandIndex)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const k of BAND_KEYS) expect(isBandKey(k)).toBe(true);
    for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty', '', 'Family', 3, null, undefined, ['self'], { self: 1 }]) expect(isBandKey(bad), String(bad)).toBe(false);
    expect(TOP_BANDS).toEqual([TE, FT]);
  });

  it('lays the seven sets out so each band shows three times and every pair meets once, the lowest band first in three of seven (12)', () => {
    const count: Record<string, number> = {};
    const pairs = new Set<string>();
    for (const s of BAND_SETS) {
      expect(new Set(s.bands).size).toBe(3);
      for (const b of s.bands) count[b] = (count[b] ?? 0) + 1;
      for (const a of s.bands) for (const b of s.bands) if (a < b) {
        expect(pairs.has(`${a}|${b}`), `${a} and ${b} meet twice`).toBe(false);
        pairs.add(`${a}|${b}`);
      }
    }
    for (const b of BAND_KEYS) expect(count[b], b).toBe(3);
    expect(pairs.size).toBe(21);
    expect(BAND_SETS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const lowestFirst = BAND_SETS.filter((s) => s.bands[0] === [...s.bands].sort((a, b) => bandIndex(a) - bandIndex(b))[0]).length;
    expect(lowestFirst).toBe(3);
    // The Fano layout over the band indexes 1 (red) to 7 (violet).
    const fano = [[1, 2, 4], [2, 3, 5], [3, 4, 6], [4, 5, 7], [5, 6, 1], [6, 7, 2], [7, 1, 3]];
    BAND_SETS.forEach((s, i) => expect(s.bands.map((b) => bandIndex(b) + 1).sort()).toEqual([...fano[i]!].sort()));
  });

  it('turns the bank every other check (11)', () => {
    expect([0, 1, 2, 3].map(bankFor)).toEqual(['a', 'b', 'a', 'b']);
    expect(bankFor(Number.NaN)).toBe('a');
  });

  it('shows the marker lines in a mixed order: never shadow to light or light to shadow (13)', () => {
    for (const b of BAND_KEYS) {
      const order = MARKER_ORDER[b];
      expect([...order].sort()).toEqual([0, 1, 2]);
      expect(order, b).not.toEqual([0, 1, 2]);
      expect(order, b).not.toEqual([2, 1, 0]);
    }
    expect(MARKER_ORDER).toEqual({
      servant_leader: [1, 2, 0], friendship: [2, 0, 1], parent_child: [0, 2, 1], lover_partner: [1, 0, 2], self: [2, 0, 1], guru: [1, 2, 0], divine: [0, 2, 1],
    });
  });

  it('spreads the heavy feelings and keeps the display orders whole', () => {
    expect(HEAVY_FEELINGS).toEqual(['numb', 'hopeless', 'ashamed']);
    expect([...FEELING_ORDER].sort()).toEqual([...FEELINGS].sort());
    expect([...WORD_ORDER].sort()).toEqual([...BAND_KEYS].sort());
    expect(FEELING_ORDER.map((f) => HEAVY_FEELINGS.includes(f))).toEqual([false, true, false, true, false, true, false]);
  });

  it('names a slot with its band as a star, and none for a question every band shares', () => {
    expect(slotOf('r.parent_child.best', FA)).toBe('r.*.best');
    expect(slotOf('m.a.self.2', YO)).toBe('m.a.*.2');
    expect(slotOf('t.b.3.guru', TE)).toBe('t.b.3.*');
    expect(slotOf('w', null)).toBeNull();
    expect(slotOf('r.parent_child.best', YO)).toBeNull();
  });

  it('agrees with the words bank in the Worker, key for key (14)', () => {
    for (const bank of ['a', 'b'] as const) {
      // Rule 2 (round 12 C, 2026-12-01): 93 pick keys (the pairs, the scale, the direct questions, the band list and what you carry joined
      // the sets, the words, the situation and the feeling), and 177 in all with the Journal's questions for what you carry.
      expect(bandPickKeys(bank)).toHaveLength(93);
      expect(bandWordKeys(bank)).toHaveLength(177);
      expect(new Set(bandWordKeys(bank)).size).toBe(177);
      for (const k of bandWordKeys(bank)) expect(BAND_WORD_BY_KEY[k], k).toBeDefined();
      for (const s of BAND_SETS) for (const b of s.bands) expect(BAND_WORD_BY_KEY[setKey(bank, s.n, b)]!.band).toBe(b);
    }
    // Every set line of the bank sits in its set's row; every feeling of the bank is one of FEELINGS.
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('t.'))) {
      const [, , n, band] = w.key.split('.');
      expect(BAND_SETS[Number(n) - 1]!.bands, w.key).toContain(band);
    }
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('f.'))) expect(FEELINGS, w.key).toContain(w.key.slice(2));
    expect(bandRevealKeys(FA)).toEqual(['r.parent_child.best', 'r.parent_child.catch', 'r.parent_child.way']);
    expect(bandMarkerKeys('b', YO)).toEqual(['m.self', 'm.b.self.0', 'm.b.self.1', 'm.b.self.2']);
  });
});

describe('the band finder: one check of the picks (10)', () => {
  const ok = { ...PRIYA };
  it('takes good picks and drops a feeling they do not need (5)', () => {
    expect(bandPicksProblem(ok)).toBeNull();
    expect(parseBandPicks({ ...ok, feeling: 'hopeless' })!.feeling).toBeNull();
    expect(parseBandPicks({ ...ok, sets: [...PRIYA_SETS].reverse() })!.sets.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('refuses each wrong pick in its own words', () => {
    expect(bandPicksProblem(null)).toBe('Send your picks.');
    expect(bandPicksProblem([ok])).toBe('Send your picks.');
    const setsWrong = 'Answer all seven sets: one line most like you and one least like you.';
    expect(bandPicksProblem({ ...ok, sets: PRIYA_SETS.slice(0, 6) })).toBe(setsWrong);
    expect(bandPicksProblem({ ...ok, sets: [...PRIYA_SETS.slice(0, 6), { ...PRIYA_SETS[0]! }] })).toBe(setsWrong);
    expect(bandPicksProblem({ ...ok, sets: PRIYA_SETS.map((s, i) => (i === 0 ? { ...s, least: s.most } : s)) })).toBe(setsWrong);
    expect(bandPicksProblem({ ...ok, sets: PRIYA_SETS.map((s, i) => (i === 0 ? { ...s, most: 'constructor' } : s)) })).toBe(setsWrong);
    expect(bandPicksProblem({ ...ok, sets: PRIYA_SETS.map((s, i) => (i === 0 ? { ...s, most: FA } : s)) })).toBe(setsWrong);
    expect(bandPicksProblem({ ...ok, sets: PRIYA_SETS.map((s, i) => (i === 0 ? { ...s, most: [LO] } : s)) })).toBe(setsWrong);
    const wordsWrong = 'Pick two words most like you and two least like you.';
    expect(bandPicksProblem({ ...ok, words: { most: [FA, LO], least: [FA, SL] } })).toBe(wordsWrong);
    expect(bandPicksProblem({ ...ok, words: { most: [FA, FA], least: [TE, SL] } })).toBe(wordsWrong);
    expect(bandPicksProblem({ ...ok, words: { most: [FA], least: [TE, SL] } })).toBe(wordsWrong);
    expect(bandPicksProblem({ ...ok, words: { most: ['constructor', LO], least: [TE, SL] } })).toBe(wordsWrong);
    const sitWrong = 'Pick the response most like you and the one least like you.';
    expect(bandPicksProblem({ ...ok, situation: { most: SL, least: FT } })).toBe(sitWrong);
    expect(bandPicksProblem({ ...ok, situation: { most: FA, least: FA } })).toBe(sitWrong);
    expect(bandPicksProblem({ ...ok, situation: { most: 'constructor', least: FT } })).toBe(sitWrong);
    expect(bandPicksProblem({ ...ok, feeling: 'calm' })).toBe('Pick one of the feelings.');
    expect(bandPicksProblem({ ...ok, feeling: ['numb'] })).toBe('Pick one of the feelings.');
    // A clear Teachers lead with no feeling (4).
    expect(bandPicksProblem({ ...GURU })).toBe('Pick the feeling that comes up most.');
    expect(bandPicksProblem({ ...GURU, feeling: null })).toBe('Pick the feeling that comes up most.');
    expect(bandPicksProblem({ ...GURU, feeling: 'steady' })).toBeNull();
  });
});

describe('the band finder: scoring (3.9)', () => {
  it('Priya: Family by a clear lead (1)', () => {
    expect(situationBands(PRIYA_SETS)).toEqual([FA, LO, FT, FR]);
    expect(situationShown(situationBands(PRIYA_SETS))).toEqual([FR, LO, FA, FT]);
    const sc = scoreBand(PRIYA);
    expect(sc.scores).toEqual({ servant_leader: -3, friendship: 0, parent_child: 4, lover_partner: 1, self: 0, guru: -2, divine: 0 });
    expect(sc.ranking).toEqual([FA, LO, FR, YO, FT, TE, SL]);
    expect(sc.margin).toBe(3);
    expect(sc.clear).toBe(true);
    expect(sc.needsFeeling).toBe(false);
    expect(bandFinding(sc, null)).toEqual({ finding: FA, alternative: null, clear: true, heavy: false, closeBehind: false });
    expect(mostKeys(PRIYA, 'a', FA)).toEqual(['t.a.2.parent_child', 't.a.3.parent_child', 't.a.7.parent_child', 'w.parent_child']);
  });

  it('Priya with the situation on Love: a close call, Love close behind (2)', () => {
    const sc = scoreBand({ ...PRIYA, situation: { most: LO, least: FT } });
    expect(sc.scores[FA]).toBe(3);
    expect(sc.scores[LO]).toBe(2);
    expect(sc.margin).toBe(1);
    expect(sc.clear).toBe(false);
    expect(bandFinding(sc, null)).toEqual({ finding: FA, alternative: LO, clear: false, heavy: false, closeBehind: true });
  });

  it('a clear Teachers lead: Teachers with a steady feeling, the best lower band with a heavy one (3)', () => {
    const sc = scoreBand(GURU);
    expect(sc.ranking[0]).toBe(TE);
    expect(sc.clear).toBe(true);
    expect(sc.needsFeeling).toBe(true);
    expect(bandFinding(sc, 'steady')).toEqual({ finding: TE, alternative: null, clear: true, heavy: false, closeBehind: false });
    const heavy = bandFinding(sc, 'hopeless');
    expect(heavy).toEqual({ finding: YO, alternative: TE, clear: true, heavy: true, closeBehind: false });
    expect(parseBandPicks({ ...GURU, feeling: 'hopeless' })!.feeling).toBe('hopeless');
  });

  it('every set level: the four lowest show, never clear, the lower of the first two below the top (6)', () => {
    const level = sets([1, FR, LO], [2, YO, FR], [3, LO, FA], [4, FT, YO], [5, SL, TE], [6, TE, FT], [7, FA, SL]);
    expect(Object.values(setScores(level)).every((v) => v === 0)).toBe(true);
    expect(situationBands(level)).toEqual([SL, FR, FA, LO]);
    const sc = scoreBand({ sets: level, words: words([FA, LO], [TE, YO]), situation: { most: FR, least: SL } });
    expect(sc.clear).toBe(false);
    const f = bandFinding(sc, null);
    expect(f.finding).toBe(FR);
    expect(f.alternative).toBe(FA);
    expect(f.closeBehind).toBe(true);
  });

  it('Teachers and Faith first two but not clear: never a top band (7)', () => {
    const top = sets([1, LO, FR], [2, YO, FA], [3, TE, FA], [4, FT, YO], [5, TE, SL], [6, FT, FR], [7, FA, SL]);
    expect(situationBands(top)).toEqual([TE, FT, LO, YO]);
    const sc = scoreBand({ sets: top, words: words([LO, FA], [SL, FR]), situation: { most: TE, least: YO } });
    expect(sc.ranking.slice(0, 2)).toEqual([TE, FT]);
    expect(sc.clear).toBe(false);
    const f = bandFinding(sc, null);
    expect(TOP_BANDS).not.toContain(f.finding);
    expect(f).toEqual({ finding: FA, alternative: LO, clear: false, heavy: false, closeBehind: false });
  });

  it('the held lead: Love two ahead with the situation elsewhere stays Love, with no alternative (8)', () => {
    const love = sets([1, LO, SL], [2, FA, YO], [3, LO, TE], [4, LO, FT], [5, YO, TE], [6, FR, FT], [7, FT, SL]);
    const sc = scoreBand({ sets: love, words: words([FA, FR], [SL, TE]), situation: { most: YO, least: FA } });
    expect(sc.ranking[0]).toBe(LO);
    expect(sc.margin).toBe(2);
    expect(sc.clear).toBe(false);
    expect(bandFinding(sc, null)).toEqual({ finding: LO, alternative: null, clear: false, heavy: false, closeBehind: false });
  });

  it('Faith three ahead on the sets with the situation elsewhere: the close-call rule, not close behind (9)', () => {
    const faith = sets([1, LO, SL], [2, FA, FR], [3, TE, LO], [4, FT, LO], [5, TE, YO], [6, FT, TE], [7, FT, FA]);
    expect(setScores(faith)[FT]).toBe(3);
    expect(situationBands(faith)).toEqual([FT, TE, FA, SL]);
    const sc = scoreBand({ sets: faith, words: words([FA, YO], [TE, LO]), situation: { most: FA, least: SL } });
    expect(sc.ranking[0]).toBe(FT);
    expect(sc.margin).toBe(2);
    expect(sc.clear).toBe(false);
    expect(bandFinding(sc, null)).toEqual({ finding: FA, alternative: YO, clear: false, heavy: false, closeBehind: false });
  });

  it('a tie for first goes to the gift words, then to the lower band, with a margin of 0', () => {
    const tie = sets([1, FR, SL], [2, FA, YO], [3, FA, TE], [4, LO, FT], [5, SL, TE], [6, FR, TE], [7, SL, FT]);
    // Family and Friends lead the sets with 2; the situation lifts Servitude to 2 as well: a three-way tie for first.
    const base = { sets: tie, situation: { most: SL, least: LO } };
    expect(situationBands(tie)).toEqual([FR, FA, SL, LO]);
    const byWords = scoreBand({ ...base, words: words([FA, YO], [SL, LO]) });
    expect(byWords.margin).toBe(0);
    expect(byWords.ranking.slice(0, 2)).toEqual([FA, FR]);
    const level = scoreBand({ ...base, words: words([YO, TE], [SL, LO]) });
    expect(level.ranking.slice(0, 2)).toEqual([FR, FA]);
  });
});

describe('the band finder: a draft keeps nothing the server would refuse (16)', () => {
  const draftOf = (s: SetPick[], sit: Partial<{ most: RelationshipKey; least: RelationshipKey }>, feeling: FeelingKey | null = null, w = words([FA, LO], [TE, SL])): BandDraft => ({
    sets: Object.fromEntries(s.map((p) => [p.n, { most: p.most, least: p.least }])) as BandDraft['sets'],
    words: { most: [...w.most], least: [...w.least] },
    situation: sit,
    feeling,
  });
  it('clears a situation pick once a changed set takes its band out of the four', () => {
    const d = draftOf(PRIYA_SETS, { most: FA, least: FT });
    expect(pruneBandDraft(d).situation).toEqual({ most: FA, least: FT });
    // Set 4 turned round: Faith drops out of the four, so its least pick goes; Family stays in and keeps its most pick.
    const changed = PRIYA_SETS.map((p) => (p.n === 4 ? { ...p, most: YO, least: FT } : p));
    expect(situationBands(changed)).not.toContain(FT);
    expect(pruneBandDraft(draftOf(changed, { most: FA, least: FT })).situation).toEqual({ most: FA });
    // A set not answered yet: no situation pick stays.
    const partial = draftOf(PRIYA_SETS.slice(0, 6), { most: FA, least: FT });
    expect(pruneBandDraft(partial).situation).toEqual({});
  });
  it('drops a feeling once the lead is no longer a top band', () => {
    const d = draftOf(GURU_SETS, { most: TE, least: FA }, 'hopeless', GURU.words);
    expect(pruneBandDraft(d).feeling).toBe('hopeless');
    expect(pruneBandDraft({ ...d, situation: { most: YO, least: FA } }).feeling).toBeNull();
    expect(pruneBandDraft({ ...d, situation: { most: TE } }).feeling).toBeNull();
  });
});

describe('the band finder: the plan a band gives (13)', () => {
  it('works on the band with Yourself alongside, the bands above next and later, the loop back to Love after Faith', () => {
    const family = planFromBand(FA);
    expect(family).toMatchObject({ band: FA, alongside: YO, next: LO, later: [YO, TE, FT, LO], base: [SL, FR], focus: [FA, YO] });
    expect(family.states).toEqual({ servant_leader: 'base', friendship: 'base', parent_child: 'now', lover_partner: 'next', self: 'alongside', guru: 'later', divine: 'later' });
    const yourself = planFromBand(YO);
    expect(yourself).toMatchObject({ alongside: null, next: TE, later: [FT, LO], base: [SL, FR, FA], focus: [YO] });
    expect(yourself.states[LO]).toBe('loop');
    const faith = planFromBand(FT);
    expect(faith).toMatchObject({ next: LO, later: [], base: [SL, FR, FA, TE], focus: [FT, YO] });
    expect(faith.states[LO]).toBe('loop');
    const love = planFromBand(LO);
    expect(love).toMatchObject({ next: YO, later: [TE, FT, LO], base: [SL, FR, FA] });
    expect(love.states[YO]).toBe('alongside');
    expect(Object.values(love.states)).not.toContain('next');
    const servitude = planFromBand(SL);
    expect(servitude).toMatchObject({ next: FR, later: [FA, LO, YO, TE, FT, LO], base: [] });
    // Every state is one word a screen can say.
    for (const b of BAND_KEYS) for (const k of BAND_KEYS) expect(['now', 'alongside', 'next', 'later', 'base', 'loop']).toContain(planFromBand(b).states[k]);
  });

  it('says the plan in words', () => {
    expect(bandPlanLine(planFromBand(FA))).toBe('Work on Family, with Yourself alongside. Love is next.');
    expect(bandPlanLine(planFromBand(SL))).toBe('Work on Servitude, with Yourself alongside. Friends come next.');
    expect(bandPlanLine(planFromBand(YO))).toBe('Work on Yourself. Teachers come next.');
    expect(bandPlanLine(planFromBand(LO))).toBe('Work on Love, with Yourself alongside. Then Yourself becomes your main focus.');
    expect(bandPlanLine(planFromBand(FT))).toBe('Work on Faith, with Yourself alongside. Then the loop back to Love.');
    expect(bandStartLine(planFromBand(FA))).toBe('So we’d start with Family, with Yourself alongside. Then Love.');
    expect(bandStartLine(planFromBand(YO))).toBe('So we’d start with Yourself. Then Teachers.');
    expect(bandStartLine(planFromBand(LO))).toBe('So we’d start with Love, with Yourself alongside. Then Yourself as your main focus.');
    expect(bandStartLine(planFromBand(FT))).toBe('So we’d start with Faith, with Yourself alongside. Then the loop back to Love.');
    expect(bandLaterLine(planFromBand(FA))).toBe('Later: Yourself as your main focus, then Teachers and Faith, and back to Love.');
    expect(bandLaterLine(planFromBand(FT))).toBeNull();
    expect(bandLaterLine(planFromBand(TE))).toBe('Later: the loop back to Love.');
    expect(bandBaseLine(planFromBand(FA))).toBe('Your base: Servitude and Friends.');
    expect(bandBaseLine(planFromBand(SL))).toBeNull();
    for (const b of BAND_KEYS) for (const line of [bandPlanLine(planFromBand(b)), bandStartLine(planFromBand(b)), bandLaterLine(planFromBand(b)) ?? '']) expect(line, b).not.toMatch(/[–—]/);
  });

  it('sets the focus to the band and Yourself, each once', () => {
    expect(bandFocus(FA)).toEqual([FA, YO]);
    expect(bandFocus(YO)).toEqual([YO]);
    expect(focusIsBand([YO, FA], FA)).toBe(true);
    expect(focusIsBand([FA], FA)).toBe(false);
    expect(focusIsBand([FA, YO, YO], FA)).toBe(false);
    expect(focusIsBand([FA, 'constructor'], FA)).toBe(false);
    expect(focusIsBand([YO], YO)).toBe(true);
  });

  it('suggests the five areas from the band, held equal to each pillar’s areas', () => {
    for (const b of BAND_KEYS) expect(BAND_AREAS[b], b).toEqual(areasOfPillar(b));
    expect(Object.fromEntries(BAND_KEYS.map((b) => [b, areasFromBand(b)]))).toEqual({
      servant_leader: ['financial', 'physical', 'mental', 'emotional', 'spiritual'],
      friendship: ['emotional', 'physical', 'mental', 'spiritual', 'financial'],
      parent_child: ['emotional', 'physical', 'mental', 'spiritual', 'financial'],
      lover_partner: ['emotional', 'physical', 'mental', 'spiritual', 'financial'],
      self: ['physical', 'mental', 'spiritual', 'emotional', 'financial'],
      guru: ['mental', 'physical', 'spiritual', 'emotional', 'financial'],
      divine: ['spiritual', 'physical', 'mental', 'emotional', 'financial'],
    });
  });
});

describe('the band finder: the reveal’s and the switch’s words', () => {
  it('names a band by its colour and its name', () => {
    expect(revealOpener(FA)).toBe('Your picks point to the yellow band: Family.');
    expect(revealOpenerHeavy(LO, TE)).toBe('For now, let’s start with the green band: Love. Your picks also leaned toward indigo, Teachers.');
    expect(closeBehindLine(LO)).toBe('Green, Love, is close behind. Either could be you on another day.');
    expect(closerToLabel(LO)).toBe('Closer to green, Love');
  });

  it('opens the finder to everyone only on a rate, once the flow is built and every line is OK (17)', () => {
    const ready = (pilotWithFinding: number, pilotMatches: number, more: Partial<{ flowReady: boolean; wordsOk: number }> = {}) =>
      bandOpenWhy({ flowReady: true, wordsOk: 378, wordsTotal: 378, pilotWithFinding, pilotMatches, ...more });
    expect(ready(30, 8)).not.toBeNull();
    expect(ready(10, 8)).toBeNull();
    expect(ready(10, 7)).not.toBeNull();
    expect(ready(20, 16)).toBeNull();
    expect(ready(9, 9)).not.toBeNull();
    // Light enough for a phone (round 12 C, 2026-12-01, workflow B's settled question): 21 words, 28 while the flow is not on yet.
    const notYet = ready(10, 10, { wordsOk: 377 });
    expect(notYet).toBe('Not yet: every line OK and 8 of 10 pilot people matching. Now 377 of 378 OK, 10 of 10 matching.');
    const words = (t: string | null) => (t ?? '').split(/\s+/).filter(Boolean).length;
    expect(words(notYet)).toBe(21);
    const flowOff = ready(10, 10, { flowReady: false });
    expect(flowOff).toBe('The monthly band check isn’t on yet. Not yet: every line OK and 8 of 10 pilot people matching. Now 378 of 378 OK, 10 of 10 matching.');
    expect(words(flowOff)).toBe(28);
  });

  it('labels the marker as All tables does, never by a step’s name (18)', () => {
    expect(markerLabel(1)).toBe('Step 2 of 3');
    expect(BAND_MARKER_OPTIONS.filter((o) => !o.isNull).map((o) => o.label)).toEqual([markerLabel(0), markerLabel(1), markerLabel(2)]);
    for (const k of ['bandChecks', 'bandStages']) {
      const t = dataTableByKey[k]!;
      expect(t.audience, k).toBe('others');
      expect(t.adminHidden, k).toBeUndefined();
      expect(t.needs, k).toEqual(['tower']);
      expect(t.needsSwitch, k).toBe('band');
      expect(t.remove, k).toBeUndefined();
    }
    expect(TABLE_SWITCHES.band.off).toBe('Take the band finder in the strategy session to see this table.');
  });
});

describe('the band finder: a leaf that holds none of the table’s words (15)', () => {
  const src = readFileSync(new URL('./band.ts', import.meta.url), 'utf8');
  it('imports only core.ts and life.ts', () => {
    const froms = [...src.matchAll(/^import\s[^;]*?from\s+'([^']+)'/gm)].map((m) => m[1]);
    expect(new Set(froms)).toEqual(new Set(['./core.ts', './life.ts']));
    expect(src).not.toMatch(/\bimport\s*\(/);
  });
  it('the barrel files that read it take types only, and nothing in the barrel imports its values', () => {
    for (const f of ['session.ts', 'api.ts']) {
      const body = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');
      for (const line of body.split('\n').filter((l) => /from '\.\/band(\.ts)?'/.test(l))) expect(line, f).toMatch(/^import type /);
    }
    const barrel = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    expect(barrel).not.toMatch(/\.\/band(\.ts)?'/);
  });
  it('carries no line of the words bank', () => {
    const lines = [...new Set(BAND_WORDS.flatMap((w) => [w.text, ...(w.choices ?? []), ...(w.follow ? [w.follow] : [])]).flatMap((t) => t.split(/(?<=[.!?…][’)]?)\s+/u)).filter((s) => s.length >= 20))];
    expect(lines.length).toBeGreaterThan(300);
    for (const l of lines) expect(src.includes(l), l).toBe(false);
  });
  it('has no em or en dash in its words', () => {
    expect(src).not.toMatch(/[–—]/);
  });
});

// ---------------------------------------------------------------------------
// The simulation (3.10). These are model numbers, not people: the pilot is the real measure (the founder's answer 5).
// ---------------------------------------------------------------------------

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
/**
 * A respondent whose pull toward each band falls with the distance from their true band, plus noise drawn fresh for every line they read (the
 * lead's model of 3.10: each screen is read anew).
 */
function respondent(t: RelationshipKey, noise: number, rand: () => number, feeling: FeelingKey = 'steady'): BandPicks {
  const pull = (b: RelationshipKey) => -Math.abs(bandIndex(b) - bandIndex(t)) + (rand() * 2 - 1) * noise;
  const byPull = (list: readonly RelationshipKey[]) =>
    list
      .map((b) => [b, pull(b)] as const)
      .sort((a, b) => b[1] - a[1])
      .map(([b]) => b);
  const picked = BAND_SETS.map((s) => {
    const o = byPull(s.bands);
    return { n: s.n, most: o[0]!, least: o[2]! };
  });
  const all = byPull(BAND_KEYS);
  const w = words([all[0]!, all[1]!], [all[6]!, all[5]!]);
  const four = byPull(situationBands(picked));
  const situation = { most: four[0]!, least: four[3]! };
  const needs = scoreBand({ sets: picked, words: w, situation }).needsFeeling;
  return { sets: picked, words: w, situation, feeling: needs ? feeling : null };
}
/** A respondent who taps at random. */
function randomRespondent(rand: () => number): BandPicks {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
  const two = <T,>(xs: readonly T[]): [T, T] => {
    const a = pick(xs);
    return [a, pick(xs.filter((x) => x !== a))];
  };
  const picked = BAND_SETS.map((s) => {
    const [most, least] = two(s.bands);
    return { n: s.n, most, least };
  });
  const most = two(BAND_KEYS);
  const least = two(BAND_KEYS.filter((b) => !most.includes(b)));
  const [sm, sl] = two(situationBands(picked));
  const p = { sets: picked, words: words(most, least), situation: { most: sm, least: sl } };
  return { ...p, feeling: scoreBand(p).needsFeeling ? 'steady' : null };
}
function run(n: number, seed: number, make: (rand: () => number) => { t: RelationshipKey; picks: BandPicks }) {
  const rand = lcg(seed);
  let exact = 0;
  let within = 0;
  let either = 0;
  let top = 0;
  for (let i = 0; i < n; i++) {
    const { t, picks } = make(rand);
    expect(bandPicksProblem(picks)).toBeNull();
    const f = bandFinding(scoreBand(picks), picks.feeling);
    if (f.finding === t) exact++;
    if (Math.abs(bandIndex(f.finding) - bandIndex(t)) <= 1) within++;
    if (f.finding === t || f.alternative === t) either++;
    if (TOP_BANDS.includes(f.finding)) top++;
  }
  return { exact: exact / n, within: within / n, either: either / n, top: top / n };
}
const anyBand = (rand: () => number) => BAND_KEYS[Math.floor(rand() * 7)]!;

describe('the band finder: a seeded simulation of the scoring (3.10)', () => {
  it('finds the true band almost always when answers are near true (noise 0.5)', () => {
    const r = run(5000, 11, (rand) => {
      const t = anyBand(rand);
      return { t, picks: respondent(t, 0.5, rand) };
    });
    expect(r.exact).toBeGreaterThanOrEqual(0.95);
  });
  it('stays close with noisier answers (noise 1)', () => {
    const r = run(5000, 23, (rand) => {
      const t = anyBand(rand);
      return { t, picks: respondent(t, 1, rand) };
    });
    expect(r.exact).toBeGreaterThanOrEqual(0.7);
    expect(r.within).toBeGreaterThanOrEqual(0.85);
    expect(r.either).toBeGreaterThanOrEqual(0.85);
  });
  it('finds little in random taps, and rarely a top band', () => {
    const r = run(5000, 37, (rand) => ({ t: anyBand(rand), picks: randomRespondent(rand) }));
    expect(r.exact).toBeLessThanOrEqual(0.2);
    expect(r.top).toBeLessThanOrEqual(0.1);
  });
  it('never finds a top band for someone at the top who feels hopeless', () => {
    const r = run(5000, 41, (rand) => {
      const t = rand() < 0.5 ? TE : FT;
      return { t, picks: respondent(t, 0.5, rand, 'hopeless') };
    });
    expect(r.top).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// The guards the band adds to the life plan (section 5)
// ---------------------------------------------------------------------------

const day = (at: string) => at.slice(0, 10);
const AT = '2026-12-01T05:00:00.000Z';
const bandInputs = (band: RelationshipKey) => ({ order: areasFromBand(band), struggle: {}, source: 'band' as const });
const bandView = (band: RelationshipKey, more: Partial<Parameters<typeof lifePlanView>[0]> = {}) =>
  lifePlanView({
    checks: [{ id: 'b1', at: AT, placements: [], band, ranks: null }],
    areas: { checkId: 'b1', at: AT, inputs: bandInputs(band) },
    summary: null,
    checkCount: 1,
    dayOf: day,
    monthly: '2026-12-31',
    ...more,
  });
const fear: Placement = { relationship: FA, core: 250, floor: 100 } as Placement;

describe('the band in the life plan: the five areas (5.1)', () => {
  it('takes an order from the band only with all five', () => {
    expect(areaInputsProblem({ order: areasFromBand(FA), struggle: {}, source: 'band' })).toBeNull();
    expect(areaInputsProblem({ order: areasFromBand(FA), struggle: {}, source: null })).toBeNull();
    expect(areaInputsProblem({ order: ['emotional'], struggle: {}, source: 'band' })).toBe('An order from your band holds all five areas.');
    expect(areaInputsProblem({ order: [], struggle: { physical: 2 }, source: 'band' })).toBe('An order from your band holds all five areas.');
    expect(areaInputsProblem({ order: areasFromBand(FA), struggle: {}, source: 'person' })).toBe('That order did not come from your band.');
    expect(areaInputsProblem({ order: areasFromBand(FA), struggle: {}, source: ['band'] })).toBe('That order did not come from your band.');
    expect(parseAreaInputs({ order: areasFromBand(FA), struggle: {}, source: 'band' })).toEqual(bandInputs(FA));
    expect(parseAreaInputs({ order: areasFromBand(FA), struggle: {} })).toEqual({ order: areasFromBand(FA), struggle: {} });
    expect(parseAreaInputs(JSON.stringify(bandInputs(YO)))!.source).toBe('band');
  });

  it('ranks by the band’s order, says so first, and never as what matters most to the person', () => {
    const ranks = areaPriority({ ...bandInputs(FA), struggle: { financial: 5 } }, { live: { emotional: { score: 90, logged: 2 } } });
    expect([...ranks].sort((a, b) => a.rank - b.rank).map((r) => r.area)).toEqual(areasFromBand(FA));
    for (const r of ranks) {
      expect(r.byBand, r.area).toBe(true);
      expect(r.ordered, r.area).toBeUndefined();
      expect(r.mattersAt, r.area).toBeNull();
      expect(r.parts.matters, r.area).toBe(0);
      expect(r.reasons[0], r.area).toBe(BAND_RANK_REASON);
      expect(rankSaysWhy(r), r.area).toBe(true);
    }
    // The lead is the part that tells; with nothing else to say, the band's own reason.
    expect(ranks.find((r) => r.area === 'financial')!.lead).toBe('You rated it the biggest struggle.');
    expect(areaPriority(bandInputs(FA)).find((r) => r.area === 'mental')!.lead).toBe(BAND_RANK_REASON);
    // An order of the person's own of all five is still theirs.
    const own = areaPriority({ order: areasFromBand(FA), struggle: {} });
    expect(own.every((r) => r.ordered && !r.byBand)).toBe(true);
  });

  it('the life map says the order came from the band', () => {
    const rows = areasFilled({ ...bandInputs(FA), struggle: { physical: 4 } });
    expect(rows.every((r) => r.suggested)).toBe(true);
    expect(areaFilledLine(rows.find((r) => r.area === 'emotional')!)).toBe('1st in the order from your band. Not rated.');
    expect(areaFilledLine(rows.find((r) => r.area === 'physical')!)).toBe('2nd in the order from your band. A big struggle.');
    expect(areasHint(bandInputs(FA))).toBe('Suggested from your band');
    expect(areasHint({ ...bandInputs(FA), struggle: { mental: 3 } })).toBe('Suggested from your band, Mental hardest');
    expect(areasFilled({ order: areasFromBand(FA), struggle: {} }).some((r) => r.suggested)).toBe(false);
  });
});

describe('the band in the life plan: every reader (5.2)', () => {
  it('reads no move across a band check, either way', () => {
    const old: PlanCheck = { at: '2026-11-01T05:00:00Z', placements: [fear] };
    const band: PlanCheck = { at: AT, placements: [], band: FA };
    expect(movementBetween(old, band)).toEqual({ from: old.at, to: band.at, events: [], cleared: [] });
    expect(movementBetween(band, { ...old, at: '2026-12-20T05:00:00Z' }).events).toEqual([]);
    const progress = lifePlanProgress([{ ...band, id: 'b', kind: 'onboard' }, { ...old, id: 'a', kind: 'onboard' }]);
    expect(progress.checks[0]!.band).toBe(FA);
    expect(progress.checks[0]!.moved).toEqual([]);
    expect(progress.checks[1]!).not.toHaveProperty('band');
  });

  it('a band plan carries its band, and its monthly check falls due like any other (workflow C)', () => {
    const v = bandView(FA);
    expect(v.inputs.band).toBe(FA);
    // 2026-12-01, round 12, workflow C (c-shared): the monthly band check is built, so a band plan's next check and due day are the contract's
    // monthly review, else thirty days after the newest check's own day, as for any plan (B's null guard went with C-CONTRACT 5.4).
    expect(v.nextCheck).toBe('2026-12-31');
    expect(v.dueOn).toBe('2026-12-31');
    expect(bandView(FA, { monthly: null }).nextCheck).toBe('2026-12-31');
    expect(v.problems).toEqual([]);
    const plain = lifePlanView({ checks: [{ id: 'a', at: AT, placements: [fear] }], areas: null, summary: null, checkCount: 1, dayOf: day, monthly: '2026-12-31' });
    expect(plain.inputs.band).toBeNull();
    expect(plain.nextCheck).toBe('2026-12-31');
  });

  it('a review says a band check’s ranks, and never compares them with an older check’s', () => {
    const ranksOf = (order: readonly string[]) => order.map((area, i) => ({ area, rank: i + 1, points: 10, struggle: null, score: null })) as never;
    const oldRanks = ranksOf(['physical', 'financial', 'mental', 'emotional', 'spiritual']);
    const checks = [
      { id: 'b', kind: 'onboard', at: '2026-12-10T05:00:00Z', placements: [], band: FA, ranks: ranksOf(areasFromBand(FA)) },
      { id: 'a', kind: 'onboard', at: '2026-11-10T05:00:00Z', placements: [fear], ranks: [{ ...oldRanks[0], points: 30 }, ...oldRanks.slice(1)] },
    ];
    const part = reviewPlanFor(lifePlanProgress(checks), { start: '2026-12-01', end: '2026-12-31' }, day)!;
    // The band check tells (its ranks all share their points); the older check is not its start.
    expect(part.areas.map((a) => [a.area, a.start, a.end])).toEqual(LIFE_AREA_ORDER.map((a) => [a, null, areasFromBand(FA).indexOf(a) + 1]));
    expect(part.moves).toEqual([]);
  });

  it('AI chat and a coach never read the word band, and get no needs or moves from a band plan', () => {
    const ai = lifePlanForAi(bandView(FA), [FA, YO], '2026-12-02')!;
    // fix-b2 (2026-12-01): one neutral line, so AI chat never reads an empty list as "none needs work".
    expect(ai.needsWork).toEqual(['None listed: their newest check doesn’t place any relationship on the map.']);
    expect(ai.moves).toEqual([]);
    expect(JSON.stringify(ai)).not.toMatch(/\bband\b/i);
    expect(ai.areas[0]).toBe('Physical: second of five to work on.');
    const coach = lifePlanForCoach({ checks: [{ id: 'b1', at: AT, placements: [], band: FA }], areas: { checkId: 'b1', at: AT, inputs: bandInputs(FA) }, checkCount: 1, dayOf: day, monthly: '2026-12-31' })!;
    // Workflow C (c-shared, 2026-12-01): a coach reads the band plan's next check again (C-CONTRACT 3.9, 5.4).
    expect(coach.nextCheck).toBe('2026-12-31');
    expect(coach.needsWork).toEqual([]);
    expect(coach.moves).toEqual([]);
    expect(coach.tied).toBe(false);
    // fix-b2: the coach's screen is told there is no map, so it never says nothing drops below Courage.
    expect(coach.mapless).toBe(true);
    expect(JSON.stringify(coach)).not.toMatch(/\bband\b/i);
  });

  it('each area’s pillars say their state in the plan, and the next step is the band’s or Yourself’s task first', () => {
    const v = bandView(FA);
    const steps = areaPillarSteps('emotional', v, []);
    expect(steps.map((s) => [s.relationship, s.state, s.band, s.step])).toEqual([
      [FR, 'band', 'base', 'Your base.'],
      [FA, 'band', 'now', 'Working on now.'],
      [LO, 'band', 'next', 'Next.'],
    ]);
    expect(steps.find((s) => s.relationship === FA)!.way).toEqual({ kind: 'pyramid', to: '/realm/parent_child', lead: '', title: 'Set up its pyramid' });
    expect(steps.find((s) => s.relationship === LO)!.way).toBeNull();
    const ways = [
      { relationship: FR, valueGoal: null, project: { id: 'p1', title: 'Old friends' }, task: { id: 't1', title: 'Text Ravi', doDate: '2026-12-02', dueDate: null } },
      { relationship: FA, valueGoal: null, project: { id: 'p2', title: 'Home' }, task: { id: 't2', title: 'Call Mum', doDate: '2026-12-02', dueDate: null } },
    ];
    expect(areaNextStep('emotional', v, ways, 'Mood')).toEqual({ relationship: FA, text: 'Next for Family: Call Mum', to: '/today?task=t2' });
    // Only Friends has a task: its task, never a next step up from a floor.
    expect(areaNextStep('emotional', v, ways.slice(0, 1), 'Mood').text).toBe('Next for Friends: Text Ravi');
    expect(areaNextStep('emotional', v, [], 'Mood')).toEqual({ relationship: null, text: 'Log in Mood today.', to: null });
    // A pillar set aside stays set aside.
    const away = bandView(FA, { checks: [{ id: 'b1', at: AT, placements: [], band: FA, away: [LO] }] });
    expect(areaPillarSteps('emotional', away, []).find((s) => s.relationship === LO)!.state).toBe('away');
  });
});

describe('the band finder: a band plan’s routine (fix-b1)', () => {
  it('never names the map in a band user’s notes, and keeps the template’s words for everyone else', () => {
    const band = routineFor(DEFAULT_REAL_DAY, 0, ['parent_child', 'self'], [], null, { band: true });
    const plain = routineFor(DEFAULT_REAL_DAY, 0, ['parent_child', 'self'], [], null);
    for (const b of [...band.general, ...band.exceptional]) expect(b.note).not.toMatch(/\bmap\b/i);
    expect(band.general.find((b) => b.key === 'skills')!.note).toBe('A lesson, then a few lines in your journal about how today went.');
    expect(plain.general.find((b) => b.key === 'skills')!.note).toBe('A lesson, then the journal: mood, stress, where you were on the map today.');
    // Only the note changes: the times, the steps and every other block stay the template's.
    expect(band.general.map((b) => ({ ...b, note: '' }))).toEqual(plain.general.map((b) => ({ ...b, note: '' })));
    expect(band.general.filter((b) => b.key !== 'skills')).toEqual(plain.general.filter((b) => b.key !== 'skills'));
    expect(band.exceptional).toEqual(plain.exceptional);
  });
});

// ---------------------------------------------------------------------------
// Rule 2 (round 12, workflow C, 2026-12-01; the founder: "mix and match more types of questions", "questions that directly answer how or
// where a person operates most of the time and where they feel stuck", "insecurities", then "give option to add own insecurities as well").
// The contract's 3.4 cases, then a seeded simulation (3.3). B's rule-1 tests above stay as they are, for the checks made with rule 1.
// ---------------------------------------------------------------------------

type R2 = Omit<BandAnswers, 'carry' | 'feeling' | 'own'>;
/** A rule-2 run from rule-1 picks: the pairs picked by `prefer` (the first of the two it lists higher), the scale and the direct answers. */
function r2(base: Omit<BandPicks, 'feeling'>, prefer: (a: RelationshipKey, b: RelationshipKey) => RelationshipKey, scale: Partial<Record<RelationshipKey, ScaleValue>>, days: RelationshipKey, stuck: RelationshipKey): R2 {
  const pairs = pairsShown(base.sets, base.words, 'a').map((p) => ({ n: p.n, a: p.a, b: p.b, pick: prefer(p.a, p.b) }));
  const bands = scaleBands({ ...base, pairs });
  return { ...base, pairs, scale: bands.map((b) => ({ band: b, v: scale[b] ?? 3 })), days, stuck };
}
const byOrder = (order: RelationshipKey[]) => (a: RelationshipKey, b: RelationshipKey) => (order.indexOf(a) <= order.indexOf(b) ? a : b);
const PRIYA_R2 = r2(PRIYA, byOrder([FA, LO, FT]), { parent_child: 5, lover_partner: 3 }, FA, FA);
const finding2 = (x: R2, feeling: FeelingKey | null = null) => answerFinding(scoreAnswers(x), feeling);

describe('the band finder, rule 2: keys and layout', () => {
  it('lays the three pairs out so each of the top three is in two, line 1 first then line 2, the lower first in two of three (8)', () => {
    const top: RelationshipKey[] = [0, 1, 2].map((i) => BAND_KEYS[i]!);
    for (const band of [0, 1, 2] as const) {
      const mine = PAIR_LAYOUT.filter((l) => l.ranks.includes(band));
      expect(mine).toHaveLength(2);
      expect(mine.map((l) => l.lines[l.ranks.indexOf(band)])).toEqual([1, 2]);
    }
    expect(PAIR_LAYOUT.filter((l) => l.lowerFirst)).toHaveLength(2);
    expect(top).toHaveLength(3);
  });
  it('the scale’s steps are Discover’s own, word for word', () => {
    expect([...BAND_SCALE]).toEqual([...EQ_SCALE]);
  });
  it('reads a carry key through own keys only, and its Journal question beside it', () => {
    expect(isCarryKey('in.parent_child.1')).toBe(true);
    expect(isCarryKey('in.parent_child.3')).toBe(false);
    expect(isCarryKey('in.constructor.1')).toBe(false);
    expect(isCarryKey(['in.self.1'])).toBe(false);
    expect(carryQuestionKey('in.self.2')).toBe('ji.self.2');
    expect(carryQuestionKey('t.a.1.self')).toBeNull();
    expect(carryQuestionKeys()).toHaveLength(14);
  });
  it('the 93 pick keys hold no stem as a constant here (they live in the Worker), and the words bank holds every one', () => {
    for (const bank of ['a', 'b'] as const) for (const k of bandPickKeys(bank)) expect(BAND_WORD_BY_KEY[k], k).toBeDefined();
    const src = readFileSync(new URL('./band.ts', import.meta.url), 'utf8');
    for (const k of ['pr', 'sc', 'd.days', 'd.stuck', 'in', 'in.again']) {
      const text = BAND_WORD_BY_KEY[k]?.text ?? '';
      expect(text.length, k).toBeGreaterThan(5);
      expect(src.includes(text), k).toBe(false);
    }
  });
});

describe('the band finder, rule 2: scoring and the own answer (3.4)', () => {
  it('Priya: the pairs between Family, Love and Faith, the scale on Family and Love, both answers agree (1)', () => {
    expect(pairBands(PRIYA.sets, PRIYA.words)).toEqual([FA, LO, FT]);
    expect(pairsShown(PRIYA.sets, PRIYA.words, 'a').map((p) => [p.a, p.b, p.aKey, p.bKey])).toEqual([
      [FA, LO, 'pr.a.parent_child.1', 'pr.a.lover_partner.1'],
      [FT, FA, 'pr.a.divine.1', 'pr.a.parent_child.2'],
      [LO, FT, 'pr.a.lover_partner.2', 'pr.a.divine.2'],
    ]);
    expect(situationBands(PRIYA.sets)).toEqual([FA, LO, FT, FR]);
    expect(scaleBands(PRIYA_R2)).toEqual([FA, LO]);
    const sc = scoreAnswers(PRIYA_R2);
    expect([sc.scores[FA], sc.scores[LO], sc.scores[FT]]).toEqual([16, 4, 0]);
    expect(sc.margin).toBe(12);
    expect(sc.clear).toBe(true);
    const f = answerFinding(sc, null);
    expect(f).toMatchObject({ finding: FA, alternative: null, agreeWith: 'both', fromOwn: false, ownNamed: null, own: FA });
    expect(revealWords({ ...f, days: FA, stuck: FA }).opener).toBe('Your picks and your own answer both point to the yellow band: Family.');
  });
  it('days and stuck on Love: a clear lead stands, Love is Closer to (2)', () => {
    const x = { ...PRIYA_R2, days: LO, stuck: LO };
    const sc = scoreAnswers(x);
    expect([sc.scores[FA], sc.scores[LO]]).toEqual([14, 6]);
    const f = answerFinding(sc, null);
    expect(f).toMatchObject({ finding: FA, alternative: LO, agreeWith: null, fromOwn: false, closeBehind: false });
    expect(revealWords({ ...f, days: LO, stuck: LO })).toEqual({ opener: 'Your picks point to the yellow band: Family.', own: 'Your own answer was green, Love.' });
  });
  it('a close call where the own answer is lower: the own answer is the finding, the picks’ band the alternative (3)', () => {
    const x = r2({ ...PRIYA, situation: { most: LO, least: FT } }, byOrder([LO, FA, FT]), {}, SL, SL);
    // Pair 2 is Faith against Family: Family. Family and Love end level, so the close call is theirs, and the own answer goes lower.
    const x2: R2 = { ...x, pairs: x.pairs.map((p) => (p.n === 2 ? { ...p, pick: FA } : p)) };
    const sc = scoreAnswers(x2);
    expect(sc.clear).toBe(false);
    const f = answerFinding(sc, null);
    expect(f).toMatchObject({ finding: SL, alternative: FA, fromOwn: true, agreeWith: null });
    expect(revealWords({ ...f, days: SL, stuck: SL }).opener).toBe('Your own answer points to the red band: Servitude. Your picks lean to yellow, Family.');
  });
  it('an own answer of Teachers on a close call: the feeling is asked; named, never Closer to; never named beside a heavy feeling (4)', () => {
    const x = r2({ ...PRIYA, situation: { most: LO, least: FT } }, byOrder([LO, FA, FT]), { lover_partner: 4 }, TE, TE);
    const x2: R2 = { ...x, pairs: x.pairs.map((p) => (p.n === 2 ? { ...p, pick: FA } : p)) };
    const sc = scoreAnswers(x2);
    expect(sc.clear).toBe(false);
    expect(sc.needsFeeling).toBe(true);
    const steady = answerFinding(sc, 'steady');
    expect(TOP_BANDS).not.toContain(steady.finding);
    expect(steady.alternative && TOP_BANDS.includes(steady.alternative)).toBeFalsy();
    expect(steady.ownNamed).toBe(TE);
    const hopeless = answerFinding(sc, 'hopeless');
    expect(hopeless.finding).toBe(steady.finding);
    expect(hopeless.alternative).toBe(steady.alternative);
    expect(hopeless.ownNamed).toBeNull();
  });
  it('a clear Teachers lead with a heavy feeling: the best lower band, Teachers the alternative, a lower own answer named (5)', () => {
    const x = r2(GURU, byOrder([TE, YO, FR]), { guru: 5 }, FA, FA);
    const sc = scoreAnswers(x);
    expect(sc.clear && sc.ranking[0] === TE && sc.needsFeeling).toBe(true);
    const f = answerFinding(sc, 'hopeless');
    expect(f).toMatchObject({ finding: YO, alternative: TE, heavy: true, ownNamed: FA, fromOwn: false });
    expect(revealWords({ ...f, days: FA, stuck: FA })).toEqual({ opener: 'For now, let’s start with the blue band: Yourself. Your picks also leaned toward indigo, Teachers.', own: 'Your own answer was yellow, Family.' });
  });
  it('a held lead (the situation elsewhere) with a lower own answer: the lead stays, the own answer is Closer to (5b)', () => {
    const x = r2({ ...PRIYA, situation: { most: LO, least: FT } }, byOrder([FA, LO, FT]), { parent_child: 4 }, FR, FR);
    const sc = scoreAnswers(x);
    expect(sc.clear).toBe(false);
    expect(sc.margin).toBeGreaterThanOrEqual(RULE2_CLEAR);
    expect(answerFinding(sc, null)).toMatchObject({ finding: FA, alternative: FR, fromOwn: false, agreeWith: null });
  });
  it('one direct answer agrees: the reveal says which, and names the other (5c)', () => {
    const f = finding2({ ...PRIYA_R2, days: FA, stuck: LO });
    expect(f.agreeWith).toBe('days');
    expect(revealWords({ ...f, days: FA, stuck: LO })).toEqual({ opener: 'Your picks and where you spend most of your days both point to the yellow band: Family.', own: 'Where you feel most stuck was green, Love.' });
    const g = finding2({ ...PRIYA_R2, days: LO, stuck: FA });
    expect(g.agreeWith).toBe('stuck');
    expect(revealWords({ ...g, days: LO, stuck: FA })).toEqual({ opener: 'Your picks and where you feel most stuck both point to the yellow band: Family.', own: 'Where you spend most of your days was green, Love.' });
    expect(finding2(PRIYA_R2).agreeWith).toBe('both');
  });
  it('the picks alone (the pilot’s second rate) weigh the direct answers nothing and never reconcile', () => {
    const x = { ...PRIYA_R2, days: SL, stuck: SL };
    const alone = answerFinding(scoreAnswers(x, { direct: false }), null, { reconcile: false });
    expect(alone).toMatchObject({ finding: FA, agreeWith: null, fromOwn: false, ownNamed: null });
  });
  it('a rule-1 check reads B’s opener alone', () => {
    expect(revealWords({ finding: FA, alternative: null, heavy: false, own: null, agreeWith: null, fromOwn: false, ownNamed: null }).opener).toBe('Your picks point to the yellow band: Family.');
  });
});

describe('the band finder, rule 2: one check of the answers (6)', () => {
  const ok = { ...PRIYA_R2, feeling: null, carry: [] as string[] };
  it('takes good answers, keeps own lines cleaned, and drops a feeling not needed', () => {
    expect(bandAnswersProblem(ok)).toBeNull();
    const parsed = parseBandAnswers({ ...ok, feeling: 'steady', carry: ['in.parent_child.1'], own: ['  I feel I am  \n behind  '] });
    expect(parsed?.feeling).toBeNull();
    expect(parsed?.carry).toEqual(['in.parent_child.1']);
    expect(parsed?.own).toEqual(['I feel I am behind']);
    // Faith and Friends end level at 0 with no word for either, so the lower band, Friends, is third.
    expect(carryLines(PRIYA_R2)).toEqual(['in.parent_child.1', 'in.parent_child.2', 'in.lover_partner.1', 'in.lover_partner.2', 'in.friendship.1', 'in.friendship.2']);
  });
  it('refuses each wrong answer in its own words', () => {
    const notShown = { ...ok, pairs: ok.pairs.map((p) => (p.n === 1 ? { ...p, a: SL, b: FA, pick: SL } : p)) };
    expect(bandAnswersProblem(notShown)).toBe('Pick one line in each pair.');
    expect(bandAnswersProblem({ ...ok, pairs: ok.pairs.map((p) => (p.n === 1 ? { ...p, pick: SL } : p)) })).toBe('Pick one line in each pair.');
    expect(bandAnswersProblem({ ...ok, pairs: ok.pairs.slice(0, 2) })).toBe('Pick one line in each pair.');
    expect(bandAnswersProblem({ ...ok, scale: [{ band: SL, v: 3 }, { band: LO, v: 3 }] })).toBe('Say how much each line sounds like you.');
    expect(bandAnswersProblem({ ...ok, scale: [{ band: FA, v: 0 }, { band: LO, v: 3 }] })).toBe('Say how much each line sounds like you.');
    expect(bandAnswersProblem({ ...ok, scale: [{ band: FA, v: 6 }, { band: LO, v: 3 }] })).toBe('Say how much each line sounds like you.');
    expect(bandAnswersProblem({ ...ok, days: 'constructor' })).toBe('Pick where you spend most of your days, and where you feel most stuck.');
    expect(bandAnswersProblem({ ...ok, stuck: [FA] })).toBe('Pick where you spend most of your days, and where you feel most stuck.');
    expect(bandAnswersProblem({ ...ok, carry: ['in.parent_child.1', 'in.parent_child.2', 'in.lover_partner.1', 'in.lover_partner.2'] })).toBe('Pick up to three you carry, or None of these.');
    expect(bandAnswersProblem({ ...ok, carry: ['in.servant_leader.1'] })).toBe('Pick up to three you carry, or None of these.');
    expect(bandAnswersProblem({ ...ok, carry: ['in.servant_leader.1'] }, { lastCarry: ['in.servant_leader.1'] })).toBeNull();
    expect(bandAnswersProblem({ ...ok, carry: ['constructor'] })).toBe('Pick up to three you carry, or None of these.');
    expect(bandAnswersProblem({ ...ok, own: [''] })).toBe('Write a few words first.');
    expect(bandAnswersProblem({ ...ok, own: ['x'.repeat(81)] })).toBe('Keep it to 80 letters or fewer.');
    expect(bandAnswersProblem({ ...ok, own: ['x'.repeat(80)] })).toBeNull();
    expect(bandAnswersProblem({ ...ok, own: ['Same', 'same'] })).toBe('Write each of your own lines once.');
    expect(bandAnswersProblem({ ...ok, carry: ['in.parent_child.1', 'in.parent_child.2'], own: ['One', 'Two'] })).toBe('Pick up to three you carry, or None of these.');
    // B's four first, word for word.
    expect(bandAnswersProblem(null)).toBe('Send your picks.');
    expect(bandAnswersProblem({ ...ok, sets: ok.sets.slice(1) })).toBe('Answer all seven sets: one line most like you and one least like you.');
  });
  it('asks the feeling when the own answer is Teachers or Faith', () => {
    const top = { ...ok, days: FT, stuck: TE };
    expect(bandAnswersProblem(top)).toBe('Pick the feeling that comes up most.');
    expect(bandAnswersProblem({ ...top, feeling: 'steady' })).toBeNull();
  });
  it('one line of the person’s own: 1 to 80 letters, one line, control characters out', () => {
    expect(ownInsecurityProblem('I am not enough')).toBeNull();
    expect(ownInsecurityProblem('   ')).toBe('Write a few words first.');
    expect(ownInsecurityProblem(42)).toBe('Write a few words first.');
    expect(cleanOwnInsecurity('a\u0000b\tc\nd')).toBe('a b c d');
  });
});

describe('the band finder, rule 2: a draft keeps nothing the server would refuse (7)', () => {
  const full = (): AnswersDraft => ({
    ...EMPTY_ANSWERS,
    sets: Object.fromEntries(PRIYA.sets.map((p) => [p.n, { most: p.most, least: p.least }])) as AnswersDraft['sets'],
    words: { most: [...PRIYA.words.most], least: [...PRIYA.words.least] },
    situation: { ...PRIYA.situation },
    pairs: Object.fromEntries(PRIYA_R2.pairs.map((p) => [p.n, { a: p.a, b: p.b, pick: p.pick }])) as AnswersDraft['pairs'],
    scale: { parent_child: 5, lover_partner: 3 },
    days: FA,
    stuck: FA,
    carry: ['in.parent_child.1'],
    own: ['Mine'],
  });
  it('keeps a complete draft whole', () => {
    const d = pruneAnswersDraft(full());
    expect(Object.keys(d.pairs)).toHaveLength(3);
    expect(d.scale).toEqual({ parent_child: 5, lover_partner: 3 });
    expect(d.carry).toEqual(['in.parent_child.1']);
    expect(d.own).toEqual(['Mine']);
    expect(readAnswersDraft(d).base).not.toBeNull();
  });
  it('changing set 1 so the pairs change clears a pick made on another pair, and the scale with it', () => {
    const d = full();
    d.sets[1] = { most: FR, least: SL };
    const p = pruneAnswersDraft(d);
    expect(pairBands(readAnswersDraft(p).sets!, PRIYA.words)).toEqual([FA, FR, FT]);
    expect(p.pairs[1]).toBeUndefined();
    expect(p.pairs[2]?.pick).toBe(FA);
    expect(p.pairs[3]).toBeUndefined();
    expect(p.scale).toEqual({});
    expect(p.carry).toEqual([]);
    expect(p.own).toEqual(['Mine']);
  });
  it('keeps picked and own lines to three in all', () => {
    const d = { ...full(), carry: ['in.parent_child.1', 'in.parent_child.2'], own: ['One', 'Two'] };
    const p = pruneAnswersDraft(d);
    expect(p.carry.length + p.own.length).toBeLessThanOrEqual(CARRY_MAX);
  });
});

// The simulation (3.3). These are model numbers, not people: the pilot is the real measure (the founder's answer 5).
interface SimOpts {
  feeling?: FeelingKey;
  flatter?: number;
  selfNoise?: number;
}
function respondent2(t: RelationshipKey, noise: number, rand: () => number, opts: SimOpts = {}): { a: R2; feeling: FeelingKey | null } {
  const pull = (b: RelationshipKey) => -Math.abs(bandIndex(b) - bandIndex(t)) + (rand() * 2 - 1) * noise;
  const byPull = (list: readonly RelationshipKey[]) =>
    list
      .map((b) => [b, pull(b)] as const)
      .sort((x, y) => y[1] - x[1])
      .map(([b]) => b);
  const picked = BAND_SETS.map((s) => {
    const o = byPull(s.bands);
    return { n: s.n, most: o[0]!, least: o[2]! };
  });
  const all = byPull(BAND_KEYS);
  const w = words([all[0]!, all[1]!], [all[6]!, all[5]!]);
  const pairs = pairsShown(picked, w, 'a').map((p) => ({ n: p.n, a: p.a, b: p.b, pick: pull(p.a) >= pull(p.b) ? p.a : p.b }));
  const four = byPull(situationBands(picked));
  const situation = { most: four[0]!, least: four[3]! };
  const scale = scaleBands({ sets: picked, words: w, situation, pairs }).map((b) => ({ band: b, v: Math.max(1, Math.min(5, Math.round(5 + 2 * pull(b)))) as ScaleValue }));
  const sn = opts.selfNoise ?? noise;
  const flat = opts.flatter ?? 0;
  const self = () =>
    BAND_KEYS.map((b) => [b, -Math.abs(bandIndex(b) - bandIndex(t)) + (rand() * 2 - 1) * sn + (bandIndex(b) > bandIndex(t) ? flat : 0)] as const).sort((x, y) => y[1] - x[1])[0]![0];
  const a: R2 = { sets: picked, words: w, situation, pairs, scale, days: self(), stuck: self() };
  return { a, feeling: scoreAnswers(a).needsFeeling ? (opts.feeling ?? 'steady') : null };
}
function randomRespondent2(rand: () => number): { a: R2; feeling: FeelingKey | null } {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
  const two = <T,>(xs: readonly T[]): [T, T] => {
    const x = pick(xs);
    return [x, pick(xs.filter((y) => y !== x))];
  };
  const picked = BAND_SETS.map((s) => {
    const [most, least] = two(s.bands);
    return { n: s.n, most, least };
  });
  const most = two(BAND_KEYS);
  const least = two(BAND_KEYS.filter((b) => !most.includes(b)));
  const w = words(most, least);
  const pairs = pairsShown(picked, w, 'a').map((p) => ({ n: p.n, a: p.a, b: p.b, pick: rand() < 0.5 ? p.a : p.b }));
  const [sm, sl] = two(situationBands(picked));
  const situation = { most: sm, least: sl };
  const scale = scaleBands({ sets: picked, words: w, situation, pairs }).map((b) => ({ band: b, v: (1 + Math.floor(rand() * 5)) as ScaleValue }));
  const a: R2 = { sets: picked, words: w, situation, pairs, scale, days: pick(BAND_KEYS), stuck: pick(BAND_KEYS) };
  return { a, feeling: scoreAnswers(a).needsFeeling ? 'steady' : null };
}
function run2(n: number, seed: number, make: (rand: () => number) => { t: RelationshipKey; r: { a: R2; feeling: FeelingKey | null } }) {
  const rand = lcg(seed);
  let exact = 0;
  let within = 0;
  let either = 0;
  let top = 0;
  let topOwnAlt = 0;
  for (let i = 0; i < n; i++) {
    const { t, r } = make(rand);
    expect(bandAnswersProblem({ ...r.a, feeling: r.feeling, carry: [] })).toBeNull();
    const f = answerFinding(scoreAnswers(r.a), r.feeling);
    if (f.finding === t) exact++;
    if (Math.abs(bandIndex(f.finding) - bandIndex(t)) <= 1) within++;
    if (f.finding === t || f.alternative === t) either++;
    if (TOP_BANDS.includes(f.finding)) top++;
    if (f.alternative && TOP_BANDS.includes(f.alternative) && f.alternative === f.own && !f.heavy) topOwnAlt++;
  }
  return { exact: exact / n, within: within / n, either: either / n, top: top / n, topOwnAlt };
}

describe('the band finder, rule 2: a seeded simulation (3.3)', () => {
  it('finds the true band almost always when answers are near true (noise 0.5)', () => {
    const r = run2(5000, 33, (rand) => {
      const t = anyBand(rand);
      return { t, r: respondent2(t, 0.5, rand) };
    });
    expect(r.exact).toBeGreaterThanOrEqual(0.95);
    expect(r.topOwnAlt).toBe(0);
  });
  it('stays close with noisier answers (noise 1): the finding or its alternative 0.85 or better, the founder’s floor', () => {
    const r = run2(5000, 33, (rand) => {
      const t = anyBand(rand);
      return { t, r: respondent2(t, 1, rand) };
    });
    expect(r.exact).toBeGreaterThanOrEqual(0.8);
    expect(r.within).toBeGreaterThanOrEqual(0.9);
    expect(r.either).toBeGreaterThanOrEqual(0.85);
    expect(r.topOwnAlt).toBe(0);
  });
  it('own answers that flatter (lean to the bands above) still keep the finding or its alternative at 0.85', () => {
    const r = run2(5000, 29, (rand) => {
      const t = anyBand(rand);
      return { t, r: respondent2(t, 1, rand, { flatter: 0.6 }) };
    });
    expect(r.either).toBeGreaterThanOrEqual(0.85);
  });
  it('finds little in random taps, and rarely a top band', () => {
    const r = run2(5000, 37, (rand) => ({ t: anyBand(rand), r: randomRespondent2(rand) }));
    expect(r.exact).toBeLessThanOrEqual(0.2);
    expect(r.top).toBeLessThanOrEqual(0.1);
  });
  it('never finds a top band for someone at the top who feels hopeless, and never offers a top band as Closer to from the own answer', () => {
    const r = run2(5000, 41, (rand) => {
      const t = rand() < 0.5 ? TE : FT;
      return { t, r: respondent2(t, 0.5, rand, { feeling: 'hopeless' }) };
    });
    expect(r.top).toBe(0);
    expect(r.topOwnAlt).toBe(0);
  });
});

/** The bank and the keys agree for both banks (a compile-time list of the banks, so a third would need a test). */
const _banks: readonly BankKey[] = ['a', 'b'];
void _banks;
