// The Done tasks page (2026-11-30, the founder: "put all done tasks in a different page for review or reflection linked in daily itself"):
// every task the person ticked, by period, with filters, tags, sorts and views. A subpath export (`@kreators/shared/doneList`, its own chunk
// `shared-done-list`) that imports the rest of shared and that nothing in the barrel imports, like blockHints, so no cycle and nothing of it
// in the first download. Read by GET /today/done-list (routes/doneList.ts) and the lazy page (screens/DoneTasks.tsx).
import { byKey, RELATIONSHIPS } from './core.ts';
import type { Page, RelationshipKey } from './core.ts';
import type { LifeAreaKey } from './life.ts';
import type { Node } from './api.ts';
import { shiftDay } from './api.ts';
import { PERIOD_KINDS, periodDays, periodFor, periodShift } from './periods.ts';
import type { Period, PeriodKind } from './periods.ts';

/** The page's list prefix in the address (`dlpage`, `dlsize`): 10, 25 or 50, ten by default, like every done list. */
export const DONE_LIST_PREFIX = 'dl';

/**
 * The Project filter's "No project" (2026-12-01): the ticks whose pyramid was cleared (Clear my pillars) sit under no project, so `project=none`
 * asks for them. Never a project's id (those are long random ids).
 */
export const DONE_NO_PROJECT = 'none';

/** A period on the page: the six the reviews know, then All time. */
export type DoneListKind = PeriodKind | 'all';
export const DONE_LIST_KINDS: readonly DoneListKind[] = [...PERIOD_KINDS, 'all'];
const KIND_BY_KEY: Record<string, DoneListKind> = byKey(DONE_LIST_KINDS.map((k) => [k, k] as const));
/** A period kind from the address or a request, or null for anything else ("constructor" included). */
export const parseDoneKind = (raw: unknown): DoneListKind | null => (typeof raw === 'string' ? (KIND_BY_KEY[raw] ?? null) : null);

/** The sorts, newest first by default. Priority puts P0 first and no priority last; Pillar keeps the seven's own order. */
export const DONE_SORTS = ['newest', 'oldest', 'priority', 'pillar', 'xp'] as const;
export type DoneSort = (typeof DONE_SORTS)[number];
export const DONE_SORT_WORDS: Readonly<Record<DoneSort, string>> = { newest: 'Done, newest first', oldest: 'Done, oldest first', priority: 'Priority', pillar: 'Pillar', xp: 'Most xp' };
const SORT_BY_KEY: Record<string, DoneSort> = byKey(DONE_SORTS.map((k) => [k, k] as const));
export const parseDoneSort = (raw: unknown): DoneSort => (typeof raw === 'string' ? (SORT_BY_KEY[raw] ?? 'newest') : 'newest');

/** The views: the list under a heading for each day, each pillar or each project. */
export const DONE_VIEWS = ['day', 'pillar', 'project'] as const;
export type DoneView = (typeof DONE_VIEWS)[number];
export const DONE_VIEW_WORDS: Readonly<Record<DoneView, string>> = { day: 'By day', pillar: 'By pillar', project: 'By project' };
const VIEW_BY_KEY: Record<string, DoneView> = byKey(DONE_VIEWS.map((k) => [k, k] as const));
export const parseDoneView = (raw: unknown): DoneView => (typeof raw === 'string' ? (VIEW_BY_KEY[raw] ?? 'day') : 'day');

/** The longest search the page sends; the server cuts it to what a LIKE may hold (`likeFit`). */
export const DONE_SEARCH_MAX = 80;

/**
 * The period a request asks for, against the person's own today: `kind` and a day inside it (`date`, any real day; a day that is not one
 * reads as today). All time is null. A period that starts after today is refused (`future`), never read; the screen opens that kind's own
 * period instead, as Reviews does.
 */
export function doneListPeriod(kind: DoneListKind, date: string, today: string): { period: Period | null; future: boolean } {
  if (kind === 'all') return { period: null, future: false };
  const period = periodFor(kind, date);
  return { period, future: period.start > today };
}

/**
 * What the period is set beside (the founder: "tasks done in the period and the period before"): the whole period before once this one is
 * over, and while it is still running only as many of its first days as this one has had, so a Wednesday is never set against a whole week.
 * `part` says which.
 */
