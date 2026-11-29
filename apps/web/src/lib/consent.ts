import { CONSENT_VERSION, NO_CONSENT, parseConsent, type ConsentChoices } from '@kreators/shared';
import { create } from 'zustand';

/**
 * What this device knows about the person's privacy choices. A signed-in person's choices live on their account (and follow them to every
 * device); this copy is what a visitor has before signing in, and what stops the popup flashing while the account's answer loads.
 */
const KEY = 'kreators.consent';

interface Stored {
  v: number;
  decided: boolean;
  choices: ConsentChoices;
  /**
   * True only for an answer given on this device while nobody was signed in, and not yet handed to an account. An account's answer copied
   * here is never own, so it can never be given to the next account that signs in on a shared device as that person's own choice.
   */
  own: boolean;
}

function read(): Stored {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Stored> | null;
    // A copy kept before `own` was recorded reads as not own: it still holds for a visitor here, and is never handed to an account.
    if (raw && typeof raw.v === 'number' && raw.v >= CONSENT_VERSION) return { v: raw.v, decided: raw.decided === true, choices: parseConsent(raw.choices), own: raw.own === true };
  } catch {
    // no storage or a broken value: ask again
  }
  return { v: CONSENT_VERSION, decided: false, choices: { ...NO_CONSENT }, own: false };
}

/** Whether the browser asked sites not to sell or share data (Global Privacy Control). */
export const globalPrivacyControl = (): boolean => typeof navigator !== 'undefined' && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

/** The one cookie the server reads (`kc_attr`): the person's answer about the tracked-link cookie. It is how the server knows before the page loads. */
function writeCookies(choices: ConsentChoices): void {
  try {
    const yes = choices.attribution && !globalPrivacyControl();
    document.cookie = `kc_attr=${yes ? 1 : 0}; Max-Age=31536000; Path=/; SameSite=Lax`;
    if (!yes) document.cookie = 'kl_click=; Max-Age=0; Path=/; SameSite=Lax';
  } catch {
    // cookies blocked: nothing to write
  }
}

interface ConsentState extends Stored {
  /** The footer's "Privacy choices" button asks for the popup again. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Keep an answer on this device. `own` is true only for a visitor's own answer (nobody signed in); an account's answer is not. */
  keep: (choices: ConsentChoices, own?: boolean) => void;
}

export const useConsent = create<ConsentState>((set) => ({
  ...read(),
  open: false,
  setOpen: (open) => set({ open }),
  keep: (choices, own = false) => {
    const next: Stored = { v: CONSENT_VERSION, decided: true, choices, own };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // the answer still holds for this visit
    }
    writeCookies(choices);
    set({ ...next, open: false });
  },
}));
