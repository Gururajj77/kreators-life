import type { Page, RelationshipKey } from './core.ts';
import { WAIT } from './pillars.ts';
import type { Evolution, NodeKind } from './pillars.ts';
import type { Redemption } from './rewards.ts';
import type { Organization } from './work.ts';
import { addDays } from './dates.ts';
import type { DatePrefs } from './dates.ts';
import type { DailyView, OpenKind, PlaceDayItem, PlaceSkipReason, Priority, Repeat, TaskTab } from './tasks.ts';
import type { LifeAreaKey } from './life.ts';
import type { DayPlan } from './timeBlocks.ts';
import type { IconName, Permission, Role } from './roles.ts';
import type { AppPrefs, ModuleAccess, ModuleGroup, ModuleSetting } from './modules.ts';
import type { LinkBlock, PublicSettings, Socials } from './profile.ts';
import type { Intake } from './setup.ts';
import type { PlanKey } from './assistant.ts';
import type { BandBrief } from './band.ts';

// ---------------------------------------------------------------------------
// API shapes
// ---------------------------------------------------------------------------

/** What fills most of someone's days. Stored as the profile's focus. */
export const FOCUS_OPTIONS = ['Work', 'Study', 'Family', 'Business', 'Creating', 'Other'] as const;

export interface User {
  id: string;
  displayName: string;
  focus: string;
  xp: number;
  /** Redeemable points, separate from xp. Earned by showing up. */
  points: number;
  isPro: boolean;
  leaderboardOptIn: boolean;
  role: Role;
  email: string | null;
  /** Asked at sign-up. Digits with a leading plus. */
  phone: string;
  /** Asked at sign-up, YYYY-MM-DD. Never shown to anyone else. */
  birthDate: string;
  handle: string | null;
  bio: string;
  reminderTime: string | null;
  /** The code others type in Bond to send this person a friend request. */
  friendCode: string | null;
  referralCode: string | null;
  /** Per-person module toggles. Missing keys use the module default. */
  modules: Record<string, boolean>;
  permissions: Permission[];
  skills: string[];
  categories: string[];
  goals: string[];
  experienceLevel: string;
  availability: string;
  location: string;
  openToIntros: boolean;
  /** What they make and care about, for matching. */
  interests: string[];
  /** Who they are, from the setup chat: known tag keys and labels in their own words. Never on the public page. */
  identities: string[];
  /** What the setup chat heard: goals and what gets in the way. */
  intake: Intake;
  city: string;
  area: string;
  /** True when the person shared their position for nearby matching. The coordinates never leave the server. */
  hasLocation: boolean;
  /** IANA zone the person's times show in, their reminders arrive by and their availability is written in. */
  timezone: string;
  /** How their dates and times read on screen (migration 0109, `parseDatePrefs`): "7 Nov 26, 4:17am" unless they changed it under Profile. */
  datePrefs: DatePrefs;
  /** The currency their own money is kept in (Finance, a new product): one of `CURRENCIES`, rupees unless they changed it. */
  currency: string;
  /** How their app groups start (open or closed) and the order of the apps inside each group (migration 0074, `parseAppPrefs`). */
  appPrefs: AppPrefs;
  /** The sections of Daily the person hid with View (migration 0134, `parseDailyView`); none unless they hid some. GET /me always sends it
   * (`toUser`); optional only so an answer from before it still reads, as `user.dailyView ?? DAILY_VIEW_DEFAULT`. */
  dailyView?: DailyView;
  /** The tables AI chat may read (All tables, `users.ai_tables_json`, `parseAiTables` in dataTables.ts); optional so an older answer still reads. */
  aiTables?: string[];
  /** Let AI chat read my life plan (2026-11-30, `users.ai_life_plan`): the person's own yes, off by default; optional so an older answer still reads. */
  aiLifePlan?: boolean;
  /** The settings inside an app that are on for them and that a table needs (`TableSwitch` in dataTables.ts: 'businessMetrics'), so the screen's
   * lists of tables follow them as the server does; optional so an older answer still reads. */
  tableSwitches?: string[];
  /**
   * The band finder (2026-12-01, round 12): whether it is open to the person, their open band stage and where they stand on the pilot
   * (`bandBrief` in apps/api/src/band.ts). Never sent to a call AI chat makes; optional so an older answer still reads.
   */
  band?: BandBrief;
  avatarUrl: string;
  socials: Socials;
  publicSettings: PublicSettings;
  /** The blocks on the public page, in order. */
  links: LinkBlock[];
  streak: number;
  bestStreak: number;
  lastCheckin: string | null;
  onboardedAt: string | null;
  /** The Party event this account joined from the public event page before setup was done (migration 0121), else null. */
  attendeeEvent: string | null;
  createdAt: string;
}

