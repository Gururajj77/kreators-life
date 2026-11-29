import { FOCUS_DEFAULTS, focusGoalMet, parseFocusSettings, AMBIENT_SOUNDS, BREAK_BEATS, rulerClamp, rulerIndex, rulerTicks, rulerValueAt } from './index';
import { ladderOptions, projectTasks } from './ladderChoices';
import { parseFaq, MAX_FAQ } from './index';
import { lineForDay, DAILY_LINE_COUNT } from './index';
import { numberValue, computeNumerology, personalCycle, numerologyInsights, nameWords, NUMBER_READINGS, KARMIC_DEBTS, YEAR_THEMES, type NumerologyContext } from './index';
import { MAX_DEVICES } from './index';
import { channelCursor, channelMessageProblem, channelNameProblem, channelSlug, cleanChannelMessage, isNearBottom, MAX_CHANNEL_MESSAGE, MAX_CHANNEL_NAME, mergeChannelLines, unreadLabel, CHANNEL_NEAR_BOTTOM_PX } from './index';
import { GATE_WHEEL, GATE_NAMES, DESIGN_CENTERS, DESIGN_CHANNELS, DESIGN_TYPES, DESIGN_AUTHORITIES, DESIGN_PROFILES, ZODIACS, bodyLongitudes, sunLongitude, moonLongitude, centuriesOf, designMoment, faganBradleyAyanamsa, gateAt, signOf, computeDesign, designChart, analyseDesign, designCompare, designProfile, designInputProblem, parseDesignInput, emptyDesignInput, centerOfGate, type DesignType } from './index';
import { LOVE_KEYS, LOVE_LANGUAGES, LOVE_PAIRS, MIND_SCREENS, TYPE_NAMES, TYPE_SCREENS, analyseLove, analyseMind, analyseType, emptyLoveAnswers, extraComplete, extraHints, extraProgress, extrasForAssistant, extrasProfile, learnedForAssistant, loveRanked, lovePairLines, loveTop, mindBand, parseLoveAnswers, parseMindAnswers, parseTypeAnswers, scoreLove, scoreMind, scoreType, briefFor } from './index';
import { invoiceTotals, tdsGrossupNote } from './index';
import { MONTH_RE, MONTH_TASKS_MAX, monthGrid, monthShift, productPayWays } from './index';
import { nextOccurrence, openDay, parsePriority, parseRepeat, priorityTag, repeatLabel, isTaskSort, sortTasks, type Priority, type Repeat, type RepeatKind } from './index';
import { BADGES as ALL_BADGES, kmLabel, MODULES as MODS, paceLabel, RUN_BADGES, runEntryState, weekStart, weekStreak } from './index';
import { TERMS, termGroups } from './terms.ts';
import { HOW_TO } from './help';
import { earningGuide, nextBadge, unlockFor } from './index';
import { ageOn, birthDateProblem, MIN_AGE, normalizePhone, phoneProblem } from './index';
import { BRAND_SOURCE_KINDS, BRAND_SOURCE_META, PIECE_KINDS, PIECE_META, RESEARCH_KINDS, RESEARCH_META, sourceKindOf, strategyPath, threadOrder, anonAliasFrom, MAX_REPLY_DEPTH } from './index';
import { AWAY_LEVEL, awayPlacement, BAND_STATEMENTS, levelByValue, MAP_LEVEL_WORDS, MAP_LEVELS, OPTIONAL_PILLARS, parseAway, pickFocus, picksOfPlacement, placementFlags, placementFromPicks, priorityOrder, rampTime, readFeelings, feelingsFromModel, feelingsPrompt, RELATIONSHIPS, routineFor, settleScore } from './index';
import { characterHello, characterTitle, INSECURITY_WEIGHTS, mantraLine, scoreOfStars, STAR_WORDS, starsOf, weightWord } from './index';
import { blockMinutes, minutesLabel, parseRoutineBlocks, stepsMinutes } from './index';
import type { Placement } from './index';
import { CARD_GAMES, analyseDiscover, discoverProfile, profileForAssistant, styleHints, DISCOVER_BANK, DISCOVER_CORE_STEPS, DISCOVER_SCENES, EQ_FEELINGS, EQ_PEOPLE, EQ_READING, PUZZLES_SHOWN, discoverComplete, eqComplete, puzzleAt, puzzleSequence, scoreEq, analyseEq, DISCOVER_STATEMENTS, DISCOVER_STEPS, DISCOVER_TRIADS, DISCOVER_WEIGHTS, DISCOVER_WORDS, REWARDS, REWARD_GROUPS, SOCIAL_REWARDS, discoverProgress, emptyDiscoverAnswers, parseDiscoverAnswers, scoreDiscover, trustScore, unlockAt } from './index';
import { FEATURE_FEE_POINTS, isFeatured, parseImageUrls, STORE_STAGE_META, PREOWNED_CONDITION_META } from './index';
import { builtInTemplate, parseReviewPrompts, periodDays, periodFor, periodLabel, periodShift } from './index';
import { MAX_NOT_TO_DO, notToDoStreak, notToDoWeek, shiftDay } from './index';
// Discover's answer keys live on the server only (P138); the tests read the same file the Worker does.
import { DISCOVER_KEYS as K } from '../../../apps/api/src/discoverKeys';
import { AGENT_LIMITS, AGENTS, ASSISTANT_MODELS, centsFrom, creditsFor, FALLBACK_PRICE, isPaidPlan, isCurrency, CURRENCIES, LIVE_CALL_CENTS, messagesFor, PLAN_CURRENCY, planPriceLabel, microsFrom, MODEL_PRICES, PAID_PLANS, PLANS, priceOf, spendSplit, TOPUP_PACKS } from './index';
import { describe, expect, it } from 'vitest';
import { bountyPayout, COMPLEMENTS, dressCodeFor, feeBps, greetingFor, INTEREST_GROUPS, INTERESTS, LADDERS, taskPaceLine, MAX_INTERESTS, MODULE_GROUPS, MODULES, moduleState, nextWeek, passwordProblem, matchCircles, matchScore, money, nudgeFor, rolloutBucket, slotsFor, timeLabel, zonedToUtc } from './index';

describe('money', () => {
  it('fees use integer maths in basis points', () => {
    expect(feeBps(49_900, 500)).toBe(2495);
    expect(feeBps(1, 500)).toBe(0);
    expect(feeBps(333, 500)).toBe(17);
  });
  it('formats currency without floating noise', () => {
    expect(money(123450, 'INR')).toBe('₹1,234.50');
    expect(money(100000, 'INR')).toBe('₹1,000');
    expect(money(-2500, 'USD')).toBe('-$25');
  });
  it('groups rupees in lakh and crore and other currencies in thousands, whatever the runtime', () => {
    expect(money(1_000_000_000, 'INR')).toBe('₹1,00,00,000');
    expect(money(10_000_000, 'INR')).toBe('₹1,00,000');
    expect(money(129_950, 'INR')).toBe('₹1,299.50');
    expect(money(100_000_000, 'USD')).toBe('$1,000,000');
    expect(money(-5, 'INR')).toBe('-₹0.05');
    expect(money(1_000_000)).toBe('₹10,000');
    // A Studio money price typed in rupees is read from its digits: Rs 1,299.50 is 129950 paise.
    expect(typedCents('1,299.50')).toBe(129_950);
    expect(typedCents('₹1,299')).toBe(129_900);
  });
  it('content rewards pay per thousand verified views, never past the cap or below the floor', () => {
    const rule = { ratePerThousand: 10, maxPayoutPoints: 500, minViews: 1000 };
    expect(bountyPayout(999, rule)).toBe(0);
    expect(bountyPayout(25_000, rule)).toBe(250);
    expect(bountyPayout(1_000_000, rule)).toBe(500);
    expect(bountyPayout(25_000, { ...rule, maxPayoutPoints: 0 })).toBe(250);
  });
});

describe('time', () => {
  it('reads a local minute in a zone back to the right instant across daylight saving', () => {
    expect(zonedToUtc('2026-01-15', 600, 'Asia/Kolkata').toISOString()).toBe('2026-01-15T04:30:00.000Z');
    expect(zonedToUtc('2026-01-15', 600, 'America/New_York').toISOString()).toBe('2026-01-15T15:00:00.000Z');
    expect(zonedToUtc('2026-07-15', 600, 'America/New_York').toISOString()).toBe('2026-07-15T14:00:00.000Z');
  });
  it('labels times the way people say them', () => {
    expect(timeLabel('09:30')).toBe('9:30 am');
    expect(timeLabel('00:05')).toBe('12:05 am');
    expect(timeLabel('13:00')).toBe('1:00 pm');
  });
});

describe('slots', () => {
  const base = {
    date: '2026-11-02', // a Monday
    zone: 'Asia/Kolkata',
    rules: [{ weekday: 1, startMin: 600, endMin: 720 }],
    overrides: [],
    busy: [],
    durationMin: 30,
    bufferMin: 0,
    noticeHours: 0,
    maxDaysAhead: 30,
    now: new Date('2026-10-25T00:00:00Z'),
  };
  it('cuts the window into slots in the creator zone, as UTC', () => {
    expect(slotsFor(base)).toEqual(['2026-11-02T04:30:00.000Z', '2026-11-02T05:00:00.000Z', '2026-11-02T05:30:00.000Z', '2026-11-02T06:00:00.000Z']);
  });
  it('keeps a buffer around a booking', () => {
    const slots = slotsFor({ ...base, bufferMin: 15, busy: [{ startsAt: '2026-11-02T05:00:00.000Z', endsAt: '2026-11-02T05:30:00.000Z' }] });
    expect(slots).toEqual(['2026-11-02T06:00:00.000Z']);
  });
  it('blocks a day with an empty override and replaces hours with a full one', () => {
    expect(slotsFor({ ...base, overrides: [{ id: 'x', date: '2026-11-02', ranges: [] }] })).toEqual([]);
    expect(slotsFor({ ...base, overrides: [{ id: 'x', date: '2026-11-02', ranges: [{ startMin: 900, endMin: 960 }] }] })).toEqual(['2026-11-02T09:30:00.000Z', '2026-11-02T10:00:00.000Z']);
  });
  it('honours minimum notice and how far ahead', () => {
    expect(slotsFor({ ...base, now: new Date('2026-11-02T04:45:00Z'), noticeHours: 1 })).toEqual(['2026-11-02T06:00:00.000Z']);
    expect(slotsFor({ ...base, now: new Date('2026-10-01T00:00:00Z'), maxDaysAhead: 7 })).toEqual([]);
  });
  it('shows a London buyer the same instants', () => {
    const kolkata = slotsFor(base);
    expect(kolkata.map((s) => new Date(s).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }))).toEqual(['04:30', '05:00', '05:30', '06:00']);
  });
  it('lists a start once, when two rules overlap or the clocks go forward', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    const overlap = slotsFor({ ...base, date: '2026-03-09', now, maxDaysAhead: 400, rules: [{ weekday: 1, startMin: 540, endMin: 660 }, { weekday: 1, startMin: 600, endMin: 720 }] });
    expect(new Set(overlap).size).toBe(overlap.length);
    expect(overlap.length).toBe(6);
    const spring = slotsFor({ ...base, date: '2026-03-08', zone: 'America/New_York', now, maxDaysAhead: 400, rules: [{ weekday: 0, startMin: 60, endMin: 300 }] });
    expect(new Set(spring).size).toBe(spring.length);
  });
});

describe('matching', () => {
  it('scores complementary interests above plain overlap and nothing in common below zero', () => {
    expect(matchScore(['Photography'], ['Fashion'])).toBe(2);
    expect(matchScore(['Coffee', 'Gaming'], ['Coffee'])).toBe(1);
    expect(matchScore(['Writing', 'Video'], ['Writing'])).toBe(3);
    expect(matchScore(['Fashion'], ['Gaming'])).toBe(-1);
  });
  it('groups interests for everyone, with no repeats, every pair that gels listed, and ten on at once', () => {
    expect(INTEREST_GROUPS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(INTERESTS).size).toBe(INTERESTS.length);
    for (const [a, b] of COMPLEMENTS) {
      expect(INTERESTS).toContain(a);
      expect(INTERESTS).toContain(b);
      expect(a).not.toBe(b);
    }
    expect(MAX_INTERESTS).toBe(10);
  });
  it('seats people at tables of the asked size and never more than twenty km apart', () => {
    const near = (id: string, interests: string[], lat = 12.97, lng = 77.6, joinedAt = '2026-10-01') => ({ id, interests, area: '', lat, lng, joinedAt });
    const r = matchCircles([near('a', ['Photography']), near('b', ['Fashion']), near('c', ['Writing']), near('d', ['Video']), near('far', ['Gaming'], 13.5, 78.5)], 4);
    expect(r.groups).toHaveLength(1);
    expect(r.groups[0]).toHaveLength(4);
    expect(r.unmatched).toEqual(['far']);
  });
  it('reports fewer than three people as unmatched rather than a table', () => {
    const c = (id: string) => ({ id, interests: ['Coffee'], area: '', lat: null, lng: null, joinedAt: '2026-10-01' });
    expect(matchCircles([c('a'), c('b')], 5)).toEqual({ groups: [], unmatched: ['a', 'b'] });
  });
});

describe('flags', () => {
  it('buckets the same person the same way every time', () => {
    expect(rolloutBucket('user-1', 'club')).toBe(rolloutBucket('user-1', 'club'));
    expect(rolloutBucket('user-1', 'club')).toBeGreaterThanOrEqual(0);
    expect(rolloutBucket('user-1', 'club')).toBeLessThan(100);
  });
});

describe('home', () => {
  const base = { checkedIn: false, sparkDone: false, taskDone: false, tasksWaiting: 2, hasFloor: true, xpToday: 0, streak: 3, hour: 9 };
  it('leads with the result and points at the one next box', () => {
    expect(nudgeFor(base)).toMatchObject({ action: 'Check in', path: '/today' });
    expect(nudgeFor({ ...base, checkedIn: true, xpToday: 10 })).toMatchObject({ lead: '+10 xp banked from the check-in.', action: 'Do the small act' });
    expect(nudgeFor({ ...base, checkedIn: true, sparkDone: true, xpToday: 25 })).toMatchObject({ action: 'Tick a task', path: '/today' });
    expect(nudgeFor({ ...base, checkedIn: true, sparkDone: true, taskDone: true, xpToday: 45 }).lead).toBe('All three done. +45 xp today.');
  });
  it('says what it will not work without', () => {
    expect(nudgeFor({ ...base, checkedIn: true, sparkDone: true, hasFloor: false, xpToday: 25 })).toMatchObject({ action: 'Set up a pillar', path: '/tower' });
    expect(nudgeFor({ ...base, checkedIn: true, sparkDone: true, tasksWaiting: 0, xpToday: 25 })).toMatchObject({ action: 'Add a task', path: '/tower' });
    expect(nudgeFor({ ...base, hour: 21 }).action).toBe('Check in before midnight');
  });
  it('greets by the hour', () => {
    expect(greetingFor(8)).toBe('Good morning');
    expect(greetingFor(15)).toBe('Good afternoon');
    expect(greetingFor(21)).toBe('Good evening');
  });
});

describe('circles', () => {
  it('tells each person what to wear and what the colours mean', () => {
    expect(dressCodeFor('single')).toContain('something red');
    expect(dressCodeFor('committed')).toContain('something white');
    expect(dressCodeFor('private')).toContain('whatever you like');
    expect(dressCodeFor(null)).toContain('red if you are single');
  });
  it('rolls a weekly circle to the same time one week on', () => {
    expect(nextWeek('2026-11-04T13:30:00.000Z')).toBe('2026-11-11T13:30:00.000Z');
  });
});

