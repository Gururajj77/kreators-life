import { useEffect, useRef } from 'react';

/*
 * The two clock helpers the corner pill, the breathing circles and the focus panel read; they ride in the first download with the pill.
 * The countdown, the stopwatch and their limits live in lib/focusTimers.ts, read only by the focus panel's own chunk.
 */

/** m:ss, or h:mm:ss from an hour. Counting down rounds up, so 0:01 is the last second. */
export const mmss = (ms: number, up = true): string => {
  const s = Math.max(0, up ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(sec).padStart(2, '0')}`;
};

/**
 * A look at a clock a few times a second, only while `active`. The callback is read fresh each time, so it may use the latest state. When the
 * tab comes back from the background it looks once at once, since a hidden tab's timers run slowly (the clocks keep an end time, so they are right).
 */
export function useTicker(active: boolean, look: () => void, every = 250): void {
  const fn = useRef(look);
  fn.current = look;
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => fn.current(), every);
    const back = () => {
      if (document.visibilityState === 'visible') fn.current();
    };
    document.addEventListener('visibilitychange', back);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', back);
    };
  }, [active, every]);
}
