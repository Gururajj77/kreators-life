import { RELATIONSHIPS } from '@kreators/shared';
import { m as motion, useReducedMotion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import { Suspense, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ErrorLine } from '../components/ErrorLine';
import { MorphShapes } from '../components/fx/MorphShapes';
import { burstFrom } from '../components/fx/burst';
import { LiquidMetal } from '../components/fx/LiquidMetal';
import { TextReveal } from '../components/fx/TextReveal';
import { Screen } from '../components/Screen';
import { Skeleton } from '../components/Skeleton';
import { api, publicApi } from '../lib/api';
import { InviteDoor, inviteRefusal, keepInvite, keptInvite } from '../lib/invite';
import { keepNext } from '../lib/nextPath';
import { useMe } from '../lib/queries';
import { usePageMeta } from '../lib/usePageMeta';
import { captureRef, storedRef, useSession } from '../lib/store';

function Staircase() {
  const reduce = useReducedMotion();
  const size = 60;
  return (
    <div className="relative h-[220px] w-full" aria-hidden="true">
      {RELATIONSHIPS.map((r, i) => (
        <motion.div
          key={r.key}
          className="absolute"
          style={{ left: `calc(${i} * (100% - ${size}px) / 6)`, bottom: i * 26 }}
          initial={{ scale: reduce ? 1 : 0, y: reduce ? 0 : 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ delay: 0.15 + i * 0.09, type: 'spring', stiffness: 320, damping: 18 }}
        >
          <Avatar relationship={r.key} size={size} />
        </motion.div>
      ))}
    </div>
  );
}

/** What this device last heard about joining ("1" Invite only, "0" open), so the block keeps the room of what is coming while it loads. */
const JOIN_SEEN = 'kreators.inviteOnly';
function lastSawGate(): boolean {
  try {
    // Nothing heard yet: Invite only is on from the migration, so the gate is the better guess.
    return localStorage.getItem(JOIN_SEEN) !== '0';
  } catch {
    return true;
  }
}

export function Welcome() {
  const token = useSession((s) => s.token);
  const setToken = useSession((s) => s.setToken);
  const me = useMe();
  const nav = useNavigate();
  const location = useLocation();
  captureRef(location.search);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Joining is by invite while the team says so: without a session and a code the server said works, the gate shows instead of the button.
  const [refused, setRefused] = useState<string | null>(null);
  const join = useQuery({ queryKey: ['site', 'join'], queryFn: publicApi.join, enabled: !token, staleTime: 60_000 });
  const kept = keptInvite();
  usePageMeta(null, { title: 'Start free | kreators.app' });
  const [guessGate] = useState(lastSawGate);
  // A deep link that sent someone here to make an account (?next=, only a path on this site) waits for the setup chat's last card.
  const nextAsked = new URLSearchParams(location.search).get('next');
  useEffect(() => {
    if (nextAsked) keepNext(nextAsked);
  }, [nextAsked]);
  useEffect(() => {
    if (!join.data) return;
    try {
      localStorage.setItem(JOIN_SEEN, join.data.inviteOnly ? '1' : '0');
    } catch {
      // A private window keeps nothing; the next visit guesses again.
    }
  }, [join.data]);

  if (token && me.data?.user.onboardedAt) return <Navigate to="/home" replace />;
  const resuming = Boolean(token && me.data && !me.data.user.onboardedAt);
  const gated = !token && (refused !== null || (Boolean(join.data?.inviteOnly) && !kept));
  // While the server's answer is on its way the block holds the room of the gate or of Start, so the hero above never jumps.
  const pending = !token && !kept && join.isPending;

  /** The device session, with the invite code when there is one, then the setup chat. The code is used once the account is made. */
  const open = async (code: string | null) => {
    const r = await api.anon(storedRef(), code);
    keepInvite(null);
    setToken(r.token);
    nav('/onboarding');
  };
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!token) await open(kept);
      else nav('/onboarding');
    } catch (e) {
      const why = inviteRefusal(e);
      if (why) {
        keepInvite(null);
        setRefused(why);
      } else setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen tabs={false} className="flex min-h-dvh flex-col">
      <MorphShapes page />
      <div className="relative isolate flex flex-1 flex-col justify-center pt-xl">
        <Staircase />
        <h1 className="mt-lg text-display-2">
          <TextReveal parts={[{ text: 'Seven relationships.' }, { br: true }, { text: 'One you.' }]} />
        </h1>
        <p className="mt-md text-headline text-ink-soft">
          A daily game for all seven, with the apps a creator or an agency needs. Answer a few questions and the apps that fit you switch on.
        </p>
      </div>
      {/* Room above the gate: the hero shrinks to its words when the gate's card and the waitlist fill the screen. */}
      <div className={`flex flex-col gap-sm pb-lg ${gated || (pending && guessGate) ? 'pt-lg' : ''}`}>
        {error && <ErrorLine e={error} />}
        {gated ? (
          <Suspense fallback={<Skeleton className="h-[267px]" />}>
            <InviteDoor gate={{ onCode: open, unusable: refused === 'invite-unusable' }} />
          </Suspense>
        ) : pending ? (
          <Skeleton className={guessGate ? 'h-[267px]' : 'h-[104px]'} />
        ) : (
          <>
            <LiquidMetal className="w-full">
              <Button
                variant="shimmer"
                size="lg"
                full
                onClick={(e) => {
                  burstFrom(e.currentTarget);
                  void start();
                }}
                disabled={busy}
              >
                {busy ? 'Opening your chat' : resuming ? 'Carry on setting up' : 'Start with a short chat'}
              </Button>
            </LiquidMetal>
            <p className="m-0 text-center text-subhead text-ink-mute">
              {kept && !token ? 'Your invite code is ready. ' : ''}Free to start. Your answers are saved on this device, so you can stop and come back.
            </p>
          </>
        )}
        <p className="m-0 text-center text-subhead">
          Already have an account?{' '}
          {/* nowrap: "Sign" ended one line and "in" began the next on a phone. */}
          <Link to="/signin" className="whitespace-nowrap underline underline-offset-4">
            Sign in
          </Link>
          {' '}or{' '}
          <Link to="/" className="underline underline-offset-4">
            see what is inside first
          </Link>
        </p>
      </div>
    </Screen>
  );
}
