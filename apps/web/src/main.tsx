import type { User } from '@kreators/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, routePattern } from './App';
import { CelebrationProvider } from './components/Celebration';
import { CrashCatcher, reportUncaught } from './components/CrashCatcher';
import { ApiError } from './lib/api';
import { setDateDisplay } from './lib/date';
import { reloadOnce } from './lib/lazy';
import { useSession } from './lib/store';
import './app.css';

// Read data counts as fresh for 30 seconds, so moving between screens and back to a tab does not ask the server again
// each time (the screens that change something refresh what they changed). One retry, and none for a refusal such as
// 401, 403 or 404, which a second try would only repeat.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, err) => count < 1 && !(err instanceof ApiError && err.status >= 400 && err.status < 500),
    },
    // A write is tried at once, connection or not: offline it fails and its screen says so, never waiting unseen to be sent by itself later.
    mutations: { networkMode: 'always' },
  },
});

// A change of account (signing out, or another session on the same device) drops every cached answer, so the next person never
// sees the last one's data, not even for a moment (Emerging's one query per day is not keyed by person).
let lastToken = useSession.getState().token;
useSession.subscribe((s) => {
  if (s.token === lastToken) return;
  if (lastToken) {
    queryClient.clear();
    setDateDisplay(null);
  }
  lastToken = s.token;
});

// Times on screen follow the account (lib/date.ts): its zone and date format are set the moment it lands, before any screen draws with it.
if (!lastToken) setDateDisplay(null);
queryClient.getQueryCache().subscribe((e) => {
  if (e.type !== 'updated' || e.query.queryKey.length !== 1 || e.query.queryKey[0] !== 'me') return;
  const user = (e.query.state.data as { user?: User } | undefined)?.user;
  if (user) setDateDisplay(user);
});

// Page speed notes load beside the app, not in its first download. The browser keeps the timings it took before (buffered), so
// nothing is missed by starting a moment later.
import('./lib/vitals').then((v) => v.startVitals(routePattern), () => {});

// Motion's animation, drag and layout code is fetched as the app starts rather than with the first download (lib/motionFeatures.ts).
// Asked for here, before the first render, so it arrives while the first screen is drawn. If it fails (a new version went out and the old
// file is gone) every sheet and its scrim would stay at their hidden start with the page locked, so the page reloads once, as a lazy screen does.
const motionFeatures = import('./lib/motionFeatures').then(
  (r) => r.default,
  (e) => (reloadOnce() ? new Promise<never>(() => {}) : Promise.reject(e)),
);

// What breaks in the browser reaches Logs (components/CrashCatcher.tsx), and a screen that throws while drawing says so instead of going blank.
reportUncaught();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <CrashCatcher>
    <LazyMotion features={() => motionFeatures}>
      <QueryClientProvider client={queryClient}>
        <CelebrationProvider>
          <App />
        </CelebrationProvider>
      </QueryClientProvider>
    </LazyMotion>
    </CrashCatcher>
  </StrictMode>,
);
