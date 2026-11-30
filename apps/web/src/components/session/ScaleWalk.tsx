import { isOptionalPillar, MAP_BAND_META, MAP_BANDS, MAP_LEVELS, OPTIONAL_PILLARS, RELATIONSHIP_BY_KEY, RELATIONSHIPS, type MapBand, type RelationshipKey } from '@kreators/shared';
import type { ScaleAnswers } from '@kreators/shared/lifePlan';
import { cleanScale, scaleSaid, scaleTicks, scaleWithout, toggleScale, unplacedOn } from '@kreators/shared/lifePlanCards';
import { Check } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { evenGrid, evenTile } from '../../lib/bento';
import { ChatActions } from '../Chat';
import { Icon } from '../Icon';
import { LevelTags } from '../LifeMap';
import { StickyAction } from '../StickyAction';
import { Toggle } from '../Toggle';
import { OwnWords } from './OwnWords';

/** The relationship chips' columns by the feeling's own row (an `@container`): three on a phone, four from a 32rem row. */
const CHIP_COLS = { base: 3, '@lg': 4 } as const;
/**
 * A relationship's chip on a feeling (the founder's phone pass, 2026-11-29): 44px tall at every width for one thumb, the whole width of its
 * grid cell, its name kept whole (a 4px side room, so "Servitude" fits a third of a 320px phone's row). Picked, the chosen chip's ink.
 */
const relChip = (on: boolean) =>
  `toy flex min-h-[44px] w-full min-w-0 items-center justify-center gap-xs rounded-pill border-2 px-[4px] text-subhead font-medium ${on ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card text-ink'}`;

export interface ScaleWalkValue {
  /** Each feeling's relationships, exactly the shape `parseScale` reads; a pillar set aside keeps no tick. */
  scale: ScaleAnswers;
  /** The optional pillars set aside as not part of life right now (love, teachers, faith). */
  away: RelationshipKey[];
}
/** The card as it stands, for the chat's draft (the verify pass, 2026-11-30): the ticks, the pillars set aside and the band on screen. */
export interface ScaleWalkDraft {
  scale: ScaleAnswers;
  away: RelationshipKey[];
  at: number;
}
export interface ScaleWalkProps {
  /**
   * A kept walk (Change my last answer, or a map started again), else an empty walk, or the card's own draft (`onDraft`) when a word asked in
   * the typing box draws it again: then it opens on the band it was on, every tick kept.
   */
  initial?: { scale?: ScaleAnswers | null; away?: readonly RelationshipKey[] | null; at?: number } | null;
  /** Each change, so the chat keeps a draft for the tab and a word asked in between never loses a tick. */
  onDraft?: (draft: ScaleWalkDraft) => void;
  onSend: (value: ScaleWalkValue, label: string) => void;
}

