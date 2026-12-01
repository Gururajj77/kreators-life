import { Hono } from 'hono';
import { DEFAULT_REAL_DAY, type RelationshipKey, type RoutineBlock } from '@kreators/shared';
import { areasFromBand, bandFocus, markerNameKey, type BandStageView, type MarkerStep } from '@kreators/shared/band';
import { areaPriority, parseAreaInputs, storedRanks, type AreaInputs } from '@kreators/shared/lifePlan';
import {
  lowerReading,
  markerSide,
  moveDoneLines,
  moveLeftLine,
  moveOfferLine,
  movingLine,
  practiceLabel,
  withBandPractice,
  type CircleView,
  type MarkerSide,
  type MoveOffer,
} from '@kreators/shared/bandPath';
import { USUAL_DAY } from '@kreators/shared/sessionSounds';
import type { AppEnv } from '../env';
import { newId, noteStmt, nowIso, objectBody, personDay } from '../db';
import { viaAssistant } from '../aiOpen';
import { stageView, type BandStageRow } from '../band';
import { BAND_WORD_BY_KEY } from '../bandWords';
import { carryOf, carryOwnOf, holdsPractice, mostOf, morningSteps, NEWEST_CHECK_ID, OPEN_STAGE, readPath, type PathCheckRow, type PathRead, type PathStageRow } from '../bandPathRead';

/**
 * The band's path, the person's side around the finder (2026-12-01, round 12, workflow C; plan-final sections 4 and 6): what Pillars and
 * Your plan read (GET /band/path), the 7RP card's See it pick, moving on to the next band and answering its offer, and where the person sits
 * inside a band they moved on to. Core (no MODULE_FOR_PREFIX line, as routes/band.ts): the key in is an open band stage, never the finder's
 * gate. Owner only in every statement; never AI chat (a call the dispatcher marks is refused); no-store like every signed-in answer; its log
 * area (`band`) is private, and a line never holds a body.
 *
 * Words of the founder's table (a marker step's name, the person's most-like lines, the See it lines, the practice, what they carry) reach
 * only the signed-in owner here, by key from bandWords.ts. What is kept is keys only: the See it pick (`see_key`), the offer answered
 * (`offer_check`) and the circle's best counts (`circle_json`).
 */
export const bandPath = new Hono<AppEnv>();

bandPath.use('*', async (c, next) => {
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot use the band finder.' }, 403);
  await next();
});

const NO_BAND = { error: 'No band yet.' } as const;
const CHANGED = { error: 'changed' } as const;
const PICK_ONE = { error: 'Pick one of the three lines.' } as const;

/** A task the path points to: its day (do date, else due date) and whether Daily lists it (a dated one), else its pillar page. */
export interface PathTask {
  id: string;
  title: string;
  doDate: string | null;
  onDaily: boolean;
}
/** GET /band/path (the owner's only). Words of the table only where named, from the Worker. */
export interface BandPathView {
  stage: BandStageView & { markerName: string | null; seeKey: string | null; startedDay: string };
  circle: CircleView;
  /** The newest confirmed check's first most-like line for the band and for Yourself (words from the Worker). */
  most: { band: { key: string; text: string } | null; self: { key: string; text: string } | null };
  /** `self` null when the band is Yourself. */
  next: { band: PathTask | null; self: PathTask | null };
  built: { band: boolean; self: boolean };
  moving: { line: string; lower: boolean };
  offer: MoveOffer | null;
  offerLine: string | null;
  leftLine: string | null;
  /** The monthly check, by the plan's one rule. */
  due: { dueOn: string | null; due: boolean };
  /** When the routine's general morning holds the band's practice label: the practice's name and how. */
  practice: { label: string; name: string; how: string } | null;
  /** The newest confirmed check's carried lines, then those the check before carried that it did not (lighter). */
  carry: { key: string; text: string; lighter: boolean }[];
  /** The person's own carried lines (Addendum A1), as they wrote them, the same way: the newest check's, then the lighter ones. */
  carryOwn: { text: string; lighter: boolean }[];
  /** Family's safety line while a carried line about limits is listed (`safety: 'family'`), else null. */
  carrySafety: string | null;
  /** The newest twelve band checks, newest first. */
  history: { id: string; day: string; kind: 'onboard' | 'monthly'; confirmed: RelationshipKey | null; side: MarkerSide | null; markerName: string | null }[];
  /** Checks of the earlier way (no band check), never a move counted across. */
  earlier: { count: number; first: string | null; last: string | null };
}
/** GET /band/see: the 7RP card's See it pick for the open stage's band. */
export interface BandSeeView {
  band: RelationshipKey;
  stem: string;
  lines: { key: string; text: string }[];
  picked: string | null;
  familySafety: string | null;
}
export interface BandMoveAnswer {
  stage: BandStageView;
  from: RelationshipKey;
  to: RelationshipKey;
}

