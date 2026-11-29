import {
  centsFrom,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  KIND_META,
  KINDS,
  MAX_NOT_TO_DO,
  formatCount,
  money,
  MOODS,
  NOT_TO_DO_TITLE_MAX,
  PERIOD_KINDS,
  PERIOD_META,
  periodFor,
  periodLabel,
  periodShift,
  REVIEW_ANSWER_MAX,
  REVIEW_HIGHLIGHT_MAX,
  parentKind,
  RELATIONSHIP_BY_KEY,
  RELATIONSHIPS,
  STRESS_LEVELS,
  type AssistantPaywall,
  type AssistantReceipt,
  type AssistantTurn,
  type DayType,
  type FinanceDue,
  type FinanceGoal,
  type PeriodKind,
  type Node,
  type NodeKind,
  type NotToDo,
  type NotToDoStatus,
  type RelationshipKey,
  type Host,
  type IconName,
  characterHello,
  hostName,
} from '@kreators/shared';
import { useQueryClient } from '@tanstack/react-query';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { isWide } from '../lib/useWide';
import { ArrowUpRight, Check, CircleAlert, CircleQuestionMark, Minus, Undo2, X, type LucideIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ChatActions, ChatComposer, ChatLinks, ChatTurns, ChoiceChips, ChoiceGroups, chip, countTurns, typingTime, useChatMotion } from './Chat';
import { AppIcon } from './AppIcon';
import { Icon } from './Icon';
import { AnimatedIcon } from './AnimatedIcon';
import { api, ApiError } from '../lib/api';
import { errorText } from '../lib/errors';
import { prettyDate, todayLocal } from '../lib/date';
import { explainTyped, isQuestion } from '../lib/explain';
import { useModules } from '../lib/modules';
import { forgetKept, useKept, useKeptRef } from '../lib/kept';
import { useAuthed, useMe, useRefreshAll } from '../lib/queries';
import { useAssistantModel } from '../lib/store';
import { useDialogFocus } from '../lib/useDialogFocus';
import { StartOver } from './StartOver';
import { MoodFace } from './MoodFace';
import { FIELD } from '../lib/ui';
import { WorkingLine } from './fx/WorkingLine';
import { ModelPicker } from './ModelPicker';
import { ModelReply, PlanCard } from './ModelReply';

/** What a typed message does while it runs, shown in turn beside the typing dots. */
const WORKING_PHRASES = ['Reading what you asked', 'Looking things up', 'Making the changes'] as const;

/**
 * The assistant: the round button at the bottom right of every screen in the app, and the panel it opens over the
 * page. It holds what used to be the quick chat, the free flows that log something by answering a question or two
 * and save through the same calls the screens use, and, with a plan, a typing box: what is typed goes to a model
 * on the server that does it in the app as the person, through the same routes. Each change it made comes back as
 * a row with an Undo, and anything that removes or settles waits for Confirm. The page under the panel refreshes
 * as things land. The chat is kept for the tab (lib/kept.ts); Close folds it away, Start over begins it fresh.
 */

type TalkOrigin = 'home' | 'today' | 'tower' | 'reviews' | 'finance' | 'other';
type Flow = 'checkin' | 'spark' | 'tick' | 'routine' | 'notToDoDay' | 'notToDo' | 'task' | 'layer' | 'mood' | 'sleep' | 'stress' | 'mindful' | 'move' | 'journal' | 'money' | 'review' | 'due' | 'settle' | 'goal' | 'goalAdd';

interface FlowMeta {
  label: string;
  icon: IconName;
  /** Where the answer shows up, said before anything is asked. */
  lands: string;
  to: string;
  host: Host;
  /** The app that must be on for the flow to show. Null means it is part of the core. */
  needs: string[] | null;
}

const TRACKERS = ['wellbeing', 'mood', 'sleep', 'stress', 'mindful', 'life'];
const FLOWS: Record<Flow, FlowMeta> = {
  checkin: { label: 'Check in for today', icon: 'CircleCheck', lands: 'Daily, under Show up, and your streak on Home', to: '/today', host: 'bumling', needs: null },
  spark: { label: 'Mark the small act done', icon: 'Sparkles', lands: 'Daily, under the small act', to: '/today', host: 'bumling', needs: null },
  tick: { label: 'Tick tasks I did', icon: 'SquareCheck', lands: 'Daily, under Tasks, and the pyramid each task holds up', to: '/today', host: 'bumling', needs: null },
  routine: { label: 'Tick my morning routine', icon: 'Sunrise', lands: 'Daily, under Your routine, and the week dots for your contract', to: '/today', host: 'bumling', needs: null },
  notToDoDay: { label: 'Mark my not to do list', icon: 'Ban', lands: 'Daily, under Not to do, with each streak', to: '/today', host: 'bumling', needs: null },
  notToDo: { label: 'Add to my not to do list', icon: 'CirclePlus', lands: 'Daily, under Not to do', to: '/today', host: 'bumling', needs: null },
  task: { label: 'Add a task', icon: 'ListPlus', lands: 'the pyramid in Pillars, and Daily on the day it is due', to: '/tower', host: 'bumling', needs: null },
  layer: { label: 'Add to a pyramid', icon: 'Triangle', lands: 'that pillar in Pillars', to: '/tower', host: 'bumling', needs: null },
  mood: { label: 'Log my mood', icon: 'FaceSlightlySmiling', lands: 'the trackers on Home, Mood and your Life score', to: '/home', host: 'bumling', needs: TRACKERS },
  sleep: { label: 'Log my sleep', icon: 'Moon', lands: 'the trackers on Home, Sleep and your Life score', to: '/home', host: 'bumling', needs: TRACKERS },
  stress: { label: 'Log my stress', icon: 'WavesHorizontal', lands: 'the trackers on Home, Stress and your Life score', to: '/home', host: 'bumling', needs: TRACKERS },
  mindful: { label: 'Log mindful minutes', icon: 'Wind', lands: 'the trackers on Home, Mindfulness and your Life score', to: '/home', host: 'divine', needs: TRACKERS },
  move: { label: 'Log time moving', icon: 'Footprints', lands: 'the physical part of your Life score', to: '/life', host: 'self', needs: TRACKERS },
  journal: { label: 'Write in my journal', icon: 'NotebookPen', lands: 'your Journal. Nobody else sees it unless you share it', to: '/journal', host: 'self', needs: ['journal'] },
  money: { label: 'Add money in or out', icon: 'Wallet', lands: 'Finance, and money this month on Home', to: '/finance', host: 'servant_leader', needs: ['finance'] },
  due: { label: 'Note money owed', icon: 'HandCoins', lands: 'Finance, under what is owed', to: '/finance', host: 'servant_leader', needs: ['finance'] },
  settle: { label: 'Settle something owed', icon: 'CircleCheckBig', lands: 'Finance, under what is owed', to: '/finance', host: 'servant_leader', needs: ['finance'] },
  goal: { label: 'Set a money goal', icon: 'Target', lands: 'Finance, under goals', to: '/finance', host: 'servant_leader', needs: ['finance'] },
  goalAdd: { label: 'Add to a money goal', icon: 'PiggyBank', lands: 'Finance, under goals', to: '/finance', host: 'servant_leader', needs: ['finance'] },
  review: { label: 'Write a review', icon: 'ClipboardCheck', lands: 'Reviews, saved with that period\'s numbers', to: '/reviews', host: 'bumling', needs: ['reviews'] },
};
const ALL_FLOWS = Object.keys(FLOWS) as Flow[];
const FIRST: Record<TalkOrigin, Flow[]> = {
  today: ['checkin', 'spark', 'tick', 'routine', 'notToDoDay'],
  tower: ['layer', 'task', 'tick'],
  home: ['mood', 'sleep', 'stress', 'journal', 'checkin'],
  reviews: ['review', 'journal', 'mood'],
  finance: ['money', 'due', 'settle', 'goal', 'goalAdd'],
  other: ['checkin', 'tick', 'mood', 'journal', 'money'],
};
const ORIGIN: Record<TalkOrigin, { name: string; to: string; host: Host }> = {
  home: { name: 'Home', to: '/home', host: 'bumling' },
  today: { name: 'Daily', to: '/today', host: 'bumling' },
  tower: { name: 'Pillars', to: '/tower', host: 'bumling' },
  reviews: { name: 'Reviews', to: '/reviews', host: 'bumling' },
  finance: { name: 'Finance', to: '/finance', host: 'servant_leader' },
  other: { name: 'this screen', to: '', host: 'bumling' },
};
const who = hostName;
const errorFor = (e: unknown) => errorText(e, 'Something went wrong.');

interface Msg {
  id: number;
  from: 'bot' | 'you';
  host?: Host;
  text?: string;
  node?: ReactNode;
}
type Chip = { label: string; value: string; icon?: IconName; blurb?: string };
type Ask =
  | { kind: 'chips'; chips: Chip[]; pick: (c: Chip) => void; more?: string }
  | { kind: 'multi'; chips: Chip[]; start: string[]; done: string; pick: (values: string[], label: string) => void; more?: string }
  | { kind: 'form'; render: () => ReactNode; more?: string }
  | { kind: 'wait'; text: string };

