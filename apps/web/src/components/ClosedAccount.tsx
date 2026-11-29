import { useMutation } from '@tanstack/react-query';
import { CLOSED_KEEP_DAYS } from '@kreators/shared';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { ErrorLine } from './ErrorLine';
import { api, ApiError, errorText } from '../lib/api';
import { longDate } from '../lib/date';

/**
 * A device-only account closed after a year unused (2026-11-29, the founder: "option to still recover data"). Its session is its only way
 * in, so the device kept it (lib/api.ts) and Shell draws this in place of the app: one line on what happened, until when it can come back,
 * and one button that opens it again with nothing lost (POST /auth/reopen). Its own chunk, fetched only on that answer. The button stays
 * after the day too: the server, not this device's clock, says when the delete has begun (a 410, said in its own words), since a backlog of
 * deletes or a clock that runs fast must never hide a way back the server would still take (the review of round 3).
 */
export function ClosedAccount({ until, onOpened }: { until: string | null; onOpened: () => void }) {
  const open = useMutation({ mutationFn: api.reopen, onSuccess: onOpened });
  const late = until !== null && Date.parse(until) <= Date.now();
  const gone = open.error instanceof ApiError && open.error.status === 410;
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-md px-md text-center">
      <Avatar relationship="self" size={72} mood="sleepy" decorative />
      <h1 className="m-0 text-title2">This account was closed</h1>
      <p className="m-0 text-subhead text-ink-soft">
        {late
          ? 'Nobody opened it for a year, and its month to come back is over. If it is not deleted yet, you can still open it.'
          : `Nobody opened it for a year. Open it again within ${CLOSED_KEEP_DAYS} days of closing${until ? `, by ${longDate(until)}` : ''}, and nothing is lost.`}
      </p>
      {!gone && (
        <Button size="lg" onClick={() => open.mutate()} disabled={open.isPending}>
          {open.isPending ? 'Opening' : 'Open my account again'}
        </Button>
      )}
      {open.isError && <ErrorLine e={errorText(open.error, 'Could not open it. Try again in a moment.')} />}
    </main>
  );
}
