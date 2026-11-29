import { Fragment } from 'react';
import { MODULES, RELATIONSHIPS } from '@kreators/shared';
import { BUILD_FILES, BUILD_SECTIONS, itemsOf, percentOf, type BuildCard, type BuildItem, type BuildState } from '../lib/buildMap';
import { tie } from '../lib/text';
import { Section } from './Section';
import { Fold } from './Fold';
import { Icon } from './Icon';
import { AppIcon } from './AppIcon';
import { evenGrid, evenTile } from '../lib/bento';
import { ArrowRight, Check, CircleAlert, FlaskConical, type LucideIcon } from 'lucide-react';

const STATE: Record<BuildState, { name: string; glyph: LucideIcon | null; bg: string; edge: string }> = {
  ok: { name: 'Built and checked', glyph: Check, bg: 'var(--tint-green)', edge: 'var(--color-r4)' },
  key: { name: 'Needs a key', glyph: CircleAlert, bg: 'var(--tint-yellow)', edge: 'var(--color-r3)' },
  test: { name: 'Test mode, or checked by hand', glyph: FlaskConical, bg: 'var(--tint-orange)', edge: 'var(--color-r2)' },
  off: { name: 'Not built', glyph: null, bg: 'transparent', edge: 'var(--color-line)' },
};
const colorOf = (floor: number) => `var(--color-r${floor})`;

function Ring({ value, color }: { value: number; color: string }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-[48px] shrink-0" role="img" aria-label={`${value} percent done`}>
      <svg viewBox="0 0 56 56" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(c * value) / 100} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-caption font-semibold">{value}</span>
    </div>
  );
}

/** A card's items: one column on a phone, two on a wide phone, one on a tablet (beside the sidebar) and inside a half-width card from the laptop width. */
const itemCols = (wide?: boolean) => ({ base: 1, sm: 2, md: 1, lg: wide ? 2 : 1 });

