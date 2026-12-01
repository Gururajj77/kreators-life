import { Hono } from 'hono';
import type { Context } from 'hono';
import { DEFAULT_REAL_DAY, parseAway, type RelationshipKey } from '@kreators/shared';
import {
  areasFromBand,
  bandFinding,
  bandFocus,
  bandMarkerKeys,
  bandPickKeys,
  bandPicksProblem,
  bandRevealKeys,
  bankFor,
  isBandKey,
  isHeavy,
  parseBandPicks,
  scoreBand,
  type BandCheckAnswer,
  type BandConfirmAnswer,
  type BandHow,
  type BandMarkerAnswer,
  type BandStageView,
  type BandView,
  type BandWordsAnswer,
  type BankKey,
  type MarkerStep,
  type StageHow,
} from '@kreators/shared/band';
import { areaPriority, parseAreaInputs, storedRanks, type AreaInputs } from '@kreators/shared/lifePlan';
import { USUAL_DAY } from '@kreators/shared/sessionSounds';
import type { AppEnv } from '../env';
import { newId, nowIso, objectBody } from '../db';
import { viaAssistant } from '../aiOpen';
import { bandCheckView, bandGate, bandName, bandOf, bandWordsFor, bankHash, stageView, type BandCheckRow, type BandStageRow } from '../band';

/**
 * The band finder, the person's side (2026-12-01, round 12; the founder: "one band for the whole person", his answer 5: a pilot first). Core:
 * no MODULE_FOR_PREFIX line (access.ts says why); the gate is the band's own (a super admin, someone on the pilot, or everyone once Admin's
 * switch is open), read on every route by `bandGate` (band.ts). Owner only in every statement; never AI chat (a call the dispatcher marks is
 * refused below); no-store like every signed-in answer (index.ts); its log area is private (logs.ts), and a line never holds a body.
 *
 * What it keeps is band keys only: the picks, each band's score, the ranking and the finding, never a word of the bank (bandWords.ts), which
 * reaches the screen only through GET /band/words, one step's keys at a time.
 */
export const band = new Hono<AppEnv>();
type Ctx = Context<AppEnv>;

band.use('*', async (c, next) => {
  if (viaAssistant(c)) return c.json({ error: 'AI chat cannot use the band finder.' }, 403);
  await next();
});

const NOT_OPEN = { error: 'The band finder is not open on your account yet.', reason: 'band' } as const;
const NEEDS_EMAIL = { error: 'Add an email to take the band finder.', reason: 'email' } as const;
const PILOT_FIRST = { error: 'Say yes to the pilot first.', reason: 'pilot' } as const;
const CHANGED = { error: 'changed' } as const;
const NOT_FOUND = { error: 'not found' } as const;

/**
 * The refusals every route but GET /band and PUT /band/pilot answers, in this order: the gate (nobody let in and no band yet), no email, and
 * for a new run only, a pilot person who has not said yes while the pilot is their only way in (not a super admin, the switch closed).
 */
function refused(c: Ctx, gate: Awaited<ReturnType<typeof bandGate>>, newRun: boolean): Response | null {
  const user = c.get('user');
  if (!gate.brief.may && !gate.brief.stage) return c.json(NOT_OPEN, 403);
  if (!user.email) return c.json(NEEDS_EMAIL, 403);
  if (newRun && gate.brief.pilot === 'ask' && user.role !== 'admin' && !gate.open) return c.json(PILOT_FIRST, 403);
  return null;
}

const COUNT = 'SELECT COUNT(*) AS n FROM band_checks WHERE user_id = ?';
const CHECK = 'SELECT * FROM band_checks WHERE id = ? AND user_id = ?';
// A newer check of the person's, through band_checks_user (user_id, created_at).
const NEWER = 'SELECT 1 AS yes FROM band_checks WHERE user_id = ? AND created_at > (SELECT created_at FROM band_checks WHERE id = ? AND user_id = ?) LIMIT 1';
// The stage a check opened or kept, by the check's own stage_id.
const STAGE_OF_CHECK = 'SELECT * FROM band_stages WHERE user_id = ?2 AND id = (SELECT stage_id FROM band_checks WHERE id = ?1 AND user_id = ?2)';