/** A key's words from the bank, or null (never a left-out question). */
const wordOf = (key: string): string | null => {
  const w = BAND_WORD_BY_KEY[key];
  return w && !w.skip ? w.text : null;
};
const lineOf = (key: string | undefined): { key: string; text: string } | null => {
  const text = key ? wordOf(key) : null;
  return key && text ? { key, text } : null;
};
/** A marker step's name (his "Emotion transformed" column), for the owner only. */
const markerNameOf = (band: RelationshipKey | null, step: MarkerStep | null): string | null => (band && step !== null ? wordOf(markerNameKey(band, step)) : null);
const stepOf = (v: unknown): MarkerStep | null => (v === 0 || v === 1 || v === 2 ? v : null);
const pathTask = (t: PathRead['next']['band']): PathTask | null => (t ? { id: t.id, title: t.title, doDate: t.do_date ?? t.due_date, onDaily: Boolean(t.do_date || t.due_date) } : null);
const seeKeys = (band: RelationshipKey): string[] => [1, 2, 3].map((n) => `c.${band}.${n}`);

/**
 * The carried lines: the newest confirmed check's, then the ones the confirmed check before carried that it did not ("Lighter now"). The
 * table's lines by key with their words from the Worker; the person's own (Addendum A1) as they wrote them, apart.
 */
function carryLines(rows: readonly PathCheckRow[]): Pick<BandPathView, 'carry' | 'carryOwn'> {
  const confirmed = rows.filter((r) => r.confirmed !== null);
  const [now, before] = [confirmed[0], confirmed[1]];
  if (!now) return { carry: [], carryOwn: [] };
  const keysNow = carryOf(now);
  const ownNow = carryOwnOf(now);
  const carry: BandPathView['carry'] = keysNow.flatMap((k) => {
    const text = wordOf(k);
    return text ? [{ key: k, text, lighter: false }] : [];
  });
  const carryOwn: BandPathView['carryOwn'] = ownNow.map((text) => ({ text, lighter: false }));
  if (before) {
    for (const k of carryOf(before)) {
      const text = wordOf(k);
      if (text && !keysNow.includes(k)) carry.push({ key: k, text, lighter: true });
    }
    const same = (a: string, b: string) => a.toLocaleLowerCase('en-IN') === b.toLocaleLowerCase('en-IN');
    for (const text of carryOwnOf(before)) if (!ownNow.some((o) => same(o, text))) carryOwn.push({ text, lighter: true });
  }
  return { carry, carryOwn };
}

/**
 * Everything Pillars and Your plan show for a band user. Two read trips (the open stage with the person's app access, then one turn of reads),
 * plus one write only when the circle's best rose. No limit, like GET /session. 404 without an open stage.
 */
