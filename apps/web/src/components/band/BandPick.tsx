import type { ReactNode } from 'react';

/**
 * The band finder's pick circle (2026-12-01, round 12): Discover's round toggle (`aria-pressed`, a second tap takes it back), drawn in plain
 * ink so no colour hints at a band before the reveal (plan-final section 8: "plain ink pick circles"). Picked, the fill and the edge are the
 * ink and the dot is the colour drawn on ink, so it reads in both themes (the ink turns light in dark mode); empty, the edge is
 * `--tick-empty`, which holds 3:1 on every surface the card sits on. No band colour and no pillar mark, ever.
 */
export function BandPick({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className="flex size-[44px] shrink-0 items-center justify-center rounded-pill">
      <span
        aria-hidden="true"
        className="flex size-[24px] items-center justify-center rounded-pill border-2 transition-colors"
        style={{ borderColor: on ? 'var(--color-ink)' : 'var(--tick-empty)', background: on ? 'var(--color-ink)' : 'transparent' }}
      >
        {on && <span className="size-[8px] rounded-pill" style={{ background: 'var(--color-on-ink)' }} />}
      </span>
    </button>
  );
}

/**
 * The two columns' heads, over the pick circles: in the quiet ink, never a colour. Each breaks on purpose after its first word, so the
 * narrow column reads as two lines that grow going down. Hidden from a screen reader: every circle names its own column.
 */
export function PickHeads() {
  return (
    <div aria-hidden="true" className="grid items-end gap-xs text-center text-caption font-semibold text-ink-soft" style={{ gridTemplateColumns: '64px 1fr 64px' }}>
      <span>
        LEAST
        <br />
        LIKE YOU
      </span>
      <span />
      <span>
        MOST
        <br />
        LIKE YOU
      </span>
    </div>
  );
}

/** One row: least at the left, the words in the middle, most at the right (Discover's layout). */
export function PickRow({ least, most, children }: { least: ReactNode; most: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-center gap-xs rounded-tile bg-card p-xs shadow-toy-soft" style={{ gridTemplateColumns: '44px 1fr 44px' }}>
      {least}
      <span className="text-center text-callout">{children}</span>
      {most}
    </div>
  );
}
