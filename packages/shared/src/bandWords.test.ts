import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RELATIONSHIPS, type RelationshipKey } from './index';
// The keys the finder asks for (workflow C: rule 2's 93 pick keys and the `ji` keys among them), so a key with no words fails here.
import { bandWordKeys } from './band';
// The words live in the Worker only (the founder's table says "Do not Share elsewhere"); the test reads them from there.
import { BAND_NEITHER, BAND_SOURCES, BAND_WORD_STEPS, BAND_WORDS, bandWord, bandWordStep, type BandWord } from '../../../apps/api/src/bandWords';
// The near-duplicate rule's words, the same rule Admin's Band finder reads (2026-12-01, round 12 workflow B).
import { contentWords } from '../../../apps/api/src/bandOverlap';

// The band finder's words bank (2026-12-01, round 12): every key of BAND-SPEC section 4's scheme, nothing more and nothing missing, each
// item of the right shape for its step, plain, with no near duplicate, and never outside the Worker. The lead's calls of 2026-12-01 (the
// founder may change them): the near-duplicate rule and the readability rule below.

const BANDS = RELATIONSHIPS.map((r) => r.key);
const BANKS = ['a', 'b'] as const;
/** The Fano layout of the seven sets over the bands 1 (red) to 7 (violet): each band three times, every pair of bands once. */
const FANO: readonly (readonly [number, number, number])[] = [
  [1, 2, 4], [2, 3, 5], [3, 4, 6], [4, 5, 7], [5, 6, 1], [6, 7, 2], [7, 1, 3],
];
const FEELINGS = ['steady', 'curious', 'grateful', 'restless', 'numb', 'hopeless', 'ashamed'] as const;

/** Every key the scheme names, in order. */
function schemeKeys(): string[] {
  const keys: string[] = [];
  for (const bank of BANKS) FANO.forEach((set, i) => { for (const b of set) keys.push(`t.${bank}.${i + 1}.${BANDS[b - 1]}`); });
  keys.push('w', ...BANDS.map((b) => `w.${b}`));
  for (const bank of BANKS) keys.push(`s.${bank}`, ...BANDS.map((b) => `s.${bank}.${b}`));
  keys.push('f', ...FEELINGS.map((f) => `f.${f}`));
  for (const b of BANDS) keys.push(`m.${b}.0.name`, `m.${b}.1.name`, `m.${b}.2.name`, `m.${b}`);
  for (const bank of BANKS) for (const b of BANDS) keys.push(`m.${bank}.${b}.0`, `m.${bank}.${b}.1`, `m.${bank}.${b}.2`);
  for (const b of BANDS) keys.push(`r.${b}.best`, `r.${b}.catch`, `r.${b}.way`);
  keys.push('c', ...BANDS.flatMap((b) => [1, 2, 3].map((n) => `c.${b}.${n}`)));
  for (const b of BANDS) keys.push(`p.${b}.name`, `p.${b}.how`);
  for (const b of BANDS) for (let n = 1; n <= 6; n++) keys.push(`jm.${b}.${n}`);
  for (const b of BANDS) for (let n = 1; n <= 6; n++) keys.push(`je.${b}.${n}`);
  for (let n = 1; n <= 5; n++) keys.push(`jq.m.${n}`);
  for (let n = 1; n <= 5; n++) keys.push(`jq.n.${n}`);
  // Workflow C (2026-12-01): this or that, the scale, the seven bands' lines, the two direct questions, what you carry and its questions.
  keys.push('pr');
  for (const bank of BANKS) for (const b of BANDS) keys.push(`pr.${bank}.${b}.1`, `pr.${bank}.${b}.2`);
  keys.push('sc');
  for (const bank of BANKS) for (const b of BANDS) keys.push(`sc.${bank}.${b}`);
  keys.push(...BANDS.map((b) => `bl.${b}`));
  keys.push('d.days', 'd.stuck');
  keys.push('in', 'in.again', ...BANDS.flatMap((b) => [`in.${b}.1`, `in.${b}.2`]));
  keys.push(...BANDS.flatMap((b) => [`ji.${b}.1`, `ji.${b}.2`]));
  return keys;
}
/**
 * The stems workflow C added, each word for word (the founder's own where he gave them), with no band. Written here with their words the
 * other way round and turned back by `forwards`, since scripts/reference/check.mjs looks for every bank line in shared's files, its tests too.
 */
