import { CONTRACT_MIN_DAYS_DEFAULT, PENALTIES, RELATIONSHIP_BY_KEY, RELATIONSHIPS, type Contract, type RelationshipKey } from '@kreators/shared';
import { firstToBuild } from '@kreators/shared/sessionSounds';
import { Check } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { clockOf } from '../../lib/date';
import { FIELD } from '../../lib/ui';
import { ChatActions, chip } from '../Chat';
import { Fold } from '../Fold';
import { Icon } from '../Icon';
import { StickyAction } from '../StickyAction';

export type Deal = Pick<Contract, 'minDays' | 'checkinTime' | 'penalty' | 'signedName'>;
export interface SignValue {
  focus: RelationshipKey[];
  contract: Deal;
}
export interface SignCardProps {
  /** The relationships on this map and not set aside, any order (drawn bottom up). */
  choices: readonly RelationshipKey[];
  /** Ticked at first: the server's suggested focus (every one that needs work), or the focus kept before. */
  initial: readonly RelationshipKey[];
  /** The focus pillars whose pyramid is already built, so the live line names the one built now. */
  built: readonly RelationshipKey[];
  /** The account's name: signing takes it in one tap. Empty, a name field asks for it. */
  name: string;
  /** The deal as it stands (the last one signed, else the defaults). */
  deal?: Partial<Deal> | null;
  /** A routine already exists: signing again starts it and its streak again, said in words. */
  again?: boolean;
  /** Only the focus (Change my focus): no deal, no signing. */
  focusOnly?: boolean;
  /**
   * Only the deal (Change my deal; 2026-12-01, round 12 C, workflow B's settled question: it updates the deal and never signs again): the
   * three controls in sight, "Save my deal", and no focus or signature. The routine and its streak stay as they are.
   */
  dealOnly?: boolean;
  /**
   * A focus that is not the person's to tick (2026-12-01, round 12, the band finder: the band and Yourself): `line` stands in for the chips
   * ("Work on Family and Yourself."), `note` is its status line ("Both pyramids are built when you sign."), the focus sent is `initial`, and
   * while `waiting` holds words (Change the order open on the same card) signing waits, with those words as its line.
   */
  fixed?: { line: string; note: string; waiting?: string | null } | null;
  /**
   * The card's own draft (`onDraft`), when a word asked in the typing box draws it again, or Change my last answer brings it back: its ticks,
   * the deal and a typed name win over `initial` and `deal` (the verify pass, 2026-11-30).
   */
  draft?: SignDraft | null;
  onDraft?: (draft: SignDraft) => void;
  onSend: (value: SignValue, label: string) => void;
}
/** The card as it stands, for the chat's draft. */
export interface SignDraft {
  focus: RelationshipKey[];
  deal: Deal;
  typed: string;
}

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const listOf = (xs: readonly string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** What a short week costs, in one plain line. */
const COSTS: Record<Contract['penalty'], string> = {
  streak: 'A short week resets your routine streak.',
  unlock: 'A short week only holds your times where they are.',
  roster: 'A short week shows on your coach’s list.',
};
const card = (on: boolean) => `toy toy-flat w-full rounded-tile border-2 p-sm text-left ${on ? 'border-ink bg-card' : 'border-line bg-card'}`;

/**
 * Your plan in one card (2026-11-30, the short strategy session): the relationships to work on, ticked from the server's suggestion (any
 * number, at least one), which one's pyramid is built now (the lowest, `firstToBuild`: the lead's call, the founder may change it), the deal
 * in one line with its three controls in a closed "Change the deal" fold, and one button that signs it with the account's name (the lead's
 * call: one tap, the name shown on the button). With no name on the account, a name field asks for it.
 */
export function SignCard({ choices, initial, built, name, deal, again = false, focusOnly = false, dealOnly = false, fixed = null, draft = null, onDraft, onSend }: SignCardProps) {
  const ordered = RELATIONSHIPS.map((r) => r.key).filter((k) => choices.includes(k));
  const [focus, setFocus] = useState<RelationshipKey[]>(() => {
    const start = ordered.filter((k) => (draft?.focus ?? initial).includes(k));
    return start.length || draft ? start : ordered.slice(0, 1);
  });
  const [c, setC] = useState<Deal>(() =>
    draft
      ? { ...draft.deal, signedName: name.trim() }
      : {
          minDays: deal?.minDays ?? CONTRACT_MIN_DAYS_DEFAULT,
          checkinTime: deal?.checkinTime ?? '21:00',
          penalty: deal?.penalty ?? 'streak',
          signedName: name.trim(),
        },
  );
  const [typed, setTyped] = useState(() => draft?.typed ?? '');
  useEffect(() => {
    onDraft?.({ focus, deal: c, typed });
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, c, typed]);
  const ids = useId();
  // A fixed focus is always `initial`, never a tick or a draft's.
  const picked = ordered.filter((k) => (fixed ? initial : focus).includes(k));
  const toggle = (k: RelationshipKey) => setFocus((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));
  const first = firstToBuild(picked, built);
  const lowest = picked[0] ?? null;
  const rest = picked.filter((k) => k !== first && !built.includes(k));
  // Change my focus saves the ticks and builds nothing (the round-11 review): the line says what is not built yet, and the chat offers it next.
  const firstLine = !first
    ? picked.length
      ? 'Your pyramids for these are built already.'
      : 'Keep at least one.'
    : focusOnly
      ? `${nameOf(first)} has no pyramid yet. You can build it once you save.`
      : `${first === lowest ? `Start with ${nameOf(first)}, the lowest.` : `${nameOf(first)} is next.`} Its pyramid is built now${rest.length ? '; the others wait on your life map.' : '.'}`;
  const signer = (name.trim() || typed.trim()).slice(0, 80);
  // The button says the first name only, so a long name never runs past it; the whole name is the signature.
  const short = signer.split(/\s+/)[0] ?? signer;
  const focusWords = fixed ? fixed.line : `Work on ${listOf(picked.map(nameOf))}.`;
  const dealWords = `${c.minDays} days a week, check-in at ${clockOf(c.checkinTime)}.`;
  const send = () => {
    if (dealOnly) return onSend({ focus: [], contract: { ...c, signedName: name.trim() } }, `My deal: ${dealWords} ${COSTS[c.penalty]}`);
    if (!picked.length || fixed?.waiting) return;
    if (focusOnly) return onSend({ focus: picked, contract: { ...c, signedName: signer } }, focusWords);
    if (!signer) return;
    onSend({ focus: picked, contract: { ...c, signedName: signer } }, `${focusWords} ${dealWords} Signed ${signer}.`);
  };
  // The deal's three controls, in a closed fold on the sign card and in sight on Change my deal.
  const dealControls = (
    <>
      <p id={`${ids}-days`} className="m-0 text-subhead font-semibold">
        Days a week, at least
      </p>
      <div className="mt-xs flex flex-wrap gap-xs" role="group" aria-labelledby={`${ids}-days`}>
        {[3, 4, 5, 6, 7].map((n) => (
          <button key={n} type="button" aria-pressed={c.minDays === n} className={chip(c.minDays === n)} onClick={() => setC({ ...c, minDays: n })}>
            {n}
          </button>
        ))}
      </div>
      <label className="mt-sm block">
        <span className="block text-subhead font-semibold">Daily check-in time</span>
        <input type="time" value={c.checkinTime} onChange={(e) => setC({ ...c, checkinTime: e.target.value || '21:00' })} className={FIELD} />
        <span className="mt-xs block text-caption text-ink-soft">A reminder lands in your inbox at this time on any day you have not checked in.</span>
      </label>
      <p id={`${ids}-week`} className="mt-sm m-0 text-subhead font-semibold">
        When a week falls short
      </p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0" aria-labelledby={`${ids}-week`}>
        {PENALTIES.map((p) => (
          <li key={p.key}>
            <button type="button" aria-pressed={c.penalty === p.key} onClick={() => setC({ ...c, penalty: p.key })} className={card(c.penalty === p.key)}>
              <span className="block text-card-title">{p.name}</span>
              <span className="block text-card-note text-ink-soft">{p.blurb}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
  if (dealOnly) {
    return (
      <div>
        <p className="m-0 text-subhead">
          <span className="font-semibold">Your deal:</span> {dealWords} {COSTS[c.penalty]}
        </p>
        <div className="mt-sm">{dealControls}</div>
        <StickyAction label="Save your deal">
          <ChatActions full next="Save my deal" onNext={send} />
        </StickyAction>
        <p className="mt-xs m-0 text-center text-caption text-ink-soft">Your routine and its streak stay as they are.</p>
      </div>
    );
  }
  return (
    <div>
      {fixed ? (
        <div>
          <p className="m-0 text-subhead font-semibold">{fixed.line}</p>
          <p role="status" className="mt-xs m-0 text-subhead text-ink-soft">
            {fixed.waiting || fixed.note}
          </p>
        </div>
      ) : (
      <div role="group" aria-labelledby={`${ids}-work`}>
        <p id={`${ids}-work`} className="m-0 text-subhead font-semibold">
          Work on
        </p>
        <div className="mt-xs fill-row-all flex flex-wrap gap-xs">
          {ordered.map((k) => {
            const on = focus.includes(k);
            return (
              <button key={k} type="button" aria-pressed={on} data-pillar={k} onClick={() => toggle(k)} className={`${chip(on)} text-left`}>
                {on && <Icon icon={Check} size={16} strokeWidth={3} className="mr-xs inline-block align-[-3px]" />}
                {nameOf(k)}
              </button>
            );
          })}
        </div>
        <p role="status" className="mt-xs m-0 text-subhead text-ink-soft">
          {firstLine}
        </p>
      </div>
      )}
      {!focusOnly && (
        <>
          <p className="mt-sm m-0 text-subhead">
            <span className="font-semibold">Your deal:</span> {dealWords} {COSTS[c.penalty]}
          </p>
          <Fold title="Change the deal" className="mt-xs">
            {dealControls}
          </Fold>
          {!name.trim() && (
            <label className="mt-sm block">
              <span className="block text-subhead font-semibold">Your name, to sign</span>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={80} autoComplete="name" className={FIELD} />
            </label>
          )}
        </>
      )}
      <StickyAction label={focusOnly ? 'Save your focus' : 'Sign your plan'}>
        <ChatActions full next={focusOnly ? 'Save my focus' : name.trim() ? `Sign it as ${short}` : 'Sign it'} ready={picked.length > 0 && (focusOnly || Boolean(signer)) && !fixed?.waiting} onNext={send} />
      </StickyAction>
      {!focusOnly && (
        <p className="mt-xs m-0 text-center text-caption text-ink-soft">
          {again ? 'Signing again starts your routine and its streak again from these times.' : 'A promise to yourself. It lives on your life map.'}
        </p>
      )}
    </div>
  );
}
