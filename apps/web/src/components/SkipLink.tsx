import { useFocus } from '../lib/store';

const SKIP = 'toy toy-soft sr-only rounded-pill bg-card-strong px-md py-sm text-subhead font-medium text-ink focus:not-sr-only focus:inline-flex focus:min-h-[44px] focus:items-center focus:fixed focus:top-sm focus:left-sm focus:z-[60]';

/** "Skip to main content": the first control a keyboard reaches on an app screen. Out of sight until it has focus, then a pill at the top left. */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(e) => {
        const main = document.getElementById('main');
        if (!main) return;
        e.preventDefault();
        main.focus({ preventScroll: true });
        main.scrollIntoView({ block: 'start' });
      }}
      className={SKIP}
    >
      Skip to main content
    </a>
  );
}

/**
 * "Skip to the menu" (2026-11-29, the founder: "apply both fixes using best practices"): the second stop on an app screen, in the same
 * place and look as the first. The sidebar is drawn first on a laptop but comes after the whole page in the keyboard's order, so this moves
 * focus to the first link of the menu on screen (the laptop's sidebar, a phone's tab bar). A link, not a reordered page: the page, On this
 * page and the phone's corner buttons keep their places and nothing seen moves. Nothing while focus mode has put the menu away; hidden
 * with the page while the phone's assistant covers it (`data-under-assistant`).
 */
export function SkipToMenu() {
  const away = useFocus((s) => s.on);
  if (away) return null;
  return (
    <a
      href="#menu"
      data-under-assistant=""
      onClick={(e) => {
        e.preventDefault();
        const nav = Array.from(document.querySelectorAll<HTMLElement>('nav[aria-label="Main"]')).find((n) => n.getClientRects().length > 0);
        nav?.querySelector<HTMLElement>('a[href], button:not(:disabled)')?.focus();
      }}
      className={SKIP}
    >
      Skip to the menu
    </a>
  );
}
