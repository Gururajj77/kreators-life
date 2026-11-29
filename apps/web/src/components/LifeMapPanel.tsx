import { addDays, BREATHING, idealDayMoves, mantraLine, OPTIONAL_PILLARS, PENALTIES, RELATIONSHIP_BY_KEY, RELATIONSHIPS, routineStreakLine, routineTimes, routineWeekWords, SCORE_LABEL, SCORECARD, TARGET_SLEEP, TARGET_WAKE, weightWord, type RelationshipKey } from '@kreators/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { todayLocal, longDate, shortDate, clockOf } from '../lib/date';
import { useAuthed, useMe } from '../lib/queries';
import { Avatar } from './Avatar';
import { ErrorLine } from './ErrorLine';
import { LiveCallLine } from './LiveCall';
import { MapLadder, PlacementChart, ScoreRow } from './LifeMap';
import { Ring } from './Ring';
import { RoutinePanel } from './RoutinePanel';
import { Section } from './Section';
import { Toggle } from './Toggle';
import { Fold } from './Fold';
import { Icon } from './Icon';
import { Star } from 'lucide-react';

const avg = (vals: (number | undefined)[]) => {
  const v = vals.filter((x): x is number => typeof x === 'number');
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};

/** An average score as stars out of five: a score out of ten is two points a star. */
function GaugeStars({ value, label, color }: { value: number | null; label: string; color: string }) {
  const stars = value === null ? null : Math.round((value / 2) * 10) / 10;
  return (
    <div className="flex flex-col items-center gap-xs rounded-tile bg-card p-sm shadow-toy-soft">
      <Ring value={stars === null ? 0 : stars / 5} size={64} stroke={7} color={color} label={`${label}, ${stars ?? 'not rated'} of 5 stars`}>
        <span className="inline-flex items-center gap-[2px] text-headline">
          {stars ?? '–'}
          <Icon icon={Star} size={14} filled color={color} />
        </span>
      </Ring>
      <span className="text-caption text-ink-soft">{label}</span>
    </div>
  );
}

/**
 * Everything the strategy session collected, in one place inside Pillars: the map with all seven placed, the
 * focus, the scorecard, fears and insecurities, the real day, the routine, the practices and the contract.
 */
/**
 * Everything the strategy session collected, as one section under the pillars: the focus, the bars, the map with
 * all seven placed, the scorecard, fears and insecurities, the routine, the practices and the contract.
 */
