import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether the daily brief is folded, per person, for DailyBrief (the toggle) and Home (the Daily card's nudge shows only while the brief is
 * folded, failed or has no next step; 2026-11-30). One store in memory, so Home reads the brief's own fold even when the device refuses
 * storage (a private window, blocked site data): the fold then holds for the visit and Home follows it (the verify pass, 2026-11-30, where
 * Home read only the device and kept the nudge away while the folded brief hid its next steps). The device keeps it across visits, a
 * viewer's convenience like the set-aside Emerging cards; every read and write is in try/catch, and a refusal reads as open.
 */
const key = (userId: string) => `kreators.briefFolded:${userId}`;
const memory = new Map<string, boolean>();
const listeners = new Set<() => void>();

function readDevice(userId: string): boolean {
  try {
    return localStorage.getItem(key(userId)) === '1';
  } catch {
    return false;
  }
}

/** Folded for this person: what this visit set, else what the device kept, else open. */
export function briefFolded(userId: string | undefined): boolean {
  if (!userId) return false;
  const seen = memory.get(userId);
  if (seen !== undefined) return seen;
  const kept = readDevice(userId);
  memory.set(userId, kept);
  return kept;
}

/** Fold or open the brief for this person: in memory at once (every reader follows), and on the device when it allows. */
export function setBriefFolded(userId: string | undefined, folded: boolean) {
  if (!userId) return;
  memory.set(userId, folded);
  try {
    if (folded) localStorage.setItem(key(userId), '1');
    else localStorage.removeItem(key(userId));
  } catch {
    // Kept for this visit only.
  }
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** The brief's fold for this person, drawn again whenever it changes. */
export function useBriefFolded(userId: string | undefined): boolean {
  const get = useCallback(() => briefFolded(userId), [userId]);
  return useSyncExternalStore(subscribe, get, get);
}
