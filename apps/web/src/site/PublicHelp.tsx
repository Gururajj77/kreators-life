import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { formatCount, HELP_FAQ, MODULE_GROUP_ORDER, MODULE_GROUPS, type ModuleGroup } from '@kreators/shared';
import { Fold } from '../components/Fold';
import { FilterSelect } from '../components/FilterSelect';
import { publicApi } from '../lib/api';
import { usePageMeta, useSiteMeta } from '../lib/usePageMeta';
import { useParamState } from '../lib/useParamState';
import { SITE_FEATURES } from './content';
import { LegalPage } from './legalBits';
import { SiteArrow, SITE_LINK, SITE_SECONDARY } from './buttons';
import { SiteSearch } from './SiteSearch';
import { questionAnchor, wordsAnchor } from './searchIndex';

type HelpModule = typeof import('@kreators/shared/help');
type TermsModule = typeof import('@kreators/shared/terms');

/** A chunk fetched once after the page is drawn (How it works' steps, the glossary): null until it is in; a failed fetch leaves its part saying so. */
function useLater<T>(load: () => Promise<T>): { value: T | null; failed: boolean } {
  const [state, setState] = useState<{ value: T | null; failed: boolean }>({ value: null, failed: false });
  useEffect(() => {
    let alive = true;
    load().then(
      (value) => alive && setState({ value, failed: false }),
      () => alive && setState({ value: null, failed: true }),
    );
    return () => {
      alive = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

/** The groups a visitor sees (the team's Operations has no public app), in the one order. */
const GROUPS = MODULE_GROUP_ORDER.filter((g) => SITE_FEATURES.some((m) => m.group === g));
const GROUP_ITEMS: readonly { key: 'all' | ModuleGroup; label: string }[] = [{ key: 'all', label: 'Every group' }, ...GROUPS.map((g) => ({ key: g, label: MODULE_GROUPS[g] }))];

/** Each id once: a second question that would read to the same id gets a number, so a result never opens the wrong fold. */
function uniqueIds(words: readonly string[], make: (w: string) => string): string[] {
  const seen = new Map<string, number>();
  return words.map((w) => {
    const base = make(w);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

/**
 * Help for a visitor, like an FAQ (2026-11-29, the founder: "make help page public on frontend like faq"). Someone signed in still gets the
 * app's own Help at /help (screens/Help.tsx); a visitor gets this page in the site's frame: a search over the site, the fair questions,
 * how the app is used, how each app works in short (its first step, with the rest on the app's own page), the words we use, and how to reach
 * the team. Every part folds, so a phone reads a list of questions, not a wall. The build writes the same words into /help's static copy
 * (scripts/seo/build-static.mjs), so a reader that runs no script reads them too. Each fold has an id a search result opens.
 */
export function PublicHelp() {
  usePageMeta('/help');
  const meta = useSiteMeta();
  const join = useQuery({ queryKey: ['site', 'join'], queryFn: publicApi.join, staleTime: 5 * 60_000 });
  const faq = meta ? meta.siteFaq(Boolean(join.data?.inviteOnly)) : [];
  const how = useLater<HelpModule>(() => import('@kreators/shared/help'));
  const terms = useLater<TermsModule>(() => import('@kreators/shared/terms'));
  // A group the page does not list (a typo, an old link, the team's own `manage`) reads as Every group, so the select and the list agree.
  const [rawGroup, setGroup] = useParamState('group', 'all');
  const group: 'all' | ModuleGroup = (GROUPS as readonly string[]).includes(rawGroup) ? (rawGroup as ModuleGroup) : 'all';
  const shownGroups = group === 'all' ? GROUPS : GROUPS.filter((g) => g === group);
  const words = useMemo(() => terms.value?.termGroups() ?? [], [terms.value]);
  // Ids for both lists of questions together, so the two never share one.
  const allQuestions = [...faq.map((f) => f.q), ...HELP_FAQ.map((f) => f.q)];
  const ids = uniqueIds(allQuestions, questionAnchor);
  const faqIds = ids.slice(0, faq.length);
  const useIds = ids.slice(faq.length);

  return (
    <LegalPage title="Help and answers" lede="The questions people ask first, how each app works, and the words we use. No account needed." reading={false}>
      <section className="mt-lg" aria-label="Search">
        <SiteSearch label="Search Help and the site" />
      </section>

      {faq.length > 0 && (
        <section className="mt-xl" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="m-0 text-title2">
            Fair questions
          </h2>
          <p className="mt-xs m-0 text-subhead text-ink-soft">What people want to know before they start.</p>
          <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
            {faq.map((f, i) => (
              <li key={f.q}>
                <Fold id={faqIds[i]} title={f.q} keep>
                  <p className="prose-long m-0 px-sm pb-sm text-prose text-ink-soft">{f.a}</p>
                </Fold>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-xl" aria-labelledby="use-heading">
        <h2 id="use-heading" className="m-0 text-title2">
          Using kreators.app
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">How the everyday parts work, once you are in.</p>
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {HELP_FAQ.map((f, i) => (
            <li key={f.q}>
              <Fold id={useIds[i]} title={f.q} keep>
                <p className="prose-long m-0 px-sm pb-sm text-prose text-ink-soft">{f.a}</p>
              </Fold>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-xl" aria-labelledby="apps-heading">
        <h2 id="apps-heading" className="m-0 text-title2">
          How each app works
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">Each app in a line or two. Its own page has every step.</p>
        <div className="mt-sm">
          <FilterSelect label="Group" value={group} items={GROUP_ITEMS} onChange={setGroup} />
        </div>
        {how.failed && <p className="mt-sm m-0 text-subhead text-ink-soft">The steps could not load. Each app’s page has them.</p>}
        {shownGroups.map((g) => {
          const apps = SITE_FEATURES.filter((m) => m.group === g);
          return (
            <div key={g} className="mt-md">
              <h3 className="m-0 type-eyebrow text-ink-mute">{MODULE_GROUPS[g]}</h3>
              <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
                {apps.map((m) => {
                  const first = how.value?.HOW_TO[m.key]?.steps[0];
                  return (
                    <li key={m.key}>
                      <Fold id={`app-${m.key}`} title={m.name} keep>
                        <div className="px-sm pb-sm">
                          {first ? <p className="prose-long m-0 text-prose text-ink-soft">{first}</p> : !how.failed && <p className="m-0 text-subhead text-ink-soft">Getting the steps</p>}
                          <Link to={`/features/${m.key}`} className={`${SITE_LINK} mt-xs`}>
                            Every step of {m.name}
                            <SiteArrow />
                          </Link>
                        </div>
                      </Fold>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="mt-xl" aria-labelledby="words-heading">
        <h2 id="words-heading" className="m-0 text-title2">
          Words we use
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">The words the app made up, in plain ones.</p>
        {terms.failed && <p className="mt-sm m-0 text-subhead text-ink-soft">The words could not load. Try again in a moment.</p>}
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {words.map((g) => (
            <li key={g.name}>
              <Fold id={wordsAnchor(g.name)} title={g.name} hint={formatCount(g.terms.length)} keep>
                <ul className="m-0 flex list-none flex-col gap-xs p-0">
                  {g.terms.map(([word, meaning]) => (
                    <li key={word} className="prose-long rounded-tile bg-card p-sm text-prose shadow-toy-soft">
                      <span className="font-semibold">{word}</span>
                      <span className="text-ink-soft"> {meaning}</span>
                    </li>
                  ))}
                </ul>
              </Fold>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-xl" aria-labelledby="team-heading">
        <h2 id="team-heading" className="m-0 text-title2">
          Talk to the team
        </h2>
        <p className="mt-xs m-0 text-prose text-ink-soft">A person answers. Once you have an account, write from Help inside the app and the reply lands in your Inbox. Before that, the contact page says how to reach us.</p>
        <div className="mt-sm flex flex-wrap items-center gap-sm">
          <Link to="/contact" className={SITE_SECONDARY}>
            Contact the team
            <SiteArrow />
          </Link>
          <Link to={`/signin?next=${encodeURIComponent('/help#write')}`} className={SITE_LINK}>
            Sign in to write to us
          </Link>
        </div>
      </section>
    </LegalPage>
  );
}
