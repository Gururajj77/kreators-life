import type { RelationshipKey } from '@kreators/shared';

/**
 * The 7RP reference (2026-11-30, the founder: "take the core details from the table and show it inside a toggle inside each pillar as a
 * reference, can remove faith specific lines and dota kind of roles, but other elements can be included from my uploaded docs, like
 * archetypes, healing sounds, traits, affirmations, body clues, organs, recode, backstory, animals, tcm, elements, divine assignments, chakra,
 * colors etc ... skip the ones that are hard claims that may cause legal troubles, include the rest of them").
 *
 * The words come from his 7RP table (copyright FyndFlow by BrandingBum, "Do not Share elsewhere"), checked against the traditions they lean
 * on and rewritten so they claim nothing: no practice, sound, tone or animal is said to heal, cure, treat or change the body; Body clues name
 * only where some people feel it, with the care line under them; the Dota roles, the brain and hormone column, deity names and weekdays and
 * the faith-specific lines stay out. Where the table departs from a tradition (Servitude's element, Faith's qigong sound, element and organ,
 * the crown's seed sound) the card shows the tradition and says so.
 *
 * Where it may be read: only by someone signed in, through GET /api/pillars/:key/reference (routes/pillars.ts), drawn by a pillar page's
 * closed "7RP reference" fold. Never in packages/shared or apps/web (a web chunk under /assets/ opens with no session), the public site, its
 * static copies, llms.txt, public Help, an email, the export, a log line or AI chat. scripts/reference/check.mjs (run by scan.sh) holds the
 * never list, the dashes, the readability and that nothing outside apps/api imports this file.
 *
 * It imports nothing at run time (the check loads it with Node's strip-types), so the route adds each pillar's name.
 */

export const REFERENCE_SOURCE = 'From the 7RP table, with ideas from old traditions. They are for reflection. They are not science.';
export const REFERENCE_CREDIT = '7RP table copyright FyndFlow by BrandingBum.';
/** The care line, word for word, under Body clues on every card. */
export const REFERENCE_CARE = 'This is a tradition, not medical advice. If something hurts or keeps coming back, see a doctor.';
/** Beside "Its part of the scale", so it is never read as the person's own placement, which the same page shows. */
export const REFERENCE_SCALE_NOTE = 'Where this relationship sits in the 7RP, not where you are.';
/**
 * Under REFERENCE_SCALE_NOTE, where the map's levels come from (2026-12-01, round 12, the lead's to-do 26, r11-31; the founder's standing
 * rule "basically apply your suggestions"). The app's own words, not the table's, so the screens that draw the scale without this card
 * (Pillars' The scale, the life map's The whole map) may say it too; the lawyer's answer on the founder's list may change its words.
 */
export const REFERENCE_SCALE_CREDIT = 'The map’s levels build on David R. Hawkins’ writing on consciousness. We use them to reflect, not to measure.';
/** Under How to make it: teachers render the six sounds differently, and the practice is slow and soft. */
export const REFERENCE_SOUND_NOTE = 'Teachers differ. Go gently.';
/** Under Family's What they show you, since it names harm. */
export const REFERENCE_FAMILY_SAFETY = 'If someone is hurting you, you deserve to be safe. Talk to someone you trust, or call your local emergency number (112 in India).';

export const REFERENCE_GROUPS = [
  { key: 'body', title: 'Body and sound' },
  { key: 'who', title: 'Who you are here' },
  { key: 'story', title: 'Story and shadow' },
  { key: 'way', title: 'The way up' },
] as const;
export type ReferenceGroupKey = (typeof REFERENCE_GROUPS)[number]['key'];

