import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { lazyNamed } from '../../lib/lazy';
import { useMe } from '../../lib/queries';
import { ChatScreen } from '../Chat';

const SessionChat = lazyNamed(() => import('../../screens/SessionChat'), 'SessionChat');
const BandSession = lazyNamed(() => import('./BandSession'), 'BandSession');

/**
 * /session (2026-12-01, round 12, workflow B): the band finder for someone its gate lets in, today's short session for everyone else,
 * unchanged. It decides from the cached account (GET /me carries `user.band`), so the usual arrival from inside the app waits for nothing:
 * the band finder when the person has a band stage, or when the gate is open to them and the address asks for neither the old monthly check
 * nor the map walk (a pilot person or admin with no band yet keeps those, which the old card and note open; the lead's call, the founder may
 * change it). On a cold load it waits for the account first, with both screens' code on its way and the chat's frame drawn (the lead's call).
 * The address is read for the visit, not for each render (2026-12-01, fix-b2): the short session takes `fresh` and `walk` off the address as
 * it starts the map walk, and read again then, the walk would hand over to the band finder before it was drawn.
 */
export function SessionRoute() {
  const me = useMe();
  const [params] = useSearchParams();
  const pending = me.isPending;
  // Whether this visit asked for the old monthly check or the map walk: set from the address it arrived with, set again by an address that asks
  // for either, and cleared only by a later Run the session again (`fresh` without `walk`). A new visit to /session mounts this anew.
  const asksOld = params.get('check') === 'monthly' || params.has('walk');
  const oldVisit = useRef<boolean | null>(null);
  if (oldVisit.current === null || asksOld) oldVisit.current = asksOld;
  else if (params.has('fresh')) oldVisit.current = false;
  useEffect(() => {
    if (!pending) return;
    // Both chunks start at once, so whichever the account picks is (nearly) here when it lands.
    void import('../../screens/SessionChat');
    void import('./BandSession');
  }, [pending]);
  if (pending) return <ChatScreen title="Strategy session" closeTo="/tower" log={[]} typing="bumling" />;
  if (me.isError) return <SessionChat />;
  const b = me.data?.user.band;
  const old = oldVisit.current;
  if (b?.stage || (b?.may && !old)) return <BandSession />;
  return <SessionChat />;
}
