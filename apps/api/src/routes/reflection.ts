import { Hono } from 'hono';
import type { Context } from 'hono';
import type { RelationshipKey } from '@kreators/shared';
import { isBandKey, isCarryKey, mostKeys, type BankKey, type MarkerStep, type SetPick, type WordPicks } from '@kreators/shared/band';
import { dayIndex, markerSide, monthLine, questionKeysFor, REFLECTION_TEXT_MAX, reflectionKeysFor, type MarkerSide, type ReflectionMonthRow } from '@kreators/shared/bandPath';
import type { AppEnv } from '../env';
import { DATE_RE, dateNearToday, dayInZone, nowIso, objectBody, shiftDate } from '../db';
import { viaAssistant } from '../aiOpen';
import { bandWord, type BandWord } from '../bandWords';

/**
 * The Journal's morning and evening cards and Your questions (2026-12-01, round 12; plan-final section 4, the founder's answer 6, and his
 * "what about insecurities and probable questions list generated for journals"). Mounted at /journal/reflection, so Journal's switch gates it
 * (MODULE_FOR_PREFIX's `journal`) and its log lines stay in the journal's private area (logs.ts).
 *
 * Only for someone with a band: the reads and the save answer 404 "No band yet." without an open band stage; the delete never asks for one,
 * so a reflection kept through an erase or Clear my pillars (journal data stays) can still be removed from All tables. Owner only in every
 * statement; never AI chat (a call the dispatcher marks is refused); no-store like every signed-in answer. What it keeps is keys and the
 * person's own lines (`reflection_days`, migration 0233): a prompt's words are the founder's table (bandWords.ts) and reach the screen only
 * through these answers, never stored or logged. Pays nothing and writes no inbox note.
 *
 * The answers' shapes are in apps/web/src/lib/reflectionApi.ts too (the web cannot import from here), word for word.
 */
export const reflection = new Hono<AppEnv>();
type Ctx = Context<AppEnv>;

reflection.use('*', async (c, next) => {
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot read your reflections.' }, 403);
  await next();
});

export interface ReflectionCardView {
  key: string;
  text: string;
  choices: readonly [string, string, string];
  safety: string | null;
  q: { key: string; text: string } | null;
  follow: string | null;
  answer: { choice: 0 | 1 | 2; q: string | null; text: string | null } | null;
}
export interface ReflectionView {
  day: string;
  band: RelationshipKey;
  side: MarkerSide | null;
  morning: ReflectionCardView;
  evening: ReflectionCardView & { about: RelationshipKey; quote: { choice: string; text: string | null } | null };
  month: { choice: string; weeks: [number, number, number, number] } | null;
  updatedAt: string | null;
}
export interface QuestionsView {
  questions: { key: string; text: string; from: 'carry' | 'band' | 'yours' | 'own'; family: boolean }[];
  familySafety: string | null;
}

interface StageRow {
  id: string;
  relationship: string;
  marker: number | null;
  started_at: string;
}
interface DayRow {
  day: string;
  band: string;
  morning_key: string | null;
  morning_choice: number | null;
  morning_q: string | null;
  morning_text: string | null;
  evening_key: string | null;
  evening_choice: number | null;
  evening_q: string | null;
  evening_text: string | null;
  created_at: string;
  updated_at: string;
}

const NO_BAND = { error: 'No band yet.' } as const;
// The open stage, through band_stages_open (user_id) WHERE ended_at IS NULL.
const STAGE = 'SELECT id, relationship, marker, started_at FROM band_stages WHERE user_id = ? AND ended_at IS NULL';
// One day's row, through the primary key (user_id, day).
const DAY = 'SELECT * FROM reflection_days WHERE user_id = ? AND day = ?';
// The 28 days ending today, for the month line, through the primary key's range.
const MONTH = 'SELECT day, evening_key, evening_choice FROM reflection_days WHERE user_id = ? AND day > ? AND day <= ?';
// The newest confirmed band check, every column (so a Worker never fails on a column a later migration added), through band_checks_user.
const CHECK = 'SELECT * FROM band_checks WHERE user_id = ? AND confirmed IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1';

