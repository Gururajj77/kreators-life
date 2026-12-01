import { describe, expect, it } from 'vitest';
import { DAY_APP_MODULE, DAY_APP_NAMES, DAY_APPS, DAY_MOOD_WORDS, DAY_STRESS_WORDS, dayFactLine, dayFactPath, dayFactsFor, hoursWords, type DayFact } from './dayLinks.ts';
import { MODULE_BY_KEY, MOODS, STRESS_LEVELS } from './index.ts';
import { JOURNAL_DAY_SQL } from '../../../apps/api/src/dayLinksSql';
import { makeD1 } from '../../../scripts/smoke/d1-shim.mjs';

const DAY = '2026-11-20';
const all: DayFact[] = [
  { app: 'reviews', written: true },
  { app: 'daily', ticked: 3, morning: 'done' },
  { app: 'journal', entries: 2, gratitude: 3 },
  { app: 'mood', value: 4 },
  { app: 'sleep', hours: 7.5 },
  { app: 'stress', level: 2 },
  { app: 'mindful', focusMin: 25, mindfulMin: 10 },
  { app: 'fitness', moveMin: 40, ate: true },
  { app: 'water', ml: 1500, goalMl: 2000 },
  { app: 'supplements', taken: 2, due: 3, onDaily: true },
];

