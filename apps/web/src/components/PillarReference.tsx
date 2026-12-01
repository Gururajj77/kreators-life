import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { RelationshipKey } from '@kreators/shared';
import { usePillarReference, type PillarReferenceAnswer, type ReferenceVisual } from '../lib/pillarReferenceApi';
import { ErrorLine } from './ErrorLine';
import { SkeletonList } from './Skeleton';
import { StepSlide } from './fx/StepSlide';
import { useSlider } from './fx/useSlider';
import { tick } from './fx/haptics';
import { BodyPanel, PlacePanel, StoryPanel, WayPanel, WhoPanel, type PanelProps } from './reference/Panels';
import { CareLine, FieldLines, fieldsOf } from './reference/parts';

/**
 * What a pillar page's closed "7RP reference" fold holds: the founder's table (2026-11-30), rewritten so it claims nothing, and since
 * 2026-12-01 drawn as five pictures (the founder: "the 7rp table data inside each pillar is so blandly mentioned make it graphical and add
 * more visuals to each of them so it becomes more engaging"; BAND-SPEC section 8): its place in the seven, the body and its sounds, who you
 * are here, the shadow and the light on one card that turns over, and the way up. One picture shows at a time, under a row of five tabs (a
 * real tablist: arrow keys, Home and End, a sideways swipe on a touch screen), each panel named by its tab and arriving from the side it
 * came from (still under reduced motion). Every word of the card stays: a field with no picture of its own is a short line under the
 * picture it belongs to. A lazy chunk drawn only once the fold is open; the words come from the Worker (lib/pillarReferenceApi.ts), never
 * from this file or a drawing.
 */
const TABS: readonly { key: string; label: string; Panel: (p: PanelProps) => ReactNode }[] = [
  { key: 'place', label: 'Place', Panel: PlacePanel },
  { key: 'body', label: 'Body', Panel: BodyPanel },
  { key: 'who', label: 'Who', Panel: WhoPanel },
  { key: 'story', label: 'Shadow', Panel: StoryPanel },
  { key: 'way', label: 'Way up', Panel: WayPanel },
];

export function PillarReference({ relationship }: { relationship: RelationshipKey }) {
  const s = usePillarReference(relationship);
  if (s.status === 'loading') return <SkeletonList count={2} lines={3} label="Loading the 7RP reference" />;
  if (s.status === 'error') return <ErrorLine e={s.error} />;
  const d = s.data;
  return (
    // A reference to read once opened, so the density check reads it as a reading block (`data-reading`, as Help's words do).
    <div className="@container px-sm pb-xs" data-reading="">
      <p className="m-0 text-subhead text-ink-soft">{d.source}</p>
      <p className="mt-xs m-0 text-footnote text-ink-soft">{d.credit}</p>
      {d.visual ? <PictureCard d={d} v={d.visual} /> : <Lines d={d} />}
    </div>
  );
}

/** The five pictures under their tabs. */
function PictureCard({ d, v }: { d: PillarReferenceAnswer; v: ReferenceVisual }) {
  const [at, setAt] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const f = useMemo(() => fieldsOf(d), [d]);
  const { ref: row } = useSlider<HTMLDivElement>('[aria-selected="true"]', at);
  const go = (i: number, focus = false) => {
    const next = (i + TABS.length) % TABS.length;
    if (next !== at) tick();
    setAt(next);
    if (focus) tabs.current[next]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    go(keys[e.key] as number, true);
  };
  return (
    <div className="mt-md">
      <div ref={row} role="tablist" aria-label="7RP reference" className="ref-tabs fx-slide fx-seg" onKeyDown={onKey}>
        {TABS.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-t${i}`}
            aria-selected={at === i}
            aria-controls={`${id}-p${i}`}
            tabIndex={at === i ? 0 : -1}
            onClick={() => go(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <StepSlide at={at}>
        <div
          // A sideways swipe that starts inside the card moves one picture, as the water card's panels do (touch events, since a pointer can
          // be cancelled when the browser takes the gesture); an up or down drag scrolls the page as ever.
          onTouchStart={(e) => {
            const t = e.touches[0];
            swipe.current = t && e.touches.length === 1 && (e.currentTarget as Node).contains(e.target as Node) ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchEnd={(e) => {
            const s0 = swipe.current;
            const t = e.changedTouches[0];
            swipe.current = null;
            if (!s0 || !t) return;
            const dx = t.clientX - s0.x;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(t.clientY - s0.y) * 1.5) {
              const next = at + (dx < 0 ? 1 : -1);
              if (next >= 0 && next < TABS.length) go(next);
            }
          }}
          onTouchCancel={() => {
            swipe.current = null;
          }}
        >
          {TABS.map((t, i) => (
            <div key={t.key} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} tabIndex={0} hidden={at !== i} className="mt-md rounded-inner">
              <t.Panel d={d} v={v} f={f} active={at === i} />
            </div>
          ))}
        </div>
      </StepSlide>
    </div>
  );
}

/** The card as lines, for an answer from a Worker older than the pictures. */
function Lines({ d }: { d: PillarReferenceAnswer }) {
  return (
    <div className="mt-md flex flex-col gap-md">
      {d.groups.map((g) => (
        <section key={g.key} aria-label={g.title}>
          <h3 className="m-0 text-headline">{g.title}</h3>
          <FieldLines className="mt-sm" fields={g.fields} />
          {g.fields
            .filter((x) => x.care)
            .map((x) => (
              <CareLine key={x.key} relationship={d.key} className="mt-sm">
                {x.care}
              </CareLine>
            ))}
        </section>
      ))}
    </div>
  );
}
