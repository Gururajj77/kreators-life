import { addDays, COURAGE, levelByValue, levelProgress, mapNow, NAMES_IN_A_LINE, namesInWords, placementFlags, RELATIONSHIP_BY_KEY, RELATIONSHIPS, type Placement, type Relationship, type RelationshipState, type SessionResponse } from '@kreators/shared';
import { m as motion, useReducedMotion } from 'motion/react';
import { Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Ring } from '../components/Ring';
import { Screen } from '../components/Screen';
import { Skeleton } from '../components/Skeleton';
import { Pyramid } from '../components/Pyramid';
import { Fold } from '../components/Fold';
import { XpBar } from '../components/XpBar';
import { ConsciousnessMap } from '../components/LifeMap';
import { LifeMapPanel } from '../components/LifeMapPanel';
import { NotToDoBlock } from '../components/NotToDoList';
import { api } from '../lib/api';
import { localDateTimeValue, todayLocal } from '../lib/date';
import { fillVar, ON_FILL } from '../lib/relFill';
import { useAuthed, useMe, useToday } from '../lib/queries';
import { Icon } from '../components/Icon';
import { ArrowUpRight } from 'lucide-react';
import { EmergenceSlot } from '../components/EmergenceSlot';
import { lazyNamed } from '../lib/lazy';

// Clear my pillars (2026-12-01): its button, sheet and calls are one small chunk of their own, fetched as the page draws its foot.
const ClearPillars = lazyNamed(() => import('../components/ClearPillars'), 'ClearPillars');

/** One pillar card. With a strategy session behind it, the card carries the pillar's map line: floor to core, the Courage mark, and a focus tag. */
function Floor({ r, state, tasks, delay, placement, focus }: { r: Relationship; state: RelationshipState | undefined; tasks: { activeTasks: number; doneTasks: number } | undefined; delay: number; placement: Placement | null; focus: boolean }) {
  const reduce = useReducedMotion();
  const built = (state?.pillars ?? 0) > 0;
  const lp = levelProgress(state?.xp ?? 0);
  const todo = tasks?.activeTasks ?? 0;
  const done = tasks?.doneTasks ?? 0;
  const asked = state?.answered ?? true;
  const line = !asked ? `Not asked yet. Tap to answer ${r.character}'s three questions.` : built ? `Set up. ${todo === 0 ? 'Nothing to do' : `${todo} to do`}, ${done} done.` : 'Not set up yet. Tap to start.';
  const f = placement ? placementFlags(placement) : null;
  const pct = (v: number) => ((v - 20) / (540 - 20)) * 100;

  return (
    <motion.li
      data-pillar={r.key}
      initial={{ opacity: 0, y: reduce ? 0 : 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: reduce ? 0 : delay, type: 'spring', stiffness: 300, damping: 24 }}
    >
      <Link
        to={asked ? `/realm/${r.key}` : `/vibe-check?floor=${r.key}`}
        className="toy block rounded-tile p-sm"
        style={{ background: `linear-gradient(135deg, ${fillVar(r)}, color-mix(in oklab, ${fillVar(r)} 78%, var(--fill-shade)))`, color: ON_FILL, '--toy-color': `var(--deep-${r.key})` } as CSSProperties}
      >
        <span className="flex items-center gap-sm">
          <Avatar relationship={r.key} size={52} mood={built ? 'happy' : 'sleepy'} stage={state?.stage ?? 1} still decorative className="avatar-hop" />
          <span className="min-w-0 flex-1">
            <span className="block text-title3 type-figure">
              {r.name}
              {focus && <span className="ml-xs rounded-pill bg-[rgba(0,0,0,0.18)] px-xs text-caption2 uppercase align-middle">Focus</span>}
            </span>
            <span className="block text-subhead">{line}</span>
          </span>
          <Ring value={lp.pct} size={48} stroke={5} color={ON_FILL} track="rgba(0,0,0,0.18)" label={`${r.name} level ${lp.level}`}>
            <span className="text-subhead font-semibold">{lp.level}</span>
          </Ring>
        </span>
        {f && (
          <span className="mt-sm block">
            <span className="flex items-center justify-between text-caption">
              <span>On the map</span>
              <span>
                {levelByValue(f.floor)?.name} to {levelByValue(f.core)?.name}
              </span>
            </span>
            <span className="relative mt-xs block h-[6px] rounded-pill bg-[rgba(0,0,0,0.18)]" aria-hidden="true">
              <span className="absolute top-0 h-full w-px bg-current opacity-60" style={{ left: `${pct(COURAGE)}%` }} />
              <span className="absolute top-0 h-full rounded-pill bg-current" style={{ left: `${pct(f.floor)}%`, width: `${Math.max(2, pct(f.core) - pct(f.floor))}%` }} />
            </span>
            {(f.required || f.volatile) && <span className="mt-xs block text-caption">{f.required ? 'The floor is under Courage: a good place to start.' : 'A big drop under stress: check it weekly.'}</span>}
          </span>
        )}
      </Link>
    </motion.li>
  );
}