/** The three bands top down, as every level picker reads the map: At ease first, Stuck last. */
const STEPS: readonly MapBand[] = [...MAP_BANDS].reverse();
const listOf = (xs: readonly string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The map walked once (2026-11-29, the founder: "each relationship does not need to have the 16 level scale placement, it is rather the
 * scale that defines which relationship may need to be worked upon"): three steps inside one card, one a band, each feeling with its line
 * and the relationships to tap where it shows up. Love, teachers and faith can be set aside on the first step. A relationship with no tick
 * is not placed, and every relationship with a feeling under Courage is one to work on, any number of them.
 */
export function ScaleWalk({ initial, onSend, onDraft }: ScaleWalkProps) {
  const [scale, setScale] = useState<ScaleAnswers>(() => cleanScale(initial?.scale));
  const [away, setAway] = useState<RelationshipKey[]>(() => (initial?.away ?? []).filter((k) => isOptionalPillar(k)));
  const [at, setAt] = useState(() => (typeof initial?.at === 'number' && initial.at >= 0 && initial.at < STEPS.length ? initial.at : 0));
  useEffect(() => {
    onDraft?.({ scale, away, at });
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, away, at]);
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ids = useId();
  const band = STEPS[at]!;
  const last = at === STEPS.length - 1;
  const shown = RELATIONSHIPS.filter((r) => !away.includes(r.key));
  const kept = scaleWithout(scale, away);
  const ticksIn = (b: MapBand) => MAP_LEVELS.filter((l) => l.band === b).reduce((n, l) => n + (kept[String(l.value)]?.length ?? 0), 0);
  const unplaced = unplacedOn(kept, away);
  // Next and Back move the keyboard's place to the new band's name, so the next Tab starts at its feelings. The card lands 8px under the
  // chat's own header, measured (a phone on its side has a slim one), never at a fixed 120px, which Chrome adds to the page's own
  // scroll-padding-top in scrollIntoView (the fixer's review, 2026-11-29: it landed 200px down).
  const go = (i: number) => {
    setAt(i);
    const el = top.current;
    if (el) {
      const head = document.querySelector<HTMLElement>('[data-top-bar]')?.getBoundingClientRect().height ?? 0;
      window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - head - 8), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  const setAside = (k: RelationshipKey, on: boolean) => setAway((a) => (on ? [...a.filter((x) => x !== k), k] : a.filter((x) => x !== k)));
  const send = () => {
    const value: ScaleWalkValue = { scale: kept, away: RELATIONSHIPS.map((r) => r.key).filter((k) => away.includes(k)) };
    onSend(value, scaleSaid(value.scale, value.away));
  };
  return (
    <div ref={top}>
      {/* The three bands as steps: where you are, and how many ticks each holds. Each name stays on one line: the tick shows only while a step
          has room for it beside the name (a 20.5rem row of steps, so "Owning it" fits a third of a 360px phone with it), and the step's name for
          a screen reader always says how many are ticked. */}
      <ol className="@container m-0 grid list-none grid-cols-3 gap-xs p-0" aria-label="The three parts of the map">
        {STEPS.map((b, i) => {
          const n = ticksIn(b);
          return (
            <li key={b}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === at ? 'step' : undefined}
                aria-label={`${MAP_BAND_META[b].name}, ${n === 0 ? 'nothing ticked' : `${n} ticked`}`}
                className={`toy toy-flat flex min-h-[44px] w-full items-center justify-center gap-xs rounded-tile border-2 px-[4px] text-subhead font-semibold ${i === at ? 'border-ink bg-card' : 'border-transparent'}`}
              >
                {n > 0 && <Icon icon={Check} size={16} strokeWidth={3} className="hidden shrink-0 @min-[20.5rem]:inline-block" />}
                <span className="whitespace-nowrap">{MAP_BAND_META[b].name}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-sm rounded-tile bg-card p-sm shadow-toy-soft">
        <h2 ref={heading} tabIndex={-1} className="m-0 text-card-title">
          {MAP_BAND_META[band].name}
        </h2>
        <p className="m-0 text-card-note text-ink-soft">{MAP_BAND_META[band].blurb}</p>
        {at === 0 && (
          <div className="mt-sm rounded-tile bg-paper p-sm">
            <p className="m-0 text-subhead">Not part of your life right now? Set it aside. It stays off the map and gets no pyramid.</p>
            <div className="mt-xs">
              {/* "Teachers are", since that name is plural; Love and Faith keep "is" (the walk, 2026-11-29). */}
              {OPTIONAL_PILLARS.map((k) => (
                <Toggle key={k} compact on={away.includes(k)} onChange={(on) => setAside(k, on)} label={`${RELATIONSHIP_BY_KEY[k].name} ${k === 'guru' ? 'are' : 'is'} not part of my life now`} />
              ))}
            </div>
          </div>
        )}
        {/* On the first step the guide's line just above says this; on the next two it has scrolled away, so the card says it again. */}
        {at > 0 && <p className="mt-sm m-0 text-subhead">Tap each relationship where this feeling shows up, on good days and bad ones. Leave it if none fit.</p>}
        <ul className="mt-sm m-0 flex list-none flex-col gap-md p-0">
          {MAP_LEVELS.filter((l) => l.band === band)
            .slice()
            .reverse()
            .map((l) => {
              const ticked = kept[String(l.value)] ?? [];
              const nameId = `${ids}-${l.value}`;
              return (
                <li key={l.value} className="@container">
                  {/* The words at the left and the tags at the right, by the row's own width, as the map card's levels are laid out. */}
                  <div className="@container">
                    <div className="grid grid-cols-1 items-start gap-x-sm @sm:grid-cols-[minmax(0,1fr)_auto]">
                      <span id={nameId} className="col-start-1 row-start-1 block text-row-title">
                        {l.name}
                      </span>
                      <span className="col-start-1 row-start-2 block text-card-note text-ink-soft">“{l.sounds}”</span>
                      <LevelTags value={l.value} on={ticked.length > 0} stack className="col-start-1 row-start-3 mt-xs justify-self-end @sm:col-start-2 @sm:row-span-2 @sm:row-start-1 @sm:mt-0 @xl:self-center" />
                    </div>
                  </div>
                  {/* The chips in even rows (`evenGrid`, the founder, 2026-11-29: no lone pill, a full last line): seven in three columns are 2 + 2 +
                      3, six 3 + 3, five 2 + 3, four 2 + 2, and four columns from a 32rem row (3 + 4). A flex row that fills its lines could still
                      leave one name alone at 360px (3 + 3 + 1), so the rows are set, every chip in a row one width and every row full. */}
                  <div role="group" aria-labelledby={nameId} className={`mt-xs grid gap-xs ${evenGrid(shown.length, CHIP_COLS)}`}>
                    {shown.map((r, i) => {
                      const on = ticked.includes(r.key);
                      return (
                        <button key={r.key} type="button" data-pillar={r.key} aria-pressed={on} onClick={() => setScale((s) => toggleScale(s, l.value, r.key))} className={`${relChip(on)} ${evenTile(i, shown.length, CHIP_COLS)}`}>
                          {on && <Icon icon={Check} size={16} strokeWidth={3} className="hidden shrink-0 @lg:inline-block" />}
                          <span className="min-w-0">{r.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
        </ul>
        {/* The feelings reader: words in, feelings suggested, ticked only on a yes, on whichever step they sit. */}
        <OwnWords
          relationships={shown.map((r) => r.key)}
          onTick={(rel, levels) => setScale((s) => levels.reduce((acc, v) => ((acc[String(v)] ?? []).includes(rel) ? acc : toggleScale(acc, v, rel)), s))}
        />
        {/* Always in the page, so a screen reader hears the line when the last step brings it, not lost with the heading's focus. */}
        <p className={last && unplaced.length > 0 ? 'mt-md m-0 rounded-tile bg-paper p-sm text-subhead' : 'sr-only'} role="status">
          {last && unplaced.length > 0 ? `Nothing ticked yet for ${listOf(unplaced.map((k) => RELATIONSHIP_BY_KEY[k].name))}, so ${unplaced.length === 1 ? 'it stays' : 'they stay'} off the map.` : ''}
        </p>
      </div>
      {/* Back and Next held just above the chat's typing box on a phone while a band runs past the window (StickyAction); That is my map
          waits in its place until one feeling is ticked. */}
      <StickyAction label={last ? 'Send your map' : 'Move through the map'}>
        {last ? (
          <ChatActions full skip="Back" onSkip={() => go(at - 1)} next="That is my map" extra={scaleTicks(kept) ? undefined : 'tick one first'} ready={scaleTicks(kept) > 0} onNext={send} />
        ) : (
          <ChatActions full skip={at > 0 ? 'Back' : undefined} onSkip={() => go(at - 1)} next={`Next: ${MAP_BAND_META[STEPS[at + 1]!].name}`} onNext={() => go(at + 1)} />
        )}
      </StickyAction>
    </div>
  );
}