/** Every field of a card, in the order it is shown, with its group, its label and any line that always sits under it. */
export const REFERENCE_FIELDS = [
  { key: 'colour', group: 'body', label: 'Colour' },
  { key: 'chakra', group: 'body', label: 'Chakra' },
  { key: 'element', group: 'body', label: 'Element (Chinese medicine)' },
  { key: 'organs', group: 'body', label: 'Organs' },
  { key: 'qigong', group: 'body', label: 'Qigong sound' },
  { key: 'howTo', group: 'body', label: 'How to make it', note: REFERENCE_SOUND_NOTE },
  { key: 'seed', group: 'body', label: 'Seed sound and note' },
  { key: 'tone', group: 'body', label: 'Tone' },
  { key: 'animal', group: 'body', label: 'Animal to move like' },
  { key: 'bodyClues', group: 'body', label: 'Body clues', care: REFERENCE_CARE },
  { key: 'about', group: 'who', label: 'What it is about' },
  { key: 'affirmation', group: 'who', label: 'Affirmation' },
  { key: 'coreArchetype', group: 'who', label: 'Core archetype' },
  { key: 'archetypes', group: 'who', label: 'Archetypes' },
  { key: 'traits', group: 'who', label: 'Traits' },
  { key: 'keyStrength', group: 'who', label: 'Key strength' },
  { key: 'corePurpose', group: 'who', label: 'Core purpose' },
  { key: 'hiddenDesign', group: 'who', label: 'Hidden design' },
  { key: 'backstory', group: 'story', label: 'Backstory' },
  { key: 'innerChild', group: 'story', label: 'Inner child pattern' },
  { key: 'coreShadow', group: 'story', label: 'Core shadow' },
  { key: 'shadowSigns', group: 'story', label: 'Shadow signs' },
  { key: 'triggered', group: 'story', label: 'Triggered emotion' },
  { key: 'block', group: 'story', label: 'Emotional block' },
  { key: 'illusion', group: 'story', label: 'Core illusion' },
  { key: 'illusionExplained', group: 'story', label: 'The illusion explained' },
  { key: 'theyShow', group: 'story', label: 'What they show you' },
  { key: 'scale', group: 'way', label: 'Its part of the scale', note: REFERENCE_SCALE_NOTE, credit: REFERENCE_SCALE_CREDIT },
  { key: 'reverse', group: 'way', label: 'Reverse logic' },
  { key: 'recode', group: 'way', label: 'Recode' },
  { key: 'transformed', group: 'way', label: 'Emotion transformed' },
  { key: 'practice', group: 'way', label: 'A practice to try' },
  { key: 'builds', group: 'way', label: 'How it builds' },
  { key: 'match', group: 'way', label: 'Why this match works' },
  { key: 'oneLine', group: 'way', label: 'In one line' },
] as const satisfies readonly { key: string; group: ReferenceGroupKey; label: string; note?: string; credit?: string; care?: string }[];
export type ReferenceFieldKey = (typeof REFERENCE_FIELDS)[number]['key'];

/** The labels where a quoted belief may say "must" or "should": the card names it as the belief or the illusion, never tells the reader. */
export const REFERENCE_BELIEF_FIELDS: readonly ReferenceFieldKey[] = ['backstory', 'illusionExplained'];

