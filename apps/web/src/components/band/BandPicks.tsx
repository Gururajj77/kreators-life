import {
  BAND_INTRO,
  BAND_KEYS,
  BAND_LIST_LEAD,
  BAND_SETS,
  bandLineKey,
  CARRY_AGAIN_STEM,
  CARRY_MAX,
  CARRY_STEM,
  carryLines,
  DIRECT_STEM,
  EMPTY_ANSWERS,
  FEELING_ORDER,
  FEELING_STEM,
  feelingKey,
  PAIR_STEM,
  pairsShown,
  pruneAnswersDraft,
  readAnswersDraft,
  SCALE_STEM,
  scaleBands,
  scaleKey,
  scoreAnswers,
  setKey,
  situationBands,
  situationKey,
  situationShown,
  situationStem,
  WORD_ORDER,
  WORD_PICKS,
  WORD_STEM,
  wordKey,
  type AnswersDraft,
  type BankKey,
  type BandWordItem,
  type FeelingKey,
  type MostLeast,
  type PairNumber,
  type PairPick,
  type ScalePick,
  type ScaleValue,
  type SetNumber,
  type SetPick,
  type WordPicks,
} from '@kreators/shared/band';
import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useBandWords } from '../../lib/bandApi';
import { Button } from '../Button';
import { ChatActions } from '../Chat';
import { ErrorLine } from '../ErrorLine';
import { Busy, Skeleton } from '../Skeleton';
import { StickyAction } from '../StickyAction';
import { radioPill } from '../session/radioPill';
import { BandPick, PickHeads, PickRow } from './BandPick';
import { CarryScreen, type CarryLine } from './CarryScreen';
import { DirectScreen } from './DirectScreen';
import { PairsScreen } from './PairsScreen';
import { ScaleScreen } from './ScaleScreen';

/** What the card sends: every answer as band keys and numbers, never a word of the table; the person's own lines as they wrote them. */
export interface BandPicksValue {
  bank: BankKey;
  sets: SetPick[];
  words: WordPicks;
  situation: MostLeast;
  feeling: FeelingKey | null;
  pairs: PairPick[];
  scale: ScalePick[];
  days: RelationshipKey;
  stuck: RelationshipKey;
  carry: string[];
  own: string[];
}
/** The card as it stands, for the chat's draft: every answer, and the screen it is on. */
export interface BandPicksDraft {
  draft: AnswersDraft;
  at: number;
}
export interface BandPicksProps {
  /** The next run's bank (GET /band's `nextBank`); the words' own answer wins if the two ever differ. */
  bank: BankKey;
  /** The first run shows the seven bands before any pick (the founder: "why is the band list not shown?"); a monthly check goes straight in. */
  withList?: boolean;
  /** A monthly check: what the newest confirmed check carried (picked keys, and the person's own lines), asked again first. */
  lastCarry?: readonly string[];
  lastOwn?: readonly string[];
  initial?: BandPicksDraft | null;
  onDraft?: (d: BandPicksDraft) => void;
  onSend: (value: BandPicksValue, label: string) => void;
}

type Step =
  | { kind: 'list' }
  | { kind: 'set'; n: SetNumber }
  | { kind: 'words' }
  | { kind: 'pairs' }
  | { kind: 'situation' }
  | { kind: 'scale' }
  | { kind: 'days' }
  | { kind: 'stuck' }
  | { kind: 'feeling' }
  | { kind: 'carry' };
const SET_STEPS: Step[] = BAND_SETS.map((s) => ({ kind: 'set', n: s.n }));
const ownKey = (t: string) => `own:${t}`;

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

/**
 * The band finder's questions in one card that steps (2026-12-01, round 12 C; the founder's asks of that day: "allow to go next only on
 * button press", "mix and match more types of questions to be more decisive in recommending", "questions that directly answer how or where a
 * person operates", "insecurities", "why is the band list not shown?", then "give option to add own insecurities as well"). In order: the
 * seven bands with one plain line each (a first run only), the seven sets of three (most and least, the approved intro over the first), the
 * word screen (two and two), three pairs between the leading bands (this or that), one real situation (most and least), how much each of the
 * two leading bands' core lines sounds like you (five steps), where you spend most of your days and where you feel most stuck (the seven
 * bands), the feeling only when a top band could be named, and what you carry. Every screen moves on only by its button, off until the screen
 * is answered; a pick only selects, and an arrow key only moves a radio's pick. The lines are the Worker's (GET /band/words), held in memory
 * only. After every pick the draft is pruned (`pruneAnswersDraft`), so going Back never keeps an answer the server would refuse. No count and
 * no duration on screen or for a screen reader.
 */