// ---------------------------------------------------------------------------
// The cards. Each is answered in one go, and sends one line back to the chat.
// ---------------------------------------------------------------------------

function CardShell({ children, onSubmit, send, disabled }: { children: ReactNode; onSubmit: () => void; send: string; disabled?: boolean }) {
  return (
    <form
      className="rounded-tile bg-card p-sm shadow-toy-soft"
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) onSubmit();
      }}
    >
      <div className="@container flex flex-col gap-sm">{children}</div>
      <ChatActions next={send} ready={!disabled} submit />
    </form>
  );
}

function TaskForm({ projects, today, onSend }: { projects: Node[]; today: string; onSend: (v: { parentId: string; title: string; due: string; time: string; minutes: number | null }, label: string) => void }) {
  const [parentId, setParentId] = useState(projects[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(today);
  const [time, setTime] = useState('');
  const [minutes, setMinutes] = useState('');
  return (
    <CardShell send="Add the task" disabled={!title.trim() || !parentId} onSubmit={() => onSend({ parentId, title: title.trim(), due, time, minutes: Number(minutes) > 0 ? Number(minutes) : null }, `${title.trim()}, due ${prettyDate(due)}${time ? ` at ${time}` : ''}`)}>
      {projects.length > 1 && (
        <label className="block">
          <span className="block text-subhead font-semibold">Which project does it move?</span>
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={FIELD}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block">
        <span className="block text-subhead font-semibold">The task</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder={KIND_META.task.prompt} className={FIELD} />
      </label>
      <div className="grid grid-cols-1 gap-sm @xl:grid-cols-3">
        <label className="block">
          <span className="block text-subhead font-semibold">Due</span>
          <input type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Time, if any</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Minutes, if any</span>
          <input type="number" inputMode="numeric" min={5} max={600} step={5} value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="20" className={FIELD} />
        </label>
      </div>
    </CardShell>
  );
}

function LayerForm({ kind, parents, onSend }: { kind: NodeKind; parents: Node[]; onSend: (v: { parentId: string | null; title: string }, label: string) => void }) {
  const meta = KIND_META[kind];
  const up = parentKind(kind);
  const [parentId, setParentId] = useState(parents[0]?.id ?? '');
  const [title, setTitle] = useState('');
  return (
    <CardShell send={`Add the ${meta.label.toLowerCase()}`} disabled={!title.trim() || Boolean(up && !parentId)} onSubmit={() => onSend({ parentId: up ? parentId : null, title: title.trim() }, title.trim())}>
      <label className="block">
        <span className="block text-subhead">{meta.hint}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder={meta.prompt} className={FIELD} />
        <span className="mt-xs block text-caption text-ink-soft">For example: {meta.example}</span>
      </label>
      {up && parents.length > 1 && (
        <label className="block">
          <span className="block text-subhead font-semibold">Which {KIND_META[up].label.toLowerCase()} does it hold up?</span>
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={FIELD}>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </CardShell>
  );
}

function NotToDoForm({ onSend }: { onSend: (v: { title: string; relationship: RelationshipKey | null }, label: string) => void }) {
  const [title, setTitle] = useState('');
  const [rel, setRel] = useState<RelationshipKey | ''>('');
  return (
    <CardShell send="Add it to the list" disabled={!title.trim()} onSubmit={() => onSend({ title: title.trim(), relationship: rel || null }, title.trim())}>
      <label className="block">
        <span className="block text-subhead">What will you stay away from?</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={NOT_TO_DO_TITLE_MAX} placeholder="Phone in bed" className={FIELD} />
      </label>
      <label className="block">
        <span className="block text-subhead">Which pillar does it protect? Optional.</span>
        <select value={rel} onChange={(e) => setRel(e.target.value as RelationshipKey | '')} className={FIELD}>
          <option value="">No pillar</option>
          {RELATIONSHIPS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
    </CardShell>
  );
}

function NotToDoDayForm({ items, onSend }: { items: NotToDo[]; onSend: (v: Record<string, NotToDoStatus>, label: string) => void }) {
  const [marks, setMarks] = useState<Record<string, NotToDoStatus>>(() => Object.fromEntries(items.filter((i) => i.today).map((i) => [i.id, i.today as NotToDoStatus])));
  const count = Object.keys(marks).length;
  const kept = Object.values(marks).filter((s) => s === 'kept').length;
  return (
    <CardShell send="Save today" disabled={count === 0} onSubmit={() => onSend(marks, `${kept} kept, ${count - kept} slipped`)}>
      <ul className="m-0 flex list-none flex-col gap-sm p-0">
        {items.map((i) => (
          <li key={i.id}>
            <p className="m-0 text-headline">{i.title}</p>
            <div className="mt-xs flex flex-wrap gap-xs" role="group" aria-label={i.title}>
              {(['kept', 'slipped'] as const).map((s) => (
                <button key={s} type="button" aria-pressed={marks[i.id] === s} className={chip(marks[i.id] === s)} onClick={() => setMarks((m) => ({ ...m, [i.id]: s }))}>
                  {s === 'kept' ? 'Kept away' : 'Slipped'}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

const QUALITY = ['Poor', 'Restless', 'Okay', 'Good', 'Deep'];
function SleepForm({ onSend }: { onSend: (v: { hours: number; quality: number }, label: string) => void }) {
  const [hours, setHours] = useState(7);
  const [quality, setQuality] = useState(3);
  return (
    <CardShell send="Log my sleep" onSubmit={() => onSend({ hours, quality }, `${hours} hours, ${QUALITY[quality - 1]!.toLowerCase()}`)}>
      <label className="block">
        <span className="flex items-baseline justify-between text-subhead font-semibold">
          <span>Hours slept</span>
          <span className="text-title3 type-figure">{hours}</span>
        </span>
        <input type="range" min={0} max={14} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="mt-xs w-full accent-ink" />
      </label>
      <div>
        <p className="m-0 text-subhead font-semibold">How it felt</p>
        <div className="mt-xs flex flex-wrap gap-xs" role="group" aria-label="Sleep quality">
          {QUALITY.map((q, i) => (
            <button key={q} type="button" aria-pressed={quality === i + 1} className={chip(quality === i + 1)} onClick={() => setQuality(i + 1)}>
              {q}
            </button>
          ))}
        </div>
      </div>
    </CardShell>
  );
}

function JournalForm({ onSend }: { onSend: (v: { title: string; body: string; emotion: number | null }, label: string) => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [emotion, setEmotion] = useState<number | null>(null);
  const grow = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };
  return (
    <CardShell send="Save the entry" disabled={!body.trim()} onSubmit={() => onSend({ title: title.trim(), body: body.trim(), emotion }, title.trim() || `${body.trim().slice(0, 60)}${body.trim().length > 60 ? '…' : ''}`)}>
      <label className="block">
        <span className="block text-subhead font-semibold">A title. Optional.</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Today" className={FIELD} />
      </label>
      <label className="block">
        <span className="block text-subhead font-semibold">What is on your mind?</span>
        <textarea
          value={body}
          rows={4}
          maxLength={5000}
          onChange={(e) => {
            setBody(e.target.value);
            grow(e.currentTarget);
          }}
          placeholder="Write it the way you would say it."
          className={`${FIELD} resize-none overflow-hidden`}
        />
      </label>
      <div>
        <p className="m-0 text-subhead font-semibold">How does it feel? Optional.</p>
        <div className="mt-xs flex flex-wrap gap-xs" role="group" aria-label="Emotion">
          {MOODS.map((m) => (
            <button key={m.value} type="button" aria-pressed={emotion === m.value} className={`${chip(emotion === m.value)} inline-flex items-center gap-xs`} onClick={() => setEmotion(emotion === m.value ? null : m.value)}>
              <MoodFace value={m.value} size={20} />
              {m.name}
            </button>
          ))}
        </div>
      </div>
    </CardShell>
  );
}

function MoneyForm({ onSend }: { onSend: (v: { kind: 'income' | 'expense'; cents: number; category: string; counterparty: string; note: string }, label: string) => void }) {
  const [kind, setKind] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const cats: readonly string[] = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [counterparty, setCounterparty] = useState('');
  const [note, setNote] = useState('');
  const cents = centsFrom(amount);
  return (
    <CardShell send="Add it" disabled={cents === null} onSubmit={() => cents !== null && onSend({ kind, cents, category, counterparty: counterparty.trim(), note: note.trim() }, `${kind === 'income' ? 'In' : 'Out'}: ${money(cents)}, ${category.toLowerCase()}`)}>
      <div className="flex flex-wrap gap-xs" role="group" aria-label="In or out">
        {(['income', 'expense'] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            className={chip(kind === k)}
            onClick={() => {
              setKind(k);
              setCategory((k === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0]);
            }}
          >
            {k === 'income' ? 'Money in' : 'Money out'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-sm sm:grid-cols-2">
        <label className="block">
          <span className="block text-subhead font-semibold">How much</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1250" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">What for</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD}>
            {cats.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Who, if anyone</span>
          <input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} maxLength={80} placeholder={kind === 'income' ? 'A brand' : 'A shop'} className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">A note, if any</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={FIELD} />
        </label>
      </div>
    </CardShell>
  );
}

function ReviewForm({ prompts, start, onSend }: { prompts: string[]; start: { answers: string[]; rating: number | null; highlight: string }; onSend: (v: { answers: string[]; rating: number | null; highlight: string }, label: string) => void }) {
  const [answers, setAnswers] = useState<string[]>(() => prompts.map((_, i) => start.answers[i] ?? ''));
  const [rating, setRating] = useState<number | null>(start.rating);
  const [highlight, setHighlight] = useState(start.highlight);
  const grow = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };
  const filled = answers.filter((a) => a.trim()).length;
  return (
    <CardShell send="Save the review" disabled={filled === 0 && !highlight.trim()} onSubmit={() => onSend({ answers: answers.map((a) => a.trim()), rating, highlight: highlight.trim() }, `${filled} of ${prompts.length} answered${rating ? `, felt ${MOODS[rating - 1]!.name.toLowerCase()}` : ''}`)}>
      {prompts.map((p, i) => (
        <label key={i} className="block">
          <span className="block text-subhead font-semibold">{p}</span>
          <textarea
            value={answers[i]}
            rows={2}
            maxLength={REVIEW_ANSWER_MAX}
            ref={(el) => {
              if (el) grow(el);
            }}
            onChange={(e) => {
              const v = e.target.value;
              setAnswers((a) => a.map((x, j) => (j === i ? v : x)));
              grow(e.currentTarget);
            }}
            className={`${FIELD} resize-none overflow-hidden`}
          />
        </label>
      ))}
      <div>
        <p className="m-0 text-subhead">How did the period feel? Optional.</p>
        <div className="mt-xs flex flex-wrap gap-xs" role="group" aria-label="How it felt">
          {MOODS.map((m) => (
            <button key={m.value} type="button" aria-pressed={rating === m.value} className={`${chip(rating === m.value)} inline-flex items-center gap-xs`} onClick={() => setRating(rating === m.value ? null : m.value)}>
              <MoodFace value={m.value} size={20} />
              {m.name}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="block text-subhead">The one thing worth keeping. Optional.</span>
        <input value={highlight} onChange={(e) => setHighlight(e.target.value)} maxLength={REVIEW_HIGHLIGHT_MAX} placeholder="Shipped the first video" className={FIELD} />
      </label>
    </CardShell>
  );
}

function DueForm({ today, onSend }: { today: string; onSend: (v: { direction: 'owe' | 'owed'; counterparty: string; cents: number; dueDate: string | null; note: string }, label: string) => void }) {
  const [direction, setDirection] = useState<'owe' | 'owed'>('owed');
  const [counterparty, setCounterparty] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const cents = centsFrom(amount);
  return (
    <CardShell send="Note it" disabled={cents === null || !counterparty.trim()} onSubmit={() => cents !== null && onSend({ direction, counterparty: counterparty.trim(), cents, dueDate: dueDate || null, note: note.trim() }, `${direction === 'owed' ? `${counterparty.trim()} owes me` : `I owe ${counterparty.trim()}`} ${money(cents)}`)}>
      <div className="flex flex-wrap gap-xs" role="group" aria-label="Which way">
        {(['owed', 'owe'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={direction === k} className={chip(direction === k)} onClick={() => setDirection(k)}>
            {k === 'owed' ? 'Someone owes me' : 'I owe someone'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-sm sm:grid-cols-2">
        <label className="block">
          <span className="block text-subhead font-semibold">Who</span>
          <input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} maxLength={80} placeholder="A brand or a friend" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">How much</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5000" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Due by, if any</span>
          <input type="date" value={dueDate} min={today} onChange={(e) => setDueDate(e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">A note, if any</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={FIELD} />
        </label>
      </div>
    </CardShell>
  );
}

function GoalForm({ today, onSend }: { today: string; onSend: (v: { title: string; kind: 'save' | 'earn'; cents: number; deadline: string | null }, label: string) => void }) {
  const [kind, setKind] = useState<'save' | 'earn'>('save');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const cents = centsFrom(amount);
  return (
    <CardShell send="Set the goal" disabled={cents === null || !title.trim()} onSubmit={() => cents !== null && onSend({ title: title.trim(), kind, cents, deadline: deadline || null }, `${title.trim()}: ${kind} ${money(cents)}${deadline ? ` by ${prettyDate(deadline)}` : ''}`)}>
      <div className="flex flex-wrap gap-xs" role="group" aria-label="Save or earn">
        {(['save', 'earn'] as const).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} className={chip(kind === k)} onClick={() => setKind(k)}>
            {k === 'save' ? 'Save up' : 'Earn'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-sm @xl:grid-cols-3">
        <label className="block">
          <span className="block text-subhead font-semibold">What for</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="A new camera" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">How much</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="60000" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">By when, if any</span>
          <input type="date" value={deadline} min={today} onChange={(e) => setDeadline(e.target.value)} className={FIELD} />
        </label>
      </div>
    </CardShell>
  );
}

function AmountForm({ send, onSend }: { send: string; onSend: (cents: number, label: string) => void }) {
  const [amount, setAmount] = useState('');
  const cents = centsFrom(amount);
  return (
    <CardShell send={send} disabled={cents === null} onSubmit={() => cents !== null && onSend(cents, money(cents))}>
      <label className="block">
        <span className="block text-subhead font-semibold">How much</span>
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="2000" className={FIELD} />
      </label>
    </CardShell>
  );
}

/** Where the answer went, as a link to that place. */
function Landed({ meta }: { meta: FlowMeta }) {
  const here = useLocation().pathname === meta.to;
  if (here)
    return (
      <p className="m-0 flex items-center gap-sm rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
        <AppIcon name={meta.icon} size={22} />
        <span>Saved. It is on this page now.</span>
      </p>
    );
  return (
    <Link to={meta.to} className="toy toy-soft flex items-center gap-sm rounded-tile bg-card p-sm text-ink shadow-toy-soft">
      <AppIcon name={meta.icon} size={22} />
      <span className="min-w-0 flex-1">
        <span className="block text-subhead font-semibold">Saved. It shows up on {meta.lands.split('. ')[0]}.</span>
        <span className="block text-caption text-ink-soft">Tap to see it there.</span>
      </span>
      <Icon icon={ArrowUpRight} size={18} />
    </Link>
  );
}

/**
 * The panel's close: a round ×, in the rail outside the card. Its name is the smart tip (2026-11-12), shown where nothing is drawn: off
 * the card and the page's words, never over the phone's top-right buttons. A tap on a phone closes it straight away.
 */
function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close"
      data-tip="Close"
      className="toy toy-soft inline-flex h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-pill bg-card px-sm text-ink-soft hover:text-ink"
    >
      <Icon icon={X} size={16} strokeWidth={2.8} />
    </button>
  );
}


// ---------------------------------------------------------------------------
// What typing did: a row per change with Undo, a card for anything waiting on Confirm, and the plan card.
// ---------------------------------------------------------------------------

const scopeOf = (userId: string | undefined) => `assistant:${userId ?? 'none'}`;

/** Clears the screens that show these changes, so the page under the panel catches up, and the credits line too. */
function useRefreshKeys() {
  const qc = useQueryClient();
  return useCallback(
    (keys: readonly string[]) => {
      for (const k of new Set([...keys, 'assistant', 'credits'])) void qc.invalidateQueries({ queryKey: [k] });
    },
    [qc],
  );
}

const MARK: Record<AssistantReceipt['status'], LucideIcon> = { done: Check, failed: CircleAlert, undone: Undo2, cancelled: Minus, pending: CircleQuestionMark };

function Receipts({ scope, ids }: { scope: string; ids: string[] }) {
  const [map, setMap] = useKept<Record<string, AssistantReceipt>>(scope, 'receipts', {});
  const refresh = useRefreshKeys();
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<Record<string, string>>({});
  const act = async (id: string, fn: () => Promise<{ receipt: AssistantReceipt }>) => {
    setBusy(id);
    setSaid((s) => ({ ...s, [id]: '' }));
    try {
      const { receipt } = await fn();
      setMap((m) => ({ ...m, [id]: receipt }));
      refresh(receipt.refresh);
    } catch (e) {
      const receipt = e instanceof ApiError ? (e.data.receipt as AssistantReceipt | undefined) : undefined;
      if (receipt) setMap((m) => ({ ...m, [id]: receipt }));
      setSaid((s) => ({ ...s, [id]: errorFor(e) }));
    } finally {
      setBusy(null);
    }
  };
  const rows = ids.map((id) => map[id]).filter((r): r is AssistantReceipt => Boolean(r));
  if (!rows.length) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-xs p-0" aria-label="What changed">
      {rows.map((r) =>
        r.status === 'pending' ? (
          <li key={r.id} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <p className="m-0 text-subhead font-semibold">{r.label}?</p>
            <ChatActions skip="Cancel" onSkip={() => void act(r.id, () => api.assistantCancel(r.id))} next="Confirm" ready={busy !== r.id} onNext={() => void act(r.id, () => api.assistantConfirm(r.id, todayLocal()))} />
            {said[r.id] && (
              <p role="alert" className="mt-xs m-0 text-caption text-ink-soft">
                {said[r.id]}
              </p>
            )}
          </li>
        ) : (
          <li key={r.id} className="flex items-center gap-sm rounded-tile bg-card px-sm py-xs shadow-toy-soft">
            <span className={`flex size-[24px] shrink-0 items-center justify-center rounded-pill ${r.status === 'done' ? 'bg-ink text-on-ink' : 'bg-paper text-ink-soft'}`}>
              <Icon icon={MARK[r.status]} size={14} strokeWidth={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-subhead font-semibold ${r.status === 'undone' || r.status === 'cancelled' ? 'text-ink-soft line-through' : ''}`}>{r.label}</span>
              {r.status === 'failed' && <span className="block text-caption text-ink-soft">Not done. {r.error}</span>}
              {r.status === 'cancelled' && <span className="block text-caption text-ink-soft">Cancelled. Nothing changed.</span>}
              {said[r.id] && (
                <span role="alert" className="block text-caption text-ink-soft">
                  {said[r.id]}
                </span>
              )}
            </span>
            {r.undo && (
              <button type="button" disabled={busy === r.id} onClick={() => void act(r.id, () => api.assistantUndo(r.id, todayLocal()))} className="toy toy-soft inline-flex min-h-[36px] md:min-h-[44px] tap-pad shrink-0 items-center gap-xs rounded-pill border-2 border-line bg-paper px-sm text-caption font-medium disabled:opacity-60">
                {busy === r.id && <AnimatedIcon name="loading" size={14} />}
                Undo
              </button>
            )}
            {r.status === 'undone' && <span className="shrink-0 text-caption text-ink-soft">Undone</span>}
          </li>
        ),
      )}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// The panel.
// ---------------------------------------------------------------------------

/**
 * One counted hold on the root's overflow for the panel and its keyboard: the first hold saves what was there and sets `hidden`, and only the
 * last release puts it back, so the order the two let go in never leaves the page unable to scroll (a Close tapped while the keyboard is up
 * unmounts both at once).
 */
let pageHolds = 0;
let pageWas = '';
function holdPage(): () => void {
  const root = document.documentElement;
  if (pageHolds++ === 0) {
    pageWas = root.style.overflow;
    root.style.overflow = 'hidden';
  }
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--pageHolds === 0) root.style.overflow = pageWas;
  };
}

/**
 * The visible area while a phone's keyboard is up, or null. A phone's keyboard shrinks only the visual viewport: iOS Safari keeps a
 * fixed box on the layout viewport, so the panel would hang behind the keyboard with the tab bar across its middle and the page
 * scrolling under it (the founder, 2026-11-06). While the keyboard is up the panel takes exactly this area, over the tab bar, and the
 * page under it is held still.
 */
function useKeyboardArea(): { top: number; height: number } | null {
  const [area, setArea] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const read = () => {
      // The layout viewport's height does not change with the keyboard; a visual viewport well short of it means the keyboard is up. A pinch
      // zoom shrinks the visual viewport too (the panel lets two fingers zoom, 2026-11-29), so a zoomed page is never read as a keyboard:
      // the panel keeps covering the window and the zoomed view moves over it.
      const up = !isWide() && vv.scale < 1.05 && vv.height < document.documentElement.clientHeight - 120;
      setArea((was) => {
        if (!up) return null;
        const next = { top: Math.round(vv.offsetTop), height: Math.round(vv.height) };
        return was && was.top === next.top && was.height === next.height ? was : next;
      });
    };
    read();
    vv.addEventListener('resize', read);
    vv.addEventListener('scroll', read);
    return () => {
      vv.removeEventListener('resize', read);
      vv.removeEventListener('scroll', read);
    };
  }, []);
  // The page under the panel stays where it was while the keyboard is up.
  useEffect(() => {
    if (!area) return;
    return holdPage();
  }, [Boolean(area)]);
  return area;
}

/**
 * A tap on a phone's tab bar closes the panel and lets the tab go on to its page (2026-11-17, the founder), the tab you are on too. Only the
 * bar's own links: the assistant's own flows that open a page keep it open, so the page under it refreshes as things land.
 */
function useCloseOnTab(onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('nav[data-tabbar] a')) close.current();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
}

/**
 * On a phone the panel covers the page (app.css, `.assistant-frame`), so the page under it is held where it was until the panel closes, and
 * the root says the panel is open (`data-assistant-open`), which lifts the tab bar above it. An attribute rather than `body:has()`, since
 * Safari on iOS does not always restyle a `:has()` rule when the panel is added (2026-11-17, the founder's phone: no tab bar).
 */
function useHoldPageOnPhone() {
  useEffect(() => {
    if (isWide()) return;
    const release = holdPage();
    const root = document.documentElement;
    root.setAttribute('data-assistant-open', '');
    return () => {
      release();
      root.removeAttribute('data-assistant-open');
    };
  }, []);
}

export function AssistantPanel({ onClose, focusIn }: { onClose: () => void; focusIn: boolean }) {
  const nav = useNavigate();
  const loc = useLocation();
  const panel = useRef<HTMLElement>(null);
  useHoldPageOnPhone();
  useCloseOnTab(onClose);
  const keyboard = useKeyboardArea();
  // Keyboard: focus goes to the typing box when the person opens it, Tab wraps at its ends, Escape folds it away. The page beside it stays usable.
  // On a phone the typing box is not focused when the panel opens: the tap that opened it would raise the keyboard at once, which covers
  // the tab bar and half the conversation. The panel itself takes focus instead, so the keyboard's and a screen reader's place is inside it.
  const phone = useRef(!isWide()).current;
  useDialogFocus(panel, true, { modal: false, focusIn: focusIn && !phone, onEscape: onClose });
  useEffect(() => {
    if (!focusIn || !phone) return;
    const el = panel.current;
    if (!el || el.contains(document.activeElement)) return;
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }, []);
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const refresh = useRefreshAll();
  const refreshKeys = useRefreshKeys();
  const qc = useQueryClient();
  const { modules, ready } = useModules();
  const date = todayLocal();
  const status = useAuthed(['assistant'], api.assistantStatus);
  // The plan may have changed while the panel was shut (a team grant): look again each time it opens.
  useEffect(() => {
    void qc.invalidateQueries({ queryKey: ['assistant'] });
  }, [qc]);
  const account = status.data?.account;
  const canType = Boolean(status.data?.connected && account && account.plan !== 'none');
  // The model, picked here while models are being tried out. A pick the server no longer offers falls back to its default.
  const picked = useAssistantModel((m) => m.model);
  const setPicked = useAssistantModel((m) => m.setModel);
  const models = status.data?.models ?? [];
  const model = models.find((m) => m.id === picked) ?? models.find((m) => m.id === status.data?.model) ?? models[0] ?? null;

  // The flows offered first are the ones for the screen under the panel.
  const from: TalkOrigin = (['home', 'today', 'tower', 'reviews', 'finance'] as const).find((o) => loc.pathname === ORIGIN[o].to || loc.pathname.startsWith(`${ORIGIN[o].to}/`)) ?? 'other';
  const origin = ORIGIN[from];

  // Kept for the tab, per person, so moving around the app finds the same chat.
  const scope = scopeOf(useMe().data?.user.id);
  const [round, setRound] = useState(0);
  const [log, setLog] = useKept<Msg[]>(scope, 'log', []);
  const [ask, setAsk] = useKept<Ask | null>(scope, 'ask', null);
  const [typing, setTyping] = useKept<Host | null>(scope, 'typing', null);
  const [host, setHost] = useKept<Host>(scope, 'host', origin.host);
  const [multi, setMulti] = useKept<string[]>(scope, 'multi', []);
  const [flow, setFlow] = useKept<Flow | null>(scope, 'flow', null);
  const [talk, setTalk] = useKept<AssistantTurn[]>(scope, 'talk', []);
  const [receipts, setReceipts] = useKept<Record<string, AssistantReceipt>>(scope, 'receipts', {});
  const [thinking, setThinking] = useKept(scope, 'thinking', false);
  // When the running message was sent, so its seconds keep counting while the person moves around the app.
  const [since, setSince] = useKept(scope, 'since', 0);
  // The running message's id, for Stop, and whether Stop was tapped.
  const run = useKeptRef<string | null>(scope, 'run', null);
  const [stopping, setStopping] = useKept(scope, 'stopping', false);
  const ids = useKeptRef(scope, 'ids', 0);
  const timers = useKeptRef<number[]>(scope, 'timers', []);
  const started = useKeptRef(scope, 'started', false);
  const lastHost = useKeptRef<Host | null>(scope, 'lastHost', null);

  const isOn = (keys: string[] | null) => !keys || keys.some((k) => modules.find((m) => m.key === k && m.available && m.on));
  const flowsOn = ALL_FLOWS.filter((f) => isOn(FLOWS[f].needs));

  const clearTimers = () => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  };

  /** The host says a few lines at a typing pace, then the next ask opens. */
  const say = useCallback(
    (h: Host, lines: (string | { node: ReactNode })[], next: Ask | null) => {
      clearTimers();
      setAsk(null);
      setHost(h);
      lastHost.current = h;
      setTyping(lines.length ? h : null);
      let at = reduce ? 0 : 300;
      lines.forEach((line, i) => {
        at += reduce ? 0 : typingTime(line);
        timers.current.push(
          window.setTimeout(() => {
            const id = (ids.current += 1);
            setLog((l) => [...l, typeof line === 'string' ? { id, from: 'bot', host: h, text: line } : { id, from: 'bot', host: h, node: line.node }]);
            if (i === lines.length - 1) {
              setTyping(null);
              setAsk(next);
            }
          }, at),
        );
      });
      if (lines.length === 0) setAsk(next);
    },
    // The scope is part of it: lines written before the account loaded would land in the wrong chat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, scope],
  );

  /** Every answer is written into the chat as your line. */
  const you = (label: string) => {
    const id = (ids.current += 1);
    setLog((l) => [...l, { id, from: 'you', text: label }]);
    setAsk(null);
    setMulti([]);
  };

  // ---- the menu: which flow to begin

  const menu = (first: boolean, all = false) => {
    setFlow(null);
    const list = all ? flowsOn : FIRST[from].filter((f) => flowsOn.includes(f));
    const chips: Chip[] = list.map((f) => ({ label: FLOWS[f].label, value: f, icon: FLOWS[f].icon, blurb: `Shows up on ${FLOWS[f].lands}.` }));
    if (!all) chips.push({ label: 'Something else', value: 'all', icon: 'LayoutList', blurb: 'Every flow the chat can do, with where each one shows up.' });
    chips.push({ label: 'Nothing now, close the chat', value: 'close' });
    const lines = first
      ? [
          `${characterHello(origin.host)} Tap what you want to log and I will put it in the right place. Each one says where it will show up.`,
          canType
            ? 'Or type below to add or change something. Each change shows here with an Undo.'
            : status.data?.connected
              ? 'Typing below to add or change things is part of a plan. The flows are free.'
              : 'Tap a flow to log something.',
        ]
      : all
        ? ['Here is everything I can take in a chat. Pick one.']
        : ['What next?'];
    say(origin.host, lines, {
      kind: 'chips',
      chips,
      more: 'Each flow asks one or two short questions, then saves the answer the same way the screen would. The points and xp are the same too. Close at any time: anything already saved stays saved.',
      pick: (c) => {
        you(c.label);
        if (c.value === 'close') return close();
        if (c.value === 'all') return menu(false, true);
        start(c.value as Flow);
      },
    });
  };

  // Close folds the panel back into its button and keeps the chat, so the next open is where you left it.
  // Start over is what begins it fresh.
  const close = () => onClose();
  const startOver = () => {
    forgetKept(scope);
    setRound((r) => r + 1);
  };

  /** After a save: say where it went, then offer another flow. */
  const done = (f: Flow, lines: string[]) => {
    refresh();
    const meta = FLOWS[f];
    say(meta.host, [...lines, { node: <Landed meta={meta} /> }], {
      kind: 'chips',
      chips: [
        { label: 'Log something else', value: 'more' },
        { label: 'Close the chat', value: 'back' },
      ],
      pick: (c) => {
        you(c.label);
        if (c.value === 'back') close();
        else menu(false);
      },
    });
  };

  /** A save that failed says why and offers the flow again. */
  const failed = (f: Flow, e: unknown) =>
    say(FLOWS[f].host, [`That did not save. ${errorFor(e)}`], {
      kind: 'chips',
      chips: [
        { label: 'Try again', value: 'again' },
        { label: 'Pick another', value: 'menu' },
      ],
      pick: (c) => {
        you(c.label);
        if (c.value === 'again') start(f);
        else menu(false);
      },
    });

  const back = (f: Flow, lines: string[], extra: Chip[] = []) =>
    say(FLOWS[f].host, lines, {
      kind: 'chips',
      chips: [...extra, { label: 'Pick another', value: 'menu' }, { label: 'Close the chat', value: 'back' }],
      pick: (c) => {
        you(c.label);
        if (c.value === 'menu') menu(false);
        else if (c.value === 'back') close();
        else if (c.value.startsWith('/')) nav(c.value);
        else start(c.value as Flow);
      },
    });

  const wait = (f: Flow, text: string) => say(FLOWS[f].host, [], { kind: 'wait', text });
  const form = (f: Flow, lines: string[], render: () => ReactNode, more?: string) => say(FLOWS[f].host, lines, { kind: 'form', render, more });

  // ---- the flows

  const start = async (f: Flow) => {
    setFlow(f);
    const meta = FLOWS[f];
    const intro = meta.host === lastHost.current ? `This goes to ${meta.lands}.` : `${characterHello(meta.host)} This goes to ${meta.lands}.`;
    try {
      if (f === 'checkin' || f === 'spark' || f === 'tick' || f === 'notToDoDay' || f === 'notToDo') {
        wait(f, 'Looking at your day');
        const t = await api.today(date);
        if (f === 'checkin') {
          if (t.checkedIn) return back(f, [intro, `You already checked in today. Day ${t.streak} in a row. Come back tomorrow.`]);
          return say(meta.host, [intro, 'Checking in says you showed up today. It pays 10 xp and 10 points, and fifty bonus points every seventh day in a row.'], {
            kind: 'chips',
            chips: [{ label: 'I showed up today', value: 'yes' }, { label: 'Not yet', value: 'no' }],
            pick: async (c) => {
              you(c.label);
              if (c.value === 'no') return menu(false);
              wait(f, 'Checking you in');
              try {
                const r = await api.checkin(date);
                done(f, [r.alreadyCheckedIn ? 'You were already in.' : `Day ${r.streak}. Plus ${r.awarded} xp and ${r.points} points.${r.streakBonus > 0 ? ' Streak bonus too.' : ''}`]);
              } catch (e) {
                failed(f, e);
              }
            },
          });
        }
        if (f === 'spark') {
          const rel = RELATIONSHIP_BY_KEY[t.spark.relationship];
          if (t.spark.done) return back(f, [intro, `Today's small act is done. ${rel.character} is glowing. A new one comes tomorrow.`]);
          return say(meta.host, [intro, `Today's small act is from ${rel.character}, for ${rel.name.toLowerCase()}: "${t.spark.text}"`, 'It takes two minutes and pays 15 xp. Did you do it?'], {
            kind: 'chips',
            chips: [{ label: 'Done', value: 'yes' }, { label: 'Not yet', value: 'no' }],
            pick: async (c) => {
              you(c.label);
              if (c.value === 'no') return back(f, ['Fine. It waits for you on Daily until tonight.']);
              wait(f, 'Saving');
              try {
                const r = await api.spark(date);
                done(f, [r.alreadyDone ? 'It was already marked.' : `Plus ${r.awarded} xp.`]);
              } catch (e) {
                failed(f, e);
              }
            },
          });
        }
        if (f === 'tick') {
          const now = Date.now();
          const ready = t.tasks.filter((n) => (!n.dueDate || n.dueDate <= date) && (!n.readyAt || Date.parse(n.readyAt) <= now));
          const later = t.tasks.length - ready.length;
          if (!ready.length)
            return back(f, [intro, t.tasks.length ? `None of your ${t.tasks.length} tasks can be ticked yet. A task is ticked on its day, and a new one ten minutes after you write it.` : 'No tasks are waiting. Tasks come from the pillars you set up.'], [{ label: 'Add a task', value: 'task' }]);
          return say(meta.host, [intro, `Pick every task you did. Each one is 20 xp and makes its pyramid stronger.${later ? ` ${later} more cannot be ticked yet, so they are not shown.` : ''}`], {
            kind: 'multi',
            chips: ready.map((n) => ({ label: n.title, value: n.id, blurb: RELATIONSHIP_BY_KEY[n.relationship].name })),
            start: [],
            done: 'Tick these',
            pick: async (picked, label) => {
              you(label);
              wait(f, 'Ticking');
              let xp = 0;
              let capped = false;
              try {
                for (const id of picked) {
                  const r = await api.complete(id, date);
                  xp += r.totalXp;
                  capped ||= r.capped;
                }
                done(f, [`${picked.length} ticked, plus ${xp} xp.${capped ? ' You hit the daily xp limit, so some of it was just for you.' : ''}`]);
              } catch (e) {
                refresh();
                failed(f, e);
              }
            },
          });
        }
        if (f === 'notToDoDay') {
          if (!t.notToDo.length) return back(f, [intro, 'Your not to do list is empty. Add the first thing you want to stay away from.'], [{ label: 'Add to the list', value: 'notToDo' }]);
          return form(f, [intro, 'For each one, did you keep away from it today? A kept day is 5 xp and grows its streak. A slip ends the streak, and that is fine. Honest beats perfect.'], () => (
            <NotToDoDayForm
              items={t.notToDo}
              onSend={async (marks, label) => {
                you(label);
                wait(f, 'Saving today');
                try {
                  let xp = 0;
                  for (const [id, status] of Object.entries(marks)) xp += (await api.notToDoDay(id, date, date, status)).awarded;
                  done(f, [xp ? `Plus ${xp} xp for the kept days.` : 'Saved.']);
                } catch (e) {
                  failed(f, e);
                }
              }}
            />
          ));
        }
        // notToDo
        if (t.notToDo.length >= MAX_NOT_TO_DO) return back(f, [intro, `Your list is full at ${MAX_NOT_TO_DO}. Remove one on Daily to add another.`]);
        return form(f, [intro, 'Name one thing to stay away from, in a few words. You can tie it to a pillar it protects.'], () => (
          <NotToDoForm
            onSend={async (v, label) => {
              you(label);
              wait(f, 'Adding');
              try {
                await api.notToDoAdd(v.title, v.relationship);
                done(f, ['On the list. Mark it each day, kept or slipped.']);
              } catch (e) {
                failed(f, e);
              }
            }}
          />
        ));
      }

      if (f === 'routine') {
        wait(f, 'Finding your routine');
        const s = await api.session(date);
        if (!s.routine) return back(f, [intro, 'You have no routine yet. It comes from the strategy session, which builds it from your real day.'], [{ label: 'Run the strategy session', value: '/session' }]);
        const routine = s.routine;
        return say(meta.host, [intro, 'First, what kind of day is it?'], {
          kind: 'chips',
          chips: [
            { label: 'A general day', value: 'general', blurb: 'Your usual day.' },
            { label: 'An exceptional day', value: 'exceptional', blurb: 'Travel, a shoot, a late night. The lighter plan.' },
          ],
          pick: (c) => {
            you(c.label);
            const dayType = c.value as DayType;
            const steps = (dayType === 'general' ? routine.general : routine.exceptional).find((b) => b.key === 'morning')?.steps ?? [];
            if (!steps.length) return back(f, ['That day has no morning steps to tick.']);
            const already = s.today?.dayType === dayType ? s.today.steps : [];
            setMulti(already);
            say(meta.host, ['Pick every morning step you did. The day counts only when all of them are ticked.'], {
              kind: 'multi',
              chips: steps.map((st) => ({ label: st, value: st })),
              start: already,
              done: 'Save my morning',
              pick: async (picked, label) => {
                you(label);
                wait(f, 'Saving');
                try {
                  const r = await api.markRoutineDay({ date, dayType, steps: picked });
                  done(f, [r.today?.done ? `Morning done. ${r.week.done} of 7 this week.` : `${picked.length} of ${steps.length} ticked. Tick the rest to count the day.`]);
                } catch (e) {
                  failed(f, e);
                }
              },
            });
          },
        });
      }

      if (f === 'task' || f === 'layer') {
        wait(f, 'Looking at your pillars');
        const { nodes } = await api.nodes();
        const active = nodes.filter((n) => n.status === 'active');
        if (f === 'task') {
          const withProjects = RELATIONSHIPS.filter((r) => active.some((n) => n.relationship === r.key && n.kind === 'project'));
          if (!withProjects.length) return back(f, [intro, 'A task hangs under a project, and you have no project yet. Add one to a pyramid first.'], [{ label: 'Add to a pyramid', value: 'layer' }]);
          return say(meta.host, [intro, 'Which pillar is it for? Only pillars with a project are shown, because a task moves a project.'], {
            kind: 'chips',
            chips: withProjects.map((r) => ({ label: r.name, value: r.key })),
            pick: (c) => {
              you(c.label);
              const rel = c.value as RelationshipKey;
              const projects = active.filter((n) => n.relationship === rel && n.kind === 'project');
              form(f, [projects.length === 1 ? `It goes under "${projects[0]!.title}". Name the task and its day. A time and a length put it on your day plan.` : 'Pick the project, name the task and its day. A time and a length put it on your day plan.'], () => (
                <TaskForm
                  projects={projects}
                  today={date}
                  onSend={async (v, label) => {
                    you(label);
                    wait(f, 'Adding the task');
                    try {
                      await api.createNode({ kind: 'task', parentId: v.parentId, relationship: rel, title: v.title, dueDate: v.due || null, dueTime: v.time || null, estimateMin: v.minutes });
                      done(f, [v.due === date ? 'It is on Daily now. You can tick it ten minutes from now, once you have done it.' : `It shows up on Daily on ${prettyDate(v.due)}.`]);
                    } catch (e) {
                      failed(f, e);
                    }
                  }}
                />
              ), 'A task can be ticked only on its day, and only ten minutes after you write it. That wait keeps the xp honest.');
            },
          });
        }
        // layer
        return say(meta.host, [intro, 'Which pillar?'], {
          kind: 'chips',
          chips: RELATIONSHIPS.map((r) => ({ label: r.name, value: r.key })),
          pick: (c) => {
            you(c.label);
            const rel = c.value as RelationshipKey;
            const mine = active.filter((n) => n.relationship === rel);
            const open = KINDS.filter((k) => k !== 'task' && (parentKind(k) === null || mine.some((n) => n.kind === parentKind(k))));
            const shut = KINDS.filter((k) => k !== 'task' && !open.includes(k)).length;
            say(meta.host, [`Which layer? A pyramid is built from the foundation${shut ? ', so a layer shows only once the one before it is there' : ''}.`], {
              kind: 'chips',
              chips: open.map((k) => ({ label: KIND_META[k].label, value: k, blurb: KIND_META[k].hint })),
              more: 'Each choice says what its layer is for. From the top, they run foundation, guiding principle, value goal, goal outcome and project, with tasks under it.',
              pick: (c2) => {
                you(c2.label);
                const kind = c2.value as NodeKind;
                const up = parentKind(kind);
                const parents = up ? mine.filter((n) => n.kind === up) : [];
                form(f, [`Name the ${KIND_META[kind].label.toLowerCase()}. Short is best.`], () => (
                  <LayerForm
                    kind={kind}
                    parents={parents}
                    onSend={async (v, label) => {
                      you(label);
                      wait(f, 'Adding');
                      try {
                        await api.createNode({ kind, parentId: v.parentId, relationship: rel, title: v.title });
                        done(f, [`Added to ${RELATIONSHIP_BY_KEY[rel].name}.${kind === 'project' ? ' Tasks can hang under it now.' : ''}`]);
                      } catch (e) {
                        failed(f, e);
                      }
                    }}
                  />
                ));
              },
            });
          },
        });
      }

      if (f === 'mood') {
        return say(meta.host, [intro, 'How are you feeling right now? One a day. Logging again replaces it.'], {
          kind: 'chips',
          chips: MOODS.map((m) => ({ label: m.name, value: String(m.value), mood: m.value })),
          pick: async (c) => {
            you(c.label);
            wait(f, 'Logging');
            try {
              await api.log('mood', { date, value: Number(c.value) });
              done(f, [Number(c.value) <= 2 ? 'Thank you for saying it. A low day is still a logged day.' : 'Logged.']);
            } catch (e) {
              failed(f, e);
            }
          },
        });
      }
      if (f === 'stress') {
        return say(meta.host, [intro, 'How tense do you feel today?'], {
          kind: 'chips',
          chips: STRESS_LEVELS.map((s, i) => ({ label: s, value: String(i + 1) })),
          pick: async (c) => {
            you(c.label);
            wait(f, 'Logging');
            try {
              await api.log('stress', { date, value: Number(c.value) });
              done(f, [Number(c.value) >= 4 ? 'Logged. Two minutes of slow breathing helps. Mindfulness has a timer.' : 'Logged.']);
            } catch (e) {
              failed(f, e);
            }
          },
        });
      }
      if (f === 'sleep') {
        return form(f, [intro, 'How long did you sleep last night, and how did it feel?'], () => (
          <SleepForm
            onSend={async (v, label) => {
              you(label);
              wait(f, 'Logging');
              try {
                await api.log('sleep', { date, value: v.hours, extra: { quality: v.quality } });
                done(f, ['Logged.']);
              } catch (e) {
                failed(f, e);
              }
            }}
          />
        ));
      }
      if (f === 'mindful' || f === 'move') {
        return say(meta.host, [intro, f === 'mindful' ? 'How many minutes of quiet or breathing?' : 'How many minutes did you move: a walk, a run, a workout?'], {
          kind: 'chips',
          chips: (f === 'mindful' ? [2, 5, 10, 20] : [15, 30, 45, 60]).map((m) => ({ label: `${m} minutes`, value: String(m) })),
          pick: async (c) => {
            you(c.label);
            wait(f, 'Logging');
            try {
              await api.log(f, { date, value: Number(c.value), extra: f === 'mindful' ? { kind: 'chat' } : {} });
              done(f, ['Logged.']);
            } catch (e) {
              failed(f, e);
            }
          },
        });
      }
      if (f === 'journal') {
        return form(f, [intro, 'Write it the way you would say it. Nothing here goes to brands, staff or the leaderboard.'], () => (
          <JournalForm
            onSend={async (v, label) => {
              you(label);
              wait(f, 'Saving');
              try {
                await api.createEntry({ title: v.title, body: v.body, emotion: v.emotion });
                done(f, ['Saved in your journal.']);
              } catch (e) {
                failed(f, e);
              }
            }}
          />
        ));
      }
      if (f === 'review') {
        return say(meta.host, [intro, 'Which kind of review? Each one pulls the numbers for its period from every app you use, and saves them next to your words.'], {
          kind: 'chips',
          chips: PERIOD_KINDS.map((k) => ({ label: PERIOD_META[k].name, value: k, blurb: PERIOD_META[k].blurb })),
          pick: (c) => {
            you(c.label);
            const kind = c.value as PeriodKind;
            const now = periodFor(kind, date);
            const before = periodShift(now, -1);
            say(meta.host, ['Which one?'], {
              kind: 'chips',
              chips: [
                { label: kind === 'day' ? `Today, ${periodLabel(now)}` : `This ${PERIOD_META[kind].short.toLowerCase()}, ${periodLabel(now)}`, value: now.start },
                { label: kind === 'day' ? `The day before, ${periodLabel(before)}` : `The one before, ${periodLabel(before)}`, value: before.start },
              ],
              pick: async (c2) => {
                you(c2.label);
                wait(f, 'Adding up the numbers');
                try {
                  const r = await api.reviews(kind, c2.value);
                  const t = r.templates.find((x) => (r.review ? (r.review.templateId ?? `builtin:${kind}`) === x.id : x.builtIn)) ?? r.templates[0];
                  const s = r.summary.now;
                  const numbers = `For ${periodLabel(r.period)}: ${s.xp} xp, ${s.tasksDone} tasks done, checked in ${s.checkins} of ${s.days} days.`;
                  const write = (prompts: string[], templateId: string | null) =>
                    form(f, [numbers, r.review ? 'You wrote this one before. Your answers are filled in, so change what you like.' : 'Answer what you can. One line each is plenty.'], () => (
                      <ReviewForm
                        prompts={prompts}
                        start={r.review && (r.review.templateId ?? null) === templateId ? r.review : { answers: [], rating: null, highlight: '' }}
                        onSend={async (v, label) => {
                          you(label);
                          wait(f, 'Saving the review');
                          try {
                            await api.saveReview({ kind, date: r.period.start, templateId, answers: v.answers, rating: v.rating, highlight: v.highlight });
                            done(f, ['Saved, with a snapshot of the numbers. A new template or new data never rewrites it.']);
                          } catch (e) {
                            failed(f, e);
                          }
                        }}
                      />
                    ));
                  const custom = r.templates.filter((x) => !x.builtIn && x.kind === kind);
                  if (!custom.length || !t) return write(t?.prompts ?? [], null);
                  say(meta.host, ['You have your own templates for this. Which one?'], {
                    kind: 'chips',
                    chips: r.templates.filter((x) => x.kind === kind).map((x) => ({ label: x.name, value: x.id })),
                    pick: (c3) => {
                      you(c3.label);
                      const chosen = r.templates.find((x) => x.id === c3.value)!;
                      write(r.review && (r.review.templateId ?? `builtin:${kind}`) === chosen.id ? r.review.prompts : chosen.prompts, chosen.builtIn ? null : chosen.id);
                    },
                  });
                } catch (e) {
                  failed(f, e);
                }
              },
            });
          },
        });
      }

      if (f === 'due') {
        return form(f, [intro, 'Who owes whom, how much, and by when. Brands and the leaderboard never see it.'], () => (
          <DueForm
            today={date}
            onSend={async (v, label) => {
              you(label);
              wait(f, 'Noting it');
              try {
                await api.addDue({ direction: v.direction, counterparty: v.counterparty, amountCents: v.cents, dueDate: v.dueDate, note: v.note || undefined });
                done(f, ['Noted. Settle it here or on Finance once the money moves.']);
              } catch (e) {
                failed(f, e);
              }
            }}
          />
        ));
      }
      if (f === 'settle' || f === 'goalAdd') {
        wait(f, 'Looking at Finance');
        const fin = await api.finance();
        if (f === 'settle') {
          const open = fin.dues.filter((d: FinanceDue) => d.status === 'open');
          if (!open.length) return back(f, [intro, 'Nothing is owed either way right now.'], [{ label: 'Note money owed', value: 'due' }]);
          return say(meta.host, [intro, 'Which one is settled? Settling marks it done. It does not move any money.'], {
            kind: 'chips',
            chips: open.map((d: FinanceDue) => ({ label: `${d.direction === 'owed' ? `${d.counterparty} owes you` : `You owe ${d.counterparty}`} ${money(d.amountCents, d.currency)}`, value: d.id })),
            pick: async (c) => {
              you(c.label);
              wait(f, 'Settling');
              try {
                await api.settleDue(c.value, todayLocal());
                done(f, ['Settled.']);
              } catch (e) {
                failed(f, e);
              }
            },
          });
        }
        if (!fin.goals.length) return back(f, [intro, 'You have no money goal yet.'], [{ label: 'Set a money goal', value: 'goal' }]);
        return say(meta.host, [intro, 'Which goal?'], {
          kind: 'chips',
          chips: fin.goals.map((g: FinanceGoal) => ({ label: g.title, value: g.id, blurb: `${money(g.progressCents, fin.currency)} of ${money(g.targetCents, fin.currency)}` })),
          pick: (c) => {
            you(c.label);
            form(f, ['How much goes towards it?'], () => (
              <AmountForm
                send="Add it"
                onSend={async (cents, label) => {
                  you(label);
                  wait(f, 'Adding');
                  try {
                    await api.addToGoal(c.value, cents);
                    done(f, ['Added. Every bit counts.']);
                  } catch (e) {
                    failed(f, e);
                  }
                }}
              />
            ));
          },
        });
      }
      if (f === 'goal') {
        return form(f, [intro, 'Name it, set the amount, and a date if you have one.'], () => (
          <GoalForm
            today={date}
            onSend={async (v, label) => {
              you(label);
              wait(f, 'Setting the goal');
              try {
                await api.addGoal({ title: v.title, kind: v.kind, targetCents: v.cents, deadline: v.deadline });
                done(f, ['Set. Add to it whenever money goes its way.']);
              } catch (e) {
                failed(f, e);
              }
            }}
          />
        ));
      }
      // money
      return form(f, [intro, 'Money in or out, how much, and what for. Brands and the leaderboard never see it.'], () => (
        <MoneyForm
          onSend={async (v, label) => {
            you(label);
            wait(f, 'Adding');
            try {
              await api.addTransaction({ kind: v.kind, amountCents: v.cents, category: v.category, counterparty: v.counterparty || undefined, note: v.note || undefined, date });
              done(f, ['Added to this month.']);
            } catch (e) {
              failed(f, e);
            }
          }}
        />
      ));
    } catch (e) {
      failed(f, e);
    }
  };

  useEffect(() => {
    if (started.current || !ready || status.isPending) return;
    started.current = true;
    menu(true);
    // The first menu opens once the apps and the plan are known; later menus are opened by the answers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, round, status.isPending]);

  /** "Tell me more" says the longer line right away and keeps the question, and anything already ticked. */
  const tellMore = (more: string) => {
    const id = (ids.current += 1);
    setLog((l) => [...l, { id, from: 'bot', host, text: more }]);
    setAsk((a) => (a && a.kind !== 'wait' ? { ...a, more: undefined } : a));
  };


  /**
   * A typed line. With a plan it goes to the model, which acts through the app's own routes and answers with what
   * it changed. Without one, a question about a word still gets the plain answer, and anything else gets the plan
   * card. The line is written into the chat as yours either way.
   */
  const send = async (text: string) => {
    clearTimers();
    setFlow(null);
    you(text);
    if (!canType) {
      const answers = isQuestion(text) ? explainTyped(text) : [];
      if (answers.length) return say('bumling', answers, null);
      if (!status.data?.connected) return say('bumling', ['Typing to me is not switched on here yet, because no AI model is connected. You can tap one of the flows instead. They are free and work now.'], null);
      return say('bumling', ['I can do that for you with a plan. Typing to me is part of one; the flows here stay free.', { node: <PlanCard reason="plan" /> }], null);
    }
    // Each earlier reply says what it did as things stand now, so an Undo since then is not news to the model.
    const now = (t: AssistantTurn): AssistantTurn => {
      if (t.role !== 'assistant' || !t.actions?.length) return t;
      const rows = t.actions.map((id) => receipts[id]).filter((r): r is AssistantReceipt => Boolean(r));
      return rows.length ? { ...t, note: rows.map((r) => `${r.status} ${r.tool}: ${r.label}`).join('; ') } : t;
    };
    const before = talk;
    const turns: AssistantTurn[] = [...talk.map(now), { role: 'user' as const, text }].slice(-40);
    setTalk(turns);
    setThinking(true);
    setSince(Date.now());
    setStopping(false);
    setTyping('bumling');
    const runId = crypto.randomUUID();
    run.current = runId;
    const line = (m: Omit<Msg, 'id'>): Msg => ({ ...m, id: (ids.current += 1) });
    try {
      const r = await api.assistantSend({ messages: turns, runId, context: { path: loc.pathname, date: todayLocal(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }, ...(model ? { model: model.id } : {}) });
      // What the reply read goes with it, so the server can hold its words back from a later message once a table is shut to AI chat.
      setTalk((t) => [...t, { role: 'assistant' as const, text: r.text, note: r.note, actions: r.receipts.map((x) => x.id), reads: r.reads ?? [] }].slice(-40));
      setReceipts((m) => ({ ...m, ...Object.fromEntries(r.receipts.map((x) => [x.id, x])) }));
      refreshKeys(r.receipts.flatMap((x) => x.refresh));
      setLog((l) => [
        ...l,
        line({ from: 'bot', host: 'bumling', node: <ModelReply text={r.text} model={r.model} /> }),
        ...(r.receipts.length ? [line({ from: 'bot', host: 'bumling', node: <Receipts scope={scope} ids={r.receipts.map((x) => x.id)} /> })] : []),
        ...(r.stopped === 'credits' ? [line({ from: 'bot', host: 'bumling', node: <PlanCard reason="credits" /> })] : []),
      ]);
    } catch (e) {
      // Nothing was done, so the line is not kept for the model either.
      setTalk(before);
      const paywall = e instanceof ApiError ? (e.data.paywall as AssistantPaywall | undefined) : undefined;
      setLog((l) => [
        ...l,
        line({ from: 'bot', host: 'bumling', text: paywall ? errorFor(e) : `That did not go through. ${errorFor(e)}` }),
        ...(paywall ? [line({ from: 'bot', host: 'bumling', node: <PlanCard reason={paywall} /> })] : []),
      ]);
    } finally {
      setTyping(null);
      setThinking(false);
      setStopping(false);
      run.current = null;
      refreshKeys([]);
    }
  };

  /**
   * Stop the message on its way. The request is not cut off: the server ends before its next model call or tool and
   * answers with whatever it had already done, each with its Undo, so nothing done goes unseen.
   */
  const stop = () => {
    const id = run.current;
    if (!id || stopping) return;
    setStopping(true);
    setLog((l) => [...l, { id: (ids.current += 1), from: 'bot', host: 'bumling', text: 'Stopping after this step. Anything already done stays, with an Undo.' }]);
    void api.assistantStop(id).catch(() => setStopping(false));
  };

  // The conversation scrolls in its own box. Each new turn is lifted to the top of it, and the last turn is at
  // least as tall as the box so the lift always has room.
  const lastTurn = useRef<HTMLElement>(null);
  const [room, setRoom] = useState(240);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setRoom(el.clientHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useChatMotion({ count: countTurns(log), lines: log.length, lastTurn, root: box, scroller: box });

  // The panel rises out of its button.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (reduce) gsap.set(el, { opacity: 1, y: 0 });
    else gsap.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' });
  }, [reduce]);

  // On a phone the panel fills the window (app.css, `.assistant-frame`); on a laptop the md: classes place the card. While a phone's
  // keyboard is up this effect holds it to exactly the visible area instead (useKeyboardArea).
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (keyboard) {
      // The frame takes exactly the visible area; the keyboard covers the home indicator, so no room is kept for it.
      el.style.top = `${keyboard.top}px`;
      el.style.height = `${keyboard.height}px`;
      el.style.bottom = 'auto';
      el.style.zIndex = '50';
      el.style.paddingBottom = '0px';
      return () => {
        el.style.top = '';
        el.style.height = '';
        el.style.bottom = '';
        el.style.zIndex = '';
        el.style.paddingBottom = '';
      };
    }
    // Otherwise the card keeps the tab bar's own height clear at the foot (app.css, `--assistant-floor`), whatever height the bar has.
    const bar = document.querySelector<HTMLElement>('nav[data-tabbar]');
    if (!bar) return;
    const place = () => {
      const h = getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0;
      el.style.setProperty('--assistant-floor', `${h}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(bar);
    window.addEventListener('resize', place);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', place);
      el.style.removeProperty('--assistant-floor');
    };
  }, [keyboard]);

  // The small link is only for asks that do not already offer the list as a choice.
  const offersMenu = Boolean(ask && ask.kind === 'chips' && ask.chips.some((c) => c.value === 'menu' || c.value === 'more' || c.value === 'all'));
  const showMenuLink = log.length > 2 && !offersMenu;
  const answer = (() => {
    if (!ask) {
      if (log.length < 2 || typing) return null;
      return (
        <ChatLinks
          items={[
            {
              label: 'Show the flows',
              onClick: () => {
                you('Show the flows');
                menu(false);
              },
            },
          ]}
        />
      );
    }
    if (ask.kind === 'wait') {
      return (
        <p role="status" className="m-0 text-subhead text-ink-soft">
          {ask.text}
        </p>
      );
    }
    const body =
      ask.kind === 'chips' ? (
        <ChoiceChips choices={ask.chips} onPick={(c) => ask.pick(c)} />
      ) : ask.kind === 'multi' ? (
        <ChoiceGroups groups={[{ choices: ask.chips }]} picked={multi} onPicked={setMulti} done={ask.done} onDone={(values, labels) => ask.pick(values, labels.join(', '))} />
      ) : (
        <div data-form>{ask.render()}</div>
      );
    const links = [
      ...(ask.more ? [{ label: 'Tell me more', onClick: () => tellMore(ask.more!) }] : []),
      ...(showMenuLink
        ? [
            {
              label: 'Pick another',
              onClick: () => {
                you('Pick another');
                menu(false);
              },
            },
          ]
        : []),
    ];
    return (
      <>
        {body}
        <ChatLinks items={links} />
      </>
    );
  })();

  const credits = !status.data ? '' : !status.data.connected ? 'Tap a flow to log something' : !account || account.plan === 'none' ? 'Typing needs a plan' : `${account.planName} · ${formatCount(account.total)} credits left`;
  // The header's one line (2026-11-17, the founder: the name and the credits on the Close's line): the whole words where the row has room,
  // the credits alone where it is tighter, and cut with an ellipsis only past that, the whole words kept in its title.
  const line = flow ? FLOWS[flow].label : credits;
  const lineShort = !flow && account && account.plan !== 'none' && status.data?.connected ? `${formatCount(account.total)} credits` : line;

  return (
    <section
      ref={panel}
      aria-label={`Bumling AI assistant, with ${who(host)}`}
      data-assistant-panel=""
      // Escape folds the panel only while focus is inside it (useDialogFocus, 2026-11-29), so a click on its words or on a button that a
      // browser does not focus (Safari) leaves focus on the panel itself, never on the page. Never a Tab stop of its own.
      tabIndex={-1}
      // On a phone the panel fills the window, its Close in its header; on a laptop it is the 400px card in the corner, its Close in the
      // rail on its left. This frame is where it sits and what moves.
      className="assistant-frame dialog-frame fixed z-40 h-auto focus-visible:outline-none md:inset-x-auto md:top-auto md:right-md md:bottom-md md:h-[min(640px,calc(100dvh-32px))] md:w-[400px]"
    >
      <div className="dialog-rail">
        <CloseButton onClose={onClose} />
      </div>
      {/* The card, on a fill with nothing showing through (the card colour laid over the page's own base). */}
      <div className="flex h-full flex-col overflow-hidden rounded-none border-0 border-line shadow-none [background:linear-gradient(var(--card-strong),var(--card-strong)),var(--page-base-a)] md:rounded-card md:border-2 md:bg-card-strong md:shadow-toy-soft">
      <header className="flex shrink-0 items-center gap-xs border-b-2 border-line py-xs pr-sm pl-md">
        {/* The name and its line share the Close's line: the name whole, the line after it as long as the row allows. */}
        <div className="@container flex min-h-[44px] min-w-0 flex-1 items-center">
          <p className="m-0 flex min-w-0 items-baseline gap-xs" title={line || undefined}>
            <span className="shrink-0 whitespace-nowrap text-subhead font-semibold">Bumling AI assistant</span>
            {line && (
              <span className="min-w-0 truncate text-caption text-ink-soft">
                {lineShort === line ? (
                  line
                ) : (
                  <>
                    <span className="@[23rem]:hidden">{lineShort}</span>
                    <span className="hidden @[23rem]:inline">{line}</span>
                  </>
                )}
              </span>
            )}
          </p>
        </div>
        {log.length > 2 && <StartOver onConfirm={startOver} />}
        {/* A phone's Close is in the header, since the panel fills the window; a laptop's is in the rail beside the card. */}
        <span className="md:hidden">
          <CloseButton onClose={onClose} />
        </span>
      </header>
      {/* With a phone's keyboard up on a short screen, the model picker steps aside so the conversation keeps its room. */}
      {status.data?.connected && models.length > 1 && model && !(keyboard && keyboard.height < 420) && (
        <ModelPicker models={models} model={model} onPick={setPicked} disabled={thinking} note={`${!canType ? 'Needs a plan. ' : ''}${model.private ? 'Keeps nothing you send.' : 'May keep what you type, so your journal stays out.'}`} />
      )}
      <div ref={box} className="min-h-0 flex-1 overflow-y-auto px-md" aria-live="polite">
        <ChatTurns log={log} typing={typing} answer={answer} answerKey={`${log.filter((m) => m.from === 'you').length}:${ask?.kind ?? ''}`} room={`${room}px`} lastTurn={lastTurn} typingStatus={thinking ? <WorkingLine key={since} label={stopping ? 'Bumling is stopping' : 'Bumling is working'} phrases={stopping ? ['Stopping after this step'] : WORKING_PHRASES} since={since || undefined} /> : undefined} />
      </div>
      <div className="shrink-0 border-t-2 border-line p-xs">
        <ChatComposer placeholder={canType ? 'Add or change something' : status.data?.connected ? 'Needs a plan' : 'Ask what something means'} onStop={thinking ? stop : undefined} stopping={stopping} onSend={(t) => void send(t)} disabled={thinking || ask?.kind === 'wait'} maxLength={2000} />
      </div>
      </div>
    </section>
  );
}
