// ---------------------------------------------------------------------------
// The public site's words for search and answer engines (docs/aeo-kit.md, parts 3, 5 and 6): every stable public page's title,
// description, H1 and answer-first opening, the site's fair questions, and the JSON-LD builders. One source for the web app
// (`usePageMeta`), the build-time generator (scripts/seo) and the Worker (`/`, `/events/:id`, the sitemap), so they never drift.
// A subpath export (`@kreators/shared/siteMeta`), not in the barrel: it imports the rest of shared and nothing in the barrel imports
// it, so there is no cycle. Pure: no fetch, no environment; the caller passes the origin and the business details it read.
// ---------------------------------------------------------------------------
import { LIVE_CALL_CENTS, PAYMENTS_LIVE, PLAN_CURRENCY, PLAN_DAYS, PLANS } from './assistant.ts';
import { BOOK_AUTHOR, BOOKS } from './books.ts';
import { formatCount } from './core.ts';
import { MODULE_BY_KEY } from './modules.ts';
import { money } from './money.ts';
import { REWARDS } from './rewards.ts';
import { MIN_AGE } from './account.ts';
import { MAX_DEVICES } from './studio.ts';

/** The production origin when nothing else names one (`PUBLIC_URL` in the Worker, `SITE_URL` at build time). */
export const DEFAULT_SITE_URL = 'https://kreators.app';

/** One stable public page: what its head says, its H1, and the answer-first opening a crawler reads before anything else. */
export interface PageMeta {
  path: string;
  title: string;
  description: string;
  h1: string;
  opening?: string;
}

/**
 * Every `/features/<slug>` page: the keys of `SITE_FEATURES` in apps/web/src/site/content.ts (the modules with a FEATURE_TAGLINES entry,
 * less search, notifications, manage and admin), in the site's group order, then `books`. A shared test holds it equal to that list.
 */
export const FEATURE_PAGE_SLUGS: readonly string[] = [
  'school', 'work', 'army', 'win', 'agency',
  'life', 'journal', 'reviews', 'mindful', 'fitness', 'wellbeing', 'mood', 'sleep', 'stress', 'coaching', 'companion', 'discover',
  'community', 'run', 'club', 'party', 'bond', 'circles', 'cards',
  'shop', 'profile', 'content', 'audience', 'automations', 'finance', 'fund', 'tv', 'knowledge', 'tools', 'store', 'library',
  'home', 'today', 'tower', 'leaderboard', 'tables', 'help', 'assistant',
  'books',
];

/** How many apps the site lists (every feature page but the books). */
const APP_COUNT = FEATURE_PAGE_SLUGS.filter((s) => s !== 'books').length;

/** The canonical answer (part 3 of the kit): the words to use wherever a short definition of kreators.app is needed. */
export const SITE_ANSWER = {
  sentence: 'kreators.app is a free-to-start web app: a daily game for the seven relationships of a life, with a creator’s tools built in.',
  paragraph:
    'kreators.app is a web app that turns the seven relationships of a life into a daily game. Each day you check in, do one small act and tick one task. Courses, paid work, brand campaigns, client work, a shop and money tools are switches you turn on. It is free to start and free to stay.',
  about: `kreators.app helps creators, freelancers, founders and students grow their work without losing their life. It sees your work as one of seven relationships: servitude, friends, family, love, yourself, teachers and faith. Each relationship is a pillar with its own guide, and each pillar is a pyramid from a foundation down to today’s task: together, the 7 Relationships Pyramid, or 7RP. The daily ask is three moves: check in, do one small act, tick one task. Around it sit ${APP_COUNT} apps, each one a switch, from School and Agency to Journal, Circles and the Shop. Only a few are on to start. It runs in the browser on a phone or laptop, India first, for people 18 or over. It is free to start and free to stay.`,
} as const;

const T = (page: string) => `${page} | kreators.app`;

