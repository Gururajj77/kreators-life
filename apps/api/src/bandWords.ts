import type { RelationshipKey } from '@kreators/shared';

/**
 * The band finder's words bank (2026-12-01, round 12; the founder approved the plan with "basically apply your suggestions"). Every word the
 * band finder, its reveal, the marker inside a band, the 7RP card's See it pick, the routine's practice and the Journal's morning and evening
 * cards show, in one place. The seven relationships are the seven bands, bottom to top: Servitude (red), Friends (orange), Family (yellow),
 * Love (green), Yourself (blue), Teachers (indigo), Faith (violet).
 *
 * The words are our own, written from his table (The Relationship Method + 7RP + OS Table, V3.0, copyright FyndFlow by BrandingBum, "Do not
 * Share elsewhere"): each item names the column it came from in `from`, in his own column names, so the words page (Admin, Band finder) can
 * show him the cell beside every line. A set line is written from a cell only its band's row holds (the notes for round 12 say which cell
 * and why no other row says it), about the band's theme in any part of life, so nobody needs a partner, a child, a teacher or a faith to
 * see themselves in it; Teachers' and Faith's lines come from what only they hold (outside authority, chasing signs, learning left unused;
 * image, approval and meaning), never despair, so someone in despair does not recognise themselves at the top. Bank b says each snag of
 * bank a another way. Nothing here claims anything: no practice, sound or habit is said to heal, cure or change the body (the reference
 * check's never list), and every practice is one the 7RP card already allows.
 *
 * Workflow C (2026-12-01, the founder's asks of that day, "mix and match more types of questions to be more decisive", "questions that directly
 * answer how or where a person operates most of the time and where they feel stuck", "what about insecurities and probable questions list
 * generated for journals") added six kinds, 83 items (378 in all): `pr` this or that (two snag lines a band a bank, other snags than its set
 * lines), `sc` one core line a band a bank for a five-step scale, `bl` each band's one plain line (its theme, never a snag), `d.days` and
 * `d.stuck` his two direct questions word for word, `in` what you carry (two insecurities a band, from his Emotional Block and Core Illusion
 * cells, and its two stems) and `ji` one journal question for each carried line. The stems of the finder's questions live only here.
 *
 * Where it may be read: only by someone signed in, through a session route (no-store) that sends a key's words, never through a web chunk
 * (a file under /assets/ opens with no session), packages/shared, the public site and its .md copies, llms.txt, public Help, an email, an
 * inbox note's words, a log line, the export or AI chat. What a person picks is stored by key, never by its words. The keys follow
 * BAND-SPEC section 4 so the finder in shared, the words page and the Journal agree. Family's prompts about limits carry `safety: 'family'`:
 * the route sets the card's REFERENCE_FAMILY_SAFETY (pillarReference.ts) beside them. scripts/reference/check.mjs holds the never list, the
 * dashes, the readability and that no line of it is copied outside the Worker; packages/shared/src/bandWords.test.ts holds the key scheme.
 *
 * It imports nothing at run time (the check loads it with Node's strip-types).
 */

/** His column names, as the table writes them, and the other sources a line can come from. */
export const BAND_SOURCES = [
  'Affirmation',
  'Backstory Narrative',
  'Body Clues',
  'Core Illusion',
  'Core Purpose (Why This Matters)',
  'Core Shadow / Sin',
  'Emotion Transformed',
  'Emotional Block',
  'Healing Practice',
  'Illusion Explained',
  'Inclusion Pattern',
  'Inner Child Pattern',
  'Jung Archetype Traits',
  'Jung Primary Archetype',
  'Key Energy',
  'Primary Emotion / Energy',
  'Reverse Logics',
  'Rewrite / Recode Pathway',
  'Temptation / Interference (Shadow Symptom)',
  'Triggered Emotion',
  "What 'They' Reveal To You",
  'What it means?',
  // His five morning and five night questions, from the same document.
  'Morning questions',
  'Night questions',
  // A question's frame that holds no cell of the table (the finder's stems).
  'Our own words',
] as const;
export type BandSource = (typeof BAND_SOURCES)[number];

/** The evening card's third choice, the same on every evening prompt. */
export const BAND_NEITHER = 'Neither.';

export interface BandWord {
  key: string;
  /** The band the item belongs to, or null for a stem every band shares. */
  band: RelationshipKey | null;
  text: string;
  /** His column (or columns) it was written from, for the words page. */
  from: readonly BandSource[];
  /** A prompt's choices: a morning card's three, an evening card's light, shadow and Neither (the light first). */
  choices?: readonly [string, string, string];
  /** An evening card's question for the shadow choice. */
  follow?: string;
  /** Family's prompts about limits: the route sets Family's safety line beside it. */
  safety?: 'family';
  /** One of his ten questions left out (business words), with the reason, so the words page shows it. Never offered to anyone. */
  skip?: true;
  skipReason?: string;
}

/** The steps of the band finder and the cards, in the order the words page groups them, with the key prefix of each. */
export const BAND_WORD_STEPS = [
  { key: 'sets', prefix: 't', title: 'Sets of three, most and least like you' },
  { key: 'words', prefix: 'w', title: 'How a good friend would describe you' },
  // Workflow C (2026-12-01, the founder: "mix and match more types of questions", "questions that directly answer how or where a person
  // operates most of the time and where they feel stuck", "what about insecurities and probable questions list generated for journals").
  { key: 'pairs', prefix: 'pr', title: 'This or that' },
  { key: 'situation', prefix: 's', title: 'A real situation' },
  { key: 'scale', prefix: 'sc', title: 'How much a line sounds like you' },
  { key: 'bands', prefix: 'bl', title: 'The seven bands, one plain line each' },
  { key: 'direct', prefix: 'd', title: 'Where you spend your days, and where you feel stuck' },
  { key: 'carry', prefix: 'in', title: 'What you carry' },
  { key: 'feelings', prefix: 'f', title: 'The feeling that comes up most' },
  { key: 'marker', prefix: 'm', title: 'Where you sit inside your band' },
  { key: 'reveal', prefix: 'r', title: 'The reveal' },
  { key: 'card', prefix: 'c', title: 'The 7RP card’s See it pick' },
  { key: 'practice', prefix: 'p', title: 'The band’s practice' },
  { key: 'morning', prefix: 'jm', title: 'The Journal’s morning card' },
  { key: 'evening', prefix: 'je', title: 'The Journal’s evening card' },
  { key: 'questions', prefix: 'jq', title: 'His ten questions, shortened' },
  { key: 'carryQuestions', prefix: 'ji', title: 'Your questions, from what you carry' },
] as const;
export type BandWordStep = (typeof BAND_WORD_STEPS)[number]['key'];

/** The step a key belongs to, from its first part (`t.a.3.parent_child` is a set line), or null for a key of no step. */
export function bandWordStep(key: string): BandWordStep | null {
  const head = key.split('.')[0];
  return BAND_WORD_STEPS.find((s) => s.prefix === head)?.key ?? null;
}

const SL: RelationshipKey = 'servant_leader';
const FR: RelationshipKey = 'friendship';
const FA: RelationshipKey = 'parent_child';
const LO: RelationshipKey = 'lover_partner';
const YO: RelationshipKey = 'self';
const TE: RelationshipKey = 'guru';
const FT: RelationshipKey = 'divine';

const BACKSTORY = 'Backstory Narrative';
const SHADOW = 'Temptation / Interference (Shadow Symptom)';
const TRIGGERED = 'Triggered Emotion';
const BLOCK = 'Emotional Block';
const CORE_SHADOW = 'Core Shadow / Sin';
const ILLUSION = 'Core Illusion';
const ILLUSION_EXPLAINED = 'Illusion Explained';
const REVEAL = "What 'They' Reveal To You";
const REVERSE = 'Reverse Logics';
const RECODE = 'Rewrite / Recode Pathway';
const MEANS = 'What it means?';
const PRIMARY = 'Primary Emotion / Energy';
const TRANSFORMED = 'Emotion Transformed';
const INCLUSION = 'Inclusion Pattern';
const PURPOSE = 'Core Purpose (Why This Matters)';
const AFFIRMATION = 'Affirmation';
const PRACTICE = 'Healing Practice';
const INNER_CHILD = 'Inner Child Pattern';
const KEY_ENERGY = 'Key Energy';
const OURS = 'Our own words';

/** The evening card's choices: the light side, the shadow side, then Neither. */
const ev = (light: string, shadow: string): readonly [string, string, string] => [light, shadow, BAND_NEITHER];

