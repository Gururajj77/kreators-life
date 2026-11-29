import {
  affirmationFor,
  BREATHING,
  CONTRACT_MIN_DAYS_DEFAULT,
  DEFAULT_REAL_DAY,
  DRIVES,
  FEAR_OPTIONS,
  firstQuestionId,
  idealDayMoves,
  KIND_META,
  taskPaceLine,
  LIFE_AREA_ORDER,
  LIFE_AREAS,
  MANTRAS,
  mantraLine,
  MODULES,
  OWN_MANTRA_MAX,
  INSECURITY_WEIGHTS,
  weightWord,
  MAX_FEARS,
  MAX_INSECURITIES,
  nextQuestionId,
  PENALTIES,
  pickFocus,
  parseAway,
  parseIdealDay,
  priorityOrder,
  QUESTION_BY_ID,
  RELATIONSHIP_BY_KEY,
  RELATIONSHIPS,
  awayPlacement,
  routineFor,
  type Contract,
  type Drives,
  type Fear,
  type IdealDay,
  type Insecurity,
  type LadderPicks,
  type LifeAreaKey,
  type NodeKind,
  type OnboardingResponse,
  type Placement,
  type Practices,
  type RealDay,
  type RelationshipKey,
  type Host,
  type IconName,
  type Question,
  characterHello,
  LIVE_CALL_CENTS,
  money,
  PAYMENTS_LIVE,
  PLAN_CURRENCY,
} from '@kreators/shared';
import {
  applyExamples,
  AREA_HOME,
  areaSuggestions,
  examplesNeeded,
  levelAbove,
  parseAreaInputs,
  parseExamples,
  parseScale,
  picksFromScale,
  placementsFromScale,
  problemRelationships,
  rankWord,
  ranksInOrder,
  scaleFromPlacements,
  suggestedFocus,
  workOrder,
  type AreaInputs,
  type ExampleAnswers,
  type ExampleLevelKey,
  type LifePlanView,
  type ProblemRelationship,
  type ScaleAnswers,
} from '@kreators/shared/lifePlan';
import { levelLineFor } from '@kreators/shared/levelLines';
import { ladderOptions, projectTasks, type LadderChoice } from '@kreators/shared/ladderChoices';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { AccountForm } from '../components/AccountFormFull';
import { ProfileCard } from '../components/ProfileCard';
import { AppIcon } from '../components/AppIcon';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ErrorLine } from '../components/ErrorLine';
import { Fold } from '../components/Fold';
import { Toggle } from '../components/Toggle';
import { ConsciousnessMap, PlacementChart } from '../components/LifeMap';
import { Pyramid } from '../components/Pyramid';
import { payForCall } from '../components/LiveCall';
import { ChatActions, ChatLinks, ChatScreen, ChoiceChips, ChoiceGroups, chip, typingTime } from '../components/Chat';
import { AreaCard } from '../components/session/AreaCard';
import { ScaleWalk } from '../components/session/ScaleWalk';
import { ExampleCheck } from '../components/session/ExampleCheck';
import { DaysForm } from '../components/session/DaysForm';
import { api, errorText } from '../lib/api';
import { FIELD } from '../lib/ui';
import { todayLocal, clockOf, longDate } from '../lib/date';
import { useAuthed, useMe, useRefreshAll } from '../lib/queries';
import { useModules } from '../lib/modules';
import { useSession } from '../lib/store';
import { explainTyped } from '../lib/explain';
import { forgetKept, useKept, useKeptRef } from '../lib/kept';
import { evenGrid, evenTile } from '../lib/bento';

// ---------------------------------------------------------------------------
// The hosts. Bumling, the app's own guide, runs every part no one of the seven owns (the frame, the areas, the map and the plan);
// Lumen, guide to faith, the practices; each focus pillar's own questions are asked by its character.
// ---------------------------------------------------------------------------

/**
 * The parts the header names and the progress bar counts, in the new order of 2026-11-29 (the founder's life plan): the account when there
 * is none, the areas (the frame opens it), the map (the scale walked once, what needs work, the example checks and what gets in the way), the
 * two days (the last and the ideal), the focus, the routine and practices, the contract, the pillars and what comes next. The header shows a
 * name and a bar, never "part 3 of 9".
 */
const PARTS = ['account', 'areas', 'map', 'day', 'focus', 'plan', 'contract', 'pillars', 'done'] as const;
type Part = (typeof PARTS)[number];
const PART_NAME: Record<Part, string> = {
  account: 'Your account',
  areas: 'Your areas',
  map: 'Your map',
  day: 'Your days',
  focus: 'Your focus',
  plan: 'Routine and practices',
  contract: 'Your plan',
  pillars: 'Your pillars',
  done: 'What comes next',
};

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
/** A chip with a blurb is drawn as a card, the way the card flow drew it; without one it is a pill. */
type Chip = { label: string; value: string; icon?: IconName; blurb?: string };
/** What a card sends: a few words of a form, or the typed value of one of the session cards (components/session), with your line for the chat. */
type Send = (value: unknown, label: string) => void;
type Ask =
  | { kind: 'chips'; chips: Chip[]; more?: string }
  | { kind: 'multi'; chips: Chip[]; min: number; max?: number; done: string; more?: string }
  | { kind: 'form'; render: (send: Send) => ReactNode; more?: string }
  | { kind: 'wait'; text: string };

/** One relationship placed high whose three examples the map asks about. */
type ExampleAsk = { relationship: RelationshipKey; key: ExampleLevelKey };
type Stage =
  | { part: 'account' }
  | { part: 'hello' }
  | { part: 'areas' }
  | { part: 'scale' }
  | { part: 'needs' }
  | { part: 'examples'; checks: ExampleAsk[] }
  | { part: 'way' }
  | { part: 'day' }
  | { part: 'focus' }
  | { part: 'plan'; sub: 'routine' | 'practices' }
  | { part: 'contract' }
  | { part: 'pillars'; id: string; history: string[]; own?: boolean }
  | { part: 'steps' }
  | { part: 'done' };
/** Which named part each stage belongs to. */
const PART_OF: Record<Stage['part'], Part> = { account: 'account', hello: 'areas', areas: 'areas', scale: 'map', needs: 'map', examples: 'map', way: 'map', day: 'day', focus: 'focus', plan: 'plan', contract: 'contract', pillars: 'pillars', steps: 'pillars', done: 'done' };

interface Data {
  /** What matters most and how hard each area is (`AreaInputs`), or null before the areas card. */
  areas: AreaInputs | null;
  /** The map walked once: each feeling with the relationships where it shows up. */
  scale: ScaleAnswers;
  /** Each relationship's core and floor, from the scale (a relationship with no tick has none), with the examples applied. */
  placements: Partial<Record<RelationshipKey, Placement>>;
  /** Love, teachers or faith set aside as not part of life right now: placed at Neutrality, left out of the focus. */
  away: RelationshipKey[];
  /** How often each high claim's three examples happen. */
  examples: ExampleAnswers;
  fears: Fear[];
  insecurities: Insecurity[];
  /** The last day as it went: the routine starts from it. */
  realDay: RealDay;
  /** The day the person would like to keep: the weekly ramp moves toward it. */
  idealDay: IdealDay | null;
  focus: RelationshipKey[];
  practices: Practices;
  contract: Pick<Contract, 'minDays' | 'checkinTime' | 'penalty' | 'signedName'>;
  answers: Record<string, number>;
  picks: LadderPicks;
  result: OnboardingResponse | null;
  /** The life plan the server answered with the check, or read again for What comes next (GET /session?plan=1). */
  plan: LifePlanView | null;
}
const EMPTY: Data = {
  areas: null,
  scale: {},
  placements: {},
  away: [],
  examples: {},
  fears: [],
  insecurities: [],
  realDay: DEFAULT_REAL_DAY,
  idealDay: null,
  focus: [],
  practices: { mantra: 'none', breathing: 'box', affirmation: '', reading: '' },
  contract: { minDays: CONTRACT_MIN_DAYS_DEFAULT, checkinTime: '21:00', penalty: 'streak', signedName: '' },
  answers: {},
  picks: {},
  result: null,
  plan: null,
};
interface Chat {
  log: Msg[];
  stage: Stage;
  data: Data;
  ask: Ask | null;
}
/**
 * Whether a kept chat is one this version of the session can carry on. A chat kept in the tab from before the new order (its part gone, like
 * the old scorecard or the map walked one relationship at a time, or its answers in the old shape) is started again cleanly, never read half.
 */
const KNOWN_PARTS = new Set<string>(Object.keys(PART_OF));
function fitsNow(c: Chat | null | undefined): c is Chat {
  if (!c || !Array.isArray(c.log) || !c.stage || !KNOWN_PARTS.has(c.stage.part)) return false;
  const d = c.data as Partial<Data> | undefined;
  return Boolean(d && typeof d === 'object' && d.scale && typeof d.scale === 'object' && 'plan' in d && 'idealDay' in d && Array.isArray(d.away));
}
const FRESH_CHAT: Chat = { log: [], stage: { part: 'hello' }, data: EMPTY, ask: null };

