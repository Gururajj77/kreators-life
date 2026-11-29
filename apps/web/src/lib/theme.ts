import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeState {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
}

export const useTheme = create<ThemeState>()(persist((set) => ({ mode: 'system', setMode: (mode) => set({ mode }) }), { name: 'kreators.theme' }));

const LIGHT = '#eceffd';
const DARK = '#07090f';

/** Writes the chosen mode onto <html> and keeps the browser chrome color in step. */
export function useApplyTheme(): void {
  const mode = useTheme((s) => s.mode);
  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'system') delete root.dataset.theme;
    else root.dataset.theme = mode;
    // index.html has one theme-color meta per scheme (media light and dark), the page bases of app.css: System gives each its own colour and
    // lets the browser follow the device; a chosen mode paints both (public/theme-init.js does the same before React runs).
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      const dark = mode === 'dark' || (mode === 'system' && (meta.getAttribute('media') ?? '').includes('dark'));
      meta.setAttribute('content', dark ? DARK : LIGHT);
    });
  }, [mode]);
}