describe('apps', () => {
  it('starts with only the core apps on', () => {
    const on = MODULES.filter((m) => m.defaultOn && !m.locked && m.minRole === 'user').map((m) => m.key).sort();
    expect(on).toEqual(['help', 'journal', 'leaderboard', 'life', 'notifications', 'profile', 'school', 'shop', 'tables', 'work', 'army'].sort());
  });
  it('lists the leaderboard as an app that is on for everyone, but not rewards', () => {
    const lb = MODULES.find((m) => m.key === 'leaderboard');
    expect(lb?.defaultOn).toBe(true);
    expect(lb?.group).toBe('core');
    expect(MODULES.some((m) => m.key === 'rewards')).toBe(false);
  });
  it('keeps the rewards catalog tidy: unique keys, a shelf each, whole-number costs, the three books and the card games', () => {
    expect(new Set(REWARDS.map((r) => r.key)).size).toBe(REWARDS.length);
    const shelves = new Set(REWARD_GROUPS.map((g) => g.key));
    for (const r of REWARDS) {
      expect(shelves.has(r.group)).toBe(true);
      expect(Number.isInteger(r.cost) && r.cost > 0).toBe(true);
    }
    expect(REWARDS.filter((r) => r.group === 'books').map((r) => r.name)).toEqual(['The Relationship Method', 'Dictionary of Mistakes for Kreators', 'Dictionary of Mistakes for 20 Somethings']);
    expect(REWARDS.some((r) => r.group === 'games')).toBe(true);
  });
  it('sells nine card games as unlocks, never as things to post', () => {
    expect(CARD_GAMES).toHaveLength(9);
    const games = REWARDS.filter((r) => r.group === 'games');
    expect(games).toHaveLength(9);
    for (const g of games) expect(g.kind).toBe('unlock');
    expect(new Set(games.map((g) => g.game))).toEqual(new Set(CARD_GAMES.map((g) => g.key)));
  });
  const BASE_FACTS: BriefFacts = { hour: 20, checkedIn: false, streak: 12, bestStreak: 12, level: 4, xpToNext: 80, tasksDue: 2, tasksOverdue: 1, doneWeek: 3, doneWeekBefore: 8, smallActDone: false, notToDoSlipped: 0, routineWeek: null, contractDays: null, sleepAvg: 6, sleepAvgBefore: 7.2, moodAvg: null, moodAvgBefore: null, stressAvg: null, nextEvent: null, coachNotes: 0, coachAsks: 0, reviewDue: false, apps: ['sleep'] };
  describe('discover', () => {
    it('uses every statement once, three different traits to a group', () => {
      const ids = DISCOVER_TRIADS.flat();
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBe(Object.keys(DISCOVER_STATEMENTS).length);
      for (const t of DISCOVER_TRIADS) expect(new Set(t.map((id) => DISCOVER_STATEMENTS[id]!.trait)).size).toBe(3);
      for (const list of DISCOVER_WORDS) expect(list).toHaveLength(10);
      expect(DISCOVER_STEPS).toBe(DISCOVER_TRIADS.length + PUZZLES_SHOWN + DISCOVER_WORDS.length + DISCOVER_SCENES.length + EQ_FEELINGS.length + EQ_READING.length + EQ_PEOPLE.length);
      expect(DISCOVER_CORE_STEPS).toBe(DISCOVER_TRIADS.length + PUZZLES_SHOWN + DISCOVER_WORDS.length + DISCOVER_SCENES.length);
    });
    it('makes thirty puzzles, six at each of five levels, with five pieces and one right one', () => {
      expect(DISCOVER_BANK).toHaveLength(30);
      for (const level of [1, 2, 3, 4, 5]) expect(DISCOVER_BANK.filter((p) => p.level === level)).toHaveLength(6);
      for (const p of DISCOVER_BANK) {
        expect(p.options).toHaveLength(5);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        expect(p.answer).toBeLessThan(5);
        if (p.kind === 'odd') expect(p.cells).toHaveLength(0);
        else {
          expect(new Set(p.options.map((o) => JSON.stringify(o))).size).toBe(5);
          expect(p.cells.filter((c) => c === null)).toHaveLength(1);
        }
      }
      // The odd one out really is the only one that breaks the rule.
      for (const p of DISCOVER_BANK.filter((x) => x.kind === 'odd')) {
        const faces = p.options.map((o) => o.n!);
        const rules = [(n: number) => n % 2 === 0, (n: number) => n >= 4, (n: number) => n % 3 === 0];
        expect(rules.some((r) => faces.filter((n) => r(n)).length === 1 || faces.filter((n) => !r(n)).length === 1)).toBe(true);
      }
    });
    it('walks up after a right answer and down after a wrong one, the same way every time', () => {
      const right = puzzleSequence([]).map((x) => x.puzzle.level);
      expect(right[0]).toBe(3);
      const picks: (number | null)[] = [];
      for (let i = 0; i < PUZZLES_SHOWN; i += 1) picks.push(puzzleAt(picks, i).answer);
      const up = puzzleSequence(picks).map((x) => x.puzzle.level);
      expect(up.slice(0, 4)).toEqual([3, 4, 5, 5]);
      expect(new Set(puzzleSequence(picks).map((x) => x.puzzle.id)).size).toBe(PUZZLES_SHOWN);
      const wrong = Array.from({ length: PUZZLES_SHOWN }, (_, i) => (puzzleAt([], 0).answer + 1 + i) % 5);
      const down = puzzleSequence(wrong.map((w, i) => (puzzleAt(wrong.slice(0, i), i).answer === w ? (w + 1) % 5 : w))).map((x) => x.puzzle.level);
      expect(down.slice(0, 4)).toEqual([3, 2, 1, 1]);
      expect(puzzleSequence(picks)).toEqual(puzzleSequence(picks));
    });
    it('keeps the answer keys off the shared lists the web loads, one key for every situation and scene (P138)', () => {
      for (const list of [DISCOVER_SCENES, EQ_READING, EQ_PEOPLE] as readonly object[][]) for (const item of list) expect('key' in item).toBe(false);
      expect(K.scenes).toHaveLength(DISCOVER_SCENES.length);
      expect(K.reading).toHaveLength(EQ_READING.length);
      expect(K.people).toHaveLength(EQ_PEOPLE.length);
      K.scenes.forEach((k, i) => expect([...k].sort()).toEqual([1, 2, 3, 4].slice(0, DISCOVER_SCENES[i]!.options.length)));
      K.reading.forEach((k, i) => expect(k).toBeLessThan(EQ_READING[i]!.options.length));
      K.people.forEach((k, i) => {
        expect(k).toHaveLength(EQ_PEOPLE[i]!.options.length);
        expect(k).toContain(4);
        expect(k).toContain(1);
      });
    });
    it('scores emotional intelligence, and only counts it when it is all answered', () => {
      const a = emptyDiscoverAnswers();
      expect(eqComplete(a)).toBe(false);
      expect(scoreDiscover(a, K).eq).toBeUndefined();
      a.feelings = EQ_FEELINGS.map((screen) => screen.map((it) => (it.sign === 1 ? 4 : 0)));
      a.reading = [...K.reading];
      a.people = K.people.map((k) => ({ most: k.indexOf(4), least: k.indexOf(1) }));
      expect(eqComplete(a)).toBe(true);
      expect(discoverComplete(a)).toBe(false);
      const top = scoreEq(a, K);
      expect(top.overall).toBe(100);
      expect(top.reading.right).toBe(6);
      const low = emptyDiscoverAnswers();
      low.feelings = EQ_FEELINGS.map((screen) => screen.map((it) => (it.sign === 1 ? 0 : 4)));
      low.reading = K.reading.map((k) => (k + 1) % 4);
      low.people = K.people.map((k) => ({ most: k.indexOf(1), least: k.indexOf(4) }));
      expect(scoreEq(low, K).overall).toBeLessThan(10);
      // Seeing yourself higher than you chose shows up as a gap to practise.
      const gap = scoreEq({ ...a, people: low.people }, K);
      expect(analyseEq(gap).dims.some((d) => d.gap !== null)).toBe(true);
      expect(analyseEq(top).dims).toHaveLength(5);
    });
    it('reads a result in detail: five traits, the two that stand out, reasoning by kind', () => {
      const picks: (number | null)[] = [];
      for (let i = 0; i < PUZZLES_SHOWN; i += 1) picks.push(i < 7 ? puzzleAt(picks, i).answer : (puzzleAt(picks, i).answer + 1) % 5);
      const res = scoreDiscover({ ...emptyDiscoverAnswers(), puzzles: picks }, K);
      const a = analyseDiscover(res);
      expect(a.personality).toHaveLength(5);
      expect(a.reasoning.right).toBe(res.puzzles.right);
      expect(['Strong', 'Sharp']).toContain(a.reasoning.level);
      expect(a.reasoning.kinds.length).toBeGreaterThanOrEqual(3);
      expect(a.reasoning.kinds.reduce((n, k) => n + k.of, 0)).toBe(12);
      expect(a.eq).toBeNull();
      expect(a.reasoning.caveat).toMatch(/not an IQ score/);
      // Results taken before the detail existed still read, just without the kinds.
      const old = { ...res, puzzles: { right: 4, of: 10, score: 40 } };
      expect(analyseDiscover(old).reasoning.kinds).toEqual([]);
      expect(analyseDiscover(old).reasoning.trend).toBeNull();
      for (const t of ['low', 'mid', 'high'] as const) expect(['low', 'mid', 'high']).toContain(t);
    });
    it('says the bands the same way everywhere, and levels at the right counts', () => {
      const base = scoreDiscover(emptyDiscoverAnswers(), K);
      const level = (right: number) => analyseDiscover({ ...base, puzzles: { right, of: 10, score: right * 10 } }).reasoning.level;
      expect([level(0), level(2), level(3), level(5), level(6), level(8), level(9), level(10)]).toEqual(['Just starting', 'Just starting', 'Steady', 'Steady', 'Strong', 'Strong', 'Sharp', 'Sharp']);
      const high = analyseDiscover({ ...base, traits: { o: 70, c: 30, e: 50, a: 90, s: 41 } });
      expect(high.personality.map((p) => p.band)).toEqual(['high', 'low', 'mid', 'high', 'mid']);
      expect(high.pattern).toMatch(/warm/);
    });
    it('turns a result into a small profile, tips for the assistant and next steps, and never the answers', () => {
      const res = scoreDiscover(emptyDiscoverAnswers(), K);
      const p = discoverProfile({ ...res, traits: { o: 80, c: 20, e: 50, a: 50, s: 20 } }, '2026-10-31T10:00:00.000Z');
      expect(p.bands).toEqual({ o: 'high', c: 'low', e: 'mid', a: 'mid', s: 'low' });
      expect(styleHints(p).join(' ')).toMatch(/tiny/);
      expect(styleHints(p).join(' ')).toMatch(/reassuring/);
      const text = profileForAssistant(p);
      expect(text).toMatch(/self-check, not a diagnosis/);
      expect(text).not.toMatch(/most|least/i);
      const facts = { ...BASE_FACTS, apps: ['discover', 'mindful', 'circles'], checkedIn: true, tasksDue: 0, smallActDone: true, tasksOverdue: 0 };
      const none = briefFor({ ...facts, discover: { taken: false, profile: null } });
      expect(none.actions.map((x) => x.key)).toContain('discover');
      const learned = briefFor({ ...facts, discover: { taken: true, profile: p } });
      expect(learned.actions.map((x) => x.key)).not.toContain('discover');
      expect(learned.actions.map((x) => x.key)).toEqual(expect.arrayContaining(['style-small', 'style-calm']));
      const off = briefFor({ ...facts, discover: { taken: true, profile: null } });
      expect(off.actions.some((x) => x.key.startsWith('style') || x.key === 'strength-grow')).toBe(false);
      expect(briefFor({ ...facts, apps: [] , discover: { taken: false, profile: null } }).actions.map((x) => x.key)).not.toContain('discover');
    });
    it('tells the brief about waiting client changes, a retainer month and unread channels, only while those apps are on (P227)', () => {
      const facts = { ...BASE_FACTS, checkedIn: true, tasksDue: 0, smallActDone: true, tasksOverdue: 0, streak: 0, notToDoSlipped: 0, routineWeek: null, contractDays: null, coachNotes: 0, coachAsks: 0, nextEvent: null, stressAvg: null, sleepAvg: null, sleepAvgBefore: null, moodAvg: null, moodAvgBefore: null };
      const agency = { changeAsks: 2, changeClientId: 'k1', monthMade: { clientId: 'k2', clientName: 'Acme', n: 3 } };
      const on = briefFor({ ...facts, apps: ['agency', 'community'], agency, channels: { unread: 5, to: null } });
      const sig = Object.fromEntries(on.signals.map((x) => [x.key, x]));
      expect(sig['agency-change']?.to).toBe('/agency/k1');
      expect(sig['agency-change']?.text).toMatch(/2 changes/);
      expect(sig['agency-month']?.text).toBe('Month 3 for Acme is set up: its pieces and its invoice.');
      expect(sig['agency-month']?.to).toBe('/agency/k2');
      expect(on.actions.map((x) => x.key)).toContain('agency-change');
      // The fourth signal (unread lines) is lower than the three Agency ones, so it shows once there is room.
      const quiet = briefFor({ ...facts, apps: ['community'], channels: { unread: 1, to: '/community?tab=channels&channel=c1' } });
      expect(quiet.signals.find((x) => x.key === 'channels')).toMatchObject({ text: '1 new line in your channels.', to: '/community?tab=channels&channel=c1' });
      const off = briefFor({ ...facts, apps: [], agency, channels: { unread: 5, to: null } });
      expect([...off.signals, ...off.actions].some((x) => x.key.startsWith('agency') || x.key === 'channels')).toBe(false);
      expect(briefFor({ ...facts, apps: ['bond'], channels: { unread: 2, to: null } }).signals.find((x) => x.key === 'channels')?.to).toBe('/bond#bond-channels');
    });
    it('weighs every strength out of one', () => {
      for (const w of Object.values(DISCOVER_WEIGHTS)) expect(Object.values(w).reduce((n, x) => n + x, 0)).toBeCloseTo(1, 5);
    });
    it('reads only clean answers', () => {
      const a = parseDiscoverAnswers({ triads: [{ most: 0, least: 0 }, { most: 1, least: 2 }, 'x'], puzzles: [9, 2], words: [{ most: [0, 1, 2], least: [2, 3, 4] }, { most: [0, 1, 2], least: [3, 4, 5] }], scenes: [{ most: 1, least: 3 }] });
      expect(a.triads[0]).toBeNull();
      expect(a.triads[1]).toEqual({ most: 1, least: 2 });
      expect(a.puzzles[0]).toBeNull();
      expect(a.puzzles[1]).toBe(2);
      expect(a.words[0]).toBeNull();
      expect(a.words[1]).not.toBeNull();
      expect(a.scenes[0]).toEqual({ most: 1, least: 3 });
      expect(discoverProgress(parseDiscoverAnswers(null)).done).toBe(0);
      expect(parseDiscoverAnswers(null)).toEqual(emptyDiscoverAnswers());
    });
    it('scores the extremes the way they should', () => {
      const blank = scoreDiscover(emptyDiscoverAnswers(), K);
      expect(Object.values(blank.traits).every((n) => n === 50)).toBe(true);
      expect(blank.puzzles.score).toBe(0);
      // Someone who always calls the most effective answer most effective, and puzzles right.
      const best = emptyDiscoverAnswers();
      for (let i = 0; i < PUZZLES_SHOWN; i += 1) best.puzzles[i] = puzzleAt(best.puzzles, i).answer;
      best.scenes = K.scenes.map((k) => ({ most: k.indexOf(4), least: k.indexOf(1) }));
      const good = scoreDiscover(best, K);
      expect(good.puzzles.score).toBeGreaterThanOrEqual(90);
      expect(good.puzzles.right).toBe(PUZZLES_SHOWN);
      expect(good.judgment).toBe(100);
      const worst = emptyDiscoverAnswers();
      worst.scenes = K.scenes.map((k) => ({ most: k.indexOf(1), least: k.indexOf(4) }));
      expect(scoreDiscover(worst, K).judgment).toBe(0);
      // Always choosing the warm statement as most and the hard one as least raises Warmth.
      const warm = emptyDiscoverAnswers();
      warm.triads = DISCOVER_TRIADS.map((ids) => {
        const kind = ids.map((id) => DISCOVER_STATEMENTS[id]!).map((s, i) => ({ i, v: s.trait === 'a' ? s.sign : 0 }));
        const most = kind.find((k) => k.v === 1)?.i ?? kind.find((k) => k.v === 0)?.i ?? 0;
        const least = kind.find((k) => k.v === -1)?.i ?? kind.find((k) => k.i !== most && k.v === 0)?.i ?? (most === 0 ? 1 : 0);
        return { most, least: least === most ? (most + 1) % 3 : least };
      });
      expect(scoreDiscover(warm, K).traits.a).toBeGreaterThan(60);
      expect(new Set(scoreDiscover(warm, K).top).size).toBe(3);
    });
  });
  it('keeps internal tools behind a team role, and gives every group a name', () => {
    const obs = MODULES.find((m) => m.key === 'observability')!;
    expect(obs.group).toBe('manage');
    expect(moduleState(obs, 'user', {}, {}).available).toBe(false);
    expect(moduleState(obs, 'sub_admin', {}, {}).on).toBe(true);
    expect(moduleState(obs, 'admin', {}, {}).on).toBe(true);
    for (const m of MODULES) expect(MODULE_GROUPS[m.group]).toBeTruthy();
  });
  it('offers five or six value goals and projects per pillar, each with why it matters', () => {
    const o = ladderOptions('friendship');
    expect(o.projects.map((p) => p.title)).toContain('Real hangs');
    for (const r of RELATIONSHIPS) {
      const { valueGoals, projects } = ladderOptions(r.key);
      for (const list of [valueGoals, projects]) {
        expect(list.length).toBeGreaterThanOrEqual(5);
        expect(list.length).toBeLessThanOrEqual(6);
        expect(new Set(list.map((c) => c.title)).size).toBe(list.length);
        for (const c of list) {
          expect(c.title.length).toBeLessThanOrEqual(60);
          expect(c.why.length).toBeGreaterThan(20);
          expect(c.why.length).toBeLessThanOrEqual(130);
          expect(`${c.title} ${c.why}`).not.toMatch(/\bspark\b|\btower\b|\bfloors?\b|\brung\b|\bladder\b|\bhabits?\b|\bvices?\b|\bcure|\bdiagnos|\bguarantee|—|–/i);
        }
      }
      // Every pyramid the vibe check can build offers its own value goal and project, and every project has first tasks.
      for (const t of Object.values(LADDERS[r.key])) {
        expect(valueGoals.map((c) => c.title)).toContain(t.valueGoal);
        expect(projects.map((c) => c.title)).toContain(t.project);
      }
      for (const p of projects) {
        for (const branch of ['low', 'high'] as const) {
          const tasks = projectTasks(r.key, p.title, branch);
          expect(tasks?.length).toBe(3);
          for (const task of tasks ?? []) expect(task).not.toMatch(/\bspark\b|\bhabits?\b|—|–/i);
        }
      }
      expect(projectTasks(r.key, 'Something I wrote myself', 'low')).toBeNull();
    }
    // The tasks follow the project: a project from another pyramid brings its own.
    expect(projectTasks('friendship', 'Weekly ritual', 'low')).toEqual(LADDERS.friendship.rituals!.starterTasks);
  });
  it('says in plain words why the first tasks are gentle or bolder', () => {
    expect(taskPaceLine('parent_child', 100, 'high')).toBe('Sunny, guide to family: your answers scored 100 of 100, so your first tasks are bolder ones.');
    expect(taskPaceLine('self', 25, 'low')).toMatch(/scored 25 of 100, so your first tasks start small and gentle\.$/);
  });
});

describe('passwords', () => {
  it('turns away short, common, repeated and email-based passwords, and takes a real one', () => {
    expect(passwordProblem('short')).toMatch(/at least 8/);
    expect(passwordProblem('x'.repeat(129))).toMatch(/under 128/);
    expect(passwordProblem('Password123')).toMatch(/guess list/);
    expect(passwordProblem('aaaaaaaaaa')).toMatch(/over and over/);
    expect(passwordProblem('mira.sharma2026', 'mira.sharma@example.com')).toMatch(/your email/);
    expect(passwordProblem('correct horse battery', 'mira@example.com')).toBeNull();
  });
});

describe('not to do', () => {
  it('counts kept days in a row, lets today stay open, and ends on a slip or a gap', () => {
    const t = '2026-10-25';
    expect(notToDoStreak({}, t)).toBe(0);
    expect(notToDoStreak({ [t]: 'kept' }, t)).toBe(1);
    expect(notToDoStreak({ '2026-10-24': 'kept' }, t)).toBe(1);
    expect(notToDoStreak({ '2026-10-22': 'kept', '2026-10-23': 'kept', '2026-10-24': 'kept', [t]: 'kept' }, t)).toBe(4);
    expect(notToDoStreak({ '2026-10-24': 'kept', [t]: 'slipped' }, t)).toBe(0);
    expect(notToDoStreak({ '2026-10-21': 'kept', '2026-10-22': 'kept', '2026-10-24': 'kept', [t]: 'kept' }, t)).toBe(2);
    expect(notToDoStreak({ '2026-10-24': 'slipped', [t]: 'kept' }, t)).toBe(1);
    expect(notToDoWeek({ '2026-10-19': 'kept', [t]: 'slipped' }, t)).toEqual(['kept', null, null, null, null, null, 'slipped']);
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
    expect(MAX_NOT_TO_DO).toBe(7);
  });
});

describe('periods', () => {
  it('finds the week, month, quarter and half year around a date', () => {
    expect(periodFor('week', '2026-10-25')).toEqual({ kind: 'week', start: '2026-10-19', end: '2026-10-25' });
    expect(periodFor('week', '2026-11-02')).toEqual({ kind: 'week', start: '2026-11-02', end: '2026-11-08' });
    expect(periodFor('month', '2028-02-10')).toEqual({ kind: 'month', start: '2028-02-01', end: '2028-02-29' });
    expect(periodFor('quarter', '2026-10-25')).toEqual({ kind: 'quarter', start: '2026-10-01', end: '2026-12-31' });
    expect(periodFor('half', '2026-05-01')).toEqual({ kind: 'half', start: '2026-01-01', end: '2026-06-30' });
    expect(periodFor('half', '2026-10-25').start).toBe('2026-07-01');
  });
  it('steps to the period before or after, and labels them in plain words', () => {
    expect(periodShift(periodFor('week', '2026-10-25'), -1).start).toBe('2026-10-12');
    expect(periodShift(periodFor('month', '2026-01-31'), 1)).toEqual({ kind: 'month', start: '2026-02-01', end: '2026-02-28' });
    expect(periodShift(periodFor('quarter', '2026-11-01'), 1).start).toBe('2027-01-01');
    expect(periodShift(periodFor('half', '2026-03-01'), -1)).toEqual({ kind: 'half', start: '2025-07-01', end: '2025-12-31' });
    expect(periodLabel(periodFor('week', '2026-10-25'))).toBe('19 to 25 Oct 2026');
    expect(periodLabel(periodFor('week', '2026-10-31'))).toBe('26 Oct to 1 Nov 2026');
    expect(periodLabel(periodFor('month', '2026-10-25'))).toBe('October 2026');
    expect(periodLabel(periodFor('quarter', '2026-10-25'))).toBe('Oct to Dec 2026');
    expect(periodLabel(periodFor('half', '2026-10-25'))).toBe('Jul to Dec 2026');
    expect(periodDays(periodFor('week', '2026-10-25'))).toHaveLength(7);
    expect(periodDays(periodFor('quarter', '2026-10-25'))).toHaveLength(92);
  });
  it('gives every kind a built-in template and keeps prompts tidy', () => {
    expect(builtInTemplate('half').prompts.length).toBeGreaterThanOrEqual(3);
    expect(parseReviewPrompts(['  What went well? ', '', 7, 'Next?'])).toEqual(['What went well?', 'Next?']);
    expect(parseReviewPrompts('nope')).toEqual([]);
  });
});

describe('store', () => {
  it('keeps picture links to https and a handful, and knows a featured spot by its end', () => {
    expect(parseImageUrls(['https://a.test/1.jpg', 'http://a.test/2.jpg', ' https://a.test/3.jpg ', 5])).toEqual(['https://a.test/1.jpg', 'https://a.test/3.jpg']);
    expect(parseImageUrls(Array(10).fill('https://a.test/x.jpg'))).toHaveLength(6);
    expect(isFeatured('2026-10-26T00:00:00.000Z', '2026-10-25T00:00:00.000Z')).toBe(true);
    expect(isFeatured('2026-10-24T00:00:00.000Z', '2026-10-25T00:00:00.000Z')).toBe(false);
    expect(isFeatured(null)).toBe(false);
    expect(FEATURE_FEE_POINTS).toBeGreaterThan(0);
    expect(Object.keys(STORE_STAGE_META)).toHaveLength(4);
    expect(PREOWNED_CONDITION_META.lightly_used.name).toBe('Lightly used');
  });
});

describe('trust and social rewards', () => {
  it('scores only what was earned, and names it', () => {
    const none = trustScore({ xp: 0, pointsEarned: 0, bestStreak: 0, daysHere: 0, sold: 0, rating: null, honors: 0 });
    expect(none.score).toBe(0);
    expect(none.label).toBe('New here');
    expect(none.parts).toHaveLength(6);
    const some = trustScore({ xp: 600, pointsEarned: 150, bestStreak: 8, daysHere: 60, sold: 2, rating: 4.5, honors: 0 });
    expect(some.score).toBeGreaterThan(none.score);
    expect(some.score).toBeLessThan(75);
    const lots = trustScore({ xp: 4000, pointsEarned: 1000, bestStreak: 30, daysHere: 400, sold: 20, rating: 5, honors: 3 });
    expect(lots.score).toBeGreaterThanOrEqual(90);
    expect(lots.label).toBe('Well trusted');
    expect(trustScore({ xp: 10_000_000, pointsEarned: 0, bestStreak: 0, daysHere: 0, sold: 0, rating: null, honors: 0 }).score).toBeLessThanOrEqual(100);
  });
  it('keeps every social reward small and capped by the day', () => {
    for (const r of Object.values(SOCIAL_REWARDS)) {
      expect(r.xp + r.points).toBeGreaterThan(0);
      expect(r.xp + r.points).toBeLessThanOrEqual(5);
      expect(r.perDay).toBeGreaterThan(0);
    }
  });
});

describe('unlocks and the earning guide', () => {
  it('opens for anyone when nothing is asked, and says plainly what is missing', () => {
    expect(unlockFor({ minPoints: 0, badge: '' }, null).ok).toBe(true);
    expect(unlockFor({ minPoints: 200, badge: '' }, null)).toMatchObject({ ok: false });
    expect(unlockFor({ minPoints: 200, badge: '' }, { points: 40, badges: [] }).why).toBe('Needs 200 points, you have 40.');
    expect(unlockFor({ minPoints: 200, badge: 'first_task' }, { points: 250, badges: [] }).why).toBe('Needs the First tick badge.');
    expect(unlockFor({ minPoints: 200, badge: 'first_task' }, { points: 250, badges: ['first_task'] }).ok).toBe(true);
    // An xp floor joins points and badges, and a super admin is never locked out.
    expect(unlockFor({ minPoints: 0, minXp: 500, badge: '' }, { points: 0, xp: 120, badges: [] }).why).toBe('Needs 500 xp, you have 120.');
    expect(unlockFor({ minPoints: 2000, minXp: 500, badge: 'first_task' }, { points: 10, xp: 120, badges: [] }).why).toBe('Needs 500 xp, you have 120, 2,000 points, you have 10 and the First tick badge.');
    expect(unlockFor({ minPoints: 2000, minXp: 500, badge: 'first_task' }, { points: 2000, xp: 500, badges: ['first_task'] }).ok).toBe(true);
    expect(unlockFor({ minPoints: 2000, minXp: 500, badge: 'first_task' }, { points: 0, xp: 0, badges: [], superAdmin: true }).ok).toBe(true);
    expect(unlockAt({ minPoints: 2000, minXp: 500, badge: 'first_task' })).toBe('Unlocks at 500 xp, 2,000 points and the First tick badge');
    expect(unlockAt({ minPoints: 0, minXp: 0, badge: '' })).toBe('');
    // Counts are grouped the Indian way, in the lock and in what is missing.
    expect(unlockAt({ minPoints: 123456, minXp: 1500, badge: '' })).toBe('Unlocks at 1,500 xp and 1,23,456 points');
    expect(unlockFor({ minPoints: 123456, badge: '' }, { points: 12000, badges: [] }).why).toBe('Needs 1,23,456 points, you have 12,000.');
    expect(nextBadge([])?.key).toBe('first_task');
    expect(nextBadge(['first_task'])?.key).toBe('streak_3');
    expect(earningGuide().length).toBeGreaterThanOrEqual(4);
    expect(earningGuide()[0]!.lines[0]!.pays).toContain('xp');
  });
});

describe('how-tos and terms', () => {
  it('gives every app three steps and only uses words the glossary defines', () => {
    for (const m of MODS) expect(HOW_TO[m.key]?.steps.length ?? 0, m.key).toBeGreaterThanOrEqual(3);
    for (const h of Object.values(HOW_TO)) expect(h.steps.length).toBeLessThanOrEqual(5);
    for (const h of Object.values(HOW_TO)) for (const term of h.terms) expect(TERMS[term], term).toBeTruthy();
    expect(Object.keys(TERMS).length).toBeGreaterThanOrEqual(30);
    // Every word sits in a named category, once, and each list reads A to Z.
    const groups = termGroups();
    expect(groups.some((g) => g.name === 'Other')).toBe(false);
    expect(groups.flatMap((g) => g.terms.map(([t]) => t)).sort()).toEqual(Object.keys(TERMS).sort());
    for (const g of groups) {
      const names = g.terms.map(([t]) => t);
      expect(names, g.name).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
    }
  });
});

describe('Kreators Run', () => {
  it('opens the start code thirty minutes before and closes three hours after', () => {
    const start = '2026-10-25T06:00:00.000Z';
    const end = '2026-10-25T07:00:00.000Z';
    expect(runEntryState(start, end, new Date('2026-10-25T05:29:00Z'))).toBe('early');
    expect(runEntryState(start, end, new Date('2026-10-25T05:31:00Z'))).toBe('open');
    expect(runEntryState(start, end, new Date('2026-10-25T09:59:00Z'))).toBe('open');
    expect(runEntryState(start, end, new Date('2026-10-25T10:01:00Z'))).toBe('closed');
  });
  it('labels distance and pace in plain words', () => {
    expect(kmLabel(5000)).toBe('5 km');
    expect(kmLabel(7550)).toBe('7.6 km');
    expect(paceLabel(5000, 30)).toBe('6:00 /km');
    expect(paceLabel(10000, 55)).toBe('5:30 /km');
    expect(paceLabel(0, 30)).toBeNull();
  });
  it('counts weeks in a row with a run, letting last week hold this one open', () => {
    expect(weekStart('2026-10-25')).toBe('2026-10-19');
    expect(weekStart('2026-10-19')).toBe('2026-10-19');
    expect(weekStreak([], '2026-10-25')).toBe(0);
    expect(weekStreak(['2026-10-25'], '2026-10-25')).toBe(1);
    expect(weekStreak(['2026-10-05', '2026-10-14', '2026-10-25'], '2026-10-25')).toBe(3);
    expect(weekStreak(['2026-10-05', '2026-10-14'], '2026-10-25')).toBe(2);
    expect(weekStreak(['2026-09-28', '2026-10-14'], '2026-10-25')).toBe(1);
    expect(weekStreak(['2026-10-05'], '2026-10-25')).toBe(0);
  });
  it('has a badge for every run milestone and a how-to under Connection', () => {
    for (const key of Object.keys(RUN_BADGES)) expect(ALL_BADGES.some((b) => b.key === key), key).toBe(true);
    const run = MODS.find((m) => m.key === 'run');
    expect(run?.group).toBe('community');
    expect(run?.defaultOn).toBe(false);
    expect(HOW_TO.run?.terms).toContain('start code');
  });
});

describe('sign-up', () => {
  it('counts whole years and turns away anyone under eighteen', () => {
    expect(MIN_AGE).toBe(18);
    expect(ageOn('2008-10-26', '2026-10-26')).toBe(18);
    expect(ageOn('2008-10-27', '2026-10-26')).toBe(17);
    expect(birthDateProblem('2008-10-27', '2026-10-26')).toMatch(/18/);
    expect(birthDateProblem('2008-10-26', '2026-10-26')).toBeNull();
    expect(birthDateProblem('1990-05-20', '2026-10-26')).toBeNull();
    expect(birthDateProblem('', '2026-10-26')).toBeTruthy();
    expect(birthDateProblem('2027-01-01', '2026-10-26')).toMatch(/not happened/);
    expect(birthDateProblem('1890-01-01', '2026-10-26')).toMatch(/not look right/);
  });
  it('keeps a phone as digits with its plus and refuses anything too short or too long', () => {
    expect(normalizePhone('+91 98765-43210')).toBe('+919876543210');
    expect(phoneProblem('+91 98765 43210')).toBeNull();
    expect(phoneProblem('9876543210')).toBeNull();
    expect(phoneProblem('12')).toBeTruthy();
    expect(phoneProblem('+1 234 567 890 123 456')).toBeTruthy();
    expect(phoneProblem('call me')).toBeTruthy();
  });
});

describe('content strategist', () => {
  it('knows what kind of link it was handed, and leaves competitor to the owner', () => {
    expect(sourceKindOf('https://www.youtube.com/@someone')).toBe('youtube');
    expect(sourceKindOf('https://youtu.be/abc')).toBe('youtube');
    expect(sourceKindOf('https://www.instagram.com/someone/')).toBe('instagram');
    expect(sourceKindOf('https://x.com/someone')).toBe('x');
    expect(sourceKindOf('https://www.reddit.com/r/videography/')).toBe('reddit');
    expect(sourceKindOf('https://someone.substack.com/p/hooks')).toBe('article');
    expect(sourceKindOf('https://example.com')).toBe('site');
    expect(sourceKindOf('https://www.netflix.com/in/title/1')).toBe('site');
    expect(sourceKindOf('https://mybrand.wix.com/site')).toBe('site');
    expect(sourceKindOf('https://www.dropbox.com/s/abc')).toBe('site');
    expect(sourceKindOf('https://example.com/?ref=youtube.com')).toBe('site');
    expect(sourceKindOf('https://mobile.twitter.com/a')).toBe('x');
    expect(sourceKindOf('https://WWW.YouTube.com:443/@someone')).toBe('youtube');
    expect(BRAND_SOURCE_KINDS).toContain('competitor');
  });
  it('has words for every kind of source, research and piece', () => {
    for (const k of BRAND_SOURCE_KINDS) expect(BRAND_SOURCE_META[k].name).toBeTruthy();
    for (const k of RESEARCH_KINDS) expect(RESEARCH_META[k].blurb.length).toBeGreaterThan(10);
    for (const k of PIECE_KINDS) expect(PIECE_META[k].askFor.length).toBeGreaterThan(10);
  });
});

