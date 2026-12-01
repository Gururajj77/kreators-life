import { JOURNAL_PROMPT_CREDIT } from './core.ts';
import type { Page } from './core.ts';
import type { TrustScore } from './community.ts';
import type { ListingStatus, OfferStatus, PreownedCondition, StoreStage } from './store.ts';
import type { Unlock } from './badges.ts';
import { SESSION_IDLE_DAYS } from './accountLife.ts';
import { WAIT, XP } from './pillars.ts';
import { CARD_GAMES } from './rewards.ts';
import { MAX_DEVICES, MAX_FAQ } from './studio.ts';
import { STARTING_BLOCKS, STARTING_TEMPLATES } from './timeBlocks.ts';

// ---------------------------------------------------------------------------
// Wellbeing logs
// ---------------------------------------------------------------------------

/** `eat` is Fitness's daily eating check-in (one a day, written only through /fitness, `@kreators/shared/fitness`). */
export type LogKind = 'mood' | 'sleep' | 'stress' | 'mindful' | 'move' | 'eat';

export interface MoodOption {
  value: number;
  name: string;
  color: string;
  text: string;
}

/** The kit's five moods and their colors, bottom to top. */
export const MOODS: readonly MoodOption[] = [
  { value: 1, name: 'Low', color: '#7F45E2', text: '#FFFFFF' },
  { value: 2, name: 'Sad', color: '#FB8728', text: '#FFFFFF' },
  { value: 3, name: 'Neutral', color: '#926247', text: '#FFFFFF' },
  { value: 4, name: 'Happy', color: '#FACC15', text: '#262626' },
  { value: 5, name: 'Overjoyed', color: '#9BB068', text: '#FFFFFF' },
];

export const STRESSORS = ['Work', 'Money', 'Family', 'Health', 'Loneliness', 'Relationship', 'Sleep', 'Something else'] as const;

export const STRESS_LEVELS = ['Calm', 'Fine', 'Tense', 'Stressed', 'Overwhelmed'] as const;

export interface WellbeingLog {
  id: string;
  kind: LogKind;
  date: string;
  value: number;
  extra: Record<string, unknown>;
  note: string;
  createdAt: string;
}

export interface WellbeingSummary {
  score: number;
  label: string;
  parts: { kind: LogKind; latest: number | null; avg7: number | null; count7: number }[];
  week: { date: string; mood: number | null; sleep: number | null; stress: number | null; mindful: number }[];
}

export function wellbeingLabel(score: number): string {
  if (score >= 80) return 'Thriving';
  if (score >= 60) return 'Steady';
  if (score >= 40) return 'Wobbly';
  if (score >= 20) return 'Running low';
  return 'Needs care';
}

// ---------------------------------------------------------------------------
// Water and reminders, for Daily and Journal. A bubble on a laptop, a section on a phone or a tablet; never a floating button on a phone.
// ---------------------------------------------------------------------------

export const WATER_GOAL_MIN = 500;
export const WATER_GOAL_MAX = 6000;
export const WATER_GLASS_MIN = 50;
export const WATER_GLASS_MAX = 1000;
/** The most one tap can add, and the most a day can hold, so a slip of the thumb cannot ruin a day's number. */
export const WATER_DAY_MAX = 10_000;
export const MAX_CUSTOM_REMINDERS = 12;
export const REMINDER_TITLE_MAX = 60;
export const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export interface WaterState {
  day: string;
  ml: number;
  goalMl: number;
  glassMl: number;
  /** Whole glasses drunk, and how many make the goal. */
  glasses: number;
  goalGlasses: number;
  /** The last seven days, oldest first, for the small chart. */
  week: { day: string; ml: number }[];
}
export interface CustomReminder {
  id: string;
  title: string;
  time: string;
  /** ISO weekdays: 1 is Monday, 7 is Sunday. */
  days: number[];
  enabled: boolean;
}
/** A task from Daily that is tagged Remember, as the water and reminders box shows it. With a day it also sends one inbox note on that day at its time. */
export interface RememberedTask {
  id: string;
  title: string;
  /** The day it is planned for (its do date, else its due date), or null: then it waits in To remember and sends no note. */
  day: string | null;
  /** The time of the note, or null for 09:00. */
  time: string | null;
}
export interface RemindersResponse {
  water: WaterState;
  custom: CustomReminder[];
  tasks: RememberedTask[];
}
export const REMINDER_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** The days of a reminder from anything the browser sends: whole numbers 1 to 7, once each, in order. */
export function parseWeekdays(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 7))].sort((a, b) => a - b);
}
/** "Mon to Fri", "Every day", or the days named. */
export function weekdaysLabel(days: readonly number[]): string {
  if (days.length === 7) return 'Every day';
  if (days.length === 5 && days.every((d, i) => d === i + 1)) return 'Mon to Fri';
  if (days.length === 2 && days[0] === 6 && days[1] === 7) return 'Weekends';
  return days.map((d) => WEEKDAY_NAMES[d - 1]).join(', ');
}

