import { KIND_META, KINDS, RELATIONSHIP_BY_KEY, type NodeKind, type RelationshipKey } from '@kreators/shared';
import gsap from 'gsap';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { fillVar, ON_FILL } from '../lib/relFill';
import { Avatar } from './Avatar';

/** The six layers, top down: the foundation is the wide top, the task the point at the bottom. */
const LAYERS: NodeKind[] = [...KINDS];

interface Props {
  /** Which pillar's colour to draw in. */
  relationship: RelationshipKey;
  /** Real words for each layer, when a pillar is already set up. Falls back to the built-in examples. */
  words?: Partial<Record<NodeKind, string>>;
  /** Play the tick ripple on mount. */
  autoplay?: boolean;
  /** Compact: no explanation list under the stack, just the stack and one line of text. */
  compact?: boolean;
  /** When set, the layers are buttons and this one is outlined. */
  selected?: NodeKind | null;
  onSelect?: (kind: NodeKind) => void;
  /** The line under the stack on how a tick glows up. Off for every pyramid but the last when several stand together (the band finder's two). */
  caption?: boolean;
  className?: string;
}

/**
 * The pyramid that explains a pillar, standing on its point: six layers from the foundation, the wide top, down
 * to a task, the point at the bottom. A check lands on the task, then a glow runs up layer by layer to the
 * foundation, so it is plain that one small tick makes the whole pyramid stronger. Tap the stack to see it
 * again. Drawn with GSAP; honours reduced motion.
 */
