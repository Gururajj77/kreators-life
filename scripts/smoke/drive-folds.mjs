// Every inline toggle on every screen (a fold such as Daily's "Add a task", an accordion, a panel an aria-expanded button opens in place;
// never a sheet, a dialog or a menu): opened in Chrome, and when what it opens is taller than the room the window has, a close must stay
// in view beside it as the page scrolls (2026-11-14, the founder: "put the entire website under such checks"), built like Daily's task
// plan close (RowClose in CheckRow.tsx).
//
//   node scripts/smoke/drive-folds.mjs <shots.json>      (the list from shots-all.mjs; needs the smoke server and scripts/smoke/state/shoot-token)
//
//   FOLDS_WIDTHS=390x844,768x1024,1280x800   the windows (that is the default)
//   FOLDS_ROUTES=<regex>                     only the paths this matches (a popup is `popup:<key>`)
//   FOLDS_JSON=<file>                        also write every toggle tested and every hit as JSON there
//   FOLDS_PARALLEL=4                         pages at once (one Chrome each)
//   FOLDS_CAP=40                             toggles tested a page at most (top level first, then the ones inside them); a drop is printed
//                                            (/help has 67 at the top level and the cohort pages over 60 in all: 80 tests every one)
//   FOLDS_ROWS=3                             Daily's task cards (`[data-row-open]`) tested a page at most; the rest are printed as skipped
//   FOLDS_THEME=light|dark                   default light
//   FOLDS_POPUPS=1                           also open the popups in popupCases.mjs and check the toggles inside each panel (the panel is the room)
//   FOLDS_JOB_MS=300000                      the most one page may take; a page stopped by it is printed
//   FOLDS_KINDS=shifted,no-bar,float-over    only these kinds are worked out and reported (the summary still names every kind it ran)
//   SMOKE_ORIGIN=http://127.0.0.1:8788       the server (it must serve the latest build)
//   SHOOT_TOKEN=<token>                      the account, instead of scripts/smoke/state/shoot-token
//
// The contract the close follows: the element holding a toggle and its content carries `data-sticky-close-root` (while it is tall, also
// `data-sticky-close="in"` or `"out"`); the close carries `data-sticky-close-btn` and a name that starts with "Close". Daily's task plan
// close (`data-row-close-btn`, its row `[data-row-close]`) counts as one. Tapping it folds the toggle (aria-expanded="false"), hands focus
// to the toggle and leaves the toggle in view under any top bar.
//   `out` (a laptop, 60px of margin at the root's right): the 44px close stands in that margin, sticky beside the content, as before.
//   `in` (2026-11-17, the founder: "i did not want the text area in the apps or any toggle to get shifted to the right to make space for
//     cross/close button, what i meant was u could have made the header with the cross entire line into a sticky on top"; a phone, a tablet,
//     a narrow column, a popup with no margin): nothing in the content moves for the close. While the toggle's own line is on screen its own
//     mark (chevron, plus, a task's pencil) is the close; once that line has gone up under the top line, a slim bar sticks there
//     (`[data-sticky-close-bar]`, `data-shown="true"`), the toggle's name at its left and the close (`data-sticky-close-btn`) at its right,
//     no taller than 44px, opaque, inside the root's width, laid over the content and stopping at the root's end; a nested root's bar stacks
//     right under the bar of the root round it. Hidden it says `data-shown="false"`, is not drawn and cannot take focus.
//
// For every toggle: open it (a real click where the pointer reaches it, else the element's own click), wait until what it opened stops
// growing (a lazy chunk), and measure from the toggle's top to the content's bottom (its root's bottom when it has one) against the room:
// the window less the fixed and sticky bars over its top and bottom edges (the condensed title, the site's header from the tablet, the
// phone's tab bar, a held StickyAction). TALL: scroll the content's middle to the window's middle, then its foot to 120px above the bottom
// bar, then the toggle's own line to just above the bottom bar (`low`: the close at its resting place, in the band where Back to top and the
// assistant's button sit). `out`: at each look a close must be on screen, under the bars, not covered (Back to top touching it counts; a
// phone's close at rest under the assistant's floating button, as any control in that corner is until the page scrolls, is only noted), not
// clipped, not over another close and not over a control or a line of words. `in`: where the toggle's line is on screen 24px or more under
// the top line (the `low` look) the bar must be hidden and the toggle's own mark drawn; where the toggle's line has gone 24px or more above
// the top line while 60px of the root is still under it (the `mid` and `foot` looks, as a rule) a shown bar is due, checked as below, and its
// close as `out`'s is, except that content scrolled under a shown bar is meant (as under the condensed title) and is never `covers-control`;
// within 24px of the line either is fine (the bar may hold back a little so it never flickers). Then a real click on the close (the bar's
// one in `in`, at the foot) must fold the toggle, focus it and leave it in view. SHORT: a close showing anyway is `extra`
// (information, not a failure). Toggles inside an opened region are tested too (one level), and one open at load is folded first and
// opened again so its opening can be watched. Not inline toggles, so only noted: one that opens a popup (Escape closes it), one whose
// content is laid over the page (a popover), and a one-way reveal (aria-expanded stays false, or the toggle goes; the page is loaded
// again). Skipped: navigation, the bars, fixed chrome, the phone's top corners, menus (`aria-haspopup`), a glossary word's tip, a task's
// tag filters and the closes themselves. Everything opened is folded again; the page is
// read again whenever it did not come back as it loaded. Nothing but an aria-expanded toggle or a close is ever clicked, and no form is sent.
// The privacy card is answered on the device before every load, all off, as a person who tapped Reject all (the app then hands that answer
// to the account once, as it does for anyone): an unanswered card is a dialog the page keeps, and Back to top steps aside for it, so the
// run would never see Back to top at all. The terms notice is only hidden; while one is up, every look notes that Back to top could not
// show, and the summary says how many `low` looks had Back to top drawn.
//
// The kinds: `no-close` (none on screen; in `in`, also the toggle's own mark hidden while its line is on screen), `covered` (under a bar
// or something else, or touching Back to top), `clipped` (off the window or cut by a box), `overlap` (two closes on each other),
// `covers-control` (over a field, a button, a link or a line of words in the content; `out` only), `name` (its name does not start with
// "Close"), `no-collapse`, `focus` and `off-view` (after tapping it), and `extra` (a close on a short one). In `in` (2026-11-17):
//   `no-bar`: a shown bar was due and none is drawn (or the shown bar holds no `[data-sticky-close-btn]`).
//   `bar-shown`: the bar is drawn while the toggle's line is on screen under the top line; or it says `data-shown="false"` and is drawn
//     anyway; or, hidden, its close can still take focus (neither `visibility: hidden`, `display: none` nor `inert`).
//   `bar-tall`: the shown bar is drawn taller than 44px.
//   `bar-place`: the shown bar's top is more than 2px off the top line (the room's top less its top bars, or the bottom of a shown bar of a
//     root round it), unless it is being pushed up by its own root's end; or it reaches past the root's left or right edge; or it lies
//     over another shown bar.
//   `bar-see-through`: at a grid of points inside the shown bar something else is drawn over it (Back to top, the assistant's button, On
//     this page and a tip aside), or neither it nor a box covering nine tenths of it paints a fill at least 85% opaque (80% with a
//     backdrop blur).
//   `shifted`: the content moved for the close. With the root's rail there versus the same page with every open root's
//     `data-sticky-close`/`data-row-close` and every rail and bar (`.sticky-close-rail`, `.row-close-rail`, `[data-sticky-close-bar]`) taken
//     off for a moment (measured and put back in the same task, so nothing is drawn or told), every painted surface (a fill, an edge, a
//     shadow, `.toy`, `.bg-card`, `.fx-inset`, `.rounded-card`, `.rounded-tile`), control and block of words in the root must keep its left
//     and right edges within 1px. Reports how many moved and the worst three.
//   `float-over`: Back to top's 44px (while `.back-to-top[data-show]` draws it) over an interactive control (a, button, input, select,
//     textarea, [role=button], a [tabindex] that is not -1), a line of words that is not its own, or a shown sticky bar, read from the top
//     of the page as drawn (`elementsFromPoint` on a grid 3px inside its square, so an overlap of 2px or less never counts and nothing
//     hidden under a card does); the sticky close's button drawn over a control or words outside its root (inside it, `covers-control`
//     says it) or over the assistant's button or Back to top by more than 2px. The assistant's button drawn over the close (it sits higher)
//     is the note it always was.
// Prints one line per hit and a summary by kind; exits 1 on any kind but `extra`, or when a page threw.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { CASES, MODAL, openCase } from './popupCases.mjs';

