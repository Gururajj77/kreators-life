import type { Contract } from '@kreators/shared';
import { request } from './api';

/**
 * Change my deal (2026-12-01, round 12 C; workflow B's settled question: it updates only the deal, never signs the plan again): the days a
 * week, the check-in time and what a short week costs, sent with the deal the card read (`from`), so a change made in another tab answers 409
 * `changed` with the deal as it is now. The routine, its streak and the signature stay as they are (PUT /session/contract). Kept out of
 * lib/api.ts, which is in the first download.
 */
export type DealFields = Pick<Contract, 'minDays' | 'checkinTime' | 'penalty'>;
export const dealApi = {
  save: (deal: DealFields, from: DealFields) => request<{ contract: Contract }>('/session/contract', { method: 'PUT', body: JSON.stringify({ ...deal, from }) }),
};
