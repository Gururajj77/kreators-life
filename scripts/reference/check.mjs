// Holds the 7RP reference (apps/api/src/pillarReference.ts, 2026-11-30) to its promises. Prints one line per problem and nothing when it is
// clean, as scan.sh expects. Run: node --experimental-strip-types --no-warnings scripts/reference/check.mjs
//
// - Every relationship has a card, every card every field, every group at least one field. The picture card's texts (referenceVisualTexts,
//   2026-12-01, round 12) are each words of their own card, and pass every word check below with the rest of it.
// - No word of the never list (round 11's traditions research, part d) in any line a card shows, as a whole word: claims about the body,
//   illness names, brain and hormone words, deity names and weekdays, game roles, fate and blame lines, the trademarked map name.
//   "must" and "should" only inside a quoted belief (Backstory, The illusion explained), never as an instruction. Every form of a claim word
//   is spelled out, part d's own lines are listed word for word, a chakra or centre is never opened, aligned, cleared, balanced, activated or
//   unblocked, and a tone in Hz is only ever paired. The list checks itself against lines it must find and safe lines it must pass.
// - No em or en dash and no emoji anywhere in it.
// - Each card reads at Flesch 60 or above (the formula of scripts/flesch.py, ported here word for word).
// - The words stay in the Worker: no file the walk reads (apps/web/src, apps/web/public, apps/web/index.html, packages/shared/src, scripts/seo) imports the data, and no card's line is copied into the web
//   app, its public files, index.html, shared or scripts/seo, which writes the static pages (the founder's table says "Do not Share
//   elsewhere"): any sentence of 20 characters or more, and each core archetype whole, compared as letters and stops (spaces, quotes,
//   other punctuation, tags, HTML comments, entities known or not, \u and \x escapes, an escaped slash, a .css file's own escapes,
//   compatibility forms such as ligatures, and case set aside or decoded), in three forms of a file's text, six when it holds an HTML
//   comment mark (forms()): its comments taken out whole before or after its tags, or only their marks, its tags taken out by two patterns
//   (one never takes out whole a tag whose quoted value or braces hold a < that starts a tag or a comment), and everything kept; each core
//   archetype, and a line of 16 letters or more, is also looked for without its own full stop. A self-check plants each way of copying a
//   line it must find, a made line of 16 letters as a heading with no stop, and a short line's everyday phrase it must pass: one made for
//   it, and a card's own while the cards hold one.
//
// The band finder's words bank (apps/api/src/bandWords.ts, 2026-12-01, round 12) is written from the same table and held to the same
// promises: the never list over every text, choice, evening question and skip reason, with no "must" or "should" at all (it quotes no
// belief), no em or en dash and no emoji; Flesch 60 or above for each step's sentences, bank by bank (a one-word label, such as a feeling
// or a marker step, is held to three words of three syllables or fewer instead, since Flesch reads a lone common word like "Grateful" below
// zero); and its words stay in the Worker: no file the walk reads imports it (shared's tests may, as bandWords.test.ts does), and no
// sentence of it of 20 characters or more is copied there, looked for exactly as a card's lines are.
//
// Workflow C (2026-12-01) added six kinds to the bank (this or that `pr`, the scale `sc`, the bands' lines `bl`, the direct questions `d`,
// what you carry `in` and its journal questions `ji`): every rule above holds them, the pairs and scale lines read bank by bank, a line of
// each kind planted in a screen's markup must be found by the copy check, and the founder's own question "Which of these do you carry?"
// alone may hold "carry", which the never list keeps for the Dota role (BAND_FOUNDER_WORDS, by key and exact text). The 7RP card's scale
// field also carries a credit line (`credit`, to-do 26), held to the same words rules as a note.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELATIONSHIPS } from '../../packages/shared/src/core.ts';
import {
  pillarReference,
  REFERENCE_BELIEF_FIELDS,
  REFERENCE_CARDS,
  REFERENCE_ELEMENTS,
  REFERENCE_EMBLEMS,
  REFERENCE_FIELDS,
  REFERENCE_GROUPS,
  REFERENCE_PRACTICES,
  referenceVisualTexts,
} from '../../apps/api/src/pillarReference.ts';
import { BAND_NEITHER, BAND_WORDS } from '../../apps/api/src/bandWords.ts';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
const problems = [];
const say = (what) => problems.push(`scripts/reference/check.mjs: ${what}`);

