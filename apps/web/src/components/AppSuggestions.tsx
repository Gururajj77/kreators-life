import { MODULE_GROUP_ACCENT, MODULES, setupSwitchable, type AppModule, type SetupAnswers } from '@kreators/shared';
import { appSuggestions, type AppSuggestion } from '@kreators/shared/lifePlan';
import { hasPlan } from '@kreators/shared/lifePlanAreas';
import { X } from 'lucide-react';
import { useMemo } from 'react';
import { asideKey, useAppSuggestAside } from '../lib/appSuggestAside';
import { focusHeading } from '../lib/focusHeading';
import { useLifePlan } from '../lib/lifePlanApi';
import { useModules } from '../lib/modules';
import { useMe } from '../lib/queries';
import { sayStatus } from '../lib/sayStatus';
import { useAppSwitch } from './AppGroups';
import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { ErrorLine } from './ErrorLine';
import { IconButton } from './IconButton';

const META: Record<string, AppModule> = Object.fromEntries(MODULES.map((m) => [m.key, m]));

/**
 * The apps that fit, suggested and never switched (2026-11-29, the life plan's step 4; the founder: "allow the setup chats answers to be
 * updated later based on the goals later, but show them as suggestions"). On Profile after "What you came for" changes, and on Apps while one
 * stands. The rule is `appSuggestions` in `@kreators/shared/lifePlan`: what `matchSetup` picks for the answers as they are now that it did not
 * already offer for `since` (each with its reason), then, with `plan`, the home app of the plan's first area, only apps that are hidden or not
 * on and that the person may show. The plan is read through the one plan query (`useLifePlan`: GET /session first, the plan only once a check
 * exists, under the life map's key), and the block waits for it, so a row never lands above one the person is about to tap. Each has an
 * outline Show (the ordinary module switch, `useAppSwitch`) and Not now, which sets it aside on this device until a new answer fits it again;
 * Show N set aside brings them back. The keyboard's place goes to the heading, or to `fallback` once the block has gone, and the news is said
 * once (`sayStatus`).
 */
export function AppSuggestions({ title, headingId, level = 'h2', fallback, empty, since, plan: withPlan = true, className = '' }: { title: string; headingId: string; level?: 'h2' | 'h3'; /** The heading that takes the keyboard's place when the last suggestion goes and the block with it. */ fallback: string; /** A line to show when nothing stands (Profile, just after a change); without it the block draws nothing. */ empty?: string; /** The answers the setup's apps are measured against (Apps: what the setup chat last saved; Profile: what the page opened with), so an app already offered for them, and left off, is not offered again. */ since: SetupAnswers; /** Whether the plan's first area may add its app (Apps); Profile lists only what the change brought, so it reads no plan. */ plan?: boolean; className?: string }) {
  const me = useMe();
  const user = me.data?.user;
  const { modules } = useModules();
  const { plan: planRead, has, failed: planFailed } = useLifePlan(Boolean(user) && withPlan);
  const view = planRead.data?.plan;
  // Until the plan's answer is in (or there is none), nothing is drawn, so its row never pushes the setup's rows down under a finger.
  const waiting = withPlan && !planFailed && (has === null || (has && !view));
  const ranks = withPlan && view && hasPlan(view) ? view.areas : null;
  const [aside, setAside, bringBack] = useAppSuggestAside(user?.id);
  const { busy, failed, toggle } = useAppSwitch(sayStatus, (on, name) => (on ? `${name} is shown now. Find it with your other apps.` : `${name} is hidden.`));

  const all = useMemo<AppSuggestion[]>(() => {
    if (!user) return [];
    const available = modules.filter((m) => setupSwitchable(m) && m.available).map((m) => m.key);
    const on = new Set(modules.filter((m) => m.on).map((m) => m.key));
    return appSuggestions({ setup: { identities: user.identities, goals: user.intake.goals, blockers: user.intake.blockers }, since, ranks, available, shown: (k) => on.has(k) });
  }, [user, modules, since, ranks]);
  const rows = all.filter((s) => !aside.has(asideKey(s.key, s.basis)));
  const setAsideHere = all.filter((s) => aside.has(asideKey(s.key, s.basis)));

  // A row leaves the list on Show (the cached account turns it on at once) or Not now, and its buttons with it: the keyboard goes to the heading.
  const land = () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        focusHeading(document.getElementById(headingId) ? headingId : fallback, { preventScroll: true });
      }),
    );

  if (!user || waiting) return null;
  if (rows.length === 0 && setAsideHere.length === 0) return empty ? <p className={`m-0 text-subhead text-ink-soft ${className}`}>{empty}</p> : null;
  const Heading = level;
  return (
    <div className={className} data-app-suggestions="">
      <Heading id={headingId} className={`m-0 ${level === 'h2' ? 'text-title2' : 'text-title3'}`}>
        {title}
      </Heading>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{rows.length > 0 ? 'Show the ones you want. Nothing changes by itself.' : 'You set these aside for now.'}</p>
      {rows.length > 0 && (
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {rows.map((s) => {
            const meta = META[s.key];
            if (!meta) return null;
            return (
              <li key={s.key} data-pillar={MODULE_GROUP_ACCENT[meta.group]} className="rounded-tile bg-card p-sm shadow-toy-soft">
                <div className="flex flex-wrap items-center gap-sm">
                  {/* The icon and the words are one part, so on a phone the buttons wrap under them as a whole, never Show alone on a line. */}
                  <span className="flex min-w-0 flex-[1_1_14rem] items-center gap-sm">
                    <AppIcon name={meta.icon} size={24} className="shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-card-title">{meta.name}</span>
                      <span className="block text-card-note text-ink-soft">{s.why}</span>
                    </span>
                  </span>
                  <span className="ml-auto flex shrink-0 items-center gap-xs">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === s.key}
                      aria-label={`Show ${meta.name}`}
                      onClick={() => {
                        toggle.mutate({ key: s.key, on: true, name: meta.name });
                        land();
                      }}
                    >
                      Show
                    </Button>
                    <IconButton
                      icon={X}
                      label={`Not now: ${meta.name}`}
                      onClick={() => {
                        setAside(asideKey(s.key, s.basis));
                        sayStatus(`${meta.name} is set aside on this device.`);
                        land();
                      }}
                    />
                  </span>
                </div>
                {failed === s.key && <ErrorLine className="mt-xs" e={toggle.error} />}
              </li>
            );
          })}
        </ul>
      )}
      {setAsideHere.length > 0 && (
        <button
          type="button"
          className="mt-xs inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4 hover:text-ink"
          onClick={() => {
            bringBack(setAsideHere.map((s) => asideKey(s.key, s.basis)));
            sayStatus(setAsideHere.length === 1 ? 'One app is suggested again.' : `${setAsideHere.length} apps are suggested again.`);
          }}
        >
          Show {setAsideHere.length} set aside
        </button>
      )}
    </div>
  );
}
