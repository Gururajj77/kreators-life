import { useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router';
import gsap from 'gsap';
import { prefersReducedMotion, useRunning } from '../components/fx/env';
import { Screen } from '../components/Screen';
import { SearchBox } from '../components/SearchBox';
import { TabBar } from '../components/TabBar';
import { RouteFallback } from '../components/RouteFallback';
import { useMe } from '../lib/queries';
import { useNoIndex } from '../lib/useNoIndex';
import { usePageMeta } from '../lib/usePageMeta';
import { useSession } from '../lib/store';
import { BTN_MD } from '../lib/ui';
import { SiteArrow, SITE_PRIMARY, SITE_SECONDARY } from './buttons';
import { SiteLayout } from './SiteLayout';
import { SiteSearch } from './SiteSearch';

/** Where each of the seven dots wanders while it is lost, from the middle of the picture, in pixels. */
const LOST: readonly [number, number][] = [
  [-78, -34],
  [-46, 38],
  [-14, -52],
  [20, 44],
  [50, -30],
  [82, 24],
  [-90, 14],
];
/** The ring the seven settle into round the wordmark's dot: radius, then each dot's place (the first at the top, clockwise), turned by `turn`. */
const RING = 46;
const ringAt = (i: number, turn = 0): [number, number] => {
  const a = ((i * 360) / 7 - 90) * (Math.PI / 180) + turn;
  return [Math.cos(a) * RING, Math.sin(a) * RING];
};
const DOT = 14;
const PILLAR_VARS = [1, 2, 3, 4, 5, 6, 7].map((i) => `var(--color-r${i})`);

/**
 * The not-found picture (2026-11-29, the founder: "make it motion designed"): the seven pillar dots wander apart, then find their way back
 * into a ring round the wordmark's seven-colour dot, and drift apart again, slowly, for as long as the page is open. Our own build with
 * GSAP: transform and opacity only, paused off screen and in a hidden tab (`useRunning`), and under reduced motion it is still, the seven
 * already round the dot. Decoration only.
 */
function LostDots({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const running = useRunning(ref);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const dots = [...host.querySelectorAll<HTMLElement>('[data-lost-dot]')];
    const home = host.querySelector<HTMLElement>('[data-home-dot]');
    if (!home) return;
    if (prefersReducedMotion()) {
      dots.forEach((d, i) => gsap.set(d, { x: ringAt(i)[0], y: ringAt(i)[1], opacity: 1 }));
      gsap.set(home, { opacity: 1, scale: 1 });
      return;
    }
    dots.forEach((d, i) => gsap.set(d, { x: LOST[i]![0], y: LOST[i]![1], opacity: 0.9 }));
    gsap.set(home, { opacity: 0, scale: 0.6 });
    const t = gsap.timeline({ repeat: -1, paused: true, repeatDelay: 0.6, defaults: { ease: 'sine.inOut' } });
    // Lost: each dot drifts a little where it is, out of step with the others.
    dots.forEach((d, i) => t.to(d, { x: `+=${i % 2 ? 10 : -10}`, y: `+=${i % 3 ? -8 : 8}`, duration: 1.6 }, i * 0.05));
    // Found: they come together into the ring, and the wordmark's dot rises in the middle.
    dots.forEach((d, i) => t.to(d, { x: ringAt(i)[0], y: ringAt(i)[1], opacity: 1, duration: 2.2, ease: 'power2.inOut' }, 1.8 + i * 0.08));
    t.to(home, { opacity: 1, scale: 1, duration: 1.2, ease: 'power2.out' }, 3.2);
    // While they rest together the ring turns one place round the middle (each dot moved along the circle, so only transforms change).
    const spin = { turn: 0 };
    t.to(spin, {
      turn: (2 * Math.PI) / 7,
      duration: 1.8,
      onUpdate: () => dots.forEach((d, i) => gsap.set(d, { x: ringAt(i, spin.turn)[0], y: ringAt(i, spin.turn)[1] })),
    }, 4.6);
    // Apart again, to where they started, and the middle dot fades.
    t.to(home, { opacity: 0, scale: 0.6, duration: 1.2, ease: 'power2.in' }, 6.4);
    dots.forEach((d, i) => t.to(d, { x: LOST[i]![0], y: LOST[i]![1], opacity: 0.9, duration: 2.2, ease: 'power2.inOut' }, 6.6 + i * 0.06));
    tl.current = t;
    return () => {
      t.kill();
      tl.current = null;
      gsap.set([...dots, home], { clearProps: 'transform,opacity' });
    };
  }, []);

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (running) t.play();
    else t.pause();
  }, [running]);

  return (
    <div ref={ref} aria-hidden="true" data-run={running ? '' : undefined} className={`relative h-[160px] w-[220px] shrink-0 ${className}`}>
      <span
        data-home-dot=""
        className="absolute top-1/2 left-1/2 block size-[36px] -translate-x-1/2 -translate-y-1/2 rounded-pill"
        style={{ background: `conic-gradient(${[...PILLAR_VARS, PILLAR_VARS[0]].join(', ')})` } as CSSProperties}
      />
      {PILLAR_VARS.map((c, i) => (
        <span key={c} data-lost-dot="" className="absolute top-1/2 left-1/2 block rounded-pill" style={{ width: DOT, height: DOT, marginTop: -DOT / 2, marginLeft: -DOT / 2, background: c }} />
      ))}
    </div>
  );
}

