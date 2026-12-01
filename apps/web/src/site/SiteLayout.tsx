import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { CONSENT_VERSION } from '@kreators/shared';
import { BrandMark } from '../components/BrandMark';
import { SkipLink } from '../components/SkipLink';
import { useSession } from '../lib/store';
import { useFocusSession } from '../lib/focusSession';
import { FocusPill } from '../components/FocusPill';
import { useTheme } from '../lib/theme';
import { ThemeToggle } from '../components/ThemeToggle';
import { Segmented } from '../components/fx/Segmented';
import { useSlider } from '../components/fx/useSlider';
import { SITE_PRIMARY_SM } from './buttons';
import { setConsentSlot } from '../lib/consentSlot';

/** Where "Go to app" goes: straight in for people with a session, to sign in for everyone else. */
export function useAppEntry(): string {
  const token = useSession((s) => s.token);
  return token ? '/home' : '/signin';
}

/** Whether this device has still to answer the privacy question: lib/consent.ts's own reading of `kreators.consent`, kept here because
 *  that file is not in the first download. */
function consentAsked(): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem('kreators.consent') ?? 'null') as { v?: unknown; decided?: unknown } | null;
    return !(raw && typeof raw.v === 'number' && raw.v >= CONSENT_VERSION && raw.decided === true);
  } catch {
    return true;
  }
}

/** When this page load stops holding the privacy card's room: 6 s after the first public page held it, or at once (0) when the card has
 *  been in the slot. From then on the card's chunk is in (or is not coming), and it fills a new page's slot before that page paints, so a
 *  later page never holds a blank band, even on a device that cannot keep the answer (storage blocked). */
let holdEnd: number | null = null;

export function Logo() {
  return (
    <Link to="/" className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-[22px]">
      <BrandMark />
    </Link>
  );
}

/**
 * The frame of the public site. `minimal` is for pages a client opens from a link (the agency client page, invoices, agreements, documents):
 * the header keeps only the logo and the theme switch, with no Explore, Sign in or Go to app; the footer and its privacy links stay.
 */
