import { TERMS } from '@kreators/shared/terms';
import { HOW_TO } from '@kreators/shared/help';

/**
 * The inside of "How it works" on an app's public page (/features/<app>): the app's own steps from HOW_TO, the same ones its main
 * screen ends with, then the words it leans on from TERMS (2026-11-29). A chunk of its own with `@kreators/shared/help`, fetched the
 * first time a visitor opens the fold, so the long text never rides with the page or the first download. The build writes the same steps
 * and words into the page's static copy (scripts/seo/build-static.mjs), so a reader that runs no script reads them too.
 */
export function FeatureHowTo({ moduleKey }: { moduleKey: string }) {
  const how = HOW_TO[moduleKey];
  if (!how) return <p className="m-0 text-callout text-ink-soft">Open the app, and its steps are at the foot of its main screen.</p>;
  const words = how.terms.filter((t) => TERMS[t]);
  return (
    <div className="flex flex-col gap-sm">
      <ol className="m-0 flex list-none flex-col gap-xs p-0">
        {how.steps.map((t, i) => (
          <li key={t} className="flex gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
            <span className="flex size-[28px] shrink-0 items-center justify-center rounded-pill bg-ink text-subhead font-medium text-on-ink" aria-hidden="true">
              {i + 1}
            </span>
            <span className="text-subhead">{t}</span>
          </li>
        ))}
      </ol>
      {words.length > 0 && (
        <div>
          <p className="m-0 text-headline">Words we use</p>
          <dl className="mt-xs m-0 flex flex-col gap-xs">
            {words.map((t) => (
              <div key={t} className="m-0 rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
                <dt className="inline font-semibold">{t}</dt>
                <dd className="ml-xs inline text-ink-soft">{TERMS[t]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
