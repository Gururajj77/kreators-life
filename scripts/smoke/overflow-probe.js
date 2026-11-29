// A probeFile for shoot.mjs (SHOOT_PROBE=scripts/smoke/overflow-probe.js).
// Evaluated in the page: says whether the page scrolls sideways, then names up to five runs of words that pass the screen's right edge
// (a long word or address whose own box stays card-wide, which the element walk cannot see), then lists every element that pokes past the
// screen's edges, unless an ancestor scrolls or clips it on purpose. Each hit is { line }.
(() => {
  const w = document.documentElement.clientWidth;
  const hits = [];
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const sideways = sw > w + 1;
  if (sideways) hits.push({ line: `page scrolls sideways: ${sw}px wide on a ${w}px screen` });
  const where = (el) => {
    const parts = [];
    let e = el;
    for (let i = 0; e && e !== document.body && i < 3; i += 1) {
      const cls = (e.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 3).join('.');
      parts.unshift(`${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${cls ? `.${cls}` : ''}`);
      e = e.parentElement;
    }
    return parts.join(' > ');
  };
  const clipped = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX) || /(auto|scroll|hidden|clip)/.test(cs.overflow)) return true;
      p = p.parentElement;
    }
    return false;
  };
  // Inside a fixed bar (the tab bar, the assistant's button): its place follows the wider page once the page scrolls sideways, so it
  // only points away from the cause then. While the page does not scroll sideways, a fixed bar's own content past the screen is real.
  const fixedMemo = new Map();
  const inFixed = (el) => {
    if (!el || el === document.body || el === document.documentElement) return false;
    if (fixedMemo.has(el)) return fixedMemo.get(el);
    const v = getComputedStyle(el).position === 'fixed' || inFixed(el.parentElement);
    fixedMemo.set(el, v);
    return v;
  };
  const seen = new Set();
  // Words past the edge: a text node's own line boxes, at most five a page, listed first.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let textHits = 0;
  for (let node = walker.nextNode(); node && textHits < 5; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    const parent = node.parentElement;
    if (!parent || !text.trim()) continue;
    const pcs = getComputedStyle(parent);
    if (pcs.display === 'none' || pcs.visibility === 'hidden') continue;
    // A box that clips its own words (a truncated title) or sits in one that scrolls or clips keeps them out of sight on purpose.
    if (inFixed(parent) || /(auto|scroll|hidden|clip)/.test(pcs.overflowX) || /(auto|scroll|hidden|clip)/.test(pcs.overflow) || clipped(parent)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    let right = -Infinity;
    for (const rect of range.getClientRects()) if (rect.width > 0 && rect.right > right) right = rect.right;
    if (right <= w + 1) continue;
    const key = `text:${where(parent)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    textHits += 1;
    hits.push({ line: `text past the edge: ${where(parent)}: right ${Math.round(right)} of ${w}px "${text.trim().slice(0, 40)}"` });
  }
  for (const el of document.querySelectorAll('body *')) {
    if (hits.length > 20) break;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (sideways && inFixed(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right <= w + 1 && r.left >= -1) continue;
    if (clipped(el)) continue;
    const key = where(el);
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push({ line: `${key}: ${Math.round(r.left)} to ${Math.round(r.right)} of ${w}px${el.textContent ? ` "${el.textContent.trim().slice(0, 40)}"` : ''}` });
  }
  return hits;
})()
