import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatedIcon } from './AnimatedIcon';
import { StickyClose, useTallOpen } from './StickyClose';
import { ToggleChevron } from './ToggleMark';

/**
 * A small fold-out in the app's own style: the title is a rounded flat button with a chevron, tinted while open, and what it holds sits
 * under it. Use it instead of a bare `<details>`, which has no corners, no chevron and a hover of its own.
 * `adds`: the fold opens a form that adds something ("Add a task", "Add your own"), so its mark is a plus that turns into a cross
 * while open (the useanimations plusToX) instead of a chevron.
 * `tone="plain"`: no fill until hovered or open, for a fold inside navigation (the laptop sidebar's app groups).
 * When it folds while focus was inside it (a Cancel, a cross, Escape or a save in the form it holds), the folded content takes the
 * focused element with it, so focus goes back to the fold's own button instead of falling to the page (2026-11-06).
 * While it is open and taller than the room the window has (Daily's Add a task form, a long list), its close stays in view beside what it
 * holds (`StickyClose`, 2026-11-14, the founder: "the close buttons that need one to scroll back top need the close button to be sticky
 * outside the toggle tab"): standing out in the margin at its right, the close takes the plus or chevron's place; with no margin (a phone,
 * a narrow column) nothing moves in for it, the plus or chevron stays, and a slim bar with the fold's name and the close sticks under the
 * top bar once the fold's own row has gone up under it (2026-11-17). Escape anywhere inside closes it too, except from typed words (a
 * half-written task is never thrown away by a key). A short fold is as it always was; the laptop sidebar's `plain` folds never take one.
 */
export function Fold({
  id: landId,
  title,
  hint,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  adds = false,
  tone = 'paper',
  closeLabel,
  keep = false,
  children,
  className = '',
}: {
  /** An id a link's hash can name (`/today#supplements`): the link lands here and opens the fold (lib/useLandOnHash.ts). */
  id?: string;
  title: ReactNode;
  hint?: ReactNode;
  defaultOpen?: boolean;
  /** Pass `open` and `onOpenChange` when the screen needs to open it itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  adds?: boolean;
  tone?: 'paper' | 'plain';
  /** The sticky close's name, when "Close" and the title's words do not say it ("Close Add a task" by default). Its bar then reads this name less "Close the". */
  closeLabel?: string;
  /** Keep what it holds in the page while folded (drawn hidden): only for static words a search engine should read, never a form or a query. */
  keep?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const setOpen = (f: (o: boolean) => boolean) => {
    const next = f(open);
    // Its own state is what it shows while nobody holds it, so a tap while a screen holds it (Select on Apps) leaves that as it was.
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const railOn = useTallOpen(root, open, tone !== 'plain');
  // The close's name is the title's words as drawn (a title made of a component has none in its React nodes), read before the first
  // paint the close is in, and again when the title changes while it shows.
  const [shownTitle, setShownTitle] = useState('');
  useLayoutEffect(() => {
    if (railOn) setShownTitle((titleRef.current?.textContent ?? '').replace(/\s+/g, ' ').trim());
  }, [railOn, title]);
  const focusInside = useRef(false);
  const wasOpen = useRef(open);
  useLayoutEffect(() => {
    const closed = wasOpen.current && !open;
    wasOpen.current = open;
    if (!closed || !focusInside.current) return;
    const now = document.activeElement;
    if (!now || now === document.body) button.current?.focus();
  }, [open]);
  // A title on two lines keeps the same inner margin a one-line row has inside its 44px (py-xs leaves a one-line row as it was).
  const fill = tone === 'plain' ? 'px-xs hover:bg-line' : 'px-sm py-xs bg-paper aria-expanded:bg-line';
  return (
    <div
      ref={root}
      id={landId}
      data-sticky-close-root={tone === 'plain' ? undefined : ''}
      className={className}
      onFocus={() => {
        focusInside.current = true;
      }}
      onBlur={(e) => {
        // Focus that moved to another element outside is gone; a blur with no new element (a focused field being removed, where a
        // browser fires one) keeps the mark, so the fold can still hand focus back.
        const to = e.relatedTarget as Node | null;
        if (to && !e.currentTarget.contains(to)) focusInside.current = false;
      }}
    >
      <button ref={button} type="button" aria-expanded={open} aria-controls={id} data-land-open={landId ? '' : undefined} onClick={() => setOpen((o) => !o)} className={`toy toy-flat flex min-h-[44px] w-full items-center justify-between gap-sm rounded-tile text-left ${fill}`}>
        {/* The title takes the row's width (flex-1), so its box never shrinks to its words and the rectangle fixer can even a two-line title. */}
        {/* With a hint, the title and the hint are two units in a wrapping row with an 8px gap: on one line they sit 8px apart as before,
            and a hint that does not fit starts its own line at the title's left edge (2026-11-30, round 11's screens pass: as an inline-block
            with a margin it kept 8px of indent under the title, "Account" over the email on Profile). */}
        <span className={hint !== undefined && hint !== '' ? 'flex min-w-0 flex-1 flex-wrap items-baseline gap-x-xs' : 'min-w-0 flex-1'}>
          {/* With a hint, the title is one unit (inline-block), so balancing the line never splits its words around the hint ("Where each
              one / sits One drops below Courage", round 11's browser pass): it stays whole and the hint goes beside it or under it. */}
          <span ref={titleRef} className={hint !== undefined && hint !== '' ? 'inline-block max-w-full text-headline' : 'text-headline'}>
            {title}
          </span>
          {hint !== undefined && hint !== '' && <span className="inline-block max-w-full text-callout text-ink-soft">{hint}</span>}
        </span>
        {/* While the sticky close stands out beside it, the mark keeps its slot unseen (`sticky-close-mark`). */}
        {adds ? (
          <AnimatedIcon name="plusToX" size={16} active={open} className="text-ink-soft sticky-close-mark" />
        ) : (
          <ToggleChevron open={open} size={tone === 'plain' ? 14 : 16} className="text-ink-soft sticky-close-mark" />
        )}
      </button>
      {/* A fold with its own close name gives its bar the words from that name (the rail's `titleFrom`: "Close the earlier moves" reads
          "Earlier moves"), since its title may say what a tap does ("Show fewer") rather than what it holds (2026-12-01, round 12). */}
      {railOn && <StickyClose onClose={() => setOpen(() => false)} label={closeLabel ?? `Close ${shownTitle}`.trim()} title={closeLabel ? undefined : shownTitle.trim() || undefined} opener={() => button.current} />}
      {(open || keep) && (
        <div id={id} hidden={!open} className="mt-xs">
          {children}
        </div>
      )}
    </div>
  );
}