/** The seven cards, bottom of the 7RP to the top. The type makes every card hold every field. */
export const REFERENCE_CARDS: Readonly<Record<RelationshipKey, Readonly<Record<ReferenceFieldKey, string>>>> = {
  servant_leader: {
    colour: 'Red.',
    chakra: 'Root, Muladhara. At the base of the spine.',
    element: 'Water. Chinese medicine puts the kidneys under water.',
    organs: 'Traditional Chinese Medicine pairs this with the kidneys and bladder. It links them with fear and with your deepest reserve.',
    qigong: 'CHOO. In the qigong practice Liu Zi Jue, chui is the kidney sound.',
    howTo: 'Round your lips and blow out a slow, soft “choo”.',
    seed: 'LAM. A modern pairing gives it the note C, or Sa.',
    tone: '396 Hz, the tone some modern sound practices pair with the root.',
    animal: 'The bear. Steady and grounded. In the Five Animal Frolics, a qigong set, the bear moves slow and heavy.',
    bodyClues: 'Where some people feel it: the legs, knees and lower back.',
    about: 'Steadiness, survival, safety, a firm base.',
    affirmation: 'I am grounded. I am safe. Life supports me in every way.',
    coreArchetype: 'The Strategic Orphan.',
    archetypes: 'The Orphan and the Innocent, from Pearson and Mark’s twelve. The Warrior, from Moore and Gillette’s four.',
    traits: 'Seeks safety, trust and belonging. Fears being left. Needs steady ground. Focus: safety, survival, grounding.',
    keyStrength: 'Protects and holds the base. Wants the whole team safe, not the glory.',
    corePurpose: 'You are made to serve, not just survive. Fear melts when you feel safe in your body.',
    hiddenDesign: 'You hold strategy and vision. You are here to build movements, not just get through the day. Your body is made for work that matters.',
    backstory: '“I must hold it all together, or everything falls apart.” Often the eldest child, a quiet third parent, or the team lead who never rests. Being perfect feels like being loved.',
    innerChild: 'The Overachiever and the Good Child.',
    coreShadow: 'Fear, control, sluggishness, freezing up.',
    shadowSigns: 'Hooked on comfort. Putting off your start. Easily distracted. Shame about your body or health.',
    triggered: 'Overwhelm, and too much responsibility.',
    block: 'Fear, insecurity, money stress, feeling unsteady.',
    illusion: 'Control.',
    illusionExplained: 'Thinking that leading means managing every move. Real leading is letting go and calming down together, not ruling.',
    theyShow: 'A controlling person may show you how you run from responsibility. You mix up leading with ruling, so you stay passive to feel safe.',
    scale: 'Shame to Fear.',
    reverse: 'Control kills trust.',
    recode: 'Rest is not failure. Lead by letting go. Let the people you serve see you breathe out. Slow your breath, tell stories, hand work over.',
    transformed: 'From fear to grounded power and safety.',
    practice: 'Walk barefoot on grass or soil for five to ten minutes, where it is safe.',
    builds: 'Starts alone. Learns to stand strong before helping others. Builds rooted care from the ground up.',
    match: 'Survival, security, a firm base.',
    oneLine: 'Step out of survival-only thinking.',
  },
  friendship: {
    colour: 'Orange.',
    chakra: 'Sacral, Svadhisthana. The lower belly and pelvis.',
    element: 'Wood. Chinese medicine links wood with growth, and with anger when it is blocked.',
    organs: 'Traditional Chinese Medicine pairs this with the liver and gallbladder. It says the liver keeps things flowing.',
    qigong: 'SHHH. In Liu Zi Jue, xu is the liver sound.',
    howTo: 'Lips a little open, a long, soft “shhh”.',
    seed: 'VAM. A modern pairing gives it the note D, or Re.',
    tone: '417 Hz, the tone some modern sound practices pair with the sacral centre.',
    animal: 'The tiger. Strength that flows. In the Five Animal Frolics, the tiger moves with power.',
    bodyClues: 'Where some people feel it: the lower belly and hips.',
    about: 'Creativity, joy, play, feelings on the move.',
    affirmation: 'I deserve pleasure, joy and emotional freedom.',
    coreArchetype: 'The Chaotic Mirror.',
    archetypes: 'The Lover, in both Pearson and Mark’s twelve and Moore and Gillette’s four.',
    traits: 'Seeks closeness, passion and connection. Fears feeling cut off and empty. Focus: pleasure, feelings, creativity.',
    keyStrength: 'Connects people, lifts the mood, follows a hunch and builds closeness.',
    corePurpose: 'Anger can mean a part of you is blocked. Letting it out safely helps you speak freely and get close.',
    hiddenDesign: 'You are made to gather the left-out. You bring a spirit of real belonging. You help others feel safe to be seen. You may know how being left out feels.',
    backstory: '“I’m only safe if I fit in, or disappear.” Friendships built on doing too much, or on hiding. Fear of being rejected leads to shape-shifting, overthinking texts, or ghosting.',
    innerChild: 'The Rescuer and the Avoider.',
    coreShadow: 'Lust, shame, craving, clinging, giving too much.',
    shadowSigns: 'Fear of being rejected or left. People-pleasing. Bending yourself to fit in. Feeling like the outsider. Giving too much, or hiding parts of you.',
    triggered: 'Comparison and panic.',
    block: 'Guilt, shame, a creative block, fear of closeness.',
    illusion: 'Scarcity.',
    illusionExplained: 'Thinking love, attention or belonging must be earned, fought for or hoarded. Real friendship flows from plenty and shared safety.',
    theyShow: 'An argumentative person may show you how much you avoid conflict. You fear a falling-out so much that you fake peace and swallow what hurts.',
    scale: 'Desire to Courage.',
    reverse: 'Scarcity kills connection.',
    recode: 'Calm down together before you connect. Let friendship feel safe, not like a threat. Go slow, say what is true, play. Choose being there over performing. Walk with a friend.',
    transformed: 'From shame and craving to creative flow and innocent joy.',
    practice: 'Dance freely, or do gentle stretches that open the hips.',
    builds: 'Builds on the self. Learns to share safely, play with who you are, and connect as equals.',
    match: 'Flow, growth, boundaries.',
    oneLine: 'Let go of codependency. Learn to show yourself safely.',
  },
  parent_child: {
    colour: 'Yellow.',
    chakra: 'Solar plexus, Manipura. Just above the navel.',
    element: 'Earth. Chinese medicine links earth with nourishment, and with worry and overthinking.',
    organs: 'Traditional Chinese Medicine pairs this with the spleen and stomach.',
    qigong: 'WHOO. In Liu Zi Jue, hu is the spleen sound.',
    howTo: 'Round your lips and breathe out a low, warm “whoo”.',
    seed: 'RAM. A modern pairing gives it the note E, or Ga.',
    tone: '528 Hz, the tone some modern sound practices pair with the solar plexus.',
    animal: 'The monkey. Playful focus. In the Five Animal Frolics, the monkey moves light and quick.',
    bodyClues: 'Where some people feel it: the stomach and digestion.',
    about: 'Will, power, emotional hunger, who you are, boundaries.',
    affirmation: 'I am powerful. I trust my choices and inner fire.',
    coreArchetype: 'The Wounded Inner Ally.',
    archetypes: 'The Warrior, from Pearson’s twelve, or the Hero, as Mark and Pearson call it. The King, from Moore and Gillette’s four (Pearson and Mark call it the Ruler).',
    traits: 'Seeks achievement, mastery and courage. Fears weakness or failing. Focus: power, will, self-worth.',
    keyStrength: 'Sets the tone and takes charge, firmly and with a plan. Takes responsibility.',
    corePurpose: 'Worry is stuck willpower. Once you work it through, it turns into calm leadership.',
    hiddenDesign: 'You are here to provide and to give. You are meant to be a safe place for others. What you have is meant to flow on to them.',
    backstory: '“My needs were too much. I shut down to stay loved.” Home felt unsteady, cold or too much. You became the quiet one, or the one who looked after everyone’s feelings.',
    innerChild: 'The Victim and the Enabler.',
    coreShadow: 'Greed, entitlement, overwhelm.',
    shadowSigns: 'Holding on too tight. Overspending. Fear of not having enough. Feeling unsafe with money or feelings. Wanting control over others.',
    triggered: 'Guilt, freezing, or shutting down.',
    block: 'Feeling powerless, low self-worth, anger.',
    illusion: 'Unworthiness.',
    illusionExplained: 'Thinking your worth depends on fitting in, doing well or obeying. Childhood can teach us that love comes with conditions.',
    theyShow: 'When someone crosses your lines, notice where your boundaries need to grow. If you learned early that love came with pain, you may meet that pattern again. Harm is never your fault.',
    scale: 'Courage to Willingness.',
    reverse: 'Jealousy kills peace.',
    recode: 'Re-parent the parts that froze. Calm yourself with warmth, eye contact and your feet on the ground. Take up space in your family. Speak slowly. Choose being there over pleasing.',
    transformed: 'From worry and greed to purpose, trust and aligned will.',
    practice: 'Sit in gentle morning sun for a few minutes, or chant RAM.',
    builds: 'Learns to protect and lead. Balances care for others with clear power and boundaries.',
    match: 'Willpower, nourishment.',
    oneLine: 'Build boundaries, not walls. Choose courage over control.',
  },
  lover_partner: {
    colour: 'Green.',
    chakra: 'Heart, Anahata. The middle of the chest.',
    element: 'Fire. Chinese medicine calls the heart the emperor and says it houses the spirit, shen.',
    organs: 'Traditional Chinese Medicine pairs this with the heart and small intestine.',
    qigong: 'HAAA. In Liu Zi Jue, he is the heart sound.',
    howTo: 'Mouth open, a soft, open “haaa” from the chest.',
    seed: 'YAM. A modern pairing gives it the note F, or Ma.',
    tone: '639 Hz, the tone some modern sound practices pair with the heart.',
    animal: 'The deer. Graceful reach. In the Five Animal Frolics, the deer moves gently and stretches.',
    bodyClues: 'Where some people feel it: the chest and upper back.',
    about: 'Closeness, love, grief, an open heart.',
    affirmation: 'I am open to love and forgiveness. I am love.',
    coreArchetype: 'The Abandoned Twin Flame.',
    archetypes: 'The Caregiver, from Pearson and Mark’s twelve. The Lover and the Magician together, from Moore and Gillette’s four.',
    traits: 'Seeks to protect and care. Fears being selfish or unloved. Focus: love, kindness, relationships.',
    keyStrength: 'A warm, strong presence. Leads with heart and story.',
    corePurpose: 'Love is not clinging. You were made for a deep, chosen bond, not codependence.',
    hiddenDesign: 'You are made for deep, lasting love. You bring care into closeness.',
    backstory: '“Love means losing myself.” Always on alert in love. Drawn to partners who are not really there. Needs proof of love to feel safe.',
    innerChild: 'The Clingy Child and the Manipulator.',
    coreShadow: 'Clinging, jealousy, fear of being left, resentment.',
    shadowSigns: 'Craving closeness in ways that leave you emptier. Living in a fantasy of love. Finding it hard to stay open.',
    triggered: 'Shame, fear of being left, grasping.',
    block: 'Grief, heartbreak, resentment, fear of loss.',
    illusion: 'Separation.',
    illusionExplained: 'Thinking you are not whole without someone, or that love means merging. Real closeness honours two whole people.',
    theyShow: 'A clingy, needy person may show you how much you fear closeness. You want to be seen, but when someone gets close, old hurts shout “danger”.',
    scale: 'Willingness to Inner love.',
    reverse: 'Fear kills love.',
    recode: 'Practise safe closeness. Name what is happening without falling apart. Come back to feeling safe. Build small rituals of closeness, like a slow dance.',
    transformed: 'From pain and jealousy to sacred closeness and devoted love.',
    practice: 'Give yourself a hug. Write down what you are grateful for.',
    builds: 'Deepens trust. Learns to love without losing yourself. Builds close, safe and equal bonds.',
    match: 'Love, passion, warmth.',
    oneLine: 'Let love show you what you project. Closeness is a mirror.',
  },
  self: {
    colour: 'Blue.',
    chakra: 'Throat, Vishuddha. The throat and neck.',
    element: 'Metal. Chinese medicine links metal with breath, grief and letting go.',
    organs: 'Traditional Chinese Medicine pairs this with the lungs and large intestine.',
    qigong: 'SSSS. In Liu Zi Jue, si is the lung sound.',
    howTo: 'Teeth lightly together, a slow “sss” like a snake.',
    seed: 'HAM, said “hum”. A modern pairing gives it the note G, or Pa.',
    tone: '741 Hz, the tone some modern sound practices pair with the throat.',
    animal: 'The crane. Lifting up. In the Five Animal Frolics, the crane moves with balance and lightness.',
    bodyClues: 'Where some people feel it: the throat, jaw and neck.',
    about: 'Integrity, truth, speaking up, clear boundaries.',
    affirmation: 'My voice matters. I speak my truth with clarity.',
    coreArchetype: 'The Split Self, or Twin.',
    archetypes: 'The Creator, from Pearson and Mark’s twelve. The Magician, from Moore and Gillette’s four.',
    traits: 'Seeks to make new things and speak up. Fears being ordinary or unheard. Focus: truth, expression, being real.',
    keyStrength: 'Needs time, care and room now, to speak and shine later.',
    corePurpose: 'Grief clouds truth. Let your voice rise. Your breath is your boundary.',
    hiddenDesign: 'You are meant to lead, teach and inspire. Your voice was made to rise, not wither. When it is hardest to speak, your voice may matter most.',
    backstory: '“I don’t know who I am without a role.” Swings between pushing hard and disappearing. Self-care feels strange. Busyness hides avoiding. Doubts your own gut.',
    innerChild: 'The Avoider and the Overachiever.',
    coreShadow: 'Guilt, holding back, feeling invisible, feeling like an imposter.',
    shadowSigns: 'Heavy self-doubt. Fear of being seen. Shame about your voice or looks. Trying to change yourself without end.',
    triggered: 'Confusion, shutting down, fog.',
    block: 'Fear of speaking your truth, holding feelings in.',
    illusion: 'Time.',
    illusionExplained: 'Thinking growth is a straight line and your worth is in the future. Loving yourself brings you back to now. “You are not late. You are layered.”',
    theyShow: 'A reactive person may show you how much you push your own feelings down. A cold, distant person may show you where you do not yet love yourself.',
    scale: 'Inner light to Oneness.',
    reverse: 'Doubt kills confidence.',
    recode: 'Slow down and meet your centre. Journal, try mirror work, breathe. Ask: “What do I think is unsafe here?” Say your inner truths out loud.',
    transformed: 'From grief and guilt to clarity, voice and true expression.',
    practice: 'Sing, or chant OM out loud.',
    builds: 'Learns to be seen. Speaks clearly and truly. Lives without masks, hiding or self-doubt.',
    match: 'Breath, expression, boundaries.',
    oneLine: 'Speak your truth. Step into visible leadership.',
  },
  guru: {
    colour: 'Indigo.',
    chakra: 'Third eye, Ajna. Between the eyebrows.',
    element: 'Fire, through the triple burner.',
    organs: 'Traditional Chinese Medicine pairs this with the triple burner. It is a working system that links the upper, middle and lower body, not an organ.',
    qigong: 'HEEE. In Liu Zi Jue, xi is the triple burner sound.',
    howTo: 'A soft “heee”, a little forward in the nose.',
    seed: 'OM. A modern pairing gives it the note A, or Dha.',
    tone: '852 Hz, the tone some modern sound practices pair with the third eye.',
    animal: 'None here. The table says this centre is about watching your own thoughts, not reacting like an animal.',
    bodyClues: 'Where some people feel it: the head, eyes and forehead.',
    about: 'Insight, vision, witnessing, anger you are aware of.',
    affirmation: 'I trust my intuition. I see with inner wisdom.',
    coreArchetype: 'The Spiritual Over-Adapter.',
    archetypes: 'The Sage, from Pearson and Mark’s twelve. The table calls it the King and the Magician grown up, from Moore and Gillette’s four.',
    traits: 'Seeks truth and understanding. Fears not knowing, or being fooled. Focus: intuition, vision, insight.',
    keyStrength: 'Sees the whole picture and leads from above the fray.',
    corePurpose: 'You are meant to see, not suffer. Clarity needs space. Let your ego burn clean.',
    hiddenDesign: 'You see clearly and judge well. You were made to pass on what is true. Watch for fake wisdom that only looks right.',
    backstory: '“If I please the wise one, I’ll be saved.” Looks outside for authority to fill a gap inside. Looks up to teachers too much, or rebels against them. Feels let down by teachers or systems.',
    innerChild: 'The Good Child and the Victim.',
    coreShadow: 'Illusion, false authority, arrogance, rage.',
    shadowSigns: 'Drawn to mystical systems with no grounding. Chasing signs but missing the truth.',
    triggered: 'Projection, and putting people on a pedestal.',
    block: 'Confusion, overthinking, fear of the unknown.',
    illusion: 'Fear.',
    illusionExplained: 'Thinking you must obey, please or be perfect to deserve the truth. A real teacher wakes your courage, not your shame.',
    theyShow: 'People who trigger you show where you are out of balance, lacking or holding back. You can blame them and repeat it, or thank them and learn.',
    scale: 'Oneness to Awareness.',
    reverse: 'Anger kills wisdom.',
    recode: 'Take back your inner authority. Build good judgment. Write down “what I know”. Teach back what you learn. Hold two truths at once without falling apart.',
    transformed: 'From anger and illusion to clear insight and calm authority.',
    practice: 'Sit in silence, or write your thoughts down.',
    builds: 'Goes beyond the busy mind and the false ego. Follows truth and stays humble and clear.',
    match: 'Vision, seeing the whole clearly.',
    oneLine: 'Learn to witness, not dominate. Hold clarity and humility.',
  },
  divine: {
    colour: 'Violet. Some traditions use white.',
    chakra: 'Crown, Sahasrara. The top of the head.',
    element: 'None in Chinese medicine. The table calls it fire in its highest form: light and union.',
    organs: 'None in Chinese medicine. The table says the whole body.',
    qigong: 'None of its own. Liu Zi Jue has six sounds, so the crown shares HEEE, the triple burner sound.',
    howTo: 'A higher “heee” with a long breath out.',
    seed: 'OM, or silence. Many teachers keep the crown silent. A modern pairing gives it the note B, or Ni.',
    tone: '963 Hz, the tone some modern sound practices pair with the crown.',
    animal: 'None here. The table says the crown lets go of form, so use breath, OM and stillness, not movement.',
    bodyClues: 'Where some people feel it: the top of the head, and feeling lost or numb inside.',
    about: 'Stillness, grace, union, going beyond.',
    affirmation: 'I am one with the Universe. I am divinely guided.',
    coreArchetype: 'The Lost Believer.',
    archetypes: 'The Magician, from Pearson and Mark’s twelve. The table adds the Mystic, with no ego, a name of its own.',
    traits: 'Seeks change and a bond with something bigger. Fears a life without meaning. Focus: unity, going beyond.',
    keyStrength: 'Shapes the whole, not only its own part. Leaves no one out.',
    corePurpose: 'You are here to dissolve, not disappear: to feel one with the whole.',
    hiddenDesign: 'You are meant to shine as you are, not through the world’s filters. How you look is already enough.',
    backstory: '“Nothing bigger holds me, so I must hold everything.” When that bond breaks, the ego works overtime. You either overdo rituals or forget the spirit altogether.',
    innerChild: 'The Victim and the Overachiever.',
    coreShadow: 'Pride, disconnection, feeling that nothing matters.',
    shadowSigns: 'Caught up in looks. Shame about your body. Living for approval. Feeling your image is never enough. Wanting to look spiritual instead of being it.',
    triggered: 'Despair, control, emptiness.',
    block: 'No sense of purpose, feeling cut off.',
    illusion: 'Death, the idea of a final end.',
    illusionExplained: 'Thinking you are cut off and alone, and that this is the end of the story. Many traditions point to surrender and to being part of a bigger whole.',
    theyShow: 'A lazy person may show you how much you overwork and can’t rest. You hustle to prove yourself, but stillness matters too.',
    scale: 'Awareness to Full Consciousness.',
    reverse: 'Pride kills surrender. Ego kills growth.',
    recode: 'Find your way back to what feels sacred: song, water, rhythm, ritual, poetry, slow walks. Tell yourself, “I’m not alone.” Let go a layer at a time.',
    transformed: 'From disconnection and pride to union, grace and belonging.',
    practice: 'Sit in silence under the open sky, or pray.',
    builds: 'Lets go of control. Feels one with all. Lets the “I” soften without escaping real life or acting above others.',
    match: 'Union, going beyond.',
    oneLine: 'Let go of “self” without skipping your human side.',
  },
};

