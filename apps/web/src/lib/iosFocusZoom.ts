/**
 * Safari on iPhone and iPad zooms the page in when a field whose text is under 16px takes focus, and does not zoom back out: every
 * filter (SELECT_SM), the pager's size picker and All tables' cells (FIELD_CELL) are 15px, the assistant's model picker 12px. In Safari
 * (and a Safari view an app opens, SFSafariViewController, which reads as Safari) a viewport of maximum-scale=1 stops that zoom on focus
 * and nothing else: Safari lets a person pinch to zoom whatever the tag says, since iOS 10. So it is set here, from script, in Safari
 * alone and after the first paint, never in index.html: on Android the same tag would block pinch zoom. (The accessibility pass,
 * 2026-11-29.)
 *
 * Every other window on iOS keeps the viewport it had: the app added to the Home Screen, and every other WebKit view (the browsers an app
 * opens a link in: Instagram, Facebook, LinkedIn, Gmail and the rest, which is where a shared /u/, /p/ or /events/ link opens; Chrome,
 * Firefox and Edge on iOS too). A WKWebView keeps to the page's scale limits unless its app says otherwise, so there the tag would refuse
 * a pinch and cost WCAG 1.4.4 (resize text). In those windows the small fields grow to 16px while they have focus instead (the iOS block
 * in app.css: the Home Screen app by its media query, the others by `data-ios-zoom-css` on <html>, set here).
 */

/** Safari's own user agent ends "Version/<n> [Mobile/<build>] Safari/<n>" with nothing after; an app that adds its own name breaks that. */
const SAFARI = /\bVersion\/[\d.]+(?: Mobile\/\w+)? Safari\/[\d.]+$/;
/** Browsers and in-app views known to carry Safari's words as well, checked again in case one ever ends the same way. */
const NOT_SAFARI = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser|Instagram|FBAN|FBAV|FBIOS|LinkedInApp|Line\/|Snapchat|Twitter|GmailiOS|Pinterest|musical_ly|BytedanceWebview|WhatsApp/;

export function stopFocusZoom(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  // `-webkit-touch-callout` exists only on iOS and iPadOS, the same test app.css uses for its iOS-only rules.
  if (!(typeof CSS !== 'undefined' && CSS.supports('-webkit-touch-callout', 'none'))) return;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return;
  const ua = navigator.userAgent;
  if (!SAFARI.test(ua) || NOT_SAFARI.test(ua)) {
    document.documentElement.dataset.iosZoomCss = '';
    return;
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!meta) return;
  const parts = meta.content
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && !/^maximum-scale\s*=/i.test(p));
  parts.push('maximum-scale=1');
  meta.content = parts.join(', ');
}
