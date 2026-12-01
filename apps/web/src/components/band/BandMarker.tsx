import type { RelationshipKey } from '@kreators/shared';
import { MARKER_ORDER, markerLineKey, markerStem, type BankKey, type MarkerStep } from '@kreators/shared/band';
import { useEffect, useId, useState } from 'react';
import { useBandWords } from '../../lib/bandApi';
import { Button } from '../Button';
import { ChatActions } from '../Chat';
import { ErrorLine } from '../ErrorLine';
import { Busy, Skeleton } from '../Skeleton';
import { StickyAction } from '../StickyAction';
import { radioPill } from '../session/radioPill';

export interface BandMarkerProps {
  /** The confirmed check the pick is for; null for a stage that moved on (`stageId`, C's 6.3). */
  checkId: string | null;
  stageId?: string | null;
  bank: BankKey;
  band: RelationshipKey;
  /** The step picked before (Change my last answer, a word asked in the typing box), else none. */
  initial?: MarkerStep | null;
  onDraft?: (step: MarkerStep | null) => void;
  onSend: (step: MarkerStep, label: string) => void;
}

/** A pick pill for a whole sentence: left-aligned and free to wrap, with room either side, still a real radio inside. */
const linePill = (on: boolean) => radioPill(on).replace('justify-center', 'justify-start text-left').replace('px-xs', 'px-sm py-xs').replace('rounded-pill', 'rounded-tile');

/**
 * One pick inside the band (2026-12-01, round 12; plan-final 3b): three lines, one for each step inside it, in a fixed mixed order per band
 * (`MARKER_ORDER`, never shadow to light or light to shadow, so the order hints at nothing), as a real radio group. An arrow key only moves
 * the pick; "That's me" keeps it (WCAG 3.2.2). The lines are the Worker's (GET /band/words?for=marker); on Family's card its safety line
 * sits right under the question. The person's line in the chat is the line they picked, never a step's name.
 */
export function BandMarker({ checkId, stageId = null, bank, band, initial = null, onDraft, onSend }: BandMarkerProps) {
  const w = useBandWords('marker', checkId, bank, true, checkId ? null : stageId);
  const [step, setStep] = useState<MarkerStep | null>(initial);
  const ids = useId();
  useEffect(() => {
    onDraft?.(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  if (w.isPending) {
    return (
      <Busy label="Loading the lines" className="flex flex-col gap-xs">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[56px] w-full rounded-pill" />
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
  const items = w.data.items;
  // A moved stage's lines come from the newest check's bank, which the answer names.
  const lineOf = (s: MarkerStep) => items[markerLineKey(w.data!.bank, band, s)]?.text ?? '';
  const safety = w.data.familySafety;
  return (
    <div className="rounded-tile bg-paper p-sm">
      <p id={`${ids}-stem`} className="m-0 text-title3">
        {items[markerStem(band)]?.text ?? ''}
      </p>
      {safety && (
        <p data-pillar={band} className="mt-xs m-0 rounded-tile border-2 p-sm text-subhead" style={{ background: `var(--soft-${band})`, borderColor: `var(--deep-${band})` }}>
          {safety}
        </p>
      )}
      <div role="radiogroup" aria-labelledby={`${ids}-stem`} className="mt-sm flex flex-col gap-xs">
        {MARKER_ORDER[band].map((s) => (
          <label key={s} className={linePill(step === s)}>
            <input type="radio" name={`${ids}-marker`} value={s} checked={step === s} onChange={() => setStep(s)} className="sr-only" />
            <span>{lineOf(s)}</span>
          </label>
        ))}
      </div>
      <StickyAction label="Inside your band">
        <ChatActions full next="That’s me" ready={step !== null} onNext={() => step !== null && onSend(step, lineOf(step))} />
      </StickyAction>
    </div>
  );
}
