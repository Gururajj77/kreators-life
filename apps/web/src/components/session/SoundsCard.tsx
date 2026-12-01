import { isOptionalPillar, RELATIONSHIP_BY_KEY, RELATIONSHIPS, type Placement, type RelationshipKey } from '@kreators/shared';
import { linesToAsk, SOUND_LINE_BY_KEY, SOUND_MARKS, type SessionWords, type SoundMark, type Sounds, type WeighingKey } from '@kreators/shared/sessionSounds';
import { useEffect, useId, useRef, useState } from 'react';
import { ChatActions } from '../Chat';
import { StickyAction } from '../StickyAction';
import { radioSegment } from './radioPill';

export interface SoundsValue {
  /** What weighs (as picked on the first step), the marks and the lines skipped, only for lines that were asked. */
  sounds: Sounds;
  /** Love, teachers or faith set aside as not part of life now. */
  away: RelationshipKey[];
}
export interface SoundsCardProps {
  /** The Worker's words (GET /session/words): each line by its key. */
  words: SessionWords;
  /** The first step's picks: a relationship a pick points to gets its second line. */
  weighing: readonly WeighingKey[];
  /**
   * A kept answer (Not quite, Change my last answer), the pillars set aside before, or the card's own draft (`onDraft`) when it is drawn again
   * mid-lines (a word asked in the typing box, a screen left and come back to): then it opens on the line it was on (by its key), every mark
   * kept, unless a line asked before it now is still open (the first step's picks changed), which comes first.
   */
  initial?: { marks?: Sounds['marks']; skipped?: readonly string[]; away?: readonly RelationshipKey[]; steps?: readonly SoundsStep[]; key?: string | null } | null;
  /** Each change, so the chat keeps a draft for the tab and the card never loses a mark when it is drawn again (the round-11 review). */
  onDraft?: (draft: SoundsDraft) => void;
  /** A monthly check or a session run again: the last check's lines, its placements and what it set aside (`linesToAsk`). */
  last?: Sounds | null;
  previous?: readonly Placement[];
  previousAway?: readonly RelationshipKey[];
  /** Show "Last time: Often" under a line that was marked on the last check (the monthly check). */
  showLast?: boolean;
  onSend: (value: SoundsValue, label: string) => void;
  /** The person's own line for the chat (`soundsSaid`, by relationship, never a count). */
  said: (sounds: Sounds, away: RelationshipKey[]) => string;
}

/** One thing the person did, so Back undoes it: a line marked or skipped, a pillar set aside, or one set aside before brought back. */
export type SoundsStep = { kind: 'line'; key: string } | { kind: 'away'; rel: RelationshipKey } | { kind: 'return'; rel: RelationshipKey };
type Step = SoundsStep;
/**
 * The card as it stands, for the chat's draft. The line on screen is kept by its key, never its place (the verify pass, 2026-11-30): a change
 * of the first step's picks changes the order, and a place would then open past a line now asked.
 */
export interface SoundsDraft {
  marks: Sounds['marks'];
  skipped: string[];
  away: RelationshipKey[];
  steps: SoundsStep[];
  key: string | null;
}
const relIndex = (k: RelationshipKey) => RELATIONSHIPS.findIndex((r) => r.key === k);
const markName = (m: SoundMark) => SOUND_MARKS.find((x) => x.key === m)?.name ?? '';
/** "Love is not part of my life now", "Teachers are not part of my life now". */
const awayWords = (k: RelationshipKey) => `${RELATIONSHIP_BY_KEY[k].name} ${k === 'guru' ? 'are' : 'is'} not part of my life now`;
/** "Faith is part of my life again": a pillar set aside before, brought back into this check. */
const backWords = (k: RelationshipKey) => `${RELATIONSHIP_BY_KEY[k].name} ${k === 'guru' ? 'are' : 'is'} part of my life again`;

/**
 * Does this sound like you? (2026-11-30, the short strategy session; the founder: "I ask questions and then prompt them to see where they are
 * stuck"): one everyday line at a time inside one card, each marked Often, Sometimes or Not really in a real radio group, or skipped. Which
 * lines are asked is `linesToAsk`, the one rule (bottom up, a third line only when the first two disagree), called again after every mark.
 * The card never shows or says how many lines there are or which one this is (the lead's call, the founder may change it): a thin bar shows
 * how far along it is, and a screen reader hears each new line as focus moves to it.
 *
 * A tap, a click or Space on a mark only picks it, and an arrow key only moves the pick inside the group; Next ("That’s all" on the last
 * line) keeps it and moves on (2026-12-01, round 12 C; the founder: "allow to go next only on button press right now selecting things does
 * that which is not good ux"). Before, a tap moved on by itself (WCAG 3.2.2 held for the keyboard only).
 */
