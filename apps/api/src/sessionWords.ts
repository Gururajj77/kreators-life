import type { RelationshipKey } from '@kreators/shared';
import type { WeighingKey } from '@kreators/shared/sessionSounds';
export type { SessionWords } from '@kreators/shared/sessionSounds';

// ---------------------------------------------------------------------------
// The short strategy session's words (2026-11-30, the founder's ask to make the session simpler "by asking the right questions"). They are
// our own plain words, written from the founder's table (The Relationship Method + 7RP + OS Table, V3.0), whose footer says "Do not Share
// elsewhere". So they live here, in the Worker only, and reach a signed-in person through GET /session/words and nothing else: never a web
// chunk or a file under /assets/, the public site, its .md copies, llms.txt, the question bank, public Help, an email, a log line or AI chat
// (the route refuses a call AI chat makes). The keys, the feeling each line points to and the rules are in @kreators/shared/sessionSounds;
// sessionSounds.test.ts holds the two together and checks that no file of the web app or of shared carries these words.
//
// Each line is first person, plain and kind. No diagnosis, no faith words and no game words; the table's heavier items are left out. The
// column of the table each line was written from is noted in a comment beside it, never shipped.
// ---------------------------------------------------------------------------

/** The first step's choices: what is weighing on you most. Up to three are picked. */
export const WEIGHING_LABELS: Readonly<Record<WeighingKey, string>> = {
  // Emotional block (fear, financial stress) and shadow symptom (distraction) of Servant Leader; overspending of Family.
  money: 'Money, work or not enough time',
  // Shadow symptom of Servant Leader (procrastination, comfort) and of Self (avoidance masks as busyness).
  start: 'Putting things off, or low energy',
  // Shadow symptom of Friends and Siblings (people-pleasing, social over-adaptation).
  fit: 'Fitting in, or saying yes too much',
  // Backstory of Family (the quiet one, the emotional caretaker).
  home: 'Things at home with family',
  // Emotional block of Partner and Lover (grief, fear of loss).
  love: 'My love life, or being single',
  // Shadow symptom of Self (self-doubt, fear of being seen).
  doubt: 'Self-doubt, or how I see myself',
  // Shadow symptom of Servant Leader (shame in body or health), and Self, where health sits in the app.
  health: 'My health, sleep or body',
  // Backstory of Guru and Disciple (seeks outside authority, feels let down by teachers).
  guide: 'Who to learn from, or who to trust',
  // Emotional block of the Divine (no purpose, emptiness), and Guru's confusion.
  lost: 'Feeling lost, or that nothing means much',
};

/** The lines, three a relationship, keyed `<relationship>.<1-3>` as in SOUND_LINE_LEVELS. */
export const SOUND_LINE_TEXT: Readonly<Record<string, string>> = {
  // Triggered emotion (overwhelm and responsibility) and backstory. Points to Fear.
  'servant_leader.1': 'I feel I have to hold everything together, or it will all fall apart.',
  // Shadow symptom (procrastination, comfort). Points to Apathy.
  'servant_leader.2': 'I keep putting off starting, even on work that matters to me.',
  // Backstory (the team lead who never rests). Points to Guilt.
  'servant_leader.3': 'Resting makes me feel guilty, so I hardly ever stop.',
  // Shadow symptom (people-pleasing, overgiving). Points to Desire.
  'friendship.1': 'I say yes to keep people happy, even when I want to say no.',
  // Triggered emotion (comparison). Points to Shame.
  'friendship.2': 'I compare myself with my friends, and I come off worse.',
  // Backstory (overthinking texts, ghosting). Points to Fear.
  'friendship.3': 'I overthink my messages, or go quiet, so I don’t get left out.',
  // Backstory ("My needs were too much"). Points to Fear.
  'parent_child.1': 'With family, I keep my needs to myself so things stay calm.',
  // Triggered emotion (guilt, freeze or collapse). Points to Guilt.
  'parent_child.2': 'After time with family, I feel guilty, or I just shut down.',
  // Backstory (the emotional caretaker). Points to Desire.
  'parent_child.3': 'At home, I look after everyone’s feelings except my own.',
  // Backstory ("Love means losing myself"). Points to Desire.
  'lover_partner.1': 'In love, I lose myself and hold on too tight.',
  // Shadow symptom (can't sit with vulnerability). Points to Fear.
  'lover_partner.2': 'When someone gets close, I pull away or keep it light.',
  // Emotional block and triggered emotion (grief, abandonment). Points to Grief.
  'lover_partner.3': 'I’m still hurting from a past love, or scared of losing this one.',
  // Shadow symptom (self-doubt, fear of being seen). Points to Fear.
  'self.1': 'I doubt myself, and I’m scared of being really seen.',
  // Shadow symptom (shame about voice or appearance). Points to Shame.
  'self.2': 'I’m hard on how I look or sound, and I keep trying to fix myself.',
  // Backstory and triggered emotion (fog). Points to Apathy.
  'self.3': 'Without a role to play, I’m not sure who I am.',
  // Backstory ("If I please the wise one..."). Points to Desire.
  'guru.1': 'I look for someone wiser to tell me what to do.',
  // Backstory (feels betrayed by teachers, rebels). Points to Anger.
  'guru.2': 'When advice doesn’t fit, I feel let down and push back hard.',
  // Shadow symptom and emotional block (chasing signs, overthinking). Points to Fear.
  'guru.3': 'I overthink what to believe, so I chase answers but rarely act.',
  // Emotional block and triggered emotion (no purpose, emptiness). Points to Apathy.
  'divine.1': 'Some days, I feel like nothing means much.',
  // Backstory and core shadow (the ego carries it all, pride). Points to Pride.
  'divine.2': 'I feel I must carry everything alone, with nothing bigger to lean on.',
  // Shadow symptom (living for others' approval). Points to Desire.
  'divine.3': 'I care a lot about how I look to others, and it never feels enough.',
};

/** What each relationship is about, one line, for the read-back. */
export const RELATIONSHIP_ABOUT: Readonly<Record<RelationshipKey, string>> = {
  // Inclusion pattern and what it means (disidentify from survival-only thinking).
  servant_leader: 'Standing steady before you carry others.',
  // What it means (safe self-expression) and inclusion pattern.
  friendship: 'Sharing safely, and meeting people as equals.',
  // What it means (boundaries, not walls).
  parent_child: 'Caring for others with clear limits.',
  // Backstory turned round ("Love means losing myself").
  lover_partner: 'Loving without losing yourself.',
  // What it means (speak your truth).
  self: 'Being seen, and saying what is true.',
  // What it means (clarity and humility).
  guru: 'Learning with humility and your own clear sense.',
  // Inclusion pattern (surrender), without faith words.
  divine: 'Letting go of control, and feeling part of something bigger.',
};

/**
 * What each relationship holds up: one line from it to the one above it, and for the top one the loop back to the heart. From his notes on
 * how the pyramid works ("each higher level includes the lessons and balance of the layers below it"; "the loop completes at the top").
 */
export const HOLDS_UP: Readonly<Record<RelationshipKey, string>> = {
  servant_leader: 'A steady base at work and with money makes it safe to open up to friends.',
  friendship: 'Feeling safe with friends makes it easier to set kind limits at home.',
  parent_child: 'Clear limits at home let you love without losing yourself.',
  lover_partner: 'Love that keeps you whole helps you show who you really are.',
  self: 'Knowing your own voice lets you learn from others without giving yourself away.',
  guru: 'Learning with humility opens the way to something bigger than you.',
  divine: 'At the top, the loop comes back to the heart: rest, care and love.',
};
