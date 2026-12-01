#!/usr/bin/env node
// Build-time pages for search and answer engines (docs/aeo-kit.md, parts 4, 5, 6 and 8).
//
// Runs after `vite build` (apps/web's build script), so nothing it writes is in the service worker's precache:
//   node --experimental-strip-types --no-warnings ../../scripts/seo/build-static.mjs
//
// 1. For every stable page in SITE_PAGES but `/` and `/events` (the Worker writes those two), a copy of dist/index.html at the path
//    Cloudflare's default html_handling serves for the route (/features -> features.html, /features/agency -> features/agency.html),
//    with the page's title, description, absolute og tags, canonical, JSON-LD, and a <noscript> after the root holding the page's words.
// 2. Fails (exit 1) when the feature pages and SITE_FEATURES in apps/web/src/site/content.ts no longer agree, or when an app's tagline
//    (content.ts) and the rest of its story (featureCopy.ts) are not kept under the same keys.
// 3. Writes dist/robots.txt, dist/llms.txt and dist/llms-full.txt, with the app lists, prices, questions and books generated from the
//    same data the site reads, so they never drift.
// 4. Writes the same words as plain text, dist/<path>.md beside each page (and dist/index.md for the home), from the same parts the
//    <noscript> is built from, each opening with the address of its page; llms.txt links to those files (2026-11-29), since some text
//    extractors drop <noscript>. They are written after vite build, so the service worker never precaches them. Each gets a rule in
//    dist/_headers naming its page as the canonical one (a Link header), so a search engine never lists the bare text file.
//
// 5. Writes dist/.well-known/assetlinks.json (Android) and dist/.well-known/apple-app-site-association (iOS) for the store apps, from
//    ANDROID_PACKAGE_NAME with ANDROID_CERT_SHA256 (a comma list) and APPLE_TEAM_ID with IOS_BUNDLE_ID, and nothing while they are unset
//    (2026-11-29, docs/store-porting.md says which values and where). A value that is not the right shape stops the build; none is invented.
//
// The origin is SITE_URL, else https://kreators.app. Only exact replacements on known tags; any tag not found exactly once stops the
// build. A <script src> or modulepreload line is never touched (perf-budget.mjs reads them), and dist/index.html is never written.
// Business details are never written here: they live in Worker variables, so these files point to /contact instead.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = join(root, 'apps/web/dist');

// content.ts imports '@kreators/shared', which resolves from apps/web to packages/shared/src (a workspace link; Node follows the real
// path, so it is the same module as the relative imports below and Node strips its types).
const content = await import(join(root, 'apps/web/src/site/content.ts'));
// The rest of each app's story (pitch, more, steps, relationships), split from content.ts so the landing page's entry carries only taglines.
const featureCopy = await import(join(root, 'apps/web/src/site/featureCopy.ts'));
const shared = await import(join(root, 'packages/shared/src/index.ts'));
const meta = await import(join(root, 'packages/shared/src/siteMeta.ts'));
// The terms, privacy, refunds and pricing words, the same data Policy.tsx draws, so the static copy holds what the page says.
const policy = await import(join(root, 'apps/web/src/site/policyText.ts'));
// Each app's How it works (shown folded on its public page), and the question bank (llms-full.txt only: no page shows it).
const help = await import(join(root, 'packages/shared/src/help.ts'));
// The glossary is its own subpath (@kreators/shared/terms), out of the barrel, so the shared chunk stays small.
const { TERMS, termGroups } = await import(join(root, 'packages/shared/src/terms.ts'));
const questions = await import(join(root, 'packages/shared/src/siteQuestions.ts'));
// The apps a feature page lists under "More in this group" (Feature.tsx reads the same function), so the copy names the same six.
const { siblingsOf } = await import(join(root, 'apps/web/src/site/siblings.ts'));

const { FEATURE_TAGLINES, SITE_FEATURES } = content;
const { FEATURE_BODY, FEATURES, featuresForLifeArea, featuresForRelationship } = featureCopy;
const { BOOKS, CONSENT_PURPOSES, LEGAL_VERSION, LIFE_AREA_ORDER, LIFE_AREAS, LIVE_CALL_CENTS, LOCALE, MAX_DEVICES, MIN_AGE, MODULE_BY_KEY, MODULE_GROUP_ORDER, MODULE_GROUPS, PAYMENTS_LIVE, PLAN_CURRENCY, PLAN_DAYS, PLANS, RELATIONSHIP_BY_KEY, RELATIONSHIPS, REWARDS, SETUP_APPS_MAX, SUBPROCESSORS, BUMLING, HELP_FAQ, earningGuide, money, shopFeePercent } = shared;
const { FEATURE_PAGE_SLUGS, SITE_ANSWER, SITE_NAV, SITE_PAGES, SITE_FAQ, breadcrumbLd, booksLd, escapeHtml, faqLd, featureName, itemListLd, jsonForHtml, metaForPath, organizationLd, siteUrl, webAppLd } = meta;
const { HOW_TO } = help;
const { PRICING_FINE_PRINT, PRIVACY_TEXT, REFUNDS_TEXT, TERMS_TEXT, pricingCards } = policy;

const failures = [];
const fail = (msg) => failures.push(msg);
const stop = () => {
  if (!failures.length) return;
  for (const f of failures) console.error(`build-static: ${f}`);
  process.exit(1);
};

const ORIGIN = siteUrl(process.env.SITE_URL);
const abs = (path) => `${ORIGIN}${path}`;

// ---------------------------------------------------------------------------
// 2. The feature pages and the site's list agree.
// ---------------------------------------------------------------------------
const appSlugs = FEATURE_PAGE_SLUGS.filter((s) => s !== 'books');
const siteKeys = SITE_FEATURES.map((m) => m.key);
{
  const a = [...appSlugs].sort();
  const b = [...siteKeys].sort();
  if (a.length !== new Set(a).size) fail('FEATURE_PAGE_SLUGS names an app twice.');
  if (a.join(',') !== b.join(',')) {
    const missing = b.filter((k) => !a.includes(k));
    const extra = a.filter((k) => !b.includes(k));
    fail(`FEATURE_PAGE_SLUGS (less books) does not equal SITE_FEATURES. Missing: ${missing.join(', ') || 'none'}. Extra: ${extra.join(', ') || 'none'}.`);
  }
  for (const s of appSlugs) if (!FEATURES[s] || !MODULE_BY_KEY[s]) fail(`No FEATURES entry or module for /features/${s}.`);
  // Each public app page draws its How it works from HOW_TO (Feature.tsx), and the static copy writes the same steps.
  for (const s of appSlugs) if (!HOW_TO[s]?.steps?.length) fail(`No HOW_TO steps for /features/${s}.`);
  for (const n of SITE_NAV) if (!metaForPath(n.path)) fail(`SITE_NAV names ${n.path}, which is no stable page.`);
  // A tagline with no story, or a story with no tagline, would quietly drop an app from one of the two.
  const tags = Object.keys(FEATURE_TAGLINES).sort().join(',');
  const bodies = Object.keys(FEATURE_BODY).sort().join(',');
  if (tags !== bodies) fail(`FEATURE_TAGLINES (content.ts) and FEATURE_BODY (featureCopy.ts) name different apps: ${tags} against ${bodies}.`);
}
stop();