describe('strategy session', () => {
  const P = (relationship: Placement['relationship'], core: number, floor: number, evidence = ''): Placement => ({ relationship, core, floor, evidence });
  it('applies the placement rules: required under Courage, volatile over a 150 gap, capped without evidence', () => {
    expect(placementFlags(P('self', 350, 100))).toMatchObject({ required: true, volatile: true, capped: false });
    expect(placementFlags(P('self', 310, 250))).toMatchObject({ required: false, volatile: false });
    expect(placementFlags(P('self', 440, 200))).toMatchObject({ core: 350, capped: true });
    expect(placementFlags(P('self', 440, 200, 'I taught two friends to edit for free last Tuesday.'))).toMatchObject({ core: 440, capped: false });
    expect(placementFlags(P('self', 200, 350)).floor).toBe(200);
    expect(MAP_LEVELS.length).toBe(16);
    for (const r of Object.keys(BAND_STATEMENTS)) expect(Object.keys(BAND_STATEMENTS[r as Placement['relationship']]).length).toBe(3);
  });
  it('picks up to two focus pillars, floors under Courage first, then the lowest cores weighted by insecurity', () => {
    const all: Placement[] = [P('self', 310, 250), P('lover_partner', 350, 100), P('friendship', 250, 200), P('parent_child', 310, 310), P('servant_leader', 200, 75), P('guru', 350, 350), P('divine', 400, 310, 'daily practice, logged')];
    expect(pickFocus(all, [])).toEqual(['servant_leader', 'lover_partner']);
    const one: Placement[] = all.map((p) => (p.relationship === 'servant_leader' ? P('servant_leader', 310, 250) : p));
    expect(pickFocus(one, [])[0]).toBe('lover_partner');
    // guru at 350 less a weight of 9 is 260, still above friendship at 250; two heavy worries pull it under.
    expect(pickFocus(one, [{ text: 'awkward', weight: 9, relationship: 'guru' }])).toEqual(['lover_partner', 'friendship']);
    expect(pickFocus(one, [{ text: 'awkward', weight: 9, relationship: 'guru' }, { text: 'no mentor', weight: 6, relationship: 'guru' }])).toEqual(['lover_partner', 'guru']);
  });
  it('leaves a pillar that is not part of life out of the focus and the order', () => {
    const all: Placement[] = [P('self', 310, 250), P('lover_partner', 250, 250), P('friendship', 250, 200), P('parent_child', 310, 310), P('servant_leader', 310, 250), P('guru', 250, 250), P('divine', 250, 250)];
    const withLow = all.map((p) => (p.relationship === 'lover_partner' ? P('lover_partner', 350, 100) : p));
    expect(pickFocus(withLow, [])[0]).toBe('lover_partner');
    expect(pickFocus(withLow, [], ['lover_partner'])).not.toContain('lover_partner');
    const order = priorityOrder(withLow, [], ['lover_partner', 'guru']);
    expect(order.map((o) => o.key)).not.toContain('lover_partner');
    expect(order.map((o) => o.key)).not.toContain('guru');
    expect(order).toHaveLength(5);
    expect(priorityOrder(withLow, [])[0]).toMatchObject({ key: 'lover_partner' });
    expect(parseAway(['divine', 'self', 'divine', 'guru', 7])).toEqual(['guru', 'divine']);
    expect(awayPlacement('divine')).toEqual({ relationship: 'divine', core: AWAY_LEVEL, floor: AWAY_LEVEL, evidence: '' });
    expect(levelByValue(AWAY_LEVEL)?.name).toBe('Neutrality');
    expect(OPTIONAL_PILLARS).toEqual(['lover_partner', 'guru', 'divine']);
  });
  it('turns several ticked levels into a core and a floor', () => {
    expect(placementFromPicks('self', [])).toBeNull();
    expect(placementFromPicks('self', [310])).toMatchObject({ core: 310, floor: 310 });
    // Two stuck, two owning it: the tie goes to the higher band, the higher middle of 200 and 310; the floor is the lowest.
    expect(placementFromPicks('self', [100, 150, 200, 310])).toMatchObject({ core: 310, floor: 100 });
    // Three stuck and one owning it: the core stays in the stuck band, at its middle pick.
    expect(placementFromPicks('self', [30, 100, 150, 350])).toMatchObject({ core: 100, floor: 30 });
    expect(placementFromPicks('self', [999, 250, 250])).toMatchObject({ core: 250, floor: 250 });
    const p = placementFromPicks('guru', [50, 440, 500], 'Taught a class');
    expect(p).toMatchObject({ relationship: 'guru', core: 500, floor: 50, evidence: 'Taught a class' });
    expect(placementFlags(p!)).toMatchObject({ required: true, volatile: true });
    expect(picksOfPlacement({ core: 310, floor: 100 })).toEqual([100, 310]);
    expect(picksOfPlacement({ core: 250, floor: 250 })).toEqual([250]);
  });
  it('reads levels from words a person typed, and only suggests them', () => {
    expect(readFeelings('I feel guilty and scared, but I keep trying anyway')).toEqual([30, 100, 200]);
    expect(readFeelings('Honestly I hate myself when I cancel on them')).toEqual([20]);
    expect(readFeelings('I just don’t care any more, what is the point')).toEqual([50]);
    expect(readFeelings('I am not scared of my boss')).toEqual([]);
    expect(readFeelings('I never feel angry with him')).toEqual([]);
    expect(readFeelings('We are close and I feel grateful')).toEqual([500]);
    expect(readFeelings('It is fine, either way')).toEqual([250]);
    expect(readFeelings('')).toEqual([]);
    expect(readFeelings('a b c d e f g')).toEqual([]);
    for (const v of Object.keys(MAP_LEVEL_WORDS)) expect(levelByValue(Number(v))).toBeTruthy();
    expect(Object.keys(MAP_LEVEL_WORDS)).toHaveLength(MAP_LEVELS.length);
    expect(readFeelings('sad angry scared jealous guilty ashamed').length).toBeLessThanOrEqual(4);
  });
  it('takes only real map levels from what the AI reader answers', () => {
    expect(feelingsFromModel({ levels: [150, 100, 100, 999, '30', 'x', 12.5] })).toEqual([30, 100, 150]);
    expect(feelingsFromModel('I would say 100 and 200, maybe 1000')).toEqual([100, 200]);
    expect(feelingsFromModel([20, 30, 50, 75, 100])).toEqual([20, 30, 50, 75]);
    expect(feelingsFromModel(null)).toEqual([]);
    expect(feelingsFromModel({ levels: 'all' })).toEqual([]);
    const prompt = feelingsPrompt('your family');
    for (const l of MAP_LEVELS) expect(prompt).toContain(`${l.value} ${l.name}`);
    expect(prompt).toContain('about your family');
  });
  it('names the seven in plain words', () => {
    expect(RELATIONSHIPS.map((r) => r.name)).toEqual(['Servitude', 'Friends', 'Family', 'Love', 'Yourself', 'Teachers', 'Faith']);
  });
  it('ramps the day thirty minutes a week and never past the target', () => {
    expect(rampTime('08:30', '06:30', 0, 'earlier')).toBe('08:30');
    expect(rampTime('08:30', '06:30', 2, 'earlier')).toBe('07:30');
    expect(rampTime('08:30', '06:30', 9, 'earlier')).toBe('06:30');
    expect(rampTime('00:30', '23:30', 1, 'earlier')).toBe('00:00');
    expect(rampTime('00:30', '23:30', 5, 'earlier')).toBe('23:30');
  });
  it('builds six blocks from the real day, with a short morning on an exceptional day', () => {
    const r = routineFor({ wake: '09:00', sleep: '01:00', workStart: '10:00', workEnd: '18:00', evening: '', gym: '' }, 0, ['friendship'], [P('friendship', 310, 100)]);
    expect(r.general.map((b) => b.key)).toEqual(['morning', 'nutrition', 'work', 'social', 'skills', 'sleep']);
    expect(r.general[0]?.start).toBe('09:00');
    expect(r.general[0]?.steps.length).toBe(5);
    expect(r.general[3]?.note).toMatch(/scary thing/);
    expect(r.exceptional[0]?.steps.length).toBe(3);
  });
  it('settles a high score over a low floor with the behaviour answer', () => {
    expect(settleScore(9, 100, 2)).toBe(6);
    expect(settleScore(9, 100, 5)).toBe(9);
    expect(settleScore(9, 250, 0)).toBe(9);
    expect(settleScore(5, 100, 0)).toBe(5);
  });
});

import { cleanIdentity, IDENTITIES, identityLine, matchSetup, parseIdentities, parseSetup, readAbout, SETUP_APP_LINES, SETUP_APPS_MAX, SETUP_APPS_MIN, SETUP_BLOCKER_GROUPS, SETUP_BLOCKERS, SETUP_COMBOS, SETUP_GOAL_GROUPS, SETUP_GOALS, SETUP_ROLE_GROUPS, setupSwitchable } from './index';

describe('setup', () => {
  it('only names apps, tags, goals and blockers that exist', () => {
    const switchable = new Set(MODS.filter(setupSwitchable).map((m) => m.key));
    const keys = [...IDENTITIES.map((i) => i.key), ...SETUP_GOALS.map((g) => g.key), ...SETUP_BLOCKERS.map((b) => b.key)];
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(/^[a-z_]+$/);
    for (const x of [...IDENTITIES, ...SETUP_GOALS, ...SETUP_BLOCKERS, ...SETUP_COMBOS]) for (const app of Object.keys(x.apps)) expect(switchable.has(app), app).toBe(true);
    for (const c of SETUP_COMBOS) for (const k of c.when) expect(keys, k).toContain(k);
    for (const i of IDENTITIES) if (i.interest) expect(INTERESTS).toContain(i.interest);
    expect(switchable.has('today')).toBe(false);
    expect(switchable.has('notifications')).toBe(false);
    expect(switchable.has('admin')).toBe(false);
  });

  it('matches apps from the whole combination, each with a reason', () => {
    const editor = matchSetup({ identities: ['student', 'freelancer', 'editor'], goals: ['learn', 'work'], blockers: [] });
    expect(editor.apps.map((a) => a.key).slice(0, 2).sort()).toEqual(['school', 'work']);
    expect(editor.apps.find((a) => a.key === 'school')?.why).toBe('Because you edit and want to get better at it.');
    for (const a of editor.apps) expect(a.why).toMatch(/^Because .+\.$/);
    const creator = matchSetup({ identities: ['creator', 'short_video', 'starting'], goals: ['earn', 'grow'], blockers: ['focus'] });
    // Just starting brings School in: the stage is an answer too, so it brings its own app.
    expect(creator.apps.map((a) => a.key)).toEqual(['win', 'army', 'content', 'school']);
    expect(creator.cap).toBe(4);
    const parent = matchSetup({ identities: ['parent'], goals: ['health'], blockers: ['time'] });
    expect(parent.apps.length).toBeLessThanOrEqual(3);
    expect(parent.apps.map((a) => a.key)).toContain('sleep');
    expect(parent.apps.map((a) => a.key)).not.toContain('work');
    // Only apps the person can have: a switched-off app is never offered.
    expect(matchSetup({ identities: ['creator'], goals: ['earn'], blockers: [] }, ['army', 'work', 'school', 'journal']).apps.map((a) => a.key)).not.toContain('win');
  });

  it('gives every role and goal pair its own result, never too many apps or too few', () => {
    const full = new Set<string>();
    const sets = new Set<string>();
    let pairs = 0;
    for (const r of IDENTITIES.filter((i) => i.kind === 'role')) {
      for (const g of SETUP_GOALS) {
        const m = matchSetup({ identities: [r.key], goals: [g.key], blockers: [] });
        expect(m.apps.length).toBeGreaterThanOrEqual(SETUP_APPS_MIN);
        expect(m.apps.length).toBeLessThanOrEqual(SETUP_APPS_MAX);
        full.add(JSON.stringify([m.line, m.apps]));
        sets.add(m.apps.map((a) => a.key).sort().join());
        pairs += 1;
      }
    }
    expect(full.size).toBe(pairs);
    expect(sets.size / pairs).toBeGreaterThan(0.9);
  });

  it('keeps things light when time or focus is short, and offers the strategy session when asked for', () => {
    const busy = matchSetup({ identities: ['founder', 'creator'], goals: ['sell', 'grow', 'money'], blockers: ['time'] });
    expect(busy.cap).toBe(3);
    expect(busy.apps.length).toBe(3);
    expect(busy.more.length).toBeGreaterThan(0);
    expect(matchSetup({ identities: [], goals: ['life'], blockers: [] }).session).toBe('now');
    expect(matchSetup({ identities: [], goals: ['health'], blockers: ['energy'] }).session).toBe('soon');
    expect(matchSetup({ identities: ['creator'], goals: ['earn'], blockers: [] }).session).toBe('later');
  });

  it('fills the profile from the tags', () => {
    const m = matchSetup({ identities: ['student', 'freelancer', 'editor', 'runner'], goals: ['work'], blockers: [] });
    expect(m.profile.focus).toBe('Study');
    expect(m.profile.skills).toEqual(['Editing']);
    expect(m.profile.interests).toEqual(['Video', 'Running']);
    expect(m.profile.availability).toBe('Open to work');
    expect(m.profile.goals).toEqual(['Find paid work']);
  });

  it('says who you are in one line', () => {
    expect(identityLine({ identities: ['student', 'freelancer', 'editor'], goals: ['learn', 'work'], blockers: [] })).toBe('A student and freelance video editor, here to learn a skill and find paid work.');
    expect(identityLine({ identities: ['creator', 'short_video', 'starting'], goals: ['earn'], blockers: [] })).toBe('A short-form creator, just starting, here to earn from what you make.');
    expect(identityLine({ identities: ['explorer', 'Dancer'], goals: [], blockers: [] })).toBe('An explorer and dancer.');
    expect(identityLine({ identities: [], goals: ['money'], blockers: [] })).toBe('Here to sort out your money.');
  });

  it('reads tags from your own words, and makes your own tag when none fits', () => {
    const r = readAbout("Final year student. I edit reels for a few clients and want to earn more. Always tired, ADHD. I'm a dancer too.");
    expect(r.identities).toEqual(expect.arrayContaining(['student', 'freelancer', 'short_video', 'editor']));
    expect(r.goals).toContain('earn');
    expect(r.blockers).toEqual(expect.arrayContaining(['energy', 'focus']));
    expect(r.custom).toEqual(['Dancer']);
    expect(readAbout('I am a final year student').custom).toEqual([]);
    expect(readAbout("I'm a bit lazy").custom).toEqual([]);
    expect(readAbout('I am a software engineer at a bank').custom).toEqual(['Software engineer']);
    expect(readAbout('I want to add a business model').identities).toEqual([]);
    const brand = readAbout('I run a small skincare brand and want to sell more online. No time.');
    expect(brand.identities).toEqual(['founder']);
    expect(brand.goals).toEqual(['sell']);
    expect(brand.blockers).toEqual(['time']);
  });

  it('cleans tags: known keys, your own words, three of those at most, one stage', () => {
    expect(cleanIdentity('student')).toBe('student');
    expect(cleanIdentity('  video   editor ')).toBe('editor');
    expect(cleanIdentity('chef!!')).toBe('Chef');
    expect(cleanIdentity('!!')).toBeNull();
    expect(cleanIdentity(42)).toBeNull();
    expect(parseIdentities(['student', 'Chef', 'Dancer', 'Potter', 'Baker', 'student'])).toEqual(['student', 'Chef', 'Dancer', 'Potter']);
    expect(parseIdentities(['starting', 'earning'])).toEqual(['earning']);
    expect(parseSetup({ goals: ['learn', 'nope', 'work', 'earn', 'grow'], blockers: ['time', 'x'] })).toEqual({ identities: [], goals: ['learn', 'work', 'earn'], blockers: ['time'] });
  });

  it('groups every choice exactly once, and says every app in plain words', () => {
    const once = (groups: readonly { keys: readonly string[] }[], keys: string[]) => expect(groups.flatMap((g) => g.keys).sort()).toEqual([...keys].sort());
    once(SETUP_GOAL_GROUPS, SETUP_GOALS.map((g) => g.key));
    once(SETUP_ROLE_GROUPS, IDENTITIES.filter((i) => i.kind === 'role').map((i) => i.key));
    once(SETUP_BLOCKER_GROUPS, SETUP_BLOCKERS.map((b) => b.key));
    for (const m of MODS.filter(setupSwitchable)) expect(SETUP_APP_LINES[m.key], m.key).toBeTruthy();
  });
});

describe('the session in words and stars', () => {
  it('says a mantra in words: a known name, your own words in quotes, or none yet', () => {
    expect(mantraLine({ mantra: 'hare_krishna' })).toBe('Hare Krishna');
    expect(mantraLine({ mantra: 'own', ownMantra: '  Slow is smooth ' })).toBe('“Slow is smooth”');
    expect(mantraLine({ mantra: 'own', ownMantra: '' })).toBe('No mantra yet');
    expect(mantraLine({ mantra: 'none' })).toBe('No mantra yet');
  });
  it('weighs an insecurity in words, and reads older numbers as the nearest word', () => {
    expect(INSECURITY_WEIGHTS.map((w) => weightWord(w.weight))).toEqual(INSECURITY_WEIGHTS.map((w) => w.name));
    expect(weightWord(9)).toBe('A lot');
    expect(weightWord(0)).toBe('A little');
  });
  it('turns stars into a score out of ten and back, two points a star, so the score rules hold', () => {
    expect([1, 2, 3, 4, 5].map(scoreOfStars)).toEqual([2, 4, 6, 8, 10]);
    expect([0, 3, 6, 7, 10].map(starsOf)).toEqual([0, 2, 3, 4, 5]);
    expect(STAR_WORDS).toHaveLength(5);
    // Four stars is a score of 8: a high score over a floor under Courage still gets its behaviour question.
    expect(settleScore(scoreOfStars(4), 100, 2)).toBe(6);
  });
  it('names Bumling with its role, like the seven', () => {
    expect(characterTitle('bumling')).toBe('Bumling, guide to the app');
    expect(characterHello('bumling')).toBe('Bumling here, your guide to the app.');
    expect(characterTitle('self')).toBe('Dew, guide to yourself');
  });
});

describe('editing the routine', () => {
  const day = { wake: '07:00', sleep: '23:30', workStart: '10:00', workEnd: '18:00', evening: '', gym: '' };
  const built = routineFor(day, 0, [], []);
  it('counts how long a block runs, wrapping past midnight, and what the steps add up to', () => {
    const morning = built.general.find((b) => b.key === 'morning')!;
    expect(blockMinutes(morning)).toBe(60);
    expect(blockMinutes(built.general.find((b) => b.key === 'sleep')!)).toBe(450);
    expect(stepsMinutes(morning)).toBe(30);
    expect([45, 60, 90].map(minutesLabel)).toEqual(['45 min', '1 hr', '1 hr 30 min']);
  });
  it('keeps the six blocks in order, checks the times, and keeps steps only in the morning', () => {
    const edited = parseRoutineBlocks(
      [
        { key: 'morning', start: '06:45', end: '25:00', steps: ['  Water  ', 'Water', 'Stretch', ''], minutes: [2, 9, 500], note: 'x' },
        { key: 'work', start: '09:00', end: '17:30', steps: ['Not here'], note: 'Deep work first' },
      ],
      built.general,
    );
    expect(edited.map((b) => b.key)).toEqual(built.general.map((b) => b.key));
    const morning = edited.find((b) => b.key === 'morning')!;
    expect([morning.start, morning.end]).toEqual(['06:45', built.general[0]!.end]);
    expect(morning.steps).toEqual(['Water', 'Stretch']);
    expect(morning.minutes).toEqual([2, 120]);
    const work = edited.find((b) => b.key === 'work')!;
    expect([work.start, work.end, work.note, work.steps.length]).toEqual(['09:00', '17:30', 'Deep work first', 0]);
    expect(edited.find((b) => b.key === 'social')).toEqual(built.general.find((b) => b.key === 'social'));
  });
  it('never leaves the morning without a step, so the day can still be done', () => {
    const edited = parseRoutineBlocks([{ key: 'morning', steps: [] }], built.general);
    expect(edited.find((b) => b.key === 'morning')!.steps).toEqual(built.general[0]!.steps);
  });
});

describe('assistant credits', () => {
  it('prices the three plans in rupees as the founder set them: Pro Rs 1,499, Pro Max Rs 12,499, Ultra Rs 49,999 (2026-11-03, margins kept near the dollar plans at about Rs 96.5 to the dollar)', () => {
    expect(PAID_PLANS).toEqual(['pro', 'pro_max', 'ultra']);
    expect(PLAN_CURRENCY).toBe('INR');
    expect([PLANS.pro.priceCents, PLANS.pro.credits]).toEqual([149_900, 10_000]);
    expect([PLANS.pro_max.priceCents, PLANS.pro_max.credits]).toEqual([1_249_900, 100_000]);
    expect([PLANS.ultra.priceCents, PLANS.ultra.credits]).toEqual([4_999_900, 400_000]);
    expect(planPriceLabel('pro')).toBe('₹1,499 for 30 days');
    expect(PLANS.pro.blurb).toBe('10,000 credits a month, about 833 messages.');
    for (const k of PAID_PLANS) expect(PLANS[k].blurb).not.toMatch(/US\$|\$|dollar/);
    expect(money(LIVE_CALL_CENTS, PLAN_CURRENCY)).toBe('₹10,000');
    expect(isPaidPlan('none')).toBe(false);
    expect(isPaidPlan('pro_max')).toBe(true);
  });
  it('gives every plan a limit for every agent, growing with the plan', () => {
    for (const a of AGENTS) {
      const [pro, max, ultra] = PAID_PLANS.map((k) => AGENT_LIMITS[k][a]);
      expect(pro!.contextTokens).toBeLessThan(max!.contextTokens);
      expect(max!.contextTokens).toBeLessThan(ultra!.contextTokens);
      expect(pro!.perMessage).toBeLessThan(pro!.perDay);
      for (const k of PAID_PLANS) expect(AGENT_LIMITS[k][a].perDay).toBeLessThanOrEqual(PLANS[k].credits);
    }
    // Top-ups are scaled from the old dollar packs by the plans' ratio and rounded to a clean rupee price ending in 99.
    expect(TOPUP_PACKS.map((t) => [t.key, t.priceCents, t.credits])).toEqual([
      ['small', 89_900, 8_000],
      ['medium', 229_900, 20_000],
      ['large', 449_900, 40_000],
    ]);
    for (const t of TOPUP_PACKS) {
      expect(t.priceCents % 100).toBe(0);
      expect((t.priceCents / 100) % 100).toBe(99);
    }
    expect(isCurrency('INR')).toBe(true);
    expect(isCurrency('constructor')).toBe(false);
    expect(CURRENCIES[0]).toBe('INR');
  });
  it('turns tokens into whole credits, rounding up, with no float in between', () => {
    const kimi = MODEL_PRICES['moonshotai/kimi-k2.6']!;
    // 20,000 tokens in at $0.5415 a million is 1.083 cents; 500 out at $2.28 a million is 0.114 cents: 11.97 credits.
    expect(creditsFor({ input: 20_000, output: 500 }, kimi)).toBe(12);
    expect(creditsFor({ input: 0, output: 0 }, kimi)).toBe(0);
    expect(creditsFor({ input: 1, output: 0 }, kimi)).toBe(1);
    // Exactly a dollar of the fallback price is exactly a thousand credits.
    expect(creditsFor({ input: 1_000_000 / 3, output: 0 }, FALLBACK_PRICE)).toBe(1_000);
    expect(microsFrom('0.5415')).toBe(541_500);
    expect(microsFrom('3')).toBe(3_000_000);
    expect(microsFrom('1.2345678')).toBeNull();
    expect(messagesFor(10_000)).toBe(833);
  });
  it('charges nothing for free models and the fallback for an unknown one', () => {
    expect(creditsFor({ input: 50_000, output: 4_000 }, priceOf('nvidia/nemotron-3-ultra-550b-a55b:free'))).toBe(0);
    expect(priceOf('moonshotai/kimi-k2.6')).toEqual(MODEL_PRICES['moonshotai/kimi-k2.6']);
    expect(priceOf('someone/unknown-model')).toEqual(FALLBACK_PRICE);
    expect(ASSISTANT_MODELS.every((m) => m.id.endsWith(':free'))).toBe(true);
    expect(new Set(ASSISTANT_MODELS.map((m) => m.id)).size).toBe(ASSISTANT_MODELS.length);
  });
  it('reads amounts as text into whole cents', () => {
    expect(centsFrom('12.50')).toBe(1250);
    expect(centsFrom(12.5)).toBe(1250);
    expect(centsFrom('400')).toBe(40_000);
    expect(centsFrom('0')).toBeNull();
    expect(centsFrom('12.345')).toBeNull();
  });
  it('spends plan credits first, then extra ones, and never more than there is', () => {
    expect(spendSplit(30, 100, 50)).toEqual({ plan: 30, extra: 0 });
    expect(spendSplit(130, 100, 50)).toEqual({ plan: 100, extra: 30 });
    expect(spendSplit(500, 100, 50)).toEqual({ plan: 100, extra: 50 });
    expect(spendSplit(10, 0, 0)).toEqual({ plan: 0, extra: 0 });
  });
});