/** The direct store: a new product that staff added, bought through a partner link. */
export interface StoreItem {
  id: string;
  title: string;
  category: string;
  description: string;
  priceCents: number;
  currency: string;
  /** The partner link. The app sends people through /out so the tap is counted. */
  url: string;
  imageUrl: string;
  stage: StoreStage;
  featuredUntil: string | null;
  status: 'live' | 'hidden';
  clicks: number;
  createdAt: string;
  minPoints: number;
  minXp: number;
  badge: string;
  /** Whether the viewer can open it, and why not. The link is blank while locked. */
  unlock: Unlock;
}
export interface StoreKitItem {
  type: 'item' | 'listing';
  id: string;
  title: string;
  priceCents: number;
  /** For a pre-owned piece: whether it is still for sale. */
  status: string | null;
}
/** A kit: what to buy at a stage, within a budget. Items are store products and pre-owned pieces. */
export interface StoreKit {
  id: string;
  title: string;
  description: string;
  stage: StoreStage;
  budgetCents: number;
  currency: string;
  items: StoreKitItem[];
  totalCents: number;
  featuredUntil: string | null;
  status: 'live' | 'hidden';
  createdAt: string;
}
export interface PreownedListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerHandle: string | null;
  title: string;
  category: string;
  description: string;
  condition: PreownedCondition;
  priceCents: number;
  originalCents: number | null;
  currency: string;
  purchaseYear: number | null;
  /** What comes with it: box, charger, cables. */
  includes: string;
  images: string[];
  /** A whole setup sold together. */
  isKit: boolean;
  city: string;
  status: ListingStatus;
  soldCents: number | null;
  /** Open offers so far. */
  offers: number;
  featuredUntil: string | null;
  createdAt: string;
  mine: boolean;
  sellerTrust: TrustScore;
}
export interface PreownedOffer {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  cents: number;
  note: string;
  status: OfferStatus;
  createdAt: string;
  decidedAt: string | null;
}
export interface PreownedMessage {
  id: string;
  listingId: string;
  buyerId: string;
  senderName: string;
  mine: boolean;
  body: string;
  createdAt: string;
}
export type MarketCard = { type: 'item'; item: StoreItem } | { type: 'kit'; kit: StoreKit } | { type: 'listing'; listing: PreownedListing };
export interface MarketResponse {
  itemsPage: Page;
  listingsPage: Page;
  featured: MarketCard[];
  kits: StoreKit[];
  items: StoreItem[];
  listings: PreownedListing[];
  /** Your own listings and offers, each a page at a time (prefixes `ml` and `mo`, 10, 25 or 50, ten by default). */
  mine: { listings: PreownedListing[]; offers: PreownedOffer[]; listingsPage: Page; offersPage: Page };
  admin: boolean;
  feature: { feePoints: number; days: number; points: number };
}
export interface ListingDetail {
  listing: PreownedListing;
  /** The seller sees every offer; a buyer sees their own. */
  offers: PreownedOffer[];
  myOffer: PreownedOffer | null;
  /** The buyer's own thread with the seller. */
  messages: PreownedMessage[];
  /** For the seller: one thread per buyer who wrote. */
  threads: { buyerId: string; buyerName: string; count: number; last: string }[];
}

