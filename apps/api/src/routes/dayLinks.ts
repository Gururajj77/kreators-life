import { Hono } from 'hono';
import { isoWeekday } from '@kreators/shared';
import type { DayFact, DayLinksResponse } from '@kreators/shared/dayLinks';
import type { AppEnv } from '../env';
import { DATE_RE, personDay } from '../db';
import { JOURNAL_DAY_SQL } from '../dayLinksSql';
import { supplementOnList } from '../fitness';
import { numbersContext, periodWindow } from './reviews';

/**
 * The day in your apps (2026-11-29, the founder: "journal should have option to navigate to other updates for the day based on visible apps
 * for that user and also allow navigation for these and for journal in daily"; `@kreators/shared/dayLinks` turns the facts into words and
 * links). GET /today/day-links?date=&today= answers one fact per app that is on for the person, for one day up to their own today: numbers
 * and counts only, never a word a person wrote (gratitude lines are counted in SQL, a mood is its number). Mounted under /today, so it is
 * core like the rest of Daily; owner only, every statement filtering by the session user.
 *
 * It is built on numbersFor's own context and window (`numbersContext`: the zone, the person's own today, the module switches read by the
 * gate's rule; `periodWindow`: the day's UTC stamps from the person's own midnight) and its rules (a focus round's mindful log is focus, not
 * stillness, found by `focus_rounds.log_id`; supplements by `supplementOnList`), but not numbersFor itself: that reads twelve apps' tables,
 * the kinds of day among them, and averages, where this reads one day's few rows. Every read goes in one `db.batch`, so one round trip after
 * the module switches, and a read for an app that is off is never sent. No rate limit, like GET /today (the review of 2026-11-29): the strip
 * is on Daily and Journal and is read again after every write there, and a limit writes a `rate_limits` row on each hit, which would cost
 * the daily write budget more than the read itself, a day's few rows through their indexes.
 */
export const dayLinks = new Hono<AppEnv>();

/** The most supplements one person keeps is twelve (MAX_SUPPLEMENTS); fifty bounds the read whatever an older row holds. */
const SUPPLEMENTS_READ = 50;