describe('the day in your apps', () => {
  it('names every app, and each follows a real module', () => {
    for (const app of DAY_APPS) {
      expect(DAY_APP_NAMES[app], app).toBeTruthy();
      expect(MODULE_BY_KEY[DAY_APP_MODULE[app]], app).toBeTruthy();
    }
    // The app's own name where the fact is an app's.
    for (const app of ['daily', 'journal', 'mood', 'sleep', 'stress', 'mindful', 'fitness', 'reviews'] as const) expect(DAY_APP_NAMES[app]).toBe(MODULE_BY_KEY[DAY_APP_MODULE[app]]?.name);
  });

  it('reads the moods and the stress levels in the apps’ own words', () => {
    expect(DAY_MOOD_WORDS).toEqual(MOODS.map((m) => m.name.toLowerCase()));
    expect(DAY_STRESS_WORDS).toEqual(STRESS_LEVELS.map((s) => s.toLowerCase()));
  });

  it('says one plain fact for each app', () => {
    const line = (f: DayFact, today = false) => dayFactLine(f, today);
    expect(line({ app: 'daily', ticked: 3, morning: 'done' })).toBe('3 tasks ticked, morning done');
    expect(line({ app: 'daily', ticked: 1, morning: 'open' })).toBe('1 task ticked');
    expect(line({ app: 'daily', ticked: 0, morning: 'done' })).toBe('Morning routine done');
    expect(line({ app: 'daily', ticked: 0, morning: null }, true)).toBe('No tasks ticked yet');
    expect(line({ app: 'daily', ticked: 0, morning: 'open' })).toBe('No tasks ticked');
    expect(line({ app: 'journal', entries: 2, gratitude: 3 })).toBe('2 entries, 3 gratitude lines');
    expect(line({ app: 'journal', entries: 1, gratitude: 0 })).toBe('1 entry');
    expect(line({ app: 'journal', entries: 0, gratitude: 1 })).toBe('1 gratitude line');
    expect(line({ app: 'journal', entries: 0, gratitude: 0 }, true)).toBe('Nothing written yet');
    expect(line({ app: 'mood', value: 4 })).toBe('Felt happy');
    expect(line({ app: 'mood', value: 1 })).toBe('Felt low');
    expect(line({ app: 'mood', value: null }, true)).toBe('Not logged yet');
    expect(line({ app: 'mood', value: null })).toBe('Not logged');
    expect(line({ app: 'sleep', hours: 7.5 })).toBe('Slept 7 h 30 m');
    expect(line({ app: 'sleep', hours: 8 })).toBe('Slept 8 h');
    expect(line({ app: 'sleep', hours: 0 })).toBe('Slept 0 h');
    expect(line({ app: 'stress', level: 2 })).toBe('Felt fine');
    expect(line({ app: 'stress', level: 5 })).toBe('Felt overwhelmed');
    expect(line({ app: 'mindful', focusMin: 25, mindfulMin: 10 })).toBe('25 min focus, 10 min mindful');
    expect(line({ app: 'mindful', focusMin: 45, mindfulMin: 0 })).toBe('45 min focus');
    expect(line({ app: 'mindful', focusMin: 0, mindfulMin: 5 })).toBe('5 min mindful');
    expect(line({ app: 'mindful', focusMin: 0, mindfulMin: 0 }, true)).toBe('Nothing logged yet');
    expect(line({ app: 'fitness', moveMin: 40, ate: true })).toBe('Moved 40 min, eating logged');
    expect(line({ app: 'fitness', moveMin: 40, ate: false })).toBe('Moved 40 min');
    expect(line({ app: 'fitness', moveMin: 0, ate: true })).toBe('Eating logged');
    expect(line({ app: 'fitness', moveMin: 0, ate: false })).toBe('Not logged');
    expect(line({ app: 'water', ml: 1500, goalMl: 2000 })).toBe('1,500 of 2,000 ml');
    expect(line({ app: 'water', ml: 2100, goalMl: 2000 })).toBe('2,100 ml, goal met');
    expect(line({ app: 'water', ml: 0, goalMl: 2000 }, true)).toBe('None logged yet');
    expect(line({ app: 'supplements', taken: 2, due: 3, onDaily: false })).toBe('2 of 3 taken');
    expect(line({ app: 'reviews', written: true })).toBe('Daily review written');
    expect(line({ app: 'reviews', written: false }, true)).toBe('Not written yet');
  });

  it('keeps every fact short, plain and free of the words the app does not use', () => {
    for (const f of all) {
      for (const today of [true, false]) {
        const words = dayFactLine(f, today);
        expect(words.length, words).toBeLessThanOrEqual(32);
        expect(words, words).toMatch(/^[A-Z0-9]/);
        expect(words, words).not.toMatch(/[.!?]$|tower|spark|sprint|Today\b/);
      }
    }
  });

  it('writes hours and minutes the plain way', () => {
    expect(hoursWords(7 + 20 / 60)).toBe('7 h 20 m');
    expect(hoursWords(0.5)).toBe('0 h 30 m');
    expect(hoursWords(-1)).toBe('0 h');
  });

  it('opens each app on the day, today on its own page', () => {
    const today: Record<string, string> = Object.fromEntries(all.map((f) => [f.app, dayFactPath(f, DAY, true)]));
    expect(today).toEqual({
      daily: '/today',
      journal: '/journal',
      mood: '/mood',
      sleep: '/sleep',
      stress: '/stress',
      mindful: '/mindful',
      fitness: '/fitness',
      water: '/home#water',
      supplements: '/today#supplements',
      reviews: `/reviews?kind=day&date=${DAY}#review-heading`,
    });
    const past: Record<string, string | null> = Object.fromEntries(all.map((f) => [f.app, dayFactPath(f, DAY, false)]));
    expect(past).toEqual({
      // A past day's ticks open the Done tasks page on that day (2026-12-01, r45-10); its water stays a plain fact (Home shows today's).
      daily: `/today/done?kind=day&date=${DAY}`,
      journal: `/journal?date=${DAY}`,
      mood: `/mood?date=${DAY}`,
      sleep: '/sleep',
      stress: '/stress',
      mindful: '/mindful',
      fitness: `/fitness?date=${DAY}`,
      water: null,
      supplements: '/fitness#supplements',
      reviews: `/reviews?kind=day&date=${DAY}#review-heading`,
    });
    // A past day's supplements open Fitness, whatever Daily shows; so does today's with Show on Daily off.
    expect(dayFactPath({ app: 'supplements', taken: 0, due: 1, onDaily: false }, DAY, true)).toBe('/fitness#supplements');
  });

  it('leaves out the page’s own app and keeps one order', () => {
    expect(dayFactsFor(all, 'journal', false).map((f) => f.app)).toEqual(['daily', 'mood', 'sleep', 'stress', 'mindful', 'fitness', 'water', 'supplements', 'reviews']);
    expect(dayFactsFor(all, 'daily', false).map((f) => f.app)).toEqual(['journal', 'mood', 'sleep', 'stress', 'mindful', 'fitness', 'water', 'reviews']);
    // Never past ten, so a block of them is one even grid (no categories needed).
    expect(dayFactsFor(all, 'journal', false).length).toBeLessThanOrEqual(10);
  });

  // The review of 2026-11-29.
  it('never shows supplements on Daily, whatever Show on Daily says: Daily has its own fold behind that switch', () => {
    for (const onDaily of [true, false]) {
      const facts: DayFact[] = [{ app: 'supplements', taken: 1, due: 1, onDaily }, { app: 'mood', value: 3 }];
      for (const isToday of [true, false]) {
        expect(dayFactsFor(facts, 'daily', isToday).map((f) => f.app)).toEqual(['mood']);
        expect(dayFactsFor(facts, 'journal', isToday).map((f) => f.app)).toEqual(['mood', 'supplements']);
      }
    }
  });

  // The founder's yes of 2026-11-30: Journal keeps the supplements card for its owner, a count and never a name.
  it('shows the supplements card on Journal, today and on a day gone by, as a count with no name', () => {
    const fact: DayFact = { app: 'supplements', taken: 2, due: 3, onDaily: false };
    for (const isToday of [true, false]) expect(dayFactsFor([fact], 'journal', isToday)).toEqual([fact]);
    expect(Object.keys(fact).sort()).toEqual(['app', 'due', 'onDaily', 'taken']);
    expect(dayFactLine(fact, false)).toBe('2 of 3 taken');
  });

  it('leaves today’s water to the page’s own Water and reminders, and keeps a past day’s as a plain fact', () => {
    for (const place of ['daily', 'journal'] as const) {
      expect(dayFactsFor(all, place, true).some((f) => f.app === 'water')).toBe(false);
      expect(dayFactsFor(all, place, false).some((f) => f.app === 'water')).toBe(true);
    }
    expect(dayFactPath({ app: 'water', ml: 1500, goalMl: 2000 }, DAY, false)).toBeNull();
  });

  it('links a past day on Daily’s month calendar to that day’s Journal, Mood and Fitness', () => {
    const paths = dayFactsFor(all, 'daily', false).map((f) => dayFactPath(f, DAY, false));
    expect(paths).toContain(`/journal?date=${DAY}`);
    expect(paths).toContain(`/mood?date=${DAY}`);
    expect(paths).toContain(`/fitness?date=${DAY}`);
    // Every link a strip makes for today is real; on a past day only water has none (Daily's opens the Done tasks page since 2026-12-01).
    const unlinked = (isToday: boolean) => all.filter((f) => dayFactPath(f, DAY, isToday) === null).map((f) => f.app);
    expect(unlinked(true)).toEqual([]);
    expect(unlinked(false).sort()).toEqual(['water']);
  });
});

