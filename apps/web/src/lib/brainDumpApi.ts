import type { BrainDumpAddResponse, BrainDumpResponse, BrainDumpSortResponse, TaskDump } from '@kreators/shared/brainDump';
import { request } from './api';

/**
 * The Brain dump's calls (2026-11-29, routes/brainDump.ts at /api/today/dump), in a file of their own so they load with Daily's lazy Brain
 * dump block and Plan my week's body, never with the first download's API client.
 */
const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const dumpApi = {
  /** One page of the open dumps, or the done ones (`list=done`), with both counts. `pq` is the page's query (`bdpage=2&bdsize=25`). */
  list: (list: 'open' | 'done', pq = '') => request<BrainDumpResponse>(`/today/dump?list=${list}${pq ? `&${pq}` : ''}`),
  /** One task in a line. */
  add: (title: string) => request<BrainDumpAddResponse>('/today/dump', json('POST', { title })),
  /** Several pasted lines, one dump a line. */
  addLines: (lines: string[]) => request<BrainDumpAddResponse>('/today/dump', json('POST', { lines })),
  /** Tick it off (no xp) or bring it back. */
  setDone: (id: string, done: boolean) => request<{ dump: TaskDump }>(`/today/dump/${encodeURIComponent(id)}`, json('PATCH', { done })),
  remove: (id: string) => request<{ ok: true }>(`/today/dump/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  /** Make it an ordinary task under one of the person's open projects, on a day or none. */
  sort: (id: string, projectId: string, doDate: string | null) => request<BrainDumpSortResponse>(`/today/dump/${encodeURIComponent(id)}/sort`, json('POST', { projectId, doDate })),
};

/** The query key every Brain dump read sits under, beneath the day's own (`keys.today`), so a task write's refresh reads it again too. */
export const DUMP_KEY = ['today', 'dump'] as const;