const who = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].character;
/** A pillar's name as it reads in a sentence, in quotes so a name like “With the divine” reads right. */
const pillar = (k: RelationshipKey) => `“${RELATIONSHIP_BY_KEY[k].name}”`;
const listOf = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'] as const;
const cap = (x: string) => (x ? x[0]!.toUpperCase() + x.slice(1) : x);
/** The last step: open Pillars, or add your interests to your profile first. */
const DONE_CHIPS: Chip[] = [
  { label: 'Open my pillars', value: 'go' },
  { label: 'Add my interests', value: 'profile' },
];
/** How a host introduces itself: its name and what it looks after. */
const hello = characterHello;
const placedOf = (d: Data) => RELATIONSHIPS.map((r) => d.placements[r.key]).filter((p): p is Placement => Boolean(p));
/** The placements as the chat keeps them, by relationship. */
const byRelationship = (list: readonly Placement[]) => Object.fromEntries(list.map((p) => [p.relationship, { relationship: p.relationship, core: p.core, floor: p.floor, evidence: p.evidence }])) as Partial<Record<RelationshipKey, Placement>>;
/**
 * The placements a scale gives, with every pillar set aside at Neutrality and the examples applied by the server's own rule (`applyExamples`:
 * two of three happening keep a high placement's evidence line, fewer leave none, so `placementFlags` holds it at Acceptance). The server
 * works them out again from the same answers; these only draw the chat until its answer comes.
 */
function placementsOf(scale: ScaleAnswers, away: readonly RelationshipKey[], examples: ExampleAnswers | null = null): Partial<Record<RelationshipKey, Placement>> {
  const out: Partial<Record<RelationshipKey, Placement>> = {};
  for (const p of applyExamples(placementsFromScale(scale).filter((x) => !away.includes(x.relationship)), examples)) out[p.relationship] = p;
  for (const k of away) out[k] = awayPlacement(k);
  return out;
}
/**
 * Every relationship below Courage on this map (any number), lowest first, before the server has the whole check. No area ranks here
 * (2026-11-29, the fixer's review): the server ranks the areas with what the person logged too (`liveSignals`), so a rank worked out on the
 * device could name another first area than What comes next does later in the same chat.
 */
function problemsOf(d: Data): ProblemRelationship[] {
  return problemRelationships(placedOf(d), { picks: picksFromScale(d.scale), insecurities: d.insecurities, away: d.away });
}
const card = (on: boolean) => `toy toy-flat w-full rounded-tile border-2 p-sm text-left ${on ? 'border-ink bg-card' : 'border-line bg-card'}`;

// ---------------------------------------------------------------------------
// The cards. Each is one part answered in one go, drawn the way the card flow drew it.
// ---------------------------------------------------------------------------