export interface RelationshipState {
  key: RelationshipKey;
  /** 0–100 from the vibe check. */
  score: number;
  xp: number;
  level: number;
  pillars: number;
  /** Character evolution stage, 1 to 4. */
  stage: number;
  /** Days since this floor's first pillar. Null when nothing is built. */
  floorAgeDays: number | null;
  /** True once the vibe check for this floor has been answered. */
  answered: boolean;
}

// ---------------------------------------------------------------------------
// Internal observability: who is here and which apps they use. Team only; journal and wellbeing never appear.
// ---------------------------------------------------------------------------

export interface ObservedUser {
  id: string;
  name: string;
  handle: string | null;
  role: Role;
  createdAt: string;
  onboarded: boolean;
  /** Keys of the apps this person has on. */
  apps: string[];
}

export interface AppUsage {
  key: string;
  name: string;
  icon: IconName;
  group: ModuleGroup;
  /** How many people have it on. */
  on: number;
}

/** Numbers for the newer apps. Counts only: never a person, never what they wrote or answered. */
export interface ObservedAdditions {
  /** How many people unlocked each game. */
  /** Per game: its key and name and how many unlocked it. No emoji: the screen draws its own icon (2026-11-03). */
  games: { key: string; name: string; unlocked: number }[];
  discover: { results: number; people: number; withEq: number; assistantOn: number; stepsOff: number; addons: { type: number; love: number; mind: number; design: number }; mindOn: number };
  /** Agency: counts only, never a client, a name or an amount. */
  agency: { people: number; clients: number; deliverables: number; published: number; invoices: number; agreementsSigned: number; clientLinksOn: number; metricsOn: number; teamMembers: number; teamLinksOn: number };
  /** Life coaches (2026-11-09): links by state, invite links switched on, and the links the team made. Counts only, never who. */
  coaching: { pending: number; active: number; ended: number; declined: number; invitesOn: number; byTeam: number };
  /** School: programs by state, lesson resources by kind, cohort discussion lines in the last thirty days. Never a word of them. */
  school: { programs: { draft: number; private: number; public: number; archived: number }; resources: { video: number; book: number; file: number; link: number }; talkLines30: number };
  /** Daily and the ways in: open bottleneck tasks by kind, people with their own time blocks, people who came through an event and are not set up yet, friend codes made new in the last 24 hours. */
  daily: { bottlenecks: { unfinished: number; unresolved: number; undecided: number }; ownTimeBlocks: number; eventArrivals: number; qrRenewed24h: number };
  /** What the team did for people in the last thirty days, from the audit log: connections made (a coach and a student, and each kind Connect people makes), in all and by kind (`CONNECT_KINDS`). */
  team: { connections30: number; byKind: Record<string, number> };
  /** What super admins gave by hand in the last thirty days. */
  grants: { xp: number; badges: number; points: number; honors: number };
  /** The app's own log, last 24 hours. */
  logs: { errors: number; warnings: number; changes: number };
  /** Joining by invite (2026-11-10): whether Invite only is on, codes by state, joins through a code in the last seven days, joins that finished setup, and the waitlist by status. Counts only. */
  invites: { inviteOnly: boolean; codes: { made: number; used: number; open: number; revoked: number; expired: number }; joinedThisWeek: number; setUp: number; waitlist: { waiting: number; invited: number; joined: number; declined: number } };
}