const ORIGIN = process.env.SMOKE_ORIGIN ?? 'http://127.0.0.1:8788';
const WIDTHS = (process.env.FOLDS_WIDTHS ?? '390x844,768x1024,1280x800').split(',').map((s) => s.trim().split('x').map(Number));
const ROUTES = process.env.FOLDS_ROUTES ? new RegExp(process.env.FOLDS_ROUTES) : null;
const PARALLEL = Math.max(1, Number(process.env.FOLDS_PARALLEL ?? 4));
const CAP = Number(process.env.FOLDS_CAP ?? 40);
const ROWS = Number(process.env.FOLDS_ROWS ?? 3);
const THEME = process.env.FOLDS_THEME === 'dark' ? 'dark' : 'light';
const JOB_MS = Number(process.env.FOLDS_JOB_MS ?? 300000);
const POPUPS = process.env.FOLDS_POPUPS === '1';
const FAIL = ['no-close', 'covered', 'clipped', 'overlap', 'covers-control', 'name', 'no-collapse', 'focus', 'off-view', 'no-bar', 'bar-shown', 'bar-tall', 'bar-place', 'bar-see-through', 'shifted', 'float-over'];
const ALL_KINDS = [...FAIL, 'extra'];
const KINDS = process.env.FOLDS_KINDS ? new Set(process.env.FOLDS_KINDS.split(',').map((k) => k.trim()).filter(Boolean)) : null;
if (KINDS) for (const k of KINDS) if (!ALL_KINDS.includes(k)) throw new Error(`FOLDS_KINDS: no kind "${k}" (${ALL_KINDS.join(', ')})`);
const wantKind = (k) => !KINDS || KINDS.has(k);
const WANT = { shifted: wantKind('shifted'), float: wantKind('float-over') };
// Whole-page chats, as drive-scroll.mjs leaves them; whole segments only, so /sessions (the Library's sessions) is still tested.
const SKIP = /^\/(onboarding|session|vibe-check)(?=[/?#]|$)/;
const token = (process.env.SHOOT_TOKEN ?? fs.readFileSync(new URL('./state/shoot-token', import.meta.url), 'utf8')).trim();
const chrome = [process.env.SHOOT_CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!chrome) throw new Error('no Chrome found; set SHOOT_CHROME');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The version of the privacy question the app asks now (lib/consent.ts keeps an answer only at this version or later).
const CONSENT_VERSION = Number(/export const CONSENT_VERSION = (\d+)/.exec(fs.readFileSync(new URL('../../packages/shared/src/legal.ts', import.meta.url), 'utf8'))?.[1]);
if (!Number.isInteger(CONSENT_VERSION)) throw new Error('CONSENT_VERSION not found in packages/shared/src/legal.ts');

const shots = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : [];
if (!shots.length && !POPUPS) throw new Error('usage: node scripts/smoke/drive-folds.mjs <shots.json>   (or FOLDS_POPUPS=1 alone)');
const seenPaths = new Set();
const routes = shots.filter((s) => {
  const key = `${s.path}|${s.needsSession ? 1 : 0}`;
  if (seenPaths.has(key) || SKIP.test(s.path) || (ROUTES && !ROUTES.test(s.path))) return false;
  seenPaths.add(key);
  return true;
});

// ---------------------------------------------------------------------------------------------------------------------------------------
// The page side: installed as window.__folds after every load. `mode` is null for the window, or { frame } for the top popup, whose panel
// is then the scroll box and the room.
function pageLib(mode) {
  const TOGGLE = 'button[aria-expanded], [role="button"][aria-expanded]';
  const CLOSE = '[data-sticky-close-btn], [data-row-close-btn]';
  const ROOT = '[data-sticky-close-root], [data-row-close]';
  // `in` mode's slim sticky bar (the toggle's name and its close), shown once the toggle's line has gone up under the top line.
  const BAR = '[data-sticky-close-bar]';
  const CONTROL = 'input, select, textarea, button, a[href], [role="button"], [role="switch"], [role="checkbox"], [role="slider"], [contenteditable="true"], [contenteditable="plaintext-only"], [contenteditable=""], [tabindex]:not([tabindex="-1"])';
  const F = (window.__folds = { stack: [], mode });
  const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
  // `cache`: a Map for one look, so a long walk asks each element once (never kept between looks: the page changes under them).
  const shown = (el, cache) => {
    if (!el || !el.isConnected) return false;
    if (cache?.has(el)) return cache.get(el);
    const r = el.getBoundingClientRect();
    const ok = r.width >= 2 && r.height >= 2 && (el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true);
    cache?.set(el, ok);
    return ok;
  };
  const labelOf = (el) => {
    if (!el) return '';
    let t = el.getAttribute('aria-label');
    const by = el.getAttribute('aria-labelledby');
    if (!t && by) t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
    if (!t) t = el.textContent;
    return norm(t).slice(0, 70) || '?';
  };
  const shortSel = (el) => {
    if (!el || el.nodeType !== 1) return String(el ?? 'nothing');
    const parts = [];
    let n = el;
    for (let i = 0; n && i < 3 && n !== document.body; i += 1, n = n.parentElement) {
      let s = n.tagName.toLowerCase();
      if (n.id && !/^:r|^«/.test(n.id)) {
        parts.unshift(`${s}#${n.id}`);
        break;
      }
      for (const a of ['data-sticky-close-root', 'data-row-close', 'data-group-key', 'data-tile-list', 'data-pillar']) {
        if (n.hasAttribute(a)) {
          s += `[${a}${n.getAttribute(a) ? `=${n.getAttribute(a)}` : ''}]`;
          break;
        }
      }
      const cls = [...n.classList].filter((c) => /^[a-z][a-z0-9-]*$/.test(c) && !/^(flex|grid|block|inline|contents|relative|absolute|sticky|w-|h-|min-|max-|size-|p[xytrbl]?-|m[xytrbl]?-|gap-|space-|items-|justify-|content-|text-|font-|leading-|tracking-|bg-|rounded|shadow|border|overflow|z-|col-|row-|self-|shrink|grow|basis|order|hidden|truncate|whitespace|break|underline|cursor|select|transition|duration|ease|opacity|outline|ring|fill|stroke|list|top-|left-|right-|bottom-|inset|isolate|toy)/.test(c));
      if (cls.length) s += `.${cls.slice(0, 2).join('.')}`;
      parts.unshift(s);
    }
    return parts.join(' > ');
  };
  const near = (el) => {
    let last = '';
    for (const h of document.querySelectorAll('h1, h2, h3')) {
      if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING && shown(h)) last = norm(h.textContent).slice(0, 40);
    }
    return last;
  };
  const meets = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  const within = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  const box = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });

  F.panel = () => {
    if (!mode) return null;
    const d = [...document.querySelectorAll(mode.frame)].pop();
    return d ? (d.querySelector('.dialog-panel') ?? d) : null;
  };
  F.scope = () => F.panel() ?? document.body;
  // The room: the window, or the popup's panel inside its border.
  F.view = () => {
    const p = F.panel();
    if (!p) return { top: 0, left: 0, right: document.documentElement.clientWidth, bottom: window.innerHeight };
    const r = p.getBoundingClientRect();
    const top = r.top + p.clientTop;
    const left = r.left + p.clientLeft;
    return { top, left, right: left + p.clientWidth, bottom: top + p.clientHeight };
  };
  F.scrollY = () => F.panel()?.scrollTop ?? window.scrollY;
  F.scrollTo = (y) => {
    const p = F.panel();
    if (p) p.scrollTop = Math.max(0, y);
    else window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  };
  // The bars over the room's top and bottom edges: fixed or sticky, at least 40% as wide as the room and under 40% as tall (so the
  // laptop sidebar and the page's wash never count), drawn, and touching the edge or a bar that does.
  F.chrome = (V = F.view()) => {
    const p = F.panel();
    const W = V.right - V.left;
    const H = V.bottom - V.top;
    const bars = [];
    for (const el of (p ?? document.body).querySelectorAll('*')) {
      const pos = getComputedStyle(el).position;
      if (pos !== 'sticky' && (p || pos !== 'fixed')) continue;
      if (!p && el.closest('[role="dialog"], .page-contents')) continue; // the privacy card (hidden anyway) and On this page are not bars
      // A toggle's own sticky close and `in` mode's bar are what is checked, never a bar over the room (a nested bar's line is worked
      // out from the bars round it, `lineFor`).
      if (el.closest('.sticky-close-rail, .row-close-rail, [data-sticky-close-bar]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 0.4 * W || r.height > 0.4 * H || r.height < 2 || !shown(el)) continue;
      // A held StickyAction draws its bar from one sm gap above the row (its ::before).
      const top = el.matches('.sticky-action[data-stuck]') ? r.top - 13 : r.top;
      bars.push({ top, bottom: r.bottom, name: shortSel(el) });
    }
    let t = V.top;
    const topBars = [];
    for (let again = true; again; ) {
      again = false;
      for (const b of bars) if (!topBars.includes(b) && b.top <= t + 2 && b.bottom > t + 0.5) (t = Math.max(t, b.bottom), topBars.push(b), (again = true));
    }
    let bo = V.bottom;
    const bottomBars = [];
    for (let again = true; again; ) {
      again = false;
      for (const b of bars) if (!bottomBars.includes(b) && !topBars.includes(b) && b.bottom >= bo - 2 && b.top < bo - 0.5) (bo = Math.min(bo, b.top), bottomBars.push(b), (again = true));
    }
    return { top: Math.round(t - V.top), bottom: Math.round(V.bottom - bo), bars: [...topBars, ...bottomBars].map((b) => b.name) };
  };

  const eligible = (el, scope) => {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    const pop = el.getAttribute('aria-haspopup');
    if (pop && pop !== 'false') return false; // a menu, a listbox, a sheet
    if (el.matches('[data-tag-filter], [data-sticky-close-btn], [data-row-close-btn]')) return false;
    // Navigation, the bars, the phone's top corners (the apps menu), a glossary word's tip and anything a person cannot reach.
    if (el.closest('[inert], [aria-hidden="true"], nav, [data-top-bar], .fx-condensed, .safe-top.absolute, [data-term-tip], [role="tooltip"]')) return false;
    const dlg = el.closest('[role="dialog"]');
    if (dlg && !dlg.contains(scope)) return false;
    for (let n = el; n && n !== scope && n !== document.body; n = n.parentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'fixed') return false; // chrome: the assistant, the reminders bubble, On this page, the focus pill
      if (pos === 'sticky' && n.tagName === 'HEADER') return false;
    }
    return shown(el);
  };
  // The region a toggle opened: what aria-controls names, else what was added under the nearest ancestor that holds any of it.
  F.regionNodes = (d) => {
    const s = F.stack[d];
    const live = (s?.region ?? []).filter((n) => n.isConnected && shown(n));
    return live.length ? live : s?.G?.isConnected ? [s.G] : [];
  };
  F.list = (within) => {
    const scope = F.scope();
    let pool = [...scope.querySelectorAll(TOGGLE)].filter((el) => eligible(el, scope));
    if (within != null) {
      const s = F.stack[within];
      const nodes = F.regionNodes(within);
      pool = pool.filter((el) => el !== s.el && !s.el.contains(el) && nodes.some((n) => n.contains(el)));
    }
    const seen = new Map();
    return pool.map((el) => {
      const label = labelOf(el);
      const k = seen.get(label) ?? 0;
      seen.set(label, k + 1);
      return { el, sig: `${label}#${k}`, label, state: el.getAttribute('aria-expanded'), row: el.hasAttribute('data-row-open') };
    });
  };
  F.candidates = (within) => F.list(within).map(({ el, ...c }) => ({ ...c, near: near(el) }));
  // What the page looks like at rest: the address, the popups open and the toggles open. A test that leaves it otherwise reloads.
  F.fingerprint = () => {
    const open = F.list(null)
      .filter((c) => c.state === 'true')
      .map((c) => c.sig)
      .join('|');
    return `${location.pathname}${location.search}::${document.querySelectorAll('[role="dialog"][aria-modal="true"]').length}::${open}`;
  };
  const docTop = (el) => el.getBoundingClientRect().top - F.view().top + F.scrollY();
  // A toggle the page drew again is found again by its name, only near where it was (so a field that went away is never mistaken for
  // the next one with the same name).
  const refind = (s) => {
    if (s.el.isConnected) return s.el;
    const c = F.list(s.within).find((x) => x.sig === s.sig && Math.abs(docTop(x.el) - s.docY) < 200);
    if (c) s.el = c.el;
    return c ? c.el : null;
  };
  F.select = (sig, d, within) => {
    F.stack.length = d;
    const c = F.list(within ?? null).find((x) => x.sig === sig);
    if (!c) return { found: false };
    F.stack[d] = { el: c.el, sig, within: within ?? null, label: c.label, added: [], region: [], G: null, docY: docTop(c.el) };
    return F.aim(d);
  };
  // Brings the toggle to the middle and says where a real pointer would press it, and whether the pointer would reach it there.
  F.aim = (d) => {
    const s = F.stack[d];
    const el = refind(s);
    if (!el) return { found: false };
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    s.docY = docTop(el);
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + Math.min(r.height / 2, 22);
    const at = document.elementFromPoint(x, y);
    return { found: true, x, y, hit: !!at && (at === el || el.contains(at)), state: el.getAttribute('aria-expanded') };
  };
  F.domClick = (d) => F.stack[d].el.click();
  F.connected = (d) => F.stack[d].el.isConnected;
  F.state = (d) => {
    const el = refind(F.stack[d]);
    return el ? el.getAttribute('aria-expanded') : 'gone';
  };
  F.watch = (d) => {
    const s = F.stack[d];
    s.added = [];
    s.obs?.disconnect();
    s.obs = new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'childList') for (const n of m.addedNodes) n.nodeType === 1 && s.added.push(n);
        else if (m.attributeName === 'hidden' && !m.target.hasAttribute('hidden')) s.added.push(m.target);
      }
    });
    s.obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  };
  F.settleKey = (d) => {
    const s = F.stack[d];
    const n = s ? s.added.filter((x) => x.isConnected && !x.closest('[data-rect-quiet]')).length : 0;
    const p = F.panel();
    const h = p ? p.scrollHeight : document.documentElement.scrollHeight;
    const reg = s ? F.regionNodes(d).reduce((a, x) => a + Math.round(x.getBoundingClientRect().height), 0) : 0;
    return { key: `${h}|${n}|${reg}|${s?.el.isConnected ? s.el.getAttribute('aria-expanded') : 'gone'}`, busy: document.documentElement.hasAttribute('data-rect-busy') };
  };
  const fixedAbove = (n, scope) => {
    for (let a = n; a && a !== scope && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === 'fixed') return true;
    return false;
  };
  // After opening: what opened (the region), the container that holds it and the toggle (G), and whether it opened a popup instead.
  F.assess = (d) => {
    const s = F.stack[d];
    s.obs?.disconnect();
    const expanded = F.state(d); // re-found by its name when the click drew a new element
    const el = s.el;
    const scope = F.scope();
    const out = { expanded, dialogs: document.querySelectorAll('[role="dialog"][aria-modal="true"]').length, url: location.pathname + location.search };
    if (!el.isConnected) return out;
    const id = el.getAttribute('aria-controls');
    const byId = id ? document.getElementById(id) : null;
    let region = [];
    let how = 'none';
    if (byId && shown(byId)) {
      region = [byId];
      how = 'controls';
    } else {
      const nodes = s.added.filter((n) => n.isConnected && n !== el && !el.contains(n) && !n.contains(el) && scope.contains(n) && shown(n) && !n.closest('[role="tooltip"]') && !fixedAbove(n, scope));
      for (let a = el.parentElement, i = 0; a && i < 8 && a !== scope && a !== document.body && a.id !== 'root' && a.tagName !== 'MAIN'; a = a.parentElement, i += 1) {
        if (nodes.some((n) => a.contains(n))) {
          s.G = a;
          break;
        }
      }
      if (s.G) {
        region = nodes.filter((n) => s.G.contains(n));
        region = region.filter((n) => !region.some((m) => m !== n && m.contains(n)));
        how = 'added';
      }
    }
    if (region.length && !s.G) {
      let a = el.parentElement;
      while (a && !a.contains(region[0])) a = a.parentElement;
      s.G = a;
    }
    s.region = region;
    out.how = how;
    out.regionCount = region.length;
    // Out of the flow (a dropdown laid over the page): a popover, not an inline toggle.
    out.popover = region.length > 0 && region.every((n) => /absolute|fixed/.test(getComputedStyle(n).position));
    out.g = shortSel(s.G);
    return out;
  };
  // The toggle's own root: the closest [data-sticky-close-root] (or Daily's row) whose first toggle is this one, so a nested toggle never
  // borrows its parent's root or its close.
  F.rootOf = (d) => {
    const el = F.stack[d].el;
    const root = el.closest(ROOT);
    if (!root) return null;
    const first = [...root.querySelectorAll(TOGGLE)].find((t) => !t.matches(CLOSE));
    return first === el ? root : null;
  };
  F.bottomOf = (d, root = F.rootOf(d)) => {
    if (root) return root.getBoundingClientRect().bottom;
    const nodes = F.regionNodes(d);
    if (!nodes.length) return F.stack[d].el.getBoundingClientRect().bottom;
    return Math.max(...nodes.map((n) => n.getBoundingClientRect().bottom));
  };
  F.closesOf = (d, root = F.rootOf(d)) => {
    const s = F.stack[d];
    const set = new Set();
    const zones = root ? [root] : [s.G, ...F.regionNodes(d)].filter(Boolean);
    for (const z of zones) for (const b of z.querySelectorAll(CLOSE)) set.add(b);
    const regionIds = F.regionNodes(d)
      .map((n) => n.id)
      .filter(Boolean);
    for (const b of document.querySelectorAll(CLOSE)) if (regionIds.includes(b.getAttribute('aria-controls'))) set.add(b);
    // Only its own: a close inside another toggle's root (a nested one's, or the parent's around it) belongs to that one.
    return [...set].filter((b) => (b.closest(ROOT) ?? null) === root);
  };
  const clipper = (b, scope) => {
    const r = b.getBoundingClientRect();
    for (let a = b.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      if (!within(r, a.getBoundingClientRect())) return shortSel(a);
      if (a === scope) break;
    }
    return null;
  };
  F.scrollMid = (d) => {
    const V = F.view();
    const tr = F.stack[d].el.getBoundingClientRect();
    const mid = (tr.top + F.bottomOf(d)) / 2 - V.top + F.scrollY();
    F.scrollTo(mid - (V.bottom - V.top) / 2);
  };
  F.scrollFoot = (d) => {
    const V = F.view();
    const c = F.chrome(V);
    const foot = F.bottomOf(d) - V.top + F.scrollY();
    F.scrollTo(foot - (V.bottom - V.top - c.bottom - 120));
  };
  // The toggle's own line just above the bottom bar (8px clear, never under the top bar): its close at rest, low on the screen, where Back
  // to top and the assistant's button sit (in `in` mode the toggle's own mark, the bar hidden).
  F.scrollLow = (d) => {
    const V = F.view();
    const c = F.chrome(V);
    const tr = F.stack[d].el.getBoundingClientRect();
    const want = Math.max(c.top, V.bottom - V.top - c.bottom - tr.height - 8);
    F.scrollTo(tr.top - V.top + F.scrollY() - want);
  };
  // Back to top while it is drawn (its 36px button grown to the 44px it takes to tap), else null.
  const backToTop = () => {
    const b = document.querySelector('.back-to-top-btn');
    if (!b || !shown(b)) return null;
    const r = b.getBoundingClientRect();
    const gx = Math.max(0, (44 - r.width) / 2);
    const gy = Math.max(0, (44 - r.height) / 2);
    return { left: r.left - gx, right: r.right + gx, top: r.top - gy, bottom: r.bottom + gy, x: r.left, y: r.top, w: r.width, h: r.height };
  };
  // ------- `in` mode's bar, `shifted` and `float-over` (2026-11-16, 2026-11-17) -------
  const alphaOf = (c) => {
    if (!c || c === 'transparent') return 0;
    const m = /rgba?\(([^)]*)\)/.exec(c);
    if (!m) return 1;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 4) return 1;
    const a = parts[3];
    return a.endsWith('%') ? parseFloat(a) / 100 : parseFloat(a);
  };
  const PAINT_CLASS = '.toy, .bg-card, .fx-inset, .rounded-card, .rounded-tile';
  // A fill, an edge, a shadow, or one of the surface classes.
  const painted = (el, cache) => {
    if (cache.has(el)) return cache.get(el);
    const cs = getComputedStyle(el);
    let ok = alphaOf(cs.backgroundColor) > 0.01 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || el.matches(PAINT_CLASS);
    if (!ok) {
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        if (parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== 'none' && alphaOf(cs[`border${side}Color`]) > 0.01) {
          ok = true;
          break;
        }
      }
    }
    cache.set(el, ok);
    return ok;
  };
  const modeOf = (root) => root?.getAttribute('data-sticky-close') ?? root?.getAttribute('data-row-close') ?? null;
  // A root's own bar (a nested root's bar sits inside it too, so it is told apart by the root it belongs to), and whether it is shown.
  const barOf = (root) => (root ? ([...root.querySelectorAll(BAR)].find((b) => b.closest(ROOT) === root) ?? null) : null);
  const barShown = (b) => Boolean(b) && b.getAttribute('data-shown') === 'true' && shown(b);
  // The roots round this one, nearest first.
  const rootsAround = (root) => {
    const out = [];
    for (let a = root.parentElement?.closest(ROOT); a; a = a.parentElement?.closest(ROOT)) out.push(a);
    return out;
  };
  // The line a shown bar sticks to: the room's top under its top bars, or the bottom of a shown bar of a root round it.
  const lineFor = (root, V, c) => {
    let line = V.top + c.top;
    for (const a of rootsAround(root)) {
      const b = barOf(a);
      if (barShown(b)) line = Math.max(line, b.getBoundingClientRect().bottom);
    }
    return line;
  };
  // Can it take focus: drawn for the visibility rule, not `inert`, not disabled, not taken out of the order.
  const focusable = (el) => Boolean(el) && el.isConnected && (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true) && !el.closest('[inert]') && !el.disabled && el.tabIndex >= 0;
  // Its own fill, 0 to 1 (a pseudo-element's counts; a backdrop blur makes a fill a little thinner enough).
  const fillOf = (el) => {
    let best = 0;
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
      let a = alphaOf(cs.backgroundColor);
      const blur = cs.backdropFilter && cs.backdropFilter !== 'none';
      if (blur && a >= 0.8) a = Math.max(a, 0.85);
      best = Math.max(best, a);
    }
    return best;
  };
  // Behind the floating chrome these are only ever under it: never a sign the bar is see-through.
  const FLOATING = '.back-to-top, button[aria-label="Open the assistant"], .page-contents, [role="tooltip"], .smart-tip';
  const HYST = 24;
  // `in` mode's bar at one look: what is due (`shown`, `hidden` or `either`), what is drawn, and what is wrong with it.
  const barLook = (s, root, V, c) => {
    const vBottom = V.bottom - c.bottom;
    const line = lineFor(root, V, c);
    const tr = s.el.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const bar = barOf(root);
    const on = barShown(bar);
    let due = 'either';
    if (tr.top >= line + HYST && tr.top < vBottom - 8) due = 'hidden';
    else if (tr.bottom <= line - HYST && rr.bottom >= line + 60) due = 'shown';
    const out = { line: Math.round(line - V.top), header: box(tr), due, shown: on, problems: [] };
    const add = (kind, detail) => out.problems.push({ kind, detail });
    if (!on && bar) {
      if (bar.getAttribute('data-shown') !== 'true' && shown(bar)) add('bar-shown', `data-shown="${bar.getAttribute('data-shown')}" but drawn`);
      const btn = bar.querySelector(CLOSE);
      if (focusable(btn)) add('bar-shown', 'hidden, but its close can still take focus (no visibility: hidden, display: none or inert)');
    }
    if (due === 'shown' && !on) add('no-bar', bar ? `the toggle's line is ${Math.round(line - tr.bottom)}px above the top line; data-shown="${bar.getAttribute('data-shown')}"` : 'no [data-sticky-close-bar] in the root');
    if (due === 'hidden' && on) add('bar-shown', `the toggle's line is on screen ${Math.round(tr.top - line)}px under the top line`);
    if (due === 'hidden') {
      // The toggle's own mark is the close here: a task row's pencil, else the svg in the toggle.
      const marks = root.matches('[data-row-close]') && root.querySelector('[data-row-edit]') ? [root.querySelector('[data-row-edit]')] : [...s.el.querySelectorAll('svg')];
      if (marks.length && !marks.some((m) => shown(m))) add('no-close', `the toggle's own mark (${shortSel(marks[0])}) is hidden while its line is on screen`);
    }
    if (on) {
      const br = bar.getBoundingClientRect();
      out.box = box(br);
      if (br.height > 44.5) add('bar-tall', `${Math.round(br.height)}px drawn`);
      // Sticky inside its rail, the bar is pushed up once the root's end comes up to it.
      const atEnd = br.top < line - 2 && br.bottom <= rr.bottom + 1.5 && rr.bottom < line + br.height + 16;
      if (Math.abs(br.top - line) > 2 && !atEnd) add('bar-place', `its top at ${Math.round(br.top - V.top)}px, the top line at ${Math.round(line - V.top)}px`);
      if (br.left < rr.left - 1 || br.right > rr.right + 1) add('bar-place', `${Math.round(br.left)} to ${Math.round(br.right)} reaches past the root's ${Math.round(rr.left)} to ${Math.round(rr.right)}`);
      for (const o of document.querySelectorAll(BAR)) {
        if (o !== bar && barShown(o) && overlapBy(o.getBoundingClientRect(), br) > 1) add('bar-place', `over the bar of ${shortSel(o.closest(ROOT))} by ${Math.round(overlapBy(o.getBoundingClientRect(), br))}px`);
      }
      if (!bar.querySelector(CLOSE)) add('no-bar', 'shown with no [data-sticky-close-btn] in it');
      // Opaque: nothing else drawn over it, and a fill of its own.
      let over = null;
      for (let i = 0; i < 5 && !over; i += 1) {
        for (let j = 0; j < 2 && !over; j += 1) {
          const x = br.left + 6 + ((br.width - 12) * i) / 4;
          const y = br.top + 4 + (br.height - 8) * j;
          if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
          const hit = document.elementFromPoint(x, y);
          if (hit && hit !== bar && !bar.contains(hit) && !hit.closest(FLOATING)) over = hit;
        }
      }
      if (over) add('bar-see-through', `${shortSel(over)} is drawn over it`);
      const area = br.width * br.height;
      const fill = Math.max(
        fillOf(bar),
        ...[...bar.querySelectorAll('*')].filter((x) => {
          const r = x.getBoundingClientRect();
          return r.width * r.height >= 0.9 * area;
        }).map(fillOf),
      );
      if (fill < 0.85) add('bar-see-through', `its fill is ${Math.round(fill * 100)}% opaque`);
    }
    return out;
  };
  // Words straight inside an element (a block of words).
  const hasWords = (x) => {
    for (const n of x.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    return false;
  };
  const RAIL = '.sticky-close-rail, .row-close-rail, [data-sticky-close-bar]';
  const SHIFT_MAX = 5000;
  // `shifted`: in `in` mode nothing in the root moves for the close. Each painted surface, control and block of words is measured with
  // the rail there and again with every open root's mode and every rail and bar taken off for a moment (put back in the same task, so
  // nothing is drawn or told).
  const shiftedIn = (root) => {
    if (modeOf(root) !== 'in') return [];
    const cache = new Map();
    const cands = [];
    for (const x of root.querySelectorAll('*')) {
      if (cands.length >= SHIFT_MAX) break;
      if (x.closest(RAIL)) continue;
      if (x.tagName.toLowerCase() !== 'svg' && x.closest('svg')) continue;
      if (!(x.matches(CONTROL) || hasWords(x) || painted(x, cache))) continue;
      const r = x.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      cands.push({ x, now: r });
    }
    if (!cands.length) return [];
    let outer = root;
    const off = [];
    for (let a = root; a; a = a.parentElement) {
      for (const k of ['data-sticky-close', 'data-row-close']) {
        if (a.hasAttribute(k)) {
          off.push([a, k, a.getAttribute(k)]);
          outer = a;
        }
      }
    }
    for (const d of root.querySelectorAll('[data-sticky-close], [data-row-close]')) {
      for (const k of ['data-sticky-close', 'data-row-close']) if (d.hasAttribute(k)) off.push([d, k, d.getAttribute(k)]);
    }
    const rails = [...outer.querySelectorAll(RAIL)].filter((r) => !r.parentElement?.closest(RAIL));
    const styles = rails.map((r) => [r.style.getPropertyValue('display'), r.style.getPropertyPriority('display')]);
    let rest;
    try {
      for (const [a, k] of off) a.removeAttribute(k);
      for (const r of rails) r.style.setProperty('display', 'none', 'important');
      rest = cands.map(({ x }) => x.getBoundingClientRect());
    } finally {
      rails.forEach((r, i) => (styles[i][0] ? r.style.setProperty('display', styles[i][0], styles[i][1]) : r.style.removeProperty('display')));
      for (const [a, k, v] of off) a.setAttribute(k, v);
    }
    const out = [];
    cands.forEach(({ x, now }, i) => {
      const r0 = rest[i];
      const dl = now.left - r0.left;
      const dr = now.right - r0.right;
      const by = Math.max(Math.abs(dl), Math.abs(dr));
      if (by > 1) out.push({ by, box: shortSel(x), what: x.matches(CONTROL) ? 'control' : hasWords(x) ? `words "${norm(x.textContent).slice(0, 24)}"` : 'surface', left: Math.round(now.left), right: Math.round(now.right), restLeft: Math.round(r0.left), restRight: Math.round(r0.right) });
    });
    return out.sort((p, q) => q.by - p.by);
  };
  const FLOAT_CONTROL = 'a, button, input:not([type="hidden"]), select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';
  // What a floating square (`self`) covers, read as drawn: on a grid 3px inside it, the topmost element below `self` in the page's stack
  // there that `skip` does not take away (never what is drawn over it, such as the assistant's button over a close), the control it is or
  // sits in, and the words under the point. Each found once.
  const under = (r, self, skip) => {
    const controls = new Map();
    const words = new Map();
    const N = 6;
    const range = document.createRange();
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) {
        const x = r.left + 3 + ((r.right - r.left - 6) * i) / (N - 1);
        const y = r.top + 3 + ((r.bottom - r.top - 6) * j) / (N - 1);
        if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
        const stack = document.elementsFromPoint(x, y);
        const me = stack.findIndex((e) => e === self || self.contains(e));
        if (me < 0) continue; // something opaque is drawn over it here
        let k = me;
        while (k < stack.length && (stack[k] === self || self.contains(stack[k]))) k += 1;
        const top = stack.slice(k).find((e) => !skip(e));
        if (!top || top === document.documentElement || top === document.body) continue;
        const ctl = top.closest(FLOAT_CONTROL);
        if (ctl && !skip(ctl) && shown(ctl) && !controls.has(ctl)) controls.set(ctl, `${ctl.tagName.toLowerCase()}${ctl.getAttribute('type') ? `[${ctl.getAttribute('type')}]` : ''} "${labelOf(ctl).slice(0, 30)}" ${shortSel(ctl)}`);
        for (const t of top.childNodes) {
          if (t.nodeType !== 3 || !t.nodeValue.trim() || words.has(t)) continue;
          range.selectNodeContents(t);
          for (const rr of range.getClientRects()) {
            if (x >= rr.left && x <= rr.right && y >= rr.top && y <= rr.bottom) {
              words.set(t, `words "${norm(t.nodeValue).slice(0, 30)}" in ${shortSel(top)}`);
              break;
            }
          }
        }
      }
    }
    return [...controls.values(), ...words.values()];
  };
  const overlapBy = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const floatOver = (s, root, mine, btt) => {
    const out = [];
    const el = s.el;
    const tr = el.getBoundingClientRect();
    if (btt) {
      const sq = { left: btt.left, right: btt.right, top: btt.top, bottom: btt.bottom };
      // Closes under it are `covered` already; a shown bar is said once, below.
      const self = document.querySelector('.back-to-top-btn');
      for (const f of under(sq, self, (e) => Boolean(e.closest(`.back-to-top, ${RAIL}, [data-sticky-close-btn], [data-row-close-btn]`)))) out.push(`Back to top over ${f}`);
      // Back to top never over a shown sticky bar (any on the page: a nested one's or the one round it).
      for (const o of document.querySelectorAll(BAR)) if (barShown(o) && meets(o.getBoundingClientRect(), sq)) out.push(`Back to top over the sticky bar of ${shortSel(o.closest(ROOT))}`);
    }
    const zones = root ? [root] : [s.G, ...F.regionNodes(F.stack.indexOf(s))].filter(Boolean);
    const assistant = document.querySelector('button[aria-label="Open the assistant"]');
    const ar = assistant && shown(assistant) ? assistant.getBoundingClientRect() : null;
    for (const b of mine) {
      if (!shown(b)) continue;
      const cr = b.getBoundingClientRect();
      const skip = (e) => Boolean(e.closest(`${RAIL}, [data-sticky-close-btn], [data-row-close-btn], .back-to-top`)) || e === el || el.contains(e) || zones.some((z) => z.contains(e)) || within(e.getBoundingClientRect(), tr);
      for (const f of under(cr, b, skip)) out.push(`the close over ${f}`);
      if (ar && overlapBy(cr, ar) > 2) {
        const mx = (Math.max(cr.left, ar.left) + Math.min(cr.right, ar.right)) / 2;
        const my = (Math.max(cr.top, ar.top) + Math.min(cr.bottom, ar.bottom)) / 2;
        const topEl = document.elementFromPoint(mx, my);
        if (topEl && (topEl === b || b.contains(topEl))) out.push(`the close over the assistant's button by ${Math.round(overlapBy(cr, ar))}px`);
      }
      if (btt && overlapBy(cr, btt) > 2) out.push(`the close and Back to top meet by ${Math.round(overlapBy(cr, btt))}px`);
    }
    return out;
  };

  // One look at the open toggle from where the page is scrolled now.
  F.check = (d, at, want = {}) => {
    const s = F.stack[d];
    const V = F.view();
    const c = F.chrome(V);
    const room = V.bottom - V.top - c.top - c.bottom;
    const tr = s.el.getBoundingClientRect();
    const root = F.rootOf(d);
    const bottom = F.bottomOf(d, root);
    const total = bottom - tr.top;
    const res = { at, scrollY: Math.round(F.scrollY()), room: Math.round(room), total: Math.round(total), tall: total > room + 0.5, chromeTop: c.top, chromeBottom: c.bottom, bars: c.bars, root: root ? shortSel(root) : null, g: shortSel(s.G), rail: root?.getAttribute('data-sticky-close') ?? root?.getAttribute('data-row-close') ?? null, closes: [], overlap: [], covers: [] };
    const vTop = V.top + c.top;
    const vBottom = V.bottom - c.bottom;
    const scope = F.scope();
    const btt = backToTop();
    res.btt = btt ? box({ left: btt.x, top: btt.y, width: btt.w, height: btt.h }) : null;
    // A dialog the page keeps (the unanswered privacy card or the terms notice, even hidden by this script) holds Back to top back.
    res.bttBlocked = Boolean(document.querySelector('[role="dialog"].lift-over-sticky'));
    const stateOf = (b) => {
      const r = b.getBoundingClientRect();
      const o = { label: norm(b.getAttribute('aria-label')).slice(0, 50), ...box(r) };
      if (!shown(b)) o.state = 'hidden';
      else if (r.top < V.top - 0.5 || r.bottom > V.bottom + 0.5 || r.left < V.left - 0.5 || r.right > V.right + 0.5) (o.state = 'clipped'), (o.by = mode ? 'the panel' : 'the window');
      else if ((o.by = clipper(b, scope))) o.state = 'clipped';
      else if (r.top < vTop - 0.5 || r.bottom > vBottom + 0.5) (o.state = 'covered'), (o.by = r.top < vTop - 0.5 ? `the top bar (${c.top}px)` : `the bottom bar (${c.bottom}px)`);
      else {
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        // Back to top touching it anywhere is as bad as over its middle: a tap meant for one lands on the other.
        if (btt && meets(r, btt)) (o.state = 'covered'), (o.by = 'Back to top');
        else if (hit && (hit === b || b.contains(hit))) (o.state = 'ok'), (o.by = undefined);
        // At rest low on a phone the close stands where the toggle's own chevron was, under the assistant's floating button, as any control
        // in that corner does until the page is scrolled (the page keeps room at its foot and a scroll padding for it): noted, not failed.
        else if (at === 'low' && hit?.closest?.('button[aria-label="Open the assistant"]')) (o.state = 'ok'), (o.under = "the assistant's button");
        else (o.state = 'covered'), (o.by = hit?.closest?.('.back-to-top') ? 'Back to top' : shortSel(hit));
      }
      return o;
    };
    const mine = F.closesOf(d, root);
    res.closes = mine.map(stateOf);
    // `in` mode: the bar is due only once the toggle's line has gone up under the top line; while the line is on screen the toggle's own
    // mark is the close, so no `[data-sticky-close-btn]` need show (`skipCloses`). Read whenever the root says it runs in, not only when this
    // look's own room says tall: the app counts the condensed title bar in the room whether it shows or not, so a root a few pixels taller
    // than the window less the tab bar is tall to the app (and runs in) while this look, with the title still on screen, reads it short.
    if (root && res.rail === 'in') {
      res.bar = barLook(s, root, V, c);
      res.skipCloses = !res.bar.shown;
    }
    if (!/^Close/.test(res.closes.find((o) => o.state === 'ok')?.label ?? 'Close')) res.badName = res.closes.find((o) => o.state === 'ok').label;
    // Two closes on screen on top of each other (anywhere on the page: a nested one's and its parent's).
    const onScreen = [...document.querySelectorAll(CLOSE)].filter((b) => {
      if (!shown(b)) return false;
      const r = b.getBoundingClientRect();
      return r.bottom > V.top && r.top < V.bottom && r.right > V.left && r.left < V.right;
    });
    for (let i = 0; i < onScreen.length; i += 1) {
      for (let j = i + 1; j < onScreen.length; j += 1) {
        if (meets(onScreen[i].getBoundingClientRect(), onScreen[j].getBoundingClientRect()) && (mine.includes(onScreen[i]) || mine.includes(onScreen[j]))) res.overlap.push(`${norm(onScreen[i].getAttribute('aria-label')).slice(0, 40)} over ${norm(onScreen[j].getAttribute('aria-label')).slice(0, 40)}`);
      }
    }
    // A close drawn over a control or a line of words in the content (the toggle's own card is its business: a task's close stands where
    // its edit button is). In `in` mode the close rides in its bar, which is laid over the content on purpose, as the condensed title is:
    // what scrolls under it is never counted.
    const zones = root ? [root] : [s.G, ...F.regionNodes(d)].filter(Boolean);
    const seen = new Map();
    mine.forEach((b, i) => {
      if (!['ok', 'covered'].includes(res.closes[i].state)) return;
      if (b.closest(BAR)) return;
      const cr = b.getBoundingClientRect();
      const skip = (x) => !x || x.closest(CLOSE) || x.closest(RAIL) || x.contains(b) || x === s.el || s.el.contains(x);
      const found = new Set();
      for (const z of zones) {
        for (const x of z.querySelectorAll(CONTROL)) {
          if (found.size >= 3) break;
          if (skip(x) || x.type === 'hidden' || !shown(x, seen)) continue;
          const xr = x.getBoundingClientRect();
          if (within(xr, tr) || !meets(xr, cr)) continue;
          found.add(`${x.tagName.toLowerCase()}${x.type ? `[${x.type}]` : ''} "${labelOf(x).slice(0, 30)}"`);
        }
        const walker = document.createTreeWalker(z, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
        const range = document.createRange();
        for (let t = walker.nextNode(); t && found.size < 3; t = walker.nextNode()) {
          const p = t.parentElement;
          if (skip(p) || !shown(p, seen)) continue;
          range.selectNodeContents(t);
          for (const rr of range.getClientRects()) {
            if (rr.width < 2 || rr.height < 2 || within(rr, tr) || !meets(rr, cr)) continue;
            found.add(`words "${norm(t.nodeValue).slice(0, 30)}"`);
            break;
          }
        }
      }
      for (const f of found) res.covers.push(f);
    });
    res.shifted = want.shifted && root && res.tall ? shiftedIn(root) : [];
    res.float = want.float && res.tall ? floatOver(s, root, mine, btt) : [];
    return res;
  };
  // The close a person would tap now: the first one in the clear, else any (pressed by its own click, so the folding is still checked).
  F.pickClose = (d) => {
    const V = F.view();
    const c = F.chrome(V);
    for (const b of F.closesOf(d)) {
      if (!shown(b)) continue;
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      if (r.top >= V.top + c.top - 0.5 && r.bottom <= V.bottom - c.bottom + 0.5 && hit && (hit === b || b.contains(hit))) return { x, y, real: true };
    }
    const any = F.closesOf(d).find((b) => b.isConnected);
    if (any) {
      F.stack[d].closeEl = any;
      return { real: false };
    }
    return null;
  };
  F.domClickClose = (d) => F.stack[d].closeEl?.click();
  F.afterClose = (d) => {
    const s = F.stack[d];
    const state = F.state(d);
    const el = s.el;
    const V = F.view();
    const c = F.chrome(V);
    const r = el.isConnected ? el.getBoundingClientRect() : null;
    const a = document.activeElement;
    return {
      expanded: state,
      focus: !!a && el.isConnected && (a === el || el.contains(a)),
      active: a && a !== document.body ? `${shortSel(a)} "${labelOf(a).slice(0, 30)}"` : 'the page',
      inView: !!r && r.top >= V.top + c.top - 1 && r.bottom <= V.bottom - c.bottom + 1 && r.left >= V.left - 1 && r.right <= V.right + 1,
      top: r ? Math.round(r.top - V.top) : null,
      chromeTop: c.top,
    };
  };
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// The Node side.
const HIDE_PRIVACY = '[role="dialog"][aria-label="Your privacy choices"], [role="dialog"][aria-label="Our terms and privacy policy"] { display: none !important; }';
const frames = (page) => page.evaluate(() => Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise((r) => setTimeout(r, 250))]));