bandPath.get('/path', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const today = personDay(c.req.query('day'), user.timezone);
  const p = await readPath(db, user, { today, orgIds: c.get('orgIds') });
  if (!p) return c.json(NO_BAND, 404);
  const stage = stageView(p.stage);
  const newest = p.rows.find((r) => r.confirmed !== null) ?? null;
  const practiceOn = p.routine ? holdsPractice(p.routine.general_json, p.band) : false;
  const name = wordOf(`p.${p.band}.name`);
  const how = wordOf(`p.${p.band}.how`);
  const carried = carryLines(p.rows);
  const view: BandPathView = {
    stage: { ...stage, markerName: markerNameOf(p.band, stage.marker), seeKey: p.stage.see_key, startedDay: p.startedDay },
    circle: p.circle,
    most: {
      band: newest ? lineOf(mostOf(newest, p.band)[0]) : null,
      self: newest && p.band !== 'self' ? lineOf(mostOf(newest, 'self')[0]) : null,
    },
    next: { band: pathTask(p.next.band), self: p.band === 'self' ? null : pathTask(p.next.self) },
    built: p.built,
    moving: { line: movingLine(p.band, p.checks, p.stage.id), lower: lowerReading(p.checks, p.stage.id) },
    offer: p.offer,
    offerLine: p.offer ? moveOfferLine(p.offer) : null,
    leftLine: p.offer ? moveLeftLine(p.offer, p.band) : null,
    due: p.due,
    practice: practiceOn && name && how ? { label: practiceLabel(p.band), name, how } : null,
    ...carried,
    carrySafety: carried.carry.some((l) => BAND_WORD_BY_KEY[l.key]?.safety === 'family') ? (await import('../pillarReference')).REFERENCE_FAMILY_SAFETY : null,
    history: p.rows.map((r, i) => {
      const check = p.checks[i]!;
      return { id: check.id, day: check.day, kind: check.kind, confirmed: check.confirmed, side: check.marker === null ? null : markerSide(check.marker), markerName: markerNameOf(check.confirmed, check.marker) };
    }),
    earlier: p.earlier,
  };
  return c.json(view);
});

/**
 * The 7RP card's See it pick for the open stage's band (plan-final 6): the stem and the band's three shadow lines, the pick kept so far, and
 * Family's safety line beside them (as the marker's). One round trip, no write. Limit `bandWords`.
 */
bandPath.get('/see', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const stage = await db.prepare(OPEN_STAGE).bind(user.id).first<PathStageRow>();
  const view = stage ? stageView(stage) : null;
  if (!stage || !view) return c.json(NO_BAND, 404);
  const band = view.relationship;
  const familySafety = band === 'parent_child' ? (await import('../pillarReference')).REFERENCE_FAMILY_SAFETY : null;
  const answer: BandSeeView = {
    band,
    stem: wordOf('c') ?? '',
    lines: seeKeys(band).flatMap((k) => lineOf(k) ?? []),
    picked: stage.see_key && seeKeys(band).includes(stage.see_key) ? stage.see_key : null,
    familySafety,
  };
  return c.json(answer);
});

/**
 * Keep the See it pick: one of the open stage's band's three lines, by key. A second pick replaces the first; See it's quarter keeps its best
 * count either way (the circle never goes down). Guarded on the stage still being open and still that band. Limit `prefs`.
 */
bandPath.post('/see', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ key?: unknown }>(c);
  const stage = await db.prepare(OPEN_STAGE).bind(user.id).first<PathStageRow>();
  const view = stage ? stageView(stage) : null;
  if (!stage || !view) return c.json(NO_BAND, 404);
  const key = typeof body.key === 'string' ? body.key : '';
  if (!seeKeys(view.relationship).includes(key) || !wordOf(key)) return c.json(PICK_ONE, 400);
  const wrote = await db
    .prepare('UPDATE band_stages SET see_key = ?, see_at = ? WHERE id = ? AND user_id = ? AND ended_at IS NULL AND relationship = ?')
    .bind(key, nowIso(), stage.id, user.id, view.relationship)
    .run();
  if (!wrote.meta.changes) return c.json(CHANGED, 409);
  return c.json({ seeKey: key });
});

/** The areas the moved-to band's onboard row keeps (as B's confirm): a full order of the person's own sticks; anything else follows the band. */
function moveAreas(stored: AreaInputs | null, to: RelationshipKey): AreaInputs {
  if (stored && stored.order.length === 5 && stored.source !== 'band') return { order: stored.order, struggle: stored.struggle };
  return { order: areasFromBand(to), struggle: stored?.struggle ?? {}, source: 'band' };
}