/** The main pages, from the tables in part 6 of the kit. */
const MAIN_PAGES: readonly PageMeta[] = [
  {
    path: '/',
    title: T('Grow your work without losing your life'),
    // The words people search with (a planner, courses, gigs, invoices, a shop), each something the app does today (2026-11-29).
    description: 'kreators.app is a free daily planner and game for the seven relationships of a life. Courses, gigs, client invoices and a shop for creators are built in.',
    h1: 'Grow your work without losing your life',
    opening:
      'kreators.app is a daily game for the seven relationships that make a life, with a creator’s tools built in. Each day you check in, do one small act and tick one task. Courses, paid work, brand campaigns, client work, a shop and money tools are switches you turn on. It is free to start and free to stay.',
  },
  {
    path: '/features',
    title: T(`Features: ${APP_COUNT} apps, each one a switch`),
    description: 'Every app in kreators.app by group: courses, gigs, campaigns, clients, a shop, money, wellbeing and people. Each one is a switch. Keep only the apps you use.',
    h1: 'Everything a creator needs, one switch at a time',
    opening: `kreators.app has ${APP_COUNT} apps in five groups: Contribution, Reflection, Connection, Creation and Essentials. Each app is a switch. Only a few are on to start, and a short setup chat shows the ones that fit you. Hiding an app takes one tap, and nothing is deleted. Every app below has its own page.`,
  },
  {
    path: '/7rp',
    // 7RP is the 7 Relationships Pyramid (the founder, 2026-11-29); the title, description and opening say so, as the page's lede does.
    title: T('7RP: the 7 Relationships Pyramid of a life'),
    description: '7RP is the 7 Relationships Pyramid: servitude, friends, family, love, yourself, teachers and faith. Each is a pillar with a guide and its own apps on kreators.app.',
    h1: 'Seven relationships, one life.',
    opening:
      '7RP is short for the 7 Relationships Pyramid, the idea kreators.app is built on. It names seven relationships: servitude, friends, family, love, yourself, teachers and faith. Each one is a pillar with its own guide, from Ember for servitude to Lumen for faith, and each pillar is a pyramid from a foundation down to today’s task. Pick a pillar to see the apps that serve it, or switch to the five areas of life: physical, financial, mental, emotional and spiritual.',
  },
  {
    path: '/explore',
    title: T('Explore rewards, gigs and events'),
    description: 'Search content rewards, opportunities, events, programs, tools, campaigns and circles on kreators.app. Sign in to join, apply or submit, then come back.',
    h1: 'Explore',
    opening:
      'Explore is the open list of what you can join on kreators.app: content rewards, opportunities, events, programs, tools, campaigns and circles. Search by brand, title, skill or place, with no account. Sign in to join, apply or submit.',
  },
  {
    path: '/events',
    title: T('Events: meetups and workshops'),
    description: 'Meetups, workshops and days you can join on kreators.app. Pick an event to see when and where it is, then save your seat. Tickets are free or paid in points.',
    h1: 'Events',
    opening:
      'Events on kreators.app are meetups, workshops and days you can join, online or in person. Each event page shows the start in your own time zone, the place and the seats left. A ticket is free or paid in points. You need to be 18 or older, and you can make your account right on the event’s own page.',
  },
  {
    path: '/pricing',
    title: T('Pricing: free to start, free to stay'),
    description: `kreators.app is free to start and free to stay. The Shop takes 5% of a sale. Typing to the assistant needs a plan from ${money(PLANS.pro.priceCents, PLAN_CURRENCY)} for ${PLAN_DAYS} days${PAYMENTS_LIVE ? '' : ', not on sale yet'}.`,
    h1: 'Pricing',
    opening: `kreators.app is free to start and free to stay: the daily game, your seven pillars and every app you switch on, Agency included. Three things cost money. The Shop takes 5% of each sale. Typing to the assistant needs a plan from ${money(PLANS.pro.priceCents, PLAN_CURRENCY)} for ${PLAN_DAYS} days. ${PAYMENTS_LIVE ? `An optional live call costs ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}.` : `That plan and an optional ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)} live call are not on sale yet.`}`,
  },
  {
    path: '/terms',
    title: T('Terms of use'),
    description: 'The terms of use for kreators.app in plain words: who can join (18 or over), what points are, what we take from a sale, and how the assistant’s plans work.',
    h1: 'Terms of use',
  },
  {
    path: '/privacy',
    title: T('Privacy'),
    description: 'How kreators.app handles your data: what we keep and why, who sees what, how long it is kept, and your rights under India’s DPDP Act and in the EU and UK.',
    h1: 'Privacy',
    opening:
      'kreators.app keeps your journal and wellbeing away from brands, staff, the leaderboard and Club selection. We never use what you write to train AI models, and we do not sell your data. In India, the Digital Personal Data Protection Act 2023 gives you rights, and our Grievance Officer answers complaints first.',
  },
  {
    path: '/refunds',
    title: T('Refunds'),
    description: 'How refunds work on kreators.app: money goes back the way you paid, by UPI, card or bank through Razorpay, usually in five to seven working days.',
    h1: 'Refunds and cancellations',
  },
  {
    path: '/contact',
    title: T('Contact'),
    description: 'Contact the kreators.app team. A person answers. For a complaint about your data or something posted here, write first to our Grievance Officer.',
    h1: 'Contact',
  },
  {
    path: '/subprocessors',
    title: T('Subprocessors'),
    description: 'The companies that handle personal data for kreators.app, what each one does and where: hosting, email, payments, the assistant’s models and video.',
    h1: 'Subprocessors',
  },
  {
    path: '/copyright',
    title: T('Copyright notices'),
    description: 'Send kreators.app a copyright notice if something here copies your work, or a counter-notice if we took down yours by mistake. Here is how it works.',
    h1: 'Copyright',
  },
  {
    path: '/licences',
    title: T('Open-source licences'),
    description: 'The open-source parts kreators.app is built on, each with its licence, including the Google Sans Flex and Caveat fonts under the SIL Open Font License.',
    h1: 'Open-source licences',
  },
  {
    // Help open to a visitor, like an FAQ (2026-11-29, the founder: "make help page public on frontend like faq"): someone signed in still
    // gets the app's own Help at the same address. Its words are site/PublicHelp.tsx's and scripts/seo/build-static.mjs's.
    path: '/help',
    title: T('Help: questions and how each app works'),
    description: 'Help for kreators.app, with no account needed: fair questions answered, how each app works in a few lines, the words the app uses, and how to reach the team.',
    h1: 'Help and answers',
    opening:
      'kreators.app Help answers the questions people ask first, with no account needed. It shows how each app works in a few lines and what the app’s own words mean. Anything else, a person on the team answers: write from Help inside the app, or use the contact page.',
  },
];

/** The app pages (`/features/<slug>`): title and description from part 6; the H1 is the app's name, as Feature.tsx renders it. */
/** What reserving one book costs in Rewards, when all three cost the same (the sentence names one figure), else null and the sentence says none. */
const BOOK_POINTS: number | null = (() => {
  const costs = BOOKS.map((b) => REWARDS.find((r) => r.key === b.rewardKey)?.cost);
  return costs.every((c) => typeof c === 'number') && new Set(costs).size === 1 ? (costs[0] as number) : null;
})();