function Block({ item, className = '' }: { item: BuildItem; className?: string }) {
  const [label, state, note] = item;
  const s = STATE[state];
  const mod = note ? MODULES.find((m) => m.path === note) : undefined;
  return (
    <li className={`flex items-start gap-xs rounded-tile border px-xs py-xs text-subhead ${className}`} style={{ background: s.bg, borderColor: s.edge, borderStyle: state === 'off' ? 'dashed' : 'solid' }}>
      <span className="mt-[2px] flex w-[14px] shrink-0 justify-center" aria-hidden="true">
        {s.glyph && <Icon icon={s.glyph} size={14} strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className="sr-only">{s.name}: </span>
        {/* An item whose note is an app's path wears that app's icon (the labels hold no emoji). */}
        {mod && <AppIcon name={mod.icon} size={14} className="mr-xs inline-block align-[-2px]" />}
        {/* A label of two clauses ("White on colour everywhere; yellow takes brown", "Modules feed it too: opportunities, …") keeps each
            whole, so it breaks at the semicolon, colon or comma. */}
        {/ [^ ]+[;:,] /.test(` ${label} `)
          ? label.split(/(?<=[;:,]) /).map((part, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span className="inline-block">{part}</span>
              </Fragment>
            ))
          : label}
        {note && <span className="block text-balance text-caption text-ink-soft">{tie(note)}</span>}
      </span>
    </li>
  );
}

function Card({ card, color }: { card: BuildCard; color: string }) {
  const all = itemsOf(card);
  const pipe = card.visual === 'pipe';
  // `overflow-x-clip` draws nothing at rest (no content passes the card's padding); it tells the open "Files and checks" fold's sticky close
  // that the card's right edge is where the page ends for it (`limitOf` in StickyCloseRail.tsx), so in the masonry the close stays in the
  // card (its slim bar over the fold) and never stands over the next column's card (2026-11-16).
  return (
    <article className={`mb-sm break-inside-avoid overflow-x-clip rounded-card bg-card p-md shadow-toy-soft ${card.wide ? 'lg:[column-span:all]' : ''}`}>
      <div className="flex items-center gap-sm">
        <Ring value={percentOf(all)} color={color} />
        <div className="min-w-0">
          <h3 className="text-headline">{tie(card.title)}</h3>
          {card.route && <p className="m-0 flex flex-col break-words font-mono text-caption text-ink-mute">{card.route.split(", ").map((r) => <span key={r}>{r}</span>)}</p>}
        </div>
      </div>
      {pipe ? (
        <ol className="fill-row-all mt-sm flex list-none flex-wrap items-center gap-xs p-0 m-0">
          {card.items.map((it, i) => {
            const s = STATE[it[1]];
            return (
              <li key={`${it[0]}${i}`} className="flex items-center gap-xs">
                <span className="rounded-pill border px-sm py-xs text-caption font-medium" style={{ background: s.bg, borderColor: s.edge, borderStyle: it[1] === 'off' ? 'dashed' : 'solid' }}>
                  <span className="sr-only">{s.name}: </span>
                  {it[0]}
                </span>
                {i < card.items.length - 1 && (
                  <Icon icon={ArrowRight} size={14} className="text-ink-mute" />
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        // Two columns of items on a tablet; inside a half-width card (the masonry from md) one, so each item's words have the room to make
        // a rectangle. Even rows (lib/bento.ts), so an odd last item never sits alone in half a row.
        <ul data-tile-list="a checklist in its card" className={`mt-sm grid list-none gap-xs p-0 m-0 ${evenGrid(card.items.length, itemCols(card.wide))}`}>
          {card.items.map((it, i) => (
            <Block key={`${it[0]}${i}`} item={it} className={evenTile(i, card.items.length, itemCols(card.wide))} />
          ))}
        </ul>
      )}
      {card.extra && (
        <ul className={`mt-xs grid list-none gap-xs p-0 m-0 ${evenGrid(card.extra.length, itemCols(card.wide))}`}>
          {card.extra.map((it, i, all) => (
            <Block key={`${it[0]}${i}`} item={it} className={evenTile(i, all.length, itemCols(card.wide))} />
          ))}
        </ul>
      )}
      {/* The files to open and what checks the card, folded so the map stays short; scripts/check-buildmap.mjs holds every one to the repo. */}
      {(card.files?.length || card.checks?.length) ? (
        <Fold className="mt-sm" title="Files and checks" hint={`${card.files?.length ?? 0} files, ${card.checks?.length ?? 0} checks`}>
          <dl className="m-0 text-caption">
            {card.files?.length ? (
              <>
                <dt className="text-eyebrow uppercase text-ink-soft">Files</dt>
                <dd className="m-0 mt-xs flex flex-col break-all font-mono text-ink-mute">
                  {card.files.map((f) => <span key={f}>{f}</span>)}
                </dd>
              </>
            ) : null}
            {card.checks?.length ? (
              <>
                <dt className={`text-eyebrow uppercase text-ink-soft ${card.files?.length ? 'mt-sm' : ''}`}>Checked by</dt>
                <dd className="m-0 mt-xs flex flex-col break-words text-ink-soft">
                  {card.checks.map((c) => <span key={c}>{c.startsWith('smoke: ') ? `The smoke test, ${c.slice(7)}` : c}</span>)}
                </dd>
              </>
            ) : null}
          </dl>
        </Fold>
      ) : null}
    </article>
  );
}

/**
 * The build map, as data in the page: what is built, what waits on a key, what runs in test mode and what is not built, by section and card.
 * It reads lib/buildMap.ts, so editing a state there moves the rings, the bars and the tower. The tower and the totals come first, then
 * each section, then the files to open.
 */
export function BuildMap() {
  const rows = BUILD_SECTIONS.map((s) => ({ s, all: s.cards.flatMap(itemsOf) }));
  const everything = rows.flatMap((r) => r.all);
  const count = (st: BuildState) => everything.filter((i) => i[1] === st).length;
  const tower = [...rows].sort((a, b) => b.s.floor - a.s.floor);

  return (
    <>
      <Section id="obs-map" title="Build map" lede="Green is built and checked by a script, yellow needs a key, orange is test mode or checked by hand, dashed is not built. A scan holds every file and check named here.">
        <div className="grid grid-cols-2 gap-xs lg:grid-cols-6">
          {[
            [`${percentOf(everything)}%`, 'of everything listed, weighted'],
            [count('ok'), 'built and checked'],
            [count('key'), 'waiting on a key'],
            [count('test'), 'test mode or checked by hand'],
            [count('off'), 'not built'],
            [MODULES.length, 'modules in the registry'],
          ].map(([b, l]) => (
            <div key={String(l)} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <span className="block text-title2 type-figure leading-none">{b}</span>
              <span className="mt-xs block text-balance text-caption text-ink-soft">{tie(String(l))}</span>
            </div>
          ))}
        </div>
        <ul className="fill-row-all mt-sm flex list-none flex-wrap gap-xs p-0 m-0" aria-label="What the colours mean">
          {(Object.keys(STATE) as BuildState[]).map((k) => (
            <li key={k} className="rounded-pill border px-sm py-xs text-center text-caption font-medium" style={{ background: STATE[k].bg, borderColor: STATE[k].edge, borderStyle: k === 'off' ? 'dashed' : 'solid' }}>
              {STATE[k].name}
            </li>
          ))}
        </ul>
        <nav aria-label="Sections of the build map" className="mt-sm flex flex-col items-center gap-xs">
          {tower.map(({ s, all }) => {
            const p = percentOf(all);
            const relKey = RELATIONSHIPS[s.floor - 1]!.key;
            // The progress layer goes away from the words' colour: darker under white words (a lighter one left them about 3.3:1), lighter
            // under the dark ink orange and yellow carry, where a darker one would take orange under 4.5:1.
            const darkInk = relKey === 'friendship' || relKey === 'parent_child';
            return (
              <a key={s.id} href={`#build-${s.id}`} className={`toy relative flex min-h-[44px] items-center justify-between gap-sm overflow-hidden rounded-pill px-md text-subhead font-medium ${relKey === 'parent_child' ? 'text-on-yellow' : 'text-on-fill'}`} style={{ width: `${46 + (7 - s.floor) * 8}%`, background: colorOf(s.floor) }}>
                <span className={`absolute inset-y-0 left-0 ${darkInk ? 'bg-white/25' : 'bg-ink-fixed/20'}`} style={{ width: `${p}%` }} aria-hidden="true" />
                <span className="relative">{s.short}</span>
                <span className="relative">{p}%</span>
              </a>
            );
          })}
        </nav>
      </Section>

      {rows.map(({ s, all }) => (
        <section key={s.id} id={`build-${s.id}`} className="mt-lg" aria-labelledby={`build-h-${s.id}`}>
          <h2 id={`build-h-${s.id}`} className="flex items-center gap-xs text-title2">
            <span className="block size-[14px] rounded-pill" style={{ background: colorOf(s.floor) }} aria-hidden="true" />
            {s.name} <span className="text-headline text-ink-mute">{percentOf(all)}%</span>
          </h2>
          <p className="mt-xs m-0 text-subhead text-ink-soft">{s.blurb}</p>
          {/* Two columns that fill top down (masonry), so a short card is never paired beside a long one with a gap under it. */}
          <div className="mt-sm lg:columns-2 lg:gap-sm">
            {s.cards.map((c) => (
              <Card key={c.title} card={c} color={colorOf(s.floor)} />
            ))}
          </div>
        </section>
      ))}

      <Section id="build-files" title="Where things live" lede="The files to open when you want to change something.">
        <ul className="m-0 flex list-none flex-col gap-xs p-0">
          {BUILD_FILES.map((f) => (
            <li key={f.where} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <span className="block break-all font-mono text-footnote font-semibold">{f.where}</span>
              <span className="block text-subhead text-ink-soft">{f.what}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