// ---------------------------------------------------------------- the never list (whole words, case does not matter)
const NEVER = [
  // Outcome and claim words.
  'heal', 'heals', 'healed', 'healing', 'healer', 'cure', 'cures', 'cured', 'curable', 'treat', 'treats', 'treated', 'treatment', 'therapy',
  'therapeutic', 'remedy', 'remedies', 'prevent', 'prevents', 'prevention', 'fix', 'fixes', 'fixed', 'repair', 'detox', 'cleanse', 'purify',
  'boost', 'boosts', 'immunity', 'immune', 'regulate', 'regulates', 'rewire', 'unlock', 'unlocks', 'unlocked', 'unblock', 'unblocks', 'activate',
  'activates', 'proven', 'scientific', 'science shows', 'research shows', 'studies show', 'clinically', 'clinical', 'doctor approved',
  'guaranteed', 'guarantee', 'miracle', 'miraculous', 'magic', 'frequency medicine', 'vibrational medicine', 'raise your vibration', 'vibration',
  'calibrate', 'calibrated', 'measure your consciousness', 'energy scale', 'log scale', 'balance your hormones', 'reset your nervous system',
  'symptom', 'symptoms', 'diagnose', 'diagnosis', 'disease', 'diseases', 'illness', 'disorder', 'healthy', 'energy',
  // Body and illness words.
  'UTI', 'PMS', 'menstrual', 'sexual', 'sexuality', 'sensuality', 'fertility', 'thyroid', 'goitre', 'goiter', 'ulcer', 'ulcers', 'acidity',
  'indigestion', 'palpitations', 'chest pain', 'heart disease', 'blood pressure', 'sinus', 'migraine', 'migraines', 'headache', 'headaches',
  'nightmares', 'blurry vision', 'eyesight', 'dizziness', 'insomnia', 'anxiety', 'depression', 'ADHD', 'trauma', 'PTSD', 'diabetes', 'obesity',
  'weight loss', 'cancer', 'pain relief', 'hormone', 'hormones',
  // Brain, nerve and hormone words (the column left out).
  'amygdala', 'default mode network', 'cortisol', 'sympathetic', 'parasympathetic', 'vagus', 'vagal', 'ventral', 'dorsal', 'neuroception',
  'prefrontal', 'cortex', 'hippocampus', 'basal ganglia', 'mirror neurons', 'nervous system', 'endocrine', 'Neuropedia',
  // Faith-specific and game words (the founder's exclusions).
  'Satan', 'the enemy', 'heaven', 'heavens', 'heavenly', 'kingdom', 'covenant', 'worship', 'worships', 'worshipped', 'darkness', 'sin', 'sins',
  'prophetic', 'godly', 'bless', 'blessed', 'blessing', 'prayer walks', 'Mahadev', 'Mangal', 'Ganesha', 'Lakshmi', 'Shani', 'Monday', 'Tuesday',
  'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Dota', 'carry', 'carries', 'offlane', 'hard support', 'soft support', 'shotcaller',
  'gameplay', 'meta', 'the mouse', 'builds the game', 'position 1', 'position 2', 'position 3', 'position 4', 'position 5',
  // Fate, blame and prediction lines.
  'will come into your life', "that's why you were isolated", 'heals generations', 'family trauma', 'abusive', 'lust addiction',
  'porn', 'compulsion', 'Earthing',
  // The trademarked name, never the app's map.
  'map of consciousness',
  // Every other form of the claim words above, spelled out (never a stem: cur* would catch "curious", heal* "health"; 2026-11-30, round 11).
  'healers', 'curing', 'curative', 'treating', 'treatments', 'therapies', 'preventing', 'prevented', 'preventive', 'preventative', 'fixing',
  'repairs', 'repaired', 'repairing', 'detoxes', 'detoxed', 'detoxing', 'detoxify', 'detoxifies', 'cleanses', 'cleansed', 'cleansing',
  'purifies', 'purified', 'purifying', 'boosted', 'boosting', 'booster', 'regulated', 'regulating', 'rewires', 'rewired', 'rewiring',
  'unlocking', 'unblocked', 'unblocking', 'activated', 'activating', 'healthier', 'dizzy', 'your level is',
  // The forms that once passed unseen (the verify pass, 2026-11-30): nouns and adjectives made from the claim words, and the rest of the verbs.
  'healings', 'incurable', 'treatable', 'untreated', 'therapist', 'therapists', 'therapeutically', 'remedial', 'remedied', 'preventable',
  'fixer', 'detoxified', 'detoxifying', 'detoxification', 'cleanser', 'purification', 'purifier', 'purifiers', 'boosters', 'regulation',
  'regulations', 'regulator', 'regulators', 'dysregulation', 'dysregulated', 'activation', 'healthiest', 'diagnosed', 'diagnoses',
  'diagnosing', 'illnesses', 'disorders', 'guarantees', 'miracles', 'calibrates', 'calibration', 'hormonal',
  // The weekdays in the plural (the faith-specific Day & God column stays out).
  'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays',
  // Part d's own lines, word for word.
  'VAM unlocks', 'HAM clears it', 'RAM burns worry', 'OM dissolves illusion', 'your liver is tired', 'let that spleen rest', 'your lungs let go',
  // A named deity in any case ("I had to become god."), and Guru as Jupiter.
  'god', 'gods', 'Jupiter',
];
/** Names that are ordinary words in another case, so only this exact case counts: the brain parts' nicknames in his table. */
const NEVER_EXACT_CASE = ['Amy', 'Doe', 'Gorty', 'Simba', 'Vinny', 'Nora', 'Doris', 'Sara', 'Carl', 'Vega', 'Hippo', 'Basil'];
/** Opening, aligning, clearing, balancing, activating or unblocking a chakra or centre, said as a fact, either way round (part d). */
const CHAKRA_VERB = '(?:open|align|clear|balanc|activat|unblock)[\\p{L}]*';
const CHAKRA_NOUN = '(?:chakra|centre|center)s?';
const chakraRes = [
  new RegExp(`(?<![\\p{L}\\p{N}])${CHAKRA_VERB}(?:[^\\p{L}\\p{N}]+[\\p{L}\\p{N}]+){0,4}?[^\\p{L}\\p{N}]+${CHAKRA_NOUN}(?![\\p{L}\\p{N}])`, 'giu'),
  new RegExp(`(?<![\\p{L}\\p{N}])${CHAKRA_NOUN}(?:[^\\p{L}\\p{N}]+[\\p{L}\\p{N}]+){0,4}?[^\\p{L}\\p{N}]+${CHAKRA_VERB}(?![\\p{L}\\p{N}])`, 'giu'),
];
/** A tone in Hz is only ever paired, never said to do anything: "396 Hz, the tone some modern sound practices pair with …". */
const HZ_RE = /(?<![\p{L}\p{N}])\d+(?:[.,]\d+)?\s*Hz(?![\p{L}\p{N}])/giu;
const HZ_PAIRING = ', the tone some modern sound practices pair with ';

/** What the never list finds in one line, each in words. */
function claimProblems(text) {
  const found = [];
  for (const m of text.matchAll(neverRe)) found.push(`"${m[0]}" is on the never list`);
  for (const m of text.matchAll(exactRe)) found.push(`"${m[0]}" is on the never list`);
  for (const re of chakraRes) for (const m of text.matchAll(re)) found.push(`"${m[0]}" says what a chakra or centre does`);
  for (const m of text.matchAll(HZ_RE)) {
    if (!text.slice(m.index + m[0].length).startsWith(HZ_PAIRING)) found.push(`"${m[0]}" is not said as a pairing ("${HZ_PAIRING.trim()} …")`);
  }
  return found;
}

// A space in an entry also takes a hyphen ("Map-of-Consciousness"), and an apostrophe either way round (the verify pass, 2026-11-30).
const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]").replace(/ /g, '[\\s\\-‐‑]+');
const neverRe = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NEVER.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const exactRe = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NEVER_EXACT_CASE.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
const ORDER_RE = /(?<![\p{L}\p{N}])(?:must|should)(?![\p{L}\p{N}])/giu;
const DASH_RE = /[\u2012-\u2015\u2E3A\u2E3B]/u;
const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u20E3]/u;

// The list holds itself: each of these must be found, and none of the safe lines may be (2026-11-30, round 11: "curing", "HAM clears it",
// "aligns the throat chakra", "639 Hz restores", "god" and "Jupiter" once passed unseen). A change that weakens a rule fails the scan here.
const MUST_FIND = [
  'Chanting is curing the throat.', 'It is treating the throat.', 'Preventing colds.', 'Boosting calm.', 'HAM clears it.', 'RAM burns worry.',
  'OM dissolves illusion.', 'SHHH that anger, your liver is tired.', 'Let that spleen rest.', 'Your lungs let go.', 'VAM unlocks it.',
  'It aligns the throat chakra.', 'VAM opens your sacral chakra.', 'The throat chakra opens when you hum.', 'Clear your heart centre.',
  '639 Hz restores the heart.', 'I had to become god.', 'Jupiter rules it.', 'A healthier body.', 'Less dizzy days.', 'It heals.',
  'Your level is 200.', 'A cleansing breath.', 'It is activating the root.',
  // The verify pass, 2026-11-30: each of these once passed unseen.
  'Detoxification of the liver.', 'A detoxifying breath.', 'Purification of the blood.', 'Emotional regulation improves.', 'An incurable fear.',
  'A remedial breath.', 'See a therapist.', 'It is preventable.', 'On Saturdays.', 'Sundays and Mondays.', 'The Map-of-Consciousness.',
  'Chest-pain eases.', 'The activation of the root.',
];
const MUST_PASS = [
  'Lips open, hips open, a clear sky.', 'Be curious about the current moment.', 'Shame about your body or health.', 'Life supports me.',
  '396 Hz, the tone some modern sound practices pair with the root.', 'Balances care for others with clear power and boundaries.',
  'Slow down and meet your centre.', 'Sit in silence under the open sky.', 'Face the morning sun.',
];
for (const t of MUST_FIND) if (!claimProblems(t).length) say(`the never list no longer finds "${t}"`);
for (const t of MUST_PASS) for (const p of claimProblems(t)) say(`the never list now finds a safe line, "${t}": ${p}`);

