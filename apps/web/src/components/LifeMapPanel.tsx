import { addDays, BREATHING, COURAGE, idealDayMoves, mantraLine, mapNow, OPTIONAL_PILLARS, PENALTIES, placementFlags, RELATIONSHIP_BY_KEY, routineStreakLine, routineTimes, routineWeekWords, TARGET_SLEEP, TARGET_WAKE, type Practices, type RelationshipKey } from '@kreators/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { lifePlanApi } from '../lib/lifePlanApi';
import { todayLocal, longDate, shortDate, clockOf } from '../lib/date';
import { lazyNamed } from '../lib/lazy';
import { isLifePlanKey, isSessionDayKey, useAuthed, useMe, useRereadLifePlan } from '../lib/queries';
import { ErrorLine } from './ErrorLine';
import { LiveCallLine } from './LiveCall';
import { MapLadder, PlacementChart } from './LifeMap';
import { RoutinePanel } from './RoutinePanel';
import { Toggle } from './Toggle';
import { Fold } from './Fold';
import { LifePlanAiSwitch } from './LifePlanAiSwitch';

// The life plan's three parts (2026-11-29, step 3), one lazy chunk: where you are now and the next step up, how you have moved, and what you
// filled. Each asks for the plan only once it is near the screen, so opening Pillars to tap a pillar never spends Life's reads.
const LifePlanNow = lazyNamed(() => import('./LifePlanMap'), 'LifePlanNow');
const LifePlanMoved = lazyNamed(() => import('./LifePlanMap'), 'LifePlanMoved');
const LifePlanFilled = lazyNamed(() => import('./LifePlanMap'), 'LifePlanFilled');
// The practices' editor (2026-11-30, the short strategy session: they left the session for the life map), fetched once its fold opens.
const PracticesForm = lazyNamed(() => import('./session/PracticesForm'), 'PracticesForm');
// Clear my pillars (2026-12-01), the life map's foot: its own small chunk.
const ClearPillars = lazyNamed(() => import('./ClearPillars'), 'ClearPillars');
// The band finder's card and the pilot line (2026-12-01, round 12, workflow B), in the band finder's own chunk.
const BandSummary = lazyNamed(() => import('./band/BandSummary'), 'BandSummary');
const PilotLine = lazyNamed(() => import('./band/BandSummary'), 'PilotLine');

/**
 * Where the map's levels come from, beside every drawing of the scale while one is drawn (2026-12-01, round 12, the lead's to-do list; the
 * 7RP card's way up says it from the Worker). The app's own words; a lawyer's answer may change them.
 */
export const SCALE_CREDIT = 'The map’s levels build on David R. Hawkins’ writing on consciousness. We use them to reflect, not to measure.';

/**
 * Everything the strategy session found, as one section under the pillars (2026-11-29, the life plan's step 3): where each relationship is
 * now with its next step up and the way there, how you have moved between checks, the bars, what you filled (each group of answers in a
 * closed fold), the pillars set aside, the whole map, the routine, the practices and the contract. `checkDue` is Pillars' own answer: while
 * its check card shows above the pillars, the link to the check here steps aside, so it is never offered twice (round 11). `clear` puts Clear my
 * pillars at the map's foot (2026-12-01): for the map on a page of its own (Your plan). Pillars, which draws the map in its middle and the
 * button at its own foot, leaves it off.
 */