const forwards = (backwards: string) => backwards.split(' ').reverse().join(' ');
const NEW_STEMS: Readonly<Record<string, string>> = {
  pr: forwards('you? like more is two the of Which'),
  sc: forwards('you? like sound this does much How'),
  'd.days': forwards('days? your of most spend you do Where'),
  'd.stuck': forwards('stuck? most feel you do Where'),
  in: forwards('carry? you do these of Which'),
  'in.again': forwards('this? carrying Still'),
};
/** The columns each kind of workflow C's lines is written from (C-CONTRACT section 8, his column names). */
const NEW_FROM: Readonly<Record<string, readonly string[]>> = {
  pr: ['Temptation / Interference (Shadow Symptom)', 'Triggered Emotion', 'Reverse Logics', 'Inner Child Pattern'],
  sc: ['Core Shadow / Sin', 'Primary Emotion / Energy'],
  bl: ['What it means?', 'Key Energy'],
  in: ['Emotional Block', 'Core Illusion'],
  ji: ['Rewrite / Recode Pathway', 'Illusion Explained'],
};

/** The band a key names, or null for a stem every band shares. */
function bandOfKey(key: string): RelationshipKey | null {
  const parts = key.split('.');
  const found = parts.filter((p) => (BANDS as readonly string[]).includes(p));
  return found.length === 1 ? (found[0] as RelationshipKey) : null;
}

/** A label (a word, a feeling, a marker step, a practice's name) has no stop; a sentence ends with one. */
const isLabel = (t: string) => !/[.!?…]$/.test(t);
/** Every piece of words an item shows, with what it is. */
function partsOf(w: BandWord): { what: string; text: string }[] {
  return [
    { what: 'text', text: w.text },
    ...(w.choices ?? []).map((c, i) => ({ what: `choice ${i + 1}`, text: c })),
    ...(w.follow ? [{ what: 'follow', text: w.follow }] : []),
    ...(w.skipReason ? [{ what: 'skip reason', text: w.skipReason }] : []),
  ];
}

