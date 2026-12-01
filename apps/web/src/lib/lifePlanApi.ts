import type { Fear, IdealDay, Insecurity, Practices, RealDay, RelationshipKey, SessionResponse } from '@kreators/shared';
import type { AreaInputs, ExampleAnswers, LifePlanProgress, LifePlanView, ScaleAnswers } from '@kreators/shared/lifePlan';
import type { PillarWay } from '@kreators/shared/lifePlanMap';
import type { ReadBack, SessionWords, Sounds } from '@kreators/shared/sessionSounds';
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
  planWays: (date: string) => request<SessionResponse & { plan: LifePlanView; ways: PillarWay[]; readBack?: ReadBack }>(`/session?date=${date}&plan=1&ways=1`),
  /** The checks newest first (at most twelve), each with its levels, its area ranks and what moved since the one before. One round trip. */
  progress: () => request<LifePlanProgress>('/session/progress'),
  /**
   * The focus after a monthly check (2026-11-30, the life plan's step 5): the pillars to work on now, with the focus the screen read (`from`),
   * so a focus changed somewhere else answers 409 instead of being written over.
   */
  setFocus: (focus: RelationshipKey[], from: RelationshipKey[], date: string) => request<SessionResponse>('/session/focus', { method: 'PUT', body: JSON.stringify({ focus, from, date }) }),
  /**
   * The short strategy session (2026-11-30). Its words (the first step's choices, the lines, what each relationship is about and holds up) are
   * the Worker's, from the founder's table, read here once a session opens and never kept in a chunk (`useSessionWords`).
   */
  words: () => request<SessionWords>('/session/words'),
  /**
   * The lines saved as a check, before the read-back (the lead's call: one source): POST /session/assessment with `sounds`. The answer carries
   * the plan and the read-back the screen draws. `areas`, `idealDay` and `realDay` may ride along (a monthly check sends its one area here).
   */
  saveSounds: (body: { kind?: 'onboard' | 'monthly'; sounds: Sounds; away?: RelationshipKey[]; areas?: AreaInputs | null; idealDay?: IdealDay | null; realDay?: RealDay }) =>
    request<CheckAnswer>('/session/assessment', { method: 'POST', body: JSON.stringify(body) }),
  /**
   * Change the newest check (PUT /session/check): what matters most and the days after the read-back, or the lines (or a walk) said again.
   * `id` is the check's own (`plan.inputs.checkId`). 409 `changed` when a newer check exists or another tab changed it; 409 in words once
   * an onboard check's plan is signed.
   */
  changeCheck: (body: { id: string; sounds?: Sounds; scale?: ScaleAnswers; examples?: ExampleAnswers; away?: RelationshipKey[]; areas?: AreaInputs; idealDay?: IdealDay; realDay?: RealDay; date?: string }) =>
    request<CheckAnswer>('/session/check', { method: 'PUT', body: JSON.stringify(body) }),
  /**
   * The practices from the life map's Your practices (PUT /session/practices), with the practices the form read (`from`, as PUT /session/focus
   * sends its focus), so a tab opened earlier answers 409 `changed` instead of writing over what another tab saved (the verify pass, 2026-11-30).
   */
  setPractices: (practices: Partial<Practices>, from: Practices, date: string) => request<SessionResponse>('/session/practices', { method: 'PUT', body: JSON.stringify({ practices, from, date }) }),
  /**
   * What holds you back and what weighs, from the life map's "Name what holds you back" (PUT /session/way). Either list may be left out. `from`
   * is both lists as the form read them, so a tab opened earlier answers 409 `changed` (the verify pass, 2026-11-30).
   */
  setWay: (body: { fears?: Fear[]; insecurities?: Insecurity[]; from: { fears: readonly Fear[]; insecurities: readonly Insecurity[] }; date: string }) =>
    request<SessionResponse>('/session/way', { method: 'PUT', body: JSON.stringify(body) }),
  /**
   * The order of the five areas and how hard each is, from the life map's Change the order (PUT /session/areas, 2026-12-01: it works on a
   * signed plan too, and the person's order sticks). An empty order keeps the order kept (the one tap). `from` is the plan's `inputs.areas`
   * as read (null for none), so a change made somewhere else answers 409 `changed` with what is kept, instead of being written over.
   */
  setAreas: (body: { order: AreaInputs['order']; struggle: AreaInputs['struggle']; from: AreaInputs | null }) =>
    request<{ areas: AreaInputs }>('/session/areas', { method: 'PUT', body: JSON.stringify(body) }),
};