dayLinks.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const date = c.req.query('date') ?? '';
  if (!DATE_RE.test(date)) return c.json({ error: 'Pick a real day, like 2026-11-20.' }, 400);
  const device = c.req.query('today');
  if (device !== undefined && !DATE_RE.test(device)) return c.json({ error: 'Send today as a real day, like 2026-11-20.' }, 400);
  // The person's own today: the device's when it is within a day of their zone's, else their zone's (never the server's UTC day).
  const today = personDay(device, user.timezone);
  if (date > today) return c.json({ error: 'That day has not come yet.' }, 400);

  const uid = user.id;
  const ctx = await numbersContext(db, uid, { user, access: c.get('gateAccess') });
  const { fromTs, toTs } = periodWindow({ kind: 'day', start: date, end: date }, ctx.zone);
  const on = { journal: ctx.on('journal'), mood: ctx.on('mood'), sleep: ctx.on('sleep'), stress: ctx.on('stress'), mindful: ctx.on('mindful'), fitness: ctx.on('fitness'), reviews: ctx.on('reviews') };
  const kinds = [...(['mood', 'sleep', 'stress'] as const).filter((k) => on[k]), ...(on.fitness ? ['move', 'eat'] : [])];

  const stmts: D1PreparedStatement[] = [];
  const at: Record<string, number> = {};
  const add = (name: string, s: D1PreparedStatement) => {
    at[name] = stmts.length;
    stmts.push(s);
  };
  // Daily (core): tasks ticked inside the person's own day, and the routine's morning (all its steps ticked) when they keep a routine.
  add(
    'daily',
    db
      .prepare(
        `SELECT (SELECT COUNT(*) FROM nodes WHERE user_id = ?1 AND kind = 'task' AND status = 'done' AND completed_at >= ?2 AND completed_at < ?3) AS ticked,
                (SELECT done FROM routine_days WHERE user_id = ?1 AND day = ?4) AS morning,
                EXISTS (SELECT 1 FROM routines WHERE user_id = ?1) AS routine`,
      )
      .bind(uid, fromTs, toTs, date),
  );
  // Water (core): the day's total, against the goal as it is set now (2,000 ml until the person changes it, as the water card says).
  add('water', db.prepare('SELECT COALESCE((SELECT SUM(ml) FROM water_logs WHERE user_id = ?1 AND day = ?2), 0) AS ml, COALESCE((SELECT water_goal_ml FROM reminder_prefs WHERE user_id = ?1), 2000) AS goal').bind(uid, date));
  // The trackers: the kind and the number, never a note or an extra. One a day for each, so the average is that day's own.
  if (kinds.length) add('logs', db.prepare(`SELECT kind, COUNT(*) AS n, SUM(value) AS total FROM wellbeing_logs WHERE user_id = ? AND date = ? AND kind IN (${kinds.map(() => '?').join(', ')}) GROUP BY kind`).bind(uid, date, ...kinds));
  if (on.mindful)
    add(
      'mindful',
      db
        .prepare(
          `SELECT (SELECT COALESCE(SUM(minutes), 0) FROM focus_rounds WHERE user_id = ?1 AND day = ?2) AS focus,
                  (SELECT COALESCE(SUM(w.value), 0) FROM wellbeing_logs w WHERE w.user_id = ?1 AND w.kind = 'mindful' AND w.date = ?2
                     AND NOT EXISTS (SELECT 1 FROM focus_rounds f WHERE f.user_id = w.user_id AND f.log_id = w.id)) AS still`,
        )
        .bind(uid, date),
    );
  // Journal: entries filed on the person's own day and gratitude lines with words in them, counted in SQL, so no word leaves the database
  // (dayLinksSql.ts, where an odd stored line counts as none instead of failing the batch).
  if (on.journal) add('journal', db.prepare(JOURNAL_DAY_SQL).bind(uid, fromTs, toTs, date));
  if (on.reviews) add('reviews', db.prepare("SELECT EXISTS (SELECT 1 FROM reviews WHERE user_id = ? AND kind = 'day' AND period_start = ?) AS written").bind(uid, date));
  // Supplements: only while Fitness and Track supplements are on (the list is read only then), and counts only, never a name. Journal's
  // strip shows them to their owner (the founder's yes of 2026-11-30); Daily's leaves them out (`dayFactsFor`), since Daily shows
  // supplements only in its own fold, behind Show on Daily.
  if (on.fitness) {
    add('suppPrefs', db.prepare('SELECT supplements_on, supplements_daily FROM fitness_prefs WHERE user_id = ?').bind(uid));
    add(
      'suppList',
      db
        .prepare('SELECT id, days_json, created_at, paused_at, pauses_json FROM supplements WHERE user_id = ?1 AND EXISTS (SELECT 1 FROM fitness_prefs WHERE user_id = ?1 AND supplements_on = 1) LIMIT ?2')
        .bind(uid, SUPPLEMENTS_READ),
    );
    add('suppTicks', db.prepare('SELECT DISTINCT supplement_id FROM supplement_days WHERE user_id = ? AND day = ?').bind(uid, date));
  }

  const res = await db.batch(stmts);
  const rows = <T>(name: string): T[] => (at[name] === undefined ? [] : ((res[at[name]]?.results ?? []) as T[]));
  const one = <T>(name: string): T | undefined => rows<T>(name)[0];
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const logs = rows<{ kind: string; n: number; total: number }>('logs');
  const avg = (kind: string): number | null => {
    const l = logs.find((x) => x.kind === kind);
    return l && l.n > 0 ? Math.round((num(l.total) / l.n) * 10) / 10 : null;
  };

  const facts: DayFact[] = [];
  const daily = one<{ ticked: number; morning: number | null; routine: number }>('daily');
  facts.push({ app: 'daily', ticked: num(daily?.ticked), morning: daily?.morning === 1 ? 'done' : num(daily?.routine) === 1 ? 'open' : null });
  if (on.journal) {
    const j = one<{ entries: number; lines: number }>('journal');
    facts.push({ app: 'journal', entries: num(j?.entries), gratitude: num(j?.lines) });
  }
  if (on.mood) facts.push({ app: 'mood', value: avg('mood') });
  if (on.sleep) facts.push({ app: 'sleep', hours: avg('sleep') });
  if (on.stress) facts.push({ app: 'stress', level: avg('stress') });
  if (on.mindful) {
    const m = one<{ focus: number; still: number }>('mindful');
    facts.push({ app: 'mindful', focusMin: Math.round(num(m?.focus)), mindfulMin: Math.round(num(m?.still)) });
  }
  if (on.fitness) facts.push({ app: 'fitness', moveMin: Math.round(num(logs.find((x) => x.kind === 'move')?.total)), ate: num(logs.find((x) => x.kind === 'eat')?.n) > 0 });
  const water = one<{ ml: number; goal: number }>('water');
  facts.push({ app: 'water', ml: Math.round(num(water?.ml)), goalMl: num(water?.goal) || 2000 });
  if (on.fitness && one<{ supplements_on: number }>('suppPrefs')?.supplements_on === 1) {
    // Due that day: on the list then (added by it, not paused over it) on one of its weekdays; a tick on a day it was not due still counts,
    // as Reviews counts it. Nothing due and nothing ticked leaves it out: there is nothing to say.
    const ticked = new Set(rows<{ supplement_id: string }>('suppTicks').map((t) => t.supplement_id));
    const weekday = isoWeekday(date);
    let due = 0;
    let taken = 0;
    for (const s of rows<{ id: string; days_json: string; created_at: string; paused_at: string | null; pauses_json: string }>('suppList')) {
      let days: number[] = [];
      try {
        const v = JSON.parse(s.days_json || '[]') as unknown;
        days = Array.isArray(v) ? v.filter((d): d is number => typeof d === 'number') : [];
      } catch {
        days = [];
      }
      const isDue = supplementOnList(s, ctx.zone)(date) && days.includes(weekday);
      const took = ticked.has(s.id);
      if (isDue || took) due += 1;
      if (took) taken += 1;
    }
    if (due > 0) facts.push({ app: 'supplements', taken, due, onDaily: one<{ supplements_daily: number }>('suppPrefs')?.supplements_daily === 1 });
  }
  if (on.reviews) facts.push({ app: 'reviews', written: num(one<{ written: number }>('reviews')?.written) === 1 });

  const body: DayLinksResponse = { date, today, facts };
  return c.json(body);
});