export interface LogEntry {
  id: number;
  at: string;
  level: 'info' | 'warn' | 'error';
  area: string;
  method: string;
  path: string;
  status: number;
  ms: number;
  actorId: string | null;
  actorName: string | null;
  message: string;
}
export interface LogsResponse {
  logs: LogEntry[];
  page: Page;
  /** Counts for the last 24 hours, whatever the filter. */
  last24h: { info: number; warn: number; error: number };
  /** The areas seen in the last week, to filter by. */
  areas: string[];
  /** The people with lines in the last week, busiest first, to filter by. */
  actors: { id: string; name: string; count: number }[];
}

export interface ObservabilityResponse {
  totals: { users: number; onboarded: number; staff: number; admins: number; newThisWeek: number };
  additions: ObservedAdditions;
  roles: Record<Role, number>;
  apps: AppUsage[];
  users: ObservedUser[];
  /** How many people match the search, before paging. */
  total: number;
  page: Page;
}

export interface MeResponse {
  user: User;
  relationships: RelationshipState[];
  /** Earned badges, computed from stats. */
  badges: string[];
  /** Awarded honors: given by an admin or unlocked with time. */
  honors: string[];
  identity: Evolution;
  /** Global module settings set by an admin. */
  moduleSettings: Record<string, ModuleSetting>;
  /** Resolved server-side: flag, rollout, overrides, role, then the person's toggle. */
  access: Record<string, ModuleAccess>;
  unread: number;
  organizations: Organization[];
  stats: { tasksDone: number; sparksDone: number; projectsCleared: number };
}

export interface Node {
  id: string;
  kind: NodeKind;
  parentId: string | null;
  relationship: RelationshipKey;
  title: string;
  note: string;
  status: 'active' | 'done' | 'archived';
  xp: number;
  /** The deadline: finish by this day. */
  dueDate: string | null;
  /** Tasks only: the day to do it. A task with a do date opens on it, and cannot be ticked before. */
  doDate: string | null;
  /** Tasks only: how often it comes back. Ticking it makes the next one. */
  repeat: Repeat | null;
  /** Tasks only: 0 to 3 for P0 to P3, or null for none. Sorts and tags a task; it never changes what a tick pays. */
  priority: Priority | null;
  /** Tasks only: the strategy session or the vibe check made it from a pillar, rather than the person adding it. */
  fromPillar?: boolean;
  /** Tasks only: the small checklist inside it. Counted, never paid. */
  subtaskTotal?: number;
  subtaskDone?: number;
  /** Tasks only: the Remember tag. With a day it also sends an inbox note on that day, at its time (09:00 when it has none). */
  remind: boolean;
  /** Tasks only: brought to the review for its period. The review lists it, and a tap puts it into an answer. */
  forReview: boolean;
  /** Tasks only: counted as a habit (the Habit tag). Null keeps the old rule, a repeating task is one; see `taskIsHabit`. */
  habit?: boolean | null;
  /** Tasks only, optional: the one area of life it serves (physical, financial, mental, emotional, spiritual), or null for none. A tag and a filter; it never changes what a tick pays. */
  lifeArea: LifeAreaKey | null;
  /** Tasks only, optional: the time block the person picked for it (one of their own), or null: it then falls in the block its time sits in (`blockOfTask`). */
  timeBlockId?: string | null;
  /** Tasks only, optional: the kind of open business it carries (Unfinished, Unresolved, Undecided), or null. A tag and Daily's Unfinished business view; it never changes what a tick pays. */
  openKind?: OpenKind | null;
  /**
   * Tasks only (2026-11-12, migration 0137): the last day it stays hidden ('YYYY-MM-DD', `HIDDEN_ALWAYS` for Until I unhide it), or null
   * when shown. Read through `taskHideOf(hiddenUntil, day)` against the person's day; a day already gone means it is shown again.
   */
  hiddenUntil?: string | null;
  /** Tasks only, optional: a time of day (HH:MM) and how long it should take, to plan the day. */
  dueTime: string | null;
  estimateMin: number | null;
  completedAt: string | null;
  /** Tasks only: when it can first be ticked. Writing it or renaming it starts the wait. */
  readyAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  /** A task a life coach added: the student still ticks it, and it pays the same. */
  fromCoach?: boolean;
  /** Tasks only (2026-11-12): made by "Add to my tasks" from a content day's steps (`nodes.origin` `breakdown:<template>:<block>`,
   * `breakdownOfOrigin` in `@kreators/shared/contentDays`); absent or null for any other task. */
  breakdown?: { templateSeed: string; blockSeed: string } | null;
}