export function SoundsCard({ words, weighing, initial, last = null, previous, previousAway, showLast = false, onSend, onDraft, said }: SoundsCardProps) {
  const [marks, setMarks] = useState<Sounds['marks']>(() => ({ ...(initial?.marks ?? {}) }));
  const [skipped, setSkipped] = useState<string[]>(() => [...(initial?.skipped ?? [])]);
  const [away, setAway] = useState<RelationshipKey[]>(() => (initial?.away ?? []).filter((k) => isOptionalPillar(k)));
  // Drawn again from a draft, the card opens on the line it was on, by its key, unless a line before it in the order as it is now is neither
  // marked nor skipped (the first step's picks changed since, the verify pass): that one comes first, so no line asked is ever passed by.
  // With no draft it opens on the first open line; a kept answer said again (Not quite) opens on the first line, every mark shown.
  const [pos, setPos] = useState(() => {
    const start = linesToAsk({ weighing, away: (initial?.away ?? []).filter((k) => isOptionalPillar(k)), last, previous, previousAway, marks: initial?.marks ?? {} });
    const open = start.findIndex((k) => !initial?.marks?.[k] && !(initial?.skipped ?? []).includes(k));
    const at = initial?.key ? start.indexOf(initial.key) : -1;
    if (at >= 0) return open >= 0 ? Math.min(at, open) : at;
    return Math.max(0, open);
  });
  const [steps, setSteps] = useState<Step[]>(() => [...(initial?.steps ?? [])]);
  // Once the card has sent, nothing more is kept as a draft (the chat clears it with the send).
  const sent = useRef(false);
  useEffect(() => {
    if (!sent.current) onDraft?.({ marks, skipped, away, steps, key: linesToAsk({ weighing, away, last, previous, previousAway, marks })[pos] ?? null });
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, skipped, away, steps, pos]);
  // The pick shown on the current line before it is kept: a tap or an arrow key moves it, and Next keeps it.
  const [pending, setPending] = useState<SoundMark | null>(null);
  const [none, setNone] = useState(false);
  const lineRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const ids = useId();
  const input = { weighing, away, last, previous, previousAway };
  const order = linesToAsk({ ...input, marks });
  const key = order[pos] ?? null;
  const line = key ? SOUND_LINE_BY_KEY[key] : null;
  const rel = line?.relationship ?? null;

  // A new line takes the keyboard's place (only after a move, never on the card's first draw, so the chat's own focus stays put), and shows
  // the mark kept for it, if any.
  useEffect(() => {
    setPending(key ? (marks[key] ?? null) : null);
    if (!moved.current) return;
    moved.current = false;
    lineRef.current?.focus({ preventScroll: true });
    lineRef.current?.scrollIntoView({ block: 'nearest' });
    // Only the line's key decides what shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  /** Every line answered: the card sends what was asked, never a mark left on a line no longer asked. */
  const finish = (nextMarks: Sounds['marks'], nextSkipped: string[], nextAway: RelationshipKey[]) => {
    const asked = linesToAsk({ ...input, away: nextAway, marks: nextMarks });
    const kept: Sounds['marks'] = {};
    for (const k of asked) if (nextMarks[k]) kept[k] = nextMarks[k];
    const skip = asked.filter((k) => nextSkipped.includes(k) && !kept[k]);
    if (Object.keys(kept).length === 0) {
      // Every line skipped: nothing to place. Back to the last line, with a word on why.
      setNone(true);
      setPos(Math.max(0, asked.length - 1));
      moved.current = true;
      return;
    }
    const sounds: Sounds = { weighing: [...weighing], marks: kept, ...(skip.length ? { skipped: skip } : {}) };
    sent.current = true;
    onSend({ sounds, away: nextAway }, said(sounds, nextAway));
  };

  /** Move past the current line once it is marked or skipped. */
  const after = (k: string, nextMarks: Sounds['marks'], nextSkipped: string[]) => {
    setNone(false);
    setSteps((s) => [...s, { kind: 'line', key: k }]);
    const nextOrder = linesToAsk({ ...input, marks: nextMarks });
    const at = nextOrder.indexOf(k) + 1;
    if (at >= nextOrder.length) return finish(nextMarks, nextSkipped, away);
    moved.current = true;
    setPos(at);
  };
  const keep = (m: SoundMark) => {
    if (!key) return;
    const nextMarks = { ...marks, [key]: m };
    const nextSkipped = skipped.filter((x) => x !== key);
    setMarks(nextMarks);
    setSkipped(nextSkipped);
    after(key, nextMarks, nextSkipped);
  };
  const skip = () => {
    if (!key) return;
    const nextMarks = { ...marks };
    delete nextMarks[key];
    const nextSkipped = skipped.includes(key) ? skipped : [...skipped, key];
    setMarks(nextMarks);
    setSkipped(nextSkipped);
    after(key, nextMarks, nextSkipped);
  };
  const setAside = (k: RelationshipKey) => {
    const nextAway = [...away, k];
    setAway(nextAway);
    setNone(false);
    setSteps((s) => [...s, { kind: 'away', rel: k }]);
    const nextOrder = linesToAsk({ ...input, away: nextAway, marks });
    const at = nextOrder.findIndex((x) => relIndex(SOUND_LINE_BY_KEY[x]!.relationship) > relIndex(k));
    if (at < 0) return finish(marks, skipped, nextAway);
    moved.current = true;
    setPos(at);
  };
  /**
   * A pillar set aside before (the last check, or the map) brought back into this check (the round-11 review): its lines join the order,
   * the line on screen stays, and the keyboard goes to it, since the link it pressed is gone.
   */
  const bringBack = (k: RelationshipKey) => {
    const nextAway = away.filter((x) => x !== k);
    setAway(nextAway);
    setNone(false);
    setSteps((s) => [...s, { kind: 'return', rel: k }]);
    if (key) setPos(Math.max(0, linesToAsk({ ...input, away: nextAway, marks }).indexOf(key)));
    lineRef.current?.focus({ preventScroll: true });
  };
  const back = () => {
    const last = steps[steps.length - 1];
    if (!last) return;
    setSteps((s) => s.slice(0, -1));
    setNone(false);
    moved.current = true;
    if (last.kind === 'away') {
      const nextAway = away.filter((x) => x !== last.rel);
      setAway(nextAway);
      setPos(Math.max(0, linesToAsk({ ...input, away: nextAway, marks }).indexOf(`${last.rel}.1`)));
      return;
    }
    if (last.kind === 'return') {
      moved.current = false;
      const nextAway = [...away, last.rel];
      setAway(nextAway);
      if (key) setPos(Math.max(0, linesToAsk({ ...input, away: nextAway, marks }).indexOf(key)));
      lineRef.current?.focus({ preventScroll: true });
      return;
    }
    setPos(Math.max(0, order.indexOf(last.key)));
  };

  if (!key || !line || !rel) return null;
  const r = RELATIONSHIP_BY_KEY[rel];
  const text = words.lines[key] ?? '';
  const lastMark = showLast ? last?.marks[key] : undefined;
  const firstOfRel = line.n === 1;
  // The pillars set aside before this card (not by a step in it), offered back while no line is answered yet.
  const cameAway = steps.some((s) => s.kind === 'line') ? [] : away.filter((k) => !steps.some((s) => s.kind === 'away' && s.rel === k));
  // How far along, drawn only: no number on screen or for a screen reader.
  const done = Math.min(order.length, pos);
  const share = order.length ? Math.round((done / order.length) * 100) : 0;
  // The last line asked, once this pick is kept: its button says so ("That’s all"), since a mark can add a line after it.
  const orderAfter = linesToAsk({ ...input, marks: pending ? { ...marks, [key]: pending } : marks });
  const lastLine = orderAfter.indexOf(key) === orderAfter.length - 1;
  return (
    <div className="@container rounded-tile bg-card p-sm shadow-toy-soft" data-pillar={rel}>
      <div aria-hidden="true" className="h-[4px] w-full overflow-hidden rounded-pill bg-line">
        <div className="h-full rounded-pill bg-ink transition-[width] duration-300" style={{ width: `${share}%` }} />
      </div>
      <div ref={lineRef} tabIndex={-1} className="mt-sm outline-none">
        <p className="m-0 flex items-center gap-xs text-eyebrow uppercase text-ink-soft">
          <span aria-hidden="true" className="size-[10px] shrink-0 rounded-pill" style={{ background: `var(--color-r${r.floor})` }} />
          About {r.name}
        </p>
        <p id={`${ids}-line`} className="mt-xs m-0 text-title3">
          “{text}”
        </p>
        {lastMark && <p className="mt-xs m-0 text-caption text-ink-soft">Last time: {markName(lastMark)}</p>}
      </div>
      <div role="radiogroup" aria-labelledby={`${ids}-line`} className="mt-sm grid grid-cols-1 gap-xs @min-[30rem]:grid-cols-3">
        {SOUND_MARKS.map((m) => (
          <label key={m.key} className={radioSegment(pending === m.key)}>
            <input type="radio" name={`${ids}-${key}`} value={m.key} checked={pending === m.key} onChange={() => setPending(m.key)} className="sr-only" />
            <span className="whitespace-nowrap">{m.name}</span>
          </label>
        ))}
      </div>
      {none && (
        <p role="status" className="mt-xs m-0 text-subhead">
          Mark at least one line, so I can place your map.
        </p>
      )}
      <StickyAction label="Your line">
        <ChatActions full next={lastLine ? 'That’s all' : 'Next'} ready={pending !== null} onNext={() => pending && keep(pending)} />
      </StickyAction>
      <div className="mt-xs flex flex-wrap items-center justify-between gap-x-md">
        {steps.length > 0 ? (
          <button type="button" onClick={back} className="tap-pad inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
            Back
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={skip} className="inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
          Skip this one
        </button>
      </div>
      {firstOfRel && isOptionalPillar(rel) && (
        <button type="button" onClick={() => setAside(rel)} className="inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
          {awayWords(rel)}
        </button>
      )}
      {/* A pillar set aside before is never asked; until the first line is answered it can come back into this check (the round-11 review). */}
      {cameAway.length > 0 && (
        <div className="flex flex-wrap gap-x-md">
          {cameAway.map((k) => (
            <button key={k} type="button" onClick={() => bringBack(k)} className="inline-flex min-h-[44px] items-center text-caption font-medium text-ink-soft underline underline-offset-4">
              {backWords(k)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
