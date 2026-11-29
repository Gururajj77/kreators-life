import { useEffect, useRef, type RefObject } from 'react';
import { keepsWords } from './keepsWords';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

/** The controls inside a box that the Tab key can reach, in order, skipping anything hidden. */
export function focusablesIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
}

/** Dialogs open right now, the last one on top. A modal one (a Sheet) has the keyboard wherever focus is; a panel the page stays usable
 *  beside (the assistant, the reminders bubble) has it only while focus is inside it (2026-11-29, the founder: "apply both fixes using best
 *  practices"), so a key pressed in the page is the page's: Escape in a field, a fold or a table beside the assistant no longer folds it. */
type Open = { modal: boolean; root: HTMLElement };
const open: Open[] = [];

/** The dialog Escape and Tab belong to: from the top, the first that is modal or holds focus. */
const owner = (): Open | undefined => {
  const at = document.activeElement;
  for (let i = open.length - 1; i >= 0; i -= 1) if (open[i]!.modal || open[i]!.root.contains(at)) return open[i];
  return undefined;
};

/** Whether a dialog holds the keyboard: a modal one, or a panel with focus inside it. Until it has closed, focus moved elsewhere comes straight
 *  back (a modal one) or is handed on when it closes. */
export const dialogOpen = () => owner() !== undefined;

/** Inside a panel beside the page, these keep their own Escape: a list, a menu or a control whose popup is open, a glossary word's open
 *  card and a mode that ends on Escape (`data-owns-escape`). */
const OWNS_ESCAPE = '[role="listbox"], [role="menu"], [aria-haspopup][aria-expanded="true"], [role="combobox"][aria-expanded="true"], [aria-expanded="true"][aria-describedby], [data-owns-escape]';
/** So do typed words, which closing the panel would throw away (it unmounts what holds them): the sticky closes' one rule, `keepsWords`,
 *  the target's own field or any field of the form it sits in, so a journal card's mood chip or a new reminder's time keeps the words
 *  above it (2026-11-29). */
const ownsEscape = (t: EventTarget | null, root: HTMLElement) => t instanceof Element && (t.closest(OWNS_ESCAPE) !== null || keepsWords(t, root));

/** What opened each dialog, by its box: a dialog opened from a row of another one (a More menu's item) hands focus on through it once that one has gone. */
const openers = new WeakMap<HTMLElement, HTMLElement | null>();

/** Android's Back (Chromium's CloseWatcher; not yet in TypeScript's DOM types). */
type Watcher = { onclose: (() => void) | null; destroy(): void };

interface Options {
  /** A modal dialog keeps focus inside until it closes. A panel the page stays usable beside (the assistant, the reminders bubble) only wraps Tab at its ends. */
  modal?: boolean;
  /** Move focus in when it opens. Off for a panel that was already open when the page loaded, so it never steals focus on a new page. */
  focusIn?: boolean;
  onEscape?: () => void;
}

/**
 * The keyboard half of a dialog, one rule for every one of them:
 * focus moves into it when it opens (the control marked data-autofocus, else the first control, else the box itself),
 * Tab and Shift+Tab wrap at its ends (and a modal one pulls stray focus back in), Escape closes the top modal one, or a panel beside the
 * page only while focus is inside it (and nothing inside it owns the key), and when it closes focus returns to the control that opened it.
 */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, active: boolean, { modal = true, focusIn = true, onEscape }: Options = {}) {
  const escape = useRef(onEscape);
  useEffect(() => {
    escape.current = onEscape;
  });

  // What held focus as it opened, read while rendering: by the time the effect below runs, a field in the dialog with autoFocus already holds it,
  // and focus would then go nowhere on closing (a form sheet opened from a button).
  const opening = useRef(false);
  const openedFrom = useRef<HTMLElement | null>(null);
  if (active !== opening.current) {
    opening.current = active;
    if (active && typeof document !== 'undefined') openedFrom.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  }

  useEffect(() => {
    const root = ref.current;
    if (!active || !root) return;
    const me: Open = { modal, root };
    open.push(me);
    const opener = openedFrom.current;
    openers.set(root, opener);
    if (focusIn && !root.contains(document.activeElement)) {
      const target = root.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ?? focusablesIn(root)[0] ?? root;
      if (target === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    const top = () => open[open.length - 1] === me;
    // Where the last press inside a panel landed. A click on its words, or on a button Safari leaves unfocused, puts focus on the panel
    // itself (its tabindex -1), so Escape then asks about what was pressed: a mood chip under a half-written journal card keeps the card.
    let pressed: Element | null = null;
    const onPress = (e: PointerEvent) => {
      pressed = e.target instanceof Element ? e.target : null;
    };
    if (!modal) root.addEventListener('pointerdown', onPress, true);
    const onKey = (e: KeyboardEvent) => {
      if (owner() !== me || e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Escape') {
        // A panel beside the page leaves the key to a popup, a menu or typed words inside it (a modal one closes, as it always did).
        const at = e.target === root && pressed?.isConnected && root.contains(pressed) ? pressed : e.target;
        if (escape.current && (modal || !ownsEscape(at, root))) {
          e.preventDefault();
          escape.current();
        }
        return;
      }
      if (e.key !== 'Tab') return;
      const list = focusablesIn(root);
      const here = document.activeElement;
      if (list.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const first = list[0]!;
      const last = list[list.length - 1]!;
      if (!root.contains(here)) {
        if (modal) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
        return;
      }
      if (e.shiftKey && (here === first || here === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && here === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!modal || !top() || !(e.target instanceof Node) || root.contains(e.target)) return;
      (focusablesIn(root)[0] ?? root).focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    // On a touch phone (Chromium on Android, an installed app) the system Back closes the newest popup, as Escape does, instead of leaving
    // the page. It adds no history entry, so Back after it has closed goes back as before. A laptop keeps the Escape key alone.
    const W = (window as unknown as { CloseWatcher?: new () => Watcher }).CloseWatcher;
    let watcher: Watcher | null = null;
    if (W && escape.current && window.matchMedia('(pointer: coarse)').matches) {
      try {
        watcher = new W();
        watcher.onclose = () => escape.current?.();
      } catch {
        watcher = null;
      }
    }
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('pointerdown', onPress, true);
      watcher?.destroy();
      const i = open.indexOf(me);
      if (i >= 0) open.splice(i, 1);
      // Back to the control that opened it, unless focus has already been put somewhere on purpose. When that control has left the page
      // with its own dialog (a More menu closed as its item opened this one), the control that opened that dialog takes focus instead.
      let back = opener;
      for (let n = 0; back && !back.isConnected && n < 4; n++) {
        let box: HTMLElement | null = back;
        while (box && !openers.has(box)) box = box.parentElement;
        back = box ? (openers.get(box) ?? null) : null;
      }
      const now = document.activeElement;
      if (back && back.isConnected && (!now || now === document.body || root.contains(now))) back.focus({ preventScroll: true });
    };
  }, [active, ref, modal, focusIn]);
}
