import { MODULES, type AppModule } from '@kreators/shared';

// What the first download draws of each app's public story: its tagline. The landing page (in the entry) reads only these, the app count
// and the brand pitch; the rest of each story (pitch, more, steps, the relationships it serves, what it lists) lives in featureCopy.ts,
// read only by the lazy /features/<app> and /7rp pages and the build script, so those words never ride in the entry (2026-11-29).

/** Each app's one-line tagline, by module key: the keys of the public feature pages. featureCopy.ts holds the rest under the same keys. */
export const FEATURE_TAGLINES: Record<string, string> = {
  home: 'Your numbers, your day, and a door into everything.',
  assistant: 'Say what you did. It is done.',
  today: 'Three small boxes. One better day.',
  tower: 'Seven pillars, one life.',
  school: 'Learn with a cohort, not alone.',
  work: 'Opportunities that fit your skills.',
  army: 'Campaigns, run properly.',
  agency: 'Run clients like a studio.',
  win: 'Get paid for views that are real.',
  party: 'Meet the people behind the handles.',
  run: 'Run with people, not past them.',
  community: 'A kind room to ask and share.',
  club: 'A curated circle.',
  bond: 'Introductions, with consent.',
  circles: 'Five strangers who fit. One table.',
  life: 'Five areas, one picture.',
  wellbeing: 'One score, four signals.',
  mood: 'How are you, really?',
  sleep: 'Hours and quality.',
  fitness: 'Move, eat, and see the week.',
  stress: 'Level, and what is behind it.',
  mindful: 'Breathe, focus, and see how it went.',
  journal: 'Write it down.',
  reviews: 'Look back, from a day to a year.',
  companion: 'A chat that knows how you are doing.',
  profile: 'One page for everything you are.',
  shop: 'Sell what you make.',
  store: 'Gear for creators, new and pre-owned.',
  audience: 'Know the people who want more.',
  content: 'Find the posts that sell.',
  automations: 'Comment a word, get the link.',
  finance: 'See your money clearly.',
  library: 'Everything you own, in one place.',
  knowledge: 'Articles and exercises, with sources.',
  tools: 'Tools creators actually use.',
  tv: 'Pitch a series.',
  fund: 'Backing for a project.',
  leaderboard: 'Climb on effort, not followers.',
  tables: 'All your data, in tables.',
  help: 'Answers, and a line to the team.',
  discover: 'Find out what you are good at.',
  cards: 'Games for the people you are with.',
  coaching: 'A life coach in your corner.',
};

/** Modules worth a public page. */
export const SITE_FEATURES: AppModule[] = MODULES.filter((m) => m.key in FEATURE_TAGLINES && !['search', 'notifications', 'manage', 'admin'].includes(m.key));

/** Where "Read the course in the app" goes: the Book page inside the app, through sign-in for a visitor. */
export const BOOK_PAGE = '/book';

export const BRAND_PITCH = {
  tagline: 'For brands and agencies',
  pitch: 'Write a brief, approve a shortlist and review every version in one thread, with usage rights written down first. Or fund a content reward that pays creators per verified view.',
  steps: ['Create your brand and invite your team.', 'Write a brief or launch a content reward.', 'Approve, review, and see every version and view count.'],
};

// The fair questions (and the invite question, shown second only while Invite only is on) live in `@kreators/shared/siteMeta`, so
// the page, the build-time generator and the Worker's FAQ data read the same words. Home fetches them with import() after the first
// paint (lib/usePageMeta.ts), so nothing here imports that file: a static re-export put its chunk in the first download.
