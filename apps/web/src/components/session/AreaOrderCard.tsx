import { LIFE_AREAS } from '@kreators/shared';
import { rankSaysWhy, type AreaRank } from '@kreators/shared/lifePlan';
import { leadPartOf } from '@kreators/shared/lifePlanAreas';
import { AppIcon } from '../AppIcon';

/**
 * The order of the five areas after what matters most is saved (2026-11-30, the short strategy session; the founder: "the priority list of
 * areas of life is something you suggest based on their rankings"): the ranking the server keeps with this check (`plan.areas`, never worked out on
 * the device), first to fifth, each with its reason only when the reason says something about this person (`rankSaysWhy`), so "nothing
 * logged" never shows here. Once the person put all five in order it is their own order (`ordered`, 2026-12-01: it sticks), else the order
 * suggested. Drawn flat, plain rows on paper with hairlines between them, never raised cards (2026-12-01: the founder read the raised
 * rows as buttons that did nothing); "Change the order" sits right under it in the chat.
 */
export function AreaOrderCard({ areas }: { areas: readonly AreaRank[] }) {
  const ranked = [...areas].sort((a, b) => a.rank - b.rank);
  const own = ranked.length > 0 && ranked.every((r) => r.ordered);
  // The order a band suggests until the person moves an area (2026-12-01, round 12, the founder's answer 3): named as the band's, never theirs.
  const byBand = !own && ranked.length > 0 && ranked.every((r) => r.byBand);
  return (
    <ol aria-label={own ? 'Your order of the five areas' : byBand ? 'The order I suggest from your band' : 'The order I suggest for your five areas'} className="m-0 list-none rounded-tile bg-paper px-sm">
      {ranked.map((r, i) => (
        <li key={r.area} data-pillar={LIFE_AREAS[r.area].relationship} className={`flex items-center gap-sm py-sm ${i > 0 ? 'border-t border-line' : ''}`}>
          <span aria-hidden="true" className="type-figure w-[1.25em] shrink-0 text-center text-headline text-ink-soft">
            {r.rank}
          </span>
          <span aria-hidden="true" className="flex size-[36px] shrink-0 items-center justify-center rounded-pill" style={{ background: `var(--soft-${LIFE_AREAS[r.area].relationship})` }}>
            <AppIcon name={LIFE_AREAS[r.area].icon} size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-card-title">
              <span className="sr-only">{`Number ${r.rank}: `}</span>
              {LIFE_AREAS[r.area].name}
            </span>
            {/* Under the person's own order, a lead that is the order's own line ("First on what matters most to you.") would only repeat
                the number beside it, so it is left out (2026-12-01, the round-12 review). */}
            {/* A band's own reason ("Suggested from your band.") is the list's own label, so a row never repeats it. */}
            {rankSaysWhy(r) && r.lead && !(r.ordered && leadPartOf(r) === 'matters') && !(r.byBand && leadPartOf(r) === null) && <span className="block text-card-note text-ink-soft">{r.lead}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
