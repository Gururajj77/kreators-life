import {
  characterHello,
  DEFAULT_REAL_DAY,
  idealDayMoves,
  LIVE_CALL_CENTS,
  money,
  PAYMENTS_LIVE,
  PLAN_CURRENCY,
  RELATIONSHIP_BY_KEY,
  type Host,
  type IdealDay,
  type IconName,
  type MeResponse,
  type Node as PillarNode,
  type NodeKind,
  type Practices,
  type RealDay,
  type RelationshipKey,
  type SessionResponse,
} from '@kreators/shared';
import { BAND_INTRO, bandFocus, PILOT_ASK, type BandCheckView, type BandConfirmBody, type BandView, type MarkerStep } from '@kreators/shared/band';
import type { LifePlanView } from '@kreators/shared/lifePlan';
import { defaultFoundationAnswer, SOUNDS_CARE_LINE, USUAL_DAY } from '@kreators/shared/sessionSounds';
import { useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api, ApiError, errorText } from '../../lib/api';
import { BAND_KEY, bandApi, useBandView } from '../../lib/bandApi';
import { clockOf, todayLocal } from '../../lib/date';
import { explainTyped } from '../../lib/explain';
import { forgetKept, useKept, useKeptRef } from '../../lib/kept';
import { lifePlanApi, type CheckAnswer } from '../../lib/lifePlanApi';
import { keys, useAuthed, useForgetLifePlan, useMe, useRefreshAll } from '../../lib/queries';
import { useSession } from '../../lib/store';
import { AccountForm } from '../AccountFormFull';
import { ChatLinks, ChatScreen, ChoiceChips, typingTime } from '../Chat';
import { payForCall } from '../LiveCall';
import { Pyramid } from '../Pyramid';
import { DaysForm, type DaysDraft, type DaysValue } from '../session/DaysForm';
import type { Deal, SignValue } from '../session/SignCard';
import { BandMarker } from './BandMarker';
import { BandPicks, type BandPicksDraft, type BandPicksValue } from './BandPicks';
import { BandPlanCard, type BandPlanDraft } from './BandPlanCard';
import { BandReveal, type RevealDraft } from './BandReveal';
import { PilotLine } from './BandSummary';

// ---------------------------------------------------------------------------
// The band finder in the strategy session (2026-12-01, round 12, workflow B; the founder: "one band for the whole person", and his yes to the
// plan in plan-final.md). Bumling hosts every line: the picks (seven sets of three, one word screen, one real situation and, only when Teachers
// or Faith leads clearly, one feeling), the reveal and the confirm, one pick inside the band, the days, and the plan with the five areas and
// the signing, which builds the band's and Yourself's pyramids. It copies the short session's machinery (components/Chat.tsx, the kept chat,
// numbered card drafts) and never imports screens/SessionChat.tsx, which everyone the band finder's gate does not let in keeps, unchanged.
// Every word of the founder's table comes from GET /band/words one step at a time and lives in memory only; the chat may hold the person's
// own picked line for the tab, never in storage.
// ---------------------------------------------------------------------------

type PartKey = 'account' | 'picks' | 'band' | 'inside' | 'days' | 'plan' | 'done';
const PART_NAME: Record<PartKey, string> = {
  account: 'Your account',
  picks: 'Your picks',
  band: 'Your band',
  inside: 'Inside your band',
  days: 'Your days',
  plan: 'Your plan',
  done: 'Your pyramids',
};
const PARTS: readonly PartKey[] = ['account', 'picks', 'band', 'inside', 'days', 'plan', 'done'];

interface Msg {
  id: number;
  from: 'bot' | 'you';
  host?: Host;
  text?: string;
  node?: ReactNode;
}
type Chip = { label: string; value: string; icon?: IconName; blurb?: string };
type Send = (value: unknown, label: string) => void;
type Link = { label: string; value: string };
type Ask =
  | { kind: 'chips'; chips: Chip[]; more?: string; links?: Link[] }
  | { kind: 'form'; render: (send: Send) => ReactNode; more?: string; links?: Link[] }
  | { kind: 'wait'; text: string };
type Stage =
  | { part: 'account' }
  | { part: 'pilot' }
  | { part: 'hello' }
  | { part: 'intro' }
  | { part: 'picks' }
  | { part: 'reveal'; card: number }
  | { part: 'inside'; card: number }
  | { part: 'days'; card: number }
  | { part: 'plan'; card: number }
  | { part: 'done' }
  // The gate said no (the band finder is not open on this account any more): one line and Close.
  | { part: 'closed' };
const PART_OF: Record<Stage['part'], PartKey> = {
  account: 'account',
  pilot: 'picks',
  hello: 'picks',
  intro: 'picks',
  picks: 'picks',
  reveal: 'band',
  inside: 'inside',
  days: 'days',
  plan: 'plan',
  done: 'done',
  closed: 'picks',
};