export function doneComparePeriod(p: Period, today: string): { period: Period; part: boolean } {
  const before = periodShift(p, -1);
  if (p.end < today) return { period: before, part: false };
  const gone = periodDays({ ...p, end: today < p.start ? p.start : today }).length;
  const end = shiftDay(before.start, gone - 1);
  return end >= before.end ? { period: before, part: false } : { period: { ...before, end }, part: true };
}

/** A done task on the page: the ordinary task, the day it was ticked in the person's zone, whether that was after its due day, and its project's name. */
export interface DoneListTask extends Node {
  /** The person's own day it was ticked on (YYYY-MM-DD). */
  doneDay: string;
  /** Ticked after its due day (a task with no due day is never late). */
  late: boolean;
  projectTitle: string | null;
}

/** The period's numbers, the whole period whatever the list's filters (the list's own count is `total`). */
export interface DoneListSummary {
  done: number;
  /** Tasks done in the window `doneComparePeriod` names; null for All time. */
  before: number | null;
  /** True when `before` covers only as many days as this period has had so far. */
  beforePart: boolean;
  /** The xp the ticks themselves paid (a tick past the daily limit paid none). */
  xp: number;
  byPillar: Record<RelationshipKey, number>;
  byArea: Record<LifeAreaKey | 'none', number>;
  /** Done on or before the due day, done after it, and with no due day. */
  onTime: number;
  late: number;
  noDue: number;
  /** P0 and P1 done. */
  topDone: number;
  /** Ticks of a task counted as a habit (`taskIsHabit`, the rule Reviews counts by). */
  habitTicks: number;
  /** Ticked tasks brought to the review (the For review tag). */
  forReview: number;
}

export interface DoneListProject {
  id: string;
  title: string;
  relationship: RelationshipKey;
}

/**
 * GET /today/done-list: the period, a page of the tasks that match, and, when asked, its numbers and how many match. The page is read on
 * every ask; the parts that walk the whole period only when asked (the round-10 review, 2026-11-30), so paging, a sort or a view reads one
 * page: `numbers=1` (the screen sends it when the period changes or a write marked its numbers stale) fills `summary` and `projects`, and
 * `count=1` (on the first load and after a filter or a search changes) fills `total`. Without them those are null.
 */
export interface DoneListResponse {
  kind: DoneListKind;
  /** Null for All time. */
  period: Period | null;
  /** The person's own today the answer was read for. */
  today: string;
  /** The period's numbers, with `numbers=1`; else null. */
  summary: DoneListSummary | null;
  tasks: DoneListTask[];
  page: Page;
  /** The tasks that match the filters, in all, with `count=1`; else null. */
  total: number | null;
  /** The projects that hold a task done in the period (and the one asked for, first), for the Project filter, with `numbers=1`; else null. */
  projects: DoneListProject[] | null;
  /** Whether a task done in the period has no project (its pyramid was cleared), so the filter offers "No project"; with `numbers=1`, else null. */
  noProject?: boolean | null;
  sort: DoneSort;
  view: DoneView;
  /** The tags cut as read (`taskTagsKey`), so the screen drops a block that is not the person's. */
  tags: string;
}

/** A group's key for a task in a view: its day, its pillar, or its project ('' for none). */
export function doneGroupKey(t: { doneDay: string; relationship: RelationshipKey; parentId: string | null }, view: DoneView): string {
  return view === 'day' ? t.doneDay : view === 'pillar' ? t.relationship : (t.parentId ?? '');
}

/**
 * A page's rows under their headings, in the order the server sent them (it orders by the view first), each run of one key one group. A
 * group that goes on from the page before keeps its heading, so every page reads on its own.
 */
export function doneGroups<T extends { doneDay: string; relationship: RelationshipKey; parentId: string | null }>(rows: readonly T[], view: DoneView): { key: string; tasks: T[] }[] {
  const out: { key: string; tasks: T[] }[] = [];
  for (const t of rows) {
    const key = doneGroupKey(t, view);
    const last = out[out.length - 1];
    if (last && last.key === key) last.tasks.push(t);
    else out.push({ key, tasks: [t] });
  }
  return out;
}

/** The seven in their own order, for the By pillar bars and the Pillar sort. */
export const DONE_PILLAR_ORDER: readonly RelationshipKey[] = RELATIONSHIPS.map((r) => r.key);

/** The share done on time of the tasks that had a due day, 0 to 1, or null when none had one. */
export function onTimeShare(s: Pick<DoneListSummary, 'onTime' | 'late'>): number | null {
  const n = s.onTime + s.late;
  return n > 0 ? s.onTime / n : null;
}