/**
 * Everything the band finder holds for the person, never a word: the gate, the open stage, the pilot state, the newest twelve checks and the
 * bank the next run reads (the other bank each time, `bankFor`). One turn. No limit, like GET /session.
 */
band.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const [gate, rows, count] = await Promise.all([
    bandGate(db, user),
    db.prepare('SELECT * FROM band_checks WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 12').bind(user.id).all<BandCheckRow>(),
    db.prepare(COUNT).bind(user.id).first<{ n: number }>(),
  ]);
  const view: BandView = { ...gate.brief, checks: rows.results.map(bandCheckView), nextBank: bankFor(Number(count?.n) || 0) };
  return c.json(view);
});

/**
 * The words one step needs, and only those (BAND-SPEC 4, the contract's 3.11): `for=picks` the next run's 45 pick lines, `for=reveal` (with
 * `check`) the three parts of the band found and of the one close behind and the lines picked as most like them, `for=marker` (with `check`,
 * once it is confirmed) the stem and the three lines inside the confirmed band, with Family's safety line beside them. Never the card's,
 * the practice's or the Journal's words, and never a step's name. No write; one round trip. Limit `bandWords`.
 */
band.get('/words', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const kind = c.req.query('for');
  const checkId = c.req.query('check') ?? '';
  const needsCheck = kind === 'reveal' || kind === 'marker';
  const [gate, count, row] = await Promise.all([
    bandGate(db, user),
    kind === 'picks' ? db.prepare(COUNT).bind(user.id).first<{ n: number }>() : null,
    needsCheck && checkId ? db.prepare(CHECK).bind(checkId, user.id).first<BandCheckRow>() : null,
  ]);
  // The gate and the email first, then the kind, then (a new run only) the pilot's yes.
  const no = refused(c, gate, false);
  if (no) return no;
  if (kind !== 'picks' && kind !== 'reveal' && kind !== 'marker') return c.json({ error: 'Say which words: picks, reveal or marker.' }, 400);
  if (kind === 'picks') {
    const pilotNo = refused(c, gate, true);
    if (pilotNo) return pilotNo;
    const bank = bankFor(Number(count?.n) || 0);
    const answer: BandWordsAnswer = { for: 'picks', bank, checkId: null, items: bandWordsFor(bandPickKeys(bank)), familySafety: null };
    return c.json(answer);
  }
  if (!row) return c.json(NOT_FOUND, 404);
  const check = bandCheckView(row);
  if (kind === 'reveal') {
    const keys = [...bandRevealKeys(check.finding), ...(check.alternative ? bandRevealKeys(check.alternative) : []), ...check.mostKeys];
    const answer: BandWordsAnswer = { for: 'reveal', bank: check.bank, checkId: check.id, items: bandWordsFor(keys), familySafety: null };
    return c.json(answer);
  }
  if (!check.confirmed) return c.json(CHANGED, 409);
  // Family's safety line sits beside its marker lines, as on Family's 7RP card; read from the card's own file, loaded only when asked for.
  const familySafety = check.confirmed === 'parent_child' ? (await import('../pillarReference')).REFERENCE_FAMILY_SAFETY : null;
  const answer: BandWordsAnswer = { for: 'marker', bank: check.bank, checkId: check.id, items: bandWordsFor(bandMarkerKeys(check.bank, check.confirmed)), familySafety };
  return c.json(answer);
});

/**
 * The person's yes to the pilot, or leaving it (2026-12-01, the founder's answer 5 and the contract's review: nothing of a person reaches the
 * team before their yes). Yes stamps `agreed_at` once; leaving removes the row, so the team sees nothing of theirs from then, while their
 * checks and stage stay theirs. Not audited (the person's own choice) and no inbox note. Limit `prefs`.
 */
