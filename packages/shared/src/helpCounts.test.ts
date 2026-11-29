// Help's answers are public since 2026-11-29 (/help for a visitor, its built copy and its FAQPage JSON-LD), so a count they give must be
// the code's. HELP_FAQ and SITE_FAQ read what the barrel can give them; a count from a file they cannot import is held to it here.
import { describe, expect, it } from 'vitest';
import {
  CARD_GAMES,
  DESIGN_BODIES,
  GETTING_STARTED_DAYS,
  HELP_FAQ,
  KARMIC_DEBTS,
  MAX_DEVICES,
  MAX_FAQ,
  MIN_AGE,
  POINTS,
  SESSION_IDLE_DAYS,
  STARTING_BLOCKS,
  STARTING_TEMPLATES,
  STRESS_LEVELS,
  WAIT,
  XP,
} from './index';
import { HOW_TO } from './help';
import { JOURNAL_PROMPT_CATEGORIES } from './journalPrompts';
import { MOVE_WEEK_TARGET } from './fitness';
import { SITE_FAQ } from './siteMeta';

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const word = (n: number) => WORDS[n] ?? String(n);
const answer = (start: string) => {
  const a = HELP_FAQ.find((f) => f.q.startsWith(start))?.a;
  expect(a, start).toBeTruthy();
  return a ?? '';
};

describe('Help says the counts the code keeps', () => {
  it('names the device limit and the 90-day end from the code, never a typed number', () => {
    const a = answer('How many devices');
    expect(a.startsWith(`${word(MAX_DEVICES).charAt(0).toUpperCase()}${word(MAX_DEVICES).slice(1)}.`)).toBe(true);
    expect(a).toContain(`signed in on ${word(MAX_DEVICES)} devices`);
    expect(a).toContain(`${SESSION_IDLE_DAYS} days`);
    expect(a).toContain('Sign out everywhere');
    const site = SITE_FAQ.find((f) => f.q.includes('phone and my laptop'))?.a ?? '';
    expect(site).toContain(`up to ${word(MAX_DEVICES)} devices`);
    // Neither list may still name the old limit, or the one after it, as a number.
    for (const f of [...HELP_FAQ, ...SITE_FAQ]) {
      if (MAX_DEVICES !== 3) expect(f.a, f.q).not.toMatch(/\b(three|3) devices\b|\ba fourth\b/i);
      expect(f.a, f.q).not.toMatch(/\bundefined\b|\{\{|\$\{/);
    }
  });

  it('reads the starting set, the waits, the small act, the games and the product questions from the code', () => {
    expect(answer('What are time blocks')).toContain(`You start with ${STARTING_BLOCKS.length} blocks and ${STARTING_TEMPLATES.length} templates`);
    const tick = answer('Why can I not tick');
    expect(tick).toContain(`${word(WAIT.taskMinAgeMinutes)} minutes after`);
    expect(tick).toContain(`Only ${word(WAIT.dailyRewardedTasks)} ticks a day`);
    expect(answer('What is a small act')).toContain(`pays ${word(XP.spark)} xp`);
    expect(answer('What are Games').toLowerCase()).toContain(`${word(CARD_GAMES.length)} card games`);
    expect(answer('Can I answer buyers')).toContain(`up to ${word(MAX_FAQ)} questions`);
    for (const start of ['I’m not a creator', 'Why do you ask for my phone']) expect(SITE_FAQ.find((f) => f.q.startsWith(start))?.a, start).toContain(`${MIN_AGE} or over`);
  });

  it('holds the counts it cannot import to the code', () => {
    expect(answer('Where do the journal prompts')).toContain(`prompts in ${word(JOURNAL_PROMPT_CATEGORIES.length)} categories`);
    expect(answer('What is Human design')).toContain(`where ${word(DESIGN_BODIES.length)} bodies stood`);
    const karmic = Object.keys(KARMIC_DEBTS).map(Number).sort((x, y) => x - y);
    expect(answer('What does numerology')).toContain(`karmic numbers ${karmic.slice(0, -1).join(', ')} and ${karmic[karmic.length - 1]}`);
  });

  it('says the line of the day where Home shows it', () => {
    // At the very top of Home since 2026-11-13; it sat under Water and reminders before.
    expect(answer('What is the line of the day')).toContain('at the very top of Home');
  });

  it('gives the real numbers in the first How it works step public Help shows for each app', () => {
    const today = HOW_TO.today?.steps[0] ?? '';
    expect(today).toContain(`Checking in pays ${XP.checkin} xp and ${POINTS.checkin} points`);
    expect(POINTS.streakBonusEvery, 'the step says "every seventh day"').toBe(7);
    expect(today).toContain(`every seventh day in a row pays ${POINTS.streakBonus} points more`);
    expect(today).toContain(`pays ${XP.spark} xp`);
    expect(GETTING_STARTED_DAYS, 'Home’s step says "your first two weeks"').toBe(14);
    expect(HOW_TO.home?.steps[0]).toContain('first two weeks');
    expect(MOVE_WEEK_TARGET, 'Fitness’s step says "A hundred and fifty active minutes"').toBe(150);
    expect(HOW_TO.fitness?.steps[0]).toContain('A hundred and fifty active minutes');
    expect(STRESS_LEVELS.length, 'Stress’s step says "from one to five"').toBe(5);
    expect(HOW_TO.stress?.steps[0]).toContain('from one to five');
  });
});