const FEATURE_HEAD: Readonly<Record<string, { title: string; description: string; opening?: string }>> = {
  school: {
    title: 'School: cohort courses with a mentor',
    description: 'School on kreators.app: cohort courses with lessons, assignments and a mentor who reads your work. You finish when your work meets the bar, not when a timer ends.',
    opening:
      'School is where you learn in kreators.app: cohort courses with lessons, assignments and a mentor who reads your work. You finish once a mentor has approved each assignment and the cohort’s manager marks you done, never when a timer runs out. The first course, Onboarding into kreators.app, is free and always open. More programs sit under it, the founder’s three books among them.',
  },
  work: {
    title: 'Work: gigs, roles and brand collabs',
    description: 'Work on kreators.app: gigs, campaigns, roles and collabs from brands and the team. Apply once with your portfolio attached, then follow every step.',
    opening:
      'Work is the kreators.app board of gigs, roles, campaigns and collabs from brands and the team. Each one shows who it is for, what it pays and when it closes. Apply once with a short note, and your portfolio comes with it. Then follow each step in one place: submitted, shortlisted, selected or declined, completed.',
  },
  army: {
    title: 'Army: brand campaigns for creators',
    description: 'Army on kreators.app runs a brand campaign with creators, from brief and shortlist to approved work. Every version sits in one thread, with usage rights written first.',
    opening:
      'Army is how kreators.app runs a brand campaign with creators. A brand writes a brief and a budget. The team scopes it and shortlists creators who fit. Versions, feedback and approvals sit in one thread, and usage rights are written down before anyone shoots.',
  },
  win: {
    title: 'Win: earn points per verified view',
    description: 'Win on kreators.app: content rewards for creators. A brand funds a pool and pays points per 1,000 verified views. No follower count needed. A reviewer checks.',
    opening:
      'Win is how kreators.app pays for content: a brand funds a pool and sets a rate per thousand verified views. You pick a reward, post your video and submit the public link. Once the views are checked and a reviewer confirms, points land in your balance. No follower count is needed.',
  },
  agency: {
    title: 'Agency: client pages and GST invoices',
    description: 'Agency on kreators.app is for a content agency or a freelance creator. Each client gets a page of work to do, with invoices that work out GST and TDS, and agreements.',
    opening:
      'Agency is the kreators.app app for a content agency or a freelance creator. Each client gets a dashboard of deliverables moving from idea to published, your time, invoices with GST and TDS worked out, and agreements from templates. You can share a client page, a client portal behind a password you set, where the client approves work or sends it back if you allow it. A client’s page never shows your fee for each piece or your private notes. We take nothing from what you invoice.',
  },
  life: {
    title: 'Life: score five areas of your life',
    description: 'Life on kreators.app scores five areas of life, physical, financial, mental, emotional and spiritual, from what you already log. Only you see the scores.',
    opening:
      'Life is the life dashboard in kreators.app. It scores five areas of life from what you already log: physical, financial, mental, emotional and spiritual. Each part opens the screen where you act on it, and a part with nothing logged does not count against you. Only you see the scores. It is free.',
  },
  journal: {
    title: 'Journal: a private journal with prompts',
    description: 'Journal on kreators.app: a private journal with an emotion and a stress level on each entry, three gratitude lines a day, and prompts for when you are stuck.',
    opening:
      'Journal is the private journal in kreators.app. Write an entry with a feeling and a stress level. Add three lines of gratitude a day, each under its own prompt. Stuck? Prompt me gives you a question from sixteen categories, with why it helps. Brands, staff and the leaderboard never see it, and a life coach only if you switch it on. It is free.',
  },
  reviews: {
    title: 'Reviews: daily, weekly and yearly reviews',
    description: 'Reviews on kreators.app: pick a day, week, month, quarter, half year or year and see every app’s numbers next to the period before. Then answer a few questions.',
    opening:
      'Reviews is the look-back app in kreators.app. Pick a day, a week, a month, a quarter, half a year or a year. You see the numbers from the apps you use next to the period before, then answer a few questions and keep one line. It is a look back, not therapy, and it is free.',
  },
  mindful: {
    title: 'Mindfulness: Pomodoro and breathing timer',
    description: 'Mindfulness on kreators.app: a Pomodoro focus timer with breaks, a breathing timer with Box and 4-7-8 patterns, and background sounds like rain and lo-fi.',
    opening:
      'Mindfulness is the kreators.app app for focus and breath. Its Pomodoro timer runs focus sessions with breaks: the classic is 25 minutes of focus and a 5 minute break, four times, then a long break. It also has a plain timer, a stopwatch and a breathing timer with patterns like Box and 4-7-8. Sounds such as rain and lo-fi are made in your browser. It is free.',
  },
  fitness: {
    title: 'Fitness: log workouts, meals and protein',
    description: 'Fitness on kreators.app: log a run, a walk or a workout, tick your meals once a day and add up protein. No calories, no sizes, and your weight is never saved.',
    opening:
      'Fitness is the movement and food log in kreators.app. Log a run, a walk, a ride, a swim, yoga, the gym or a sport in a few taps. Once a day, tick your meals and add up protein by what you ate. There are no calories and no sizes, and your weight is never saved. Only you see it, unless you share it. It is free.',
  },
  wellbeing: { title: 'Wellbeing: one score, four signals', description: 'Wellbeing on kreators.app rolls mood, sleep, stress and mindful minutes into one score you watch week by week. Only you see it, unless you share it.' },
  mood: {
    title: 'Mood: a two-tap daily mood tracker',
    description: 'Mood on kreators.app is a simple mood tracker: pick a face for how you really are, then see the week and the month. Only you see it, unless you choose to share.',
    opening:
      'Mood is the mood tracker in kreators.app. Once a day you pick a face for how you are, and say why if you like. The month shows as a grid of faces, so patterns are easy to spot. Only you see it, unless you share it. It is free, and it feeds your wellbeing score.',
  },
  sleep: {
    title: 'Sleep: track your hours and quality',
    description: 'Sleep on kreators.app is a simple sleep log: enter last night’s hours and quality in a few seconds, then see how sleep lines up with everything else you log.',
    opening:
      'Sleep is the sleep log in kreators.app. Enter last night’s hours and rate the quality, in a few seconds. Seven to eight hours is the aim. You see a line for thirty days and bars for the week. Only you see it, unless you share it. It is free, and it feeds your wellbeing score.',
  },
  stress: {
    title: 'Stress: track the level and the cause',
    description: 'Stress on kreators.app is a simple stress tracker: pick a level from one to five and name the cause, then see what comes up most. Only you see it, unless you share.',
    opening:
      'Stress is the stress tracker in kreators.app. Pick a level from one to five and name what is behind it. What comes up most shows as the biggest circle, so you know the cause to look at first. Only you see it, unless you share it. It is free, and it feeds your wellbeing score.',
  },
  coaching: {
    title: 'Coaching: a life coach for you',
    description: 'Coaching on kreators.app: work with a life coach the team chose. They see only what you switch on for them, and every step is in a log you both read.',
    opening:
      'Coaching is how you work with a life coach in kreators.app. A life coach is someone the team chose, with the Life coach badge. Nothing is shared until you say yes. Then you pick what your coach sees, part by part, and can switch any part off or end it at any time. Your coach leaves notes and tasks, and every step is in a change log you both read.',
  },
  companion: { title: 'Companion: a chat that knows you', description: 'Companion on kreators.app: a chat that knows how your week is going, reflects and asks questions back. It is not a therapist and never pretends to be one.' },
  discover: {
    title: 'Discover: strengths and personality quiz',
    description: 'Discover on kreators.app: a quiz that finds your top three strengths across the seven relationships, five traits and your reasoning. It is not an IQ test.',
    opening:
      'Discover is a self-discovery quiz in kreators.app. It finds your top three strengths across the seven relationships, reads five personality traits and your reasoning, and suggests one small thing to try. It is not an IQ test or a diagnosis. Add-ons include a free MBTI-style type check (not the official MBTI), love languages, and Human design for reflection, not science. Only you see it.',
  },
  community: { title: 'Community: ask and share', description: 'Community on kreators.app: a kind room to ask and share, with a room for each topic and guides who keep it calm. Post under your name or a made-up one.' },
  run: {
    title: 'Kreators Run: join or start a run club',
    description: 'Kreators Run on kreators.app: join a run club or start one. The host shows a start code at the line, you enter it, and your run is logged once.',
    opening:
      'Kreators Run is the run club app in kreators.app. Join a club, or start one with a name, a city and a pace. At the start line the host shows a code. Enter it and your run is logged once, with xp and points. You can also log a run or a walk on your own. It is free.',
  },
  club: { title: 'Club: a curated circle', description: 'Club on kreators.app: apply once. Approved members get club-only events, a first look at opportunities, a named manager and an honor on their profile.' },
  party: { title: 'Party: meetups, workshops and events', description: 'Party on kreators.app: meetups anyone can host, plus workshops and parties from the team. RSVP, join a waitlist, check in at the door and meet people.' },
  bond: { title: 'Bond: introductions, with consent', description: 'Bond on kreators.app: introductions with consent. Met someone at an event? Ask to be introduced, and contact details move only after they say yes.' },
  circles: { title: 'Circles: five strangers, one table', description: 'Circles on kreators.app: every week in your city, a table of people nearby whose interests fit yours. Everyone has an alias, and a chat opens the day before.' },
  cards: { title: 'Games: card games to play', description: 'Games on kreators.app: nine card games for dating, family, friends and teams, work, and your hidden self. Unlock a game once with points, then play on screen.' },
  shop: {
    title: 'Shop: sell digital products and courses',
    description: 'Shop on kreators.app: sell digital downloads, courses, memberships, sessions, events and more, with coupons, affiliates and refunds. We take 5% of each sale.',
    opening: `Shop is the kreators.app store for creators. Sell downloads, courses with drip and quizzes, memberships, sessions with booking, events with replays, bundles, locked posts and paid questions. Each product has its own link and sits on your public page. We take 5% of each sale, with nothing up front.${PAYMENTS_LIVE ? '' : ' Points work today, and money checkout is in test mode until payments are switched on.'}`,
  },
  profile: {
    title: 'Public page: your link-in-bio page',
    description: 'Public page on kreators.app is a free link-in-bio page: your bio, skills, portfolio, link blocks and everything you sell at one address. Share one link.',
    opening:
      'Public page is the kreators.app link-in-bio page, at your own address. Stack link blocks in any order: links, headers, text, pictures, YouTube videos and carousels. Add your bio, skills, portfolio and what you sell. Your links, portfolio and what you sell each have their own switch, and taps on your links are counted for you alone. It is free, like every app.',
  },
  content: { title: 'Content: research, scripts and tracked links', description: 'Content on kreators.app keeps a folder per brand: feed it links, see what is working, then write ideas, hooks, a script and a calendar. Tracked links show what sold.' },
  audience: { title: 'Audience: know who wants more', description: 'Audience on kreators.app: see who follows you, collect leads from your page, send a broadcast and share an affiliate link that pays twenty percent.' },
  automations: { title: 'Auto-DM: comment a word, get the link', description: 'Auto-DM on kreators.app sends a tracked link to anyone who comments your keyword, and funnels show where people drop off between the post and the sale.' },
  finance: {
    title: 'Finance: income, expenses and budgets',
    description: 'Finance on kreators.app: money in and out by category and by month, with dues, repeats, budgets and goals, and what the platform paid you. Never shown to brands.',
    opening:
      'Finance is the money tracker in kreators.app. Log what came in and what went out, by category and by month, in rupees unless you change it. Track dues, entries that repeat each month, budgets and goals. Brands and the leaderboard never see it. It is free, and it is not financial or tax advice. Client invoices are made in Agency.',
  },
  fund: { title: 'Fund: backing for a project', description: 'Fund on kreators.app: apply for a grant or backing for a project, then follow each stage: submitted, review, diligence, and a decision with a reason.' },
  tv: { title: 'TV: pitch a series', description: 'TV on kreators.app: pitch a series with a budget, then follow it from review to diligence to release, with every decision logged where you can see it.' },
  knowledge: { title: 'Knowledge: articles with sources', description: 'Knowledge on kreators.app: articles and things to try on the seven relationships. The team writes them and always names where each idea came from.' },
  tools: { title: 'Tools: a directory of creator tools', description: 'Tools on kreators.app: a directory of tools for capture, editing, audio, design, scheduling and analytics, verified by the team. Suggest one we missed.' },
  store: { title: 'Store: creator gear, new and used', description: 'Store on kreators.app: new gear picked by the team through partner links, and pre-owned gear from other creators, with offers and a chat built in.' },
  library: { title: 'My purchases: all in one place', description: 'My purchases on kreators.app: the courses, downloads, memberships, tickets, sessions, certificates and paid answers you own, all kept in one place.' },
  home: { title: 'Home: your numbers and your day', description: 'Home on kreators.app opens with a short brief: three signals and three next steps, worked out by plain rules, not AI. Then your numbers, water and reminders.' },
  today: {
    title: 'Daily: a daily planner for tasks and habits',
    description: 'Daily on kreators.app: a daily planner for tasks and habits. Check in, do one small act, tick one task. Plan my week suggests a day for each task that has none.',
    opening:
      'Daily is the kreators.app tab for the day’s three moves: check in, do one small act and tick one task. Every tick pays xp, and the check-in pays points. A task can have a do date, a due date, a priority from P0 to P3 and a repeat, which makes it a habit. Plan my week suggests a day for each task that has none, and nothing changes until you keep it.',
  },
  tower: {
    title: 'Pillars: seven pillars, one life',
    description: 'Pillars on kreators.app: each of the seven relationships is a pillar, and each pillar is a pyramid from a foundation down to today’s task. Tick it to grow.',
    opening:
      'In kreators.app each of the seven relationships is a pillar, and each pillar is a pyramid with six layers: a foundation, a guiding principle, a value goal, a goal outcome, a project and tasks at the tip. The seven together are 7RP, the 7 Relationships Pyramid. A short session builds them for you. Tick a task and the whole pyramid grows.',
  },
  leaderboard: { title: 'Leaderboard: climb on effort', description: 'Leaderboard on kreators.app: opt in to climb on xp, streaks and badges. Never on follower counts, and never on your journal or your wellbeing.' },
  tables: {
    title: 'All tables: your data as tables',
    description: 'All tables on kreators.app shows your own lists, from tasks and moods to money and clients, as tables you can sort, search, edit, copy and download as CSV files.',
    opening:
      'All tables is the kreators.app page that shows your own data as tables, grouped like the Apps page, from Daily, Journal and Money to your Shop, Agency, events and chats. Sort by any column, filter, search, and pick 10, 25, 50 or 100 rows a page. Copy the rows you tick or download them as a CSV file, and edit or remove your own rows by the app’s own rules. A life coach sees a table only if you switch it on for them, and never one with other people’s details.',
  },
  help: { title: 'Help: answers and the team', description: 'Help on kreators.app: common questions answered, and a support ticket when you need a person. The reply comes to your own inbox inside the app.' },
  assistant: {
    title: 'Assistant: Bumling, your AI assistant',
    description: 'Bumling, the kreators.app AI assistant, logs a mood, adds a task or ticks a box when you tap. Typing to it needs a plan. Undo anything with one tap.',
    opening: `Bumling is the kreators.app assistant, in the corner of every screen. Tapping its ready-made choices is free: log a mood, add a task, tick a box. Typing to it needs a plan from ${money(PLANS.pro.priceCents, PLAN_CURRENCY)} for ${PLAN_DAYS} days${PAYMENTS_LIVE ? '' : ', not on sale yet'}. It does the job in the app, lists what changed and asks before removing anything.`,
  },
  books: {
    title: 'The Relationship Method and two more books',
    description: 'Three books by Shubham Aggarwal, founder of kreators.app: The Relationship Method and two Dictionaries of Mistakes, each with its own course in School.',
    opening:
      `Shubham Aggarwal, the founder of kreators.app, wrote three books: The Relationship Method, Dictionary of Mistakes for Creators and Dictionary of Mistakes for 20s. The Relationship Method is where the seven relationships come from. Each book has a course in School, and each lesson marks what comes from the book. The books are not sold for money on the site yet${BOOK_POINTS ? `; each can be reserved for ${formatCount(BOOK_POINTS)} points in Rewards` : ''}.`,
  },
};

