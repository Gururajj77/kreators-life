import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from './api';

export type AutosaveState = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

/** The quiet line beside a document's status: what saving as you go is doing now. Empty when there is nothing to say. */
export const AUTOSAVE_WORDS: Record<AutosaveState, string> = {
  idle: '',
  saving: 'Saving',
  saved: 'Saved',
  error: 'Not saved. Check your connection; it tries again on your next change.',
  conflict: 'Changed somewhere else. Reloaded.',
};

/**
 * Saving as you go, for paper edited in place (an agreement, a document, an invoice, a house template). The page keeps the paper in
 * its own state and this hook sends the whole of it in one PATCH 800 ms after the last change, with the version it last read, so the
 * server can refuse a save that would write over another tab's (409 `changed`): then the page reloads and the line says so. One save
 * runs at a time; a change made during it is saved right after. Undo puts back the paper as it was before the last save and saves that.
 *
 * `reset` tells the hook what the server holds (after a load, a reload or a status change) without saving it.
 *
 * `flush` is what a status change or a copy awaits first: it waits for a save already running, then saves whatever was typed during it,
 * so Send, Duplicate and Save as template never race the last words. It stops after a save that failed or met a newer version (trying
 * again would only fail the same way) and never rejects, since some callers fire it with `void`.
 */
export function useAutosave<T>({
  value,
  save,
  restore,
  onConflict,
  enabled,
  delay = 800,
}: {
  value: T | null;
  /** Sends the paper with the version it was read at; resolves to the new version. */
  save: (value: T, version: string) => Promise<string>;
  /** Puts an earlier paper back into the page (Undo). */
  restore: (value: T) => void;
  /** The server has a newer version: the page refetches and calls `reset`. */
  onConflict: () => void;
  enabled: boolean;
  delay?: number;
}) {
  const [state, setState] = useState<AutosaveState>('idle');
  const [canUndo, setCanUndo] = useState(false);
  const version = useRef('');
  const savedJson = useRef<string | null>(null);
  const before = useRef<T | null>(null);
  const latest = useRef<T | null>(value);
  const busy = useRef(false);
  const again = useRef(false);
  // The save now running, so a flush can wait for it instead of returning at once; and whether the last save failed.
  const inflight = useRef<Promise<void> | null>(null);
  const failed = useRef(false);
  latest.current = value;

  const reset = useCallback((v: T, ver: string) => {
    savedJson.current = JSON.stringify(v);
    version.current = ver;
    before.current = null;
    setCanUndo(false);
  }, []);

  const run = useCallback(async (): Promise<void> => {
    const v = latest.current;
    if (v === null || savedJson.current === null) return;
    const json = JSON.stringify(v);
    if (json === savedJson.current) return;
    if (busy.current) {
      again.current = true;
      return inflight.current ?? undefined;
    }
    busy.current = true;
    failed.current = false;
    let settle = () => {};
    inflight.current = new Promise<void>((r) => {
      settle = r;
    });
    setState('saving');
    try {
      const next = await save(v, version.current);
      before.current = JSON.parse(savedJson.current) as T;
      savedJson.current = json;
      version.current = next;
      setCanUndo(true);
      setState('saved');
    } catch (e) {
      failed.current = true;
      if (e instanceof ApiError && e.status === 409) {
        setState('conflict');
        onConflict();
      } else setState('error');
    } finally {
      busy.current = false;
      inflight.current = null;
      settle();
      if (again.current) {
        again.current = false;
        void run();
      }
    }
  }, [save, onConflict]);

  const flush = useCallback(async (): Promise<void> => {
    let waited = false;
    for (let i = 0; i < 4; i += 1) {
      const running = inflight.current;
      if (running) {
        await running;
        waited = true;
        continue;
      }
      if (waited && failed.current) return;
      const v = latest.current;
      if (v === null || savedJson.current === null || JSON.stringify(v) === savedJson.current) return;
      await run();
      waited = true;
    }
  }, [run]);

  useEffect(() => {
    if (!enabled || value === null || savedJson.current === null) return;
    if (JSON.stringify(value) === savedJson.current) return;
    const t = window.setTimeout(() => void run(), delay);
    return () => window.clearTimeout(t);
  }, [value, enabled, delay, run]);

  // A tab closed or a page left within the 800 ms still saves what was typed, and so does a tab put away (a phone switching apps fires
  // visibilitychange while the page lives on, so the ordinary guarded save has time to finish).
  useEffect(() => {
    const leave = () => void run();
    const hidden = () => {
      if (document.visibilityState === 'hidden') void run();
    };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hidden);
      void run();
    };
  }, [run]);

  const undo = useCallback(() => {
    const prev = before.current;
    if (!prev) return;
    before.current = null;
    setCanUndo(false);
    restore(prev);
  }, [restore]);

  return { state, words: AUTOSAVE_WORDS[state], canUndo, undo, reset, flush, version };
}
