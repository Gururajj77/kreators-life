import { STRESS_LEVELS, STRESSORS } from '@kreators/shared';
import { afterRemove } from '../lib/focusHeading';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PeriodPanel } from '../components/PeriodPanel';
import { Button } from '../components/Button';
import { AnimatedIcon } from '../components/AnimatedIcon';
import { TapTwiceIcon } from '../components/TapTwiceIcon';
import { ErrorLine } from '../components/ErrorLine';
import { useTapTwice } from '../lib/useTapTwice';
import { AreaLine, Gauge, PillBars } from '../components/Charts';
import { Bubbles } from '../components/ChartsMore';
import { Hero } from '../components/Hero';
import { BackLink } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { Busy, Skeleton } from '../components/Skeleton';
import { api } from '../lib/api';
import { lastDays, shortDay, todayLocal, dayLabel } from '../lib/date';
import { useLogs, useRefreshAll, useWellbeing } from '../lib/queries';
import { EmergenceSlot } from '../components/EmergenceSlot';
import { AreaPanelSlot } from '../components/AreaPanelSlot';
import { barWords, lineWords } from '../lib/chartWords';

const DAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function Stress() {
  const refresh = useRefreshAll();
  const wb = useWellbeing();
  const logs = useLogs('stress', 30);
  const today = todayLocal();
  const current = logs.data?.logs.find((l) => l.date === today) ?? null;
  // The form fills once the entries arrive (and again on a new day), like Mood. Each field keeps its own touch for the day,
  // so a field the person moved stays as they set it and the other still takes the logged value.
  // With nothing logged today it starts from the last level logged, with nothing picked; with nothing at all, from 2.
  const [level, setLevel] = useState(2);
  const [picked, setPicked] = useState<string[]>([]);
  const [touched, setTouched] = useState<{ day: string; level?: boolean; stressors?: boolean }>({ day: '' });
  useEffect(() => {
    if (!logs.data) return;
    const t = touched.day === today ? touched : { day: today };
    const last = current ? null : logs.data.logs.reduce<(typeof logs.data.logs)[number] | null>((a, l) => (l.date < today && (!a || l.date > a.date) ? l : a), null);
    if (!t.level) setLevel(current ? current.value : last?.value ?? 2);
    if (!t.stressors) setPicked(current && Array.isArray(current.extra.stressors) ? (current.extra.stressors as string[]) : []);
  }, [logs.data, current, today, touched]);
  const touch = (field: 'level' | 'stressors') => setTouched((t) => ({ ...(t.day === today ? t : { day: today }), [field]: true }));
  // Saved says so for two seconds, and an error says why (2026-11-13, the frictionless pass); before, only the button's words changed.
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(false), 2000);
    return () => window.clearTimeout(t);
  }, [saved]);
  const save = useMutation({
    mutationFn: () => api.log('stress', { date: today, value: level, extra: { stressors: picked } }),
    onMutate: () => setSaved(false),
    onSuccess: () => {
      setSaved(true);
      refresh();
    },
  });
  const latest = wb.data?.parts.find((p) => p.kind === 'stress')?.latest ?? null;
  const avg7 = wb.data?.parts.find((p) => p.kind === 'stress')?.avg7 ?? null;
  // A small personal entry: a second tap removes it (the founder, 2026-11-13), never a popup.
  const ask = useTapTwice<string>();
  const remove = useMutation({ mutationFn: (id: string) => api.deleteLog('stress', id), onSuccess: () => refresh() });
  const counts = new Map<string, number>();
  for (const l of logs.data?.logs ?? []) for (const s of (Array.isArray(l.extra.stressors) ? (l.extra.stressors as string[]) : [])) counts.set(s, (counts.get(s) ?? 0) + 1);
  const BUBBLE_COLORS = ['var(--color-r2)', 'var(--color-r4)', 'var(--color-r6)', 'var(--color-r5)', 'var(--color-r1)', 'var(--color-r7)', 'var(--color-r3)', 'var(--color-ink)'];

  return (
    <Screen>
      <header className="pt-lg">
        <BackLink to="/wellbeing">Wellbeing</BackLink>
        <h1 className="text-large-title">Stress</h1>
        <p className="mt-xs m-0 text-subhead text-ink-soft">Name the level and what is behind it. Naming it is half the work.</p>
        {/* While the week loads, a block of the hero's height holds its place, so the log form under it never jumps (270px stacked on a
            phone, 184px side by side from sm). */}
        {wb.isPending && (
          <Busy label="Loading your week" className="mt-md">
            <Skeleton className="h-[270px] w-full rounded-card sm:h-[184px]" />
          </Busy>
        )}
        {wb.data && (
          // Life's hero: this week's average as a gauge (calm is a full ring), its word, and Pip, whose mood follows it.
          <Hero color="var(--color-r2)" deep="var(--deep-friendship)" className="mt-md" character="friendship" mood={avg7 === null ? 'happy' : avg7 >= 4 ? 'sleepy' : avg7 <= 2 ? 'excited' : 'happy'}>
            <p className="m-0 text-eyebrow uppercase opacity-90">Stress this week</p>
            {/* A phone stacks the word and its line under the gauge, so they keep the card's width instead of a sliver beside it. */}
            <div className="mt-xs flex flex-col items-start gap-xs sm:flex-row sm:items-center sm:gap-md">
              <Gauge value={avg7 === null ? 0 : (5 - avg7) / 4} size={128} stroke={14} color="var(--color-on-fill)" track="rgba(255,255,255,0.3)" label={avg7 === null ? 'Nothing logged this week' : `Average ${avg7.toFixed(1)} of 5`}>
                <span className="text-figure-lg type-figure">{avg7 === null ? '–' : avg7.toFixed(1)}</span>
              </Gauge>
              <div className="min-w-0">
                <p className="m-0 text-title1">{avg7 === null ? 'Nothing yet' : avg7 <= 2 ? 'Calm' : avg7 < 3.5 ? 'Steady' : 'Strained'}</p>
                <p className="mt-xs m-0 text-subhead opacity-90">{latest === null ? 'Log today to start the week.' : `Latest: ${STRESS_LEVELS[Math.round(latest) - 1] ?? ''}. Out of 5, lower is calmer.`}</p>
              </div>
            </div>
          </Hero>
        )}
      </header>


      <section data-pillar="friendship" className="mt-md rounded-card p-md" style={{ background: 'var(--tint-orange)' }} aria-labelledby="level-heading">
        <h2 id="level-heading" className="text-title2">
          Right now
        </h2>
        <p className="mt-md text-center text-large-title leading-none">{STRESS_LEVELS[level - 1]}</p>
        <input type="range" min={1} max={5} value={level} onChange={(e) => (touch('level'), setLevel(Number(e.target.value)))} aria-label="Stress level" aria-valuetext={STRESS_LEVELS[level - 1]} className="mt-md h-[44px] w-full cursor-pointer accent-ink" />
        <p className="mt-md m-0 text-subhead font-semibold">What is behind it</p>
        <div className="fill-row-all mt-xs flex flex-wrap gap-xs" role="group" aria-label="Stressors">
          {STRESSORS.map((s) => {
            const on = picked.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => (touch('stressors'), setPicked((p) => (on ? p.filter((x) => x !== s) : [...p, s])))}
                className={`pick-pill min-h-[36px] md:min-h-[44px] tap-pad rounded-pill border-2 px-sm py-0 md:py-xs text-subhead font-medium ${on ? 'border-ink bg-ink text-on-ink' : 'border-line bg-card'}`}
              >
                {s}
              </button>
            );
          })}
        </div>
        {level >= 4 && (
          <p className="mt-md m-0 rounded-tile bg-card p-sm text-subhead">
            That is a lot. Try the{' '}
            <Link to="/knowledge/res-breath-446" className="underline underline-offset-4">
              4-4-6 breath
            </Link>{' '}
            or{' '}
            <Link to="/mindful" className="underline underline-offset-4">
              three mindful minutes
            </Link>
            .
          </p>
        )}
        <Button full size="lg" className="mt-md" onClick={() => save.mutate()} disabled={save.isPending || !logs.data}>
          {current ? 'Update today' : 'Save today'}
        </Button>
        <ErrorLine e={save.error ?? (logs.isError ? 'Could not load your stress days, so Save is off. Try again in a moment.' : null)} className="mt-xs" />
        <p role="status" className={`${saved ? 'mt-xs ' : ''}m-0 text-subhead text-ink-soft`}>
          {saved ? 'Saved.' : ''}
        </p>
      </section>

      <section className="mt-lg" aria-labelledby="week-heading">
        <h2 id="week-heading" className="text-title2">
          This week
        </h2>
        <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
          {wb.data &&
            ((week) => {
              const labels = week.map((w) => DAY[new Date(`${w.date}T00:00:00`).getDay()] ?? '');
              const values = week.map((w) => w.stress);
              return <PillBars allLabels values={values} max={5} color="var(--color-r2)" labels={labels} label={`Stress by day: ${barWords(labels, values)}`} />;
            })(wb.data.week)}
        </div>
      </section>

      <PeriodPanel id="stress-period" parts={['wellbeing']} />
      {/* The mental area lives here (2026-11-29, the life plan's step 4): its rank today, the pillars that hold it up and the next step, after
          the numbers and before Emerging. */}
      <AreaPanelSlot area="mental" />
      <EmergenceSlot app="stress" max={2} />
      <section className="mt-lg" aria-labelledby="thirty-heading">
        <h2 id="thirty-heading" className="text-title2">
          Last 30 days
        </h2>
        <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
          {(() => {
            const days = lastDays(30);
            const byDay = new Map((logs.data?.logs ?? []).map((l) => [l.date, l.value]));
            const vals = days.map((d) => byDay.get(d) ?? null);
            const w = lineWords(vals);
            return <AreaLine values={vals} max={5} min={1} color="var(--color-r2)" labels={days.map(shortDay)} height={140} label={`Stress level over the last thirty days${w ? `, ${w}` : ''}`} />;
          })()}
          <p className="mt-xs m-0 text-caption text-ink-soft">Lower is calmer. A line that climbs for a week is worth a word with someone.</p>
        </div>
      </section>

      <section className="mt-lg" aria-labelledby="behind-heading">
        <h2 id="behind-heading" className="text-title2">
          What is behind it
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">How often each stressor came up in the last thirty days. The biggest bubble is the one to look at first.</p>
        <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
          <Bubbles items={[...counts.entries()].map(([label, value], i) => ({ label, value, color: BUBBLE_COLORS[i % BUBBLE_COLORS.length] ?? 'var(--color-r2)' }))} label={counts.size ? `Stressors by how often they came up: ${[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l, v]) => `${l} ${v} ${v === 1 ? 'time' : 'times'}`).join(', ')}` : 'Stressors by how often they came up'} />
        </div>
      </section>

      {/* No heading over nothing: with no entry yet the list and its title wait. */}
      <section className="mt-lg" aria-labelledby="hist-heading" hidden={!logs.data?.logs.length}>
        <h2 id="hist-heading" className="text-title2">
          Days
        </h2>
        <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
          {logs.data?.logs.map((l) => (
            <li key={l.id} className={`flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft`}>
              <span className="min-w-0 flex-1">
                <span className="block text-card-title">
                  {STRESS_LEVELS[Math.round(l.value) - 1]}
                </span>
                <span className="block text-card-note text-ink-soft">
                  {dayLabel(l.date)}
                  {Array.isArray(l.extra.stressors) && l.extra.stressors.length > 0 ? `. ${(l.extra.stressors as string[]).join(', ')}` : ''}
                </span>
              </span>
              <TapTwiceIcon
                armed={ask.isArmed(l.id)}
                onClick={() => {
                  remove.reset();
                  ask.tap(l.id, () => remove.mutate(l.id, { onSuccess: afterRemove('Day deleted.') }));
                }}
                disabled={remove.isPending}
                label={`Delete the day of ${dayLabel(l.date)}`}
                tip="Delete"
                className="toy toy-flat flex size-[44px] shrink-0 items-center justify-center rounded-pill text-ink-soft hover:text-r1"
              >
                <AnimatedIcon name="trash" size={20} />
              </TapTwiceIcon>
            </li>
          ))}
        </ul>
        {remove.isError && <ErrorLine e={remove.error} className="mt-xs" />}
      </section>
    </Screen>
  );
}
