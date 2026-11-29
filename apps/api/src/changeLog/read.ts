import { CHANGE_PRIORITIES, CHANGE_STATUSES, type ChangeEntry, type ChangeLogResponse, type ChangeStatus } from '@kreators/shared/changeLog';
import { paged, type PageAsk } from '../db';

/**
 * The change log Dev Tools shows (2026-11-29): bundled into the Worker and never into a web chunk, since its entries describe security
 * weaknesses that were fixed. Only GET /api/internal/changelog reads it, for a super admin. It touches no table: the filters, the search and
 * the page are worked out here from the list in memory. New entries come through scripts/changelog/add.mjs, which checks each one.
 */

interface Ready {
  sorted: ChangeEntry[];
  /** Each entry's words in lower case, for the search, in the same order as `sorted`. */
  hay: string[];
  counts: Record<ChangeStatus, number>;
  areas: { name: string; n: number }[];
  days: { day: string; n: number }[];
}

let ready: Ready | null = null;
const PRIORITY_RANK: Record<string, number> = Object.assign(Object.create(null) as Record<string, number>, Object.fromEntries(CHANGE_PRIORITIES.map((p, i) => [p, i])));

/**
 * Worked out the first time the log is asked for. The list is imported then too (the bundler keeps a module imported this way unevaluated
 * until it is asked for), so a cold start of any other route never builds about half a megabyte of entries it does not read.
 */
async function prepare(): Promise<Ready> {
  if (ready) return ready;
  // Checked by scripts/changelog/check.mjs (scan.sh) against changeEntryProblem, so the JSON is a list of entries.
  const list = (await import('./entries.json')).default as unknown as ChangeEntry[];
  // Newest day first, then the most urgent, then the order they were added.
  const sorted = list
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.date === b.e.date ? (PRIORITY_RANK[a.e.priority] ?? 9) - (PRIORITY_RANK[b.e.priority] ?? 9) || a.i - b.i : a.e.date < b.e.date ? 1 : -1))
    .map((x) => x.e);
  const counts = Object.fromEntries(CHANGE_STATUSES.map((s) => [s, 0])) as Record<ChangeStatus, number>;
  const areas = new Map<string, number>();
  const days = new Map<string, number>();
  for (const e of sorted) {
    if (e.status in counts) counts[e.status] += 1;
    areas.set(e.area, (areas.get(e.area) ?? 0) + 1);
    days.set(e.date, (days.get(e.date) ?? 0) + 1);
  }
  ready = {
    sorted,
    hay: sorted.map((e) => [e.id, e.area, e.kind ?? '', e.page, e.issue, e.change, e.reason, e.impact, e.validation, e.rollback, e.files.join(' ')].join('\n').toLowerCase()),
    counts,
    areas: [...areas].map(([name, n]) => ({ name, n })).sort((a, b) => a.name.localeCompare(b.name)),
    days: [...days].map(([day, n]) => ({ day, n })).sort((a, b) => (a.day < b.day ? 1 : -1)),
  };
  return ready;
}

export interface ChangeLogAsk {
  status?: string;
  priority?: string;
  area?: string;
  day?: string;
  q?: string;
}

/** One page of the log for the filters and the search sent. A filter value the log does not hold matches nothing; an empty one matches all. */
export async function changeLogPage(ask: ChangeLogAsk, page: PageAsk): Promise<ChangeLogResponse> {
  const r = await prepare();
  const status = (CHANGE_STATUSES as readonly string[]).includes(ask.status ?? '') ? ask.status : '';
  const priority = (CHANGE_PRIORITIES as readonly string[]).includes(ask.priority ?? '') ? ask.priority : '';
  const area = (ask.area ?? '').slice(0, 60);
  const day = (ask.day ?? '').slice(0, 10);
  const words = (ask.q ?? '').trim().toLowerCase().slice(0, 80).split(/\s+/).filter(Boolean);
  const matched: ChangeEntry[] = [];
  r.sorted.forEach((e, i) => {
    if (status && e.status !== status) return;
    if (priority && e.priority !== priority) return;
    if (area && e.area !== area) return;
    if (day && e.date !== day) return;
    const hay = r.hay[i] ?? '';
    if (words.length && !words.every((w) => hay.includes(w))) return;
    matched.push(e);
  });
  const pg = paged(matched.slice(page.offset, page.offset + page.limit), page);
  return { counts: r.counts, total: r.sorted.length, matched: matched.length, entries: pg.items, page: pg.page, areas: r.areas, days: r.days };
}
