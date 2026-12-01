import { Link } from 'react-router';
import { EmergenceSlot } from '../components/EmergenceSlot';
import { LifeMapPanel } from '../components/LifeMapPanel';
import { BackLink } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { Skeleton } from '../components/Skeleton';
import { ErrorLine } from '../components/ErrorLine';
import { api } from '../lib/api';
import { todayLocal } from '../lib/date';
import { useAuthed } from '../lib/queries';

/**
 * Your plan (2026-12-01, round 12, workflow C; plan-final section 4: "A link to Your plan, the old life map on its own page"): the life map
 * on a page of its own, for everyone, with Clear my pillars at its foot. A band user's Pillars links here, and the life map's ids there land
 * here; for them Emerging's patterns live here too, since their Pillars stays under two screens. Someone with no plan yet is sent to the
 * strategy session.
 */
export function YourPlan() {
  const date = todayLocal();
  const sess = useAuthed(['session', date], () => api.session(date));
  const assessment = sess.data?.assessment ?? null;
  return (
    <Screen columns={false} howTo={false}>
      <header className="pt-lg">
        <BackLink to="/tower">Pillars</BackLink>
        <h1 className="text-large-title">Your plan</h1>
        <p className="mt-xs m-0 text-subhead text-ink-soft">Your map, routine, practices and deal, in one place.</p>
      </header>
      {sess.isPending && <Skeleton className="mt-lg h-[420px] rounded-card" />}
      {sess.isError && !sess.data && <ErrorLine e="Your plan did not load. Try again in a moment." className="mt-md" />}
      {sess.data && !assessment && (
        <Link to="/session" className="toy toy-soft mt-lg flex min-h-[44px] items-center rounded-card bg-card p-md text-ink shadow-toy-soft">
          <span className="min-w-0 flex-1">
            <span className="block text-card-title">No plan yet</span>
            <span className="mt-xs block text-card-note text-ink-soft">The strategy session makes one with you.</span>
          </span>
        </Link>
      )}
      <LifeMapPanel clear />
      {assessment?.band && <EmergenceSlot app="tower" max={3} />}
    </Screen>
  );
}
