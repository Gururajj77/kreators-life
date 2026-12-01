import type { InboxShow, InboxTab, TaskTab, TodayResponse } from '@kreators/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { FeedFilter, FeedSort, FeedWindow, LeaderboardScope, LeaderboardSort, LogKind, RelationshipKey } from '@kreators/shared';
import { api } from './api';
import { useSession } from './store';
import { todayLocal } from './date';

export const keys = {
  me: ['me'] as const,
  nodes: (relationship: RelationshipKey) => ['nodes', relationship] as const,
  today: (date: string) => ['today', date] as const,
  leaderboard: (by: LeaderboardSort, scope: LeaderboardScope, value: string, paging: string) => ['leaderboard', by, scope, value, paging] as const,
  rewards: ['rewards'] as const,
  cards: ['cards'] as const,
  discover: ['discover'] as const,
  discoverMore: ['discover', 'more'] as const,
};

/**
 * A query that only runs once there is a session. `keep` keeps the last answer on screen while a new page or filter loads (true), or only
 * while the key before passes the test (a detail page's own id), so turning a page never empties the list and drops its pager.
 */
export function useAuthed<T>(key: readonly unknown[], fn: () => Promise<T>, enabled = true, keep: boolean | ((last: readonly unknown[]) => boolean) = false) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: key, queryFn: fn, enabled: Boolean(token) && enabled, placeholderData: keep ? (prev, last) => (last && (keep === true || keep(last.queryKey)) ? prev : undefined) : undefined });
}

export function useMe() {
  return useAuthed(keys.me, api.me);
}

export function useNodes(relationship: RelationshipKey) {
  return useAuthed(keys.nodes(relationship), () => api.nodes(relationship));
}

/**
 * Daily's day. With an area (Daily's Area filter) the server cuts the lists to it, and `group` reads the longer list Daily's coloured boxes
 * need; each is kept under its own key beneath `keys.today(date)`, so invalidating the day refreshes them all.
 */
export function useToday(area = '', opts: { group?: boolean; sort?: string; open?: string; tab?: TaskTab | ''; tags?: string } = {}) {
  const date = todayLocal();
  const token = useSession((s) => s.token);
  const group = opts.group === true;
  // The sort the person picked (none: the server's own default), so the six shown are the top six of it.
  const sort = group ? '' : (opts.sort ?? '');
  // The Unfinished business view's cut ('any'), on the server like the area.
  const open = opts.open ?? '';
  // Daily's tab (2026-11-12): the Today tab's cut unless asked otherwise, so Daily and the not to do list share one answer; '' (the
  // Bottlenecks view) sends none, since the tabs never cut it.
  const tab = opts.tab ?? 'today';
  // The tags a person tapped (2026-11-13), cut on the server like the area.
  const tags = opts.tags ?? '';
  // Changing a filter keeps the last answer on screen (filtered on the device) until the new one lands, never the loading cards.
  const q = useQuery<TodayResponse>({ queryKey: [...keys.today(date), area, group ? 'group' : '', sort, open, tab, tags], queryFn: () => api.today(date, area, { group, sort, open, tab: tab || undefined, tags }), enabled: Boolean(token), placeholderData: (prev) => (prev?.date === date ? prev : undefined) });
  return { date, ...q };
}

export function useLeaderboard(by: LeaderboardSort, scope: LeaderboardScope = 'all', value = '', paging = '') {
  return useAuthed(keys.leaderboard(by, scope, value, paging), () => api.leaderboard(by, scope, value, paging), scope === 'all' || Boolean(value));
}

export const useDiscover = () => useAuthed(keys.discover, api.discover);
export const useDiscoverMore = () => useAuthed(keys.discoverMore, api.discoverMore);
export const useCardGames = () => useAuthed(keys.cards, api.cardGames);
export const useCardGame = (key: string) => useAuthed([...keys.cards, key] as const, () => api.cardGame(key), Boolean(key));

export function useRewards(pq = '') {
  return useAuthed([...keys.rewards, pq], () => api.rewards(pq), true, true);
}

export const useWellbeing = () => useAuthed(['wellbeing'], api.wellbeing);
export const useLogs = (kind: LogKind, days = 30) => useAuthed(['logs', kind, days], () => api.logs(kind, days));
export const useJournal = (pq = '') => useAuthed(['journal', pq], () => api.journal(pq), true, true);
export const useCompanion = () => useAuthed(['companion'], api.companion);
// A page turn keeps the last page on screen; a new tab or view never does, so its actions (Mark all read) always act on what is shown.
export const useInbox = (pq = '', tab: InboxTab = 'all', show: InboxShow = 'inbox') => useAuthed(['inbox', pq, tab, show], () => api.inbox(pq, tab, show), true, (last) => last[2] === tab && last[3] === show);
export const useResources = (tag?: string, pq = '') => useAuthed(['resources', tag ?? '', pq], () => api.resources(tag, pq), true, true);
export const useCommunity = (category?: string, product?: string, all = false, sort: FeedSort = 'recent', filter: FeedFilter = 'all', pq = '', within?: FeedWindow) => useAuthed(['community', category ?? '', product ?? '', all, sort, filter, pq, within ?? ''], () => api.community(category, product, all, sort, filter, pq, within));
export const useStudio = () => useAuthed(['studio'], api.studio);
export const useLibrary = (pq = '') => useAuthed(['library', pq], () => api.library(pq), true, true);