/** What a check saved or changed answers: the session, the suggested focus, the plan with this check, and the read-back drawn from it. */
export type CheckAnswer = SessionResponse & { suggestedFocus: RelationshipKey[]; plan: LifePlanView; readBack: ReadBack };

/** The short session's words, read once a signed-in person opens the session and kept for the tab (they are the same for everyone). */
export function useSessionWords(enabled = true) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: ['session-words'], queryFn: () => lifePlanApi.words(), enabled: Boolean(token) && enabled, staleTime: Infinity, gcTime: Infinity });
}

/** The one key of the plan read: the life map's, so the life map, every area's app, Life and Home share one answer. */
export const lifePlanKey = (date: string) => ['session', date, 'plan', 'ways'] as const;
/**
 * How long a read plan is kept before a screen that opens reads it again. A write marks it stale without reading it (`useRefreshAll`), and
 * it is read again on a screen's mount, the tab's focus or a reconnect only once this rest is over, or after a read that failed (2026-11-29,
 * the step-4 review, after Emerging's own rest; `readAgain` below): the plan runs Life's summary again and reads up to a thousand open tasks
 * for the ways, and Home and Life already read the summary.
 */
const PLAN_STALE_MS = 5 * 60 * 1000;
const rested = (q: { state: { dataUpdatedAt: number } }) => Date.now() - q.state.dataUpdatedAt > PLAN_STALE_MS;
/**
 * When a `useLifePlan` reader's mount, the tab's focus or a reconnect reads the plan again: once its rest is over, or at once while its last
 * read failed. (The life map's own parts on Pillars read the same key through `usePlan` in LifePlanMap.tsx with the client's defaults, and
 * query-core reads a query when any of its readers asks, so there a plan marked stale is read on the next mount, focus or reconnect.)
 * A read after a write that fails keeps the old answer, marked failed and with its old time, and the areas' parts draw nothing while it is,
 * so the rest alone left them blank for up to five minutes (the round-11 review). Never on `isInvalidated` alone, which every write's
 * `useRefreshAll` sets; a failed read sets it too, so the query counts as stale and the `true` here reads it. The reconnect takes it too,
 * since its default (`true` for a query of the online network mode) read a plan merely marked stale on every reconnect; query-core reads
 * all three through the same `shouldFetchOn`, so each needs the query stale as well as this rule's yes.
 */
const readAgain = (q: { state: { status: string; dataUpdatedAt: number } }) => q.state.status === 'error' || rested(q);

/**
 * The life plan for the areas' parts (2026-11-29, step 4): every area's app, Life's Start here and rank tags and Home's line share this one
 * read, never in the first paint (only lazy parts call it) and never inside Home's or Life's own reads. It first reads GET /session (the
 * session key Daily and Pillars already share, four small reads), and asks for the plan, which spends Life's reads, only when a check
 * exists, so someone with no plan never pays for it. `has` is null until the session has answered; `failed` is either read failing, and
 * then the parts draw nothing, since the screen they sit in says its own error line. A failed plan is read again on the next mount, focus or
 * reconnect.
 */
export function useLifePlan(enabled = true, opts: { /** false: never read the plan for a band plan (Home's Start here, which a band user never sees). */ band?: boolean } = {}) {
  const token = useSession((s) => s.token);
  const date = todayLocal();
  const session = useQuery({ queryKey: ['session', date], queryFn: () => api.session(date), enabled: Boolean(token) && enabled, staleTime: PLAN_STALE_MS });
  const has = Boolean(session.data?.assessment);
  // 2026-12-01, fix-b2: a reader that draws nothing for a band plan passes `band: false`, so the plan (Life's reads and the ways) is not read.
  const skip = opts.band === false && Boolean(session.data?.assessment?.band);
  const plan = useQuery({ queryKey: lifePlanKey(date), queryFn: () => lifePlanApi.planWays(date), enabled: Boolean(token) && enabled && has && !skip, staleTime: PLAN_STALE_MS, refetchOnMount: readAgain, refetchOnWindowFocus: readAgain, refetchOnReconnect: readAgain });
  return { date, plan, has: session.data ? has : null, failed: session.isError || plan.isError };
}
