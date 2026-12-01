import {
  BAND_SETS,
  FEELING_ORDER,
  FEELING_STEM,
  feelingKey,
  pruneBandDraft,
  scoreBand,
  setKey,
  situationBands,
  situationKey,
  situationShown,
  situationStem,
  WORD_ORDER,
  WORD_PICKS,
  WORD_STEM,
  wordKey,
  type BandDraft,
  type BankKey,
  type BandWordItem,
  type FeelingKey,
  type MostLeast,
  type SetNumber,
  type SetPick,
  type WordPicks,
} from '@kreators/shared/band';
import type { RelationshipKey } from '@kreators/shared';
import { useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useBandWords } from '../../lib/bandApi';
import { Button } from '../Button';
import { ChatActions } from '../Chat';
import { ErrorLine } from '../ErrorLine';
import { Busy, Skeleton } from '../Skeleton';
import { StickyAction } from '../StickyAction';
import { radioPill } from '../session/radioPill';
import { BandPick, PickHeads, PickRow } from './BandPick';

/** What the card sends: the picks as band keys, never a word, and the bank its lines came from. */
export interface BandPicksValue {
  bank: BankKey;
  sets: SetPick[];
  words: WordPicks;
  situation: MostLeast;
  feeling: FeelingKey | null;
}
/** The card as it stands, for the chat's draft: every pick, and the screen it is on. */
export interface BandPicksDraft {
  draft: BandDraft;
  at: number;
}
export interface BandPicksProps {
  /** The next run's bank (GET /band's `nextBank`); the words' own answer wins if the two ever differ. */
  bank: BankKey;
  initial?: BandPicksDraft | null;
  onDraft?: (d: BandPicksDraft) => void;
  onSend: (value: BandPicksValue, label: string) => void;
}

const EMPTY_DRAFT: BandDraft = { sets: {}, words: { most: [], least: [] }, situation: {}, feeling: null };
type Step = { kind: 'set'; n: SetNumber } | { kind: 'words' } | { kind: 'situation' } | { kind: 'feeling' };
const SET_STEPS: Step[] = BAND_SETS.map((s) => ({ kind: 'set', n: s.n }));
/** The beat between a screen's last pick and the next screen, so the pick is seen before it moves on. */
const BEAT_MS = 400;

/**
 * A new screen lands 8px under the chat's sticky header, as each new turn does (2026-12-01, browser-b: `scrollIntoView` stopped at the page's
 * 80px scroll padding, and a phone's two-line header is taller, so the word screen's question sat 46px under it). The page moves only when the
 * screen's top is under the header or its foot is behind the typing box.
 */
function landUnderHeader(el: HTMLElement) {
  const bar = document.querySelector('header[data-top-bar]')?.getBoundingClientRect().bottom ?? 0;
  const floor = document.querySelector('[data-composer]')?.getBoundingClientRect().top ?? window.innerHeight;
  const r = el.getBoundingClientRect();
  const want = bar + 8;
  if (r.top < want || r.bottom > floor) window.scrollBy({ top: r.top - want, behavior: 'auto' });
}

/** The picks so far, read the way the server reads them. */
function readDraft(d: BandDraft) {
  const sets: SetPick[] = [];
  for (const s of BAND_SETS) {
    const p = d.sets[s.n];
    if (p?.most && p.least) sets.push({ n: s.n, most: p.most, least: p.least });
  }
  const allSets = sets.length === BAND_SETS.length;
  const wordsDone = d.words.most.length === WORD_PICKS && d.words.least.length === WORD_PICKS;
  const situationDone = Boolean(d.situation.most && d.situation.least);
  const words: WordPicks | null = wordsDone ? { most: [d.words.most[0]!, d.words.most[1]!], least: [d.words.least[0]!, d.words.least[1]!] } : null;
  const situation: MostLeast | null = situationDone ? { most: d.situation.most!, least: d.situation.least! } : null;
  // The screen runs the score only to know whether to ask the feeling; the server scores the picks itself.
  const needsFeeling = allSets && words && situation ? scoreBand({ sets, words, situation }).needsFeeling : false;
  return { sets, allSets, words, situation, needsFeeling };
}