export interface RippleEvent {
  id: string;
  kind: NodeKind;
  title: string;
  amount: number;
}

export interface CompleteResponse {
  /** The next task a repeating one made when it was ticked. */
  next?: Node | null;
  node: Node;
  ripple: RippleEvent[];
  projectCleared: Node | null;
  totalXp: number;
  newBadges: string[];
  /** True when the daily rewarded-task limit was already reached, so this one earned nothing. */
  capped: boolean;
}

export interface TodayResponse {
  date: string;
  /**
   * The band the person works on (2026-12-01, round 12, workflow C), so By context on the device puts it and Yourself first as the server's
   * order does (`TaskContext.band`). Absent or null with no band.
   */
  band?: RelationshipKey | null;
  checkedIn: boolean;
  streak: number;
  /** The main list: tasks whose do date (or due date, when there is no do date) has come, late ones included. */
  tasks: Node[];
  /** Tasks with no do date and no deadline within reach, waiting until one is picked. Not part of the main list. */
  backlog: Node[];
  backlogTotal: number;
  /** Every open task whose day has come, under the same cuts as `tasks` (which holds only the first six, or DAILY_GROUPED_MAX grouped). */
  tasksTotal?: number;
  /** How many of those are late: their do date (else due date) is before the person's day. */
  tasksLate?: number;
  /** Tasks ticked on the person's day (in their zone), newest first, so a tick stays in sight and can be undone: the first page of `DONE_PAGE_SIZE` (the rest through GET /today/done). */
  done: Node[];
  /** How many were ticked on the day in all, so the count stays true while the list is paged. */
  doneTotal?: number;
  /** The open-business cut (`?open=`, Daily's Unfinished business view): any of the three kinds or one; absent or null for every task. */
  open?: OpenKind | 'any' | null;
  /** How many tasks were let go (archived), so the Unfinished business view offers its Let go list only when there is one. */
  letGoTotal?: number;
  /** Tasks ticked in the last day, so Today can say the routine is done. */
  doneRecently: number;
  spark: { relationship: RelationshipKey; text: string; done: boolean };
  /** Minutes planned for today across timed tasks, minutes already done, and how many tasks carry a time. */
  timePlan: { plannedMin: number; doneMin: number; timed: number };
  /** Things to stay away from, each with its streak. Extra to the three boxes. */
  notToDo: NotToDo[];
  /** Party events, runs and circle tables the person signed up for that start on their day, in time order. Title, time and a link only. */
  events: TodayEvent[];
  /** Agency work waiting on the person today. Present only while Agency is on for them; owner only, titles and client names, never a fee. */
  agency?: TodayAgency;
  /** The area of life the lists were cut to (`?area=`, a `LIFE_AREAS` key or 'none'), so `tasks`, `backlog` and `backlogTotal` are all for it; absent or null for every area. */
  area?: LifeAreaKey | 'none' | null;
  /** The tags the lists were cut to (`?tags=`, `taskTagsKey`: a pillar, a priority, Remember and the rest, combined), '' for none (2026-11-13). */
  tags?: string;
  /** True when any open or ticked task of the person's carries an area, whatever `area` was asked; Daily shows its Area filter then. */
  areasUsed?: boolean;
  /** The day's plan: its day template (the kind of day), where it came from, its slots in clock order and every block (docs/time-blocks.md). */
  day: DayPlan;
  /** With `?group=1` (up to DAILY_GROUPED_MAX tasks): true when more open tasks are waiting than were sent. */
  tasksMore?: boolean;
  /** The time block the lists were cut to (`?block=`, a block id or 'none'); absent or null for every block. */
  block?: string | null;
  /**
   * "Your day": open tasks that open on the day with no block and no time, whatever the six shown or the Area cut: up to 50, in the order
   * Place my day takes them (`autoPlaceOrder`: P0, P1, none, P2, P3, then the due date, from a pillar, the longest, the id), so the 50 sent are
   * the ones that matter most to it.
   */
  looseTasks?: Node[];
  /** How many such tasks there are in all. */
  looseTotal?: number;
  /**
   * Every timed open task of the day, whatever the six shown or the Area cut (2026-11-12): its time and minutes (its estimate, else 30;
   * tasks at the same time and block summed), from the read that counts each slot's room. Place my day and Move it never land on one, and
   * every cut of the day gives the same plan.
   */
  timedSpans?: { dueTime: string; min: number }[];
  /**
   * Daily's task tabs (2026-11-12). With `?tab=today` the main list (`tasks`, `tasksTotal`, `looseTasks` aside) and GET /today/waiting are cut
   * to the open tasks whose day is the person's day; with no `tab` they keep the old cut, the day and before it, for the assistant and older
   * tabs. `?open=` (Bottlenecks) is never cut by a tab. Echoes the tab the lists were cut to, or null.
   */
  tab?: TaskTab | null;
  /**
   * Hidden tasks (2026-11-12): how many open tasks are hidden on the day, dated or not, whatever the Area or Bottlenecks cut. Every list
   * and count here leaves them out; Daily lists them under its Hidden tasks fold (GET /today/hidden).
   */
  hiddenTotal?: number;
  /** The three tabs' counts, under the same Area cut as the lists, from the one count read: open tasks whose day is the day, before it, after it. */
  todayTotal?: number;
  pastDueTotal?: number;
  upcomingTotal?: number;
  /** Content days (2026-11-12): the tasks "Add to my tasks" made for this day (any state but archived), so a list says "Added" with an Open
   * link instead of being offered again. */
  breakdowns?: { templateSeed: string; blockSeed: string; nodeId: string }[];
  /**
   * The life plan's focus pillars (2026-11-30, its step 6): the newest onboard map's confirmed focus. By context puts them right after the day's
   * lead pillar and its second inside each priority (`TaskContext.focus`), on the server's six and on Daily's own sort alike.
   */
  focus?: RelationshipKey[];
}

