import type { CSSProperties } from 'react';
import { BOOK_AUTHOR, BOOKS, type Book } from '@kreators/shared';
import { BackLink } from '../components/PageHeader';
import { Link } from 'react-router';
import { Fold } from '../components/Fold';
import { useSession } from '../lib/store';
import { tie } from '../lib/text';
import { useBookEntry } from './bookEntry';
import { GuideLine } from './GuideLine';
import { SiteLayout } from './SiteLayout';
import { SiteArrow, SITE_CHIP_BASE, SITE_LINK_INLINE, SITE_PRIMARY } from './buttons';

/**
 * The eight chapter titles of each of the founder's books (`BOOKS` in shared), from each book's own contents, for the public
 * Books page (here since 2026-11-07, so the landing page does not carry them). The book's own words; nothing here is written for it.
 */
export const BOOK_CHAPTERS: Readonly<Record<string, readonly string[]>> = {
  'the-relationship-method': [
    'The Invisible Weight',
    'The Bucket Model',
    'Energy in Storage',
    'The 7 Relationships Pyramid',
    'The Spiritual Infrastructure',
    'The Internal Core',
    'The Social Ecosystem',
    'Living in Perpetual Flow',
  ],
  'dictionary-of-mistakes-for-creators': [
    'The Invisible Mistake Loop',
    'Identity & Authenticity Mistakes',
    'Communication & Speaking Mistakes',
    'Consistency, Procrastination & Compounding',
    'Imposter Syndrome & Self-Doubt',
    'Creator Relationships & Social Capital',
    'Attention, Positioning & Growth Mistakes',
    'Monetization & Leverage Mistakes',
  ],
  'dictionary-of-mistakes-for-20s': [
    'The Invisible Mistake Loop: Why Awareness Isn’t Enough',
    'Health: The Slow Decay of the Infinite Resource',
    'Wealth: Leaks, Leads, and Behavioral Levers',
    'Connections: Relationships as Pattern Problems',
    'Career: The Transition from Employee to Leader',
    'Creation: Mistakes in the Creator Economy',
    'Identity: The Error of the Static Self',
    'The Anti-Mistake OS: Living by Design',
  ],
};

/** A book's front cover, same-origin, at the covers' own shape (893 by 1263). */
export function BookCover({ book, className = '', eager = false }: { book: Book; className?: string; eager?: boolean }) {
  return (
    <img
      src={book.cover}
      alt={book.coverAlt}
      width={893}
      height={1263}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`block h-auto w-full rounded-inner bg-paper shadow-toy-soft ${className}`}
    />
  );
}

