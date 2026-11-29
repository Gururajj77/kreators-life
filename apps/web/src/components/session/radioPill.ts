/**
 * One choice of a real radio group drawn as a pill (the session's cards: how hard an area is, how often an example happens): the label holds
 * an `sr-only` radio input, so the arrow keys move inside the group as a browser's own radios do, and the keyboard's ring is drawn on the pill
 * while its input has focus. Picked, it wears the chosen chip's ink; at rest the soft chip of the chat's choices.
 */
export const radioPill = (on: boolean) =>
  `toy relative flex min-h-[36px] md:min-h-[44px] tap-pad cursor-pointer items-center justify-center rounded-pill border-2 px-xs text-subhead font-medium has-[input:focus-visible]:outline-[3px] has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[color:var(--focus-ring,var(--deep-self))] ${on ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card text-ink'}`;
/**
 * The same pill 44px tall at every width (the founder's phone pass, 2026-11-29: "five 44px targets that fills the row's width"), so a thumb
 * meets the whole segment, not only its tap pad, with 4px of side room so a word such as "Sometimes" stays inside a third of a 320px row.
 */
export const radioSegment = (on: boolean) => radioPill(on).replace('min-h-[36px] md:min-h-[44px] tap-pad', 'min-h-[44px]').replace('px-xs', 'px-[4px]');
