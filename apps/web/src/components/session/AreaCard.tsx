import { LIFE_AREA_ORDER, LIFE_AREAS, type LifeAreaKey } from '@kreators/shared';
import { areaSuggestions, STRUGGLE_LEVELS, struggleWord, type AreaInputs } from '@kreators/shared/lifePlan';
import { applyAreaHint, areaHints, areasSaid, hintUsed, type AreaHint } from '@kreators/shared/lifePlanCards';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../Button';
import { ChatActions } from '../Chat';
import { Icon } from '../Icon';
import { StickyAction } from '../StickyAction';
import { radioSegment } from './radioPill';

export interface AreaCardProps {
  /**
   * What the card starts from (the person's own order of all five, or the order the plan suggests, and the ratings kept); none starts in the
   * founder's order (LIFE_AREA_ORDER) with nothing rated. A draft wins over it.
   */
  initial?: AreaInputs | null;
  /**
   * True when `initial`'s order is a suggestion, not the person's own (2026-12-01, the founder: "i cant change the order"): the card starts
   * untouched, so sending it with no move sends no order and the order already given (the one tap) stays, instead of the suggestion being
   * saved as theirs and fed back into the next suggestion.
   */
  suggested?: boolean;
  /**
   * The level of the card's two titles: 2 in the chat, where the card is a step of its own; deeper where it sits inside a page's section (the
   * life map passes 4, two folds under What you filled; the round-12 review), so the page's outline and On this page stay true.
   */
  headingLevel?: 2 | 3 | 4;
  /** The setup chat's goals and blockers (`me.user.intake`), shown as suggestions the person can tap. */
  intake?: { goals?: readonly string[]; blockers?: readonly string[] } | null;
  /** Who the person is, from the setup chat (`me.user.identities`), for the same suggestions. */
  identities?: readonly string[];
  /**
   * The card's own draft (`onDraft`), when a word asked in the typing box draws it again, or Change my last answer brings it back: its order,
   * its ratings, whether an order was given and the suggestions tapped win over `initial`, so a suggestion used before still waits as used
   * until a move or Clear undoes it (the verify pass, 2026-11-30).
   */
  draft?: AreaDraft | null;
  /** Each change, so the chat keeps a draft for the tab and a word asked in between never loses a move or a rating. */
  onDraft?: (draft: AreaDraft) => void;
  /** The order of all five and the areas rated (`AreaInputs`, what `parseAreaInputs` reads), with the person's line for the chat. */
  onSend: (value: AreaInputs, label: string) => void;
}
/**
 * The card as it stands, for the chat's draft (the verify pass, 2026-11-30): the five in the person's order, the ratings, whether an order
 * was given and the struggle suggestions tapped.
 */
export interface AreaDraft {
  order: LifeAreaKey[];
  struggle: AreaInputs['struggle'];
  touched: boolean;
  tapped: string[];
}

const name = (a: LifeAreaKey) => LIFE_AREAS[a].name;
const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth'] as const;
const NO_TAGS: readonly string[] = [];
/** All five once: the person's own order where they gave one, the rest after it in the founder's order (LIFE_AREA_ORDER). */
const fullOrder = (order: readonly LifeAreaKey[] | undefined): LifeAreaKey[] => {
  const own = (order ?? []).filter((a, i, all) => LIFE_AREA_ORDER.includes(a) && all.indexOf(a) === i);
  return [...own, ...LIFE_AREA_ORDER.filter((a) => !own.includes(a))];
};
/** One choice of 1 to 5: the radio pill drawn 44px tall at every width (`radioSegment`). */
const segment = radioSegment;
/** A round 44px Move up or Move down at a row's right, in the soft look of the app list's arrange arrows. */
const MOVE = 'toy toy-soft flex size-[44px] shrink-0 items-center justify-center rounded-pill border-2 border-line bg-card text-ink disabled:opacity-40';

/**
 * The five areas of life in one card (2026-11-29, the founder: "5 area rankings should be by what matters most or where they struggle ...
 * keep my orginal order"): the five start in his order (physical, financial, mental, emotional, spiritual) and the person moves them into the
 * order that matters to them, each row with its number and a 44px Move up and Move down at its right (the founder's phone pass, 2026-11-29:
 * one thumb, no drag). Then how hard each is right now, 1 to 5, as a real radio group per area, the rows still in his order, five 44px
 * segments filling the row. What the setup chat heard is offered as suggestion lines, the action first, each used only on a tap. On a phone
 * the main button is a StickyAction, held above the chat's typing box while the card runs past the window.
 */
