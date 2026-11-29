import { PLAN_DAY_MINUTES } from '@kreators/shared';
import { Settings } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../lib/api';
import { todayLocal } from '../lib/date';
import { lazyNamed } from '../lib/lazy';
import { useAuthed } from '../lib/queries';
import { Button } from './Button';
import { ErrorLine } from './ErrorLine';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

/** The plan itself, downloaded when the sheet first opens (or a pointer or the keyboard reaches the button). */
const loadBody = () => import('./WeekPlanBody');
const PlanBody = lazyNamed(loadBody, 'PlanBody');
/** The hours ruler, drawn only inside the opened sheet, so its code (and the tick sound's) waits out of Daily's first download.
    It is asked for with the body, on the same pointer, focus or tap. */
const loadRuler = () => import('./RulerPicker');
const RulerPicker = lazyNamed(loadRuler, 'RulerPicker');
const loadSheet = () => {
  void loadBody();
  void loadRuler();
};

/** The words on the button and the sheet's frame. The words of the plan itself live in WeekPlanBody.tsx, which downloads with it. */
export const COPY = {
  button: 'Plan my week',
  title: 'Plan my week',
  lede: 'Seven days from today. Each task with no day gets a suggested day and block. Nothing changes until you keep them.',
  blocksLink: 'Time blocks and day templates',
  hours: 'Hours of planned work a day',
  empty: 'You have no open tasks to plan. Add a few, then come back.',
  loading: 'Planning your week.',
  failed: 'The plan did not load. Try again in a moment.',
} as const;

const HOURS_KEY = 'kreators.planHours';
const readHours = (): number => {
  try {
    const n = Number(localStorage.getItem(HOURS_KEY));
    return Number.isFinite(n) && n >= 1 && n <= 12 ? Math.round(n) : PLAN_DAY_MINUTES / 60;
  } catch {
    return PLAN_DAY_MINUTES / 60;
  }
};
const saveHours = (n: number) => {
  try {
    localStorage.setItem(HOURS_KEY, String(n));
  } catch {
    // not kept here, still used for this plan
  }
};

/** The "Plan my week" button for Daily, its sheet, and a short line after the plan is kept. */
export function WeekPlanButton({ openOn = 0 }: { /** Opens the sheet each time this goes up (Daily's "2 late"), as the button does. */ openOn?: number } = {}) {
  const date = todayLocal();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (openOn <= 0) return;
    loadSheet();
    setSaid('');
    setOpen(true);
  }, [openOn]);
  const [hours, setHours] = useState(readHours);
  const [said, setSaid] = useState('');
  const navigate = useNavigate();
  // Under `weekPlan`, which every time block and day template write reads again.
  const q = useAuthed(['weekPlan', date, hours], () => api.weekPlan(date, hours), open);
  const plan = q.data?.plan;
  const blocks = q.data?.blocks ?? [];
  // The Brain dump's open tasks and the projects to sort them into (2026-11-29), from the same read.
  const dumps = q.data?.dumps;
  const [draftHours, setDraftHours] = useState(hours);
  const setH = (n: number) => {
    const next = Math.max(1, Math.min(12, n));
    setHours(next);
    setDraftHours(next);
    saveHours(next);
  };
  const done = (kept: number, failed: number, sorted = 0) => {
    setOpen(false);
    // A task sorted out of the brain dump counts apart, since it may have no day.
    const days = kept === 0 ? '' : `${kept} ${kept === 1 ? 'task now has' : 'tasks now have'} a day.`;
    const out = sorted === 0 ? '' : `${sorted} left your brain dump for a project.`;
    const missed = failed > 0 ? `${failed} did not save.` : '';
    setSaid([days, out, missed].filter(Boolean).join(' '));
  };
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onPointerEnter={loadSheet}
        onFocus={loadSheet}
        onClick={() => {
          loadSheet();
          setSaid('');
          setOpen(true);
        }}
      >
        {COPY.button}
      </Button>
      {/* Always in the tree, hidden from sight while empty, so a reader hears the words when they land. */}
      <p role="status" className={said ? 'm-0 basis-full text-right text-caption text-ink-soft' : 'sr-only'}>
        {said}
      </p>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={COPY.title}
        rail={
          // The blocks and templates the plan leans on are set on their own page: the gear goes there.
          <IconButton
            icon={Settings}
            label={COPY.blocksLink}
            onClick={() => {
              setOpen(false);
              navigate('/time-blocks');
            }}
          />
        }
      >
        <div className="pb-md">
          <p className="m-0 text-subhead text-ink-soft">{COPY.lede}</p>
          <div className="mt-sm rounded-tile bg-paper p-sm">
            <div className="flex items-baseline justify-between gap-sm">
              <span className="text-subhead">{COPY.hours}</span>
              <span className="text-title3" aria-hidden="true">
                {draftHours} h
              </span>
            </div>
            {/* The plan is asked for again only once the ruler settles, not at every tick it passes. One small gap under the words, so the
                ruler's numbers never touch them (the founder, 2026-11-08). */}
            <div className="mt-sm">
              {/* The ruler's own 72px box holds its place while its small chunk lands, so the card keeps its height. */}
              <Suspense fallback={<div className="rp" aria-hidden="true" />}>
                <RulerPicker label={COPY.hours} tone="paper" accent="r2" min={1} max={12} step={1} labelEvery={2} majorStep={2} value={draftHours} onChange={setDraftHours} onCommit={setH} valueText={(v) => `${v} ${v === 1 ? 'hour' : 'hours'} a day`} />
              </Suspense>
            </div>
          </div>
          <div className="mt-md">
            {q.isPending && (
              <p role="status" className="m-0 text-subhead text-ink-soft">
                {COPY.loading}
              </p>
            )}
            <ErrorLine e={q.isError ? COPY.failed : null} />
            {plan && plan.suggestions.length === 0 && plan.days.every((d) => d.tasks === 0) && plan.noRoom.length === 0 && !(dumps && dumps.total > 0) ? (
              <p className="m-0 text-subhead text-ink-soft">{COPY.empty}</p>
            ) : (
              plan && (
                <Suspense
                  fallback={
                    <p role="status" className="m-0 text-subhead text-ink-soft">
                      {COPY.loading}
                    </p>
                  }
                >
                  <PlanBody key={`${hours}:${plan.suggestions.map((s) => `${s.id}${s.day}${s.blockId ?? ''}`).join()}:${(dumps?.items ?? []).map((d) => d.id).join()}`} plan={plan} blocks={blocks} dumps={dumps} onDone={done} />
                </Suspense>
              )
            )}
          </div>
        </div>
      </Sheet>
    </>
  );
}
