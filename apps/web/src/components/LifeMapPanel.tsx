import { addDays, BREATHING, idealDayMoves, mantraLine, mapNow, OPTIONAL_PILLARS, PENALTIES, RELATIONSHIP_BY_KEY, routineStreakLine, routineTimes, routineWeekWords, TARGET_SLEEP, TARGET_WAKE, type RelationshipKey } from '@kreators/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { todayLocal, longDate, shortDate, clockOf } from '../lib/date';
import { lazyNamed } from '../lib/lazy';
import { isLifePlanKey, useAuthed, useForgetLifePlan, useMe } from '../lib/queries';
import { ErrorLine } from './ErrorLine';
import { LiveCallLine } from './LiveCall';
import { MapLadder, PlacementChart } from './LifeMap';
import { RoutinePanel } from './RoutinePanel';
import { Section } from './Section';
import { Toggle } from './Toggle';
import { Fold } from './Fold';

// The life plan's three parts (2026-11-29, step 3), one lazy chunk: where you are now and the next step up, how you have moved, and what you
// filled. Each asks for the plan only once it is near the screen, so opening Pillars to tap a pillar never spends Life's reads.
const LifePlanNow = lazyNamed(() => import('./LifePlanMap'), 'LifePlanNow');
const LifePlanMoved = lazyNamed(() => import('./LifePlanMap'), 'LifePlanMoved');
const LifePlanFilled = lazyNamed(() => import('./LifePlanMap'), 'LifePlanFilled');

/**
 * Everything the strategy session found, as one section under the pillars (2026-11-29, the life plan's step 3): where each relationship is
 * now with its next step up and the way there, how you have moved between checks, the bars, what you filled (each group of answers in a
 * closed fold), the pillars set aside, the whole map, the routine, the practices and the contract.
 */
