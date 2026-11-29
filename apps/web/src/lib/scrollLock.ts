/**
 * The one lock on the page's own scroll, while a sheet or Mindfulness's full-screen cover is up. Holds are counted, so a sheet opened from
 * a sheet, or two closed in one render in any order, can never leave the page unable to scroll: the page's own value comes back only
 * when the last hold is let go.
 */
let holds = 0;
let was = '';

export function holdBodyScroll(): () => void {
  if (holds++ === 0) {
    const root = document.documentElement;
    // A scrollbar that takes room (Windows, Linux, a Mac set to always show them), read before the hold takes it away: the page keeps its
    // place for it while held (`gutter`, app.css: scrollbar-gutter on html), so the column, the fixed bars and the round buttons never
    // jump sideways as a sheet opens (2026-11-29). An overlay scrollbar (a phone, a Mac by default) takes none, and nothing changes.
    const bar = window.innerWidth - root.clientWidth > 0.5;
    was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // html stops clipping while the page is held (app.css, the root's clip), so body's hidden reaches the viewport. An attribute on html,
    // not a :has() on body's style: that rule made the browser restyle the whole page on every inline style any script wrote (the text
    // fixer took 20 s on /privacy instead of 3, 2026-11-29).
    root.dataset.scrollHeld = bar ? 'gutter' : '';
  }
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--holds === 0) {
      document.body.style.overflow = was;
      delete document.documentElement.dataset.scrollHeld;
    }
  };
}
