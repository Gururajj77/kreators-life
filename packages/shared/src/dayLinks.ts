// ---------------------------------------------------------------------------
// The day in your apps (2026-11-29, the founder: "journal should have option to navigate to other updates for the day based on visible apps
// for that user and also allow navigation for these and for journal in daily"): one plain fact for each app that is on, for one day, and
// the link that opens that app on that day. Journal shows it for today and for a day opened on its calendar; Daily shows it for today with
// Journal among the apps, and in its month calendar's sheet for a day gone by. GET /today/day-links sends the facts (numbers and counts
// only, never a word a person wrote, owner only); these turn them into words and links. A leaf and a subpath export, `@kreators/shared/dayLinks`, in its own chunk (`shared-day-links`): it
// imports only `formatCount` from core.ts, a shared-base file, so its words never sit in the shared chunk or the first download.
// ---------------------------------------------------------------------------
import { formatCount } from './core.ts';

/** Each kind of fact. Water is core (no app switch); supplements live in Fitness and show only while Track supplements is on. */
export type DayApp = 'daily' | 'journal' | 'mood' | 'sleep' | 'stress' | 'mindful' | 'fitness' | 'water' | 'supplements' | 'reviews';
/** The order they are listed in: the day's own tasks and words first, then how it felt, then looking after yourself, then the look back. */
export const DAY_APPS: readonly DayApp[] = ['daily', 'journal', 'mood', 'sleep', 'stress', 'mindful', 'fitness', 'water', 'supplements', 'reviews'];
/** The module each one follows (`today` is Daily, locked on; water rides with it, being core). The server lists one only while it is on. */
export const DAY_APP_MODULE: Readonly<Record<DayApp, string>> = {
  daily: 'today',
  journal: 'journal',
  mood: 'mood',
  sleep: 'sleep',
  stress: 'stress',
  mindful: 'mindful',
  fitness: 'fitness',
  water: 'today',
  supplements: 'fitness',
  reviews: 'reviews',
};
/** The name on each link: the app's own name (Water and Supplements are parts of an app, named as their sections are). */
export const DAY_APP_NAMES: Readonly<Record<DayApp, string>> = {
  daily: 'Daily',
  journal: 'Journal',
  mood: 'Mood',
  sleep: 'Sleep',
  stress: 'Stress',
  mindful: 'Mindfulness',
  fitness: 'Fitness',
  water: 'Water',
  supplements: 'Supplements',
  reviews: 'Reviews',
};

/** One day's fact for one app, as GET /today/day-links sends it. */
export type DayFact =
  /** Tasks ticked that day, and the routine's morning: done, not done, or null when there is no routine (no strategy session yet). */
  | { app: 'daily'; ticked: number; morning: 'done' | 'open' | null }
  /** Entries written that day and gratitude lines with words in them: counts only. */
  | { app: 'journal'; entries: number; gratitude: number }
  /** The day's mood, 1 (Low) to 5 (Overjoyed), or null when none was logged. */
  | { app: 'mood'; value: number | null }
  /** Hours slept the night logged on that day (Sleep's "the night of"), or null. */
  | { app: 'sleep'; hours: number | null }
  /** The day's stress, 1 (Calm) to 5 (Overwhelmed), or null. */
  | { app: 'stress'; level: number | null }
  /** Focus minutes, and the mindful minutes no focus round wrote (a breath, or a log of the person's own). */
  | { app: 'mindful'; focusMin: number; mindfulMin: number }
  /** Active minutes, and whether the eating check-in was made (a fasting day counts as made). */
  | { app: 'fitness'; moveMin: number; ate: boolean }
  /** Water drunk that day against the goal as it is set now. */
  | { app: 'water'; ml: number; goalMl: number }
  /** Supplements ticked of those due that day, shown on Journal only, to their owner (Daily has its own fold; the founder's yes of
   * 2026-11-30); `onDaily` while Show on Daily is on, so today's link opens Daily's own list. */
  | { app: 'supplements'; taken: number; due: number; onDaily: boolean }
  /** Whether a daily review was written for that day. */
  | { app: 'reviews'; written: boolean };

export interface DayLinksResponse {
  /** The day the facts are for. */
  date: string;
  /** The person's own today, as the server read it from the device (`personDay`), so the words can say "yet" only for today. */
  today: string;
  /** One fact per app that is on, in `DAY_APPS` order. */
  facts: DayFact[];
}

/** The two places that show the strip (Daily also inside its month calendar's day sheet, for a day gone by). */
export type DayLinksPlace = 'journal' | 'daily';
/**
 * What a place shows, in `DAY_APPS` order (the review of 2026-11-29). Each leaves out its own app, since its own numbers are on that page.
 * Daily never shows supplements here: they reach Daily only through its own Supplements fold, behind the person's Show on Daily switch
 * (off until they turn it on), so the strip neither overrides that switch nor repeats the fold. Journal shows its owner the count (ticked
 * of due, never a name, only while Fitness and Track supplements are on): the founder's yes of 2026-11-30. Today's water is left out on both: Daily and
 * Journal each carry Water and reminders already, so a card would only repeat it and lead away to Home's copy.
 */
