import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_REAL_DAY, ROUTINE_STEPS_MAX, routineFor, sortTasks, type RelationshipKey } from './index';
import { HOLD_GAP_DAYS } from './lifePlan';
import { planFromBand, setKey, type MarkerStep, type SetPick } from './band';
import {
  bandHomeLine,
  bandSideWords,
  bandStateLine,
  CIRCLE_OF,
  circleFrom,
  circleWords,
  dayIndex,
  flipLine,
  flipsBetween,
  followKey,
  isOwnQuestionKey,
  lastTimeLine,
  LOWER_READING,
  lowerReading,
  markerSide,
  MARKER_SIDE_WORDS,
  monthLine,
  MORNING_QS,
  MOVE_GAP_DAYS,
  MOVE_STAY,
  MOVE_YES,
  moveDoneLines,
  moveLeftLine,
  moveOffer,
  moveOfferLine,
  movingLine,
  NIGHT_QS,
  ownQuestionText,
  parseCircle,
  pathMoveWords,
  PRACTICE_MINUTES,
  practiceBandOf,
  practiceLabel,
  questionKeysFor,
  quarterWords,
  reflectionKeysFor,
  reflectionShows,
  reviewPathFor,
  withBandPractice,
  type CircleView,
  type PathCheck,
} from './bandPath';
// The Worker's words bank (a test may read a Worker file, as band.test.ts does): every key this file names must exist there, and no line of
// it may be copied here.
import { BAND_WORD_BY_KEY, BAND_WORDS } from '../../../apps/api/src/bandWords';

// A band's path (2026-12-01, round 12, workflow C; C-CONTRACT 3.5 to 3.10): the circle, moving on, the comparison, the routine's practice,
// the Journal's keys, Home's line, a pillar page's state line and Reviews' path. Rules and the app's own words only.

const SL: RelationshipKey = 'servant_leader';
const FR: RelationshipKey = 'friendship';
const FA: RelationshipKey = 'parent_child';
const LO: RelationshipKey = 'lover_partner';
const YO: RelationshipKey = 'self';
const TE: RelationshipKey = 'guru';
const FT: RelationshipKey = 'divine';
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const src = read('./bandPath.ts');

