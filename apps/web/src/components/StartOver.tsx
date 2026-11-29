import { useEffect, useState } from 'react';

/**
 * The button that starts a kept chat over. The first tap asks, the second does it (the founder, 2026-11-06: a start over is a
 * second tap, not a pop-up), so a stray tap never throws a conversation away. While it asks it is solid red (`.red-armed`); the ask clears itself after four seconds.
 * Anything the chat already saved stays saved.
 */
export function StartOver({ onConfirm, className = '' }: { onConfirm: () => void; className?: string }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const t = window.setTimeout(() => setAsking(false), 4000);
    return () => window.clearTimeout(t);
  }, [asking]);
  return (
    <button
      type="button"
      onClick={() => {
        if (!asking) return setAsking(true);
        setAsking(false);
        onConfirm();
      }}
      className={`toy inline-flex min-h-[36px] md:min-h-[44px] tap-pad shrink-0 items-center rounded-pill px-sm text-subhead font-medium ${asking ? 'red-armed' : 'bg-card'} ${className}`}
    >
      {/* The words shown, and apart from them a live line that holds the ask only while it asks, so the lapse back to rest is never read out
          (the TapTwice pattern, review 2026-11-13). */}
      <span aria-hidden={asking || undefined}>{asking ? 'Tap again to start over' : 'Start over'}</span>
      <span className="sr-only" aria-live="polite">
        {asking ? 'Tap again to start over' : ''}
      </span>
    </button>
  );
}
