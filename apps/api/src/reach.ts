import { detectPlatform, type ResearchItem } from '@kreators/shared';
import type { Env } from './env';
import { fetchT, isTimeout, TIMEOUT } from './http';
import { publicHttpsUrl, safeFetch, UnsafeUrlError } from './safeurl';

/**
 * Research for the content strategist. The real engine is Agent Reach, a read-only command-line tool
 * (github.com/Panniantong/agent-reach) that reaches YouTube, the web, X, Instagram and Reddit. It runs on
 * a machine, not inside the Worker, so the Worker talks to a small bridge (scripts/reach/server.mjs)
 * at REACH_URL with REACH_KEY. Without the bridge, the Worker still reads plain pages itself and uses
 * the YouTube Data API when a key is set; everything else answers with a plain "needs Agent Reach".
 */
export interface ReachResult {
  ok: boolean;
  backend: string;
  items: ResearchItem[];
  error: string;
}

export const reachConnected = (env: Env): boolean => Boolean(env.REACH_URL);

const fail = (error: string, backend = 'none'): ReachResult => ({ ok: false, backend, items: [], error });

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** Agent Reach's one-line JSON, trimmed to what a piece needs. */
function fromReach(raw: unknown): ResearchItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((it) => (it && typeof it === 'object' ? (it as Record<string, unknown>) : {}))
    .map((it) => {
      const r = (it.raw && typeof it.raw === 'object' ? it.raw : {}) as Record<string, unknown>;
      const stats: Record<string, number> = {};
      for (const k of ['views', 'view_count', 'likes', 'like_count', 'comments', 'comment_count', 'followers', 'favorite_count', 'retweet_count', 'score']) {
        const v = r[k] ?? it[k];
        if (typeof v === 'number') stats[k.replace('_count', '')] = v;
      }
      // The folder draws this as a link, so only a web address is kept (http or https, no spaces); anything else is dropped.
      const u = String(it.url ?? r.url ?? r.webpage_url ?? '').trim();
      return {
        title: clip(String(it.title ?? r.title ?? ''), 200),
        url: /^https?:\/\/\S+$/i.test(u) ? u : '',
        author: clip(String(it.author ?? r.uploader ?? r.channel ?? r.username ?? ''), 80),
        publishedAt: String(it.published_at ?? r.upload_date ?? ''),
        text: clip(String(it.text ?? r.description ?? r.text ?? ''), 6000),
        stats,
      };
    })
    .filter((it) => it.title || it.text || it.url);
}

/** The bridge's codes, in plain words; looked up in an object with no prototype, so a code such as "constructor" finds nothing. */
const BRIDGE_PLAIN: Record<string, string> = Object.assign(Object.create(null) as Record<string, string>, {
  NEED_SETUP: 'Agent Reach is not set up on its machine yet.',
  BAD_INPUT: 'Use plain words or a link. Some characters cannot be sent.',
  UNAUTHORIZED: 'Agent Reach refused the key.',
});

/** Ask the bridge to run `agent-reach <channel> <action> ...`. */
async function bridge(env: Env, channel: string, action: string, params: Record<string, string | number>): Promise<ReachResult> {
  if (!env.REACH_URL) return fail('Agent Reach is not connected. Set REACH_URL to the bridge.');
  // The bridge hands each value to the command line: one that starts with a dash would be read as an option, not as words to look for.
  if (Object.values(params).some((v) => typeof v === 'string' && v.trim().startsWith('-'))) return fail('Start with a word or a link, not a dash.', 'agent-reach');
  try {
    const res = await fetchT(
      `${env.REACH_URL.replace(/\/$/, '')}/run`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(env.REACH_KEY ? { authorization: `Bearer ${env.REACH_KEY}` } : {}) },
        body: JSON.stringify({ channel, action, params }),
      },
      TIMEOUT.reach,
    );
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; backend?: string | null; items?: unknown; error?: { code?: string; message?: string; hint?: string } | null };
    if (!res.ok || !json.ok) {
      // The bridge's message is the command's stderr and its hint a path on that machine: logged, never kept or shown. Only a short code stays, so the owner still sees which kind of failure it was.
      const e = json.error ?? {};
      const code = typeof e.code === 'string' && /^[A-Z_]{2,30}$/.test(e.code) ? e.code : `bridge ${res.status}`;
      console.error('agent-reach bridge error', code, String(e.message ?? '').slice(0, 400), String(e.hint ?? '').slice(0, 200));
      return fail(BRIDGE_PLAIN[code] ?? `Agent Reach could not do that (${code}).`, 'agent-reach');
    }
    return { ok: true, backend: json.backend ? `agent-reach/${json.backend}` : 'agent-reach', items: fromReach(json.items), error: '' };
  } catch (e) {
    return fail(isTimeout(e) ? 'Agent Reach took too long.' : 'Agent Reach could not be reached.', 'agent-reach');
  }
}

/** A page as text, without the bridge: scripts and styles out, tags out, whitespace folded. */
export function htmlToText(html: string): { title: string; description: string; text: string } {
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? '';
  const description = /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html)?.[1]?.trim() ?? /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i.exec(html)?.[1]?.trim() ?? '';
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br|tr|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
  return { title, description, text: clip(body, 20_000) };
}

