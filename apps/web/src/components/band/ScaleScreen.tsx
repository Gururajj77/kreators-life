import type { RelationshipKey } from '@kreators/shared';
import { BAND_SCALE, type ScaleValue } from '@kreators/shared/band';
import { useId } from 'react';

const STEPS: readonly ScaleValue[] = [1, 2, 3, 4, 5];

/**
 * How much a line sounds like you (2026-12-01, round 12 C; Discover's five-step rating the model): one card a line, the two leading bands'
 * core lines on one screen, each with five round radios between the scale's two ends. The circles carry no number (the steps' words are each
 * one's name for a screen reader) and stay plain ink until the reveal. A pick only selects; the card's Next moves on.
 */
export function ScaleScreen({ stem, lines, values, onRate }: { stem: string; lines: readonly { band: RelationshipKey; text: string }[]; values: Partial<Record<RelationshipKey, ScaleValue>>; onRate: (band: RelationshipKey, v: ScaleValue) => void }) {
  const ids = useId();
  return (
    <div className="flex flex-col gap-sm">
      <p className="m-0 text-title3">{stem}</p>
      {lines.map((l) => (
        <div key={l.band} className="rounded-tile bg-card p-sm shadow-toy-soft">
          <p id={`${ids}-${l.band}`} className="m-0 text-center text-callout">
            “{l.text}”
          </p>
          <div aria-hidden="true" className="mt-xs flex justify-between gap-sm text-caption text-ink-soft">
            <span>{BAND_SCALE[0]}</span>
            <span>{BAND_SCALE[4]}</span>
          </div>
          <div role="radiogroup" aria-labelledby={`${ids}-${l.band}`} className="mt-xs flex justify-between gap-xs">
            {STEPS.map((v) => {
              const on = values[l.band] === v;
              return (
                <label key={v} className="relative flex size-[44px] cursor-pointer items-center justify-center rounded-pill has-[input:focus-visible]:outline-[3px] has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[color:var(--focus-ring,var(--deep-self))]">
                  <input type="radio" name={`${ids}-${l.band}-scale`} value={v} checked={on} onChange={() => onRate(l.band, v)} aria-label={BAND_SCALE[v - 1]} className="sr-only" />
                  <span
                    aria-hidden="true"
                    className="flex items-center justify-center rounded-pill border-2 transition-colors"
                    style={{ width: 18 + v * 4, height: 18 + v * 4, borderColor: on ? 'var(--color-ink)' : 'var(--tick-empty)', background: on ? 'var(--color-ink)' : 'transparent' }}
                  >
                    {on && <span className="size-[8px] rounded-pill" style={{ background: 'var(--color-on-ink)' }} />}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