/** The book's own words: the back cover where there is one, else the front cover's line. Quoted, never written for it. */
function CoverWords({ book }: { book: Book }) {
  if (book.back.length === 0) {
    return (
      <blockquote className="prose-long m-0 border-l-2 border-line pl-sm text-prose text-ink-soft">
        <p className="m-0">{book.tagline}.</p>
        <p className="mt-xs m-0">{book.subtitle}.</p>
      </blockquote>
    );
  }
  return (
    <blockquote className="prose-long m-0 border-l-2 border-line pl-sm text-prose text-ink-soft">
      {book.back.map((p) => (
        <p key={p} className="m-0 mb-xs">
          {p}
        </p>
      ))}
      {book.inside.length > 0 && (
        <>
          <p className="m-0 font-semibold text-ink">{book.insideLead}</p>
          <ul className="mt-xs m-0 grid list-disc gap-xs pl-md">
            {book.inside.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </>
      )}
      {book.closing && <p className="mt-xs m-0">{book.closing}</p>}
    </blockquote>
  );
}

function Chapters({ slug }: { slug: string }) {
  const list = BOOK_CHAPTERS[slug] ?? [];
  return (
    <ol className="m-0 grid list-decimal gap-xs pl-lg text-callout text-ink-soft">
      {list.map((c) => (
        <li key={c}>{c}</li>
      ))}
    </ol>
  );
}

/**
 * The public Books page (at /features/books): the founder's three books, each with its cover, its own words and its chapters,
 * and the way into its course. The books are not sold here; the page says only what the app does with them.
 */
export function Books() {
  const token = useSession((s) => s.token);
  const course = useBookEntry();
  return (
    <SiteLayout>
      {/* The guide sits beside the words only from 1200px, where it stands in the margin; narrower, a 128px guide beside them left its
          line a word or two wide, so it sits under them, at the right. */}
      <header
        data-pillar="guru"
        className="wash mt-lg grid gap-md rounded-card bg-card p-md shadow-toy-soft min-[1200px]:grid-cols-[3fr_2fr] min-[1200px]:items-center md:p-lg"
        style={{ '--wash': 'var(--color-r6)' } as CSSProperties}
      >
        <div>
          <BackLink to="/features">All features</BackLink>
          <h1 className="type-hook mt-xs text-display-1">
            Three books, <em>three courses</em>
          </h1>
          <p className="mt-sm m-0 max-w-[560px] text-callout text-ink-soft">
            {BOOK_AUTHOR}, the founder of kreators.app, wrote all three. He left college to live as a monk and came back with this idea: seven relationships make a life.
          </p>
          {/* One main action (site/buttons.ts): Start free for a visitor, the courses for someone signed in. */}
          <div className="mt-md flex flex-wrap items-center gap-sm">
            {token ? (
              <Link to={course} className={SITE_PRIMARY}>
                Read the courses in the app
              </Link>
            ) : (
              <Link to="/start" className={SITE_PRIMARY}>
                Start free
              </Link>
            )}
          </div>
        </div>
        <GuideLine host="guru" side="right" mood="excited" size={128} className="justify-self-stretch">
          Read a lesson, then try one thing today.
        </GuideLine>
      </header>

      <ul className="mt-lg grid list-none gap-lg p-0 m-0">
        {BOOKS.map((b) => (
          <li key={b.slug} id={b.slug} data-contents-section="" className="scroll-mt-xl">
            <article className="grid gap-md rounded-card bg-card p-md shadow-toy-soft md:grid-cols-[240px_1fr] md:p-lg" aria-labelledby={`${b.slug}-title`}>
              <div className="mx-auto w-[180px] md:w-full">
                <BookCover book={b} eager />
              </div>
              {/* The words at the top, the way into the course at the foot on the right, level with the cover's foot: the column used to end
                  in a lone link under the folds with an empty band below it. */}
              <div className="flex min-w-0 flex-col">
                <h2 id={`${b.slug}-title`} className="type-hook m-0 text-display-3">
                  {tie(b.title)}
                </h2>
                <p className="mt-xs m-0 text-callout text-ink-soft">{b.subtitle}</p>
                {b.slug === 'the-relationship-method' && (
                  <p className="mt-sm m-0 text-callout text-ink">
                    Where the seven relationships come from.{' '}
                    <Link to="/7rp" className={SITE_LINK_INLINE}>
                      Meet the seven
                    </Link>
                  </p>
                )}
                <div className="mt-sm grid gap-xs">
                  <Fold title={`From the ${b.back.length > 0 ? 'back' : 'front'} cover`} keep>
                    <div className="px-sm pb-sm">
                      <CoverWords book={b} />
                    </div>
                  </Fold>
                  <Fold title="The eight chapters" keep>
                    <div className="px-sm pb-sm">
                      <Chapters slug={b.slug} />
                    </div>
                  </Fold>
                </div>
                <p className="mt-auto m-0 flex justify-end pt-md">
                  <Link to={course} className={`${SITE_CHIP_BASE} px-md`}>
                    Read the course in the app
                    <SiteArrow />
                  </Link>
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>

      <p className="type-measure mt-lg m-0 text-subhead text-ink-soft">
        Each lesson names the chapter it comes from. Where we add a tip of our own, it says so.
      </p>
    </SiteLayout>
  );
}
