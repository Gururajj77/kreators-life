import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COURAGE, deriveLadder, LIFE_AREA_ORDER, MAP_LEVELS, placementFlags, RELATIONSHIPS, type Placement, type RelationshipKey } from './index';
import { areaInputsProblem, areaPriority, movementBetween, moveUpNotes, parseAreaInputs, placementsFromScale, problemRelationships, scaleFromPlacements, storedRanks } from './lifePlan';
import { areasSaid } from './lifePlanCards';
import { areaFilledLine, areasFilled } from './lifePlanMap';
import { lifePlanForAi, lifePlanForCoach } from './lifePlanWords';
import {
  defaultFoundationAnswer,
  firstToBuild,
  linesToAsk,
  nextLineToAsk,
  oneAreaTapped,
  parseSounds,
  placementsFromSounds,
  readBack,
  readBackWords,
  soundsPlaceNothing,
  SOUND_LINE_BY_KEY,
  SOUND_LINE_KEYS,
  SOUND_LINE_LEVELS,
  soundsHint,
  soundsProblem,
  soundsSaid,
  SOUNDS_CARE_LINE,
  WEIGHING_KEYS,
  WEIGHING_MAX,
  WEIGHING_POINTS,
  weighingWeights,
  type SoundMark,
  type Sounds,
} from './sessionSounds';
// The words live in the Worker only (the founder's table says "Do not Share elsewhere"); the test reads them from there.
import { HOLDS_UP, RELATIONSHIP_ABOUT, SOUND_LINE_TEXT, WEIGHING_LABELS } from '../../../apps/api/src/sessionWords';

// The short strategy session (2026-11-30): what weighs, a few lines marked Often, Sometimes or Not really, and from them the placements every
// reader of the map already reads. These are its rules, with the lead's calls of 2026-11-30 (the founder may change them).

