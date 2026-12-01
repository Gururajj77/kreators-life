import { Hono } from 'hono';
import type { Context } from 'hono';
import { DEFAULT_REAL_DAY, DEFAULT_ZONE, parseAway, type RelationshipKey } from '@kreators/shared';
import {
  answerFinding,
  areasFromBand,
  bandAnswersProblem,
  bandFocus,
  bandIndex,
  bandMarkerKeys,
  bandPickKeys,
  bandRevealKeys,
  bankFor,
  isBandKey,
  isCarryKey,
  isHeavy,
  parseBandAnswers,
  scoreAnswers,
  type BandCheckAnswer,
  type BandFlip,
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
import { areaPriority, checkRemindAt, parseAreaInputs, RECHECK_DAYS, storedRanks, type AreaInputs } from '@kreators/shared/lifePlan';
import { flipsBetween, withBandPractice } from '@kreators/shared/bandPath';
import type { SetPick } from '@kreators/shared/band';
import { USUAL_DAY } from '@kreators/shared/sessionSounds';
import type { AppEnv } from '../env';
import { dayInZone, newId, nowIso, objectBody, shiftDate } from '../db';
import { viaAssistant } from '../aiOpen';
import { halfwayDay } from '../lifeChecks';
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
 * The words one step needs, and only those (BAND-SPEC 4, the contracts' 3.11 and C's 4.3). `for=picks`: the next run's 93 keys (rule 2's
 * questions with their lines, the seven bands' plain lines and every line a person may carry); `for=reveal` (with `check`): the three parts
 * of the band found and of the one close behind, and the lines picked as most like them; `for=marker` (with `check`, once it is confirmed, or
 * `stage`, a stage that moved on and holds no marker yet): the stem and the three lines inside the band, with Family's safety line beside
 * them; `for=carry` (with `check`): the lines that check carried and the lines the check before carried, with the ones it did not carry again
 * ("Lighter now"); `for=compare` (with `check`): the set lines picked most like you on one of two checks of the same bank and least on the
 * other. Never the card's, the practice's or the Journal's words, and never a step's name. No write; one round trip. Limit `bandWords`.
 */
const STAGE_OPEN = 'SELECT * FROM band_stages WHERE id = ? AND user_id = ? AND ended_at IS NULL';
// The newest check before a given one (through band_checks_user), and the newest earlier one of the same bank.
const BEFORE = 'SELECT * FROM band_checks WHERE user_id = ? AND created_at < (SELECT created_at FROM band_checks WHERE id = ? AND user_id = ?) AND carry_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1';
const SAME_BANK_BEFORE =
  'SELECT * FROM band_checks WHERE user_id = ?1 AND bank = (SELECT bank FROM band_checks WHERE id = ?2 AND user_id = ?1) AND created_at < (SELECT created_at FROM band_checks WHERE id = ?2 AND user_id = ?1) ORDER BY created_at DESC, rowid DESC LIMIT 1';
const NEWEST = 'SELECT * FROM band_checks WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1';
const KINDS = new Set(['picks', 'reveal', 'marker', 'carry', 'compare']);
/** Family's safety line (the 7RP card's own, read only when asked) when any of these items is about limits (`safety: 'family'`), else null. */
const familyMarked = async (items: Record<string, { safety?: 'family' }>): Promise<string | null> =>
  Object.values(items).some((i) => i.safety === 'family') ? (await import('../pillarReference')).REFERENCE_FAMILY_SAFETY : null;
const setsOf = (row: BandCheckRow): SetPick[] => {
  try {
    const p = JSON.parse(row.picks_json) as { sets?: unknown };
    return Array.isArray(p.sets) ? (p.sets as SetPick[]) : [];
  } catch {
    return [];
  }
};
band.get('/words', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const kind = c.req.query('for') ?? '';
  const checkId = c.req.query('check') ?? '';
  const stageId = c.req.query('stage') ?? '';
  const byStage = kind === 'marker' && !checkId && Boolean(stageId);
  const needsCheck = (kind === 'reveal' || kind === 'marker' || kind === 'carry' || kind === 'compare') && !byStage;
  const [gate, count, row, stageRow, newest, before, sameBank] = await Promise.all([
    bandGate(db, user),
    kind === 'picks' ? db.prepare(COUNT).bind(user.id).first<{ n: number }>() : null,
    needsCheck && checkId ? db.prepare(CHECK).bind(checkId, user.id).first<BandCheckRow>() : null,
    byStage ? db.prepare(STAGE_OPEN).bind(stageId, user.id).first<BandStageRow>() : null,
    byStage ? db.prepare(NEWEST).bind(user.id).first<BandCheckRow>() : null,
    kind === 'carry' && checkId ? db.prepare(BEFORE).bind(user.id, checkId, user.id).first<BandCheckRow>() : null,
    kind === 'compare' && checkId ? db.prepare(SAME_BANK_BEFORE).bind(user.id, checkId).first<BandCheckRow>() : null,
  ]);
  // The gate and the email first, then the kind, then (a new run only) the pilot's yes.
  const no = refused(c, gate, false);
  if (no) return no;
  if (!KINDS.has(kind)) return c.json({ error: 'Say which words: picks, reveal, marker, carry or compare.' }, 400);
  if (kind === 'picks') {
    const pilotNo = refused(c, gate, true);
    if (pilotNo) return pilotNo;
    const bank = bankFor(Number(count?.n) || 0);
    const items = bandWordsFor(bandPickKeys(bank));
    // Family's safety line beside a carried line about limits (round 12 C: `in.parent_child.2` carries `safety: 'family'`); the screen draws it
    // only while such a line shows.
    const answer: BandWordsAnswer = { for: 'picks', bank, checkId: null, items, familySafety: await familyMarked(items) };
    return c.json(answer);
  }
  const familyLine = async (b: RelationshipKey) => (b === 'parent_child' ? (await import('../pillarReference')).REFERENCE_FAMILY_SAFETY : null);
  if (byStage) {
    // A stage that moved on (C's 6.3): its marker is picked from the newest check's bank, once, before any check confirms it.
    if (!stageRow || stageRow.how !== 'moved' || stageRow.marker !== null) return c.json(NOT_FOUND, 404);
    const b = bandOf(stageRow.relationship);
    if (!b) return c.json(NOT_FOUND, 404);
    const bank = newest?.bank === 'b' ? 'b' : 'a';
    const answer: BandWordsAnswer = { for: 'marker', bank, checkId: null, stageId: stageRow.id, items: bandWordsFor(bandMarkerKeys(bank, b)), familySafety: await familyLine(b) };
    return c.json(answer);
  }
  if (!row) return c.json(NOT_FOUND, 404);
  const check = bandCheckView(row);
  if (kind === 'reveal') {
    const keys = [...bandRevealKeys(check.finding), ...(check.alternative ? bandRevealKeys(check.alternative) : []), ...check.mostKeys];
    const answer: BandWordsAnswer = { for: 'reveal', bank: check.bank, checkId: check.id, items: bandWordsFor(keys), familySafety: null };
    return c.json(answer);
  }
  if (kind === 'carry') {
    const now = (check.carry ?? []).filter(isCarryKey);
    const then = before ? (bandCheckView(before).carry ?? []).filter(isCarryKey) : [];
    const lighter = then.filter((k) => !now.includes(k));
    const items = bandWordsFor([...now, ...lighter]);
    const answer: BandWordsAnswer = { for: 'carry', bank: check.bank, checkId: check.id, items, familySafety: await familyMarked(items), lighter };
    return c.json(answer);
  }
  if (kind === 'compare') {
    // The check two before is the newest earlier one of the same bank (the banks take turns).
    const band = check.confirmed ?? check.finding;
    const flips: BandFlip[] = sameBank && sameBank.bank === check.bank ? flipsBetween({ bank: check.bank, sets: setsOf(row) }, { bank: check.bank, sets: setsOf(sameBank), at: sameBank.created_at }, band) : [];
    const answer: BandWordsAnswer = { for: 'compare', bank: check.bank, checkId: check.id, items: bandWordsFor(flips.map((f) => f.key)), familySafety: null, flips };
    return c.json(answer);
  }
  if (!check.confirmed) return c.json(CHANGED, 409);
  // Family's safety line sits beside its marker lines, as on Family's 7RP card; read from the card's own file, loaded only when asked for.
  const answer: BandWordsAnswer = { for: 'marker', bank: check.bank, checkId: check.id, items: bandWordsFor(bandMarkerKeys(check.bank, check.confirmed)), familySafety: await familyLine(check.confirmed) };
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
 * A run of the band finder: the answers in, the finding out, worked out here and never on the device. Rule 2 only (round 12 C, 2026-12-01):
 * the sets, the words, the pairs, the situation, the scale, the two direct questions, the feeling when it is needed, and what the person
 * carries (`scoreAnswers`, `answerFinding`); a rule-1 body (an older app) is refused in words. `ref` is the device's name for the run, so
 * answers sent twice keep one row (`band_checks_ref`); the bank must be the one this run reads (the other bank each time), and the insert is
 * guarded on the count it read, so two runs at once make one. A monthly run needs an open stage; what it may carry again is what the newest
 * confirmed check carried. Kept: the picks and answers by key, the person's own lines (their words), each band's score, the ranking, the
 * finding, and the finding from the picks alone (Admin's pilot table). Two round trips, three on a lost race. Limit `setup`.
 */
const LAST_CARRY = 'SELECT carry_json FROM band_checks WHERE user_id = ? AND confirmed IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1';
band.post('/checks', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<Record<string, unknown>>(c);
  const ref = typeof body.ref === 'string' && /^[\w-]{8,64}$/.test(body.ref) ? body.ref : null;
  const byRef = (r: string) => db.prepare('SELECT * FROM band_checks WHERE user_id = ? AND ref = ?').bind(user.id, r).first<BandCheckRow>();
  const [gate, count, dup, last] = await Promise.all([bandGate(db, user), db.prepare(COUNT).bind(user.id).first<{ n: number }>(), ref ? byRef(ref) : null, db.prepare(LAST_CARRY).bind(user.id).first<{ carry_json: string | null }>()]);
  const no = refused(c, gate, true);
  if (no) return no;
  if (!ref) return c.json({ error: 'Send the run’s name.' }, 400);
  if (dup) return c.json({ check: bandCheckView(dup), duplicate: true } satisfies BandCheckAnswer, 200);
  if (body.kind !== 'onboard' && body.kind !== 'monthly') return c.json({ error: 'Say which check this is.' }, 400);
  // An app from before rule 2 sends the picks alone: it is asked to update, never scored by the older rule.
  if (body.pairs === undefined && body.scale === undefined && body.days === undefined && body.stuck === undefined) return c.json({ error: 'Update the app to take the band finder.' }, 400);
  if (body.kind === 'monthly' && !gate.brief.stage) return c.json({ error: 'Take the band finder first.' }, 400);
  let lastCarry: string[] = [];
  try {
    const v = JSON.parse(last?.carry_json ?? '[]') as unknown;
    lastCarry = Array.isArray(v) ? v.filter(isCarryKey) : [];
  } catch {
    lastCarry = [];
  }
  const problem = bandAnswersProblem(body, { lastCarry });
  if (problem) return c.json({ error: problem }, 400);
  const answers = parseBandAnswers(body, { lastCarry });
  if (!answers) return c.json({ error: 'Send your picks.' }, 400);
  const n = Number(count?.n) || 0;
  const bank: BankKey = bankFor(n);
  if (body.bank !== bank) return c.json({ ...CHANGED, bank }, 409);
  const score = scoreAnswers(answers);
  const found = answerFinding(score, answers.feeling);
  const alone = answerFinding(scoreAnswers(answers, { direct: false }), answers.feeling, { reconcile: false });
  const heavy = answers.feeling === null ? null : isHeavy(answers.feeling) ? 1 : 0;
  const kind = body.kind === 'monthly' ? 'monthly' : 'onboard';
  const row: BandCheckRow = {
    id: newId(),
    user_id: user.id,
    ref,
    kind,
    bank,
    words_hash: await bankHash(bank),
    picks_json: JSON.stringify({ sets: answers.sets, words: answers.words, situation: answers.situation }),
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
    rule: 2,
    answers_json: JSON.stringify({
      pairs: answers.pairs,
      scale: answers.scale,
      days: answers.days,
      stuck: answers.stuck,
      own: found.own,
      agreeWith: found.agreeWith,
      fromOwn: found.fromOwn,
      ownNamed: found.ownNamed,
      picksOnly: alone.finding,
    }),
    carry_json: JSON.stringify(answers.carry),
    carry_own_json: JSON.stringify(answers.own),
  };
  // Guarded on the count read, so the bank can never be served twice in a row; OR IGNORE turns the same ref sent at once into 0 changes.
  const wrote = await db
    .prepare(
      `INSERT OR IGNORE INTO band_checks (id, user_id, ref, kind, bank, words_hash, picks_json, scores_json, ranking_json, margin, clear, heavy, finding, alternative, created_at, rule, answers_json, carry_json, carry_own_json)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2, ?, ?, ? WHERE (SELECT COUNT(*) FROM band_checks WHERE user_id = ?) = ?`,
    )
    .bind(row.id, row.user_id, row.ref, row.kind, row.bank, row.words_hash, row.picks_json, row.scores_json, row.ranking_json, row.margin, row.clear, row.heavy, row.finding, row.alternative, row.created_at, row.answers_json, row.carry_json, row.carry_own_json, user.id, n)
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
  focus_json: string;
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
 * Say yes to a band (B's 4.6, with C's 4.3): the finding, the one close behind, or one the person picks. A confirm is final for its check
 * (the lead's call): to change the band the person takes the finder again. One batch, the check's claim first and every statement after it
 * guarded on that claim (this request's own stamp, and no band row of another request for the check).
 * - An onboard check, or a monthly check whose band differs from the open stage's: the stage opens (or the open one is kept when it is the
 *   same band; one replaced ends, so its circle starts again), and an onboard row of the session is written, marked as the band finder's,
 *   holding the band and Yourself as its focus, no placements, the fears, what weighs and the last day carried forward, the set-aside list
 *   less the band, and the five areas (5.1). A monthly switch also moves the routine's practice to the new band's (`withBandPractice`).
 * - A monthly check of the same band: the stage is kept, and a monthly row is written (the onboard row's focus, the areas carried, the
 *   set-aside list less the band), so the due day, the reminder and the plan read it as any check.
 * - Every confirm, onboard too, moves the latest contract's monthly review to the check's own day plus thirty in the person's zone (guarded on
 *   the date read; none without a contract) and wakes the monthly reminder at the halfway day's nine (lifeChecks.ts' halfway note).
 * A monthly finding above the stage's band is never one tap (`yes` or Closer to answer 400): moving up is the moving-on offer's (the lead's
 * call); Let me pick stays the person's own say. Never the move-up notes of POST /session/assessment. Two round trips. Limit `setup`.
 */
band.put('/checks/:id/confirm', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  const body = await objectBody<{ how?: unknown; band?: unknown }>(c);
  const [gate, row, newer, stageRow, assessed, onboard, newest, withAreas, deal, routine] = await Promise.all([
    bandGate(db, user),
    db.prepare(CHECK).bind(id, user.id).first<BandCheckRow>(),
    db.prepare(NEWER).bind(user.id, id, user.id).first<{ yes: number }>(),
    db.prepare(STAGE_OF_CHECK).bind(id, user.id).first<BandStageRow>(),
    db.prepare('SELECT id FROM assessments WHERE user_id = ? AND band_check_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id, id).first<{ id: string }>(),
    db.prepare("SELECT fears_json, real_day_json, focus_json FROM assessments WHERE user_id = ? AND kind = 'onboard' ORDER BY created_at DESC, rowid DESC LIMIT 1").bind(user.id).first<OnboardRow>(),
    db.prepare('SELECT insecurities_json, away_json FROM assessments WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<NewestRow>(),
    db.prepare('SELECT areas_json FROM assessments WHERE user_id = ? AND areas_json IS NOT NULL ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<AreasRow>(),
    db.prepare('SELECT id, next_monthly FROM contracts WHERE user_id = ? ORDER BY signed_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ id: string; next_monthly: string }>(),
    db.prepare('SELECT id, general_json FROM routines WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').bind(user.id).first<{ id: string; general_json: string }>(),
  ]);
  const no = refused(c, gate, false);
  if (no) return no;
  if (!row) return c.json(NOT_FOUND, 404);
  const check = bandCheckView(row);
  const open = gate.brief.stage;
  const monthly = check.kind === 'monthly';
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
  // A monthly check never moves a band up in one tap: only the moving-on offer does (C's 4.3; the lead's call).
  if (monthly && open && body.how !== 'picked' && chosen !== open.relationship && bandIndex(chosen) > bandIndex(open.relationship)) {
    return c.json({ error: `Stay with ${bandName(open.relationship)}, or pick it yourself.` }, 400);
  }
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
  if (monthly && !open) return c.json({ error: 'Take the band finder first.' }, 400);

  const now = nowIso();
  const keep = open !== null && open.relationship === chosen;
  // A monthly check of the same band keeps its stage and writes a monthly row; everything else is B's onboard path.
  const sameMonthly = monthly && keep;
  const stageId = keep && open ? open.id : newId();
  const stageHow: StageHow = how === 'picked' ? 'picked' : 'finder';
  const awayBefore = awayOf(newest?.away_json);
  const awayBack = awayBefore.includes(chosen) ? chosen : null;
  const areas = bandAreas(parseAreaInputs(withAreas?.areas_json ?? null), chosen);
  const realDay = onboard?.real_day_json ?? JSON.stringify({ ...DEFAULT_REAL_DAY, wake: USUAL_DAY.wake, sleep: USUAL_DAY.sleep });
  const focus = sameMonthly && onboard?.focus_json ? onboard.focus_json : JSON.stringify(bandFocus(chosen));
  const assessmentId = newId();
  // The check's own day in the person's zone, plus thirty: the contract's next monthly review and the monthly reminder (C's 4.3, 5.4).
  const zone = user.timezone || DEFAULT_ZONE;
  const nextMonthly = shiftDate(dayInZone(zone, new Date(row.created_at)), RECHECK_DAYS);
  // A switch of band at a monthly check moves the routine's practice to the new band's label, guarded on the morning read.
  let practiceMove: { id: string; from: string; to: string } | null = null;
  if (monthly && !keep && routine) {
    try {
      const general = JSON.parse(routine.general_json) as { key: string; steps: string[]; minutes?: number[] }[];
      const to = JSON.stringify(withBandPractice(general, chosen));
      if (to !== routine.general_json) practiceMove = { id: routine.id, from: routine.general_json, to };
    } catch {
      practiceMove = null;
    }
  }
  // Each statement after the claim runs only while the check holds this request's own stamp and no other request's band row exists for the
  // check. The stamp alone is not this request's: two taps resolved in the same millisecond read the same stamp (a Worker moves its clock only
  // on I/O), so the losing batch would find the winner's stamp, keep an open stage of the same band and write a second row. A confirm that
  // went through always wrote its one row in the same batch, so a row with another id means another request won.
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
           SELECT ?, ?, ?, ?, ?, '{}', ?, ?, ?, ?, NULL, NULL, NULL, ?, NULL, ?, ?, ? WHERE ${guard}`,
        )
        .bind(
          assessmentId,
          user.id,
          sameMonthly ? 'monthly' : 'onboard',
          onboard?.fears_json ?? '[]',
          newest?.insecurities_json ?? '[]',
          realDay,
          focus,
          JSON.stringify(awayBefore.filter((k) => k !== chosen)),
          JSON.stringify(areas),
          JSON.stringify(storedRanks(areaPriority(areas, {}))),
          now,
          row.id,
          chosen,
          ...g,
        ),
      ...(deal ? [db.prepare(`UPDATE contracts SET next_monthly = ? WHERE id = ? AND user_id = ? AND next_monthly = ? AND ${guard}`).bind(nextMonthly, deal.id, user.id, deal.next_monthly, ...g)] : []),
      ...(practiceMove ? [db.prepare(`UPDATE routines SET general_json = ? WHERE id = ? AND user_id = ? AND general_json = ? AND ${guard}`).bind(practiceMove.to, practiceMove.id, user.id, practiceMove.from, ...g)] : []),
      // The monthly reminder wakes at the halfway day's nine, then the due day's (lifeChecks.ts; C's 5.4 and the lead's call 15).
      db.prepare(`UPDATE users SET check_remind_at = ? WHERE id = ? AND ${guard}`).bind(checkRemindAt(halfwayDay(nextMonthly), zone), user.id, ...g),
    ]);
  } catch {
    // The open stage changed between the read and the write (the one open stage per person refused a second): nothing was kept.
    return c.json(CHANGED, 409);
  }
  if (!out[0]?.meta.changes) {
    // Claimed by another tab, or a newer check came in: answer as if this had been read now.
    const [r, st, a] = await Promise.all([db.prepare(CHECK).bind(id, user.id).first<BandCheckRow>(), db.prepare(STAGE_OF_CHECK).bind(id, user.id).first<BandStageRow>(), db.prepare('SELECT id FROM assessments WHERE user_id = ? AND band_check_id = ? ORDER BY created_at DESC LIMIT 1').bind(user.id, id).first<{ id: string }>()]);
    return r?.confirmed ? already(r, st, a) : c.json(CHANGED, 409);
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
