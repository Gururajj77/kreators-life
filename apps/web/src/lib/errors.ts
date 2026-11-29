/**
 * The plain words for any error: an Error's own message (the server's line when there is one), else a line that says what to do.
 * Its own module with no imports, so `lib/api.ts` (preloaded as `app-api`) and `components/ErrorLine.tsx` can both re-export it
 * without pulling each other in.
 */
export function errorText(e: unknown, fallback = 'That did not work. Check your connection and try again.'): string {
  // A TypeError's words are the browser's ("Failed to fetch", "Load failed") or a slip in the code, never words for a person.
  return e instanceof Error && e.message && !(e instanceof TypeError) ? e.message : fallback;
}
