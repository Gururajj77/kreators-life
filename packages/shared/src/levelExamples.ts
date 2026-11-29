/**
 * Everyday examples of the top of the map in each of the seven relationships (2026-11-29, the founder: "just one question from last
 * week is not a good indicator, instead use 3 examples where they can confirm even if it is not just last week, it can be a recurring
 * pattern too"). For each relationship: three situations for each level at Inner light (400) and above, Inner light, Inner wisdom,
 * Inner love and Oneness, and three for Courage (200), acting with courage in that relationship instead of avoiding it. A person who
 * places a relationship high ticks the ones that happen for them, often or again and again, in place of one line of proof.
 *
 * Each line is first person, one sentence, an everyday situation that keeps coming back (never "last week"), our own words, plain
 * (Flesch 60 or above), with no claim, no therapy talk and no diagnosis; the three of one level say different things, and no line is
 * used twice. A shared test checks all of it and that the relationships match `RELATIONSHIPS`.
 *
 * A leaf: it imports nothing, not even a type (the seven keys are declared here), so it can be its own chunk and never part of the
 * shared chunk in the first download. The level of each key is in `MAP_LEVELS` (400 Inner light, 440 Inner wisdom, 500 Inner love,
 * 540 Oneness) and `COURAGE` (200).
 */

/** The seven relationships, the same keys as `RelationshipKey` in core.ts (a shared test holds them together). */
type RelationshipKey = 'servant_leader' | 'friendship' | 'parent_child' | 'lover_partner' | 'self' | 'guru' | 'divine';

/** The levels that have examples: the four at Inner light and above, by their value on the map, and Courage. */
export const EXAMPLE_KEYS = ['400', '440', '500', '540', 'courage'] as const;
export type ExampleKey = (typeof EXAMPLE_KEYS)[number];