async function readPage(url: string): Promise<ReachResult> {
  try {
    // The address came from a person: only a public https address is read, redirects are checked one by one, and the page is cut at 1 MB.
    const res = await safeFetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; kreators.app content strategist)', accept: 'text/html,*/*' } }, { timeoutMs: 10_000, maxBytes: 1_000_000 });
    if (!res.ok) return fail(`The page answered ${res.status}.`, 'page');
    const type = res.headers.get('content-type') ?? '';
    const raw = await res.text();
    const page = type.includes('html') ? htmlToText(raw) : { title: '', description: '', text: clip(raw, 20_000) };
    return { ok: true, backend: 'page', items: [{ title: page.title, url, author: '', publishedAt: '', text: [page.description, page.text].filter(Boolean).join('\n\n'), stats: {} }], error: '' };
  } catch (e) {
    if (e instanceof UnsafeUrlError) return fail(e.message, 'page');
    return fail('That page could not be read.', 'page');
  }
}

const YT = 'https://www.googleapis.com/youtube/v3';
interface YtVideo { id: string | { videoId?: string }; snippet?: { title?: string; description?: string; channelTitle?: string; publishedAt?: string }; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }
const ytItem = (v: YtVideo): ResearchItem => {
  const id = typeof v.id === 'string' ? v.id : (v.id?.videoId ?? '');
  return {
    title: clip(v.snippet?.title ?? '', 200),
    url: `https://www.youtube.com/watch?v=${id}`,
    author: clip(v.snippet?.channelTitle ?? '', 80),
    publishedAt: v.snippet?.publishedAt ?? '',
    text: clip(v.snippet?.description ?? '', 4000),
    stats: { views: Number(v.statistics?.viewCount ?? 0), likes: Number(v.statistics?.likeCount ?? 0), comments: Number(v.statistics?.commentCount ?? 0) },
  };
};
const ytId = (url: string) => /(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{6,})/.exec(url)?.[1] ?? '';

async function youtubeApi(env: Env, action: 'read' | 'search', target: string, limit: number): Promise<ReachResult> {
  if (!env.YOUTUBE_API_KEY) return fail('Reading YouTube needs Agent Reach or a YOUTUBE_API_KEY.');
  try {
    let ids: string[] = [];
    if (action === 'read') ids = [ytId(target)].filter(Boolean);
    else {
      const s = (await (await fetchT(`${YT}/search?part=snippet&type=video&maxResults=${Math.min(25, limit)}&q=${encodeURIComponent(target)}&key=${env.YOUTUBE_API_KEY}`, {}, TIMEOUT.quick)).json()) as { items?: YtVideo[] };
      ids = (s.items ?? []).map((v) => (typeof v.id === 'string' ? v.id : (v.id?.videoId ?? ''))).filter(Boolean);
    }
    if (ids.length === 0) return fail('No videos found.', 'youtube-api');
    const d = (await (await fetchT(`${YT}/videos?part=snippet,statistics&id=${ids.join(',')}&key=${env.YOUTUBE_API_KEY}`, {}, TIMEOUT.quick)).json()) as { items?: YtVideo[] };
    return { ok: true, backend: 'youtube-api', items: (d.items ?? []).map(ytItem), error: '' };
  } catch {
    return fail('YouTube did not answer.', 'youtube-api');
  }
}

/** The channels winning on a topic: YouTube's channel search with counts when there is a key, else the videos grouped by who made them. */
async function channelsFor(env: Env, query: string, n: number): Promise<ReachResult> {
  if (env.YOUTUBE_API_KEY) {
    try {
      const s = (await (await fetchT(`${YT}/search?part=snippet&type=channel&maxResults=${Math.min(25, n)}&q=${encodeURIComponent(query)}&key=${env.YOUTUBE_API_KEY}`, {}, TIMEOUT.quick)).json()) as { items?: { id?: { channelId?: string } }[] };
      const ids = (s.items ?? []).map((c) => c.id?.channelId ?? '').filter(Boolean);
      if (ids.length) {
        const d = (await (await fetchT(`${YT}/channels?part=snippet,statistics&id=${ids.join(',')}&key=${env.YOUTUBE_API_KEY}`, {}, TIMEOUT.quick)).json()) as { items?: { id: string; snippet?: { title?: string; description?: string; publishedAt?: string }; statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string } }[] };
        const items: ResearchItem[] = (d.items ?? [])
          .map((c) => ({
            title: clip(c.snippet?.title ?? '', 200),
            url: `https://www.youtube.com/channel/${c.id}`,
            author: clip(c.snippet?.title ?? '', 80),
            publishedAt: c.snippet?.publishedAt ?? '',
            text: clip(c.snippet?.description ?? '', 1500),
            stats: { subscribers: Number(c.statistics?.subscriberCount ?? 0), views: Number(c.statistics?.viewCount ?? 0), videos: Number(c.statistics?.videoCount ?? 0) },
          }))
          .sort((a, b) => (b.stats.subscribers ?? 0) - (a.stats.subscribers ?? 0))
          .slice(0, n);
        if (items.length) return { ok: true, backend: 'youtube-api', items, error: '' };
      }
    } catch {
      // fall through to grouping videos
    }
  }
  const r = reachConnected(env) ? await bridge(env, 'youtube', 'search', { query, limit: 25 }) : await youtubeApi(env, 'search', query, 25);
  if (!r.ok) return r;
  const by = new Map<string, { item: ResearchItem; views: number; videos: number; best: ResearchItem }>();
  for (const v of r.items) {
    const key = v.author || v.url;
    const row = by.get(key) ?? { item: v, views: 0, videos: 0, best: v };
    row.views += v.stats.views ?? 0;
    row.videos += 1;
    if ((v.stats.views ?? 0) > (row.best.stats.views ?? 0)) row.best = v;
    by.set(key, row);
  }
  const items: ResearchItem[] = [...by.values()]
    .sort((a, b) => b.views - a.views)
    .slice(0, n)
    .map((g) => ({ title: g.item.author || g.item.title, url: g.best.url, author: g.item.author, publishedAt: '', text: `Best video here: ${g.best.title}`, stats: { views: g.views, videos: g.videos } }));
  return { ...r, items };
}

