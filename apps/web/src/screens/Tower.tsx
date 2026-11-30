import { COURAGE, levelByValue, levelProgress, mapNow, placementFlags, RELATIONSHIP_BY_KEY, RELATIONSHIPS, type Placement, type Relationship, type RelationshipState } from '@kreators/shared';
import { m as motion, useReducedMotion } from 'motion/react';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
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
import { todayLocal } from '../lib/date';
import { fillVar, ON_FILL } from '../lib/relFill';
import { useAuthed, useMe } from '../lib/queries';
import { Icon } from '../components/Icon';
import { ArrowUpRight } from 'lucide-react';
import { EmergenceSlot } from '../components/EmergenceSlot';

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

/** With a map: the line over the pillar cards that says what they show and jumps to the life map. */
function MapSummary({ names, className = 'mt-md' }: { names: string[]; className?: string }) {
  return (
    <div className={`flex items-start justify-between gap-sm ${className}`}>
      <p className="m-0 text-subhead text-ink-soft">{names.length ? `Month one: ${names.join(' and ')}. ` : ''}Each card shows where that relationship lives on the map, and where it drops.</p>
      <a href="#life-map" className="shrink-0 text-subhead font-semibold underline underline-offset-4">
        Life map below
      </a>
    </div>
  );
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

/** What this device saw last for this person (`kreators.hasMap:<user>`): "0" no map, "1:<focus keys>" a map. Null when unknown. */
const mapHintKey = (user: string) => `kreators.hasMap:${user}`;
function readMapHint(user: string): { map: false } | { map: true; focus: Relationship['key'][] } | null {
  try {
    const v = localStorage.getItem(mapHintKey(user));
    if (v === '0') return { map: false };
    if (!v?.startsWith('1:')) return null;
    const focus = v
      .slice(2)
      .split(',')
      .filter((k): k is Relationship['key'] => RELATIONSHIPS.some((r) => r.key === k));
    return { map: true, focus };
  } catch {
    return null;
  }
}

export function Tower() {
  const me = useMe();
  const pillarTasks = useAuthed(['me', 'pillar-tasks'], api.pillarTasks);
  const date = todayLocal();
  const sess = useAuthed(['session', date], () => api.session(date));
  const userId = me.data?.user.id;
  const seen = sess.data;
  // Remember whether there was a map (and its focus), so the next cold visit holds the right room while the session loads.
  useEffect(() => {
    if (!userId || !seen) return;
    try {
      localStorage.setItem(mapHintKey(userId), seen.assessment ? `1:${seen.assessment.focus.join(',')}` : '0');
    } catch {
      /* private window or blocked storage: the hint is only a convenience */
    }
  }, [userId, seen]);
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
  return (
    <Screen columns={false}>
      <header className="pt-lg">
        <h1 className="text-large-title">Your seven pillars</h1>
        <p className="mt-xs m-0 text-subhead text-ink-soft">
          One pillar for each relationship in your life. Tap a pillar to set it up. A pillar that is set up sends its tasks to Daily.
        </p>
        <div className="mt-md rounded-card bg-card p-md shadow-toy-soft">
          <XpBar xp={user.xp} />
          <p className="mt-sm m-0 text-subhead text-ink-soft">
            {builtCount} of {RELATIONSHIPS.length} pillars set up.{builtCount < RELATIONSHIPS.length ? ' Setting up all seven earns the All seven badge.' : ' That earned the All seven badge.'}
          </p>
        </div>
        {/* Only once the session has answered with no assessment: a failed read never invites someone with a map to start again. */}
        {sess.data && !assessment && <StartSessionCard />}
        {sess.isPending && !hint?.map && (
          <Ghost className="mt-md">
            <StartSessionCard className="" />
          </Ghost>
        )}
      </header>
      {assessment && <MapSummary names={focusNames} />}
      {hint?.map && (
        <Ghost className="mt-md">
          <MapSummary names={hint.focus.map((k) => RELATIONSHIP_BY_KEY[k].name.toLowerCase())} className="" />
        </Ghost>
      )}
      <ol className="mt-sm flex list-none flex-col gap-xs p-0 m-0" aria-label="Pillars, top to bottom">
        {floors.map((r, i) => (
          <Floor key={r.key} r={r} state={byKey.get(r.key)} tasks={pillarTasks.data?.pillars.find((p) => p.relationship === r.key)} delay={(floors.length - 1 - i) * 0.07} placement={placementOf(r.key)} focus={focus.includes(r.key)} />
        ))}
      </ol>
      {/* The same not-to-do block as on Daily: what you stay away from protects these pillars too. */}
      <NotToDoBlock />
      <EmergenceSlot app="tower" max={3} />
      <LifeMapPanel />
      <section className="mt-lg rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="pillar-how-heading">
        <div>
          <div>
            <h2 id="pillar-how-heading" className="text-title2">
              How a pillar works
            </h2>
            <p className="mt-xs m-0 text-subhead text-ink-soft">Every pillar is a pyramid, from the foundation at the top to today’s small task at the point. Tick the task and the whole pyramid gets stronger.</p>
            <Fold title="Why start at the foundation" className="mt-xs">
              <p className="m-0 text-subhead text-ink-soft">Most apps start with tasks, and tasks fade in a week. This starts at the foundation, so each task has a reason to exist.</p>
            </Fold>
          </div>
          <div className="mt-md">
            <Pyramid relationship={weakest} compact />
          </div>
        </div>
      </section>
      {/* The scale the map is drawn on, from the strategy session, under how a pillar works and above How it works. */}
      <section className="mt-lg" aria-label="The scale of consciousness">
        <ConsciousnessMap />
      </section>
    </Screen>
  );
}