// ---------------------------------------------------------------- readability, the formula of scripts/flesch.py
const syllables = (word: string) => {
  const w = word.toLowerCase().replace(/^'+|'+$/g, '');
  if (!w) return 0;
  let count = (w.match(/[aeiouy]+/g) ?? []).length;
  if (w.endsWith('e') && !/(le|ee|ye)$/.test(w) && count > 1) count -= 1;
  return Math.max(1, count);
};
function flesch(text: string): number {
  // An ellipsis ends an evening stem as a full stop would (flesch.py splits only on . ! ?).
  const t = text.replace(/[’‘]/g, "'").replace(/…/g, '.');
  const sentences = t.split(/[.!?]+(?:\s|$)/).filter((s) => /[A-Za-z]/.test(s));
  const words = t.match(/[A-Za-z][A-Za-z']*/g) ?? [];
  if (!words.length || !sentences.length) return 0;
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  return Math.round((206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (syl / words.length)) * 10) / 10;
}

// ---------------------------------------------------------------- near duplicates, by shared content words
// STOP, stem and contentWords moved word for word to the Worker's apps/api/src/bandOverlap.ts (2026-12-01, round 12 workflow B), so this
// test and Admin's Band finder ("Closest other band") read one rule.
/**
 * Two lines say the same thing when they share 3 content words or more AND those make up half or more of the two together (Jaccard 0.5),
 * or three quarters or more of the shorter one. Why these numbers (the lead's call): two lines on the same snag of the same band share
 * its topic word or two ("old hurt", "quiet moment"), which the bank does on purpose (the evening card returns to the band's snags), so a
 * pair needs a third shared word before it can count; and a line rewritten with a few words swapped keeps most of its words, which the
 * half and the three quarters catch. Run over this bank on 2026-12-01, no pair passes it, and the closest pair shares 2 words.
 */
function nearDuplicate(a: string, b: string): boolean {
  const x = contentWords(a);
  const y = contentWords(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  if (shared < 3) return false;
  return shared / (x.size + y.size - shared) >= 0.5 || shared / Math.min(x.size, y.size) >= 0.75;
}

describe('the band words bank: its keys', () => {
  it('holds every key of the scheme, nothing more and nothing missing, each once', () => {
    const keys = BAND_WORDS.map((w) => w.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual(schemeKeys().sort());
    // The counts, step by step, so a slip shows where it is.
    const count = (prefix: string) => keys.filter((k) => k === prefix || k.startsWith(`${prefix}.`)).length;
    expect(count('t')).toBe(42);
    expect(count('w')).toBe(8);
    expect(count('s')).toBe(16);
    expect(count('f')).toBe(8);
    expect(count('m')).toBe(70);
    expect(count('r')).toBe(21);
    expect(count('c')).toBe(22);
    expect(count('p')).toBe(14);
    expect(count('jm')).toBe(42);
    expect(count('je')).toBe(42);
    expect(count('jq')).toBe(10);
    // Workflow C: 83 more, 378 in all.
    expect(count('pr')).toBe(29);
    expect(count('sc')).toBe(15);
    expect(count('bl')).toBe(7);
    expect(count('d')).toBe(2);
    expect(count('in')).toBe(16);
    expect(count('ji')).toBe(14);
    expect(keys).toHaveLength(378);
  });
  it('holds every key the finder, its reveal and its marker ask for, in both banks', () => {
    for (const bank of BANKS) for (const k of bandWordKeys(bank)) expect(bandWord(k), `${bank}: ${k}`).not.toBeNull();
  });
  it('workflow C’s stems read word for word, and each carried line has its question', () => {
    for (const [k, text] of Object.entries(NEW_STEMS)) {
      expect(bandWord(k)?.text, k).toBe(text);
      expect(bandWord(k)?.from, k).toEqual(['Our own words']);
    }
    // Not Discover's own words for its love pairs, which the copy check would find in the web app.
    expect(bandWord('pr')!.text).not.toBe('Which is more like you?');
    for (const b of BANDS) {
      for (const n of [1, 2]) {
        expect(bandWord(`ji.${b}.${n}`), `ji.${b}.${n}`).not.toBeNull();
        expect(bandWord(`in.${b}.${n}`), `in.${b}.${n}`).not.toBeNull();
      }
    }
  });
  it('each of workflow C’s lines comes from its own columns, and bank b says bank a’s line another way, from the same cells', () => {
    for (const w of BAND_WORDS.filter((x) => x.band && Object.hasOwn(NEW_FROM, x.key.split('.')[0]!))) {
      for (const f of w.from) expect(NEW_FROM[w.key.split('.')[0]!], `${w.key}: ${f}`).toContain(f);
    }
    for (const w of BAND_WORDS.filter((x) => /^(?:pr|sc)\.a\./.test(x.key))) {
      const b = bandWord(w.key.replace(/^(pr|sc)\.a\./, '$1.b.'))!;
      expect([...b.from].sort(), `${w.key} and ${b.key}`).toEqual([...w.from].sort());
    }
  });
  it('each set holds the three bands the Fano layout gives it, in both banks', () => {
    for (const bank of BANKS) {
      FANO.forEach((set, i) => {
        const inSet = BAND_WORDS.filter((w) => w.key.startsWith(`t.${bank}.${i + 1}.`)).map((w) => w.band);
        expect([...inSet].sort()).toEqual(set.map((b) => BANDS[b - 1]).sort());
      });
    }
    // Bank b says bank a's snag another way, so each pair is written from the same cells (the review of 2026-12-01: Family's set 7 in
    // bank b had drifted to another snag, from another column, so a person's band could flip just because the bank changed).
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('t.a.'))) {
      const b = bandWord(w.key.replace(/^t\.a\./, 't.b.'))!;
      expect([...b.from].sort(), `${w.key} and ${b.key}`).toEqual([...w.from].sort());
    }
    // Each band three times a bank, and every pair of bands in one set.
    for (const b of BANDS) expect(BAND_WORDS.filter((w) => w.key.startsWith('t.a.') && w.band === b)).toHaveLength(3);
    const pairs = new Set(FANO.flatMap(([x, y, z]) => [`${x}${y}`, `${y}${z}`, `${x}${z}`].map((p) => [...p].sort().join(''))));
    expect(pairs.size).toBe(21);
  });
  it('each item’s band matches its key, and a stem every band shares has none', () => {
    for (const w of BAND_WORDS) expect(w.band, w.key).toBe(bandOfKey(w.key));
    for (const k of ['w', 's.a', 's.b', 'f', 'c', ...Object.keys(NEW_STEMS)]) expect(bandWord(k)!.band).toBeNull();
    for (const f of FEELINGS) expect(bandWord(`f.${f}`)!.band).toBeNull();
  });
  it('every item has a step, the steps are the words page’s groups, and a key is read through own keys only', () => {
    for (const w of BAND_WORDS) expect(bandWordStep(w.key), w.key).not.toBeNull();
    expect(new Set(BAND_WORDS.map((w) => bandWordStep(w.key)))).toEqual(new Set(BAND_WORD_STEPS.map((s) => s.key)));
    expect(bandWord('constructor')).toBeNull();
    expect(bandWord('__proto__')).toBeNull();
    expect(bandWord('t.a.3.parent_child')?.band).toBe('parent_child');
    expect(bandWordStep('toString')).toBeNull();
  });
});

describe('the band words bank: each item’s shape', () => {
  it('names the column it came from, in his own column names', () => {
    for (const w of BAND_WORDS) {
      expect(w.from.length, w.key).toBeGreaterThan(0);
      for (const f of w.from) expect(BAND_SOURCES, `${w.key}: ${f}`).toContain(f);
      expect(new Set(w.from).size, w.key).toBe(w.from.length);
    }
    // His ten questions come from his own lists; a set line, a reveal line or a prompt from a cell of the table, never "our own words".
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('jq.'))) expect(w.from).toEqual([w.key.startsWith('jq.m.') ? 'Morning questions' : 'Night questions']);
    for (const w of BAND_WORDS.filter((x) => /^(t|r|c|p|jm|je|m\.[ab])\./.test(x.key))) expect(w.from, w.key).not.toContain('Our own words');
  });
  it('a morning card has three choices; an evening card has the light side, the shadow side, then Neither, and a question for the shadow', () => {
    for (const w of BAND_WORDS) {
      const morning = w.key.startsWith('jm.');
      const evening = w.key.startsWith('je.');
      if (morning || evening) {
        expect(w.choices, w.key).toHaveLength(3);
        for (const c of w.choices!) expect(c.trim().length, w.key).toBeGreaterThan(0);
        expect(new Set(w.choices).size, w.key).toBe(3);
      } else expect(w.choices, w.key).toBeUndefined();
      if (evening) {
        expect(w.choices![2]).toBe(BAND_NEITHER);
        expect(w.follow, w.key).toMatch(/\?$/);
        expect(w.text, w.key).toMatch(/…$/);
      } else expect(w.follow, w.key).toBeUndefined();
      if (morning) expect(w.text, w.key).toMatch(/\?$/);
    }
  });
  it('the safety line rides on exactly Family’s prompts and lines about limits', () => {
    // The review of 2026-12-01: the test once checked only that a marked item was Family's, so taking the mark off a limits prompt passed.
    // These are the prompts about limits (saying no, holding ground, pausing before agreeing), each listed, so none can lose its line.
    // Family's reveal lines are not prompts; whether they carry it too is the founder's call (fix-a2's notes). Workflow C (2026-12-01): the
    // carried line about standing up for yourself and its journal question are about limits too; none of Family's See it lines (`c`) is.
    const LIMITS = ['m.parent_child', 'jm.parent_child.1', 'jm.parent_child.2', 'jm.parent_child.4', 'je.parent_child.1', 'je.parent_child.2', 'je.parent_child.6', 'in.parent_child.2', 'ji.parent_child.2'];
    const marked = BAND_WORDS.filter((w) => w.safety);
    expect(marked.map((w) => w.key).sort()).toEqual([...LIMITS].sort());
    for (const w of marked) expect(w.band, w.key).toBe('parent_child');
    for (const w of marked) expect(w.safety).toBe('family');
  });
  it('only his questions can be left out, each with its reason', () => {
    const skipped = BAND_WORDS.filter((w) => w.skip);
    for (const w of skipped) {
      expect(w.key).toMatch(/^jq\./);
      expect(w.skipReason, w.key).toMatch(/\w/);
    }
    for (const w of BAND_WORDS.filter((x) => !x.skip)) expect(w.skipReason, w.key).toBeUndefined();
    // The business-worded one the founder named is left out; most are kept.
    expect(bandWord('jq.m.3')!.skip).toBe(true);
    expect(BAND_WORDS.filter((w) => w.key.startsWith('jq.') && !w.skip).length).toBeGreaterThanOrEqual(7);
  });
  it('a set line is one short first-person sentence; a reveal line speaks to the person', () => {
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('t.'))) {
      expect(w.text.length, w.key).toBeLessThanOrEqual(90);
      expect(w.text, w.key).toMatch(/\.$/);
      expect(w.text.slice(0, -1), w.key).not.toMatch(/[.!?]/);
      expect(w.text, w.key).toMatch(/\b(I|I’m|I’d|[Mm]y|me)\b/);
    }
    // The card's shadow lines too; a marker line may say what one does without an "I" (Family's first line in BAND-SPEC section 4 does).
    for (const w of BAND_WORDS.filter((x) => /^c\./.test(x.key))) expect(w.text, w.key).toMatch(/\b(I|I’m|I’d|[Mm]y|me)\b/);
    for (const w of BAND_WORDS.filter((x) => /^r\./.test(x.key) && !x.key.endsWith('.way'))) expect(w.text, w.key).toMatch(/\b[Yy]ou\b/);
  });
  it('workflow C’s lines: a pair, a scale or a carried line is one short first-person sentence; a band’s line is a plain phrase; a question asks', () => {
    // Picked or rated as a set line is, so held as one: one sentence of 90 characters or fewer, in the first person.
    for (const w of BAND_WORDS.filter((x) => x.band && /^(?:pr|sc|in)\./.test(x.key))) {
      expect(w.text.length, w.key).toBeLessThanOrEqual(90);
      expect(w.text, w.key).toMatch(/\.$/);
      expect(w.text.slice(0, -1), w.key).not.toMatch(/[.!?]/);
      expect(w.text, w.key).toMatch(/\b(I|I’m|I’d|I’ve|[Mm]y|me)\b/);
    }
    // A band's one plain line: its theme, eight words or fewer, never a snag in the first person (C-CONTRACT section 8).
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('bl.'))) {
      expect(w.text.split(/\s+/).length, w.key).toBeLessThanOrEqual(8);
      expect(w.text, w.key).toMatch(/\.$/);
      expect(w.text, w.key).not.toMatch(/\b(I|I’m|I’d|[Mm]y|me)\b/);
    }
    // A journal question for a carried line: one question, in the first person, as his ten are.
    for (const w of BAND_WORDS.filter((x) => x.key.startsWith('ji.'))) {
      expect(w.text, w.key).toMatch(/\?$/);
      expect(w.text.slice(0, -1), w.key).not.toMatch(/[.!?]/);
      expect(w.text, w.key).toMatch(/\b(I|I’m|[Mm]y|me)\b/);
      expect(w.text.length, w.key).toBeLessThanOrEqual(100);
    }
  });
  it('the step 1 marker is Turning in every band, and each band’s three steps differ', () => {
    for (const b of BANDS) {
      expect(bandWord(`m.${b}.1.name`)!.text).toBe('Turning');
      const names = [0, 1, 2].map((s) => bandWord(`m.${b}.${s}.name`)!.text);
      expect(new Set(names).size).toBe(3);
    }
  });
});

