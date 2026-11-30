import { LIFE_AREAS } from '@kreators/shared';
import { rankSaysWhy, type AreaRank } from '@kreators/shared/lifePlan';
import { AppIcon } from '../AppIcon';

/**
 * The order the session suggests for all five areas (2026-11-30, the short strategy session; the founder: "the priority list of areas of
 * life is something you suggest based on their rankings"), after the one tap on what matters most: the server's ranking with this check
 * (`plan.areas`, never worked out on the device), first to fifth, each with its reason only when the reason says something about this person
 * (`rankSaysWhy`), so "nothing logged" never shows here. "Change the order" under the days card opens the full order.
 */
export function AreaOrderCard({ areas }: { areas: readonly AreaRank[] }) {
  const ranked = [...areas].sort((a, b) => a.rank - b.rank);
  return (
    <ol aria-label="The order I suggest for your five areas" className="m-0 flex list-none flex-col gap-xs p-0">
      {ranked.map((r) => (
        <li key={r.area} data-pillar={LIFE_AREAS[r.area].relationship} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
          <span aria-hidden="true" className="flex size-[36px] shrink-0 items-center justify-center rounded-pill" style={{ background: `var(--soft-${LIFE_AREAS[r.area].relationship})` }}>
            <AppIcon name={LIFE_AREAS[r.area].icon} size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-card-title">
              <span className="sr-only">{`Number ${r.rank}: `}</span>
              {LIFE_AREAS[r.area].name}
            </span>
            {rankSaysWhy(r) && r.lead && <span className="block text-card-note text-ink-soft">{r.lead}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