// The books' chapters live beside the Books page (apps/web/src/site/Books.tsx, a TSX file Node cannot load), so they are read from
// its text: the BOOK_CHAPTERS object, each book's slug and its list of single-quoted titles.
function readChapters() {
  const src = readFileSync(join(root, 'apps/web/src/site/Books.tsx'), 'utf8');
  const start = src.indexOf('export const BOOK_CHAPTERS');
  const end = start < 0 ? -1 : src.indexOf('\n};', start);
  if (start < 0 || end < 0) {
    fail('BOOK_CHAPTERS not found in apps/web/src/site/Books.tsx.');
    return {};
  }
  const body = src.slice(start, end);
  const out = Object.create(null);
  for (const m of body.matchAll(/'([a-z0-9-]+)':\s*\[([\s\S]*?)\]/g)) {
    out[m[1]] = [...m[2].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((t) => t[1].replace(/\\'/g, "'"));
  }
  for (const b of BOOKS) if (!out[b.slug]?.length) fail(`No chapters read for the book ${b.slug}.`);
  return out;
}
const CHAPTERS = readChapters();
stop();

// ---------------------------------------------------------------------------
// Shared words.
// ---------------------------------------------------------------------------
const APP_COUNT = appSlugs.length;
const NOT_YET = !PAYMENTS_LIVE;
const planPrice = (p) => money(p.priceCents, PLAN_CURRENCY);
const plans = Object.values(PLANS);
const fromPrice = `${planPrice(plans.reduce((a, b) => (b.priceCents < a.priceCents ? b : a)))} for ${PLAN_DAYS} days`;
const liveCall = money(LIVE_CALL_CENTS, PLAN_CURRENCY);
/** A small count as a word ("five"), as the typed sentences always said it; past ten, digits. So a limit in shared changes these files too. */
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const countWord = (n) => NUMBER_WORDS[n] ?? shared.formatCount(n);
/** "Remember which link brought me" -> "remember which link brought me", for a name inside a sentence. */
const lowerFirst = (t) => `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
/** The apps a relationship lists on /7rp that have a page of their own. */
const appsFor = (key) => featuresForRelationship(key).filter((m) => appSlugs.includes(m.key));

/** The apps of each group, in the one group order and the site's order inside it. */
const appGroups = MODULE_GROUP_ORDER.map((g) => ({ group: g, name: MODULE_GROUPS[g], slugs: appSlugs.filter((s) => MODULE_BY_KEY[s].group === g) })).filter(
  (g) => g.slugs.length > 0,
);
if (appGroups.reduce((n, g) => n + g.slugs.length, 0) !== APP_COUNT) fail('An app sits in no listed group.');

const bookCost = (() => {
  const costs = BOOKS.map((b) => REWARDS.find((r) => r.key === b.rewardKey)?.cost);
  if (costs.some((c) => typeof c !== 'number')) return null;
  return new Set(costs).size === 1 ? costs[0] : null;
})();

/** "Written by X | Published by Y" -> "Written by X, published by Y"; "Written & Published by X" -> "Written and published by X". */
const publisherLine = (s) =>
  s
    .replace(/\s*\|\s*/g, ', ')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/(, | and )Published/g, '$1published');
stop();

// ---------------------------------------------------------------------------
// 1. The pages.
// ---------------------------------------------------------------------------
const indexPath = join(dist, 'index.html');
const indexBytes = readFileSync(indexPath);
const indexHash = createHash('sha256').update(indexBytes).digest('hex');
const index = indexBytes.toString('utf8');

/** The lines a page must keep exactly: every script with a src and every modulepreload. */
const fixedLines = (html) => [...html.matchAll(/<script\b[^>]*\bsrc=[^>]*>|<link\b[^>]*\bmodulepreload\b[^>]*>/g)].map((m) => m[0]);
const indexFixed = fixedLines(index);
if (!indexFixed.some((l) => l.includes('<script'))) fail('dist/index.html has no <script src>; is this a vite build?');
if (/property="og:url"/.test(index)) fail('dist/index.html carries og:url; the shell names none, and each page writes its own beside the canonical.');

/** Replace the one match of `pattern` (a RegExp, no g flag) or stop. */
function replaceOnce(html, pattern, replacement, label) {
  const all = html.match(new RegExp(pattern.source, `${pattern.flags.replace('g', '')}g`)) ?? [];
  if (all.length !== 1) {
    fail(`${label}: expected one match in dist/index.html, found ${all.length}.`);
    return html;
  }
  return html.replace(pattern, () => replacement);
}

const ldBlock = (value) => `<script type="application/ld+json">${jsonForHtml(value)}</script>`;
const p = (text) => `<p>${escapeHtml(text)}</p>`;
const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const ol = (items) => `<ol>${items.map((i) => `<li>${i}</li>`).join('')}</ol>`;
const link = (path, text) => `<a href="${escapeHtml(path)}">${escapeHtml(text)}</a>`;
const h2 = (text) => `<h2>${escapeHtml(text)}</h2>`;

const trailHome = { name: 'kreators.app', path: '/' };
const trailFeatures = { name: 'Features', path: '/features' };

/**
 * Part 5's table: /features an ItemList and its trail, a feature page its trail, /features/books its books, /pricing the WebApplication, the
 * rest nothing. WebSite and the full Organization live on `/` (the Worker writes them). A block that points at `#organization` brings an
 * Organization with the names and addresses only (no business field: those are Worker variables), so the reference resolves on this page.
 */
function jsonLdFor(page) {
  const blocks = [];
  if (page.path === '/features') {
    blocks.push(itemListLd(ORIGIN, appSlugs.map((s) => ({ name: featureName(s), path: `/features/${s}` }))));
    blocks.push(breadcrumbLd(ORIGIN, [trailHome, trailFeatures]));
  } else if (page.path === '/features/books') {
    const books = booksLd(ORIGIN).map(({ '@context': _c, ...rest }) => rest);
    blocks.push({ '@context': 'https://schema.org', '@graph': books });
    blocks.push(breadcrumbLd(ORIGIN, [trailHome, trailFeatures, { name: featureName('books'), path: page.path }]));
  } else if (page.path.startsWith('/features/')) {
    const slug = page.path.slice('/features/'.length);
    blocks.push(breadcrumbLd(ORIGIN, [trailHome, trailFeatures, { name: featureName(slug), path: page.path }]));
  } else if (page.path === '/help') {
    // The public Help (2026-11-29) shows the fair questions and how the app is used. Its FAQPage holds the second list only: the fair questions
    // are marked up once, on `/` (the Worker's), since a search engine wants one marked copy of a question on a site.
    blocks.push(faqLd(HELP_FAQ));
    blocks.push(breadcrumbLd(ORIGIN, [trailHome, { name: 'Help', path: '/help' }]));
  } else if (page.path === '/pricing') {
    // Part 5's table: /pricing carries WebApplication for its offers. The fair questions (FAQPage) are drawn on `/`, which the Worker
    // writes; FAQ data must match what the page shows, and /pricing does not show them.
    blocks.push(webAppLd(ORIGIN));
  }
  if (blocks.some((b) => JSON.stringify(b).includes(`${ORIGIN}/#organization`))) blocks.unshift(organizationLd(ORIGIN, {}));
  return blocks;
}

/**
 * What a page says, as parts a reader that runs no script can read: the <noscript> (HTML) and the page's .md file are both written from
 * these, so the two never differ. A part is [kind, ...]: ['h1'|'h2'|'h3', text], ['p', runs], ['ul'|'ol', [runs, ...]],
 * ['table', { label, head, rows }], ['section', id, parts] and ['nav']. A run is a string, { link, text } or { strong }.
 */
const L = (path, text) => ({ link: path, text });

/** "14 November 2026": the day a version came in, as the policy pages write it (legalBits' versionDate, in the site's locale). */
const versionDate = (version = LEGAL_VERSION) => new Date(`${version}T00:00:00Z`).toLocaleDateString(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });

/** A policy's blocks (policyText.ts) as parts. The two parts drawn from the business's own details point to /contact, as this file always does. */
function policyParts(blocks) {
  const out = [];
  for (const b of blocks) {
    if ('h' in b) out.push(['h2', b.h]);
    else if ('p' in b) out.push(['p', b.p]);
    else if ('bullets' in b) out.push(['ul', b.bullets]);
    else if ('grid' in b) out.push(['table', b.grid]);
    else if (b.slot === 'who') out.push(['p', ['Who runs kreators.app, its address and how to reach us about your data are on the ', L('/contact', 'contact page'), '.']]);
    else if (b.slot === 'grievance') out.push(['p', ['Our Grievance Officer for India is named on the ', L('/contact', 'contact page'), '.']]);
  }
  return out;
}

/** The app pages a feature page lists under "More in this group" (Feature.tsx): the same group, less itself, by siblingsOf. */
const othersInGroup = (slug) => (MODULE_BY_KEY[slug] ? siblingsOf(SITE_FEATURES, MODULE_BY_KEY[slug]) : []);

/** The apps a pillar or an area lists on /7rp, as links to the pages that exist. */
const appLinks = (mods) => mods.filter((m) => appSlugs.includes(m.key)).map((m) => [L(`/features/${m.key}`, m.name)]);

function partsFor(page) {
  const parts = [['h1', page.h1]];
  if (page.path === '/features/books') {
    if (page.opening) parts.push(['p', [page.opening]]);
    for (const b of BOOKS) {
      const inner = [['h2', b.title], ...[b.subtitle, b.tagline, ...b.back].filter(Boolean).map((t) => ['p', [t]])];
      if (b.inside.length) inner.push(['p', [b.insideLead]], ['ul', b.inside.map((t) => [t])]);
      if (b.closing) inner.push(['p', [b.closing]]);
      inner.push(['p', ['Chapters']], ['ol', (CHAPTERS[b.slug] ?? []).map((t) => [t])]);
      parts.push(['section', b.slug, inner]);
    }
  } else if (page.path.startsWith('/features/')) {
    const slug = page.path.slice('/features/'.length);
    const copy = FEATURES[slug];
    // A page with no opening of its own leads with its head description, which names the app and kreators.app, so a passage lifted from it
    // says what it is about; the tagline and the pitch the page shows follow.
    parts.push(['p', [page.opening ?? page.description]], ['p', [copy.tagline]], ['p', [copy.pitch]]);
    if (copy.more?.length) parts.push(['ul', copy.more.map((t) => [t])]);
    // The page heads its three steps 'How <name> works' (Feature.tsx), so the copy does too.
    parts.push(['h2', `How ${page.h1} works`], ['ol', copy.steps.map((t) => [t])]);
    // How it works: the app's own steps and words, which the page shows in a fold (FeatureHowTo.tsx).
    const how = HOW_TO[slug];
    if (how) {
      parts.push(['h2', 'How it works'], ['ol', how.steps.map((t) => [t])]);
      const words = how.terms.filter((t) => TERMS[t]);
      if (words.length) parts.push(['h3', 'Words we use'], ['ul', words.map((t) => [{ strong: t }, ` ${TERMS[t]}`])]);
    }
    const serves = copy.relationships.map((k) => RELATIONSHIP_BY_KEY[k]?.name).filter(Boolean);
    // The page heads its pillar chips 'Which pillars it serves' (Feature.tsx), each a link to that pillar on /7rp, so the copy does too.
    if (serves.length) parts.push(['h2', 'Which pillars it serves'], ['ul', copy.relationships.filter((k) => RELATIONSHIP_BY_KEY[k]).map((k) => [L(`/7rp?pillar=${k}`, RELATIONSHIP_BY_KEY[k].name)])]);
    const others = othersInGroup(slug);
    if (others.length) parts.push(['h2', 'More in this group'], ['ul', others.map((m) => [L(`/features/${m.key}`, m.name)])]);
    parts.push(['p', [L('/features', 'All features')]]);
  } else {
    parts.push(['p', [page.opening ?? page.description]]);
    if (page.path === '/features') {
      for (const g of appGroups) {
        parts.push(['h2', g.name], ['ul', g.slugs.map((s) => [L(`/features/${s}`, featureName(s)), `: ${FEATURES[s].tagline}`])]);
      }
      parts.push(['p', [L('/features/books', featureName('books'))]]);
    } else if (page.path === '/7rp') {
      parts.push(['ul', RELATIONSHIPS.map((r) => [`${r.name}. ${r.character}, ${r.role}. ${r.question}`])]);
      // Each pillar's apps, then the five areas of life, as the page lists them.
      for (const r of RELATIONSHIPS) {
        const apps = appLinks(featuresForRelationship(r.key));
        parts.push(['h2', `Apps for ${r.name}`], ...(apps.length ? [['ul', apps]] : []));
      }
      parts.push(['h2', 'The five areas of life']);
      for (const k of LIFE_AREA_ORDER) {
        const a = LIFE_AREAS[k];
        const apps = appLinks(featuresForLifeArea(k));
        parts.push(['h3', a.name], ['p', [a.blurb]], ...(apps.length ? [['ul', apps]] : []));
      }
      // The book card under the list (SevenRP.tsx): where the seven come from.
      const book = BOOKS.find((b) => b.slug === 'the-relationship-method');
      if (book) parts.push(['h2', 'The book'], ['p', [L(`/features/books#${book.slug}`, book.title), `: where the seven relationships come from, by ${book.author}.`]]);
    } else if (page.path === '/pricing') {
      parts.push(['ul', pricingCards().map(([name, price, blurb]) => [`${name}: ${price}. ${blurb}`])]);
      parts.push(['h2', 'The fine print'], ['ul', [...PRICING_FINE_PRINT.map((t) => [t]), ['See also ', L('/refunds', 'Refunds'), '.']]]);
    } else if (page.path === '/subprocessors') {
      parts.push(['p', [`Version ${LEGAL_VERSION}, last changed ${versionDate()}.`]]);
      parts.push(['ul', SUBPROCESSORS.map((x) => [`${x.name}: ${x.does}. Data: ${x.data}. Where: ${x.where}. When: ${x.when}.`])]);
    } else if (page.path === '/terms' || page.path === '/privacy') {
      parts.push(['p', [`Version ${LEGAL_VERSION}, in force from ${versionDate()}.`]], ...policyParts(page.path === '/terms' ? TERMS_TEXT : PRIVACY_TEXT));
    } else if (page.path === '/refunds') {
      parts.push(...policyParts(REFUNDS_TEXT));
    } else if (page.path === '/help') {
      // The page's parts in its order (site/PublicHelp.tsx): the fair questions, how the app is used, each app's first step with a link to
      // the rest, the words by group, and how to reach the team. The invite question shows on the page only while joining is by invite, a
      // live read, so it is left out here as on the home's copy.
      parts.push(['h2', 'Fair questions'], ...SITE_FAQ.flatMap((f) => [['h3', f.q], ['p', [f.a]]]));
      parts.push(['h2', 'Using kreators.app'], ...HELP_FAQ.flatMap((f) => [['h3', f.q], ['p', [f.a]]]));
      parts.push(['h2', 'How each app works']);
      for (const g of appGroups) parts.push(['h3', g.name], ['ul', g.slugs.map((s) => [L(`/features/${s}`, featureName(s)), `: ${HOW_TO[s]?.steps?.[0] ?? FEATURES[s].tagline}`])]);
      parts.push(['h2', 'Words we use']);
      for (const g of termGroups()) parts.push(['h3', g.name], ['ul', g.terms.map(([word, meaning]) => [{ strong: word }, ` ${meaning}`])]);
      parts.push(['h2', 'Talk to the team'], ['p', ['A person answers. Once you have an account, write from Help inside the app and the reply lands in your Inbox. Before that, the ', L('/contact', 'contact page'), ' says how to reach us.']]);
    }
  }
  parts.push(['nav']);
  return parts;
}

/** The home's words as the Worker writes its summary (routes/go.ts): its opening, the About paragraph and the fair questions. For dist/index.md only. */
function homeParts() {
  const m = metaForPath('/');
  return [['h1', m.h1], ['p', [m.opening ?? m.description]], ['p', [SITE_ANSWER.about]], ['h2', 'Fair questions'], ...SITE_FAQ.flatMap((f) => [['h3', f.q], ['p', [f.a]]]), ['nav']];
}

const runHtml = (r) => (typeof r === 'string' ? escapeHtml(r) : 'link' in r ? link(r.link, r.text) : `<strong>${escapeHtml(r.strong)}</strong>`);
const runsHtml = (rs) => rs.map(runHtml).join('');

function htmlOf(parts) {
  return parts
    .map((x) => {
      const [kind] = x;
      if (kind === 'h1' || kind === 'h2' || kind === 'h3') return `<${kind}>${escapeHtml(x[1])}</${kind}>`;
      if (kind === 'p') return `<p>${runsHtml(x[1])}</p>`;
      if (kind === 'ul') return ul(x[1].map(runsHtml));
      if (kind === 'ol') return ol(x[1].map(runsHtml));
      if (kind === 'table') {
        const t = x[1];
        const head = `<tr>${t.head.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>`;
        const rows = t.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
        return `<table><caption>${escapeHtml(t.label)}</caption>${head}${rows}</table>`;
      }
      if (kind === 'section') return `<section id="${escapeHtml(x[1])}">${htmlOf(x[2])}</section>`;
      if (kind === 'nav') return `<nav aria-label="Footer">${ul(SITE_NAV.map((n) => link(n.path, n.name)))}</nav>`;
      fail(`Unknown part ${kind}.`);
      return '';
    })
    .join('');
}

/** What the page says, as plain HTML, for a reader that runs no script. */
function noscriptFor(page) {
  return `<noscript>${htmlOf(partsFor(page))}</noscript>`;
}

/** Markdown text with nothing that would start a link, an emphasis or a heading of its own. */
const mdText = (t) => String(t).replace(/\\/g, '\\\\').replace(/([*_`[\]<>])/g, '\\$1');
const runMd = (r) => (typeof r === 'string' ? mdText(r) : 'link' in r ? `[${mdText(r.text)}](${abs(r.link)})` : `**${mdText(r.strong)}**`);
const runsMd = (rs) => rs.map(runMd).join('');
const cellMd = (t) => mdText(t).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

/** The same parts as Markdown, with the page's own address under its title, so a reader of the file knows where the page is. */
function mdOf(parts, url) {
  const out = [];
  for (const x of parts) {
    const [kind] = x;
    if (kind === 'h1') out.push(`# ${mdText(x[1])}`, `Source: ${url}`);
    else if (kind === 'h2') out.push(`## ${mdText(x[1])}`);
    else if (kind === 'h3') out.push(`### ${mdText(x[1])}`);
    else if (kind === 'p') out.push(runsMd(x[1]));
    else if (kind === 'ul') out.push(x[1].map((r) => `- ${runsMd(r)}`).join('\n'));
    else if (kind === 'ol') out.push(x[1].map((r, i) => `${i + 1}. ${runsMd(r)}`).join('\n'));
    else if (kind === 'table') {
      const t = x[1];
      out.push(`${cellMd(t.label)}:`, [`| ${t.head.map(cellMd).join(' | ')} |`, `|${t.head.map(() => '---|').join('')}`, ...t.rows.map((r) => `| ${r.map(cellMd).join(' | ')} |`)].join('\n'));
    } else if (kind === 'section') out.push(mdOf(x[2], url).replace(/^Source: .*\n\n/m, ''));
    else if (kind === 'nav') out.push(`More on the site: ${SITE_NAV.map((n) => `[${mdText(n.name)}](${abs(n.path)})`).join(', ')}`);
  }
  return `${out.join('\n\n')}\n`;
}

/** Where a page's .md file is served: /features/agency -> /features/agency.md, the home -> /index.md. */
const mdPath = (path) => (path === '/' ? '/index.md' : `${path}.md`);

function pageHtml(page) {
  const url = page.path === '/' ? `${ORIGIN}/` : abs(page.path);
  const title = escapeHtml(page.title);
  const desc = escapeHtml(page.description);
  let html = index;
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`, 'title');
  html = replaceOnce(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${desc}" />`, 'meta description');
  html = replaceOnce(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`, 'og:title');
  html = replaceOnce(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${desc}" />`, 'og:description');
  html = replaceOnce(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${escapeHtml(abs('/og.png'))}" />`, 'og:image');
  const head = [`<meta property="og:url" content="${escapeHtml(url)}" />`, `<link rel="canonical" href="${escapeHtml(url)}" />`, ...jsonLdFor(page).map(ldBlock)].map((l) => `    ${l}`).join('\n');
  html = replaceOnce(html, /<\/head>/, `${head}\n  </head>`, '</head>');
  html = replaceOnce(html, /<div id="root"><\/div>/, `<div id="root"></div>\n    ${noscriptFor(page)}`, '<div id="root"></div>');
  if (fixedLines(html).join('\n') !== indexFixed.join('\n')) fail(`${page.path}: a <script src> or modulepreload line changed.`);
  return html;
}

/** Where Cloudflare's default html_handling finds a route's file: /features -> features.html, /features/agency -> features/agency.html. */
const fileFor = (path) => join(dist, `${path.slice(1)}.html`);

const WORKER_OWNS = new Set(['/', '/events']);
const outputs = [];
/** The plain-text copy of each page (dist/<path>.md), and of the home, whose HTML the Worker writes; /events lists live events, so it has none. */
const mdFiles = [[join(dist, 'index.md'), mdOf(homeParts(), `${ORIGIN}/`)]];
const hasMd = new Set(['/']);
for (const page of SITE_PAGES) {
  if (WORKER_OWNS.has(page.path)) continue;
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(page.path)) {
    fail(`${page.path}: not a path this generator can write.`);
    continue;
  }
  if (!page.description) fail(`${page.path}: no description.`);
  outputs.push([fileFor(page.path), pageHtml(page)]);
  mdFiles.push([join(dist, mdPath(page.path).slice(1)), mdOf(partsFor(page), abs(page.path))]);
  hasMd.add(page.path);
}

// ---------------------------------------------------------------------------
// 5. The store apps' asset links (docs/store-porting.md). Written only from values set in the build's environment, never invented, and
// nothing at all while they are unset: the Worker then answers /.well-known/* with a real 404 (wellKnown in apps/api/src/index.ts), which a
// store's check reads as "no link yet", never a broken file. Neither value is a secret (both files are public by design).
// ---------------------------------------------------------------------------
const wellKnownFiles = [];
const wellKnownRules = [];
{
  const env = (k) => (process.env[k] ?? '').trim();
  const inPublic = (name) => existsSync(join(root, 'apps/web/public/.well-known', name));
  const pkg = env('ANDROID_PACKAGE_NAME');
  const certs = env('ANDROID_CERT_SHA256');
  if (pkg || certs) {
    if (!pkg || !certs) fail('ANDROID_PACKAGE_NAME and ANDROID_CERT_SHA256 go together: set both, or neither.');
    else if (!/^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(pkg)) fail(`ANDROID_PACKAGE_NAME "${pkg}" is not an Android package name (like app.example.twa).`);
    else {
      // Each fingerprint as Play Console shows it (32 pairs of hex digits with colons), or the same 64 digits without them.
      const prints = certs.split(',').map((c) => c.trim()).filter(Boolean).map((c) => c.replace(/:/g, '').toUpperCase());
      const bad = prints.filter((c) => !/^[0-9A-F]{64}$/.test(c));
      if (!prints.length || bad.length) fail(`ANDROID_CERT_SHA256 holds ${bad.length ? `${bad.length} value(s) that are not a SHA-256 fingerprint` : 'no fingerprint'}: 64 hex digits each, with or without colons, commas between.`);
      else if (inPublic('assetlinks.json')) fail('apps/web/public/.well-known/assetlinks.json exists and ANDROID_PACKAGE_NAME is set: keep one source.');
      else {
        const links = [
          {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: { namespace: 'android_app', package_name: pkg, sha256_cert_fingerprints: [...new Set(prints)].map((c) => c.match(/../g).join(':')) },
          },
        ];
        wellKnownFiles.push([join(dist, '.well-known/assetlinks.json'), `${JSON.stringify(links, null, 2)}\n`]);
      }
    }
  }
  const team = env('APPLE_TEAM_ID');
  const bundle = env('IOS_BUNDLE_ID');
  if (team || bundle) {
    if (!team || !bundle) fail('APPLE_TEAM_ID and IOS_BUNDLE_ID go together: set both, or neither.');
    else if (!/^[A-Z0-9]{10}$/.test(team)) fail(`APPLE_TEAM_ID "${team}" is not an Apple team ID (ten capital letters and digits).`);
    else if (!/^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(bundle)) fail(`IOS_BUNDLE_ID "${bundle}" is not a bundle ID (like app.example.ios).`);
    else if (inPublic('apple-app-site-association')) fail('apps/web/public/.well-known/apple-app-site-association exists and APPLE_TEAM_ID is set: keep one source.');
    else {
      const app = `${team}.${bundle}`;
      // Every page of the site opens in the app, but never the API, a tracked short link or a partner link (/go/, /out/), which must leave it.
      const aasa = {
        applinks: {
          details: [
            {
              appIDs: [app],
              components: [
                { '/': '/api/*', exclude: true, comment: 'the API' },
                { '/': '/go/*', exclude: true, comment: 'tracked links' },
                { '/': '/out/*', exclude: true, comment: 'partner links' },
                { '/': '/*' },
              ],
            },
          ],
        },
        webcredentials: { apps: [app] },
      };
      wellKnownFiles.push([join(dist, '.well-known/apple-app-site-association'), `${JSON.stringify(aasa, null, 2)}\n`]);
      // The file has no extension. The Worker runs first for /.well-known/* and gives it this type itself; the rule holds it if that ever changes.
      wellKnownRules.push('/.well-known/apple-app-site-association\n  Content-Type: application/json');
    }
  }
}
stop();

// Each plain-text copy names its page as the canonical one in an HTTP Link header (a search engine reads rel="canonical" there for a file
// that is not HTML), so /terms.md or /features/agency.md is never listed beside its page or in its place. The asset server answers these
// files itself (no *.md in run_worker_first), so the rules go in the dist/_headers vite build copied from public/_headers, under a marker,
// so a second run replaces the block instead of adding it twice. Cloudflare reads at most 100 rules from that file.
const HEADERS_MARK = '# --- Written by scripts/seo/build-static.mjs: each plain-text copy names its page as the canonical one ---';
const headersPath = join(dist, '_headers');
let headersText = '';
if (!existsSync(headersPath)) fail('dist/_headers is missing: vite build copies it from apps/web/public/_headers.');
else {
  const base = readFileSync(headersPath, 'utf8').split(HEADERS_MARK)[0].trimEnd();
  const rules = [...[...hasMd].map((p) => `${mdPath(p)}\n  Link: <${p === '/' ? `${ORIGIN}/` : abs(p)}>; rel="canonical"`), ...wellKnownRules];
  headersText = `${base}\n\n${HEADERS_MARK}\n${rules.join('\n')}\n`;
  const count = headersText.split('\n').filter((l) => /^(?:\/|https?:\/\/)/.test(l)).length;
  if (count > 100) fail(`dist/_headers would hold ${count} rules; Cloudflare reads at most 100.`);
}
stop();

/** llms.txt links to a page's .md copy where there is one, else to the page itself. */
const llmsLink = (path) => abs(hasMd.has(path) ? mdPath(path) : path);

// ---------------------------------------------------------------------------
// 3. robots.txt, llms.txt, llms-full.txt (part 4 of the kit).
// ---------------------------------------------------------------------------
const DISALLOW = [
  '/api/',
  '+/api/public/',
  '/api/public/agency/',
  '/api/public/contracts/',
  '/api/public/invoices/',
  '/api/public/team-link/',
  '/api/public/calendar/',
  '/api/public/certificates/',
  '/api/public/coach-join/',
  '/api/public/invite/',
  '/api/public/unsubscribe/',
  '/api/public/waitlist',
  '/go/', '/out/', '/a/', '/i/', '/k/', '/d/', '/t/', '/c/',
  '/unsubscribe/', '/join/', '/coach/join/',
  '/signin', '/signup', '/forgot', '/onboarding', '/session', '/vibe-check',
  '/home', '/today', '/tower', '/you', '/inbox', '/insights', '/plans', '/rewards', '/library', '/manage', '/admin', '/internal/',
  '/leaderboard', '/tables', '/school', '/work', '/army', '/win', '/agency', '/community', '/run', '/club', '/party', '/bond', '/circles',
  '/cards', '/life', '/journal', '/reviews', '/mindful', '/fitness', '/wellbeing', '/mood', '/sleep', '/stress', '/coaching',
  '/companion', '/discover', '/shop', '/profile', '/finance', '/fund', '/tv', '/knowledge', '/tools', '/store', '/apps', '/search',
  '/time-blocks', '/realm/', '/resources$', '/studio', '/book$', '/*?add=',
];
const rules = ['Allow: /', ...DISALLOW.map((r) => (r.startsWith('+') ? `Allow: ${r.slice(1)}` : `Disallow: ${r}`))].join('\n');
const robots = `# robots.txt for kreators.app
# Written by scripts/seo/build-static.mjs at build time (docs/aeo-kit.md, part 4).
# A crawler follows only the group that names it, else the * group,
# so each group repeats the same Disallow lines.

# Group 1: model training crawlers and training tokens.
# Allowed as written. This is the founder's choice:
# to opt out of training, change "Allow: /" to "Disallow: /" here.
# A crawler not named here follows group 2.
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
${rules}

# Group 2: search and answer engines, and everyone else.
User-agent: Googlebot
User-agent: Bingbot
User-agent: Applebot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: *
${rules}

Sitemap: ${abs('/sitemap.xml')}
`;

const relationshipNames = RELATIONSHIPS.map((r) => r.name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1');
const pricingLine = `Using the daily game and every app costs nothing. Three things cost money. The Shop takes ${shopFeePercent()} of each sale, typing to the assistant needs a plan from ${fromPrice}, and an optional live call costs ${liveCall}.${NOT_YET ? ' Plans and the live call are not on sale yet.' : ''}`;
/** "three" -> "Three", for a count that opens a line. */
const capitalWord = (t) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`;

const llms = `# kreators.app

> ${SITE_ANSWER.sentence} Courses, client work and a shop are there too, and you show only the ones you use. It runs in the browser on a phone or laptop, India first, for anyone ${MIN_AGE} or over.

Key facts:

- The seven relationships are ${relationshipNames}. Each one is a pillar with its own guide.
- 7RP is short for the 7 Relationships Pyramid. The seven stack up from ${RELATIONSHIPS[0].name.toLowerCase()} at the base, each one holding up the one above. And each pillar is its own pyramid, from a foundation down to today’s task.
- The five areas of life always go in this order, since each one holds up the next: ${shared.LIFE_AREA_ORDER.join(', ')}.
- Each day you check in, do one small act and tick one task, which takes a few minutes.
- There are ${APP_COUNT} apps in ${countWord(appGroups.length)} groups. You start with a few on, and you can show or hide any of them in one tap.
- ${pricingLine}
${NOT_YET ? '- Points already work. Money checkout runs in test mode until payments are switched on.\n' : ''}- While the team has Invite only on, a new account needs an invite code, or a place from the waitlist.
- Your journal and wellbeing are never shown to brands, staff, the leaderboard or Club selection.
- The name is written kreators.app, all lowercase, with the dot. It’s built in India by BrandingBum, and its founder is ${shared.BOOK_AUTHOR}.

## Start here

- [Home](${llmsLink('/')}): What kreators.app is, who it’s for, and the fair questions.
- [Features](${llmsLink('/features')}): Every app, grouped by what it’s for, with a page each.
- [7RP: the 7 Relationships Pyramid](${llmsLink('/7rp')}): The seven relationships, each with its guide and the apps that serve it, plus the five areas of life.
- [Pricing](${llmsLink('/pricing')}): What’s free, and the three things that cost money.
- [Help](${llmsLink('/help')}): Answers to the questions people ask first, how each app works and the words the app uses.
- [Events](${abs('/events')}): Public events you can join, in person or online.
- [Explore](${llmsLink('/explore')}): Browse what’s open now, like content rewards, paid work and events.
- [Books](${llmsLink('/features/books')}): ${capitalWord(countWord(BOOKS.length))} books by the founder, ${shared.BOOK_AUTHOR}, each with a free course.
- [Full text for models](${abs('/llms-full.txt')}): Everything on this list in one plain-text file.

Most links in this file open a page’s words as plain text, and each one starts with the address of its page.

${appGroups
  // Each note is the page's own head description ("Party on kreators.app: …"), so it says what the link holds; /features keeps the taglines.
  .map((g) => `## Apps: ${g.name}\n\n${g.slugs.map((s) => `- [${featureName(s)}](${llmsLink(`/features/${s}`)}): ${metaForPath(`/features/${s}`)?.description ?? FEATURES[s].tagline}`).join('\n')}`)
  .join('\n\n')}

## Policies

- [Terms of use](${llmsLink('/terms')}): The terms in plain words, including that you must be ${MIN_AGE} or over and what points are.
- [Privacy](${llmsLink('/privacy')}): What we keep and why, your rights under India’s DPDP Act 2023, and EU and UK rights.
- [Refunds](${llmsLink('/refunds')}): Money goes back the way you paid, through Razorpay.
- [Contact](${llmsLink('/contact')}): The team, and the Grievance Officer for India.
- [Subprocessors](${llmsLink('/subprocessors')}): Companies that handle personal data, what they do and where.

## Optional

- [Copyright](${llmsLink('/copyright')}): Send a notice or a counter-notice.
- [Licences](${llmsLink('/licences')}): The open-source parts the app is built on.
`;

/**
 * One app for llms-full.txt: what its page says (tagline, pitch, more), the page's address so a passage can be cited, the relationships it
 * serves, the page's How it goes and the app's own How it works (HOW_TO, which the page shows folded). Only the public app pages are walked,
 * so the team's keys in HOW_TO (manage, admin and the rest) are never printed.
 */
const appLine = (s) => {
  const c = FEATURES[s];
  const lines = [`- ${featureName(s)}: ${[c.tagline, c.pitch, ...(c.more ?? [])].join(' ')}`, `  - Page: ${abs(`/features/${s}`)}`];
  const serves = c.relationships.map((k) => RELATIONSHIP_BY_KEY[k]?.name).filter(Boolean);
  if (serves.length) lines.push(`  - Serves: ${serves.join(', ')}.`);
  lines.push(`  - How it goes: ${c.steps.map((t, i) => `${i + 1}. ${t}`).join(' ')}`);
  const how = HOW_TO[s]?.steps ?? [];
  if (how.length) lines.push('  - How it works:', ...how.map((t, i) => `    ${i + 1}. ${t}`));
  return lines.join('\n');
};
/** A policy's words for llms-full.txt: its Markdown with the headings a level down and the escapes off again, plain text like the rest of
 * that file (a table cell's | stays escaped, so its table still reads). */
const policyPlain = (blocks, url) =>
  mdOf(policyParts(blocks), url)
    .trim()
    .replace(/^## /gm, '#### ')
    .replace(/\\([*_`[\]<>\\])/g, '$1');