/** The frame: the five areas of life in their one order, each holding up the next, then the seven relationships. */
function FrameCard() {
  return (
    <div>
      <p className="m-0 text-eyebrow uppercase text-ink-soft">The five areas</p>
      <ol className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {LIFE_AREA_ORDER.map((a) => (
          <li key={a} data-pillar={LIFE_AREAS[a].relationship} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
            <span aria-hidden="true" className="flex size-[36px] shrink-0 items-center justify-center rounded-pill" style={{ background: `var(--soft-${LIFE_AREAS[a].relationship})` }}>
              <AppIcon name={LIFE_AREAS[a].icon} size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-card-title">{LIFE_AREAS[a].name}</span>
              <span className="block text-card-note text-ink-soft">{LIFE_AREAS[a].blurb}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-md m-0 text-eyebrow uppercase text-ink-soft">The seven relationships</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {RELATIONSHIPS.map((r) => (
          <li key={r.key} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
            <Avatar relationship={r.key} size={36} decorative still />
            <span className="min-w-0 flex-1">
              <span className="block text-card-title">
                {r.name} <span className="text-ink-soft">· {r.character}</span>
              </span>
              <span className="block text-card-note text-ink-soft">{coversLine(r)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The whole scale the map comes from, folded so the card stays light. Feelings are picked by name; the numbers only show the order. */
function MapPicture() {
  return (
    <Fold title="See the whole map">
      <p className="m-0 mb-xs text-subhead text-ink-soft">From Shame at the bottom to Full Consciousness at the top.</p>
      <ConsciousnessMap />
    </Fold>
  );
}

/** An answer of your own: a short line, or back to the choices. */
function OwnAnswerCard({ foundation, onSend }: { foundation: boolean; onSend: Send }) {
  const [text, setText] = useState('');
  return (
    <div className="rounded-tile bg-card p-sm shadow-toy-soft">
      <label className="block">
        <span className="block text-subhead font-semibold">{foundation ? 'Your foundation' : 'Your answer'}</span>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder={foundation ? 'Like: Sunday lunch with family, every week' : 'In a few words'} className={FIELD} />
      </label>
      <ChatActions full skip="Go back" onSkip={() => onSend({ back: '1' }, 'Go back to the choices')} next="Use my words" ready={text.trim().length > 1} onNext={() => onSend({ text: text.trim() }, text.trim())} />
    </div>
  );
}

/** Your own answer to a question in the pillars part counts as the choice nearest the middle, two points. */
const ownValue = (q: Question) => {
  const opts = q.options ?? [];
  let best = 0;
  opts.forEach((o, i) => {
    if (Math.abs((o.points ?? 0) - 2) < Math.abs((opts[best]?.points ?? 0) - 2)) best = i;
  });
  return best;
};

/** What a relationship covers, said under its name. */
const coversLine = (r: (typeof RELATIONSHIPS)[number]) => (r.key === 'self' ? 'Your body, your health and your mind.' : r.key === 'servant_leader' ? 'Your work, your money and your time.' : r.question);

/**
 * What needs work: every relationship below Courage (any number), why, and what the next step up looks like there, one feeling higher on the
 * map, in that relationship's own words (`LEVEL_LINES`).
 */
function NeedsCard({ problems }: { problems: ProblemRelationship[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-xs p-0">
      {problems.map((p) => {
        const up = levelAbove(p.floor);
        return (
          <li key={p.relationship} data-pillar={p.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <div className="flex items-start gap-sm">
              <Avatar relationship={p.relationship} size={36} decorative still />
              <span className="min-w-0 flex-1">
                <span className="block text-card-title">{RELATIONSHIP_BY_KEY[p.relationship].name}</span>
                <span className="block text-card-note text-ink-soft">{p.reason}</span>
              </span>
            </div>
            {up && (
              <p className="mt-xs m-0 rounded-tile bg-paper p-sm text-subhead">
                <span className="font-semibold">Next step up: {up.name}.</span> <span className="text-ink-soft">“{levelLineFor(p.relationship, up.value) ?? up.sounds}”</span>
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Fears and insecurities in one card: pick, add your own, say where each sits and whether it drives you. */
function WayForm({ onSend }: { onSend: Send }) {
  const [fears, setFears] = useState<Fear[]>([]);
  const [own, setOwn] = useState('');
  const [ins, setIns] = useState<Insecurity[]>([{ text: '', weight: 5, relationship: 'self' }]);
  const has = (t: string) => fears.some((f) => f.text === t);
  const toggle = (t: string) => setFears((f) => (has(t) ? f.filter((x) => x.text !== t) : f.length < MAX_FEARS ? [...f, { text: t, relationship: 'self', drives: 'sometimes' }] : f));
  const addOwn = () => {
    const t = own.trim();
    if (t && !has(t) && fears.length < MAX_FEARS) setFears([...fears, { text: t, relationship: 'self', drives: 'sometimes' }]);
    setOwn('');
  };
  const pillarSelect = (value: RelationshipKey, onChange: (k: RelationshipKey) => void, label: string) => (
    <label className="block text-caption text-ink-soft">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as RelationshipKey)} className={FIELD}>
        {RELATIONSHIPS.map((r) => (
          <option key={r.key} value={r.key}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  );
  const kept = ins.filter((i) => i.text.trim());
  return (
    <div>
      <p className="m-0 text-subhead">Fears. What shows up when you are about to act?</p>
      <div className="mt-xs flex flex-wrap gap-xs">
        {FEAR_OPTIONS.map((f) => (
          <button key={f} type="button" aria-pressed={has(f)} className={chip(has(f))} onClick={() => toggle(f)}>
            {f}
          </button>
        ))}
      </div>
      <div className="mt-xs flex gap-xs">
        <input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={120} placeholder="Or your own words" aria-label="A fear, in your own words" className="min-w-0 flex-1 rounded-tile border-2 border-line bg-paper px-sm py-sm text-body" onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); addOwn(); } }} />
        <Button type="button" variant="outline" onClick={addOwn} disabled={!own.trim()}>
          Add
        </Button>
      </div>
      {fears.length > 0 && (
        <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
          {fears.map((f, i) => (
            <li key={f.text} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <p className="m-0 text-subhead">{f.text}</p>
              <div className="grid gap-xs md:grid-cols-2">
                {pillarSelect(f.relationship, (k) => setFears(fears.map((x, j) => (j === i ? { ...x, relationship: k } : x))), 'Pulls down')}
                <label className="block text-caption text-ink-soft">
                  Drives your decisions?
                  <select value={f.drives} onChange={(e) => setFears(fears.map((x, j) => (j === i ? { ...x, drives: e.target.value as Drives } : x)))} className={FIELD}>
                    {DRIVES.map((d) => (
                      <option key={d} value={d}>
                        {d === 'yes' ? 'Yes, often' : d === 'sometimes' ? 'Sometimes' : 'Not really'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-md m-0 text-subhead">Insecurities. What do you worry people see?</p>
      <p className="mt-xs m-0 text-caption text-ink-soft">Common ones: being awkward around people, looks, little experience with relationships, overthinking. Leave it empty if nothing comes.</p>
      <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
        {ins.map((it, i) => (
          <li key={i} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <input value={it.text} onChange={(e) => setIns(ins.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} maxLength={120} placeholder="In a few words" aria-label={`Insecurity ${i + 1}, in a few words`} className="w-full rounded-tile border-2 border-line bg-paper px-sm py-sm text-body" />
            {it.text.trim() && (
              <div className="grid gap-xs md:grid-cols-2">
                <div className="block text-caption text-ink-soft">
                  How heavy does it feel?
                  <span className="mt-xs flex flex-wrap gap-xs" role="group" aria-label="How heavy it feels">
                    {INSECURITY_WEIGHTS.map((w) => (
                      <button key={w.weight} type="button" aria-pressed={weightWord(it.weight) === w.name} className={chip(weightWord(it.weight) === w.name)} onClick={() => setIns(ins.map((x, j) => (j === i ? { ...x, weight: w.weight } : x)))}>
                        {w.name}
                      </button>
                    ))}
                  </span>
                </div>
                {pillarSelect(it.relationship, (k) => setIns(ins.map((x, j) => (j === i ? { ...x, relationship: k } : x))), 'Sits in')}
              </div>
            )}
          </li>
        ))}
      </ul>
      {ins.length < MAX_INSECURITIES && kept.length === ins.length && (
        <button type="button" onClick={() => setIns([...ins, { text: '', weight: 5, relationship: 'self' }])} className="mt-xs text-subhead text-ink-soft underline underline-offset-4">
          Add one more
        </button>
      )}
      <ChatActions full next="That is what gets in the way" onNext={() => onSend({ fears: JSON.stringify(fears), insecurities: JSON.stringify(kept.map((i) => ({ ...i, text: i.text.trim() }))) }, [fears.length ? `Fears: ${fears.map((f) => f.text).join(', ')}` : 'No fears named', kept.length ? `Insecurities: ${kept.map((i) => i.text.trim()).join(', ')}` : 'no insecurities named'].join('. '))} />
    </div>
  );
}

function RoutineCard({ data }: { data: Data }) {
  const [dayType, setDayType] = useState<'general' | 'exceptional'>('general');
  // Built from the last day as it went; the weekly ramp then moves it toward the ideal day.
  const routine = routineFor(data.realDay, 0, data.focus, placedOf(data), data.idealDay);
  const blocks = dayType === 'general' ? routine.general : routine.exceptional;
  return (
    <div>
      <div className="flex gap-xs">
        {(['general', 'exceptional'] as const).map((d) => (
          <button key={d} type="button" aria-pressed={dayType === d} className={chip(dayType === d)} onClick={() => setDayType(d)}>
            {d === 'general' ? 'A normal day' : 'An exceptional day'}
          </button>
        ))}
      </div>
      <ol className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
        {blocks.map((b) => (
          <li key={b.key} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <p className="m-0 flex items-center justify-between text-headline">
              <span>{b.name}</span>
              <span className="text-caption text-ink-soft">
                {clockOf(b.start)} to {clockOf(b.end)}
              </span>
            </p>
            {b.steps.length > 0 && (
              <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0 text-subhead">
                {b.steps.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            )}
            <p className="mt-xs m-0 text-caption text-ink-soft">{b.note}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PracticesForm({ focus, onSend }: { focus: RelationshipKey[]; onSend: Send }) {
  const [p, setP] = useState<Practices>({ mantra: 'none', ownMantra: '', breathing: 'box', affirmation: affirmationFor(focus), reading: '' });
  const option = (m: (typeof MANTRAS)[number]) => (
    <button type="button" aria-pressed={p.mantra === m.key} onClick={() => setP({ ...p, mantra: m.key })} className={`${card(p.mantra === m.key)} h-full`}>
      <span className="block text-card-title">{m.name}</span>
      <span className="block text-card-note text-ink-soft">{m.blurb}</span>
    </button>
  );
  const own = p.mantra === 'own';
  return (
    <div>
      <p className="m-0 text-subhead font-semibold">Mantra, five to ten minutes</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {MANTRAS.filter((m) => m.key !== 'own' && m.key !== 'none').map((m) => (
          <li key={m.key}>{option(m)}</li>
        ))}
        {/* Your own words on the left, none yet on the right. */}
        <li className="grid grid-cols-2 gap-xs">
          {MANTRAS.filter((m) => m.key === 'own' || m.key === 'none').map((m) => (
            <span key={m.key}>{option(m)}</span>
          ))}
        </li>
      </ul>
      {own && (
        <label className="mt-xs block">
          <span className="block text-subhead font-semibold">Your mantra</span>
          <input value={p.ownMantra ?? ''} onChange={(e) => setP({ ...p, ownMantra: e.target.value })} maxLength={OWN_MANTRA_MAX} placeholder="The words you want to repeat" className={FIELD} />
        </label>
      )}
      <p className="mt-md m-0 text-subhead font-semibold">Breathing, three rounds</p>
      <div className="mt-xs flex flex-wrap gap-xs">
        {BREATHING.map((b) => (
          <button key={b.key} type="button" aria-pressed={p.breathing === b.key} className={chip(p.breathing === b.key)} onClick={() => setP({ ...p, breathing: b.key })} title={b.blurb}>
            {b.name}
          </button>
        ))}
      </div>
      <p className="mt-xs m-0 text-caption text-ink-soft">{BREATHING.find((b) => b.key === p.breathing)?.blurb}</p>
      <label className="mt-md block">
        <span className="block text-subhead">Your line, on waking and before sleep</span>
        <textarea value={p.affirmation} onChange={(e) => setP({ ...p, affirmation: e.target.value })} rows={2} maxLength={240} className={FIELD} />
      </label>
      <label className="mt-xs block">
        <span className="block text-subhead font-semibold">One page a morning, from</span>
        <input value={p.reading} onChange={(e) => setP({ ...p, reading: e.target.value })} maxLength={120} placeholder="A book, a scripture, a long essay" className={FIELD} />
      </label>
      <ChatActions
        full
        next="Those are my practices"
        ready={!own || Boolean(p.ownMantra?.trim())}
        onNext={() => onSend({ ...p, ownMantra: own ? (p.ownMantra ?? '').trim() : '' }, `${mantraLine(p)}, ${BREATHING.find((b) => b.key === p.breathing)?.name?.toLowerCase()}, “${p.affirmation.trim() || affirmationFor(focus)}”${p.reading.trim() ? `, a page of ${p.reading.trim()}` : ''}`)}
      />
    </div>
  );
}

function ContractForm({ initial, placeholder, onSend }: { initial: Data['contract']; placeholder: string; onSend: Send }) {
  const [c, setC] = useState(initial);
  const [call, setCall] = useState(false);
  return (
    <div>
      <p className="m-0 text-subhead font-semibold">Days a week, at least</p>
      <div className="mt-xs flex flex-wrap gap-xs" role="group" aria-label="Days a week, at least">
        {[3, 4, 5, 6, 7].map((n) => (
          <button key={n} type="button" aria-pressed={c.minDays === n} className={chip(c.minDays === n)} onClick={() => setC({ ...c, minDays: n })}>
            {n}
          </button>
        ))}
      </div>
      <label className="mt-md block">
        <span className="block text-subhead font-semibold">Daily check-in time</span>
        <input type="time" value={c.checkinTime} onChange={(e) => setC({ ...c, checkinTime: e.target.value })} className={FIELD} />
        <span className="mt-xs block text-caption text-ink-soft">A reminder lands in your inbox at this time on any day you have not checked in.</span>
      </label>
      <p className="mt-md m-0 text-subhead font-semibold">When a week falls short</p>
      <p className="mt-xs m-0 text-caption text-ink-soft">A short week never moves your times. Pick what else it costs.</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {PENALTIES.map((p) => (
          <li key={p.key}>
            <button type="button" aria-pressed={c.penalty === p.key} onClick={() => setC({ ...c, penalty: p.key })} className={card(c.penalty === p.key)}>
              <span className="block text-card-title">{p.name}</span>
              <span className="block text-card-note text-ink-soft">{p.blurb}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-md m-0 text-subhead text-ink-soft">The app checks each week once your Sunday is over, Monday to Sunday. A monthly review comes in thirty days.</p>
      <label className="mt-xs block">
        <span className="block text-subhead font-semibold">Type your name to sign</span>
        <input value={c.signedName} onChange={(e) => setC({ ...c, signedName: e.target.value })} maxLength={80} placeholder={placeholder} className={FIELD} />
      </label>
      {/* The live call, once and optional: a line in the plan rather than a step of its own. */}
      <div className="mt-md">
        <Toggle on={call} onChange={setCall} label="I would like a live call with a coach" hint={`A person goes through your answers with you, for ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}. ${PAYMENTS_LIVE ? 'You pay once you sign.' : 'Nothing is charged yet: the team writes to you to set a time.'} Saying no changes nothing.`} />
      </div>
      <ChatActions full next="Sign it" ready={Boolean(c.signedName.trim())} onNext={() => onSend({ minDays: String(c.minDays), checkinTime: c.checkinTime, penalty: c.penalty, signedName: c.signedName.trim(), call: call ? 'yes' : 'no' }, `${c.minDays} days a week, check-in at ${clockOf(c.checkinTime)}, ${PENALTIES.find((p) => p.key === c.penalty)?.name.toLowerCase()}. Signed ${c.signedName.trim()}.${call ? ' And I would like a live call.' : ''}`)} />
    </div>
  );
}

/** The value goal and project for every focus pillar, in one card. */
function PicksForm({ focus, result, own: ownWords = {}, onSend }: { focus: RelationshipKey[]; result: OnboardingResponse; own?: LadderPicks; onSend: Send }) {
  const [v, setV] = useState<LadderPicks>(Object.fromEntries(focus.map((k) => [k, { valueGoal: result.ladders[k].valueGoal, project: result.ladders[k].project }])));
  const [own, setOwn] = useState<Record<string, boolean>>({});
  const pick = (k: RelationshipKey, f: 'valueGoal' | 'project', list: LadderChoice[]) => {
    const cur = v[k]?.[f] ?? '';
    const isOwn = own[`${k}.${f}`] || (cur !== '' && !list.some((o) => o.title === cur));
    // The picked option's why sits under the field, so each choice explains itself as it is picked.
    const why = isOwn ? '' : (list.find((o) => o.title === cur)?.why ?? '');
    const whyId = `why-${k}-${f}`;
    return (
      <div>
        <label className="block text-caption text-ink-soft">
          {f === 'valueGoal' ? KIND_META.value_goal.label : KIND_META.project.label}
          <select value={isOwn ? '__own' : cur} aria-describedby={why ? whyId : undefined} onChange={(e) => { if (e.target.value === '__own') { setOwn({ ...own, [`${k}.${f}`]: true }); setV({ ...v, [k]: { ...v[k], [f]: '' } }); } else { setOwn({ ...own, [`${k}.${f}`]: false }); setV({ ...v, [k]: { ...v[k], [f]: e.target.value } }); } }} className={FIELD}>
            {list.map((o) => (
              <option key={o.title} value={o.title}>
                {o.title}
              </option>
            ))}
            <option value="__own">Write my own</option>
          </select>
          {isOwn && <input value={cur} onChange={(e) => setV({ ...v, [k]: { ...v[k], [f]: e.target.value } })} maxLength={120} placeholder="Your words" aria-label={`${f === 'valueGoal' ? KIND_META.value_goal.label : KIND_META.project.label}, in your own words`} className={FIELD} />}
        </label>
        {why && (
          <p id={whyId} className="mt-xs m-0 text-card-note text-ink-soft">
            {why}
          </p>
        )}
      </div>
    );
  };
  const ready = focus.every((k) => (v[k]?.valueGoal ?? '').trim() && (v[k]?.project ?? '').trim());
  return (
    <div>
      <ul className="m-0 flex list-none flex-col gap-xs p-0">
        {focus.map((k) => {
          const l = result.ladders[k];
          const o = ladderOptions(k);
          return (
            <li key={k} data-pillar={k} className="rounded-card p-md" style={{ background: `var(--soft-${k})` }}>
              <div className="flex items-start gap-sm">
                <Avatar relationship={k} size={44} decorative still />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-subhead font-semibold" style={{ color: `var(--deep-${k})` }}>
                    {taskPaceLine(k, result.scores[k], l.branch)}
                  </p>
                  <p className="mt-xs m-0 text-subhead">
                    {KIND_META.pillar.label}: {ownWords[k]?.pillar || l.pillar}. {KIND_META.principle.label}: {l.principle}. {KIND_META.outcome.label}: {l.outcome}.
                  </p>
                </div>
              </div>
              <div className="mt-xs grid gap-xs md:grid-cols-2">
                {pick(k, 'valueGoal', o.valueGoals)}
                {pick(k, 'project', o.projects)}
              </div>
            </li>
          );
        })}
      </ul>
      <ChatActions full next="Build my pillars" ready={ready} onNext={() => onSend({ picks: JSON.stringify(v) }, focus.map((k) => `${RELATIONSHIP_BY_KEY[k].name}: ${v[k]?.valueGoal}, ${v[k]?.project}`).join('. '))} />
    </div>
  );
}

// One focus pillar takes the width; two sit side by side (lib/bento.ts).
const PYRAMID_COLS = { base: 1, md: 2 } as const;

/** The pyramids themselves, one per focus pillar, with the words the answers gave them. */
function PyramidsCard({ focus, result, picks }: { focus: RelationshipKey[]; result: OnboardingResponse; picks: LadderPicks }) {
  return (
    <div className={`grid gap-sm ${evenGrid(focus.length, PYRAMID_COLS)}`}>
      {focus.map((k, i) => {
        const l = result.ladders[k];
        const words: Partial<Record<NodeKind, string>> = { pillar: picks[k]?.pillar || l.pillar, principle: l.principle, value_goal: picks[k]?.valueGoal || l.valueGoal, outcome: l.outcome, project: picks[k]?.project || l.project, task: projectTasks(k, picks[k]?.project || l.project, l.branch)?.[0] ?? l.tasks[0] ?? 'Your first task' };
        return (
          <div key={k} className={`rounded-card bg-card p-md shadow-toy-soft ${evenTile(i, focus.length, PYRAMID_COLS)}`}>
            <p className="m-0 flex items-center gap-xs text-subhead font-semibold" style={{ color: `var(--deep-${k})` }}>
              <Avatar relationship={k} size={24} decorative still />
              {RELATIONSHIP_BY_KEY[k].name}
            </p>
            <div className="mt-sm">
              <Pyramid relationship={k} words={words} compact />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function NextStepsCard({ order, focus }: { order: { key: RelationshipKey; why: string }[]; focus: RelationshipKey[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-xs p-0">
      {order.map((o, i) => (
        <li key={o.key} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
          <span className="w-[24px] shrink-0 text-center text-headline text-ink-soft">{i + 1}</span>
          <Avatar relationship={o.key} size={32} decorative still />
          <span className="min-w-0 flex-1">
            <span className="block text-card-title">
              {RELATIONSHIP_BY_KEY[o.key].name}
              {focus.includes(o.key) ? <span className="ml-xs rounded-pill bg-ink px-xs text-caption2 uppercase text-on-ink">month one</span> : null}
            </span>
            <span className="block text-card-note text-ink-soft">{o.why}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The five areas in their one order (the founder's), each with where it ranks for this person now and the reason that says most about it (`lead`). */
function AreasRankCard({ plan }: { plan: LifePlanView }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-xs p-0">
      {ranksInOrder(plan.areas).map((r) => (
        <li key={r.area} data-pillar={LIFE_AREAS[r.area].relationship} className="flex items-start gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
          <span aria-hidden="true" className="flex size-[36px] shrink-0 items-center justify-center rounded-pill" style={{ background: `var(--soft-${LIFE_AREAS[r.area].relationship})` }}>
            <AppIcon name={LIFE_AREAS[r.area].icon} size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-sm">
              <span className="text-card-title">{LIFE_AREAS[r.area].name}</span>
              <span className="shrink-0 text-subhead font-semibold">{cap(rankWord(r.rank))} to work on</span>
            </span>
            {(r.lead || r.reasons[0]) && <span className="block text-card-note text-ink-soft">{r.lead || r.reasons[0]}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Which area an app looks after, by AREA_HOME. */
const areaOfApp = (app: string): LifeAreaKey | null => LIFE_AREA_ORDER.find((a) => AREA_HOME[a].app === app) ?? null;
/**
 * The apps that look after the areas, the top area's first (`suggestedApps`). Each one the person may switch shows an outline Show that calls
 * the ordinary module switch (`api.setModule`); nothing is switched on by itself. One already shown says so; one the team keeps closed is
 * left out, since it could not be opened. After Show, the keyboard's place moves to the row's "Shown", so it is never lost with the button.
 */
function SuggestedAppsCard({ plan }: { plan: LifePlanView }) {
  const { modules } = useModules();
  const refresh = useRefreshAll();
  const ids = useId();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ key: string; e: unknown } | null>(null);
  const [said, setSaid] = useState('');
  const rankOf = (a: LifeAreaKey) => plan.areas.find((r) => r.area === a)?.rank ?? null;
  const show = async (key: string, name: string) => {
    setBusy(key);
    setFailed(null);
    try {
      await api.setModule(key, true);
      await refresh();
      setSaid(`${name} is shown. Find it under Apps.`);
      requestAnimationFrame(() => document.getElementById(`${ids}-${key}`)?.focus({ preventScroll: true }));
    } catch (e) {
      setFailed({ key, e });
    } finally {
      setBusy(null);
    }
  };
  const rows = [...new Set(plan.suggested.apps)]
    .map((key) => ({ key, m: modules.find((x) => x.key === key) ?? null, meta: MODULES.find((x) => x.key === key) ?? null }))
    .filter((x): x is { key: string; m: NonNullable<typeof x.m>; meta: NonNullable<typeof x.meta> } => Boolean(x.meta && x.m && (x.m.on || x.m.available)));
  if (rows.length === 0) return null;
  return (
    <div>
      <ul className="m-0 flex list-none flex-col gap-xs p-0">
        {rows.map(({ key, m, meta }) => {
          const area = areaOfApp(key);
          const rank = area ? rankOf(area) : null;
          return (
            <li key={key} data-pillar={area ? LIFE_AREAS[area].relationship : undefined} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <div className="flex flex-wrap items-center gap-sm">
                <AppIcon name={meta.icon} size={24} />
                <span className="min-w-0 flex-[1_1_12rem]">
                  <span className="block text-card-title">{meta.name}</span>
                  {area && <span className="block text-card-note text-ink-soft">{rank ? `For ${LIFE_AREAS[area].name}, your ${rankWord(rank)} area.` : `For ${LIFE_AREAS[area].name}.`}</span>}
                </span>
                {m.on ? (
                  <span id={`${ids}-${key}`} tabIndex={-1} className="shrink-0 text-subhead text-ink-soft">
                    Shown
                  </span>
                ) : (
                  <Button size="sm" variant="outline" disabled={busy !== null} aria-label={`Show ${meta.name}`} onClick={() => void show(key, meta.name)} className="shrink-0">
                    {busy === key ? 'Showing' : 'Show'}
                  </Button>
                )}
              </div>
              {failed?.key === key && <ErrorLine e={failed.e} className="mt-xs" />}
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status">
        {said}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The screen.
// ---------------------------------------------------------------------------

/**
 * The strategy session as one conversation in a few named parts, hosted by Bumling (Lumen hosts the practices, and each focus pillar's
 * questions are asked by its character), each answered in one go on a single card. The new order (2026-11-29, the founder's life plan): the
 * frame, the five areas (what matters most and how hard each is, the setup chat's answers offered as suggestions), the map walked once as a
 * scale, what needs work (every relationship below Courage, any number), three examples for each high claim, what gets in the way, the last
 * day and the ideal day, the focus (every relationship that needs work starts ticked), the routine, practices and contract, the vibe check for
 * each focus pillar, and what comes next (the areas ranked, the apps to show, the order to work through and the next check).
 */
export function SessionChat() {
  const nav = useNavigate();
  const me = useMe();
  const refresh = useRefreshAll();
  const reduce = useReducedMotion();
  // The session reads its plan too (GET /session?plan=1): Place me again starts from the inputs given last time.
  const saved = useAuthed(['session', todayLocal(), 'plan'], () => api.sessionPlan(todayLocal()));
  // The session is the pillars' own setup: Close goes back to Pillars, to the life map once there is one.
  const closeTo = !me.data?.user.onboardedAt ? '/onboarding' : saved.data?.assessment ? '/tower#life-map' : '/tower';
  const setToken = useSession((st) => st.setToken);

  // The conversation is kept for the tab, per person, so leaving for another screen and coming back
  // picks up on the same line. Start over clears it; what was already saved stays on the server.
  const scope = `session:${me.data?.user.id ?? 'none'}`;
  const [round, setRound] = useState(0);
  const [kept, setChat] = useKept<Chat>(scope, 'chat', () => FRESH_CHAT);
  // A chat kept in this tab from before the new order is drawn as a fresh one until it starts again (the effect below).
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
  const host: Host = (() => {
    const s = chat.stage;
    if (s.part === 'pillars') return QUESTION_BY_ID[s.id]?.relationship ?? 'bumling';
    if (s.part === 'plan') return s.sub === 'routine' ? 'bumling' : 'divine';
    return 'bumling';
  })();
  /** What the setup chat said, for the areas card's suggestions. */
  const setupSaid = { goals: me.data?.user.intake?.goals ?? [], blockers: me.data?.user.intake?.blockers ?? [], identities: me.data?.user.identities ?? [] };

  const clearTimers = () => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  };

  /** The host says a few lines, one after another at a typing pace, then the dock opens with the next ask. */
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
    // The scope is part of it: lines written before the account loaded would land in the wrong chat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, scope],
  );

  /** Every answer, tapped or sent from a card, is written into the chat as your line. */
  const you = (label: string) => {
    const id = (ids.current += 1);
    setChat((c) => ({ ...c, log: [...c.log, { id, from: 'you', text: label }], ask: null }));
    setMulti([]);
  };

  const awayLine = (away: RelationshipKey[], tail: string) => (away.length ? [`${listOf(away.map(pillar))} ${away.length === 1 ? 'is' : 'are'} set aside, so ${away.length === 1 ? 'it is' : 'they are'} ${tail}`] : []);

  // ---- the parts

  /** The first card: the frame in a few lines, then the areas straight away. There is no "Let's start" to tap first. */
  const goHello = (greet: string[]) =>
    goAreas(chatRef.current.data, [
      ...greet,
      'This is your strategy session. By the end you will know which relationships need work, and you will have a routine and a plan you sign.',
      'A good life rests on five areas, each holding up the next, and on your seven relationships.',
      { node: <FrameCard /> },
    ]);
  const submitAccount = (rec: Record<string, string>) => {
    say('bumling', [], { ask: { kind: 'wait', text: 'Making your account' } });
    api
      .signup({ email: rec.email ?? '', password: rec.password ?? '', displayName: rec.name || undefined, phone: rec.phone ?? '', birthDate: rec.birthDate ?? '', acceptTerms: rec.acceptTerms === 'yes' })
      .then(async (r) => {
        setToken(r.token);
        await refresh();
        resumeRef.current(['Your account is made. Everything you tell me from now on is saved to it.']);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        say('bumling', ['That did not go through. The note below says why.'], { stage: { part: 'account' }, ask: { kind: 'form', render: (send) => <AccountForm initialName={rec.name ?? ''} initial={rec} onSend={send} /> } });
      });
  };

  const goAreas = (data: Data, lead: (string | { node: ReactNode })[] = []) => {
    const hints = areaSuggestions(setupSaid).any;
    say(
      'bumling',
      [
        ...lead,
        'First, your five areas. Move the one that matters most to you to the top with its arrows, then say how hard each one is right now.',
        ...(hints ? ['I picked up a few things from your setup chat. They show as suggestions on the card. Tap one to use it.'] : []),
      ],
      {
        stage: { part: 'areas' },
        ask: {
          kind: 'form',
          render: (send) => <AreaCard initial={data.areas} intake={me.data?.user.intake ?? null} identities={me.data?.user.identities ?? []} onSend={send} />,
          more: 'Your order and how hard each area is decide which area comes first in your plan. What you log in your apps counts too, and so do the relationships that drop below Courage, so the ranks change over time. The list starts in the usual order of the five: physical, financial, mental, emotional, spiritual, since each one holds up the next. Leave it as it is and the order counts for nothing. How hard each one is, and your plan, always keep that usual order.',
        },
      },
    );
  };

  const goScale = (data: Data) =>
    say(
      'bumling',
      ['Now your map. It is one walk down the feelings, from At ease at the top to Stuck at the bottom.', 'For each feeling, tap the relationships where it shows up for you, on good days and on bad ones. A feeling can show up in many, or in none.', { node: <MapPicture /> }, 'There are no wrong answers. An honest answer helps you more than an impressive one.'],
      {
        stage: { part: 'scale' },
        ask: {
          kind: 'form',
          render: (send) => <ScaleWalk initial={{ scale: data.scale, away: data.away }} onSend={send} />,
          more: 'The feelings come in three groups. Stuck, below Courage: fear, blame or shame are in charge. Owning it: you show up and keep your word. At ease: things flow and you give without keeping score. A relationship that drops below Courage needs work, and it gets its own pyramid. If love, teachers or faith are not part of your life right now, set them aside on the card. Made a mistake? Tap “Change my last answer” under any card. If you close the chat, everything you already sent is saved.',
        },
      },
    );

  /** What needs work: every relationship below Courage, why, and the next step up. Then the examples or what gets in the way. */
  const goNeeds = (data: Data) => {
    const problems = problemsOf(data);
    const n = problems.length;
    const unplaced = RELATIONSHIPS.map((r) => r.key).filter((k) => !data.placements[k]);
    say(
      'bumling',
      [
        ...(n
          ? [`${COUNT_WORDS[n] ?? n} ${n === 1 ? 'relationship drops' : 'relationships drop'} below Courage under stress, so ${n === 1 ? 'it needs' : 'they need'} work. Here is why, and what the next step up looks like.`, { node: <NeedsCard problems={problems} /> }]
          : ['Nothing drops below Courage, even under stress. That is a strong start.']),
        ...(unplaced.length ? [`${listOf(unplaced.map(pillar))} ${unplaced.length === 1 ? 'has' : 'have'} no feeling ticked, so ${unplaced.length === 1 ? 'it is' : 'they are'} not on your map this time.`] : []),
        ...awayLine(data.away, 'not in the list.'),
      ],
      { stage: { part: 'needs' }, ask: { kind: 'chips', chips: [{ label: n ? 'Got it' : 'Next', value: 'ok' }, { label: 'Change my map', value: 'map' }], more: 'A relationship needs work when it drops below Courage under stress. Any number can, not only one or two. The next step up is one feeling higher on the map. That is the aim for now, not a jump to the top.' } },
    );
  };

  const goExamples = (data: Data, checks: ExampleAsk[]) => {
    const names = [...new Set(checks.map((c) => c.relationship))].map(pillar);
    say('bumling', [`You placed ${listOf(names)} at Inner light or higher. That is great.`, 'To keep the map honest, here are three everyday examples for each. Mark how often each one happens for you. A pattern that keeps coming back counts, not only last week.'], {
      stage: { part: 'examples', checks },
      ask: { kind: 'form', render: (send) => <ExampleCheck checks={checks} initial={data.examples} onSend={send} />, more: 'Two of the three happening, often or sometimes, keeps the placement. With fewer, I hold that relationship at Acceptance for now. Not a punishment: the plan is built from where you act, not where you hope.' },
    });
  };

  /** After the map: the examples when a relationship is placed high, else what gets in the way. */
  const afterNeeds = (data: Data) => {
    const checks: ExampleAsk[] = examplesNeeded(placedOf(data).filter((p) => !data.away.includes(p.relationship)))
      .filter((c) => c.why === 'high')
      .map((c) => ({ relationship: c.relationship, key: c.key }));
    return checks.length ? goExamples(data, checks) : goWay();
  };

  const goWay = () =>
    say('bumling', ['Next: what gets in your way. Fears show up when you are about to act, and insecurities are what you worry other people notice.', 'Pick any that fit, or add your own words. If nothing fits, just send the card. That is a fine answer.'], { stage: { part: 'way' }, ask: { kind: 'form', render: (send) => <WayForm onSend={send} />, more: 'A fear is like the fear of being judged. For each fear, pick the relationship it holds back, and say how often it decides things for you. For each insecurity, pick how heavy it feels, from a little to very heavy, and the relationship it touches. The heavier it is, the more it moves that relationship up the order to work on.' } });

  const goDay = () =>
    say('bumling', ['Next, two days. First your last day, as it really went, not the day you wish you had.', 'Then your ideal day: the times you would like to keep. Your routine starts from the last day and moves toward the ideal one, half an hour a week.'], {
      stage: { part: 'day' },
      ask: { kind: 'form', render: (send) => <DaysForm initial={{ last: chatRef.current.data.realDay, ideal: chatRef.current.data.idealDay }} onSend={send} />, more: 'Nobody jumps from waking at 10:30 to waking at 6:30 on day one. Each week you keep your deal, wake-up and lights out move thirty minutes toward your ideal day, until you get there. Your ideal day needs 12 to 20 hours between waking up and lights out.' },
    });

  const goFocus = (suggested: RelationshipKey[], data: Data) => {
    const placed = placedOf(data);
    const choices = placed.filter((p) => !data.away.includes(p.relationship)).map((p) => p.relationship);
    // Only relationships on this map can be a focus; with none suggested there, the first one placed starts ticked.
    const offered = suggested.filter((k) => choices.includes(k));
    const picks = offered.length ? offered : choices.slice(0, 1);
    const problems = data.plan?.problems.filter((p) => choices.includes(p.relationship)) ?? problemsOf(data);
    const n = problems.length;
    // Every relationship that needs work starts ticked; coming back with a focus kept from before (or an older map's two) ticks that instead, and says so.
    const allNeeds = n > 0 && problems.every((p) => picks.includes(p.relationship));
    say(
      'bumling',
      [
        'Here is your map: each relationship you placed, from where you drop under stress to where you usually are.',
        { node: <PlacementChart placements={placed} focus={picks} away={data.away} /> },
        allNeeds
          ? `${COUNT_WORDS[n] ?? n} ${n === 1 ? 'relationship needs' : 'relationships need'} work, so ${n === 1 ? 'it starts' : 'they all start'} ticked. Each one you keep gets its own pyramid.`
          : n
            ? `I ticked ${listOf(picks.map(pillar))} to start. ${COUNT_WORDS[n] ?? n} ${n === 1 ? 'relationship needs' : 'relationships need'} work: ${listOf(problems.map((p) => pillar(p.relationship)))}.`
            : `Nothing drops below Courage, so I picked where to start from what matters most to you: ${listOf(picks.map(pillar))}.`,
        ...awayLine(data.away, 'not in the list.'),
        'Untick any you want to leave for later, or tick more. Keep at least one.',
      ],
      {
        stage: { part: 'focus' },
        ask: { kind: 'multi', chips: choices.map((k) => ({ label: RELATIONSHIP_BY_KEY[k].name, value: k })), min: 1, done: 'Work on these', more: 'Every relationship that needs work starts ticked, and each one you keep gets its own pyramid after a few quick questions. More pillars means more small tasks each day, so untick any you want to leave for later. The others stay on your map, and you can set one up later from Pillars. In the first month, aim to stay at Courage or above in your focus relationships, even on hard days.' },
      },
    );
    setMulti(picks);
  };

  const goRoutine = (data: Data) =>
    say(
      'bumling',
      [
        'Here is your routine. It is built from the day you described, not from a template.',
        { node: <RoutineCard data={data} /> },
        'The day has six blocks, and on Daily you tick each one as you do it. The morning also has its own short steps. A day counts toward your deal once every morning step is ticked.',
        data.idealDay
          ? idealDayMoves(data.realDay, data.idealDay)
            ? `Each week you keep the routine on the days you promise, wake-up and lights out move thirty minutes toward your ideal day, ${clockOf(data.idealDay.wake)} and ${clockOf(data.idealDay.sleep)}, until you get there.`
            : 'Your ideal day matches your last day, so wake-up and lights out stay where they are. To aim for new times, run the session again from your life map.'
          : 'Each week you keep the routine on the days you promise, wake-up and lights-out move thirty minutes earlier, until half past six and half past eleven.',
      ],
      { stage: { part: 'plan', sub: 'routine' }, ask: { kind: 'chips', chips: [{ label: 'Looks right', value: 'ok' }], more: 'An exceptional day is a day you do not control, like travel, a crisis or a late night. Its morning is only twenty minutes, so one bad day does not break your week.' } },
    );

  const goPractices = (data: Data) =>
    say('divine', [`${hello('divine')} Now your morning practices: a mantra to repeat, a breathing exercise, a line to say, and something to read.`, 'Pick one of each on the card below. You can also use a mantra of your own, or none for now.'], { stage: { part: 'plan', sub: 'practices' }, ask: { kind: 'form', render: (send) => <PracticesForm focus={data.focus} onSend={send} />, more: 'Om Namah Shivaya suits the material path: work, money and the body. Hare Krishna suits the spiritual path: practice, surrender and meaning. Neither one is a test of belief, and words of your own work just as well.' } });

  const goContract = () =>
    say('bumling', ['The last step of the plan is the contract. Signing it turns this plan into a promise to yourself.', 'Choose how many days a week you will keep the routine, when you want your daily check-in, and what happens if you miss. Then type your name to sign.'], { stage: { part: 'contract' }, ask: { kind: 'form', render: (send) => <ContractForm initial={chatRef.current.data.contract} placeholder={me.data?.user.displayName || 'Your name'} onSend={send} />, more: `The contract is counted by the week, Monday to Sunday. ${!chatRef.current.data.idealDay ? 'A week you keep moves your times.' : idealDayMoves(chatRef.current.data.realDay, chatRef.current.data.idealDay) ? 'A week you keep moves your times toward your ideal day.' : 'Your times stay as they are, since your ideal day matches your last day.'} A short week moves nothing and costs what you pick. The check runs once your Sunday is over, and a monthly review comes in thirty days.` } });

  const goPillars = (data: Data, lead: string[] = []) => {
    const first = data.focus[0];
    if (!first) return goSteps(data);
    const lines = [...lead, 'Last part: your pillars. Each relationship you chose gets its own pyramid: a foundation, a guiding principle, a value goal, a goal outcome, a project and a first task.', 'Answer a few quick questions for each one, and the pyramid is built from your answers.', `${who(first)}, ${RELATIONSHIP_BY_KEY[first].role}, asks first.`];
    say('bumling', lines, { stage: { part: 'pillars', id: firstQuestionId(first), history: [] }, ask: null });
    // The first question waits until every line above has been typed: asking sooner cleared their timers, so "Signed!" and the
    // live call's line never showed (the founder's "the flow breaks", 2026-11-06).
    const typed = 450 + lines.reduce((t, l) => t + typingTime(l), 0);
    timers.current.push(window.setTimeout(() => askQuestion(firstQuestionId(first), [], true), reduce ? 0 : typed + 600));
  };

  const askQuestion = (id: string, history: string[], intro: boolean) => {
    const q = QUESTION_BY_ID[id];
    if (!q) return goSteps(chatRef.current.data);
    const r = RELATIONSHIP_BY_KEY[q.relationship];
    // A pick question can always be answered in your own words; a scale stays a scale.
    const chips: Chip[] = q.format === 'pick' && q.options ? [...q.options.map((o, i) => ({ label: o.label, value: String(i) })), { label: 'Write my own', value: 'own', icon: 'PenLine' }] : q.format === 'scale' && q.scale ? q.scale.labels.map((l, i) => ({ label: l, value: String(i) })) : [{ label: 'Yes', value: '1' }, { label: 'Not yet', value: '0' }];
    const lead = intro ? [r.greeting] : [];
    const foundation = q.role === 'foundation' ? ['This one becomes the foundation of my pyramid, its first layer. The rest is built from it.'] : [];
    say(q.relationship, [...lead, ...foundation, q.prompt], { stage: { part: 'pillars', id, history }, ask: { kind: 'chips', chips } });
  };

  /** Your own words for a pick question: a foundation in your words, or an answer of your own. */
  const askOwn = (q: Question, history: string[]) =>
    say(q.relationship, [q.role === 'foundation' ? 'Write the foundation in your own words: the one thing you will not let break in this relationship. Keep it short, like the choices above.' : 'Say it in your own words. A short line is plenty.'], { stage: { part: 'pillars', id: q.id, history, own: true }, ask: { kind: 'form', render: (send) => <OwnAnswerCard foundation={q.role === 'foundation'} onSend={send} /> } });

  const goSteps = (data: Data) => {
    if (!data.result) return goDone(data);
    say('bumling', ['Here is what your answers built. For each pillar, pick a value goal (how you want to feel) and a project (what you will work on), or write your own.'], { stage: { part: 'steps' }, ask: { kind: 'form', render: (send) => <PicksForm focus={data.focus} result={data.result!} own={data.picks} onSend={send} />, more: 'The value goal is how you want to feel more often. The project is a few weeks of small tasks. Your first task shows up on Daily today.' } });
  };

  /** What comes next, from the plan read again now the pyramids stand (GET /session?plan=1), else the plan the check answered with. */
  const goDone = (data: Data) => {
    say('bumling', [], { stage: { part: 'done' }, ask: { kind: 'wait', text: 'Putting your plan together' } });
    api
      .sessionPlan(todayLocal())
      .then((r) => r.plan)
      .catch(() => data.plan)
      .then((plan) => {
        const next = { ...data, plan: plan ?? null };
        setChat((c) => ({ ...c, data: { ...c.data, plan: plan ?? null } }));
        sayDone(next);
      });
  };
  const sayDone = (data: Data) => {
    const plan = data.plan;
    const placed = placedOf(data).filter((p) => !data.away.includes(p.relationship)).map((p) => p.relationship);
    const order = plan ? workOrder(plan, placed).map((s) => ({ key: s.relationship, why: s.why })) : priorityOrder(placedOf(data), data.insecurities, data.away);
    const lines: (string | { node: ReactNode })[] = ['Your pillars are ready. Each one is a pyramid: the foundation at the top, down to your first task at the point.'];
    if (data.result) lines.push({ node: <PyramidsCard focus={data.focus} result={data.result} picks={data.picks} /> });
    if (plan) lines.push('Here are your five areas, in their usual order, with where each one ranks for you now. The ranks move as you log and as your answers change.', { node: <AreasRankCard plan={plan} /> });
    lines.push(`Here is the order to work through your pillars. Start with ${listOf(data.focus.map(pillar))} this month. When those hold at Courage, move on to the next one on the list.`, { node: <NextStepsCard order={order} focus={data.focus} /> }, ...awayLine(data.away, `out of the list. Turn ${data.away.length === 1 ? 'it' : 'them'} back on from your life map whenever you like.`));
    if (plan?.suggested.apps.length) lines.push('These apps look after your areas, the top one first. Nothing is shown unless you tap Show.', { node: <SuggestedAppsCard plan={plan} /> });
    lines.push(
      'From tomorrow, tick your morning routine on Daily. On Sunday night, take a few minutes for your weekly review. It is in Reviews, under Apps. If it is hidden, show it there.',
      plan?.nextCheck ? `Your next check is due on ${longDate(plan.nextCheck)}. Run the session again from your life map then.` : 'In thirty days, do your monthly review in Reviews.',
      'Everything from this session is saved at the bottom of Pillars, as your life map.',
      'What would you like to do now? You can open your pillars, or add your interests so people with the same interests can find you.',
    );
    say('bumling', lines, { stage: { part: 'done' }, ask: { kind: 'chips', chips: DONE_CHIPS } });
  };

  const goProfile = () =>
    say('bumling', ['Pick what you are into, up to ten, and add your city. People with the same interests can then find you, for example in Circles.', 'You can add a short line about yourself too. All of it shows on your profile, and you can change it there anytime.'], { stage: { part: 'done' }, ask: { kind: 'form', render: (send) => <ProfileCard full onSend={send} /> } });

  const saveProfile = (rec: Record<string, string>) => {
    say('bumling', [], { ask: { kind: 'wait', text: 'Saving your profile' } });
    let interests: string[] = [];
    try {
      interests = JSON.parse(rec.interests ?? '[]') as string[];
    } catch {
      interests = [];
    }
    api
      .updateMe({ interests, city: rec.city ?? '', bio: rec.bio ?? '' })
      .then(async () => {
        await refresh();
        say('bumling', ['Saved to your profile! 🎉', 'Ready to see your pillars?'], { stage: { part: 'done' }, ask: { kind: 'chips', chips: DONE_CHIPS.filter((c) => c.value !== 'profile') } });
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        goProfile();
      });
  };

  // ---- server calls

  const submitAssessment = (data: Data) => {
    say('bumling', [], { ask: { kind: 'wait', text: 'Bumling is working out your plan' } });
    api
      .submitAssessment({ scale: data.scale, away: data.away, examples: data.examples, areas: data.areas, idealDay: data.idealDay, fears: data.fears, insecurities: data.insecurities, realDay: data.realDay })
      .then((r) => {
        // The server's placements are the ones kept (the examples applied by the same rule), and its plan ranks with what you log.
        const placements = r.assessment ? byRelationship(r.assessment.placements) : data.placements;
        const next: Data = { ...data, placements, plan: r.plan ?? null };
        setChat((c) => ({ ...c, data: { ...c.data, placements, plan: r.plan ?? null } }));
        goFocus(r.suggestedFocus, next);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        goDay();
      });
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
      return `Your plan is saved, but the ask for a live call did not go through (${errorText(e, 'it did not work')}). Nothing was charged. You can ask again from the contract on your life map, under Pillars.`;
    }
  };

  const submitPlan = (data: Data, call: boolean) => {
    say('bumling', [], { ask: { kind: 'wait', text: 'Filing the contract' } });
    api
      .submitPlan({ focus: data.focus, practices: { ...data.practices, affirmation: data.practices.affirmation || affirmationFor(data.focus) }, contract: data.contract, date: todayLocal() })
      .then(async () => {
        await refresh();
        const signed = 'Signed! Your plan is saved, and Daily will show your routine from tomorrow morning.';
        if (!call) return goPillars(data, [signed]);
        // A yes to the live call is a paid service: the ask is kept and the team told (POST /session/call). The payment window
        // opens only when the server sent an order, which it does only while payments are live. The chat goes on either way.
        say('bumling', [], { ask: { kind: 'wait', text: 'Asking the team for your live call' } });
        goPillars(data, [signed, await askForLiveCall()]);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        goContract();
      });
  };

  const submitVibe = (data: Data) => {
    say('bumling', [], { ask: { kind: 'wait', text: 'Working out your pyramids' } });
    api
      .onboard({ answers: Object.entries(data.answers).map(([questionId, value]) => ({ questionId, value })), displayName: me.data?.user.displayName })
      .then((result) => {
        const next = { ...data, result };
        setChat((c) => ({ ...c, data: { ...c.data, result } }));
        goSteps(next);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        goPillars(data);
      });
  };

  const submitBuild = (data: Data) => {
    say('bumling', [], { ask: { kind: 'wait', text: data.focus.length > 2 ? `Building your ${data.focus.length} pillars` : 'Building your pillars' } });
    api
      .build(data.focus, todayLocal(), data.picks)
      .then(async () => {
        await refresh();
        goDone(data);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        goSteps(data);
      });
  };

  // ---- one answer, routed by the stage

  const answer = (value: unknown, label: string) => {
    const c = chatRef.current;
    setHistory((h) => [...h.slice(-30), c]);
    you(label);
    setNotice(null);
    const s = c.stage;
    const d = c.data;
    const str = typeof value === 'string' ? value : '';
    const list = Array.isArray(value) ? (value as string[]) : [];
    const obj = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    // The forms that send a few words (the account, fears, practices, the contract, the pillars' own answers, the profile).
    const rec = obj as Record<string, string>;
    const keep = (data: Data) => setChat((x) => ({ ...x, data }));

    if (s.part === 'account') return submitAccount(rec);

    if (s.part === 'hello') {
      if (str === 'keep') return goFocus(d.focus.length ? d.focus.filter((k) => !d.away.includes(k)) : d.plan ? suggestedFocus(d.plan, placedOf(d).map((p) => p.relationship).filter((k) => !d.away.includes(k))) : pickFocus(placedOf(d), d.insecurities, d.away), d);
      if (str === 'pillars') return goPillars(d);
      return goAreas(d);
    }

    if (s.part === 'areas') {
      // The card sends all five in order and the areas rated (AreaInputs); its one reader keeps nothing half read.
      const data = { ...d, areas: parseAreaInputs(obj) };
      keep(data);
      return goScale(data);
    }

    if (s.part === 'scale') {
      const scale = parseScale(obj.scale) ?? {};
      const away = parseAway(obj.away);
      // A new walk asks its examples again, so the marks of an earlier walk never stand for this one.
      const data = { ...d, scale, away, examples: {}, placements: placementsOf(scale, away), focus: d.focus.filter((k) => !away.includes(k)) };
      keep(data);
      if (!placedOf(data).some((p) => !away.includes(p.relationship))) return say('bumling', ['Tick at least one feeling for one of the relationships, so the map has something to show.'], { stage: { part: 'scale' }, ask: { kind: 'form', render: (send) => <ScaleWalk initial={{ scale, away }} onSend={send} /> } });
      return goNeeds(data);
    }

    if (s.part === 'needs') return str === 'map' ? goScale(d) : afterNeeds(d);

    if (s.part === 'examples') {
      // Two of three happening keep a high placement's evidence line; fewer leave none, so the map holds it at Acceptance (the server does the same).
      const examples = parseExamples(obj) ?? {};
      const data = { ...d, examples, placements: placementsOf(d.scale, d.away, examples) };
      keep(data);
      return goWay();
    }

    if (s.part === 'way') {
      const parse = <T,>(v: string | undefined, fb: T): T => {
        try {
          return v ? (JSON.parse(v) as T) : fb;
        } catch {
          return fb;
        }
      };
      const data = { ...d, fears: parse<Fear[]>(rec.fears, []).slice(0, MAX_FEARS), insecurities: parse<Insecurity[]>(rec.insecurities, []).slice(0, MAX_INSECURITIES) };
      keep(data);
      return goDay();
    }

    if (s.part === 'day') {
      const last = (obj.last && typeof obj.last === 'object' ? obj.last : {}) as Partial<RealDay>;
      const realDay: RealDay = { wake: last.wake ?? d.realDay.wake, sleep: last.sleep ?? d.realDay.sleep, workStart: last.workStart ?? d.realDay.workStart, workEnd: last.workEnd ?? d.realDay.workEnd, gym: last.gym ?? d.realDay.gym ?? '', evening: last.evening ?? d.realDay.evening ?? '' };
      const data = { ...d, realDay, idealDay: parseIdealDay(obj.ideal) };
      keep(data);
      return submitAssessment(data);
    }

    if (s.part === 'focus') {
      const data = { ...d, focus: list as RelationshipKey[] };
      keep(data);
      return goRoutine(data);
    }

    if (s.part === 'plan') {
      if (s.sub === 'routine') return goPractices(d);
      const mantra = (rec.mantra as Practices['mantra']) ?? 'none';
      const ownMantra = (rec.ownMantra ?? '').trim();
      const practices: Practices = { mantra: mantra === 'own' && !ownMantra ? 'none' : mantra, ...(mantra === 'own' && ownMantra ? { ownMantra } : {}), breathing: (rec.breathing as Practices['breathing']) ?? 'box', affirmation: (rec.affirmation ?? '').trim(), reading: (rec.reading ?? '').trim() };
      const data = { ...d, practices };
      keep(data);
      return goContract();
    }

    if (s.part === 'contract') {
      const data = { ...d, contract: { minDays: Number(rec.minDays ?? CONTRACT_MIN_DAYS_DEFAULT), checkinTime: rec.checkinTime ?? d.contract.checkinTime, penalty: (rec.penalty as Contract['penalty']) ?? 'streak', signedName: (rec.signedName ?? '').trim() } };
      keep(data);
      return submitPlan(data, rec.call === 'yes');
    }

    if (s.part === 'pillars') {
      const q = QUESTION_BY_ID[s.id]!;
      if (str === 'own') return askOwn(q, s.history);
      if (s.own && rec.back) return askQuestion(q.id, s.history, false);
      const words = s.own ? (rec.text ?? '').trim() : '';
      // Your own words count as the first foundation, whose words they replace, or as a middle answer to a question.
      const v = s.own ? (q.role === 'foundation' ? 0 : ownValue(q)) : Number(str);
      const picks: LadderPicks = words && q.role === 'foundation' ? { ...d.picks, [q.relationship]: { ...d.picks[q.relationship], pillar: words } } : d.picks;
      const data = { ...d, answers: { ...d.answers, [q.id]: v }, picks };
      keep(data);
      const nextId =
        nextQuestionId(q, v) ??
        (() => {
          const k = d.focus[d.focus.indexOf(q.relationship) + 1];
          return k ? firstQuestionId(k) : null;
        })();
      if (nextId) {
        const nq = QUESTION_BY_ID[nextId]!;
        return askQuestion(nextId, [...s.history, q.id], nq.relationship !== q.relationship);
      }
      return submitVibe(data);
    }

    if (s.part === 'steps') {
      let picks: LadderPicks = {};
      try {
        picks = rec.picks ? (JSON.parse(rec.picks) as LadderPicks) : {};
      } catch {
        picks = {};
      }
      // The foundation in your own words, from the pillars part, stays with the picks.
      const merged: LadderPicks = Object.fromEntries(d.focus.map((k) => [k, { ...d.picks[k], ...picks[k] }]));
      const data = { ...d, picks: merged };
      keep(data);
      return submitBuild(data);
    }

    if (s.part === 'done') {
      if (str === 'profile') return goProfile();
      if (rec.skip) return say('bumling', ['No problem. You can add your interests anytime in Profile.'], { stage: { part: 'done' }, ask: { kind: 'chips', chips: DONE_CHIPS.filter((c) => c.value !== 'profile') } });
      if (rec.interests !== undefined) return saveProfile(rec);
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
    // A step kept from before the new order cannot be carried on: the chat starts again from what the server holds.
    if (!fitsNow(prev)) return startOver();
    setHistory((h) => h.slice(0, -1));
    setChat(prev);
    setMulti([]);
  };

  const tellMore = (more: string) => {
    const id = (ids.current += 1);
    setChat((c) => ({ ...c, log: [...c.log, { id, from: 'bot', host, text: more }], ask: c.ask && 'more' in c.ask ? { ...c.ask, more: undefined } : c.ask }));
  };

  // ---- start, and resume from what the server holds. An account without an email makes one first.
  const resume = (greet: string[]) => {
    const sd = saved.data;
    const u = me.data?.user;
    if (!sd || !u) return;
    const a = sd.assessment;
    if (a) {
      const placements = byRelationship(a.placements);
      const away = a.away ?? [];
      const inputs = sd.plan?.inputs;
      const data: Data = {
        ...EMPTY,
        // The inputs given last time start Place me again: the areas, the scale (else one walked from the saved map), the examples.
        areas: inputs?.areas ?? null,
        scale: inputs?.scale ?? scaleFromPlacements(a.placements.filter((p) => !away.includes(p.relationship))),
        examples: inputs?.examples ?? {},
        placements,
        away,
        fears: a.fears,
        insecurities: a.insecurities,
        realDay: a.realDay,
        idealDay: a.idealDay ?? null,
        focus: a.focus,
        practices: sd.routine?.practices ?? EMPTY.practices,
        contract: sd.contract ? { minDays: sd.contract.minDays, checkinTime: sd.contract.checkinTime, penalty: sd.contract.penalty, signedName: sd.contract.signedName } : EMPTY.contract,
        plan: sd.plan ?? null,
      };
      setChat((c) => ({ ...c, data }));
      // Where it stopped, from what the server holds: a contract without the focus pyramids means the vibe
      // check is next; no contract yet means the focus is.
      const built = a.focus.length > 0 && a.focus.every((k) => (me.data?.relationships.find((r) => r.key === k)?.pillars ?? 0) > 0);
      // The next step comes first, and walking the map again is always there.
      const again = { label: 'Place me again', value: 'again' };
      if (sd.contract && !built) {
        say('bumling', [...greet, `${hello('bumling')} Your plan is signed. The last step is building the pyramids for ${listOf(a.focus.map(pillar))}.`], { stage: { part: 'hello' }, ask: { kind: 'chips', chips: [{ label: 'Build my pillars', value: 'pillars' }, again] } });
        return;
      }
      if (!sd.contract) {
        say('bumling', [...greet, `${hello('bumling')} Welcome back! Your map is saved. You can carry on from the focus step, or walk the map again from your areas.`], { stage: { part: 'hello' }, ask: { kind: 'chips', chips: [{ label: 'Keep my map, go to the focus', value: 'keep' }, again] } });
        return;
      }
      say('bumling', [...greet, `${hello('bumling')} You have done this session before. You can keep your map and go straight to the focus, or walk the map again from your areas.`], { stage: { part: 'hello' }, ask: { kind: 'chips', chips: [{ label: 'Keep my map, go to the focus', value: 'keep' }, again] } });
      return;
    }
    goHello([...greet, hello('bumling')]);
  };
  const resumeRef = useKeptRef(scope, 'resume', resume);
  resumeRef.current = resume;

  // A chat kept in this tab from before the new order starts again cleanly, from what the server holds.
  useEffect(() => {
    if (kept !== chat) startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept, chat]);

  useEffect(() => {
    // A kept chat from before the new order waits for the start-over above, so the greeting is said once.
    if (kept !== chat || started.current || !saved.data || !me.data) return;
    started.current = true;
    const first = me.data.user.displayName ? `Hi ${me.data.user.displayName}.` : 'Hi.';
    if (!me.data.user.email) {
      // A device session, from Welcome or from inside the app: the account is the first card, so nothing is lost.
      say('bumling', [`${first} ${hello('bumling')}`, 'Before we start, let’s make your account, so everything you tell me is saved. Fill in the card below. Your phone number and date of birth are never shown to anyone.'], { stage: { part: 'account' }, ask: { kind: 'form', render: (send) => <AccountForm initialName={me.data?.user.displayName ?? ''} onSend={send} />, more: 'You need to be 18 or older to join. Your password needs eight or more letters, numbers or signs, and it cannot be your email or a common one. You can change your phone number later in Profile, but not your date of birth.' } });
      return;
    }
    resume([first]);
  }, [saved.data, me.data, say, reduce, round, kept, chat]);

  // Arriving with ?fresh (Run the session again) always starts a new conversation.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (!params.has('fresh') || !me.data) return;
    setParams({}, { replace: true });
    startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, me.data]);

  // ---- a question typed at any point gets a plain answer, and the card waits under it.
  const askAbout = (text: string) => {
    const c = chatRef.current;
    const id = (ids.current += 1);
    setChat((x) => ({ ...x, log: [...x.log, { id, from: 'you', text }] }));
    const lines = explainTyped(text);
    say(host, lines.length ? [...lines, 'Anything else? If not, carry on below.'] : ['I can explain any word you see here, like core, floor, Courage or any of the seven. To answer, use the card below.'], { ask: c.ask });
  };

  // ---- what shows under the last lines: the choices or the card, then the small links.
  const part = PARTS.indexOf(PART_OF[chat.stage.part]);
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
      ) : ask.kind === 'multi' ? (
        <ChoiceGroups
          groups={[{ choices: ask.chips }]}
          picked={multi}
          onPicked={setMulti}
          min={ask.min}
          max={ask.max}
          done={ask.done}
          onDone={(v, l) => answer(v, l.length ? listOf(l) : 'None')}
          full
        />
      ) : (
        ask.render((v, label) => answer(v, label))
      );
    const links = [...(ask.more ? [{ label: 'Tell me more', onClick: () => tellMore(ask.more!) }] : []), ...(history.length > 0 ? [{ label: 'Change my last answer', onClick: undo }] : [])];
    return (
      <>
        {body}
        <ChatLinks items={links} />
      </>
    );
  })();

  return (
    <>
      <ChatScreen
        title="Strategy session"
        step={PART_NAME[PART_OF[chat.stage.part]]}
        progress={(part + 1) / PARTS.length}
        closeTo={closeTo}
        onStartOver={startOver}
        log={chat.log}
        typing={typing}
        answer={answerNode}
        answerKey={`${chat.stage.part}:${chat.log.filter((m) => m.from === 'you').length}`}
        notice={notice}
        composer={{ placeholder: 'Ask about any word', onSend: askAbout, disabled: Boolean(typing) || chat.stage.part === 'account' }}
      />
    </>
  );
}