async function settle(page, d, max = 3000) {
  const end = Date.now() + max;
  let last = null;
  let same = 0;
  await sleep(150);
  while (Date.now() < end) {
    const k = await page.evaluate((dd) => window.__folds.settleKey(dd), d);
    if (k.key === last && !k.busy) {
      same += 1;
      if (same >= 2) return true;
    } else same = 0;
    last = k.key;
    await sleep(150);
  }
  return false;
}

async function prepare(page) {
  await page.addStyleTag({ content: HIDE_PRIVACY }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-rect-busy'), { timeout: 5000 }).catch(() => {});
  // Until the page stops drawing (a form that fills itself once the day's entry loads draws its folds again).
  const end = Date.now() + 3000;
  let last = '';
  for (let same = 0; same < 3 && Date.now() < end; ) {
    const k = await page.evaluate(() => `${document.documentElement.scrollHeight}|${document.getElementsByTagName('*').length}`).catch(() => '');
    same = k === last ? same + 1 : 0;
    last = k;
    await sleep(150);
  }
}

async function loadRoute(page, path) {
  try {
    await page.goto(`${ORIGIN}${path}`, { waitUntil: 'networkidle0', timeout: 20000 });
  } catch (e) {
    if (!/timeout/i.test(String(e?.message))) throw e;
  }
  await sleep(400);
  await prepare(page);
  await page.evaluate(pageLib, null);
}

async function reopenPopup(page, c) {
  const { opened } = await openCase(page, c, ORIGIN);
  if (!opened) return false;
  await sleep(300);
  await prepare(page);
  await page.evaluate(pageLib, { frame: c.frame ?? MODAL });
  return page.evaluate(() => Boolean(window.__folds.panel()));
}

async function clickAt(page, aim, d) {
  const W = page.viewport().width;
  if (aim.hit) {
    await page.mouse.click(aim.x, aim.y);
    await page.mouse.move(Math.round(W / 2), 0);
  } else await page.evaluate((dd) => window.__folds.domClick(dd), d);
}

const kindsOf = (checks) => {
  const out = [];
  const add = (kind, at, detail) => {
    const was = out.find((k) => k.kind === kind);
    if (was) {
      if (!was.at.includes(at)) was.at.push(at);
    } else out.push({ kind, at: [at], detail });
  };
  for (const ch of checks) {
    const states = ch.closes.map((c) => c.state);
    if (!ch.skipCloses && !(ch.bar?.problems ?? []).some((p) => p.kind === 'no-bar') && !states.includes('ok')) {
      const cov = ch.closes.find((c) => c.state === 'covered');
      const clip = ch.closes.find((c) => c.state === 'clipped');
      if (cov) add('covered', ch.at, `by ${cov.by}`);
      else if (clip) add('clipped', ch.at, `by ${clip.by}`);
      else add('no-close', ch.at, ch.closes.length ? `${ch.closes.length} not drawn` : '');
    }
    if (ch.overlap.length) add('overlap', ch.at, ch.overlap[0]);
    if (ch.covers.length) add('covers-control', ch.at, ch.covers.join(', '));
    if (ch.badName) add('name', ch.at, `its name "${ch.badName}" does not start with Close`);
    for (const p of ch.bar?.problems ?? []) add(p.kind, ch.at, p.detail);
    if (ch.shifted?.length) add('shifted', ch.at, `${ch.shifted.length} moved; ` + ch.shifted.slice(0, 3).map((b) => `${b.what} ${b.box} by ${Math.round(b.by)}px (${b.left} to ${b.right}, with no close ${b.restLeft} to ${b.restRight})`).join('; '));
    if (ch.float?.length) add('float-over', ch.at, ch.float.slice(0, 3).join('; ') + (ch.float.length > 3 ? `; and ${ch.float.length - 3} more` : ''));
  }
  return out.filter((k) => wantKind(k.kind));
};

// One toggle: open, look, nested ones, its close, fold again. Returns false when the page must be loaded again.
async function testToggle(page, ctx, cand, d) {
  const t = { route: ctx.route, width: ctx.width, label: cand.label, near: cand.near, depth: d, openAtLoad: cand.state === 'true', notes: [], hits: [] };
  ctx.tests.push(t);
  ctx.budget -= 1;
  let aim = await page.evaluate((sig, dd, w) => window.__folds.select(sig, dd, w), cand.sig, d, d ? d - 1 : null);
  if (!aim.found) {
    t.notes.push('not found again');
    return false;
  }
  if (t.openAtLoad) {
    // Fold it first, so its opening can be watched like any other.
    await clickAt(page, aim, d);
    await settle(page, d, 1500);
    if ((await page.evaluate((dd) => window.__folds.state(dd), d)) !== 'false') {
      t.notes.push('would not fold to be opened again');
      return false;
    }
    aim = await page.evaluate((dd) => window.__folds.aim(dd), d);
  }
  const before = await page.evaluate(() => ({ dialogs: document.querySelectorAll('[role="dialog"][aria-modal="true"]').length, url: location.pathname + location.search }));
  await page.evaluate((dd) => window.__folds.watch(dd), d);
  await clickAt(page, aim, d);
  await settle(page, d);
  if ((await page.evaluate((dd) => window.__folds.connected(dd) && window.__folds.state(dd), d)) === 'false') {
    // Once more: the page may have drawn the toggle again just as it was pressed.
    const again = await page.evaluate((dd) => window.__folds.aim(dd), d);
    if (again.found) {
      t.notes.push('opened on the second press');
      await page.evaluate((dd) => window.__folds.watch(dd), d);
      await clickAt(page, again, d);
      await settle(page, d);
    }
  }
  const a = await page.evaluate((dd) => window.__folds.assess(dd), d);
  t.how = a.how;
  if (a.dialogs > before.dialogs) {
    t.notes.push('opened a popup');
    await page.keyboard.press('Escape');
    await sleep(600);
    return false;
  }
  if (a.url !== before.url) {
    t.notes.push(`went to ${a.url}`);
    return false;
  }
  if (a.expanded !== 'true') {
    t.notes.push(a.expanded === 'gone' ? 'one way: the toggle went' : 'one way: aria-expanded stayed false');
    return false;
  }
  if (a.popover) t.notes.push('popover: what it opens is laid over the page');
  if (a.how === 'none') t.notes.push('nothing grew that could be found');
  await page.evaluate((dd) => window.__folds.scrollMid(dd), d);
  await frames(page);
  await sleep(120);
  const mid = await page.evaluate((dd, w) => window.__folds.check(dd, 'mid', w), d, WANT);
  Object.assign(t, { total: mid.total, room: mid.room, tall: mid.tall && !a.popover, root: mid.root, g: mid.g, bars: mid.bars, rail: mid.rail });
  const checks = [mid];
  if (t.tall) {
    await page.evaluate((dd) => window.__folds.scrollFoot(dd), d);
    await frames(page);
    await sleep(120);
    checks.push(await page.evaluate((dd, w) => window.__folds.check(dd, 'foot', w), d, WANT));
    // The toggle's line low on the screen: the close at rest beside it, in Back to top's band (200ms covers Back to top's 160ms fade).
    await page.evaluate((dd) => window.__folds.scrollLow(dd), d);
    await frames(page);
    await sleep(200);
    const low = await page.evaluate((dd, w) => window.__folds.check(dd, 'low', w), d, WANT);
    checks.push(low);
    t.lowBtt = Boolean(low.btt);
    if (low.bttBlocked) t.notes.push('Back to top held back: a privacy or terms dialog is still on the page');
    if (low.closes.some((c) => c.under)) t.notes.push("low: the close rests under the assistant's button until the page is scrolled");
    t.checks = checks;
    t.hits.push(...kindsOf(checks));
  } else {
    const shownClose = mid.closes.find((c) => c.state === 'ok');
    if (shownClose && wantKind('extra')) t.hits.push({ kind: 'extra', at: ['mid'], detail: `"${shownClose.label}" shows on a short one` });
  }
  // The toggles inside what it opened (one level), while it stays open.
  if (d === 0 && !a.popover) {
    // Open ones too (a fold that opens with its parts open): each is tested as one open at load. Under a toggle that was open at load,
    // what was on the page then was tested at the top level already.
    const kids = (await page.evaluate(() => window.__folds.candidates(0))).filter((k) => !(t.openAtLoad && ctx.topLabels.has(k.label)));
    for (const k of kids) {
      if (ctx.nestedBudget <= 0 || ctx.budget <= 0) {
        ctx.dropped.nested += 1;
        continue;
      }
      ctx.nestedBudget -= 1;
      if ((await page.evaluate(() => window.__folds.state(0))) !== 'true') {
        t.notes.push('folded while its inner toggles were tested');
        return false;
      }
      const ok = await testToggle(page, ctx, { ...k, label: `${cand.label} › ${k.label}` }, 1).catch((e) => {
        ctx.tests.at(-1)?.notes.push(`error: ${String(e.message).slice(0, 120)}`);
        return false;
      });
      if (!ok) return false;
    }
  }
  // Its close, from the foot: folds the toggle, hands it focus, leaves it in view.
  if (t.tall) {
    await page.evaluate((dd) => window.__folds.scrollFoot(dd), d);
    await frames(page);
    await sleep(120);
    const pick = await page.evaluate((dd) => window.__folds.pickClose(dd), d);
    if (pick) {
      if (pick.real) {
        await page.mouse.click(pick.x, pick.y);
        await page.mouse.move(Math.round(page.viewport().width / 2), 0);
      } else {
        t.notes.push('close pressed by its own click (no clear spot to tap)');
        await page.evaluate((dd) => window.__folds.domClickClose(dd), d);
      }
      await settle(page, d, 1500);
      await frames(page);
      const after = await page.evaluate((dd) => window.__folds.afterClose(dd), d);
      t.afterClose = after;
      if (after.expanded === 'true') wantKind('no-collapse') && t.hits.push({ kind: 'no-collapse', at: ['close'], detail: 'still aria-expanded="true"' });
      else {
        if (!after.focus && wantKind('focus')) t.hits.push({ kind: 'focus', at: ['close'], detail: `focus on ${after.active}` });
        if (!after.inView && wantKind('off-view')) t.hits.push({ kind: 'off-view', at: ['close'], detail: `toggle at ${after.top}px, top bar ${after.chromeTop}px` });
      }
    }
  }
  // Back as it was: folded (or open again, for one that was open at load).
  const want = t.openAtLoad ? 'true' : 'false';
  for (let i = 0; i < 2; i += 1) {
    const now = await page.evaluate((dd) => window.__folds.state(dd), d);
    if (now === want) break;
    if (now === 'gone') return false;
    const back = await page.evaluate((dd) => window.__folds.aim(dd), d);
    if (!back.found) return false;
    await clickAt(page, back, d);
    await settle(page, d, 2000);
  }
  return (await page.evaluate((dd) => window.__folds.state(dd), d)) === want;
}

async function runPage(page, ctx, load) {
  await load();
  const start = Date.now();
  const rest = await page.evaluate(() => window.__folds.fingerprint());
  const all = await page.evaluate(() => window.__folds.candidates(null));
  // Daily's task cards are one kind: a few of them say what the rest would.
  let rows = 0;
  const list = all.filter((c) => {
    if (!c.row) return true;
    rows += 1;
    if (rows > ROWS) ctx.dropped.rows += 1;
    return rows <= ROWS;
  });
  ctx.found = all.length;
  ctx.topLabels = new Set(all.map((c) => c.label));
  const top = list.slice(0, CAP);
  ctx.dropped.top += list.length - top.length;
  ctx.budget = CAP;
  ctx.nestedBudget = Math.max(0, CAP - top.length);
  for (const cand of top) {
    if (Date.now() - start > JOB_MS) {
      ctx.dropped.time += 1;
      continue;
    }
    let ok = false;
    try {
      ok = await testToggle(page, ctx, cand, 0);
    } catch (e) {
      ctx.tests.at(-1)?.notes.push(`error: ${String(e.message).slice(0, 160)}`);
      ctx.errors.push(`${cand.label}: ${String(e.message).slice(0, 160)}`);
    }
    const now = ok ? await page.evaluate(() => window.__folds?.fingerprint()).catch(() => null) : null;
    if (!ok || now !== rest) {
      ctx.reloads += 1;
      await load();
      const again = await page.evaluate(() => window.__folds.fingerprint()).catch(() => null);
      if (again !== rest) ctx.notes.push(`after a reload the page was not as it loaded (${String(again).slice(0, 80)})`);
    }
  }
}

function newCtx(route, width) {
  return { route, width, tests: [], errors: [], notes: [], reloads: 0, found: 0, dropped: { top: 0, nested: 0, rows: 0, time: 0 }, budget: CAP, nestedBudget: 0 };
}

async function openPage(browser, width, height, session) {
  const page = await browser.newPage();
  await page.setExtraHTTPHeaders({ 'CF-Connecting-IP': `10.91.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  const phone = width < 768;
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: THEME },
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  await page.evaluateOnNewDocument(
    (t, mode, v) => {
      try {
        if (t) localStorage.setItem('kreators.session', JSON.stringify({ state: { token: t }, version: 0 }));
        else localStorage.removeItem('kreators.session');
        localStorage.setItem('kreators.theme', JSON.stringify({ state: { mode }, version: 0 }));
        // The privacy card answered as a visitor's own Reject all would (lib/consent.ts's shape; `own`, so it is handed to the account), so it is never drawn and Back to top can show.
        localStorage.setItem('kreators.consent', JSON.stringify({ v, decided: true, own: true, choices: { attribution: false, embeds: false, marketing: false } }));
      } catch {
        // storage may be blocked
      }
    },
    session ? token : null,
    THEME,
    CONSENT_VERSION,
  );
  return page;
}

const jobs = [];
for (const [width, height] of WIDTHS) for (const shot of routes) jobs.push({ kind: 'route', shot, width, height });
// FOLDS_ROUTES matches a popup as `popup:<key>` (popup:week-plan).
if (POPUPS) for (const [width, height] of WIDTHS) for (const c of CASES) if (!((c.min && width < c.min) || (c.max && width > c.max)) && (!ROUTES || ROUTES.test(`popup:${c.key}`))) jobs.push({ kind: 'popup', c, width, height });

const results = [];
let next = 0;
let done = 0;
const t0 = Date.now();
async function worker() {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-first-run', '--disable-gpu'] });
  try {
    // A service worker from an older build never answers for this one.
    const first = await browser.newPage();
    await first.goto(`${ORIGIN}/`, { waitUntil: 'networkidle2', timeout: 20000 }).catch(() => {});
    await first
      .evaluate(async () => {
        for (const r of (await navigator.serviceWorker?.getRegistrations?.()) ?? []) await r.unregister();
        for (const k of await caches.keys()) await caches.delete(k);
      })
      .catch(() => {});
    await first.close();
    while (next < jobs.length) {
      const job = jobs[next++];
      const route = job.kind === 'route' ? job.shot.path : `popup:${job.c.key}`;
      const ctx = newCtx(route, `${job.width}x${job.height}`);
      const started = Date.now();
      let page;
      try {
        page = await openPage(browser, job.width, job.height, job.kind === 'popup' || job.shot.needsSession);
        if (job.kind === 'route') await runPage(page, ctx, () => loadRoute(page, job.shot.path));
        else {
          // runPage's first load opens it (opening it here as well opened every popup twice, and an `optional` one that depends on chance,
          // such as the card table's Read all, which shows only when a dealt card is cut, then failed the second time as a page error).
          let opened = false;
          try {
            await runPage(page, ctx, async () => {
              if (await reopenPopup(page, job.c)) {
                opened = true;
                return;
              }
              throw new Error(opened ? 'popup did not open again' : 'popup did not open');
            });
          } catch (e) {
            // An optional case that did not open (or not again) is a note, as drive-popups.mjs treats it; any other is an error.
            if (!(job.c.optional && /did not open/.test(String(e?.message)))) throw e;
            ctx.notes.push(`${e.message} (optional: it depends on what the page shows)`);
          }
        }
      } catch (e) {
        ctx.errors.push(`page: ${String(e.message).slice(0, 200)}`);
      } finally {
        await page?.close().catch(() => {});
      }
      results.push(ctx);
      done += 1;
      const tall = ctx.tests.filter((t) => t.tall).length;
      const hits = ctx.tests.reduce((n, t) => n + t.hits.filter((h) => h.kind !== 'extra').length, 0);
      const drop = Object.entries(ctx.dropped)
        .filter(([, v]) => v)
        .map(([k, v]) => `${v} ${k}`)
        .join(', ');
      process.stderr.write(`[${done}/${jobs.length}] ${route} ${ctx.width}: ${ctx.tests.length} tested of ${ctx.found}, ${tall} tall, ${hits} hits${drop ? `, dropped ${drop}` : ''}${ctx.errors.length ? `, ${ctx.errors.length} errors` : ''} (${Math.round((Date.now() - started) / 1000)}s)\n`);
    }
  } finally {
    await browser.close();
  }
}
await Promise.all(Array.from({ length: Math.min(PARALLEL, jobs.length) }, worker));

// ---------------------------------------------------------------------------------------------------------------------------------------
const order = new Map(jobs.map((j, i) => [`${j.kind === 'route' ? j.shot.path : `popup:${j.c.key}`} ${j.width}x${j.height}`, i]));
results.sort((a, b) => (order.get(`${a.route} ${a.width}`) ?? 0) - (order.get(`${b.route} ${b.width}`) ?? 0));
const tests = results.flatMap((r) => r.tests);
const hits = tests.flatMap((t) => t.hits.map((h) => ({ kind: h.kind, route: t.route, width: t.width, label: t.label, near: t.near, root: t.root ?? t.g, total: t.total, room: t.room, near24: t.total - t.room < 24, at: h.at.join(','), detail: h.detail })));
const fails = hits.filter((h) => FAIL.includes(h.kind));
for (const h of hits) {
  // "(by Npx)": only just taller than the room, where a few pixels of measuring decide.
  console.log(`${h.kind.padEnd(14)} ${h.route} ${h.width}  "${h.label}"${h.near ? ` (under "${h.near}")` : ''}  ${h.root ?? '?'}  ${h.total} vs ${h.room}${h.near24 ? ` (by ${h.total - h.room}px)` : ''}  [${h.at}]${h.detail ? `  ${h.detail}` : ''}`);
}
const byKind = {};
for (const h of hits) byKind[h.kind] = (byKind[h.kind] ?? 0) + 1;
const dropped = { top: 0, nested: 0, rows: 0, time: 0 };
for (const r of results) for (const k of Object.keys(dropped)) dropped[k] += r.dropped[k];
const notes = {};
for (const t of tests) for (const n of t.notes) notes[n.replace(/".*"|\d+/g, '…').slice(0, 60)] = (notes[n.replace(/".*"|\d+/g, '…').slice(0, 60)] ?? 0) + 1;
const errors = results.flatMap((r) => r.errors.map((e) => `${r.route} ${r.width}: ${e}`));
console.log(`\n${results.length} pages, ${tests.length} toggles tested (${tests.filter((t) => t.depth).length} inside another), ${tests.filter((t) => t.tall).length} tall, ${results.reduce((n, r) => n + r.reloads, 0)} reloads, ${Math.round((Date.now() - t0) / 1000)}s`);
const RAN = ALL_KINDS.filter(wantKind);
console.log(`hits by kind: ${RAN.map((k) => `${k} ${byKind[k] ?? 0}`).join(', ')}`);
for (const [w] of WIDTHS.map((x) => [x.join('x')])) {
  const row = {};
  for (const h of hits.filter((x) => x.width === w)) row[h.kind] = (row[h.kind] ?? 0) + 1;
  console.log(`  ${w}: ${tests.filter((t) => t.width === w).length} tested, ${tests.filter((t) => t.width === w && t.tall).length} tall, ${RAN.map((k) => `${k} ${row[k] ?? 0}`).join(', ')}`);
}
// Proof the run saw Back to top at all: it shows only past a screen of scrolling, so a toggle near a page's top never meets it, and it
// steps aside under every popup, so only the pages' looks count.
// Proof `in` mode was seen at all: of the looks where a shown bar was due, how many had one, and of those where it had to be hidden, how
// many hid it.
const barLooks = tests.flatMap((t) => (t.checks ?? []).map((ch) => ch.bar).filter(Boolean));
if (barLooks.length) {
  const due = (k) => barLooks.filter((b) => b.due === k);
  console.log(`in mode: ${tests.filter((t) => (t.checks ?? []).some((ch) => ch.bar)).length} tall toggles; a bar due in ${due('shown').length} looks and shown in ${due('shown').filter((b) => b.shown).length}; hidden due in ${due('hidden').length} and hidden in ${due('hidden').filter((b) => !b.shown).length}; ${due('either').length} looks within 24px of the line`);
} else if (tests.some((t) => t.tall)) console.log('in mode: no tall toggle was in `in` mode (a laptop width only?)');
const lows = tests.filter((t) => 'lowBtt' in t && !t.route.startsWith('popup:'));
if (lows.length) console.log(`Back to top drawn in ${lows.filter((t) => t.lowBtt).length} of ${lows.length} low looks${lows.some((t) => t.lowBtt) ? '' : ' (none: is a privacy or terms dialog still up?)'}`);
if (Object.values(dropped).some(Boolean)) console.log(`not tested: ${dropped.top} past the cap of ${CAP}, ${dropped.nested} inside others past the cap, ${dropped.rows} task cards past ${ROWS} a page, ${dropped.time} past the time limit`);
if (Object.keys(notes).length) console.log(`notes: ${Object.entries(notes).map(([k, v]) => `${k} (${v})`).join('; ')}`);
if (errors.length) {
  console.log(`${errors.length} errors:`);
  for (const e of errors) console.log(`  ${e}`);
}
if (process.env.FOLDS_JSON) fs.writeFileSync(process.env.FOLDS_JSON, JSON.stringify({ origin: ORIGIN, widths: WIDTHS, cap: CAP, rows: ROWS, kinds: RAN, byKind, dropped, errors, hits, tests, pages: results.map(({ tests: _t, ...r }) => r) }, null, 1));
process.exit(fails.length || errors.length ? 1 : 0);