/** /pricing's own cards and fine print, so llms-full.txt and the page can never differ (the invite line needs a live read, so it is left out). */
const pricingLines = [
  ...pricingCards().map(([name, price, blurb]) => `- ${name}: ${price}. ${blurb}`),
  ...PRICING_FINE_PRINT.map((t) => `- ${t}`),
  // From the terms (Points, rewards and money), which say it in these words.
  '- Points are earned by showing up and spent inside kreators.app. They are not money and cannot be cashed out.',
];
const BOOK_NOTES = { 'the-relationship-method': 'Where the seven relationships come from.' };
const bookLines = BOOKS.map((b, i) => {
  const bits = [`${b.title}: ${b.subtitle}.`];
  if (b.tagline) bits.push(`"${b.tagline}."`);
  if (BOOK_NOTES[b.slug]) bits.push(BOOK_NOTES[b.slug]);
  if (b.publisher) bits.push(`${publisherLine(b.publisher)}.`);
  // The back cover, what is inside and the closing line, as the books page shows them.
  const more = [...b.back];
  if (b.inside.length) more.push(`${b.insideLead} ${b.inside.join('; ')}.`);
  if (b.closing) more.push(b.closing);
  more.push(`Chapters: ${(CHAPTERS[b.slug] ?? []).join('; ')}.`);
  return [`${i + 1}. ${bits.join(' ')}`, ...more.map((t) => `   ${t}`)].join('\n');
}).join('\n');