band.put('/pilot', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ agree?: unknown }>(c);
  if (typeof body.agree !== 'boolean') return c.json({ error: 'Say yes or no to the pilot.' }, 400);
  const now = nowIso();
  const wrote = body.agree
    ? await db.prepare('UPDATE band_pilot SET agreed_at = ?, updated_at = ? WHERE user_id = ? AND agreed_at IS NULL').bind(now, now, user.id).run()
    : await db.prepare('DELETE FROM band_pilot WHERE user_id = ?').bind(user.id).run();
  const gate = await bandGate(db, user);
  // A yes sent twice finds the row already agreed: the same answer. No row at all, either way: not on the pilot.
  if (!wrote.meta.changes && (body.agree === false || gate.brief.pilot === null)) return c.json({ error: 'You are not on the pilot.' }, 404);
  return c.json(gate.brief);
});

/**
 * A run of the band finder: the picks in, the finding out, worked out here and never on the device (`scoreBand`, `bandFinding`). `ref` is the
 * device's name for the run, so picks sent twice keep one row (`band_checks_ref`); the bank must be the one this run reads (the other bank each
 * time), and the insert is guarded on the count it read, so two runs at once make one. Only an onboard run for now: the monthly band check is
 * workflow C's (the lead's call). Two round trips, three on a lost race. Limit `setup`.
 */
band.post('/checks', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const ref = typeof body.ref === 'string' && /^[\w-]{8,64}$/.test(body.ref) ? body.ref : null;
  const byRef = (r: string) => db.prepare('SELECT * FROM band_checks WHERE user_id = ? AND ref = ?').bind(user.id, r).first<BandCheckRow>();
  const [gate, count, dup] = await Promise.all([bandGate(db, user), db.prepare(COUNT).bind(user.id).first<{ n: number }>(), ref ? byRef(ref) : null]);
  const no = refused(c, gate, true);
  if (no) return no;
  if (!ref) return c.json({ error: 'Send the run’s name.' }, 400);
  if (dup) return c.json({ check: bandCheckView(dup), duplicate: true } satisfies BandCheckAnswer, 200);
  if (body.kind !== 'onboard') return c.json({ error: 'The monthly band check is not built yet.' }, 400);
  const problem = bandPicksProblem(body);
  if (problem) return c.json({ error: problem }, 400);
  const picks = parseBandPicks(body);
  if (!picks) return c.json({ error: 'Send your picks.' }, 400);
  const n = Number(count?.n) || 0;
  const bank: BankKey = bankFor(n);
  if (body.bank !== bank) return c.json({ ...CHANGED, bank }, 409);
  const score = scoreBand(picks);
  const found = bandFinding(score, picks.feeling);
  const heavy = picks.feeling === null ? null : isHeavy(picks.feeling) ? 1 : 0;
  const row: BandCheckRow = {
    id: newId(),
    user_id: user.id,
    ref,
    kind: 'onboard',
    bank,
    words_hash: await bankHash(bank),
    picks_json: JSON.stringify({ sets: picks.sets, words: picks.words, situation: picks.situation }),
    scores_json: JSON.stringify(score.scores),
    ranking_json: JSON.stringify(score.ranking),
    margin: score.margin,
    clear: score.clear ? 1 : 0,
    heavy,
    finding: found.finding,
    alternative: found.alternative,
    confirmed: null,
    how: null,
    marker: null,
    stage_id: null,
    created_at: nowIso(),
    confirmed_at: null,
    marked_at: null,
  };
  // Guarded on the count read, so the bank can never be served twice in a row; OR IGNORE turns the same ref sent at once into 0 changes.
  const wrote = await db
    .prepare(
      `INSERT OR IGNORE INTO band_checks (id, user_id, ref, kind, bank, words_hash, picks_json, scores_json, ranking_json, margin, clear, heavy, finding, alternative, created_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM band_checks WHERE user_id = ?) = ?`,
    )
    .bind(row.id, row.user_id, row.ref, row.kind, row.bank, row.words_hash, row.picks_json, row.scores_json, row.ranking_json, row.margin, row.clear, row.heavy, row.finding, row.alternative, row.created_at, user.id, n)
    .run();
  if (!wrote.meta.changes) {
    const first = await byRef(ref);
    if (first) return c.json({ check: bandCheckView(first), duplicate: true } satisfies BandCheckAnswer, 200);
    const now = await db.prepare(COUNT).bind(user.id).first<{ n: number }>();
    return c.json({ ...CHANGED, bank: bankFor(Number(now?.n) || 0) }, 409);
  }
  return c.json({ check: bandCheckView(row) } satisfies BandCheckAnswer, 201);
});