const stepOf = (v: unknown): MarkerStep | null => (v === 0 || v === 1 || v === 2 ? v : null);
const choiceOf = (v: unknown): 0 | 1 | 2 | null => (v === 0 || v === 1 || v === 2 ? v : null);
const bandOf = (v: unknown): RelationshipKey | null => (isBandKey(v) ? v : null);

/** The device's today when `day` is that day or the day before, else null. `today` must be near the server's own date. */
function openDay(day: string, today: unknown): string | null {
  const t = typeof today === 'string' && DATE_RE.test(today) && dateNearToday(today) ? today : null;
  return t && DATE_RE.test(day) && (day === t || day === shiftDate(t, -1)) ? t : null;
}

/** Whole days between two calendar days (b after a), by the calendar, never a zone. */
const daysBetween = (a: string, b: string): number => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86_400_000);

/** A prompt as the cards read it: a morning or evening item with its three choices, or null for a key the bank does not hold. */
function prompt(key: string | null | undefined): (BandWord & { choices: readonly [string, string, string] }) | null {
  const w = key ? bandWord(key) : null;
  return w && w.choices && !w.skip ? (w as BandWord & { choices: readonly [string, string, string] }) : null;
}

/** One of his questions, shortened (a `jq` key), or null for a key the bank does not hold or one left out. */
function asked(key: string | null | undefined): { key: string; text: string } | null {
  const w = key ? bandWord(key) : null;
  return w && !w.skip ? { key: w.key, text: w.text } : null;
}

/**
 * A question's words for Your questions and for an entry written from one, read from the bank in the Worker (no D1 read): a carried line's
 * question (`ji`), one of his questions (`jq`), or an evening prompt's own question (its key and `.f`, the prompt's `follow`). Null for
 * anything else, a key the bank does not hold, or one left out.
 */
export function journalQuestionText(key: string | null | undefined): string | null {
  if (!key || typeof key !== 'string') return null;
  if (key.endsWith('.f')) {
    const base = bandWord(key.slice(0, -2));
    return base && base.key.startsWith('je.') && !base.skip && base.follow ? base.follow : null;
  }
  if (!key.startsWith('ji.') && !key.startsWith('jq.')) return null;
  const w = bandWord(key);
  return w && !w.skip ? w.text : null;
}

/** Whether a question's key is one of Family's prompts about limits (the card's safety line goes beside it). */
function familyQuestion(key: string): boolean {
  const w = bandWord(key.endsWith('.f') ? key.slice(0, -2) : key);
  return w?.safety === 'family';
}

/** The keys a day's cards show: a kept row keeps its own (the band and each part it already answered), else the rule's for the day. */
function keysOf(day: string, stage: StageRow, row: DayRow | null) {
  const band = bandOf(row?.band) ?? bandOf(stage.relationship) ?? 'servant_leader';
  const step = stepOf(stage.marker);
  const k = reflectionKeysFor(day, band, step);
  const morning = row?.morning_key && prompt(row.morning_key) ? row.morning_key : k.morning;
  const evening = row?.evening_key && prompt(row.evening_key) ? row.evening_key : k.evening;
  return { band, step, morning, evening, morningQ: k.morningQ, eveningQ: k.eveningQ };
}

/** The evening line a month compares: the band's own evening line for its marker step (one line a step, so like is set beside like). */
const monthKey = (band: RelationshipKey, step: MarkerStep | null): string => `je.${band}.${(step ?? 0) + 1}`;