const llmsFull = `# kreators.app: the full explainer

Site: ${ORIGIN}
Short file: ${abs('/llms.txt')}

## What it is

${SITE_ANSWER.sentence} The home page leads with "Grow your work without losing your life," and sums up the day in one line: "One small act a day, for all seven. Free to start, free to stay."

${SITE_ANSWER.about}

- You don’t have to be a creator. The seven relationships are for everyone.
- It takes a few minutes a day, plus a look back each week and month if you want one.
- Prices are in rupees with GST shown before you pay, and phone numbers count as Indian unless you pick another country.

## How it starts

1. Start with a short chat. Tell Bumling what you want. You’ll see the apps that fit, and the rest stay hidden.
2. See what needs you. A second chat shows which of your relationships need work now, and builds your first pyramid.
3. Then three small things a day. Each day you check in, do one small act and tick one task. Every tick climbs your pyramid toward the reason you started.

Today it’s one task. By Sunday you can look back on the whole week, and see each month next to the one before.

## The seven relationships (pillars) and their guides

7RP is short for the 7 Relationships Pyramid, the idea kreators.app is built on. It stacks the seven relationships listed here from the bottom up, each one holding up the one above. Its page lists the apps for each: ${abs('/7rp')}

Each relationship is a pillar of your life, built as a pyramid that stands on its point. At the top is a foundation you won’t let break. Under it sit a guiding principle you live by and a value goal for how you want to feel. Then come a goal outcome you’d see when it’s real, and a project. Tasks sit at the tip, and when you tick one, the glow runs all the way up. Give a project a due day and it shows its pace: on track, slipping or behind.

${RELATIONSHIPS.map((r, i) => {
  const apps = appsFor(r.key).map((m) => featureName(m.key));
  return `${i + 1}. ${r.name}, with ${r.character}, ${r.role}. "${r.greeting}" It keeps asking: ${r.question}${apps.length ? ` Its apps: ${apps.join(', ')}.` : ''}`;
}).join('\n')}

The app’s own guide is ${BUMLING.character}, ${BUMLING.role}. The seven relationships come from ${shared.BOOK_AUTHOR}’s book ${BOOKS[0].title}.

## The five areas of life

Always in this order, since each one holds up the next:

${LIFE_AREA_ORDER.map((k, i) => `${i + 1}. ${LIFE_AREAS[k].name}: ${lowerFirst(LIFE_AREAS[k].blurb)}`).join('\n')}

The Life app scores each one from what you already log, and nobody else sees the scores.

## Five villains, and what the app does about them

- The Grind: one more video, one more hour. It takes your sleep first. Go to bed. The edit can wait till morning. Your routine starts from how your day really goes, and your daily brief tells you when your sleep starts to slip (Daily, Life, Sleep, Mindfulness).
- The Scatter: ten apps, ten logins, and nothing talks to anything. Log in once, not once for every app. Your clients and your money sit in the same place you learn (Agency, School, Work, Shop, Finance).
- The Silence: you work alone. You don’t have to. Sit at a small table with people near you, or join a run club (Circles, Kreators Run, Party, Community, Games, Coaching).
- The Drift: goals sit in a note you never open. Hang each goal on a pillar and break it down to one task for today. That’s how the big goal moves (Pillars, Discover, Reviews, Journal).
- The Squeeze: money comes late, or not at all. Apply for paid gigs and say yes to brand campaigns. Win pays points for views a reviewer checked, Agency writes your GST invoices, and Finance shows who still owes you (Army, Agency, Shop, Win, Finance).

## The apps

${APP_COUNT} apps in ${countWord(appGroups.length)} groups, and you start with only a few on. The setup chat shows up to ${countWord(SETUP_APPS_MAX)} that fit what you tell it and hides the rest. Showing or hiding an app later takes one tap, and nothing you made is deleted.

${appGroups.map((g) => `### ${g.name}\n\n${g.slugs.map(appLine).join('\n')}`).join('\n\n')}

