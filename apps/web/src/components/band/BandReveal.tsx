import { characterTitle, RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import {
  BAND_COLOUR,
  BAND_KEYS,
  bandIndex,
  bandStartLine,
  circleAgainLine,
  closeBehindLine,
  closerToLabel,
  monthlyLeanLine,
  moveToLabel,
  planFromBand,
  REVEAL_CAPTION,
  REVEAL_LIVE,
  REVEAL_MEANS,
  REVEAL_PART_LABEL,
  REVEAL_PARTS,
  REVEAL_PICKED,
  REVEAL_YOURS,
  revealKey,
  revealWords,
  stayWithLabel,
  type BandCheckView,
  type BandConfirmBody,
} from '@kreators/shared/band';
import { LOWER_READING } from '@kreators/shared/bandPath';
import { SOUNDS_CARE_LINE } from '@kreators/shared/sessionSounds';
import { useEffect, useId, useState } from 'react';
import { useBandWords } from '../../lib/bandApi';
import { fillVar } from '../../lib/relFill';
import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { ChatActions } from '../Chat';
import { ErrorLine } from '../ErrorLine';
import { Fold } from '../Fold';
import { Busy, Skeleton } from '../Skeleton';
import { StickyAction } from '../StickyAction';
import { radioPill } from '../session/radioPill';
import { BandPicture } from './BandPicture';
import { PilotLine } from './BandSummary';

/** The card as it stands, for the chat's draft: whether Let me pick is open, and the band picked there. */
export interface RevealDraft {
  picking: boolean;
  pick: RelationshipKey | null;
}
export interface BandRevealProps {
  check: BandCheckView;
  /** A monthly check: the band being worked on now, so a reading that leans away is said as such (C's 6.3). */
  stage?: RelationshipKey | null;
  initial?: RevealDraft | null;
  onDraft?: (d: RevealDraft) => void;
  onSend: (value: BandConfirmBody, label: string) => void;
}

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
/** A long pick line keeps its words whole on a phone: two lines show there, the rest from the tablet up (light text on a phone). */
const PHONE_LINES = 2;

/**
 * The band reveal and the confirm (2026-12-01, round 12; the founder approved its words, plan-final section 3b): the band's colour and guide,
 * where the picks point, the lines picked as most like you, the seven as a small picture with the finding lit, "close behind" only when the
 * two are within a point, where we would start, then Yes, that's me, Closer to the one behind (only with one) and Let me pick. What the band
 * means waits in a closed fold. Under the card, every time: the picks are a starting point, the session's care line (said by Bumling above
 * the card instead when a heavy feeling moved the finding down), and that a band compares picks with each other, not with other people.
 * No number and nothing of the scale.
 */
export function BandReveal({ check, stage = null, initial, onDraft, onSend }: BandRevealProps) {
  const w = useBandWords('reveal', check.id, check.bank);
  const [picking, setPicking] = useState(initial?.picking ?? false);
  const [pick, setPick] = useState<RelationshipKey | null>(initial?.pick ?? null);
  const ids = useId();
  useEffect(() => {
    onDraft?.({ picking, pick });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picking, pick]);

  if (w.isPending) {
    return (
      <Busy label="Loading your band" className="flex flex-col gap-xs">
        <Skeleton className="h-[320px] w-full rounded-tile" />
      </Busy>
    );
  }
  if (w.isError || !w.data) {
    return (
      <div>
        <ErrorLine e="Your band did not load. Check your connection, then try again." />
        <Button variant="outline" size="sm" className="mt-xs" onClick={() => void w.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  const items = w.data.items;
  const f = check.finding;
  const alt = check.alternative;
  const picked = check.mostKeys.map((k) => items[k]?.text ?? '').filter(Boolean);
  const parts = REVEAL_PARTS.map((p) => ({ p, text: items[revealKey(f, p)]?.text ?? '' })).filter((x) => x.text);
  // A monthly check whose picks lean away from the band being worked on (C's 6.3): staying is the default; lower is a switch on a yes, and
  // higher is never one tap (moving up is the moving-on offer's).
  const away = check.kind === 'monthly' && stage && stage !== f ? (bandIndex(f) < bandIndex(stage) ? 'lower' : 'higher') : null;
  const said = revealWords(check);
  const yes = () => onSend({ how: 'yes' }, away === 'lower' ? `${moveToLabel(f)}.` : 'Yes, that’s me.');
  const closer = () => alt && onSend({ how: 'alternative' }, `${closerToLabel(alt)}.`);
  const stay = () => stage && onSend({ how: 'picked', band: stage }, `${stayWithLabel(stage)}.`);
  const mine = () => pick && onSend({ how: 'picked', band: pick }, `My band is ${nameOf(pick)}.`);
  return (
    <div>
      <div data-pillar={f} className="rounded-tile p-md" style={{ background: `var(--soft-${f})` }}>
        <div className="flex items-center gap-sm">
          <Avatar relationship={f} size={48} decorative />
          <p className="m-0 text-subhead font-semibold">{characterTitle(f)}</p>
        </div>
        <p className="mt-sm m-0 text-title3">{away ? monthlyLeanLine(f) : said.opener}</p>
        {away === 'lower' && <p className="mt-xs m-0 text-callout">{LOWER_READING}</p>}
        {!away && said.own && <p className="mt-xs m-0 text-callout">{said.own}</p>}
        {/* The whole picture right after the opener (the founder: "why is the band list not shown?"), never under a held button. */}
        <div className="mt-sm">
          <BandPicture finding={f} alternative={alt} closeBehind={check.closeBehind} />
        </div>
        {!check.heavy && !away && <p className="mt-sm m-0 text-callout">{REVEAL_LIVE}</p>}
        {picked.length > 0 && (
          <>
            <p className="mt-sm m-0 text-subhead font-semibold">{REVEAL_PICKED}</p>
            <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
              {picked.map((line, i) => (
                <li key={line} className={`${i >= PHONE_LINES ? 'hidden sm:block' : ''} rounded-tile bg-card p-sm text-subhead`}>
                  “{line}”
                </li>
              ))}
            </ul>
          </>
        )}
        {check.closeBehind && alt && !away && <p className="mt-sm m-0 text-subhead">{closeBehindLine(alt)}</p>}
        {!away && <p className="mt-sm m-0 text-subhead font-semibold">{bandStartLine(planFromBand(f))}</p>}
      </div>

      {/* Not held (C's 6.2, the lead's call 14): the picture and the lines stay in view, and nothing covers them on a phone. */}
      {away && stage ? (
        <div className="mt-sm flex flex-col gap-xs">
          <Button full onClick={stay}>
            {stayWithLabel(stage)}
          </Button>
          {away === 'lower' && (
            <>
              <Button variant="outline" full onClick={yes}>
                {moveToLabel(f)}
              </Button>
              <p className="m-0 text-center text-caption text-ink-soft">{circleAgainLine(f)}</p>
            </>
          )}
          <Button variant="outline" full expanded={picking} onClick={() => setPicking((p) => !p)}>
            Let me pick
          </Button>
        </div>
      ) : (
        <>
          {!picking && <ChatActions full next="Yes, that’s me" onNext={yes} />}
          <div className="fill-row-all mt-xs flex flex-wrap gap-xs">
            {picking && (
              <Button variant="outline" onClick={yes}>
                Yes, that’s me
              </Button>
            )}
            {alt && (
              <Button variant="outline" onClick={closer}>
                {closerToLabel(alt)}
              </Button>
            )}
            <Button variant="outline" expanded={picking} onClick={() => setPicking((p) => !p)}>
              Let me pick
            </Button>
          </div>
        </>
      )}
      {picking && (
        <div className="mt-sm rounded-tile bg-paper p-sm">
          <p id={`${ids}-pick`} className="m-0 text-subhead font-semibold">
            Which band feels most like you right now?
          </p>
          {/* Servitude at the base, as the picture draws them. */}
          <div role="radiogroup" aria-labelledby={`${ids}-pick`} className="mt-xs flex flex-col gap-xs">
            {[...BAND_KEYS].reverse().map((k) => (
              <label key={k} className={radioPill(pick === k).replace('justify-center', 'justify-start')}>
                <input type="radio" name={`${ids}-band`} value={k} checked={pick === k} onChange={() => setPick(k)} className="sr-only" />
                <span aria-hidden="true" className="ml-xs size-[10px] shrink-0 rounded-pill" style={{ background: fillVar(RELATIONSHIP_BY_KEY[k]) }} />
                <span className="px-xs">
                  {nameOf(k)}, <span className={pick === k ? '' : 'text-ink-soft'}>the {BAND_COLOUR[k]} band</span>
                </span>
              </label>
            ))}
          </div>
          <StickyAction label="Pick your band">
            <ChatActions full next="That’s my band" ready={pick !== null} onNext={mine} />
          </StickyAction>
        </div>
      )}

      {parts.length > 0 && (
        <Fold title={REVEAL_MEANS} className="mt-sm">
          <dl className="m-0 flex flex-col gap-sm">
            {parts.map(({ p, text }) => (
              <div key={p}>
                <dt className="text-subhead font-semibold">{REVEAL_PART_LABEL[p]}</dt>
                <dd className="m-0 text-subhead">{text}</dd>
              </div>
            ))}
          </dl>
        </Fold>
      )}

      <div className="mt-sm flex flex-col gap-xs text-caption text-ink-soft">
        <p className="m-0">{REVEAL_YOURS}</p>
        {/* The session's care line, every time; when a heavy feeling moved the finding down, Bumling said it just above the card. */}
        {!check.heavy && <p className="m-0">{SOUNDS_CARE_LINE}</p>}
        <p className="m-0">{REVEAL_CAPTION}</p>
        <PilotLine />
      </div>
    </div>
  );
}