export function LifeMapPanel() {
  const me = useMe();
  const date = todayLocal();
  const q = useAuthed(['session', date], () => api.session(date));
  const qc = useQueryClient();
  const forgetPlan = useForgetLifePlan();
  // Love, teachers or faith set aside, or brought back. Set aside, a pillar sits at Neutrality and leaves the focus.
  const setAway = useMutation({
    mutationFn: ({ k, on }: { k: RelationshipKey; on: boolean }) => api.setSessionAway(k, on, date),
    onSuccess: (res) => {
      qc.setQueryData(['session', date], res);
      // It changes the plan's ranks, so the kept plan is forgotten past its rest (lib/queries.ts), and everything else is read again.
      void qc.invalidateQueries({ predicate: (x) => !isLifePlanKey(x.queryKey) });
      void forgetPlan();
    },
  });
  const d = q.data;
  if (!d) return null;
  const a = d.assessment;
  const built = new Set((me.data?.relationships ?? []).filter((r) => r.pillars > 0).map((r) => r.key));
  if (!a) return null;
  const focus = a.focus;
  // The newest check's map (2026-11-30, the life plan's step 5): after a monthly check, Where each one sits, Part of your life? and the whole
  // map name where each relationship is now, as Where you are now does above them.
  const map = mapNow(d);
  const placements = map?.placements ?? a.placements;
  const away = map?.away ?? a.away ?? [];
  const unbuilt = focus.filter((k) => !built.has(k));
  const when = longDate(a.createdAt);
  const checked = d.latestCheck && d.latestCheck.id !== a.id ? longDate(d.latestCheck.at) : null;
  return (
    <section id="life-map" className="mt-lg scroll-mt-[64px]" aria-labelledby="life-map-heading">
      <h2 id="life-map-heading" className="text-title2">
        Your life map
      </h2>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{`From your strategy session on ${when}${checked ? `, last checked on ${checked}` : ''}. Health lives inside Yourself; work, money and time live inside Servitude.`}</p>
      <div className="fill-row mt-sm flex flex-wrap gap-xs">
        {/* The monthly check (2026-11-30, step 5): the areas and the map again, then what moved; the routine and contract stay. */}
        <Link to="/session?check=monthly" className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
          Do your monthly check
        </Link>
        <Link to="/session?fresh=1" className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
          Run the session again
        </Link>
        {unbuilt.length > 0 && (
          <Link to={`/vibe-check?floors=${unbuilt.join(',')}`} className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-ink px-sm text-subhead font-semibold text-on-ink">
            Build the pillars for your focus
          </Link>
        )}
      </div>

      <Suspense fallback={null}>
        <LifePlanNow date={date} assessment={a} />
        <LifePlanMoved date={date} />
      </Suspense>

      <Section id="place-heading" title="Where each one sits" lede="The bar runs from where you drop under stress to where you usually live. The thin line is Courage.">
        <PlacementChart placements={placements} focus={focus} away={away} />
      </Section>

      <Suspense fallback={null}>
        <LifePlanFilled date={date} assessment={a} />
      </Suspense>

      <Section id="away-heading" title="Part of your life?" lede="Set aside what is not part of your life right now.">
        <ul className="m-0 flex list-none flex-col gap-xs p-0">
          {OPTIONAL_PILLARS.map((k) => (
            <li key={k}>
              <Toggle on={away.includes(k)} disabled={setAway.isPending} onChange={(on) => setAway.mutate({ k, on })} label={`${RELATIONSHIP_BY_KEY[k].name}: not part of my life right now`} hint={away.includes(k) ? 'Set aside. Turn it off to bring it back. It stays at Neutrality until you place it again.' : undefined} />
            </li>
          ))}
        </ul>
        <ErrorLine e={setAway.isError ? (setAway.error instanceof Error ? setAway.error.message : 'That did not save. Try again.') : null} className="mt-xs" />
        <Fold title="What setting aside does" className="mt-sm">
          <ul className="m-0 flex list-disc flex-col gap-xs pl-md text-subhead text-ink-soft">
            <li>Love, teachers and faith can be set aside.</li>
            <li>A pillar set aside sits at Neutrality, stays out of your focus and gets no pyramid.</li>
            <li>Turn it back on here any time.</li>
          </ul>
        </Fold>
      </Section>

      <Section id="ladder-heading" title="The whole map" lede="Sixteen levels in three bands. The goal for month one is every floor above the Courage line.">
        <MapLadder placements={placements} />
      </Section>

      {d.routine && (
        <Section id="routine-heading" title="Your routine" lede="Built from your day. You can change any of it.">
          <ul className="mb-sm m-0 flex list-none flex-wrap gap-x-md gap-y-xs p-0 text-subhead">
            {/* This week's times, as the weekly check moved them (2026-11-29); before any week moved them, the day you described. */}
            <li>Up at {clockOf(routineTimes(d.routine.general)?.wake ?? a.realDay.wake)}</li>
            <li>Lights out {clockOf(routineTimes(d.routine.general)?.sleep ?? a.realDay.sleep)}</li>
            <li>
              Work {clockOf(a.realDay.workStart)} to {clockOf(a.realDay.workEnd)}
            </li>
          </ul>
          <RoutinePanel general={d.routine.general} exceptional={d.routine.exceptional} date={date} />
          <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0 text-subhead">
            <li>Mantra: {mantraLine(d.routine.practices)}.</li>
            <li>Breathing: {BREATHING.find((b) => b.key === d.routine?.practices.breathing)?.name ?? 'box'}.</li>
            {d.routine.practices.affirmation && <li>Your line: “{d.routine.practices.affirmation}”</li>}
            {d.routine.practices.reading && <li>One page a morning from {d.routine.practices.reading}.</li>}
          </ul>
          <p className="mt-sm m-0 text-caption text-ink-soft">
            Every block is on <Link to="/today" className="underline underline-offset-4">Daily</Link> as a tick row, and the morning's steps too.{' '}
            {a.idealDay
              ? idealDayMoves(a.realDay, a.idealDay)
                ? `For every week you keep the deal, wake-up and lights-out move thirty minutes toward your ideal day, ${clockOf(a.idealDay.wake)} and ${clockOf(a.idealDay.sleep)}.`
                : 'Your ideal day matches your last day, so wake-up and lights-out stay where they are. Run the session again to aim for new times.'
              : `For every week you keep the deal, wake-up and lights-out move thirty minutes earlier, until ${clockOf(TARGET_WAKE)} and ${clockOf(TARGET_SLEEP)}.`}
          </p>
        </Section>
      )}

      {d.contract && (
        <Section id="contract-heading" title="The contract" lede={`Signed ${d.contract.signedName} on ${shortDate(d.contract.signedAt)}.`}>
          <ul className="m-0 flex list-none flex-col gap-xs p-0 text-subhead">
            <li>At least {d.contract.minDays} days a week. This week: {d.week.done} of 7 done.</li>
            <li>Check-in at {clockOf(d.contract.checkinTime)}; a reminder lands in your inbox on any day you have not.</li>
            <li>A short week: {PENALTIES.find((p) => p.key === d.contract?.penalty)?.name.toLowerCase() ?? 'the streak breaks'}.</li>
            <li>{routineStreakLine(d.contract.weeksKept ?? 0, d.contract.penalty)}</li>
            {d.contract.lastWeek && d.contract.lastWeek.end < date && d.contract.lastWeek.end >= addDays(date, -7) && <li>{routineWeekWords(d.contract.lastWeek, clockOf).line}</li>}
            <li>Next weekly check on {longDate(d.contract.nextWeekly)}. Monthly review on {longDate(d.contract.nextMonthly)}.</li>
          </ul>
          <LiveCallLine />
        </Section>
      )}
    </section>
  );
}

