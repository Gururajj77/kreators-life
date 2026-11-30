import { MODULE_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { DAY_APP_MODULE, DAY_APP_NAMES, dayFactLine, dayFactPath, dayFactsFor, type DayFact, type DayLinksPlace, type DayLinksResponse } from '@kreators/shared/dayLinks';
import { ArrowUpRight, GlassWater } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { request } from '../lib/api';
import { evenGrid, evenTile, type EvenCols } from '../lib/bento';
import { todayLocal } from '../lib/date';
import { useModules } from '../lib/modules';
import { useAuthed } from '../lib/queries';
import { AppIcon } from './AppIcon';
import { ErrorLine } from './ErrorLine';
import { Icon } from './Icon';
import { MoodFace } from './MoodFace';
import { Skeleton } from './Skeleton';

/**
 * The day in your apps (2026-11-29, the founder: "journal should have option to navigate to other updates for the day based on visible apps
 * for that user and also allow navigation for these and for journal in daily"): one small link card for each app that is on, with the day's
 * one fact ("Slept 7 h 30 m", "2 entries"), opening that app on that day (`@kreators/shared/dayLinks`). Journal shows it for today and inside
 * a day opened on its calendar; Daily shows it for today, with Journal among the apps, and in its month calendar's sheet for a day gone by
 * (`TaskMonth`). Its own chunk: Journal, Daily and the month calendar load it with `lazyNamed`, and its read (GET /today/day-links) goes only
 * while it is drawn. A write beside it that changes a fact it shows marks `['day-links']` stale (water, supplements, gratitude, the routine).
 *
 * Under `lg` (a phone, and a tablet beside the sidebar) the cards are one sideways `.scroll-row`, each at least 168px so a name such as
 * "Supplements" keeps one line; from `lg` an even grid by the box's own width (`evenGrid`, two then three then four columns), so no row
 * ends on a lone card. Nine apps at most, so never past ten (no categories).
 */
const COLS: EvenCols = { base: 2, '@lg': 3, '@3xl': 4 };

/** The pillar whose tint a card's hover takes: its app's own accent; water as the Water and reminders card wears it. */
const ACCENT: Partial<Record<DayFact['app'], RelationshipKey>> = { water: 'lover_partner' };
const accentOf = (f: DayFact): RelationshipKey | undefined => ACCENT[f.app] ?? MODULE_BY_KEY[DAY_APP_MODULE[f.app]]?.accent;

export const dayLinksKey = (date: string) => ['day-links', date] as const;

export function DayLinks({
  date,
  place,
  title,
  id,
  level = 2,
  onCard = false,
  className = '',
}: {
  /** The day, YYYY-MM-DD, never after the device's today. */
  date: string;
  /** Where it is drawn: each place leaves out its own app. */
  place: DayLinksPlace;
  title: string;
  /** The heading's id (an anchor: Daily's `day-apps`, which View and a link name). */
  id: string;
  /** An h2 as a section of its own, an h3 inside a panel (Journal's day). */
  level?: 2 | 3;
  /** Inside a card (Journal's day panel): the cards take the paper fill, so they stand apart from the card they sit on. */
  onCard?: boolean;
  className?: string;
}) {
  const q = useAuthed(dayLinksKey(date), () => request<DayLinksResponse>(`/today/day-links?date=${date}&today=${todayLocal()}`));
  const { modules } = useModules();
  const isToday = q.data ? date >= q.data.today : date >= todayLocal();
  // The server lists only apps that are on; a switch made a moment ago on this device is followed at once, before the read comes back.
  const facts = useMemo(() => {
    const on = new Set(modules.filter((m) => m.on).map((m) => m.key));
    return dayFactsFor(q.data?.facts ?? [], place, isToday).filter((f) => DAY_APP_MODULE[f.app] === 'today' || on.has(DAY_APP_MODULE[f.app]));
  }, [q.data, modules, place, isToday]);
  const Heading = level === 2 ? 'h2' : 'h3';
  const n = facts.length;

  return (
    <section className={className} aria-labelledby={id}>
      <Heading id={id} className={level === 2 ? 'm-0 text-title2' : 'm-0 text-headline'}>
        {title}
      </Heading>
      {/* The second sentence from sm only (2026-11-30, light text on a phone): each card's arrow says it opens. */}
      {level === 2 && (
        <p className="mt-xs m-0 text-balance text-subhead text-ink-soft">
          What your other apps hold for {isToday ? 'today' : 'this day'}.<span className="hidden sm:inline"> Tap one to open it.</span>
        </p>
      )}
      {q.isPending && <Skeleton className="mt-sm h-[112px] w-full" />}
      {q.isError && <ErrorLine e="Could not load your apps for this day. Try again in a moment." className="mt-sm" />}
      {n > 0 && (
        // The top margin sits on a wrapper: a scroll-row bleeds into the gutters with margins of its own.
        <div className="@container mt-sm">
          <ul className={`scroll-row list-none snap-x snap-proximity scroll-px-md lg:m-0 lg:grid lg:snap-none lg:overflow-visible lg:p-0 ${evenGrid(n, COLS)}`}>
            {facts.map((f, i) => {
              const name = DAY_APP_NAMES[f.app];
              const fact = dayFactLine(f, isToday);
              const to = dayFactPath(f, date, isToday);
              const card = `flex min-h-[112px] w-full flex-col rounded-tile p-sm text-ink ${onCard ? 'bg-paper' : 'bg-card shadow-toy-soft'}`;
              const body = (
                <>
                  <DayIcon f={f} onCard={onCard} />
                  <span className="mt-xs block text-headline">{name}</span>
                  <span className="mt-auto flex items-end justify-between gap-xs pt-xs">
                    <span className="min-w-0 text-footnote text-ink-soft">{fact}</span>
                    {to && <Icon icon={ArrowUpRight} size={16} className="read-arrow mb-[2px] shrink-0 text-ink-mute" />}
                  </span>
                </>
              );
              return (
                <li key={f.app} className={`flex flex-[1_0_168px] snap-start ${evenTile(i, n, COLS)}`}>
                  {/* A past day's Daily and water have no page that shows that day (dayFactPath answers null): the fact, with no link. */}
                  {to ? (
                    <Link to={to} data-pillar={accentOf(f)} className={`fx-spot toy toy-soft group ${card}`}>
                      {body}
                    </Link>
                  ) : (
                    <div className={card}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/** The app's icon on a small tile; the day's own face for a mood that was logged. Decorative: the card's words say it all. */
function DayIcon({ f, onCard }: { f: DayFact; onCard: boolean }) {
  if (f.app === 'mood' && f.value !== null) return <MoodFace value={Math.min(5, Math.max(1, Math.round(f.value)))} size={36} />;
  return (
    <span className={`flex size-[36px] shrink-0 items-center justify-center rounded-inner text-ink-soft ${onCard ? 'bg-card' : 'bg-paper'}`} aria-hidden="true">
      {f.app === 'water' ? <Icon icon={GlassWater} size={20} /> : <AppIcon name={f.app === 'supplements' ? 'Pill' : MODULE_BY_KEY[DAY_APP_MODULE[f.app]]?.icon} size={20} />}
    </span>
  );
}