/** A day's view: both cards with their words, what was kept, the quote and the month line. Pure, from what the route read. */
function viewOf(day: string, today: string, zone: string, stage: StageRow, row: DayRow | null, monthRows: readonly ReflectionMonthRow[], familySafety: string): ReflectionView {
  const k = keysOf(day, stage, row);
  const m = prompt(k.morning);
  const e = prompt(k.evening);
  if (!m || !e) throw new Error('reflection prompt missing from the bank');
  const safety = (w: BandWord) => (w.safety === 'family' ? familySafety : null);
  const mChoice = choiceOf(row?.morning_choice);
  const eChoice = choiceOf(row?.evening_choice);
  const morning: ReflectionCardView = {
    key: m.key,
    text: m.text,
    choices: m.choices,
    safety: safety(m),
    q: asked(row?.morning_q ?? k.morningQ),
    follow: null,
    answer: mChoice === null ? null : { choice: mChoice, q: row?.morning_q ?? null, text: row?.morning_text ?? null },
  };
  const evening: ReflectionView['evening'] = {
    key: e.key,
    text: e.text,
    choices: e.choices,
    safety: safety(e),
    q: asked(row?.evening_q && row.evening_q !== 'follow' ? row.evening_q : k.eveningQ),
    follow: e.follow ?? null,
    answer: eChoice === null ? null : { choice: eChoice, q: row?.evening_q ?? null, text: row?.evening_text ?? null },
    about: bandOf(e.band) ?? k.band,
    quote: mChoice === null ? null : { choice: m.choices[mChoice], text: row?.morning_text ?? null },
  };
  // The month line: how often the band's shadow choice was picked, week by week, once the stage is three weeks old (monthLine's rule).
  const mk = monthKey(k.band, k.step);
  const started = dayInZone(zone, new Date(stage.started_at));
  const line = monthLine(monthRows, mk, today, Math.max(0, daysBetween(started, today)));
  const shadow = prompt(mk)?.choices[1] ?? null;
  return {
    day,
    band: k.band,
    side: k.step === null ? null : markerSide(k.step),
    morning,
    evening,
    month: line && shadow ? { choice: shadow, weeks: line.weeks } : null,
    updatedAt: row?.updated_at ?? null,
  };
}

/** Family's safety line, from the 7RP card's words (read only when a card needs it). */
async function familyLine(): Promise<string> {
  return (await import('../pillarReference')).REFERENCE_FAMILY_SAFETY;
}

/** The stage, the day's row and the month's rows: one round trip (the batch binding sends the three together). */
async function readDay(c: Ctx, day: string, today: string) {
  const db = c.env.DB;
  const uid = c.get('user').id;
  const [stage, row, month] = await Promise.all([
    db.prepare(STAGE).bind(uid).first<StageRow>(),
    db.prepare(DAY).bind(uid, day).first<DayRow>(),
    db.prepare(MONTH).bind(uid, shiftDate(today, -28), today).all<ReflectionMonthRow>(),
  ]);
  return { stage, row: row ?? null, month: month.results };
}

/**
 * A day's two cards. `?day=` today or yesterday by the device (`?today=`), so the screen opens today's and the evening card can be answered
 * after midnight. No limit, like GET /today/day-links: every save reads it again. One round trip.
 */
reflection.get('/', async (c) => {
  const day = c.req.query('day') ?? '';
  const today = openDay(day, c.req.query('today'));
  if (!today) return c.json({ error: 'A reflection is for today or yesterday.' }, 400);
  const { stage, row, month } = await readDay(c, day, today);
  if (!stage) return c.json(NO_BAND, 404);
  return c.json(viewOf(day, today, c.get('user').timezone, stage, row, month, await familyLine()));
});

/** A person's own line, cleaned: control characters out (a one-line field), spaces kept to one, trimmed. */
const cleanLine = (v: string): string =>
  v
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Keep a card: its prompt's key (that day's, for that part), the choice (0, 1, 2), the question shown (the morning's own, or the evening's
 * `follow` with the shadow choice and its own with the light one or Neither) and the person's line, only with a question. One tap a save,
 * guarded on the version the screen read (`ifUpdatedAt`): another tab's newer save answers 409 with the day as it is now. Limit `reflection`.
 */
