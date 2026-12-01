import { ArrowRight, Baby, BookMarked, CircleDot, Flag, MessageSquareQuote, Quote, Shield, Sparkles, Target, Unlink2, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { RELATIONSHIPS, RELATIONSHIP_BY_KEY, type Relationship, type RelationshipKey } from '@kreators/shared';
import { fillVar, ON_FILL } from '../../lib/relFill';
import type { PillarReferenceAnswer, ReferenceField, ReferenceVisual } from '../../lib/pillarReferenceApi';
import { Avatar } from '../Avatar';
import { Hero } from '../Hero';
import { Icon } from '../Icon';
import { ANIMAL_ICON, BodyColumn, EMBLEM_ICON, elementIcon, PRACTICE_ICON } from './Art';
import { FlipCard } from './FlipCard';
import { CareLine, Eyebrow, FieldLine, FieldLines, Sentences, sentencesOf, TagRow, upFirst } from './parts';

/**
 * The five pictures of the 7RP card (2026-12-01, BAND-SPEC section 8 and plan-final section 4): where it sits among the seven, the body and
 * its sounds, who you are here, the shadow and the light, and the way up. Each panel draws its pictures and puts every other field of its
 * part under them as a short line, so every word of the card stays reachable; a field the Worker adds later and no panel places is shown
 * under its own part's panel (`PLACED`, `rest`).
 */
export interface PanelProps {
  d: PillarReferenceAnswer;
  v: ReferenceVisual;
  f: Map<string, ReferenceField>;
  /** True while this panel is the one shown (a picture that moves once waits for it). */
  active: boolean;
}

/** The fields each panel draws itself, by key; any other field of a part is listed under that part's panel. */
export const PLACED: Record<string, readonly string[]> = {
  place: ['colour', 'element', 'organs'],
  body: ['chakra', 'bodyClues', 'seed', 'tone', 'qigong', 'howTo', 'animal'],
  who: ['about', 'affirmation', 'coreArchetype', 'archetypes', 'traits', 'keyStrength', 'corePurpose', 'hiddenDesign'],
  story: ['backstory', 'innerChild', 'coreShadow', 'shadowSigns', 'triggered', 'block', 'transformed', 'illusion', 'illusionExplained', 'theyShow'],
  way: ['scale', 'reverse', 'recode', 'practice', 'builds', 'match', 'oneLine'],
};
const ALL_PLACED = new Set(Object.values(PLACED).flat());

/** A part's fields that no panel draws, shown as lines at the foot of that part's panel. */
function Rest({ d, group }: { d: PillarReferenceAnswer; group: string }) {
  const left = d.groups.find((g) => g.key === group)?.fields.filter((x) => !ALL_PLACED.has(x.key)) ?? [];
  return <FieldLines fields={left} className="mt-md" />;
}

const relOf = (key: RelationshipKey): Relationship => RELATIONSHIP_BY_KEY[key];
/** The pillar's fill as a gradient that deepens toward the shade, as a hero is drawn (its foreground is ON_FILL). */
const fillOf = (r: Relationship) => `linear-gradient(135deg, ${fillVar(r)}, color-mix(in oklab, ${fillVar(r)} 72%, var(--fill-shade)))`;

/** A small round mark for a row: the glyph in the pillar's deep colour on its soft colour. */
function Seal({ icon, relationship, size = 40 }: { icon: LucideIcon; relationship: RelationshipKey; size?: number }) {
  return (
    <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center rounded-pill" style={{ width: size, height: size, background: `var(--soft-${relationship})`, color: `var(--deep-${relationship})` }}>
      <Icon icon={icon} size={Math.round(size / 2)} />
    </span>
  );
}

/** A field as a row with its mark at the left: the seal, then its label and words. */
function MarkedLine({ f, icon, relationship }: { f: ReferenceField | undefined; icon: LucideIcon; relationship: RelationshipKey }) {
  if (!f) return null;
  return (
    <div className="flex items-start gap-sm">
      <Seal icon={icon} relationship={relationship} />
      <dl className="m-0 min-w-0 flex-1">
        <FieldLine f={f} />
      </dl>
    </div>
  );
}

function PanelTitle({ children }: { children: ReactNode }) {
  return <h3 className="m-0 text-headline">{children}</h3>;
}

// ---------------------------------------------------------------- 1. Where it sits among the seven

/** The pillars a band stands on (the ones below, nearest first) or holds up (the ones above), each a tag with its colour beside its name. */
function Neighbours({ label, list, empty }: { label: string; list: Relationship[]; empty: string }) {
  return (
    <div>
      <p className="m-0 text-subhead font-semibold">{label}</p>
      {list.length ? (
        <ul className="fill-row-all mt-xs m-0 flex list-none flex-wrap gap-xs p-0">
          {list.map((r) => (
            <li key={r.key} className="inline-flex min-h-[28px] items-center gap-xs rounded-pill px-sm text-footnote font-medium text-ink" style={{ background: `var(--soft-${r.key})` }}>
              <span aria-hidden="true" className="inline-block size-[8px] shrink-0 rounded-pill" style={{ background: fillVar(r) }} />
              {r.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-xs m-0 text-subhead text-ink-soft">{empty}</p>
      )}
    </div>
  );
}

/** The chips' columns by how many the answer holds (three, unless an older answer leaves one out). */
const CHIP_COLS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

/**
 * A chip's label as the route words it. A part in brackets is kept whole after the words before it, so "Element (Chinese medicine)" breaks
 * before the bracket and its lines grow going down in a narrow chip, never "Element (Chinese" over "medicine)" (the rectangle rule).
 */
function ChipLabel({ text }: { text: string }) {
  const at = text.indexOf(' (');
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)} <span className="inline-block">{text.slice(at + 1)}</span>
    </>
  );
}

export function PlacePanel({ d, v, f }: PanelProps) {
  const me = relOf(d.key);
  const at = RELATIONSHIPS.findIndex((r) => r.key === d.key);
  const below = RELATIONSHIPS.slice(0, at).reverse();
  const above = RELATIONSHIPS.slice(at + 1);
  const colour = f.get('colour');
  const ElementGlyph = elementIcon(v.element);
  // Each chip's label is the route's own (2026-12-01, the review of the picture card): the element chip reads "Element (Chinese medicine)", so
  // beside the chakra it is never read as the chakra tradition's own element, and its glyph is in plain ink, not the chakra's colour.
  const chips: { key: string; label: string; value: string; mark: ReactNode; ink: string }[] = [
    { field: colour, value: v.chips.colour, ink: `var(--deep-${me.key})`, mark: <span className="inline-block size-[20px] rounded-pill" style={{ background: fillVar(me), boxShadow: `0 0 0 2px var(--deep-${me.key})` }} /> },
    { field: f.get('chakra'), value: v.chips.centre, ink: `var(--deep-${me.key})`, mark: <Icon icon={CircleDot} size={20} /> },
    { field: f.get('element'), value: v.chips.element, ink: 'var(--color-ink-soft)', mark: <Icon icon={ElementGlyph} size={20} /> },
  ].flatMap(({ field, ...c }) => (field ? [{ ...c, key: field.key, label: field.label }] : []));
  return (
    <>
      <PanelTitle>Its place in the seven</PanelTitle>
      <div className="mt-sm grid gap-md @lg:grid-cols-2 @lg:items-center">
        {/* In reading order from the base up; drawn reversed, so Faith sits on top. No level, number or line of the scale. */}
        <ol aria-label="The seven pillars, from the base up" className="m-0 mx-auto flex w-full max-w-[320px] list-none flex-col-reverse items-center gap-[4px] p-0">
          {RELATIONSHIPS.map((r) => {
            const lit = r.key === d.key;
            return (
              <li
                key={r.key}
                aria-current={lit ? 'true' : undefined}
                className={`flex items-center justify-center rounded-pill px-xs text-footnote ${lit ? 'h-[36px] font-semibold' : 'h-[28px] font-medium text-ink'}`}
                style={{ width: `${46 + (7 - r.floor) * 8}%`, ...(lit ? { background: fillOf(r), color: ON_FILL } : { background: `var(--soft-${r.key})` }) }}
              >
                <span className="truncate whitespace-nowrap">{lit ? `${r.name} · this one` : r.name}</span>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-col gap-sm">
          <Neighbours label="Stands on" list={below} empty="It is the base of the seven." />
          {/* Faith holds up the loop back to Love (2026-12-01, round 12, the founder's settled question: after Faith the path returns to Love). */}
          <Neighbours label="Holds up" list={above} empty={d.key === 'divine' ? 'The loop back to Love.' : 'It is the top of the seven.'} />
        </div>
      </div>
      {/* Three rows of a subgrid, so the marks, the labels and the values line up across the chips however a label wraps. */}
      <ul aria-label="At a glance" className={`mt-md m-0 grid list-none gap-xs p-0 ${CHIP_COLS[chips.length] ?? 'grid-cols-1'}`}>
        {chips.map((c) => (
          <li key={c.key} className="row-span-3 grid min-w-0 grid-rows-subgrid justify-items-start gap-xs rounded-inner p-sm" style={{ background: `var(--soft-${me.key})` }}>
            <span aria-hidden="true" className="inline-flex" style={{ color: c.ink }}>
              {c.mark}
            </span>
            <span className="self-end text-caption text-ink-soft">
              <ChipLabel text={c.label} />
            </span>
            <span className="text-subhead font-semibold text-ink">{c.value}</span>
          </li>
        ))}
      </ul>
      {/* A chip that already says the whole line (Colour: Red.) is not said twice. */}
      <FieldLines className="mt-md" fields={[colour && colour.value.replace(/\.$/, '') !== v.chips.colour ? colour : undefined, f.get('element'), f.get('organs')]} />
    </>
  );
}

// ---------------------------------------------------------------- 2. Body and sound

export function BodyPanel({ d, v, f, active }: PanelProps) {
  const title = d.groups.find((g) => g.key === 'body')?.title;
  const clues = f.get('bodyClues');
  const seed = f.get('seed');
  const qigong = f.get('qigong');
  const animal = f.get('animal');
  return (
    <>
      <PanelTitle>{title}</PanelTitle>
      <div className="mt-sm grid gap-md @lg:grid-cols-2">
        <div>
          <div className="flex items-start gap-md">
            <div className="w-[104px] shrink-0">
              <BodyColumn centre={v.centre} active={active} />
            </div>
            <FieldLines className="min-w-0 flex-1" fields={[f.get('chakra'), clues]} />
          </div>
          {/* The care line sits right under the body picture, word for word, on every card. */}
          {clues?.care && <CareLine relationship={d.key} className="mt-sm">{clues.care}</CareLine>}
        </div>
        <div className="flex flex-col gap-sm">
          {seed && (
            <div className="rounded-tile bg-card p-md">
              <Eyebrow>{seed.label}</Eyebrow>
              <p aria-hidden="true" className="mt-xs m-0 flex flex-wrap items-baseline gap-x-sm">
                <span className="text-figure-lg font-semibold tracking-[0.12em]" style={{ color: `var(--deep-${d.key})` }}>
                  {v.seed.sound}
                </span>
                {v.seed.also && <span className="text-body text-ink-soft">{v.seed.also}</span>}
              </p>
              <p className="mt-xs m-0 text-subhead">
                <Sentences text={seed.value} />
              </p>
              <FieldLines className="mt-sm" fields={[f.get('tone')]} />
            </div>
          )}
          {qigong && (
            <div className="rounded-tile bg-card p-md">
              <Eyebrow>{qigong.label}</Eyebrow>
              {v.qigong && (
                <p aria-hidden="true" className="mt-xs m-0 text-title1 font-semibold tracking-[0.12em]" style={{ color: `var(--deep-${d.key})` }}>
                  {v.qigong}
                </p>
              )}
              <p className="mt-xs m-0 text-subhead">
                <Sentences text={qigong.value} />
              </p>
              <FieldLines className="mt-sm" fields={[f.get('howTo')]} />
            </div>
          )}
        </div>
      </div>
      {animal && (
        <div className="mt-md">
          <MarkedLine f={animal} icon={ANIMAL_ICON[v.animal]} relationship={d.key} />
        </div>
      )}
      <Rest d={d} group="body" />
    </>
  );
}

// ---------------------------------------------------------------- 3. Who you are here

export function WhoPanel({ d, v, f }: PanelProps) {
  const me = relOf(d.key);
  const title = d.groups.find((g) => g.key === 'who')?.title;
  const about = f.get('about');
  const aff = f.get('affirmation');
  const core = f.get('coreArchetype');
  const types = f.get('archetypes');
  const traits = f.get('traits');
  return (
    <>
      <PanelTitle>{title}</PanelTitle>
      {about && <TagRow className="mt-sm" label={about.label} words={v.about} relationship={d.key} />}
      {aff && (
        // The affirmation as a big quote on the pillar's own fill, with its guide (a hero's look, so its words keep their contrast).
        <Hero color={fillVar(me)} deep={`var(--deep-${me.key})`} yellow={me.key === 'parent_child'} className="mt-md" character={me.key} characterSize={64}>
          <p className="m-0 flex items-center gap-xs text-eyebrow uppercase">
            <Icon icon={Quote} size={16} />
            {aff.label}
          </p>
          {/* While the quote is narrow (a phone, a tablet's column) each sentence keeps a line of its own, so a two-sentence quote never
              rags across them (round 12's browser pass); a wide one reads as one run. */}
          <div className="@container">
            <blockquote className="mt-xs m-0 text-title2 @max-[28rem]:[&>span]:block">
              <Sentences text={aff.value} />
            </blockquote>
          </div>
        </Hero>
      )}
      {core && (
        // In a narrow card the seal stands over the words, so a long name keeps the card's width (the honors' rule; round 12's browser pass).
        <div className="@container mt-md rounded-tile bg-card p-md">
          <div className="flex flex-col items-start gap-sm @min-[24rem]:flex-row @min-[24rem]:items-center">
            <Seal icon={EMBLEM_ICON[v.emblem]} relationship={d.key} size={48} />
            <div className="min-w-0">
              <Eyebrow>{core.label}</Eyebrow>
              <p className="m-0 text-card-title">{core.value.replace(/\.$/, '')}</p>
            </div>
          </div>
          {types && (
            <div className="mt-sm">
              <p className="m-0 text-subhead font-semibold">{types.label}</p>
              {/* Each sentence names the book its archetypes come from. */}
              <ul className="mt-xs m-0 flex list-none flex-col gap-xs p-0">
                {sentencesOf(types.value).map((s) => (
                  <li key={s} className="flex items-start gap-xs text-subhead">
                    <span aria-hidden="true" className="inline-flex h-[1lh] shrink-0 items-center" style={{ color: `var(--deep-${d.key})` }}>
                      <Icon icon={BookMarked} size={16} />
                    </span>
                    <span className="min-w-0">{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {traits && (
            <div className="mt-sm">
              <dl className="m-0">
                <dt className="block text-subhead font-semibold">{traits.label}</dt>
                <dd className="m-0 text-subhead">
                  <Sentences text={v.traits.focus.length ? v.traits.lead : traits.value} />
                </dd>
              </dl>
              {v.traits.focus.length > 0 && <TagRow className="mt-sm" label="Focus" words={v.traits.focus} relationship={d.key} />}
            </div>
          )}
        </div>
      )}
      <div className="mt-md flex flex-col gap-sm">
        <MarkedLine f={f.get('keyStrength')} icon={Shield} relationship={d.key} />
        <MarkedLine f={f.get('corePurpose')} icon={Target} relationship={d.key} />
        <MarkedLine f={f.get('hiddenDesign')} icon={Sparkles} relationship={d.key} />
      </div>
      <Rest d={d} group="who" />
    </>
  );
}

// ---------------------------------------------------------------- 4. Story and shadow

/** A face's line: its label and words, in the face's own foreground. */
function FaceLine({ f }: { f: ReferenceField | undefined }) {
  if (!f) return null;
  return (
    <div>
      <dt className="block text-subhead font-semibold">{f.label}</dt>
      <dd className="m-0 text-subhead">
        <Sentences text={f.value} />
      </dd>
    </div>
  );
}

export function StoryPanel({ d, v, f }: PanelProps) {
  const me = relOf(d.key);
  const title = d.groups.find((g) => g.key === 'story')?.title;
  // A line that must come before what it guards (Family's safety line, beside a field that names harm) opens the panel.
  const guards = (d.groups.find((g) => g.key === 'story')?.fields ?? []).filter((x) => x.care);
  const shadow = f.get('coreShadow');
  const transformed = f.get('transformed');
  const illusion = f.get('illusion');
  const front = (
    <div className="night-card relative rounded-tile p-md">
      <div className="flex items-start justify-between gap-sm">
        <p className="m-0 text-eyebrow uppercase">The shadow side</p>
        <span aria-hidden="true">
          <Avatar relationship={me.key} size={44} mood="sleepy" decorative still />
        </span>
      </div>
      {shadow && (
        <div className="mt-xs">
          <p className="m-0 text-subhead font-semibold">{shadow.label}</p>
          <ul className="fill-row-all mt-xs m-0 flex list-none flex-wrap gap-xs p-0">
            {v.shadow.map((w) => (
              <li key={w} className="inline-flex min-h-[28px] items-center rounded-pill bg-on-fill/15 px-sm text-footnote font-medium">
                {upFirst(w)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <dl className="mt-sm m-0 flex flex-col gap-sm">
        <FaceLine f={f.get('shadowSigns')} />
        <FaceLine f={f.get('triggered')} />
        <FaceLine f={f.get('block')} />
      </dl>
    </div>
  );
  const back = (
    <div className="relative rounded-tile p-md text-on-fill" style={{ background: fillOf(me), color: ON_FILL }}>
      <div className="flex items-start justify-between gap-sm">
        <p className="m-0 text-eyebrow uppercase">The light side</p>
        <span aria-hidden="true">
          <Avatar relationship={me.key} size={44} mood="excited" decorative still />
        </span>
      </div>
      {transformed && (
        <div className="mt-xs">
          <p className="m-0 text-subhead font-semibold">{transformed.label}</p>
          <p className="mt-xs m-0 text-title3">
            <span className="inline-block">From {v.transformed.from},</span> <span className="inline-block">to {v.transformed.to}.</span>
          </p>
        </div>
      )}
      {illusion && (
        <div className="mt-sm">
          <p className="m-0 text-subhead font-semibold">{illusion.label}</p>
          <p className="mt-xs m-0 inline-block rounded-inner border-2 border-dashed border-on-fill/60 px-sm py-xs text-headline">{illusion.value}</p>
        </div>
      )}
      <dl className="mt-sm m-0 flex flex-col gap-sm">
        <FaceLine f={f.get('illusionExplained')} />
        <FaceLine f={f.get('theyShow')} />
      </dl>
    </div>
  );
  const backstory = f.get('backstory');
  return (
    <>
      <PanelTitle>{title}</PanelTitle>
      {guards.map((g) => (
        <CareLine key={g.key} relationship={d.key} className="mt-sm">
          {g.care}
        </CareLine>
      ))}
      {backstory && (
        <div className="mt-sm rounded-tile bg-card p-md">
          <div className="flex items-center gap-sm">
            <Seal icon={MessageSquareQuote} relationship={d.key} />
            <Eyebrow>{backstory.label}</Eyebrow>
          </div>
          <p className="mt-sm m-0 text-subhead">
            <Sentences text={backstory.value} />
          </p>
        </div>
      )}
      {f.get('innerChild') && (
        <div className="mt-sm">
          <MarkedLine f={f.get('innerChild')} icon={Baby} relationship={d.key} />
        </div>
      )}
      <div className="mt-md">
        <FlipCard front={front} back={back} frontName="the shadow side" backName="the light side" />
      </div>
      <Rest d={d} group="story" />
    </>
  );
}

// ---------------------------------------------------------------- 5. The way up

/** The scale's credit line (2026-12-01, round 12), when the route sends it on the scale's field beside its note (`credit`). */
const scaleCredit = (field: object): string | null => {
  const c = (field as { credit?: unknown }).credit;
  return typeof c === 'string' && c.trim() ? c : null;
};

export function WayPanel({ d, v, f }: PanelProps) {
  const me = relOf(d.key);
  const title = d.groups.find((g) => g.key === 'way')?.title;
  const scale = f.get('scale');
  const recode = f.get('recode');
  const practice = f.get('practice');
  const oneLine = f.get('oneLine');
  const node = { background: fillVar(me), color: ON_FILL };
  return (
    <>
      <PanelTitle>{title}</PanelTitle>
      {scale && (
        // Only this relationship's two ends, in words: no ladder of levels, no number and no line of the scale.
        <div className="mt-sm">
          <p className="m-0 text-subhead font-semibold">{scale.label}</p>
          <p className="mt-xs m-0 flex flex-wrap items-center gap-xs">
            <span className="inline-flex min-h-[28px] items-center rounded-pill px-sm text-footnote font-medium text-ink" style={{ background: `var(--soft-${d.key})` }}>
              {v.scale.from}
            </span>
            <span aria-hidden="true" className="inline-flex text-ink-soft">
              <Icon icon={ArrowRight} size={16} />
            </span>
            <span className="sr-only">to</span>
            <span className="inline-flex min-h-[28px] items-center rounded-pill px-sm text-footnote font-medium text-ink" style={{ background: `var(--soft-${d.key})` }}>
              {v.scale.to}
            </span>
          </p>
          {scale.note && <p className="mt-xs m-0 text-footnote text-ink-soft">{scale.note}</p>}
          {/* Where the map's levels come from (2026-12-01, round 12, the lead's to-do list), the route's own words beside the note. */}
          {scaleCredit(scale) && <p className="mt-xs m-0 text-footnote text-ink-soft">{scaleCredit(scale)}</p>}
        </div>
      )}
      {recode && v.steps.length > 0 && (
        <div className="mt-md">
          <p className="m-0 text-subhead font-semibold">{recode.label}</p>
          {/* The climb, read top down: where it starts, each step numbered on a line in the pillar's colour, and where it leads. */}
          <ol className="ref-climb mt-sm m-0 flex list-none flex-col gap-sm p-0" style={{ ['--ref-line' as string]: `var(--deep-${d.key})` }}>
            <li className="flex items-start gap-sm text-subhead text-ink-soft">
              <span aria-hidden="true" className="ref-climb-node size-[24px] shrink-0 rounded-pill border-2" style={{ borderColor: `var(--deep-${d.key})`, background: 'var(--card-strong)' }} />
              <span className="mt-[2px] min-w-0">From {v.transformed.from}</span>
            </li>
            {v.steps.map((s, i) => (
              <li key={s} className="flex items-start gap-sm text-subhead">
                <span aria-hidden="true" className="ref-climb-node inline-flex size-[24px] shrink-0 items-center justify-center rounded-pill text-caption font-semibold" style={node}>
                  {i + 1}
                </span>
                <span className="mt-[2px] min-w-0">
                  <span className="sr-only">Step {i + 1}: </span>
                  {s}
                </span>
              </li>
            ))}
            <li className="flex items-start gap-sm text-subhead font-semibold">
              <span aria-hidden="true" className="ref-climb-node inline-flex size-[24px] shrink-0 items-center justify-center rounded-pill" style={node}>
                <Icon icon={Flag} size={14} />
              </span>
              <span className="mt-[2px] min-w-0">To {v.transformed.to}</span>
            </li>
          </ol>
        </div>
      )}
      {practice && (
        <div className="mt-md flex items-start gap-sm rounded-tile p-md" style={{ background: `var(--soft-${d.key})` }}>
          <Seal icon={PRACTICE_ICON[v.practice]} relationship={d.key} size={48} />
          <div className="min-w-0">
            <Eyebrow>{practice.label}</Eyebrow>
            <p className="mt-xs m-0 text-headline text-ink">
              <Sentences text={practice.value} />
            </p>
          </div>
        </div>
      )}
      <div className="mt-md flex flex-col gap-sm">
        <MarkedLine f={f.get('reverse')} icon={Unlink2} relationship={d.key} />
      </div>
      <FieldLines className="mt-md" fields={[f.get('builds'), f.get('match')]} />
      {oneLine && (
        <div className="mt-md rounded-tile bg-card p-md">
          <div className="flex items-center gap-sm">
            <Seal icon={Flag} relationship={d.key} />
            <Eyebrow>{oneLine.label}</Eyebrow>
          </div>
          <p className="mt-sm m-0 text-title3">
            <Sentences text={oneLine.value} />
          </p>
        </div>
      )}
      <Rest d={d} group="way" />
    </>
  );
}
