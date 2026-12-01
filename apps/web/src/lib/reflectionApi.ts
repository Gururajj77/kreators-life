import type { JournalEntry, RelationshipKey } from '@kreators/shared';
import type { MarkerSide } from '@kreators/shared/bandPath';
import { useQuery } from '@tanstack/react-query';
import { request } from './api';
import { useSession } from './store';

/**
 * The Journal's morning and evening cards and Your questions (2026-12-01, round 12; apps/api/src/routes/reflection.ts). Kept out of lib/api.ts,
 * which is in the first download, since only the Journal's lazy cards read them. A prompt's words are the founder's table: they come from these
 * answers, are held in memory only (the query cache) and are never written to the tab's storage. The shapes match the route's, word for word
 * (the web cannot import from apps/api).
 */
export interface ReflectionCardView {
  key: string;
  text: string;
  choices: readonly [string, string, string];
  safety: string | null;
  q: { key: string; text: string } | null;
  follow: string | null;
  answer: { choice: 0 | 1 | 2; q: string | null; text: string | null } | null;
}
export interface ReflectionView {
  day: string;
  band: RelationshipKey;
  side: MarkerSide | null;
  morning: ReflectionCardView;
  evening: ReflectionCardView & { about: RelationshipKey; quote: { choice: string; text: string | null } | null };
  month: { choice: string; weeks: [number, number, number, number] } | null;
  updatedAt: string | null;
}
export interface ReflectionBody {
  part: 'morning' | 'evening';
  key: string;
  choice: 0 | 1 | 2;
  q?: string | null;
  text?: string | null;
  today: string;
  ifUpdatedAt?: string | null;
}
export interface QuestionsView {
  questions: { key: string; text: string; from: 'carry' | 'band' | 'yours' | 'own'; family: boolean }[];
  familySafety: string | null;
}

export const reflectionApi = {
  /** A day's two cards: today's (or yesterday's), with what was kept. */
  day: (day: string, today: string) => request<ReflectionView>(`/journal/reflection?day=${encodeURIComponent(day)}&today=${encodeURIComponent(today)}`),
  /** Keep one card's pick, or its line: one save a tap, guarded on the version read (a 409 carries the day as it is now). */
  save: (day: string, body: ReflectionBody) => request<{ view: ReflectionView }>(`/journal/reflection/${encodeURIComponent(day)}`, { method: 'PUT', body: JSON.stringify(body) }),
  /** Your questions for this week. */
  questions: (today: string) => request<QuestionsView>(`/journal/reflection/questions?today=${encodeURIComponent(today)}`),
  /**
   * A journal entry written from one of Your questions: the entry keeps the question's key, never its words (an own line's question goes in
   * as the entry's title instead, with no key).
   */
  writeFromQuestion: (body: { title: string; body: string; emotion: number | null; stress: number; stressors: string[]; questionKey: string; today: string; date?: string }) =>
    request<{ entry: JournalEntry }>('/journal', { method: 'POST', body: JSON.stringify(body) }),
};

/** The query keys, so a save writes its answer straight into the cache and the Journal's refresh reads them again. */
export const reflectionKey = (day: string) => ['journal-reflection', day] as const;
export const QUESTIONS_KEY = ['journal-questions'] as const;

/** A day's cards, for someone with a band (`enabled`). Memory only. */
export function useReflection(day: string, today: string, enabled: boolean) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: reflectionKey(day), queryFn: () => reflectionApi.day(day, today), enabled: Boolean(token) && enabled });
}

/** Your questions, for someone with a band (`enabled`). Memory only; the list turns week by week. */
export function useQuestions(today: string, enabled: boolean) {
  const token = useSession((s) => s.token);
  return useQuery({ queryKey: [...QUESTIONS_KEY, today], queryFn: () => reflectionApi.questions(today), enabled: Boolean(token) && enabled });
}