const HEADING = 'This page is not here';
const LINE = 'The link may be old, or the address has a typo.';

/**
 * Every address nobody has (2026-11-29, the founder: "unknown addresses need 404 page … 2 buttons go back to home page and give a search
 * button with a search bar along with help page"). A visitor gets it in the site's frame, with the site's own search; someone signed in gets
 * it in the app's frame, with the app's search. Go to Home is the one solid button (Home in the app, the site's home for a visitor) and Help
 * is beside it. The tab says Page not found and search engines are asked not to list the address: the static files answer an unknown
 * address with the app shell and a 200 (not_found_handling), so this page is a soft 404 (docs in R3 notes, the lead's call).
 *
 * The `*` route sits beside Shell, not under it, so the app's frame is drawn only for an account Shell would let into the app: setup done,
 * or come through an event (whose pages wear the tab bar anyway). Anyone else with a token (a device session still in setup, a closed
 * account, a server that cannot be reached) gets the site's frame, never the tab bar's tabs that would each bounce them (2026-11-29).
 */
export function NotFound() {
  const token = useSession((s) => s.token);
  useNoIndex(true);
  usePageMeta(null, { title: 'Page not found | kreators.app' });
  if (!token) return <SiteNotFound />;
  return <SignedInNotFound />;
}

function SignedInNotFound() {
  const me = useMe();
  if (me.isPending) return <RouteFallback tabs={false} />;
  const user = me.data?.user;
  return user && (user.onboardedAt || user.attendeeEvent) ? <AppNotFound /> : <SiteNotFound />;
}

function SiteNotFound() {
  return (
    <SiteLayout>
      <section aria-labelledby="not-found-heading" className="grid gap-lg pt-lg md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:pt-xl">
        <LostDots className="md:order-last" />
        <div className="min-w-0 max-w-[560px]">
          <p className="m-0 type-eyebrow text-ink-mute">Error 404</p>
          <h1 id="not-found-heading" className="type-hook mt-xs m-0 text-display-2">
            {HEADING}
          </h1>
          <p className="mt-sm m-0 text-lede text-ink-soft">{LINE}</p>
          <div className="mt-lg">
            <SiteSearch label="Search the site" />
          </div>
          <div className="mt-lg flex flex-wrap items-center gap-sm">
            <Link to="/" className={SITE_PRIMARY} data-main-action="">
              Go to Home
            </Link>
            <Link to="/help" className={SITE_SECONDARY}>
              Help
              <SiteArrow />
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function AppNotFound() {
  return (
    <>
      <Screen howTo={false}>
        <header>
          <LostDots />
          <p className="mt-md m-0 type-eyebrow text-ink-mute">Error 404</p>
          <h1 className="mt-xs m-0 text-large-title">{HEADING}</h1>
          <p className="mt-xs m-0 text-subhead text-ink-soft">{LINE}</p>
        </header>
        <div className="mt-lg">
          <SearchBox placeholder="Search apps, tasks, people and more" />
        </div>
        <div className="mt-lg flex flex-wrap items-center gap-sm">
          <Link to="/home" className={`toy btn-primary inline-flex items-center justify-center rounded-pill bg-ink px-md text-headline text-on-ink ${BTN_MD}`}>
            Go to Home
          </Link>
          <Link to="/help" className={`toy toy-ink btn-outline inline-flex items-center justify-center rounded-pill border border-ink/30 bg-card-strong px-md text-headline text-ink ${BTN_MD}`}>
            Help
          </Link>
        </div>
      </Screen>
      <div className="contents no-print">
        <TabBar />
      </div>
    </>
  );
}
