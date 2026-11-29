/**
 * The apps a feature page lists under "More in this group" (site/Feature.tsx), and the same list in its no-script copy
 * (scripts/seo/build-static.mjs), so the page and the copy never differ.
 *
 * The other apps of the app's group. A group whose others fit in `max` shows them all, in list order, as it always did. A bigger group
 * (Reflection and Creation hold twelve) shows the `max` that follow the app in the list, wrapping round to the start, so every app of the
 * group is linked from its neighbours, never only the first six.
 *
 * It imports nothing, so Vite and Node's strip-types both load it.
 */
export function siblingsOf<T extends { key: string; group: string }>(all: readonly T[], app: { key: string; group: string }, max = 6): T[] {
  const group = all.filter((m) => m.group === app.group);
  const others = group.filter((m) => m.key !== app.key);
  if (others.length <= max) return others;
  const at = group.findIndex((m) => m.key === app.key);
  if (at < 0) return others.slice(0, max);
  return [...group.slice(at + 1), ...group.slice(0, at)].slice(0, max);
}
