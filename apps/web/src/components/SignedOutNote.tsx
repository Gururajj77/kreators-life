import { CLOSED_KEEP_DAYS, MAX_DEVICES, SESSION_IDLE_DAYS, signedOutReasonOf, type SignedOutReason } from '@kreators/shared';
import { useState } from 'react';

/** What each reason says, in one or two short lines. */
const LINES: Record<SignedOutReason, string> = {
  devices: `You were signed out here. An account can be open on ${MAX_DEVICES} devices at once, and this one was the oldest. Sign in again to carry on.`,
  expired: `You were signed out here after ${SESSION_IDLE_DAYS} days without a visit, to keep your account safe. Sign in again to carry on.`,
  everywhere: 'Sign out everywhere was tapped on the Profile tab, so this device signed out too. Sign in again to carry on.',
  closed: `Your account closed after a year without a visit. Sign in within ${CLOSED_KEEP_DAYS} days of it closing and you get everything back.`,
};

/** The reason the device holds (`kreators.signedOutNote`, written by lib/api.ts from a 401), or null. */
export function signedOutReason(): SignedOutReason | null {
  try {
    return signedOutReasonOf(localStorage.getItem('kreators.signedOutNote'));
  } catch {
    return null;
  }
}

/**
 * Why this device was signed out: pushed out by a fifth device, unused for 90 days, Sign out everywhere, or an account closed after a year
 * unused. Sign-in mounts it only while the device holds the flag (`kreators.signedOutNote`), so this rare note downloads on its own and never
 * weighs on the first download (2026-11-29).
 */
export function SignedOutNote() {
  const [reason, setReason] = useState(signedOutReason);
  if (!reason) return null;
  return (
    <p role="status" className="mt-md m-0 flex items-start justify-between gap-sm rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
      <span>{LINES[reason]}</span>
      <button
        type="button"
        aria-label="Dismiss"
        className="min-h-[44px] min-w-[44px] shrink-0 text-headline text-ink-soft hover:text-ink"
        onClick={() => {
          try {
            localStorage.removeItem('kreators.signedOutNote');
          } catch {
            // nothing to clear
          }
          setReason(null);
        }}
      >
        ×
      </button>
    </p>
  );
}
