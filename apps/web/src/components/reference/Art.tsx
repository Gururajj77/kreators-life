import { gsap } from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import {
  Anvil,
  AudioLines,
  Bird,
  CircleDashed,
  Cloud,
  Droplet,
  Eye,
  Flame,
  Footprints,
  HandHeart,
  Heart,
  Lightbulb,
  Mountain,
  NotebookPen,
  Palette,
  PawPrint,
  PersonStanding,
  Sunrise,
  Swords,
  TreeDeciduous,
  Users,
  WandSparkles,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { RELATIONSHIPS, type RelationshipKey } from '@kreators/shared';
import { prefersReducedMotion } from '../fx/env';
import type { ReferenceAnimal, ReferenceElement, ReferenceEmblem, ReferencePractice } from '../../lib/pillarReferenceApi';

/**
 * The 7RP picture card's art (2026-12-01): our own drawings and lucide glyphs, keyed by the Worker's generic keys, so no word of the table and
 * no mapping from a relationship to a centre, element or animal lives here. Every drawing is decorative (`aria-hidden`): the words it
 * stands for sit beside it, so a picture is never the only place something is said. Each map is written in the alphabetical order of its
 * keys, never the seven's: an object keeps its key order through a build, and this chunk opens with no session, so the order must not spell
 * out which relationship has which element, practice or archetype (the review of 2026-12-01; the Worker's own lists stay in the seven's order).
 */
export const ELEMENT_ICON: Record<ReferenceElement, LucideIcon> = { earth: Mountain, fire: Flame, metal: Anvil, water: Droplet, wood: TreeDeciduous };
export const elementIcon = (k: ReferenceElement | null): LucideIcon => (k ? ELEMENT_ICON[k] : CircleDashed);
export const PRACTICE_ICON: Record<ReferencePractice, LucideIcon> = { hug: HandHeart, move: PersonStanding, sky: Cloud, still: NotebookPen, sun: Sunrise, voice: AudioLines, walk: Footprints };
export const EMBLEM_ICON: Record<ReferenceEmblem, LucideIcon> = { caregiver: HandHeart, creator: Palette, hero: Swords, lover: Heart, magician: WandSparkles, orphan: Users, sage: Lightbulb };
export const ANIMAL_ICON: Record<ReferenceAnimal, LucideIcon> = { bird: Bird, breath: Wind, paw: PawPrint, watch: Eye };

/** Where the seven centres sit on the figure's midline, from its seat (0) to just above its head (6), in the drawing's units. */
const CENTRE_Y = [126, 110, 93, 74, 50, 27, 8] as const;

/**
 * A body column (2026-12-01, the founder's "make it graphical"): a calm seated figure, flat and in ink at a low strength, with the seven centres
 * as small dots in the seven colours up its midline, and this card's centre large, ringed in its deep colour and glowing once when the panel
 * first shows (GSAP, transform and opacity only; drawn still under reduced motion). No organ and no line of anatomy: the tradition places a
 * centre, the drawing only points to where.
 */
export function BodyColumn({ centre, active }: { centre: number; active: boolean }) {
  const glow = useRef<SVGCircleElement>(null);
  const played = useRef(false);
  const lit = Math.min(6, Math.max(0, Math.round(centre)));
  const rel = RELATIONSHIPS[lit];
  useLayoutEffect(() => {
    const el = glow.current;
    if (!el || !active || played.current) return;
    played.current = true;
    if (prefersReducedMotion()) {
      gsap.set(el, { opacity: 0.32, scale: 1 });
      return;
    }
    const t = gsap.fromTo(el, { opacity: 0, scale: 0.4 }, { opacity: 0.32, scale: 1, duration: 1.1, ease: 'expo.out' });
    return () => {
      t.progress(1);
      t.kill();
    };
  }, [active]);
  const y = CENTRE_Y[lit];
  const key: RelationshipKey | undefined = rel?.key;
  return (
    <svg viewBox="0 -12 120 182" className="ref-body h-auto w-full max-w-[200px]" aria-hidden="true" focusable="false">
      <g className="text-ink" fill="currentColor" fillOpacity="0.1">
        <circle cx="60" cy="31" r="15" />
        <path d="M60 50c-11 0-19 2-21 7l-5 60c0 9 11 14 26 14s26-5 26-14l-5-60c-2-5-10-7-21-7z" />
        <path d="M60 122c-26 0-48 6-48 18s22 18 48 18 48-6 48-18-22-18-48-18z" />
      </g>
      <g className="text-ink" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="7" strokeLinecap="round">
        <path d="M42 60c-8 18-12 40-9 66" />
        <path d="M78 60c8 18 12 40 9 66" />
      </g>
      <line x1="60" y1={CENTRE_Y[6]} x2="60" y2={CENTRE_Y[0]} className="text-ink" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.5" />
      {RELATIONSHIPS.map((r, i) =>
        i === lit ? null : <circle key={r.key} cx="60" cy={CENTRE_Y[i]} r="3.2" fill={`var(--color-r${r.floor})`} fillOpacity="0.55" />,
      )}
      {key && (
        <>
          <circle ref={glow} className="ref-glow" cx="60" cy={y} r="17" fill={`var(--color-r${lit + 1})`} opacity="0.32" />
          <circle cx="60" cy={y} r="7" fill={`var(--color-r${lit + 1})`} stroke={`var(--deep-${key})`} strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