/**
 * Move on to the next band (plan-final 6): only the offer the path makes now (`moveOffer`: the band's light side on two checks in a row, 21
 * days or more apart; the circle encourages, never blocks). Three round trips (the stage, the path with the rows to write from, the batch).
 * One batch: (a) ends the open stage, guarded on the newest check being the offer's, so a newer check makes it 409; (b) opens the next band's
 * stage only after (a) ended this one at this request's own stamp; (c) to (e) each only while that new stage is open: an onboard row of the
 * session for the new band (as B's confirm writes one: its focus the band and Yourself, no placements, the areas as the person's own order or
 * the band's), the routine's morning practice swapped to the new band's label, and one inbox note naming the bands only. Never a password,
 * never staff-only. Limit `setup`.
 */
bandPath.post('/move', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ stageId?: unknown; checkId?: unknown }>(c);
  const today = personDay(c.req.query('day'), user.timezone);
  const p = await readPath(db, user, { today, orgIds: c.get('orgIds'), move: true });
  if (!p) return c.json(NO_BAND, 404);
  const offer = p.offer;
  if (!offer || offer.stageId !== body.stageId || offer.checkId !== body.checkId) return c.json(CHANGED, 409);
  const from = p.band;
  const to = offer.to;
  const now = nowIso();
  const newStage = newId();
  const assessmentId = newId();
  const rows = p.move;
  const stored = parseAreaInputs(rows?.areas?.areas_json ?? null);
  const areas = moveAreas(stored, to);
  const realDay = rows?.onboard?.real_day_json ?? JSON.stringify({ ...DEFAULT_REAL_DAY, wake: USUAL_DAY.wake, sleep: USUAL_DAY.sleep });
  // (c) to (e) run only while the new stage is open (it is this request's own id, so another request's batch never meets it).
  const open = 'EXISTS (SELECT 1 FROM band_stages WHERE id = ? AND user_id = ? AND ended_at IS NULL)';
  const g = [newStage, user.id];
  // The routine's morning carries the new band's practice by its label (never the practice's words), guarded on the words read.
  let routineStmt: D1PreparedStatement | null = null;
  if (p.routine) {
    let blocks: RoutineBlock[] = [];
    try {
      const v: unknown = JSON.parse(p.routine.general_json);
      blocks = Array.isArray(v) ? (v as RoutineBlock[]) : [];
    } catch {
      blocks = [];
    }
    const next = blocks.length ? JSON.stringify(withBandPractice(blocks, to)) : null;
    if (next && next !== p.routine.general_json && morningSteps(p.routine.general_json).length)
      routineStmt = db.prepare(`UPDATE routines SET general_json = ? WHERE id = ? AND user_id = ? AND general_json = ? AND ${open}`).bind(next, p.routine.id, user.id, p.routine.general_json, ...g);
  }
  const words = moveDoneLines(from, to);
  let out: D1Result[];
  try {
    out = await db.batch([
      // (a) The race guard: this stage still open and the offer's check still the person's newest of any state (as moveOffer read it).
      db.prepare(`UPDATE band_stages SET ended_at = ?, ended_how = 'moved' WHERE id = ? AND user_id = ? AND ended_at IS NULL AND (${NEWEST_CHECK_ID}) = ?`).bind(now, p.stage.id, user.id, user.id, offer.checkId),
      // (b) Only after (a) ended this very stage at this request's stamp, and while no other stage is open.
      db
        .prepare(
          `INSERT INTO band_stages (id, user_id, relationship, how, check_id, marker, circle_json, started_at)
           SELECT ?, ?, ?, 'moved', ?, NULL, NULL, ? WHERE EXISTS (SELECT 1 FROM band_stages WHERE id = ? AND user_id = ? AND ended_at = ? AND ended_how = 'moved')
             AND NOT EXISTS (SELECT 1 FROM band_stages WHERE user_id = ? AND ended_at IS NULL)`,
        )
        .bind(newStage, user.id, to, offer.checkId, now, p.stage.id, user.id, now, user.id),
      // (c) The session's row for the new band, as B's confirm writes one, so the routine, the contract, Daily's By context, Plan my week and the
      // plan keep reading the one row they always read. The set-aside list is the newest row's as read (the next band is never set aside).
      db
        .prepare(
          `INSERT INTO assessments (id, user_id, kind, fears_json, insecurities_json, scores_json, real_day_json, focus_json, away_json, areas_json, scale_json, examples_json, ideal_day_json, area_rank_json, sounds_json, created_at, band_check_id, band)
           SELECT ?, ?, 'onboard', ?, ?, '{}', ?, ?, ?, ?, NULL, NULL, NULL, ?, NULL, ?, ?, ? WHERE ${open}`,
        )
        .bind(
          assessmentId,
          user.id,
          rows?.onboard?.fears_json ?? '[]',
          rows?.newest?.insecurities_json ?? '[]',
          realDay,
          JSON.stringify(bandFocus(to)),
          JSON.stringify(p.away.filter((k) => k !== to)),
          JSON.stringify(areas),
          JSON.stringify(storedRanks(areaPriority(areas, {}))),
          now,
          offer.checkId,
          to,
          ...g,
        ),
      ...(routineStmt ? [routineStmt] : []),
      // (e) One note, the bands only (never a word of the table). note-link: /tower
      noteStmt(db, { id: `band-moved-${newStage}`, userId: user.id, kind: 'reminder', title: words.title, body: words.body, link: '/tower' }, 'once', { sql: open, bind: g }),
    ]);
  } catch {
    // The one-open-stage index refused a second open stage (another tab moved first): nothing was kept.
    return c.json(CHANGED, 409);
  }
  if (!out[0]?.meta.changes || !out[1]?.meta.changes) return c.json(CHANGED, 409);
  const stage: BandStageView = { id: newStage, relationship: to, how: 'moved', marker: null, checkId: offer.checkId, startedAt: now };
  const answer: BandMoveAnswer = { stage, from, to };
  return c.json(answer);
});