/** A line that sits under one card's field only, beside the fields' own: Family's safety line, since that field names harm. */
const CARD_CARE: Partial<Record<RelationshipKey, Partial<Record<ReferenceFieldKey, string>>>> = {
  parent_child: { theyShow: REFERENCE_FAMILY_SAFETY },
};

export interface ReferenceField {
  /** The field's own key (2026-12-01, the picture card), so the card can place it beside the picture it belongs to. */
  key: ReferenceFieldKey;
  label: string;
  value: string;
  /** A plain line under the value (the scale's, the sounds'). */
  note?: string;
  /** A plain line under the note saying where the words come from: the scale's credit line (2026-12-01, round 12, to-do 26). */
  credit?: string;
  /** A line drawn in the pillar's colour under the value: the care line under Body clues, Family's safety line. */
  care?: string;
}
export interface ReferenceGroup {
  key: ReferenceGroupKey;
  title: string;
  fields: ReferenceField[];
}
export interface PillarReferenceCard {
  key: RelationshipKey;
  source: string;
  credit: string;
  groups: ReferenceGroup[];
  /** What the pictures draw by (2026-12-01): keys for the art and short pieces of the card's own words. */
  visual: ReferenceVisual;
}

/**
 * The picture card (2026-12-01, the founder: "the 7rp table data inside each pillar is so blandly mentioned make it graphical and add more
 * visuals to each of them so it becomes more engaging"). The web draws five pictures from this block and the fields above, so the art holds
 * no word of the table: a key names a drawing or an icon, and every text in it is a piece cut from this card's own values (a clause, a list
 * item, a sentence), never a new word, so the never list, the dashes and the copy check that hold the values hold these too
 * (`referenceVisualTexts` lists them for scripts/reference/check.mjs). Which centre, element, practice, emblem and animal belong to which
 * relationship stays here in the Worker, never in a web chunk or shared.
 */
