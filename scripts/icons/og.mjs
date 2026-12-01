#!/usr/bin/env node
// The share card, apps/web/public/og.png (1200 by 630, the picture a shared link shows), drawn in the new logo (2026-11-29, the old tower
// mark and the Urbanist face gone): the app icon from scripts/icons/build.mjs (the slate tile with the rounded "k" and the seven-colour dot)
// beside the wordmark as BrandMark draws it (kreators, the dot, app, in Google Sans Flex at 700, fully rounded) and the card's three lines
// in the plain face, on the light page's wash. Every colour is read from apps/web/src/app.css and the font is the self-hosted one, sent
// to the page as a data: address, so nothing leaves the machine. Run build.mjs first when the icon changes; this reads its icon-512.png.
//
//   node scripts/icons/og.mjs                       # writes apps/web/public/og.png
//   OG_OUT=/some/file.png node scripts/icons/og.mjs # anywhere else, to look first
//   ICONS_CHROME=/path/to/chrome                    # the browser binary (else the installed Chrome)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.env.OG_OUT ?? path.join(root, 'apps/web/public/og.png');
const W = 1200;
const H = 630;

function chromePath() {
  if (process.env.ICONS_CHROME) return process.env.ICONS_CHROME;
  const candidates = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('no Chrome found; set ICONS_CHROME');
  return found;
}

// The light theme's tokens (the first declaration of each in app.css is the light one or the @theme's).
const css = fs.readFileSync(path.join(root, 'apps/web/src/app.css'), 'utf8');
function token(name) {
  const m = css.match(new RegExp(`${name.replace(/[-]/g, '\\-')}:\\s*(#[0-9a-fA-F]{3,8})\\b`));
  if (!m) throw new Error(`app.css has no ${name} as a hex colour; the share card reads it from there.`);
  return m[1];
}
const INK = token('--ink');
const INK_SOFT = token('--ink-soft');
const BASE_A = token('--page-base-a');
const BASE_B = token('--page-base-b');
const GLOWS = [1, 2].map((i) => token(`--glow-${i}`));
const PILLARS = [1, 2, 3, 4, 5, 6, 7].map((i) => token(`--color-r${i}`));

const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const FONT = dataUrl(path.join(root, 'apps/web/public/fonts/google-sans-flex-latin.woff2'), 'font/woff2');
const ICON = dataUrl(path.join(root, 'apps/web/public/icon-512.png'), 'image/png');

// The card's words, kept from the card before (2026-11-29), but for the middle line (2026-12-01, round 12, the to-do list's r3-10): "Seven
// areas." broke the rename's word rule (the seven are pillars, and areas are the five areas of life), and "Seven pillars." would repeat the
// first line, so it says the five areas of life, which round 12 keeps.
const LINES = ['Seven relationships.', 'Five areas of life.', 'A whole creator life.'];

const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Google Sans Flex'; font-style: normal; font-weight: 300 800; font-display: block; src: url(${FONT}) format('woff2'); }
html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
body {
  font-family: 'Google Sans Flex'; color: ${INK}; -webkit-font-smoothing: antialiased; font-kerning: normal;
  /* The page's own wash (body::before in app.css) at the card's size, with two of its four glows: each glow's smooth fall-off costs about
     70 kB of PNG, and all four took the card to 335 kB, past the 300 kB WhatsApp, which most shares in India go through, may refuse. */
  background:
    radial-gradient(760px 520px at 6% -6%, ${GLOWS[0]}, transparent 62%),
    radial-gradient(700px 540px at 82% 108%, ${GLOWS[1]}, transparent 62%),
    linear-gradient(165deg, ${BASE_A}, ${BASE_B});
}
.wrap { display: flex; align-items: center; justify-content: center; gap: 64px; padding: 0 64px; height: ${H}px; box-sizing: border-box; }
.icon { width: 320px; height: 320px; flex: none; filter: drop-shadow(0 18px 40px rgba(37, 41, 58, 0.22)); }
.mark { display: inline-flex; align-items: baseline; white-space: nowrap; margin: 0; font-size: 104px; line-height: 1;
  font-weight: 700; font-variation-settings: 'ROND' 100; letter-spacing: -0.025em; }
.dot { display: inline-block; width: 0.32em; height: 0.32em; margin: 0 0.06em; border-radius: 999px;
  background: conic-gradient(${[...PILLARS, PILLARS[0]].join(', ')}); }
p { margin: 24px 0 0; font-size: 40px; line-height: 1.2; font-weight: 450; letter-spacing: -0.012em; color: ${INK_SOFT}; font-variation-settings: 'ROND' 0; }
</style></head><body><div class="wrap">
<img class="icon" src="${ICON}" alt="">
<div><h1 class="mark" id="mark"><span>kreators</span><span class="dot"></span><span>app</span></h1>
<p id="lines">${LINES.join('<br>')}</p></div>
</div></body></html>`;

const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ['--no-first-run', '--disable-gpu', '--font-render-hinting=none'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.setContent(HTML, { waitUntil: 'load' });
  const check = await page.evaluate(async () => {
    await document.fonts.load("700 100px 'Google Sans Flex'", 'kreators');
    await document.fonts.ready;
    const loaded = [...document.fonts].some((f) => f.family.replace(/['"]/g, '') === 'Google Sans Flex' && f.status === 'loaded');
    const img = document.querySelector('img');
    await img.decode();
    // Nothing may reach past the card: the icon and the words inside a 64 px gutter on both sides (the group is centred).
    const right = Math.max(document.getElementById('mark').getBoundingClientRect().right, document.getElementById('lines').getBoundingClientRect().right);
    return { loaded, right, left: img.getBoundingClientRect().left, img: img.naturalWidth };
  });
  if (!check.loaded) throw new Error('Google Sans Flex did not load in the page; the card would be drawn in another face.');
  if (!check.img) throw new Error('icon-512.png did not load; run node scripts/icons/build.mjs first.');
  if (check.right > W - 64 || check.left < 64) throw new Error(`the card runs from ${Math.round(check.left)} to ${Math.round(check.right)} px, past its 64 px gutters`);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const png = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: W, height: H } });
  if (png.length > 300_000) throw new Error(`og.png came out at ${Math.round(png.length / 1000)} kB; keep it under 300 kB, or WhatsApp may show no picture`);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, png);
  console.log(`${OUT}: ${W} by ${H}, drawn from ${Math.round(check.left)} to ${Math.round(check.right)} px`);
} finally {
  await browser.close();
}
