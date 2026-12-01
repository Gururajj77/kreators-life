/**
 * Real-user page speed, with no library and nothing stored but one mark for the tab. It watches the browser's own timings (the largest
 * paint, layout shifts, the slowest tap or key press, and the first byte), and when the person leaves or hides the
 * page it sends one small note: the route pattern (never a real id or a query string), five numbers, the kind of
 * screen and the kind of connection (and whether it opened a visit, below). No user id, no cookie, nothing kept but the tab's own visit
 * mark. It stays silent when the browser says
 * Do Not Track or Global Privacy Control, and when the endpoint answers anything but yes (404, 429, offline).
 */
type Report = { route: string; lcp: number; inp: number; cls: number; ttfb: number; device: 'phone' | 'desktop'; conn: string; first?: true; ref?: string };

/**
 * Visits with no new beacon (2026-12-01, round 12, the to-do list's r3-21): the same note says whether this page load is the first view of
 * the tab's visit (a mark in the tab's sessionStorage, which holds nothing else and goes when the tab closes; no id, no cookie, nothing sent
 * by itself) and, on that first view only, the host of the other site the visit came from (`document.referrer`'s host, never its path or
 * query, and never this site's own). Dev Tools counts them beside the growth funnel (apps/api/src/growthFunnel.ts). A tab whose storage is
 * refused counts no first view.
 */
const VISIT_MARK = 'kreators.visit';
function visitStart(): { first?: true; ref?: string } {
  try {
    if (sessionStorage.getItem(VISIT_MARK)) return {};
    sessionStorage.setItem(VISIT_MARK, '1');
  } catch {
    return {};
  }
  let ref: string | undefined;
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
    if (host && host !== location.hostname.toLowerCase()) ref = host.slice(0, 64);
  } catch {
    /* an odd referrer is no host */
  }
  return ref ? { first: true, ref } : { first: true };
}

const ENDPOINT = '/api/public/vitals';

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  const win = window as Window & { doNotTrack?: string };
  return nav.doNotTrack === '1' || win.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

/** Keeps a route pattern to plain path characters, so nothing odd can ride along. */
function cleanRoute(r: string): string {
  const s = (r.split(/[?#]/)[0] ?? '').replace(/[^A-Za-z0-9/:_*.\-]/g, '');
  return (s || '/').slice(0, 80);
}

export function startVitals(currentRoute: () => string): void {
  try {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    if (optedOut()) return;
    // Read once, as the page loads: a reload in the same tab is not a new visit.
    const visit = visitStart();

    let lcp = 0;
    let lcpDone = false;
    let cls = 0;
    let inp = 0;
    let route = '';
    let sent = false;

    const watch = (type: string, onEntries: (entries: PerformanceEntryList) => void, extra: Record<string, unknown> = {}) => {
      try {
        const po = new PerformanceObserver((list) => onEntries(list.getEntries()));
        po.observe({ type, buffered: true, ...extra } as PerformanceObserverInit);
      } catch {
        /* this browser does not report it */
      }
    };

    watch('largest-contentful-paint', (entries) => {
      if (!route) route = cleanRoute(currentRoute());
      if (lcpDone) return;
      const last = entries[entries.length - 1];
      if (last) lcp = last.startTime;
    });
    // The largest paint is settled by the first tap or key press, as the browsers define it.
    const settle = () => {
      lcpDone = true;
    };
    addEventListener('keydown', settle, { once: true, capture: true });
    addEventListener('pointerdown', settle, { once: true, capture: true });

    watch('layout-shift', (entries) => {
      for (const e of entries as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!e.hadRecentInput) cls += e.value;
      }
    });

    watch(
      'event',
      (entries) => {
        for (const e of entries as unknown as { interactionId?: number; duration: number }[]) {
          if (!e.interactionId) continue;
          if (e.duration > inp) inp = e.duration;
        }
      },
      { durationThreshold: 40 },
    );

    const report = () => {
      if (sent) return;
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const ttfb = nav ? nav.responseStart : 0;
      // Nothing was measured (a background tab, an old browser): there is nothing worth sending.
      if (!lcp && !ttfb) return;
      sent = true;
      const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType ?? '';
      const body: Report = {
        route: route || cleanRoute(currentRoute()),
        lcp: Math.round(lcp),
        inp: Math.round(inp),
        cls: Math.round(cls * 1000) / 1000,
        ttfb: Math.round(ttfb),
        device: window.innerWidth < 768 ? 'phone' : 'desktop',
        conn: String(conn).slice(0, 12),
        ...visit,
      };
      const json = JSON.stringify(body);
      try {
        if (navigator.sendBeacon?.(ENDPOINT, new Blob([json], { type: 'application/json' }))) return;
      } catch {
        /* fall through to fetch */
      }
      void fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: json, keepalive: true, credentials: 'omit' }).catch(() => {});
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') report();
    });
    addEventListener('pagehide', report);
  } catch {
    /* page speed notes must never get in the way of the page */
  }
}
