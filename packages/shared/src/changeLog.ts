/**
 * The change log and the growth funnel in Dev Tools (2026-11-29, the founder: "maintain an implementation log in dev tools ... for each change,
 * document: date, page or component, issue identified, change implemented, reason, expected impact, priority, validation performed, validation
 * outcome, rollback considerations", in five groups, and "analytics and measurement that is reliable and privacy-conscious").
 *
 * The entries themselves never come to the browser in a chunk: they describe security weaknesses that were fixed, so they live in the Worker
 * (apps/api/src/changeLog/entries.json) and a super admin reads them a page at a time from GET /api/internal/changelog. This file holds only
 * the shape, the lists and the one check (`changeEntryProblem`), which scripts/changelog/add.mjs runs before it appends and
 * scripts/changelog/check.mjs runs from scan.sh. A leaf: it imports only a type, so it rides in its own chunk (`shared-changelog`) and Node loads it
 * with strip-types.
 */

import type { Page } from './core.ts';

/** The founder's five groups, in his order. */
export const CHANGE_STATUSES = ['done', 'failed', 'needs-approval', 'needs-external', 'recommended'] as const;
export type ChangeStatus = (typeof CHANGE_STATUSES)[number];

export const CHANGE_STATUS_META: Record<ChangeStatus, { name: string; line: string; tone: 'good' | 'bad' | 'warn' | 'info' | 'calm' }> = {
  done: { name: 'Completed', line: 'Built and checked', tone: 'good' },
  failed: { name: 'Tried, not kept', line: 'Tried, then taken back', tone: 'bad' },
  'needs-approval': { name: 'Needs approval', line: "Waits for the founder's yes", tone: 'warn' },
  'needs-external': { name: 'Outside tools', line: 'A service, a device or a key outside the code', tone: 'info' },
  recommended: { name: 'Not built yet', line: 'Worth doing, not started', tone: 'calm' },
};

/** P0 breaks things or security, P1 high impact, P2 medium, P3 small. */
export const CHANGE_PRIORITIES = ['P0', 'P1', 'P2', 'P3'] as const;
export type ChangePriority = (typeof CHANGE_PRIORITIES)[number];
export const CHANGE_PRIORITY_META: Record<ChangePriority, { name: string; line: string; tone: 'bad' | 'warn' | 'info' | 'neutral' }> = {
  P0: { name: 'P0', line: 'Breaks things or security', tone: 'bad' },
  P1: { name: 'P1', line: 'High impact', tone: 'warn' },
  P2: { name: 'P2', line: 'Medium', tone: 'info' },
  P3: { name: 'P3', line: 'Small', tone: 'neutral' },
};

export const CHANGE_OUTCOMES = ['passed', 'failed', 'not run'] as const;
export type ChangeOutcome = (typeof CHANGE_OUTCOMES)[number];

/** What kind of change it was: optional, so an entry written by hand may leave it out. Search reads it. */
export const CHANGE_KINDS = ['security', 'privacy', 'accessibility', 'bug', 'design', 'search', 'speed', 'offline', 'words', 'data', 'feature'] as const;
export type ChangeKind = (typeof CHANGE_KINDS)[number];
export const CHANGE_KIND_NAMES: Record<ChangeKind, string> = {
  security: 'Security',
  privacy: 'Privacy',
  accessibility: 'Accessibility',
  bug: 'Bug',
  design: 'Design and flow',
  search: 'Search engines',
  speed: 'Speed and limits',
  offline: 'Install and offline',
  words: 'Words',
  data: 'Data and measurement',
  feature: 'New feature',
};

/** One change, as the founder asked for it. Every text field is one or two short sentences in plain words. */
export interface ChangeEntry {
  /** Unique and lasting: a finding's id from the pass that made it ("sec-auth-12"), or the date, the agent and a number ("2026-11-29-changelog-1"). */
  id: string;
  /** The day it was made, YYYY-MM-DD. */
  date: string;
  /** Where in the app: "Daily and tasks", "Agency", "Platform and limits". */
  area: string;
  kind?: ChangeKind;
  /** The page or component: "Daily, Tasks", "Sign-in page", "API: task writes". */
  page: string;
  issue: string;
  change: string;
  reason: string;
  impact: string;
  priority: ChangePriority;
  /** What was run to check it. */
  validation: string;
  outcome: ChangeOutcome;
  rollback: string;
  status: ChangeStatus;
  /** Paths from the repo's root, a short list. */
  files: string[];
}