export const EXAMPLES: Readonly<Record<RelationshipKey, Readonly<Record<ExampleKey, readonly [string, string, string]>>>> = {
  servant_leader: {
    '400': [
      'I can tell which clients or tasks bring in most of my money, and I spend my time on those.',
      'When money gets tight, I look at the numbers and find the leak before I panic.',
      'When the same problem keeps coming back at work, I fix what causes it, not just the moment.',
    ],
    '440': [
      'I turn down work that pays well when it goes against what I stand for.',
      'When a deal feels wrong, I trust that and walk away calmly, even when money is short.',
      'I set my price from what my work is worth, and I say it without saying sorry.',
    ],
    '500': [
      'I help a teammate who is stuck, and I don’t need the credit for it.',
      'I check in with a client after the job is done because I care how it went for them.',
      'I share what I know at work freely, even with people who could compete with me.',
    ],
    '540': [
      'When someone on my team grows past me, I feel proud, not threatened.',
      'I use what I earn to lift others too, like paying fairly or helping someone start out.',
      'A client’s success feels like my own win, even when my name is not on it.',
    ],
    courage: [
      'I feel nervous asking for a raise or a higher fee, and I ask anyway.',
      'When a client pays late, I send the reminder instead of waiting and hoping.',
      'I share my idea in the meeting, even when I’m scared it will sound silly.',
    ],
  },
  friendship: {
    '400': [
      'I can tell which friends leave me feeling better, and I make time for them first.',
      'I notice when a friendship has turned one-sided, and I can see my part in it.',
      'When a friend goes quiet, I can often guess why and reach out in the right way.',
    ],
    '440': [
      'I say no to plans that don’t suit me, and my friends know it isn’t personal.',
      'I put my time into a few close friends rather than a crowd of easy ones.',
      'When a friend and I disagree, I stay calm and keep the friendship bigger than the fight.',
    ],
    '500': [
      'I show up for a friend on a hard day without keeping track of who owes whom.',
      'I cheer for a friend’s good news, even when I’m going through a rough patch myself.',
      'I remember the small things my friends tell me, and I ask about them later.',
    ],
    '540': [
      'When a friend gets the thing I wanted, I feel happy for them, with no sting.',
      'I bring my friends together so they can help each other, not only me.',
      'A friend’s hard time feels like my own, so I help without being asked.',
    ],
    courage: [
      'I feel awkward reaching out after a long gap, and I send the message anyway.',
      'When a friend hurts me, I tell them calmly instead of going quiet.',
      'I say no to a plan I don’t want, even when I worry they will stop asking me.',
    ],
  },
  parent_child: {
    '400': [
      'I can see which of my parents’ habits I copy, and I notice when one shows up in me.',
      'When the same family fight starts, I can see where it is going and step out of it.',
      'I understand why my family reacts the way they do, even when I don’t agree.',
    ],
    '440': [
      'I make my own choices and tell my family calmly, without needing them to agree.',
      'I visit and help at home because it matters to me, not out of guilt.',
      'I teach the younger ones in my family by how I act, not by giving lectures.',
    ],
    '500': [
      'I have let go of an old hurt in my family, and I treat that person warmly now.',
      'I call home just to hear how they are, with nothing to ask for.',
      'I thank my parents for things they did for me, even the small ones.',
    ],
    '540': [
      'When my family is doing well, I feel at peace, even after a hard day of my own.',
      'Looking after an older parent feels like part of my own life, not a chore.',
      'A win for anyone in my family feels like a win for all of us.',
    ],
    courage: [
      'When a family talk gets tense, I stay in the room and say how I feel.',
      'I bring up an old hurt with my family calmly instead of letting it sit.',
      'I say no to a family request I can’t take on, even when I worry they’ll be upset.',
    ],
  },
  lover_partner: {
    '400': [
      'I can spot the same fight starting between us, and I can say what is really going on.',
      'I notice what makes my partner feel loved, even when it is not what I would want.',
      'When I feel jealous, I can see where it comes from instead of acting on it.',
    ],
    '440': [
      'When we disagree, I say what I need calmly and listen to what they need.',
      'I give my partner room for their own friends and plans, and I don’t feel threatened.',
      'I make choices for us from what we both value, not from fear of losing them.',
    ],
    '500': [
      'I do kind things for my partner without counting what I get back.',
      'After a fight, I say sorry first when I see my part, without making it a deal.',
      'I back my partner’s dreams, even when they take time away from me.',
    ],
    '540': [
      'When my partner has a good day, my whole day feels lighter too.',
      'My partner and I make big plans as a team, and their dreams count as much as mine.',
      'Caring for my partner when they are sick or low feels natural, not like giving something up.',
    ],
    courage: [
      'I bring up what bothers me instead of hoping my partner will guess.',
      'I ask someone out or say how I feel, even when I’m scared of a no.',
      'After a fight, I start the hard talk instead of waiting for it to blow over.',
    ],
  },
  self: {
    '400': [
      'I can tell how my sleep, meals and movement shape my day, and I plan around that.',
      'I notice when I reach for my phone or a snack to get away from a feeling.',
      'When I break a promise to myself, I look at what got in the way and change it.',
    ],
    '440': [
      'I rest when I need to, and I don’t feel lazy for it.',
      'I keep my routine on hard days because I know why it matters to me.',
      'I say no to a late night when I know it will cost me the next day.',
    ],
    '500': [
      'After a mistake, I talk to myself kindly, the way I would talk to a friend.',
      'I cook a good meal or take a walk because I care about my body, not to punish it.',
      'I dress for comfort and for me, not to hide how I look.',
    ],
    '540': [
      'When I take care of myself, I notice the people around me are calmer too.',
      'Looking after my health feels like looking after the people who count on me.',
      'I make time for myself so I can show up fully for others, and it doesn’t feel selfish.',
    ],
    courage: [
      'I book the check-up I keep putting off, even when I’m scared of what it will show.',
      'I try something new, like a class or a sport, even when I think I’ll look silly.',
      'I put the phone down and go to bed on time, even when part of me wants one more video.',
    ],
  },
  guru: {
    '400': [
      'I can see why a piece of advice works, so I can use it in a new place.',
      'I notice which teachers help me grow and which only tell me what I want to hear.',
      'When I keep getting stuck at the same point, I can see the skill I am missing.',
    ],
    '440': [
      'I take advice from many people and keep what fits my own life.',
      'I question a teacher kindly when something doesn’t add up, and I still respect them.',
      'I choose what to learn next because it matters to me, not because it is popular.',
    ],
    '500': [
      'I am grateful to the people who taught me, and I tell them so.',
      'I help a beginner for free, the way someone once helped me.',
      'I take hard feedback as a gift, without rushing to defend myself.',
    ],
    '540': [
      'When someone I taught does better than me, I feel proud of them.',
      'I learn from the people I teach as much as they learn from me.',
      'Teaching what I know and learning something new feel like the same thing to me.',
    ],
    courage: [
      'I show my work to someone who knows more, even when I’m scared of what they’ll say.',
      'I ask my question in class or at work, even when I think it may sound basic.',
      'I reach out to someone I look up to and ask for help or advice.',
    ],
  },
  divine: {
    '400': [
      'I can tell that my calmest days are often the days I prayed or sat still first.',
      'I watch my worries come and go, and I don’t hold on to each one.',
      'When things go wrong, I can often see what they taught me later on.',
    ],
    '440': [
      'I keep my word on small things, like handing back extra change, because it fits who I want to be.',
      'I make big choices from my values, even when another choice would be easier.',
      'I keep my practice on busy days because I know what it gives me.',
    ],
    '500': [
      'My practice makes me more patient with the people who test me.',
      'I pray for or wish well to people I find hard, not only to the people I love.',
      'I give my time or money quietly, without needing anyone to know.',
    ],
    '540': [
      'When I sit in silence, I feel close to everyone and everything around me.',
      'I see the same light in a stranger as in the people I love.',
      'I let go of what I can’t control, and I feel at peace with how things turn out.',
    ],
    courage: [
      'I keep my practice going on the days I doubt it, instead of dropping it.',
      'I share what I believe with someone close, even when I worry they will judge me.',
      'I go back to prayer or meditation after a long break, without waiting to feel ready.',
    ],
  },
};

/** The three examples for one relationship and key, or null for a relationship or key that has none (looked up through own keys). */
export function examplesFor(relationship: string, key: string): readonly [string, string, string] | null {
  if (!Object.hasOwn(EXAMPLES, relationship)) return null;
  const levels = EXAMPLES[relationship as RelationshipKey];
  return Object.hasOwn(levels, key) ? levels[key as ExampleKey] : null;
}
