// Puts the theme a person picked (Light or Dark) on <html> before the first paint, so a cold load never flashes the other theme.
// lib/theme.ts owns the choice once React runs; this only reads what it saved (zustand persist under 'kreators.theme').
// A classic same-origin file, so the Content-Security-Policy needs nothing new (no inline script). System, or anything it cannot read,
// changes nothing. The two colours are the page bases of app.css, the same two lib/theme.ts and index.html's theme-color metas use.
(function () {
  try {
    var saved = JSON.parse(localStorage.getItem('kreators.theme') || 'null');
    var mode = saved && saved.state && saved.state.mode;
    if (mode !== 'light' && mode !== 'dark') return;
    document.documentElement.dataset.theme = mode;
    // The blank page before the stylesheet arrives follows the chosen theme too; once it loads, app.css's own color-scheme on :root wins.
    var scheme = document.querySelector('meta[name="color-scheme"]');
    if (scheme) scheme.setAttribute('content', mode);
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i += 1) metas[i].setAttribute('content', mode === 'dark' ? '#07090f' : '#eceffd');
  } catch (e) {
    // Private windows and blocked storage throw: the page then follows the device, as it always did.
  }
})();