/** The areas the seed uses; a new entry may name another (the filter lists what the log holds). */
export const CHANGE_AREAS = [
  'Accounts and sign-in',
  'Privacy and data',
  'Public site',
  'Search and answer engines',
  'Daily and tasks',
  'Pillars and strategy session',
  'Reviews and Emerging',
  'Wellbeing and trackers',
  'Community and people',
  'Events',
  'School',
  'Work, Army and rewards',
  'Shop and Store',
  'Money and payments',
  'Agency',
  'Assistant and Companion',
  'Admin and Dev Tools',
  'App shell and navigation',
  'Platform and limits',
] as const;

export const CHANGE_TEXT_MAX = 400;
export const CHANGE_FILES_MAX = 12;
const KEYS: Record<string, true> = Object.assign(Object.create(null) as Record<string, true>, {
  id: true, date: true, area: true, kind: true, page: true, issue: true, change: true, reason: true, impact: true,
  priority: true, validation: true, outcome: true, rollback: true, status: true, files: true,
});
const TEXT_FIELDS = ['issue', 'change', 'reason', 'impact', 'validation', 'rollback'] as const;
const ID_RE = /^[a-z0-9][a-z0-9._-]{1,79}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** A real calendar day (2026-11-31 is refused). A month of 00 or 13 makes an Invalid Date, whose toISOString throws, so it is read first. */
const realDay = (v: string) => {
  if (!DAY_RE.test(v)) return false;
  const t = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === v;
};
/**
 * Words that must never sit in the log: an email address, or something that looks like a key or a token. SECRET_RE is read everywhere, the
 * id and the file paths too: a private key's header, a provider's key prefix, or 32 hex digits or more (the shape `randomHex(16)` makes, and a
 * salt's). KEYISH_RE, 40 characters of a key's alphabet, is read in the words only, since a migration's file name can be that long.
 */
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const SECRET_RE = /-----BEGIN|\b(?:sk|rk|pk|rzp)_(?:live|test)_|\b[0-9a-f]{32,}\b/i;
const KEYISH_RE = /[A-Za-z0-9_+=-]{40,}/;
const inList = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

/**
 * The one check of an entry's shape: null when it is fine, else the first problem in plain words. Unknown keys are refused, so a typo
 * never slips in as a new field.
 */
export function changeEntryProblem(e: unknown): string | null {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return 'an entry must be an object';
  const o = e as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!KEYS[k]) return `unknown field "${k}"`;
  if (typeof o.id !== 'string' || !ID_RE.test(o.id)) return 'id must be 2 to 80 lowercase letters, digits, dots, dashes or underscores';
  // Before any line that names the entry by its id, so a key typed as an id is never printed.
  if (SECRET_RE.test(o.id)) return 'the id holds something that looks like a key or a token';
  if (typeof o.date !== 'string' || !realDay(o.date)) return `${o.id}: date must be a real day, YYYY-MM-DD`;
  const short = (k: 'area' | 'page', min: number, max: number) => typeof o[k] === 'string' && (o[k] as string).trim().length >= min && (o[k] as string).length <= max;
  if (!short('area', 2, 60)) return `${o.id}: area must be 2 to 60 characters`;
  // A page may be one character: "/" is the public home.
  if (!short('page', 1, 80)) return `${o.id}: page must be 1 to 80 characters`;
  if (o.kind !== undefined && !inList(CHANGE_KINDS, o.kind)) return `${o.id}: kind must be one of ${CHANGE_KINDS.join(', ')}`;
  for (const k of TEXT_FIELDS) {
    const v = o[k];
    if (typeof v !== 'string' || v.trim().length < 2) return `${o.id}: ${k} is missing`;
    if (v.length > CHANGE_TEXT_MAX) return `${o.id}: ${k} is over ${CHANGE_TEXT_MAX} characters`;
  }
  if (!inList(CHANGE_PRIORITIES, o.priority)) return `${o.id}: priority must be one of ${CHANGE_PRIORITIES.join(', ')}`;
  if (!inList(CHANGE_OUTCOMES, o.outcome)) return `${o.id}: outcome must be one of ${CHANGE_OUTCOMES.join(', ')}`;
  if (!inList(CHANGE_STATUSES, o.status)) return `${o.id}: status must be one of ${CHANGE_STATUSES.join(', ')}`;
  // Done reads "Built and checked" and counts as Completed, so its check must have run (passed, or failed and said so).
  if (o.status === 'done' && o.outcome === 'not run') return `${o.id}: a done entry needs a check that ran: set its outcome to passed or failed once it has run`;
  if (!Array.isArray(o.files) || o.files.length > CHANGE_FILES_MAX) return `${o.id}: files must be a list of at most ${CHANGE_FILES_MAX} paths`;
  for (const f of o.files) {
    if (typeof f !== 'string' || !f || f.length > 160 || f.startsWith('/') || f.split('/').includes('..') || /\s/.test(f)) return `${o.id}: every file is a path from the repo's root, with no spaces`;
    if (EMAIL_RE.test(f)) return `${o.id}: a file holds an email address`;
    if (SECRET_RE.test(f)) return `${o.id}: a file holds something that looks like a key or a token`;
  }
  for (const k of ['area', 'page', ...TEXT_FIELDS] as const) {
    const v = o[k] as string;
    if (EMAIL_RE.test(v)) return `${o.id}: ${k} holds an email address`;
    if (SECRET_RE.test(v) || KEYISH_RE.test(v)) return `${o.id}: ${k} holds something that looks like a key or a token`;
  }
  return null;
}