export const TOOL_CATEGORIES = ['Capture', 'Editing', 'Audio', 'Design', 'Scheduling', 'Analytics', 'Monetization', 'Community', 'AI'] as const;

export const PROPOSAL_STAGES = ['submitted', 'review', 'diligence', 'approved', 'rejected', 'in_progress', 'released'] as const;
export type ProposalStage = (typeof PROPOSAL_STAGES)[number];

export interface Proposal {
  id: string;
  kind: 'tv' | 'fund';
  userId: string;
  userName: string;
  title: string;
  pitch: string;
  budgetAmount: number;
  currency: string;
  stage: ProposalStage;
  createdAt: string;
  updatedAt: string;
  log: { actorName: string; fromStage: string; toStage: string; note: string; createdAt: string }[];
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  body: string;
  status: 'open' | 'answered' | 'closed';
  reply: string;
  repliedByName: string;
  createdAt: string;
  updatedAt: string;
  /** What a report carries for the team alone (a reported Bond chat's lines, deleted ones too): only in the support queue, never to its writer. */
  teamNote?: string;
}

/** A count in words for Help's answers ("four devices", "Nine card games"), read from the code so an answer never drifts (2026-11-29). */
const HELP_NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const helpCount = (n: number): string => HELP_NUMBER_WORDS[n] ?? String(n);
const HelpCount = (n: number): string => {
  const w = helpCount(n);
  return w.charAt(0).toUpperCase() + w.slice(1);
};

/**
 * Help's own questions: on Help in the app, on the public /help (2026-11-29) and in its FAQPage JSON-LD, so every count the code knows is
 * read from it (the devices, the starting blocks, the waits, the games), never typed. A count from a file the barrel cannot import (the
 * journal prompts, Human design) is held to the code by helpCounts.test.ts.
 */