import { badgeRoleOf, BADGE_META, COACH_SHARE_PARTS, DEFAULT_COACH_SHARE, isStaffFor, parseCoachShare } from './index';
import { attendeeXpLocked, codeWindow } from './index';

describe('life coaches', () => {
  it('lets a creator hold Life coach and Mentor, never the staff jobs, and never gives Life coach without asking', () => {
    const creator = { role: 'user' as const, permissions: ['coach', 'talent'] };
    expect(isStaffFor(creator, 'coach')).toBe(true);
    expect(isStaffFor(creator, 'talent')).toBe(false);
    expect(isStaffFor({ role: 'user', permissions: ['mentor'] }, 'mentor')).toBe(true);
    // A creator holding Moderation is a guide (2026-11-05).
    expect(isStaffFor({ role: 'user', permissions: ['moderation'] }, 'moderation')).toBe(true);
    expect(isStaffFor({ role: 'user', permissions: [] }, 'moderation')).toBe(false);
    const admin = { role: 'admin' as const, permissions: [] };
    expect(isStaffFor(admin, 'talent')).toBe(true);
    expect(isStaffFor(admin, 'coach')).toBe(false);
    expect(isStaffFor({ role: 'admin', permissions: ['coach'] }, 'coach')).toBe(true);
  });

  it('names the badge Life coach for a creator who coaches; staff and admins keep their own', () => {
    expect(badgeRoleOf({ role: 'user', permissions: ['coach'] })).toBe('coach');
    expect(BADGE_META[badgeRoleOf({ role: 'user', permissions: ['coach'] })].name).toBe('Life coach');
    expect(badgeRoleOf({ role: 'user', permissions: [] })).toBe('user');
    expect(badgeRoleOf({ role: 'sub_admin', permissions: ['coach'] })).toBe('sub_admin');
  });

  it('reads what a student shares over the defaults, and keeps the journal out of every part', () => {
    expect(parseCoachShare('{}')).toEqual(DEFAULT_COACH_SHARE);
    expect(parseCoachShare('{"reflection":false,"journal":true}')).toEqual({ ...DEFAULT_COACH_SHARE, reflection: false });
    expect(parseCoachShare('not json')).toEqual(DEFAULT_COACH_SHARE);
    expect(COACH_SHARE_PARTS as readonly string[]).not.toContain('journal');
  });

  it('tells a life coach from someone who wants one, in the setup chat', () => {
    expect(readAbout("I'm a life coach for creators").identities).toContain('coach');
    expect(readAbout("I'm a life coach for creators").goals).not.toContain('find_coach');
    expect(readAbout('I need a coach to keep me on track').goals).toContain('find_coach');
    expect(readAbout('I need a coach to keep me on track').identities).not.toContain('coach');
    expect(matchSetup({ identities: ['coach'], goals: ['sell'], blockers: [] }).apps.map((a) => a.key)).toContain('coaching');
    expect(matchSetup({ identities: ['student'], goals: ['find_coach'], blockers: [] }).apps.map((a) => a.key)).toContain('coaching');
  });
});

describe('attendee codes', () => {
  it('fixes the xp when the code opens, thirty minutes before the start', () => {
    const start = '2026-11-01T10:00:00.000Z';
    expect(attendeeXpLocked(start, Date.parse('2026-11-01T09:29:00.000Z'))).toBe(false);
    expect(attendeeXpLocked(start, Date.parse('2026-11-01T09:30:00.000Z'))).toBe(true);
    expect(codeWindow(start, '2026-11-01T11:00:00.000Z')).toEqual({ opensAt: '2026-11-01T09:30:00.000Z', closesAt: '2026-11-01T14:00:00.000Z' });
  });
});

import { briefFor, gettingStarted, GETTING_STARTED, mentionsIn, previousSeason, seasonLabel, type BriefFacts } from './index';

describe('engagement', () => {
  const facts: BriefFacts = { hour: 20, checkedIn: false, streak: 12, bestStreak: 12, level: 4, xpToNext: 80, tasksDue: 2, tasksOverdue: 1, doneWeek: 3, doneWeekBefore: 8, smallActDone: false, notToDoSlipped: 0, routineWeek: null, contractDays: null, sleepAvg: 6, sleepAvgBefore: 7.2, moodAvg: null, moodAvgBefore: null, stressAvg: null, nextEvent: null, coachNotes: 0, coachAsks: 0, reviewDue: false, apps: ['sleep'] };
  it('briefs three signals and three steps, the most pressing first, never to an app that is off', () => {
    const b = briefFor(facts);
    expect(b.signals.map((x) => x.key)).toEqual(['streak-risk', 'overdue', 'sleep']);
    expect(b.actions.map((x) => x.key)).toEqual(['checkin', 'task', 'act']);
    const calm = briefFor({ ...facts, apps: [], checkedIn: true, tasksDue: 0, smallActDone: true, tasksOverdue: 0, sleepAvg: 6, sleepAvgBefore: 7.2 });
    expect(calm.actions.every((a) => a.to !== '/sleep' && a.to !== '/journal')).toBe(true);
    expect(calm.signals.find((x) => x.key === 'sleep')?.to).toBeNull();
  });
  it('points each step at the place it is done: the section, the Past due tab and the week the review is for', () => {
    const b = briefFor(facts);
    expect(b.signals.find((x) => x.key === 'overdue')?.to).toBe('/today?taskTab=pastdue#tasks-heading');
    expect(b.actions.find((x) => x.key === 'checkin')?.to).toBe('/today#show-heading');
    const review = briefFor({ ...facts, apps: ['reviews'], checkedIn: true, tasksDue: 0, smallActDone: true, tasksOverdue: 0, reviewDue: true, reviewWeek: '2026-11-02' });
    expect(review.actions.find((x) => x.key === 'review')?.to).toBe('/reviews?kind=week&date=2026-11-02#review-heading');
    expect(briefFor({ ...facts, apps: ['reviews'], checkedIn: true, tasksDue: 0, smallActDone: true, tasksOverdue: 0, reviewDue: true }).actions.find((x) => x.key === 'review')?.to).toBe('/reviews');
  });
  it('ticks the checklist from what was done, and folds it away when done, folded or old', () => {
    expect(gettingStarted({ checkin: true }, 2, false)).toMatchObject({ done: 1, show: true });
    expect(gettingStarted({ checkin: true }, 20, false).show).toBe(false);
    expect(gettingStarted({ checkin: true }, 2, true)).toMatchObject({ show: true, folded: true });
    expect(gettingStarted(Object.fromEntries(GETTING_STARTED.map((g) => [g.key, true])), 2, false).show).toBe(false);
  });
  it('reads mentions as page names, each once, five at most, never an email', () => {
    expect(mentionsIn('Thanks @Asha_R and @asha_r, see @kiran. Mail me at a@b.co')).toEqual(['asha_r', 'kiran']);
    expect(mentionsIn('@a1b @a2b @a3b @a4b @a5b @a6b').length).toBe(5);
  });
  it('counts seasons by calendar month', () => {
    expect(previousSeason('2026-01')).toBe('2025-12');
    expect(seasonLabel('2026-10')).toBe('October 2026');
  });
});

describe('threads, anonymous names and the strategy path', () => {
  it('puts each reply under what it answers and caps the depth', () => {
    const rows = [
      { id: 'a', parentId: null, depth: 0 },
      { id: 'b', parentId: null, depth: 0 },
      { id: 'a1', parentId: 'a', depth: 1 },
      { id: 'a1x', parentId: 'a1', depth: 2 },
      { id: 'orphan', parentId: 'gone', depth: 3 },
    ];
    expect(threadOrder(rows).map((r) => `${r.id}:${r.depth}`)).toEqual(['a:0', 'a1:1', 'a1x:2', 'b:0', 'orphan:0']);
    const long = Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, parentId: i === 0 ? null : `n${i - 1}`, depth: i }));
    expect(Math.max(...threadOrder(long).map((r) => r.depth))).toBe(MAX_REPLY_DEPTH);
  });
  it('makes a readable made-up name from hash bytes, the same every time', () => {
    expect(anonAliasFrom([0, 0, 0])).toBe('Quiet Otter 10');
    expect(anonAliasFrom([1, 2, 91])).toBe(anonAliasFrom([1, 2, 91]));
    expect(anonAliasFrom([3, 4, 5])).toMatch(/^\w+ \w+ \d\d$/);
  });
  it('walks the strategy path in order and marks a step done only by doing it', () => {
    const none = strategyPath({ niche: '', voice: '' }, { runs: {}, pieces: {} });
    expect(none.map((x) => x.key)).toEqual(['say', 'channels', 'outliers', 'analysis', 'playbook', 'ideas', 'script', 'calendar']);
    expect(none.every((x) => !x.done)).toBe(true);
    const some = strategyPath({ niche: 'phones', voice: 'warm' }, { runs: { channels: 1 }, pieces: { playbook: 2 } });
    expect(some.filter((x) => x.done).map((x) => x.key)).toEqual(['say', 'channels', 'playbook']);
  });
});

describe('task dates, repeating, priority and sorting', () => {
  const rule = (kind: RepeatKind, over: Partial<Repeat> = {}): Repeat => ({ kind, every: 1, days: [], until: null, ...over });
  it('finds the next day a rule falls on', () => {
    expect(nextOccurrence(rule('daily'), '2026-11-02', '2026-11-02')).toBe('2026-11-03');
    expect(nextOccurrence(rule('daily', { every: 3 }), '2026-11-02', '2026-11-02')).toBe('2026-11-05');
    // Friday 2026-11-06 to Monday.
    expect(nextOccurrence(rule('weekdays'), '2026-11-06', '2026-11-06')).toBe('2026-11-09');
    expect(nextOccurrence(rule('weekly', { days: [1, 4] }), '2026-11-02', '2026-11-02')).toBe('2026-11-05');
    expect(nextOccurrence(rule('weekly', { days: [1, 4] }), '2026-11-02', '2026-11-05')).toBe('2026-11-09');
  });
  it('clamps a month end and a leap day', () => {
    expect(nextOccurrence(rule('monthly'), '2026-01-31', '2026-01-31')).toBe('2026-02-28');
    expect(nextOccurrence(rule('yearly'), '2028-02-29', '2028-02-29')).toBe('2029-02-28');
  });
  it('stops after the end day', () => {
    expect(nextOccurrence(rule('daily', { until: '2026-11-03' }), '2026-11-03', '2026-11-03')).toBeNull();
  });
  it('reads a rule, and nothing else, as a rule', () => {
    expect(parseRepeat({ kind: 'weekly', every: 2, days: [4, 1, 1, 9], until: null })).toEqual(rule('weekly', { every: 2, days: [1, 4] }));
    expect(parseRepeat({ kind: 'sometimes' })).toBeNull();
    expect(parseRepeat(null)).toBeNull();
    expect(parseRepeat(JSON.stringify(rule('daily')))).toEqual(rule('daily'));
    expect(repeatLabel(rule('weekly', { days: [1, 4] }))).toBe('Every week on Mon and Thu');
  });
  it('names the day a monthly rule started on, not a short month\'s clamped last day', () => {
    expect(repeatLabel(parseRepeat({ kind: 'monthly', every: 1, anchor: '2026-01-31' })!, '2026-02-28')).toBe('Every month on the 31st');
    expect(repeatLabel(parseRepeat({ kind: 'monthly', every: 1, anchor: '2026-01-31' })!, '2026-04-30')).toBe('Every month on the 31st');
    expect(repeatLabel(parseRepeat({ kind: 'monthly', every: 1 })!, '2026-02-28')).toBe('Every month on the 28th');
    expect(repeatLabel(parseRepeat({ kind: 'monthly', every: 1, anchor: '2026-01-31' })!, '2026-02-27')).toBe('Every month on the 27th');
    expect(repeatLabel(parseRepeat({ kind: 'monthly', every: 1, anchor: '2028-01-30' })!, '2028-02-29')).toBe('Every month on the 30th');
    expect(nextOccurrence(parseRepeat({ kind: 'monthly', every: 1, anchor: '2026-01-31' })!, '2026-02-28', '2026-02-28')).toBe('2026-03-31');
  });
  it('reads P0 to P3 in any common spelling', () => {
    expect(parsePriority('P0')).toBe(0);
    expect(parsePriority('p3')).toBe(3);
    expect(parsePriority(2)).toBe(2);
    expect(parsePriority('P4')).toBeNull();
    expect(parsePriority(null)).toBeNull();
    expect(priorityTag(1)).toBe('P1');
    expect(priorityTag(null)).toBe('');
  });
  const t = (id: string, doDate: string | null, dueDate: string | null, priority: Priority | null, dueTime: string | null = null) => ({ id, doDate, dueDate, priority, dueTime });
  it('sorts by day, by priority and by due date, keeping ties in order', () => {
    const list = [t('a', '2026-11-03', null, 2), t('b', '2026-11-02', '2026-11-09', null), t('c', '2026-11-02', '2026-11-05', 0), t('d', null, null, 1), t('e', '2026-11-02', null, 0, '08:00')];
    expect(sortTasks(list, 'day').map((x) => x.id)).toEqual(['e', 'c', 'b', 'a', 'd']);
    expect(sortTasks(list, 'priority').map((x) => x.id)).toEqual(['e', 'c', 'd', 'a', 'b']);
    expect(sortTasks(list, 'due').map((x) => x.id)).toEqual(['c', 'b', 'e', 'd', 'a']);
    expect(isTaskSort('priority')).toBe(true);
    expect(isTaskSort('random')).toBe(false);
  });
  it('opens a task on its do date, or its due date when it has no do date', () => {
    expect(openDay({ doDate: '2026-11-02', dueDate: '2026-11-09' })).toBe('2026-11-02');
    expect(openDay({ doDate: null, dueDate: '2026-11-09' })).toBe('2026-11-09');
    expect(openDay({ doDate: null, dueDate: null })).toBeNull();
  });
  it('lays a month out as Monday-first weeks for the month calendar', () => {
    const nov = monthGrid('2026-11');
    expect(nov).toHaveLength(6);
    expect(nov.every((w) => w.length === 7)).toBe(true);
    expect(nov[0]![0]).toBe('2026-10-26');
    expect(nov[0]![6]).toBe('2026-11-01');
    expect(nov[5]![0]).toBe('2026-11-30');
    expect(nov[5]![6]).toBe('2026-12-06');
    // February 2027 starts on a Monday and has 28 days: exactly four weeks, nothing from the months beside it.
    const feb = monthGrid('2027-02');
    expect(feb).toHaveLength(4);
    expect(feb.flat().every((d) => d.startsWith('2027-02'))).toBe(true);
    // A leap year, and a month that needs six weeks (31 days starting on a Sunday).
    expect(monthGrid('2028-02').flat().filter((d) => d.startsWith('2028-02'))).toHaveLength(29);
    expect(monthGrid('2026-03')).toHaveLength(6);
    // Every day of the month appears once, in order.
    const days = monthGrid('2026-11').flat().filter((d) => d.startsWith('2026-11'));
    expect(days).toHaveLength(30);
    expect(days[0]).toBe('2026-11-01');
    expect(monthGrid('2026-13')).toEqual([]);
    expect(monthGrid('nope')).toEqual([]);
  });
  it('moves between months across a year and checks a month is real', () => {
    expect(monthShift('2026-11', 1)).toBe('2026-12');
    expect(monthShift('2026-12', 1)).toBe('2027-01');
    expect(monthShift('2026-01', -1)).toBe('2025-12');
    expect(monthShift('2026-11', 14)).toBe('2028-01');
    expect(MONTH_RE.test('2026-11')).toBe(true);
    expect(MONTH_RE.test('2026-00')).toBe(false);
    expect(MONTH_RE.test('2026-13')).toBe(false);
    expect(MONTH_RE.test('2026-1')).toBe(false);
    expect(MONTH_TASKS_MAX).toBe(500);
  });
  it('teaches the new words where the Daily screen explains itself', () => {
    for (const word of ['do date', 'due date', 'priority', 'habit', 'subtask', 'remember', 'not scheduled']) expect(TERMS[word]).toBeTruthy();
    expect(HOW_TO.today?.steps.length).toBeLessThanOrEqual(5);
    for (const w of HOW_TO.today?.terms ?? []) expect(TERMS[w]).toBeTruthy();
  });
});

describe('discover add-ons: type, love languages, how your mind works', () => {
  const rateAll = (screens: readonly (readonly unknown[])[], f: (i: number, k: number) => number) => screens.map((sc, i) => sc.map((_, k) => f(i, k)));
  it('names sixteen types and every screen has one line from each pair', () => {
    expect(Object.keys(TYPE_NAMES)).toHaveLength(16);
    for (const sc of TYPE_SCREENS) expect(sc.map((x) => x.axis)).toEqual(['ei', 'sn', 'tf', 'jp']);
    for (const ax of ['ei', 'sn', 'tf', 'jp']) {
      const poles = TYPE_SCREENS.flat().filter((x) => x.axis === ax).map((x) => x.pole);
      expect(new Set(poles).size).toBe(2);
      expect(poles.filter((p) => p === poles[0]).length).toBe(3);
    }
  });
  it('gives a four-letter type from the leaning of each pair, and says when it is close', () => {
    // Agree with every line: the first-letter lines pull to the first letter and the others to the second, so it lands in the middle.
    const middle = scoreType(rateAll(TYPE_SCREENS, () => 4));
    expect(Object.values(middle.axes).every((a) => a.strength === 'slight')).toBe(true);
    // Agree only with lines that lean to the first letter of each pair.
    const first = scoreType(TYPE_SCREENS.map((sc, i) => sc.map((it) => ((it.pole === 'E' || it.pole === 'S' || it.pole === 'T' || it.pole === 'J') ? 4 : 0) + 0 * i)));
    expect(first.code).toBe('ESTJ');
    expect(Object.values(first.axes).every((a) => a.strength === 'clear')).toBe(true);
    const second = scoreType(TYPE_SCREENS.map((sc) => sc.map((it) => ((it.pole === 'I' || it.pole === 'N' || it.pole === 'F' || it.pole === 'P') ? 4 : 0))));
    expect(second.code).toBe('INFP');
    const a = analyseType(second);
    expect(a.name).toBe(TYPE_NAMES.INFP!.name);
    expect(a.axes.map((x) => x.letter).join('')).toBe('INFP');
  });
  it('keeps only clean type and mind answers', () => {
    expect(parseTypeAnswers([[0, 1, 2, 3], [9, 1, 2, 3], 'x'])[1]).toBeNull();
    expect(parseTypeAnswers([[0, 1, 2, 3]])[0]).toEqual([0, 1, 2, 3]);
    expect(parseMindAnswers([[4, 4, 4]])[0]).toBeNull();
    expect(extraProgress('type', [[0, 1, 2, 3]])).toEqual({ done: 1, total: 6 });
  });
  it('builds twenty love questions and shows each language four times with its own line', () => {
    expect(LOVE_PAIRS).toHaveLength(10);
    for (const k of LOVE_KEYS) expect(LOVE_PAIRS.filter((p) => p.includes(k))).toHaveLength(4);
    for (const dir of ['receive', 'give'] as const) {
      for (const k of LOVE_KEYS) expect(new Set(LOVE_LINES_FOR(dir, k)).size).toBe(4);
    }
    const [a, b] = lovePairLines('receive', 9);
    expect(a).not.toBe(b);
  });
  it('counts wins and keeps ties in a fixed order', () => {
    const allFirst = emptyLoveAnswers();
    allFirst.receive = LOVE_PAIRS.map(() => 0);
    allFirst.give = LOVE_PAIRS.map(() => 1);
    const r = scoreLove(allFirst);
    expect(r.receive).toEqual({ words: 4, time: 3, gifts: 2, acts: 1, touch: 0 });
    expect(r.give).toEqual({ words: 0, time: 1, gifts: 2, acts: 3, touch: 4 });
    expect(loveRanked(r.receive)[0]).toBe('words');
    expect(loveTop(r.give)).toEqual(['touch']);
    const a = analyseLove(r);
    expect(a.match).toBe(false);
    expect(a.gapLine).toMatch(/Words of affirmation|words of affirmation/);
    expect(parseLoveAnswers({ receive: [0, 1, 2, null], give: 'no' }).receive.slice(0, 4)).toEqual([0, 1, null, null]);
    expect(extraComplete('love', allFirst)).toBe(true);
    for (const k of LOVE_KEYS) expect(LOVE_LANGUAGES[k].ask.length).toBeGreaterThan(10);
  });
  it('scores how often each area is true, in bands, and never calls it a diagnosis', () => {
    expect(MIND_SCREENS.flat().filter((x) => x.area === 'att')).toHaveLength(8);
    expect(MIND_SCREENS.flat().filter((x) => x.area === 'ene')).toHaveLength(8);
    expect(MIND_SCREENS.flat().filter((x) => x.area === 'pat')).toHaveLength(8);
    expect(mindBand(39)).toBe('few');
    expect(mindBand(40)).toBe('some');
    expect(mindBand(65)).toBe('many');
    const none = scoreMind(rateAll(MIND_SCREENS, () => 0));
    expect(Object.values(none.areas).every((x) => x.score === 0 && x.band === 'few')).toBe(true);
    const lots = analyseMind(scoreMind(rateAll(MIND_SCREENS, () => 4)));
    expect(lots.talkToSomeone).toBe(true);
    expect(lots.note).toMatch(/not a test for ADHD/);
    expect(JSON.stringify(lots)).not.toMatch(/\bdiagnos(e|ed|is)\b.*you have/i);
  });
  it('lets the assistant and the brief see how the mind works only when the person allowed it', () => {
    const mind = scoreMind(rateAll(MIND_SCREENS, () => 4));
    const type = scoreType(rateAll(TYPE_SCREENS, () => 4));
    const love = scoreLove(allWinsFirst());
    const closed = extrasProfile({ type, love, mind }, false)!;
    expect(closed.mind).toBeUndefined();
    expect(extrasForAssistant(closed)).not.toMatch(/mind works/);
    const open = extrasProfile({ type, love, mind }, true)!;
    expect(open.mind).toEqual({ att: 'many', ene: 'many', pat: 'many' });
    const text = extrasForAssistant(open);
    expect(text).toMatch(/never a diagnosis, never name a condition/);
    expect(extraHints(open).join(' ')).not.toMatch(/ADHD|autis/i);
    expect(learnedForAssistant(null, null)).toBeNull();
    expect(learnedForAssistant(null, closed)).toMatch(/self-checks/);
    expect(extrasProfile({}, true)).toBeNull();
  });
  it('turns the add-ons into next steps, and never the mind ones unless it was allowed', () => {
    const mind = scoreMind(rateAll(MIND_SCREENS, () => 4));
    const love = scoreLove(allWinsFirst());
    const facts = { hour: 20, checkedIn: true, streak: 12, bestStreak: 12, level: 4, xpToNext: 80, tasksDue: 0, tasksOverdue: 0, doneWeek: 3, doneWeekBefore: 8, smallActDone: true, notToDoSlipped: 0, routineWeek: null, contractDays: null, sleepAvg: 6, sleepAvgBefore: 7.2, moodAvg: null, moodAvgBefore: null, stressAvg: null, nextEvent: null, coachNotes: 0, coachAsks: 0, reviewDue: false, apps: ['discover', 'mindful', 'circles', 'journal'], };
    const keys = (x: ReturnType<typeof extrasProfile>) => briefFor({ ...facts, discover: { taken: false, profile: null, extras: x } }).actions.map((l) => l.key);
    expect(keys(extrasProfile({ mind, love }, true))).toContain('mind-att');
    expect(keys(extrasProfile({ mind, love }, false))).not.toContain('mind-att');
    const design = computeDesign({ date: '1990-05-15', time: '14:30', zone: 'Asia/Kolkata', place: '', name: '' });
    const withDesign = extrasProfile({ design }, false)!;
    expect(withDesign.design?.strategy).toBeTruthy();
    expect(JSON.stringify(withDesign)).not.toMatch(/1990|14:30|Kolkata/);
    expect(extrasForAssistant(withDesign)).toMatch(/not science/);
    expect(briefFor({ ...facts, discover: { taken: false, profile: null, extras: withDesign } }).actions.map((l) => l.key)).toContain('design-strategy');
    const none = briefFor({ ...facts, discover: { taken: false, profile: null, extras: extrasProfile({ love }, false) } }).actions.map((l) => l.key);
    expect(none.some((k) => k.startsWith('mind-'))).toBe(false);
  });
});