/** The app's name for a slug: the module's own name, as Feature.tsx renders it; the books page keeps its own H1. */
function featureH1(slug: string): string {
  if (slug === 'books') return 'Three books, three courses';
  return MODULE_BY_KEY[slug]?.name ?? slug;
}

/** The name an app goes by in a breadcrumb or a list (its H1). */
export function featureName(slug: string): string {
  return featureH1(slug);
}

const FEATURE_PAGES: readonly PageMeta[] = FEATURE_PAGE_SLUGS.map((slug) => {
  const head = FEATURE_HEAD[slug];
  const page: PageMeta = {
    path: `/features/${slug}`,
    title: T(head?.title ?? featureH1(slug)),
    description: head?.description ?? '',
    h1: featureH1(slug),
  };
  if (head?.opening) page.opening = head.opening;
  return page;
});

/**
 * Every stable public route, with its head words. An app page without an `opening` takes its tagline and pitch from FEATURE_TAGLINES in
 * apps/web/src/site/content.ts and FEATURE_BODY in featureCopy.ts (part 6 of the kit). `/events/:id`, a public page (`/u/<handle>`) and
 * a product (`/p/<id>`) are live pages whose heads the Worker writes (routes/go.ts).
 */
export const SITE_PAGES: readonly PageMeta[] = [...MAIN_PAGES, ...FEATURE_PAGES];

