import type { RelationshipKey } from '@kreators/shared';
import type { BandStageView, MarkerStep } from '@kreators/shared/band';
import type { CircleView, MarkerSide, MoveOffer } from '@kreators/shared/bandPath';
import { useQuery } from '@tanstack/react-query';
import { api, request } from './api';
import { todayLocal } from './date';
import { useSession } from './store';

/**
 * A band's path (2026-12-01, round 12, workflow C; plan-final section 6): the one client of GET /band/path and the routes beside it. Kept out
 * of lib/api.ts, which is in the first download, since only the band's lazy parts (Pillars for a band user, Your plan, a pillar page's state
 * line and See it) read it. The founder's table's words (the line you said, a marker's name, the practice, See it's lines) come from the
 * Worker with each answer and are held in memory only (the query cache), never written to the tab's storage.
 */

/** A task the path names as next (the band's or Yourself's first open task), with whether Daily shows it now. */
export interface PathTask {
  id: string;
  title: string;
  doDate: string | null;
  onDaily: boolean;
}
/** A line the person picked (its key and its words from the Worker). */
export interface PathLine {
  key: string;
  text: string;
}
/** GET /band/path: everything Pillars, Your plan and the band's own pillar page draw for a band user, in one read. */
export interface BandPathView {
  stage: BandStageView & { markerName: string | null; seeKey: string | null; startedDay: string };
  circle: CircleView;
  /** The newest confirmed check's first most-like line for the band and for Yourself. */
  most: { band: PathLine | null; self: PathLine | null };
  /** Self is null when the band is Yourself. */
  next: { band: PathTask | null; self: PathTask | null };
  built: { band: boolean; self: boolean };
  moving: { line: string; lower: boolean };
  offer: MoveOffer | null;
  offerLine: string | null;
  leftLine: string | null;
  due: { dueOn: string | null; due: boolean };
  practice: { label: string; name: string; how: string } | null;
  /** The newest check's carried lines, then lines the check before carried that it did not (lighter now). */
  carry: (PathLine & { lighter: boolean })[];
  /** The person's own lines (Addendum A1), as they wrote them, when the server sends them. */
  carryOwn?: { text: string; lighter?: boolean }[];
  /** Family’s safety line while a carried line about limits is listed; absent from a Worker before it. */
  carrySafety?: string | null;
  history: { id: string; day: string; kind: 'onboard' | 'monthly'; confirmed: RelationshipKey | null; side: MarkerSide | null; markerName: string | null }[];
  earlier: { count: number; first: string | null; last: string | null };
}
/** GET /band/see: the 7RP card's See it pick, the open stage's band only. */
export interface BandSeeView {
  band: RelationshipKey;
  stem: string;
  lines: PathLine[];
  picked: string | null;
  familySafety: string | null;
}
export interface BandMoveAnswer {
  stage: BandStageView;
  from: RelationshipKey;
  to: RelationshipKey;
}

export const bandPathApi = {
  /** The path, for the person's own day. 404 "No band yet." without an open stage. */
  path: (day: string) => request<BandPathView>(`/band/path?day=${encodeURIComponent(day)}`),
  /** See it's three lines and the one picked, if any. */
  seeLines: () => request<BandSeeView>('/band/see'),
  /** See it's pick: one of the three lines' keys; a second pick replaces the first. */
  pickSee: (key: string) => request<{ seeKey: string }>('/band/see', { method: 'POST', body: JSON.stringify({ key }) }),
  /** Yes, move me on: the offer as read; 409 `changed` when it no longer holds. */
  move: (body: { stageId: string; checkId: string }) => request<BandMoveAnswer>('/band/move', { method: 'POST', body: JSON.stringify(body) }),
  /** Stay here a while: the offer waits for a newer check. */
  stay: (stageId: string, checkId: string) => request<{ ok: true }>(`/band/stages/${encodeURIComponent(stageId)}/stay`, { method: 'PUT', body: JSON.stringify({ checkId }) }),
  /** Where the person sits inside a band they just moved to (0 the shadow side, 1 turning, 2 the light side). */
  stageMarker: (stageId: string, step: MarkerStep) => request<BandStageView>(`/band/stages/${encodeURIComponent(stageId)}/marker`, { method: 'PUT', body: JSON.stringify({ step }) }),
};

/** The path's key: one answer a day for Pillars, Your plan and the band's pillar page. `useRefreshAll` marks it stale without reading it. */
export const BAND_PATH_KEY = 'band-path';
export const bandPathKey = (day: string) => [BAND_PATH_KEY, day] as const;
/** Five minutes, as the life plan rests (lib/lifePlanApi.ts): a mount reads it again only once stale, or at once after a write marked it. */
const PATH_STALE_MS = 5 * 60 * 1000;

/** The path for a band user. `enabled` false (no band, or the session not in yet) reads nothing. */
export function useBandPath(enabled: boolean) {
  const token = useSession((s) => s.token);
  const day = todayLocal();
  return useQuery({ queryKey: bandPathKey(day), queryFn: () => bandPathApi.path(day), enabled: Boolean(token) && enabled, staleTime: PATH_STALE_MS, retry: 1 });
}

/** See it's lines, read only while the band's own pillar page shows them, kept under that band (a move on reads the new band's at once). */
export function useBandSee(band: RelationshipKey) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: ['band-see', band], queryFn: bandPathApi.seeLines, enabled: Boolean(token), staleTime: PATH_STALE_MS, retry: 1 });
}

/**
 * Build pyramids from their templates with no questions (the lead's call 11: a band user's band and Yourself are never built through the
 * vibe check): a pillar with no answers gets its template's default answer first (POST /onboarding), then one build (POST
 * /onboarding/build), as the band finder's signing builds them. The default answers are read with import() so their chunk loads only here.
 */
export async function buildFromTemplate(keys: readonly RelationshipKey[], answered: (k: RelationshipKey) => boolean, date: string) {
  if (!keys.length) return { nodes: [] };
  const unanswered = keys.filter((k) => !answered(k));
  if (unanswered.length) {
    const { defaultFoundationAnswer } = await import('@kreators/shared/sessionSounds');
    await api.onboard({ answers: unanswered.map(defaultFoundationAnswer) });
  }
  return api.build([...keys], date);
}

/** Where a path task opens: on Daily when Daily shows it, else its pillar page's Tasks to do. */
export const taskLink = (t: PathTask, relationship: RelationshipKey) => (t.onDaily ? `/today?task=${encodeURIComponent(t.id)}` : `/realm/${relationship}#do-heading`);