## Words kreators.app uses

These are the words the app’s Help lists under Words we use.

${termGroups()
  .map((g) => `### ${g.name}\n\n${g.terms.map(([word, meaning]) => `- ${word}: ${meaning}`).join('\n')}`)
  .join('\n\n')}

## How you earn xp and points

Here’s what pays, as the app’s own earning guide says it.

${earningGuide()
  .map((g) => `### ${g.title}\n\n${g.lines.map((l) => `- ${l.what}: ${l.pays}. ${l.how}`).join('\n')}`)
  .join('\n\n')}

## Pricing

${pricingLines.join('\n')}

## For brands and agencies

Pay for views that are checked, not claimed. ${content.BRAND_PITCH.pitch}

## Events

${metaForPath('/events')?.opening ?? metaForPath('/events')?.description ?? ''} The list: ${abs('/events')}

## Joining

You need to be ${MIN_AGE} or older. Sign-up asks for your date of birth and a phone number, and neither is ever shown to anyone else. You can stay signed in on up to ${countWord(MAX_DEVICES)} devices at once, and signing in on one more signs out the oldest.

While the team has Invite only on, a new account needs an invite code. Each code works once, for one account. If you don’t have one, join the waitlist, and we’ll email your invite when we can let you in.

## Questions people ask

${questions
  .siteQuestions(ORIGIN)
  .map((g) => `### ${g.title}\n\n${g.questions.map((x) => `Q: ${x.q}\nA: ${x.a}`).join('\n\n')}`)
  .join('\n\n')}

