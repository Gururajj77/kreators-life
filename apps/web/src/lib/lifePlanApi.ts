import type { RelationshipKey, SessionResponse } from '@kreators/shared';
import type { LifePlanProgress, LifePlanView } from '@kreators/shared/lifePlan';
import type { PillarWay } from '@kreators/shared/lifePlanMap';
import { useQuery } from '@tanstack/react-query';
import { api, request } from './api';
import { todayLocal } from './date';
import { useSession } from './store';

/**
 * The life map's two reads (2026-11-29, the life plan's step 3). Kept out of lib/api.ts, which is in the first download, since only the life
 * map's lazy parts (components/LifePlanMap.tsx), a pillar page's lazy line (components/PillarPlanLine.tsx) and the areas' lazy parts
 * (components/AreaPanel.tsx) read them.
 */
export const lifePlanApi = {
  /** The plan and the way up each pillar (its value goal, project and first open task), in the same two round trips as GET /session. */
  planWays: (date: string) => request<SessionResponse & { plan: LifePlanView; ways: PillarWay[] }>(`/session?date=${date}&plan=1&ways=1`),
  /** The checks newest first (at most twelve), each with its levels, its area ranks and what moved since the one before. One round trip. */
  progress: () => request<LifePlanProgress>('/session/progress'),
  /**
   * The focus after a monthly check (2026-11-30, the life plan's step 5): the pillars to work on now, with the focus the screen read (`from`),
   * so a focus changed somewhere else answers 409 instead of being written over.
   */
  setFocus: (focus: RelationshipKey[], from: RelationshipKey[], date: string) => request<SessionResponse>('/session/focus', { method: 'PUT', body: JSON.stringify({ focus, from, date }) }),
};

/** The one key of the plan read: the life map's, so the life map, every area's app, Life and Home share one answer. */
export const lifePlanKey = (date: string) => ['session', date, 'plan', 'ways'] as const;
/**
 * How long a read plan is kept before a screen that opens reads it again. A write marks it stale without reading it (`useRefreshAll`), and
 * it is read again on a screen's mount or the tab's focus only once this rest is over (2026-11-29, the step-4 review, after Emerging's own
 * rest): the plan runs Life's summary again and reads up to a thousand open tasks for the ways, and Home and Life already read the summary.
 */
const PLAN_STALE_MS = 5 * 60 * 1000;
const rested = (q: { state: { dataUpdatedAt: number } }) => Date.now() - q.state.dataUpdatedAt > PLAN_STALE_MS;

/**
 * The life plan for the areas' parts (2026-11-29, step 4): every area's app, Life's Start here and rank tags and Home's line share this one
 * read, never in the first paint (only lazy parts call it) and never inside Home's or Life's own reads. It first reads GET /session (the
 * session key Daily and Pillars already share, four small reads), and asks for the plan, which spends Life's reads, only when a check
 * exists, so someone with no plan never pays for it. `has` is null until the session has answered; `failed` is either read failing, and
 * then the parts draw nothing, since the screen they sit in says its own error line.
 */
export function useLifePlan(enabled = true) {
  const token = useSession((s) => s.token);
  const date = todayLocal();
  const session = useQuery({ queryKey: ['session', date], queryFn: () => api.session(date), enabled: Boolean(token) && enabled, staleTime: PLAN_STALE_MS });
  const has = Boolean(session.data?.assessment);
  const plan = useQuery({ queryKey: lifePlanKey(date), queryFn: () => lifePlanApi.planWays(date), enabled: Boolean(token) && enabled && has, staleTime: PLAN_STALE_MS, refetchOnMount: rested, refetchOnWindowFocus: rested });
  return { date, plan, has: session.data ? has : null, failed: session.isError || plan.isError };
}
