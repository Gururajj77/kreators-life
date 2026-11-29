import { byKey, MODULES } from '@kreators/shared';
import { sayStatus } from './sayStatus';
import { PAGE_TITLE_EVENT, pageTitle } from './usePageMeta';

/**
 * Each page's name in the tab (WCAG 2.4.2) and, after the first page, said once to a screen reader (WCAG 4.1.3), since a tap on a link
 * takes the old page away and leaves focus on the body. Run by `Root` (App.tsx) on every change of path, never on a tab, a filter, a
 * page of a list or a hash; its own chunk after the first paint.
 *
 * The name: fixed words for the pages whose title would mislead (Apps, Profile, the two chats, Plans, the doors); the app's own name on its own path
 * (so Home's greeting or a cover's person never stands in for the page); else the page's first heading once drawn; else the app the
 * path sits under. A page that names itself (the public site through usePageMeta, a person's public page) keeps its own title, and is
 * still said by its heading. A page with no name at all goes back to the shell's title, so it never keeps the last page's.
 */
const FIXED = byKey<Record<string, string | undefined>>([
  ['/apps', 'Apps'],
  ['/you', 'Profile'],
  ['/onboarding', 'Setting up'],
  ['/session', 'Strategy session'],
  ['/plans', 'Plans and credits'],
  // The doors set their own titles (usePageMeta in Auth.tsx and Welcome.tsx) and keep them; these are the same words, so the name said
  // on arrival matches the tab, and a tab whose title a focus clock held still gets the door's name, never its h1 ("Welcome back").
  ['/signin', 'Sign in'],
  ['/signup', 'Create your account'],
  ['/start', 'Start free'],
]);
const SHELL_TITLE = 'kreators.app';
const WAIT_MS = 4000;

// Whether a page's own usePageMeta holds the title now (the doors, a product, a client's paper set theirs): the last title it sent on
// PAGE_TITLE_EVENT, null once it put the shell's back on leaving; undefined until one is heard, and then read once from the tab's title,
// for the page that was open before this loaded (a running focus clock's title, " · kreators.app", is not a page's).
let metaTitle: string | null | undefined;
let sending = false;
window.addEventListener(PAGE_TITLE_EVENT, (e) => {
  const t = (e as CustomEvent<unknown>).detail;
  if (!sending && typeof t === 'string') metaTitle = t === SHELL_TITLE ? null : t;
});

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

function heading(): string {
  const h = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('h1');
  if (!h || h.closest('[aria-busy="true"]')) return '';
  // innerText, not textContent: a heading drawn word by word holds a <br> with no space beside it.
  return clean(h.innerText || h.textContent || '');
}

function underModule(path: string): string {
  let best = '';
  let name = '';
  for (const m of MODULES) {
    if (path.startsWith(`${m.path}/`) && m.path.length > best.length) {
      best = m.path;
      name = m.name;
    }
  }
  return name;
}

function setTitle(title: string) {
  if (document.title !== title) document.title = title;
  // A running focus clock keeps this aside and puts its own title straight back (FocusRounds).
  sending = true;
  try {
    window.dispatchEvent(new CustomEvent(PAGE_TITLE_EVENT, { detail: title }));
  } finally {
    sending = false;
  }
}

/** Names the page at `path`; `say` also says the name once. Returns a stop for a page left before its name was found. */
export function nameRoute(path: string, say: boolean): () => void {
  let frame = 0;
  const own = /^\/(u|people)\//.test(path);
  const known = FIXED[path] ?? MODULES.find((m) => m.path === path)?.name ?? '';
  const until = performance.now() + WAIT_MS;
  const finish = (name: string, words: string) => {
    if (metaTitle === undefined) metaTitle = document.title && document.title !== SHELL_TITLE && !document.title.endsWith(' · kreators.app') ? document.title : null;
    const site = own || metaTitle !== null || Boolean(document.querySelector('.site-footer'));
    if (!site) setTitle(name ? pageTitle(name) : SHELL_TITLE);
    if (say && words) sayStatus(words);
  };
  const look = () => {
    const words = heading();
    if (words) return finish(words, words);
    if (performance.now() > until) return finish(underModule(path), '');
    frame = requestAnimationFrame(look);
  };
  if (known) finish(known, known);
  else look();
  return () => cancelAnimationFrame(frame);
}