/**
 * The band finder's picks in one card that steps (2026-12-01, round 12; plan-final section 3b, in Discover's style): the seven sets of three
 * lines, most and least like you; one word screen, two and two; one real situation whose four responses come from the bands leading after the
 * sets; and, only when Teachers or Faith leads clearly, one feeling. The lines are the Worker's (GET /band/words), held in memory only. After
 * every pick the draft is pruned (`pruneBandDraft`), so going Back and changing a set never leaves a situation pick the server would refuse.
 * A screen moves on a short beat after its last pick (never on an arrow key: the circles are toggles and the feeling's radios only pick); the
 * last screen sends with its button. No count and no duration on screen or for a screen reader.
 */
export function BandPicks({ bank, initial, onDraft, onSend }: BandPicksProps) {
  const w = useBandWords('picks', null, bank);
  if (w.isPending) {
    return (
      <Busy label="Loading your lines" className="flex flex-col gap-xs">
        <Skeleton className="h-[4px] w-full" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[64px] w-full rounded-tile" />
        ))}
      </Busy>
    );
  }
  if (w.isError || !w.data) {
    return (
      <div>
        <ErrorLine e="The lines did not load. Check your connection, then try again." />
        <Button variant="outline" size="sm" className="mt-xs" onClick={() => void w.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <PicksSteps items={w.data.items} bank={w.data.bank} initial={initial} onDraft={onDraft} onSend={onSend} />;
}

function PicksSteps({ items, bank, initial, onDraft, onSend }: { items: Record<string, BandWordItem>; bank: BankKey; initial?: BandPicksDraft | null; onDraft?: (d: BandPicksDraft) => void; onSend: (value: BandPicksValue, label: string) => void }) {
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<BandDraft>(() => pruneBandDraft(initial?.draft ?? EMPTY_DRAFT));
  const read = readDraft(draft);
  const steps: Step[] = [...SET_STEPS, { kind: 'words' }, { kind: 'situation' }, ...(read.needsFeeling ? [{ kind: 'feeling' } as Step] : [])];
  const [rawAt, setAt] = useState(() => Math.max(0, Math.min(initial?.at ?? 0, steps.length - 1)));
  // A feeling screen that stopped being needed (a pick changed on the way back) is never left open past the end.
  const at = Math.min(rawAt, steps.length - 1);
  const last = steps.length - 1;
  const step = steps[at]!;
  const text = (key: string) => items[key]?.text ?? '';
  const ids = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const timer = useRef<number | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    if (!sent.current) onDraft?.({ draft, at });
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, at]);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  // A new screen takes the keyboard's place (only after a move, never on the card's first draw, so the chat's own focus stays put).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    groupRef.current?.focus({ preventScroll: true });
    if (groupRef.current) landUnderHeader(groupRef.current);
  }, [at]);

  const cancelBeat = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const goTo = (i: number) => {
    cancelBeat();
    moved.current = true;
    setAt(Math.max(0, Math.min(i, last)));
  };
  /** Every pick goes through here: pruned, kept, and when it completes a screen that is not the last, the next one opens on a beat. */
  const commit = (next: BandDraft, done: (d: BandDraft) => boolean) => {
    const pruned = pruneBandDraft(next);
    setDraft(pruned);
    cancelBeat();
    if (!done(pruned)) return;
    const nextRead = readDraft(pruned);
    const nextLast = SET_STEPS.length + 1 + (nextRead.needsFeeling ? 1 : 0);
    if (at >= nextLast) return;
    timer.current = window.setTimeout(
      () => {
        timer.current = null;
        moved.current = true;
        setAt(at + 1);
      },
      reduce ? 0 : BEAT_MS,
    );
  };

  /** A most or least pick on a set or the situation: a second tap takes it back, and a pick on the other column's row swaps the two. */
  const chooseOne = (half: Partial<MostLeast>, band: RelationshipKey, side: 'most' | 'least'): Partial<MostLeast> => {
    const other = side === 'most' ? 'least' : 'most';
    const next: Partial<MostLeast> = { ...half };
    if (half[side] === band) {
      delete next[side];
      return next;
    }
    next[side] = band;
    if (next[other] === band) {
      if (half[side]) next[other] = half[side];
      else delete next[other];
    }
    return next;
  };
  const pickSet = (n: SetNumber, band: RelationshipKey, side: 'most' | 'least') => {
    const half = chooseOne(draft.sets[n] ?? {}, band, side);
    commit({ ...draft, sets: { ...draft.sets, [n]: half } }, (d) => Boolean(d.sets[n]?.most && d.sets[n]?.least));
  };
  const pickWord = (band: RelationshipKey, side: 'most' | 'least') => {
    let most = draft.words.most;
    let least = draft.words.least;
    const mine = side === 'most' ? most : least;
    if (mine.includes(band)) {
      if (side === 'most') most = most.filter((x) => x !== band);
      else least = least.filter((x) => x !== band);
    } else if (mine.length < WORD_PICKS) {
      if (side === 'most') {
        most = [...most, band];
        least = least.filter((x) => x !== band);
      } else {
        least = [...least, band];
        most = most.filter((x) => x !== band);
      }
    }
    commit({ ...draft, words: { most, least } }, (d) => d.words.most.length === WORD_PICKS && d.words.least.length === WORD_PICKS);
  };
  const pickSituation = (band: RelationshipKey, side: 'most' | 'least') => {
    commit({ ...draft, situation: chooseOne(draft.situation, band, side) }, (d) => Boolean(d.situation.most && d.situation.least));
  };
  const pickFeeling = (f: FeelingKey) => {
    cancelBeat();
    setDraft((d) => pruneBandDraft({ ...d, feeling: f }));
  };

  const stepDone = (s: Step): boolean => {
    if (s.kind === 'set') return Boolean(draft.sets[s.n]?.most && draft.sets[s.n]?.least);
    if (s.kind === 'words') return Boolean(read.words);
    if (s.kind === 'situation') return Boolean(read.situation);
    return draft.feeling !== null;
  };
  const complete = read.allSets && Boolean(read.words) && Boolean(read.situation) && (!read.needsFeeling || draft.feeling !== null);
  const send = () => {
    if (!complete || !read.words || !read.situation) return;
    sent.current = true;
    cancelBeat();
    onSend({ bank, sets: read.sets, words: read.words, situation: read.situation, feeling: read.needsFeeling ? draft.feeling : null }, 'Those are my picks.');
  };

  // How far along, drawn only: no number on screen or for a screen reader.
  const share = Math.round((at / steps.length) * 100);
  const isLast = at === last;
  const hint = isLast ? 'Then send your picks with the button below.' : step.kind === 'words' ? 'The next screen opens once you pick two of each.' : 'The next screen opens once you pick both.';

  let body: ReactNode;
  if (step.kind === 'set') {
    const set = BAND_SETS.find((s) => s.n === step.n)!;
    const half = draft.sets[step.n] ?? {};
    body = (
      <div ref={groupRef} tabIndex={-1} role="group" aria-label="Pick the line most like you and the one least like you" aria-describedby={`${ids}-hint`} className="flex flex-col gap-xs outline-none">
        <PickHeads />
        {set.bands.map((b) => {
          const line = text(setKey(bank, step.n, b));
          return (
            <PickRow key={b} least={<BandPick on={half.least === b} label={`Least like you: ${line}`} onClick={() => pickSet(step.n, b, 'least')} />} most={<BandPick on={half.most === b} label={`Most like you: ${line}`} onClick={() => pickSet(step.n, b, 'most')} />}>
              {line}
            </PickRow>
          );
        })}
      </div>
    );
  } else if (step.kind === 'words') {
    body = (
      <div ref={groupRef} tabIndex={-1} role="group" aria-label="Pick two words most like you and two least like you" aria-describedby={`${ids}-hint`} className="flex flex-col gap-xs outline-none">
        <p className="m-0 text-title3">{text(WORD_STEM)}</p>
        <PickHeads />
        {WORD_ORDER.map((b) => {
          const word = text(wordKey(b));
          return (
            <PickRow key={b} least={<BandPick on={draft.words.least.includes(b)} label={`Least like you: ${word}`} onClick={() => pickWord(b, 'least')} />} most={<BandPick on={draft.words.most.includes(b)} label={`Most like you: ${word}`} onClick={() => pickWord(b, 'most')} />}>
              <span className="text-headline">{word}</span>
            </PickRow>
          );
        })}
        <p role="status" className="m-0 text-center text-caption text-ink-soft">
          {`${draft.words.least.length} of ${WORD_PICKS} least, ${draft.words.most.length} of ${WORD_PICKS} most. Tap a pick again to take it back.`}
        </p>
      </div>
    );
  } else if (step.kind === 'situation') {
    const four = read.allSets ? situationShown(situationBands(read.sets)) : [];
    body = (
      <div ref={groupRef} tabIndex={-1} role="group" aria-label="Pick the response most like you and the one least like you" aria-describedby={`${ids}-hint`} className="flex flex-col gap-xs outline-none">
        <p className="m-0 rounded-tile bg-card p-sm text-callout shadow-toy-soft">{text(situationStem(bank))}</p>
        <PickHeads />
        {four.map((b) => {
          const line = text(situationKey(bank, b));
          return (
            <PickRow key={b} least={<BandPick on={draft.situation.least === b} label={`Least like you: ${line}`} onClick={() => pickSituation(b, 'least')} />} most={<BandPick on={draft.situation.most === b} label={`Most like you: ${line}`} onClick={() => pickSituation(b, 'most')} />}>
              {line}
            </PickRow>
          );
        })}
      </div>
    );
  } else {
    body = (
      <div ref={groupRef} tabIndex={-1} className="outline-none">
        <p id={`${ids}-feeling`} className="m-0 text-title3">
          {text(FEELING_STEM)}
        </p>
        <div role="radiogroup" aria-labelledby={`${ids}-feeling`} aria-describedby={`${ids}-hint`} className="fill-row-all mt-sm flex flex-wrap gap-xs">
          {FEELING_ORDER.map((f) => (
            <label key={f} className={radioPill(draft.feeling === f)}>
              <input type="radio" name={`${ids}-feel`} value={f} checked={draft.feeling === f} onChange={() => pickFeeling(f)} className="sr-only" />
              <span className="whitespace-nowrap px-xs">{text(feelingKey(f))}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-tile bg-paper p-sm">
      <div aria-hidden="true" className="mb-sm h-[4px] w-full overflow-hidden rounded-pill bg-line">
        <div className="h-full rounded-pill bg-ink transition-[width] duration-300" style={{ width: `${share}%` }} />
      </div>
      {body}
      <p id={`${ids}-hint`} className="sr-only">
        {hint}
      </p>
      {/* Drawn only while it holds Back or Next, so the first screen's empty row adds no room under the lines (2026-12-01, browser-b). */}
      {(at > 0 || (!isLast && stepDone(step))) && (
        <div className="mt-xs flex flex-wrap items-center justify-between gap-x-md">
          {at > 0 ? (
            <button type="button" onClick={() => goTo(at - 1)} className="tap-pad inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
              Back
            </button>
          ) : (
            <span />
          )}
          {!isLast && stepDone(step) && (
            <button type="button" onClick={() => goTo(at + 1)} className="tap-pad inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
              Next
            </button>
          )}
        </div>
      )}
      {isLast && (
        <StickyAction label="Send your picks">
          <ChatActions full next="Show me my band" ready={complete} onNext={send} />
        </StickyAction>
      )}
    </div>
  );
}
