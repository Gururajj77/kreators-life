import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import { BookOpen, FileText, LayoutGrid, LifeBuoy } from 'lucide-react';
import { Icon } from '../components/Icon';
import { publicApi } from '../lib/api';
import { useSiteMeta } from '../lib/usePageMeta';
import { useDebounced } from '../lib/useDebounced';
import { FIELD_LINE } from '../lib/ui';
import { SITE_SECONDARY } from './buttons';
import { hitLine, searchSite, siteIndex, type SiteHitKind } from './searchIndex';

type Terms = typeof import('@kreators/shared/terms');

const KIND_ICON: Record<SiteHitKind, LucideIcon> = { pages: FileText, apps: LayoutGrid, questions: LifeBuoy, words: BookOpen };

/** The glossary, fetched once for the search (its own chunk, `shared-terms`); null until it is in, and the search works without it. */
function useTerms(): Terms | null {
  const [t, setT] = useState<Terms | null>(null);
  useEffect(() => {
    let alive = true;
    import('@kreators/shared/terms').then(
      (m) => alive && setT(m),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, []);
  return t;
}

/**
 * The public site's search box (2026-11-29, the founder: "a search button with a search bar"): a field and a Search button, the answers under
 * them as you type (after a short pause) and at once on Search, grouped as pages, apps, questions and words. It reads only what the site
 * already ships (site/searchIndex.ts), so typed words never leave the page. On Search the keyboard moves to the answers, or to the line
 * that says there are none, once the index is in (a Search pressed while it loads lands when it arrives; typing again calls it off).
 */
export function SiteSearch({ label = 'Search the site', placeholder = 'Try “invoice” or “streak”', autoFocus = false }: { label?: string; placeholder?: string; autoFocus?: boolean }) {
  const id = useId();
  const [q, setQ] = useState('');
  const [now, setNow] = useState<string | null>(null);
  const settled = useDebounced(q.trim(), 300);
  // Search shows the answers for what is in the field at once; typing shows them after the pause.
  const query = now ?? settled;
  const meta = useSiteMeta();
  const terms = useTerms();
  const join = useQuery({ queryKey: ['site', 'join'], queryFn: publicApi.join, staleTime: 5 * 60_000 });
  const index = useMemo(() => (meta ? siteIndex(meta, terms, Boolean(join.data?.inviteOnly)) : null), [meta, terms, join.data?.inviteOnly]);
  const groups = useMemo(() => (index ? searchSite(index, query) : []), [index, query]);
  const count = groups.reduce((n, g) => n + g.hits.length, 0);
  const live = query.length >= 2;
  const resultsRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const [jump, setJump] = useState(0);
  // Search asked for a jump that has not landed yet: it waits for the index, then lands once (a later glossary load never moves it again).
  const pendingJump = useRef(false);
  // After Search, the keyboard's place moves to the answers once they are drawn, or to the line that says there are none.
  useEffect(() => {
    if (!jump || !pendingJump.current || !index) return;
    pendingJump.current = false;
    (count > 0 ? resultsRef : statusRef).current?.focus({ preventScroll: false });
  }, [jump, index, count]);
  const said = !live ? '' : !index ? 'Getting the search ready' : count === 0 ? 'Nothing matches. Try another word, or read Help.' : count === 1 ? '1 result' : `${count} results`;

  return (
    <div>
      <form
        role="search"
        aria-label={label}
        onSubmit={(e) => {
          e.preventDefault();
          const t = q.trim();
          setNow(t);
          pendingJump.current = t.length >= 2;
          if (t.length >= 2) setJump((n) => n + 1);
        }}
      >
        <label htmlFor={id} className="block text-subhead font-semibold">
          {label}
        </label>
        <div className="mt-xs flex items-center gap-xs">
          <input
            id={id}
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setNow(null);
              pendingJump.current = false;
            }}
            placeholder={placeholder}
            autoFocus={autoFocus}
            autoComplete="off"
            enterKeyHint="search"
            aria-controls={live && count > 0 ? `${id}-results` : undefined}
            className={`${FIELD_LINE} min-w-0 flex-1 [&::-webkit-search-cancel-button]:hidden`}
          />
          <button type="submit" className={`${SITE_SECONDARY} shrink-0`}>
            Search
          </button>
        </div>
      </form>
      <p ref={statusRef} role="status" tabIndex={-1} className={live && count === 0 && index ? 'mt-xs m-0 text-subhead text-ink-soft focus-visible:outline-none' : 'sr-only'}>
        {said}
      </p>
      {live && count > 0 && (
        <div ref={resultsRef} id={`${id}-results`} role="region" aria-label="Search results" tabIndex={-1} className="mt-xs rounded-card bg-card p-sm shadow-toy-soft focus-visible:outline-none">
          {groups.map((g) => (
            <section key={g.kind} className="mt-sm first:mt-0">
              <h2 className="m-0 px-xs text-eyebrow uppercase text-ink-soft">{g.name}</h2>
              <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
                {g.hits.map((h) => (
                  <li key={`${h.title}|${h.to}`}>
                    <Link to={h.to} className="toy toy-flat flex items-center gap-sm rounded-tile bg-paper p-sm text-ink">
                      <span className="flex size-[36px] shrink-0 items-center justify-center rounded-pill bg-card text-ink-soft">
                        <Icon icon={KIND_ICON[h.kind]} size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-headline">{h.title}</span>
                        <span className="block text-caption text-ink-soft">{hitLine(h.text)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {g.more > 0 && <p className="mt-xs m-0 px-xs text-caption text-ink-soft">{g.more === 1 ? '1 more. Add a word to narrow it.' : `${g.more} more. Add a word to narrow it.`}</p>}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