export function Pyramid({ relationship, words = {}, autoplay = false, compact = false, selected = null, onSelect, caption = true, className = '' }: Props) {
  const rel = RELATIONSHIP_BY_KEY[relationship];
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<NodeKind | null>(null);
  const [played, setPlayed] = useState(0);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Layers drop in on mount, the foundation first.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-layer]'));
    if (reduce) {
      gsap.set(rows, { opacity: 1, y: 0, scaleX: 1 });
      return;
    }
    const tl = gsap.timeline();
    tl.fromTo(rows, { opacity: 0, y: -24, scaleX: 0.6 }, { opacity: 1, y: 0, scaleX: 1, duration: 0.45, stagger: 0.12, ease: 'back.out(1.6)' });
    if (autoplay) tl.add(() => setPlayed((n) => n + 1), '+=0.4');
    return () => {
      tl.kill();
    };
  }, [autoplay, reduce]);

  // The ripple: a tick lands on the task, then the glow runs up to the foundation.
  useEffect(() => {
    if (played === 0) return;
    const el = root.current;
    if (!el) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-layer]')).reverse();
    const tick = el.querySelector<HTMLElement>('[data-tick]');
    const glows = rows.map((r) => r.querySelector<HTMLElement>('[data-glow]'));
    if (reduce) {
      setActive('pillar');
      return;
    }
    const tl = gsap.timeline({ onComplete: () => setActive(null) });
    if (tick) tl.fromTo(tick, { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.35, ease: 'back.out(2)' });
    rows.forEach((row, i) => {
      const kind = row.dataset.layer as NodeKind;
      tl.add(() => setActive(kind), i === 0 ? '+=0.1' : '+=0.05');
      tl.to(row, { scale: 1.04, duration: 0.18, ease: 'power2.out' }, '<');
      if (glows[i]) tl.fromTo(glows[i], { opacity: 0 }, { opacity: 0.6, duration: 0.18 }, '<');
      tl.to(row, { scale: 1, duration: 0.25, ease: 'power2.inOut' });
      if (glows[i]) tl.to(glows[i], { opacity: 0, duration: 0.4 }, '<');
    });
    if (tick) tl.to(tick, { scale: 0, duration: 0.3, ease: 'power2.in' }, '+=0.6');
    return () => {
      tl.kill();
    };
  }, [played, reduce]);

  const text = (k: NodeKind) => words[k] ?? KIND_META[k].example;
  // With no layer buttons, the whole stack is one button: a tap plays the ripple again.
  const Stack = onSelect ? 'div' : 'button';

  return (
    <div ref={root} className={className} data-pillar={relationship}>
      <Stack
        type={onSelect ? undefined : 'button'}
        onClick={onSelect ? undefined : () => setPlayed((n) => n + 1)}
        // The name says each layer and its words, so a screen reader hears the pyramid itself, not only what a tap does.
        aria-label={onSelect ? undefined : `${LAYERS.map((k) => `${KIND_META[k].label}: ${text(k).replace(/[.!?]+$/, '')}`).join('. ')}. Tap to see the glow run up again.`}
        className={`relative mx-auto flex w-full max-w-[420px] flex-col items-center gap-xs overflow-visible border-0 bg-transparent px-0 pt-xs pb-0 text-inherit ${onSelect ? '' : 'cursor-pointer'}`}
      >
        {LAYERS.map((k, i) => {
          const meta = KIND_META[k];
          const width = 100 - i * 9.6; // the foundation 100% at the top, the task 52% at the point
          // Four pale layers (dark ink on them) and two strong ones at the point (white, or the dark ink on yellow and orange): nothing sits in the middle, where neither reads.
          const strength = [0.3, 0.4, 0.5, 0.6, 0.95, 1][i] ?? 1;
          const on = active === k || selected === k;
          const Tag = onSelect ? 'button' : 'div';
          return (
            <Tag
              key={k}
              type={onSelect ? 'button' : undefined}
              onClick={onSelect ? () => onSelect(k) : undefined}
              aria-pressed={onSelect ? selected === k : undefined}
              data-layer={k}
              className={`relative flex min-h-[48px] items-center justify-center rounded-pill text-center will-change-transform ${onSelect ? 'toy cursor-pointer' : ''}`}
              style={
                {
                  width: `${width}%`,
                  background: `color-mix(in oklab, ${fillVar(rel)} ${Math.round(strength * 100)}%, white)`,
                  // The two strong fills at the point take the pillar's own text colour (white, or the dark ink on yellow);
                  // the paler layers above them take the dark ink, so every word reads.
                  color: strength >= 0.9 ? ON_FILL : 'var(--color-ink-fixed)',
                  // Unset when not picked, so the keyboard's :focus-visible ring still shows on the other layers.
                  outline: on ? '3px solid var(--color-ink)' : undefined,
                  outlineOffset: 2,
                } as CSSProperties
              }
            >
              <span data-glow className="pointer-events-none absolute inset-0 rounded-pill bg-white" style={{ opacity: 0 }} aria-hidden="true" />
              {k === 'task' && (
                // The tick that lands on the task, at the point.
                <span data-tick className="absolute -top-xs -right-xs z-10 flex size-[32px] items-center justify-center rounded-pill bg-card shadow-toy-soft" style={{ transform: 'scale(0)' }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke={rel.color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" data-keep="tick">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
              )}
              {/* The two narrow layers at the point keep 8px a side, not 12, so a first task's two lines get room to stay even (2026-12-01,
                  round 12, the lead's to-do list: "In bed by a fixed time tonight" ragged at 390 in the task layer's 52%). */}
              <span className={`relative ${i >= 4 ? 'px-xs' : 'px-sm'} text-subhead font-semibold text-balance`}>
                {meta.label}
                {/* Full strength, not faded: a faded white on the paler fills dropped under 4.5:1 at this size. */}
                <span className="block text-footnote text-balance">{text(k)}</span>
              </span>
            </Tag>
          );
        })}
        <span className="mt-xs flex items-center gap-xs text-caption text-ink-soft" aria-hidden="true">
          <Avatar relationship={relationship} size={28} decorative still />
          {rel.character}, your {rel.role}, holds this one up.
        </span>
      </Stack>

      {!compact && (
        <ol className="mt-md flex list-none flex-col gap-xs p-0 m-0">
          {LAYERS.map((k) => {
            const meta = KIND_META[k];
            const on = active === k;
            return (
              <li key={k} className={`flex items-start gap-sm rounded-tile p-sm transition-colors ${on ? 'bg-card shadow-toy-soft' : ''}`}>
                <span className="flex size-[28px] shrink-0 items-center justify-center rounded-pill text-caption font-medium" style={{ background: fillVar(rel), color: ON_FILL }} aria-hidden="true">
                  {meta.rung}
                </span>
                <span className="min-w-0">
                  <span className="block text-card-title">{meta.label}</span>
                  <span className="block text-card-note text-ink-soft">{meta.explain}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {caption && (
        <p className="mt-sm m-0 text-center text-subhead text-ink-soft">
          Tick the task at the point and the glow runs up to the foundation. {onSelect ? 'Tap a layer to read about it.' : 'Tap the pyramid to see it again.'}
        </p>
      )}
    </div>
  );
}
