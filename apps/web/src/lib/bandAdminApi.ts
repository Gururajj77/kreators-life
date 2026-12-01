import type { RelationshipKey } from '@kreators/shared';
import type { BandPerson, BandPilotPage, BandPilotPerson, BandSettingsView, BandWordRow, BandWordStatus, BandWordsPage } from '@kreators/shared/band';
import { request } from './api';

/**
 * Admin, Band finder (2026-12-01, round 12 workflow B; routes/adminBand.ts): the words bank's review, the pilot and the switch. A super admin's
 * own session only, so these go through `request` with the session's token and never the shared admin key, which the server refuses here.
 * Kept out of lib/api.ts, which is in the first download, since only the lazy Admin tab reads them. The words themselves come only from the
 * server's answer, held in memory: no word of the bank is written in a web file.
 */
export const bandAdminApi = {
  words: () => request<BandWordsPage>('/admin/band/words'),
  /** OK, or Change with a note, on the words as they were read (`hash`); a line changed since answers 409 with the line as it is now. */
  review: (key: string, body: { status: BandWordStatus; note: string; hash: string }) =>
    request<{ row: BandWordRow; ok: number; total: number }>(`/admin/band/words/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(body) }),
  person: (who: string) => request<{ person: BandPerson }>(`/admin/band/person?who=${encodeURIComponent(who)}`),
  pilot: () => request<BandPilotPage>('/admin/band/pilot'),
  add: (who: string, read: RelationshipKey) => request<{ person: BandPilotPerson }>('/admin/band/pilot', { method: 'POST', body: JSON.stringify({ who, read }) }),
  setRead: (userId: string, read: RelationshipKey) => request<{ person: BandPilotPerson }>(`/admin/band/pilot/${encodeURIComponent(userId)}`, { method: 'PATCH', body: JSON.stringify({ read }) }),
  askAgain: (userId: string) => request<{ person: BandPilotPerson }>(`/admin/band/pilot/${encodeURIComponent(userId)}`, { method: 'PATCH', body: JSON.stringify({ again: true }) }),
  remove: (userId: string) => request<{ ok: true }>(`/admin/band/pilot/${encodeURIComponent(userId)}`, { method: 'DELETE' }),
  settings: () => request<BandSettingsView>('/admin/band/settings'),
  setOpen: (open: boolean) => request<BandSettingsView>('/admin/band/settings', { method: 'PUT', body: JSON.stringify({ open }) }),
};