export function LifeMapPanel() {
  const me = useMe();
  const date = todayLocal();
  const q = useAuthed(['session', date], () => api.session(date));
  const qc = useQueryClient();
  // Love, teachers or faith set aside, or brought back. Set aside, a pillar sits at Neutrality and leaves the focus.
  const setAway = useMutation({
    mutationFn: ({ k, on }: { k: RelationshipKey; on: boolean }) => api.setSessionAway(k, on, date),
    onSuccess: (res) => {
      qc.setQueryData(['session', date], res);
      void qc.invalidateQueries();
    },
  });
  const d = q.data;
  if (!d) return null;
  const a = d.assessment;
  const built = new Set((me.data?.relationships ?? []).filter((r) => r.pillars > 0).map((r) => r.key));
  if (!a) return null;
  const focus = a.focus;
  const away = a.away ?? [];
  const unbuilt = focus.filter((k) => !built.has(k));
  const relScores = RELATIONSHIPS.map((r) => a.scores[r.key]);
  const when = longDate(a.createdAt);
  return (
    <section id="life-map" className="mt-lg scroll-mt-[64px]" aria-labelledby="life-map-heading">
      <h2 id="life-map-heading" className="text-title2">
        Your life map
      </h2>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{`From your strategy session on ${when}. Health lives inside Yourself; work, money and time live inside Servitude.`}</p>
      <div className="mt-sm flex flex-wrap gap-xs">
        <Link to="/session?fresh=1" className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-card px-sm text-subhead font-semibold shadow-toy-soft">
          Run the session again
        </Link>
        {unbuilt.length > 0 && (
          <Link to={`/vibe-check?floors=${unbuilt.join(',')}`} className="toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad items-center rounded-pill bg-ink px-sm text-subhead font-semibold text-on-ink">
            Build the pillars for your focus
          </Link>
        )}
      </div>

      <Section id="focus-heading" title="Month one" lede={focus.length ? 'The pillars the plan is built around. A floor under Courage is always one of them.' : 'No focus picked yet.'}>
        <ul className="m-0 flex list-none flex-wrap gap-xs p-0">
          {focus.map((k) => (
            <li key={k} data-pillar={k}>
              <Link to={`/realm/${k}`} className="toy flex min-h-[36px] md:min-h-[44px] tap-pad items-center gap-xs rounded-pill px-sm text-subhead font-medium" style={{ background: RELATIONSHIP_BY_KEY[k].color, color: RELATIONSHIP_BY_KEY[k].text }}>
                <Avatar relationship={k} size={24} decorative still />
                {RELATIONSHIP_BY_KEY[k].name}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="place-heading" title="Where each one sits" lede="The bar runs from where you drop under stress to where you usually live. The thin line is Courage.">
        <PlacementChart placements={a.placements} focus={focus} away={away} />
      </Section>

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
        <MapLadder placements={a.placements} />
      </Section>

      {/* The star ratings belong to a session before the new order (2026-11-29): a map walked as a scale rates nothing, so it has no such section. */}
      {Object.keys(a.scores).length > 0 && (
      <Section id="scores-heading" title="Day zero scores" lede="In stars, as you rated them. A high score over a low floor was settled by what you did last week.">
        <div className="grid grid-cols-3 gap-xs">
          <GaugeStars value={avg(SCORECARD.health.map((k) => a.scores[k]))} label="Health" color="var(--deep-self)" />
          <GaugeStars value={avg(SCORECARD.wealth.map((k) => a.scores[k]))} label="Wealth" color="var(--deep-servant_leader)" />
          <GaugeStars value={avg(relScores)} label="Relationships" color="var(--deep-friendship)" />
        </div>
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {SCORECARD.health.map((k) => (
            <ScoreRow key={k} label={SCORE_LABEL[k]} value={a.scores[k]} color="var(--deep-self)" />
          ))}
          {SCORECARD.wealth.map((k) => (
            <ScoreRow key={k} label={SCORE_LABEL[k]} value={a.scores[k]} color="var(--deep-servant_leader)" />
          ))}
          {RELATIONSHIPS.map((r) => (
            <ScoreRow key={r.key} label={r.name} value={a.scores[r.key]} color={r.color} />
          ))}
        </ul>
      </Section>
      )}

      <Section id="fears-heading" title="What gets in the way" lede={a.fears.length + a.insecurities.length ? 'Named early, so the plan answers them.' : 'Nothing named. That is a fine answer.'}>
        {a.fears.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-xs p-0">
            {a.fears.map((f) => (
              <li key={f.text} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                <Avatar relationship={f.relationship} size={24} decorative still />
                <span className="min-w-0 flex-1 text-subhead">{f.text}</span>
                <span className="text-caption text-ink-soft">{f.drives === 'yes' ? 'drives decisions' : f.drives === 'sometimes' ? 'sometimes drives them' : 'does not drive them'}</span>
              </li>
            ))}
          </ul>
        )}
        {a.insecurities.length > 0 && (
          <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
            {a.insecurities.map((it, i) => (
              <li key={`${it.text}-${i}`} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                <Avatar relationship={it.relationship} size={24} decorative still />
                <span className="min-w-0 flex-1 text-subhead">{it.text}</span>
                <span className="shrink-0 text-caption text-ink-soft">weighs {weightWord(it.weight).toLowerCase()}</span>
              </li>
            ))}
          </ul>
        )}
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

