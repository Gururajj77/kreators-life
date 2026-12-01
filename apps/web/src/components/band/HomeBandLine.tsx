import type { RelationshipKey } from '@kreators/shared';
import { bandHomeLine, reflectionShows, type CircleView, type ReflectionWaiting } from '@kreators/shared/bandPath';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

/** The brief's band facts (GET /home/brief, 2026-12-01, round 12): the band, its circle as stored, and which reflection cards were answered today. */
export interface HomeBand {
  band: RelationshipKey;
  circle: CircleView | null;
  /** Null while Journal is off. */
  reflected: { morning: boolean; evening: boolean } | null;
}

/** The device's clock as HH:MM, read again each minute, so a card that opens at noon or 5pm changes the line without a reload. */
function useClock(): string {
  const read = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const [hhmm, setHhmm] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setHhmm(read()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return hhmm;
}

/**
 * Home's one band line, in the daily brief where Start here sits for everyone else (2026-12-01, round 12, workflow C; plan-final section 4:
 * "Family: tonight’s reflection is waiting. Your circle is half full."). Worded on the device with its own clock, so the brief's request
 * changes nothing: while a Journal card waits it opens the Journal's card, else Pillars. Its own small chunk.
 */
export function HomeBandLine({ band }: { band: HomeBand }) {
  const hhmm = useClock();
  const r = band.reflected;
  let waiting: ReflectionWaiting = null;
  if (r) {
    const shows = reflectionShows(hhmm, r);
    waiting = shows.morning && !r.morning ? 'morning' : shows.evening && !r.evening ? 'evening' : null;
  }
  const line = bandHomeLine(band.band, waiting, band.circle);
  return (
    <div className="mt-sm" data-pillar={band.band}>
      <p className="m-0 text-eyebrow uppercase text-ink-soft">Your band</p>
      <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0" aria-label="Your band">
        <li>
          <Link to={waiting ? '/journal#reflection' : '/tower'} className="toy toy-soft flex min-h-[44px] items-start gap-sm rounded-tile bg-paper p-sm">
            {/* The dot in the band's own colour sits on the middle of the first line, as the brief's own lines draw it. */}
            <span className="flex h-[1lh] shrink-0 items-center text-subhead" aria-hidden="true">
              <span className="size-[10px] rounded-pill" style={{ background: `var(--deep-${band.band})` }} />
            </span>
            <span className="min-w-0 flex-1 text-subhead">{line}</span>
          </Link>
        </li>
      </ul>
    </div>
  );
}
