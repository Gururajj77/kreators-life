/**
 * Where someone was going before they had to sign in or make an account (`?next=`), only ever a path on this site. Sign-in reads it
 * from the address; Welcome keeps it for this tab only (sessionStorage, as the coach's join link is kept) so the setup chat's last card
 * can offer the way back. It is forgotten once used and on sign-out. This file is in the first download, so it stays a few lines.
 */
const KEY = 'kreators.next';

/** A path on this site, or null: the URL parser reads a backslash as a slash and drops tabs and newlines, so `/\evil.com` would leave it. */
export function safeNext(n: string | null | undefined): string | null {
  if (!n) return null;
  try {
    const u = new URL(n, window.location.origin);
    return n.startsWith('/') && !n.startsWith('//') && !n.includes('\\') && u.origin === window.location.origin ? u.pathname + u.search + u.hash : null;
  } catch {
    return null;
  }
}

/** The kept path, checked again as it is read. */
export function keptNext(): string | null {
  try {
    return safeNext(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Keeps a path for the tab (only one that passes `safeNext`, and never the doors themselves), or forgets it with null. */
export function keepNext(path: string | null): void {
  try {
    const p = safeNext(path);
    if (p && !/^\/(start|onboarding|signin|signup)(?=$|[/?#])/.test(p)) sessionStorage.setItem(KEY, p);
    else if (!path) sessionStorage.removeItem(KEY);
  } catch {
    // Not kept: the last card offers Home and the apps, as before.
  }
}