export function SiteLayout({ children, wide = true, minimal = false }: { children: ReactNode; wide?: boolean; minimal?: boolean }) {
  const entry = useAppEntry();
  const token = useSession((s) => s.token);
  // Signed in with a focus clock running or paused: the pill sits beside the wordmark (in its place on a phone, where the header is tight).
  const clock = useFocusSession((s) => s.snap.active) && Boolean(token);
  const themeMode = useTheme((s) => s.mode);
  const setThemeMode = useTheme((s) => s.setMode);
  // Two classes, because Tailwind 4 orders `inline-flex` after `hidden`: a link that carries both would always show.
  const navBase =
    'relative min-h-[40px] tap-pad shrink-0 items-center whitespace-nowrap rounded-pill px-sm text-callout text-ink-soft transition-colors hover:text-ink aria-[current=page]:text-ink';
  // Phones keep only the logo, "Go to app" and the theme button; the rest comes back from the laptop breakpoint.
  const navWide = `hidden lg:inline-flex ${navBase}`;
  // The header frosts once the page has moved: a one-pixel marker at the very top tells us when it has left the screen (no scroll listener).
  const top = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = top.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // A pill that glides to the page you are on.
  const { pathname } = useLocation();
  const slide = useSlider<HTMLElement>('[aria-current="page"]', pathname);
  // The privacy card's room on an upright phone while its chunk is on the way, so the page does not jump down when it lands (CLS 0.28
  // on `/` before). CSS swaps the hold for the card in the same paint (`peer-not-empty:hidden`); once the card has been in the slot the
  // hold goes for good, so it never comes back after an answer, and after 6 s it goes anyway, so a card that never loads leaves no band.
  const [hold, setHold] = useState(() => (holdEnd === null || Date.now() < holdEnd) && consentAsked());
  const slotEl = useRef<HTMLDivElement | null>(null);
  const slotRef = useCallback((el: HTMLDivElement | null) => {
    slotEl.current = el;
    setConsentSlot(el);
  }, []);
  useEffect(() => {
    const el = slotEl.current;
    if (!hold || !el) return;
    const end = holdEnd ?? Date.now() + 6000;
    holdEnd = end;
    const done = () => {
      holdEnd = 0;
      setHold(false);
    };
    const seen = () => {
      if (el.childElementCount > 0) done();
    };
    const mo = new MutationObserver(seen);
    mo.observe(el, { childList: true });
    seen();
    const t = window.setTimeout(done, Math.max(0, end - Date.now()));
    return () => {
      mo.disconnect();
      window.clearTimeout(t);
    };
  }, [hold]);
  return (
    <div className="min-h-dvh overflow-x-clip text-ink">
      {/* The first stop on every page, as on an app screen (fixed while focused, so the clip above never cuts it). */}
      <SkipLink />
      <div ref={top} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-xs w-xs" />
      {/* `data-follow-wait`: on a phone, where this header scrolls with the page, a page's FollowStart bar waits until it has left, so its
          Go to app and the bar's Start free never show together (the founder, 2026-11-09). */}
      <header data-top-bar="" data-follow-wait="" data-scrolled={scrolled ? '' : undefined} className="fx-header safe-top relative z-30 md:sticky md:top-0">
        {/* The header and the footer are the same width on every page, like the home page; only the reading column narrows. */}
        <div className="mx-auto flex min-w-0 max-w-[1080px] items-center justify-between gap-sm px-md py-xs md:px-lg lg:px-xl">
          {clock ? (
            <span className="flex min-w-0 items-center gap-xs">
              <span className="hidden md:flex">
                <Logo />
              </span>
              <FocusPill compact />
            </span>
          ) : (
            <Logo />
          )}
          {minimal ? (
            <ThemeToggle />
          ) : (
            <nav ref={slide.ref} aria-label="Site" className="fx-slide fx-slide-paper flex min-w-0 items-center gap-xs">
              <NavLink to="/explore" className={navWide}>
                Explore
              </NavLink>
              <NavLink to="/features" end className={navWide}>
                Features
              </NavLink>
              {/* The short name, said in full to a screen reader and in a smart tip on hover or focus (the founder, 2026-11-29: "7 rp is 7
                  relationships pyramid"); the page itself opens by saying it. */}
              <NavLink to="/7rp" className={navWide} aria-label="7RP, the 7 Relationships Pyramid" data-tip="The 7 Relationships Pyramid">
                7RP
              </NavLink>
              <a href="/#brands" className={navWide}>
                For brands
              </a>
              <Link
                to={entry}
                className={`${SITE_PRIMARY_SM} shrink-0 whitespace-nowrap max-[380px]:px-sm`}
              >
                Go to app
              </Link>
              <ThemeToggle />
            </nav>
          )}
        </div>
      </header>
      {/* On a phone the privacy card, while it asks, sits here in the page's flow (ConsentPopup portals into it), so it covers nothing. */}
      <div ref={slotRef} data-consent-slot="" className="peer mx-auto max-w-[720px] px-md empty:hidden md:hidden" />
      {/* Its held room (above): the card's 243px and its 12px margin, 262px under 360px wide; only on an upright phone, since the card is
          shorter on a phone on its side. */}
      {!token && hold && <div aria-hidden="true" data-consent-hold="" className="h-[255px] max-[360px]:h-[274px] peer-not-empty:hidden min-[481px]:hidden md:hidden" />}
      {/* On this page (PageContents.tsx) draws here, so the keyboard meets it before the page and not after every control in it. */}
      <div data-contents-slot="" className="contents" />
      {/* No bottom padding of its own: the footer's 64px margin is the one gap after the page (with both, the last line sat 128px over
          the footer, an empty band). tabIndex -1 lets the skip link land here; the page is not a control, so it draws no ring. */}
      <main id="main" tabIndex={-1} className={`mx-auto ${wide ? 'max-w-[1080px]' : 'max-w-[720px]'} px-md focus-visible:outline-none md:px-lg lg:px-xl`}>{children}</main>
      {/* The footer (2026-11-05, laid out after the founder's FyndFlow footer): the brand and a glass card on the left, the links in three
          headed columns on the right, a hairline, then a bottom bar (who built it on the left, the main policies on the right), the
          privacy line, and the wordmark rising out of the foot behind fluted glass, over the four-colour ground. */}
      <footer className="site-footer relative mt-xl overflow-hidden rounded-t-card">
        <div className="relative mx-auto max-w-[1080px] px-md pt-xl md:px-lg lg:px-xl">
          <div className="grid gap-lg lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-xl">
            <div>
              <Logo />
              <div className="mt-sm rounded-tile bg-card-strong p-md shadow-toy-soft">
                <p className="m-0 text-subhead font-medium text-ink">
                  <span className="inline-block">Your work matters.</span> <span className="inline-block">So does the friend you keep meaning to call.</span>
                </p>
                <p className="mt-xs m-0 text-subhead text-ink-soft">On kreators.app, that call can sit on the same list as today’s edit.</p>
                <Segmented
                  label="Theme"
                  value={themeMode}
                  onChange={setThemeMode}
                  className="mt-md"
                  options={[
                    { value: 'system', label: 'Auto' },
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                  ]}
                />
              </div>
            </div>
            {/* Three columns, each with its heading; on a phone the first two side by side and Legal across both, its links in two columns. */}
            <nav aria-label="Footer" className="grid grid-cols-2 gap-x-md gap-y-lg sm:grid-cols-3">
              <FooterGroup title="Explore">
                <FooterLink to="/explore">Explore</FooterLink>
                <FooterLink to="/events">Events</FooterLink>
                <FooterLink to="/7rp">7RP</FooterLink>
                <FooterLink to="/features">Features</FooterLink>
                <FooterLink to="/features/books">Books</FooterLink>
                <FooterLink href="/#brands">For brands</FooterLink>
              </FooterGroup>
              <FooterGroup title="Get started">
                {/* Like the header: sign-in without a session, the app (Home) with one. */}
                <FooterLink to={entry}>{token ? 'Go to app' : 'Sign in'}</FooterLink>
                <FooterLink to="/pricing">Pricing</FooterLink>
                {/* Help is open to a visitor (2026-11-29): the questions, how each app works and the words, like an FAQ. */}
                <FooterLink to="/help">Help</FooterLink>
                <FooterLink to="/contact">Contact</FooterLink>
              </FooterGroup>
              <FooterGroup title="Legal" className="col-span-2 sm:col-span-1" listClassName="grid grid-cols-2 gap-x-md sm:grid-cols-1">
                <FooterLink to="/refunds">Refunds</FooterLink>
                <FooterLink to="/subprocessors">Subprocessors</FooterLink>
                <FooterLink to="/copyright">Copyright</FooterLink>
                <FooterLink to="/licences">Licences</FooterLink>
              </FooterGroup>
            </nav>
          </div>
          <div className="mt-xl flex flex-wrap-reverse items-center justify-between gap-x-lg gap-y-xs border-t border-line pt-sm text-subhead text-ink-soft">
            <p className="m-0 py-xs">
              © {new Date().getFullYear()} kreators.app. Built <span className="whitespace-nowrap">with ❤️</span> in India by{' '}
              <a href="https://brandingbum.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4 hover:text-ink-soft">
                BrandingBum
              </a>
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-x-md p-0">
              <li>
                <Link to="/terms" className="flex min-h-[44px] min-w-[44px] items-center hover:text-ink">
                  Terms
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="flex min-h-[44px] min-w-[44px] items-center hover:text-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('kreators:open-consent'))} className="flex min-h-[44px] min-w-[44px] items-center hover:text-ink">
                  Privacy choices
                </button>
              </li>
            </ul>
          </div>
          <p className="mt-xs m-0 text-caption text-ink-mute">Your journal and wellbeing are never shown to brands, staff, the leaderboard or Club selection.</p>
          <p className="mt-xs m-0 text-caption text-ink-mute">
            kreators.app cannot help in an emergency. If you might hurt yourself, call your local emergency number or go to the nearest hospital, and tell someone you trust. In India, call Tele-MANAS on 14416, day or night.
          </p>
        </div>
        {/* The wordmark, as big as the footer is wide, seen through fluted glass and cut by the ground: drawn by CSS (::before), so it is
            never read twice and never a text node. It is a link home (the founder, 2026-11-05): its name is the aria-label, and on
            hover or keyboard focus it rises a little and its fade lessens (".site-footer-mark" in app.css). */}
        <Link to="/" className="site-footer-mark" aria-label="kreators.app, back to the home page" />
        <div className="relative flex h-[8px]" aria-hidden="true" data-footer-ground>
          <span className="flex-1" style={{ background: 'var(--color-r6)' }} />
          <span className="flex-1" style={{ background: 'var(--color-r5)' }} />
          <span className="flex-1" style={{ background: 'var(--color-r4)' }} />
          <span className="flex-1" style={{ background: 'var(--color-earth)' }} />
        </div>
      </footer>
    </div>
  );
}

/** A footer column: a small heading over its links. */
function FooterGroup({ title, children, className = '', listClassName = '' }: { title: string; children: ReactNode; className?: string; listClassName?: string }) {
  return (
    <div className={className}>
      <h2 className="m-0 type-eyebrow text-ink-mute">{title}</h2>
      <ul className={`mt-xs m-0 list-none p-0 ${listClassName}`}>{children}</ul>
    </div>
  );
}

/** One footer link: on its own line, 44px tall, its words never wrapped. */
function FooterLink({ to, href, children }: { to?: string; href?: string; children: ReactNode }) {
  const cls = 'flex min-h-[44px] items-center whitespace-nowrap text-subhead text-ink-soft hover:text-ink';
  return <li>{href ? <a href={href} className={cls}>{children}</a> : <Link to={to ?? '/'} className={cls}>{children}</Link>}</li>;
}