function allWinsFirst() {
  const a = emptyLoveAnswers();
  a.receive = LOVE_PAIRS.map(() => 0);
  a.give = LOVE_PAIRS.map(() => 0);
  return a;
}
function LOVE_LINES_FOR(dir: 'receive' | 'give', k: (typeof LOVE_KEYS)[number]) {
  return LOVE_PAIRS.map((_, p) => lovePairLines(dir, p)).flatMap((pair, p) => LOVE_PAIRS[p]!.map((lang, side) => (lang === k ? pair[side]! : null)).filter((x): x is string => x !== null));
}

describe('human design: the chart and its astronomy', () => {
  it('finds the Sun and Moon where the published examples put them', () => {
    // Meeus 25.a and 47.a, which give 199.90895 for the Sun and 133.167265 for the Moon.
    expect(sunLongitude((2448908.5 - 2451545.0) / 36525)).toBeCloseTo(199.909, 2);
    expect(moonLongitude((2448724.5 - 2451545.0) / 36525)).toBeCloseTo(133.1673, 2);
  });
  it('puts the planets near where an almanac has them at the start of 2000', () => {
    const b = bodyLongitudes(Date.UTC(2000, 0, 1, 12, 0, 0));
    expect(b.sun).toBeCloseTo(280.37, 1);
    expect(Math.abs(b.mercury - 271.9)).toBeLessThan(0.1);
    expect(Math.abs(b.venus - 241.6)).toBeLessThan(0.1);
    expect(Math.abs(b.mars - 327.97)).toBeLessThan(0.1);
    expect(Math.abs(b.uranus - 314.8)).toBeLessThan(0.1);
    expect(Math.abs(b.pluto - 251.5)).toBeLessThan(0.2);
    expect((b.earth - b.sun + 360) % 360).toBeCloseTo(180, 5);
    expect((b.snode - b.nnode + 360) % 360).toBeCloseTo(180, 5);
  });
  it('has Jupiter and Saturn meet at about 0 degrees 29 of Aquarius on 21 December 2020', () => {
    const b = bodyLongitudes(Date.UTC(2020, 11, 21, 18, 20));
    expect(Math.abs(b.jupiter - 300.48)).toBeLessThan(0.1);
    expect(Math.abs(b.saturn - b.jupiter)).toBeLessThan(0.1);
  });
  it('finds the design moment, 88 degrees of the Sun earlier, about 88 days before', () => {
    const ms = Date.UTC(1990, 4, 15, 9, 0, 0);
    const d = designMoment(ms);
    const diff = (sunLongitude(centuriesOf(ms)) - sunLongitude(centuriesOf(d)) + 360) % 360;
    expect(diff).toBeCloseTo(88, 4);
    expect((ms - d) / 86_400_000).toBeGreaterThan(86);
    expect((ms - d) / 86_400_000).toBeLessThan(91);
  });
  it('shifts the zodiac by the Fagan-Bradley amount', () => {
    expect(faganBradleyAyanamsa(Date.UTC(1950, 0, 1))).toBeCloseTo(24.042, 2);
    expect(faganBradleyAyanamsa(Date.UTC(2000, 0, 1, 12))).toBeCloseTo(24.74, 2);
    expect(signOf(0).text).toBe('Aries 0°00′');
    expect(signOf(302.5).sign).toBe('Aquarius');
  });
  it('lays the sixty-four gates round the wheel from 2 degrees of Aquarius', () => {
    expect([...GATE_WHEEL].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1));
    expect(GATE_NAMES).toHaveLength(64);
    expect(gateAt(302)).toMatchObject({ gate: 41, line: 1 });
    expect(gateAt(358.25)).toMatchObject({ gate: 25, line: 1 });
    expect(gateAt(0)).toMatchObject({ gate: 25, line: 2 });
    expect(gateAt(3.9)).toMatchObject({ gate: 17, line: 1 });
    expect(gateAt(301.99).gate).toBe(60);
  });
  it('gives every gate one center, and every channel two different centers', () => {
    expect(DESIGN_CENTERS.reduce((n, c) => n + c.gates.length, 0)).toBe(64);
    expect(new Set(DESIGN_CENTERS.flatMap((c) => c.gates)).size).toBe(64);
    expect(DESIGN_CHANNELS).toHaveLength(36);
    for (const ch of DESIGN_CHANNELS) expect(centerOfGate(ch.a)).not.toBe(centerOfGate(ch.b));
  });
  it('reads a birth record, and says what is missing', () => {
    expect(designInputProblem(emptyDesignInput())).toMatch(/birth date/);
    expect(designInputProblem(parseDesignInput({ date: '1990-05-15' }))).toMatch(/birth time/);
    expect(designInputProblem(parseDesignInput({ date: '1990-05-15', time: '14:30', zone: 'Nowhere/Land' }))).toMatch(/time zone/);
    expect(designInputProblem(parseDesignInput({ date: '1890-01-01', time: '10:00', zone: 'UTC' }))).toMatch(/1900/);
    expect(designInputProblem(parseDesignInput({ date: '1990-05-15', time: '14:30', zone: 'Asia/Kolkata' }))).toBeNull();
    expect(parseDesignInput({ date: 'x', time: '25:00', zone: 5 })).toEqual(emptyDesignInput());
  });
  it('works out a chart in both zodiacs that agrees with itself', () => {
    const r = computeDesign({ date: '1990-05-15', time: '14:30', zone: 'Asia/Kolkata', place: 'Mumbai', name: '' });
    expect(r.birthUtc).toBe('1990-05-15T09:00:00.000Z');
    const t = designChart(r, 'tropical');
    const f = designChart(r, 'fagan');
    for (const c of [t, f]) {
      expect(c.personality).toHaveLength(13);
      expect(c.design).toHaveLength(13);
      expect(c.defined.length + c.open.length).toBe(9);
      expect(Object.keys(DESIGN_TYPES)).toContain(c.type);
      expect(Object.keys(DESIGN_AUTHORITIES)).toContain(c.authority);
      expect(DESIGN_PROFILES[c.profile.text]).toBeTruthy();
      // The Earth is opposite the Sun: 32 gates away on the wheel.
      expect(Math.abs(GATE_WHEEL.indexOf(c.personality[0]!.gate) - GATE_WHEEL.indexOf(c.personality[1]!.gate))).toBe(32);
    }
    expect(f.personality[0]!.lon).toBeCloseTo((t.personality[0]!.lon - r.ayanamsa.personality + 360) % 360, 4);
    const a = analyseDesign(t);
    expect(a.goals.length).toBeGreaterThanOrEqual(6);
    expect(new Set(a.goals.map((g) => g.pillar)).size).toBeGreaterThanOrEqual(5);
    for (const g of a.goals) {
      expect(g.step.length).toBeGreaterThan(20);
      expect(g.proof.length).toBeGreaterThan(8);
    }
    for (const d of ['3d', '5d', '7d'] as const) expect(a.depths[d].length).toBeGreaterThan(2);
    expect(designCompare(r).lines).toHaveLength(4);
    expect(designProfile(r)).toEqual({ type: t.type, strategy: DESIGN_TYPES[t.type].strategy, authority: t.authority, profile: t.profile.text, lifePath: 3, expression: null });
    expect(ZODIACS.map((z) => z.key)).toEqual(['tropical', 'fagan']);
  });
  it('gives each type about the share the system itself claims, over many births', () => {
    let seed = 99;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const n = 1500;
    const count: Record<DesignType, number> = { generator: 0, mg: 0, manifestor: 0, projector: 0, reflector: 0 };
    for (let i = 0; i < n; i += 1) {
      const d = new Date(Date.UTC(1950, 0, 1) + rnd() * (Date.UTC(2005, 0, 1) - Date.UTC(1950, 0, 1)));
      const c = designChart(computeDesign({ date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16), zone: 'UTC', place: '', name: '' }), 'tropical');
      count[c.type] += 1;
    }
    const pct = (k: DesignType) => (count[k] / n) * 100;
    expect(pct('generator')).toBeGreaterThan(32);
    expect(pct('generator')).toBeLessThan(44);
    expect(pct('mg')).toBeGreaterThan(27);
    expect(pct('mg')).toBeLessThan(39);
    expect(pct('manifestor')).toBeGreaterThan(5);
    expect(pct('manifestor')).toBeLessThan(13);
    expect(pct('projector')).toBeGreaterThan(15);
    expect(pct('projector')).toBeLessThan(26);
    expect(pct('reflector')).toBeLessThan(3);
  });
});

describe('devices', () => {
  it('lets an account be signed in on four at once', () => {
    expect(MAX_DEVICES).toBe(4);
  });
});

describe('numerology: the numbers, the master numbers and the insights', () => {
  it('reduces to 1 to 9 and keeps 11, 22 and 33, with the sums on the way', () => {
    expect(numberValue(7)).toMatchObject({ value: 7, chain: [7], master: false });
    expect(numberValue(10)).toMatchObject({ value: 1, chain: [10, 1] });
    expect(numberValue(12)).toMatchObject({ value: 3, chain: [12, 3] });
    expect(numberValue(29)).toMatchObject({ value: 11, master: true, base: 2, chain: [29, 11] });
    expect(numberValue(22)).toMatchObject({ value: 22, master: true, base: 4 });
    expect(numberValue(33)).toMatchObject({ value: 33, master: true, base: 6 });
    expect(numberValue(44)).toMatchObject({ value: 8 });
  });
  it('notices the karmic debts 13, 14, 16 and 19 on the way down', () => {
    expect(numberValue(13)).toMatchObject({ value: 4, karmic: 13, chain: [13, 4] });
    expect(numberValue(14)).toMatchObject({ value: 5, karmic: 14 });
    expect(numberValue(16)).toMatchObject({ value: 7, karmic: 16 });
    expect(numberValue(19)).toMatchObject({ value: 1, karmic: 19, chain: [19, 10, 1] });
    expect(numberValue(15).karmic).toBeNull();
  });
  it('has a reading for 1 to 9, for the turning point 10 and for the master numbers', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 22, 33]) {
      const r = NUMBER_READINGS[n]!;
      expect(r.name.length, String(n)).toBeGreaterThan(3);
      expect(r.tryThis.length).toBeGreaterThan(20);
    }
    for (const d of [13, 14, 16, 19] as const) expect(KARMIC_DEBTS[d]).toBeTruthy();
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) expect(YEAR_THEMES[n]).toBeTruthy();
  });
  it('works out the life path from month, day and year, each reduced alone', () => {
    // 5 + 6 (15) + 1 (1990 -> 19 -> 10 -> 1) = 12 -> 3
    expect(computeNumerology('1990-05-15').lifePath).toMatchObject({ value: 3, chain: [12, 3] });
    // 11 + 11 (29) + 22 (1975) = 44 -> 8
    expect(computeNumerology('1975-11-29').lifePath.value).toBe(8);
    // 1 + 2 + 8 (1 + 9 + 8 + 2 = 20 -> 2): 1 + 2 + 2 = 5
    expect(computeNumerology('1982-01-02').lifePath.value).toBe(5);
    const master = computeNumerology('1966-11-29');
    expect(master.birthday).toMatchObject({ value: 11, master: true });
    // Attitude is day plus month: 6 (15) + 5 = 11, kept whole as a master number.
    expect(computeNumerology('1990-05-15').attitude).toMatchObject({ value: 11, master: true, base: 2 });
  });
  it('reads a name with Pythagorean letters, with Y as a vowel only when it is the only one', () => {
    const a = computeNumerology('1990-05-15', 'Ann');
    expect(a.expression).toMatchObject({ value: 11, master: true });
    expect(a.soulUrge?.value).toBe(1);
    expect(a.personality).toMatchObject({ value: 1, chain: [10, 1] });
    expect(a.maturity?.value).toBe(5);
    expect(a.lessons).toEqual([2, 3, 4, 6, 7, 8, 9]);
    expect(computeNumerology('1990-05-15', 'Lynn').soulUrge?.value).toBe(7);
    expect(computeNumerology('1990-05-15', 'Mary').soulUrge?.value).toBe(1);
    expect(computeNumerology('1990-05-15', 'José').expression).toMatchObject({ value: 4, karmic: 13 });
    expect(nameWords("Mary-Anne O'Neil")).toEqual(['MARY', 'ANNE', 'O', 'NEIL']);
    expect(computeNumerology('1990-05-15').expression).toBeNull();
  });
  it('finds the personal year, month and day from the birthday and today', () => {
    const c = personalCycle('1990-05-15', '2026-10-31');
    expect(c.year.value).toBe(3);
    expect(c.month).toMatchObject({ value: 4, karmic: 13 });
    expect(c.day.value).toBe(8);
  });
  it('sets the numbers next to what Discover learned: where they agree, where they stretch, and how they combine', () => {
    const n = computeNumerology('1966-11-29', 'Ann');
    const cycle = personalCycle('1966-11-29', '2026-10-31');
    const ctx: NumerologyContext = { traits: { o: 'high', c: 'low', e: 'mid', a: 'high', s: 'low' }, top: ['divine'], growth: 'servant_leader', design: { type: 'projector', strategy: 'Wait for the invitation', authority: 'emotional', profile: '6/2', lifePath: 8, expression: 11 }, love: { receive: ['time'], give: ['acts'] } };
    const out = numerologyInsights(n, cycle, ctx);
    expect(out.some((x) => x.kind === 'agree')).toBe(true);
    expect(out.some((x) => x.kind === 'combo' && /Wait for the invitation|wait for the invitation/.test(x.text))).toBe(true);
    for (const x of out) expect(x.step.length).toBeGreaterThan(10);
    expect(numerologyInsights(n, cycle, {})).toEqual([]);
    expect(out.filter((x) => x.kind === 'agree').length).toBeLessThanOrEqual(4);
  });
});

describe('the line of the day', () => {
  const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  it('gives the same line to everyone on the same day, and a different one the next', () => {
    expect(lineForDay('2026-11-01')).toEqual(lineForDay('2026-11-01'));
    expect(lineForDay('2026-11-01').text).not.toBe(lineForDay('2026-11-02').text);
  });
  it('shows every line once before any comes back, which is about a year', () => {
    expect(DAILY_LINE_COUNT).toBeGreaterThanOrEqual(366);
    const seen = new Set<string>();
    for (let i = 0; i < DAILY_LINE_COUNT; i += 1) seen.add(lineForDay(addDays('2026-01-01', i)).text);
    expect(seen.size).toBe(DAILY_LINE_COUNT);
  });
  it('mixes a philosopher and the app, one after the other', () => {
    const own = Array.from({ length: 40 }, (_, i) => lineForDay(addDays('2026-03-01', i)).own);
    expect(own.slice(1).every((v, i) => v !== own[i])).toBe(true);
    const days = Array.from({ length: DAILY_LINE_COUNT }, (_, i) => lineForDay(addDays('2026-01-01', i)));
    expect(days.filter((l) => l.own).length).toBeGreaterThan(100);
    expect(days.filter((l) => !l.own).length).toBeGreaterThan(100);
    // The app's own lines carry no name, and the philosophers' lines always do.
    expect(days.filter((l) => l.own).every((l) => l.by === '')).toBe(true);
    expect(days.filter((l) => !l.own).every((l) => l.by.length > 2)).toBe(true);
    for (const l of days) {
      expect(l.text.length).toBeGreaterThan(8);
      expect(l.text.length).toBeLessThanOrEqual(160);
      expect(l.by.length > 2 || l.own).toBe(true);
    }
  });
  it('never starts a new round with the line the last round ended on', () => {
    for (let r = 0; r < 12; r += 1) {
      const lastDay = addDays('2026-01-01', (r + 1) * DAILY_LINE_COUNT - 1);
      const nextDay = addDays('2026-01-01', (r + 1) * DAILY_LINE_COUNT);
      expect(lineForDay(lastDay).text).not.toBe(lineForDay(nextDay).text);
      expect(lineForDay(nextDay).position).toBe(0);
    }
  });
  it('shuffles each round afresh, and works for days before the start', () => {
    expect(lineForDay('2026-01-01').text).not.toBe(lineForDay(addDays('2026-01-01', DAILY_LINE_COUNT)).text);
    expect(lineForDay('2024-06-01').text.length).toBeGreaterThan(8);
  });
  it('keeps the app lines in the app’s own plain words', () => {
    const lines = Array.from({ length: DAILY_LINE_COUNT }, (_, i) => lineForDay(addDays('2026-01-01', i))).filter((l) => l.own);
    for (const l of lines) {
      expect(l.text).not.toMatch(/\bspark\b|\btower\b|Kreators Life|\bhabits\b.*not-to-do/i);
      expect(l.by).toBe('');
    }
  });
});

describe('product questions and answers', () => {
  it('keeps clean pairs, trims them and stops at six', () => {
    expect(parseFaq([{ q: ' Who is it for? ', a: ' Anyone. ' }, { q: '', a: 'x' }, { q: 'y', a: '  ' }, 5, null])).toEqual([{ q: 'Who is it for?', a: 'Anyone.' }]);
    expect(parseFaq(Array.from({ length: 12 }, (_, i) => ({ q: `Q${i}`, a: `A${i}` })))).toHaveLength(MAX_FAQ);
    expect(parseFaq(JSON.stringify([{ q: 'a', a: 'b' }]))).toEqual([{ q: 'a', a: 'b' }]);
    expect(parseFaq('not json')).toEqual([]);
    expect(parseFaq({ q: 'a', a: 'b' })).toEqual([]);
    expect(parseFaq([{ q: 'q'.repeat(300), a: 'a'.repeat(900) }])[0]!.q).toHaveLength(120);
  });
});

