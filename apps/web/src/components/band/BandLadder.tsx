import { RELATIONSHIPS, type RelationshipKey } from '@kreators/shared';
import { BAND_STATE_WORDS, planFromBand, type BandState } from '@kreators/shared/band';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { fillVar, ON_FILL } from '../../lib/relFill';

/** Each band's state on the ladder, in words, never colour alone: plan-final's "You are here" for the band worked on now. */
const LADDER_WORDS: Readonly<Record<BandState, string>> = { ...BAND_STATE_WORDS, now: 'You are here' };
/** A set-aside Love, Teachers or Faith says so in place of its state (the lead's call 9). */
const ASIDE_WORDS = 'Set aside';

/**
 * A band user's seven bands on Pillars (2026-12-01, round 12, workflow C; plan-final section 4): Faith at the top, Servitude at the base,
 * each a link to its pillar page with its state in words. The band worked on now wears its own colour; the rest their soft tint, a band
 * alongside with its deep edge, one set aside with a dashed edge and no fill. Rows narrow a little toward the top, the pyramid's shape, and
 * every row keeps a 44px target. Static: nothing moves.
 */
export function BandLadder({ band, away, className = 'mt-md' }: { band: RelationshipKey; away: readonly RelationshipKey[]; className?: string }) {
  const plan = planFromBand(band);
  // Top down, so the eye and a screen reader meet Faith first and Servitude last, the base.
  const rows = [...RELATIONSHIPS].reverse();
  return (
    <ol aria-label="Your seven bands, from the top down" className={`band-ladder m-0 flex list-none flex-col items-center gap-[4px] p-0 ${className}`}>
      {rows.map((r, i) => {
        const state = plan.states[r.key];
        const aside = r.key !== band && away.includes(r.key);
        const now = state === 'now';
        const words = aside ? ASIDE_WORDS : LADDER_WORDS[state];
        const look: CSSProperties = now
          ? { background: fillVar(r), color: ON_FILL }
          : aside
            ? { borderColor: 'var(--color-ink-mute)' }
            : state === 'alongside'
              ? { background: `var(--soft-${r.key})`, borderColor: `var(--deep-${r.key})` }
              : { background: `var(--soft-${r.key})` };
        return (
          <li key={r.key} data-pillar={r.key} className="band-ladder-row" style={{ width: `${70 + i * 5}%` }}>
            <Link
              to={`/realm/${r.key}`}
              aria-current={now ? 'true' : undefined}
              className={`toy flex min-h-[44px] items-center justify-between gap-sm rounded-pill px-md text-subhead ${aside ? 'border-2 border-dashed text-ink-soft' : state === 'alongside' ? 'border-2 text-ink' : now ? '' : 'text-ink'}`}
              style={{ ...look, '--toy-color': `var(--deep-${r.key})` } as CSSProperties}
            >
              <span className="font-semibold">{r.name}</span>
              <span className="whitespace-nowrap">{words}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