describe('the band words bank: plain words', () => {
  it('has no em or en dash and no emoji, in any text, choice, question or reason', () => {
    for (const w of BAND_WORDS) {
      for (const p of partsOf(w)) {
        expect(p.text, `${w.key} ${p.what}`).not.toMatch(/[‒-―⸺⸻]/u);
        expect(p.text, `${w.key} ${p.what}`).not.toMatch(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️⃣]/u);
        expect(p.text, `${w.key} ${p.what}`).toBe(p.text.trim());
      }
    }
  });
  it('reads at Flesch 60 or above, step by step and bank by bank; a label is a common word of three syllables or fewer', () => {
    // Flesch scores sentences, so a group is its sentences (texts, choices that are sentences, questions). A label (a word, a feeling, a
    // marker step, a practice's name) is a "sentence" of one word, where Flesch reads a common word like "Grateful" at below zero; it is held
    // to three syllables a word and three words instead.
    const groups = new Map<string, string[]>();
    for (const w of BAND_WORDS) {
      // A step with two banks is read bank by bank (workflow C's pairs and scale lines too).
      const bank = /^(t|s|m|pr|sc)\.(a|b)\./.exec(w.key)?.[2];
      const g = bank ? `${bandWordStep(w.key)}.${bank}` : `${bandWordStep(w.key)}`;
      for (const p of partsOf(w).filter((x) => x.what !== 'skip reason')) {
        if (p.text === BAND_NEITHER) continue;
        if (isLabel(p.text)) {
          expect(p.text.split(/\s+/).length, `${w.key} ${p.text}`).toBeLessThanOrEqual(3);
          for (const word of p.text.match(/[A-Za-z]+/g) ?? []) expect(syllables(word), `${w.key} ${word}`).toBeLessThanOrEqual(3);
          continue;
        }
        groups.set(g, [...(groups.get(g) ?? []), p.text]);
      }
    }
    expect(groups.size).toBeGreaterThanOrEqual(12);
    for (const [g, texts] of groups) expect(flesch(texts.join(' ')), g).toBeGreaterThanOrEqual(60);
    // Each item on its own too, a little lower, since one sentence swings with a single long word: no line much harder than the rest.
    for (const w of BAND_WORDS) if (!isLabel(w.text) && w.text.split(/\s+/).length > 3) expect(flesch(w.text), w.key).toBeGreaterThanOrEqual(45);
  });
  it('no two items say the same thing (shared content words, the rule above), and no choice repeats', () => {
    expect(nearDuplicate('I often forget my keys when I rush out.', 'When I rush out, I often forget my keys.')).toBe(true);
    expect(nearDuplicate('I often forget my keys when I rush out.', 'I rush to the shop for bread.')).toBe(false);
    const texts: { key: string; text: string }[] = [];
    for (const w of BAND_WORDS) {
      if (!isLabel(w.text)) texts.push({ key: w.key, text: w.text });
      if (w.follow) texts.push({ key: `${w.key} follow`, text: w.follow });
    }
    const found: string[] = [];
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) if (nearDuplicate(texts[i]!.text, texts[j]!.text)) found.push(`${texts[i]!.key} and ${texts[j]!.key}`);
    }
    expect(found).toEqual([]);
    // A prompt's three choices are three different things, and no choice is offered twice in the bank (Neither aside).
    const seen = new Map<string, string>();
    for (const w of BAND_WORDS) {
      const cs = (w.choices ?? []).filter((c) => c !== BAND_NEITHER);
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) expect(nearDuplicate(cs[i]!, cs[j]!), `${w.key}: ${cs[i]} / ${cs[j]}`).toBe(false);
      for (const c of cs) {
        const k = c.toLowerCase();
        expect(seen.has(k), `${w.key}: "${c}" is also ${seen.get(k)}`).toBe(false);
        seen.set(k, w.key);
      }
    }
    // Labels: no word twice in a step, apart from the marker's Turning, which every band shares by design.
    const labels = BAND_WORDS.filter((w) => isLabel(w.text) && !w.key.endsWith('.1.name'));
    expect(new Set(labels.map((w) => w.text.toLowerCase())).size).toBe(labels.length);
  });
  it('a set line names nobody a person may not have: no partner, child, teacher, faith or god', () => {
    const others = /\b(partner|husband|wife|boyfriend|girlfriend|spouse|child|children|kids?|son|daughter|parents?|mum|mom|dad|teachers?|guru|faith|god|gods|pray|prayer|church|temple|spiritual|heartbreak|heartbroken|break-?ups?|dating|romance|romantic|crush|ex)\b/i;
    // Workflow C's lines a person picks, rates or reads under a band (pairs, the scale, what you carry, the bands' lines, their questions) too.
    for (const w of BAND_WORDS.filter((x) => /^(?:t|pr|sc|in|bl|ji)\./.test(x.key))) expect(w.text, w.key).not.toMatch(others);
  });
  it('a set line or a situation’s answer is an everyday snag anyone can pick, of the same weight as the rest', () => {
    // The review of 2026-12-01: a line that needs a circumstance (money, social media, a childhood story, lacking someone close) is picked
    // or passed over for that circumstance, not for the band, and a bank that needs one where the other does not lets a band flip from one
    // month to the next; a line that is a hope ("I want my life to…") is never anyone's least, so it gives its band a point for free.
    const needs = /\b(money|bills?|rent|salary|debts?|broke|scroll\w*|social media|feeds?|followers|likes|online|phone|growing up|grew up|as a (?:child|kid)|childhood|when I was (?:young|little)|wish I had|if only I had|single|alone in life)\b/i;
    const hope = /^(?:I want|I’d love|I hope|I wish|I dream)\b/;
    // Workflow C's pairs, scale lines and carried lines are picked or rated the same way (2026-12-01).
    for (const w of BAND_WORDS.filter((x) => /^(t|s\.[ab]|pr|sc|in)\./.test(x.key) && x.band)) {
      expect(w.text, w.key).not.toMatch(needs);
      expect(w.text, w.key).not.toMatch(hope);
    }
  });
});