describe('the timer settings a person keeps', () => {
  it('starts with focus sessions counted, breaks not counted, and the next part never started by itself', () => {
    const d = parseFocusSettings(undefined);
    expect(d).toEqual(FOCUS_DEFAULTS);
    expect(d.logFocus).toBe(true);
    expect(d.logBreaks).toBe(false);
    expect(d.auto).toBe(false);
    expect(d.sound).toBe(true);
    expect(d.ambient).toBe('off');
  });
  it('keeps what was chosen and drops what is unclean', () => {
    const s = parseFocusSettings({ focus: 50, short: 999, every: 0, cycles: 3, auto: true, logFocus: false, logBreaks: true, sound: false, soundShort: false, vibrate: false, ambient: 'ocean', ambientVolume: 250, extra: 'x' });
    expect(s).toMatchObject({ focus: 50, short: 60, every: 1, cycles: 3, auto: true, logFocus: false, logBreaks: true, sound: false, soundShort: false, soundLong: true, vibrate: false, ambient: 'ocean', ambientVolume: 100 });
    expect(parseFocusSettings({ ambient: 'thunder', logFocus: 'yes', focus: 'abc' })).toMatchObject({ ambient: 'off', logFocus: true, focus: 25 });
    expect(parseFocusSettings(JSON.stringify({ focus: 40 })).focus).toBe(40);
    expect(parseFocusSettings('not json')).toEqual(FOCUS_DEFAULTS);
    expect('extra' in s).toBe(false);
  });
  it('keeps the daily goal and the reminder off until set, and holds them to the rules', () => {
    expect(FOCUS_DEFAULTS.goalMinutes).toBeNull();
    expect(FOCUS_DEFAULTS.reminderTime).toBeNull();
    expect(FOCUS_DEFAULTS.reminderDays).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(parseFocusSettings({ goalMinutes: 47 }).goalMinutes).toBe(45);
    expect(parseFocusSettings({ goalMinutes: 5 }).goalMinutes).toBe(15);
    expect(parseFocusSettings({ goalMinutes: 9999 }).goalMinutes).toBe(480);
    expect(parseFocusSettings({ goalMinutes: null }).goalMinutes).toBeNull();
    expect(parseFocusSettings({ goalMinutes: 'lots' }).goalMinutes).toBeNull();
    expect(parseFocusSettings({ reminderTime: '07:30' }).reminderTime).toBe('07:30');
    expect(parseFocusSettings({ reminderTime: '24:00' }).reminderTime).toBeNull();
    expect(parseFocusSettings({ reminderDays: [7, 1, 1, 9, 0, 2.5, '3'] }).reminderDays).toEqual([1, 3, 7]);
    expect(parseFocusSettings({ reminderDays: 'mon' }).reminderDays).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('counts the days a goal was met, and nothing without a goal', () => {
    expect(focusGoalMet([30, 90, 10, 60], 60)).toBe(2);
    expect(focusGoalMet([30, 90], null)).toBe(0);
    expect(focusGoalMet([], 30)).toBe(0);
    expect(focusGoalMet([Number.NaN, 30], 30)).toBe(1);
  });
  it('marks a mini break with one beat and the long break with three, and has serene sounds to pick from', () => {
    expect(BREAK_BEATS).toEqual({ short: 1, long: 3 });
    expect(AMBIENT_SOUNDS.map((a) => a.key)).toEqual(['off', 'rain', 'ocean', 'wind', 'hum', 'lofi']);
  });
});

import {
  amountInWords,
  CONTRACT_TEMPLATES,
  CONTRACT_VARS,
  defaultPortalShow,
  emptyInvoiceDoc,
  fillContractText,
  invoiceForClient,
  invoiceTotals,
  kpiFromInput,
  kpiShown,
  kpiStatus,
  kpiToInput,
  monthBounds,
  parseContractDoc,
  parseInvoiceDoc,
  parsePortalShow,
  PORTAL_NEVER,
  PORTAL_PARTS,
  parseTeamLinkShow,
  defaultTeamLinkShow,
  TEAM_LINK_PARTS,
  TEAM_LINK_ACTIONS,
  TEAM_LINK_BLOCKED,
  TEAM_LINK_NEVER,
  priceForUnits,
  utilisationPct,
  deliverableOverdue,
  type Invoice,
} from './index';

describe('the invoice calculator', () => {
  const plain = { discountMode: 'none', discountValue: 0, gstBps: 0, gstSplit: false, tdsBps: 0, tdsMode: 'none' } as const;
  it('adds the lines, and reproduces the sample invoice: five at 7,000', () => {
    const t = invoiceTotals([{ description: 'Package', quantity: 5, unitCents: 700000 }], plain);
    expect(t.subtotal).toBe(3500000);
    expect(t.total).toBe(3500000);
    expect(t.tdsAdjusted).toBe(0);
  });
  it('takes a flat or a percent discount off before GST, and never goes below zero', () => {
    const items = [{ description: 'x', quantity: 1, unitCents: 100000 }];
    expect(invoiceTotals(items, { ...plain, discountMode: 'percent', discountValue: 1000, gstBps: 1800 })).toMatchObject({ discount: 10000, taxable: 90000, gst: 16200, total: 106200 });
    expect(invoiceTotals(items, { ...plain, discountMode: 'flat', discountValue: 5_000_000 })).toMatchObject({ discount: 100000, taxable: 0, total: 0 });
  });
  it('splits GST into two halves that add back to the whole', () => {
    const t = invoiceTotals([{ description: 'x', quantity: 1, unitCents: 10001 }], { ...plain, gstBps: 1800, gstSplit: true });
    expect(t.cgst + t.sgst).toBe(t.gst);
    expect(t.total).toBe(10001 + t.gst);
  });
  it('adds TDS to the total so that after the client deducts it the person keeps the full amount', () => {
    for (const bpsRate of [100, 200, 500, 1000]) {
      const t = invoiceTotals([{ description: 'x', quantity: 1, unitCents: 3500000 }], { ...plain, tdsBps: bpsRate, tdsMode: 'grossup' });
      expect(t.netReceivable).toBeGreaterThanOrEqual(3500000 - 1);
      expect(t.netReceivable).toBeLessThanOrEqual(3500000 + 1);
      expect(t.total).toBe(3500000 + t.tdsAdjusted);
    }
  });
  it('can only show the TDS the client will deduct, without changing the total', () => {
    const t = invoiceTotals([{ description: 'x', quantity: 1, unitCents: 100000 }], { ...plain, tdsBps: 1000, tdsMode: 'show' });
    expect(t.total).toBe(100000);
    expect(t.tdsDeducted).toBe(10000);
    expect(t.netReceivable).toBe(90000);
  });
  it('never uses floats: every figure is a whole number', () => {
    const t = invoiceTotals([{ description: 'x', quantity: 3, unitCents: 3333 }], { ...plain, discountMode: 'percent', discountValue: 333, gstBps: 1200, tdsBps: 200, tdsMode: 'grossup' });
    for (const v of Object.values(t)) expect(Number.isInteger(v)).toBe(true);
  });
});

describe('the amount in words', () => {
  it('reads rupees with lakh and crore, and matches the sample', () => {
    expect(amountInWords(3500000)).toBe('THIRTY FIVE THOUSAND ONLY');
    expect(amountInWords(15000000)).toBe('ONE LAKH FIFTY THOUSAND ONLY');
    expect(amountInWords(185000_00)).toBe('ONE LAKH EIGHTY FIVE THOUSAND ONLY');
    expect(amountInWords(12_34_56_789_00)).toBe('TWELVE CRORE THIRTY FOUR LAKH FIFTY SIX THOUSAND SEVEN HUNDRED EIGHTY NINE ONLY');
    expect(amountInWords(0)).toBe('ZERO ONLY');
  });
  it('adds paise, and uses thousands and millions for other currencies', () => {
    expect(amountInWords(10050)).toBe('ONE HUNDRED RUPEES AND FIFTY PAISE ONLY');
    expect(amountInWords(123456789_00, 'USD')).toBe('ONE HUNDRED TWENTY THREE MILLION FOUR HUNDRED FIFTY SIX THOUSAND SEVEN HUNDRED EIGHTY NINE ONLY');
    expect(amountInWords(2550, 'USD')).toBe('TWENTY FIVE DOLLARS AND FIFTY CENTS ONLY');
  });
});

describe('what the client sees on an invoice', () => {
  const base = (): Invoice => ({
    id: 'i', number: 'SSBB-001', ownerName: 'Me', ownerHandle: null, clientName: 'C', clientEmail: '', items: [], totalCents: 0, currency: 'INR', status: 'sent', issueDate: '2026-09-22', dueDate: '2026-10-01', note: 'A private-ish note', token: 'T', paidAt: null, createdAt: '', revisedAt: null, agencyClientId: 'client-1',
    doc: parseInvoiceDoc({ from: { name: 'F', taxIds: [{ label: 'PAN', value: 'ABCDE1234F' }] }, to: { name: 'T', taxIds: [{ label: 'GSTIN', value: '08XXXXX' }] }, bank: { bankName: 'B', account: '123456', ifsc: 'SBIN0001', upi: 'a@upi' }, footnote: 'Foot' }),
  });
  it('shows everything by default, and never the owner\'s client id', () => {
    const v = invoiceForClient(base());
    expect(v.doc.bank.account).toBe('123456');
    expect(v.agencyClientId).toBeNull();
  });
  it('removes what each switch hides, so it never leaves the server', () => {
    const inv = base();
    inv.doc.show = { ...inv.doc.show, bank: false, taxIds: false, dueDate: false, notes: false };
    const v = invoiceForClient(inv);
    expect(v.doc.bank).toEqual({ bankName: '', holder: '', account: '', ifsc: '', upi: '' });
    expect(v.doc.from.taxIds).toEqual([]);
    expect(v.doc.to.taxIds).toEqual([]);
    expect(v.dueDate).toBeNull();
    expect(v.note).toBe('');
    expect(v.doc.footnote).toBe('');
    expect(JSON.stringify(v)).not.toContain('123456');
  });
  it('reads a saved design defensively', () => {
    const d = parseInvoiceDoc({ design: 'nonsense', gstBps: 99999, tdsMode: 'x', discountMode: 'flat', discountValue: -5 });
    expect(d.design).toBe('classic');
    expect(d.gstBps).toBe(2800);
    expect(d.tdsMode).toBe('none');
    expect(d.discountValue).toBe(0);
    expect(emptyInvoiceDoc().show.bank).toBe(true);
  });
  it('reads a choice only from a string, never from a one-item list', () => {
    const d = parseInvoiceDoc({ tdsMode: ['grossup'], tdsBps: 1000, design: ['mono'], discountMode: ['flat'], qtyLabel: ['Hours'] });
    expect(d.tdsMode).toBe('none');
    expect(d.design).toBe('classic');
    expect(d.discountMode).toBe('none');
    expect(d.qtyLabel).toBe('Qty');
    expect(parseInvoiceDoc({ tdsMode: 'grossup', design: 'mono' })).toMatchObject({ tdsMode: 'grossup', design: 'mono' });
  });
});

describe('the contract templates', () => {
  it('has unique section and question ids, and every blank it names is a known variable', () => {
    const known = new Set<string>(CONTRACT_VARS.map((v) => v.key));
    for (const t of CONTRACT_TEMPLATES) {
      const ids = t.doc.sections.map((s) => s.id);
      expect(new Set(ids).size, t.key).toBe(ids.length);
      for (const s of t.doc.sections) {
        for (const m of s.body.matchAll(/\{\{(\w+)\}\}/g)) expect(known.has(m[1]!), `${t.key}/${s.id}: ${m[1]}`).toBe(true);
        const qs = (s.questions ?? []).map((q) => q.id);
        expect(new Set(qs).size).toBe(qs.length);
      }
      expect(t.doc.sections.some((s) => s.kind === 'signatures'), t.key).toBe(true);
    }
  });
  it('survives being read back, and names no brand but the person\'s own', () => {
    // A name is a word the templates only ever write with a capital, and contact details are an address or a long number. So any name fails
    // here unless someone adds it to this list of plain words, and this file never has to hold a real one.
    const PLAIN_CAPITALS = new Set(['Address', 'Approach', 'Appropriate', 'Audio', 'B', 'Background', 'CAC', 'CTA', 'Camera', 'Caption', 'Challenges', 'Clean', 'Closing', 'Conflicts', 'Core', 'Creator', 'Debates', 'Demonstrate', 'Design', 'Disclaimer', 'Drive', 'Email', 'GOVERNING', 'GST', 'Generate', 'Guessing', 'Half', 'Hypothesis', 'INR', 'IP', 'India', 'Integration', 'Language', 'Learn', 'Length', 'Lighting', 'Motion', 'Music', 'Negative', 'Negotiables', 'Nothing', 'Objectives', 'Organic', 'Per', 'Personal', 'Phone', 'Positive', 'Quality', 'Quantities', 'ROAS', 'Rankings', 'Removing', 'Representation', 'Representative', 'Required', 'Reviews', 'Sound', 'Step', 'Target', 'Things', 'Transition', 'Two', 'Typography', 'UGC', 'Until', 'Viewer']);
    const inLowerCase = new Set(CONTRACT_TEMPLATES.flatMap((t) => JSON.stringify(t.doc).match(/\b[a-z]+\b/g) ?? []));
    for (const t of CONTRACT_TEMPLATES) {
      const back = parseContractDoc(JSON.parse(JSON.stringify(t.doc)));
      expect(back?.sections.length).toBe(t.doc.sections.length);
      const doc = JSON.stringify(t.doc);
      expect(doc, t.key).not.toMatch(/@|www\.|https?:|\w\.(?:app|com|in|org|net|co)\b|\d{5,}/i);
      for (const word of doc.match(/\b[A-Z][A-Za-z]*\b/g) ?? []) {
        if (!inLowerCase.has(word.toLowerCase())) expect(PLAIN_CAPITALS.has(word), `${t.key}: ${word}`).toBe(true);
      }
    }
  });
  it('fills what it knows and leaves a blank line for the rest', () => {
    expect(fillContractText('Hello {{client}} and {{brands}}', { client: ' Acme ' })).toBe('Hello Acme and __________');
  });
  it('prices a count by a package, or by whole blocks past the largest', () => {
    const pk = [{ name: 'A', units: 5, feeCents: 50000_00 }, { name: 'B', units: 10, feeCents: 85000_00 }, { name: 'C', units: 20, feeCents: 150000_00 }];
    const extra = { units: 5, feeCents: 35000_00 };
    expect(priceForUnits(pk, extra, 10)).toBe(85000_00);
    expect(priceForUnits(pk, extra, 25)).toBe(185000_00);
    expect(priceForUnits(pk, extra, 30)).toBe(220000_00);
    expect(priceForUnits(pk, extra, 22)).toBeNull();
    expect(priceForUnits(pk, extra, 7)).toBeNull();
  });
});

describe('the client dashboard link', () => {
  it('starts with the plain parts on and the four that name money, hours or agreements off', () => {
    const d = defaultPortalShow();
    for (const k of ['waiting', 'coming', 'published', 'progress', 'notes', 'docs']) expect(d[k as keyof typeof d], k).toBe(true);
    for (const k of ['channels', 'hours', 'invoices', 'contracts']) expect(d[k as keyof typeof d], k).toBe(false);
    expect(PORTAL_PARTS.length).toBe(10);
  });
  it('takes a saved switch only when it is a real true or false', () => {
    expect(parsePortalShow({ hours: true, canApprove: false, waiting: 'yes', nonsense: true })).toMatchObject({ hours: true, canApprove: false, waiting: true });
  });
  it('says plainly what is never shown', () => {
    expect(PORTAL_NEVER.join(' ')).toMatch(/private notes/i);
    expect(PORTAL_NEVER.join(' ')).toMatch(/Army/);
  });
});

describe('the team link for a client\'s own team', () => {
  it('has no paper part to switch on', () => {
    const keys = [...TEAM_LINK_PARTS, ...TEAM_LINK_ACTIONS].map((p) => p.key as string);
    for (const k of TEAM_LINK_BLOCKED) expect(keys, k).not.toContain(k);
    for (const k of ['invoices', 'contracts', 'docs', 'hours', 'retainer', 'onboarding', 'billing']) expect(keys, k).not.toContain(k);
    // Every team part is a part the client page has too, so it reads the same rows.
    const client = PORTAL_PARTS.map((p) => p.key as string);
    for (const p of TEAM_LINK_PARTS) expect(client).toContain(p.key);
  });
  it('drops a paper part however it was saved', () => {
    const v = parseTeamLinkShow({ invoices: true, contracts: true, docs: true, hours: true, retainer: true, constructor: true, waiting: false, canApprove: true });
    expect(Object.keys(v).sort()).toEqual(Object.keys(defaultTeamLinkShow()).sort());
    for (const k of ['invoices', 'contracts', 'docs', 'hours', 'retainer']) expect(k in v, k).toBe(false);
    expect(v).toMatchObject({ waiting: false, canApprove: true });
    expect(parseTeamLinkShow('nonsense')).toEqual(defaultTeamLinkShow());
    expect(parseTeamLinkShow({ waiting: 'yes' }).waiting).toBe(true);
  });
  it('starts with approving off, and says what is never on it', () => {
    expect(defaultTeamLinkShow().canApprove).toBe(false);
    expect(defaultTeamLinkShow().canComment).toBe(true);
    const never = TEAM_LINK_NEVER.join(' ');
    for (const w of [/invoice/i, /agreement/i, /document/i, /retainer/i, /onboarding/i, /money/i, /private notes/i]) expect(never).toMatch(w);
  });
});

describe('agency numbers and business metrics', () => {
  it('knows a month\'s first and last day, leap years included', () => {
    expect(monthBounds('2026-09')).toEqual({ start: '2026-09-01', end: '2026-09-30' });
    expect(monthBounds('2028-02').end).toBe('2028-02-29');
  });
  it('works utilisation out against the hours a person set for the weeks in the stretch', () => {
    expect(utilisationPct(30 * 60, 30, 7)).toBe(100);
    expect(utilisationPct(15 * 60, 30, 7)).toBe(50);
    expect(utilisationPct(60, 0, 7)).toBe(0);
  });
  it('calls a piece late only until it is live', () => {
    expect(deliverableOverdue('making', '2026-10-01', null, '2026-10-02')).toBe(true);
    expect(deliverableOverdue('published', '2026-10-01', null, '2026-10-02')).toBe(false);
    expect(deliverableOverdue('approved', '2026-09-01', '2026-10-05', '2026-10-02')).toBe(false);
    expect(deliverableOverdue('idea', null, null, '2026-10-02')).toBe(false);
  });
  it('judges a metric against its target in either direction', () => {
    expect(kpiStatus(10, 10, 'up')).toBe('on');
    expect(kpiStatus(8, 10, 'up')).toBe('near');
    expect(kpiStatus(7, 10, 'up')).toBe('off');
    expect(kpiStatus(9, 10, 'down')).toBe('on');
    expect(kpiStatus(12, 10, 'down')).toBe('near');
    expect(kpiStatus(13, 10, 'down')).toBe('off');
    expect(kpiStatus(null, 10, 'up')).toBe('none');
    expect(kpiStatus(5, 0, 'up')).toBe('none');
  });
  it('stores money as cents and hours as minutes, and shows them back', () => {
    expect(kpiFromInput('money', 1234.5)).toBe(123450);
    expect(kpiFromInput('hours', 1.5)).toBe(90);
    expect(kpiToInput('money', 123450)).toBe(1234.5);
    expect(kpiToInput('hours', 90)).toBe(1.5);
    expect(kpiShown('hours', 90, 'INR')).toBe('1h 30m');
    expect(kpiShown('percent', 82, 'INR')).toBe('82%');
    expect(kpiShown('money', 3500000, 'INR')).toBe('₹35,000');
  });
});

import { blockTimeLabel, dayBlocks, focusQualityName, FOCUS_QUALITY, planStrength, planWeek, projectPace, PLAN_DAY_MINUTES, type PlanTask } from './index';

describe('the week plan', () => {
  const task = (id: string, o: Partial<PlanTask> = {}): PlanTask => ({ id, title: `Task ${id}`, relationship: 'self', estimateMin: 60, priority: null, doDate: null, dueDate: null, ...o });
  const today = '2026-11-02'; // a Monday
  it('suggests a day for a task that has none, and leaves the ones that have a day alone', () => {
    const p = planWeek(today, [task('a'), task('b', { doDate: '2026-11-04' }), task('c', { dueDate: '2026-11-05' })]);
    expect(p.suggestions.map((s) => s.id)).toEqual(['a']);
    expect(p.days.find((d) => d.date === '2026-11-04')!.plannedMin).toBe(60);
    expect(p.days.find((d) => d.date === '2026-11-05')!.plannedMin).toBe(60);
  });
  it('spreads the week: each task goes on the lightest day it fits, not the first', () => {
    const p = planWeek(today, [task('a', { doDate: today }), task('b'), task('c')]);
    const days = p.suggestions.map((s) => s.day);
    expect(days[0]).not.toBe(today);
    expect(new Set(days).size).toBe(2);
  });
  it('puts the top priority first and says why', () => {
    const p = planWeek(today, [task('low', { priority: 3 }), task('hot', { priority: 0 }), task('plain')]);
    expect(p.suggestions[0]!.id).toBe('hot');
    expect(p.suggestions[0]!.reason).toMatch(/P0/);
  });
  it('never fills a day past its hours, and says what did not fit', () => {
    const many = Array.from({ length: 30 }, (_, i) => task(`t${i}`, { estimateMin: 120 }));
    const p = planWeek(today, many, 240);
    for (const d of p.days) expect(d.plannedMin + d.suggestedMin).toBeLessThanOrEqual(240);
    expect(p.suggestions.length).toBe(14);
    expect(p.noRoom.length).toBe(16);
    expect(p.notes.join(' ')).toMatch(/do not fit/);
  });
  it('counts a task with no estimate as thirty minutes, and flags a day that is already too full', () => {
    const p = planWeek(today, [task('a', { doDate: today, estimateMin: 200 }), task('b', { doDate: today, estimateMin: 100 }), task('c', { doDate: today, estimateMin: null })]);
    expect(p.days[0]!.plannedMin).toBe(330);
    expect(p.days[0]!.overloaded).toBe(true);
    expect(p.notes.join(' ')).toMatch(/Monday has 5h 30m planned/);
  });
  it('counts a late task on today', () => {
    const p = planWeek(today, [task('late', { dueDate: '2026-10-30' })]);
    expect(p.days[0]!.tasks).toBe(1);
    expect(p.notes.join(' ')).toMatch(/1 late task is counted on today/);
  });
  it('scores a plan out of a hundred, and a better plan scores higher', () => {
    const empty = planWeek(today, []);
    expect(empty.strengthNow.score).toBe(0);
    const open = Array.from({ length: 7 }, (_, i) => task(`o${i}`));
    const p = planWeek(today, open);
    expect(p.strengthWith.score).toBeGreaterThan(p.strengthNow.score);
    expect(p.strengthWith.score).toBeLessThanOrEqual(100);
    expect(p.strengthWith.parts.reduce((a, x) => a + x.max, 0)).toBe(100);
    expect(planStrength([{ min: 600, tasks: 3 }], PLAN_DAY_MINUTES, 0, 3).parts[1]!.score).toBe(0);
  });
  it('writes nothing and is the same every time for the same week', () => {
    const t = [task('a'), task('b', { priority: 1 }), task('c')];
    expect(JSON.stringify(planWeek(today, t))).toBe(JSON.stringify(planWeek(today, t)));
  });
});

describe('time blocks', () => {
  it('lays timed tasks out as blocks with their length, and finds the free time between', () => {
    const d = dayBlocks([
      { id: 'a', title: 'Edit', dueTime: '09:00', estimateMin: 90 },
      { id: 'b', title: 'Call', dueTime: '13:00', estimateMin: 30 },
      { id: 'c', title: 'Someday', dueTime: null, estimateMin: 20 },
    ]);
    expect(d.blocks.map((b) => [b.start, b.end])).toEqual([[540, 630], [780, 810]]);
    expect(d.free).toEqual([{ start: 630, end: 780 }]);
    expect(d.untimed).toBe(1);
  });
  it('flags a block that starts before the one before it ends, and gives an untimed length of thirty minutes', () => {
    const d = dayBlocks([{ id: 'a', title: 'A', dueTime: '10:00', estimateMin: 60 }, { id: 'b', title: 'B', dueTime: '10:30', estimateMin: null }]);
    expect(d.blocks[1]!.overlaps).toBe(true);
    expect(d.blocks[1]!.end - d.blocks[1]!.start).toBe(30);
    expect(d.free).toEqual([]);
  });
  it('reads a time of day plainly', () => {
    expect(blockTimeLabel(540)).toBe('9 am');
    expect(blockTimeLabel(13 * 60 + 5)).toBe('1:05 pm');
    expect(blockTimeLabel(0)).toBe('12 am');
    expect(blockTimeLabel(12 * 60)).toBe('12 pm');
  });
});

describe('a project\'s pace', () => {
  it('is on track when the share of tasks done keeps up with the time gone', () => {
    const p = projectPace('2026-10-01T08:00:00Z', '2026-10-31', 15, 30, '2026-10-16');
    expect(p).toMatchObject({ status: 'on', day: 16, of: 31 });
    expect(p.line).toMatch(/Day 16 of 31/);
  });
  it('slips, then falls behind, as the gap grows', () => {
    expect(projectPace('2026-10-01T00:00:00Z', '2026-10-31', 8, 30, '2026-10-16').status).toBe('slipping');
    expect(projectPace('2026-10-01T00:00:00Z', '2026-10-31', 1, 30, '2026-10-16').status).toBe('behind');
  });
  it('is behind once past its due day with tasks left, and on track when everything is done', () => {
    expect(projectPace('2026-10-01T00:00:00Z', '2026-10-10', 3, 5, '2026-10-20').status).toBe('behind');
    expect(projectPace('2026-10-01T00:00:00Z', '2026-10-10', 5, 5, '2026-10-20').status).toBe('on');
  });
  it('has no pace to judge without a due day or tasks, and never counts a day before the start', () => {
    expect(projectPace('2026-10-01T00:00:00Z', null, 1, 2, '2026-10-05').status).toBe('none');
    expect(projectPace('2026-10-01T00:00:00Z', '2026-10-31', 0, 0, '2026-10-05').status).toBe('none');
    expect(projectPace('2026-10-10T00:00:00Z', '2026-10-31', 0, 4, '2026-10-05').day).toBe(1);
  });
});

describe('focus quality', () => {
  it('has five named steps and names a rating plainly', () => {
    expect(FOCUS_QUALITY.map((q) => q.value)).toEqual([1, 2, 3, 4, 5]);
    expect(focusQualityName(4)).toBe('Focused');
    expect(focusQualityName(3.6)).toBe('Focused');
    expect(focusQualityName(null)).toBe('Not rated');
  });
});

import { buildCalendar, icsEscape, icsFold, type IcsTask } from './index';

describe('the private calendar', () => {
  const t = (o: Partial<IcsTask> = {}): IcsTask => ({ id: 'n1', title: 'Edit the reel', relationship: 'servant_leader', day: '2026-11-03', dueTime: null, estimateMin: null, priority: null, ...o });
  const now = new Date('2026-11-01T10:00:00Z');
  it('is a calendar file with CRLF lines and one event for each task', () => {
    const f = buildCalendar([t(), t({ id: 'n2' })], 'Asia/Kolkata', now);
    expect(f.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(f.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(f.match(/BEGIN:VEVENT/g)?.length).toBe(2);
    expect(f.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });
  it('puts a timed task at its time in the person\'s zone, as long as its estimate', () => {
    const f = buildCalendar([t({ dueTime: '09:00', estimateMin: 90 })], 'Asia/Kolkata', now);
    expect(f).toContain('DTSTART:20261103T033000Z');
    expect(f).toContain('DTEND:20261103T050000Z');
  });
  it('makes a task with no time an all-day event, and gives a short one thirty minutes', () => {
    expect(buildCalendar([t()], 'Asia/Kolkata', now)).toContain('DTSTART;VALUE=DATE:20261103\r\nDTEND;VALUE=DATE:20261104');
    expect(buildCalendar([t({ dueTime: '10:00' })], 'UTC', now)).toContain('DTEND:20261103T103000Z');
  });
  it('escapes what would break the file, and folds long lines', () => {
    expect(icsEscape('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne');
    const long = icsFold(`SUMMARY:${'x'.repeat(200)}`);
    for (const line of long.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75);
  });
  it('carries the title, the pillar and the priority and nothing else', () => {
    const f = buildCalendar([t({ priority: 0 })], 'UTC', now);
    expect(f).toContain('SUMMARY:Edit the reel');
    expect(f).toContain('PRIORITY:1');
    expect(f).toContain('CATEGORIES:');
    expect(f).not.toMatch(/NOTE|journal|mood/i);
  });
});

import { nextOnOrAfter, occurrencesBetween, reviewPeriodFor } from './index';

describe('scheduled reviews', () => {
  it('opens the period that just ended on the first day of a period, and the one the day is in otherwise', () => {
    expect(reviewPeriodFor('week', '2026-11-02')).toMatchObject({ start: '2026-10-26', end: '2026-11-01' });
    expect(reviewPeriodFor('week', '2026-11-04')).toMatchObject({ start: '2026-11-02', end: '2026-11-08' });
    expect(reviewPeriodFor('month', '2026-12-01')).toMatchObject({ start: '2026-11-01', end: '2026-11-30' });
    expect(reviewPeriodFor('month', '2026-11-30')).toMatchObject({ start: '2026-11-01', end: '2026-11-30' });
  });
  it('lists the days a weekly rule falls on, choosing the weekdays', () => {
    const rule = { kind: 'weekly', every: 1, days: [1, 5], until: null } as const;
    expect(occurrencesBetween('2026-11-02', rule, '2026-11-01', '2026-11-15')).toEqual(['2026-11-02', '2026-11-06', '2026-11-09', '2026-11-13']);
  });
  it('lists a monthly rule on its day, and a day past the end of a short month falls on its last day', () => {
    const rule = { kind: 'monthly', every: 1, days: [], until: null } as const;
    expect(occurrencesBetween('2026-01-31', rule, '2026-02-01', '2026-04-30')).toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
  });
  it('lists one day for a review that does not repeat, only when it is in range', () => {
    expect(occurrencesBetween('2026-11-20', null, '2026-11-01', '2026-11-30')).toEqual(['2026-11-20']);
    expect(occurrencesBetween('2026-12-20', null, '2026-11-01', '2026-11-30')).toEqual([]);
  });
  it('stops at the end day of a rule, and never lists a day before it began', () => {
    const rule = { kind: 'weekly', every: 1, days: [], until: '2026-11-16' } as const;
    expect(occurrencesBetween('2026-11-09', rule, '2026-11-01', '2026-12-31')).toEqual(['2026-11-09', '2026-11-16']);
  });
  it('does not fire on the first date when a weekly rule names other weekdays', () => {
    const mondays = { kind: 'weekly', every: 1, days: [1], until: null } as const;
    expect(occurrencesBetween('2026-11-01', mondays, '2026-11-01', '2026-11-20')).toEqual(['2026-11-02', '2026-11-09', '2026-11-16']);
    expect(nextOnOrAfter('2026-11-01', mondays, '2026-11-01')).toBe('2026-11-02');
  });
  it('finds the next day on or after a day', () => {
    const rule = { kind: 'monthly', every: 1, days: [], until: null } as const;
    expect(nextOnOrAfter('2026-09-15', rule, '2026-11-02')).toBe('2026-11-15');
    expect(nextOnOrAfter('2026-11-15', rule, '2026-11-15')).toBe('2026-11-15');
    expect(nextOnOrAfter('2026-09-15', null, '2026-11-02')).toBeNull();
    expect(nextOnOrAfter('2026-09-15', { kind: 'weekly', every: 1, days: [], until: '2026-10-01' }, '2026-11-02')).toBeNull();
  });
});

describe('setup: agencies, clients and planning', () => {
  it('gives an agency owner the Agency app whatever else they came for', () => {
    for (const g of SETUP_GOALS) {
      const keys = matchSetup({ identities: ['agency_owner'], goals: [g.key], blockers: [] }).apps.map((a) => a.key);
      expect(keys, g.key).toContain('agency');
    }
  });
  it('says why in the person\'s own words, for each pair that matters', () => {
    const why = (identities: string[], goals: string[], app: string) => matchSetup({ identities, goals, blockers: [] }).apps.find((a) => a.key === app)?.why;
    expect(why(['agency_owner'], ['clients'], 'agency')).toBe('Because you run an agency and want all your client work in one place, with your team on its Team tab.');
    expect(why(['freelancer'], ['clients'], 'agency')).toBe('Because you work for clients and want their work, time and invoices in one place.');
    expect(why(['creator'], ['clients'], 'agency')).toBe('Because you make content for brands and want their work and invoices in one place.');
    expect(why(['founder'], ['plan'], 'reviews')).toBe('Because you run a business and can track its numbers in each review.');
    expect(matchSetup({ identities: [], goals: ['plan'], blockers: [] }).apps.map((a) => a.key)).toContain('reviews');
  });
  it('offers the goals in their groups, and tells what Plan my week is on the goal\'s own card', () => {
    const plan = SETUP_GOALS.find((g) => g.key === 'plan')!;
    expect(plan.blurb).toMatch(/Plan my week/);
    expect(plan.blurb).toMatch(/Daily/);
    expect(SETUP_GOAL_GROUPS.flatMap((g) => g.keys)).toEqual(expect.arrayContaining(['clients', 'plan']));
  });
  it('reads an agency owner and their goal from their own words, and leaves a brand owner alone', () => {
    const r = readAbout('I run a content agency and want to manage my clients and invoices.');
    expect(r.identities).toContain('agency_owner');
    expect(r.goals).toContain('clients');
    expect(readAbout('I run a content agency.').identities).toEqual(['agency_owner']);
    expect(readAbout('I run a small skincare brand and want to sell more online.').identities).toEqual(['founder']);
    expect(readAbout('I want to plan my week and stay organised').goals).toEqual(['plan']);
  });
  it('says who they are in one line', () => {
    expect(identityLine({ identities: ['agency_owner'], goals: ['clients'], blockers: [] })).toBe('An agency or studio owner, here to manage your clients and invoices.');
    expect(identityLine({ identities: ['freelancer', 'editor'], goals: ['plan'], blockers: [] })).toBe('A freelance video editor, here to plan your week and stay on track.');
  });
  it('describes the apps that changed in words that are still true', () => {
    expect(SETUP_APP_LINES.agency).toMatch(/clients/);
    expect(SETUP_APP_LINES.agency).toMatch(/invoices/);
    expect(SETUP_APP_LINES.reviews).toMatch(/reminders/);
    expect(SETUP_APP_LINES.mindful).toMatch(/lo-fi/i);
    expect(SETUP_APP_LINES.coaching).toMatch(/choose what/);
  });
  it('keeps the apps a role gets distinct enough across every goal, with the new role and goals in', () => {
    const roles = IDENTITIES.filter((i) => i.kind === 'role');
    const sets = new Set<string>();
    let pairs = 0;
    for (const r of roles) for (const g of SETUP_GOALS) {
      sets.add(matchSetup({ identities: [r.key], goals: [g.key], blockers: [] }).apps.map((a) => a.key).sort().join());
      pairs += 1;
    }
    expect(roles.some((r) => r.key === 'agency_owner')).toBe(true);
    expect(sets.size / pairs).toBeGreaterThan(0.9);
  });
});

import { DAY_TYPE_KEYS, dayTypeFor, TEAM_ROLE_META } from './index';

describe('setup: the roles the app has now', () => {
  const keys = (identities: string[], goals: string[]) => matchSetup({ identities, goals, blockers: [] }).apps.map((a) => a.key);
  it('names a team role with the word Agency uses for it, and keeps the old keys', () => {
    const tag = (k: string) => IDENTITIES.find((i) => i.key === k)!;
    expect(tag('creator').label).toBe(TEAM_ROLE_META.content_creator.name);
    expect(tag('shooter').label).toBe(TEAM_ROLE_META.videographer.name);
    expect(tag('editor').label).toBe(TEAM_ROLE_META.editor.name);
    for (const k of ['creator', 'freelancer', 'student', 'employee', 'founder', 'agency_owner', 'explorer', 'coach', 'parent', 'editor', 'shooter', 'reader', 'runner']) expect(IDENTITIES.some((i) => i.key === k), k).toBe(true);
    for (const k of ['agency_team', 'brand_client', 'run_host']) expect(tag(k).kind, k).toBe('role');
    expect(tag('brand_client').label).toBe('Brand or client');
  });
  it('leans each new role to the apps it needs, whatever the goal', () => {
    for (const g of SETUP_GOALS) {
      expect(keys(['agency_team'], [g.key]), g.key).toContain('agency');
      expect(keys(['run_host'], [g.key]), g.key).toContain('run');
      const brand = keys(['brand_client'], [g.key]);
      expect(brand.includes('army') || brand.includes('agency'), g.key).toBe(true);
    }
    expect(keys(['brand_client'], ['grow'])).toEqual(expect.arrayContaining(['army', 'agency']));
    expect(keys(['freelancer', 'editor'], ['work', 'learn'])).toEqual(expect.arrayContaining(['work', 'army', 'agency', 'school']));
    expect(keys(['freelancer', 'editor'], ['work'])).toEqual(expect.arrayContaining(['work', 'army', 'agency']));
    expect(keys(['freelancer', 'shooter'], ['work'])).toEqual(expect.arrayContaining(['work', 'army', 'agency']));
    expect(keys([], ['learn']).length).toBeGreaterThan(0);
    expect(keys(['reader'], ['learn'])).toEqual(expect.arrayContaining(['school', 'knowledge']));
  });
  it('names the Team tab whenever an agency owner gets Agency', () => {
    for (const g of SETUP_GOALS) {
      const why = matchSetup({ identities: ['agency_owner'], goals: [g.key], blockers: [] }).apps.find((a) => a.key === 'agency')?.why;
      expect(why, g.key).toMatch(/Team tab/);
    }
    expect(matchSetup({ identities: ['agency_team'], goals: ['clients'], blockers: [] }).apps.find((a) => a.key === 'agency')?.why).toMatch(/Team tab/);
    // A weaker pair (an editor who wants work) never takes the Team tab out of an agency owner's reason.
    expect(matchSetup({ identities: ['agency_owner', 'editor'], goals: ['work'], blockers: [] }).apps.find((a) => a.key === 'agency')?.why).toMatch(/Team tab/);
  });
  it('says the new roles in one line', () => {
    expect(identityLine({ identities: ['brand_client'], goals: ['grow'], blockers: [] })).toBe('A brand or client, here to grow an audience.');
    expect(identityLine({ identities: ['agency_team', 'editor'], goals: ['learn'], blockers: [] })).toBe('An agency video editor, here to learn a skill.');
    expect(identityLine({ identities: ['run_host'], goals: ['people'], blockers: [] })).toBe('A run club host, here to meet people.');
    expect(identityLine({ identities: ['creator'], goals: [], blockers: [] })).toBe('A content creator.');
  });
  it('reads the new roles from your own words, the longest phrase winning', () => {
    expect(readAbout('I host a run club every Sunday').identities).toEqual(['run_host']);
    expect(readAbout('I work at an agency as an editor').identities).toEqual(expect.arrayContaining(['agency_team', 'editor']));
    expect(readAbout('I work at an agency as an editor').identities).not.toContain('employee');
    expect(readAbout('I am a brand manager and we hire creators').identities).toEqual(['brand_client']);
    expect(readAbout('I run a content agency.').identities).toEqual(['agency_owner']);
    expect(readAbout('I work in a bank').identities).toEqual(['employee']);
    expect(readAbout('I host a podcast').identities).toEqual(expect.arrayContaining(['host', 'podcast']));
    // A stage's phrase never hides the role inside it.
    expect(readAbout("I'm a full time creator").identities).toEqual(['creator', 'full_time']);
  });
  it('gives the day a role implies, the most specific tag first', () => {
    for (const i of IDENTITIES) if (i.dayType) expect(DAY_TYPE_KEYS, i.key).toContain(i.dayType);
    expect(dayTypeFor(['student', 'freelancer', 'editor'])).toBe('deep_work');
    expect(dayTypeFor(['creator'])).toBe('create');
    expect(dayTypeFor(['student'])).toBe('learning');
    expect(dayTypeFor(['explorer', 'Dancer'])).toBeNull();
  });
});

describe('what is worth a look in the week plan', () => {
  const t = (id: string, o: Partial<PlanTask> = {}): PlanTask => ({ id, title: `Task ${id}`, relationship: 'self', estimateMin: 60, priority: null, doDate: null, dueDate: null, ...o });
  const today = '2026-11-02';
  it('names the tasks each line is about, so the screen can offer the fix', () => {
    const p = planWeek(today, [t('late', { dueDate: '2026-10-30', estimateMin: null }), t('a', { doDate: today, estimateMin: 200 }), t('b', { doDate: today, estimateMin: 100 }), t('c', { doDate: '2026-11-03', estimateMin: null })]);
    const kinds = p.attention.map((a) => a.kind);
    expect(kinds).toEqual(expect.arrayContaining(['heavy', 'late', 'empty', 'unsized']));
    expect(p.attention.find((a) => a.kind === 'late')!.tasks.map((x) => x.id)).toEqual(['late']);
    expect(p.attention.find((a) => a.kind === 'unsized')!.tasks.map((x) => x.id).sort()).toEqual(['c', 'late']);
    expect(p.attention.find((a) => a.kind === 'heavy')!.tasks.map((x) => x.id).sort()).toEqual(['a', 'b', 'late']);
    expect(p.attention.find((a) => a.kind === 'empty')!.days.length).toBeGreaterThan(0);
  });
  it('keeps the plain lines the same as before, and at most four', () => {
    const p = planWeek(today, [t('a', { doDate: today, estimateMin: 300 })]);
    expect(p.notes).toEqual(p.attention.map((a) => a.text));
    expect(p.notes.length).toBeLessThanOrEqual(4);
  });
  it('lists the tasks that did not fit, for a line that says so', () => {
    const many = Array.from({ length: 30 }, (_, i) => t(`t${i}`, { estimateMin: 120 }));
    const room = planWeek(today, many, 240).attention.find((a) => a.kind === 'noRoom')!;
    expect(room.tasks.length).toBe(12);
    expect(room.tasks.every((x) => x.day === null)).toBe(true);
  });
});

import { icsEscape, icsFold, parseLinkBlocks, zonedToUtc } from './index';
import { describe as describeFixes, expect as expectFix, it as itFixes } from 'vitest';

describeFixes('repeats, times and calendar text found in the bug sweep', () => {
  itFixes('a monthly task that fell on a short month goes back to its own day', () => {
    const rule = parseRepeat({ kind: 'monthly', every: 1 })!;
    // Each tick spawns the next from the day the last one was on, carrying the day it started on.
    let base = '2026-01-31';
    let carried = rule;
    const chain: string[] = [base];
    for (let i = 0; i < 4; i += 1) {
      const next = nextOccurrence(carried, base, base)!;
      carried = parseRepeat({ ...carried, anchor: carried.anchor ?? chain[0] })!;
      base = next;
      chain.push(next);
    }
    expectFix(chain).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31']);
  });
  itFixes('a leap day comes back on the 29th in the next leap year', () => {
    let rule = parseRepeat({ kind: 'yearly', every: 1 })!;
    let base = '2028-02-29';
    const seen: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const next = nextOccurrence(rule, base, base)!;
      rule = parseRepeat({ ...rule, anchor: rule.anchor ?? '2028-02-29' })!;
      base = next;
      seen.push(next);
    }
    expectFix(seen).toEqual(['2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29']);
  });
  itFixes('a repeat that ends on a day that does not exist has no end', () => {
    expectFix(parseRepeat({ kind: 'daily', every: 1, until: '2026-13-45' })!.until).toBeNull();
    expectFix(parseRepeat({ kind: 'daily', every: 1, until: '2026-02-30' })!.until).toBeNull();
    expectFix(parseRepeat({ kind: 'daily', every: 1, until: '2026-02-28' })!.until).toBe('2026-02-28');
  });
  itFixes('the wake and sleep ramp never moves someone later, and works for any hour', () => {
    expectFix(rampTime('05:00', '06:30', 0, 'earlier')).toBe('05:00');
    expectFix(rampTime('22:00', '23:30', 0, 'earlier')).toBe('22:00');
    expectFix(rampTime('13:00', '06:30', 0, 'earlier')).toBe('13:00');
    expectFix(rampTime('13:00', '06:30', 2, 'earlier')).toBe('12:00');
    expectFix(rampTime('08:30', '06:30', 2, 'earlier')).toBe('07:30');
    expectFix(rampTime('08:30', '06:30', 9, 'earlier')).toBe('06:30');
    expectFix(rampTime('01:30', '23:30', 1, 'earlier')).toBe('01:00');
  });
  itFixes('a lone carriage return in a title cannot break a calendar line', () => {
    expectFix(icsEscape('a\rb')).toBe('a\\nb');
    expectFix(icsEscape('a\r\nb')).toBe('a\\nb');
  });
  itFixes('a calendar line is folded before 75 bytes and never inside a character', () => {
    const enc = new TextEncoder();
    const deva = 'SUMMARY:' + 'क'.repeat(60);
    const folded = icsFold(deva);
    for (const part of folded.split('\r\n')) expectFix(enc.encode(part).length).toBeLessThanOrEqual(75);
    expectFix(folded.split('\r\n').map((p, i) => (i === 0 ? p : p.slice(1))).join('')).toBe(deva);
    expectFix(icsFold('SUMMARY:short')).toBe('SUMMARY:short');
  });
  itFixes('a time inside the spring-forward gap lands an hour later, not earlier', () => {
    expectFix(zonedToUtc('2026-03-08', 2 * 60 + 30, 'America/New_York').toISOString()).toBe('2026-03-08T07:30:00.000Z');
    expectFix(zonedToUtc('2026-03-29', 2 * 60 + 30, 'Europe/Berlin').toISOString()).toBe('2026-03-29T01:30:00.000Z');
    expectFix(zonedToUtc('2026-07-01', 9 * 60, 'Asia/Kolkata').toISOString()).toBe('2026-07-01T03:30:00.000Z');
    expectFix(zonedToUtc('2026-11-01', 1 * 60 + 30, 'America/New_York').getTime()).toBeGreaterThan(0);
  });
  itFixes('link blocks keep https links without control characters, and every block has its own id', () => {
    const blocks = parseLinkBlocks([
      { type: 'link', title: 'a', url: 'https://example.com/\u0000' },
      { type: 'link', id: 'x', title: 'b', url: 'https://example.com/b' },
      { type: 'link', id: 'x', title: 'c', url: 'https://example.com/c' },
      { type: 'link', title: 'd', url: 'https://example.com/d' },
    ]);
    expectFix(blocks.map((b) => b.title)).toEqual(['b', 'c', 'd']);
    expectFix(new Set(blocks.map((b) => b.id)).size).toBe(blocks.length);
    expectFix(blocks.every((b) => b.id.length > 0)).toBe(true);
  });
  itFixes('a link block whose type is not a string is dropped', () => {
    expectFix(parseLinkBlocks([{ type: ['link'], title: 'x' }])).toEqual([]);
    expectFix(parseLinkBlocks([{ type: 'link', title: 'x', url: 'https://example.com/x' }]).length).toBe(1);
  });
});

import { typedCents, kpiFromInput } from './index';
describeFixes('typed money becomes cents without a float', () => {
  itFixes('reads the digits', () => {
    expectFix(typedCents('1.005')).toBe(101);
    expectFix(typedCents('1,250.50')).toBe(125050);
    expectFix(typedCents('0.1')).toBe(10);
    expectFix(typedCents('19.99')).toBe(1999);
    expectFix(typedCents('.5')).toBe(50);
    expectFix(typedCents('')).toBe(0);
    expectFix(typedCents(8.675)).toBe(868);
    expectFix(Number.isNaN(typedCents('abc'))).toBe(true);
    expectFix(Number.isNaN(typedCents('1e21'))).toBe(true);
    expectFix(kpiFromInput('money', 1.005)).toBe(101);
  });
  itFixes('reads a decimal comma, and keeps lakh and thousands grouping', () => {
    expectFix(typedCents('12,50')).toBe(1250);
    expectFix(typedCents('0,99')).toBe(99);
    expectFix(typedCents('1,5')).toBe(150);
    expectFix(typedCents('-12,50')).toBe(-1250);
    expectFix(Number.isNaN(typedCents('1.234,56'))).toBe(true);
    expectFix(typedCents('1,250')).toBe(125_000);
    expectFix(typedCents('30,000')).toBe(3_000_000);
    expectFix(typedCents('1,00,000')).toBe(10_000_000);
    expectFix(typedCents('1,50,000')).toBe(15_000_000);
    expectFix(typedCents('1,299.50')).toBe(129_950);
    expectFix(typedCents('₹1,299')).toBe(129_900);
    expectFix(typedCents('1,00,000.50')).toBe(10_000_050);
  });
});

describe('chat channels', () => {
  it('a slug is lower case letters and numbers joined by hyphens', () => {
    expect(channelSlug('  Morning Pages!  ')).toBe('morning-pages');
    expect(channelSlug('Love & Family -- Q/A')).toBe('love-family-q-a');
    expect(channelSlug('!!!')).toBe('');
    expect(channelSlug('a'.repeat(80)).length).toBe(32);
    expect(channelSlug('नमस्ते दोस्त')).not.toBe('');
    expect(channelSlug('x'.repeat(31) + '--y')).not.toMatch(/-$/);
  });
  it('a name needs letters and fits the limit', () => {
    expect(channelNameProblem('Writers')).toBeNull();
    expect(channelNameProblem('a')).not.toBeNull();
    expect(channelNameProblem('   ')).not.toBeNull();
    expect(channelNameProblem('????')).not.toBeNull();
    expect(channelNameProblem('x'.repeat(MAX_CHANNEL_NAME + 1))).not.toBeNull();
    expect(channelNameProblem(42)).not.toBeNull();
  });
  it('a line is trimmed, tidied and checked', () => {
    expect(channelMessageProblem('')).not.toBeNull();
    expect(channelMessageProblem('   ')).not.toBeNull();
    expect(channelMessageProblem('hello')).toBeNull();
    expect(channelMessageProblem('x'.repeat(MAX_CHANNEL_MESSAGE + 1))).not.toBeNull();
    expect(cleanChannelMessage('  a\r\n\r\n\r\n\r\nb  ')).toBe('a\n\nb');
    expect(cleanChannelMessage('y'.repeat(MAX_CHANNEL_MESSAGE + 50)).length).toBe(MAX_CHANNEL_MESSAGE);
    expect(cleanChannelMessage(null)).toBe('');
  });
  it('a cursor is a whole number above zero', () => {
    expect(channelCursor('12')).toBe(12);
    expect(channelCursor('0')).toBeNull();
    expect(channelCursor('-3')).toBeNull();
    expect(channelCursor('1.5')).toBeNull();
    expect(channelCursor('abc')).toBeNull();
    expect(channelCursor(undefined)).toBeNull();
  });
  it('merging keeps each line once, oldest first, and the newer copy wins', () => {
    const held = [{ seq: 3, t: 'c' }, { seq: 1, t: 'a' }];
    const out = mergeChannelLines(held, [{ seq: 2, t: 'b' }, { seq: 3, t: 'c2' }, { seq: 4, t: 'd' }]);
    expect(out.map((l) => l.seq)).toEqual([1, 2, 3, 4]);
    expect(out.find((l) => l.seq === 3)?.t).toBe('c2');
    expect(mergeChannelLines([], [])).toEqual([]);
  });
  it('near the bottom means within the slack of the end', () => {
    expect(isNearBottom({ scrollHeight: 1000, scrollTop: 500, clientHeight: 500 })).toBe(true);
    expect(isNearBottom({ scrollHeight: 1000, scrollTop: 500 - CHANNEL_NEAR_BOTTOM_PX, clientHeight: 500 })).toBe(true);
    expect(isNearBottom({ scrollHeight: 1000, scrollTop: 400, clientHeight: 500 })).toBe(false);
  });
  it('the unread label caps at 99+', () => {
    expect([unreadLabel(0), unreadLabel(7), unreadLabel(99), unreadLabel(100)]).toEqual(['', '7', '99', '99+']);
  });
});

describe('productPayWays', () => {
  it('says how a product can be paid for', () => {
    expect(productPayWays({ pricePoints: 100, priceCents: 0 })).toEqual({ points: true, money: false, free: false });
    expect(productPayWays({ pricePoints: 0, priceCents: 49900 })).toEqual({ points: false, money: true, free: false });
    expect(productPayWays({ pricePoints: 100, priceCents: 49900 })).toEqual({ points: true, money: true, free: false });
    expect(productPayWays({ pricePoints: 0, priceCents: 0 })).toEqual({ points: true, money: false, free: true });
    expect(productPayWays({ pricePoints: 0, priceCents: 0, pwyw: true })).toEqual({ points: true, money: false, free: false });
  });
});

import { AGENCY_STAGES, AGENCY_STAGE_KEYS, autoStage, changesLabel, changesLeft, CONTRACT_TEMPLATES, cyclePieceDays, cyclePieceTitle, cyclesDue, lifecycleDatesProblem, makePortalPassword, moveProblem, nextStage, parseLifecycleDates, parseRetainerOptions, parseStage, portalPasswordProblem, previousStage, retainerCycles, retainerMonthlyCents, retainerTotalCents, roundRupee, stageProgress, TRIAL_RULES, RETAINER_MONTHS_MAX, PORTAL_NEVER } from './index';

describe('the agency lifecycle', () => {
  it('has nine stages in the order the work goes, each with a checklist', () => {
    expect(AGENCY_STAGE_KEYS).toEqual(['enquiry', 'agreement_sent', 'agreement_signed', 'strategy', 'trial', 'pilot', 'retainer_offer', 'retainer', 'delivery']);
    expect(AGENCY_STAGES.map((s) => s.key)).toEqual([...AGENCY_STAGE_KEYS]);
    for (const s of AGENCY_STAGES) {
      expect(s.steps.length).toBeGreaterThan(0);
      expect(new Set(s.steps.map((x) => x.key)).size).toBe(s.steps.length);
      expect(s.line && s.clientDoes && s.ownerDoes).toBeTruthy();
    }
  });
  it('reads a stage from anything, and falls back to the first', () => {
    expect(parseStage('trial')).toBe('trial');
    expect(parseStage('constructor')).toBe('enquiry');
    expect(parseStage(null)).toBe('enquiry');
    expect(nextStage('delivery')).toBeNull();
    expect(previousStage('enquiry')).toBeNull();
    expect(nextStage('pilot')).toBe('retainer_offer');
  });
  it('shows where a client stands: what is done, the stage they are in and what is to come', () => {
    const p = stageProgress('strategy');
    expect(p.done).toEqual(['enquiry', 'agreement_sent', 'agreement_signed']);
    expect(p.current).toBe('strategy');
    expect(p.upcoming[0]).toBe('trial');
    expect(p.done.length + 1 + p.upcoming.length).toBe(AGENCY_STAGE_KEYS.length);
    expect(stageProgress('enquiry').percent).toBeLessThan(stageProgress('delivery').percent);
    expect(stageProgress('delivery').percent).toBe(100);
  });
  it('lets the owner move one step forward and never skip', () => {
    const none = { offerOpen: false, retainerActive: false };
    expect(moveProblem('enquiry', 'agreement_sent', none)).toBeNull();
    expect(moveProblem('enquiry', 'agreement_signed', none)).toMatch(/one stage at a time/);
    expect(moveProblem('trial', 'enquiry', none)).toMatch(/one stage at a time/);
    expect(moveProblem('trial', 'trial', none)).toMatch(/already/);
    expect(moveProblem('pilot', 'retainer_offer', none)).toMatch(/offer/);
    expect(moveProblem('pilot', 'retainer_offer', { offerOpen: true, retainerActive: false })).toBeNull();
    expect(moveProblem('retainer_offer', 'retainer', none)).toMatch(/Confirm the retainer/);
    expect(moveProblem('retainer', 'delivery', { offerOpen: false, retainerActive: true })).toBeNull();
  });
  it('moves by itself only forward, on the events that happened', () => {
    expect(autoStage('enquiry', 'agreement_sent')).toBe('agreement_sent');
    expect(autoStage('agreement_sent', 'agreement_sent')).toBeNull();
    expect(autoStage('enquiry', 'agreement_signed')).toBe('agreement_signed');
    expect(autoStage('agreement_sent', 'agreement_signed')).toBe('agreement_signed');
    expect(autoStage('trial', 'agreement_signed')).toBeNull();
    expect(autoStage('pilot', 'offer_sent')).toBe('retainer_offer');
    expect(autoStage('trial', 'offer_sent')).toBeNull();
    expect(autoStage('pilot', 'retainer_active')).toBe('retainer');
    expect(autoStage('retainer_offer', 'retainer_active')).toBe('retainer');
    expect(autoStage('delivery', 'retainer_active')).toBeNull();
  });
  it('quotes the trial rules from the Trial and pilot agreement, word for word', () => {
    const trial = CONTRACT_TEMPLATES.find((t) => t.key === 'trial')!;
    const all = trial.doc.sections.map((s) => `${s.body}\n${(s.questions ?? []).map((q) => q.label).join('\n')}`).join('\n').replace(/\*\*/g, '');
    expect(TRIAL_RULES.length).toBeGreaterThanOrEqual(5);
    for (const r of TRIAL_RULES) {
      // A rule that says "the client fills in this brief" quotes the section it sits in.
      expect(all.replace(/\s+/g, ' ')).toContain(r.text);
      expect(r.source).toMatch(/Trial agreement/);
    }
    expect(new Set(TRIAL_RULES.map((r) => r.key)).size).toBe(TRIAL_RULES.length);
  });
});

describe('the password on a client link', () => {
  it('needs ten characters and the usual rule, and not the client\'s name', () => {
    expect(portalPasswordProblem('short1')).toMatch(/at least 10/);
    expect(portalPasswordProblem('aaaaaaaaaaaa')).toMatch(/over and over/);
    expect(portalPasswordProblem('password123')).toMatch(/guess list/);
    expect(portalPasswordProblem('Bluebird-Kettle-42')).toBeNull();
    expect(portalPasswordProblem('acme-corp-2026', 'Acme Corp')).toMatch(/name/);
    expect(portalPasswordProblem('x'.repeat(200))).toMatch(/under 128/);
  });
  it('makes a readable password that always passes its own rule', () => {
    let seed = 7;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    const seen = new Set<string>();
    for (let i = 0; i < 50; i += 1) {
      const p = makePortalPassword(rand);
      expect(p).toMatch(/^[a-z]+(-[a-z]+){3}-\d\d$/);
      expect(portalPasswordProblem(p)).toBeNull();
      seen.add(p);
    }
    expect(seen.size).toBeGreaterThan(40);
    expect(makePortalPassword(() => 0)).toBe('amber-amber-amber-amber-00');
  });
  it('keeps the password out of what is said to be never shown', () => {
    expect(PORTAL_NEVER.join(' ')).toMatch(/password/i);
  });
});

describe('the lifecycle days', () => {
  it('keeps real days and an https call link, and drops the rest', () => {
    const d = parseLifecycleDates({ strategyDay: '2026-11-31', strategyLink: 'http://x.test/call', trialDue: '2026-12-01', pilotStart: '2026-12-02', pilotEnd: '2027-01-01' });
    expect(d.strategyDay).toBeNull();
    expect(d.strategyLink).toBe('');
    expect(d.trialDue).toBe('2026-12-01');
    expect(parseLifecycleDates(JSON.stringify({ strategyLink: 'https://meet.example/abc' })).strategyLink).toBe('https://meet.example/abc');
    expect(parseLifecycleDates('not json').pilotStart).toBeNull();
  });
  it('does not let the pilot end before it starts', () => {
    expect(lifecycleDatesProblem({ ...parseLifecycleDates({}), pilotStart: '2026-12-02', pilotEnd: '2026-12-01' })).toMatch(/cannot end/);
    expect(lifecycleDatesProblem({ ...parseLifecycleDates({}), pilotStart: '2026-12-02', pilotEnd: '2026-12-02' })).toBeNull();
  });
});

describe('retainer arithmetic', () => {
  it('reads the lengths an offer carries: 1 to 24 months, no repeats, a discount of at most half, four at most', () => {
    expect(parseRetainerOptions([{ months: 6, discountBps: 500 }, { months: 3 }, { months: 6, discountBps: 900 }, { months: 0 }, { months: 25 }, { months: 12, discountBps: 99999 }])).toEqual([
      { months: 3, discountBps: 0 },
      { months: 6, discountBps: 500 },
      { months: 12, discountBps: 5000 },
    ]);
    expect(parseRetainerOptions('[{"months":2.4}]')).toEqual([{ months: 2, discountBps: 0 }]);
    expect(parseRetainerOptions('nope')).toEqual([]);
    expect(parseRetainerOptions(Array.from({ length: 9 }, (_, i) => ({ months: i + 1 })))).toHaveLength(4);
  });
  it('takes a discount off in whole cents, rounded to the nearest cent', () => {
    expect(retainerMonthlyCents(100000, 0, 'USD')).toBe(100000);
    expect(retainerMonthlyCents(100000, 500, 'USD')).toBe(95000);
    // 5% of 33333 is 1666.65: the discount rounds to 1667, so the month is 31666.
    expect(retainerMonthlyCents(33333, 500, 'USD')).toBe(31666);
    // Half a cent rounds up: 10% of 5 is 0.5.
    expect(retainerMonthlyCents(5, 1000, 'USD')).toBe(4);
    expect(retainerMonthlyCents(100000, -300, 'USD')).toBe(100000);
    expect(retainerMonthlyCents(100000, 90000, 'USD')).toBe(50000);
    expect(retainerTotalCents(100000, 6, 500, 'USD')).toBe(570000);
    expect(Number.isInteger(retainerTotalCents(33333, 7, 275, 'USD'))).toBe(true);
  });
  it('offers a rupee retainer in whole rupees, the amount each month’s invoice bills (2026-11-29)', () => {
    // ₹33,333 at 10% off is ₹29,999.70 to the paisa; the client is offered ₹30,000 a month, and ₹1,80,000 for six.
    expect(retainerMonthlyCents(3333300, 1000, 'USD')).toBe(2999970);
    expect(retainerMonthlyCents(3333300, 1000, 'INR')).toBe(3000000);
    expect(retainerTotalCents(3333300, 6, 1000, 'INR')).toBe(18000000);
    // Half a rupee up: ₹33,333.50 is ₹33,334, ₹33,333.49 is ₹33,333; a whole month stays as it is.
    expect(retainerMonthlyCents(3333350, 0, 'INR')).toBe(3333400);
    expect(retainerMonthlyCents(3333349, 0, 'INR')).toBe(3333300);
    expect(retainerMonthlyCents(3333300, 150, 'INR')).toBe(3283300);
    // Every rupee month is whole, and is what the invoice's own line rounds it to.
    for (const [fee, bps] of [[3333300, 1000], [2500000, 1000], [999999, 4999], [33333, 275], [100050, 0], [123456, 777]] as const) {
      const m = retainerMonthlyCents(fee, bps, 'INR');
      expect(m % 100, `${fee} at ${bps}`).toBe(0);
      expect(m).toBe(roundRupee(retainerMonthlyCents(fee, bps, 'USD')));
    }
  });
  it('counts the months from the day the retainer started, with a short month on its last day', () => {
    const c = retainerCycles('2026-01-31', 5);
    expect(c.map((x) => x.day)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31']);
    expect(c.map((x) => x.month)).toEqual(['2026-01', '2026-02', '2026-03', '2026-04', '2026-05']);
    expect(c[0]!.end).toBe('2026-02-27');
    expect(c[1]!.end).toBe('2026-03-30');
    expect(c[4]!.n).toBe(5);
    // A leap year keeps the 29th, and the year turns over.
    expect(retainerCycles('2027-12-31', 4).map((x) => x.day)).toEqual(['2027-12-31', '2028-01-31', '2028-02-29', '2028-03-31']);
    expect(retainerCycles('2026-11-15', 2).map((x) => x.day)).toEqual(['2026-11-15', '2026-12-15']);
  });
  it('never gives two months the same key, and stops at 24', () => {
    const c = retainerCycles('2026-01-29', 99);
    expect(c).toHaveLength(RETAINER_MONTHS_MAX);
    expect(new Set(c.map((x) => x.month)).size).toBe(RETAINER_MONTHS_MAX);
    expect(retainerCycles('2026-02-30', 3)).toEqual([]);
    expect(retainerCycles('2026-01-31', 0)).toEqual([]);
  });
  it('finds the months that are due, so a missed one is still made, once each', () => {
    expect(cyclesDue('2026-01-31', 6, '2026-01-30')).toHaveLength(0);
    expect(cyclesDue('2026-01-31', 6, '2026-01-31').map((x) => x.n)).toEqual([1]);
    expect(cyclesDue('2026-01-31', 6, '2026-03-31').map((x) => x.n)).toEqual([1, 2, 3]);
    expect(cyclesDue('2026-01-31', 2, '2027-01-01').map((x) => x.n)).toEqual([1, 2]);
  });
  it('spreads the pieces of a month through it, the last on the last day', () => {
    expect(cyclePieceDays('2026-11-01', '2026-11-30', 4)).toEqual(['2026-11-07', '2026-11-15', '2026-11-22', '2026-11-30']);
    expect(cyclePieceDays('2026-11-01', '2026-11-30', 1)).toEqual(['2026-11-30']);
    expect(cyclePieceDays('2026-02-28', '2026-03-30', 3)).toHaveLength(3);
    for (const d of cyclePieceDays('2026-02-28', '2026-03-30', 40)) expect(d >= '2026-02-28' && d <= '2026-03-30').toBe(true);
    expect(cyclePieceDays('2026-11-01', '2026-11-30', 0)).toEqual([]);
    expect(cyclePieceTitle(3, 2)).toBe('Month 3, piece 2');
  });
  it('counts changes left', () => {
    expect(changesLeft(1, 3)).toBe(2);
    expect(changesLeft(5, 3)).toBe(0);
    expect(changesLabel(2, 3)).toBe('2 of 3 changes used');
    expect(changesLabel(0, 1)).toBe('0 of 1 change used');
  });
});

describe('the ruler', () => {
  it('lists a step of 5 from 5 to 120, with a label on every multiple of 15', () => {
    const t = rulerTicks(5, 120, 5, 15);
    expect(t).toHaveLength(24);
    expect(t[0]).toEqual({ value: 5, major: false });
    expect(t.at(-1)!.value).toBe(120);
    expect(t.filter((x) => x.major).map((x) => x.value)).toEqual([15, 30, 45, 60, 75, 90, 105, 120]);
  });
  it('lists a step of 1, and labels 20, 25 and 30 when labels come every 5', () => {
    const t = rulerTicks(1, 30, 1, 5);
    expect(t).toHaveLength(30);
    expect(t.filter((x) => x.major).map((x) => x.value)).toEqual([5, 10, 15, 20, 25, 30]);
    expect(rulerTicks(1, 3, 1).every((x) => !x.major)).toBe(true);
  });
  it('ends at the last step that fits when the max is not a multiple', () => {
    expect(rulerTicks(0, 12, 5).map((x) => x.value)).toEqual([0, 5, 10]);
    expect(rulerClamp(12, 0, 12, 5)).toBe(10);
    expect(rulerClamp(999, 5, 118, 5)).toBe(115);
    expect(rulerValueAt(10_000, 5, 118, 5, 14)).toBe(115);
  });
  it('holds a value outside the range to the nearest end, and a value between ticks to the nearest tick', () => {
    expect(rulerClamp(-40, 5, 120, 5)).toBe(5);
    expect(rulerClamp(999, 5, 120, 5)).toBe(120);
    expect(rulerClamp(27, 5, 120, 5)).toBe(25);
    expect(rulerClamp(28, 5, 120, 5)).toBe(30);
    expect(rulerClamp(Number.NaN, 5, 120, 5)).toBe(5);
  });
  it('keeps decimal steps clean', () => {
    expect(rulerTicks(0, 14, 0.5)).toHaveLength(29);
    expect(rulerClamp(7.3, 0, 14, 0.5)).toBe(7.5);
    expect(rulerClamp(0.3, 0, 1, 0.1)).toBe(0.3);
    expect(rulerTicks(0, 1, 0.1).map((x) => x.value)[3]).toBe(0.3);
  });
  it('turns an offset into a value, and a value into a place on the ruler', () => {
    expect(rulerValueAt(0, 5, 120, 5, 14)).toBe(5);
    expect(rulerValueAt(14 * 4, 5, 120, 5, 14)).toBe(25);
    expect(rulerValueAt(14 * 4 + 6, 5, 120, 5, 14)).toBe(25);
    expect(rulerValueAt(14 * 4 + 8, 5, 120, 5, 14)).toBe(30);
    expect(rulerValueAt(-50, 5, 120, 5, 14)).toBe(5);
    expect(rulerIndex(25, 5, 120, 5)).toBe(4);
    expect(rulerIndex(27, 5, 120, 5)).toBeCloseTo(4.4);
    expect(rulerIndex(500, 5, 120, 5)).toBe(23);
  });
  it('survives a bad step or range', () => {
    expect(rulerTicks(5, 1, 5)).toEqual([{ value: 5, major: false }]);
    expect(rulerClamp(3, 0, 10, 0)).toBe(3);
    expect(rulerClamp(3, 0, 10, -2)).toBe(3);
  });
});

import { readFileSync } from 'node:fs';
import { BADGE_BY_KEY, BADGE_FAMILIES, BADGE_FAMILY_META, BADGE_STAT_UNIT, BADGE_STATS, BADGE_TIERS, badgeProgress, badgesFrom, HONORS as ALL_HONORS, isPrivateBadge, PUBLIC_BADGES } from './index';

describe('badges', () => {
  it('has a sensible set with unique keys, valid tiers and families, and a rule on a count the server knows', () => {
    expect(ALL_BADGES.length).toBeGreaterThanOrEqual(40);
    expect(ALL_BADGES.length).toBeLessThanOrEqual(70);
    expect(new Set(ALL_BADGES.map((b) => b.key)).size).toBe(ALL_BADGES.length);
    expect(new Set(ALL_BADGES.map((b) => b.name)).size).toBe(ALL_BADGES.length);
    for (const b of ALL_BADGES) {
      expect(BADGE_TIERS, b.key).toContain(b.tier);
      expect(BADGE_FAMILIES, b.key).toContain(b.family);
      expect(BADGE_STATS, b.key).toContain(b.stat);
      expect(BADGE_STAT_UNIT[b.stat], b.key).toBeTruthy();
      expect(Number.isInteger(b.min) && b.min >= 1, b.key).toBe(true);
      expect(b.how.length, b.key).toBeGreaterThan(8);
      // The medal's centre is a lucide glyph the web knows, never an emoji.
      expect(isIconName(b.icon), b.key).toBe(true);
    }
    for (const f of BADGE_FAMILIES) expect(ALL_BADGES.some((b) => b.family === f), f).toBe(true);
    for (const t of BADGE_TIERS) expect(ALL_BADGES.some((b) => b.tier === t), t).toBe(true);
    // The keys that were stored before the redesign still exist, and keep their meaning.
    for (const k of ['first_task', 'streak_3', 'streak_7', 'all_seven', 'ten_tasks', 'project_clear', 'level_5', 'spark_5', 'club_member', 'run_1', 'run_10', 'run_100k']) expect(BADGE_BY_KEY[k], k).toBeTruthy();
    for (const [k, need] of Object.entries(RUN_BADGES)) {
      const b = BADGE_BY_KEY[k]!;
      expect(b.stat).toBe(need.runs > 0 ? 'runs_logged' : 'run_metres');
      expect(b.min).toBe(need.runs > 0 ? need.runs : need.metres);
    }
  });
  it('has a count in the server for every rule, named the same way', () => {
    const db = readFileSync(new URL('../../../apps/api/src/db.ts', import.meta.url), 'utf8');
    const from = db.indexOf('export async function getStats');
    const sql = db.slice(from, db.indexOf('export function factsFor', from));
    for (const stat of BADGE_STATS) {
      if (stat === 'best_streak' || stat === 'level') continue; // these two come from the user row
      expect(sql, stat).toContain(` AS ${stat}`);
    }
  });
  it('earns a badge from its count and from nothing else', () => {
    expect(badgesFrom({})).toEqual([]);
    expect(badgesFrom({ tasks_done: 10 })).toEqual(['first_task', 'ten_tasks']);
    expect(badgesFrom({ run_metres: 100_000 })).toEqual(expect.arrayContaining(['run_42k', 'run_100k']));
    expect(badgesFrom({ run_metres: 100_000 })).not.toContain('run_500k');
    expect(badgesFrom({ best_streak: 7 })).toEqual(['streak_3', 'streak_7']);
    expect(badgesFrom({ pillars_set: 7 })).toEqual(['pillar_1', 'all_seven']);
    expect(badgesFrom({ focus_minutes: 600 })).toEqual(['focus_10h']);
  });
  it('keeps the journal, money and focus families private', () => {
    for (const k of ['journal_1', 'mood_7', 'review_1', 'discover_1', 'finance_1', 'invoice_1', 'focus_1', 'not_to_do_7']) expect(isPrivateBadge(k), k).toBe(true);
    for (const k of ['first_task', 'post_1', 'run_1', 'sale_1', 'lesson_1']) expect(isPrivateBadge(k), k).toBe(false);
    expect(PUBLIC_BADGES.every((b) => !BADGE_FAMILY_META[b.family].private)).toBe(true);
    expect(PUBLIC_BADGES.length).toBeLessThan(ALL_BADGES.length);
  });
  it('says progress in plain words', () => {
    expect(badgeProgress(BADGE_BY_KEY.streak_7!, 3)).toMatchObject({ label: '3 of 7 days', pct: 42, countable: true });
    expect(badgeProgress(BADGE_BY_KEY.streak_7!, 12)).toMatchObject({ label: '7 of 7 days', pct: 100 });
    expect(badgeProgress(BADGE_BY_KEY.first_task!, 0)).toMatchObject({ label: '0 of 1 task', countable: false });
    expect(badgeProgress(BADGE_BY_KEY.run_100k!, 42_195).label).toBe('42.2 of 100 km');
    expect(badgeProgress(BADGE_BY_KEY.focus_10h!, 90).label).toBe('1.5 of 10 hours');
  });
  it('gives every honor a tier and keeps the words plain', () => {
    for (const h of ALL_HONORS) expect(BADGE_TIERS, h.key).toContain(h.tier);
    const words = ALL_BADGES.map((b) => `${b.name}. ${b.how}`).join('\n');
    expect(words).not.toMatch(/\bspark\b|\btower\b|Kreators Life|\bsprint\b|\bretro\b|\bvice\b|\bavoidance/i);
    expect(nextBadge([])?.key).toBe('first_task');
  });
});

describe('the client pays the TDS (gross-up)', () => {
  const items = (cents: number) => [{ description: 'x', quantity: 1, unitCents: cents }];
  const doc = (tdsBps: number, tdsMode: 'grossup' | 'show' | 'none' = 'grossup') => ({ discountMode: 'none' as const, discountValue: 0, gstBps: 0, gstSplit: false, tdsBps, tdsMode });
  it('adds the extra, takes TDS off, and leaves exactly the price', () => {
    const t = invoiceTotals(items(3500000), doc(1000));
    expect(t.tdsAdjusted).toBe(388889);
    expect(t.total).toBe(3888889);
    expect(t.tdsDeducted).toBe(388889);
    expect(t.netReceivable).toBe(3500000);
  });
  it('lands on the price to the cent for many prices and rates', () => {
    for (const bps of [100, 200, 500, 1000, 2000, 3000]) {
      for (let cents = 1; cents < 3000; cents += 7) {
        const t = invoiceTotals(items(cents), doc(bps));
        expect(t.netReceivable).toBe(cents);
      }
      for (const cents of [99999, 123457, 7000000, 35000000, 1000001]) expect(invoiceTotals(items(cents), doc(bps)).netReceivable).toBe(cents);
    }
  });
  it('keeps GST on the price, and the net after TDS is the price plus GST', () => {
    const t = invoiceTotals(items(1000000), { ...doc(1000), gstBps: 1800 });
    expect(t.gst).toBe(180000);
    expect(t.netReceivable).toBe(1180000);
  });
  it('adds nothing when it is not asked for', () => {
    expect(invoiceTotals(items(1000000), doc(1000, 'show')).tdsAdjusted).toBe(0);
    expect(invoiceTotals(items(1000000), doc(1000, 'none')).tdsDeducted).toBe(0);
    expect(invoiceTotals(items(1000000), doc(0)).tdsAdjusted).toBe(0);
  });
  it('writes the note under the total with the rate', () => {
    expect(tdsGrossupNote(1000)).toBe('*Additional 10% adjusted on total invoice amount applicable for TDS deducted to be borne by the company as per the agreement terms.');
  });
});

import { ICON_NAMES, isIconName, IDENTITIES as ICON_IDENTITIES, SETUP_GOALS as ICON_GOALS, SETUP_BLOCKERS as ICON_BLOCKERS, SETUP_GOAL_GROUPS, SETUP_ROLE_GROUPS, SETUP_BLOCKER_GROUPS, ROLE_META, BADGE_META, PERMISSION_META, PERMISSIONS, KNOWLEDGE_KIND_ICON, knowledgeKindIcon, REACTION_META } from './index';
import { HONORS as ICON_HONORS, REWARD_GROUPS as ICON_REWARD_GROUPS, LINK_BLOCK_META as ICON_LINK_BLOCK_META, BRAND_SOURCE_META as ICON_BRAND_SOURCE_META, PIECE_META as ICON_PIECE_META, INTEREST_GROUPS as ICON_INTEREST_GROUPS, LIFE_AREAS as ICON_LIFE_AREAS, EVENT_TYPE_META as ICON_EVENT_TYPE_META, EXTRA_KINDS as ICON_EXTRA_KINDS, LOVE_LANGUAGES as ICON_LOVE_LANGUAGES, AMBIENT_SOUNDS as ICON_AMBIENT_SOUNDS } from './index';

describe('icons', () => {
  it('names every icon once', () => {
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length);
  });
  it('gives every app, tag, goal, blocker, group, role and permission a known icon', () => {
    const rows: { key: string; icon: unknown }[] = [
      ...MODS.map((m) => ({ key: m.key, icon: m.icon })),
      ...ICON_IDENTITIES.map((i) => ({ key: i.key, icon: i.icon })),
      ...ICON_GOALS.map((g) => ({ key: g.key, icon: g.icon })),
      ...ICON_BLOCKERS.map((b) => ({ key: b.key, icon: b.icon })),
      ...[...SETUP_GOAL_GROUPS, ...SETUP_ROLE_GROUPS, ...SETUP_BLOCKER_GROUPS].map((g) => ({ key: g.label, icon: g.icon })),
      ...Object.entries(BADGE_META).map(([key, m]) => ({ key, icon: m.icon })),
      ...Object.entries(ROLE_META).map(([key, m]) => ({ key, icon: m.icon })),
      ...PERMISSIONS.map((p) => ({ key: p, icon: PERMISSION_META[p].icon })),
      ...Object.entries(KNOWLEDGE_KIND_ICON).map(([key, icon]) => ({ key, icon })),
      ...Object.entries(REACTION_META).map(([key, m]) => ({ key, icon: m.icon })),
      // The registries that used to carry an emoji and are now drawn as lucide icons.
      ...ICON_HONORS.map((h) => ({ key: h.key, icon: h.icon })),
      ...ICON_REWARD_GROUPS.map((g) => ({ key: g.key, icon: g.icon })),
      ...Object.entries(ICON_LINK_BLOCK_META).map(([key, m]) => ({ key, icon: m.icon })),
      ...Object.entries(ICON_BRAND_SOURCE_META).map(([key, m]) => ({ key, icon: m.icon })),
      ...Object.entries(ICON_PIECE_META).map(([key, m]) => ({ key, icon: m.icon })),
      ...ICON_INTEREST_GROUPS.map((g) => ({ key: g.key, icon: g.icon })),
      ...Object.entries(ICON_LIFE_AREAS).map(([key, m]) => ({ key, icon: m.icon })),
      ...Object.entries(ICON_EVENT_TYPE_META).map(([key, m]) => ({ key, icon: m.icon })),
      ...ICON_EXTRA_KINDS.map((k) => ({ key: k.key, icon: k.icon })),
      ...Object.entries(ICON_LOVE_LANGUAGES).map(([key, m]) => ({ key, icon: m.icon })),
      ...ICON_AMBIENT_SOUNDS.map((a) => ({ key: a.key, icon: a.icon })),
    ];
    for (const r of rows) expect(isIconName(r.icon), r.key).toBe(true);
  });
  it('falls back to a plain page for a kind it does not know', () => {
    expect(knowledgeKindIcon('constructor')).toBe('FileText');
    expect(knowledgeKindIcon('video')).toBe('Video');
  });
});

import { LIFE_AREAS as ORDER_LIFE_AREAS, LIFE_AREA_ORDER } from './index';
describe('five areas of life order', () => {
  it('is physical, financial, mental, emotional, spiritual, everywhere', () => {
    const order = ['physical', 'financial', 'mental', 'emotional', 'spiritual'];
    expect([...LIFE_AREA_ORDER]).toEqual(order);
    expect(Object.keys(ORDER_LIFE_AREAS)).toEqual(order);
  });
});

import { photoLinkProblem, videoEmbed, mediaFromLink } from './index';
describe('a photo folder link is read the way a browser reads it', () => {
  it('refuses a backslash or a user@ in the host, since a browser would open another site', () => {
    expect(photoLinkProblem('https://evil.example\\.dropbox.com/x')).not.toBeNull();
    expect(photoLinkProblem('https://evil.example\\@a.dropbox.com/x')).not.toBeNull();
    expect(photoLinkProblem('https://dropbox.com@evil.example/x')).not.toBeNull();
    expect(photoLinkProblem('https://drive.google.com@evil.com/x')).not.toBeNull();
    expect(photoLinkProblem('https://evil.example:443@x.dropbox.com/x')).not.toBeNull();
  });
  it('keeps every real folder link', () => {
    expect(photoLinkProblem('https://www.dropbox.com/sh/abc')).toBeNull();
    expect(photoLinkProblem('https://drive.google.com/drive/folders/abc?usp=sharing')).toBeNull();
    expect(photoLinkProblem('https://photos.app.goo.gl/abc?x=1#y')).toBeNull();
    expect(photoLinkProblem('https://www.icloud.com/sharedalbum/#B0abc')).toBeNull();
    expect(photoLinkProblem('HTTPS://Drive.Google.com:443/x')).toBeNull();
    expect(videoEmbed('https://youtu.be/dQw4w9WgXcQ')).not.toBeNull();
    expect(mediaFromLink('https://example.com/a.gif')?.kind).toBe('gif');
  });
});
