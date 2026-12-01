import { gsap } from 'gsap';
import { RotateCcw } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { prefersReducedMotion } from '../fx/env';
import { tick } from '../fx/haptics';

/**
 * One card with two sides (2026-12-01, the 7RP picture card's Shadow): the shadow on the front and the light on the back, turned by one
 * outline button that says which side shows (`aria-pressed` is true while the light shows, and a line under it names the side in words).
 * Both sides stay readable to a screen reader: the side not shown is kept for it alone (`sr-only`), never taken out, and neither side holds
 * a control, so nothing on the hidden side can take focus. The turn is GSAP on the card (a quarter turn out, the swap, a quarter turn in,
 * transform only); under reduced motion the sides swap at once.
 */
export function FlipCard({ front, back, frontName, backName }: { front: ReactNode; back: ReactNode; frontName: string; backName: string }) {
  const [light, setLight] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const turning = useRef(false);
  const landing = useRef(false);
  const id = useId();
  const turn = () => {
    if (turning.current) return;
    tick();
    const el = card.current;
    if (!el || prefersReducedMotion()) {
      setLight((v) => !v);
      return;
    }
    turning.current = true;
    gsap.to(el, {
      rotateY: 90,
      scale: 1.02,
      transformPerspective: 900,
      duration: 0.16,
      ease: 'power2.in',
      onComplete: () => {
        landing.current = true;
        setLight((v) => !v);
      },
    });
  };
  // The second half runs once the other side is drawn, so the card never shows the old side coming back.
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || !landing.current) return;
    landing.current = false;
    const t = gsap.fromTo(
      el,
      { rotateY: -90, scale: 1.02, transformPerspective: 900 },
      {
        rotateY: 0,
        scale: 1,
        duration: 0.24,
        ease: 'power2.out',
        clearProps: 'transform',
        onComplete: () => {
          turning.current = false;
        },
      },
    );
    return () => {
      t.progress(1);
      t.kill();
      turning.current = false;
    };
  }, [light]);
  return (
    <div>
      <div ref={card} className="ref-flip">
        <div className={light ? 'sr-only' : undefined}>{front}</div>
        <div className={light ? undefined : 'sr-only'}>{back}</div>
      </div>
      <div className="mt-sm flex flex-wrap items-center justify-between gap-sm">
        <p id={`${id}-side`} className="m-0 text-footnote text-ink-soft" aria-live="polite">
          {light ? `Showing ${backName}.` : `Showing ${frontName}.`}
        </p>
        <Button variant="outline" size="sm" aria-pressed={light} aria-describedby={`${id}-side`} onClick={turn}>
          <Icon icon={RotateCcw} size={16} />
          Turn it over
        </Button>
      </div>
    </div>
  );
}