export function BandPicks({ bank, withList = true, lastCarry = [], lastOwn = [], initial, onDraft, onSend }: BandPicksProps) {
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
  return <PicksSteps items={w.data.items} bank={w.data.bank} familySafety={w.data.familySafety} withList={withList} lastCarry={lastCarry} lastOwn={lastOwn} initial={initial} onDraft={onDraft} onSend={onSend} />;
}

function PicksSteps({
  items,
  bank,
  familySafety,
  withList,
  lastCarry,
  lastOwn,
  initial,
  onDraft,
  onSend,
}: {
  items: Record<string, BandWordItem>;
  bank: BankKey;
  /** Family’s safety line, drawn beside a carried line about limits while one shows (round 12 C). */
  familySafety: string | null;
  withList: boolean;
  lastCarry: readonly string[];
  lastOwn: readonly string[];
  initial?: BandPicksDraft | null;
  onDraft?: (d: BandPicksDraft) => void;
  onSend: (value: BandPicksValue, label: string) => void;
}) {
  const opts = { lastCarry };
  const [draft, setDraft] = useState<AnswersDraft>(() => pruneAnswersDraft({ ...EMPTY_ANSWERS, ...(initial?.draft ?? {}) }, opts));
  const read = readAnswersDraft(draft);
  const needsFeeling = read.base ? scoreAnswers(read.base).needsFeeling : false;
  const steps: Step[] = [
    ...(withList ? [{ kind: 'list' } as Step] : []),
    ...SET_STEPS,
    { kind: 'words' },
    { kind: 'pairs' },
    { kind: 'situation' },
    { kind: 'scale' },
    { kind: 'days' },
    { kind: 'stuck' },
    ...(needsFeeling ? [{ kind: 'feeling' } as Step] : []),
    { kind: 'carry' },
  ];
  const [rawAt, setAt] = useState(() => Math.max(0, Math.min(initial?.at ?? 0, steps.length - 1)));
  // A feeling screen that stopped being needed (an answer changed on the way back) is never left open past the end.
  const at = Math.min(rawAt, steps.length - 1);
  const last = steps.length - 1;
  const step = steps[at]!;
  const text = (key: string) => items[key]?.text ?? '';
  const ids = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const sent = useRef(false);

  useEffect(() => {
    if (!sent.current) onDraft?.({ draft, at });
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, at]);
  // A new screen takes the keyboard's place (only after a move, never on the card's first draw, so the chat's own focus stays put).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    groupRef.current?.focus({ preventScroll: true });
    if (groupRef.current) landUnderHeader(groupRef.current);
  }, [at]);

  const goTo = (i: number) => {
    moved.current = true;
    setAt(Math.max(0, Math.min(i, last)));
  };
  /** Every answer goes through here: pruned and kept. Nothing moves on by itself (the founder's 4a): only the screen's button does. */
  const commit = (next: AnswersDraft) => setDraft(pruneAnswersDraft(next, opts));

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
  const pickSet = (n: SetNumber, band: RelationshipKey, side: 'most' | 'least') => commit({ ...draft, sets: { ...draft.sets, [n]: chooseOne(draft.sets[n] ?? {}, band, side) } });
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
    commit({ ...draft, words: { most, least } });
  };
  const pickSituation = (band: RelationshipKey, side: 'most' | 'least') => commit({ ...draft, situation: chooseOne(draft.situation, band, side) });
  const shownPairs = read.sets && read.words ? pairsShown(read.sets, read.words, bank) : [];
  const pickPair = (n: PairNumber, band: RelationshipKey) => {
    const p = shownPairs.find((x) => x.n === n);
    if (p) commit({ ...draft, pairs: { ...draft.pairs, [n]: { a: p.a, b: p.b, pick: band } } });
  };
  const rate = (band: RelationshipKey, v: ScaleValue) => commit({ ...draft, scale: { ...draft.scale, [band]: v } });
  const pickFeeling = (f: FeelingKey) => commit({ ...draft, feeling: f });

  // What you carry: the lines carried last time come first (asked again, `in.again`), then the six offered now less those.
  const lastLines: CarryLine[] = [...lastCarry.map((k) => ({ key: k, text: text(k) })).filter((l) => l.text), ...lastOwn.map((t) => ({ key: ownKey(t), text: t }))];
  const offered: CarryLine[] = read.base ? carryLines(read.base).filter((k) => !lastCarry.includes(k)).map((k) => ({ key: k, text: text(k) })) : [];
  const againYes = lastLines.filter((l) => draft.again[l.key] === 0);
  const carryTotal = draft.carry.length + draft.own.length + againYes.length;
  const toggleCarry = (k: string) => {
    const on = draft.carry.includes(k);
    if (!on && carryTotal >= CARRY_MAX) return;
    commit({ ...draft, carry: on ? draft.carry.filter((x) => x !== k) : [...draft.carry, k], carryNone: false });
  };
  const carryNone = () => commit({ ...draft, carry: [], own: [], carryNone: !draft.carryNone });
  const answerAgain = (k: string, v: 0 | 1) => {
    if (v === 0 && draft.again[k] !== 0 && carryTotal >= CARRY_MAX) return;
    commit({ ...draft, again: { ...draft.again, [k]: v } });
  };
  const addOwn = (t: string) => {
    if (carryTotal >= CARRY_MAX) return;
    commit({ ...draft, own: [...draft.own, t], carryNone: false });
  };
  const removeOwn = (t: string) => commit({ ...draft, own: draft.own.filter((x) => x !== t) });
  const againDone = lastLines.every((l) => draft.again[l.key] === 0 || draft.again[l.key] === 1);
  const carryDone = againDone && (carryTotal > 0 || draft.carryNone || lastLines.length > 0);

  const stepDone = (s: Step): boolean => {
    if (s.kind === 'list') return true;
    if (s.kind === 'set') return Boolean(draft.sets[s.n]?.most && draft.sets[s.n]?.least);
    if (s.kind === 'words') return Boolean(read.words);
    if (s.kind === 'pairs') return Boolean(read.pairs);
    if (s.kind === 'situation') return Boolean(read.situation);
    if (s.kind === 'scale') return Boolean(read.scale);
    if (s.kind === 'days') return draft.days !== null;
    if (s.kind === 'stuck') return draft.stuck !== null;
    if (s.kind === 'feeling') return draft.feeling !== null;
    return carryDone;
  };
  const complete = Boolean(read.base) && (!needsFeeling || draft.feeling !== null) && carryDone;
  const send = () => {
    const base = read.base;
    if (!complete || !base) return;
    sent.current = true;
    const carry = [...draft.carry, ...lastCarry.filter((k) => draft.again[k] === 0)];
    const own = [...lastOwn.filter((t) => draft.again[ownKey(t)] === 0), ...draft.own];
    onSend({ bank, ...base, feeling: needsFeeling ? draft.feeling : null, carry, own }, 'Those are my picks.');
  };

  // How far along, drawn only: no number on screen or for a screen reader.
  const share = Math.round((at / steps.length) * 100);
  const isLast = at === last;
  const done = stepDone(step);
  const hint = isLast ? 'Then send your answers with the button below.' : 'Then go on with the Next button below.';
  const group = (label: string, children: ReactNode) => (
    <div ref={groupRef} tabIndex={-1} role="group" aria-label={label} aria-describedby={`${ids}-hint`} className="flex flex-col gap-xs outline-none">
      {children}
    </div>
  );

  let body: ReactNode;
  if (step.kind === 'list') {
    // The seven bands before any pick (the founder: "why is the band list not shown?"): plain ink, no colours, nothing saying which pick is whose.
    body = group(
      'The seven bands',
      <>
        <p className="m-0 text-title3">{BAND_LIST_LEAD}</p>
        <ol className="m-0 flex list-none flex-col gap-xs p-0">
          {[...BAND_KEYS].reverse().map((k) => (
            <li key={k} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <span className="block text-headline">{RELATIONSHIP_BY_KEY[k].name}</span>
              <span className="block text-subhead text-ink-soft">{text(bandLineKey(k))}</span>
            </li>
          ))}
        </ol>
      </>,
    );
  } else if (step.kind === 'set') {
    const set = BAND_SETS.find((s) => s.n === step.n)!;
    const half = draft.sets[step.n] ?? {};
    body = group(
      'Pick the line most like you and the one least like you',
      <>
        {step.n === BAND_SETS[0]!.n && <p className="m-0 text-callout">{BAND_INTRO}</p>}
        <PickHeads />
        {set.bands.map((b) => {
          const line = text(setKey(bank, step.n, b));
          return (
            <PickRow key={b} least={<BandPick on={half.least === b} label={`Least like you: ${line}`} onClick={() => pickSet(step.n, b, 'least')} />} most={<BandPick on={half.most === b} label={`Most like you: ${line}`} onClick={() => pickSet(step.n, b, 'most')} />}>
              {line}
            </PickRow>
          );
        })}
      </>,
    );
  } else if (step.kind === 'words') {
    body = group(
      'Pick two words most like you and two least like you',
      <>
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
      </>,
    );
  } else if (step.kind === 'pairs') {
    body = group(
      'Pick one line in each pair',
      <PairsScreen
        stem={text(PAIR_STEM)}
        pairs={shownPairs.map((p) => ({ n: p.n, a: p.a, b: p.b, aText: text(p.aKey), bText: text(p.bKey) }))}
        picks={Object.fromEntries(Object.entries(draft.pairs).map(([n, v]) => [n, v?.pick])) as Partial<Record<PairNumber, RelationshipKey>>}
        onPick={pickPair}
      />,
    );
  } else if (step.kind === 'situation') {
    const four = read.sets ? situationShown(situationBands(read.sets)) : [];
    body = group(
      'Pick the response most like you and the one least like you',
      <>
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
      </>,
    );
  } else if (step.kind === 'scale') {
    const bands = read.sets && read.words && read.situation && read.pairs ? scaleBands({ sets: read.sets, words: read.words, situation: read.situation, pairs: read.pairs }) : [];
    body = group('Say how much each line sounds like you', <ScaleScreen stem={text(SCALE_STEM)} lines={bands.map((b) => ({ band: b, text: text(scaleKey(bank, b)) }))} values={draft.scale} onRate={rate} />);
  } else if (step.kind === 'days' || step.kind === 'stuck') {
    const which = step.kind;
    body = group(
      text(DIRECT_STEM[which]),
      <DirectScreen stem={text(DIRECT_STEM[which])} value={draft[which]} lineOf={(k) => text(bandLineKey(k))} onPick={(k) => commit({ ...draft, [which]: k })} />,
    );
  } else if (step.kind === 'feeling') {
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
  } else {
    body = group(
      text(CARRY_STEM),
      <CarryScreen
        stem={text(CARRY_STEM)}
        againStem={text(CARRY_AGAIN_STEM)}
        lines={offered}
        last={lastLines}
        picked={draft.carry}
        own={draft.own}
        none={draft.carryNone}
        again={draft.again}
        onToggle={toggleCarry}
        onNone={carryNone}
        onAgain={answerAgain}
        onAddOwn={addOwn}
        onRemoveOwn={removeOwn}
        safety={[...offered, ...lastLines].some((l) => items[l.key]?.safety === 'family') ? familySafety : null}
      />,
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
      {at > 0 && (
        <div className="mt-xs flex flex-wrap items-center gap-x-md">
          <button type="button" onClick={() => goTo(at - 1)} className="tap-pad inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
            Back
          </button>
        </div>
      )}
      <StickyAction label={isLast ? 'Send your answers' : 'Next'}>
        <ChatActions full next={isLast ? 'Show me my band' : 'Next'} ready={isLast ? complete : done} onNext={isLast ? send : () => goTo(at + 1)} />
      </StickyAction>
    </div>
  );
}