/**
 * After anything that changes XP, refresh every screen's data. Emerging is the exception (2026-11-05): it rebuilds weeks of rows, so a
 * plain tick only marks it stale and it is read again the next time a screen with it opens. A write that changes what an Emerging card
 * offers (a task's repeat, habit, title, day or place, a new task, a not to do item added or removed) passes `{ insights: true }`, or
 * calls `useRefreshInsights`, so the card on screen is read again at once and never offers what was just done.
 */
export function useRefreshAll(opts: { insights?: boolean; plan?: boolean } = {}) {
  const qc = useQueryClient();
  const insights = opts.insights === true;
  return () =>
    Promise.all([
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'insights' && q.queryKey[0] !== 'band-path' && !isLifePlanKey(q.queryKey) }),
      qc.invalidateQueries({ queryKey: ['insights'], refetchType: insights ? 'active' : 'none' }),
      // A band's path (2026-12-01, round 12, workflow C; lib/bandPathApi.ts) rests the same way: two read trips and the circle's counts, so an
      // ordinary write only marks it stale, and Pillars or Your plan read it again the next time they open. Its own writes read it at once.
      qc.invalidateQueries({ queryKey: ['band-path'], refetchType: 'none' }),
      // The life plan rests like Emerging (2026-11-29, the step-4 review): it runs Life's summary again and reads the pyramids' ways, so an
      // ordinary write only marks it stale, and `useLifePlan` reads it again once its rest is over (lib/lifePlanApi.ts). A write that makes a
      // new plan (a check saved, pillars built) passes `{ plan: true }`, which forgets the kept one, so the next screen reads it at once.
      opts.plan === true ? forgetLifePlan(qc) : qc.invalidateQueries({ predicate: (q) => isLifePlanKey(q.queryKey), refetchType: 'none' }),
    ]).then(() => undefined);
}

/** The life plan's one key (lib/lifePlanApi.ts `lifePlanKey`: ['session', date, 'plan', 'ways']), told apart here without loading that file. */
export const isLifePlanKey = (k: readonly unknown[]): boolean => k[0] === 'session' && k[2] === 'plan' && k[3] === 'ways';
/** Forget the kept life plan, past its rest: a screen showing it reads it again now, and every other reads it when it opens. */
const forgetLifePlan = (qc: ReturnType<typeof useQueryClient>) => qc.resetQueries({ predicate: (q) => isLifePlanKey(q.queryKey) });
/** For a write that makes a new plan without the rest of `useRefreshAll` (the strategy session's check). */
export function useForgetLifePlan() {
  const qc = useQueryClient();
  return () => forgetLifePlan(qc);
}
/**
 * Read the plan on screen again with its answer kept in view, and drop the kept ones no switched-on read holds: one no screen shows, and one
 * held only by a part that has not switched its read on yet (a part not near the window, `useNear`), so the next screen or part to show one
 * reads it at once. For a change on the life map that moves the plan (what weighs, a pillar set aside): a forget there drew skeletons in place
 * of the parts on screen, folding open folds and moving what was just pressed (the round-11 review). Should that read fail, the life map's
 * own parts read it again on their next mount, focus or reconnect, and `useLifePlan`'s readers on theirs (lib/lifePlanApi.ts).
 */
const rereadLifePlan = (qc: ReturnType<typeof useQueryClient>) => {
  qc.removeQueries({ predicate: (q) => isLifePlanKey(q.queryKey), type: 'inactive' });
  return qc.invalidateQueries({ predicate: (q) => isLifePlanKey(q.queryKey), refetchType: 'active' });
};
export function useRereadLifePlan() {
  const qc = useQueryClient();
  return () => rereadLifePlan(qc);
}
/** GET /session's own read of a day (['session', date]). A write whose answer sets it leaves it out of the refresh after, so it is not read twice. */
export const isSessionDayKey = (k: readonly unknown[], date: string): boolean => k.length === 2 && k[0] === 'session' && k[1] === date;

/** Read Emerging again now (the active screens only), for a write that changes what its cards offer. */
export function useRefreshInsights() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['insights'] });
}
