#!/usr/bin/env node
// The app's icons, drawn from the logo itself (2026-11-29, the founder: "fix it to new logo"): the compact wordmark of
// apps/web/src/components/BrandMark.tsx, "k" and the seven-colour dot, in Google Sans Flex at weight 700 and fully rounded (ROND 100,
// `.brand-mark-face`), the dot a conic of the seven pillar colours (`.brand-dot`). It is rendered in the installed Chrome with the
// self-hosted font from apps/web/public/fonts (sent to the page as a data: address, so no request leaves the machine), never redrawn by
// hand, and every colour is read from the tokens in apps/web/src/app.css, so a token change is one run of this script away.
//
//   node scripts/icons/build.mjs                  # writes into apps/web/public
//   ICONS_OUT=/some/dir node scripts/icons/build.mjs   # anywhere else, to look first
//   ICONS_CHROME=/path/to/chrome                  # the browser binary (else the one scripts/smoke/shoot.mjs would find)
//
// What it writes (apps/web/vite.config.ts lists them in the manifest and includeAssets; apps/web/index.html links the favicons):
//   icon-192.png, icon-512.png        purpose any: a rounded slate tile, clear outside its corners
//   icon-maskable-512.png             purpose maskable: full-bleed slate, every mark inside the centre 80% circle
//   icon-monochrome-512.png           purpose monochrome: the mark alone in white on clear, laid out as the maskable one
//   apple-touch-icon.png (180)        opaque, full-bleed: iOS rounds the corners itself
//   icon-1024.png                     opaque, full-bleed, for a store listing (App Store, Play); not in the manifest or the precache
//   favicon-16.png, favicon-32.png, favicon.ico (16, 32 and 48 in one file)
//
// The tile is the app's ink, flat: --color-ink-fixed (#25293a, "always the dark slate ink", the colour of `.bg-ink` in light mode) under
// the light theme's --on-ink (white). A home screen cannot follow the app's theme, so one tile has to read on a light wallpaper and a dark
// one: the slate keeps the white k at 14:1 and every pillar colour of the dot but the purple well clear of the tile, reads as the app's own
// dark card on a light screen, and still parts from a black screen by its blue lean. Flat, not the ink card's gradient: a gradient made
// each PNG about five times larger (icon-512 went from 23 kB to 111 kB), and the icons are in the service worker's precache. Android's themed
// icons and iOS's tinted icons use the monochrome one instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.env.ICONS_OUT ?? path.join(root, 'apps/web/public');

function chromePath() {
  if (process.env.ICONS_CHROME) return process.env.ICONS_CHROME;
  const candidates = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  const cache = path.join(process.env.HOME ?? '', '.cache/puppeteer/chrome');
  if (fs.existsSync(cache)) {
    for (const v of fs.readdirSync(cache)) {
      const p = path.join(cache, v, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
      if (fs.existsSync(p)) candidates.push(p);
    }
  }
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('no Chrome found; set ICONS_CHROME');
  return found;
}

// ---------------------------------------------------------------------------
// The tokens, read from app.css (the first declaration of each is the light theme's or the @theme's).
// ---------------------------------------------------------------------------
const css = fs.readFileSync(path.join(root, 'apps/web/src/app.css'), 'utf8');
function token(name) {
  const m = css.match(new RegExp(`${name.replace(/[-]/g, '\\-')}:\\s*(#[0-9a-fA-F]{3,8})\\b`));
  if (!m) throw new Error(`app.css has no ${name} as a hex colour; the icons read it from there.`);
  return m[1];
}
const INK = token('--color-ink-fixed');
const ON_INK = token('--on-ink');
const PILLARS = [1, 2, 3, 4, 5, 6, 7].map((i) => token(`--color-r${i}`));

const fontPath = path.join(root, 'apps/web/public/fonts/google-sans-flex-latin.woff2');
const FONT = `data:font/woff2;base64,${fs.readFileSync(fontPath).toString('base64')}`;

// The page: one tile and one mark, both placed by the script for each icon. The mark is BrandMark's compact form: the k with the wordmark's
// tracking (Tailwind's tracking-tight), then the dot with `.brand-dot`'s size, margin and conic.
const HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Google Sans Flex'; font-style: normal; font-weight: 300 800; font-display: block; src: url(${FONT}) format('woff2'); }
html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
#tile { position: absolute; left: 0; top: 0; }
#tile.ink { background-color: ${INK}; }
#mark { position: absolute; left: 0; top: 0; display: inline-flex; align-items: baseline; white-space: nowrap; line-height: 1;
  font-family: 'Google Sans Flex'; font-weight: 700; font-variation-settings: 'ROND' 100; letter-spacing: -0.025em; color: ${ON_INK};
  font-kerning: normal; -webkit-font-smoothing: antialiased; }