// The route's Journal read, run on node:sqlite through the smoke suite's D1 shim (the review of 2026-11-29): an odd stored gratitude row
// (a plain text item, an object of strings, words that are not JSON) counts as no lines, where json_extract once threw "malformed JSON"
// and failed the whole batch, so every card on the strip turned into its error line.
describe('the day in your apps’ Journal read', () => {
  const setUp = () => {
    const d1 = makeD1(':memory:');
    d1.raw.exec(`CREATE TABLE journal_entries (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE gratitude_days (user_id TEXT NOT NULL, day TEXT NOT NULL, lines_json TEXT NOT NULL, PRIMARY KEY (user_id, day));`);
    const grateful = d1.raw.prepare('INSERT INTO gratitude_days (user_id, day, lines_json) VALUES (?, ?, ?)');
    const read = (user: string, day: string) => d1.prepare(JOURNAL_DAY_SQL).bind(user, `${day}T00:00:00.000Z`, `${day}T23:59:59.999Z`, day).first() as Promise<{ entries: number; lines: number }>;
    return { d1, grateful, read };
  };

  it('counts entries in the day’s window and only the lines with words, for that person alone', async () => {
    const { d1, grateful, read } = setUp();
    d1.raw.exec(`INSERT INTO journal_entries VALUES ('e1', 'u', '2026-11-20T08:00:00.000Z'), ('e2', 'u', '2026-11-20T21:00:00.000Z'),
      ('e3', 'u', '2026-11-21T00:00:00.000Z'), ('e4', 'someone', '2026-11-20T09:00:00.000Z');`);
    grateful.run('u', DAY, JSON.stringify([{ prompt: 'self-01', text: 'A slow walk' }, { prompt: 'love-01', text: '   ' }, { prompt: 'day-01', text: '' }]));
    grateful.run('someone', DAY, JSON.stringify([{ prompt: 'self-01', text: 'Not yours' }]));
    expect(await read('u', DAY)).toEqual({ entries: 2, lines: 1 });
  });

  it('reads an odd stored row as no lines instead of failing', async () => {
    const { grateful, read } = setUp();
    const odd = ['["thanks"]', '{"text":"x"}', 'not json', '[1, null, "a", {"prompt": "self-01"}]', '[]'];
    odd.forEach((json, i) => grateful.run('u', `2026-11-0${i + 1}`, json));
    for (let i = 0; i < odd.length; i += 1) expect(await read('u', `2026-11-0${i + 1}`), odd[i]).toEqual({ entries: 0, lines: 0 });
    // A good line beside odd ones still counts.
    grateful.run('u', '2026-11-09', JSON.stringify(['thanks', { prompt: 'self-01', text: 'Tea with Ma' }]));
    expect(await read('u', '2026-11-09')).toEqual({ entries: 0, lines: 1 });
  });
});