/**
 * GET /today/past-due (prefix `pd`) and GET /today/upcoming (prefix `uc`): one tab's open tasks, ten a page (10, 25 or 50,
 * `TASK_TAB_PAGE_SIZES`), with `date` (the person's day), `area` (the Area cut) and, for Past due, `sort` (`taskTabSort`: day, oldest
 * first, else priority or due date). Upcoming is by day, soonest first, then time and priority. Read through idx_nodes_user_open_day.
 */
export interface TodayTabResponse {
  tab: Exclude<TaskTab, 'today'>;
  tasks: Node[];
  page: Page;
  /** Every task in the tab under the same cut, so the count stays true while the list is paged. */
  total: number;
}

/** POST /nodes/place (2026-11-12, Place my day): the start `autoPlace` gave each task, written as its `dueTime` and nothing else. Limit `prefs`. */
export interface PlaceDayRequest {
  /** The person's day (the device's), a real calendar day. */
  date: string;
  items: PlaceDayItem[];
}
export interface PlaceDayResponse {
  /** How many tasks took their time. */
  saved: number;
  /** The ones left alone: each still had to be an open task of the person's with no time and no block, else `changed` (it has one now) or `gone`. */
  skipped: { id: string; reason: PlaceSkipReason }[];
}

/** POST /nodes/breakdown (2026-11-12, content days): one task in the block with the list's steps as its subtasks. Limit `create`. */
export interface BreakdownRequest {
  /** The day the list is shown on: the task's do date. */
  date: string;
  templateSeed: string;
  blockSeed: string;
  /** One of the person's own active projects, in the block's pillar. */
  projectId: string;
}
export interface BreakdownResponse {
  node: Node;
  /** True when the task was already there for this day and list, so nothing new was made. */
  existed?: boolean;
}

/** A page of tasks and how many in all: done tasks (GET /today/done for the day, prefix `d`; GET /nodes/done for a pillar, prefix `dn`) or the tasks let go (GET /today/let-go, prefix `lg`). */
export interface DoneTasksResponse {
  tasks: Node[];
  page: Page;
  total: number;
}
/** GET /today/hidden (2026-11-12): the tasks hidden on the person's day, Until tomorrow first, ten a page (prefix `hd`), with the true count. */
export type HiddenTasksResponse = DoneTasksResponse;