describe('a leaf that holds none of the table’s words', () => {
  it('imports only core.ts and band.ts at run time, and types', () => {
    const froms = [...src.matchAll(/^import\s(?!type\s)[^;]*?from\s+'([^']+)'/gm)].map((m) => m[1]);
    expect(new Set(froms)).toEqual(new Set(['./core.ts', './band.ts']));
    expect(src).not.toMatch(/\bimport\s*\(/);
  });
  it('every barrel file that names it takes types only, and the barrel never names it', () => {
    const barrel = read('./index.ts');
    expect(barrel).not.toMatch(/\.\/bandPath(\.ts)?'/);
    const files = [...barrel.matchAll(/^export \* from '\.\/([^']+)'/gm)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(40);
    let named = 0;
    for (const f of files) {
      const body = read(`./${f}`);
      for (const line of body.split('\n').filter((l) => /from '\.\/bandPath(\.ts)?'/.test(l))) {
        named++;
        expect(line, f).toMatch(/^(import|export) type /);
      }
    }
    // coaching.ts, home.ts and periods.ts read its types (2026-12-01).
    expect(named).toBeGreaterThanOrEqual(3);
  });
  it('is exported as its own subpath, in the band finder’s chunk', () => {
    const pkg = JSON.parse(read('../package.json')) as { exports: Record<string, string> };
    expect(pkg.exports['./bandPath']).toBe('./src/bandPath.ts');
    expect(read('../../../apps/web/vite.config.ts')).toContain("if (id.includes('/packages/shared/src/bandPath.ts')) return 'shared-band';");
  });
  it('carries no line of the words bank', () => {
    const lines = [...new Set(BAND_WORDS.flatMap((w) => [w.text, ...(w.choices ?? []), ...(w.follow ? [w.follow] : [])]).flatMap((t) => t.split(/(?<=[.!?…][’)]?)\s+/u)).filter((s) => s.length >= 20))];
    expect(lines.length).toBeGreaterThan(300);
    for (const l of lines) expect(src.includes(l), l).toBe(false);
  });
  it('holds its copies equal to the barrel’s own numbers', () => {
    expect(MOVE_GAP_DAYS).toBe(HOLD_GAP_DAYS);
    const r = routineFor(DEFAULT_REAL_DAY, 0, [FA, YO], [], null, { band: true, practice: practiceLabel(FA) });
    const m = r.general.find((b) => b.key === 'morning')!;
    expect(m.minutes![m.steps.indexOf(practiceLabel(FA))]).toBe(PRACTICE_MINUTES);
    // A morning one short of the most takes the practice; a full one never does.
    const nine = [{ key: 'morning', steps: Array.from({ length: ROUTINE_STEPS_MAX - 1 }, (_, i) => `Step ${i}`) }];
    expect(withBandPractice(nine, FA)[0]!.steps).toHaveLength(ROUTINE_STEPS_MAX);
    const full = [{ key: 'morning', steps: Array.from({ length: ROUTINE_STEPS_MAX }, (_, i) => `Step ${i}`) }];
    expect(withBandPractice(full, FA)[0]!.steps).toEqual(full[0]!.steps);
  });
});

describe('the marker as a side', () => {
  it('reads the three steps as the shadow side, turning and the light side', () => {
    expect([0, 1, 2].map((s) => markerSide(s as MarkerStep))).toEqual(['shadow', 'turning', 'light']);
    expect(MARKER_SIDE_WORDS).toEqual({ shadow: 'on the shadow side', turning: 'turning', light: 'on the light side' });
  });
});

const ZERO = { see: 0, notice: 0, practise: 0, live: 0 };
const OFF = { notice: false, practise: false };
const full = (): CircleView => circleFrom({ see: 2, notice: 7, practise: 10, live: 10 }, {}, OFF).view;

describe('the circle', () => {
  it('starts with a slice filled, since the session counts toward See it', () => {
    const { view, best, rose } = circleFrom({ ...ZERO, see: 1 }, {}, OFF);
    expect(view.share).toBeCloseTo(1 / 8);
    expect(best).toEqual({ see: 1, notice: 0, practise: 0, live: 0 });
    expect(rose).toBe(true);
    expect(circleWords(view.share)).toBe('Your circle has started.');
  });
  it('never goes down: a count under the best kept keeps the best', () => {
    const { view, rose, best } = circleFrom({ see: 1, notice: 2, practise: 0, live: 1 }, { see: 2, notice: 5, practise: 4, live: 3 }, OFF);
    expect(rose).toBe(false);
    expect(best).toEqual({ see: 2, notice: 5, practise: 4, live: 3 });
    expect(view.quarters.map((q) => q.done)).toEqual([2, 5, 4, 3]);
  });
  it('rises when a count passes the best, never past a quarter’s size', () => {
    const r = circleFrom({ see: 9, notice: 3, practise: 0, live: 11 }, { see: 2, notice: 1 }, OFF);
    expect(r.rose).toBe(true);
    expect(r.best).toEqual({ see: 2, notice: 3, practise: 0, live: 10 });
  });
  it('leaves a quarter whose app is off out of the share, and says so', () => {
    const r = circleFrom({ see: 2, notice: 0, practise: 0, live: 0 }, {}, { notice: true, practise: false });
    expect(r.view.quarters.find((q) => q.key === 'notice')!.off).toBe(true);
    expect(r.view.share).toBeCloseTo(1 / 3);
    expect(circleFrom({ see: 2, notice: 0, practise: 10, live: 10 }, {}, { notice: true, practise: false }).view.full).toBe(true);
  });
  it('says the share in whole quarters', () => {
    expect([0, 0.24, 0.25, 0.5, 0.74, 0.75, 1].map(circleWords)).toEqual([
      'Your circle has started.',
      'Your circle has started.',
      'Your circle is a quarter full.',
      'Your circle is half full.',
      'Your circle is half full.',
      'Your circle is three quarters full.',
      'Your circle is full.',
    ]);
  });
  it('reads a kept best through own keys, whole numbers only, never past a quarter’s size', () => {
    expect(parseCircle('{"see":2,"notice":3.5,"practise":-1,"live":40,"constructor":5}')).toEqual({ see: 2, live: 10 });
    expect(parseCircle({ notice: 4 })).toEqual({ notice: 4 });
    expect(parseCircle('not json')).toEqual({});
    expect(parseCircle(null)).toEqual({});
    expect(parseCircle('[1,2]')).toEqual({});
    expect(CIRCLE_OF).toEqual({ see: 2, notice: 7, practise: 10, live: 10 });
  });
  it('names each quarter and what fills it, the band’s name in Live it', () => {
    expect(quarterWords('see', FA).name).toBe('See it');
    expect(quarterWords('live', FA).how).toBe('Tasks you tick in Family.');
  });
});

/** A confirmed, marked check. */
const chk = (id: string, day: string, marker: MarkerStep | null, band: RelationshipKey = FA, stageId: string | null = 's1', confirmed: RelationshipKey | null = band): PathCheck => ({
  id,
  at: `${day}T05:00:00.000Z`,
  day,
  kind: 'monthly',
  confirmed,
  marker,
  stageId,
});
const stage = (relationship: RelationshipKey = FA, offerCheck: string | null = null) => ({ id: 's1', relationship, offerCheck });

describe('moving on (the founder’s answer 4)', () => {
  const light = [chk('c2', '2026-12-22', 2), chk('c1', '2026-12-01', 2)];
  it('offers it once the light side holds on two checks three weeks apart', () => {
    const o = moveOffer(stage(), light, full(), [])!;
    expect(o).toMatchObject({ stageId: 's1', from: FA, to: LO, checkId: 'c2', left: [] });
    expect(moveOfferLine(o)).toBe('Family looks steady now. Move on to Love?');
    expect(moveLeftLine(o, FA)).toBeNull();
    expect([MOVE_YES, MOVE_STAY]).toEqual(['Yes, move me on', 'Stay here a while']);
  });
  it('waits for three weeks, two light checks in a row and this stage’s own checks', () => {
    expect(moveOffer(stage(), [chk('c2', '2026-12-21', 2), chk('c1', '2026-12-01', 2)], full(), [])).toBeNull();
    expect(moveOffer(stage(), [chk('c2', '2026-12-22', 2), chk('c1', '2026-12-01', 1)], full(), [])).toBeNull();
    expect(moveOffer(stage(), [chk('c2', '2026-12-22', 2), chk('cx', '2026-12-10', 2, FA, 's0'), chk('c1', '2026-12-01', 2)], full(), [])).toBeNull();
  });
  it('a newer check still open or unmarked hides it', () => {
    expect(moveOffer(stage(), [chk('c3', '2026-12-25', null, FA, null, null), ...light], full(), [])).toBeNull();
    expect(moveOffer(stage(), [chk('c3', '2026-12-25', null), ...light], full(), [])).toBeNull();
  });
  it('“Stay here a while” waits for a newer light check', () => {
    expect(moveOffer(stage(FA, 'c2'), light, full(), [])).toBeNull();
    expect(moveOffer(stage(FA, 'c2'), [chk('c3', '2027-01-20', 2), ...light], full(), [])!.checkId).toBe('c3');
  });
  it('goes up the plan, the loop after Faith, and passes over a pillar set aside', () => {
    const at = (band: RelationshipKey, away: RelationshipKey[] = []) => moveOffer(stage(band), [chk('c2', '2026-12-22', 2, band), chk('c1', '2026-12-01', 2, band)], full(), away)?.to ?? null;
    expect(at(FT)).toBe(LO);
    expect(at(LO)).toBe(YO);
    expect(at(YO)).toBe(TE);
    expect(at(FA, [LO])).toBe(YO);
    expect(at(FT, [LO])).toBe(YO);
    expect(at(SL)).toBe(FR);
  });
  it('says what is still open in the circle, never a quarter that is off, and never blocks', () => {
    const half = circleFrom({ see: 2, notice: 4, practise: 10, live: 6 }, {}, { notice: false, practise: false }).view;
    const o = moveOffer(stage(), light, half, [])!;
    expect(o.left).toEqual([{ key: 'notice', more: 3 }, { key: 'live', more: 4 }]);
    expect(moveLeftLine(o, FA)).toBe('Still open in your circle: Notice it, 3 more days; Live it, 4 more tasks. You decide.');
    const off = circleFrom({ see: 2, notice: 0, practise: 10, live: 10 }, {}, { notice: true, practise: false }).view;
    expect(moveOffer(stage(), light, off, [])!.left).toEqual([]);
  });
  it('words the move from the new plan', () => {
    expect(moveDoneLines(FA, LO)).toEqual({ title: 'You moved on to Love', body: 'Family is your base now. Yourself stays alongside.', chat: 'Love opens now. Family is your base, and Yourself stays alongside.' });
    expect(moveDoneLines(FT, LO)).toEqual({ title: 'You’re back at Love', body: 'The loop back to Love starts. Yourself stays alongside.', chat: 'The loop back to Love opens now. Yourself stays alongside.' });
    expect(moveDoneLines(FA, YO)).toEqual({ title: 'You moved on to Yourself', body: 'Family is your base now.', chat: 'Yourself opens now. Family is your base.' });
    // From Yourself, Yourself stays alongside the new band (the new plan's state), so it is never said to be the base.
    expect(moveDoneLines(YO, TE)).toEqual({ title: 'You moved on to Teachers', body: 'Yourself stays alongside.', chat: 'Teachers open now. Yourself stays alongside.' });
    expect(moveDoneLines(TE, FT).body).toBe('Teachers are your base now. Yourself stays alongside.');
    expect(moveDoneLines(LO, YO).chat).toBe('Yourself opens now. Love comes back round later.');
  });
  it('says how they are moving inside the band, and a lower reading kindly', () => {
    expect(movingLine(FA, [chk('c2', '2026-12-22', 1), chk('c1', '2026-12-01', 1)], 's1')).toBe('In Family’s band, turning, for two checks.');
    expect(movingLine(FA, [chk('c2', '2026-12-22', 2), chk('c1', '2026-12-01', 1)], 's1')).toBe('In Family’s band, on the light side.');
    expect(movingLine(FR, [], 's1')).toBe('In Friends’ band.');
    expect(movingLine(YO, [chk('c1', '2026-12-01', 0, YO)], 's1')).toBe('Working on Yourself, on the shadow side.');
    expect(lowerReading([chk('c2', '2026-12-22', 0), chk('c1', '2026-12-01', 1)], 's1')).toBe(true);
    expect(lowerReading([chk('c2', '2026-12-22', 2), chk('c1', '2026-12-01', 1)], 's1')).toBe(false);
    expect(LOWER_READING).toBe('Seeing more of the shadow is part of the work.');
  });
});

describe('the same-bank comparison, two checks apart', () => {
  const sets = (pairs: [number, RelationshipKey, RelationshipKey][]): SetPick[] => pairs.map(([n, most, least]) => ({ n: n as SetPick['n'], most, least }));
  const then = sets([[2, FA, FR], [3, FA, TE], [7, FA, SL]]);
  it('finds a line picked most then and least now, the stage band’s first, at most two', () => {
    const now = sets([[2, YO, FA], [3, LO, FA], [7, FT, FA]]);
    const flips = flipsBetween({ bank: 'a', sets: now }, { bank: 'a', sets: then, at: '2026-11-01T05:00:00Z' }, FA);
    expect(flips).toHaveLength(2);
    expect(flips[0]).toEqual({ key: setKey('a', 2, FA), then: 'most', now: 'least', thenAt: '2026-11-01T05:00:00Z' });
    expect(flipsBetween({ bank: 'b', sets: now }, { bank: 'a', sets: then, at: 'x' }, FA)).toEqual([]);
    expect(flipsBetween({ bank: 'a', sets: then }, { bank: 'a', sets: then, at: 'x' }, FA)).toEqual([]);
  });
  it('says it in the founder’s words', () => {
    expect(flipLine({ then: 'most', now: 'least' }, 'A line of the bank.', 'March')).toBe('In March you picked ‘A line of the bank’ as most like you. Today, least.');
    expect(flipLine({ then: 'least', now: 'most' }, 'A line.', null)).toBe('Earlier this month you picked ‘A line’ as least like you. Today, most.');
    expect(lastTimeLine(FA)).toBe('Last time: yellow.');
  });
});

describe('the routine’s practice, by its label', () => {
  it('labels each band’s practice, and reads a label back', () => {
    expect([practiceLabel(FA), practiceLabel(FR), practiceLabel(TE), practiceLabel(YO)]).toEqual(['Family’s practice', 'Friends’ practice', 'Teachers’ practice', 'Your own practice']);
    for (const r of [SL, FR, FA, LO, YO, TE, FT]) expect(practiceBandOf(practiceLabel(r))).toBe(r);
    expect(practiceBandOf('Three breathing rounds')).toBeNull();
    expect(practiceBandOf('constructor')).toBeNull();
  });
  it('puts it in the general morning at signing, right after the breathing, five minutes; the exceptional morning keeps its own', () => {
    const plain = routineFor(DEFAULT_REAL_DAY, 0, [FA, YO], [], null, { band: true });
    const r = routineFor(DEFAULT_REAL_DAY, 0, [FA, YO], [], null, { band: true, practice: practiceLabel(FA) });
    const m = r.general.find((b) => b.key === 'morning')!;
    expect(m.steps).toEqual(['Mantra, five to ten minutes', 'Three breathing rounds', 'Family’s practice', 'Two minutes of seeing the day go well', 'Ten minutes of movement', 'One page of reading']);
    expect(m.minutes).toEqual([10, 3, 5, 2, 10, 5]);
    expect(r.exceptional).toEqual(plain.exceptional);
    expect(r.general.filter((b) => b.key !== 'morning')).toEqual(plain.general.filter((b) => b.key !== 'morning'));
    // No practice, no change: everyone else's routine is the template's, byte for byte.
    expect(routineFor(DEFAULT_REAL_DAY, 0, [FA], [], null)).toEqual(routineFor(DEFAULT_REAL_DAY, 0, [FA], [], null, { practice: null }));
  });
  it('rewrites a stored morning for a new band: replaces the old label where it stands, removes it, and leaves the rest', () => {
    const blocks = [
      { key: 'morning', steps: ['Mantra', 'Family’s practice', 'Walk'], minutes: [10, 5, 20] },
      { key: 'skills', steps: [], minutes: [] },
    ];
    const toLove = withBandPractice(blocks, LO);
    expect(toLove[0]).toEqual({ key: 'morning', steps: ['Mantra', 'Love’s practice', 'Walk'], minutes: [10, 5, 20] });
    expect(toLove[1]).toBe(blocks[1]);
    expect(withBandPractice(blocks, FA)[0]).toBe(blocks[0]);
    expect(withBandPractice(blocks, null)[0]).toEqual({ key: 'morning', steps: ['Mantra', 'Walk'], minutes: [10, 20] });
    const fresh = withBandPractice([{ key: 'morning', steps: ['Mantra', 'Three breathing rounds', 'Walk'], minutes: [10, 3, 20] }], FA)[0]!;
    expect(fresh).toEqual({ key: 'morning', steps: ['Mantra', 'Three breathing rounds', 'Family’s practice', 'Walk'], minutes: [10, 3, 5, 20] });
    expect(withBandPractice([{ key: 'morning', steps: ['Walk'] }], FA)[0]).toEqual({ key: 'morning', steps: ['Walk', 'Family’s practice'] });
  });
});

describe('By context with a band (3.8)', () => {
  const t = (id: string, relationship: RelationshipKey) => ({ id, relationship, doDate: '2026-12-01', dueDate: null, dueTime: null, priority: null, openKind: null });
  const list = [t('a', LO), t('b', SL), t('c', YO), t('d', FA), t('e', FR)];
  it('puts the band first and Yourself next, then the day’s lead, its second and the focus', () => {
    expect(sortTasks(list, 'context', { lead: SL, second: LO, focus: [FR], band: FA }).map((x) => x.id)).toEqual(['d', 'c', 'b', 'a', 'e']);
    expect(sortTasks(list, 'context', { lead: SL, second: LO, focus: [FR], band: YO }).map((x) => x.id)).toEqual(['c', 'b', 'a', 'e', 'd']);
  });
  it('is unchanged with no band, and in every other sort', () => {
    expect(sortTasks(list, 'context', { lead: SL, second: LO, focus: [FR] }).map((x) => x.id)).toEqual(['b', 'a', 'e', 'c', 'd']);
    expect(sortTasks(list, 'context', { lead: SL, second: LO, focus: [FR], band: null }).map((x) => x.id)).toEqual(['b', 'a', 'e', 'c', 'd']);
    expect(sortTasks(list, 'priority', { lead: SL, band: FA }).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('the Journal’s cards (3.6)', () => {
  it('turns the morning through the band’s six lines, the evening between the band and Yourself', () => {
    expect(dayIndex('2026-01-01')).toBe(0);
    expect(dayIndex('2026-12-01')).toBe(334);
    expect(dayIndex('nope')).toBe(0);
    const k0 = reflectionKeysFor('2026-01-01', FA, 1);
    expect(k0).toEqual({ morning: 'jm.parent_child.1', evening: 'je.parent_child.2', eveningAbout: FA, morningQ: 'jq.m.1', eveningQ: 'jq.n.1' });
    const k1 = reflectionKeysFor('2026-01-02', FA, 1);
    expect(k1).toEqual({ morning: 'jm.parent_child.2', evening: 'je.self.1', eveningAbout: YO, morningQ: 'jq.m.2', eveningQ: 'jq.n.2' });
    expect(reflectionKeysFor('2026-01-07', FA, null).morning).toBe('jm.parent_child.1');
    expect(reflectionKeysFor('2026-01-02', YO, 2)).toMatchObject({ evening: 'je.self.3', eveningAbout: YO });
    // A day before the start still turns (never a negative key).
    expect(reflectionKeysFor('2025-12-31', FA, 0).morning).toBe('jm.parent_child.6');
  });
  it('names only keys the bank holds, and never one of his questions the bank leaves out', () => {
    for (const band of [SL, FR, FA, LO, YO, TE, FT]) {
      for (let d = 0; d < 14; d++) {
        const day = `2026-03-${String(d + 1).padStart(2, '0')}`;
        for (const step of [0, 1, 2, null] as const) {
          const k = reflectionKeysFor(day, band, step);
          for (const key of [k.morning, k.evening, k.morningQ, k.eveningQ]) expect(BAND_WORD_BY_KEY[key], key).toBeTruthy();
          expect(BAND_WORD_BY_KEY[k.evening]!.follow, k.evening).toBeTruthy();
        }
      }
    }
    for (const k of [...MORNING_QS, ...NIGHT_QS]) expect(BAND_WORD_BY_KEY[k]!.skip, k).toBeUndefined();
    const skipped = BAND_WORDS.filter((w) => w.key.startsWith('jq.') && w.skip).map((w) => w.key);
    expect(skipped.length).toBeGreaterThan(0);
    for (const k of skipped) expect([...MORNING_QS, ...NIGHT_QS]).not.toContain(k);
  });
  it('shows the morning card before noon, then only while not answered, and the evening from five', () => {
    const none = { morning: false, evening: false };
    const am = { morning: true, evening: false };
    expect(reflectionShows('09:00', none)).toEqual({ morning: true, evening: false });
    expect(reflectionShows('09:00', am)).toEqual({ morning: true, evening: false });
    expect(reflectionShows('14:00', none)).toEqual({ morning: true, evening: false });
    expect(reflectionShows('14:00', am)).toEqual({ morning: false, evening: false });
    expect(reflectionShows('18:00', am)).toEqual({ morning: false, evening: true });
    expect(reflectionShows('17:00', none)).toEqual({ morning: false, evening: true });
  });
  it('counts one evening line’s shadow choice by week, once the stage is three weeks old', () => {
    const key = 'je.parent_child.2';
    const rows = [
      { day: '2026-11-04', evening_key: key, evening_choice: 1 },
      { day: '2026-11-05', evening_key: key, evening_choice: 1 },
      { day: '2026-11-08', evening_key: key, evening_choice: 0 },
      { day: '2026-11-20', evening_key: key, evening_choice: 2 },
      { day: '2026-11-30', evening_key: key, evening_choice: 1 },
      { day: '2026-11-29', evening_key: 'je.self.1', evening_choice: 1 },
      { day: '2026-10-01', evening_key: key, evening_choice: 1 },
    ];
    expect(monthLine(rows, key, '2026-12-01', 30)).toEqual({ weeks: [2, 0, 0, 1] });
    expect(monthLine(rows, key, '2026-12-01', 20)).toBeNull();
    expect(monthLine(rows.slice(0, 2), key, '2026-12-01', 30)).toBeNull();
  });
});

describe('Your questions (4c, Addendum A1)', () => {
  const base = { band: FA, step: 1 as MarkerStep, mostSelf: false, mostBand: 0, today: '2026-12-01' };
  it('holds five to seven, never twice, three carried lines making seven', () => {
    const none = questionKeysFor({ ...base, carry: [] });
    expect(none).toHaveLength(5);
    expect(none[0]).toBe(followKey('je.parent_child.2'));
    const three = questionKeysFor({ ...base, carry: ['in.parent_child.1', 'in.friendship.2', 'in.servant_leader.1'] });
    expect(three).toHaveLength(7);
    expect(three.slice(0, 3)).toEqual(['ji.parent_child.1', 'ji.friendship.2', 'ji.servant_leader.1']);
    for (const list of [none, three]) expect(new Set(list).size).toBe(list.length);
    // Every key the bank holds: a carried line's question, a follow (an evening line with its `follow`), his questions.
    for (const k of three) {
      if (k.endsWith('.f')) expect(BAND_WORD_BY_KEY[k.slice(0, -2)]?.follow, k).toBeTruthy();
      else expect(BAND_WORD_BY_KEY[k], k).toBeTruthy();
    }
  });
  it('adds the shadow step’s follow and Yourself’s, by what they picked as most like them', () => {
    const k = questionKeysFor({ ...base, carry: [], mostBand: 2, mostSelf: true });
    expect(k).toContain(followKey('je.parent_child.1'));
    expect(k.some((x) => x.startsWith('je.self.') && x.endsWith('.f'))).toBe(true);
    expect(questionKeysFor({ ...base, step: 0, carry: [], mostBand: 3 }).filter((x) => x === followKey('je.parent_child.1'))).toHaveLength(1);
    expect(questionKeysFor({ ...base, band: YO, carry: [], mostSelf: true }).filter((x) => x.startsWith('je.self.'))).toHaveLength(1);
  });
  it('asks about a line of the person’s own in the app’s own words, two a line, and only theirs', () => {
    const own = ['I am too much'];
    const k = questionKeysFor({ ...base, carry: [], own });
    const mine = k.filter(isOwnQuestionKey);
    expect(mine).toHaveLength(2);
    const texts = mine.map((x) => ownQuestionText(x, own));
    expect(texts.every((t) => typeof t === 'string' && t.includes('‘I am too much’'))).toBe(true);
    expect(new Set(texts).size).toBe(2);
    expect(ownQuestionText('own.1.0', own)).toBeNull();
    expect(ownQuestionText('ji.parent_child.1', own)).toBeNull();
    expect(questionKeysFor({ ...base, carry: ['in.parent_child.1', 'in.friendship.1'], own: ['One', 'Two'] })).toHaveLength(7);
    expect(questionKeysFor({ ...base, carry: ['constructor', 'in.nobody.1'] })).toHaveLength(5);
  });
});

describe('Home’s line and a pillar page’s state line', () => {
  const halfFull = { share: 0.5 };
  it('says which card waits, then the circle', () => {
    expect(bandHomeLine(FA, 'evening', halfFull)).toBe('Family: tonight’s reflection is waiting. Your circle is half full.');
    expect(bandHomeLine(FA, 'morning', halfFull)).toBe('Family: this morning’s reflection is waiting. Your circle is half full.');
    expect(bandHomeLine(FA, null, halfFull)).toBe('Family: your circle is half full.');
    expect(bandHomeLine(FA, null, null)).toBe('Family: you’re working on it now.');
  });
  it('says each pillar’s state in one line', () => {
    const plan = planFromBand(FA);
    expect(bandStateLine(plan, FA, 'Turning')).toBe('Working on now, Turning');
    expect(bandStateLine(plan, FA, null)).toBe('Working on now');
    expect(bandStateLine(plan, YO, null)).toBe('Alongside Family');
    expect(bandStateLine(plan, LO, null)).toBe('Next, after Family');
    expect(bandStateLine(plan, SL, null)).toBe('Your base');
    expect(bandStateLine(plan, TE, null)).toBe('Later');
    expect(bandStateLine(planFromBand(FT), LO, null)).toBe('The loop back, after Faith');
  });
});

describe('Reviews’ path (3.10)', () => {
  const dayOf = (at: string) => at.slice(0, 10);
  const month = { start: '2026-12-01', end: '2026-12-31' };
  it('is null when no band check or stage touches the period', () => {
    expect(reviewPathFor([], [], month, dayOf)).toBeNull();
    expect(reviewPathFor([chk('c1', '2026-10-01', 1)], [{ id: 's1', relationship: FA, how: 'finder', startedAt: '2026-10-01T05:00:00Z', endedAt: '2026-10-20T05:00:00Z' }], month, dayOf)).toBeNull();
  });
  it('says the band and side at the start and the end, and every move inside, newest first', () => {
    const stages = [
      { id: 's1', relationship: FA, how: 'finder' as const, startedAt: '2026-11-01T05:00:00Z', endedAt: '2026-12-20T05:00:00Z' },
      { id: 's2', relationship: LO, how: 'moved' as const, startedAt: '2026-12-20T05:00:00Z', endedAt: null, marker: 0 as MarkerStep },
    ];
    const checks = [chk('c3', '2026-12-15', 2), chk('c2', '2026-12-02', 1), chk('c1', '2026-11-01', 0)];
    const p = reviewPathFor(checks, stages, month, dayOf, { earlier: ['2026-12-05'] })!;
    expect(p.start).toEqual({ band: FA, side: 'shadow' });
    expect(p.end).toEqual({ band: LO, side: 'shadow' });
    expect(p.checks).toBe(2);
    expect(p.earlier).toBe(true);
    expect(p.moves.map((m) => m.kind)).toEqual(['moved', 'marker', 'marker']);
    expect(pathMoveWords(p.moves[0]!)).toBe('Moved on from Family to Love.');
    expect(pathMoveWords(p.moves[1]!)).toBe('Family: from turning to the light side.');
    expect(pathMoveWords(p.moves[2]!)).toBe('Family: from the shadow side to turning.');
    expect(bandSideWords(p.start!)).toBe('Family, on the shadow side');
    // Sides only: never a step's name.
    expect(JSON.stringify(p)).not.toMatch(/Worry|Trust|Turning/);
  });
  it('a new band from the finder is a change, the first band none, and the loop says so', () => {
    const stages = [
      { relationship: SL, how: 'finder' as const, startedAt: '2026-12-02T05:00:00Z', endedAt: '2026-12-10T05:00:00Z' },
      { relationship: FR, how: 'picked' as const, startedAt: '2026-12-10T05:00:00Z', endedAt: null },
    ];
    const p = reviewPathFor([], stages, month, dayOf)!;
    expect(p.start).toBeNull();
    expect(p.moves.map((m) => [m.kind, m.band, m.to])).toEqual([['switched', SL, FR]]);
    expect(pathMoveWords(p.moves[0]!)).toBe('Changed from Servitude to Friends.');
    expect(pathMoveWords({ kind: 'moved', band: FT, to: LO })).toBe('Moved on from Faith to the loop back to Love.');
  });
});