export const BAND_WORDS: readonly BandWord[] = [
  // ------------------------------------------------------------------ Sets of three, bank a (the first check, and every other check)
  // Set 1: red, orange, green.
  { key: 't.a.1.servant_leader', band: SL, text: 'If I stop for a moment, I fear things will fall apart.', from: [BACKSTORY, TRIGGERED] },
  { key: 't.a.1.friendship', band: FR, text: 'I become a slightly different person with each group I’m in.', from: [BACKSTORY, SHADOW] },
  { key: 't.a.1.lover_partner', band: LO, text: 'When I love someone, I lose sight of what I want.', from: [BACKSTORY] },
  // Set 2: orange, yellow, blue.
  { key: 't.a.2.friendship', band: FR, text: 'I check how I’m doing by comparing myself with others.', from: [TRIGGERED] },
  { key: 't.a.2.parent_child', band: FA, text: 'I keep my needs small so I’m not too much for anyone.', from: [BACKSTORY] },
  { key: 't.a.2.self', band: YO, text: 'I know what I think, but I often keep it to myself.', from: [BLOCK] },
  // Set 3: yellow, green, indigo.
  { key: 't.a.3.parent_child', band: FA, text: 'When I don’t get my way, I lose my temper more than I’d like.', from: [BLOCK, PRIMARY] },
  { key: 't.a.3.lover_partner', band: LO, text: 'When someone gets really close, part of me pulls back.', from: [REVEAL, SHADOW] },
  { key: 't.a.3.guru', band: TE, text: 'I wait for someone wiser to tell me what’s right.', from: [BACKSTORY] },
  // Set 4: green, blue, violet.
  { key: 't.a.4.lover_partner', band: LO, text: 'An old hurt still shapes how I let people in.', from: [BLOCK] },
  { key: 't.a.4.self', band: YO, text: 'Even when I do well, I half expect to be found out.', from: [CORE_SHADOW] },
  { key: 't.a.4.divine', band: FT, text: 'I often wonder what my days are really adding up to.', from: [BLOCK] },
  // Set 5: blue, indigo, red.
  { key: 't.a.5.self', band: YO, text: 'I keep busy so I don’t have to sit with myself.', from: [BACKSTORY] },
  { key: 't.a.5.guru', band: TE, text: 'I read and learn a lot, but rarely put it to use.', from: [RECODE] },
  { key: 't.a.5.servant_leader', band: SL, text: 'I’m in survival mode most of the time, with no space to think long term.', from: [PRIMARY, MEANS] },
  // Set 6: indigo, violet, orange.
  { key: 't.a.6.guru', band: TE, text: 'I look for signs to tell me which way to go.', from: [SHADOW] },
  { key: 't.a.6.divine', band: FT, text: 'I care a lot about how my life looks to others.', from: [SHADOW] },
  { key: 't.a.6.friendship', band: FR, text: 'If someone goes quiet on me, I wonder what I did wrong.', from: [BACKSTORY, SHADOW] },
  // Set 7: violet, red, yellow.
  { key: 't.a.7.divine', band: FT, text: 'I lean on praise from others to feel I’m doing all right.', from: [SHADOW] },
  { key: 't.a.7.servant_leader', band: SL, text: 'I put off starting, then race to catch up.', from: [SHADOW] },
  { key: 't.a.7.parent_child', band: FA, text: 'When others decide things for me, I feel I have no say.', from: [BLOCK] },

  // ------------------------------------------------------------------ Sets of three, bank b (the same snags, said another way)
  { key: 't.b.1.servant_leader', band: SL, text: 'So much depends on me that I can’t really switch off.', from: [TRIGGERED, BACKSTORY] },
  { key: 't.b.1.friendship', band: FR, text: 'I change how I act to match whoever is around me.', from: [SHADOW, BACKSTORY] },
  { key: 't.b.1.lover_partner', band: LO, text: 'When I get close to someone, my own plans slowly fade.', from: [BACKSTORY] },
  { key: 't.b.2.friendship', band: FR, text: 'When someone does well, I quietly measure myself against them.', from: [TRIGGERED] },
  { key: 't.b.2.parent_child', band: FA, text: 'I play down what I need so I’m not a burden.', from: [BACKSTORY] },
  { key: 't.b.2.self', band: YO, text: 'My honest opinion often stays unsaid.', from: [BLOCK] },
  { key: 't.b.3.parent_child', band: FA, text: 'If someone stands in the way of what I want, I snap at them.', from: [BLOCK, PRIMARY] },
  { key: 't.b.3.lover_partner', band: LO, text: 'Being truly open with someone makes me want to change the subject.', from: [SHADOW, REVEAL] },
  { key: 't.b.3.guru', band: TE, text: 'Before a big choice, I look for an expert to give me the answer.', from: [BACKSTORY] },
  { key: 't.b.4.lover_partner', band: LO, text: 'Someone who hurt me long ago still affects who I let in.', from: [BLOCK] },
  { key: 't.b.4.self', band: YO, text: 'I feel like a beginner, even at things I’m good at.', from: [CORE_SHADOW] },
  { key: 't.b.4.divine', band: FT, text: 'I keep searching for a deeper purpose to my days.', from: [BLOCK] },
  { key: 't.b.5.self', band: YO, text: 'A quiet evening alone makes me reach for something to do.', from: [BACKSTORY] },
  { key: 't.b.5.guru', band: TE, text: 'I collect courses and books, but little of it shows in my days.', from: [RECODE] },
  { key: 't.b.5.servant_leader', band: SL, text: 'Most days I’m just getting by, with no room to plan ahead.', from: [MEANS, PRIMARY] },
  { key: 't.b.6.guru', band: TE, text: 'I hunt for clues that point me the right way.', from: [SHADOW] },
  { key: 't.b.6.divine', band: FT, text: 'I put effort into seeming polished, and it never feels like enough.', from: [SHADOW] },
  { key: 't.b.6.friendship', band: FR, text: 'I reread my messages, afraid they came across badly.', from: [BACKSTORY, SHADOW] },
  { key: 't.b.7.divine', band: FT, text: 'A compliment lifts me for a day, then I need the next one.', from: [SHADOW] },
  { key: 't.b.7.servant_leader', band: SL, text: 'I pick the easy, comfy option and leave the real task for later.', from: [SHADOW] },
  { key: 't.b.7.parent_child', band: FA, text: 'Big choices about my life often get made without me.', from: [BLOCK] },

  // ------------------------------------------------------------------ How a good friend would describe you: each band's gift, a compliment
  { key: 'w', band: null, text: 'How would a good friend describe you?', from: [OURS] },
  { key: 'w.servant_leader', band: SL, text: 'Reliable', from: ['Key Energy'] },
  { key: 'w.friendship', band: FR, text: 'Playful', from: [PRIMARY] },
  { key: 'w.parent_child', band: FA, text: 'Strong-willed', from: [PRIMARY] },
  { key: 'w.lover_partner', band: LO, text: 'Loving', from: [PRIMARY] },
  { key: 'w.self', band: YO, text: 'Honest', from: [PRIMARY] },
  { key: 'w.guru', band: TE, text: 'Wise', from: [AFFIRMATION, 'Jung Primary Archetype'] },
  { key: 'w.divine', band: FT, text: 'Peaceful', from: [PRIMARY] },

  // ------------------------------------------------------------------ This or that (workflow C): two snag lines a band a bank, other snags than its set lines
  // Shown in three pairs between the three leading bands (PAIR_LAYOUT in shared): each band's line 1 in its first pair, line 2 in its second.
  // Every line is an everyday snag of the same weight, from his Temptation, Triggered Emotion, Reverse Logics or Inner Child Pattern cells;
  // bank b says bank a's snag another way, from the same cells. The stem is not Discover's "Which is more like you?".
  { key: 'pr', band: null, text: 'Which of the two is more like you?', from: [OURS] },
  // Servitude: control kills trust (handing things over); distraction.
  { key: 'pr.a.servant_leader.1', band: SL, text: 'Letting others do a job their own way makes me uneasy.', from: [REVERSE, INNER_CHILD] },
  { key: 'pr.a.servant_leader.2', band: SL, text: 'Small distractions eat up the hours I set aside for work.', from: [SHADOW] },
  // Friends: people-pleasing; the Rescuer who overgives.
  { key: 'pr.a.friendship.1', band: FR, text: 'I say yes to things I don’t want, so people keep liking me.', from: [SHADOW] },
  { key: 'pr.a.friendship.2', band: FR, text: 'I give more to friends than I get back, and say nothing.', from: [INNER_CHILD, SHADOW] },
  // Family: jealousy kills peace; the Enabler.
  { key: 'pr.a.parent_child.1', band: FA, text: 'When someone gets what I hoped for, I stay jealous for days.', from: [REVERSE] },
  { key: 'pr.a.parent_child.2', band: FA, text: 'I make excuses for people who let me down.', from: [INNER_CHILD] },
  // Love: a fantasy of someone; testing whether they care (the Clingy Child, grasping).
  { key: 'pr.a.lover_partner.1', band: LO, text: 'I get attached to who I imagine someone is, not who they are.', from: [SHADOW] },
  { key: 'pr.a.lover_partner.2', band: LO, text: 'When I feel unsure of someone, I test how much they care.', from: [INNER_CHILD, TRIGGERED] },
  // Yourself: doubt kills confidence; the fog.
  { key: 'pr.a.self.1', band: YO, text: 'I second-guess my choices long after I make them.', from: [REVERSE, SHADOW] },
  { key: 'pr.a.self.2', band: YO, text: 'Under pressure, my mind goes blank.', from: [TRIGGERED] },
  // Teachers: new ideas without grounding; the Victim's blame of whoever advised (never despair).
  { key: 'pr.a.guru.1', band: TE, text: 'I jump from one new idea to the next without testing any.', from: [SHADOW] },
  { key: 'pr.a.guru.2', band: TE, text: 'When advice doesn’t work out, I blame whoever gave it.', from: [INNER_CHILD, TRIGGERED] },
  // Faith: pride kills surrender; ego kills growth, and the image (never despair).
  { key: 'pr.a.divine.1', band: FT, text: 'Saying ‘I was wrong’ is one of the hardest things for me.', from: [REVERSE] },
  { key: 'pr.a.divine.2', band: FT, text: 'I’d rather look like I have it together than learn in front of others.', from: [REVERSE, SHADOW] },
  // Bank b.
  { key: 'pr.b.servant_leader.1', band: SL, text: 'I find it hard to step back and let people do the work.', from: [REVERSE, INNER_CHILD] },
  { key: 'pr.b.servant_leader.2', band: SL, text: 'I lose whole afternoons to little things that don’t matter.', from: [SHADOW] },
  { key: 'pr.b.friendship.1', band: FR, text: 'I go along with plans I’d rather skip, just to stay liked.', from: [SHADOW] },
  { key: 'pr.b.friendship.2', band: FR, text: 'I’m always the one helping others, and rarely the one helped.', from: [INNER_CHILD, SHADOW] },
  { key: 'pr.b.parent_child.1', band: FA, text: 'Envy about what others have keeps stealing my calm.', from: [REVERSE] },
  { key: 'pr.b.parent_child.2', band: FA, text: 'I cover for other people’s mistakes, even when it costs me.', from: [INNER_CHILD] },
  { key: 'pr.b.lover_partner.1', band: LO, text: 'I fall for the idea of a person before I really know them.', from: [SHADOW] },
  { key: 'pr.b.lover_partner.2', band: LO, text: 'I set little tests to see who really cares about me.', from: [INNER_CHILD, TRIGGERED] },
  { key: 'pr.b.self.1', band: YO, text: 'Once I decide something, I keep wondering if I got it wrong.', from: [REVERSE, SHADOW] },
  { key: 'pr.b.self.2', band: YO, text: 'When things get tense, I can’t think straight.', from: [TRIGGERED] },
  { key: 'pr.b.guru.1', band: TE, text: 'Each new method excites me, until the next one comes along.', from: [SHADOW] },
  { key: 'pr.b.guru.2', band: TE, text: 'If a plan someone gave me fails, I hold it against them.', from: [INNER_CHILD, TRIGGERED] },
  { key: 'pr.b.divine.1', band: FT, text: 'Admitting a mistake stings my pride more than most things do.', from: [REVERSE] },
  { key: 'pr.b.divine.2', band: FT, text: 'I skip new things where I might look clumsy or slow.', from: [REVERSE, SHADOW] },

  // ------------------------------------------------------------------ A real situation (four responses shown: those of the four leading bands)
  { key: 's.a', band: null, text: 'Someone close to you says, ‘Can we talk later?’ What goes through your head first?', from: [OURS] },
  { key: 's.a.servant_leader', band: SL, text: 'I start bracing for a problem I’ll have to sort out.', from: [TRIGGERED] },
  { key: 's.a.friendship', band: FR, text: 'I replay what I said, wondering if they’re upset with me.', from: [BACKSTORY, SHADOW] },
  { key: 's.a.parent_child', band: FA, text: 'I freeze, and feel I won’t get a say.', from: [TRIGGERED, BLOCK] },
  { key: 's.a.lover_partner', band: LO, text: 'I’m scared it means they’re pulling away from me.', from: [TRIGGERED, BLOCK] },
  { key: 's.a.self', band: YO, text: 'I plan what to say, then likely say less than I mean.', from: [BLOCK] },
  { key: 's.a.guru', band: TE, text: 'I’d like to ask a wiser friend how to handle it.', from: [BACKSTORY] },
  { key: 's.a.divine', band: FT, text: 'I wonder how it will make me look.', from: [SHADOW] },
  { key: 's.b', band: null, text: 'A whole free day opens up with nothing planned. What comes up first?', from: [OURS] },
  { key: 's.b.servant_leader', band: SL, text: 'I fill it with chores, so nothing piles up later.', from: [BACKSTORY, TRIGGERED] },
  { key: 's.b.friendship', band: FR, text: 'I check who else is free, so I don’t feel left out.', from: [SHADOW] },
  { key: 's.b.parent_child', band: FA, text: 'I feel guilty taking a day just for me.', from: [TRIGGERED, BACKSTORY] },
  { key: 's.b.lover_partner', band: LO, text: 'It feels a bit empty unless I share it with someone close.', from: [ILLUSION, ILLUSION_EXPLAINED] },
  { key: 's.b.self', band: YO, text: 'I’m not sure what I’d even pick for myself.', from: [BACKSTORY] },
  { key: 's.b.guru', band: TE, text: 'I look for a book or a talk on how to spend it well.', from: [BACKSTORY, RECODE] },
  { key: 's.b.divine', band: FT, text: 'I worry it will slip by with nothing to show for it.', from: [BLOCK, REVEAL] },

  // ------------------------------------------------------------------ How much a line sounds like you (workflow C): each band's core line, one a bank
  // Rated on a five-step scale for the two leading bands, so every line is the band's core shadow in the first person, of the same weight.
  { key: 'sc', band: null, text: 'How much does this sound like you?', from: [OURS] },
  { key: 'sc.a.servant_leader', band: SL, text: 'Underneath it all, I run on fear and a need for control.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.a.friendship', band: FR, text: 'Deep down, I crave being wanted by the people around me.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.a.parent_child', band: FA, text: 'I often feel I’m owed more than I get.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.a.lover_partner', band: LO, text: 'Being close to people matters so much that losing them scares me.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.a.self', band: YO, text: 'I hold a quiet guilt, and I keep the real me out of sight.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.a.guru', band: TE, text: 'I tend to see myself as the one who knows best.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.a.divine', band: FT, text: 'Pride keeps me a little apart from the people around me.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.servant_leader', band: SL, text: 'Keeping a firm grip on things is how I feel safe.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.friendship', band: FR, text: 'I long to belong, and I feel it deeply when I don’t.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.parent_child', band: FA, text: 'Part of me feels I deserve more than life has given me.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.lover_partner', band: LO, text: 'When I let someone in, a fear of losing them comes too.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.self', band: YO, text: 'Staying unseen feels safer to me than being fully myself.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.guru', band: TE, text: 'Part of me enjoys being the expert in the room.', from: [CORE_SHADOW, PRIMARY] },
  { key: 'sc.b.divine', band: FT, text: 'I hold myself a step above things, and it keeps me separate.', from: [CORE_SHADOW, PRIMARY] },

  // ------------------------------------------------------------------ The seven bands, one plain line each (workflow C): what each is about, never a snag
  // Shown on the finder's intro (what the map is, before any pick) and under each band in the two direct questions. Eight words or fewer.
  { key: 'bl.servant_leader', band: SL, text: 'Work, duty and keeping things safe.', from: [KEY_ENERGY, MEANS] },
  { key: 'bl.friendship', band: FR, text: 'Friends, fun and being yourself with people.', from: [KEY_ENERGY, MEANS] },
  { key: 'bl.parent_child', band: FA, text: 'Home, limits and your own worth.', from: [MEANS, KEY_ENERGY] },
  { key: 'bl.lover_partner', band: LO, text: 'Closeness, love and letting people in.', from: [KEY_ENERGY, MEANS] },
  { key: 'bl.self', band: YO, text: 'Your own voice, truth and being seen.', from: [MEANS, KEY_ENERGY] },
  { key: 'bl.guru', band: TE, text: 'Learning, advice and your own good sense.', from: [MEANS, KEY_ENERGY] },
  { key: 'bl.divine', band: FT, text: 'Meaning, stillness and feeling part of something.', from: [MEANS, KEY_ENERGY] },

  // ------------------------------------------------------------------ Where you spend your days, and where you feel stuck (workflow C): the founder's two questions
  // His words, word for word ("questions that directly answer how or where a person operates most of the time and where they feel stuck").
  { key: 'd.days', band: null, text: 'Where do you spend most of your days?', from: [OURS] },
  { key: 'd.stuck', band: null, text: 'Where do you feel most stuck?', from: [OURS] },

  // ------------------------------------------------------------------ What you carry (workflow C): two insecurities a band, picked up to three
  // His table has no column named insecurity: his Emotional Block and Core Illusion cells hold them (the lead's call). First person, everyday,
  // of the same weight; never scored. The stems are the founder's words ("Which of these do you carry?"); "Still carrying this?" asks again at
  // the monthly check. Family's line about standing up for yourself is about limits, so its safety line sits beside it.
  { key: 'in', band: null, text: 'Which of these do you carry?', from: [OURS] },
  { key: 'in.again', band: null, text: 'Still carrying this?', from: [OURS] },
  { key: 'in.servant_leader.1', band: SL, text: 'Even when things are fine, I don’t quite feel safe.', from: [BLOCK] },
  { key: 'in.servant_leader.2', band: SL, text: 'I worry about having enough to keep going.', from: [BLOCK] },
  { key: 'in.friendship.1', band: FR, text: 'I feel I have to compete for people’s time and attention.', from: [ILLUSION] },
  { key: 'in.friendship.2', band: FR, text: 'I feel silly showing people what I make.', from: [BLOCK] },
  { key: 'in.parent_child.1', band: FA, text: 'I feel I have to earn my place.', from: [ILLUSION] },
  { key: 'in.parent_child.2', band: FA, text: 'I find it hard to stand up for myself.', from: [BLOCK], safety: 'family' },
  { key: 'in.lover_partner.1', band: LO, text: 'I hold back from loving fully, in case I lose someone.', from: [BLOCK] },
  { key: 'in.lover_partner.2', band: LO, text: 'I feel I need someone else to make me whole.', from: [ILLUSION] },
  { key: 'in.self.1', band: YO, text: 'I tell myself real life starts once I’ve got it all sorted.', from: [ILLUSION] },
  { key: 'in.self.2', band: YO, text: 'I’m scared of what happens if I say what I really feel.', from: [BLOCK] },
  { key: 'in.guru.1', band: TE, text: 'I don’t trust myself until I’ve got everything right.', from: [ILLUSION] },
  { key: 'in.guru.2', band: TE, text: 'I get uneasy when I can’t see how things will turn out.', from: [BLOCK] },
  { key: 'in.divine.1', band: FT, text: 'I rarely feel connected to anything bigger than me.', from: [BLOCK] },
  { key: 'in.divine.2', band: FT, text: 'Endings feel so final to me that I hold on too long.', from: [ILLUSION] },

  // ------------------------------------------------------------------ The feeling that comes up most (asked only when Teachers or Faith leads)
  // Which feelings are heavy is decided in shared, with the finder's rule.
  { key: 'f', band: null, text: 'Which feeling comes up most these days?', from: [OURS] },
  { key: 'f.steady', band: null, text: 'Steady', from: [PRIMARY] },
  { key: 'f.curious', band: null, text: 'Curious', from: ['Jung Archetype Traits'] },
  { key: 'f.grateful', band: null, text: 'Grateful', from: [PRACTICE] },
  { key: 'f.restless', band: null, text: 'Restless', from: [SHADOW] },
  { key: 'f.numb', band: null, text: 'Numb', from: ['Body Clues'] },
  { key: 'f.hopeless', band: null, text: 'Hopeless', from: [TRIGGERED] },
  { key: 'f.ashamed', band: null, text: 'Ashamed', from: [CORE_SHADOW] },

  // ------------------------------------------------------------------ Where you sit inside your band: the marker's steps, its pick and its lines
  // Step 0 is the shadow side, 1 turning, 2 the light side, named from his Emotion Transformed column.
  { key: 'm.servant_leader.0.name', band: SL, text: 'Fear', from: [TRANSFORMED] },
  { key: 'm.servant_leader.1.name', band: SL, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.servant_leader.2.name', band: SL, text: 'Grounded', from: [TRANSFORMED] },
  { key: 'm.friendship.0.name', band: FR, text: 'Shame', from: [TRANSFORMED] },
  { key: 'm.friendship.1.name', band: FR, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.friendship.2.name', band: FR, text: 'Joy', from: [TRANSFORMED] },
  { key: 'm.parent_child.0.name', band: FA, text: 'Worry', from: [TRANSFORMED] },
  { key: 'm.parent_child.1.name', band: FA, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.parent_child.2.name', band: FA, text: 'Trust', from: [TRANSFORMED] },
  { key: 'm.lover_partner.0.name', band: LO, text: 'Hurt', from: [TRANSFORMED] },
  { key: 'm.lover_partner.1.name', band: LO, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.lover_partner.2.name', band: LO, text: 'Closeness', from: [TRANSFORMED] },
  { key: 'm.self.0.name', band: YO, text: 'Guilt', from: [TRANSFORMED] },
  { key: 'm.self.1.name', band: YO, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.self.2.name', band: YO, text: 'Voice', from: [TRANSFORMED] },
  { key: 'm.guru.0.name', band: TE, text: 'Illusion', from: [TRANSFORMED] },
  { key: 'm.guru.1.name', band: TE, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.guru.2.name', band: TE, text: 'Insight', from: [TRANSFORMED] },
  { key: 'm.divine.0.name', band: FT, text: 'Pride', from: [TRANSFORMED] },
  { key: 'm.divine.1.name', band: FT, text: 'Turning', from: [TRANSFORMED] },
  { key: 'm.divine.2.name', band: FT, text: 'Grace', from: [TRANSFORMED] },
  // The pick's question, one a band. Family's is about limits, so its safety line sits beside it.
  { key: 'm.servant_leader', band: SL, text: 'Lately, with work and everyday duties, which is most like you?', from: [OURS] },
  { key: 'm.friendship', band: FR, text: 'Lately, with friends and groups, which is most like you?', from: [OURS] },
  { key: 'm.parent_child', band: FA, text: 'Lately, with family, which is most like you?', from: [OURS], safety: 'family' },
  { key: 'm.lover_partner', band: LO, text: 'Lately, with the people closest to you, which is most like you?', from: [OURS] },
  { key: 'm.self', band: YO, text: 'Lately, with your own voice, which is most like you?', from: [OURS] },
  { key: 'm.guru', band: TE, text: 'Lately, with learning and advice, which is most like you?', from: [OURS] },
  { key: 'm.divine', band: FT, text: 'Lately, with meaning and stillness, which is most like you?', from: [OURS] },
  // Bank a's lines: the shadow side, turning, the light side.
  { key: 'm.a.servant_leader.0', band: SL, text: 'I’m on edge, as if everything depends on me.', from: [TRANSFORMED, TRIGGERED] },
  { key: 'm.a.servant_leader.1', band: SL, text: 'I’m learning to rest and let others help, bit by bit.', from: [TRANSFORMED, RECODE] },
  { key: 'm.a.servant_leader.2', band: SL, text: 'I feel safe enough to rest and share the load.', from: [TRANSFORMED] },
  { key: 'm.a.friendship.0', band: FR, text: 'I still bend myself to fit in with others.', from: [TRANSFORMED, SHADOW] },
  { key: 'm.a.friendship.1', band: FR, text: 'I’m starting to show more of who I am with people.', from: [TRANSFORMED, MEANS] },
  { key: 'm.a.friendship.2', band: FR, text: 'I can be myself with others, and enjoy it.', from: [TRANSFORMED] },
  { key: 'm.a.parent_child.0', band: FA, text: 'Saying no still feels out of reach.', from: [TRANSFORMED, MEANS] },
  { key: 'm.a.parent_child.1', band: FA, text: 'I’m learning to say no, and it’s getting easier.', from: [TRANSFORMED, MEANS] },
  { key: 'm.a.parent_child.2', band: FA, text: 'I can say no kindly and still feel close.', from: [TRANSFORMED, MEANS] },
  { key: 'm.a.lover_partner.0', band: LO, text: 'I still keep people at a safe distance.', from: [TRANSFORMED, REVEAL] },
  { key: 'm.a.lover_partner.1', band: LO, text: 'I’m letting someone in a little more than before.', from: [TRANSFORMED, RECODE] },
  { key: 'm.a.lover_partner.2', band: LO, text: 'I can be close to people and still feel like me.', from: [TRANSFORMED, INCLUSION] },
  { key: 'm.a.self.0', band: YO, text: 'My voice still goes quiet when it matters.', from: [TRANSFORMED, BLOCK] },
  { key: 'm.a.self.1', band: YO, text: 'I’m speaking up a little more, even when my voice shakes.', from: [TRANSFORMED, MEANS] },
  { key: 'm.a.self.2', band: YO, text: 'I say what is true for me, clearly and kindly.', from: [TRANSFORMED] },
  { key: 'm.a.guru.0', band: TE, text: 'I still lean on others to tell me what is true.', from: [TRANSFORMED, BACKSTORY] },
  { key: 'm.a.guru.1', band: TE, text: 'I’m starting to trust my own sense, then check it.', from: [TRANSFORMED, RECODE] },
  { key: 'm.a.guru.2', band: TE, text: 'I learn from others and still trust what I know.', from: [TRANSFORMED, MEANS] },
  { key: 'm.a.divine.0', band: FT, text: 'How things look to others still matters too much to me.', from: [TRANSFORMED, SHADOW] },
  { key: 'm.a.divine.1', band: FT, text: 'I’m caring a little less about how I come across.', from: [TRANSFORMED, SHADOW] },
  { key: 'm.a.divine.2', band: FT, text: 'I feel I belong, and I have nothing to prove.', from: [TRANSFORMED, INCLUSION] },
  // Bank b's lines.
  { key: 'm.b.servant_leader.0', band: SL, text: 'Most days I’m braced for something to go wrong.', from: [TRANSFORMED, BLOCK] },
  { key: 'm.b.servant_leader.1', band: SL, text: 'I notice the fear sooner, and I slow down more often.', from: [TRANSFORMED, RECODE] },
  { key: 'm.b.servant_leader.2', band: SL, text: 'On hard days, I stay calm, with my feet on the ground.', from: [TRANSFORMED] },
  { key: 'm.b.friendship.0', band: FR, text: 'I hide parts of me so people will like me.', from: [TRANSFORMED, SHADOW] },
  { key: 'm.b.friendship.1', band: FR, text: 'I’m finding people I can relax and play around with.', from: [TRANSFORMED, RECODE] },
  { key: 'm.b.friendship.2', band: FR, text: 'I feel free to play, make things and be silly with friends.', from: [TRANSFORMED, PRIMARY] },
  { key: 'm.b.parent_child.0', band: FA, text: 'I still go along with things, then feel bad about it.', from: [TRANSFORMED, TRIGGERED] },
  { key: 'm.b.parent_child.1', band: FA, text: 'I’m holding small limits more often, even when it feels awkward.', from: [TRANSFORMED, MEANS] },
  { key: 'm.b.parent_child.2', band: FA, text: 'I trust my choices, and other people’s moods don’t sway me.', from: [TRANSFORMED, AFFIRMATION] },
  { key: 'm.b.lover_partner.0', band: LO, text: 'Letting people near still scares me a little.', from: [TRANSFORMED, REVEAL] },
  { key: 'm.b.lover_partner.1', band: LO, text: 'I’m noticing when I pull away, and staying a moment longer.', from: [TRANSFORMED, RECODE] },
  { key: 'm.b.lover_partner.2', band: LO, text: 'I feel safe being open, and I keep my own shape.', from: [TRANSFORMED, INCLUSION] },
  { key: 'm.b.self.0', band: YO, text: 'Being really seen still feels like too much.', from: [TRANSFORMED, SHADOW] },
  { key: 'm.b.self.1', band: YO, text: 'I’m letting people see a little more of the real me.', from: [TRANSFORMED, INCLUSION] },
  { key: 'm.b.self.2', band: YO, text: 'I feel at home in myself, and I let it show.', from: [TRANSFORMED, MEANS] },
  { key: 'm.b.guru.0', band: TE, text: 'I keep looking outside myself for the right answer.', from: [TRANSFORMED, BACKSTORY] },
  { key: 'm.b.guru.1', band: TE, text: 'I’m putting what I learn to use, one small step at a time.', from: [TRANSFORMED, RECODE] },
  { key: 'm.b.guru.2', band: TE, text: 'I act on what I know and stay open to learning more.', from: [TRANSFORMED, INCLUSION] },
  { key: 'm.b.divine.0', band: FT, text: 'I still need praise to feel I’m on the right path.', from: [TRANSFORMED, SHADOW] },
  { key: 'm.b.divine.1', band: FT, text: 'I’m finding quiet moments that mean something to me.', from: [TRANSFORMED, RECODE] },
  { key: 'm.b.divine.2', band: FT, text: 'I feel at ease, and I belong without trying.', from: [TRANSFORMED] },

  // ------------------------------------------------------------------ The reveal: at its best, where it catches you, the way up
  { key: 'r.servant_leader.best', band: SL, text: 'You feel grounded and safe, and others can count on you.', from: [TRANSFORMED, 'Key Energy'] },
  { key: 'r.servant_leader.catch', band: SL, text: 'You hold everything up alone, or put off starting.', from: [BACKSTORY, SHADOW] },
  { key: 'r.servant_leader.way', band: SL, text: 'Rest without guilt, hand work over, and let people see you breathe out.', from: [RECODE] },
  { key: 'r.friendship.best', band: FR, text: 'You bring play and joy, and meet people as equals.', from: [TRANSFORMED, INCLUSION] },
  { key: 'r.friendship.catch', band: FR, text: 'You bend to fit in, compare yourself, and fear being left out.', from: [SHADOW, TRIGGERED] },
  { key: 'r.friendship.way', band: FR, text: 'Be there instead of performing, say what is true, and have fun with people.', from: [RECODE] },
  { key: 'r.parent_child.best', band: FA, text: 'You trust your own choices and set kind, clear limits.', from: [TRANSFORMED, MEANS] },
  { key: 'r.parent_child.catch', band: FA, text: 'Guilt or worry makes you give in, or go quiet and small.', from: [TRIGGERED, TRANSFORMED] },
  { key: 'r.parent_child.way', band: FA, text: 'Take up a little more space, speak slowly, and choose being there over pleasing.', from: [RECODE] },
  { key: 'r.lover_partner.best', band: LO, text: 'You let people in, and you stay whole while you do.', from: [INCLUSION, TRANSFORMED] },
  { key: 'r.lover_partner.catch', band: LO, text: 'You cling to people, or keep them at arm’s length.', from: [CORE_SHADOW, REVEAL] },
  { key: 'r.lover_partner.way', band: LO, text: 'Name what is happening without falling apart, and build small habits of closeness.', from: [RECODE] },
  { key: 'r.self.best', band: YO, text: 'You speak your mind with clarity and let yourself be seen.', from: [TRANSFORMED, MEANS] },
  { key: 'r.self.catch', band: YO, text: 'You doubt yourself, hold back your voice, and hide in being busy.', from: [SHADOW, BACKSTORY] },
  { key: 'r.self.way', band: YO, text: 'Slow down, say your inner truths out loud, and ask what feels unsafe.', from: [RECODE] },
  { key: 'r.guru.best', band: TE, text: 'You see clearly and trust your own good judgment.', from: [TRANSFORMED] },
  { key: 'r.guru.catch', band: TE, text: 'You wait for someone wiser, or chase signs instead of acting.', from: [BACKSTORY, SHADOW] },
  { key: 'r.guru.way', band: TE, text: 'Write down what you know, teach back what you learn, and act on it.', from: [RECODE] },
  { key: 'r.divine.best', band: FT, text: 'You feel calm inside, and part of a bigger whole.', from: [TRANSFORMED] },
  { key: 'r.divine.catch', band: FT, text: 'You chase approval, and your image never feels like enough.', from: [SHADOW] },
  { key: 'r.divine.way', band: FT, text: 'Make room for stillness, let go a layer at a time, and remember you are not alone.', from: [RECODE] },

  // ------------------------------------------------------------------ The 7RP card's See it pick: three shadow lines a band
  { key: 'c', band: null, text: 'Which of these is most like you?', from: [OURS] },
  { key: 'c.servant_leader.1', band: SL, text: 'I’d rather do it all myself than trust others with it.', from: [CORE_SHADOW, ILLUSION_EXPLAINED, REVERSE] },
  { key: 'c.servant_leader.2', band: SL, text: 'When too much lands on me, I shut down and do nothing.', from: [CORE_SHADOW, TRIGGERED] },
  { key: 'c.servant_leader.3', band: SL, text: 'I hang back and hope someone else will take the lead.', from: [REVEAL] },
  { key: 'c.friendship.1', band: FR, text: 'I keep the peace, even when something really bothers me.', from: [REVEAL] },
  { key: 'c.friendship.2', band: FR, text: 'My ideas stay stuck in my head instead of getting made.', from: [BLOCK] },
  { key: 'c.friendship.3', band: FR, text: 'In a group, I often feel like the one on the outside.', from: [SHADOW] },
  { key: 'c.parent_child.1', band: FA, text: 'I hold on tight to what I have, in case it runs out.', from: [SHADOW] },
  { key: 'c.parent_child.2', band: FA, text: 'Deep down, I don’t feel I’m worth much.', from: [BLOCK, ILLUSION] },
  { key: 'c.parent_child.3', band: FA, text: 'I worry a lot, but it rarely turns into a plan.', from: [PURPOSE, TRANSFORMED] },
  { key: 'c.lover_partner.1', band: LO, text: 'I hold on too tight to the people I care about.', from: [CORE_SHADOW, 'Inner Child Pattern'] },
  { key: 'c.lover_partner.2', band: LO, text: 'I keep score of past wrongs with those close to me.', from: [CORE_SHADOW, BLOCK] },
  { key: 'c.lover_partner.3', band: LO, text: 'On my own, I don’t feel quite whole.', from: [ILLUSION, ILLUSION_EXPLAINED] },
  { key: 'c.self.1', band: YO, text: 'I keep trying to change myself, and it never feels done.', from: [SHADOW] },
  { key: 'c.self.2', band: YO, text: 'I hold my feelings in rather than let them show.', from: [BLOCK, CORE_SHADOW] },
  { key: 'c.self.3', band: YO, text: 'I feel behind in life, as if my worth comes later.', from: [ILLUSION, ILLUSION_EXPLAINED] },
  { key: 'c.guru.1', band: TE, text: 'I put people I admire on a pedestal, then feel let down.', from: [TRIGGERED, BACKSTORY] },
  { key: 'c.guru.2', band: TE, text: 'When I’m sure I’m right, I get angry if others disagree.', from: [CORE_SHADOW, REVERSE] },
  { key: 'c.guru.3', band: TE, text: 'My mind goes round in circles about what I can’t know.', from: [BLOCK] },
  { key: 'c.divine.1', band: FT, text: 'I want to look calm and wise more than I want to be it.', from: [SHADOW] },
  { key: 'c.divine.2', band: FT, text: 'Asking for help feels like a blow to my pride.', from: [CORE_SHADOW, REVERSE] },
  { key: 'c.divine.3', band: FT, text: 'I keep proving myself through work, and stillness feels like wasted time.', from: [REVEAL] },

  // ------------------------------------------------------------------ The band's practice, for the morning routine (only what the 7RP card allows)
  { key: 'p.servant_leader.name', band: SL, text: 'Barefoot walk', from: [PRACTICE] },
  { key: 'p.servant_leader.how', band: SL, text: 'Walk barefoot on grass or soil for five to ten minutes, where it is safe.', from: [PRACTICE] },
  { key: 'p.friendship.name', band: FR, text: 'Free dance', from: [PRACTICE] },
  { key: 'p.friendship.how', band: FR, text: 'Dance freely, or do gentle stretches that open the hips.', from: [PRACTICE] },
  { key: 'p.parent_child.name', band: FA, text: 'Morning sun', from: [PRACTICE] },
  { key: 'p.parent_child.how', band: FA, text: 'Sit in gentle morning sun for a few minutes, or chant RAM.', from: [PRACTICE] },
  { key: 'p.lover_partner.name', band: LO, text: 'Hug and thanks', from: [PRACTICE] },
  { key: 'p.lover_partner.how', band: LO, text: 'Give yourself a hug. Write down what you are grateful for.', from: [PRACTICE] },
  { key: 'p.self.name', band: YO, text: 'Sing out loud', from: [PRACTICE] },
  { key: 'p.self.how', band: YO, text: 'Sing, or chant OM out loud.', from: [PRACTICE] },
  { key: 'p.guru.name', band: TE, text: 'Quiet time', from: [PRACTICE] },
  { key: 'p.guru.how', band: TE, text: 'Sit in silence, or write your thoughts down.', from: [PRACTICE] },
  { key: 'p.divine.name', band: FT, text: 'Sky and silence', from: [PRACTICE] },
  { key: 'p.divine.how', band: FT, text: 'Sit in silence under the open sky, or pray.', from: [PRACTICE] },

  // ------------------------------------------------------------------ The Journal's morning card: one tap from three small choices
  // Servitude.
  { key: 'jm.servant_leader.1', band: SL, text: 'Today’s line: ‘I am grounded and safe.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Start one task before I feel ready.', 'Take a real break without guilt.', 'Let someone else handle one thing.'] },
  { key: 'jm.servant_leader.2', band: SL, text: 'Rest is not failure. How would you like to rest today?', from: [RECODE], choices: ['Stop for ten quiet minutes.', 'Take a short walk outside.', 'Finish work at a set time.'] },
  { key: 'jm.servant_leader.3', band: SL, text: 'Lead by letting go. What could you hand over today?', from: [RECODE, ILLUSION_EXPLAINED], choices: ['One task someone else can do.', 'One decision I don’t need to make.', 'One problem I can talk through.'] },
  { key: 'jm.servant_leader.4', band: SL, text: 'Which first step would you like to take before noon?', from: [SHADOW], choices: ['Open the task I keep avoiding.', 'Do five minutes of it, then decide.', 'Clear one small thing off my list.'] },
  { key: 'jm.servant_leader.5', band: SL, text: 'You are made to serve, not just get by. Who would you like to help today?', from: [PURPOSE], choices: ['Someone at work who needs a hand.', 'Someone at home.', 'Someone I haven’t checked on lately.'] },
  { key: 'jm.servant_leader.6', band: SL, text: 'Which would help you feel steady in your body today?', from: [PRACTICE, PURPOSE], choices: ['A barefoot walk on grass, where it is safe.', 'Three slow breaths before I start.', 'Feet flat on the floor at my desk.'] },
  // Friends.
  { key: 'jm.friendship.1', band: FR, text: 'Today’s line: ‘I deserve joy and the freedom to feel.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Do one thing just for fun.', 'Say how I really feel, once.', 'Laugh with someone, on purpose.'] },
  { key: 'jm.friendship.2', band: FR, text: 'Being there beats performing. Where could you just be yourself today?', from: [RECODE], choices: ['In a chat with a friend.', 'In a group, without trying to impress.', 'In a message I send without rereading it.'] },
  { key: 'jm.friendship.3', band: FR, text: 'Which small, playful thing would you like to make room for today?', from: [PRIMARY], choices: ['Sketch, write or make something.', 'Play a game or some music.', 'Try something new, just to see.'] },
  { key: 'jm.friendship.4', band: FR, text: 'Which true thing would you like to say to someone today?', from: [RECODE], choices: ['Something I like about them.', 'That I’d like to see them more.', 'That something bothered me, gently.'] },
  { key: 'jm.friendship.5', band: FR, text: 'Friendship can feel safe. Which would you like to try today?', from: [RECODE, INCLUSION], choices: ['Walk and talk with a friend.', 'Reach out to someone I miss.', 'Reply without overthinking it.'] },
  { key: 'jm.friendship.6', band: FR, text: 'Which part of you would you like to show a little more today?', from: [MEANS, TRANSFORMED], choices: ['My humour.', 'My ideas.', 'My real opinion.'] },
  // Family. The prompts about limits carry Family's safety line.
  { key: 'jm.parent_child.1', band: FA, text: 'Today’s line: ‘I trust my own choices.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Say one kind, clear no.', 'Take up a little more space.', 'Make one choice that is mine.'], safety: 'family' },
  { key: 'jm.parent_child.2', band: FA, text: 'Build limits, not walls. Where could a kind limit help you today?', from: [MEANS], choices: ['With my time.', 'With a request I usually just accept.', 'With how much I take on for others.'], safety: 'family' },
  { key: 'jm.parent_child.3', band: FA, text: 'Worry is stuck willpower. Which worry would you like to turn into a step?', from: [PURPOSE], choices: ['One that keeps coming back.', 'One about someone I care for.', 'One about money or home.'] },
  { key: 'jm.parent_child.4', band: FA, text: 'Which would help you be there, not just please, today?', from: [RECODE], choices: ['Speak a little more slowly.', 'Pause before I agree.', 'Ask what I need first.'], safety: 'family' },
  { key: 'jm.parent_child.5', band: FA, text: 'Care for others, and for you too. What would you like to do for yourself today?', from: [INCLUSION], choices: ['Eat a real meal, sitting down.', 'Ask for help with one thing.', 'Keep one hour just for me.'] },
  { key: 'jm.parent_child.6', band: FA, text: 'Which would bring more trust into your day?', from: [TRANSFORMED], choices: ['Go with my first answer.', 'Keep one promise to myself.', 'Let a small worry pass.'] },
  // Love.
  { key: 'jm.lover_partner.1', band: LO, text: 'Today’s line: ‘I am open to love and forgiveness.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Tell someone what they mean to me.', 'Let go of one small grudge.', 'Accept care without brushing it off.'] },
  { key: 'jm.lover_partner.2', band: LO, text: 'Which small act of closeness would you like to make today?', from: [RECODE], choices: ['A real hug.', 'A slow cup of tea with someone.', 'A message just to say hello.'] },
  { key: 'jm.lover_partner.3', band: LO, text: 'Love without losing yourself. What will you keep for you today?', from: [INCLUSION], choices: ['One plan of my own.', 'My honest view, said gently.', 'Time alone that I enjoy.'] },
  { key: 'jm.lover_partner.4', band: LO, text: 'If closeness feels hard today, how would you like to meet it?', from: [RECODE], choices: ['Name what I feel, simply.', 'Stay a moment longer instead of leaving.', 'Take a breath before I reply.'] },
  { key: 'jm.lover_partner.5', band: LO, text: 'Which kind act for yourself would you like to try today?', from: [PRACTICE], choices: ['Give myself a hug.', 'Write down three things I’m grateful for.', 'Speak to myself as I would to a friend.'] },
  { key: 'jm.lover_partner.6', band: LO, text: 'Love is not clinging. Where could you hold on a little more lightly today?', from: [PURPOSE], choices: ['With someone’s time.', 'With a reply I’m waiting for.', 'With how things have to go.'] },
  // Yourself.
  { key: 'jm.self.1', band: YO, text: 'Today’s line: ‘My voice matters.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Say one thing I usually keep in.', 'Share an idea at work or with friends.', 'Write down what I really think.'] },
  { key: 'jm.self.2', band: YO, text: 'Slow down and meet yourself. Which would you like to try today?', from: [RECODE], choices: ['Five quiet minutes with a notebook.', 'A kind look in the mirror.', 'Three slow breaths before I speak.'] },
  { key: 'jm.self.3', band: YO, text: 'Where could you let yourself be seen a little more today?', from: [MEANS], choices: ['In a meeting or a class.', 'With a friend or someone at home.', 'In something I make or share.'] },
  { key: 'jm.self.4', band: YO, text: 'Before you hold back today, what will you ask yourself?', from: [RECODE], choices: ['What feels unsafe here?', 'What do I really think?', 'What would I say if I weren’t scared?'] },
  { key: 'jm.self.5', band: YO, text: 'You are not late. What would you like to do at your own pace today?', from: [ILLUSION_EXPLAINED], choices: ['One step on something I care about.', 'Something I put off for fear of doing it badly.', 'One thing just because I enjoy it.'] },
  { key: 'jm.self.6', band: YO, text: 'Which would you like to do with your voice today?', from: [PRACTICE], choices: ['Sing along to a song I love.', 'Read something out loud.', 'Hum or chant OM for a minute.'] },
  // Teachers.
  { key: 'jm.guru.1', band: TE, text: 'Today’s line: ‘I trust my intuition.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Decide one small thing without asking.', 'Notice my first sense, then check it.', 'Say what I think before I look it up.'] },
  { key: 'jm.guru.2', band: TE, text: 'Which would you like to write down today?', from: [RECODE], choices: ['Three things I know are true for me.', 'One thing I learned and want to use.', 'A question I want to sit with.'] },
  { key: 'jm.guru.3', band: TE, text: 'What have you learned that you’d like to try out today?', from: [RECODE], choices: ['Try one tip I read recently.', 'Explain something I learned to someone.', 'Skip new reading and practise what I have.'] },
  { key: 'jm.guru.4', band: TE, text: 'Two things can both be true. Where could you hold both today?', from: [RECODE], choices: ['In a choice with no perfect answer.', 'With someone I disagree with.', 'In how I feel about myself.'] },
  { key: 'jm.guru.5', band: TE, text: 'Learn to watch, not win. Where could you listen first today?', from: [MEANS], choices: ['In a talk where I’m sure I’m right.', 'When someone gives me advice.', 'With my own busy thoughts.'] },
  { key: 'jm.guru.6', band: TE, text: 'Which quiet moment would you like to take today?', from: [PRACTICE], choices: ['Five silent minutes before the day starts.', 'Write my thoughts down at lunch.', 'Take a walk with no phone.'] },
  // Faith.
  { key: 'jm.divine.1', band: FT, text: 'Today’s line: ‘I am part of something bigger.’ Which would you like to practise today?', from: [AFFIRMATION], choices: ['Notice one moment of wonder.', 'Do one kind thing no one sees.', 'Let something go without a fight.'] },
  { key: 'jm.divine.2', band: FT, text: 'Stillness counts too. When could you be still today?', from: [PRACTICE], choices: ['Under the open sky for a few minutes.', 'Before I pick up my phone.', 'When the day winds down.'] },
  { key: 'jm.divine.3', band: FT, text: 'Being matters more than looking. Where could you just be real today?', from: [SHADOW], choices: ['In something I share online.', 'When someone asks how I am.', 'Without polishing how I come across.'] },
  { key: 'jm.divine.4', band: FT, text: 'Let go a layer at a time. What could you loosen your grip on today?', from: [RECODE, INCLUSION], choices: ['How a plan turns out.', 'What others think of me.', 'Having every answer.'] },
  { key: 'jm.divine.5', band: FT, text: 'Which would help you feel connected today?', from: [RECODE], choices: ['A song that moves me.', 'Time near water.', 'A slow walk with no rush.'] },
  { key: 'jm.divine.6', band: FT, text: '‘I’m not alone.’ Who or what would you like to feel close to today?', from: [RECODE, TRANSFORMED], choices: ['Nature.', 'The people I share my life with.', 'Something larger, in my own way.'] },

  // ------------------------------------------------------------------ The Journal's evening card: light, shadow or Neither, and one question for the shadow choice
  // Servitude.
  { key: 'je.servant_leader.1', band: SL, text: 'Today, when a lot landed on me, I was more like…', from: [TRIGGERED, RECODE], choices: ev('Took it one step at a time.', 'Tried to hold it all alone.'), follow: 'What could I have handed to someone else?' },
  { key: 'je.servant_leader.2', band: SL, text: 'Today, with what I meant to start, I was more like…', from: [SHADOW], choices: ev('Began, even without feeling ready.', 'Put it off until later.'), follow: 'What made starting feel hard today?' },
  { key: 'je.servant_leader.3', band: SL, text: 'Today, when I rested, I was more like…', from: [RECODE, BACKSTORY], choices: ev('Rested and let it be enough.', 'Felt guilty, and got back to work.'), follow: 'What did I fear would happen if I stopped?' },
  { key: 'je.servant_leader.4', band: SL, text: 'Today, with people I work with, I was more like…', from: [CORE_SHADOW, REVERSE], choices: ev('Trusted them to do their part.', 'Checked and redid their work.'), follow: 'What would trusting them have looked like?' },
  { key: 'je.servant_leader.5', band: SL, text: 'Today, with money or work on my mind, I was more like…', from: [BLOCK], choices: ev('Took one small, steady step.', 'Ran through every bad outcome.'), follow: 'What is one thing that is steady right now?' },
  { key: 'je.servant_leader.6', band: SL, text: 'Today, when something needed a lead, I was more like…', from: [REVEAL], choices: ev('Stepped up calmly.', 'Stayed back, hoping someone else would.'), follow: 'What would a calm first step have been?' },
  // Friends.
  { key: 'je.friendship.1', band: FR, text: 'Today, when someone asked something of me, I was more like…', from: [SHADOW], choices: ev('Said what I really wanted.', 'Said yes just to be liked.'), follow: 'What was I afraid would happen if I said what I wanted?' },
  { key: 'je.friendship.2', band: FR, text: 'Today, when I saw how others were doing, I was more like…', from: [TRIGGERED], choices: ev('Felt glad for them.', 'Measured myself and felt less.'), follow: 'What was I really wanting for myself?' },
  { key: 'je.friendship.3', band: FR, text: 'Today, when I didn’t agree with a friend, I was more like…', from: [REVEAL], choices: ev('Said so, kindly.', 'Pretended all was fine.'), follow: 'What did I swallow to keep things smooth?' },
  { key: 'je.friendship.4', band: FR, text: 'Today, in a group, I was more like…', from: [BACKSTORY, SHADOW], choices: ev('Myself, as I am.', 'Whoever they wanted me to be.'), follow: 'Which part of me did I hide today?' },
  { key: 'je.friendship.5', band: FR, text: 'Today, with play and making things, I was more like…', from: [PRIMARY, BLOCK], choices: ev('Let myself enjoy it.', 'Held back, or felt silly.'), follow: 'What stopped me from having fun?' },
  { key: 'je.friendship.6', band: FR, text: 'Today, waiting to hear back from someone, I was more like…', from: [BACKSTORY, SHADOW], choices: ev('Let it be, and got on with my day.', 'Reread my messages, uneasy.'), follow: 'What story did I tell myself about the silence?' },
  // Family. The prompts about limits carry Family's safety line.
  { key: 'je.parent_child.1', band: FA, text: 'Today with family, I was more like…', from: [MEANS, BACKSTORY], choices: ev('Held my ground, kindly.', 'Went quiet and shrank.'), follow: 'What did I want to say, but didn’t?', safety: 'family' },
  { key: 'je.parent_child.2', band: FA, text: 'Today, when I said no, I was more like…', from: [TRIGGERED, MEANS], choices: ev('Kept it, and stayed kind.', 'Felt guilty and took it back.'), follow: 'What made the guilt so loud?', safety: 'family' },
  { key: 'je.parent_child.3', band: FA, text: 'Today, about my own worth, I was more like…', from: [ILLUSION, ILLUSION_EXPLAINED], choices: ev('Felt enough as I am.', 'Felt I had to do more to count.'), follow: 'What would I tell a friend who felt that?' },
  { key: 'je.parent_child.4', band: FA, text: 'Today, with my worries, I was more like…', from: [TRANSFORMED, PURPOSE], choices: ev('Turned one into a step.', 'Went round and round in them.'), follow: 'Which worry could become a plan tomorrow?' },
  { key: 'je.parent_child.5', band: FA, text: 'Today, with money and what I have, I was more like…', from: [SHADOW], choices: ev('Felt I had enough.', 'Held on tight, afraid it would run out.'), follow: 'What would enough look like for me?' },
  { key: 'je.parent_child.6', band: FA, text: 'Today, when someone pushed past a limit, I was more like…', from: [REVEAL, MEANS], choices: ev('Named it calmly.', 'Let it go, then felt small.'), follow: 'What did it show me about the limit I want?', safety: 'family' },
  // Love.
  { key: 'je.lover_partner.1', band: LO, text: 'Today, when someone got close, I was more like…', from: [REVEAL, SHADOW], choices: ev('Stayed open.', 'Pulled back, or kept it light.'), follow: 'What felt unsafe about letting them in?' },
  { key: 'je.lover_partner.2', band: LO, text: 'Today, with people I care about, I was more like…', from: [CORE_SHADOW], choices: ev('Held them lightly.', 'Held on too tight.'), follow: 'What was I afraid of losing?' },
  { key: 'je.lover_partner.3', band: LO, text: 'Today, with an old hurt, I was more like…', from: [BLOCK, CORE_SHADOW], choices: ev('Let a little of it go.', 'Kept score in my head.'), follow: 'What would it take to let a little of it go?' },
  { key: 'je.lover_partner.4', band: LO, text: 'Today, in a close bond, I was more like…', from: [BACKSTORY, INCLUSION], choices: ev('Kept my own shape.', 'Lost track of what I wanted.'), follow: 'What did I want, that I set aside?' },
  { key: 'je.lover_partner.5', band: LO, text: 'Today, when someone felt distant, I was more like…', from: [TRIGGERED], choices: ev('Gave them room, and stayed calm.', 'Chased them for a sign they cared.'), follow: 'What do I need to feel safe without that sign?' },
  { key: 'je.lover_partner.6', band: LO, text: 'Today, on my own, I was more like…', from: [ILLUSION, ILLUSION_EXPLAINED], choices: ev('Felt whole as I am.', 'Felt something was missing without someone.'), follow: 'What could I give myself that I wait for from others?' },
  // Yourself.
  { key: 'je.self.1', band: YO, text: 'Today, when I had something to say, I was more like…', from: [BLOCK], choices: ev('Said it.', 'Kept it to myself.'), follow: 'What felt unsafe about speaking up?' },
  { key: 'je.self.2', band: YO, text: 'Today, when I did something well, I was more like…', from: [CORE_SHADOW], choices: ev('Let myself feel good about it.', 'Waited to be found out.'), follow: 'What would I say to a friend who did the same?' },
  { key: 'je.self.3', band: YO, text: 'Today, with a quiet moment, I was more like…', from: [BACKSTORY], choices: ev('Sat with myself for a bit.', 'Filled it with something to do.'), follow: 'What was I steering away from?' },
  { key: 'je.self.4', band: YO, text: 'Today, when things got hard, I was more like…', from: [TRIGGERED], choices: ev('Stayed clear about what mattered.', 'Went foggy and shut down.'), follow: 'What happened just before the fog came in?' },
  { key: 'je.self.5', band: YO, text: 'Today, with my feelings, I was more like…', from: [BLOCK, REVEAL], choices: ev('Let them show a little.', 'Held them in.'), follow: 'Which feeling wanted some room today?' },
  { key: 'je.self.6', band: YO, text: 'Today, about how I look or sound, I was more like…', from: [SHADOW], choices: ev('Was kind to myself.', 'Picked myself apart.'), follow: 'What would I say if someone I love said that about themselves?' },
  // Teachers.
  { key: 'je.guru.1', band: TE, text: 'Today, with a choice to make, I was more like…', from: [BACKSTORY, RECODE], choices: ev('Trusted my own sense.', 'Waited for someone to tell me.'), follow: 'What did I already know, deep down?' },
  { key: 'je.guru.2', band: TE, text: 'Today, with someone I look up to, I was more like…', from: [TRIGGERED], choices: ev('Saw them as a real person.', 'Put them on a pedestal.'), follow: 'What was I hoping they would decide for me?' },
  { key: 'je.guru.3', band: TE, text: 'Today, when I felt sure I was right, I was more like…', from: [CORE_SHADOW, REVERSE], choices: ev('Stayed curious about other views.', 'Got angry and dug in.'), follow: 'What might I have missed?' },
  { key: 'je.guru.4', band: TE, text: 'Today, when I wasn’t sure what to do, I was more like…', from: [SHADOW], choices: ev('Took a small step and learned.', 'Looked for a sign to decide for me.'), follow: 'What step could I take without the sign?' },
  { key: 'je.guru.5', band: TE, text: 'Today, with something I learned, I was more like…', from: [RECODE], choices: ev('Used it in a real way.', 'Saved it for some day.'), follow: 'What is one way to use it tomorrow?' },
  { key: 'je.guru.6', band: TE, text: 'Today, facing something unknown, I was more like…', from: [BLOCK], choices: ev('Stayed calm and curious.', 'Went round in circles in my head.'), follow: 'What do I actually know about it so far?' },
  // Faith.
  { key: 'je.divine.1', band: FT, text: 'Today, with how I came across, I was more like…', from: [SHADOW], choices: ev('Was myself, and let that be enough.', 'Worked hard to look a certain way.'), follow: 'Who was I trying to impress?' },
  { key: 'je.divine.2', band: FT, text: 'Today, with praise or likes, I was more like…', from: [SHADOW], choices: ev('Enjoyed it and moved on.', 'Needed more of it to feel all right.'), follow: 'What would feel like enough without it?' },
  { key: 'je.divine.3', band: FT, text: 'Today, when I needed help, I was more like…', from: [CORE_SHADOW, REVERSE], choices: ev('Asked for it.', 'Let pride keep me quiet.'), follow: 'What did I think asking would cost me?' },
  { key: 'je.divine.4', band: FT, text: 'Today, with rest and stillness, I was more like…', from: [REVEAL], choices: ev('Let myself be still.', 'Kept busy to prove my worth.'), follow: 'What would rest look like if I didn’t have to earn it?' },
  { key: 'je.divine.5', band: FT, text: 'Today, with meaning, I was more like…', from: [BLOCK], choices: ev('Felt my day was part of something.', 'Went through the motions.'), follow: 'What gave today even a little meaning?' },
  { key: 'je.divine.6', band: FT, text: 'Today, when things didn’t go my way, I was more like…', from: [INCLUSION, REVERSE], choices: ev('Let it unfold.', 'Gripped harder.'), follow: 'What was I trying to hold on to?' },

  // ------------------------------------------------------------------ His ten questions, shortened and plain (the Journal's optional second line)
  { key: 'jq.m.1', band: null, text: 'What matters most today, and what is my first step toward it?', from: ['Morning questions'] },
  { key: 'jq.m.2', band: null, text: 'What would I do today if I knew it would work out?', from: ['Morning questions'] },
  { key: 'jq.m.3', band: null, text: 'What task today builds something lasting, not just a feeling?', from: ['Morning questions'], skip: true, skipReason: 'Business words (it builds equity instead of emotion). The founder asked on 2026-12-01 to leave such questions out.' },
  { key: 'jq.m.4', band: null, text: 'Where might I try to prove myself today, and what will I do instead?', from: ['Morning questions'] },
  { key: 'jq.m.5', band: null, text: 'What feeling is leading me today, and do I want it to?', from: ['Morning questions'] },
  { key: 'jq.n.1', band: null, text: 'What old habit showed up today that I’m ready to leave behind?', from: ['Night questions'] },
  { key: 'jq.n.2', band: null, text: 'Where did I shrink or hold back today, for approval or comfort?', from: ['Night questions'] },
  { key: 'jq.n.3', band: null, text: 'Did I act from fear, a daydream or my true self today?', from: ['Night questions'] },
  { key: 'jq.n.4', band: null, text: 'What did my results show me about how true I was today?', from: ['Night questions'], skip: true, skipReason: 'Work words (results as feedback, aligned or performative). Shortened, it would ask a different question.' },
  { key: 'jq.n.5', band: null, text: 'What story about myself tried to hang on today, and what will I tell myself tomorrow?', from: ['Night questions'] },

  // ------------------------------------------------------------------ Your questions, from what you carry (workflow C): one journal question a carried line
  // `ji.<band>.<n>` answers `in.<band>.<n>`, from his Rewrite / Recode Pathway and Illusion Explained cells: a question to write about, never
  // advice. Journal's "Your questions" lists the ones for the lines a person carries, each with Write about this (the entry keeps the key).
  { key: 'ji.servant_leader.1', band: SL, text: 'Where did I feel safe today, even for a moment, and what made it so?', from: [RECODE] },
  { key: 'ji.servant_leader.2', band: SL, text: 'Who could I lean on this week, and what could I let them take?', from: [RECODE, ILLUSION_EXPLAINED] },
  { key: 'ji.friendship.1', band: FR, text: 'When did I feel I had to compete today, and what if there was enough for everyone?', from: [ILLUSION_EXPLAINED, RECODE] },
  { key: 'ji.friendship.2', band: FR, text: 'What could I share tomorrow just for fun, without it needing to be good?', from: [RECODE] },
  { key: 'ji.parent_child.1', band: FA, text: 'Where did I try to earn my place today, and what if I didn’t have to?', from: [RECODE, ILLUSION_EXPLAINED] },
  { key: 'ji.parent_child.2', band: FA, text: 'Where did I give way today, and what would a kind, clear no have sounded like?', from: [RECODE], safety: 'family' },
  { key: 'ji.lover_partner.1', band: LO, text: 'Who did I keep at a distance today, and what small step could bring them nearer?', from: [RECODE] },
  { key: 'ji.lover_partner.2', band: LO, text: 'When did I feel whole on my own today, without anyone else?', from: [ILLUSION_EXPLAINED] },
  { key: 'ji.self.1', band: YO, text: 'What would I do today if I believed I wasn’t late at all?', from: [ILLUSION_EXPLAINED] },
  { key: 'ji.self.2', band: YO, text: 'What did I think was unsafe to say today, and who could I say it to?', from: [RECODE] },
  { key: 'ji.guru.1', band: TE, text: 'Where did I trust my own sense today, even a little?', from: [RECODE] },
  { key: 'ji.guru.2', band: TE, text: 'Which question can I leave open for now, and what step can I take anyway?', from: [RECODE] },
  { key: 'ji.divine.1', band: FT, text: 'When did I feel I wasn’t alone today, and what was around me?', from: [RECODE] },
  { key: 'ji.divine.2', band: FT, text: 'What could I let go of a little today, trusting it isn’t the end?', from: [ILLUSION_EXPLAINED, RECODE] },
];

/** Every item by its key, in an object with no prototype, so a key someone sends ("constructor") finds nothing. */
export const BAND_WORD_BY_KEY: Readonly<Record<string, BandWord>> = Object.assign(Object.create(null) as Record<string, BandWord>, Object.fromEntries(BAND_WORDS.map((w) => [w.key, w])));

/** One item by its key, or null. Read through the item's own key only. */
export function bandWord(key: string): BandWord | null {
  return Object.hasOwn(BAND_WORD_BY_KEY, key) ? BAND_WORD_BY_KEY[key]! : null;
}
