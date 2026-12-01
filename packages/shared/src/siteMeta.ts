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
import { money, shopFeePercent } from './money.ts';
import { CARD_GAMES, REWARDS } from './rewards.ts';
import { AFFILIATE_SHARE, MIN_AGE } from './account.ts';
import { FOCUS_PRESETS } from './focus.ts';
import { MAX_DEVICES } from './studio.ts';

/** The Shop's fee as words, from SHOP_FEE_BPS (money.ts), so a changed fee changes every page that names it (2026-12-01, round 12, r3-17). */
const FEE = shopFeePercent();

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
  sentence: 'kreators.app is a free-to-start web app that turns your work and the six other relationships in your life into a daily game.',
  paragraph:
    'kreators.app is a web app that turns your work and the six other relationships in your life into a daily game. Each day you check in, do one small act and tick one task. Courses, gigs and a shop are there when you switch them on. It’s free to start and free to stay.',
  about: `kreators.app is for creators, freelancers, founders and students who want their work to grow without losing the rest of their life. It sees seven relationships in every life: servitude, friends, family, love, yourself, teachers and faith. Each one is a pillar with its own guide, and each pillar is a pyramid from a foundation down to today’s task. Together they make 7RP, the 7 Relationships Pyramid. Each day you check in, do one small act and tick one task. Around that sit ${APP_COUNT} apps for your work and the rest of your life, and only a few are on when you start. It runs in the browser on your phone or laptop. It’s made in India for anyone ${MIN_AGE} or over, wherever they live, and you can use it every day for free.`,
} as const;

const T = (page: string) => `${page} | kreators.app`;

/** The main pages, from the tables in part 6 of the kit. */
const MAIN_PAGES: readonly PageMeta[] = [
  {
    path: '/',
    title: T('Grow your work without losing your life'),
    // The words people search with (a planner, courses, gigs, invoices, a shop), each something the app does today (2026-11-29).
    description: 'kreators.app is a free daily planner and game for the seven relationships in your life. Courses, gigs, client invoices and a shop of your own sit right beside it.',
    h1: 'Grow your work without losing your life',
    opening:
      'kreators.app is a daily game for the seven relationships in your life, and your work is only one of them. Starve the other six and it suffers too. So the daily part takes a few minutes, not hours. Courses, gigs, client invoices and a shop are there when you switch them on.',
  },
  {
    path: '/features',
    title: T(`Features: ${APP_COUNT} apps. Keep the ones you use`),
    description: `kreators.app has ${APP_COUNT} apps, from courses and client invoices to a journal and run clubs. Only a few are on at first, so you keep what fits and hide the rest.`,
    h1: 'Everything a creator needs, one switch at a time',
    opening: `kreators.app has ${APP_COUNT} apps, and you won’t want all of them. Only a few are on when you start, and a short setup chat picks the ones that fit you. Hide one in a tap and nothing in it is deleted. Each app below has its own page, sorted into five groups.`,
  },
  {
    path: '/7rp',
    // 7RP is the 7 Relationships Pyramid (the founder, 2026-11-29); the title, description and opening say so, as the page's lede does.
    title: T('7RP: the 7 Relationships Pyramid of your life'),
    description: '7RP is the 7 Relationships Pyramid: servitude, friends, family, love, yourself, teachers and faith. See which apps on kreators.app look after each one.',
    h1: 'Seven relationships, one life.',
    opening:
      '7RP is short for the 7 Relationships Pyramid, the idea kreators.app is built on. Your life runs on seven relationships: servitude, friends, family, love, yourself, teachers and faith. Each one is a pillar with its own guide, from Ember for servitude to Lumen for faith. And each pillar is a pyramid, from a foundation down to today’s task. Pick one to see the apps that look after it, or switch to the five areas of life.',
  },
  {
    path: '/explore',
    title: T('Explore rewards, gigs and events'),
    description: 'Browse what’s open on kreators.app right now, from content rewards and gigs to events and courses. Look around with no account, and sign in when you want to join.',
    h1: 'Explore',
    opening:
      'Explore is the open list of what you can join on kreators.app, from content rewards and gigs to events, courses and circles. Search by brand, title, skill or place, and you don’t need an account to look. Sign in when you want to join, apply or send something in.',
  },
  {
    path: '/events',
    title: T('Events: meetups and workshops'),
    description: 'Find meetups and workshops on kreators.app, some in person and some online. Open one to see when and where it is, then save your seat. Tickets are free or paid in points.',
    h1: 'Events',
    opening: `Events on kreators.app are meetups and workshops you can join, in person or online. Each one shows when it starts in your own time zone, where it is and how many seats are left. A ticket is free or paid in points. You need to be ${MIN_AGE} or older, and you can make your account right there on the event’s page.`,
  },
  {
    path: '/pricing',
    title: T('Pricing: what’s free and what costs money'),
    description: `You can use kreators.app every day for free. The Shop takes ${FEE} of a sale, and typing to the assistant needs a plan from ${money(PLANS.pro.priceCents, PLAN_CURRENCY)} for ${PLAN_DAYS} days${PAYMENTS_LIVE ? '' : ', not on sale yet'}.`,
    h1: 'Pricing',
    opening: `kreators.app is free to start and free to stay. The daily game, your seven pillars and every app you switch on cost nothing, Agency included. Three things cost money. The Shop takes ${FEE} of each sale, and typing to the assistant needs a plan from ${money(PLANS.pro.priceCents, PLAN_CURRENCY)} for ${PLAN_DAYS} days. ${PAYMENTS_LIVE ? `An optional live call costs ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}.` : `That plan and an optional ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)} live call are not on sale yet.`}`,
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
    description: 'Anyone can read kreators.app’s Help, no account needed. Find out what it costs, who sees your journal and how each app works, or write to the team.',
    h1: 'Help and answers',
    opening:
      'kreators.app Help answers what people ask first, and you don’t need an account to read it. Each app gets a few lines on how it works, and every word the app uses has a plain meaning beside it. For anything else, a person on the team answers. Write from Help inside the app, or use the contact page.',
  },
];