## Fair questions

${SITE_FAQ.map((f) => `Q: ${f.q}\nA: ${f.a}`).join('\n\n')}

## The books

${shared.BOOK_AUTHOR}, the founder of kreators.app, wrote ${countWord(BOOKS.length)} books. He left college to live as a monk and came back with this idea: seven relationships make a life. Each book has a free course in School, and every lesson names the chapter it comes from. Where we add a tip of our own, the lesson says so. You can’t buy the books with money on the site yet${bookCost ? `, but you can reserve each one for ${shared.formatCount(bookCost)} points in Rewards` : ''}.

${bookLines}

## Privacy and safety

- Your journal and wellbeing are never shown to brands, staff, the leaderboard or Club selection.
- We never use what you write to train AI models.
- We do not sell your personal information, and we do not share it for advertising on other sites. There are no third-party advertising trackers.
- In India, under the Digital Personal Data Protection Act 2023, you are the data principal and we are the data fiduciary. You can ask for a summary of your data, fix it, erase it, take back a consent, name someone to act for you, and complain to the Grievance Officer and then the Data Protection Board of India.
- ${countWord(CONSENT_PURPOSES.length).replace(/^./, (ch) => ch.toUpperCase())} privacy choices start as no: ${CONSENT_PURPOSES.map((x) => lowerFirst(x.name)).join('; ')}.
- Wellbeing tools are not medical care, a diagnosis or a treatment. Money tools are not financial, tax or investment advice. Agreement templates are a starting point, not legal advice.
- The terms are a plain-language draft that a lawyer still has to review for each country.
- The terms and the privacy policy: version ${LEGAL_VERSION}, in force from ${versionDate()}.
- Companies that handle personal data (the full list: ${abs('/subprocessors')}):
${SUBPROCESSORS.map((x) => `  - ${x.name}: ${x.does}. Where: ${x.where}.`).join('\n')}
- Refunds go back the way you paid, by UPI, card or bank, through Razorpay. That usually takes five to seven working days from when the refund is issued.