/**
 * "Stay here a while" (plan-final 6): the offer made on this check waits for a newer check. Guarded on the stage still being open. Limit `prefs`.
 */
bandPath.put('/stages/:id/stay', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ checkId?: unknown }>(c);
  const checkId = typeof body.checkId === 'string' && /^[\w-]{1,64}$/.test(body.checkId) ? body.checkId : null;
  if (!checkId) return c.json({ error: 'Send the check you are answering.' }, 400);
  const wrote = await db.prepare('UPDATE band_stages SET offer_check = ? WHERE id = ? AND user_id = ? AND ended_at IS NULL').bind(checkId, c.req.param('id'), user.id).run();
  if (!wrote.meta.changes) return c.json(CHANGED, 409);
  return c.json({ ok: true });
});

/**
 * Where the person sits inside a band they moved on to (the finder's check set the marker for the band it found; a move opens a band no check
 * has read yet): one pick of three lines, a step from the shadow side (0) to the light side (2). Only an open stage opened by moving on that no
 * band check has confirmed since it began; else 409. One round trip. Limit `prefs`.
 */
bandPath.put('/stages/:id/marker', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ step?: unknown }>(c);
  const step = stepOf(body.step);
  if (step === null) return c.json(PICK_ONE, 400);
  const row = await db
    .prepare(
      `UPDATE band_stages SET marker = ? WHERE id = ? AND user_id = ? AND ended_at IS NULL AND how = 'moved'
         AND NOT EXISTS (SELECT 1 FROM band_checks k WHERE k.user_id = ? AND k.confirmed_at IS NOT NULL AND k.confirmed_at > band_stages.started_at)
       RETURNING *`,
    )
    .bind(step, c.req.param('id'), user.id, user.id)
    .first<BandStageRow>();
  if (!row) return c.json(CHANGED, 409);
  return c.json(stageView(row));
});
