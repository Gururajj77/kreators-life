import type { LifeAreaKey } from '@kreators/shared';
import { Suspense } from 'react';
import { lazyNamed } from '../lib/lazy';

// The places the life plan's areas are drawn (2026-11-29, step 4). Each is a slot that fetches components/AreaPanel.tsx (and the plan's rules
// with it, the `shared-life-plan` chunk) only once the screen around it is drawn, with nothing in its place until then, so a screen's first
// paint and its own reads never wait for the plan. Every part reads one query (lib/lifePlanApi.ts `useLifePlan`).
const Panel = lazyNamed(() => import('./AreaPanel'), 'AreaPanel');
const Start = lazyNamed(() => import('./AreaPanel'), 'StartHere');
const RankTag = lazyNamed(() => import('./AreaPanel'), 'AreaRankTag');
const HomeLine = lazyNamed(() => import('./AreaPanel'), 'HomeStartHere');

/** The area panel in an area's home app: physical in Fitness, financial in Finance, mental in Stress, emotional in Mood, spiritual in Mindfulness. */
export function AreaPanelSlot({ area }: { area: LifeAreaKey }) {
  return (
    <Suspense fallback={null}>
      <Panel area={area} />
    </Suspense>
  );
}
/** Life's Start here card, at the top of the five areas. */
export function StartHereSlot() {
  return (
    <Suspense fallback={null}>
      <Start />
    </Suspense>
  );
}
/** An area's rank today as a small tag on Life's area card. */
export function AreaRankTagSlot({ area, className }: { area: LifeAreaKey; className?: string }) {
  return (
    <Suspense fallback={null}>
      <RankTag area={area} className={className} />
    </Suspense>
  );
}
/** Home's Start here line, in the daily brief under its next steps. */
export function HomeStartHereSlot() {
  return (
    <Suspense fallback={null}>
      <HomeLine />
    </Suspense>
  );
}