export const HELP_FAQ = [
  { q: 'How do I use a discount code?', a: 'Where you pay, tap Have a discount code, type it in and tap Apply. You’ll see what it saves, and your new total, before you buy. A code can run out or end on a set day, and some work only once for each person. If one doesn’t work, the message tells you why. We pay for the discount, so the seller still gets their full price. And if you get a refund, you get back what you paid, but not the code.' },
  { q: 'What does Plan my week do?', a: 'Tap Plan my week on Daily when tasks are piling up with no day. It suggests a day for each one, most important first, and never fills a day past the hours you set. You’ll see how strong the plan is, out of a hundred, with a few notes on what to look at. Nothing changes until you tap Keep. It runs on rules, not AI, so it costs no credits.' },
  { q: 'What are time blocks and day templates?', a: `A time block is a named part of your day with its own colour and tag, like Deep work or Sleep. A day template lays blocks on the clock, like a Deep work day or a Family day, and Daily calls it your kind of day. Open Time blocks from Daily, or the gear in Plan my week, to change names, times and colours, or to make your own. You start with ${STARTING_BLOCKS.length} blocks and ${STARTING_TEMPLATES.length} templates, Edit day and Shoot day among them.` },
  { q: 'How do I give one day a different template?', a: 'Open Time blocks and tap that day in the week. Pick a template under Kind of day, or pick Follow your week to undo it. Only that date changes. To make every Monday a Deep work day instead, set it under Your usual week. Daily has the same Kind of day picker for the day you’re on.' },
  { q: 'How do tasks get into a time block?', a: 'Pick a block in the task’s form and it sits there. With no block picked, a task with a time lands in the block that time falls in. A task with neither shows as Suggested in a block that fits, with a Keep here button. Plan my week suggests a block too, and nothing moves until you keep it. Sort Daily By time block or By area to see the coloured boxes. P0 still comes first in each.' },
  { q: 'How do I see my tasks in Google, Apple or Outlook Calendar?', a: 'Under Profile, switch on Calendar. You’ll get a private address to subscribe to in your calendar app. Each open task with a day shows up there, with its time if it has one. Your notes, journal and mood never go there. If the address ever gets out, make a fresh one and the old one stops working. Nothing you do in your calendar changes a task.' },
  { q: 'Can I change how dates and times read?', a: 'Yes. On the Profile tab, open Your details under Settings and find Dates and times. Pick your time zone, how dates look and a 12 or 24 hour clock. Every screen follows it, and your reminders arrive by your zone. Printed paper, like an invoice, keeps its own format.' },
  { q: 'Can the app block other apps or websites while I focus?', a: 'No. A web app can’t block other apps, and we won’t pretend it can. What it can do is time your focus, play a background sound like rain, and show how focused each session felt. For the blocking, switch on your phone’s own focus mode, or run a blocker app beside it.' },
  { q: 'What is Agency, and who is it for?', a: 'It’s for anyone who makes videos or posts for clients, from a one-person studio to a team. Add a client, then move each piece from idea to published. Log your hours, send invoices with GST worked out, and share a page where the client approves what’s waiting. If it’s hidden, show it on the Apps page.' },
  { q: 'How do I share a dashboard with a client?', a: 'Open the client, go to Link and switch on Client link. Copy it and send it the way you usually talk, WhatsApp or email. Under it, pick what they see, like what’s waiting or the month so far, and what they can do, like approve or write notes. Open preview shows you exactly their view. A fresh link closes the old one, and the password you set keeps it theirs.' },
  { q: 'What can a client never see?', a: 'Your private notes, your fee for each piece, your hours line by line, your other clients and what a brand wrote in Army. No switch shows them. Your retainer amount stays hidden too, except inside a retainer offer you send. Hours, invoices, agreements and channels start off, and they show only once you switch them on.' },
  { q: 'Can a client read and download an invoice or an agreement?', a: 'Yes. Each one has its own link they open without signing in, behind the client’s password if you set one. They can save a PDF with Download PDF, which uses their browser’s print and save, and comment to ask for a change. On an invoice you can switch off the download, comments, bank details, tax numbers, due date and notes. On an agreement, you can switch off comments.' },
  { q: 'Can I change an invoice or an agreement after I sent it?', a: 'Yes. Change it, and the client sees the new version at the same link, marked Revised with the date. A paid invoice has to be marked sent again first, so your money records stay true. A signed agreement is a record, so it never changes. Tap Revise to make a new draft from it instead.' },
  { q: 'How do I copy an invoice for next month?', a: 'Open it and tap Duplicate. The copy takes the next number in the same series, today’s date and the same gap to the due date. A month written in the lines, like 2026-09, moves on with it, so last month’s line reads this month’s. Check the amounts, then send it.' },
  { q: 'Who sees business metrics in Reviews?', a: 'Just you, and only after you switch them on in Reviews. They sit under the numbers there. Type a number for each period, or let Agency fill it in. All tables lists them too while the switch is on. No coach or admin ever sees them. AI chat reads them only if you open their table to it, on a model that keeps nothing.' },
  { q: 'What are the daily three?', a: 'They’re the check-in, the small act and one task, all on Daily. Each one you tick pays xp, and the check-in pays points too. It takes a few minutes a day. Everything else is there for the days you want more.' },
  { q: 'What are the seven pillars?', a: 'One pillar for each of the seven relationships that make a life: servitude, friends, family, love, yourself, teachers and faith. Each pillar is a pyramid, with the foundation at the top. Under it come a guiding principle, a value goal, a goal outcome and a project. Tasks sit at the point at the bottom. Tick one, and its xp runs up through every layer above it.' },
  { q: 'What is a small act?', a: `One quick thing for your weakest pillar, picked for you each day, like sending a parent a voice note. It takes about two minutes. You’ll find it on Daily, and ticking it pays ${helpCount(XP.spark)} xp. It’s small on purpose, so even a packed day has room for it.` },
  { q: 'What if I miss a day?', a: 'It happens. Your streaks start again, and nothing else is lost. A missed day never takes xp away. Open tasks wait on Daily until you tick them, and one past its due date says Overdue. If you signed a plan in the strategy session, a short week costs only what you picked when you signed it. Then pick up where you left off.' },
  { q: 'Why can I not tick a task yet?', a: `Usually one of two things. A new or renamed task needs ${helpCount(WAIT.taskMinAgeMinutes)} minutes after you write it before it can be ticked. And it can’t be ticked before its do date. Only ${helpCount(WAIT.dailyRewardedTasks)} ticks a day pay xp. The rest still count as done, so finish your list anyway.` },
  { q: 'What is the difference between a do date and a due date?', a: 'The do date is the day you plan to do it. The task shows on Daily from that day, and you can’t tick it before then. The due date is the deadline, so a talk due on Friday might have a Wednesday do date. After it the task says Overdue, but you can still tick it. The do date can’t come after the due date.' },
  { q: 'What do P0, P1, P2 and P3 mean?', a: 'They’re priority tags. P0 (red) means do it now, P1 (orange) is important, P2 (purple) is normal and P3 (grey) is whenever. Pick one on a task, then sort Daily by priority. A tag never changes what a tick pays, so there’s no point marking everything P0.' },
  { q: 'What is Emerging?', a: 'Patterns the app spots in what you already log, like a task you keep ticking, or sleep and mood shifting on the same days. It says what went together, never what caused what. Only you see it, unless you switch Patterns on for a life coach. Nothing is stored, and your journal is counted by day, never read. You’ll find it on Home, or on the Emerging page.' },
  { q: 'How do I make a task repeat?', a: 'Tap the pencil on a task and pick Repeat. It can run daily, on weekdays, on days you choose each week, monthly or yearly, with an end day if you like. It needs a do date or a due date to count from. Tick it, and the next one appears. A repeating task wears a Habit tag, unless you switch Count it as a habit off.' },
  { q: 'Where did my task with no date go?', a: 'It’s under Not scheduled yet, below Tasks on Daily. It waits there until you give it a do date or a due date, then moves up into Tasks on that day. Nothing fills the date in for you. Tap Today or Tomorrow on its row, or pick a date.' },
  { q: 'What is Close the unfinished?', a: 'Mark a task Unfinished, Unresolved or Undecided under Bottleneck in its plan. While one of those is open, Home shows Close the unfinished. It opens Daily with just those tasks, one box for each kind. End each one there. Do it, give it a time and date, or let it go. Anything you let go waits under Let go, so you can bring it back.' },
  { q: 'What are subtasks, and what does Remember do?', a: 'Subtasks are a small checklist inside a task. They pay no xp and never hold the tick back. Remember is a tag for the things that slip your mind, like a bill or a birthday. Give it a day, and a note lands in your inbox that day, at its time or at 9:00. With no day, it waits in To remember on Daily. You’ll also see From pillar on tasks the strategy session made for you.' },
  { q: 'How do I focus on one task?', a: 'Tap the pencil on a task, add how many minutes it takes, then tap Start focus. Mindfulness opens with that task picked and the timer set to those minutes. Afterwards, the Focus dashboard there shows your time in minutes or hours, whichever you like.' },
  { q: 'What’s the difference between points and xp?', a: 'Xp is your progress. It levels you and your pillars up, and you never spend it. Points are what you spend. You earn them for showing up, like a check-in, and trade them for rewards, things people sell and event tickets. Spending points never touches your xp or your level.' },
  { q: 'How do I sell something?', a: 'Open Shop from Apps, or show it there if it’s hidden. Make a product, like a course, a download or a bookable session, and publish it. Each product gets its own link and sits on your public page, so share whichever fits. Points move the moment someone buys, and our fee comes off each sale.' },
  { q: 'How do I get work?', a: 'Work lists gigs, roles and campaigns from brands and the team. A listing can say what it pays and when to apply by. Apply once with a short note, and your public portfolio pieces go with it. Then follow it in Work as it moves to reviewing, shortlisted, then selected or rejected.' },
  { q: 'Is the Companion a therapist?', a: 'No. It reflects what you say and asks you a question back. If what you write sounds like a crisis, it points you to a person first. If you’re in danger, call your local emergency number or go to the nearest hospital. In India, Tele-MANAS is free on 14416.' },
  { q: 'Where do the journal prompts come from?', a: `Tap Prompt me in Journal. There are prompts in sixteen categories, from shadow work and 3-6-9 writing to money, body and a weekly reset. Each one says why it helps and what you can fairly expect. ${JOURNAL_PROMPT_CREDIT} They’re for reflection, not therapy or medical advice, and a hopeful prompt is a plan, not a promise. Which ones you’ve seen stays on your device, never sent to us or the assistant.` },
  { q: 'Who can see my journal?', a: 'Nobody but you, until you switch something on. Whatever you switch, brands, staff, the leaderboard and Club selection never get your journal, gratitude or wellbeing scores. To let a life coach read your journal or gratitude, turn on Show to my coach for that table. The assistant and the Companion need Show to AI chat, on a model that keeps nothing, and even then they look only when you ask.' },
  { q: 'What are Games?', a: `${HelpCount(CARD_GAMES.length)} card games. Tap Unlock on one in Rewards, pay once in points, and it’s yours for good. Shuffle, draw, flip and drag the cards around a table, then pass the phone round or put it in the middle. They live on your screen, so no box comes in the post. Games switches on when you get your first one.` },
  { q: 'What is focus mode?', a: 'On a game table, or on the focus timer in Mindfulness, tap the icon with four corner brackets. The menu, the assistant and everything else step aside, so the table or the timer fills the screen. Press Escape, or tap the icon again, to come back.' },
  { q: 'What is Discover?', a: 'A quiz about how you think, feel and act, with puzzles and real situations. You’ll see your top strengths across the seven relationships, and a read on five personality traits and on your reasoning. Add the emotional intelligence part if you want that too. It’s a self-check, not an IQ test or a diagnosis.' },
  { q: 'What are the type, love languages and mind self-checks in Discover?', a: 'Three short self-checks, under More ways to know yourself. 16 personality types, in the style of Myers-Briggs (MBTI), gives you four letters and what each side means for you. Love languages shows how you like to be shown love and how you show it, which can differ. How your mind works shows how often attention, energy and impulse, and patterns and senses, show up for you. It is not a test for ADHD or autism. Only a trained professional can say what’s going on.' },
  { q: 'What is Human design in Discover, and how exact is it?', a: 'A system for self-reflection, not science. Enter your birth date, birth time and your birthplace’s time zone. The app works out where thirteen bodies stood when you were born, and when the Sun stood 88 degrees earlier. Then it reads your type, strategy, authority, profile and channels in three layers (body, mind and purpose). You see both zodiacs, tropical and sidereal (Fagan-Bradley). Positions are good to a few arc minutes, a little less for the outer planets, and a line right on an edge is marked.' },
  { q: 'Can I turn the timer sounds off?', a: 'Yes. In Mindfulness, the first switch under Sounds and alarms turns off every beat, chime, background sound and buzz at once. Your other choices stay saved. With it on, you pick the break beats, one soft beat for a short break and three for a long one. You also pick a background sound like rain, its volume, and whether your phone buzzes. It’s all saved on your account, so your phone and laptop sound the same.' },
  { q: 'Are there keyboard shortcuts for the focus timer?', a: 'Yes, on a laptop, in Mindfulness. Space starts or pauses the clock, S stops it, and K skips to the next part of a Pomodoro. Press the question mark to see them all. They stay quiet while you’re typing in a box.' },
  { q: 'Can I change or delete a focus session, or add one I forgot?', a: 'Yes. Today’s sessions sit under the timer. Tap one to change its length or its task, or to delete it, and any mindful minutes it counted change with it. If you forgot one, tap Add a session I forgot, for today or yesterday. And Continue on a row starts the same task and length again.' },
  { q: 'What happens if I stop a timer early?', a: 'Once a whole minute has passed, you choose. Keep the minutes so far, or throw them away. Stop before a full minute and nothing is kept. A skipped round counts for nothing either, so only the focus you finish, or choose to keep, adds up.' },
  { q: 'Can I set a daily focus goal or a reminder?', a: 'Yes, and both start off. Switch them on in Timer settings. A goal shows today’s minutes against it, like 50 of 90, and the dashboard counts the days you met it. There’s no streak and nothing to lose. A reminder sends one inbox note on the days you pick, at your time, and skips any day you’ve already focused.' },
  { q: 'Can I choose which app groups start open, and the order of apps?', a: 'Yes. Under Profile, Features, each group has a switch for whether it starts open on Apps, in the menu, in the sidebar and under Features itself. Until you pick, Contribution and Essentials start open. Tap Arrange apps to drag a group’s apps into your own order, or use the arrows, and they stay in their own group. Your choices sit on your account, so every device opens the same way. Reset order in a group’s More menu puts it back.' },
  { q: 'How many devices can I use at once?', a: `${HelpCount(MAX_DEVICES)}. Your account can be signed in on ${helpCount(MAX_DEVICES)} devices at the same time, like a phone, a laptop and a tablet. Sign in on one more and the one signed in longest signs out to make room, and it tells you why. Your progress lives on your account, so signing in again brings it all back. Changing your password, or Sign out everywhere on the Profile tab, signs out every other device. With an email on your account, a device you haven’t used for ${SESSION_IDLE_DAYS} days signs out too.` },
  { q: 'What does numerology in Discover work out?', a: 'It sits beside Human design’s body, mind and purpose layers. Your birth date gives your life path, birthday number and attitude. Add the full name on your birth record for your expression, soul urge, personality, maturity and the numbers your name is missing. It shows your personal year, month and day, and keeps 11, 22 and 33 whole. It also points out the turning point 10 and the karmic numbers 13, 14, 16 and 19. Then it sets your numbers beside your Discover answers. Numerology is for reflection, not science.' },
  { q: 'How much will a reward pay me?', a: 'Open the reward and use What could I earn. Type the views your post might get, and it shows the points. Nothing pays under the minimum views, and a post stops earning at the most one post can pay. A reviewer confirms the views first, and the pool needs points left. Once it runs dry, it pays nobody more.' },
  { q: 'Can I answer buyers’ questions on my product page?', a: `Yes. In the product editor, add up to ${helpCount(MAX_FAQ)} questions with your answers, like who it’s for or how long it takes. They show as a fold-out list at the foot of your product page. A buyer gets the answer before they have to ask you.` },
  { q: 'What is the line of the day on Home?', a: 'One line at the very top of Home. A philosopher one day, a line written for this app the next. Every line shows once before any comes back, which takes about a year. Nothing about you is saved, and everyone sees the same line on the same day. Tap Another line whenever you want a new tip or quote.' },
  { q: 'Who sees my Discover results?', a: 'They stay with you. Brands, staff, the leaderboard and life coaches never get them, not even as a table. You decide whether they shape the next steps on Home, and whether the assistant may read a short summary. AI chat reads their tables only with that on and Show to AI chat on, and only on a model that keeps nothing. You can delete a result whenever you like.' },
  { q: 'Why are my apps in this order?', a: 'Each group keeps one order, so an app stays where you last saw it. The ones you haven’t hidden come first. To set your own, tap Arrange apps under Profile, Features and drag them where you like. Your order wins over ours, and it follows you to every device.' },
  { q: 'Where is the water button?', a: 'On a phone or a tablet, Water is a section inside Home, Daily and Journal. On a laptop it’s a small bubble at the left of Daily and Journal. Home still shows it as a section. A game table has a Water button of its own, so you can log a glass mid-game.' },
  { q: 'Why did water reminders stop?', a: 'We stopped sending water notes to your inbox. Your goal, your glasses and your week all stay. If you’d still like a nudge, add your own reminder under Reminders in the water card, at whatever time and on whichever days suit you.' },
] as const;