interface AreasRow {
  areas_json: string | null;
}
interface OnboardRow {
  fears_json: string;
  real_day_json: string;
}
interface NewestRow {
  insecurities_json: string;
  away_json: string | null;
}
const awayOf = (raw: string | null | undefined): RelationshipKey[] => {
  try {
    return parseAway(JSON.parse(raw ?? '[]'));
  } catch {
    return [];
  }
};

/**
 * The areas a new band row keeps (the contract's 5.1): a full order of the person's own (no `source`) sticks across a new band; anything else
 * is the order suggested from the band (`source: 'band'`), carrying the newest ratings of how hard each area is.
 */
function bandAreas(stored: AreaInputs | null, b: RelationshipKey): AreaInputs {
  const own = stored && stored.order.length === 5 && stored.source !== 'band';
  if (own) return { order: stored.order, struggle: stored.struggle };
  return { order: areasFromBand(b), struggle: stored?.struggle ?? {}, source: 'band' };
}

/**
 * Say yes to a band (the contract's 4.6): the finding, the one close behind, or one the person picks. A confirm is final for its check (the
 * lead's call): to change the band the person takes the finder again. One batch, the check's claim first and every statement after it
 * guarded on that claim (this request's own stamp, and no band row of another request for the check): the stage opens (or the open one is kept when it is the same band), and a new onboard row
 * of the strategy session is written, marked as the band finder's, holding the band and Yourself as its focus, no placements, the fears, what
 * weighs and the last day carried forward, the set-aside list less the band, and the five areas (5.1). No monthly reminder until workflow C.
 * Two round trips. Limit `setup`.
 */