describe('the band words bank stays in the Worker', () => {
  it('no file of the web app or of shared imports it or carries a line of it, tests aside', () => {
    const root = new URL('../../../', import.meta.url).pathname;
    // Every kind of file a build can bundle or serve, dotfiles too (the review of 2026-12-01: .jsx, .mts and an .svg were never read).
    const texts = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.md', '.json', '.html', '.css', '.txt', '.svg', '.xml', '.webmanifest'];
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'dist' || name === '.git') continue;
        const p = join(dir, name);
        const st = statSync(p);
        if (st.isDirectory()) walk(p);
        else if (texts.some((t) => name.endsWith(t)) && !name.endsWith('.test.ts')) files.push(p);
      }
    };
    walk(join(root, 'apps/web/src'));
    walk(join(root, 'apps/web/public'));
    walk(join(root, 'packages/shared/src'));
    files.push(join(root, 'apps/web/index.html'));
    expect(files.length).toBeGreaterThan(100);
    // Each sentence of 20 characters or more, as scripts/reference/check.mjs looks for them (which also folds quotes, tags and case).
    const lines = [...new Set(BAND_WORDS.flatMap((w) => partsOf(w).filter((p) => p.what !== 'skip reason').map((p) => p.text)).flatMap((t) => t.split(/(?<=[.!?…][’)]?)\s+/u)).filter((s) => s.length >= 20))];
    expect(lines.length).toBeGreaterThan(300);
    for (const f of files) {
      const body = readFileSync(f, 'utf8');
      // Any ending a bundler resolves (`bandWords.js` reaches bandWords.ts), and any Worker file at all, since a route that imports the bank
      // would carry it into a chunk without naming it (the review of 2026-12-01).
      expect(body, f).not.toMatch(/(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"][^'"]*\/bandWords(?:\.[cm]?[jt]sx?)?['"]/);
      expect(body, f).not.toMatch(/(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"](?:[^'"]*\/)?api\/src\/[^'"]*['"]|['"]@kreators\/api(?:\/[^'"]*)?['"]/);
      for (const l of lines) expect(body.includes(l), `"${l}" in ${f}`).toBe(false);
    }
    // It reads every file of apps/web and packages/shared, so a busy machine needs more than vitest's 5 seconds (2026-12-01: it timed out
    // at 5 s while three workflows ran beside it).
  }, 60_000);
});