const KEYS = RELATIONSHIPS.map((r) => r.key);
const P = (relationship: RelationshipKey, floor: number, core: number, evidence = ''): Placement => ({ relationship, floor, core, evidence });
const S = (marks: Record<string, SoundMark>, weighing: string[] = []): Sounds => parseSounds({ weighing, marks })!;
const at = (ps: readonly Placement[], k: RelationshipKey) => ps.find((p) => p.relationship === k)!;
const allWords = (): string[] => [...Object.values(WEIGHING_LABELS), ...Object.values(SOUND_LINE_TEXT), ...Object.values(RELATIONSHIP_ABOUT), ...Object.values(HOLDS_UP)];
/** A small seeded random, so the property checks give the same cases every run. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pick = <T,>(rand: () => number, xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;

describe('the lines, their feelings and their words', () => {
  it('has three lines for each of the seven, each pointing to one feeling below Courage on the map', () => {
    expect(SOUND_LINE_KEYS).toHaveLength(21);
    expect(new Set(SOUND_LINE_KEYS).size).toBe(21);
    for (const k of KEYS) {
      expect(SOUND_LINE_LEVELS[k]).toHaveLength(3);
      for (const v of SOUND_LINE_LEVELS[k]) {
        expect(MAP_LEVELS.some((l) => l.value === v)).toBe(true);
        expect(v).toBeLessThan(COURAGE);
      }
    }
    expect(SOUND_LINE_BY_KEY['constructor']).toBeUndefined();
    expect(SOUND_LINE_BY_KEY['parent_child.2']).toEqual({ key: 'parent_child.2', relationship: 'parent_child', n: 2, level: 30 });
  });
  it('the Worker holds a line’s words for every key, and every choice, relationship and pair has its line', () => {
    expect(Object.keys(SOUND_LINE_TEXT).sort()).toEqual([...SOUND_LINE_KEYS].sort());
    expect(Object.keys(WEIGHING_LABELS).sort()).toEqual([...WEIGHING_KEYS].sort());
    expect(Object.keys(RELATIONSHIP_ABOUT).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(HOLDS_UP).sort()).toEqual([...KEYS].sort());
  });
  it('each line is one short first-person sentence, plain and kind', () => {
    for (const [k, line] of Object.entries(SOUND_LINE_TEXT)) {
      expect(line.length, k).toBeLessThanOrEqual(80);
      expect(line, k).toMatch(/\.$/);
      expect(line.slice(0, -1), k).not.toMatch(/[.!?]/);
      expect(line, k).toMatch(/\b(I|I’m|my|me)\b/);
    }
  });
  it('no word a person reads is a diagnosis, a faith word, a game word or a promise, and "layer" stays a pillar’s own word', () => {
    const banned = ['addiction', 'porn', 'trauma', 'disorder', 'diagnose', 'depression', 'adhd', 'therapy', 'god', 'pray', 'worship', 'sin', 'soul', 'spirit', 'chakra', 'heaven', 'karma', 'gameplay', 'heal', 'cure', 'treat', 'layer', 'layers'];
    for (const text of allWords()) {
      const words = text.toLowerCase().split(/[^a-z’']+/);
      for (const b of banned) expect(words.includes(b), `${b} in "${text}"`).toBe(false);
    }
    // A substring is not a word: "being single" holds "sin" and stays.
    expect(WEIGHING_LABELS.love).toMatch(/single/);
  });
  it('the words never leave the Worker: no file of the web app or of shared carries them or imports them', () => {
    const root = new URL('../../../', import.meta.url).pathname;
    const texts = ['.ts', '.tsx', '.js', '.mjs', '.md', '.json', '.html', '.css', '.txt'];
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
        const p = join(dir, name);
        const st = statSync(p);
        if (st.isDirectory()) walk(p);
        else if (texts.some((t) => name.endsWith(t)) && !name.endsWith('.test.ts')) files.push(p);
      }
    };
    walk(join(root, 'apps/web/src'));
    walk(join(root, 'apps/web/public'));
    walk(join(root, 'packages/shared/src'));
    expect(files.length).toBeGreaterThan(100);
    const words = allWords();
    for (const f of files) {
      const body = readFileSync(f, 'utf8');
      expect(body, f).not.toMatch(/from ['"][^'"]*sessionWords|import\(['"][^'"]*sessionWords/);
      for (const w of words) expect(body.includes(w), `${w} in ${f}`).toBe(false);
    }
  });
});

describe('what weighs on you', () => {
  it('points each choice to one or two relationships, 1 or 2 each, and reaches all seven', () => {
    const reached = new Set<RelationshipKey>();
    for (const k of WEIGHING_KEYS) {
      const pts = Object.entries(WEIGHING_POINTS[k]);
      expect(pts.length).toBeGreaterThanOrEqual(1);
      expect(pts.length).toBeLessThanOrEqual(2);
      for (const [rel, w] of pts) {
        expect([1, 2]).toContain(w);
        reached.add(rel as RelationshipKey);
      }
    }
    expect([...reached].sort()).toEqual([...KEYS].sort());
  });
  it('follows the founder’s table: health weighs on Yourself and Servitude, money on Servitude and Family', () => {
    expect(WEIGHING_POINTS.health).toEqual({ self: 2, servant_leader: 1 });
    expect(WEIGHING_POINTS.money).toEqual({ servant_leader: 2, parent_child: 1 });
  });
  it('adds the picks up to three a relationship, and "constructor" is no choice', () => {
    expect(weighingWeights(['money', 'start', 'health'])).toEqual({ servant_leader: 3, parent_child: 1, self: 3 });
    expect(weighingWeights(['constructor', '__proto__'])).toEqual({});
    expect(WEIGHING_MAX).toBe(3);
  });
});

describe('which lines are asked', () => {
  it('with nothing picked, the scan line of each of the seven, bottom up', () => {
    expect(linesToAsk({ weighing: [] })).toEqual(KEYS.map((k) => `${k}.1`));
  });
  it('a pick adds line 2 for each relationship it points to; a pillar set aside gets none', () => {
    const lines = linesToAsk({ weighing: ['home'], away: ['divine'] });
    expect(lines).toEqual(['servant_leader.1', 'friendship.1', 'parent_child.1', 'parent_child.2', 'lover_partner.1', 'self.1', 'guru.1']);
  });
  it('asks line 3 only when lines 1 and 2 were both asked and disagree', () => {
    const base = { weighing: ['home'] };
    expect(linesToAsk({ ...base, marks: { 'parent_child.1': 'often', 'parent_child.2': 'sometimes' } })).not.toContain('parent_child.3');
    expect(linesToAsk({ ...base, marks: { 'parent_child.1': 'not_really', 'parent_child.2': 'not_really' } })).not.toContain('parent_child.3');
    expect(linesToAsk({ ...base, marks: { 'parent_child.1': 'often', 'parent_child.2': 'not_really' } })).toContain('parent_child.3');
    expect(linesToAsk({ ...base, marks: { 'parent_child.1': 'not_really', 'parent_child.2': 'sometimes' } })).toContain('parent_child.3');
    // Line 1 alone (no pick) never brings line 3, whatever its mark.
    expect(linesToAsk({ weighing: [], marks: { 'friendship.1': 'often' } })).not.toContain('friendship.3');
    // It joins right after line 2, so the next line asked is it.
    expect(nextLineToAsk({ ...base, marks: { 'servant_leader.1': 'not_really', 'friendship.1': 'not_really', 'parent_child.1': 'often', 'parent_child.2': 'not_really' } })).toBe('parent_child.3');
    expect(nextLineToAsk({ ...base, marks: { 'servant_leader.1': 'not_really' }, skipped: ['friendship.1'] })).toBe('parent_child.1');
  });
  it('in a monthly check, a line marked Often or Sometimes last time is asked again, and one below Courage last time gets two', () => {
    const last = S({ 'friendship.1': 'sometimes', 'guru.3': 'often' });
    const lines = linesToAsk({ weighing: [], last, previous: [P('divine', 50, 250)] });
    expect(lines).toContain('friendship.2');
    expect(lines).toContain('guru.3');
    expect(lines).toContain('divine.2');
    // A previous placement of a pillar set aside then is not read.
    expect(linesToAsk({ weighing: [], previous: [P('divine', 250, 250), P('guru', 50, 250)], previousAway: ['guru'] })).not.toContain('guru.2');
  });
  it('asks at most twelve lines on a first session before any line 3, and every key is a line', () => {
    let most = 0;
    for (const a of WEIGHING_KEYS)
      for (const b of WEIGHING_KEYS)
        for (const c of WEIGHING_KEYS) {
          const lines = linesToAsk({ weighing: [...new Set([a, b, c])] });
          most = Math.max(most, lines.length);
          for (const k of lines) expect(SOUND_LINE_BY_KEY[k]).toBeDefined();
        }
    expect(most).toBeLessThanOrEqual(12);
  });
});

describe('the one check on the lines', () => {
  it('refuses each thing out loud, in words', () => {
    expect(soundsProblem(null)).toBe('Send what weighs on you and how often each line sounds like you.');
    expect(soundsProblem({ weighing: ['money', 'home', 'love', 'lost'], marks: { 'self.1': 'often' } })).toBe('Pick up to three things that weigh on you.');
    expect(soundsProblem({ weighing: ['money', 'money'], marks: { 'self.1': 'often' } })).toBe('Pick up to three things that weigh on you.');
    expect(soundsProblem({ weighing: 'money', marks: { 'self.1': 'often' } })).toBe('Pick up to three things that weigh on you.');
    expect(soundsProblem({ weighing: ['constructor'], marks: { 'self.1': 'often' } })).toBe('That is not one of the choices.');
    expect(soundsProblem({ marks: { 'self.4': 'often' } })).toBe('That is not one of the lines.');
    expect(soundsProblem({ marks: JSON.parse('{"constructor":"often"}') })).toBe('That is not one of the lines.');
    expect(soundsProblem({ marks: { 'self.1': 'always' } })).toBe('Mark each line often, sometimes or not really.');
    expect(soundsProblem({ marks: [] })).toBe('Mark each line often, sometimes or not really.');
    expect(soundsProblem({ marks: {} })).toBe('Mark at least one line.');
    expect(soundsProblem({ marks: { 'self.1': 'often' }, skipped: ['self.1'] })).toBe('A line is either marked or skipped, not both.');
    expect(soundsProblem({ marks: { 'self.1': 'often' }, skipped: ['nope'] })).toBe('That is not one of the lines.');
    expect(soundsProblem({ weighing: ['money'], marks: { 'self.1': 'often' }, skipped: ['self.2'] })).toBeNull();
  });
  it('reads them sent or stored, picks and lines in their own order', () => {
    const raw = { weighing: ['home', 'money'], marks: { 'self.1': 'often', 'servant_leader.1': 'not_really' }, skipped: ['friendship.1'] };
    const read = parseSounds(raw)!;
    expect(read.weighing).toEqual(['money', 'home']);
    expect(Object.keys(read.marks)).toEqual(['servant_leader.1', 'self.1']);
    expect(read.skipped).toEqual(['friendship.1']);
    expect(parseSounds(JSON.stringify(raw))).toEqual(read);
    expect(parseSounds('not json')).toBeNull();
    expect(parseSounds({ marks: {} })).toBeNull();
  });
});

describe('from the lines to the placements', () => {
  it('Often puts the floor and the core both at the line’s feeling; two Often take the lowest under stress and the highest most days', () => {
    expect(at(placementsFromSounds(S({ 'self.1': 'often' })), 'self')).toEqual(P('self', 100, 100));
    expect(at(placementsFromSounds(S({ 'self.1': 'often', 'self.2': 'often' })), 'self')).toEqual(P('self', 20, 100));
  });
  it('Sometimes puts the floor at the feeling and the core at Courage, or keeps a last core at Courage or above with its evidence', () => {
    expect(at(placementsFromSounds(S({ 'divine.1': 'sometimes' })), 'divine')).toEqual(P('divine', 50, COURAGE));
    const prev = [P('divine', 310, 440, 'I kept a daily pause every day for a month.')];
    expect(at(placementsFromSounds(S({ 'divine.1': 'sometimes' }), [], prev), 'divine')).toEqual(P('divine', 50, 440, 'I kept a daily pause every day for a month.'));
  });
  it('every line Not really: Neutrality both for someone new; every line skipped: not placed for someone new; the last placement whole otherwise', () => {
    // Only the relationship a line was marked for is placed; the six with every line skipped say nothing (the round-11 review).
    expect(placementsFromSounds(S({ 'servant_leader.1': 'not_really' }))).toEqual([P('servant_leader', 250, 250)]);
    const prev = [P('self', 310, 440, 'I spoke up in every meeting this month, twice.')];
    expect(at(placementsFromSounds(S({ 'self.1': 'not_really' }), [], prev), 'self')).toEqual(prev[0]);
    expect(at(placementsFromSounds(S({ 'servant_leader.1': 'not_really' }), [], prev), 'self')).toEqual(prev[0]);
  });
  it('a pillar set aside sits at Neutrality by rule; a relationship whose lines were all skipped is never read as steady', () => {
    const ps = placementsFromSounds(S({ 'divine.1': 'often' }), ['divine']);
    expect(ps).toEqual([P('divine', 250, 250)]);
    // The check would hold no relationship the person kept: the route refuses it in words.
    expect(soundsPlaceNothing(ps, ['divine'])).toBe('Mark at least one line for a relationship you keep.');
    // The review's case: Home weighs, Yourself's line 1 Often, both of Family's lines skipped. Family is not placed, so the read-back says
    // "Not placed", never Steady, and the plan names only Yourself.
    const sounds = parseSounds({ weighing: ['home'], marks: { 'self.1': 'often' }, skipped: ['parent_child.1', 'parent_child.2'] })!;
    const placed = placementsFromSounds(sounds);
    expect(placed.map((p) => p.relationship)).toEqual(['self']);
    expect(soundsPlaceNothing(placed)).toBeNull();
    const rb = readBack(placed, sounds);
    expect(rb.rows.find((r) => r.relationship === 'parent_child')).toBeUndefined();
    expect(rb.rows.some((r) => r.state === 'steady')).toBe(false);
    expect(rb.needs).toEqual(['self']);
    expect(problemRelationships(placed).map((p) => p.relationship)).toEqual(['self']);
    // With a placement before, a skip keeps it whole.
    expect(placementsFromSounds(sounds, [], [P('parent_child', 30, 100)]).find((p) => p.relationship === 'parent_child')).toEqual(P('parent_child', 30, 100));
  });
  it('rises from below Courage only on two lines marked Not really, never on one tap', () => {
    const prev = [P('parent_child', 30, 100)];
    expect(at(placementsFromSounds(S({ 'parent_child.1': 'not_really' }), [], prev), 'parent_child')).toEqual(prev[0]);
    expect(at(placementsFromSounds(S({ 'parent_child.1': 'not_really', 'parent_child.2': 'not_really' }), [], prev), 'parent_child')).toEqual(P('parent_child', COURAGE, 250));
    const prevHigh = [P('parent_child', 30, 310, '')];
    expect(at(placementsFromSounds(S({ 'parent_child.1': 'not_really', 'parent_child.2': 'not_really' }), [], prevHigh), 'parent_child')).toEqual(P('parent_child', COURAGE, 310));
  });
  it('no false Up: a walked Shame read again through a Fear line keeps Shame, and Sometimes never lifts a low core', () => {
    const prev = [P('self', 20, 20)];
    expect(at(placementsFromSounds(S({ 'self.1': 'often' }), [], prev), 'self')).toEqual(P('self', 20, 20));
    expect(at(placementsFromSounds(S({ 'self.1': 'sometimes' }), [], prev), 'self')).toEqual(P('self', 20, 20));
    // A lower line than last time is read as said.
    expect(at(placementsFromSounds(S({ 'self.2': 'often' }), [], [P('self', 100, 100)]), 'self')).toEqual(P('self', 20, 20));
  });
  it('never places anyone at Inner light or higher from the lines', () => {
    const rand = seeded(7);
    for (let i = 0; i < 300; i++) {
      const marks: Record<string, SoundMark> = {};
      for (const k of SOUND_LINE_KEYS) if (rand() < 0.5) marks[k] = pick(rand, ['often', 'sometimes', 'not_really'] as const);
      if (!Object.keys(marks).length) marks['self.1'] = 'often';
      for (const p of placementsFromSounds(S(marks))) expect(p.core).toBeLessThan(400);
    }
  });
  it('over a thousand seeded checks: no move up while still below Courage, a move-up note only for one that crossed it, and the map reads back the same', () => {
    const rand = seeded(42);
    const levels = MAP_LEVELS.map((l) => l.value);
    for (let i = 0; i < 1000; i++) {
      const previous = KEYS.map((k) => {
        const a = pick(rand, levels);
        const b = pick(rand, levels);
        return P(k, Math.min(a, b), Math.max(a, b), rand() < 0.3 ? 'I did it every week this month, without fail.' : '');
      });
      const marks: Record<string, SoundMark> = {};
      for (const k of linesToAsk({ weighing: [pick(rand, WEIGHING_KEYS)], previous })) if (rand() < 0.85) marks[k] = pick(rand, ['often', 'sometimes', 'not_really'] as const);
      if (!Object.keys(marks).length) marks['self.1'] = 'not_really';
      const away = rand() < 0.2 ? (['guru'] as RelationshipKey[]) : [];
      const now = placementsFromSounds(S(marks), away, previous);
      for (const p of now) {
        const was = placementFlags(at(previous, p.relationship));
        const f = placementFlags(p);
        if (!away.includes(p.relationship) && was.floor < COURAGE && f.floor < COURAGE) {
          expect(f.floor).toBeLessThanOrEqual(was.floor);
          expect(f.core).toBeLessThanOrEqual(was.core);
        }
      }
      const notes = moveUpNotes(movementBetween({ at: 'a', placements: previous }, { at: 'b', placements: now, away }));
      for (const n of notes) expect(placementFlags(at(now, n.relationship)).floor).toBeGreaterThanOrEqual(COURAGE);
      // The placements are a real map: they read back through the scale the same, under stress and most days.
      const back = placementsFromScale(scaleFromPlacements(now));
      for (const p of now) expect({ core: at(back, p.relationship).core, floor: at(back, p.relationship).floor }).toEqual({ core: p.core, floor: p.floor });
    }
  });
});

describe('the worked example', () => {
  // Money and Home weigh; Servitude line 1 Often and line 2 Sometimes; Family line 1 Sometimes and line 2 Often; Yourself line 1 Often;
  // Faith line 1 Sometimes; the rest Not really.
  const sounds = S(
    { 'servant_leader.1': 'often', 'servant_leader.2': 'sometimes', 'friendship.1': 'not_really', 'parent_child.1': 'sometimes', 'parent_child.2': 'often', 'lover_partner.1': 'not_really', 'self.1': 'often', 'guru.1': 'not_really', 'divine.1': 'sometimes' },
    ['money', 'home'],
  );
  const ps = placementsFromSounds(sounds);
  it('places each one by the lead’s rules', () => {
    expect(ps).toEqual([P('servant_leader', 50, 100), P('friendship', 250, 250), P('parent_child', 30, 30), P('lover_partner', 250, 250), P('self', 100, 100), P('guru', 250, 250), P('divine', 50, COURAGE)]);
  });
  it('the read-back names the ones that need work bottom up, quotes only lines marked, starts with the lowest and carries the care line', () => {
    const rb = readBack(ps, sounds);
    expect(rb.rows.map((r) => r.relationship)).toEqual(KEYS);
    expect(rb.needs).toEqual(['servant_leader', 'parent_child', 'self', 'divine']);
    expect(rb.first).toBe('servant_leader');
    expect(rb.care).toBe(true);
    expect(rb.rows.find((r) => r.relationship === 'parent_child')!.quotes).toEqual(['parent_child.2', 'parent_child.1']);
    expect(rb.rows.find((r) => r.relationship === 'friendship')!.quotes).toEqual([]);
    // The same as the plan's own problems, so the pyramid and the plan never disagree.
    expect(problemRelationships(ps).map((p) => p.relationship).sort()).toEqual([...rb.needs].sort());
    expect(readBackWords(rb).lead).toBe('Here’s what I hear. These relationships need work right now: Servitude, Family, Yourself and Faith.');
    expect(readBackWords(rb).why).toMatch(/start with the lowest, Servitude/);
    expect(SOUNDS_CARE_LINE).toBe('If something here feels heavy, talk to someone you trust. In India, Tele-MANAS is free on 14416.');
  });
  it('says the person’s line by relationship, never a count', () => {
    const said = soundsSaid(sounds);
    expect(said).toBe('Often: Servitude, Family and Yourself. Sometimes: Faith. The rest: not really.');
    expect(said).not.toMatch(/\d/);
    expect(soundsSaid(S({ 'self.1': 'not_really' }), ['divine'])).toBe('Not really, for each one. Faith is set aside.');
    // A relationship whose lines were all skipped is said as skipped, never as "not really" (the round-11 review).
    const skipped = parseSounds({ marks: { 'servant_leader.1': 'often', 'parent_child.1': 'not_really' }, skipped: ['friendship.1'] })!;
    expect(soundsSaid(skipped)).toBe('Often: Servitude. Not really: Family. Skipped: Friends.');
    expect(soundsSaid(parseSounds({ marks: { 'self.1': 'not_really' }, skipped: ['friendship.1', 'friendship.2'] })!)).toBe('Not really: Yourself. Skipped: Friends.');
    // Every one marked Often or Sometimes: no "rest" to speak of.
    expect(soundsSaid(S(Object.fromEntries(KEYS.map((k) => [`${k}.1`, 'often'])) as Record<string, SoundMark>))).toBe('Often: Servitude, Friends, Family, Love, Yourself, Teachers and Faith.');
    expect(soundsHint(sounds)).toBe('Often for Servitude, Family and Yourself');
    expect(soundsHint(null)).toBe('Not given');
  });
  it('with no line Often, no care line; a pillar set aside is never quoted', () => {
    const calm = S({ 'self.1': 'sometimes', 'divine.1': 'often' });
    expect(readBack(placementsFromSounds(calm, ['divine']), calm, ['divine']).care).toBe(true);
    const rb = readBack(placementsFromSounds(calm, ['divine']), calm, ['divine']);
    expect(rb.rows.find((r) => r.relationship === 'divine')).toMatchObject({ state: 'away', quotes: [] });
    expect(readBack(placementsFromSounds(S({ 'self.1': 'sometimes' })), S({ 'self.1': 'sometimes' })).care).toBe(false);
  });
});

describe('one area tapped, the first pyramid and the usual day', () => {
  it('keeps one area or all five, and refuses two to four', () => {
    expect(areaInputsProblem({ order: ['emotional'] })).toBeNull();
    expect(areaInputsProblem({ order: LIFE_AREA_ORDER })).toBeNull();
    for (const n of [2, 3, 4]) expect(areaInputsProblem({ order: LIFE_AREA_ORDER.slice(0, n) })).toBe('Pick the one area that matters most, or put all five in order.');
    const one = parseAreaInputs({ order: ['emotional'] })!;
    expect(areaPriority(one)[0]!.area).toBe('emotional');
    expect(areasSaid(one)).toBe('Matters most: Emotional.');
    const rows = areasFilled(one);
    expect(areaFilledLine(rows.find((r) => r.area === 'emotional')!)).toBe('Matters most.');
    expect(areaFilledLine(rows.find((r) => r.area === 'physical')!)).toBe('Not picked.');
  });
  it('one tap keeps the rest of the earlier order and its struggles, so a tap of the same first area moves no rank (the round-11 review)', () => {
    const full = { order: ['emotional', 'financial', 'physical', 'mental', 'spiritual'] as const, struggle: { financial: 4 } };
    const before = parseAreaInputs(full)!;
    const same = oneAreaTapped('emotional', before);
    expect(same).toEqual({ order: ['emotional', 'financial', 'physical', 'mental', 'spiritual'], struggle: { financial: 4 } });
    expect(areaInputsProblem(same)).toBeNull();
    const ps = KEYS.map((k) => P(k, 250, 250));
    const was = storedRanks(areaPriority(before));
    const now = storedRanks(areaPriority(same));
    // The review's case: an order of one drops the other four's places, so a rank moves with nothing changed. Since 2026-12-01 a full order
    // is the ranking itself (the founder: the person's order sticks), so the case is shown with Financial put fifth, which one tap would lift.
    const fifth = parseAreaInputs({ order: ['emotional', 'physical', 'mental', 'spiritual', 'financial'], struggle: { financial: 4 } })!;
    expect(storedRanks(areaPriority({ order: ['emotional'], struggle: { financial: 4 } })).find((r) => r.area === 'financial')!.rank).not.toBe(storedRanks(areaPriority(fifth)).find((r) => r.area === 'financial')!.rank);
    const moved = movementBetween({ at: '2026-10-01T00:00:00Z', placements: ps, ranks: was }, { at: '2026-11-01T00:00:00Z', placements: ps, ranks: now });
    expect(moved.events.filter((e) => e.kind === 'rank')).toEqual([]);
    // Another area tapped moves to the top; the rest keep their order.
    expect(oneAreaTapped('physical', before).order).toEqual(['physical', 'emotional', 'financial', 'mental', 'spiritual']);
    // No earlier order, or an order of one: the one area, struggles carried.
    expect(oneAreaTapped('mental', null)).toEqual({ order: ['mental'], struggle: {} });
    expect(oneAreaTapped('mental', { order: ['emotional'], struggle: { mental: 2 } })).toEqual({ order: ['mental'], struggle: { mental: 2 } });
  });
  it('builds the lowest unbuilt pillar in the focus first', () => {
    expect(firstToBuild(['self', 'parent_child', 'servant_leader'], [])).toBe('servant_leader');
    expect(firstToBuild(['self', 'parent_child', 'servant_leader'], ['servant_leader'])).toBe('parent_child');
    expect(firstToBuild(['self'], ['self'])).toBeNull();
  });
  it('the default foundation answer builds the same ladder as no answer at all; Teachers’ is the second choice', () => {
    for (const k of KEYS) {
      const a = defaultFoundationAnswer(k);
      expect(a.questionId).toBe(`${k}.f`);
      expect(deriveLadder(k, { [a.questionId]: a.value })).toEqual(deriveLadder(k, {}));
    }
    expect(defaultFoundationAnswer('guru').value).toBe(1);
    expect(defaultFoundationAnswer('self').value).toBe(0);
  });
});

describe('who reads what was said', () => {
  const sounds = S({ 'parent_child.1': 'often', 'parent_child.2': 'sometimes', 'self.1': 'not_really' }, ['home']);
  const ps = placementsFromSounds(sounds);
  const check = { id: 'c1', kind: 'onboard', at: '2026-11-30T05:00:00Z', placements: ps, sounds };
  it('a coach’s reading of the plan never carries a line, a mark or a pick', () => {
    const coach = JSON.stringify(lifePlanForCoach({ checks: [check], areas: null, checkCount: 1, dayOf: (x) => x.slice(0, 10) }));
    expect(coach).not.toMatch(/"sounds"|weighing|not_really|parent_child\.\d|"often"|"sometimes"/);
    expect(coach).toMatch(/parent_child/);
  });
  it('nor does AI chat’s', async () => {
    const { lifePlanView } = await import('./lifePlan');
    const view = lifePlanView({ checks: [check], areas: null, summary: null, checkCount: 1, dayOf: (x) => x.slice(0, 10) });
    expect(view.inputs.sounds).toEqual(sounds);
    const ai = JSON.stringify(lifePlanForAi(view, ['parent_child'], '2026-11-30'));
    expect(ai).not.toMatch(/"sounds"|weighing|not_really|parent_child\.\d|"often"|"sometimes"/);
  });
});

describe('the rules file', () => {
  it('nothing in the barrel imports it, so its chunk never cycles with shared', () => {
    const barrel = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
    const files = [...barrel.matchAll(/from '\.\/([a-zA-Z]+)\.ts'/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(readFileSync(new URL(`./${f}.ts`, import.meta.url), 'utf8')).not.toMatch(/from '\.\/sessionSounds(\.ts)?'/);
  });
  it('lifePlan.ts reads its type only, so the two never import each other’s values', () => {
    expect(readFileSync(new URL('./lifePlan.ts', import.meta.url), 'utf8')).toMatch(/^import type \{ Sounds \} from '\.\/sessionSounds\.ts';$/m);
  });
});

// The read-back when most lines were skipped (2026-12-01, the lead's to-do list r11-20): nothing needs work, but most relationships went
// unmarked, so it says it heard only the lines marked, never a strong start. A walked map, or a read-back kept before, reads as before.
describe('the read-back when most lines went unmarked', () => {
  it('leads with the lines marked, keeping its why and aim', () => {
    const few = parseSounds({ marks: { 'self.1': 'not_really', 'self.2': 'not_really' }, skipped: ['servant_leader.1', 'friendship.1', 'parent_child.1'] })!;
    const rb = readBack(placementsFromSounds(few), few);
    expect(rb.needs).toEqual([]);
    expect(rb).toMatchObject({ unmarked: 6, kept: 7 });
    const w = readBackWords(rb);
    expect(w.lead).toBe('Here’s what I hear from the lines you marked.');
    expect(w.why).toBe(readBackWords({ needs: [] }).why);
    expect(w.aim).toBe(readBackWords({ needs: [] }).aim);
    // Most marked: the strong start as before; an older read-back with no count, or a walked map, as before.
    const most = parseSounds({ marks: Object.fromEntries(['servant_leader', 'friendship', 'parent_child', 'lover_partner', 'self'].map((k) => [`${k}.1`, 'not_really'])) })!;
    expect(readBackWords(readBack(placementsFromSounds(most), most)).lead).toMatch(/strong start/);
    expect(readBackWords({ needs: [] }).lead).toMatch(/strong start/);
    expect(readBack(placementsFromSounds(few), null)).not.toHaveProperty('unmarked');
    // A pillar set aside is never counted as unmarked.
    expect(readBack(placementsFromSounds(few, ['divine', 'guru']), few, ['divine', 'guru'])).toMatchObject({ unmarked: 4, kept: 5 });
  });
});