/**
 * The links every public page shows in its footer (apps/web/src/site/SiteLayout.tsx), with the footer's own names, for the build-time
 * pages' and the Worker's no-script summaries, so a crawler that runs no script can walk the site from any page. Only stable pages
 * (a shared test holds each to a SITE_PAGES entry); the footer's "For brands" jump and its sign-in link are left out.
 */
export const SITE_NAV: readonly { path: string; name: string }[] = [
  { path: '/', name: 'kreators.app' },
  { path: '/explore', name: 'Explore' },
  { path: '/events', name: 'Events' },
  { path: '/7rp', name: '7RP' },
  { path: '/features', name: 'Features' },
  { path: '/features/books', name: 'Books' },
  { path: '/pricing', name: 'Pricing' },
  { path: '/help', name: 'Help' },
  { path: '/contact', name: 'Contact' },
  { path: '/refunds', name: 'Refunds' },
  { path: '/subprocessors', name: 'Subprocessors' },
  { path: '/copyright', name: 'Copyright' },
  { path: '/licences', name: 'Licences' },
  { path: '/terms', name: 'Terms' },
  { path: '/privacy', name: 'Privacy' },
];

/** SITE_NAV as the <nav> a no-script summary ends with, every word escaped. */
export function siteNavHtml(): string {
  return `<nav aria-label="Footer"><ul>${SITE_NAV.map((n) => `<li><a href="${escapeHtml(n.path)}">${escapeHtml(n.name)}</a></li>`).join('')}</ul></nav>`;
}

