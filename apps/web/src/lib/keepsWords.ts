/**
 * Escape never throws typed words away: closing unmounts what holds them, a half-written "Add a task" under a sticky close (2026-11-14) or
 * a journal card in the assistant and a new reminder in the reminders bubble (2026-11-29). One rule for both places, read by
 * `StickyCloseRail.tsx` and `lib/useDialogFocus.ts`, so a close and a panel beside the page never disagree about what typed words are.
 */

/** A field that takes typed words: a text area, an editable region, or an input that is not a box, a choice, a button, a slider, a colour,
 *  a file or a picker of a day or a time (those come filled in). */
export const TYPED =
  'textarea, [contenteditable]:not([contenteditable="false"]), input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], input[type="number"]';

export const holdsWords = (el: Element) => (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : (el.textContent ?? '')).trim() !== '';

/** The key belongs to the words when the target's own field holds words (a search may clear itself on it), or when the target sits in a
 *  form inside `root` one of whose fields does (Escape on a form's button, its day picker or a chip would lose the title too). */
export function keepsWords(t: Element, root: HTMLElement): boolean {
  const field = t.closest(TYPED);
  if (field && holdsWords(field)) return true;
  const form = t.closest('form');
  return Boolean(form && root.contains(form) && [...form.querySelectorAll(TYPED)].some(holdsWords));
}