interface Data {
  /** The newest band check, as the server answered it last. */
  check: BandCheckView | null;
  /** The band the person said yes to was set aside before; it came back with the confirm (said once). */
  awayBack: RelationshipKey | null;
  /** The onboard row the confirm wrote (the days change it in place). */
  assessmentId: string | null;
  realDay: RealDay;
  idealDay: IdealDay | null;
  deal: Deal | null;
  practices: Practices;
  /** A routine exists: signing again starts it and its streak again. */
  again: boolean;
}
const NO_PRACTICES: Practices = { mantra: 'none', breathing: 'box', affirmation: '', reading: '' };
// Someone new starts from the starting Sleep block's times (USUAL_DAY) and the usual work hours, never 8:30am and 12:30am.
const NEW_DAY: RealDay = { ...DEFAULT_REAL_DAY, wake: USUAL_DAY.wake, sleep: USUAL_DAY.sleep };
const EMPTY: Data = { check: null, awayBack: null, assessmentId: null, realDay: NEW_DAY, idealDay: null, deal: null, practices: NO_PRACTICES, again: false };
interface Chat {
  log: Msg[];
  stage: Stage;
  data: Data;
  ask: Ask | null;
}
const KNOWN_PARTS = new Set<string>(Object.keys(PART_OF));
/** Whether a kept chat is one this version can carry on; anything else starts again from what the server holds, never read half. */
function fitsNowBand(c: Chat | null | undefined): c is Chat {
  if (!c || !Array.isArray(c.log) || !c.stage || !KNOWN_PARTS.has(c.stage.part)) return false;
  const d = c.data as Partial<Data> | undefined;
  return Boolean(d && typeof d === 'object' && 'check' in d && 'assessmentId' in d && 'deal' in d);
}
const FRESH_CHAT: Chat = { log: [], stage: { part: 'hello' }, data: EMPTY, ask: null };

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const listOf = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const hello = characterHello;
function wordsFrom(nodes: readonly PillarNode[], k: RelationshipKey): Partial<Record<NodeKind, string>> {
  const out: Partial<Record<NodeKind, string>> = {};
  for (const n of nodes) if (n.relationship === k && !out[n.kind]) out[n.kind] = n.title;
  return out;
}
const reasonOf = (e: unknown): string | null => (e instanceof ApiError && typeof e.data.reason === 'string' ? e.data.reason : null);
const isChanged = (e: unknown) => e instanceof ApiError && e.status === 409 && (e.message === 'changed' || e.data.error === 'changed');