/** Whether readLink can try a link now: a public https address, and for YouTube the bridge or a key. One it cannot try costs nothing and tells nothing. */
export const canReadLink = (env: Env, url: string): boolean => Boolean(publicHttpsUrl(url)) && (reachConnected(env) || Boolean(env.YOUTUBE_API_KEY) || detectPlatform(url) !== 'youtube');

/** Read one link: the channel is picked from the address, Agent Reach first, the Worker's own readers after. */
export async function readLink(env: Env, url: string): Promise<ReachResult> {
  // A link that is not a public https address goes nowhere, not to the bridge and not to a page reader.
  if (!publicHttpsUrl(url)) return fail('That link is not a public https address, so it was not read.');
  const platform = detectPlatform(url);
  if (reachConnected(env)) {
    const viaReach =
      platform === 'youtube' ? await bridge(env, 'youtube', 'read', { target: url })
      : platform === 'x' ? await bridge(env, 'twitter', 'thread', { target: url })
      : /reddit\.com|redd\.it/.test(url) ? await bridge(env, 'reddit', 'read', { target: url })
      : await bridge(env, 'web', 'read', { target: url });
    if (viaReach.ok) return viaReach;
  }
  if (platform === 'youtube') return youtubeApi(env, 'read', url, 1);
  return readPage(url);
}

/** A search, an outlier hunt, a transcript or a profile. */
export async function research(env: Env, kind: string, query: string, limit: number): Promise<ReachResult> {
  const n = Math.max(1, Math.min(25, limit || 10));
  switch (kind) {
    case 'read':
      return readLink(env, query);
    case 'search':
      return reachConnected(env) ? bridge(env, 'web', 'search', { query, limit: n }) : fail('Searching the web needs Agent Reach.');
    case 'youtube_search': {
      const r = reachConnected(env) ? await bridge(env, 'youtube', 'search', { query, limit: n }) : fail('');
      return r.ok ? r : youtubeApi(env, 'search', query, n);
    }
    case 'channels':
      return channelsFor(env, query, n);
    case 'outliers': {
      const r = reachConnected(env) ? await bridge(env, 'youtube', 'search', { query, limit: Math.max(n, 15) }) : fail('');
      const base = r.ok ? r : await youtubeApi(env, 'search', query, Math.max(n, 15));
      if (!base.ok) return base;
      const items = [...base.items].sort((a, b) => (b.stats.views ?? 0) - (a.stats.views ?? 0)).slice(0, n);
      return { ...base, items };
    }
    case 'x_search':
      return reachConnected(env) ? bridge(env, 'twitter', 'search', { query, limit: n }) : fail('Searching X needs Agent Reach with an X login.');
    case 'reddit_search':
      return reachConnected(env) ? bridge(env, 'reddit', 'search', { query, limit: n }) : fail('Searching Reddit needs Agent Reach.');
    case 'transcript': {
      // A public https link or a bare video id, nothing else: a link with no scheme (//10.0.0.1/x, localhost:8790) never reaches the bridge.
      const t = query.trim();
      if (!publicHttpsUrl(t) && !/^[A-Za-z0-9_][A-Za-z0-9_-]{5,19}$/.test(t)) return fail('That link is not a public https address, so it was not read.');
      return reachConnected(env) ? bridge(env, 'youtube', 'subtitle', { target: t, lang: 'en,en-orig,hi' }) : fail('Transcripts need Agent Reach.');
    }
    case 'profile': {
      if (!reachConnected(env)) return fail('Profiles need Agent Reach with a login for that platform.');
      const p = detectPlatform(query);
      const handle = query.replace(/^https?:\/\/[^/]+\//, '').replace(/^@/, '').split(/[/?]/)[0] ?? query;
      if (p === 'instagram') return bridge(env, 'instagram', 'posts', { username: handle, limit: n });
      return bridge(env, 'twitter', 'tweets', { username: handle, limit: n });
    }
    default:
      return fail('Unknown research kind.');
  }
}
