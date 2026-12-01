import type { RelationshipKey } from '@kreators/shared';
import { circleWords, LOWER_READING } from '@kreators/shared/bandPath';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useBandPath } from '../../lib/bandPathApi';
import { ErrorLine } from '../ErrorLine';
import { Icon } from '../Icon';
import { Busy, Skeleton } from '../Skeleton';
import { BandCards } from './BandCards';
import { BandCircle } from './BandCircle';
import { BandLadder } from './BandLadder';
import { MoveOffer } from './MoveOffer';

/**
 * Pillars for a band user, under two screens on a phone (2026-12-01, round 12, workflow C; plan-final section 4): the offer to move on when
 * there is one, the seven bands with their states, the two cards (Working on now and Alongside) with the line you said and the next task,
 * how you are moving with the circle, and a link to Your plan. The ladder draws from the session alone, so it is there before the path's
 * read lands; the rest waits for GET /band/path. `due` is Pillars' own answer: the monthly check's card sits above the bands while it is due.
 * One lazy chunk of its own, so someone with no band never loads it.
 */
export function BandPillars({ band, away, due, dueCard, onSaid }: { band: RelationshipKey; away: readonly RelationshipKey[]; due: boolean; dueCard: ReactNode; onSaid: (line: string) => void }) {
  const q = useBandPath(true);
  // A path of another band (a stage moved on in another tab) waits for the session to catch up, so the page never mixes two bands.
  const path = q.data && q.data.stage.relationship === band ? q.data : null;
  return (
    <>
      {path && <MoveOffer path={path} onMoved={onSaid} />}
      {due && dueCard}
      <BandLadder band={band} away={away} />
      {q.isError && !path ? (
        <ErrorLine e="Your path did not load. Try again in a moment." className="mt-md" />
      ) : !path ? (
        <Busy label="Loading your path" className="mt-md flex flex-col gap-sm">
          <Skeleton className="h-[180px] rounded-card" />
          <Skeleton className="h-[160px] rounded-card" />
        </Busy>
      ) : (
        <>
          {/* The page's one solid button is the band's own Build, and only while no offer to move on shows. */}
          <BandCards path={path} solid={!path.offer} />
          <section className="mt-lg" aria-labelledby="band-moving-heading">
            <h2 id="band-moving-heading" className="text-title2">
              How you’re moving
            </h2>
            <p className="mt-xs m-0 text-subhead text-ink-soft">
              {path.moving.line}
              {path.moving.lower && <span className="block">{LOWER_READING}</span>}
            </p>
            <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
              <BandCircle band={band} circle={path.circle} />
              <p className="mt-sm m-0 text-subhead font-semibold">{circleWords(path.circle.share)}</p>
            </div>
          </section>
        </>
      )}
      <Link to="/tower/plan" className="group toy toy-soft mt-lg flex min-h-[44px] items-center gap-sm rounded-card bg-card p-md text-ink shadow-toy-soft">
        <span className="min-w-0 flex-1">
          <span className="block text-card-title">Your plan</span>
          <span className="mt-xs block text-card-note text-ink-soft">Your routine, practices, deal and how you’ve moved.</span>
        </span>
        <Icon icon={ArrowUpRight} size={22} className="read-arrow shrink-0" />
      </Link>
    </>
  );
}
