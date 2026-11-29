import { forgetKept } from './kept';
import { keepNext } from './nextPath';
import { forgetFocusRun, useFocusSession } from './focusSession';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SessionState {
  token: string | null;
  setToken: (token: string | null) => void;
}

const REF_KEY = 'kreators.ref';

/** Remember an affiliate or referral code from a ?ref= link, for the next sign-up or checkout. */
export function captureRef(search: string): void {
  try {
    const ref = new URLSearchParams(search).get('ref');
    if (ref) localStorage.setItem(REF_KEY, ref.toUpperCase().slice(0, 12));
  } catch {
    // ignore
  }
}

export function storedRef(): string | null {
  try {
    return localStorage.getItem(REF_KEY);
  } catch {
    return null;
  }
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      setToken: (token) => {
        // Signing out, or a session the server no longer knows, forgets every kept chat and any focus clock left running: a
        // shared device must never show the next person someone else's timer, nor offer them the way back to where the last one was going.
        if (!token) {
          forgetKept();
          keepNext(null);
          useFocusSession.getState().clear();
          forgetFocusRun();
        }
        set({ token });
      },
    }),
    { name: 'kreators.session' },
  ),
);

// Another tab signed out or in: follow it at once. `rehydrate` reads the stored token and writes nothing back, so two tabs can never
// sign each other out in turn. A sign-out forgets what setToken(null) forgets (main.tsx drops the cached answers); another account
// reloads, so nothing typed under the old one can be sent under the new one.
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== 'kreators.session') return;
    const before = useSession.getState().token;
    void Promise.resolve(useSession.persist.rehydrate()).then(() => {
      const now = useSession.getState().token;
      if (!before || now === before) return;
      if (now) window.location.reload();
      else {
        forgetKept();
        keepNext(null);
        useFocusSession.getState().clear();
        forgetFocusRun();
      }
    });
  });

/**
 * Which model the assistant runs on, picked in its panel while models are being tried out. Kept in this browser
 * only; null means the server's default. The server takes only a model from its own list.
 */
export const useAssistantModel = create<{ model: string | null; setModel: (model: string | null) => void }>()(
  persist(
    (set) => ({
      model: null,
      setModel: (model) => set({ model }),
    }),
    { name: 'kreators.assistant-model' },
  ),
);

/** Focus mode: while it is on, the menu, the assistant and the reminders bubble step out of the way. Never kept: a reload starts normal. */
export const useFocus = create<{ on: boolean; set: (on: boolean) => void }>()((set) => ({ on: false, set: (on) => set({ on }) }));
