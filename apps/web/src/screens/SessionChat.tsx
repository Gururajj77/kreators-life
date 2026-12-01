import {
  CONTRACT_MIN_DAYS_DEFAULT,
  DEFAULT_REAL_DAY,
  LIFE_AREA_ORDER,
  LIFE_AREAS,
  RELATIONSHIP_BY_KEY,
  RELATIONSHIPS,
  characterHello,
  idealDayMoves,
  LIVE_CALL_CENTS,
  money,
  PAYMENTS_LIVE,
  PLAN_CURRENCY,
  type IdealDay,
  type LifeAreaKey,
  type Node as PillarNode,
  type NodeKind,
  type Placement,
  type Practices,
  type RealDay,
  type RelationshipKey,
  type Host,
  type IconName,
  type SessionResponse,
} from '@kreators/shared';
import {
  examplesConfirm,
  examplesNeeded,
  movingOn,
  moveUpNotes,
  parseAreaInputs,
  parseExamples,
  parseScale,
  placementsFromScale,
  rankSaysWhy,
  type AreaInputs,
  type ExampleAnswers,
  type ExampleLevelKey,
  type LifePlanView,
  type MovementEvent,
  type ScaleAnswers,
} from '@kreators/shared/lifePlan';
import type { ExampleDraft } from '@kreators/shared/lifePlanCards';
import { moveTag, moveWords, rankMovesLine } from '@kreators/shared/lifePlanMap';
import { defaultFoundationAnswer, firstToBuild, oneAreaTapped, readBackWords, soundsSaid, USUAL_DAY, WEIGHING_MAX, type ReadBack, type SessionWords, type Sounds, type WeighingKey } from '@kreators/shared/sessionSounds';
import { useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { AccountForm } from '../components/AccountFormFull';
import { Pyramid } from '../components/Pyramid';
import { payForCall } from '../components/LiveCall';
import { StatusTag } from '../components/StatusTag';
import { ChatLinks, ChatScreen, ChoiceChips, ChoiceGroups, ChoicePick, typingTime } from '../components/Chat';
import { AreaCard, type AreaDraft } from '../components/session/AreaCard';
import { AreaOrderCard } from '../components/session/AreaOrderCard';
import { DaysForm, type DaysDraft, type DaysValue } from '../components/session/DaysForm';
import { ExampleCheck } from '../components/session/ExampleCheck';
import { ReadBackCard } from '../components/session/ReadBack';
import { ScaleWalk, type ScaleWalkDraft, type ScaleWalkValue } from '../components/session/ScaleWalk';
import { SignCard, type Deal, type SignDraft, type SignValue } from '../components/session/SignCard';
import { SoundsCard, type SoundsDraft, type SoundsValue } from '../components/session/SoundsCard';
import { api, ApiError, errorText } from '../lib/api';
import { dealApi } from '../lib/dealApi';
import { lifePlanApi, useSessionWords, type CheckAnswer } from '../lib/lifePlanApi';
import { clockOf, longDate, todayLocal } from '../lib/date';
import { useAuthed, useForgetLifePlan, useMe, useRefreshAll } from '../lib/queries';
import { useSession } from '../lib/store';
import { explainTyped } from '../lib/explain';
import { forgetKept, useKept, useKeptRef } from '../lib/kept';

// ---------------------------------------------------------------------------
// The short strategy session (2026-11-30, the founder: "the strategy session is too much work right now and too confusing, lets make it simpler
// by asking the right questions ... I ask questions and then prompt them to see where they are stuck based on their response i suggest which
// relationships need work"; he approved the six steps: "lets gooo"). Bumling hosts every step: what weighs on you, a few lines that may sound
// like you, what I hear (the read-back on the pyramid), what matters most (one tap), your days, and your plan, signed in one tap with the
// first pyramid built straight away. The rules are @kreators/shared/sessionSounds; the words of the choices and the lines are the Worker's
// (GET /session/words), never in a chunk. The full map walk stays as the deep path (Walk the whole map instead, or ?walk=1).
// ---------------------------------------------------------------------------

/** The parts the header names and the progress bar shows, never as "part 3 of 6". */
type PartKey = 'account' | 'weighing' | 'sounds' | 'map' | 'readback' | 'area' | 'days' | 'plan' | 'done' | 'moved';
const PART_NAME: Record<PartKey, string> = {
  account: 'Your account',
  weighing: 'What weighs on you',
  sounds: 'Sounds like you',
  map: 'Your map',
  readback: 'What I hear',
  area: 'What matters most',
  days: 'Your days',
  plan: 'Your plan',
  done: 'Your first pyramid',
  moved: 'What moved',
};
const PARTS: readonly PartKey[] = ['account', 'weighing', 'sounds', 'readback', 'area', 'days', 'plan', 'done'];
/** The deep path: the whole map walked in place of the first two steps. */
const WALK_PARTS: readonly PartKey[] = ['account', 'map', 'readback', 'area', 'days', 'plan', 'done'];
/** The monthly check (2026-11-30, the life plan's step 5): what weighs, the lines, one tap, then what moved and the focus. */
const CHECK_PARTS: readonly PartKey[] = ['weighing', 'sounds', 'area', 'moved', 'done'];
const CHECK_WALK_PARTS: readonly PartKey[] = ['map', 'area', 'moved', 'done'];

// ---------------------------------------------------------------------------
// Messages, asks and the stage.
// ---------------------------------------------------------------------------

interface Msg {
  id: number;
  from: 'bot' | 'you';
  host?: Host;
  text?: string;
  node?: ReactNode;
}
/** A chip with a blurb is drawn as a card; without one it is a full-width button. */
type Chip = { label: string; value: string; icon?: IconName; blurb?: string };
/** What a card sends: its typed value, with your line for the chat. */
type Send = (value: unknown, label: string) => void;
/** A small link under the card that is an answer of its own (Walk the whole map instead, Change the order). */
type Link = { label: string; value: string };
type Ask =
  | { kind: 'chips'; chips: Chip[]; more?: string; links?: Link[] }
  // A pick among values, moved on only by its Next button (2026-12-01, round 12 C; the founder: "allow to go next only on button press").
  | { kind: 'pick'; chips: Chip[]; initial?: string | null; more?: string; links?: Link[] }
  | { kind: 'multi'; chips: Chip[]; min: number; max?: number; done: string; skip?: string; more?: string }
  | { kind: 'form'; render: (send: Send) => ReactNode; more?: string; links?: Link[] }
  | { kind: 'wait'; text: string };

/** One relationship placed high whose three examples the whole map asks about. */
type ExampleAsk = { relationship: RelationshipKey; key: ExampleLevelKey };
type Stage =
  | { part: 'account' }
  | { part: 'hello' }
  | { part: 'weighing' }
  | { part: 'sounds' }
  | { part: 'scale' }
  | { part: 'examples'; checks: ExampleAsk[] }
  | { part: 'readback' }
  | { part: 'area' }
  // The order of the five, right after it is saved, with Change the order under it (2026-12-01: the door sits where the order is).
  | { part: 'order' }
  // Change the order carries its card's number, so a failed save of its own (`saveAreas`) asks that same card again with its draft (the
  // verify pass, 2026-11-30); in the monthly check it saves with the check, whose failure goes back to the lines.
  | { part: 'areaEdit'; card: number }
  | { part: 'days' }
  | { part: 'sign' }
  | { part: 'focusEdit' }
  // Change my deal: the deal alone, never a new signing (2026-12-01, round 12 C).
  | { part: 'deal' }
  | { part: 'done' }
  // The monthly check's own steps: what moved, and the focus after it.
  | { part: 'moved' }
  | { part: 'refocus' };
const PART_OF: Record<Stage['part'], PartKey> = {
  account: 'account',
  hello: 'weighing',
  weighing: 'weighing',
  sounds: 'sounds',
  scale: 'map',
  examples: 'map',
  readback: 'readback',
  area: 'area',
  order: 'area',
  areaEdit: 'area',
  days: 'days',
  sign: 'plan',
  focusEdit: 'plan',
  deal: 'plan',
  done: 'done',
  moved: 'moved',
  refocus: 'done',
};

interface Data {
  /** The deep path: the whole map walked instead of the lines. */
  walk: boolean;
  /** What weighs most, up to three picks. */
  weighing: WeighingKey[];
  /** The lines as last sent (Not quite and Change my last answer start from them). */
  sounds: Sounds | null;
  /** The deep path's walk and examples. */
  scale: ScaleAnswers;
  examples: ExampleAnswers;
  /** Love, teachers or faith set aside as not part of life right now. */
  away: RelationshipKey[];
  areas: AreaInputs | null;
  realDay: RealDay;
  idealDay: IdealDay | null;
  focus: RelationshipKey[];
  /** The practices as kept (a session run again keeps them); the session itself never asks. */
  practices: Practices;
  contract: Deal;
  /** The plan and the read-back from the server's last answer (one source: the screen never works them out). */
  plan: LifePlanView | null;
  readBack: ReadBack | null;
  /** The server's suggested focus from its last answer. */
  suggested: RelationshipKey[];
  /** The newest check before this one (Start again, the monthly check): its lines, placements and set-aside list, for which lines are asked. */
  last: Sounds | null;
  previous: Placement[];
  previousAway: RelationshipKey[];
  /** A routine exists: signing again starts it, and its streak, again. */
  again: boolean;
  /** The monthly check: the focus as read when it began (sent back as `from`), and the next pillar the person chose to add. */
  checkFocus?: RelationshipKey[];
  nextUp?: RelationshipKey | null;
}
const NO_PRACTICES: Practices = { mantra: 'none', breathing: 'box', affirmation: '', reading: '' };
const EMPTY: Data = {
  walk: false,
  weighing: [],
  sounds: null,
  scale: {},
  examples: {},
  away: [],
  areas: null,
  // Someone new starts from the starting Sleep block's times (USUAL_DAY) and the usual work hours.
  realDay: { ...DEFAULT_REAL_DAY, wake: USUAL_DAY.wake, sleep: USUAL_DAY.sleep },
  idealDay: null,
  focus: [],
  practices: NO_PRACTICES,
  contract: { minDays: CONTRACT_MIN_DAYS_DEFAULT, checkinTime: '21:00', penalty: 'streak', signedName: '' },
  plan: null,
  readBack: null,
  suggested: [],
  last: null,
  previous: [],
  previousAway: [],
  again: false,
};
interface Chat {
  log: Msg[];
  stage: Stage;
  data: Data;
  ask: Ask | null;
}
/**
 * Whether a kept chat is one this version of the session can carry on. A chat kept in the tab from before the short session (its part gone,
 * or its answers in the old shape) starts again cleanly from what the server holds, never read half.
 */
const KNOWN_PARTS = new Set<string>(Object.keys(PART_OF));
function fitsNow(c: Chat | null | undefined): c is Chat {
  if (!c || !Array.isArray(c.log) || !c.stage || !KNOWN_PARTS.has(c.stage.part)) return false;
  const d = c.data as Partial<Data> | undefined;
  return Boolean(d && typeof d === 'object' && typeof d.walk === 'boolean' && 'sounds' in d && 'readBack' in d && Array.isArray(d.weighing) && Array.isArray(d.away) && Array.isArray(d.previous));
}
const FRESH_CHAT: Chat = { log: [], stage: { part: 'hello' }, data: EMPTY, ask: null };

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const listOf = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const lower = (x: string) => (x ? x[0]!.toLowerCase() + x.slice(1) : x);
const hello = characterHello;
/** The pyramid's words from the nodes the build answered: the first of each layer for that relationship. */
function wordsFrom(nodes: readonly PillarNode[], k: RelationshipKey): Partial<Record<NodeKind, string>> {
  const out: Partial<Record<NodeKind, string>> = {};
  for (const n of nodes) if (n.relationship === k && !out[n.kind]) out[n.kind] = n.title;
  return out;
}
/** A check's answer from the older call (lib/api.ts types it without the read-back the server sends). */
const asCheck = (r: unknown) => r as CheckAnswer;
/** What the person said about the five areas, as the server keeps it (the plan's newest inputs), else as this chat last sent it. */
const ownAreas = (d: Data): AreaInputs | null => d.plan?.inputs.areas ?? d.areas ?? null;

/**
 * What moved since the last check, for the monthly check: each move as the life map lists it, its tag first (a move up is Up and good, a move
 * down says Down plainly), the words beside it (`moveWords`).
 */
function MovedCard({ events }: { events: MovementEvent[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-xs p-0" aria-label="What moved since your last check">
      {events.map((e, i) => {
        const tag = moveTag(e);
        return (
          <li key={`${e.kind}-${e.relationship ?? e.area ?? ''}-${i}`} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
            <StatusTag tone={tag.tone}>{tag.word}</StatusTag>
            <span className="min-w-0 flex-1 text-subhead">{moveWords(e)}</span>
          </li>
        );
      })}
    </ul>
  );
}
/** Two sets of example marks as one: the ones asked now win over the ones carried from the last check. */
function mergeExamples(carried: ExampleAnswers, asked: ExampleAnswers): ExampleAnswers {
  const out: ExampleAnswers = {};
  for (const r of RELATIONSHIPS) {
    const both = { ...carried[r.key], ...asked[r.key] };
    if (Object.keys(both).length) out[r.key] = both;
  }
  return out;
}
/** The relationships a walk placed high, whose three examples are asked. */
const highOf = (scale: ScaleAnswers, away: readonly RelationshipKey[]): ExampleAsk[] =>
  examplesNeeded(placementsFromScale(scale).filter((p) => !away.includes(p.relationship)))
    .filter((c) => c.why === 'high')
    .map((c) => ({ relationship: c.relationship, key: c.key }));

// ---------------------------------------------------------------------------
// The screen.
// ---------------------------------------------------------------------------

export function SessionChat() {
  const nav = useNavigate();
  const me = useMe();
  // Every save here makes a new plan (a check, the contract, the pillars), so the kept one is forgotten, past its rest (lib/queries.ts).
  const refresh = useRefreshAll({ plan: true });
  const forgetPlan = useForgetLifePlan();
  const reduce = useReducedMotion();
  // The session reads its plan too (GET /session?plan=1): where it stopped, the last check's lines and map, the read-back.
  const saved = useAuthed(['session', todayLocal(), 'plan'], () => api.sessionPlan(todayLocal()));
  const qc = useQueryClient();
  /**
   * A check saved or changed here answers the session and its plan as they stand now: that answer becomes the one the session resumes from
   * (the round-11 review), with no round trip, so Start over or ?fresh never reads the answer from before the save, greets as new and keeps
   * the lines again as a second check, whose move-up notes would be false.
   */
  const keepAnswer = (r: CheckAnswer) => qc.setQueryData(['session', todayLocal(), 'plan'], r);
  // The words of the choices and the lines (GET /session/words), the Worker's only, kept for the tab.
  const words = useSessionWords();
  const wordsRef = useRef<SessionWords | null>(null);
  wordsRef.current = words.data ?? null;
  // The session is the pillars' own setup: Close goes back to Pillars, to the life map once there is one.
  const closeTo = !me.data?.user.onboardedAt ? '/onboarding' : saved.data?.assessment ? '/tower#life-map' : '/tower';
  const setToken = useSession((st) => st.setToken);
  const [params, setParams] = useSearchParams();
  // The monthly check (2026-11-30, the life plan's step 5) is a mode of this chat, from its note, Home's brief or the life map.
  const monthly = params.get('check') === 'monthly';

  // The conversation is kept for the tab, per person, so leaving for another screen and coming back picks up on the same line. Start over
  // clears it; what was already saved stays on the server. The monthly check keeps its own.
  const scope = `session${monthly ? '-check' : ''}:${me.data?.user.id ?? 'none'}`;
  const [round, setRound] = useState(0);
  const [kept, setChat] = useKept<Chat>(scope, 'chat', () => FRESH_CHAT);
  // A chat kept in this tab from before the short session is drawn as a fresh one until it starts again (the effect below).
  const chat = fitsNow(kept) ? kept : FRESH_CHAT;
  const [history, setHistory] = useKept<Chat[]>(scope, 'history', []);
  const [typing, setTyping] = useKept<Host | null>(scope, 'typing', null);
  const [notice, setNotice] = useKept<string | null>(scope, 'notice', null);
  const [multi, setMulti] = useKept<string[]>(scope, 'multi', []);
  const ids = useKeptRef(scope, 'ids', 0);
  const timers = useKeptRef<number[]>(scope, 'timers', []);
  const started = useKeptRef(scope, 'started', false);
  const chatRef = useKeptRef<Chat>(scope, 'chatRef', chat);
  chatRef.current = chat;
  // The check this session saved: kept apart from the steps, so Change my last answer never sends the lines as a second check.
  const checkId = useKeptRef<string | null>(scope, 'checkId', null);
  // The lines as last sent, kept apart from the steps too, so Change my last answer brings the card back with every mark kept.
  const sentSounds = useKeptRef<SoundsValue | null>(scope, 'sentSounds', null);
  // The lines card as it stands before it is sent (the round-11 review): a word asked in the typing box, or a screen left and come back to,
  // draws the card again, and it opens on the same line with every mark kept. Cleared when the card sends.
  const soundsDraft = useKeptRef<SoundsDraft | null>(scope, 'soundsDraft', null);
  const keepSoundsDraft = (d: SoundsDraft) => {
    soundsDraft.current = d;
  };
  // The days card, the sign card (Your plan, Change my focus), Change the order, the walk and the examples as they stand (the verify pass,
  // 2026-11-30): a word asked in the typing box draws a card again, and it keeps every time, tick, move, rating, the deal and a typed name.
  // Each card asked has its own number, so a card asked anew starts from its own answers, and one Change my last answer brings back shows
  // what was sent. Change the order whose own save failed (outside the monthly check) is asked again under its own number (its stage carries it), so
  // it comes back as sent, and Change my last answer then brings back that same card as it stands.
  const cardSeq = useKeptRef(scope, 'cardSeq', 0);
  const cardDrafts = useKeptRef<Record<number, unknown>>(scope, 'cardDrafts', {});
  const nextCard = () => (cardSeq.current += 1);
  const draftOf = <T,>(n: number): T | null => (cardDrafts.current[n] as T | undefined) ?? null;
  const keepDraft = (n: number) => (v: unknown) => {
    cardDrafts.current = { ...cardDrafts.current, [n]: v };
  };
  // Walk the whole map (?walk=1 from the life map), read once as the session starts. Not kept: a start over must not drop it.
  const wantWalk = useRef(false);
  // A line to open the next start with (a change made somewhere else), never kept across a reload.
  const greetNote = useRef<string | null>(null);
  const host: Host = 'bumling';

  const clearTimers = () => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  };

  /** The guide says a few lines, one after another at a typing pace, then the next ask opens. */
  const say = useCallback(
    (h: Host, lines: (string | { node: ReactNode })[], next: { stage?: Stage; ask: Ask | null; data?: Partial<Data> }) => {
      clearTimers();
      setChat((c) => ({ ...c, ask: null, ...(next.stage ? { stage: next.stage } : {}), ...(next.data ? { data: { ...c.data, ...next.data } } : {}) }));
      setTyping(h);
      let at = reduce ? 0 : 450;
      lines.forEach((line, i) => {
        at += reduce ? 0 : typingTime(line);
        timers.current.push(
          window.setTimeout(() => {
            const id = (ids.current += 1);
            setChat((c) => ({ ...c, log: [...c.log, typeof line === 'string' ? { id, from: 'bot', host: h, text: line } : { id, from: 'bot', host: h, node: line.node }] }));
            if (i === lines.length - 1) {
              setTyping(null);
              setChat((c) => ({ ...c, ask: next.ask }));
            }
          }, at),
        );
      });
      if (lines.length === 0) {
        setTyping(null);
        setChat((c) => ({ ...c, ask: next.ask }));
      }
    },
    // The scope is part of it: lines written before the account loaded would land in the wrong chat. So is `round` (2026-12-01): Start over
    // forgets the kept refs, and a `say` kept on the old `ids` and `timers` repeated turn keys and left its timers where Start over cannot stop them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, scope, round],
  );
  const wait = (text: string) => say(host, [], { ask: { kind: 'wait', text } });

  /** Every answer, tapped or sent from a card, is written into the chat as your line. */
  const you = (label: string) => {
    const id = (ids.current += 1);
    setChat((c) => ({ ...c, log: [...c.log, { id, from: 'you', text: label }], ask: null }));
    setMulti([]);
  };

  const builtKeys = (): RelationshipKey[] => (me.data?.relationships ?? []).filter((r) => r.pillars > 0).map((r) => r.key);
  const isBuilt = (k: RelationshipKey) => builtKeys().includes(k);
  /** The relationships on this map and not set aside, bottom up. */
  const placedOf = (d: Data): RelationshipKey[] => {
    const placements = d.plan?.inputs.placements ?? saved.data?.latestCheck?.placements ?? saved.data?.assessment?.placements ?? [];
    const away = d.plan?.inputs.away ?? d.away;
    return RELATIONSHIPS.map((r) => r.key).filter((k) => placements.some((p) => p.relationship === k) && !away.includes(k));
  };

  /** A change the server refused because another tab or a newer check moved it first: said in words, then the chat starts from what is kept. */
  const changedElsewhere = (e: unknown) => {
    if (!(e instanceof ApiError) || e.status !== 409 || (e.message !== 'changed' && e.data.error !== 'changed')) return false;
    greetNote.current = 'Changed somewhere else. Reloaded.';
    void saved.refetch().then(() => startOver());
    return true;
  };

  // ---- the steps

  /** No words yet (a failed read): one line and a way to try again. */
  const noWords = (lead: string[] = []) =>
    say(host, [...lead, 'The questions did not load. Check your connection, then tap Try again.'], { stage: { part: 'hello' }, ask: { kind: 'chips', chips: [{ label: 'Try again', value: 'words' }] } });

  /** Step 1: what weighs on you most, up to three. */
  const goWeighing = (data: Data, lead: (string | { node: ReactNode })[] = [], intro = true) => {
    const w = wordsRef.current;
    if (!w) return noWords();
    say(host, [...lead, ...(intro ? ['Let’s find where you’re stuck, and what to do about it. A few quick taps, and there are no wrong answers.'] : []), 'What’s weighing on you most right now? Pick up to three.'], {
      stage: { part: 'weighing' },
      data,
      ask: {
        kind: 'multi',
        chips: w.weighing.map((c) => ({ label: c.label, value: c.key })),
        min: 1,
        max: WEIGHING_MAX,
        done: 'That’s it',
        skip: 'Nothing big right now',
        more: 'Each choice points to one or two of your seven relationships. Next I check them with a few lines, so pick what feels heaviest, not everything.',
      },
    });
    setMulti(data.weighing);
  };

  /** Step 2: a few lines, one at a time, each marked Often, Sometimes or Not really. */
  const goSounds = (data: Data, lead: string[] = []) => {
    const w = wordsRef.current;
    if (!w) return noWords();
    say(host, [...lead, data.weighing.length ? 'Thanks. Now a few things people often say. Tap how often each one sounds like you.' : 'No problem. Here are a few things people often say. Tap how often each one sounds like you.'], {
      stage: { part: 'sounds' },
      data: { ...data, walk: false },
      ask: {
        kind: 'form',
        render: (send) => (
          <SoundsCard
            words={w}
            weighing={data.weighing}
            // The card's own draft first (a word asked in the typing box draws it again), then the lines as last sent, then what the server holds.
            initial={soundsDraft.current ?? (sentSounds.current ? { marks: sentSounds.current.sounds.marks, skipped: sentSounds.current.sounds.skipped, away: sentSounds.current.away } : { marks: data.sounds?.marks, skipped: data.sounds?.skipped, away: data.away })}
            onDraft={keepSoundsDraft}
            last={data.last}
            previous={data.previous}
            previousAway={data.previousAway}
            showLast={monthly}
            said={soundsSaid}
            onSend={send}
          />
        ),
        more: `Often means most weeks. Sometimes means now and then. Not really means rarely or never. Skip any line you would rather not answer. You can change any of it at your next check.${data.away.length ? ` ${listOf(data.away.map(nameOf))} ${data.away.length === 1 && data.away[0] !== 'guru' ? 'is' : 'are'} set aside from before. To bring ${data.away.length === 1 && data.away[0] !== 'guru' ? 'it' : 'them'} back, tap the link on the first line, or use Part of your life? on your life map.` : ''}`,
        links: [{ label: 'Walk the whole map instead', value: '__walk' }],
      },
    });
  };

  /** The deep path: the whole map walked once, as before (2026-11-29), its examples after it when a relationship is placed high. */
  const goWalk = (data: Data, lead: string[] = []) => {
    const n = nextCard();
    say(host, [...lead, 'Here is the whole map: one walk down the feelings, from At ease at the top to Stuck at the bottom.', 'For each feeling, tap the relationships where it shows up for you, on good days and on bad ones. A feeling can show up in many, or in none.'], {
      stage: { part: 'scale' },
      data: { ...data, walk: true },
      ask: {
        kind: 'form',
        render: (send) => <ScaleWalk initial={draftOf<ScaleWalkDraft>(n) ?? { scale: data.scale, away: data.away }} onDraft={keepDraft(n)} onSend={send} />,
        more: 'The feelings come in three groups. Stuck, below Courage: fear, blame or shame are in charge. Owning it: you show up and keep your word. At ease: things flow and you give without keeping score. A relationship that drops below Courage needs work. If love, teachers or faith are not part of your life right now, set them aside on the card.',
      },
    });
  };

  const goExamples = (data: Data, checks: ExampleAsk[]) => {
    const names = [...new Set(checks.map((c) => c.relationship))].map(nameOf);
    const n = nextCard();
    say(host, [`You placed ${listOf(names)} at Inner light or higher. That is great.`, 'To keep the map honest, here are three everyday examples for each. Mark how often each one happens for you. A pattern that keeps coming back counts, not only last week.'], {
      stage: { part: 'examples', checks },
      data,
      ask: {
        kind: 'form',
        render: (send) => <ExampleCheck checks={checks} initial={data.examples} draft={draftOf<ExampleDraft>(n)} onDraft={keepDraft(n)} onSend={send} />,
        more: 'Two of the three happening, often or sometimes, keeps the placement. With fewer, I hold that relationship at Acceptance for now.',
      },
    });
  };

  /** The lines, or the walk, saved as this session's check: once by POST, and changed in place after that (PUT /session/check). */
  const saveMap = (data: Data) => {
    wait('Bumling is listening');
    const id = checkId.current;
    const call = data.walk
      ? id
        ? lifePlanApi.changeCheck({ id, scale: data.scale, examples: data.examples, away: data.away, date: todayLocal() })
        : api.submitAssessment({ kind: 'onboard', scale: data.scale, away: data.away, examples: data.examples, realDay: data.realDay }).then(asCheck)
      : id
        ? lifePlanApi.changeCheck({ id, sounds: data.sounds!, away: data.away, date: todayLocal() })
        : // The last day rides along (as the walk's POST sends it), so a check kept before Your days never holds a day nobody typed.
          lifePlanApi.saveSounds({ kind: 'onboard', sounds: data.sounds!, away: data.away, realDay: data.realDay });
    call
      .then((r) => {
        void forgetPlan();
        keepAnswer(r);
        checkId.current = r.plan?.inputs.checkId ?? id;
        const next: Data = { ...data, plan: r.plan ?? null, readBack: r.readBack ?? null, suggested: r.suggestedFocus ?? [] };
        goReadBack(next);
      })
      .catch((e) => {
        if (changedElsewhere(e)) return;
        setNotice(errorText(e, 'That did not save.'));
        return data.walk ? goWalk(data) : goSounds(data);
      });
  };

  /** Step 3: what I hear, drawn from the server's answer. */
  const goReadBack = (data: Data) => {
    const rb = data.readBack;
    const w = wordsRef.current;
    if (!rb || !w) return goArea(data);
    const said = readBackWords(rb);
    say(host, [said.lead, { node: <ReadBackCard rb={rb} words={w} /> }, said.why, 'Does that sound right?'], {
      stage: { part: 'readback' },
      data,
      ask: {
        kind: 'chips',
        chips: [
          { label: 'Yes, that’s me', value: 'yes' },
          { label: 'Not quite', value: 'no' },
        ],
        more: data.walk
          ? 'I place each relationship from the feelings you ticked. One that drops below Courage under stress needs work: that is the line where fear, guilt or shame takes over.'
          : 'I place each relationship from the lines you marked. Often or Sometimes drops it below Courage under stress, the line where fear, guilt or shame takes over. For more detail, walk the whole map from your life map, under Pillars.',
      },
    });
  };

  /** Step 4: the one area that matters most, one tap (in the monthly check, last time's pick is marked). */
  const goArea = (data: Data, lead: string[] = []) => {
    const lastPick = monthly ? (data.plan?.inputs.areas?.order[0] ?? data.areas?.order[0] ?? null) : null;
    say(host, [...lead, 'Which part of life matters most to you right now?'], {
      stage: { part: 'area' },
      data,
      ask: {
        kind: 'pick',
        chips: LIFE_AREA_ORDER.map((a) => ({ label: LIFE_AREAS[a].name, value: a, icon: LIFE_AREAS[a].icon, blurb: a === lastPick ? `Your pick last time. ${LIFE_AREAS[a].blurb}` : LIFE_AREAS[a].blurb })),
        more: 'The five hold each other up, from physical to spiritual. Tap Change the order to put all five in your own order: once you move one, it stays as you set it. Until then I suggest the rest from what you told me and what you log.',
        // In the session too, not only the monthly check (2026-12-01, the founder: "i cant change the order in the strategy session").
        links: [{ label: 'Change the order', value: '__order' }],
      },
    });
  };

  /**
   * Change the order: all five, and how hard each is, in the full card. It starts from the person's own order when they gave all five
   * (2026-12-01: the order sticks), else from the order suggested with the card untouched (`suggested`), so sending it with no move keeps the
   * order already given (the one tap) and never saves the suggestion as theirs. `again` is the number of a card whose save failed: asked again
   * under that number, it comes back with its draft (the moves, the ratings and the suggestions it used), as a failed days save and a failed
   * signing bring theirs back. Any other ask is a new card that starts from its own answers.
   */
  const goAreaEdit = (data: Data, again?: number) => {
    const own = ownAreas(data);
    const full = (own?.order.length ?? 0) === LIFE_AREA_ORDER.length;
    const suggestion = data.plan ? [...data.plan.areas].sort((a, b) => a.rank - b.rank).map((r) => r.area) : [];
    // A suggestion only when the ranks say something about the person (`rankSaysWhy`): in a full tie the "suggestion" is the usual order
    // alone, which is never offered as a priority (the round-12 review), so the card starts in the usual order, untouched, with Next.
    const suggested = !full && suggestion.length === LIFE_AREA_ORDER.length && (data.plan?.areas.some(rankSaysWhy) ?? false);
    const initial: AreaInputs = { order: full ? [...own!.order] : suggested ? suggestion : [], struggle: { ...(own?.struggle ?? {}) } };
    const n = again ?? nextCard();
    say(host, ['Move the areas into your own order, and say how hard each one is right now, if you like.'], {
      stage: { part: 'areaEdit', card: n },
      data,
      ask: {
        kind: 'form',
        render: (send) => (
          <AreaCard initial={initial} suggested={suggested} intake={me.data?.user.intake ?? null} identities={me.data?.user.identities ?? []} draft={draftOf<AreaDraft>(n)} onDraft={keepDraft(n)} onSend={send} />
        ),
        more: 'Once you move one, your order is the order of your plan, and it stays as you set it. Until then I suggest one from how hard each area is, what you log and your map.',
      },
    });
  };

  /**
   * What matters most saved on this session's check, then the order suggested for all five and the days. A failed save goes `back` (Change
   * the order asks its own card again) or, with none, to the one-tap areas.
   */
  const saveAreas = (data: Data, areas: AreaInputs, lead: (area: string) => string, back?: () => void) => {
    const id = checkId.current;
    if (!id) return goDays({ ...data, areas });
    wait('Bumling is ordering your areas');
    lifePlanApi
      .changeCheck({ id, areas, date: todayLocal() })
      .then((r) => {
        void forgetPlan();
        keepAnswer(r);
        const next: Data = { ...data, areas, plan: r.plan ?? data.plan, readBack: r.readBack ?? data.readBack, suggested: r.suggestedFocus ?? data.suggested };
        const first = areas.order[0];
        // The order as the server keeps it now, then Change the order right under it (2026-12-01: the door sits where the order is).
        if (r.plan) return goOrder(next, [lead(first ? LIFE_AREAS[first].name : ''), { node: <AreaOrderCard areas={r.plan.areas} /> }]);
        goDays(next, [lead(first ? LIFE_AREAS[first].name : '')]);
      })
      .catch((e) => {
        if (changedElsewhere(e)) return;
        setNotice(errorText(e, 'That did not save.'));
        if (back) back();
        else goArea(data);
      });
  };

  /**
   * The order of the five as just saved, with one tap on and "Change the order" under it (2026-12-01, the founder: "i cant change the order in
   * the strategy session"). Before, the order sat in raised cards that did nothing, and its only door was a small link under the days card.
   */
  const goOrder = (data: Data, lines: (string | { node: ReactNode })[]) => {
    say(host, lines, {
      stage: { part: 'order' },
      data,
      ask: {
        kind: 'chips',
        chips: [{ label: 'Looks right', value: 'ok' }],
        more: 'Tap Change the order to put all five in your own order and say how hard each one is. Once you move one, your order stays as you set it.',
        links: [{ label: 'Change the order', value: '__order' }],
      },
    });
  };

  /**
   * Step 5: the last day and the day you would like. `door` puts Change the order under the card when the order was not just shown with its
   * own (Carry on, a failed save), so the chat offers one door at a time.
   */
  const goDays = (data: Data, lead: (string | { node: ReactNode })[] = [], door = true) => {
    const n = nextCard();
    say(host, [...lead, 'Last one: your days. On your last day, when did you wake up and turn the lights out? And when would you like to?'], {
      stage: { part: 'days' },
      data,
      ask: {
        kind: 'form',
        render: (send) => <DaysForm lean initial={draftOf<DaysDraft>(n) ?? { last: data.realDay, ideal: data.idealDay }} onDraft={keepDraft(n)} onSend={send} />,
        more: `Each week you keep your routine, wake-up and lights out move thirty minutes toward the times you’d like, until you get there. Work hours are optional; until you set them, your routine uses ${clockOf(DEFAULT_REAL_DAY.workStart)} to ${clockOf(DEFAULT_REAL_DAY.workEnd)}.`,
        ...(door && data.plan ? { links: [{ label: 'Change the order', value: '__order' }] } : {}),
      },
    });
  };

  const saveDays = (data: Data, days: DaysValue) => {
    const id = checkId.current;
    const next: Data = { ...data, realDay: days.last, idealDay: days.ideal };
    if (!id) return goSign(next);
    wait('Bumling is working out your plan');
    lifePlanApi
      .changeCheck({ id, realDay: days.last, idealDay: days.ideal, date: todayLocal() })
      .then((r) => {
        void forgetPlan();
        keepAnswer(r);
        goSign({ ...next, plan: r.plan ?? data.plan, readBack: r.readBack ?? data.readBack, suggested: r.suggestedFocus ?? data.suggested });
      })
      .catch((e) => {
        if (changedElsewhere(e)) return;
        setNotice(errorText(e, 'That did not save.'));
        goDays(next);
      });
  };

  /** Step 6: the focus and the deal, signed in one tap. */
  const goSign = (data: Data, lead: string[] = []) => {
    const choices = placedOf(data);
    const initial = (data.suggested.length ? data.suggested : data.focus).filter((k) => choices.includes(k));
    const n = nextCard();
    say(host, [...lead, 'Here’s your plan. Sign it, and your first pyramid is built straight away.'], {
      stage: { part: 'sign' },
      data,
      ask: {
        kind: 'form',
        render: (send) => (
          <SignCard choices={choices} initial={initial} built={builtKeys()} name={me.data?.user.displayName ?? ''} deal={data.contract} again={data.again} draft={draftOf<SignDraft>(n)} onDraft={keepDraft(n)} onSend={send} />
        ),
        more: 'Your focus is the relationships you work on first. Their pyramids hold your tasks, and Daily and Plan my week put them first. The deal is how many days a week you keep your morning routine. The app checks each week once your Sunday is over, and a short week costs only what you picked.',
      },
    });
  };

  /** A relationship's pyramid from its template, with no questions (the lead's call): its default foundation, then the ordinary build. */
  const buildFrom = async (k: RelationshipKey): Promise<Partial<Record<NodeKind, string>>> => {
    const answered = me.data?.relationships.find((r) => r.key === k)?.answered ?? false;
    if (!answered) await api.onboard({ answers: [defaultFoundationAnswer(k)] });
    const b = await api.build([k], todayLocal());
    return wordsFrom(b.nodes, k);
  };

  const signAndBuild = (data: Data) => {
    wait('Signing and building your first pyramid');
    api
      .submitPlan({ focus: data.focus, practices: data.practices, contract: data.contract, date: todayLocal() })
      .then(async (res) => {
        // A signed plan is a record: Change my last answer never reaches back across it, since signing again makes a new contract.
        setHistory([]);
        const first = firstToBuild(data.focus, builtKeys());
        let built: Partial<Record<NodeKind, string>> | null = null;
        let failed = false;
        if (first) {
          try {
            built = await buildFrom(first);
          } catch {
            failed = true;
          }
        }
        await refresh();
        sayDone(data, { first, built, failed, next: res.contract?.nextMonthly ?? data.plan?.nextCheck ?? null });
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not sign.'));
        // The card comes back with the ticks just sent, never the suggestion again (the verify pass, 2026-11-30).
        goSign({ ...data, suggested: data.focus });
      });
  };

  const doneChips = (call: boolean): Chip[] => [{ label: 'Open my pillars', value: 'go' }, { label: 'Add my practices', value: 'practices' }, ...(call ? [{ label: 'Ask for a live call', value: 'call' }] : [])];
  const callMore = `The live call is a person going through your plan with you, for ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}. ${PAYMENTS_LIVE ? 'You pay when you ask.' : 'Nothing is charged yet: the team writes to you to set a time.'} Saying no changes nothing.`;

  /** The last lines: the first pyramid itself, where the rest wait, the first check, then the way on. */
  const sayDone = (data: Data, r: { first: RelationshipKey | null; built: Partial<Record<NodeKind, string>> | null; failed: boolean; next: string | null }) => {
    const lines: (string | { node: ReactNode })[] = [];
    if (r.first && r.failed) lines.push('Your plan is saved, but the pyramid did not build. Build it from your life map, under Pillars.');
    else if (r.first) lines.push(`Signed! Your ${nameOf(r.first)} pyramid is ready, and its first task is on Daily today.`, { node: <Pyramid relationship={r.first} words={r.built ?? {}} compact /> });
    else lines.push('Signed! Your plan is saved, and your pyramids are already built.');
    lines.push('Your routine starts tomorrow morning on Daily, built from your times.');
    lines.push(
      !data.idealDay
        ? 'Each week you keep your deal, wake-up and lights out move thirty minutes earlier.'
        : idealDayMoves(data.realDay, data.idealDay)
          ? 'Each week you keep your deal, wake-up and lights out move thirty minutes toward the times you’d like.'
          : 'The times you’d like match your last day, so wake-up and lights out stay where they are.',
    );
    const rest = data.focus.filter((k) => k !== r.first && !isBuilt(k));
    if (rest.length) lines.push(`${listOf(rest.map(nameOf))} ${rest.length === 1 ? 'waits' : 'wait'} on your life map, under Pillars. Build each one when you’re ready.`);
    if (r.next) lines.push(`Your ${data.again ? 'next' : 'first'} check is on ${longDate(r.next)}. A note lands in your inbox that morning.`);
    lines.push('Add your practices on the life map whenever you like.');
    say(host, lines, { stage: { part: 'done' }, data, ask: { kind: 'chips', chips: doneChips(true), more: callMore } });
  };

  /** Ask for the live call and, while payments are live, open the payment window. Answers the line the chat says next. */
  const askForLiveCall = async (): Promise<string> => {
    try {
      const a = await api.askLiveCall();
      const paid = await payForCall(a);
      if (paid === 'opened-paid') return 'Thank you! Your payment for the live call is being confirmed. The team will write to you to set a time.';
      if (paid === 'closed') return 'The payment window closed, so nothing was charged. You can ask again from the contract on your life map, under Pillars.';
      return a.note;
    } catch (e) {
      return `The ask for a live call did not go through (${errorText(e, 'it did not work')}). Nothing was charged. You can ask again from the contract on your life map, under Pillars.`;
    }
  };

  /** Build one pyramid from its template, outside the signing (a resumed session, a focus changed). */
  const buildOne = (data: Data, k: RelationshipKey) => {
    wait(`Building the ${nameOf(k)} pyramid`);
    buildFrom(k)
      .then(async (w) => {
        await refresh();
        const rest = data.focus.filter((x) => x !== k && !isBuilt(x));
        say(
          host,
          [`Your ${nameOf(k)} pyramid is ready, and its first task is on Daily today.`, { node: <Pyramid relationship={k} words={w} compact /> }, ...(rest.length ? [`${listOf(rest.map(nameOf))} ${rest.length === 1 ? 'waits' : 'wait'} on your life map, under Pillars.`] : [])],
          { stage: { part: 'done' }, data, ask: { kind: 'chips', chips: doneChips(false) } },
        );
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not build.'));
        say(host, ['The pyramid did not build. Build it from your life map, under Pillars.'], { stage: { part: 'done' }, data, ask: { kind: 'chips', chips: doneChips(false) } });
      });
  };

  /** Change my focus: the sign card's ticks only, saved without signing again. */
  const goFocusEdit = (data: Data, lead: string[] = []) => {
    const choices = placedOf(data);
    const n = nextCard();
    say(host, [...lead, 'Here’s your focus now. Tick or untick, and keep at least one.'], {
      stage: { part: 'focusEdit' },
      data,
      ask: { kind: 'form', render: (send) => <SignCard focusOnly choices={choices} initial={data.focus} built={builtKeys()} name="" draft={draftOf<SignDraft>(n)} onDraft={keepDraft(n)} onSend={send} /> },
    });
  };
  /** Change my deal: the deal's three controls only, saved without signing again, so the routine and its streak stay (round 12 C). */
  const goDeal = (data: Data, lead: string[] = []) => {
    const n = nextCard();
    say(host, [...lead, 'Here’s your deal. Change it, and your routine and its streak stay as they are.'], {
      stage: { part: 'deal' },
      data,
      ask: { kind: 'form', render: (send) => <SignCard dealOnly choices={[]} initial={[]} built={[]} name={data.contract.signedName} deal={data.contract} draft={draftOf<SignDraft>(n)} onDraft={keepDraft(n)} onSend={send} /> },
    });
  };
  const saveDeal = (data: Data, v: Deal) => {
    wait('Saving your deal');
    const from = { minDays: data.contract.minDays, checkinTime: data.contract.checkinTime, penalty: data.contract.penalty };
    dealApi
      .save({ minDays: v.minDays, checkinTime: v.checkinTime, penalty: v.penalty }, from)
      .then(async (r) => {
        await refresh();
        const next: Data = { ...data, contract: { ...data.contract, minDays: r.contract.minDays, checkinTime: r.contract.checkinTime, penalty: r.contract.penalty } };
        say(host, ['Saved. Your routine and its streak stay as they were.'], { stage: { part: 'done' }, data: next, ask: { kind: 'chips', chips: [{ label: 'Open my pillars', value: 'go' }] } });
      })
      .catch((e) => {
        const now = e instanceof ApiError && e.status === 409 ? (e.data.contract as Deal | undefined) : undefined;
        setNotice(now ? 'Your deal changed somewhere else. Here it is now.' : errorText(e, 'That did not save.'));
        goDeal(now ? { ...data, contract: { ...data.contract, minDays: now.minDays, checkinTime: now.checkinTime, penalty: now.penalty } } : data);
      });
  };
  const saveFocusOnly = (data: Data, focus: RelationshipKey[]) => {
    wait('Saving your focus');
    lifePlanApi
      .setFocus(focus, data.focus, todayLocal())
      .then(async () => {
        await refresh();
        const next = { ...data, focus };
        const k = firstToBuild(focus, builtKeys());
        say(host, [`Saved. Your focus is ${listOf(focus.map(nameOf))}.`, ...(k ? [`The ${nameOf(k)} pyramid is not built yet.`] : [])], {
          stage: { part: 'done' },
          data: next,
          ask: { kind: 'chips', chips: [...(k ? [{ label: `Build the ${nameOf(k)} pyramid`, value: `build:${k}` }] : []), { label: 'Open my pillars', value: 'go' }] },
        });
      })
      .catch(async (e) => {
        setNotice(e instanceof ApiError && e.status === 409 ? 'Your focus changed somewhere else. Here it is now.' : errorText(e, 'That did not save.'));
        const now = await api.session(todayLocal()).catch(() => null);
        goFocusEdit({ ...data, focus: now?.assessment?.focus ?? data.focus });
      });
  };

  // ---- the monthly check (2026-11-30, the life plan's step 5)

  const CHECK_DONE_CHIPS: Chip[] = [
    { label: 'See how I have moved', value: 'moved' },
    { label: 'Open my pillars', value: 'go' },
  ];

  /** After the walk in a monthly check: the examples only where a high claim needs them, and none for one the last check confirmed at the same level. */
  const afterCheckWalk = (data: Data) => {
    const last = data.plan?.inputs.examples ?? {};
    const carried: ExampleAnswers = {};
    const checks: ExampleAsk[] = [];
    for (const c of highOf(data.scale, data.away)) {
      const marks = last[c.relationship]?.[c.key];
      if (marks && examplesConfirm(marks)) carried[c.relationship] = { ...carried[c.relationship], [c.key]: marks };
      else checks.push(c);
    }
    const next = { ...data, examples: carried };
    return checks.length ? goExamples(next, checks) : goArea(next);
  };

  /** The check itself: kept as a monthly one, what weighs carried forward by the server. */
  const submitCheck = (data: Data) => {
    wait('Bumling is looking at what moved');
    const call = data.walk
      ? api.submitAssessment({ kind: 'monthly', scale: data.scale, away: data.away, examples: data.examples, areas: data.areas, realDay: data.realDay }).then(asCheck)
      : lifePlanApi.saveSounds({ kind: 'monthly', sounds: data.sounds!, away: data.away, areas: data.areas, realDay: data.realDay });
    call
      .then((r) => {
        void forgetPlan();
        void refresh();
        const plan = r.plan ?? null;
        // The focus as kept now: a pillar this check set aside has left it on the server, so the refocus is guarded on what is there.
        const checkFocus = r.assessment?.focus ?? data.checkFocus;
        const next: Data = { ...data, plan, checkFocus };
        // A kept check is a record: Change my last answer never reaches back across it.
        setHistory([]);
        goMoved(next);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        return data.walk ? goWalk(data) : goSounds(data);
      });
  };

  /** What moved since the last check, and, once a focus pillar holds at Courage two checks in a row, the next one to work on. */
  const goMoved = (data: Data) => {
    const plan = data.plan;
    const events = plan?.movement?.events ?? [];
    const onMap = events.filter((e) => e.kind !== 'rank');
    const since = plan?.movement?.from ? longDate(plan.movement.from) : null;
    const ups = new Set(moveUpNotes(plan?.movement).map((n) => n.relationship));
    const lines: (string | { node: ReactNode })[] = onMap.length
      ? [`Here is what moved since your last check${since ? `, on ${since}` : ''}. A step up says Up, and one that rises above the Courage line says Above Courage.`, { node: <MovedCard events={onMap} /> }]
      : [`Nothing moved on your map since your last check${since ? `, on ${since}` : ''}.`];
    if (ups.size) lines.push(`${listOf([...ups].map(nameOf))} moved up. I noted each move up in your inbox too.`);
    const ranks = rankMovesLine(events);
    if (ranks) lines.push(ranks);
    const focus = data.checkFocus ?? data.focus;
    const on = plan ? movingOn(plan, focus) : { holding: [], reached: [], next: null };
    const holds = on.holding.length === 1 ? 'holds' : 'hold';
    if (on.reached.length) {
      const one = on.reached.length === 1;
      lines.push(`${listOf(on.reached.map(nameOf))} reached Courage this time, even under stress. ${one ? 'It stays' : 'They stay'} in your focus until ${one ? 'it holds' : 'they hold'} there at a check three weeks or more from now too.`);
    }
    if (on.holding.length && on.next) {
      const k = on.next.relationship;
      lines.push(`${listOf(on.holding.map(nameOf))} ${holds} at Courage or above, even under stress, two checks in a row. That means you can move on.`, `Next on your list: ${nameOf(k)}. ${on.next.why}`);
      const chips: Chip[] = isBuilt(k) ? [{ label: `Add ${nameOf(k)} to my focus`, value: 'add' }] : [{ label: `Build the ${nameOf(k)} pyramid`, value: 'build' }];
      say(host, lines, { stage: { part: 'moved' }, data: { ...data, nextUp: k }, ask: { kind: 'chips', chips: [...chips, { label: 'Not now', value: 'stay' }], more: 'Moving on is your choice. The pillar that holds keeps its pyramid and its tasks. You pick your focus on the next card, and you can keep that pillar in it too.' } });
      return;
    }
    if (on.holding.length) lines.push(`${listOf(on.holding.map(nameOf))} ${holds} at Courage or above, even under stress, two checks in a row. Nothing else on your map drops below Courage, so keep going with your pyramids.`);
    goCheckDone(data, lines);
  };

  /** The next pillar's pyramid from its template, straight away (no questions), then the focus. */
  const buildNext = (data: Data, k: RelationshipKey) => {
    wait(`Building the ${nameOf(k)} pyramid`);
    buildFrom(k)
      .then(async () => {
        await refresh();
        goRefocus({ ...data, nextUp: k }, [`The ${nameOf(k)} pyramid is ready, and its first task is on Daily today.`]);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not build.'));
        goRefocus(data);
      });
  };

  /** The focus now: the pillars that still need work and the one just added ticked, the ones that hold left for the person to keep or not. */
  const goRefocus = (data: Data, lead: string[] = []) => {
    const plan = data.plan;
    const from = data.checkFocus ?? [];
    const choices = placedOf(data);
    const holding = plan ? movingOn(plan, from).holding : [];
    const picks = [...new Set([...from.filter((k) => choices.includes(k) && !holding.includes(k)), ...(data.nextUp && choices.includes(data.nextUp) ? [data.nextUp] : [])])];
    const them = holding.length === 1 ? 'it' : 'them';
    say(
      host,
      [
        ...lead,
        'Now your focus for this month. I ticked the pillars to work on.',
        ...(holding.length ? [`${listOf(holding.map(nameOf))} ${holding.length === 1 ? 'holds' : 'hold'} at Courage two checks in a row, so I left ${them} unticked. Tick ${them} to keep going there too.`] : []),
        'Keep at least one.',
      ],
      { stage: { part: 'refocus' }, data, ask: { kind: 'multi', chips: choices.map((k) => ({ label: nameOf(k), value: k })), min: 1, done: 'Work on these', more: 'Your focus pillars come first among your tasks on Daily and in Plan my week. Every pillar keeps its pyramid, focus or not.' } },
    );
    setMulti(picks.length ? picks : choices.slice(0, 1));
  };

  /** Keep the new focus (guarded on the one read when the check began), then the last lines. */
  const saveFocus = (data: Data, focus: RelationshipKey[]) => {
    wait('Saving your focus');
    lifePlanApi
      .setFocus(focus, data.checkFocus ?? [], todayLocal())
      .then(async () => {
        await refresh();
        goCheckDone({ ...data, focus, checkFocus: focus }, [`Saved. This month your focus is ${listOf(focus.map(nameOf))}.`]);
      })
      .catch(async (e) => {
        setNotice(e instanceof ApiError && e.status === 409 ? 'Your focus changed somewhere else. Here it is now.' : errorText(e, 'That did not save.'));
        const now = await api.session(todayLocal()).catch(() => null);
        goRefocus({ ...data, checkFocus: now?.assessment?.focus ?? data.checkFocus ?? [] });
      });
  };

  /** The check's last lines: the next check's day, and where it all is now. */
  const goCheckDone = (data: Data, lead: (string | { node: ReactNode })[] = []) => {
    const due = data.plan?.nextCheck;
    say(host, [...lead, due ? `Your next check is due on ${longDate(due)}. A note lands in your inbox that morning.` : 'Your next check is due in thirty days.', 'Your routine, practices and contract stay as they are. Everything from this check is on your life map, under Pillars.'], {
      stage: { part: 'done' },
      data,
      ask: { kind: 'chips', chips: CHECK_DONE_CHIPS },
    });
  };

  // ---- the account (a device session from Welcome), then the start

  const submitAccount = (rec: Record<string, string>) => {
    wait('Making your account');
    api
      .signup({ email: rec.email ?? '', password: rec.password ?? '', displayName: rec.name || undefined, phone: rec.phone ?? '', birthDate: rec.birthDate ?? '', acceptTerms: rec.acceptTerms === 'yes' })
      .then(async (r) => {
        setToken(r.token);
        await refresh();
        resumeRef.current(['Your account is made. Everything you tell me from now on is saved to it.']);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        say(host, ['That did not go through. The note below says why.'], { stage: { part: 'account' }, ask: { kind: 'form', render: (send) => <AccountForm initialName={rec.name ?? ''} initial={rec} onSend={send} /> } });
      });
  };

  /** What the server holds, as the chat's starting data: the last check's lines and map (for which lines are asked), the days, the deal. */
  const fromServer = (sd: SessionResponse & { plan?: LifePlanView }): Data => {
    const a = sd.assessment;
    const inputs = sd.plan?.inputs;
    return {
      ...EMPTY,
      away: inputs?.away ?? a?.away ?? [],
      areas: inputs?.areas ?? null,
      realDay: a?.realDay ?? EMPTY.realDay,
      idealDay: a?.idealDay ?? null,
      focus: a?.focus ?? [],
      practices: sd.routine?.practices ?? NO_PRACTICES,
      contract: sd.contract ? { minDays: sd.contract.minDays, checkinTime: sd.contract.checkinTime, penalty: sd.contract.penalty, signedName: sd.contract.signedName } : EMPTY.contract,
      plan: sd.plan ?? null,
      readBack: (sd as { readBack?: ReadBack }).readBack ?? null,
      suggested: a?.focus ?? [],
      last: inputs?.sounds ?? null,
      previous: inputs?.placements ?? [],
      previousAway: inputs?.away ?? [],
      again: Boolean(sd.routine),
      checkFocus: a?.focus ?? [],
    };
  };

  /** The monthly check from what the server holds; with no map yet, the session first. */
  const resumeCheck = (greet: string[]) => {
    const sd = saved.data;
    if (!sd) return;
    if (!sd.assessment) {
      say(host, [...greet, `${hello('bumling')} The monthly check reads your map again, so it needs a map first. Let's start with your strategy session.`], { stage: { part: 'done' }, ask: { kind: 'chips', chips: [{ label: 'Start the strategy session', value: 'session' }] } });
      return;
    }
    const data = { ...fromServer(sd), nextUp: null };
    const last = sd.plan?.lastCheck ? longDate(sd.plan.lastCheck) : null;
    if (wantWalk.current) {
      wantWalk.current = false;
      return goWalk(data, [...greet, `${hello('bumling')} This is your monthly check, with the whole map.`]);
    }
    goWeighing(data, [...greet, `${hello('bumling')} This is your monthly check.${last ? ` Your last check was on ${last}.` : ''}`, 'A few quick taps: what weighs on you now, a few lines, and what matters most. Then I show you what moved.'], false);
  };

  /** Start, and resume from what the server holds. */
  const resume = (greet: string[]) => {
    if (monthly) return resumeCheck(greet);
    const sd = saved.data;
    if (!sd || !me.data?.user) return;
    const data = fromServer(sd);
    const a = sd.assessment;
    const note = greetNote.current ? [greetNote.current] : [];
    greetNote.current = null;
    if (wantWalk.current) {
      wantWalk.current = false;
      return goWalk({ ...data, scale: sd.plan?.inputs.scale ?? {} }, [...note, ...greet, `${hello('bumling')} Let’s walk your whole map.`]);
    }
    if (!a) return goWeighing(data, [...note, ...greet, hello('bumling')]);
    setChat((c) => ({ ...c, data }));
    // Signed on this check: a contract signed after the check was kept (a check kept after it, Start again, is not signed yet).
    const signedHere = Boolean(sd.contract && sd.contract.signedAt >= a.createdAt);
    const again = { label: 'Start again', value: 'again' };
    if (!signedHere) {
      checkId.current = sd.plan?.inputs.checkId === a.id ? a.id : null;
      say(host, [...note, ...greet, `${hello('bumling')} Welcome back! Your answers so far are saved.`], { stage: { part: 'hello' }, data, ask: { kind: 'chips', chips: [{ label: 'Carry on', value: 'carry' }, again] } });
      return;
    }
    if (!a.focus.some((k) => isBuilt(k))) {
      say(host, [...note, ...greet, `${hello('bumling')} Your plan is signed. The last step is building your first pyramid.`], { stage: { part: 'hello' }, data, ask: { kind: 'chips', chips: [{ label: 'Build my first pyramid', value: 'build' }, again] } });
      return;
    }
    say(host, [...note, ...greet, `${hello('bumling')} You have done this session before. What would you like to do?`], {
      stage: { part: 'hello' },
      data,
      ask: {
        kind: 'chips',
        chips: [
          { label: 'Do my monthly check', value: 'check' },
          { label: 'Change my focus', value: 'focus' },
          { label: 'Change my deal', value: 'deal' },
          again,
        ],
        more: 'Start again asks the few questions again and makes a new map; signing it again starts your routine and its streak again. Change my focus and Change my deal keep your routine and its streak as they are.',
      },
    });
  };
  const resumeRef = useKeptRef(scope, 'resume', resume);
  resumeRef.current = resume;

  // ---- one answer, routed by the stage

  const answer = (value: unknown, label: string) => {
    const c = chatRef.current;
    // The monthly check is a chat of its own: leaving this one for it forgets this one.
    if (c.stage.part === 'hello' && value === 'check') {
      forgetKept(scope);
      return nav('/session?check=monthly', { replace: true });
    }
    setHistory((h) => [...h.slice(-30), c]);
    you(label);
    setNotice(null);
    const s = c.stage;
    const d = c.data;
    const str = typeof value === 'string' ? value : '';
    const list = Array.isArray(value) ? (value as string[]) : [];
    const obj = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    const keep = (data: Data) => setChat((x) => ({ ...x, data }));

    // The links under a card are answers too.
    if (str === '__walk') return goWalk({ ...d, walk: true });
    if (str === '__order') return goAreaEdit(d);

    if (s.part === 'account') return submitAccount(obj as Record<string, string>);

    if (s.part === 'hello') {
      if (str === 'words') {
        // The ref is set on render, which a query tells only after a tick; the answer itself goes in first (the round-11 review), so one tap
        // that reloads the words carries on.
        return void words.refetch().then((r) => {
          wordsRef.current = r.data ?? null;
          resumeRef.current([]);
        });
      }
      if (str === 'carry') {
        if (!checkId.current) return goSign(d);
        // What matters most again unless this check holds its own (the areas read may be an older check's, after Start again), then always
        // Your days, prefilled and one tap: the ideal day read is the one in force from any check, never proof this one was asked (the
        // round-11 review), so signing never builds a routine from a day nobody typed.
        if (d.plan?.inputs.areasFrom !== checkId.current) return goArea(d);
        return goDays(d);
      }
      if (str === 'build') {
        const k = firstToBuild(d.focus, builtKeys());
        return k ? buildOne(d, k) : nav('/tower', { replace: true });
      }
      if (str === 'focus') return goFocusEdit(d);
      if (str === 'deal') return goDeal(d);
      // Start again: a fresh map, the lines asked from the last check's own.
      checkId.current = null;
      return goWeighing({ ...d, weighing: [], sounds: null });
    }

    if (s.part === 'weighing') {
      const data: Data = { ...d, weighing: list as WeighingKey[] };
      keep(data);
      return goSounds(data);
    }

    if (s.part === 'sounds') {
      const v = obj as unknown as SoundsValue;
      sentSounds.current = v;
      soundsDraft.current = null;
      const data: Data = { ...d, sounds: v.sounds, away: v.away, walk: false };
      keep(data);
      // The monthly check asks what matters most before it keeps the check; the session keeps the lines now.
      return monthly ? goArea(data) : saveMap(data);
    }

    if (s.part === 'scale') {
      const v = obj as unknown as ScaleWalkValue;
      const scale = parseScale(v.scale) ?? {};
      const away = v.away ?? [];
      // A new walk asks its examples again, so the marks of an earlier walk never stand for this one.
      const data: Data = { ...d, scale, away, examples: {}, walk: true };
      keep(data);
      if (!placementsFromScale(scale).some((p) => !away.includes(p.relationship))) {
        const n = nextCard();
        return say(host, ['Tick at least one feeling for one of the relationships, so the map has something to show.'], {
          stage: { part: 'scale' },
          ask: { kind: 'form', render: (send) => <ScaleWalk initial={draftOf<ScaleWalkDraft>(n) ?? { scale, away }} onDraft={keepDraft(n)} onSend={send} /> },
        });
      }
      if (monthly) return afterCheckWalk(data);
      const checks = highOf(scale, away);
      return checks.length ? goExamples(data, checks) : saveMap(data);
    }

    if (s.part === 'examples') {
      const examples = mergeExamples(d.examples, parseExamples(obj) ?? {});
      const data: Data = { ...d, examples };
      keep(data);
      return monthly ? goArea(data) : saveMap(data);
    }

    if (s.part === 'readback') {
      if (str === 'no') return d.walk ? goWalk(d, ['No problem. Change any of it.']) : goSounds(d, ['No problem. Change any answer, and I will look again.']);
      return goArea(d);
    }

    if (s.part === 'area') {
      const area = str as LifeAreaKey;
      if (!LIFE_AREA_ORDER.includes(area)) return goArea(d);
      // One tap keeps the rest of the earlier order behind it and carries the struggles (`oneAreaTapped`), so a tap of the same first area
      // moves no rank and What moved never shows a rank change nobody made (the round-11 review). Someone new picks the one area.
      const tapped = oneAreaTapped(area, d.plan?.inputs.areas ?? d.areas);
      if (monthly) {
        const data: Data = { ...d, areas: tapped };
        keep(data);
        return submitCheck(data);
      }
      return saveAreas(d, tapped, (n) => `Got it: ${n} first. ${tapped.order.length === LIFE_AREA_ORDER.length ? 'Here’s your order for all five, with it on top.' : 'Here’s the order I suggest for all five, from what you told me.'}`);
    }

    if (s.part === 'order') return goDays(d, [], false);

    if (s.part === 'areaEdit') {
      // A card sent with no move (a suggestion kept) sends no order: the order already given (the one tap) stays, never emptied (2026-12-01).
      const sent = parseAreaInputs(obj);
      const areas: AreaInputs = { order: sent?.order.length ? sent.order : (ownAreas(d)?.order ?? []), struggle: sent?.struggle ?? {} };
      if (monthly) {
        const data: Data = { ...d, areas };
        keep(data);
        return submitCheck(data);
      }
      // Nothing given and nothing kept before (the card sent untouched, nothing rated): nothing to save. The order the plan suggests shows only
      // when its ranks say something; in a full tie the usual order is never shown as a suggestion (the round-12 review), so it goes on to
      // the days with no "Saved" line.
      const own = ownAreas(d);
      if (!areas.order.length && !Object.keys(areas.struggle).length && !own?.order.length && !Object.keys(own?.struggle ?? {}).length) {
        if (d.plan?.areas.some(rankSaysWhy)) return goOrder(d, ['Here’s the order I suggest for now.', { node: <AreaOrderCard areas={d.plan.areas} /> }]);
        return goDays(d, ['No problem. I’ll leave the order for now.']);
      }
      // A failed save asks the same card again under its own number, so its moves, ratings and used suggestions come back as sent.
      const card = s.card;
      // "Your order" only when it is theirs (all five given); else the suggestion as it stands now.
      return saveAreas(d, areas, () => (areas.order.length === LIFE_AREA_ORDER.length ? 'Saved. Here’s your order now.' : 'Saved. Here’s the order I suggest now.'), () => goAreaEdit(d, card));
    }

    if (s.part === 'days') return saveDays(d, obj as unknown as DaysValue);

    if (s.part === 'sign') {
      const v = obj as unknown as SignValue;
      const data: Data = { ...d, focus: v.focus, contract: v.contract };
      keep(data);
      return signAndBuild(data);
    }

    if (s.part === 'focusEdit') return saveFocusOnly(d, (obj as unknown as SignValue).focus);
    if (s.part === 'deal') return saveDeal(d, (obj as unknown as SignValue).contract);

    if (s.part === 'moved') {
      const k = d.nextUp ?? null;
      if (str === 'build' && k) return buildNext(d, k);
      if (str === 'add' && k) return goRefocus(d);
      return goCheckDone(d, ['No problem. Your focus stays as it is.']);
    }

    if (s.part === 'refocus') return saveFocus(d, list as RelationshipKey[]);

    if (s.part === 'done') {
      if (str === 'session') return nav('/session?fresh=1', { replace: true });
      if (str === 'moved') return nav('/tower#life-map-moved', { replace: true });
      if (str === 'practices') return nav('/tower#practices', { replace: true });
      if (str.startsWith('build:')) {
        const k = str.slice('build:'.length) as RelationshipKey;
        return RELATIONSHIP_BY_KEY[k] ? buildOne(d, k) : nav('/tower', { replace: true });
      }
      if (str === 'call') {
        wait('Asking the team for your live call');
        void askForLiveCall().then((line) => say(host, [line], { stage: { part: 'done' }, ask: { kind: 'chips', chips: doneChips(false) } }));
        return;
      }
      nav('/tower', { replace: true });
    }
  };

  /** A fresh conversation. Answers already saved stay saved, so it resumes from them. */
  const startOver = () => {
    forgetKept(scope);
    setRound((r) => r + 1);
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    clearTimers();
    setTyping(null);
    // A step kept from before the short session cannot be carried on: the chat starts again from what the server holds.
    if (!fitsNow(prev)) return startOver();
    // The picks live in `multi`, not in the chat kept before the answer, so they come back from the chat being left, which holds them (the
    // round-11 review): the weighing picks, or the focus just saved.
    const now = chatRef.current.data;
    setHistory((h) => h.slice(0, -1));
    // A focus saved since is the focus the server holds now, so the card brought back sends it as the one it read (`from`), and saving again
    // is never read as a change made somewhere else (the verify pass, 2026-11-30). Its ticks are the card's own draft: what was saved.
    const back: Chat =
      prev.stage.part === 'refocus'
        ? { ...prev, data: { ...prev.data, checkFocus: now.checkFocus ?? now.focus } }
        : prev.stage.part === 'focusEdit'
          ? { ...prev, data: { ...prev.data, focus: now.focus } }
          : prev;
    setChat(back);
    setMulti(prev.stage.part === 'weighing' ? now.weighing : prev.stage.part === 'refocus' ? now.focus : []);
  };

  const tellMore = (more: string) => {
    const id = (ids.current += 1);
    setChat((c) => ({ ...c, log: [...c.log, { id, from: 'bot', host, text: more }], ask: c.ask && 'more' in c.ask ? { ...c.ask, more: undefined } : c.ask }));
  };

  // A chat kept in this tab from before the short session starts again cleanly, from what the server holds.
  useEffect(() => {
    if (kept !== chat) startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept, chat]);

  // A monthly check finished on an earlier day, kept in this tab, starts again on arrival, so its note opens a new check, never last month's
  // last card. A check finished today stays as it ended, and one half done still resumes where it stopped.
  useEffect(() => {
    if (monthly && chat.stage.part === 'done' && chat.data.plan?.lastCheck !== todayLocal()) startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  useEffect(() => {
    // A kept chat from before waits for the start-over above, so the greeting is said once; the words come first for an account with an email.
    if (kept !== chat || started.current || !saved.data || !me.data) return;
    if (me.data.user.email && !words.data && !words.isError) return;
    started.current = true;
    const first = me.data.user.displayName ? `Hi ${me.data.user.displayName}.` : 'Hi.';
    if (!me.data.user.email) {
      // A device session, from Welcome or from inside the app: the account is the first card, so nothing is lost.
      say(host, [`${first} ${hello('bumling')}`, 'Before we start, let’s make your account, so everything you tell me is saved. Fill in the card below. Your phone number and date of birth are never shown to anyone.'], { stage: { part: 'account' }, ask: { kind: 'form', render: (send) => <AccountForm initialName={me.data?.user.displayName ?? ''} onSend={send} />, more: 'You need to be 18 or older to join. Your password needs eight or more letters, numbers or signs, and it cannot be your email or a common one. You can change your phone number later in Profile, but not your date of birth.' } });
      return;
    }
    resume([first]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.data, me.data, words.data, words.isError, say, reduce, round, kept, chat]);

  // Arriving with ?fresh (Run the session again) always starts a new conversation; ?walk (Walk the whole map) starts it on the whole map.
  // Only those leave the address, so a monthly check stays one.
  useEffect(() => {
    if ((!params.has('fresh') && !params.has('walk')) || !me.data) return;
    const walk = params.has('walk');
    const rest = new URLSearchParams(params);
    rest.delete('fresh');
    rest.delete('walk');
    setParams(rest, { replace: true });
    wantWalk.current = walk;
    startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, me.data]);

  // ---- a question typed at any point gets a plain answer, and the card waits under it.
  const askAbout = (text: string) => {
    const c = chatRef.current;
    const id = (ids.current += 1);
    setChat((x) => ({ ...x, log: [...x.log, { id, from: 'you', text }] }));
    const lines = explainTyped(text);
    say(host, lines.length ? [...lines, 'Anything else? If not, carry on below.'] : ['I can explain any word you see here, like Courage, floor or any of the seven. To answer, use the card below.'], { ask: c.ask });
  };

  // ---- what shows under the last lines: the choices or the card, then the small links.
  const parts = monthly ? (chat.data.walk ? CHECK_WALK_PARTS : CHECK_PARTS) : chat.data.walk ? WALK_PARTS : PARTS;
  const partNow = PART_OF[chat.stage.part];
  const at = Math.max(0, parts.indexOf(partNow));
  const stepName = monthly && chat.stage.part === 'refocus' ? 'Your focus' : monthly && partNow === 'done' ? 'Your focus' : PART_NAME[partNow];
  const ask = chat.ask;
  const answerNode = (() => {
    if (!ask) return null;
    if (ask.kind === 'wait') {
      return (
        <p role="status" className="m-0 text-subhead text-ink-soft">
          {ask.text}
        </p>
      );
    }
    const body =
      ask.kind === 'chips' ? (
        <ChoiceChips choices={ask.chips} onPick={(c) => answer(c.value, c.label)} full />
      ) : ask.kind === 'pick' ? (
        <ChoicePick choices={ask.chips} initial={ask.initial ?? null} onPick={(c) => answer(c.value, c.label)} />
      ) : ask.kind === 'multi' ? (
        <ChoiceGroups
          groups={[{ choices: ask.chips }]}
          picked={multi}
          onPicked={setMulti}
          min={ask.min}
          max={ask.max}
          done={ask.done}
          skip={ask.skip}
          // The person's line: the picks as one sentence (the first as it is, the rest in lower case after it), or the skip's own words.
          onDone={(v, l) => answer(v, l.length ? (chat.stage.part === 'weighing' ? [l[0]!, ...l.slice(1).map(lower)] : l).reduce((s, x, i, all) => (i === 0 ? x : i === all.length - 1 ? `${s} and ${x}` : `${s}, ${x}`), '') : (ask.skip ?? 'None'))}
          full
        />
      ) : (
        ask.render((v, label) => answer(v, label))
      );
    const links = [
      ...('links' in ask && ask.links ? ask.links.map((l) => ({ label: l.label, onClick: () => answer(l.value, l.label), own: true })) : []),
      ...(ask.more ? [{ label: 'Tell me more', onClick: () => tellMore(ask.more!) }] : []),
      ...(history.length > 0 ? [{ label: 'Change my last answer', onClick: undo }] : []),
    ];
    return (
      <>
        {body}
        <ChatLinks items={links} />
      </>
    );
  })();

  return (
    <ChatScreen
      title={monthly ? 'Monthly check' : 'Strategy session'}
      step={stepName}
      progress={(at + 1) / parts.length}
      closeTo={closeTo}
      onStartOver={startOver}
      log={chat.log}
      typing={typing}
      answer={answerNode}
      answerKey={`${chat.stage.part}:${chat.log.filter((m) => m.from === 'you').length}`}
      notice={notice}
      composer={{ placeholder: 'Ask about any word', onSend: askAbout, disabled: Boolean(typing) || chat.stage.part === 'account' }}
    />
  );
}