export function LifeMapPanel({ checkDue = false, clear = false }: { checkDue?: boolean; clear?: boolean } = {}) {
  const me = useMe();
  const date = todayLocal();
  const q = useAuthed(['session', date], () => api.session(date));
  const qc = useQueryClient();
  const rereadPlan = useRereadLifePlan();
  // Love, teachers or faith set aside, or brought back. Set aside, a pillar sits at Neutrality and leaves the focus.
  const setAway = useMutation({
    mutationFn: ({ k, on }: { k: RelationshipKey; on: boolean }) => api.setSessionAway(k, on, date),
    onSuccess: (res) => {
      qc.setQueryData(['session', date], res);
      // Everything else is marked stale and what is on screen read again (Home's brief among them, whose next step reads the plan: marked
      // stale here, read when Home shows it), never the session just set. The plan's ranks move too: it is read again with its answer kept
      // on screen, never forgotten, so the parts above keep their open folds and never drop to a skeleton under this switch (lib/queries.ts).
      void qc.invalidateQueries({ predicate: (x) => !isLifePlanKey(x.queryKey) && !isSessionDayKey(x.queryKey, date) });
      void rereadPlan();
    },
  });
  // The practices, changed here since the short session (2026-11-30): PUT /session/practices, guarded on what the form read, whose answer
  // is the session as kept now.
  const savePractices = async (p: Practices, from: Practices) => {
    const res = await lifePlanApi.setPractices(p, from, date);
    // Set from the answer, which Daily's routine card reads too; the other session reads are read again, and the plan is left at rest, since
    // practices never move it.
    qc.setQueryData(['session', date], res);
    void qc.invalidateQueries({ predicate: (x) => x.queryKey[0] === 'session' && !isLifePlanKey(x.queryKey) && !isSessionDayKey(x.queryKey, date) });
    return res.routine?.practices ?? null;
  };
  // After a 409 (another tab saved first): the session read again, which Daily's routine card shares, and its practices for the form.
  const reloadPractices = async () => (await qc.fetchQuery({ queryKey: ['session', date], queryFn: () => api.session(date), staleTime: 0 })).routine?.practices ?? null;
  const d = q.data;
  if (!d) return null;
  const a = d.assessment;
  const built = new Set((me.data?.relationships ?? []).filter((r) => r.pillars > 0).map((r) => r.key));
  if (!a) return null;
  const focus = a.focus;
  // A band (2026-12-01, round 12, workflow B): the newest onboard row came from the band finder, so it holds no placements. The parts that read
  // the old map (Where you are now, How you have moved, Where each one sits, The whole map) and the old checks (the monthly check, the map
  // walk) stand aside; the band's own card says the plan instead.
  const banded = a.band ?? null;
  // The newest check's map (2026-11-30, the life plan's step 5): after a monthly check, Where each one sits, Part of your life? and the whole
  // map name where each relationship is now, as Where you are now does above them.
  const map = mapNow(d);
  const placements = map?.placements ?? a.placements;
  const away = map?.away ?? a.away ?? [];
  const unbuilt = focus.filter((k) => !built.has(k));
  const when = longDate(a.createdAt);
  const checked = d.latestCheck && d.latestCheck.id !== a.id ? longDate(d.latestCheck.at) : null;
  // The closed folds' hints keep the gist in view (the load audit, 2026-11-30, items 4 and 14): how many drop below Courage, what is set aside,
  // this week's times, the deal.
  const low = placements.filter((p) => !away.includes(p.relationship) && placementFlags(p).floor < COURAGE).length;
  const sitsHint = low === 0 ? 'All at Courage or above' : low === 1 ? 'One drops below Courage' : `${low} drop below Courage`;
  const awayHint = away.length ? `${away.map((k) => RELATIONSHIP_BY_KEY[k].name).join(', ')} set aside` : 'All part of your life';
  const times = d.routine ? routineTimes(d.routine.general) : null;
  const routineHint = d.routine ? `Up at ${clockOf(times?.wake ?? a.realDay.wake)}, lights out ${clockOf(times?.sleep ?? a.realDay.sleep)}` : undefined;
  const practicesHint = d.routine ? `${mantraLine(d.routine.practices)}, ${(BREATHING.find((b) => b.key === d.routine?.practices.breathing)?.name ?? 'box breathing').toLowerCase()}` : undefined;
  const kept = d.contract?.weeksKept ?? 0;
  const dealHint = d.contract ? `${d.contract.minDays} days a week, ${kept === 1 ? '1 week kept' : `${kept} weeks kept`}` : undefined;
  return (
    <section id="life-map" className="mt-lg scroll-mt-[64px]" aria-labelledby="life-map-heading">
      <h2 id="life-map-heading" className="text-title2">
        Your life map
      </h2>
      {/* One line on a phone; the second sentence from the tablet up (light text on a phone). Never inline-block beside hidden sm:. */}
      <p className="mt-xs m-0 text-subhead text-ink-soft">
        {`From your strategy session on ${when}${checked ? `, last checked on ${checked}` : ''}.`}
        <span className="hidden sm:inline"> Health lives inside Yourself; work, money and time live inside Servitude.</span>
      </p>
      <Suspense fallback={null}>
        {banded && <BandSummary band={banded} />}
        {/* The band finder's pilot line, for someone who said yes to it, banded or not. */}
        <PilotLine className="mt-sm" />
      </Suspense>
      {/* Every width fills its lines (round 11: four buttons since Walk the whole map came made 3 + 1 on a laptop). */}
      <div className="fill-row-all mt-sm flex flex-wrap gap-xs">
        {/* The monthly check (2026-11-30, step 5): what weighs, a few lines, then what moved; the routine and contract stay. A band user's is the
            band finder's monthly check (2026-12-01, round 12, workflow C), at the same address. */}
        {!checkDue && (
          <Link to="/session?check=monthly" className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
            Do your monthly check
          </Link>
        )}
        <Link to="/session?fresh=1" className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
          Run the session again
        </Link>
        {/* The deep path (2026-11-30, the short session): the sixteen feelings walked once, its examples after it, then the same plan. */}
        {!banded && (
          <Link to="/session?fresh=1&walk=1" className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
            Walk the whole map
          </Link>
        )}
        {/* A band user's two pyramids are built from their templates on Pillars, never through the vibe check (the lead's call 11). */}
        {unbuilt.length > 0 && (
          <Link to={banded ? '/tower' : `/vibe-check?floors=${unbuilt.join(',')}`} className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-ink px-sm text-subhead font-semibold text-on-ink">
            Build the pillars for your focus
          </Link>
        )}
      </div>
      {unbuilt.length > 0 && <p className="mt-xs m-0 text-caption text-ink-soft">Build the rest of your focus one at a time, when you are ready.</p>}

      {/* The plan's one switch for AI chat (2026-11-30, the founder's yes), off by default, where people see their plan. */}
      <LifePlanAiSwitch className="mt-sm" />

      {!banded && (
        <Suspense fallback={null}>
          <LifePlanNow date={date} assessment={a} />
          <LifePlanMoved date={date} />
        </Suspense>
      )}

      {/* Where each one sits, folded (the load audit, item 14): each pillar card above already draws the same floor-to-core bar. */}
      {!banded && (
        <Fold id="place-heading" title="Where each one sits" hint={sitsHint} className="mt-lg">
          <p className="m-0 mb-xs text-subhead text-ink-soft">The bar runs from where you drop under stress to where you usually live. The thin line is Courage.</p>
          <PlacementChart placements={placements} focus={focus} away={away} />
        </Fold>
      )}

      <Suspense fallback={null}>
        <LifePlanFilled date={date} assessment={a} />
      </Suspense>

      {/* The reference parts, each a closed fold whose hint keeps the gist in view (the load audit, item 4). */}
      <div className="mt-lg flex flex-col gap-xs">
        <Fold id="away-heading" title="Part of your life?" hint={awayHint}>
          <p className="m-0 mb-xs text-subhead text-ink-soft">Set aside what is not part of your life right now.</p>
          <ul className="m-0 flex list-none flex-col gap-xs p-0">
            {/* The band itself cannot be set aside (the server refuses it too). */}
            {OPTIONAL_PILLARS.filter((k) => k !== banded).map((k) => (
              <li key={k}>
                <Toggle on={away.includes(k)} disabled={setAway.isPending} onChange={(on) => setAway.mutate({ k, on })} label={`${RELATIONSHIP_BY_KEY[k].name}: not part of my life right now`} hint={away.includes(k) ? (banded ? 'Set aside. Turn it off to bring it back.' : 'Set aside. Turn it off to bring it back. It stays at Neutrality until you place it again.') : undefined} />
              </li>
            ))}
          </ul>
          <ErrorLine e={setAway.isError ? (setAway.error instanceof Error ? setAway.error.message : 'That did not save. Try again.') : null} className="mt-xs" />
          <Fold title="What setting aside does" className="mt-sm">
            <ul className="m-0 flex list-disc flex-col gap-xs pl-md text-subhead text-ink-soft">
              <li>Love, teachers and faith can be set aside.</li>
              <li>{banded ? 'A pillar set aside stays out of your focus and gets no pyramid. The band finder still asks about it.' : 'A pillar set aside sits at Neutrality, stays out of your focus and gets no pyramid.'}</li>
              <li>Turn it back on here any time.</li>
            </ul>
          </Fold>
        </Fold>

        {/* The whole map, folded (the load audit, item 3). */}
        {!banded && (
          <Fold id="ladder-heading" title="The whole map" hint="Sixteen levels in three bands">
            <p className="m-0 mb-xs text-subhead text-ink-soft">The aim is every floor at Courage or above.</p>
            <MapLadder placements={placements} />
            <p className="mt-sm m-0 text-footnote text-ink-soft">{SCALE_CREDIT}</p>
          </Fold>
        )}

        {d.routine && (
          <Fold id="routine-heading" title="Your routine" hint={routineHint}>
            <p className="m-0 mb-xs text-subhead text-ink-soft">Built from your day. You can change any of it.</p>
            <ul className="fill-row mb-sm m-0 flex list-none flex-wrap gap-x-md gap-y-xs p-0 text-subhead">
              {/* This week's times, as the weekly check moved them (2026-11-29); before any week moved them, the day you described. */}
              <li>Up at {clockOf(times?.wake ?? a.realDay.wake)}</li>
              <li>Lights out {clockOf(times?.sleep ?? a.realDay.sleep)}</li>
              <li>
                Work {clockOf(a.realDay.workStart)} to {clockOf(a.realDay.workEnd)}
              </li>
            </ul>
            <RoutinePanel general={d.routine.general} exceptional={d.routine.exceptional} date={date} />
            <p className="mt-sm m-0 text-caption text-ink-soft">
              Every block is on <Link to="/today" className="underline underline-offset-4">Daily</Link> as a tick row, and the morning's steps too.{' '}
              {a.idealDay
                ? idealDayMoves(a.realDay, a.idealDay)
                  ? `For every week you keep the deal, wake-up and lights-out move thirty minutes toward your ideal day, ${clockOf(a.idealDay.wake)} and ${clockOf(a.idealDay.sleep)}.`
                  : 'Your ideal day matches your last day, so wake-up and lights-out stay where they are. Run the session again to aim for new times.'
                : `For every week you keep the deal, wake-up and lights-out move thirty minutes earlier, until ${clockOf(TARGET_WAKE)} and ${clockOf(TARGET_SLEEP)}.`}
            </p>
          </Fold>
        )}

        {/* The practices (2026-11-30, the short session: they left the session for here), changed in place through PUT /session/practices. */}
        {d.routine && (
          <Fold id="practices" title="Your practices" hint={practicesHint}>
            <p className="m-0 mb-xs text-subhead text-ink-soft">A mantra, a way to breathe, a line and a page, for the morning. Change any of them.</p>
            <Suspense fallback={null}>
              <PracticesForm initial={d.routine.practices} focus={focus} onSave={savePractices} onReload={reloadPractices} />
            </Suspense>
          </Fold>
        )}

        {d.contract && (
          <Fold id="contract-heading" title="The contract" hint={dealHint}>
            <p className="m-0 mb-xs text-subhead text-ink-soft">{`Signed ${d.contract.signedName} on ${shortDate(d.contract.signedAt)}.`}</p>
            <ul className="m-0 flex list-none flex-col gap-xs p-0 text-subhead">
              <li>At least {d.contract.minDays} days a week. This week: {d.week.done} of 7 done.</li>
              <li>Check-in at {clockOf(d.contract.checkinTime)}; a reminder lands in your inbox on any day you have not.</li>
              <li>A short week: {PENALTIES.find((p) => p.key === d.contract?.penalty)?.name.toLowerCase() ?? 'the streak breaks'}.</li>
              <li>{routineStreakLine(d.contract.weeksKept ?? 0, d.contract.penalty)}</li>
              {d.contract.lastWeek && d.contract.lastWeek.end < date && d.contract.lastWeek.end >= addDays(date, -7) && <li>{routineWeekWords(d.contract.lastWeek, clockOf).line}</li>}
              <li>
                {/* A band user has a monthly check again (2026-12-01, round 12, workflow C), so the line names it for everyone. */}
                Next weekly check on {longDate(d.contract.nextWeekly)}. Monthly review on {longDate(d.contract.nextMonthly)}.
              </li>
            </ul>
            <LiveCallLine />
          </Fold>
        )}
      </div>
      {clear && (
        <Suspense fallback={null}>
          <ClearPillars has />
        </Suspense>
      )}
    </section>
  );
}