Emergency: kreators.app cannot help in an emergency. If you might hurt yourself, call your local emergency number or go to the nearest hospital, and tell someone you trust. In India, call Tele-MANAS on 14416, day or night.

## The policies, in full

The words of the terms, the privacy page and the refunds page, as the pages show them. Who runs kreators.app and the Grievance Officer are on the contact page.

${[
  ['Terms of use', '/terms', TERMS_TEXT, true],
  ['Privacy', '/privacy', PRIVACY_TEXT, true],
  ['Refunds and cancellations', '/refunds', REFUNDS_TEXT, false],
]
  .map(([name, path, blocks, versioned]) => {
    const body = policyPlain(blocks, abs(path));
    return `### ${name}\n\n${abs(path)}${versioned ? `. Version ${LEGAL_VERSION}, in force from ${versionDate()}.` : ''}\n\n${body}`;
  })
  .join('\n\n')}

## Contact

- The business that runs kreators.app, its email and the Grievance Officer for India: ${abs('/contact')}
- Once you have an account, writing from Help inside the app is fastest, and a person answers.
`;

// Nothing is written until every check above passed.
for (const [file, html] of outputs) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
for (const [file, text] of mdFiles) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
for (const [file, text] of wellKnownFiles) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
for (const [name, text] of [
  ['robots.txt', robots],
  ['llms.txt', llms],
  ['llms-full.txt', llmsFull],
  ['_headers', headersText],
]) {
  writeFileSync(join(dist, name), text);
}

if (createHash('sha256').update(readFileSync(indexPath)).digest('hex') !== indexHash) fail('dist/index.html changed while the pages were written.');
stop();

console.log(`build-static: ${outputs.length} pages, ${mdFiles.length} plain-text copies, robots.txt, llms.txt and llms-full.txt for ${ORIGIN}`);
console.log(`build-static: /.well-known: ${wellKnownFiles.length ? wellKnownFiles.map(([f]) => f.slice(f.indexOf('.well-known'))).join(', ') : 'nothing (no store values set)'}`);
