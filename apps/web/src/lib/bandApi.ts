import type {
  BandCheckAnswer,
  BandConfirmAnswer,
  BandConfirmBody,
  BandMarkerAnswer,
  BandPicksBody,
  BandBrief,
  BandView,
  BandWordsAnswer,
  BandWordsFor,
  BankKey,
  MarkerStep,
} from '@kreators/shared/band';
import type { AreaInputs } from '@kreators/shared/lifePlan';
import { useQuery } from '@tanstack/react-query';
import { request } from './api';
import { useSession } from './store';

/**
 * The band finder's calls (2026-12-01, round 12; the founder: "one band for the whole person"). Kept out of lib/api.ts, which is in the first
 * download, since only the band finder's lazy screens read them. The words of the founder's table never live here or in any web file: they
 * come from GET /band/words one step at a time, are held in memory only (the query cache), and are never written to the tab's storage.
 */
export const bandApi = {
  /** The gate, the open band stage, the pilot state and the newest checks (no words). */
  view: () => request<BandView>('/band'),
  /** The words one step needs: the picks of the next run's bank, a check's reveal, or a confirmed check's marker lines. */
  words: (kind: BandWordsFor, checkId?: string | null) => request<BandWordsAnswer>(`/band/words?for=${kind}${checkId ? `&check=${encodeURIComponent(checkId)}` : ''}`),
  /** A yes to the pilot, or leaving it (the team sees nothing of yours from then). Answers the brief. */
  pilot: (agree: boolean) => request<BandBrief>('/band/pilot', { method: 'PUT', body: JSON.stringify({ agree }) }),
  /** The picks, scored on the server. Sent twice with the same `ref`, it finds the first row. */
  picks: (body: BandPicksBody) => request<BandCheckAnswer>('/band/checks', { method: 'POST', body: JSON.stringify(body) }),
  /** The band the person says yes to on a check: the finding, the one close behind, or one they picked. */
  confirm: (id: string, body: BandConfirmBody) => request<BandConfirmAnswer>(`/band/checks/${encodeURIComponent(id)}/confirm`, { method: 'PUT', body: JSON.stringify(body) }),
  /** Where the person sits inside their band (0 the shadow side, 1 turning, 2 the light side). */
  marker: (id: string, step: MarkerStep) => request<BandMarkerAnswer>(`/band/checks/${encodeURIComponent(id)}/marker`, { method: 'PUT', body: JSON.stringify({ step }) }),
  /** "Use the order from your band": the five areas back to the band's suggestion, guarded on the areas the screen read (`from`). */
  bandOrder: (from: AreaInputs | null) => request<{ areas: AreaInputs }>('/session/areas', { method: 'PUT', body: JSON.stringify({ band: true, from }) }),
};

/** The band finder's state (GET /band): read by the session and the life map's band card. */
export const BAND_KEY = ['band'] as const;
export function useBandView(enabled = true) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: BAND_KEY, queryFn: bandApi.view, enabled: Boolean(token) && enabled });
}

/**
 * The words one card needs, kept in memory for the tab (`staleTime: Infinity`) under the check they belong to, or the bank for the picks, so
 * a card drawn again (a word asked in the typing box, Change my last answer) never reads them twice. Never persisted anywhere.
 */
export const bandWordsKey = (kind: BandWordsFor, checkId: string | null | undefined, bank: BankKey | null) => ['band-words', kind, checkId ?? bank ?? ''] as const;
export function useBandWords(kind: BandWordsFor, checkId: string | null, bank: BankKey | null, enabled = true) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: bandWordsKey(kind, checkId, bank), queryFn: () => bandApi.words(kind, checkId), enabled: Boolean(token) && enabled, staleTime: Infinity, gcTime: Infinity, retry: 1 });
}