#dot { display: inline-block; width: max(5px, 0.32em); height: max(5px, 0.32em); margin: 0 0.06em; border-radius: 999px;
  background: conic-gradient(${[...PILLARS, PILLARS[0]].join(', ')}); }
#mark.mono #dot { background: ${ON_INK}; }
</style></head><body><div id="tile"></div><span id="mark"><span>k</span><span id="dot"></span></span></body></html>`;

/**
 * Each icon: its size, the tile (`round` a rounded tile clear outside its corners, `full` full-bleed, `none` no tile), the share of the
 * icon the mark's ink is tall, and for the maskable and monochrome ones the circle the whole mark must sit inside.
 */
const ICONS = [
  { file: 'icon-512.png', size: 512, tile: 'round', ink: 0.46 },
  { file: 'icon-192.png', size: 192, tile: 'round', ink: 0.46 },
  // Every mark inside the centre 80% circle (radius 0.4 of the side), with room to spare for the masks that cut deeper (the squircle).
  { file: 'icon-maskable-512.png', size: 512, tile: 'full', ink: 0.38, circle: 0.4 },
  { file: 'icon-monochrome-512.png', size: 512, tile: 'none', ink: 0.38, circle: 0.4, mono: true },
  { file: 'apple-touch-icon.png', size: 180, tile: 'full', ink: 0.44 },
  { file: 'icon-1024.png', size: 1024, tile: 'full', ink: 0.44 },
  // The favicons fill more of their square: at 16 pixels the k has to carry the whole mark.
  { file: 'favicon-32.png', size: 32, tile: 'round', ink: 0.6, radius: 0.2 },
  { file: 'favicon-16.png', size: 16, tile: 'round', ink: 0.62, radius: 0.18 },
  { file: 'favicon-48.png', size: 48, tile: 'round', ink: 0.58, radius: 0.2, ico: true },
];
/** The rounded tile's corner as a share of its side (the old icon's 120 of 512, close to an iOS icon's). */
const TILE_RADIUS = 0.23;

const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ['--no-first-run', '--disable-gpu', '--font-render-hinting=none'] });
const made = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 1200, deviceScaleFactor: 1 });
  await page.setContent(HTML, { waitUntil: 'load' });
  const fontOk = await page.evaluate(async () => {
    await document.fonts.load("700 100px 'Google Sans Flex'", 'k');
    await document.fonts.ready;
    return document.fonts.check("700 100px 'Google Sans Flex'", 'k') && [...document.fonts].some((f) => f.family.replace(/['"]/g, '') === 'Google Sans Flex' && f.status === 'loaded');
  });
  if (!fontOk) throw new Error('Google Sans Flex did not load in the page; the icons would be drawn in another face.');

  /** Draw the mark at `fontPx` with its box at (x, y), the tile as asked, at `scale` device pixels a CSS pixel. */
  async function draw({ size, tile, mono, radius }, fontPx, x, y, scale) {
    await page.setViewport({ width: size, height: size, deviceScaleFactor: scale });
    await page.evaluate(
      (o) => {
        const t = document.getElementById('tile');
        const m = document.getElementById('mark');
        t.className = o.tile === 'none' ? '' : 'ink';
        t.style.width = `${o.size}px`;
        t.style.height = `${o.size}px`;
        t.style.borderRadius = o.tile === 'round' ? `${o.radius * o.size}px` : '0';
        t.style.display = o.tile === 'none' ? 'none' : 'block';
        m.className = o.mono ? 'mono' : '';
        m.style.fontSize = `${o.fontPx}px`;
        m.style.transform = `translate(${o.x}px, ${o.y}px)`;
      },
      { size, tile, mono: Boolean(mono), radius: radius ?? TILE_RADIUS, fontPx, x, y },
    );
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    return page.screenshot({ type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }

  /** The mark's ink box in a PNG: the pixels that differ from the tile (or that are not clear, with no tile), in device pixels. */
  async function inkBox(png, againstTile) {
    return page.evaluate(
      async (b64, against) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
        let x0 = width, y0 = height, x1 = -1, y1 = -1;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const on = against ? Math.max(data[i], data[i + 1], data[i + 2]) > 90 || data[i] - data[i + 2] > 40 || data[i + 1] - data[i + 2] > 40 : data[i + 3] > 24;
            if (!on) continue;
            if (x < x0) x0 = x;
            if (y < y0) y0 = y;
            if (x > x1) x1 = x;
            if (y > y1) y1 = y;
          }
        }
        return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1, w: x1 + 1 - x0, h: y1 + 1 - y0, width, height };
      },
      png.toString('base64'),
      againstTile,
    );
  }

  // The mark's own proportions, measured once large and with no tile: its ink box in em, from the mark box's top-left.
  const REF = 600;
  const refPng = await draw({ size: 1200, tile: 'none', mono: false }, REF, 100, 100, 1);
  const ref = await inkBox(refPng, false);
  if (!ref) throw new Error('nothing was drawn for the mark');
  const em = { x: (ref.x0 - 100) / REF, y: (ref.y0 - 100) / REF, w: ref.w / REF, h: ref.h / REF };

  for (const icon of ICONS) {
    const S = icon.size;
    let fontPx = (icon.ink * S) / em.h;
    if (icon.circle) {
      // Hold the whole box inside the circle: its half-diagonal no longer than the circle's radius, less 6% for the squircle masks.
      const half = Math.hypot((em.w * fontPx) / 2, (em.h * fontPx) / 2);
      const max = icon.circle * S * 0.94;
      if (half > max) fontPx *= max / half;
    }
    // Centre the ink box on the icon (in CSS pixels).
    let x = S / 2 - (em.x + em.w / 2) * fontPx;
    let y = S / 2 - (em.y + em.h / 2) * fontPx;
    // Check at 4 device pixels a pixel, then nudge by what is left over (the small sizes round their dot to whole pixels).
    const check = await inkBox(await draw(icon, fontPx, x, y, 4), icon.tile !== 'none');
    if (!check) throw new Error(`${icon.file}: nothing drawn`);
    const dx = (check.width / 2 - (check.x0 + check.x1) / 2) / 4;
    const dy = (check.height / 2 - (check.y0 + check.y1) / 2) / 4;
    x += dx;
    y += dy;
    if (S <= 48) {
      // A favicon's stem and top on whole pixels, so the k is crisp rather than a grey blur; the mark moves less than half a pixel.
      x -= (check.x0 + dx * 4) / 4 - Math.round((check.x0 + dx * 4) / 4);
      y -= (check.y0 + dy * 4) / 4 - Math.round((check.y0 + dy * 4) / 4);
    }
    const png = await draw(icon, fontPx, x, y, 1);
    const box = await inkBox(await draw(icon, fontPx, x, y, 4), icon.tile !== 'none');
    const off = { x: (box.x0 + box.x1) / 2 / 4 - S / 2, y: (box.y0 + box.y1) / 2 / 4 - S / 2 };
    if (Math.abs(off.x) > Math.max(0.51, S / 128) || Math.abs(off.y) > Math.max(0.51, S / 128)) throw new Error(`${icon.file}: the mark sits ${off.x.toFixed(2)}, ${off.y.toFixed(2)} px off centre`);
    if (icon.circle) {
      // Every corner of the ink box inside the circle.
      const r = icon.circle * S;
      const far = Math.max(...[box.x0, box.x1].flatMap((bx) => [box.y0, box.y1].map((by) => Math.hypot(bx / 4 - S / 2, by / 4 - S / 2))));
      if (far > r) throw new Error(`${icon.file}: the mark reaches ${far.toFixed(1)} px from the centre, past the ${r} px safe circle`);
    }
    if (!icon.ico) {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, icon.file), png);
    }
    made.push({ icon, png, box: { w: box.w / 4, h: box.h / 4, off } });
  }
} finally {
  await browser.close();
}

// favicon.ico: the 16, 32 and 48 PNGs in one file (an ICO may hold PNG data; every browser in use reads it). The 48 lives only in here.
{
  const parts = ['favicon-16.png', 'favicon-32.png', 'favicon-48.png'].map((f) => made.find((m) => m.icon.file === f));
  const head = Buffer.alloc(6 + 16 * parts.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(parts.length, 4);
  let offset = head.length;
  parts.forEach((p, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(p.icon.size % 256, e);
    head.writeUInt8(p.icon.size % 256, e + 1);
    head.writeUInt8(0, e + 2);
    head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(p.png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += p.png.length;
  });
  fs.writeFileSync(path.join(OUT, 'favicon.ico'), Buffer.concat([head, ...parts.map((p) => p.png)]));
}

for (const m of made) {
  console.log(`${m.icon.ico ? '(in favicon.ico) ' : ''}${m.icon.file}: ${m.icon.size}px, ink ${m.box.w.toFixed(1)} by ${m.box.h.toFixed(1)}, off centre ${m.box.off.x.toFixed(2)}, ${m.box.off.y.toFixed(2)}`);
}
console.log(`favicon.ico: 16, 32 and 48. Written to ${OUT}`);