export function dayFactsFor(facts: readonly DayFact[], place: DayLinksPlace, isToday: boolean): DayFact[] {
  const own: DayApp = place === 'journal' ? 'journal' : 'daily';
  const left = (app: DayApp) => app === own || (place === 'daily' && app === 'supplements') || (isToday && app === 'water');
  return DAY_APPS.flatMap((app) => (left(app) ? [] : facts.filter((f) => f.app === app)));
}

/** Mood's five faces and Stress's five levels in words, in the order of `MOODS` and `STRESS_LEVELS` (a shared test holds them equal). */
export const DAY_MOOD_WORDS = ['low', 'sad', 'neutral', 'happy', 'overjoyed'] as const;
export const DAY_STRESS_WORDS = ['calm', 'fine', 'tense', 'stressed', 'overwhelmed'] as const;

const plural = (n: number, one: string, many: string) => `${formatCount(n)} ${n === 1 ? one : many}`;
const minutes = (n: number) => `${formatCount(n)} min`;
/** "7 h 30 m", "7 h", from hours that may hold a fraction. */
export function hoursWords(hours: number): string {
  const total = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} m`;
}
const wordOf = (list: readonly string[], v: number) => list[Math.min(list.length, Math.max(1, Math.round(v))) - 1] ?? list[0]!;

/** The one plain fact under an app's name: what that day holds there. "Yet" only on today, when there is still time for it. */
export function dayFactLine(f: DayFact, isToday: boolean): string {
  const yet = isToday ? ' yet' : '';
  switch (f.app) {
    case 'daily': {
      const ticked = f.ticked > 0 ? `${plural(f.ticked, 'task', 'tasks')} ticked` : '';
      const morning = f.morning === 'done';
      if (ticked && morning) return `${ticked}, morning done`;
      if (ticked) return ticked;
      if (morning) return 'Morning routine done';
      return `No tasks ticked${yet}`;
    }
    case 'journal': {
      const entries = f.entries > 0 ? plural(f.entries, 'entry', 'entries') : '';
      const lines = f.gratitude > 0 ? plural(f.gratitude, 'gratitude line', 'gratitude lines') : '';
      if (entries && lines) return `${entries}, ${lines}`;
      return entries || lines || `Nothing written${yet}`;
    }
    case 'mood':
      return f.value === null ? `Not logged${yet}` : `Felt ${wordOf(DAY_MOOD_WORDS, f.value)}`;
    case 'sleep':
      return f.hours === null ? `Not logged${yet}` : `Slept ${hoursWords(f.hours)}`;
    case 'stress':
      return f.level === null ? `Not logged${yet}` : `Felt ${wordOf(DAY_STRESS_WORDS, f.level)}`;
    case 'mindful': {
      const focus = f.focusMin > 0 ? `${minutes(f.focusMin)} focus` : '';
      const still = f.mindfulMin > 0 ? `${minutes(f.mindfulMin)} mindful` : '';
      if (focus && still) return `${focus}, ${still}`;
      return focus || still || `Nothing logged${yet}`;
    }
    case 'fitness': {
      const moved = f.moveMin > 0 ? `Moved ${minutes(f.moveMin)}` : '';
      if (moved && f.ate) return `${moved}, eating logged`;
      if (moved) return moved;
      return f.ate ? 'Eating logged' : `Not logged${yet}`;
    }
    case 'water':
      if (f.ml <= 0) return `None logged${yet}`;
      return f.ml >= f.goalMl ? `${formatCount(f.ml)} ml, goal met` : `${formatCount(f.ml)} of ${formatCount(f.goalMl)} ml`;
    case 'supplements':
      return `${formatCount(f.taken)} of ${formatCount(f.due)} taken`;
    case 'reviews':
      return f.written ? 'Daily review written' : `Not written${yet}`;
  }
}

/**
 * Where each link goes: today opens the app's own page; a past day opens the app on that day where it has a day view (`?date=`, read once
 * by Journal's calendar, Mood's calendar and Fitness's month; Reviews' daily review by its own words), else the app's page, where its past
 * days are listed (Sleep's nights, Stress's days, Mindfulness's sessions). A past day's Daily card opens the Done tasks page on that day
 * (`/today/done?kind=day&date=`, 2026-12-01, the lead's to-do list r45-10): it lists the ticks by when they were ticked, as the card counts
 * them. Null is a plain fact with no link: a past day's water, since Home shows only today's.
 */
export function dayFactPath(f: DayFact, date: string, isToday: boolean): string | null {
  const on = (path: string, hash = '') => (isToday ? `${path}${hash}` : `${path}?date=${date}${hash}`);
  switch (f.app) {
    case 'daily':
      return isToday ? '/today' : `/today/done?kind=day&date=${date}`;
    case 'journal':
      return on('/journal');
    case 'mood':
      return on('/mood');
    case 'fitness':
      return on('/fitness');
    case 'sleep':
      return '/sleep';
    case 'stress':
      return '/stress';
    case 'mindful':
      return '/mindful';
    case 'water':
      return isToday ? '/home#water' : null;
    case 'supplements':
      return isToday && f.onDaily ? '/today#supplements' : '/fitness#supplements';
    case 'reviews':
      return `/reviews?kind=day&date=${date}#review-heading`;
  }
}
