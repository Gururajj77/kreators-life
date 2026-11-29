import { ApiError } from './api';

/**
 * Whether a screen's read failed for good: signed out (401), not this person's (403), not there (404) or closed (410). Any other
 * failure (no network, a 429, a 5xx) may pass on the next try, so a screen says it could not load, never that the thing is gone.
 * Imported only by lazy screens, so it adds nothing to the first download.
 */
export const refusedRead = (e: unknown): boolean => e instanceof ApiError && [401, 403, 404, 410].includes(e.status);

/**
 * Whether a screen should show its "gone" or "not yours" state in place of what it drew. A refetch that fails keeps the last good answer
 * (React Query keeps `data` and sets the error), so a failed poll or a refocus on a weak connection keeps the page as it is and the
 * next good read repairs it; a real refusal, or a first read with nothing to show, shows the state at once.
 */
export const queryGone = (q: { isError: boolean; error: unknown; data: unknown }): boolean => q.isError && (q.data == null || refusedRead(q.error));
