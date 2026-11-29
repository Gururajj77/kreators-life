import { createElement, lazy, useState, type ComponentType } from 'react';
import { BTN_MD } from './ui';

/**
 * A screen that downloads when it is first opened.
 *
 * `lazyNamed(() => import('../screens/Store'), 'Store')` is `React.lazy` for a named export. If the download
 * fails (most often a new version went out and the old file is gone) the page reloads once to pick up the new
 * files, through freshReload below. The guard is the time of that reload in sessionStorage: a second failure
 * within a minute shows a short line saying so, with a Reload of its own, instead of reloading again, so it can
 * never loop (a part that loads fine no longer clears it: on a reloaded page the small parts Root mounts can come
 * from the cache while the screen still fails, and clearing on them reloaded over and over).
 */
const GUARD = 'kreators.chunkReload';
/** How long one automatic reload covers. Long enough for the wait below, the reload and the page's first screen. */
const GUARD_MS = 60_000;
/** The longest wait for a newer service worker to take the page before reloading anyway (Slow 4G fetches the shell in about 8 s). */
const NEW_WORKER_MS = 15_000;

function guard(): { tried: () => boolean; mark: () => void } {
  return {
    tried: () => {
      try {
        // An older tab kept '1' here; that reads as long ago, so it never blocks a reload.
        const at = Number(sessionStorage.getItem(GUARD));
        return Number.isFinite(at) && at > Date.now() - GUARD_MS;
      } catch {
        return true; // no storage means we cannot guard a reload, so never reload
      }
    },
    mark: () => {
      try {
        sessionStorage.setItem(GUARD, String(Date.now()));
      } catch {
        /* ignore */
      }
    },
  };
}

let reloading = false;

/**
 * Reloads the page onto the release that is live now. A tab, or the installed app resumed from the background, can outlive a deploy
 * while the old service worker still runs it, and that worker answers every navigation with its own precached shell: a plain reload
 * would load the old release again, whose screens the server no longer has, and fail the same way. So while a worker controls the page
 * this first asks for the newest one. When a newer one is on its way, it waits for it to take the page (it installs with skipWaiting
 * and clientsClaim, so `controllerchange` fires the moment it is ready), at most NEW_WORKER_MS, then reloads. With no worker, nothing
 * newer, a worker that fails to install, no connection or a failed check, it reloads at once, as before; offline, the old shell answers
 * from the cache and the screen says to check the connection. A second call while one is under way does nothing. `onReload` runs just
 * before the page goes (reloadOnce marks its minute there, so the minute counts from the reload, not from the start of the wait).
 */
export function freshReload(onReload?: () => void): void {
  if (reloading) return;
  reloading = true;
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    onReload?.();
    window.location.reload();
    // Still here a while later (a "leave this page?" prompt was answered Stay): a later Reload tap may try again.
    window.setTimeout(() => {
      reloading = false;
    }, 10_000);
  };
  let sw: ServiceWorkerContainer | undefined;
  try {
    sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  } catch {
    sw = undefined;
  }
  if (!sw?.controller) return go();
  sw.addEventListener('controllerchange', go, { once: true });
  window.setTimeout(go, NEW_WORKER_MS);
  sw.getRegistration()
    .then(async (reg) => {
      if (!reg) return go();
      // Resolves once the check is done: a newer worker is then installing (or waiting), else there is nothing newer.
      await reg.update();
      const next = reg.installing ?? reg.waiting;
      // Nothing newer, or one that already failed to install: the reload gets what is live now.
      if (!next || next.state === 'redundant') return go();
      next.addEventListener('statechange', () => {
        if (next.state === 'redundant') go();
      });
    })
    .catch(go);
}

// A Reload of its own, in CrashScreen's look (CrashCatcher.tsx): an installed app has no reload control and pull to refresh is off. A tap
// always reloads, through freshReload, so it lands on the live release; only the automatic reload keeps to once a minute.
function ChunkFailed() {
  const [going, setGoing] = useState(false);
  return createElement(
    'div',
    { className: 'mx-auto flex min-h-[50dvh] max-w-[480px] flex-col items-center justify-center gap-sm px-md text-center', role: 'alert' },
    createElement('p', { className: 'm-0 text-headline' }, 'This page could not load.'),
    createElement('p', { className: 'm-0 text-subhead text-ink-soft' }, 'Check your connection, then reload.'),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => {
          setGoing(true);
          freshReload();
        },
        'aria-disabled': going || undefined,
        className: `toy btn-primary inline-flex items-center justify-center rounded-pill bg-ink px-md text-headline text-on-ink ${BTN_MD}`,
      },
      going ? 'Reloading…' : 'Reload',
    ),
  );
}

/** Reloads the page once to pick up a new version's files, guarded as above; false when it already tried within the minute (or cannot
 *  guard), so the caller shows its own fallback. True also while a reload is already under way, since the page is going away. main.tsx
 *  uses it for the motion chunk too. */
export function reloadOnce(): boolean {
  if (reloading) return true;
  const g = guard();
  if (g.tried()) return false;
  // Marked now, so nothing else reloads during the wait, and again as the page goes, so the minute starts at the reload.
  g.mark();
  freshReload(g.mark);
  return true;
}

export function lazyNamed<M extends Record<string, unknown>, K extends keyof M>(load: () => Promise<M>, name: K) {
  return lazy<ComponentType<any>>(() =>
    load().then(
      (m) => ({ default: m[name] as ComponentType<any> }),
      (err) => {
        // The page is going away; never settle so nothing renders in between.
        if (reloadOnce()) return new Promise<never>(() => {});
        console.error('Could not load a page', err);
        return { default: ChunkFailed };
      },
    ),
  ) as unknown as ComponentType<M[K] extends ComponentType<infer P> ? P : Record<string, never>>;
}