export const REFERENCE_ELEMENTS = ['water', 'wood', 'earth', 'fire', 'metal'] as const;
export type ReferenceElement = (typeof REFERENCE_ELEMENTS)[number];
/** The kind of practice, for its icon: a walk, moving, the morning sun, a hug, the voice, a still sit, the open sky. */
export const REFERENCE_PRACTICES = ['walk', 'move', 'sun', 'hug', 'voice', 'still', 'sky'] as const;
export type ReferencePractice = (typeof REFERENCE_PRACTICES)[number];
/** The main archetype of Pearson and Mark's twelve the card names first, for the archetype card's emblem. */
export const REFERENCE_EMBLEMS = ['orphan', 'lover', 'hero', 'caregiver', 'creator', 'sage', 'magician'] as const;
export type ReferenceEmblem = (typeof REFERENCE_EMBLEMS)[number];
/** The animal line's mark: one of the Five Animal Frolics on four feet, the crane, or none (watching your thoughts, or breath). */
export const REFERENCE_ANIMALS = ['paw', 'bird', 'watch', 'breath'] as const;
export type ReferenceAnimal = (typeof REFERENCE_ANIMALS)[number];

export interface ReferenceVisual {
  /** The centre's place on the body column: 0 at the base of the spine, 6 at the top of the head. */
  centre: number;
  /** The top's three chips, each the first words of its field: "Red", "Root", "Water" ("None" where Chinese medicine has none). */
  chips: { colour: string; centre: string; element: string };
  /** The element's key for its glyph, or null where Chinese medicine has none. */
  element: ReferenceElement | null;
  /** The seed sound shown large ("LAM"), and the rest of its first sentence when there is more ("or silence"). */
  seed: { sound: string; also: string | null };
  /** The qigong sound's letters ("CHOO"; the crown shares HEEE, which its line says). */
  qigong: string | null;
  animal: ReferenceAnimal;
  /** What it is about, as tags. */
  about: string[];
  /** Traits without their Focus sentence, and the focus words as tags. */
  traits: { lead: string; focus: string[] };
  emblem: ReferenceEmblem;
  /** The core shadow's words, as tags on the flip card's front. */
  shadow: string[];
  /** Emotion transformed, cut into its two ends: the shadow side and the light side the flip card names. */
  transformed: { from: string; to: string };
  /** Its part of the scale, as its two ends in words (never a ladder of levels, never a number). */
  scale: { from: string; to: string };
  /** Recode, one step a sentence, cut here rather than on the web. */
  steps: string[];
  practice: ReferencePractice;
}