// ---------------------------------------------------------------- readability, the formula of scripts/flesch.py
const syllables = (word) => {
  const w = word.toLowerCase().replace(/^'+|'+$/g, '');
  if (!w) return 0;
  let count = (w.match(/[aeiouy]+/g) ?? []).length;
  if (w.endsWith('e') && !/(le|ee|ye)$/.test(w) && count > 1) count -= 1;
  return Math.max(1, count);
};
function flesch(text) {
  const t = text.replace(/[’‘]/g, "'");
  const sentences = t.split(/[.!?]+(?:\s|$)/).filter((s) => /[A-Za-z]/.test(s));
  const words = t.match(/[A-Za-z][A-Za-z']*/g) ?? [];
  if (!words.length || !sentences.length) return 0;
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  return Math.round((206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (syl / words.length)) * 10) / 10;
}

// ---------------------------------------------------------------- the cards
const groupKeys = REFERENCE_GROUPS.map((g) => g.key);
const fieldKeys = REFERENCE_FIELDS.map((f) => f.key);
for (const g of groupKeys) if (!REFERENCE_FIELDS.some((f) => f.group === g)) say(`group "${g}" has no field`);
const cardKeys = Object.keys(REFERENCE_CARDS);
for (const r of RELATIONSHIPS) if (!cardKeys.includes(r.key)) say(`no card for ${r.key}`);
for (const k of cardKeys) if (!RELATIONSHIPS.some((r) => r.key === k)) say(`a card for "${k}", which is not one of the seven`);

/** Every line a card shows, each with where it sits, for the word checks. */
function linesOf(key) {
  const card = pillarReference(key);
  const out = [
    { where: 'source', text: card.source },
    { where: 'credit', text: card.credit },
  ];
  for (const g of card.groups) {
    out.push({ where: `group title`, text: g.title });
    for (const f of g.fields) {
      out.push({ where: `${f.label} (label)`, text: f.label, field: null });
      out.push({ where: f.label, text: f.value, field: REFERENCE_FIELDS.find((x) => x.label === f.label)?.key });
      if (f.note) out.push({ where: `${f.label} (note)`, text: f.note });
      // The scale's credit line (2026-12-01, round 12, to-do 26): the app's own words, held to the same never list and dash rules.
      if (f.credit) out.push({ where: `${f.label} (credit)`, text: f.credit });
      if (f.care) out.push({ where: `${f.label} (care line)`, text: f.care });
    }
  }
  // The picture card's texts (2026-12-01, round 12): each a piece cut from the card's own values, held to the same never list.
  for (const t of referenceVisualTexts(card.visual)) out.push({ where: 'picture', text: t });
  return { card, out };
}

for (const r of RELATIONSHIPS) {
  const raw = REFERENCE_CARDS[r.key];
  if (!raw) continue;
  for (const f of fieldKeys) if (typeof raw[f] !== 'string' || !raw[f].trim()) say(`${r.name}: "${f}" is empty`);
  for (const f of Object.keys(raw)) if (!fieldKeys.includes(f)) say(`${r.name}: "${f}" is not a field any group shows`);
  const { card, out } = linesOf(r.key);
  for (const t of referenceVisualTexts(card.visual)) if (!fieldKeys.some((k) => raw[k].includes(t))) say(`${r.name}: the picture's "${t}" is not words of its own card`);
  if (card.key !== r.key) say(`${r.name}: the card answers for ${card.key}`);
  const shown = card.groups.map((g) => g.key);
  if (JSON.stringify(shown) !== JSON.stringify(groupKeys)) say(`${r.name}: the groups are ${shown.join(', ')}, not ${groupKeys.join(', ')}`);
  for (const g of card.groups) if (!g.fields.length) say(`${r.name}: group "${g.title}" is empty`);
  const care = card.groups.flatMap((g) => g.fields).find((f) => f.label === 'Body clues')?.care;
  if (care !== 'This is a tradition, not medical advice. If something hurts or keeps coming back, see a doctor.') say(`${r.name}: Body clues does not carry the care line word for word`);
  for (const l of out) {
    for (const p of claimProblems(l.text)) say(`${r.name}, ${l.where}: ${p}`);
    if (!(l.field && REFERENCE_BELIEF_FIELDS.includes(l.field))) for (const m of l.text.matchAll(ORDER_RE)) say(`${r.name}, ${l.where}: "${m[0]}" outside a quoted belief`);
    if (DASH_RE.test(l.text)) say(`${r.name}, ${l.where}: an em or en dash`);
    if (EMOJI_RE.test(l.text)) say(`${r.name}, ${l.where}: an emoji`);
  }
  const ease = flesch(fieldKeys.map((f) => raw[f]).join(' '));
  if (ease < 60) say(`${r.name}: reads at Flesch ${ease}, under 60`);
}

// ---------------------------------------------------------------- the band words bank (round 12)
/** Every piece of words an item holds, each with where it sits: its text, its choices, an evening card's question, a skip reason. */
const bandParts = (w) => [
  { where: 'text', text: w.text },
  ...(w.choices ?? []).map((c, i) => ({ where: `choice ${i + 1}`, text: c })),
  ...(w.follow ? [{ where: 'question for the shadow choice', text: w.follow }] : []),
  ...(w.skipReason ? [{ where: 'skip reason', text: w.skipReason }] : []),
];
/** A label (a gift word, a feeling, a marker step, a practice's name) has no stop; a sentence ends with one. */
const isBandLabel = (t) => !/[.!?…]$/.test(t);
/**
 * The founder's own words a never-list word may sit in, by key and exact text (2026-12-01, round 12, workflow C): "Which of these do you
 * carry?" is his question word for word, where "carry" is the everyday word, while the list holds it for the Dota role his table names. Only
 * this text under this key passes, and only that word: a changed stem, or "carry" anywhere else in the bank, is checked as before.
 */
const BAND_FOUNDER_WORDS = new Map([['in', { text: 'Which of these do you carry?', words: new Set(['carry']) }]]);
const founderAllows = (w, p, problem) => {
  const allowed = BAND_FOUNDER_WORDS.get(w.key);
  if (!allowed || p.where !== 'text' || p.text !== allowed.text) return false;
  const word = /^"([^"]+)" is on the never list$/.exec(problem)?.[1]?.toLowerCase();
  return Boolean(word && allowed.words.has(word));
};
// The allowance holds itself: the list still finds the word in any other line, so the Dota role stays out of every card and every line.
if (!claimProblems('Which of these do you carry?').length) say('the never list no longer finds "carry", the Dota role');
if (!claimProblems('I carry the team.').length) say('the never list no longer finds "carry" outside the founder’s own question');
/** Each step's sentences, bank by bank (`t.a`, `t.b`, `s.a`, `m.b`, `pr.a`, `sc.b` …; a stem shared by both banks goes with its step's first part). */
const bandGroups = new Map();
if (!Array.isArray(BAND_WORDS) || !BAND_WORDS.length) say('the band words bank holds no item');
for (const w of BAND_WORDS) {
  if (typeof w.text !== 'string' || !w.text.trim()) say(`band words, ${w.key}: the text is empty`);
  const group = /^(?:t|s|m|pr|sc)\.[ab](?=\.)/.exec(w.key)?.[0] ?? w.key.split('.')[0];
  for (const p of bandParts(w)) {
    if (typeof p.text !== 'string') continue;
    for (const x of claimProblems(p.text)) if (!founderAllows(w, p, x)) say(`band words, ${w.key} ${p.where}: ${x}`);
    for (const m of p.text.matchAll(ORDER_RE)) say(`band words, ${w.key} ${p.where}: "${m[0]}" (the bank quotes no belief)`);
    if (DASH_RE.test(p.text)) say(`band words, ${w.key} ${p.where}: an em or en dash`);
    if (EMOJI_RE.test(p.text)) say(`band words, ${w.key} ${p.where}: an emoji`);
    if (p.where === 'skip reason' || p.text === BAND_NEITHER) continue;
    if (isBandLabel(p.text)) {
      const words = p.text.match(/[A-Za-z][A-Za-z']*/g) ?? [];
      if (words.length > 3 || words.some((x) => syllables(x) > 3)) say(`band words, ${w.key} ${p.where}: the label "${p.text}" is longer than three words of three syllables`);
      continue;
    }
    bandGroups.set(group, [...(bandGroups.get(group) ?? []), p.text]);
  }
}
// A band's practice is only one the 7RP card already allows: its how is the card's own practice line, word for word.
for (const r of RELATIONSHIPS) {
  const how = BAND_WORDS.find((w) => w.key === `p.${r.key}.how`)?.text;
  if (how !== REFERENCE_CARDS[r.key]?.practice) say(`band words, p.${r.key}.how: not the 7RP card's own practice line ("${REFERENCE_CARDS[r.key]?.practice}")`);
}
// An evening card's stem ends on an ellipsis, which ends it as a full stop would (the formula splits only on . ! ?).
for (const [group, texts] of bandGroups) {
  const ease = flesch(texts.join(' ').replace(/…/g, '.'));
  if (ease < 60) say(`band words, ${group}: reads at Flesch ${ease}, under 60`);
}

// ---------------------------------------------------------------- the words stay in the Worker
// Every kind of file a build can serve or bundle (2026-12-01, the review: .jsx, .cjs, .mts, .cts and an .svg under public/ were never read).
const TEXT = new Set(['.ts', '.tsx', '.mts', '.cts', '.mjs', '.cjs', '.js', '.jsx', '.json', '.md', '.txt', '.html', '.css', '.csv', '.svg', '.xml', '.webmanifest']);
function walk(dir, files = []) {
  let names;
  try {
    names = readdirSync(dir);
  } catch {
    return files;
  }
  for (const n of names) {
    // A name that starts with a dot is read too (2026-12-01, the review): a module such as lib/.words.ts is bundled like any other.
    if (n === 'node_modules' || n === 'dist' || n === '.git') continue;
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, files);
    else if (TEXT.has(extname(n)) && st.size < 4_000_000) files.push(p);
  }
  return files;
}
const outside = [
  ...walk(join(ROOT, 'apps/web/src')),
  ...walk(join(ROOT, 'apps/web/public')),
  ...walk(join(ROOT, 'packages/shared/src')),
  ...walk(join(ROOT, 'scripts/seo')),
  join(ROOT, 'apps/web/index.html'),
];
/** The data module or its route by their own names (pillarReference, never the web's pillarReferenceApi; routes/pillars). Shared's tests may
 *  import other apps/api files (ladders, the funnel), never these. */
const IMPORT_RE = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]*\/(?:pillarReference|routes\/pillars)(?:\.[cm]?[jt]sx?)?)['"]/g;
/** The band words bank by its own name: no file the walk reads imports it, except shared's tests, which check it (bandWords.test.ts). Any
 *  ending a bundler resolves counts (2026-12-01, the review: `bandWords.js` reaches bandWords.ts under moduleResolution Bundler). */
const BAND_IMPORT_RE = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]*\/bandWords(?:\.[cm]?[jt]sx?)?)['"]/g;
/** Any Worker file at all (2026-12-01, the review): a route that imports the bank and is imported by a web file would put every line in a
 *  chunk under /assets/ without naming the bank, so no file the walk reads takes code from apps/api, shared's tests aside. */
const WORKER_IMPORT_RE = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]((?:[^'"]*\/)?api\/src\/[^'"]*|@kreators\/api(?:\/[^'"]*)?)['"]/g;
/**
 * The art's key lists in the seven's order would say which relationship has which element, practice or archetype (2026-12-01, the review
 * of the picture card): an object keeps its key order through a build, and the reference chunk opens with no session. So no file the walk
 * reads lists all of a list's keys, as strings or object keys, in the Worker's order (Art.tsx writes them alphabetically).
 */
const KEY_ORDER = [
  ['elements', REFERENCE_ELEMENTS],
  ['practices', REFERENCE_PRACTICES],
  ['archetype emblems', REFERENCE_EMBLEMS],
];
function keysInOrder(src, keys) {
  const seen = [];
  for (const m of src.matchAll(/['"]([a-z]+)['"]|\b([a-z]+)\s*:/g)) {
    const k = m[1] ?? m[2];
    if (keys.includes(k) && !seen.includes(k)) seen.push(k);
  }
  return seen.length === keys.length && seen.every((k, i) => k === keys[i]);
}
/** What would show a line was copied: every sentence of every value of 20 characters or more (so one lifted out of a longer value is found
 *  too), and each core archetype whole, however short (2026-11-30, round 11: whole values of 30 or more let a short value pass). */
const SENTENCE_END = /(?<=[.!?][”"’)]?)\s+/u;
/**
 * A file and a line are compared as letters and stops, not bytes or words (the verify pass, 2026-11-30: a copy with straight quotes, an HTML
 * entity, a sentence wrapped onto two lines of JSX or a word in <em> passed unseen; then its review: "one<br/>two words" read "onetwo
 * words" once the tag was taken out, so a line broken by a tag with no space round it passed too). Entities and escapes are decoded first
 * (`&rsquo;`, `&#8217;`, a \u or \x escape, and \n, \t, \r read as a space), compatibility forms are folded (NFKC: a ligature, a full-width
 * letter), case is ignored, an ellipsis is three stops, and then everything but a letter, a digit and a stop (. ! ?) is set aside, on both
 * sides: spaces, line breaks, quotes, apostrophes, commas, dashes, `{' '}`, a `+` between two strings. So whether a tag is taken out as
 * nothing or as a space stops mattering: as a space it would break a word wrapped inside a tag ("wo<em>r</em>d") and keep the stop after a
 * closing tag apart ("<em>word</em>." read "word ."), as nothing it would join two words a <br/> keeps apart; set aside on both sides,
 * neither hides a copy. A missed copy is worse than a false alarm, and a false alarm shows in scan.sh where a person can look at it. The
 * stops stay so a short line still needs its own (STOPLESS_MIN_LETTERS).
 */
/** The named entities read as what they stand for (`&amp;`, `&lt;`, `&gt;`, quotes, a space, dashes and stops; a stop stays a stop). */
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", sbquo: "'", rdquo: '"', ldquo: '"', bdquo: '"', hellip: '...', mldr: '...', period: '.', excl: '!', quest: '?', ndash: '-', mdash: '-', prime: "'" };
/** A code point an entity or an escape names, or nothing when there is no such code point (`&#99999999;`), so a bad one never stops the run. */
const char = (n) => (Number.isInteger(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
/**
 * Entities and escapes decoded (the verify pass's second review, 2026-11-30): a named entity this list does not hold reads as nothing, since
 * none is a line's own letters (`&shy;` inside a word, `&zwnj;`, `&ZeroWidthSpace;`); a \u escape is exactly four hex digits, or one to six
 * in braces, so a letter a to f after one is never taken into it. A name is looked up through the list's own keys, so `&constructor;` reads
 * as nothing too, and an escaped slash (`<\/em>`, as JSON and a script may write a closing tag) reads as a slash.
 */
function decoded(text) {
  return text
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z][a-z0-9]*));/gi, (_, dec, hex, name) => (dec ? char(Number(dec)) : hex ? char(parseInt(hex, 16)) : (Object.hasOwn(ENTITIES, name.toLowerCase()) ? ENTITIES[name.toLowerCase()] : '')))
    .replace(/\\u(?:\{([0-9a-f]{1,6})\}|([0-9a-f]{4}))/gi, (_, braced, four) => char(parseInt(braced ?? four, 16)))
    .replace(/\\x([0-9a-f]{2})/gi, (_, h) => char(parseInt(h, 16)))
    .replace(/\\\//g, '/')
    .replace(/\\[nrtvf]/g, ' ')
    .replace(/…/g, '...')
    .normalize('NFKC')
    .toLowerCase();
}
/** A stylesheet's own escapes (`\2019 `, `\65 `: a backslash, one to six hex digits and one white space after them that ends the escape). */
const cssDecoded = (text) => text.replace(/\\([0-9a-f]{1,6})(?:\r\n|[ \t\r\n\f])?/gi, (_, h) => char(parseInt(h, 16)));
/** A file's text as its own kind of file reads it: a stylesheet's escapes decoded first, anything else as it is. */
const fileText = (name, text) => (extname(name) === '.css' ? cssDecoded(text) : text);
/**
 * A tag, its attributes and all: `<em>`, `</em>`, `<br/>`, `<br />`, `<Tip word="x">`, and one whose attribute holds a > or braces
 * (`title="a > b"`, `onClick={() => { go(); }}`, `style={{ fontWeight: 600 }}`): a quoted value is read whole, and braces three deep. So a
 * quoted value or braces may hold a < too (`title="a<b"`, `icon={<Icon />}`), and such a tag goes whole with what it holds.
 */
const TAG_RE = /<\/?[A-Za-z](?:[^<>{}"']|"[^"]*"|'[^']*'|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*>/g;
/**
 * The same tag, but never one whose quoted value or braces hold a < that starts a tag or a comment (a letter, a /, a > or !-- after it):
 * a prop given JSX (`lede={<>a <em>b</em> c</>}`, `label={<span>a<br/>b</span>}`) or a string holding markup after a less-than in code is
 * not taken out whole, words and all, as TAG_RE takes it, so it stays and only the tags inside it go. A < that starts no tag
 * (`when={n < 3}`) is read like any other character, which a pattern with no < at all inside a value would not.
 */
const SHALLOW_TAG_RE = /<\/?[A-Za-z](?:[^<>{}"']|"(?:[^"<]|<(?![A-Za-z\/>]|!--))*"|'(?:[^'<]|<(?![A-Za-z\/>]|!--))*'|\{(?:[^{}<]|<(?![A-Za-z\/>]|!--)|\{(?:[^{}<]|<(?![A-Za-z\/>]|!--)|\{(?:[^{}<]|<(?![A-Za-z\/>]|!--))*\})*\})*\})*>/g;
/**
 * HTML comments taken out, words and all (a comment's `!` would put a stop in the middle of a line), in one pass with indexOf: once one is
 * never closed, none after it is, so the rest is kept as it is, and an unclosed `<!--` costs no rescan of the text after it.
 */
function withoutComments(text) {
  let out = '';
  let at = 0;
  for (;;) {
    const open = text.indexOf('<!--', at);
    const close = open < 0 ? -1 : text.indexOf('-->', open + 4);
    if (close < 0) return out + text.slice(at);
    out += text.slice(at, open);
    at = close + 3;
  }
}
/** Only a comment's marks taken out, so the words and the markup inside it keep their place. */
const COMMENT_MARK_RE = /<!--|-->/g;
/** Letters, digits and the stops that end a sentence, nothing else. */
const spelt = (text) => text.replace(/[^\p{L}\p{N}.!?]+/gu, '');
/**
 * A file's text in three forms, each spelt, and a needle found in any of them is a copy:
 * - comments taken out whole, tags by TAG_RE: a line split by a tag or a comment, even inside a word, or by a tag whose own attribute
 *   holds a tag (`<Tip content={<b>x</b>}>`);
 * - comments taken out whole, tags by SHALLOW_TAG_RE: a line inside JSX given to a prop, or in a string holding markup after a less-than
 *   in code, a comment beside a tag in it or not;
 * - everything kept: a line in a tag's attribute, such as a title or an aria-label, a line inside a comment, and a line after a less-than
 *   in code ("a<b; ... () =>" reads to both patterns as one tag and would take the string between with it).
 * And three more when it holds an HTML comment mark (in a text with none they would come out the same as the first two):
 * - only the comments' marks taken out, tags by SHALLOW_TAG_RE: a line commented out together with its tags, or the end of a line
 *   commented out, in JSX given to a prop or a string after a less-than too;
 * - only the comments' marks taken out, tags by TAG_RE: a line commented out with a tag whose own attribute holds a tag or a <;
 * - tags by SHALLOW_TAG_RE, then comments taken out whole: a line split only by a comment inside a string after a less-than in code (the
 *   comment stops the pattern there, where taken out first it would leave the string for the less-than's tag to take).
 * Any two forms that come out the same are compared once.
 */
function forms(text) {
  const d = decoded(text);
  const nc = withoutComments(d);
  const all = [spelt(nc.replace(TAG_RE, '')), spelt(nc.replace(SHALLOW_TAG_RE, '')), spelt(d)];
  if (d.includes('<!--') || d.includes('-->')) {
    const marks = d.replace(COMMENT_MARK_RE, '');
    all.push(spelt(marks.replace(SHALLOW_TAG_RE, '')), spelt(marks.replace(TAG_RE, '')), spelt(withoutComments(d.replace(SHALLOW_TAG_RE, ''))));
  }
  return [...new Set(all)];
}
/** What a card's line is looked for as: its letters and stops (a line holds no tag, so one form is enough). */
const needle = (line) => spelt(decoded(line));
/** Under this many letters a needle could be spelt by chance; none is today (2026-11-30: the shortest has 15), so a new one says so. */
const NEEDLE_MIN_LETTERS = 12;
/**
 * From this many letters a line is also looked for without the stop that ends it, so one copied as a heading, a label or a list item with no
 * full stop is found too. A shorter one keeps its stop, since without it it can be an everyday phrase (2026-11-30: of the 361 lines, only a
 * 15-letter one, a place on the body, reads as a copy that way, inside a longer sentence of a video lesson; 359 have 16 letters or more,
 * and the one core archetype under 16 is looked for without its stop as every archetype is, so only that one line keeps its stop).
 */
const STOPLESS_MIN_LETTERS = 16;
/** Each core archetype as a needle: a name, so its likeliest copy is a heading or a label, and it is looked for without its stop however short. */
const ARCHETYPES = new Set(Object.values(REFERENCE_CARDS).map((c) => needle(c.coreArchetype.trim())));
/** What a needle is looked for as in a file: itself, or without its last stop once it is long enough or is a core archetype. */
const probeOf = (n) => (ARCHETYPES.has(n) || n.replace(/[.!?]/g, '').length >= STOPLESS_MIN_LETTERS ? n.replace(/[.!?]+$/, '') : n);
/** Each needle with the line it was made from, so a problem names the line in its own words. */
const lineOf = new Map();
for (const line of [
  ...Object.values(REFERENCE_CARDS).flatMap((c) =>
    Object.values(c)
      .flatMap((v) => v.split(SENTENCE_END))
      .map((s) => s.trim())
      .filter((s) => s.length >= 20),
  ),
  ...Object.values(REFERENCE_CARDS).map((c) => c.coreArchetype.trim()),
]) {
  const n = needle(line);
  if (n.length > 0 && !lineOf.has(n)) lineOf.set(n, line);
}
/** The band words bank's lines: every sentence of 20 characters or more of a text, a choice or an evening question (round 12). A skip reason
 *  is ours, said to the founder on the words page, so it is not looked for. A line the cards already hold (a practice) stays the card's. */
const bandLines = BAND_WORDS.flatMap((w) => bandParts(w).filter((p) => p.where !== 'skip reason').map((p) => p.text))
  .flatMap((v) => v.split(SENTENCE_END))
  .map((s) => s.trim())
  .filter((s) => s.length >= 20);
/** The needles made from the bank, so a problem names where its line lives. */
const fromBank = new Set();
for (const line of bandLines) {
  const n = needle(line);
  if (n.length > 0 && !lineOf.has(n)) {
    lineOf.set(n, line);
    fromBank.add(n);
  }
}
/** Where a needle's line lives, in words. */
const whoseLine = (n) => (fromBank.has(n) ? 'the band words bank' : 'the 7RP reference');
const needles = [...lineOf.keys()];
// Every part of the bank of 20 characters or more is guarded by a needle from it.
for (const w of BAND_WORDS) {
  for (const p of bandParts(w)) {
    if (p.where !== 'skip reason' && p.text.trim().length >= 20 && !needles.some((n) => needle(p.text).includes(n))) say(`band words, ${w.key} ${p.where}: no line of it is looked for outside the Worker`);
  }
}
// Every value of 20 characters or more is guarded by a needle from it, and every core archetype by itself.
for (const [key, card] of Object.entries(REFERENCE_CARDS)) {
  for (const [field, v] of Object.entries(card)) {
    if (v.trim().length >= 20 && !needles.some((n) => needle(v).includes(n))) say(`${key}, ${field}: no line of it is looked for outside the Worker`);
  }
  if (!needles.includes(needle(card.coreArchetype))) say(`${key}: its core archetype is not looked for outside the Worker`);
}
for (const n of needles) {
  const count = n.replace(/[.!?]/g, '').length;
  if (count < NEEDLE_MIN_LETTERS) say(`a line of ${whoseLine(n)} is looked for as only ${count} letters ("${lineOf.get(n)}"), which other words could spell`);
}
const probes = new Map(needles.map((n) => [n, probeOf(n)]));
/** The needles a file's text holds, compared as letters and stops in each of its forms. */
const copiedIn = (src) => {
  const all = forms(src);
  return needles.filter((n) => {
    const p = probes.get(n);
    return all.some((f) => f.includes(p));
  });
};
/** Whether a text holds a line made for the self-check (never a card's), compared the same way. */
const holds = (src, line) => {
  const p = probeOf(needle(line));
  return forms(src).some((f) => f.includes(p));
};
// The comparison holds itself: each way of copying a line planted below must be found (a change that weakens one fails the scan here;
// docs/DECISIONS.md lists the ways it still misses). They came with the verify pass of 2026-11-30 and the reviews after it, and are grouped by what they hold.
{
  const lines = Object.values(REFERENCE_CARDS).flatMap((c) => Object.values(c).flatMap((v) => v.split(SENTENCE_END)).map((x) => x.trim()));
  const curly = lines.find((l) => l.length >= 20 && /’/.test(l) && l.split(' ').length > 4);
  const quoted = lines.find((l) => l.length >= 22 && /^[“"]/.test(l));
  const plain = lines.find((l) => l.length >= 30 && /^[A-Za-z]/.test(l) && /[.!?]$/.test(l) && l.split(' ').length > 5);
  const ws = plain ? plain.split(' ') : [];
  const head = ws.slice(0, 3).join(' ');
  const tail = ws.slice(3).join(' ');
  // The first word past the first that starts with four letters or more, its third letter in a tag ("wo<em>r</em>d").
  const at = ws.findIndex((x, i) => i >= 1 && /^[A-Za-z]{4,}/.test(x));
  const cut = at > 0 && ws.map((x, i) => (i === at ? `${x.slice(0, 2)}<em>${x.slice(2, 3)}</em>${x.slice(3)}` : x)).join(' ');
  // The same word with a mark put after its second letter, or its third letter written as a stylesheet escape ("wo\72 d") or a \x one.
  const inWord = (mark) => at > 0 && ws.map((x, i) => (i === at ? `${x.slice(0, 2)}${mark}${x.slice(2)}` : x)).join(' ');
  const cssWord = at > 0 && ws.map((x, i) => (i === at ? `${x.slice(0, 2)}\\${x.charCodeAt(2).toString(16)} ${x.slice(3)}` : x)).join(' ');
  const xWord = at > 0 && ws.map((x, i) => (i === at ? `${x.slice(0, 2)}\\x${x.charCodeAt(2).toString(16)}${x.slice(3)}` : x)).join(' ');
  // The last word in a tag, closed right before its full stop ("<em>word</em>.").
  const last = plain && `${ws.slice(0, -1).join(' ')} <em>${ws.at(-1).slice(0, -1)}</em>${ws.at(-1).slice(-1)}`;
  // The third word in a tag whose attribute is given.
  const tagged = (open, close) => plain && `<p>${ws.slice(0, 2).join(' ')} ${open}${ws[2]}${close} ${ws.slice(3).join(' ')}</p>`;
  // A line with a word whose second letter is a to f, a soft hyphen escaped before that letter (a \u escape of five hex digits took it).
  const hexed = lines.find((l) => l.length >= 30 && /[.!?]$/.test(l) && / [A-Za-z][a-fA-F]/.test(l));
  // A line past ASCII written as JSON writes it with every such letter escaped, best one whose next letter is a hex digit.
  const wide = lines.find((l) => l.length >= 20 && /[^\x00-\x7f][0-9A-Fa-f]/.test(l)) ?? lines.find((l) => l.length >= 20 && /[^\x00-\x7f]/.test(l));
  // A line with an f before an i or an l, written with its ligature.
  const ligated = lines.find((l) => l.length >= 20 && /f[il]/.test(l));
  // The shortest core archetype: a name, copied as a heading with no stop.
  const archetype = [...ARCHETYPES].sort((a, b) => a.length - b.length)[0];
  const tries = [
    curly && { what: 'straight quotes', src: `const a = '${curly.replace(/’/g, "\\'")}';` },
    curly && { what: 'HTML entities', src: `<p>${curly.replace(/’/g, '&rsquo;')}</p>` },
    plain && { what: 'two lines of JSX', src: `<p>\n  ${head}\n  ${tail}\n</p>` },
    plain && { what: 'a word in a tag', src: `<p>${ws.map((x, i) => (i === 2 ? `<em>${x}</em>` : x)).join(' ')}</p>` },
    quoted && { what: 'a quoted line without its quote marks', src: `const b = '${quoted.replace(/^[“"]|[”"]$/g, '').replace(/'/g, "\\'")}';` },
    plain && { what: 'a line break tag with no space round it (<br/>)', src: `<p>${head}<br/>${tail}</p>` },
    plain && { what: 'a line break tag with no space round it (<br />)', src: `<p>${head}<br />${tail}</p>` },
    cut && { what: 'a tag inside a word', src: `<p>${cut}</p>` },
    last && { what: 'a tag closed right before the full stop', src: `<p>${last}</p>` },
    plain && { what: 'a tag’s attribute', src: `<span title="${plain}" />` },
    plain && { what: 'a less-than earlier in the code', src: `const ok = a<b; const s = '${plain}'; const f = () => ok;` },
    plain && { what: 'an escaped line break in a string', src: `const c = '${head}\\n${tail}';` },
    plain && { what: 'two strings joined in code', src: `const d = '${head} ' +\n  '${tail}';` },
    plain && { what: 'no full stop, as a heading', src: `<h2>${plain.replace(/[.!?]+$/, '')}</h2>` },
    plain && { what: 'a tag whose attribute holds an arrow, over several lines', src: `<p>\n  ${ws.slice(0, 2).join(' ')}{' '}\n  <button\n    type="button"\n    onClick={() => { go(); }}\n  >\n    ${ws[2]}\n  </button>{' '}\n  ${ws.slice(3).join(' ')}\n</p>` },
    plain && { what: 'a quoted attribute that holds a >', src: tagged('<span title="a > b">', '</span>') },
    plain && { what: 'braces three deep in an attribute', src: tagged('<button onClick={() => { if (open) { close(); } }}>', '</button>') },
    plain && { what: 'a style attribute in double braces', src: tagged('<span style={{ fontWeight: 600 }}>', '</span>') },
    plain && { what: 'an HTML comment inside the line', src: `<p>${head}<!-- a note -->${tail}</p>` },
    hexed && { what: 'a \\u escape right before a letter a to f', src: `const e = '${hexed.replace(/ ([A-Za-z])([a-fA-F])/, ' $1\\u00ad$2').replace(/'/g, "\\'")}';` },
    cut && { what: 'a \\u escape in braces with two hex digits', src: `const g = '${inWord('\\u{ad}')}';` },
    wide && { what: 'every letter past ASCII written as a \\u escape', src: JSON.stringify({ line: wide }).replace(/[^\x00-\x7f]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`) },
    cut && { what: 'a named entity the list does not hold (&shy;)', src: `<p>${inWord('&shy;')}</p>` },
    cut && { what: 'a named entity that is a key of every object (&constructor;)', src: `<p>${inWord('&constructor;')}</p>` },
    plain && { what: 'an entity or an escape with no such code point', src: `<p>${head}&#99999999;&#x110000;\\u{110000}${tail}</p>` },
    xWord && { what: 'a \\x escape in a string', src: `const x = '${xWord}';` },
    plain && { what: 'a closing tag written with an escaped slash', file: 'plant.json', src: JSON.stringify({ html: `${ws.slice(0, 2).join(' ')} <em>${ws[2]}</em> ${ws.slice(3).join(' ')}` }).replace(/<\//g, '<\\/') },
    cssWord && { what: 'a stylesheet escape in a .css file', file: 'plant.css', src: `.plant::after { content: "${cssWord}"; }` },
    ligated && { what: 'a ligature', src: `<p>${ligated.replace(/f([il])/, (_, x) => (x === 'i' ? '\uFB01' : '\uFB02'))}</p>` },
    plain && { what: 'capital letters', src: `<h2>${plain.toUpperCase()}</h2>` },
    archetype && { what: 'a core archetype as a heading with no full stop', src: `<h3>${lineOf.get(archetype).replace(/[.!?]+$/, '')}</h3>` },
    // JSX given to a prop: TAG_RE takes the whole tag out with it, so only the shallow forms keep its words. A tag inside it may have a
    // quoted value that holds a > or a < that starts no tag, and a function given to a prop may return markup, up to three braces deep.
    plain && { what: 'a tag inside JSX given to a prop', src: `<Section title="x" lede={<>${head}<span className="hidden sm:inline"> ${tail}</span></>} />` },
    plain && { what: 'JSX given to a prop, a word in a tag', src: `<Fold title="x" hint={<>${ws.slice(0, 2).join(' ')} <em>${ws[2]}</em> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'JSX given to a prop over several lines, a line break tag', src: `<Section\n  title="x"\n  lede={\n    <>\n      ${head}\n      <br />\n      ${tail}\n    </>\n  }\n/>` },
    plain && { what: 'JSX given to a prop over several lines, a word in a tag', src: `<Card\n  lede={\n    <>\n      ${ws.slice(0, 2).join(' ')}{' '}\n      <Word>${ws[2]}</Word> ${ws.slice(3).join(' ')}\n    </>\n  }\n/>` },
    plain && { what: 'a tag given to a prop, a line break inside it', src: `<Toggle label={<span>${head}<br/>${tail}</span>} on={x} />` },
    plain && { what: 'JSX given to a prop, a tag whose attribute holds an arrow', src: `<Fold hint={<>${ws.slice(0, 2).join(' ')} <button type="button" onClick={() => { go(); }}>${ws[2]}</button> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'JSX given to a prop, a tag whose attribute holds a less-than', src: `<Fold hint={<>${ws.slice(0, 2).join(' ')} <button disabled={left < 1}>${ws[2]}</button> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'JSX given to a prop, a tag whose quoted attribute holds a >', src: `<Fold hint={<>${ws.slice(0, 2).join(' ')} <span title="a > b">${ws[2]}</span> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'JSX given to a prop, a tag whose single-quoted attribute holds a >', src: `<Fold hint={<>${ws.slice(0, 2).join(' ')} <span data-x='a > b'>${ws[2]}</span> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'JSX given to a prop, a quoted attribute holding a <! that starts no comment', src: `<Fold hint={<>${ws.slice(0, 2).join(' ')} <span title="a<!b">${ws[2]}</span> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'JSX given to a prop, a quoted attribute holding a < that starts no tag', src: `<Fold hint={<>${ws.slice(0, 2).join(' ')} <span title="a < b">${ws[2]}</span> ${ws.slice(3).join(' ')}</>} />` },
    plain && { what: 'a function given to a prop that returns markup', src: `<List render={(x) => { return <p>${head}<br/>${tail}</p>; }} />` },
    plain && { what: 'a function given to a prop, markup three braces deep', src: `<List render={(x) => { if (x) { return <p>${head}<br/>${tail}</p>; } }} />` },
    // Markup in a string after a less-than in code: TAG_RE reads the less-than as a tag that takes the string with it, so only the shallow
    // forms keep its words; a comment in the string is taken out whole before the tags, or after them when the string holds no tag.
    plain && { what: 'a less-than earlier in the code, then a tag inside a string', src: `const ok = a<b; const html = '${head}<br/>${tail}'; const f = () => ok;` },
    plain && { what: 'a less-than in a condition, then a word in a tag inside a string', src: `if (i<n) html = "${ws.slice(0, 2).join(' ')} <em>${ws[2]}</em> ${ws.slice(3).join(' ')}"; const f = (x) => x;` },
    plain && { what: 'a less-than in a ternary, then markup in a string', src: `const h = (a, b) => (a<b ? '<p>${head}<br/>${tail}</p>' : '');\nconst k = () => 1;` },
    plain && { what: 'a less-than earlier in the code, then a comment inside a string', src: `const ok = a<b; const html = '<p>${head}<!-- a note -->${tail}</p>'; const f = () => ok;` },
    plain && { what: 'a less-than earlier in the code, then only a comment inside a string', src: `const ok = a<b; const html = '${head}<!-- a note -->${tail}'; const f = () => ok;` },
    plain && { what: 'a less-than earlier in the code, then a string holding a tag with braces three deep', src: `const ok = a<b; const h = "${ws.slice(0, 2).join(' ')} <button onClick={() => { if (x) { y(); } }}>${ws[2]}</button> ${ws.slice(3).join(' ')}"; const f = () => ok;` },
    plain && { what: 'a less-than earlier in the code, then a string closing a tag that another string opens', src: `const ok = a<b; const html = open + '${head}</em> ${tail}'; const f = () => ok;` },
    // Markup commented out with its tags, or the end of a line: only the comment's marks go, then the tags by either pattern (by the
    // shallow one in JSX given to a prop or a string after a less-than, by TAG_RE where a tag's own attribute holds a tag or a <).
    plain && { what: 'a line commented out with its tags', file: 'plant.html', src: `<!--\n<p>${head}<br>${tail}</p>\n-->` },
    plain && { what: 'a line commented out with a word in a tag', file: 'plant.md', src: `Notes\n<!-- ${ws.slice(0, 2).join(' ')} <em>${ws[2]}</em> ${ws.slice(3).join(' ')} -->\n` },
    plain && { what: 'the end of a line commented out', file: 'plant.html', src: `<p>${head}<!-- ${tail} --></p>` },
    plain && { what: 'JSX given to a prop, the end of its line commented out', src: `<Fold hint={<>${head}<!-- ${tail} --></>} />` },
    plain && { what: 'a less-than earlier in the code, then markup in a string, the end of its line commented out', src: `const ok = a<b; const html = '<p>${head}<!-- ${tail} --></p>'; const f = () => ok;` },
    plain && { what: 'a line commented out with a tag whose quoted attribute holds a <', file: 'plant.html', src: `<!--\n<p>${ws.slice(0, 2).join(' ')} <span title="a<b">${ws[2]}</span> ${ws.slice(3).join(' ')}</p>\n-->` },
    plain && { what: 'a line commented out with a tag whose attribute holds a tag', file: 'plant.md', src: `Notes\n<!-- ${ws.slice(0, 2).join(' ')} <Tip content={<b>see</b>}>${ws[2]}</Tip> ${ws.slice(3).join(' ')} -->\n` },
    plain && { what: 'the end of a line commented out, with a tag whose attribute holds a tag', file: 'plant.html', src: `<p>${head}<!-- <Tip content={<b>see</b>}>${ws[3]}</Tip> ${ws.slice(4).join(' ')} --></p>` },
    // A comment inside a line: an empty one, which every form but the one that keeps everything takes out; two in one line, one of them empty, which only
    // taking each out whole reads right; and one that holds part of a tag in JSX given to a prop, taken out whole before the tags.
    plain && { what: 'an empty HTML comment inside the line', file: 'plant.html', src: `<p>${head}<!---->${tail}</p>` },
    plain && { what: 'an empty HTML comment and another one in the same line', file: 'plant.html', src: `<p>${head}<!---->${ws[3]} <!-- a note -->${ws.slice(4).join(' ')}</p>` },
    plain && { what: 'JSX given to a prop, a part of a tag commented out inside the line', src: `<Fold hint={<>${head}<!-- <b -->${tail}</>} />` },
    // A tag whose own attribute holds a tag or a <: the shallow pattern leaves it, so only TAG_RE takes it out, with braces three deep or a
    // quoted value that holds a > beside it.
    plain && { what: 'an abrupt comment (<!-->) before a later comment end', file: 'plant.html', src: `<p>${head}<!-->x--><br/>${tail}</p>` },
    plain && { what: 'a less-than earlier in the code, then a string holding <> right before a >', src: `const ok = a<b; const s = '<>' + '${head}'><br/>${tail}` },
    plain && { what: 'a tag whose attribute holds a tag', src: tagged('<Tip content={<b>see</b>}>', '</Tip>') },
    plain && { what: 'a tag whose prop is given JSX round a word', src: tagged('<button type="button" onClick={() => go()} icon={<Icon name="x" />}>', '</button>') },
    plain && { what: 'a quoted attribute that holds a <', src: tagged('<span title="a<b">', '</span>') },
    plain && { what: 'a tag whose attribute holds a tag and braces three deep', src: tagged('<Tip content={<b>see</b>} onClick={() => { if (a) { go(); } }}>', '</Tip>') },
    plain && { what: 'a tag whose attribute holds a tag, beside a quoted attribute that holds a >', src: tagged('<Tip content={<b>see</b>} title="a > b">', '</Tip>') },
  ].filter(Boolean);
  if (tries.length < 69) say('the copy check found no card line to test itself on');
  if (plain && needle(plain).replace(/[.!?]/g, '').length < STOPLESS_MIN_LETTERS) say('the copy check’s own line is too short to test a copy with no full stop');
  // Lines made here, never a card's, so these hold whatever the cards say. A stop written as a named entity is still a stop: a line of 15
  // letters keeps its stop, so `&period;` read as nothing would hide it, and `&mldr;`, `&quest;` and `&excl;` sit inside it.
  if (!holds('<p>Aaaa&mldr; bbbb&quest; cccc&excl; ddd&period;</p>', 'Aaaa... bbbb? cccc! ddd.')) say('the copy check no longer reads a stop written as a named entity (&period;, &excl;, &quest;, &mldr;)');
  // And a short line keeps its stop: the everyday phrase it spells, in a sentence of its own, is not a copy. Fifteen letters, the length of
  // the line that read as a copy without its stop (STOPLESS_MIN_LETTERS); a core archetype is looked for without its stop on purpose, so it
  // is never the line this tries.
  if (holds('<p>Aaaa bbbb cccc ddd on a page.</p>', 'Aaaa bbbb cccc ddd.')) say('the copy check now finds a short line without its full stop, an everyday phrase');
  if (!holds('<h2>Aaaa bbbb cccc dddd</h2>', 'Aaaa bbbb cccc dddd.')) say('the copy check no longer finds a line of 16 letters copied as a heading with no full stop');
  // The same with a card's own short line, while the cards hold one, and that line with its stop written as an entity.
  const short = needles.find((n) => /[.!?]$/.test(n) && !ARCHETYPES.has(n) && n.replace(/[.!?]/g, '').length < STOPLESS_MIN_LETTERS);
  if (short) {
    const line = lineOf.get(short);
    if (copiedIn(`<p>${line.replace(/[.!?][”"’)]*$/, '')} on a page.</p>`).includes(short)) say('the copy check now finds a card’s short line without its full stop, an everyday phrase');
    tries.push({ what: 'a stop written as a named entity (&period;)', src: `<p>${line.replace(/[.!?](?=[”"’)]*$)/, (m) => ({ '.': '&period;', '!': '&excl;', '?': '&quest;' })[m])}</p>` });
  }
  for (const t of tries) {
    let found;
    try {
      found = copiedIn(fileText(t.file ?? 'plant.tsx', t.src)).length > 0;
    } catch (e) {
      say(`the copy check stopped on a line copied with ${t.what} (${e.message})`);
      continue;
    }
    if (!found) say(`the copy check no longer finds a line copied with ${t.what}`);
  }
  // An unclosed <!-- costs no rescan of the text after it (withoutComments): 400 KB of them read in a few milliseconds, where a pattern that
  // rescans from each one took several seconds (about seven on the round-11 machine), growing with the square of the length up to the 4 MB a file may have.
  const t0 = performance.now();
  copiedIn('<!--'.repeat(100_000));
  const ms = performance.now() - t0;
  if (ms > 1000) say(`the copy check took ${Math.round(ms)} ms on 400 KB of unclosed HTML comments, which it reads in a few milliseconds`);
}
// Each kind of the band words bank is guarded as the rest (2026-12-01, round 12, workflow C): a line of each new kind, planted in a screen's
// markup in capitals with a word in a tag, is found. A kind with no line of 20 characters or more says so, since nothing would guard it.
for (const prefix of ['pr', 'sc', 'bl', 'd', 'in', 'ji']) {
  const w = BAND_WORDS.find((x) => x.key.split('.')[0] === prefix && typeof x.text === 'string' && x.text.length >= 20);
  if (!w) {
    say(`band words: no line of the "${prefix}" kind is 20 characters or more, so the copy check cannot test it`);
    continue;
  }
  const ws = w.text.toUpperCase().split(' ');
  const src = `<p>${ws.slice(0, 2).join(' ')} <em>${ws[2] ?? ''}</em> ${ws.slice(3).join(' ')}</p>`;
  if (!copiedIn(fileText('plant.tsx', src)).length) say(`the copy check no longer finds a line of the band words bank's "${prefix}" kind (${w.key}) copied into a screen`);
}
for (const file of outside) {
  let src;
  try {
    src = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const rel = relative(ROOT, file);
  for (const m of src.matchAll(IMPORT_RE)) say(`${rel} imports ${m[1]}: the 7RP reference stays in the Worker`);
  if (!/\.test\.ts$/.test(file)) for (const m of src.matchAll(BAND_IMPORT_RE)) say(`${rel} imports ${m[1]}: the band words bank stays in the Worker`);
  if (!/\.test\.ts$/.test(file)) for (const m of src.matchAll(WORKER_IMPORT_RE)) say(`${rel} imports ${m[1]}: a file of the web app, shared or the site's build takes no Worker code`);
  if (!/\.test\.ts$/.test(file)) for (const [what, keys] of KEY_ORDER) if (keysInOrder(src, keys)) say(`${rel} lists the 7RP card's ${what} in the seven's order: write them in another order, such as alphabetical`);
  let found;
  try {
    found = copiedIn(fileText(file, src));
  } catch (e) {
    say(`${rel} could not be compared with the 7RP reference (${e.message})`);
    continue;
  }
  for (const n of found) {
    const v = lineOf.get(n);
    say(`${rel} holds a line of ${whoseLine(n)} ("${v.slice(0, 40)}${v.length > 40 ? '…' : ''}"): it stays in the Worker`);
  }
}

if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