export function AreaCard({ initial, suggested: suggestedProp = false, headingLevel = 2, intake, identities = NO_TAGS, draft = null, onDraft, onSend }: AreaCardProps) {
  // Read once, like `initial`: the card's own order is drawn from them when it mounts, so its words never change under it while a page that
  // holds it reads its plan again (the life map, round-12 review).
  const [suggested] = useState(suggestedProp);
  const Title = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const [v, setV] = useState<AreaInputs>(() => {
    const from = draft ?? initial;
    return { order: fullOrder(from?.order), struggle: { ...(from?.struggle ?? {}) } };
  });
  // Whether the person gave an order (2026-11-29, the fixer's review): a move, an order suggestion used, or an order sent before. A list
  // nobody moved is sent as no order, so the founder's display order never counts as the person's ranking ("5 area rankings should be by
  // what matters most or where they struggle using a algo to decide the priority based on inputs"). A suggested order starts untouched too
  // (2026-12-01): only the person's own order of all five starts as given.
  const [touched, setTouched] = useState(() => (draft ? draft.touched : Boolean(initial?.order?.length) && !suggested));
  const radios = useRef(new Map<string, HTMLInputElement>());
  // The struggle suggestions the person tapped: one reads as used only after its tap, never because a rating they gave matches it (the walk,
  // 2026-11-29). A rating changed by hand or cleared forgets the tap. A draft brings the taps back with the ratings they set.
  const [tapped, setTapped] = useState<ReadonlySet<string>>(() => new Set(draft?.tapped ?? []));
  useEffect(() => {
    onDraft?.({ order: [...v.order], struggle: { ...v.struggle }, touched, tapped: [...tapped] });
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, touched, tapped]);
  const forget = (a: LifeAreaKey) =>
    setTapped((t) => {
      if (!t.has(`struggle:${a}`)) return t;
      const n = new Set(t);
      n.delete(`struggle:${a}`);
      return n;
    });
  // Move up and Move down (the founder, 2026-11-29: one thumb, no drag). The keyboard stays on the button it pressed as the row moves; at the
  // top or the bottom that button turns off, so it goes to the row's other one. Each move is said once to a screen reader.
  const moveButtons = useRef(new Map<string, HTMLButtonElement>());
  const [focusTo, setFocusTo] = useState<string | null>(null);
  const [moved, setMoved] = useState('');
  useLayoutEffect(() => {
    if (!focusTo) return;
    moveButtons.current.get(focusTo)?.focus({ preventScroll: true });
    setFocusTo(null);
  }, [focusTo]);
  const move = (a: LifeAreaKey, by: -1 | 1) => {
    const at = v.order.indexOf(a);
    const to = at + by;
    if (at < 0 || to < 0 || to >= v.order.length) return;
    const order = [...v.order];
    order[at] = order[to]!;
    order[to] = a;
    setV((x) => ({ ...x, order }));
    setTouched(true);
    const end = to === 0 || to === order.length - 1;
    setFocusTo(`${a}:${(by < 0) !== end ? 'up' : 'down'}`);
    setMoved(`${name(a)} is ${ORDINAL[to]} now.`);
  };
  // What the setup chat heard, through the engine's one rule (`areaSuggestions`), as lines with a button each; nothing is used until a tap.
  const goals = intake?.goals;
  const blockers = intake?.blockers;
  const hints = useMemo(() => areaHints(areaSuggestions({ goals, blockers, identities })), [goals, blockers, identities]);
  const ids = useId();
  const rated = LIFE_AREA_ORDER.filter((a) => typeof v.struggle[a] === 'number').length;
  const send = () => {
    const value: AreaInputs = { order: touched ? [...v.order] : [], struggle: Object.fromEntries(LIFE_AREA_ORDER.filter((a) => typeof v.struggle[a] === 'number').map((a) => [a, v.struggle[a]!])) };
    // A suggestion sent with no move keeps the order already given: said as that, never as "No order or struggles given."
    const kept = suggested && !touched;
    onSend(value, kept && !rated ? 'Keep the suggested order.' : areasSaid(value));
  };
  const hintRows = (kind: AreaHint['kind']) => {
    const mine = hints.filter((h) => h.kind === kind);
    if (!mine.length) return null;
    return (
      <div className="mt-sm rounded-tile bg-paper p-sm">
        <p className="m-0 text-eyebrow uppercase text-ink-soft">From your setup</p>
        <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
          {mine.map((h) => {
            // An order suggestion counts as used only once the person gave an order, so one that matches the list as it starts is not drawn
            // as used before anyone taps it (the fixer's review, 2026-11-29), and a struggle suggestion only once tapped (`tapped`).
            const used = (h.kind === 'order' ? touched : tapped.has(h.key)) && hintUsed(v, h);
            return (
              // The action first and its reason after it in the light line (the founder, 2026-11-29: "the action before the explanation"),
              // side by side where they fit, the line under the button on a phone.
              <li key={h.key} className="flex flex-wrap items-center gap-x-sm gap-y-xs">
                {/* Used, it waits with a tick (aria-disabled, so the keyboard keeps its place), and comes back once a move or Clear undoes it.
                    Never aria-pressed: pressing it again could not take it back. The name a screen reader hears starts with its words. */}
                <Button
                  size="sm"
                  variant="outline"
                  aria-disabled={used || undefined}
                  aria-label={used ? `${h.label}, used` : h.label}
                  onClick={() => {
                    if (used) return;
                    setV((x) => applyAreaHint(x, h));
                    if (h.kind === 'order') setTouched(true);
                    else setTapped((t) => new Set(t).add(h.key));
                  }}
                  className={`shrink-0 ${used ? 'cursor-default' : ''}`}
                >
                  {used && <Icon icon={Check} size={16} strokeWidth={3} />}
                  {h.action}
                </Button>
                <span className="min-w-0 flex-[1_1_12rem] text-footnote text-ink-soft">{h.lines.join(' ')}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };
  return (
    <div>
      {/* A labelled group, not a region: the chat's log holds many cards, and a named section would make each a landmark. */}
      <div role="group" aria-labelledby={`${ids}-order`} className="rounded-tile bg-card p-sm shadow-toy-soft">
        <Title id={`${ids}-order`} className="m-0 text-headline">
          What matters most to you?
        </Title>
        <p className="mt-xs m-0 text-subhead text-ink-soft">
          {suggested
            ? 'This is the order I suggest. Move any of them to make it your own, and it stays as you set it.'
            : initial?.order?.length === LIFE_AREA_ORDER.length
              ? 'This is your own order. Move any of them to change it.'
              : 'Move the one that matters most to the top, or leave them as they are to skip this.'}
        </p>
        {hintRows('order')}
        {/* The five in the person's order, each a row 44px or taller with its number, and Move up and Move down at its right: 44px each, for one
            thumb on a phone (the founder, 2026-11-29). It starts in the founder's own order (LIFE_AREA_ORDER) until the person moves one. */}
        <div className="mt-sm">
          <ol className="fx-inset" aria-label="What matters most, in your order">
            {v.order.map((a, at) => (
              // By the row's own width: on a phone the number, the name and the two buttons share the first line and the area's line runs under
              // the name and the buttons, 8px under them so no word sits on a button, and keeps the row's width; from a 30rem row the number and
              // the buttons stand beside both lines (row-end-3 and col-end-3, not a span, which would drop their row-start and col-start).
              <li key={a} data-pillar={LIFE_AREAS[a].relationship} className="@container">
                <div className="grid min-h-[56px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-sm gap-y-xs p-sm @min-[30rem]:gap-y-0">
                  <span aria-hidden="true" className="type-figure col-start-1 row-start-1 flex size-[32px] items-center justify-center rounded-pill bg-ink text-headline text-on-ink @min-[30rem]:row-end-3">
                    {at + 1}
                  </span>
                  <span className="col-start-2 row-start-1 block min-w-0 text-row-title">
                    <span className="sr-only">{`${at + 1}. `}</span>
                    {name(a)}
                  </span>
                  <span className="col-span-2 col-start-2 row-start-2 block min-w-0 text-card-note text-ink-soft @min-[30rem]:col-end-3">{LIFE_AREAS[a].blurb}</span>
                  <span className="col-start-3 row-start-1 flex gap-xs @min-[30rem]:row-end-3">
                    <button
                      type="button"
                      ref={(el) => void (el ? moveButtons.current.set(`${a}:up`, el) : moveButtons.current.delete(`${a}:up`))}
                      disabled={at === 0}
                      aria-label={`Move ${name(a)} up`}
                      data-tip={`Move ${name(a)} up`}
                      onClick={() => move(a, -1)}
                      className={MOVE}
                    >
                      <Icon icon={ChevronUp} size={20} />
                    </button>
                    <button
                      type="button"
                      ref={(el) => void (el ? moveButtons.current.set(`${a}:down`, el) : moveButtons.current.delete(`${a}:down`))}
                      disabled={at === v.order.length - 1}
                      aria-label={`Move ${name(a)} down`}
                      data-tip={`Move ${name(a)} down`}
                      onClick={() => move(a, 1)}
                      className={MOVE}
                    >
                      <Icon icon={ChevronDown} size={20} />
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <p className="sr-only" role="status">
          {moved}
        </p>
      </div>

      <div role="group" aria-labelledby={`${ids}-hard`} className="mt-sm rounded-tile bg-card p-sm shadow-toy-soft">
        <Title id={`${ids}-hard`} className="m-0 text-headline">
          How hard is each right now?
        </Title>
        <p className="mt-xs m-0 text-subhead text-ink-soft">1 is no struggle, 5 is the biggest. Skip one if you are not sure.</p>
        {hintRows('struggle')}
        <ul className="mt-sm m-0 flex list-none flex-col gap-sm p-0">
          {LIFE_AREA_ORDER.map((a) => {
            const s = v.struggle[a];
            const label = `${ids}-${a}`;
            return (
              // One row an area, by the row's own width (an `@container`): under about 22rem (a phone) the name and its word take a line of their
              // own above the five; from 22rem the name stands at the left and the five fill the rest, never under 44px each (2026-11-29).
              <li key={a} data-pillar={LIFE_AREAS[a].relationship} className="@container">
                <div className="grid grid-cols-1 gap-y-xs @min-[22rem]:grid-cols-[minmax(0,1fr)_minmax(15.75rem,1.6fr)] @min-[22rem]:items-center @min-[22rem]:gap-x-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-sm text-subhead @min-[22rem]:flex-col @min-[22rem]:items-start">
                    <span id={label} className="font-semibold">
                      {name(a)}
                    </span>
                    <span className="flex flex-wrap items-baseline gap-x-sm">
                      <span className="text-ink-soft">{typeof s === 'number' ? struggleWord(s) : 'Not rated'}</span>
                      {/* Back to Not rated (the card says to skip one if unsure, and a radio cannot be unticked). The keyboard goes to the
                          area's first choice, which focus alone does not pick. */}
                      {typeof s === 'number' && (
                        <button
                          type="button"
                          aria-label={`Clear ${name(a)}, back to not rated`}
                          onClick={() => {
                            forget(a);
                            setV((x) => {
                              const struggle = { ...x.struggle };
                              delete struggle[a];
                              return { ...x, struggle };
                            });
                            requestAnimationFrame(() => radios.current.get(a)?.focus({ preventScroll: true }));
                          }}
                          className="tap-pad -mx-xs rounded-pill px-xs text-footnote font-semibold text-ink underline underline-offset-4"
                        >
                          Clear
                        </button>
                      )}
                    </span>
                  </div>
                  <div role="radiogroup" aria-labelledby={label} className="grid grid-cols-5 gap-xs">
                    {STRUGGLE_LEVELS.map((l, li) => (
                      <label key={l.value} className={segment(s === l.value)}>
                        <input
                          type="radio"
                          ref={li === 0 ? (el) => void (el ? radios.current.set(a, el) : radios.current.delete(a)) : undefined}
                          name={label}
                          value={l.value}
                          checked={s === l.value}
                          onChange={() => {
                            forget(a);
                            setV((x) => ({ ...x, struggle: { ...x.struggle, [a]: l.value } }));
                          }}
                          className="sr-only"
                        />
                        <span aria-hidden="true" className="type-figure">
                          {l.value}
                        </span>
                        <span className="sr-only">{`${l.value}, ${l.name}`}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {/* Held just above the typing box on a phone while the card runs past the window, so the thumb never scrolls back for it. */}
      <StickyAction label="Send what matters most">
        <ChatActions full next={touched ? 'That is my order' : suggested ? 'Keep this order' : 'Next'} extra={rated ? `${rated} rated` : undefined} onNext={send} />
      </StickyAction>
    </div>
  );
}