/** The app pages (`/features/<slug>`): title and description from part 6; the H1 is the app's name, as Feature.tsx renders it. */
/** What reserving one book costs in Rewards, when all three cost the same (the sentence names one figure), else null and the sentence says none. */
const BOOK_POINTS: number | null = (() => {
  const costs = BOOKS.map((b) => REWARDS.find((r) => r.key === b.rewardKey)?.cost);
  return costs.every((c) => typeof c === 'number') && new Set(costs).size === 1 ? (costs[0] as number) : null;
})();

/** A small count in words ("nine card games"), so a head reads the number from the code and never drifts. Defined above FEATURE_HEAD, which calls it. */
const HEAD_NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function inWords(n: number): string {
  return HEAD_NUMBER_WORDS[n] ?? formatCount(n);
}

/** The classic Pomodoro the Mindfulness opening describes (FOCUS_PRESETS' first). */
const CLASSIC_FOCUS = FOCUS_PRESETS[0]!;

const FEATURE_HEAD: Readonly<Record<string, { title: string; description: string; opening?: string }>> = {
  school: {
    title: 'School: cohort courses with a mentor',
    description: 'School on kreators.app runs cohort courses where a mentor reads what you hand in. You finish when your work is approved, not when a timer runs out.',
    opening:
      'School is where you learn on kreators.app, with a cohort and a mentor. A lesson can carry a video, a file or one of the founder’s books, and you talk it through with your cohort. Start with Onboarding into kreators.app. It’s free and always open.',
  },
  work: {
    title: 'Work: gigs, roles and brand collabs',
    description: 'Work on kreators.app is a board of gigs and roles from brands and the team. Apply with a short note, your portfolio goes with it, and you can see where you stand.',
    opening:
      'Work is the kreators.app board of gigs, roles and collabs from brands and the team. Each one tells you who it’s for, what it pays and when it closes. Some are only for Club members, and those never show on the public site.',
  },
  army: {
    title: 'Army: brand campaigns for creators',
    description: 'Army on kreators.app is how a brand runs a campaign with creators. Every version and note sits in one thread, and usage rights are written down before anyone shoots.',
    opening:
      'Army is how a brand runs a campaign with creators on kreators.app. The brand writes a brief and a budget, and the team builds a shortlist for the brand to approve. If you’re picked, you accept the brief, the usage rights and any exclusivity terms before anyone picks up a camera.',
  },
  win: {
    title: 'Win: earn points per verified view',
    description: 'Win on kreators.app pays for views that are checked. A brand sets points per 1,000 verified views, a reviewer confirms yours, and nobody asks your follower count.',
    opening:
      'Win is how kreators.app pays you for content. Each reward’s page works out what your views could earn before you post. Then post your video and send in the public link. Once the views are checked and a reviewer confirms them, points land in your balance.',
  },
  agency: {
    title: 'Agency: client pages and GST invoices',
    description: 'Agency on kreators.app is for a content agency or a freelance creator. Each client gets a page for their work, and your invoices work out GST and TDS for you.',
    opening:
      'Agency is the kreators.app app for a content agency or a freelance creator. Log your hours for each client, and send invoices that work out GST and TDS for you. Share a client page behind a password you set, and let them approve work or send it back. They never see your fee for each piece or your private notes. And we take nothing from what you invoice.',
  },
  life: {
    title: 'Life: score five areas of your life',
    description: 'Life on kreators.app scores the five areas of your life from what you already log: physical, financial, mental, emotional and spiritual. Only you see the scores.',
    opening:
      'Life is the kreators.app dashboard for the five areas of your life. A part with nothing logged doesn’t count against you, so a quiet week in one app won’t drag a score down. Each area has its own app too, like Finance for financial and Mood for emotional. Nobody else sees the scores.',
  },
  journal: {
    title: 'Journal: a private journal with prompts',
    description: 'Journal on kreators.app is a private journal. Tag each entry with how you feel, write three lines of gratitude a day, and tap Prompt me when the page stays blank.',
    opening:
      'Journal is the private journal in kreators.app. Each day has three lines for gratitude, each under its own prompt. Stuck on a blank page? Prompt me gives you a question from sixteen categories, and says why it helps. Tap a day on the calendar to read what you wrote then.',
  },
  reviews: {
    title: 'Reviews: daily, weekly and yearly reviews',
    description: 'Reviews on kreators.app is a look back at any day, week, month, quarter, half or year. Your numbers sit next to the period before, then you answer a few questions.',
    opening:
      'Reviews is where you look back in kreators.app, over a day or as long as a year. A weekly review walks your projects, pillar by pillar, and a yearly one walks your foundations. A month or longer also shows how your life plan moved, once you have one. It’s a look back, not therapy.',
  },
  mindful: {
    title: 'Mindfulness: Pomodoro and breathing timer',
    description: 'Mindfulness on kreators.app gives you a Pomodoro focus timer and a breathing timer. Breathe in Box or 4-7-8, and play rain or lo-fi in the background as you work.',
    opening:
      `Mindfulness is the kreators.app app for focus and breath. The classic Pomodoro is ${CLASSIC_FOCUS.focus} minutes on and a ${CLASSIC_FOCUS.short} minute break, ${inWords(CLASSIC_FOCUS.every)} times, then a long one. There’s also a plain timer, a stopwatch and a breathing timer with patterns like Box and 4-7-8. Rain, lo-fi and the other sounds are made right in your browser.`,
  },
  fitness: {
    title: 'Fitness: log workouts, meals and protein',
    description: 'Fitness on kreators.app logs your runs, walks and workouts, and once a day you tick your meals and add up protein. No calories, no sizes, and it never saves your weight.',
    opening:
      'Fitness is the movement and food log in kreators.app. Log a run, a swim or a gym session, and your week’s active minutes sit at the top. Add up protein from what you ate, like a katori of dal. There are no calories and no sizes, and your weight is never saved.',
  },
  wellbeing: { title: 'Wellbeing: one score for how you’re doing', description: 'Wellbeing on kreators.app turns mood, sleep, stress and mindful minutes into one score. The four parts sit right under it, so you can see which one slipped.' },
  mood: {
    title: 'Mood: a two-tap daily mood tracker',
    description: 'Mood on kreators.app is a two-tap mood tracker. Pick a face each day and watch your month fill in. Nobody else sees it unless you share.',
    opening:
      'Mood is the mood tracker in kreators.app. Once a day you pick a face for how you really are, and add why if you want to. Your month fills in as a grid of faces, so a rough patch is easy to spot. It feeds your wellbeing score, and nobody sees your faces unless you share them.',
  },
  sleep: {
    title: 'Sleep: track your hours and quality',
    description: 'Sleep on kreators.app is a sleep log that takes seconds. Slide to last night’s hours, pick how it felt, and see how your nights line up with the rest of your days.',
    opening:
      'Sleep is the sleep log in kreators.app. Slide the ruler to last night’s hours and pick how it felt, from Rough to Deep. Seven to eight hours is the aim. A thirty-day line and the week’s bars show the short nights at a glance. It feeds your wellbeing score, and it stays private unless you share it.',
  },
  stress: {
    title: 'Stress: track the level and the cause',
    description: 'Stress on kreators.app is a stress tracker. Pick how tense today feels, from Calm to Overwhelmed, name what’s behind it, and see which cause keeps coming back.',
    opening:
      'Stress is the stress tracker in kreators.app. Pick how tense you feel, from Calm to Overwhelmed, and name what’s behind it, like work, money or family. The cause that comes up most shows as the biggest circle, so you know where to look first. It feeds your wellbeing score, and it stays yours unless you share it.',
  },
  coaching: {
    title: 'Coaching: a life coach for you',
    description: 'Coaching on kreators.app is how you work with a life coach the team chose. They see only the parts you switch on, and every step lands in a log you both read.',
    opening:
      'Coaching is how you work with a life coach in kreators.app. Your coach can leave you notes and add tasks under your own projects, and every step goes in a log you both read. Your journal stays out of it unless you switch its table on for that coach. Your Discover results never reach them.',
  },
  companion: { title: 'Companion: a chat that knows you', description: 'Companion on kreators.app is a chat that knows how your week is going. Without a plan, it still answers for free. It is not a therapist and never pretends to be one.' },
  discover: {
    title: 'Discover: strengths and personality quiz',
    description: 'Discover on kreators.app is a quiz about how you think, feel and act. You get your top three strengths and a read on five personality traits. It is not an IQ test.',
    opening:
      'Discover is a self-discovery quiz in kreators.app. You pick between statements, solve a few puzzles and choose what you’d do in real situations. It is not an IQ test or a diagnosis, and nothing is compared with other people. Add-ons include an MBTI-style type check (not the official MBTI) and Human design, which is for reflection, not science. Brands, staff, the leaderboard and life coaches never see your results.',
  },
  community: { title: 'Community: ask and share', description: 'Community on kreators.app is a kind place to ask and share. Your first few posts and replies each day earn a little xp, and you can follow a thread for its new replies.' },
  run: {
    title: 'Kreators Run: join or start a run club',
    description: 'Kreators Run on kreators.app is for run clubs. Join one or start your own. At the start line the host shows a code, you type it in, and your run counts once.',
    opening:
      'Kreators Run is the run club app in kreators.app. Join a club, or start one with a name, a city and a pace. Each run gets its own chat for the club’s members. A run or a walk on your own counts toward Life, but it pays nothing.',
  },
  club: { title: 'Club: members-only events and openings', description: 'Club on kreators.app is a members-only group. Your journal and wellbeing never count toward getting in, and club-only gigs never show on the public site.' },
  party: { title: 'Party: meetups, workshops and events', description: 'Party on kreators.app is for meetups and workshops. If the host sets a code, type it in at the event for xp, and guests who opt in can send each other a friend request.' },
  bond: { title: 'Bond: introductions, with consent', description: 'Bond on kreators.app is for friends and introductions, with consent. Add someone by their friend code or QR code, or chat in a thread where you both go by a made-up name.' },
  circles: { title: 'Circles: a table with people nearby', description: 'Circles on kreators.app matches strangers in your city by what they’re into. Everyone goes by an alias, and nobody learns who else signed up, not even the hosts.' },
  cards: { title: 'Games: card games for dates, friends and you', description: `Games on kreators.app has ${inWords(CARD_GAMES.length)} card games, from a first date to your hidden self. Unlock one with points from Rewards and it’s yours for good, to play on screen.` },
  shop: {
    title: 'Shop: sell courses, downloads and sessions',
    description: `Shop on kreators.app is where you sell courses, downloads and sessions people book with you. Coupons and refunds are there when you need them. We take ${FEE} of a sale.`,
    opening: `Shop is the kreators.app store for creators. Sell a course whose lessons open over time, a download, a membership or a session people book with you. Each product gets its own link and shows up on your public page. We take ${FEE} of each sale, and nothing up front.${PAYMENTS_LIVE ? '' : ' Points work today. Money checkout stays in test mode until payments are switched on.'}`,
  },
  profile: {
    title: 'Public page: your link-in-bio page',
    description: 'Public page on kreators.app is a free link-in-bio page. Your portfolio, your links and everything you sell sit at one address, the one link to put in your bio.',
    opening:
      'Public page is your link-in-bio page on kreators.app. Stack blocks in any order, from plain links and headers to YouTube videos and carousels. Then add your portfolio and what you sell, each with its own switch to show or hide it. Only you see how many taps each link gets.',
  },
  content: { title: 'Content: research, scripts and tracked links', description: 'Content on kreators.app walks a brand from its niche to a month of posts, one step at a time. Only that brand’s folder ever goes to an AI model, never your journal.' },
  audience: { title: 'Audience: know who wants more', description: `Audience on kreators.app is where your affiliate link lives. Share it, earn ${Math.round(AFFILIATE_SHARE * 100)}% of the points on each sale it brings, and see how many people joined through it.` },
  automations: { title: 'Auto-DM: comment a word, get the link', description: 'Auto-DM on kreators.app turns a comment into a sale you can trace. Funnels show where people drop off before checkout, and a message can follow each purchase.' },
  finance: {
    title: 'Finance: income, expenses and budgets',
    description: 'Finance on kreators.app tracks the money that came in and went out, month by month. Set budgets and goals, and see who still owes you. Brands never see any of it.',
    opening:
      'Finance is the money tracker in kreators.app. It counts in rupees unless you pick another currency, and money in any other currency is listed apart, never converted. Set a budget for each category, and keep track of who still owes you. It is not financial or tax advice, and client invoices live in Agency.',
  },
  fund: { title: 'Fund: backing for a project', description: 'Fund on kreators.app is where you ask the team for a grant or backing. Type the amount the way you’d write it, like ₹2,50,000, and change it until the team starts on it.' },
  tv: { title: 'TV: pitch a series', description: 'TV on kreators.app is where you pitch a series to the team, with the idea and a budget. Until they start on it, you can still change your pitch or take it back.' },
  knowledge: { title: 'Knowledge: articles with sources', description: 'Knowledge on kreators.app is a shelf of articles, exercises and videos from the team. Browse by tag, or search for a title when you know what you need.' },
  tools: { title: 'Tools: a directory of creator tools', description: 'Tools on kreators.app lists the apps creators use to shoot, edit, design and schedule. Missing the one you swear by? Suggest it from the Tools page.' },
  store: { title: 'Store: creator gear, new and used', description: 'Store on kreators.app has new gear the team picked and used gear from other creators. Sell your old camera here and we take nothing, as the money moves between you two.' },
  library: { title: 'My purchases: what you bought and earned', description: 'My purchases on kreators.app is where your certificates and the answers to your paid questions wait. If a seller hasn’t added a file yet, the page says so.' },
  home: { title: 'Home: your numbers and your day', description: 'Home on kreators.app is the screen you land on after you sign in. Your level and your streak sit at the top, and only the apps you keep on get a card below.' },
  today: {
    title: 'Daily: a daily planner for tasks and habits',
    description: 'Daily on kreators.app is a planner for your tasks and habits. Check in, do one small act and tick one task. Plan my week suggests a day for each task that has none.',
    opening:
      'Daily is the kreators.app tab you open each morning. A task can’t be ticked before its do date, so you can’t game your own plan. Plan my week suggests a day for each task that has none, and nothing moves until you keep it. Your ticked tasks wait on the Done tasks page, by day or by pillar.',
  },
  tower: {
    title: 'Pillars: a pyramid for each relationship',
    description: 'Pillars on kreators.app turns each of your seven relationships into a pyramid, from a foundation at the top down to today’s task. Tick the task and the pyramid grows.',
    opening:
      'Pillars is where kreators.app turns each of your seven relationships into a pyramid. Each one has six layers, from a foundation at the top down to the tasks at its tip. All seven together are 7RP, the 7 Relationships Pyramid. A short session builds your first one, and you add the rest when you’re ready.',
  },
  leaderboard: { title: 'Leaderboard: climb on effort', description: 'Leaderboard on kreators.app has boards by city, goal and pillar, and a season that starts again each month. You stay off the boards until you switch yourself on.' },
  tables: {
    title: 'All tables: your data as tables',
    description: 'All tables on kreators.app puts your own lists, from tasks and moods to money and clients, into tables. Sort them, search them, fix a typo or download a CSV.',
    opening:
      'All tables is the kreators.app page that shows your own data as tables, grouped the way your apps are. Spot a typo in an old entry and you can fix it right there, by that app’s own rules. A life coach sees a table only if you switch it on for them, and never one with other people’s details.',
  },
  help: { title: 'Help: answers and the team', description: 'Help on kreators.app is open to anyone, no account needed. Search it, read how each app works, or look up a word the app uses in plain English.' },
  assistant: {
    title: 'Assistant: Bumling, your AI assistant',
    description: 'Bumling, the kreators.app AI assistant, logs a mood, adds a task or ticks a box when you tap. Typing to it needs a plan, and it asks before it removes anything.',
    opening: `Bumling is the kreators.app assistant. It works inside the app as you, so your limits, waits and switches hold for it too. Typing to it needs a plan from ${money(PLANS.pro.priceCents, PLAN_CURRENCY)} for ${PLAN_DAYS} days${PAYMENTS_LIVE ? '' : ', not on sale yet'}. It shows you what changed and asks before it removes anything.`,
  },
  books: {
    title: 'The Relationship Method and two more books',
    description: 'Three books by Shubham Aggarwal, who founded kreators.app: The Relationship Method and two Dictionaries of Mistakes. Each one has its own course in School.',
    opening:
      `Shubham Aggarwal, who founded kreators.app, wrote three books: The Relationship Method, Dictionary of Mistakes for Creators and Dictionary of Mistakes for 20s. The seven relationships come from The Relationship Method. Each book has its own course in School, and every lesson marks what comes straight from the book. They aren’t sold for money on the site${BOOK_POINTS ? `, but you can reserve each one for ${formatCount(BOOK_POINTS)} points in Rewards` : ''}.`,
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
  a: 'Right now, yes. If someone gave you a code or a link, Start free asks for it. Each code works once, for one account, so don’t post yours in a group chat. No code yet? Join the waitlist on the same page, and we’ll email you a link if we say yes.',
};

/** A small count in words ("four devices"), so an answer reads the number from the code and never drifts (2026-11-29). */
const FAQ_NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const faqCount = (n: number): string => FAQ_NUMBER_WORDS[n] ?? formatCount(n);

/** The doubts a first-time visitor has, most common first. Each answer accepts the worry, then answers it. The devices, the age, the prices and the payments switch are read from the code. */
export const SITE_FAQ: { q: string; a: string }[] = [
  { q: 'What’s the catch?', a: `Fair question. The daily game and every app cost nothing, and they stay that way. That includes Agency, and we take nothing from what you invoice. Three things cost money. Typing to the assistant needs a plan, because the AI behind it costs us money${PAYMENTS_LIVE ? '' : ', and plans are not on sale yet'}. The Shop keeps ${FEE} when you sell. And an optional live call with a coach costs ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}${PAYMENTS_LIVE ? '' : ', also not on sale yet'}. Partner links in the Store may earn us a share, and each card says so.` },
  { q: 'How is this different from self-help?', a: 'Most self-help picks one part of your life, like money or sleep. Here you work on all seven relationships at once, because each one holds up the others. When things wobble at home, your work feels it too. And the plan isn’t something you read once. You tick it, one small act and one task a day, on pyramids you built.' },
  { q: 'I run a small agency. Is this for me?', a: 'Yes, if you make content for clients, as an agency or on your own. Each client gets a board where their videos and posts move from idea to published, with your hours, invoices and agreements beside them. You can share one page with the client, and they approve or send back what’s waiting.' },
  { q: 'What can my client see?', a: 'Only what you switch on, like what’s waiting for their okay or what’s already live. You also decide whether they can approve or leave a note. They never see your fee for each piece, your private notes, your hours line by line or your other clients. And Open preview lets you check their page before you send the link.' },
  { q: 'Can I see my tasks in my own calendar?', a: 'Yes. Under Profile, switch on the calendar link, then subscribe to it in Google, Apple or Outlook Calendar. Each open task with a day shows up there, plus the reviews you planned. It carries only a title, a pillar and a priority, never your notes or your journal. And it only goes one way, so ticking still happens in the app.' },
  { q: 'Can I use it on my phone and my laptop?', a: `Yes. One account can be signed in on up to ${faqCount(MAX_DEVICES)} devices at once, say your phone, your laptop and a tablet. Sign in on one more and the oldest one signs out, and that device is told why, so it never looks like a glitch.` },
  { q: 'I don’t have time for another app.', a: 'That’s the point of it. Each day asks for three things. You check in and do one small act before your chai goes cold, then tick one task once it’s done. That’s the whole daily ask. The setup chat shows the few apps that fit you, and the rest wait until you want them.' },
  { q: 'Who sees my journal and Discover results?', a: 'Only you, unless you share. Brands, staff, the leaderboard and Club selection never get your journal, wellbeing numbers or Discover results. A life coach never sees your quiz, and reads your journal only if you switch its table on for them. The assistant reads it when you ask, once you’ve opened its table to AI chat. A short Discover summary reaches it if you allow that. Both go only to models that keep nothing. Discover is a self-check, not an IQ test or a diagnosis.' },
  { q: 'I’m not a creator. Is it for me?', a: `Yes, if you’re ${MIN_AGE} or over. The seven relationships are for anyone with a life: servitude, friends, family, love, yourself, teachers and faith. A student, a nurse or a new parent plays the same daily game. The creator apps, like the Shop and Win, stay out of your way unless you ask for them.` },
  { q: 'I’m doing fine. Is it still for me?', a: 'Yes. It isn’t only for fixing what hurts. Your pillars hold the good parts too, like the Sunday call with your parents you never want to drop. And a review on a good week shows you what’s working, so you know what to keep doing.' },
  { q: 'Apps like this never stick for me.', a: 'That isn’t you. Most apps track one part of life and forget the other six. Here each tick climbs a pillar you chose, toward a foundation you set. And a task can only be ticked from its do date, so you can’t game your own plan, even on a tired night.' },
  { q: 'Is the pay real?', a: `It’s real, and it’s careful. Win pays for each verified view, not for your follower count, and a reviewer checks the views first. Anything that pays out has a wait or a person checking it. That’s slower than a tap, on purpose.${PAYMENTS_LIVE ? '' : ' Points work today, and money checkout turns on when payments go live.'}` },
  { q: 'Will I be on my own?', a: 'No. Bumling, the app’s own guide, and seven characters walk you through it. A free first course shows you around, and every app ends with a How it works section. Help answers the rest, and a person on the team answers you if something’s wrong. If you want someone in your corner, you can work with a life coach.' },
  { q: 'I’m not ready for groups or events.', a: 'That’s fine. Start on your own. Circles, Run, Party and Community stay hidden until you show them, or the setup chat picks them for you. When you do want company, you can post in Community under a made-up name. Join people when you’re ready.' },
  { q: 'Is there proof it works?', a: 'We won’t show you a rating or a study we can’t point to. What we can show you is how it works. Every rule we write down is one the app keeps, down to a task you can’t tick before its do date. Try it for a week and see what your first review says.' },
  { q: 'Can I leave?', a: 'Any time, and your stuff comes with you. The All tables app downloads your tasks, trackers, money and more as CSV files. From the Profile tab you can export everything, erase your progress or delete your account. If you only want fewer apps, hiding one is a tap, and nothing is deleted.' },
  { q: 'Why do you ask for my phone and birthday?', a: `Good to check before you hand them over. Your birthday is how we make sure everyone here is ${MIN_AGE} or over. Your phone number just sits on your account, beside your email. Nobody else ever sees either one. You can change the phone number on the Profile tab, but not your birthday.` },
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
    description: 'A daily game for your work and the six other relationships in your life. One small act a day, for all seven. Free to start, free to stay.',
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
      description: `${formatCount(p.credits)} credits to type to the assistant, for ${PLAN_DAYS} days.${notYet}`,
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
      audienceType: `Anyone ${MIN_AGE} or over who makes something of their own, like creators, freelancers, founders, small agencies and students`,
      suggestedMinAge: MIN_AGE,
    },
    featureList: [
      'Daily: check in, do one small act and tick one task each day',
      'Pillars: 7RP, the 7 Relationships Pyramid, with a pyramid for each relationship from its foundation down to today’s task',
      'Life: a score for each of the five areas of life, from what you already log',
      'School: cohort courses where a mentor reads your work',
      'Work and Army: gigs, roles and brand campaigns',
      'Win: content rewards paid per verified view',
      'Agency: a page for each client, invoices that work out GST and TDS, and agreements',
      'Shop: sell courses, downloads, memberships and sessions people book',
      'Public page: a link-in-bio page for your links, portfolio and products',
      'Finance: what came in and went out, by category and month, with budgets',
      'Journal, Mood, Sleep, Stress, Mindfulness and Fitness',
      'Mindfulness: a Pomodoro focus timer and a breathing timer',
      'Community, Circles, Party, Bond and Kreators Run',
      'Bumling, the assistant: tapping is free, typing needs a plan',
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