reflection.put('/:day', async (c) => {
  const day = c.req.param('day');
  const body = await objectBody(c);
  const today = openDay(day, body.today);
  if (!today) return c.json({ error: 'A reflection is for today or yesterday.' }, 400);
  const part = body.part;
  if (part !== 'morning' && part !== 'evening') return c.json({ error: 'Say which card: morning or evening.' }, 400);
  const choice = choiceOf(body.choice);
  if (choice === null) return c.json({ error: 'Pick one of the three lines.' }, 400);
  if (body.ifUpdatedAt !== undefined && body.ifUpdatedAt !== null && typeof body.ifUpdatedAt !== 'string') return c.json({ error: 'Send the version you read.' }, 400);
  const ifUpdatedAt = typeof body.ifUpdatedAt === 'string' ? body.ifUpdatedAt : null;

  const { stage, row, month } = await readDay(c, day, today);
  if (!stage) return c.json(NO_BAND, 404);
  const k = keysOf(day, stage, row);
  if (body.key !== (part === 'morning' ? k.morning : k.evening)) return c.json({ error: 'That card isn’t this day’s any more. Open the Journal again.' }, 400);

  // The question: none, or the one this card offers for this choice.
  if (body.q !== undefined && body.q !== null && typeof body.q !== 'string') return c.json({ error: 'That question doesn’t go with this choice.' }, 400);
  const q: string | null = typeof body.q === 'string' ? body.q : null;
  if (q !== null) {
    const fits = part === 'morning' ? q === k.morningQ : q === 'follow' ? choice === 1 : q === k.eveningQ && choice !== 1;
    if (!fits) return c.json({ error: 'That question doesn’t go with this choice.' }, 400);
  }
  // The person's line: only under a question, one line, 1 to REFLECTION_TEXT_MAX letters.
  let text: string | null = null;
  if (body.text !== undefined && body.text !== null) {
    if (typeof body.text !== 'string') return c.json({ error: 'Write your line as words.' }, 400);
    const t = cleanLine(body.text);
    if (t) {
      if (q === null) return c.json({ error: 'Pick a question before you add a line.' }, 400);
      if (t.length > REFLECTION_TEXT_MAX) return c.json({ error: `Keep your line to ${REFLECTION_TEXT_MAX} letters.` }, 400);
      text = t;
    }
  }

  const db = c.env.DB;
  const uid = c.get('user').id;
  const now = nowIso();
  const key = part === 'morning' ? k.morning : k.evening;
  // One write: a new day's row, or this part of the day's row while it is still the version the screen read. The other part stays.
  const cols = part === 'morning' ? ['morning_key', 'morning_choice', 'morning_q', 'morning_text'] : ['evening_key', 'evening_choice', 'evening_q', 'evening_text'];
  const run = await db
    .prepare(
      `INSERT INTO reflection_days (user_id, day, band, ${cols.join(', ')}, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)
       ON CONFLICT (user_id, day) DO UPDATE SET ${cols.map((col) => `${col} = excluded.${col}`).join(', ')}, updated_at = excluded.updated_at
       WHERE reflection_days.updated_at IS ?9`,
    )
    .bind(uid, day, k.band, key, choice, q, text, now, ifUpdatedAt)
    .run();
  const safety = await familyLine();
  if (!(run.meta.changes ?? 0)) {
    const fresh = await readDay(c, day, today);
    if (!fresh.stage) return c.json(NO_BAND, 404);
    return c.json({ error: 'changed', view: viewOf(day, today, c.get('user').timezone, fresh.stage, fresh.row, fresh.month, safety) }, 409);
  }
  const saved: DayRow = {
    day,
    band: k.band,
    morning_key: row?.morning_key ?? null,
    morning_choice: row?.morning_choice ?? null,
    morning_q: row?.morning_q ?? null,
    morning_text: row?.morning_text ?? null,
    evening_key: row?.evening_key ?? null,
    evening_choice: row?.evening_choice ?? null,
    evening_q: row?.evening_q ?? null,
    evening_text: row?.evening_text ?? null,
    ...(part === 'morning' ? { morning_key: key, morning_choice: choice, morning_q: q, morning_text: text } : { evening_key: key, evening_choice: choice, evening_q: q, evening_text: text }),
    created_at: row?.created_at ?? now,
    updated_at: now,
  };
  // The month's rows as they are now: this day's row in place of what was read.
  const months = [...month.filter((r) => r.day !== day), ...(day > shiftDate(today, -28) && day <= today ? [{ day, evening_key: saved.evening_key, evening_choice: saved.evening_choice }] : [])];
  return c.json({ view: viewOf(day, today, c.get('user').timezone, stage, saved, months, safety) });
});

