import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { siteUrl } from '../../packages/shared/src/siteMeta.ts';

// The shell's share picture as a full address on the production origin: Open Graph wants one, and a relative /og.png shows no picture on
// some networks. The shell names no og:url, so a link to a page it serves (a creator's page, a product, an invite) is read as the address
// it was fetched from, never as the home; each page scripts/seo/build-static.mjs writes names its own, and the Worker writes its own.
function absoluteShareImage(): Plugin {
  const tag = '<meta property="og:image" content="/og.png" />';
  return {
    name: 'kreators-absolute-og-image',
    apply: 'build',
    transformIndexHtml(html) {
      if (!html.includes(tag)) throw new Error(`index.html no longer holds ${tag}; keep the two in step.`);
      const href = `${siteUrl(process.env.SITE_URL)}/og.png`.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      return html.replace(tag, `<meta property="og:image" content="${href}" />`);
    },
  };
}

// What the built index.html loads from /assets (the entry, its modulepreloads and the stylesheet), read once the files are written, so the
// service worker precaches only those (see manifestTransforms below). The worker is written later, in vite-plugin-pwa's closeBundle.
let shellLoads: Set<string> | null = null;
function readShellLoads(): Plugin {
  return {
    name: 'kreators-shell-loads',
    apply: 'build',
    writeBundle(_options, bundle) {
      const html = bundle['index.html'];
      if (html?.type !== 'asset') return;
      const text = typeof html.source === 'string' ? html.source : new TextDecoder().decode(html.source);
      shellLoads = new Set([...text.matchAll(/\b(?:src|href)="\/(assets\/[^"]+)"/g)].flatMap((m) => (m[1] ? [m[1]] : [])));
    },
  };
}

export default defineConfig({
  // The production origin a public page's canonical names (lib/usePageMeta.ts), the same one scripts/seo/build-static.mjs writes into the
  // built pages: SITE_URL at build time, else https://kreators.app. Never the host the page happens to be open on.
  define: { __SITE_URL__: JSON.stringify(siteUrl(process.env.SITE_URL)) },
  plugins: [
    react(),
    tailwindcss(),
    absoluteShareImage(),
    readShellLoads(),
    VitePWA({
      registerType: 'autoUpdate',
      // The same /registerSW.js tag, deferred, so it no longer holds the parser at the end of every page's head (it waits for load anyway).
      injectRegister: 'script-defer',
      // The icons and favicons (scripts/icons/build.mjs draws them from the logo, 2026-11-29). icon-1024.png is left out on purpose: it is
      // for a store listing, not for a device, so it is never precached.
      includeAssets: ['favicon.ico', 'favicon-16.png', 'favicon-32.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-monochrome-512.png', 'apple-touch-icon.png'],
      manifest: {
        // The installed app's identity: exactly what start_url gave it before an id was named, so every existing install stays the same app.
        id: '/today',
        name: 'kreators.app',
        short_name: 'kreators',
        description: 'A daily game for your work and the six other relationships in your life.',
        // The light page's base (app.css): a manifest cannot change with the theme. index.html and lib/theme.ts carry both themes' colours.
        theme_color: '#eceffd',
        background_color: '#eceffd',
        display: 'standalone',
        start_url: '/today',
        scope: '/',
        categories: ['productivity', 'lifestyle'],
        // A long press on the icon: the three main tabs every account has (they are locked on).
        shortcuts: [
          { name: 'Daily', url: '/today', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Home', url: '/home', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Pillars', url: '/tower', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
        ],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // Every mark inside the centre 80% circle on a full-bleed tile, for Android's shaped icons.
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          // The mark alone in white on clear, laid out as the maskable one: Android's themed icons read only its shape.
          { src: 'icon-monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // The main script is close to 2 MiB; a little room so one more screen does not stop the build.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // The service worker never answers these with the app shell: the API, the Worker's redirects, /.well-known, the files written
        // for crawlers (robots.txt, llms.txt, llms-full.txt, sitemap.xml), which must reach the network as themselves, and the password
        // reset page, whose link carries a one-time token: from the network it keeps its own Referrer-Policy: no-referrer (_headers).
        navigateFallbackDenylist: [/^\/api\//, /^\/(?:go|out)\//, /^\/\.well-known\//, /\.(?:txt|xml|md)$/, /^\/signin\/reset/],
        globPatterns: ['**/*.{js,css,html,woff2}'],
        // Precached: only what index.html loads (the entry, its modulepreloads, the stylesheet), the root files (index.html, registerSW.js,
        // theme-init.js) and the two Flex fonts; the icons and the manifest come in through includeAssets. Every other script (a screen, the
        // team's own screens) is kept the first time it is opened, by the rule below, so a screen opened before still opens offline, and a
        // release no longer makes every device download every screen again. Before (2026-11-29): 298 files, about 1.8 MB of gzip.
        manifestTransforms: [
          (entries) => {
            const loads = shellLoads;
            if (!loads?.size) throw new Error('vite.config.ts: index.html was not read before the service worker was written.');
            const manifest = entries.filter((e) => (e.url.startsWith('assets/') ? loads.has(e.url) : !e.url.startsWith('fonts/') || e.url.startsWith('fonts/google-sans-flex-')));
            const missing = [...loads].filter((url) => !manifest.some((e) => e.url === url));
            if (missing.length) throw new Error(`vite.config.ts: index.html loads files the service worker would not precache: ${missing.join(', ')}`);
            return { manifest, warnings: [] };
          },
        ],
        runtimeCaching: [
          {
            // A file under /assets/ carries its hash in its name, so a kept copy is never stale. A name the server does not have now (a file
            // of an older release, or of a newer one during a `wrangler rollback`, a version split or the seconds a deploy takes to spread)
            // is not a 404: with run_worker_first as a list, the asset server answers it with the app shell, a 200 of text/html
            // (not_found_handling; see public/_headers). Workbox keeps any 200 by default, and a page kept under a script's name would break
            // that screen on this device for 60 days once the name is real again, since an unchanged chunk keeps its name from release to
            // release. So only a 200 that is not HTML is kept (given a plugin, Workbox leaves the whole choice to it; this arrow is written
            // into sw.js as it stands, so it uses nothing from outside itself). The failed import then reloads through lazyNamed
            // (lib/lazy.ts), which waits for the newer service worker first, so the reload gets the release that is live.
            urlPattern: ({ url, sameOrigin, request }) => sameOrigin && request.mode !== 'navigate' && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'assets',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 60 },
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) =>
                    response && response.status === 200 && !(response.headers.get('Content-Type') || '').includes('text/html') ? response : null,
                },
              ],
            },
          },
        ],
      },
    }),
  ],
  build: {
    // Source maps stay off. The big libraries get their own files, which change rarely, so a new release
    // re-downloads only the app's own code and the browser keeps the rest.
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          // The shared domain model (a barrel over one file per domain) is what every screen draws from, so it is one chunk of its own,
          // cached apart from the app's screens.
          // The journal prompts (a large list of text) download only when Prompt me opens, so they are not in the shared chunk.
          if (id.includes('/packages/shared/src/journalPrompts')) return 'journal-prompts';
          if (id.includes('/packages/shared/src/agencyEmail')) return 'agency-email';
          // The value goals and projects on offer (a subpath export, text only the strategy session and the vibe check read).
          if (id.includes('/packages/shared/src/ladderChoices')) return 'ladder-choices';
          // Daily's block hints (a subpath export: a suggestion inside a block and the quiet mismatch line), read only by the grouped view
          // and the task form, both lazy; it imports the rest of shared and shared never imports it, so no cycle.
          if (id.includes('/packages/shared/src/blockHints')) return 'block-hints';
          // Content days' step lists and the breakdown rule (2026-11-12; a subpath export that imports the rest of shared and that nothing in the barrel imports, like blockHints), read by Daily's blocks.
          if (id.includes('/packages/shared/src/contentDays.ts')) return 'shared-content-days';
          // How each app works (HOW_TO, about 40 kB of text) left the barrel on 2026-11-07: help.ts is the subpath export
          // `@kreators/shared/help`, read only by the How it works card (components/HowItWorksPanel.tsx, fetched the first time a screen
          // shows the section) and the tests. It imports the rest of shared and nothing in the barrel imports it, so no cycle; the glossary
          // (TERMS) followed on 2026-11-29 as shared-terms. Before: entry 477.9 kB, first download 1,495.6 kB, shared 399.9 kB.
          if (id.includes('/packages/shared/src/help.ts')) return 'shared-help';
          // A lesson's resources (a subpath export that reads the rest of shared, like blockHints, and that nothing in the barrel imports), read only by the lazy cohort page.
          if (id.includes('/packages/shared/src/lessonResources.ts')) return 'lesson-resources';
          // Gratitude for the day's prompts (a subpath export and a leaf: it imports only types), read only by the Journal screen.
          if (id.includes('/packages/shared/src/gratitude.ts')) return 'gratitude';
          // Fitness's model (a subpath export: the movement kinds, the readers and the eating score) is a leaf (it imports only types), read by
          // the Fitness screen and Kreators Run's tool, both lazy, so it loads with them and never with the first download.
          if (id.includes('/packages/shared/src/fitness.ts')) return 'shared-fitness';
          // Close the unfinished's words (a subpath export and a leaf: it imports only types), read only by the lazy Unfinished business tab and task form.
          if (id.includes('/packages/shared/src/openBusiness.ts')) return 'shared-open';
          // The Brain dump's readers and words (2026-11-29; a subpath export and a leaf: it imports only types), read by Daily's lazy Brain dump block and Plan my week's body.
          if (id.includes('/packages/shared/src/brainDump.ts')) return 'shared-brain-dump';
          // The day in your apps' words and links (2026-11-29; a subpath export and a leaf: it imports only formatCount from core.ts, a shared-base
          // file), read only by the lazy strip on Journal and Daily (components/DayLinks.tsx).
          if (id.includes('/packages/shared/src/dayLinks.ts')) return 'shared-day-links';
          // A coach's report (a subpath export and a leaf: the section switches and the rules behind suggestions), read by the Coaching screens, both lazy.
          if (id.includes('/packages/shared/src/coachReport.ts')) return 'shared-coach';
          // Connect people's kinds and words (a subpath export and a leaf: it imports nothing), read by Admin's lazy Connect tab and the Profile card.
          if (id.includes('/packages/shared/src/connect.ts')) return 'shared-connect';
          // Joining by invite's words and readers (a subpath export and a leaf: it imports only types), read by Welcome's gate, /join, Admin's Invites and Profile, all lazy.
          if (id.includes('/packages/shared/src/invites.ts')) return 'shared-invites';
          // All tables' registry (2026-11-13; a subpath export and a leaf: it imports only the shared-base files core, dates and money),
          // read by the lazy All tables screens, a coach's and an admin's table pages and MyCoach's table switches, never the first download.
          if (id.includes('/packages/shared/src/dataTables.ts')) return 'shared-tables';
          // The public site's words for search engines (every page's title, description and opening, the fair questions, the JSON-LD
          // builders; a subpath export that imports the rest of shared and that nothing in the barrel imports, like blockHints, so no
          // cycle), read through import() by lib/usePageMeta.ts, so it loads after the first paint and never with the shared chunk.
          if (id.includes('/packages/shared/src/siteMeta.ts')) return 'shared-site-meta';
          // The line of the day (a long list of text) is a chunk of its own, which keeps the shared chunk under the 400 kB a chunk may
          // be. It must stay a leaf (lines.ts imports nothing): a split-off file that imports the rest of shared makes a cycle between
          // the two chunks and the app stops at "Cannot access before initialization" (design.ts did, 2026-11-04).
          if (id.includes('/packages/shared/src/lines.ts')) return 'shared-lines';
          // The legal lists (versions, consent purposes, retention, subprocessors) are a leaf too (legal.ts imports nothing), split off
          // for the same reason once Emerging's one-list read (2026-11-05) took the shared chunk past 400 kB.
          if (id.includes('/packages/shared/src/legal.ts')) return 'shared-legal';
          // The focus clock's tab record (a subpath export, not in the barrel) is a leaf only Mindfulness's panel reads, so it loads
          // with that panel. And six small leaves the rest of shared builds on (core, dates, books, store, activity, circles: each
          // imports nothing but types) are one chunk of their own, which kept the shared chunk under 400 kB once time blocks came in
          // (2026-11-06; circles joined when the block colours took it to 400.1 kB; dayKinds, the kinds-of-day reading and
          // `templateForDate`, joined with "Your kinds of day", importing only dates.ts beside it).
          // dayTypes (the kinds of day, a list of text importing only a type) joined on 2026-11-07, when Daily's block hints and the
          // inbox's kinds took the shared chunk to 400.3 kB. money (the currencies, `money()` and `typedCents`, importing only a type)
          // joined the same day, when the year in Reviews, gratitude and Fitness took it to 400.1 kB.
          // Each must stay a leaf, for the reason above.
          if (id.includes('/packages/shared/src/focusRun.ts')) return 'shared-focus-run';
          // Where a helper tooltip goes (2026-11-12; a subpath export and a leaf: it imports nothing), read only by lib/tipGeometry.ts, which the smart
          // tips, a glossary word's card and the assistant's bubble load after the first paint.
          if (id.includes('/packages/shared/src/tipPlace.ts')) return 'tip-place';
          // What each map level sounds like in each relationship (2026-11-17; a leaf, a type import only), read by the session's map card.
          if (id.includes('/packages/shared/src/levelLines.ts')) return 'shared-level-lines';
          // The life plan's rules (2026-11-29; a subpath export that imports the rest of shared and that nothing in the barrel imports, like
          // blockHints, so no cycle): the area ranking, the scale, the examples rule and movement, read by the session and Life's lazy screens.
          if (id.includes('/packages/shared/src/lifePlan.ts')) return 'shared-life-plan';
          // The session's new answer cards' rules (2026-11-29; a subpath export that reads the engine and the rest of shared, and that nothing in
          // the barrel imports), always loaded with the engine, so they share its chunk.
          if (id.includes('/packages/shared/src/lifePlanCards.ts')) return 'shared-life-plan';
          // The life map's view of the plan (2026-11-29, step 3; a subpath export that reads the engine and the rest of shared, and that nothing
          // in the barrel imports): what was filled, the next step up, the way there and the movement, read only by the life map's lazy parts and
          // a pillar page's lazy line, always with the engine, so it shares its chunk.
          if (id.includes('/packages/shared/src/lifePlanMap.ts')) return 'shared-life-plan';
          // The five areas in their own apps and Start here (2026-11-29, step 4; a subpath export that reads the engine and the life map's view,
          // and that nothing in the barrel imports): read only by components/AreaPanel.tsx, always with the engine, so it shares its chunk.
          if (id.includes('/packages/shared/src/lifePlanAreas.ts')) return 'shared-life-plan';
          // The short strategy session's rules (2026-11-30; a subpath export that reads the engine and the rest of shared, and that nothing in
          // the barrel imports): what weighs, which lines to ask and the placements they give, always with the engine, so it shares its chunk.
          // Its words are never here: the Worker serves them (GET /session/words).
          if (id.includes('/packages/shared/src/sessionSounds.ts')) return 'shared-life-plan';
          // The three examples for each high level in each relationship (2026-11-29; a leaf, it imports nothing), fetched through import() by the
          // session's examples card (components/session/ExampleCheck.tsx) only when someone places a relationship that high.
          if (id.includes('/packages/shared/src/levelExamples.ts')) return 'shared-level-examples';
          // The change log's and the growth funnel's shape and words (2026-11-29; a leaf, it imports only a type), read only by Dev Tools' two lazy blocks. The log's entries never come here: the Worker serves them to a super admin.
          if (id.includes('/packages/shared/src/changeLog.ts')) return 'shared-changelog';
          // The Done tasks page's sorts, views, periods and groups (2026-11-30; a subpath export that imports the rest of shared and that nothing
          // in the barrel imports, like blockHints, so no cycle), read only by the lazy page, so none of it is in the first download.
          if (id.includes('/packages/shared/src/doneList.ts')) return 'shared-done-list';
          // The band finder's keys, rules and the app's own frame words (2026-12-01, round 12; a subpath export and a leaf: it imports only core
          // and life), read by the band finder's lazy screens and the life plan's engine, never in the first download. The founder's table's
          // words are never here: the Worker serves them (GET /band/words).
          if (id.includes('/packages/shared/src/band.ts')) return 'shared-band';
          // A band's path (2026-12-01, round 12, workflow C): the circle, moving on, the cards' keys, the app's own words; a leaf beside band.ts, same chunk.
          if (id.includes('/packages/shared/src/bandPath.ts')) return 'shared-band';
          // The glossary (TERMS, about 20 kB of text) left the barrel on 2026-11-29: terms.ts is the subpath @kreators/shared/terms and a leaf (it imports nothing), read only by How it works, a glossary word on a lesson, lib/explain, Help and a feature page's How it works, all lazy.
          if (id.includes('/packages/shared/src/terms.ts')) return 'shared-terms';
          // eventJoin (an event attendee's paths and the public event's type, importing only a type) joined on 2026-11-07, since Shell reads it.
          if (/\/packages\/shared\/src\/(core|dates|books|store|activity|circles|dayKinds|dayTypes|money|eventJoin)\.ts$/.test(id)) return 'shared-base';
          if (id.includes('/packages/shared/src/')) return 'shared';
          // The icons the shared registries name (every app, setup tag, role...) are one map the shell needs, so it is a
          // chunk of its own: preloaded with the first download, but kept out of the entry's 480 kB budget.
          if (id.endsWith('/src/lib/appIcons.ts')) return 'icons-app';
          // The API client is the same: every screen calls it, so it is preloaded with the first download in a file of its own,
          // which keeps the entry under its budget now that motion's core sits there.
          if (id.endsWith('/src/lib/api.ts')) return 'app-api';
          if (!id.includes('/node_modules/')) return undefined;
          // lucide-react's shared drawing code is one small file; each icon stays beside the screen that imports it,
          // never one big file of every icon.
          if (/\/node_modules\/lucide-react\/dist\/esm\/(Icon|createLucideIcon|defaultAttributes|context|shared\/)/.test(id)) return 'vendor-icons';
          // The animated icons' player loads only through import(), after the first paint. Each animation (one to three kB)
          // stays its own small file, fetched only when a screen shows that icon, so the registry can grow without one big file.
          if (id.includes('/node_modules/react-useanimations/lib/')) return undefined;
          if (id.includes('/node_modules/react-useanimations/')) return 'vendor-useanimations';
          if (/\/node_modules\/(react|react-dom|scheduler|react-router)\//.test(id)) return 'vendor-react';
          if (id.includes('/node_modules/@tanstack/')) return 'vendor-query';
          if (/\/node_modules\/gsap\//.test(id)) return 'vendor-gsap';
          // Motion is not named: Rollup puts what the first screens need (the `m` component, AnimatePresence, LazyMotion, the hooks)
          // with the entry, and its animation, drag, layout and gesture code, which lib/motionFeatures.ts loads through import()
          // inside LazyMotion (main.tsx), in a chunk of its own after the first download. A name here would pull all of motion back
          // into one file through its index files.
          return undefined;
        },
      },
    },
  },
  server: {
    proxy: { '/api': 'http://localhost:8787', '/go': 'http://localhost:8787', '/out': 'http://localhost:8787' },
  },
});