const PAGE_BY_PATH: Readonly<Record<string, PageMeta>> = Object.assign(
  Object.create(null) as Record<string, PageMeta>,
  Object.fromEntries(SITE_PAGES.map((p) => [p.path, p])),
);

/** The head words for a path, or null. A trailing slash, a query or a hash is tolerated; a typed path finds no prototype key. */
export function metaForPath(path: string): PageMeta | null {
  if (typeof path !== 'string') return null;
  let p = path.split(/[?#]/, 1)[0] ?? '';
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, '') || '/';
  return PAGE_BY_PATH[p] ?? null;
}

// ---------------------------------------------------------------------------
// The fair questions (moved here from apps/web/src/site/content.ts, which re-exports them).
// ---------------------------------------------------------------------------

/** Shown second among the questions, and only while Invite only is on (GET /api/public/join), so it never says what is not so. */
export const INVITE_FAQ: { q: string; a: string } = {
  q: 'Do I need an invite?',
  a: 'Right now, yes: joining is by invite. If someone gave you a code or a link, Start free asks for it. Each code works once, for one account. No code? Join the waitlist on the same page, and we will email you when there is a place.',
};

/** A small count in words ("four devices"), so an answer reads the number from the code and never drifts (2026-11-29). */
const FAQ_NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const faqCount = (n: number): string => FAQ_NUMBER_WORDS[n] ?? formatCount(n);

/** The doubts a first-time visitor has, most common first. Each answer accepts the worry, then answers it. The devices, the age, the prices and the payments switch are read from the code. */
export const SITE_FAQ: { q: string; a: string }[] = [
  { q: 'What’s the catch?', a: `Fair question. The daily game and every app are free to start and free to stay, Agency included: we take nothing from what you invoice. Three things cost money. Typing to the assistant needs a plan, because the model costs us money${PAYMENTS_LIVE ? '' : '; plans are not on sale yet'}. The Shop takes 5% of each sale. An optional live call with a coach costs ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}${PAYMENTS_LIVE ? '' : ', and it is not on sale yet either'}. Partner links in the Store may earn us a share, and every card says so.` },
  { q: 'How is this different from self-help?', a: 'Most self-help picks one part of your life. kreators.app works on all seven relationships at once, because each one holds up the others. And you do not only read a plan: you tick it, one small act and one task a day, on pyramids you built.' },
  { q: 'I run a small agency. Is this for me?', a: 'Yes. Agency is for a content agency or a freelance creator. Each client gets a dashboard with their deliverables moving from idea to published, your time, invoices and agreements. You can share one page with a client, and they can approve or send back what is waiting. It is switched off until you want it.' },
  { q: 'What can my client see?', a: 'Only what you switch on. You pick the parts (what is waiting, what is coming, what is live, the month so far) and whether they can approve, send back or write a note. They never see your fees, your private notes, your time line by line or your other clients. You can preview the page first, and a fresh link closes the old one.' },
  { q: 'Can I see my tasks in my own calendar?', a: 'Yes. Under Profile, switch on the calendar link and subscribe to it in Google, Apple or Outlook Calendar. It shows each open task that has a day, and the reviews you planned. It carries only a title, a pillar and a priority, never your notes or your journal. It shows your tasks there; it does not change them.' },
  { q: 'Can I use it on my phone and my laptop?', a: `Yes. One account can be signed in on up to ${faqCount(MAX_DEVICES)} devices at once. One more signs out the oldest, and it tells that device why.` },
  { q: 'I don’t have time for another app.', a: 'That is the point of it. The daily ask is three moves: check in, do one small act, tick one task. It takes a few minutes. It counts reps, not hours. The rest is there when you want it, and switched off when you don’t.' },
  { q: 'Who sees my journal and Discover results?', a: 'Only you, unless you share. Your journal, wellbeing numbers and Discover results never reach brands, staff, the leaderboard or Club selection. A life coach never sees your quiz, and sees your journal only if you switch its table on for them. The assistant reads your journal only when you ask, and only if you switch its table on for AI chat. It reads a short Discover summary only if you switch that on. Both go only to models that keep nothing. Discover is a self-check, not an IQ test or a diagnosis.' },
  { q: 'I’m not a creator. Is it for me?', a: `Yes, if you are ${MIN_AGE} or over. The seven relationships are for everyone: servitude, friends, family, love, yourself, teachers and faith. The creator apps, like the Shop and Win, stay off until you want them.` },
  { q: 'I’m doing fine. Is it still for me?', a: 'Yes. It is not only for fixing what hurts. Your pillars keep the good parts strong, and reviews show what is working, so you keep doing it.' },
  { q: 'Apps like this never stick for me.', a: 'That isn’t you. Most apps track one part of life and forget the other six. Here each tick climbs a pillar you chose, toward a foundation you wrote. And a task can only be ticked from its do date, so the plan stays honest.' },
  { q: 'Is the pay real?', a: `It is real, and it is careful. Win pays per verified view, not per follower, and a reviewer checks before anything pays. Everything that pays out has a wait or a person who checks it.${PAYMENTS_LIVE ? '' : ' Points work today; money checkout turns on when payments go live.'}` },
  { q: 'Will I be on my own?', a: 'No. Bumling, the app’s own guide, and seven characters walk with you. A free first course shows you around, every app ends with a How it works section, Help answers questions, and you can work with a life coach if you want one.' },
  { q: 'I’m not ready for groups or events.', a: 'Start on your own. Circles, Run, Party and Community stay hidden until you or the setup chat bring them in, and nobody sees your journal or Discover results unless you choose to share. Join people when you are ready.' },
  { q: 'Is there proof it works?', a: 'We will not show you a rating or a study we cannot point to. What we can show is how it works: the rules on this page are the rules the app keeps. Try it for a week and see what your first review says.' },
  { q: 'Can I leave?', a: 'Any time. All tables downloads your tasks, trackers, money and more as CSV files, and from the Profile tab you can export everything, erase your progress, or delete your account. Hiding an app is one tap, and nothing is deleted.' },
  { q: 'Why do you ask for my phone and birthday?', a: `So that everyone here is ${MIN_AGE} or over. Nobody under ${MIN_AGE} gets an account. Neither your phone number nor your birthday is ever shown to anyone else, and you can change the phone number under the Profile tab.` },
];

/** The questions as the home page shows them: with the invite question second while Invite only is on. */
export function siteFaq(inviteOnly: boolean): { q: string; a: string }[] {
  return inviteOnly ? [...SITE_FAQ.slice(0, 1), INVITE_FAQ, ...SITE_FAQ.slice(1)] : [...SITE_FAQ];
}

// ---------------------------------------------------------------------------
// Origins and escaping.
// ---------------------------------------------------------------------------

/** The site's origin with no trailing slash: what `PUBLIC_URL` or `SITE_URL` says when it is an http(s) address, else DEFAULT_SITE_URL. */
export function siteUrl(origin: string | undefined | null): string {
  const o = typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';
  return /^https?:\/\/[^/\s]+$/i.test(o) ? o : DEFAULT_SITE_URL;
}

/** JSON for an inline `<script type="application/ld+json">`: no `</script>`, no `<!--`, no raw line separators. JSON.parse reads it back unchanged. */
export function jsonForHtml(value: unknown): string {
  return (JSON.stringify(value) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Text made safe for HTML content or a quoted attribute. */
export function escapeHtml(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------------------------------------------------------------------
// JSON-LD (part 5 of the kit). Pure: each returns a plain object; the caller serialises it with jsonForHtml. `origin` has no
// trailing slash (siteUrl). An empty business field is left out, never invented; there is never a rating or a review.
// ---------------------------------------------------------------------------

const CONTEXT = 'https://schema.org';

/** The business details from the Worker's business reader (`GET /api/public/business`). Any of them may be empty. */
export interface SiteBusiness {
  name?: string;
  email?: string;
  address?: string;
  registration?: string;
  vat?: string;
  grievanceName?: string;
  grievanceEmail?: string;
  grievancePhone?: string;
}

const filled = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** Copies only the keys whose value is a filled string, or anything that is not a string or undefined. */
/** The founder as one Person node with one `@id`, wherever he is named (the Organization's founder, a book's author), so the two join. */
function founderRef(origin: string): object {
  return { '@type': 'Person', '@id': `${origin}/#founder`, name: BOOK_AUTHOR };
}

function compact(o: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string') {
      if (v.trim() !== '') out[k] = v.trim();
    } else out[k] = v;
  }
  return out;
}

export function organizationLd(origin: string, business: SiteBusiness): object {
  const b = business ?? {};
  const contactPoint: object[] = [compact({ '@type': 'ContactPoint', contactType: 'customer support', email: b.email, url: `${origin}/contact` })];
  if (filled(b.grievanceName) || filled(b.grievanceEmail) || filled(b.grievancePhone)) {
    contactPoint.push(
      compact({
        '@type': 'ContactPoint',
        contactType: 'Grievance Officer (India)',
        name: b.grievanceName,
        email: b.grievanceEmail,
        telephone: b.grievancePhone,
        areaServed: 'IN',
      }),
    );
  }
  return compact({
    '@context': CONTEXT,
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: 'kreators.app',
    description: SITE_ANSWER.sentence,
    legalName: b.name,
    url: `${origin}/`,
    logo: `${origin}/icon-512.png`,
    email: b.email,
    address: b.address,
    taxID: b.vat,
    identifier: b.registration,
    founder: founderRef(origin),
    // Who the company is and what it is about, in the site's own words, so an engine does not mix it up with another "Kreators" (2026-11-29).
    slogan: 'Grow your work without losing your life',
    knowsAbout: ['The 7 Relationships Pyramid (7RP)', 'The seven relationships of a life', 'Daily planning and habits', 'Tools for creators and freelancers'],
    contactPoint,
  });
}

export function websiteLd(origin: string): object {
  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: 'kreators.app',
    url: `${origin}/`,
    inLanguage: 'en-IN',
    description: 'A daily game for the seven relationships that make a life, with the tools a creator needs built in. One small act a day, for all seven. Free to start, free to stay.',
    publisher: { '@id': `${origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${origin}/explore?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** Whole paise as a schema.org price string ("1499", or "1499.50"), with no float on the way. */
function priceText(cents: number): string {
  const c = Math.max(0, Math.trunc(cents));
  const paise = c % 100;
  const whole = (c - paise) / 100;
  return paise ? `${whole}.${String(paise).padStart(2, '0')}` : String(whole);
}

export function webAppLd(origin: string): object {
  const notYet = PAYMENTS_LIVE ? '' : ' Not on sale yet.';
  const planOffers = (Object.values(PLANS) as { name: string; priceCents: number; credits: number }[]).map((p) => {
    const offer: Record<string, unknown> = {
      '@type': 'Offer',
      name: `${p.name} (assistant plan)`,
      price: priceText(p.priceCents),
      priceCurrency: PLAN_CURRENCY,
      description: `${formatCount(p.credits)} credits for ${PLAN_DAYS} days for typing to the assistant.${notYet}`,
    };
    if (PAYMENTS_LIVE) offer.availability = 'https://schema.org/InStock';
    return offer;
  });
  return {
    '@context': CONTEXT,
    '@type': 'WebApplication',
    '@id': `${origin}/#app`,
    name: 'kreators.app',
    url: `${origin}/`,
    description: SITE_ANSWER.about,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web',
    browserRequirements: 'Requires JavaScript. Works in a modern browser on a phone or laptop.',
    inLanguage: 'en-IN',
    isAccessibleForFree: true,
    image: `${origin}/og.png`,
    publisher: { '@id': `${origin}/#organization` },
    audience: {
      '@type': 'PeopleAudience',
      audienceType: 'Anyone 18 or over building something of their own: creators, freelancers, founders, small agencies and students',
      suggestedMinAge: 18,
    },
    featureList: [
      'Daily: check in, do one small act, tick one task',
      'Seven pillars, each a pyramid from a foundation down to today’s task: 7RP, the 7 Relationships Pyramid',
      'Life: five areas scored from what you log',
      'School: learn with a cohort and a mentor',
      'Work and Army: gigs and brand campaigns',
      'Win: content rewards paid per verified view',
      'Agency: client dashboards, invoices with GST and TDS, agreements',
      'Shop: sell downloads, courses, memberships and sessions',
      'Public page: a link-in-bio page for your links, portfolio and products',
      'Finance: money in and out by category and month',
      'Journal, Mood, Sleep, Stress, Mindfulness and Fitness',
      'Mindfulness: a Pomodoro focus timer and a breathing timer',
      'Community, Circles, Party, Bond and Kreators Run',
      'Bumling, the assistant: free taps, typing with a plan',
    ],
    offers: [
      {
        '@type': 'Offer',
        name: 'Free',
        price: '0',
        priceCurrency: PLAN_CURRENCY,
        description: 'The daily game, your seven pillars and every app you switch on, Agency included.',
      },
      ...planOffers,
    ],
  };
}

export function faqLd(faq: readonly { q: string; a: string }[]): object {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function breadcrumbLd(origin: string, trail: readonly { name: string; path: string }[]): object {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: `${origin}${t.path}` })),
  };
}

