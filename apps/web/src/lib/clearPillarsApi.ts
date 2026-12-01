import { formatCount, type ClearPillarsResponse, type RelationshipKey } from '@kreators/shared';
import { request } from './api';

/**
 * Clear my pillars and Clear this pyramid (2026-12-01, apps/api/src/clearPillars.ts): the two calls and the line said after them, in a file of
 * their own so they load with components/ClearPillars.tsx's lazy chunk, never with the first download's API client.
 */
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

export const clearPillarsApi = {
  /** Every pillar; with `session` the strategy session's checks, routine and contract too. */
  all: (session: boolean) => request<ClearPillarsResponse>('/pillars/clear', post({ session })),
  /** One pillar's pyramids and tasks not ticked, and its vibe check answers. */
  one: (key: RelationshipKey) => request<ClearPillarsResponse>(`/pillars/${encodeURIComponent(key)}/clear`, post({})),
};

const many = (n: number, one: string, more: string) => `${formatCount(n)} ${n === 1 ? one : more}`;
/** "a, b and c". */
const inWords = (parts: string[]) => (parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`);

/**
 * What the status line says, from the server's counts: "Cleared 4 pyramids and 11 tasks. Your ticks and xp stay." For one pillar, its name
 * ("Cleared the Family pyramid and 3 tasks."); with nothing there, that there was nothing to clear.
 */
export function clearedLine(r: ClearPillarsResponse, pillar?: string): string {
  const parts: string[] = [];
  if (r.pyramids > 0) parts.push(pillar ? (r.pyramids === 1 ? `the ${pillar} pyramid` : `${formatCount(r.pyramids)} ${pillar} pyramids`) : many(r.pyramids, 'pyramid', 'pyramids'));
  if (r.tasks > 0) parts.push(many(r.tasks, 'task', 'tasks'));
  if (!parts.length && r.answers > 0) parts.push(pillar ? `your ${pillar} answers` : 'your vibe check answers');
  if (r.session) parts.push('your strategy session');
  if (!parts.length) return pillar ? `Nothing to clear. The ${pillar} pyramid was already empty.` : 'Nothing to clear. Your pillars were already empty.';
  return `Cleared ${inWords(parts)}. Your ticks and xp stay.`;
}