/** Every problem in a whole log: each entry's shape, then ids that repeat. */
export function changeLogProblems(list: unknown): string[] {
  if (!Array.isArray(list)) return ['the log must be a list'];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const e of list) {
    const p = changeEntryProblem(e);
    if (p) out.push(p);
    const id = (e as { id?: unknown })?.id;
    if (typeof id === 'string') {
      if (seen.has(id)) out.push(`${id}: the id is used twice`);
      seen.add(id);
    }
  }
  return out;
}

/** A page of the log, as Dev Tools reads it (GET /api/internal/changelog). Counts are of the whole log, whatever the filters. */
export interface ChangeLogResponse {
  counts: Record<ChangeStatus, number>;
  total: number;
  /** How many match the filters and the search. */
  matched: number;
  entries: ChangeEntry[];
  page: Page;
  /** What the filters can pick: the areas and the days the log holds, each with its count. */
  areas: { name: string; n: number }[];
  days: { day: string; n: number }[];
}

/**
 * The growth funnel (2026-11-29): counts only and nameless, from tables that already exist, for the accounts made in each of the last eight
 * weeks (Monday to Sunday in India's time, DEFAULT_ZONE). No new tracking: every step is a fact the app already keeps.
 */
export const FUNNEL_STEPS = ['made', 'email', 'setup', 'event', 'invite', 'task', 'threeDays', 'session'] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];
export const FUNNEL_STEP_META: Record<FunnelStep, { name: string; line: string }> = {
  made: { name: 'Accounts made', line: 'new, not deleted' },
  email: { name: 'With an email', line: 'a real account' },
  setup: { name: 'Set up', line: 'finished setup' },
  event: { name: 'From an event', line: 'through an event page' },
  invite: { name: 'With an invite', line: 'used an invite code' },
  task: { name: 'First task', line: 'ticked a task' },
  threeDays: { name: 'Three days', line: 'used the app on 3 days' },
  session: { name: 'Strategy session', line: 'signed its contract' },
};
export const FUNNEL_WEEKS = 8;
/** The most accounts one read looks at, newest first; past it the funnel says it counted only these. */
export const FUNNEL_SCAN_MAX = 5000;

export interface GrowthFunnelWeek {
  /** Monday and Sunday of the week, YYYY-MM-DD, in DEFAULT_ZONE. */
  start: string;
  end: string;
  counts: Record<FunnelStep, number>;
  /**
   * Visits that week: the first view of a tab's visit, from the page speed note (2026-12-01, round 12, to-do r3-21; migration 0232). No
   * new beacon and no id, address, agent or cookie; skipped under Do Not Track and Global Privacy Control, so it is a floor, not a count of
   * people.
   */
  visits: number;
}
/** The most page speed notes one read of the visits looks at, newest first; past it the visit counts say they are short. */
export const VISITS_SCAN_MAX = 20000;
/** How many referring sites the funnel names, the most visits first. */
export const VISIT_REFERRERS_MAX = 5;
export interface GrowthFunnelResponse {
  weeks: GrowthFunnelWeek[];
  totals: Record<FunnelStep, number>;
  /** True when more accounts were made in the eight weeks than one read looks at, so the oldest weeks are short. */
  capped: boolean;
  /**
   * The visits over the eight weeks (round 12, to-do r3-21): the first views in all, the other sites they came from (a host such as
   * `news.ycombinator.com`, at most VISIT_REFERRERS_MAX, the most first; the site's own pages never), and whether more notes were sent
   * than one read looks at (VISITS_SCAN_MAX), so the oldest weeks are short. The browser sends a note's two facts as `first: true` and
   * `ref: '<host>'` beside the page speed numbers (apps/web/src/lib/vitals.ts; apps/api/src/routes/vitals.ts reads them).
   */
  visits: { total: number; referrers: { host: string; n: number }[]; capped: boolean };
}