export function itemListLd(origin: string, items: readonly { name: string; path: string }[]): object {
  return {
    '@context': CONTEXT,
    '@type': 'ItemList',
    name: 'The apps in kreators.app',
    numberOfItems: items.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: items.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${origin}${t.path}` })),
  };
}

/** Who published a book, read from its own line ("… Published by FyndFlow"); nothing when the line names nobody. */
function bookPublisher(line: string): object | undefined {
  const m = /published by\s+(.+)$/i.exec(line.trim());
  const who = m?.[1]?.trim();
  if (!who) return undefined;
  return who === BOOK_AUTHOR ? { '@type': 'Person', name: who } : { '@type': 'Organization', name: who };
}

/** One Book block for each of the founder's books, only the fields the site states; no offers (they are not sold for money). */
export function booksLd(origin: string): object[] {
  return BOOKS.map((b) => {
    const url = `${origin}/features/books#${b.slug}`;
    const cover = b.cover.startsWith('/') ? `${origin}${b.cover}` : b.cover;
    return compact({
      '@context': CONTEXT,
      '@type': 'Book',
      '@id': url,
      name: b.title,
      alternativeHeadline: b.subtitle,
      // The tagline, else the back cover the books page shows, so a book never goes out with no description.
      description: b.tagline || b.back.join(' '),
      author: b.author === BOOK_AUTHOR ? founderRef(origin) : { '@type': 'Person', name: b.author },
      publisher: bookPublisher(b.publisher),
      image: cover,
      url,
    });
  });
}