/** The pillars' own setup: before the strategy session, one card that starts it. After it, the pillar cards carry the map themselves. */
function StartSessionCard({ className = 'mt-md' }: { className?: string }) {
  return (
    <Link to="/session" className={`group toy toy-soft flex items-center gap-sm rounded-card bg-ink p-md text-on-ink ${className}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-card-title">Set up your pillars: the strategy session</span>
        <span className="mt-xs block text-card-note text-on-ink/70">Leave with your map, a routine, a contract and your first pyramids.</span>
      </span>
      <Icon icon={ArrowUpRight} size={22} className="transition-transform motion-safe:group-hover:translate-x-xs motion-safe:group-hover:-translate-y-xs row-chevron" />
    </Link>
  );
}

/** The focus in words: up to three names joined as a sentence would ("servitude, family and yourself"), past that how many (round 11). */
const focusWords = (names: string[]) => (names.length > NAMES_IN_A_LINE ? `${names.length} relationships` : namesInWords(names, 'and'));

/** With a map: the line over the pillar cards that says what they show and jumps to the life map. */
function MapSummary({ names, banded = false, className = 'mt-md' }: { names: string[]; banded?: boolean; className?: string }) {
  return (
    <div className={`flex items-start justify-between gap-sm ${className}`}>
      {/* "Your focus", What you filled's word since step 3 (the old line named the first month); the second sentence from sm (2026-11-30, light text on a phone).
          With a band (2026-12-01, fix-b2) the cards draw no map line, so the second sentence is left out. */}
      <p className="m-0 text-subhead text-ink-soft">
        {names.length ? `Your focus: ${focusWords(names)}.` : ''}
        {!banded && <span className={names.length ? 'hidden sm:inline' : ''}>{names.length ? ' ' : ''}Each card shows where that relationship lives on the map, and where it drops.</span>}
      </p>
      <a href="#life-map" className="tap-pad shrink-0 text-subhead font-semibold underline underline-offset-4">
        Life map below
      </a>
    </div>
  );
}

/**
 * The monthly check, above the pillar cards while it is due (2026-11-30, the founder's ask for less on every screen: the one thing to do
 * first). In the card look, never the ink one, so the life map's Build the pillars for your focus stays the screen's one solid action; the
 * life map leaves out its own link to the check while this card shows (round 11), and the words are the chat's and Help's.
 */
function CheckDueCard({ className = 'mt-md' }: { className?: string }) {
  return (
    <Link to="/session?check=monthly" className={`group toy toy-soft flex items-center gap-sm rounded-card bg-card p-md text-ink shadow-toy-soft ${className}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-card-title">Do your monthly check</span>
        <span className="mt-xs block text-card-note text-ink-soft">A few quick taps and a few lines, then see what moved.</span>
      </span>
      <Icon icon={ArrowUpRight} size={22} className="transition-transform motion-safe:group-hover:translate-x-xs motion-safe:group-hover:-translate-y-xs row-chevron" />
    </Link>
  );
}

/** Days from one check to the next: RECHECK_DAYS in @kreators/shared/lifePlan, a number here so Pillars never loads that chunk to draw
 * (wherePartsSit.test.ts holds the two equal). */
const CHECK_EVERY = 30;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/**
 * Whether the monthly check is due today, from GET /session alone (the plan, which holds `dueOn`, costs Life's reads, which Pillars spends
 * only once the life map is near). The rule is checkIsDue's: the contract's review as stored (`monthlyDue`, sent as the server keeps it, so a
 * device in another zone than the account never guesses it a day off; round 11), else thirty days after the last check's own day in the
 * account's zone (`latestCheck.day`, the day the plan's `dueOn` counts from). An answer from before `monthlyDue` names only the stepped date,
 * due on that day, and one from before `latestCheck.day` counts from the check's day on this device.
 */
function checkDue(s: SessionResponse | undefined, today: string): boolean {
  const at = s?.latestCheck?.at ?? s?.assessment?.createdAt;
  if (!s || !at) return false;
  const c = s.contract;
  if (c?.monthlyDue && DAY_RE.test(c.monthlyDue)) return c.monthlyDue <= today;
  if (c) return c.nextMonthly <= today;
  const own = s.latestCheck?.day;
  const day = own && DAY_RE.test(own) ? own : localDateTimeValue(new Date(at)).slice(0, 10);
  return addDays(day, CHECK_EVERY) <= today;
}

/** While the session loads: a placeholder in the shape of what came last time (its words unseen), so the pillar cards never jump. */
function Ghost({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      <Skeleton className="absolute inset-0 rounded-card" />
      <div className="invisible">{children}</div>
    </div>
  );
}

/**
 * What this device saw last for this person (`kreators.hasMap:<user>`): "0" no map, "1:<focus keys>" a map, with ":due" after it while the
 * monthly check was due (round 11), so its card holds its room too. Null when unknown.
 */
const mapHintKey = (user: string) => `kreators.hasMap:${user}`;
function readMapHint(user: string): { map: false } | { map: true; focus: Relationship['key'][]; due: boolean; banded: boolean } | null {
  try {
    const v = localStorage.getItem(mapHintKey(user));
    if (v === '0') return { map: false };
    if (!v?.startsWith('1:')) return null;
    const [keys = '', flag] = v.slice(2).split(':');
    const focus = keys.split(',').filter((k): k is Relationship['key'] => RELATIONSHIPS.some((r) => r.key === k));
    return { map: true, focus, due: flag === 'due', banded: flag === 'band' };
  } catch {
    return null;
  }
}

export function Tower() {
  const me = useMe();
  const pillarTasks = useAuthed(['me', 'pillar-tasks'], api.pillarTasks);
  const date = todayLocal();
  const sess = useAuthed(['session', date], () => api.session(date));
  // The line Clear my pillars leaves under the heading for this visit (2026-12-01): what went, and that the ticks and xp stay.
  const [cleared, setCleared] = useState<string | null>(null);
  // Daily's own answer (the not to do block reads it too, so nothing more is fetched): the Not to do fold's count.
  const notToDo = useToday().data?.notToDo ?? [];
  const keptToday = notToDo.filter((i) => i.today === 'kept').length;
  const userId = me.data?.user.id;
  const seen = sess.data;
  // Remember whether there was a map (and its focus), so the next cold visit holds the right room while the session loads.
  useEffect(() => {
    if (!userId || !seen) return;
    try {
      // A band check has no monthly due yet (round 12, workflow B), so its hint never holds the check card's room.
      // A band (fix-b2, 2026-12-01) is its own flag, so the summary held while the session loads says what it will say.
      localStorage.setItem(mapHintKey(userId), seen.assessment ? `1:${seen.assessment.focus.join(',')}${seen.assessment.band ? ':band' : checkDue(seen, date) ? ':due' : ''}` : '0');
    } catch {
      /* private window or blocked storage: the hint is only a convenience */
    }
  }, [userId, seen, date]);
  if (!me.data) return null;
  const { user, relationships } = me.data;
  const assessment = sess.data?.assessment ?? null;
  // Each pillar's line reads the newest check's map (2026-11-30, the life plan's step 5), as its page and the life map do.
  const map = mapNow(sess.data);
  const placementOf = (key: Relationship['key']) => map?.placements.find((p) => p.relationship === key) ?? null;
  const focus = assessment?.focus ?? [];
  const focusNames = focus.map((k) => RELATIONSHIP_BY_KEY[k].name.toLowerCase());
  const byKey = new Map(relationships.map((r) => [r.key, r]));
  const floors = [...RELATIONSHIPS].sort((a, b) => b.floor - a.floor);
  const builtCount = relationships.filter((r) => r.pillars > 0).length;

  const weakest = [...relationships].sort((a, b) => a.xp - b.xp)[0]?.key ?? 'self';
  const hint = sess.isPending ? readMapHint(user.id) : null;
  // One answer for the card above the pillars and the life map's own link to the check, which steps aside while the card shows.
  // A band (2026-12-01, round 12, workflow B): the newest onboard row came from the band finder. Until workflow C builds the monthly band check
  // there is no check due, and the scale is not drawn for a band user (no drawing of the whole scale on anything new).
  const banded = Boolean(assessment?.band);
  const due = Boolean(assessment) && !banded && checkDue(sess.data, date);
  return (
    <Screen columns={false}>
      <header className="pt-lg">
        <h1 className="text-large-title">Your seven pillars</h1>
        <p className="mt-xs m-0 text-subhead text-ink-soft">
          One pillar for each relationship in your life.<span className="hidden sm:inline"> Tap a pillar to set it up. A pillar that is set up sends its tasks to Daily.</span>
        </p>
        <div className="mt-md rounded-card bg-card p-md shadow-toy-soft">
          <XpBar xp={user.xp} />
          <p className="mt-sm m-0 text-subhead text-ink-soft">
            {builtCount} of {RELATIONSHIPS.length} pillars set up.<span className="hidden sm:inline">{builtCount < RELATIONSHIPS.length ? ' Setting up all seven earns the All seven badge.' : ' That earned the All seven badge.'}</span>
          </p>
        </div>
        {cleared && <p className="mt-sm m-0 text-subhead font-semibold">{cleared}</p>}
        {/* Only once the session has answered with no assessment: a failed read never invites someone with a map to start again. */}
        {sess.data && !assessment && <StartSessionCard />}
        {sess.isPending && !hint?.map && (
          <Ghost className="mt-md">
            <StartSessionCard className="" />
          </Ghost>
        )}
      </header>
      {assessment && <MapSummary names={focusNames} banded={Boolean(assessment.band)} />}
      {hint?.map && (
        <Ghost className="mt-md">
          <MapSummary names={hint.focus.map((k) => RELATIONSHIP_BY_KEY[k].name.toLowerCase())} banded={hint.banded} className="" />
        </Ghost>
      )}
      {hint?.map && hint.due && (
        <Ghost className="mt-md">
          <CheckDueCard className="" />
        </Ghost>
      )}
      {assessment && due && <CheckDueCard />}
      <ol className="mt-sm flex list-none flex-col gap-xs p-0 m-0" aria-label="Pillars, top to bottom">
        {floors.map((r, i) => (
          <Floor key={r.key} r={r} state={byKey.get(r.key)} tasks={pillarTasks.data?.pillars.find((p) => p.relationship === r.key)} delay={(floors.length - 1 - i) * 0.07} placement={placementOf(r.key)} focus={focus.includes(r.key)} />
        ))}
      </ol>
      {/* The same not-to-do block as on Daily: what you stay away from protects these pillars too. On Pillars it waits in a closed fold with
          its count (2026-11-30, the founder's ask for less on every screen), since Daily shows it open; a hash that names it opens it. */}
      <div data-land="ntd-heading" className="mt-lg">
        <Fold id="pillars-not-to-do" title="Not to do" hint={notToDo.length > 0 ? `${keptToday} of ${notToDo.length} kept today` : undefined}>
          <NotToDoBlock inFold />
        </Fold>
      </div>
      <EmergenceSlot app="tower" max={3} />
      <LifeMapPanel checkDue={due} />
      <section className="mt-lg rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="pillar-how-heading">
        <div>
          <div>
            <h2 id="pillar-how-heading" className="text-title2">
              How a pillar works
            </h2>
            <p className="mt-xs m-0 text-subhead text-ink-soft">
              Every pillar is a pyramid, from the foundation at the top to today’s small task at the point.<span className="hidden sm:inline"> Tick the task and the whole pyramid gets stronger.</span>
            </p>
            <Fold title="Why start at the foundation" className="mt-xs">
              <p className="m-0 text-subhead text-ink-soft">Most apps start with tasks, and tasks fade in a week. This starts at the foundation, so each task has a reason to exist.</p>
            </Fold>
          </div>
          <div className="mt-md">
            <Pyramid relationship={weakest} compact />
          </div>
        </div>
      </section>
      {/* The scale the map is drawn on, from the strategy session, under how a pillar works and above How it works: one tap in since 2026-11-30
          (the founder's ask for less on every screen; the life map's ladder above says the same levels). */}
      {!banded && (
        <Fold className="mt-lg" title="The scale" hint="The chart the map is drawn on">
          <ConsciousnessMap />
        </Fold>
      )}
      {/* Clear my pillars (2026-12-01, the founder: "there is no way to clear all entries in the pillars section"): the page's foot, quiet,
          shown while there is a pyramid, an answer or a session to clear. The life map drawn on this page leaves out its own. */}
      <Suspense fallback={null}>
        <ClearPillars has={builtCount > 0 || relationships.some((r) => r.answered) || Boolean(assessment) || (pillarTasks.data?.pillars ?? []).some((p) => p.activeTasks > 0)} onCleared={setCleared} />
      </Suspense>
    </Screen>
  );
}
