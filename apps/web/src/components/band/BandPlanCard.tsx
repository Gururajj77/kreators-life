import { LIFE_AREA_ORDER, RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { BAND_AREAS_LEAD, bandFocus, bandPlanLine, planFromBand } from '@kreators/shared/band';
import type { AreaInputs } from '@kreators/shared/lifePlan';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../../lib/api';
import { bandApi, useBandWords } from '../../lib/bandApi';
import { lifePlanApi } from '../../lib/lifePlanApi';
import { useAuthed, useMe, useRereadLifePlan } from '../../lib/queries';
import { Button } from '../Button';
import { ErrorLine } from '../ErrorLine';
import { Fold } from '../Fold';
import { Busy, Skeleton } from '../Skeleton';
import { AreaCard, type AreaDraft } from '../session/AreaCard';
import { AreaOrderCard } from '../session/AreaOrderCard';
import { SignCard, type Deal, type SignDraft, type SignValue } from '../session/SignCard';

const nameOf = (k: RelationshipKey) => RELATIONSHIP_BY_KEY[k].name;
const listOf = (xs: readonly string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The card as it stands, for the chat's draft: the sign card's own, and Change the order's while it is open. */
export interface BandPlanDraft {
  sign: SignDraft | null;
  orderOpen: boolean;
  area: AreaDraft | null;
}
export interface BandPlanCardProps {
  band: RelationshipKey;
  /** The day the plan was read for (the chat's own read: GET /session?plan=1). */
  date: string;
  /** The deal as it stands (the last one signed), else the sign card's defaults. */
  deal: Deal | null;
  /** A routine exists: signing again starts it and its streak again. */
  again: boolean;
  /** The focus pillars whose pyramid is built already. */
  built: readonly RelationshipKey[];
  /** What the newest check carried (round 12 C, 4c and Addendum A1): its picked keys (words from the Worker) and the person's own lines. */
  carry?: { checkId: string; keys: readonly string[]; own: readonly string[] } | null;
  draft?: BandPlanDraft | null;
  onDraft?: (d: BandPlanDraft) => void;
  onSend: (value: SignValue, label: string) => void;
}

/**
 * Your plan, for someone with a band (2026-12-01, round 12; plan-final section 4): one line on what to work on, the five areas of life in the
 * order the band suggests (the founder's answer 3: suggested from the band, reorderable, and once the person moves one the order is theirs and
 * sticks), with Change the order in place, then the sign card with the focus fixed to the band and Yourself. While Change the order is open,
 * signing waits, so the card never holds two buttons at the foot of a phone at once.
 */
export function BandPlanCard({ band, date, deal, again, built, carry = null, draft = null, onDraft, onSend }: BandPlanCardProps) {
  const me = useMe();
  const q = useAuthed(['session', date, 'plan'], () => api.sessionPlan(date));
  const qc = useQueryClient();
  const rereadPlan = useRereadLifePlan();
  const plan = planFromBand(band);
  const focus = bandFocus(band);
  const [orderOpen, setOrderOpen] = useState(draft?.orderOpen ?? false);
  const signDraft = useRef<SignDraft | null>(draft?.sign ?? null);
  const areaDraft = useRef<AreaDraft | null>(draft?.area ?? null);
  const [said, setSaid] = useState('');
  const [error, setError] = useState<unknown>(null);
  const sending = useRef(false);
  const saidRef = useRef<HTMLParagraphElement>(null);
  const keep = () => onDraft?.({ sign: signDraft.current, orderOpen, area: orderOpen ? areaDraft.current : null });
  useEffect(keep, [orderOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const view = q.data?.plan ?? null;
  const areas = view?.inputs.areas ?? null;
  const fromBand = areas?.source === 'band';
  const ownFull = !fromBand && (areas?.order.length ?? 0) === LIFE_AREA_ORDER.length;
  const shown = view ? [...view.areas].sort((x, y) => x.rank - y.rank).map((r) => r.area) : [];

  /** After any change to the order: the plan read again (this card's and the life map's), Home's brief marked stale. */
  const reread = async () => {
    await q.refetch();
    void rereadPlan();
    void qc.invalidateQueries({ queryKey: ['brief'], refetchType: 'none' });
  };
  const run = async (call: () => Promise<unknown>, done: string) => {
    if (sending.current) return;
    sending.current = true;
    setError(null);
    setSaid('');
    try {
      await call();
      areaDraft.current = null;
      setOrderOpen(false);
      await reread();
      setSaid(done);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        await reread();
        setSaid('Changed somewhere else. Reloaded.');
        requestAnimationFrame(() => saidRef.current?.focus({ preventScroll: true }));
      } else setError(e);
    } finally {
      sending.current = false;
    }
  };
  const saveOrder = (v: AreaInputs) =>
    run(() => lifePlanApi.setAreas({ order: v.order, struggle: v.struggle, from: areas }), v.order.length === LIFE_AREA_ORDER.length ? 'Saved. Your plan follows your order now.' : 'Saved.');
  const toBandOrder = () => run(() => bandApi.bandOrder(areas), 'Done. Your areas follow your band again.');

  const unbuilt = focus.filter((k) => !built.includes(k));
  const note =
    unbuilt.length === 0
      ? 'Your pyramids are built already.'
      : unbuilt.length === focus.length
        ? focus.length > 1
          ? 'Both pyramids are built when you sign.'
          : 'Its pyramid is built when you sign.'
        : `The ${nameOf(unbuilt[0]!)} pyramid is built when you sign.`;

  return (
    <div>
      <p className="m-0 text-title3">{bandPlanLine(plan)}</p>
      <h3 className="mt-md m-0 text-headline">Your five areas of life</h3>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{fromBand || !ownFull ? BAND_AREAS_LEAD : 'They’re in your own order.'}</p>
      <div className="mt-xs">
        {view ? (
          <AreaOrderCard areas={view.areas} />
        ) : q.isError ? (
          <ErrorLine e="Your areas did not load. Try again in a moment." />
        ) : (
          <Busy label="Loading your areas">
            <Skeleton className="h-[280px] w-full rounded-tile" />
          </Busy>
        )}
      </div>
      <p ref={saidRef} tabIndex={-1} role="status" className="m-0 text-footnote text-ink-soft [&:not(:empty)]:mt-xs">
        {said}
      </p>
      {view && ownFull && (
        <Button variant="outline" size="sm" className="mt-xs" onClick={() => void toBandOrder()}>
          Use the order from your band
        </Button>
      )}
      {view && (
        <Fold title="Change the order" open={orderOpen} onOpenChange={setOrderOpen} className="mt-sm">
          {/* Keyed on the order kept, so a read of the plan never draws the card again under moves in progress. */}
          <AreaCard
            key={JSON.stringify(areas ?? null)}
            initial={{ order: shown, struggle: { ...(areas?.struggle ?? {}) } }}
            suggested={fromBand}
            headingLevel={3}
            intake={me.data?.user.intake ?? null}
            identities={me.data?.user.identities ?? []}
            draft={areaDraft.current}
            onDraft={(d) => {
              areaDraft.current = d;
              keep();
            }}
            onSend={(v) => void saveOrder(v)}
          />
        </Fold>
      )}
      <ErrorLine e={error} className="mt-xs" />
      {carry && (carry.keys.length > 0 || carry.own.length > 0) && <WhatYouCarry carry={carry} />}
      <div className="mt-md">
        <SignCard
          choices={focus}
          initial={focus}
          built={built}
          name={me.data?.user.displayName ?? ''}
          deal={deal}
          again={again}
          fixed={{ line: `Your focus: ${listOf(focus.map(nameOf))}.`, note, waiting: orderOpen ? 'Save or close Change the order first.' : null }}
          draft={signDraft.current}
          onDraft={(d) => {
            signDraft.current = d;
            keep();
          }}
          onSend={onSend}
        />
      </div>
    </div>
  );
}

/**
 * What you carry (2026-12-01, round 12 C; the founder: "what about insecurities", then "give option to add own insecurities as well"): the
 * lines picked on the newest check, their words from the Worker (GET /band/words?for=carry), and the person's own lines as they wrote them.
 * Only the person sees them: never a coach, AI chat or the team.
 */
function WhatYouCarry({ carry }: { carry: { checkId: string; keys: readonly string[]; own: readonly string[] } }) {
  const w = useBandWords('carry', carry.checkId, null, carry.keys.length > 0);
  const picked = carry.keys.map((k) => w.data?.items[k]?.text ?? '').filter(Boolean);
  const lines = [...picked, ...carry.own];
  if (carry.keys.length > 0 && w.isPending) {
    return (
      <Busy label="Loading what you carry" className="mt-md">
        <Skeleton className="h-[96px] w-full rounded-tile" />
      </Busy>
    );
  }
  if (!lines.length) return null;
  return (
    <section className="mt-md" aria-labelledby="band-plan-carry">
      <h3 id="band-plan-carry" className="m-0 text-headline">
        What you carry
      </h3>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
        {lines.map((t) => (
          <li key={t} className="rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
            “{t}”
          </li>
        ))}
      </ul>
      {/* Family’s safety line, from the Worker, while a line about limits is among them (round 12 C), as BandMarker draws it. */}
      {w.data?.familySafety && carry.keys.some((k) => w.data?.items[k]?.safety === 'family') && (
        <p data-pillar="parent_child" className="mt-xs m-0 rounded-tile border-2 p-sm text-subhead" style={{ background: 'var(--soft-parent_child)', borderColor: 'var(--deep-parent_child)' }}>
          {w.data.familySafety}
        </p>
      )}
      <p className="mt-xs m-0 text-caption text-ink-soft">Only you see these.</p>
    </section>
  );
}