export function BandSession() {
  const nav = useNavigate();
  const me = useMe();
  const qc = useQueryClient();
  const refresh = useRefreshAll({ plan: true });
  const forgetPlan = useForgetLifePlan();
  const reduce = useReducedMotion();
  const date = todayLocal();
  const SAVED = ['session', date, 'plan'] as const;
  const saved = useAuthed(SAVED, () => api.sessionPlan(date));
  const band = useBandView();
  const setToken = useSession((st) => st.setToken);
  const [params, setParams] = useSearchParams();
  const closeTo = !me.data?.user.onboardedAt ? '/onboarding' : saved.data?.assessment ? '/tower#life-map' : '/tower';

  const scope = `band-session:${me.data?.user.id ?? 'none'}`;
  const [round, setRound] = useState(0);
  const [kept, setChat] = useKept<Chat>(scope, 'chat', () => FRESH_CHAT);
  const chat = fitsNowBand(kept) ? kept : FRESH_CHAT;
  const [history, setHistory] = useKept<Chat[]>(scope, 'history', []);
  const [typing, setTyping] = useKept<Host | null>(scope, 'typing', null);
  const [notice, setNotice] = useKept<string | null>(scope, 'notice', null);
  const ids = useKeptRef(scope, 'ids', 0);
  const timers = useKeptRef<number[]>(scope, 'timers', []);
  const started = useKeptRef(scope, 'started', false);
  const chatRef = useKeptRef<Chat>(scope, 'chatRef', chat);
  chatRef.current = chat;
  // This run's name, made once and sent with the picks, so picks sent twice (a slow network, two taps) keep one check on the server.
  const runRef = useKeptRef<string | null>(scope, 'run', null);
  // The picks card as it stands, so a word asked in the typing box or a screen left and come back to keeps every pick.
  const picksDraft = useKeptRef<BandPicksDraft | null>(scope, 'picksDraft', null);
  // Each other card asked has its own number and draft, so a card asked anew starts from its own answers and one brought back shows what was sent.
  const cardSeq = useKeptRef(scope, 'cardSeq', 0);
  const cardDrafts = useKeptRef<Record<number, unknown>>(scope, 'cardDrafts', {});
  const nextCard = () => (cardSeq.current += 1);
  const draftOf = <T,>(n: number): T | null => (cardDrafts.current[n] as T | undefined) ?? null;
  const keepDraft = (n: number) => (v: unknown) => {
    cardDrafts.current = { ...cardDrafts.current, [n]: v };
  };
  const greetNote = useKeptRef<string | null>(scope, 'greetNote', null);
  const host: Host = 'bumling';

  // The newest answers, read from the cache so a step right after an await never reads a render's older copy.
  const meNow = () => qc.getQueryData<MeResponse>(keys.me) ?? me.data;
  const savedNow = () => qc.getQueryData<SessionResponse & { plan: LifePlanView }>(SAVED) ?? saved.data;
  const bandNow = () => qc.getQueryData<BandView>(BAND_KEY) ?? band.data;
  const keepAnswer = (r: CheckAnswer) => qc.setQueryData(SAVED, r);

  const clearTimers = () => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  };

  /** Bumling says a few lines, one after another at a typing pace, then the next ask opens. */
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
    // `round` (2026-12-01, fix-b2): Start over forgets the kept refs, so `say` is made again with the new `ids` and `timers`. Kept on the old ones,
    // its lines took ids from the old counter (turn keys repeated) and its timers sat where a second Start over could not stop them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, scope, round],
  );
  const wait = (text: string) => say(host, [], { ask: { kind: 'wait', text } });

  const you = (label: string) => {
    const id = (ids.current += 1);
    setChat((c) => ({ ...c, log: [...c.log, { id, from: 'you', text: label }], ask: null }));
  };

  const builtKeys = (): RelationshipKey[] => (meNow()?.relationships ?? []).filter((r) => r.pillars > 0).map((r) => r.key);
  const bandOf = (d: Data): RelationshipKey | null => d.check?.confirmed ?? savedNow()?.assessment?.band ?? null;

  /** What the server holds, as the chat's starting data. */
  const fromServer = (sd: (SessionResponse & { plan?: LifePlanView }) | undefined): Data => {
    const a = sd?.assessment ?? null;
    return {
      ...EMPTY,
      assessmentId: a?.band ? a.id : null,
      realDay: a?.realDay ?? NEW_DAY,
      idealDay: sd?.plan?.inputs.idealDay ?? a?.idealDay ?? null,
      deal: sd?.contract ? { minDays: sd.contract.minDays, checkinTime: sd.contract.checkinTime, penalty: sd.contract.penalty, signedName: sd.contract.signedName } : null,
      practices: sd?.routine?.practices ?? NO_PRACTICES,
      again: Boolean(sd?.routine),
    };
  };

  /** A refusal of the gate, the email or the pilot, in words, routed to the step that answers it. Answers whether it was one. */
  const gateRefusal = (e: unknown, data: Data): boolean => {
    if (!(e instanceof ApiError) || e.status !== 403) return false;
    const why = reasonOf(e);
    if (why === 'band') {
      say(host, ['The band finder is not open on your account right now.'], { stage: { part: 'closed' }, data, ask: { kind: 'chips', chips: [{ label: 'Close', value: 'close' }] } });
      return true;
    }
    if (why === 'pilot') {
      void qc.invalidateQueries({ queryKey: keys.me });
      goPilot(data);
      return true;
    }
    if (why === 'email') {
      goAccount(['Add an email first, so your answers are saved to your account.']);
      return true;
    }
    return false;
  };

  /** Another tab or a newer check moved first: said in words, then the chat starts from what the server holds. */
  const changedElsewhere = (e: unknown, line = 'Changed somewhere else. Reloaded.') => {
    greetNote.current = line;
    void Promise.all([saved.refetch(), band.refetch()]).then(() => startOver());
    return e;
  };

  // ---- the steps

  const goAccount = (lead: string[] = []) => {
    say(host, [...lead, 'Before we start, let’s make your account, so everything you tell me is saved. Fill in the card below. Your phone number and date of birth are never shown to anyone.'], {
      stage: { part: 'account' },
      ask: {
        kind: 'form',
        render: (send) => <AccountForm initialName={meNow()?.user.displayName ?? ''} onSend={send} />,
        more: 'You need to be 18 or older to join. Your password needs eight or more letters, numbers or signs, and it cannot be your email or a common one. You can change your phone number later in Profile, but not your date of birth.',
      },
    });
  };

  const submitAccount = (rec: Record<string, string>) => {
    wait('Making your account');
    api
      .signup({ email: rec.email ?? '', password: rec.password ?? '', displayName: rec.name || undefined, phone: rec.phone ?? '', birthDate: rec.birthDate ?? '', acceptTerms: rec.acceptTerms === 'yes' })
      .then(async (r) => {
        setToken(r.token);
        await refresh();
        await Promise.all([qc.refetchQueries({ queryKey: keys.me }), band.refetch(), saved.refetch()]);
        resumeRef.current(['Your account is made. Everything you tell me from now on is saved to it.']);
      })
      .catch((e) => {
        setNotice(errorText(e, 'That did not work.'));
        say(host, ['That didn’t go through. The note below says why.'], { stage: { part: 'account' }, ask: { kind: 'form', render: (send) => <AccountForm initialName={rec.name ?? ''} initial={rec} onSend={send} /> } });
      });
  };

  /** The pilot's own yes first: what the team will see, and that leaving is always open (the lead's call on its words in band.ts). */
  const goPilot = (data: Data, lead: string[] = []) => {
    say(host, [...lead, ...PILOT_ASK], {
      stage: { part: 'pilot' },
      data,
      ask: {
        kind: 'chips',
        chips: [
          { label: 'Yes, go ahead', value: 'yes' },
          { label: 'No, thanks', value: 'no' },
        ],
        more: 'If you say no, nothing changes for you. You keep the strategy session as it is today, and the team sees nothing new.',
      },
    });
  };

  const answerPilot = (data: Data, agree: boolean) => {
    wait('Saving your answer');
    bandApi
      .pilot(agree)
      .then(async (brief) => {
        // Someone asked again after an earlier run carries on from it; someone new starts the picks.
        const goOn = async (line: string) => {
          await Promise.all([qc.refetchQueries({ queryKey: keys.me }), band.refetch()]);
          if (bandNow()?.checks.length) return resumeRef.current([line]);
          goIntro(data, [line]);
        };
        if (agree) return goOn('Thank you! Let’s begin.');
        // Off the pilot but the finder still open to them (an admin, the switch open, or a band already theirs): on with the chat.
        if (brief.may || brief.stage) return goOn('No problem. You’re off the pilot, so the team won’t see your band.');
        // Off the pilot and the gate shut: the old strategy session takes over (components/band/SessionRoute.tsx reads GET /me again).
        say(host, ['No problem. Your strategy session stays as it was.'], { stage: { part: 'pilot' }, data, ask: { kind: 'wait', text: 'Opening your strategy session' } });
        timers.current.push(
          window.setTimeout(
            () => {
              // The cached account takes the brief the server just answered first, so SessionRoute hands over to the short session in this
              // very render; a kept chat forgotten while the old brief still said "ask" would draw the pilot's question again for a moment.
              qc.setQueryData<MeResponse>(keys.me, (m) => (m ? { ...m, user: { ...m.user, band: brief } } : m));
              forgetKept(scope);
              void qc.invalidateQueries({ queryKey: keys.me });
              nav('/session', { replace: true });
            },
            reduce ? 0 : 1600,
          ),
        );
      })
      .catch((e) => {
        setNotice(errorText(e, 'That didn’t save.'));
        goPilot(data);
      });
  };

  const goIntro = (data: Data, lead: string[] = []) => {
    say(host, [...lead, BAND_INTRO], {
      stage: { part: 'intro' },
      data,
      ask: {
        kind: 'chips',
        chips: [{ label: 'Start', value: 'start' }],
        more: 'Every line belongs to one of seven bands, from Servitude at the base to Faith at the top. Your picks show which one pulls at you most right now. There are no right answers, and you get the final say.',
      },
    });
  };

  const goPicks = (data: Data, lead: string[] = []) => {
    if (!runRef.current) runRef.current = crypto.randomUUID();
    const bank = bandNow()?.nextBank ?? 'a';
    say(host, lead, {
      stage: { part: 'picks' },
      data,
      ask: {
        kind: 'form',
        render: (send) => (
          <BandPicks
            bank={bank}
            initial={picksDraft.current}
            onDraft={(d) => {
              picksDraft.current = d;
            }}
            onSend={send}
          />
        ),
        more: 'Most like you is the line that fits you best lately. Least like you is the one that fits you least. If two feel close, go with your gut. You can go back and change a pick before you send them.',
      },
    });
  };

  const sendPicks = (data: Data, v: BandPicksValue) => {
    const ref = runRef.current ?? (runRef.current = crypto.randomUUID());
    wait('Bumling is reading your picks');
    bandApi
      .picks({ ref, kind: 'onboard', bank: v.bank, sets: v.sets, words: v.words, situation: v.situation, feeling: v.feeling })
      .then((r) => {
        // The picks are a record now: Change my last answer never reaches back across them.
        setHistory([]);
        picksDraft.current = null;
        runRef.current = null;
        void band.refetch();
        goReveal({ ...data, check: r.check });
      })
      .catch((e) => {
        if (gateRefusal(e, data)) return;
        if (e instanceof ApiError && e.status === 409 && !e.data.duplicate) {
          // Another run was saved first (another tab), so the bank moved on: fresh lines under a new name.
          qc.removeQueries({ queryKey: ['band-words', 'picks'] });
          picksDraft.current = null;
          runRef.current = null;
          void band.refetch().then(() => goPicks(data, ['Your picks went out of date, so here are fresh lines.']));
          return;
        }
        setNotice(errorText(e, 'Your picks did not send.'));
        // The card comes back with its draft and the same name, so a send that did land is found, never made twice.
        goPicks(data);
      });
  };

  /** The reveal: when a heavy feeling moved the finding down, the care line comes first. `again` asks the same card again with its draft. */
  const goReveal = (data: Data, lead: string[] = [], opts: { again?: number; startAgain?: boolean } = {}) => {
    const check = data.check;
    if (!check) return goIntro(data);
    const n = opts.again ?? nextCard();
    say(host, [...lead, ...(check.heavy ? [SOUNDS_CARE_LINE] : [])], {
      stage: { part: 'reveal', card: n },
      data,
      ask: {
        kind: 'form',
        render: (send) => <BandReveal check={check} initial={draftOf<RevealDraft>(n)} onDraft={keepDraft(n)} onSend={send} />,
        more: 'Your picks lean toward one of seven bands, from Servitude at the base to Faith at the top. Yes keeps it. Let me pick lets you choose any band yourself, and you can take the band finder again later.',
        ...(opts.startAgain ? { links: [{ label: 'Start again', value: '__again' }] } : {}),
      },
    });
  };

  const sendConfirm = (data: Data, body: BandConfirmBody, n: number) => {
    const check = data.check;
    if (!check) return goIntro(data);
    wait('Bumling is setting up your band');
    bandApi
      .confirm(check.id, body)
      .then(async (r) => {
        // The band is a record now (a confirm is final for its check): Change my last answer never reaches back across it.
        setHistory([]);
        void forgetPlan();
        await refresh();
        const [sd] = await Promise.all([qc.fetchQuery({ queryKey: SAVED, queryFn: () => api.sessionPlan(date), staleTime: 0 }), qc.refetchQueries({ queryKey: keys.me })]);
        const next: Data = { ...fromServer(sd), check: r.check, awayBack: r.awayBack, assessmentId: r.assessmentId };
        goInside(next, r.awayBack ? [`${nameOf(r.awayBack)} was set aside before. It’s your band now, so it’s back.`] : []);
      })
      .catch((e) => {
        if (gateRefusal(e, data)) return;
        if (isChanged(e)) return void changedElsewhere(e);
        if (e instanceof ApiError && e.status === 409) return void changedElsewhere(e, e.message);
        setNotice(errorText(e, 'That didn’t save.'));
        goReveal(data, [], { again: n });
      });
  };

  /** One pick inside the band. `awayBack` is said once, by the confirm. */
  const goInside = (data: Data, lead: string[] = [], again?: number) => {
    const check = data.check;
    const b = check?.confirmed ?? null;
    if (!check || !b) return goIntro(data);
    const n = again ?? nextCard();
    say(host, [...lead, `One more pick, inside the ${nameOf(b)} band.`], {
      stage: { part: 'inside', card: n },
      data,
      ask: {
        kind: 'form',
        render: (send) => <BandMarker checkId={check.id} bank={check.bank} band={b} initial={draftOf<MarkerStep>(n)} onDraft={keepDraft(n)} onSend={send} />,
        more: 'Pick the line that sounds most like you lately. It shows where you sit inside your band right now, and it can move when you check in again later.',
      },
    });
  };

  const saveMarker = (data: Data, step: MarkerStep, n: number) => {
    const check = data.check;
    if (!check) return goIntro(data);
    wait('Saving your pick');
    bandApi
      .marker(check.id, step)
      .then((r) => {
        void qc.invalidateQueries({ queryKey: keys.me });
        void band.refetch();
        goDays({ ...data, check: r.check, awayBack: null });
      })
      .catch((e) => {
        if (gateRefusal(e, data)) return;
        if (isChanged(e)) return void changedElsewhere(e);
        setNotice(errorText(e, 'That didn’t save.'));
        goInside(data, [], n);
      });
  };

  const goDays = (data: Data, lead: string[] = [], again?: number) => {
    const n = again ?? nextCard();
    say(host, [...lead, 'Now your days. On your last day, when did you wake up and turn the lights out? And when would you like to?'], {
      stage: { part: 'days', card: n },
      data,
      ask: {
        kind: 'form',
        render: (send) => <DaysForm lean initial={draftOf<DaysDraft>(n) ?? { last: data.realDay, ideal: data.idealDay }} onDraft={keepDraft(n)} onSend={send} />,
        more: `Each week you keep your routine, wake-up and lights out move thirty minutes toward the times you’d like, until you get there. Work hours are optional; until you set them, your routine uses ${clockOf(DEFAULT_REAL_DAY.workStart)} to ${clockOf(DEFAULT_REAL_DAY.workEnd)}.`,
      },
    });
  };

  const saveDays = (data: Data, days: DaysValue, n: number) => {
    const next: Data = { ...data, realDay: days.last, idealDay: days.ideal };
    const id = data.assessmentId;
    if (!id) return void changedElsewhere(null);
    wait('Bumling is working out your plan');
    lifePlanApi
      .changeCheck({ id, realDay: days.last, idealDay: days.ideal, date })
      .then((r) => {
        void forgetPlan();
        keepAnswer(r);
        goPlan(next);
      })
      .catch((e) => {
        if (isChanged(e)) return void changedElsewhere(e);
        setNotice(errorText(e, 'That didn’t save.'));
        goDays(next, [], n);
      });
  };

  const goPlan = (data: Data, lead: string[] = [], again?: number) => {
    const b = bandOf(data);
    if (!b) return goIntro(data);
    const n = again ?? nextCard();
    say(host, [...lead, 'Here’s your plan. Sign it, and your pyramids are built straight away.'], {
      stage: { part: 'plan', card: n },
      data,
      ask: {
        kind: 'form',
        render: (send) => <BandPlanCard band={b} date={date} deal={data.deal} again={data.again} built={builtKeys()} draft={draftOf<BandPlanDraft>(n)} onDraft={keepDraft(n)} onSend={send} />,
        more: 'Your band and Yourself are your focus. Their pyramids hold your tasks, and Daily and Plan my week put them first. The deal is how many days a week you keep your morning routine. The app checks each week once your Sunday is over, and a short week costs only what you picked.',
      },
    });
  };

  /** The focus pillars not built yet, from their templates with no questions, in one build (6.8). */
  const buildFocus = async (focus: RelationshipKey[]): Promise<{ built: RelationshipKey[]; nodes: PillarNode[] }> => {
    const done = builtKeys();
    const todo = focus.filter((k) => !done.includes(k));
    if (!todo.length) return { built: [], nodes: [] };
    const answered = (k: RelationshipKey) => meNow()?.relationships.find((r) => r.key === k)?.answered ?? false;
    const unanswered = todo.filter((k) => !answered(k));
    if (unanswered.length) await api.onboard({ answers: unanswered.map(defaultFoundationAnswer) });
    const b = await api.build(todo, date);
    return { built: todo, nodes: b.nodes };
  };

  const doneChips = (call: boolean): Chip[] => [{ label: 'Open my pillars', value: 'go' }, { label: 'Add my practices', value: 'practices' }, ...(call ? [{ label: 'Ask for a live call', value: 'call' }] : [])];
  const callMore = `The live call is a person going through your plan with you, for ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}. ${PAYMENTS_LIVE ? 'You pay when you ask.' : 'Nothing is charged yet: the team writes to you to set a time.'} Saying no changes nothing.`;

  const builtLines = (r: { built: RelationshipKey[]; nodes: PillarNode[]; failed: boolean }, signed: boolean): (string | { node: ReactNode })[] => {
    if (r.failed) return [signed ? 'Your plan is saved, but the pyramids did not build. Build them from your life map, under Pillars.' : 'The pyramids did not build. Build them from your life map, under Pillars.'];
    if (!r.built.length) return [signed ? 'Signed! Your plan is saved, and your pyramids are already built.' : 'Your pyramids are already built.'];
    const many = r.built.length > 1;
    const head = `${signed ? 'Signed! ' : ''}Your ${listOf(r.built.map(nameOf))} ${many ? 'pyramids are' : 'pyramid is'} ready, and ${many ? 'their first tasks are' : 'its first task is'} on Daily today.`;
    return [head, ...r.built.map((k, i) => ({ node: <Pyramid relationship={k} words={wordsFrom(r.nodes, k)} compact caption={i === r.built.length - 1} /> }))];
  };

  const signAndBuild = (data: Data, v: SignValue, n: number) => {
    const b = bandOf(data);
    if (!b) return goIntro(data);
    const focus = bandFocus(b);
    wait('Signing and building your pyramids');
    api
      .submitPlan({ focus, practices: data.practices, contract: v.contract, date })
      .then(async () => {
        // A signed plan is a record: Change my last answer never reaches back across it.
        setHistory([]);
        let r: { built: RelationshipKey[]; nodes: PillarNode[]; failed: boolean };
        try {
          r = { ...(await buildFocus(focus)), failed: false };
        } catch {
          r = { built: [], nodes: [], failed: true };
        }
        await refresh();
        const lines = builtLines(r, true);
        lines.push('Your routine starts tomorrow morning on Daily, built from your times.');
        lines.push(
          !data.idealDay
            ? 'Each week you keep your deal, wake-up and lights out move thirty minutes earlier.'
            : idealDayMoves(data.realDay, data.idealDay)
              ? 'Each week you keep your deal, wake-up and lights out move thirty minutes toward the times you’d like.'
              : 'The times you’d like match your last day, so wake-up and lights out stay where they are.',
        );
        lines.push('Add your practices on the life map whenever you like.');
        say(host, lines, { stage: { part: 'done' }, data: { ...data, deal: v.contract, again: true }, ask: { kind: 'chips', chips: doneChips(true), more: callMore } });
      })
      .catch((e) => {
        setNotice(errorText(e, 'That didn’t sign.'));
        goPlan(data, [], n);
      });
  };

  /** Build my pyramids (a plan signed before its pyramids were built), outside the signing. */
  const buildOnly = (data: Data) => {
    const b = bandOf(data);
    if (!b) return goIntro(data);
    wait('Building your pyramids');
    buildFocus(bandFocus(b))
      .then((r) => ({ ...r, failed: false }))
      .catch(() => ({ built: [] as RelationshipKey[], nodes: [] as PillarNode[], failed: true }))
      .then(async (r) => {
        await refresh();
        say(host, builtLines(r, false), { stage: { part: 'done' }, data, ask: { kind: 'chips', chips: doneChips(false) } });
      });
  };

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

  // ---- resume (B-CONTRACT 6.4), from GET /session?plan=1, GET /band and GET /me's band brief

  const resume = (greet: string[]) => {
    const m = meNow();
    const sd = savedNow();
    const bv = bandNow();
    if (!m || !sd || !bv) return;
    const note = greetNote.current ? [greetNote.current] : [];
    greetNote.current = null;
    const first = m.user.displayName ? `Hi ${m.user.displayName}.` : 'Hi.';
    const lead = (line: string) => [...note, ...greet, line];
    const data = fromServer(sd);
    if (m.user.band?.pilot === 'ask') return goPilot(data, lead(`${first} ${hello('bumling')}`));
    const c0 = bv.checks[0] ?? null;
    if (!c0) return goIntro(data, lead(sd.assessment ? `${first} We changed how we find where you are. A few quick picks.` : `${first} ${hello('bumling')}`));
    const withCheck: Data = { ...data, check: c0 };
    if (!c0.confirmed) return goReveal(withCheck, lead(`${first} Welcome back! Your picks are saved.`), { startAgain: true });
    const a = sd.assessment;
    const own = Boolean(a && a.bandCheckId === c0.id);
    const d: Data = { ...withCheck, assessmentId: own ? a!.id : null };
    if (c0.marker === null && own) return goInside(d, lead(`${first} Welcome back!`));
    const again = { label: 'Start again', value: 'again' };
    if (!own || !a) {
      say(host, lead(`${first} Welcome back! Let’s take the band finder again.`), { stage: { part: 'hello' }, data: d, ask: { kind: 'chips', chips: [again] } });
      return;
    }
    const signedHere = Boolean(sd.contract && sd.contract.signedAt >= a.createdAt);
    if (!signedHere) {
      say(host, lead(`${first} Welcome back! Your answers so far are saved.`), { stage: { part: 'hello' }, data: d, ask: { kind: 'chips', chips: [{ label: 'Carry on', value: 'carry' }, again] } });
      return;
    }
    if (a.focus.some((k) => !builtKeys().includes(k))) {
      say(host, lead(`${first} Your plan is signed. The last step is building your pyramids.`), { stage: { part: 'hello' }, data: d, ask: { kind: 'chips', chips: [{ label: 'Build my pyramids', value: 'build' }, again] } });
      return;
    }
    say(host, lead(`${first} You’ve done this session before. What would you like to do?`), {
      stage: { part: 'hello' },
      data: d,
      ask: {
        kind: 'chips',
        chips: [{ label: 'Change my deal', value: 'deal' }, again],
        // What really happens (fix-b2): a yes to a band moves the focus at once; signing again starts the routine and its streak again.
        more: 'Start again runs the band finder again. Say yes to a band and your focus moves to it straight away, while your routine and deal stay until you sign again. Change my deal signs your plan again, so your routine and its streak start fresh from your times.',
      },
    });
  };
  const resumeRef = useKeptRef(scope, 'resume', resume);
  resumeRef.current = resume;

  /** Start again: a new run of the band finder; the plan signed before stays until a new one is signed. */
  const startAgain = (data: Data) => {
    runRef.current = null;
    picksDraft.current = null;
    setHistory([]);
    goIntro({ ...data, check: null });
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
    const obj = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

    if (str === '__again') return startAgain(d);
    if (s.part === 'account') return submitAccount(obj as Record<string, string>);
    if (s.part === 'pilot') return answerPilot(d, str === 'yes');
    if (s.part === 'closed') return nav(closeTo, { replace: true });
    if (s.part === 'intro') return goPicks(d);
    if (s.part === 'picks') return sendPicks(d, obj as unknown as BandPicksValue);
    if (s.part === 'reveal') return sendConfirm(d, obj as unknown as BandConfirmBody, s.card);
    if (s.part === 'inside') return saveMarker(d, value as MarkerStep, s.card);
    if (s.part === 'days') return saveDays(d, obj as unknown as DaysValue, s.card);
    if (s.part === 'plan') return signAndBuild(d, obj as unknown as SignValue, s.card);
    if (s.part === 'hello') {
      if (str === 'retry') return void Promise.all([saved.refetch(), band.refetch()]).then(() => resumeRef.current([]));
      if (str === 'carry') return goDays(d);
      if (str === 'build') return buildOnly(d);
      if (str === 'deal') return goPlan(d);
      return startAgain(d);
    }
    if (s.part === 'done') {
      if (str === 'practices') return nav('/tower#practices', { replace: true });
      if (str === 'call') {
        wait('Asking the team for your live call');
        void askForLiveCall().then((line) => say(host, [line], { stage: { part: 'done' }, ask: { kind: 'chips', chips: doneChips(false) } }));
        return;
      }
      nav('/tower', { replace: true });
    }
  };

  /** Off the pilot from the intro or the picks: with the gate shut the short session takes over (SessionRoute reads the brief), so this chat is forgotten. */
  const leftPilot = (brief: { may: boolean; stage: unknown }) => {
    if (!brief.may && !brief.stage) forgetKept(scope);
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
    if (!fitsNowBand(prev)) return startOver();
    setHistory((h) => h.slice(0, -1));
    setChat(prev);
  };

  const tellMore = (more: string) => {
    const id = (ids.current += 1);
    setChat((c) => ({ ...c, log: [...c.log, { id, from: 'bot', host, text: more }], ask: c.ask && 'more' in c.ask ? { ...c.ask, more: undefined } : c.ask }));
  };

  // A chat kept in this tab that this version cannot carry on starts again cleanly, from what the server holds.
  useEffect(() => {
    if (kept !== chat) startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept, chat]);

  useEffect(() => {
    if (kept !== chat || started.current || !me.data) return;
    if (!me.data.user.email) {
      started.current = true;
      const first = me.data.user.displayName ? `Hi ${me.data.user.displayName}.` : 'Hi.';
      goAccount([`${first} ${hello('bumling')}`]);
      return;
    }
    if (saved.isError || band.isError) {
      started.current = true;
      say(host, ['This did not load. Check your connection, then tap Try again.'], { stage: { part: 'hello' }, ask: { kind: 'chips', chips: [{ label: 'Try again', value: 'retry' }] } });
      return;
    }
    if (!saved.data || !band.data) return;
    started.current = true;
    resume([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.data, saved.isError, band.data, band.isError, me.data, say, reduce, round, kept, chat]);

  // ?fresh (Run the session again) starts a new conversation. The old monthly check and map walk (?check=monthly, ?walk=1) are not this
  // chat's: with a band they are taken off the address.
  useEffect(() => {
    if (!params.has('fresh') && !params.has('walk') && !params.has('check')) return;
    const fresh = params.has('fresh');
    const rest = new URLSearchParams(params);
    rest.delete('fresh');
    rest.delete('walk');
    rest.delete('check');
    setParams(rest, { replace: true });
    if (fresh) startOver();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // A question typed at any point gets a plain answer, and the card waits under it.
  const askAbout = (text: string) => {
    const c = chatRef.current;
    const id = (ids.current += 1);
    setChat((x) => ({ ...x, log: [...x.log, { id, from: 'you', text }] }));
    const lines = explainTyped(text);
    say(host, lines.length ? [...lines, 'Anything else? If not, carry on below.'] : ['I can explain the app’s words, like Daily, a pillar or any of the seven. To answer, use the card below.'], { ask: c.ask });
  };

  const parts = me.data?.user.email ? PARTS.filter((p) => p !== 'account') : PARTS;
  const partNow = PART_OF[chat.stage.part];
  const at = Math.max(0, parts.indexOf(partNow));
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
    const body = ask.kind === 'chips' ? <ChoiceChips choices={ask.chips} onPick={(c) => answer(c.value, c.label)} full /> : ask.render((v, label) => answer(v, label));
    const links = [
      ...('links' in ask && ask.links ? ask.links.map((l) => ({ label: l.label, onClick: () => answer(l.value, l.label), own: true })) : []),
      ...(ask.more ? [{ label: 'Tell me more', onClick: () => tellMore(ask.more!) }] : []),
      ...(history.length > 0 ? [{ label: 'Change my last answer', onClick: undo }] : []),
    ];
    // The way off the pilot before any reveal (fix-b2): on the intro and the picks too, not only under the reveal and on the life map.
    const pilotHere = chat.stage.part === 'intro' || chat.stage.part === 'picks';
    return (
      <>
        {body}
        <ChatLinks items={links} />
        {pilotHere && <PilotLine className="mt-sm" onLeft={leftPilot} />}
      </>
    );
  })();

  return (
    <ChatScreen
      title="Strategy session"
      step={PART_NAME[partNow]}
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