/** A public event's fields as the Worker reads them (`GET /api/public/events/:id`). Text is raw here; jsonForHtml makes it safe. */
export interface SiteEvent {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  online: boolean;
  venue: string;
  hostName: string;
  status: string;
  pricePoints: number;
  seatsLeft: number | null;
  image?: string | null;
}

const EVENT_DESCRIPTION_MAX = 300;

/** Cut near 300 characters at a word, with an ellipsis. */
function cutText(s: string, max: number): string {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max - 1);
  const space = head.lastIndexOf(' ');
  return `${(space > max * 0.6 ? head.slice(0, space) : head).replace(/[\s,;:.]+$/, '')}…`;
}

export function eventLd(origin: string, e: SiteEvent): object {
  const url = `${origin}/events/${encodeURIComponent(e.id)}`;
  const venue = String(e.venue ?? '').trim();
  // Online: the page itself, never the room link. In person: the venue as typed; with none typed, no location rather than a made-up one.
  const location = e.online ? { '@type': 'VirtualLocation', url } : venue ? { '@type': 'Place', name: venue, address: venue } : undefined;
  const image = typeof e.image === 'string' && e.image.trim() ? (e.image.startsWith('/') ? `${origin}${e.image}` : e.image) : null;
  const free = e.pricePoints === 0;
  const open = e.seatsLeft === null || e.seatsLeft > 0;
  return compact({
    '@context': CONTEXT,
    '@type': 'Event',
    name: e.title,
    description: cutText(e.description, EVENT_DESCRIPTION_MAX),
    startDate: e.startsAt,
    endDate: e.endsAt,
    eventStatus: e.status === 'cancelled' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: e.online ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
    location,
    organizer: filled(e.hostName) ? { '@type': 'Person', name: e.hostName.trim() } : undefined,
    image: image ? [image] : undefined,
    remainingAttendeeCapacity: typeof e.seatsLeft === 'number' && Number.isFinite(e.seatsLeft) ? Math.max(0, Math.trunc(e.seatsLeft)) : undefined,
    url,
    isAccessibleForFree: free ? true : undefined,
    offers: free
      ? {
          '@type': 'Offer',
          price: '0',
          priceCurrency: PLAN_CURRENCY,
          availability: open ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
          url,
        }
      : undefined,
  });
}