/** Remove a day's reflection (All tables' remove). Any real day; no band needed, so one kept through an erase or a clear still goes. */
reflection.delete('/:day', async (c) => {
  const day = c.req.param('day');
  if (!DATE_RE.test(day)) return c.json({ error: 'not found' }, 404);
  const gone = await c.env.DB.prepare('DELETE FROM reflection_days WHERE user_id = ? AND day = ?').bind(c.get('user').id, day).run();
  if (!(gone.meta.changes ?? 0)) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

// ---- Your questions (the founder's 4c): five to seven journal questions chosen by rules from the band, the marker's step, what the person
// carries and the lines they picked as most like them (questionKeysFor in @kreators/shared/bandPath), plus two of the app's own for each line
// they carry in their own words (Addendum A1). Never stored: worked out on read, the same for the same week.

/** The app's own questions for a line the person wrote themselves (never the founder's table): two, taking turns week by week. */
const OWN_QUESTIONS: readonly ((own: string) => string)[] = [
  (own) => `When did ‘${own}’ show up today?`,
  (own) => `What would I do today if ‘${own}’ weren’t true?`,
];
/** An own line as it sits inside a question: its own words, without a closing full stop or mark. */
const ownInQuestion = (own: string): string => own.replace(/[\s.!?…]+$/u, '');

/** The lines the person carries in their own words, as kept on the check (Addendum A1): read kindly, at most three, each one plain line. */
function ownLines(row: Record<string, unknown> | null): string[] {
  try {
    const v: unknown = typeof row?.carry_own_json === 'string' ? JSON.parse(row.carry_own_json) : null;
    if (!Array.isArray(v)) return [];
    return v
      .filter((x): x is string => typeof x === 'string')
      .map((x) => ownInQuestion(cleanLine(x)))
      .filter((x) => x.length > 0)
      .slice(0, 3);
  } catch {
    return [];
  }
}

/** The carried lines' keys as kept on the check (`in.<band>.<n>`), read kindly. */
function carried(row: Record<string, unknown> | null): string[] {
  try {
    const v: unknown = typeof row?.carry_json === 'string' ? JSON.parse(row.carry_json) : null;
    return Array.isArray(v) ? [...new Set(v.filter(isCarryKey))].slice(0, 3) : [];
  } catch {
    return [];
  }
}

/** The picks as kept (`{ sets, words, … }` by band key), read kindly: anything malformed reads as no picks. */
function picksOf(row: Record<string, unknown> | null): { sets: SetPick[]; words: WordPicks } | null {
  try {
    const p = typeof row?.picks_json === 'string' ? (JSON.parse(row.picks_json) as Record<string, unknown>) : null;
    if (!p || !Array.isArray(p.sets) || !p.words || typeof p.words !== 'object') return null;
    const w = p.words as Record<string, unknown>;
    if (!Array.isArray(w.most) || !Array.isArray(w.least)) return null;
    return { sets: p.sets as SetPick[], words: w as unknown as WordPicks };
  } catch {
    return null;
  }
}

interface QuestionKey {
  key: string;
  text: string;
  from: QuestionsView['questions'][number]['from'];
  family: boolean;
}

/** The person's questions for a week: the stage and the newest confirmed check, then the rule. Null without a band. One round trip. */
async function questionsFor(db: D1Database, uid: string, today: string): Promise<QuestionKey[] | null> {
  const [stage, check] = await Promise.all([db.prepare(STAGE).bind(uid).first<StageRow>(), db.prepare(CHECK).bind(uid).first<Record<string, unknown>>()]);
  if (!stage) return null;
  return questionsFrom(stage, check ?? null, today);
}

function questionsFrom(stage: StageRow, check: Record<string, unknown> | null, today: string): QuestionKey[] | null {
  const band = bandOf(stage.relationship);
  if (!band) return null;
  const step = stepOf(stage.marker);
  const picks = picksOf(check);
  const bank: BankKey = check?.bank === 'b' ? 'b' : 'a';
  const mostBand = picks ? mostKeys(picks, bank, band).length : 0;
  const mostSelf = picks && band !== 'self' ? mostKeys(picks, bank, 'self').length > 0 : false;
  const keys = questionKeysFor({ band, step, carry: carried(check), mostSelf, mostBand, today });
  const fromOf = (k: string): QuestionKey['from'] => (k.startsWith('ji.') ? 'carry' : k.startsWith('jq.') ? 'yours' : 'band');
  const listed: QuestionKey[] = keys.flatMap((k) => {
    const text = journalQuestionText(k);
    return text ? [{ key: k, text, from: fromOf(k), family: familyQuestion(k) }] : [];
  });
  // Each own line's question takes its place after the carried lines' (own and picked lines are three at most together), the template taking
  // turns week by week; a second one for an own line only while the list has room. Seven at most, as the rule's own list.
  const own = ownLines(check);
  const week = Math.floor(dayIndex(today) / 7);
  const ownQ = (i: number, t: number): QuestionKey => ({ key: `own.${i + 1}.${t + 1}`, text: OWN_QUESTIONS[t]!(own[i]!), from: 'own', family: false });
  const first = own.map((_, i) => ownQ(i, (week + i) % 2));
  const second = own.map((_, i) => ownQ(i, (week + i + 1) % 2));
  const carriedQs = listed.filter((q) => q.from === 'carry');
  const rest = listed.filter((q) => q.from !== 'carry');
  const out = [...carriedQs, ...first, ...rest].slice(0, 7);
  for (const q of second) if (out.length < 7) out.push(q);
  return out;
}

/**
 * Your questions. `?today=` the device's day (near the server's), since the list turns week by week. No limit, like the cards: a few lines,
 * read again after a save. One round trip.
 */
reflection.get('/questions', async (c) => {
  const today = c.req.query('today') ?? '';
  if (!DATE_RE.test(today) || !dateNearToday(today)) return c.json({ error: 'Send your day as YYYY-MM-DD.' }, 400);
  const qs = await questionsFor(c.env.DB, c.get('user').id, today);
  if (!qs) return c.json(NO_BAND, 404);
  const view: QuestionsView = { questions: qs, familySafety: qs.some((q) => q.family) ? await familyLine() : null };
  return c.json(view);
});

/**
 * Whether `key` is one of the person's Your questions this week or last (an entry saved just after the week turned keeps its question), and
 * not an own line's (whose question is the entry's own title, since it holds no word of the table). For POST /journal's `questionKey`. One
 * round trip.
 */
export async function isYourQuestionKey(db: D1Database, uid: string, key: string, today: string): Promise<boolean> {
  if (typeof key !== 'string' || key.startsWith('own.')) return false;
  const [stage, check] = await Promise.all([db.prepare(STAGE).bind(uid).first<StageRow>(), db.prepare(CHECK).bind(uid).first<Record<string, unknown>>()]);
  if (!stage) return false;
  return [today, shiftDate(today, -7)].some((d) => (questionsFrom(stage, check ?? null, d) ?? []).some((q) => q.key === key && q.from !== 'own'));
}
