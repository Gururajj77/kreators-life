import { HELP_FAQ } from '@kreators/shared';

/**
 * The public site's own search (2026-11-29): the not-found page and the public Help search the site's pages, its apps, the questions and
 * the words, from data the site already ships (`@kreators/shared/siteMeta` and `@kreators/shared/terms`, both chunks fetched after the
 * first paint, and HELP_FAQ from the shared chunk). Nothing is sent anywhere: a visitor's typed words never leave the page. Rules, not a
 * model. Pure, so the page and its no-script copy agree on the anchors a result opens.
 */

type SiteMeta = typeof import('@kreators/shared/siteMeta');
type Terms = typeof import('@kreators/shared/terms');

export type SiteHitKind = 'pages' | 'apps' | 'questions' | 'words';
export interface SiteHit {
  kind: SiteHitKind;
  title: string;
  text: string;
  /** Where the result opens: a page, an app's page, or a fold on /help by its id (lib/useLandOnHash.ts opens it). */
  to: string;
}

/** The headings the results are grouped under, in this order. */
export const SITE_HIT_KINDS: readonly { kind: SiteHitKind; name: string }[] = [
  { kind: 'pages', name: 'Pages' },
  { kind: 'apps', name: 'Apps' },
  { kind: 'questions', name: 'Questions' },
  { kind: 'words', name: 'Words we use' },
];

/** A fold's id on /help from its words: lower case, letters and digits, dashes between (the same id on the page and in a result). */
export function helpAnchor(prefix: string, words: string): string {
  const slug = words
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return `${prefix}-${slug || 'x'}`;
}

/** A question's fold on /help. */
export const questionAnchor = (q: string): string => helpAnchor('q', q);
/** A group of words on /help. */
export const wordsAnchor = (group: string): string => helpAnchor('words', group);

/** Everything the search reads, built once the two chunks are in. `inviteOnly` adds the invite question while joining is by invite. */
export function siteIndex(meta: SiteMeta, terms: Terms | null, inviteOnly: boolean): SiteHit[] {
  const out: SiteHit[] = [];
  for (const p of meta.SITE_PAGES) {
    const app = p.path.startsWith('/features/') && p.path !== '/features/books';
    out.push({ kind: app ? 'apps' : 'pages', title: p.h1, text: p.description, to: p.path });
  }
  for (const f of [...meta.siteFaq(inviteOnly), ...HELP_FAQ]) out.push({ kind: 'questions', title: f.q, text: f.a, to: `/help#${questionAnchor(f.q)}` });
  if (terms) {
    for (const g of terms.termGroups()) {
      for (const [word, meaning] of g.terms) out.push({ kind: 'words', title: word, text: meaning, to: `/help#${wordsAnchor(g.name)}` });
    }
  }
  return out;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[’‘]/g, "'");

/**
 * What matches the typed words: every word must be in the title or the text. A title that holds the whole phrase comes first, then a
 * title that holds every word, then the rest; shorter titles first among equals. At most `perKind` of each kind, grouped in
 * SITE_HIT_KINDS' order. Fewer than two letters finds nothing.
 */
export function searchSite(index: readonly SiteHit[], query: string, perKind = 5): { kind: SiteHitKind; name: string; hits: SiteHit[]; more: number }[] {
  const q = norm(query.trim()).replace(/\s+/g, ' ');
  if (q.length < 2) return [];
  // A word counts where a word starts ("xp" finds "xp", not "explore"), so a short word does not match inside every long one.
  const at = (w: string) => new RegExp(`(?:^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
  const words = q.split(' ').filter(Boolean).map(at);
  const phrase = at(q);
  const scored: { hit: SiteHit; score: number }[] = [];
  for (const hit of index) {
    const title = norm(hit.title);
    const all = `${title} ${norm(hit.text)}`;
    if (!words.every((w) => w.test(all))) continue;
    const score = phrase.test(title) ? 3 : words.every((w) => w.test(title)) ? 2 : 1;
    scored.push({ hit, score });
  }
  scored.sort((a, b) => b.score - a.score || a.hit.title.length - b.hit.title.length);
  return SITE_HIT_KINDS.map(({ kind, name }) => {
    const of = scored.filter((s) => s.hit.kind === kind).map((s) => s.hit);
    // The same page twice (a question kept in two lists) shows once.
    const seen = new Set<string>();
    const hits = of.filter((h) => (seen.has(`${h.title}|${h.to}`) ? false : (seen.add(`${h.title}|${h.to}`), true)));
    return { kind, name, hits: hits.slice(0, perKind), more: Math.max(0, hits.length - perKind) };
  }).filter((g) => g.hits.length > 0);
}

/** A result's line under its title: its first words, cut at a word near `max` letters. */
export function hitLine(text: string, max = 110): string {
  const s = text.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > max / 2 ? cut.slice(0, at) : cut).replace(/[\s,.;:–—-]+$/, '')}…`;
}