/**
 * Clear my pillars (2026-12-01, the founder: "there is no way to clear all entries in the pillars section"): POST /pillars/clear and, for one
 * pillar, POST /pillars/:key/clear (apps/api/src/clearPillars.ts). What went, counted by the server, for the status line: `pyramids` the
 * foundations removed (each holds one pyramid), `tasks` the tasks not ticked that went with them, `answers` the vibe check answers, `session`
 * whether the strategy session's checks, routine or contract went too. A second send answers all four at nothing.
 */
export interface ClearPillarsResponse {
  pyramids: number;
  tasks: number;
  answers: number;
  session: boolean;
}

/** GET /today/waiting: the open tasks past the ones GET /today shows, in the same order, a page at a time (prefix `w`). */
export interface TodayWaitingResponse {
  tasks: Node[];
  page: Page;
}

/** Something the person signed up for that starts today. */
export interface TodayEvent {
  kind: 'event' | 'run' | 'circle';
  title: string;
  /** UTC ISO start. */
  at: string;
  path: string;
}

/** The most rows of each agency list Daily shows; the counts say when there are more. */
export const TODAY_AGENCY_MAX = 8;

/** Agency on Daily: pieces due today or late, changes clients asked for, retainers a client chose, invoices due or past due. */
export interface TodayAgency {
  due: { id: string; title: string; clientId: string; client: string; due: string; late: boolean }[];
  dueTotal: number;
  /** Pieces a client sent back with a change ask in the last fortnight that are still in making. */
  changeAsks: number;
  changeClientId: string | null;
  retainerToConfirm: { id: string; clientId: string; client: string; months: number | null }[];
  invoicesDue: { id: string; number: string; clientId: string | null; client: string; due: string; late: boolean; cents: number; currency: string }[];
}

/** The not-to-do list on Daily: things to stay away from, each with its own streak. */
export const MAX_NOT_TO_DO = 7;
export const NOT_TO_DO_TITLE_MAX = 60;
export type NotToDoStatus = 'kept' | 'slipped';
export interface NotToDo {
  id: string;
  title: string;
  relationship: RelationshipKey | null;
  /** Days in a row kept. Today counts once it is ticked; until then the run ends at yesterday. */
  streak: number;
  bestStreak: number;
  today: NotToDoStatus | null;
  /** The last seven days ending today, oldest first. */
  week: (NotToDoStatus | null)[];
  createdAt: string;
}

/** A YYYY-MM-DD day moved by whole days: the same as `addDays` (the one day arithmetic, further down); kept as a name because the period and not-to-do rules read better with it. */
export function shiftDay(day: string, by: number): string {
  return addDays(day, by);
}

/**
 * The one streak rule for a not-to-do: count kept days back from today if today is kept,
 * or back from yesterday while today is still open. A slip today, or a day with nothing
 * recorded, ends the run.
 */
export function notToDoStreak(days: Record<string, NotToDoStatus | undefined>, today: string): number {
  if (days[today] === 'slipped') return 0;
  let day = days[today] === 'kept' ? today : shiftDay(today, -1);
  let n = 0;
  while (days[day] === 'kept') {
    n += 1;
    day = shiftDay(day, -1);
  }
  return n;
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export interface AdminUser {
  id: string;
  displayName: string;
  focus: string;
  xp: number;
  points: number;
  streak: number;
  isPro: boolean;
  createdAt: string;
  honors: string[];
  /** Badges a super admin gave by hand, on top of the ones the person earned. */
  grantedBadges: string[];
  role: Role;
  email: string | null;
  handle: string | null;
  permissions: Permission[];
  /** The assistant plan, or none, and when it ends. */
  plan: PlanKey;
  planUntil: string | null;
  /** Credits left: the plan's for this period, and extra ones that stay. */
  planCredits: number;
  extraCredits: number;
  /** Asked to be made a life coach, and still waiting for an answer. */
  coachAskedAt: string | null;
}

export interface AdminRedemption extends Redemption {
  userId: string;
  userName: string;
}

/** When a task can first be ticked. */
export function taskReadyAt(createdAt: string, readyAt: string | null): string {
  if (readyAt) return readyAt;
  return new Date(new Date(createdAt).getTime() + WAIT.taskMinAgeMinutes * 60_000).toISOString();
}
