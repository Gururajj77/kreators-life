import { Link } from 'react-router';
import { errorText } from '../lib/errors';
import { keepNext } from '../lib/nextPath';
import { AnimatedIcon } from './AnimatedIcon';

/**
 * A refusal that needs an email first (403 `reason: 'email'`, emailFirst.ts on the server, 2026-11-29): an account kept only on this device makes
 * nothing other people see until it has one. Read by its shape, so this file never imports lib/api.ts.
 */
const needsEmail = (e: unknown): boolean => typeof e === 'object' && e !== null && (e as { data?: { reason?: unknown } }).data?.reason === 'email';

/** The plain words for any error (lib/errors.ts), re-exported where the line that shows it lives. */
export { errorText };

/**
 * An error under a form or an action, read out at once. Renders nothing when there is no error.
 * The mark plays one round when the line appears (the useanimations alert circle) and rests whole; `warning` is the
 * softer case (something to check, not something that failed): the alert triangle on the yellow wash, read out politely.
 */
export function ErrorLine({ e, warning = false, className = '' }: { e: unknown; warning?: boolean; className?: string }) {
  if (!e) return null;
  return (
    <p role={warning ? 'status' : 'alert'} className={`m-0 flex items-start gap-xs rounded-tile p-sm text-subhead ${warning ? 'bg-r3/30' : 'bg-r1/15'} ${className}`}>
      <span className="flex min-h-[20px] items-center">
        <AnimatedIcon name={warning ? 'alertTriangle' : 'alertCircle'} size={16} interaction="hover-loop" playWhen playOnShow />
      </span>
      <span className="min-w-0">
        {typeof e === 'string' ? e : errorText(e)}
        {/* The setup chat's account card adds an email to this device's account, keeping everything on it. Where the person was (its address
            whole, so a private event's invite key in it survives) is kept for the tab, and the chat brings them back there (lib/nextPath.ts). */}
        {needsEmail(e) && (
          <>
            {' '}
            <Link to="/onboarding" onClick={() => keepNext(window.location.pathname + window.location.search + window.location.hash)} className="font-semibold underline underline-offset-4">
              Add an email
            </Link>
          </>
        )}
      </span>
    </p>
  );
}