/** Each relationship's keys for the art, bottom of the 7RP to the top. */
const VISUAL_KEYS: Readonly<Record<RelationshipKey, { centre: number; practice: ReferencePractice; emblem: ReferenceEmblem; animal: ReferenceAnimal }>> = {
  servant_leader: { centre: 0, practice: 'walk', emblem: 'orphan', animal: 'paw' },
  friendship: { centre: 1, practice: 'move', emblem: 'lover', animal: 'paw' },
  parent_child: { centre: 2, practice: 'sun', emblem: 'hero', animal: 'paw' },
  lover_partner: { centre: 3, practice: 'hug', emblem: 'caregiver', animal: 'paw' },
  self: { centre: 4, practice: 'voice', emblem: 'creator', animal: 'bird' },
  guru: { centre: 5, practice: 'still', emblem: 'sage', animal: 'watch' },
  divine: { centre: 6, practice: 'sky', emblem: 'magician', animal: 'breath' },
};

/** A value's sentences, at a space after a full stop, question or exclamation mark (closing quotes kept with it), never inside a quote. */
export function referenceSentences(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '“') depth += 1;
    else if (ch === '”') depth = Math.max(0, depth - 1);
    else if (ch === ' ' && depth === 0 && /[.!?][”’"')]*$/.test(text.slice(start, i))) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out.map((s) => s.trim()).filter(Boolean);
}
/** The words before the first full stop or comma: "Root, Muladhara. …" is "Root". */
const firstClause = (v: string) => (v.split(/[.,]/)[0] ?? v).trim();
/** A list written as "a, b, c." as its items. */
const listOf = (v: string) =>
  v
    .replace(/\.$/, '')
    .split(', ')
    .map((s) => s.trim())
    .filter(Boolean);
/** "From fear to grounded power and safety." or "Shame to Fear." as its two ends, or the whole line at both ends if it ever reads otherwise. */
function ends(v: string, lead: string): { from: string; to: string } {
  const m = new RegExp(`^${lead}(.+?) to (.+?)\\.?$`).exec(v.trim());
  return m?.[1] && m[2] ? { from: m[1].trim(), to: m[2].trim() } : { from: v, to: v };
}

/** The picture card's block for one card. */
export function referenceVisual(key: RelationshipKey): ReferenceVisual {
  const card = REFERENCE_CARDS[key];
  const keys = VISUAL_KEYS[key];
  const element = firstClause(card.element);
  const elementWord = element.startsWith('None') ? 'None' : element;
  const elementKey = REFERENCE_ELEMENTS.find((e) => e === elementWord.toLowerCase()) ?? null;
  const seedFirst = (referenceSentences(card.seed)[0] ?? card.seed).replace(/\.$/, '');
  const seedSound = /^[A-Z]+/.exec(seedFirst)?.[0] ?? seedFirst;
  const seedAlso = seedFirst.slice(seedSound.length).replace(/^,\s*/, '').trim();
  const traits = /^(.*?)\s*Focus: (.+)$/.exec(card.traits);
  return {
    centre: keys.centre,
    chips: { colour: firstClause(card.colour), centre: firstClause(card.chakra), element: elementWord },
    element: elementKey,
    seed: { sound: seedSound, also: seedAlso || null },
    qigong: /(?<![A-Za-z])[A-Z]{3,}(?![A-Za-z])/.exec(card.qigong)?.[0] ?? null,
    animal: keys.animal,
    about: listOf(card.about),
    traits: traits?.[1] && traits[2] ? { lead: traits[1].trim(), focus: listOf(traits[2]) } : { lead: card.traits, focus: [] },
    emblem: keys.emblem,
    shadow: listOf(card.coreShadow),
    transformed: ends(card.transformed, 'From '),
    scale: ends(card.scale, ''),
    steps: referenceSentences(card.recode),
    practice: keys.practice,
  };
}

/** Every text the picture block holds, for the reference check: each must be words of its own card, and passes the same never list. */
export function referenceVisualTexts(v: ReferenceVisual): string[] {
  return [
    v.chips.colour,
    v.chips.centre,
    v.chips.element,
    v.seed.sound,
    ...(v.seed.also ? [v.seed.also] : []),
    ...(v.qigong ? [v.qigong] : []),
    ...v.about,
    v.traits.lead,
    ...v.traits.focus,
    ...v.shadow,
    v.transformed.from,
    v.transformed.to,
    v.scale.from,
    v.scale.to,
    ...v.steps,
  ];
}

/** One pillar's card, in its four groups. The key must be one of the seven (the route reads it through RELATIONSHIP_BY_KEY first). */
export function pillarReference(key: RelationshipKey): PillarReferenceCard {
  const card = REFERENCE_CARDS[key];
  const extra = CARD_CARE[key] ?? {};
  return {
    key,
    source: REFERENCE_SOURCE,
    credit: REFERENCE_CREDIT,
    groups: REFERENCE_GROUPS.map((g) => ({
      key: g.key,
      title: g.title,
      fields: REFERENCE_FIELDS.filter((f) => f.group === g.key).map((f): ReferenceField => {
        const care = ('care' in f ? f.care : undefined) ?? extra[f.key];
        return { key: f.key, label: f.label, value: card[f.key], ...('note' in f ? { note: f.note } : {}), ...('credit' in f ? { credit: f.credit } : {}), ...(care ? { care } : {}) };
      }),
    })),
    visual: referenceVisual(key),
  };
}