band.put('/checks/:id/confirm', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await objectBody<{ how?: unknown; band?: unknown }>(c);
  const [gate, row, newer, stageRow, assessed, onboard, newest, withAreas] = await Promise.all([
    bandGate(db, user),
    db.prepare(CHECK).bind(id, user.id).first<BandCheckRow>(),
    db.prepare(NEWER).bind(user.id, id, user.id).first<{ yes: number }>(),
    db.prepare(STAGE_OF_CHECK).bind(id, user.id).first<BandStageRow>(),
    db.prepare('SELECT id FROM assessments WHERE user_id = ? AND band_check_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id, id).first<{ id: string }>(),
    db.prepare("SELECT fears_json, real_day_json FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC, rowid DESC LIMIT 1").bind(user.id).first<OnboardRow>(),
    db.prepare('SELECT insecurities_json, away_json FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<NewestRow>(),
    db.prepare('SELECT areas_json FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<AreasRow>(),
  ]);
  const no = refused(c, gate, false);
  if (no) return no;
  if (!row) return c.json(NOT_FOUND, 404);
  const check = bandCheckView(row);
  // What the person said yes to, and how: a pick of the finding or of the one close behind is kept as that (the lead's call).
  let how: BandHow;
  let chosen: RelationshipKey;
  if (body.how === 'yes') {
    how = 'yes';
    chosen = check.finding;
  } else if (body.how === 'alternative') {
    if (!check.alternative) return c.json({ error: 'There was no band close behind on this check.' }, 400);
    how = 'alternative';
    chosen = check.alternative;
  } else if (body.how === 'picked') {
    if (!isBandKey(body.band)) return c.json({ error: 'Pick one of the seven bands.' }, 400);
    chosen = body.band;
    how = chosen === check.finding ? 'yes' : chosen === check.alternative ? 'alternative' : 'picked';
  } else return c.json({ error: 'Say yes, pick the one close behind, or pick a band.' }, 400);
  // Already confirmed: the same answer again, or a refusal in words. A newer check means this one went out of date.
  const answerOf = (r: BandCheckRow, s: BandStageRow | null, a: { id: string } | null) =>
    s && a ? c.json({ check: bandCheckView(r), stage: stageView(s), assessmentId: a.id, awayBack: null } satisfies BandConfirmAnswer) : c.json(CHANGED, 409);
  const already = (r: BandCheckRow, s: BandStageRow | null, a: { id: string } | null) => {
    if (r.confirmed === chosen && r.how === how) return answerOf(r, s, a);
    const was = bandOf(r.confirmed);
    return c.json({ error: `You said yes to ${was ? bandName(was) : 'a band'} on this check. Take the band finder again to change it.` }, 409);
  };
  if (row.confirmed) return already(row, stageRow, assessed);
  if (newer) return c.json(CHANGED, 409);

  const now = nowIso();
  const open = gate.brief.stage;
  const keep = open !== null && open.relationship === chosen;
  const stageId = keep && open ? open.id : newId();
  const stageHow: StageHow = how === 'picked' ? 'picked' : 'finder';
  const awayBefore = awayOf(newest?.away_json);
  const awayBack = awayBefore.includes(chosen) ? chosen : null;
  const areas = bandAreas(parseAreaInputs(withAreas?.areas_json ?? null), chosen);
  const realDay = onboard?.real_day_json ?? JSON.stringify({ ...DEFAULT_REAL_DAY, wake: USUAL_DAY.wake, sleep: USUAL_DAY.sleep });
  const assessmentId = newId();
  // Each statement after the claim runs only while the check holds this request's own stamp and no other request's band row exists for the
  // check. The stamp alone is not this request's: two taps resolved in the same millisecond read the same stamp (a Worker moves its clock only
  // on I/O), so the losing batch would find the winner's stamp, keep an open stage of the same band and write a second onboard row. A
  // confirm that went through always wrote its one row in the same batch, so a row with another id means another request won.
  const guard = 'EXISTS (SELECT 1 FROM band_checks WHERE id = ? AND user_id = ? AND confirmed_at = ?) AND NOT EXISTS (SELECT 1 FROM assessments WHERE user_id = ? AND band_check_id = ? AND id != ?)';
  const g = [row.id, user.id, now, user.id, row.id, assessmentId];
  let out: D1Result[];
  try {
    out = await db.batch([
      db
        .prepare('UPDATE band_checks SET confirmed = ?, how = ?, confirmed_at = ?, stage_id = ? WHERE id = ? AND user_id = ? AND confirmed IS NULL AND NOT EXISTS (SELECT 1 FROM band_checks n WHERE n.user_id = ? AND n.created_at > ?)')
        .bind(chosen, how, now, stageId, row.id, user.id, user.id, row.created_at),
      ...(open && !keep ? [db.prepare(`UPDATE band_stages SET ended_at = ?, ended_how = 'replaced' WHERE id = ? AND user_id = ? AND ended_at IS NULL AND ${guard}`).bind(now, open.id, user.id, ...g)] : []),
      ...(keep
        ? []
        : [db.prepare(`INSERT INTO band_stages (id, user_id, relationship, how, check_id, marker, circle_json, started_at) SELECT ?, ?, ?, ?, ?, NULL, NULL, ? WHERE ${guard}`).bind(stageId, user.id, chosen, stageHow, row.id, now, ...g)]),
      db
        .prepare(
          `INSERT INTO assessments (id, user_id, kind, fears_json, insecurities_json, scores_json, real_day_json, focus_json, away_json, areas_json, scale_json, examples_json, ideal_day_json, area_rank_json, sounds_json, created_at, band_check_id, band)
           SELECT ?, ?, 'onboard', ?, ?, '{}', ?, ?, ?, ?, NULL, NULL, NULL, ?, NULL, ?, ?, ? WHERE ${guard}`,
        )
        .bind(
          assessmentId,
          user.id,
          onboard?.fears_json ?? '[]',
          newest?.insecurities_json ?? '[]',
          realDay,
          JSON.stringify(bandFocus(chosen)),
          JSON.stringify(awayBefore.filter((k) => k !== chosen)),
          JSON.stringify(areas),
          JSON.stringify(storedRanks(areaPriority(areas, {}))),
          now,
          row.id,
          chosen,
          ...g,
        ),
      // No monthly note for a band user until workflow C builds the monthly band check (the lead's call).
      db.prepare(`UPDATE users SET check_remind_at = NULL WHERE id = ? AND ${guard}`).bind(user.id, ...g),
    ]);
  } catch {
    // The open stage changed between the read and the write (the one open stage per person refused a second): nothing was kept.
    return c.json(CHANGED, 409);
  }
  if (!out[0]?.meta.changes) {
    // Claimed by another tab, or a newer check came in: answer as if this had been read now.
    const [r, s, a] = await Promise.all([db.prepare(CHECK).bind(id, user.id).first<BandCheckRow>(), db.prepare(STAGE_OF_CHECK).bind(id, user.id).first<BandStageRow>(), db.prepare('SELECT id FROM assessments WHERE user_id = ? AND band_check_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id, id).first<{ id: string }>()]);
    return r?.confirmed ? already(r, s, a) : c.json(CHANGED, 409);
  }
  const stage: BandStageView = keep && open ? open : { id: stageId, relationship: chosen, how: stageHow, marker: null, checkId: row.id, startedAt: now };
  const answer: BandConfirmAnswer = { check: bandCheckView({ ...row, confirmed: chosen, how, confirmed_at: now, stage_id: stageId }), stage, assessmentId, awayBack };
  return c.json(answer);
});

/**
 * Where the person sits inside the band they said yes to (the contract's 4.7): one pick of three lines, a step from the shadow side (0) to the
 * light side (2). Only on the person's newest check once it is confirmed; a second pick (Change my last answer) is allowed while it is still
 * the newest. The check and its stage move together, the stage only while it is open and the check holds this pick. Limit `prefs`.
 */
band.put('/checks/:id/marker', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await objectBody<{ step?: unknown }>(c);
  const [gate, row, newer, stageRow] = await Promise.all([
    bandGate(db, user),
    db.prepare(CHECK).bind(id, user.id).first<BandCheckRow>(),
    db.prepare(NEWER).bind(user.id, id, user.id).first<{ yes: number }>(),
    db.prepare(STAGE_OF_CHECK).bind(id, user.id).first<BandStageRow>(),
  ]);
  const no = refused(c, gate, false);
  if (no) return no;
  const step = body.step === 0 || body.step === 1 || body.step === 2 ? (body.step as MarkerStep) : null;
  if (step === null) return c.json({ error: 'Pick one of the three lines.' }, 400);
  if (!row) return c.json(NOT_FOUND, 404);
  if (!row.confirmed || newer || !stageRow) return c.json(CHANGED, 409);
  const now = nowIso();
  const out = await db.batch([
    db
      .prepare('UPDATE band_checks SET marker = ?, marked_at = ? WHERE id = ? AND user_id = ? AND confirmed IS NOT NULL AND NOT EXISTS (SELECT 1 FROM band_checks n WHERE n.user_id = ? AND n.created_at > ?)')
      .bind(step, now, row.id, user.id, user.id, row.created_at),
    db
      .prepare('UPDATE band_stages SET marker = ? WHERE id = ? AND user_id = ? AND ended_at IS NULL AND EXISTS (SELECT 1 FROM band_checks WHERE id = ? AND user_id = ? AND marker = ? AND marked_at = ?)')
      .bind(step, stageRow.id, user.id, row.id, user.id, step, now),
  ]);
  if (!out[0]?.meta.changes) return c.json(CHANGED, 409);
  const stageOpen = stageRow.ended_at === null && (out[1]?.meta.changes ?? 0) > 0;
  const answer: BandMarkerAnswer = { check: bandCheckView({ ...row, marker: step, marked_at: now }), stage: stageView(stageOpen ? { ...stageRow, marker: step } : stageRow) };
  return c.json(answer);
});
