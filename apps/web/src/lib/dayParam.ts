import { isRealDay } from '@kreators/shared';
import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { todayLocal } from './date';
import { writeParams } from './useParamState';

/**
 * A day a link asks a screen to open (`?date=YYYY-MM-DD`, 2026-11-29, the day links on Journal and Daily, `@kreators/shared/dayLinks`):
 * the screen opens that day the way a tap on its calendar would (Journal's day panel, Mood's day, Fitness's day). Daily's month calendar
 * has none since the review of 2026-11-29: a past day's Daily card is a plain fact, so nothing links to one.
 * Read once for each day the address names, and only a real day on or before the device's today. The address keeps it while the day is
 * open, so a hash beside it still lands; `clear()`, called as the day closes, takes it off (in place, the page stays where it is), so a
 * reload or Back never opens it again.
 */
export function useDayParam(open: (day: string) => void): () => void {
  const [params, setParams] = useSearchParams();
  const raw = params.get('date');
  const seen = useRef<string | null>(null);
  const opener = useRef(open);
  opener.current = open;
  useEffect(() => {
    if (!raw || raw === seen.current) return;
    seen.current = raw;
    if (isRealDay(raw) && raw <= todayLocal()) opener.current(raw);
  }, [raw]);
  return useCallback(() => {
    if (new URLSearchParams(window.location.search).has('date')) writeParams(setParams, { date: null });
  }, [setParams]);
}
