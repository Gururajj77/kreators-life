import { MODULES, type AppModule } from '@kreators/shared';

// What the first download draws of each app's public story: its tagline. The landing page (in the entry) reads only these, the app count
// and the brand pitch; the rest of each story (pitch, more, steps, the relationships it serves, what it lists) lives in featureCopy.ts,
// read only by the lazy /features/<app> and /7rp pages and the build script, so those words never ride in the entry (2026-11-29).

/** Each app's one-line tagline, by module key: the keys of the public feature pages. featureCopy.ts holds the rest under the same keys. */
export const FEATURE_TAGLINES: Record<string, string> = {
  home: 'Know what’s next before your tea cools.',
  assistant: 'Say what you did, and it’s done.',
  today: 'Tick three boxes and call it a day.',
  tower: 'Look after all seven, a little each day.',
  school: 'Learn with people who started when you did.',
  work: 'Go after work that fits what you do.',
  army: 'Work with brands on terms you’ve agreed.',
  agency: 'Run clients like a studio.',
  win: 'Earn points for views a reviewer has checked.',
  party: 'Meet the people behind the handles.',
  run: 'Run with people, not past them.',
  community: 'Bring the question you’ve been sitting on.',
  club: 'A members’ club you apply to join.',
  bond: 'Turn a quick hello into a proper introduction.',
  circles: 'Sit down with a few strangers who fit.',
  life: 'See which part of your life needs you.',
  wellbeing: 'One number for how you’re holding up.',
  mood: 'How are you, really?',
  sleep: 'Spot the nights that run short.',
  fitness: 'Count minutes and meals, never calories.',
  stress: 'See what’s behind today’s stress.',
  mindful: 'Slow your breath, then do one thing.',
  journal: 'Write it down.',
  reviews: 'Look back before you plan ahead.',
  companion: 'Talk it out when your head’s full.',
  profile: 'Make the link in your bio count.',
  shop: 'Sell what you make.',
  store: 'Buy gear, or sell what you’ve outgrown.',
  audience: 'Know the people who want more.',
  content: 'Find the posts that sell.',
  automations: 'Comment a word, get the link.',
  finance: 'Watch where your money goes each month.',
  library: 'Open what you bought without hunting for links.',
  knowledge: 'Read a little, then try it out.',
  tools: 'Pick a tool without trying ten first.',
  tv: 'Pitch the show you keep thinking about.',
  fund: 'Ask for the money your project needs.',
  leaderboard: 'Climb by showing up, day after day.',
  tables: 'Sort your own data and download it.',
  help: 'Read the answer, or ask a person.',
  discover: 'Find out what you’re good at.',
  cards: 'Games for the people you’re with.',
  coaching: 'A life coach in your corner.',
};

/** Modules worth a public page. */
export const SITE_FEATURES: AppModule[] = MODULES.filter((m) => m.key in FEATURE_TAGLINES && !['search', 'notifications', 'manage', 'admin'].includes(m.key));

/** Where "Read the course in the app" goes: the Book page inside the app, through sign-in for a visitor. */
export const BOOK_PAGE = '/book';

export const BRAND_PITCH = {
  tagline: 'For brands and agencies',
  pitch: 'Write a brief, approve a shortlist and keep every version in one thread, with usage rights written down first. Or fund a content reward that pays creators only for the views a reviewer signs off on.',
  steps: ['Create your brand and invite your team.', 'Write a brief or launch a content reward.', 'Approve, review, and see every version and view count.'],
};

// The fair questions (and the invite question, shown second only while Invite only is on) live in `@kreators/shared/siteMeta`, so
// the page, the build-time generator and the Worker's FAQ data read the same words. Home fetches them with import() after the first
// paint (lib/usePageMeta.ts), so nothing here imports that file: a static re-export put its chunk in the first download.
