import type { MiddlewareHandler } from 'hono';

/**
 * Cache-Control, in one place.
 *
 * - `public`: anonymous JSON that is the same for everyone (explore lists, stats, a public listing). A minute in the browser,
 *   five at a shared cache, and a stale copy may be served for ten while a fresh one is fetched.
 * - `immutable`: a file whose bytes never change for its id (uploaded pictures). A year, never revalidated.
 * - `none`: anything that belongs to one person or can change under them. Never kept by the browser or a proxy.
 *
 * Only 200 answers to GET and HEAD are marked public or immutable; an error is never kept. A route that already sets its
 * own Cache-Control keeps it. Never put `public` on an answer that differs by viewer, by Authorization or by cookie.
 */
export type CacheKind = 'public' | 'immutable' | 'none';

export const CACHE_CONTROL: Record<CacheKind, string> = {
  public: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
  immutable: 'public, max-age=31536000, immutable',
  none: 'private, no-store',
};

interface Options {
  /**
   * `public` only: also keep the answer in this data centre's Workers cache for this many seconds, so a burst of anonymous
   * readers costs one database read. Skipped for any request that carries Authorization or a cookie other than the app's own
   * `kc_attr` and `kl_click` (`OWN_COOKIES`), which no cached route reads; a route that reads either must not use edgeSeconds.
   */
  edgeSeconds?: number;
  /**
   * With `edgeSeconds`: the query names that make the copy's key, in this order. Every other word in the address is left out of the
   * key, so `?cb=1`, `?cb=2` and the rest share one copy; `[]` keys it on the path alone. Name every query value the route reads (a
   * paged list reads `page` and `size`), or two different answers would share a copy. Left out, the whole address is the key.
   */
  keys?: readonly string[];
  /**
   * With `edgeSeconds`: keep and serve the copy whoever asks, with a session or any cookie too, so a made-up cookie never skips it.
   * Only for a route that reads no viewer, no cookie and no header, so its answer is the same for everyone.
   */
  sameForEveryone?: boolean;
}

/** The app's own cookies (the privacy choice and the tracked-link click), sent by nearly every visitor who answered the privacy card. */
const OWN_COOKIES = new Set(['kc_attr', 'kl_click']);

/** No Cookie header, or one that holds only the app's own cookies. Any other cookie might change an answer, so it skips the shared copy. */
function onlyOwnCookies(header: string | undefined): boolean {
  if (!header) return true;
  return header.split(';').every((part) => {
    const name = part.split('=', 1)[0]!.trim();
    return name === '' || OWN_COOKIES.has(name);
  });
}

/**
 * The shared copy's key: the whole address, or with `keys` only its path and those query values, in their fixed order. Each value is the one
 * the route itself reads (`read`, the router's own `c.req.query`), so an odd spelling in the address can never key one answer under another.
 */
function keyUrl(url: string, keys: readonly string[] | undefined, read: (name: string) => string | undefined): string {
  if (!keys) return url;
  const u = new URL(url);
  const kept = new URLSearchParams();
  for (const name of keys) {
    const v = read(name);
    if (v !== undefined) kept.append(name, v);
  }
  const q = kept.toString();
  return `${u.origin}${u.pathname}${q ? `?${q}` : ''}`;
}

export function cache(kind: CacheKind, opts: Options = {}): MiddlewareHandler {
  return async (c, next) => {
    if (kind === 'none') {
      await next();
      c.header('Cache-Control', CACHE_CONTROL.none);
      return;
    }
    const readOnly = c.req.method === 'GET' || c.req.method === 'HEAD';
    if (!readOnly) return next();

    // The Workers cache is the one place a shared copy is made by us, so it is the one place that checks who is asking.
    const anyone = opts.sameForEveryone === true || (!c.req.header('Authorization') && onlyOwnCookies(c.req.header('Cookie')));
    const store = kind === 'public' && opts.edgeSeconds && anyone ? (globalThis as { caches?: { default?: Cache } }).caches?.default : undefined;
    const key = store ? new Request(keyUrl(c.req.url, opts.keys, (name) => c.req.query(name)), { method: 'GET' }) : null;
    if (store && key) {
      const hit = await store.match(key).catch(() => undefined);
      if (hit) {
        const fromCache = new Response(hit.body, hit);
        fromCache.headers.set('Cache-Control', CACHE_CONTROL.public);
        fromCache.headers.set('X-Edge-Cache', 'hit');
        return fromCache;
      }
    }

    await next();

    if (c.res.status !== 200) {
      c.header('Cache-Control', 'no-store');
      return;
    }
    if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', CACHE_CONTROL[kind]);
    if (store && key && c.req.method === 'GET' && !c.res.headers.has('Set-Cookie')) {
      const copy = new Response(c.res.clone().body, c.res);
      copy.headers.set('Cache-Control', `public, s-maxage=${opts.edgeSeconds}`);
      try {
        c.executionCtx.waitUntil(store.put(key, copy).catch(() => undefined));
      } catch {
        // No execution context (a test harness): nothing is kept, the answer is still right.
      }
    }
  };
}
