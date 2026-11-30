import { useCallback, useMemo, useSyncExternalStore } from 'react';

/**
 * The apps suggested on Profile and Apps that the person set aside with Not now (2026-11-29, the life plan's step 4), on this device only (a
 * viewer's convenience; the page works without it), one list per person under `kreators.appSuggestAside:<user>`. Each entry is an app and what
 * its suggestion stood on (`AppSuggestion.basis` in `@kreators/shared/lifePlan`), so a new answer that fits the app again brings it back. One
 * store for both places, so Profile and Apps agree at once; another tab's change arrives by the `storage` event, and a write storage refuses
 * (a private window) is kept in memory for the visit.
 */
const MAX = 60;
const PREFIX = 'kreators.appSuggestAside:';
const mem = new Map<string, string>();
const listeners = new Set<() => void>();

const keyFor = (userId: string | undefined | null) => (userId ? `${PREFIX}${userId}` : null);

function raw(key: string | null): string {
  if (!key) return '[]';
  const kept = mem.get(key);
  if (kept !== undefined) return kept;
  try {
    return localStorage.getItem(key) ?? '[]';
  } catch {
    return '[]';
  }
}

function parse(text: string): string[] {
  try {
    const v = JSON.parse(text) as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-MAX) : [];
  } catch {
    return [];
  }
}

function write(key: string, next: string[]) {
  const text = JSON.stringify(next.slice(-MAX));
  mem.set(key, text);
  try {
    localStorage.setItem(key, text);
  } catch {
    /* private window: set aside for this visit only */
  }
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const fromOtherTab = (e: StorageEvent) => {
    if (e.key && e.key.startsWith(PREFIX)) {
      mem.delete(e.key);
      onChange();
    }
  };
  window.addEventListener('storage', fromOtherTab);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', fromOtherTab);
  };
}

/** The entry for one suggestion: the app and what it stood on. */
export const asideKey = (app: string, basis: string) => `${app}|${basis}`;

/** The suggestions this person set aside here, with `aside` (Not now) and `back` (Show the ones set aside again). */
export function useAppSuggestAside(userId: string | undefined | null): [Set<string>, (entry: string) => void, (entries: readonly string[]) => void] {
  const key = keyFor(userId);
  const text = useSyncExternalStore(subscribe, () => raw(key), () => '[]');
  const set = useMemo(() => new Set(parse(text)), [text]);
  const aside = useCallback(
    (entry: string) => {
      if (key) write(key, [...parse(raw(key)).filter((x) => x !== entry), entry]);
    },
    [key],
  );
  const back = useCallback(
    (entries: readonly string[]) => {
      if (key) write(key, parse(raw(key)).filter((x) => !entries.includes(x)));
    },
    [key],
  );
  return [set, aside, back];
}
