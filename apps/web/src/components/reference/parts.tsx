import { Fragment, type ReactNode } from 'react';
import type { RelationshipKey } from '@kreators/shared';
import { LABEL } from '../../lib/ui';
import type { PillarReferenceAnswer, ReferenceField } from '../../lib/pillarReferenceApi';

/**
 * The small parts the 7RP picture card is built from (2026-12-01, components/PillarReference.tsx). Every word they show comes from the
 * Worker's answer; these hold only the chrome.
 */

/** The answer's fields by their key, whatever group sends them. */
export function fieldsOf(d: PillarReferenceAnswer): Map<string, ReferenceField> {
  return new Map(d.groups.flatMap((g) => g.fields).map((f) => [f.key, f]));
}

/** A value's sentences, at a space after a full stop, question or exclamation mark (closing quotes kept with it) and never inside a quote. */
export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '“') depth += 1;
    else if (ch === '”') depth = Math.max(0, depth - 1);
    else if (ch === ' ' && depth === 0 && /[.!?][”’"')]*$/.test(text.slice(start, i))) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out.filter(Boolean);
}

/** A value of two sentences or more: on a phone each sentence is a line of its own (a block, balanced by itself), from `sm` the plain run of
 * words it always was (round 11's rag pass: a short line under a long one that the text fixer cannot mend). One sentence stays plain text. */
export function Sentences({ text }: { text: string }) {
  const parts = sentencesOf(text);
  if (parts.length < 2) return <>{whole(text)}</>;
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="block sm:inline">{whole(p)}</span>
        </Fragment>
      ))}
    </>
  );
}

/** A hyphenated word kept whole ("survival-only"), so a line never ends on half of it and leaves the rest short (round 12's browser pass;
 * read-only paper does the same, ContractView's HYPHEN_WORD). The words are the Worker's; only a nowrap span is added. */
const HYPHEN_WORD = /([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+)/u;
function whole(text: string): ReactNode {
  if (!HYPHEN_WORD.test(text)) return text;
  return text.split(HYPHEN_WORD).map((part, i) => (i % 2 === 1 ? <span key={i} className="whitespace-nowrap">{part}</span> : part));
}

/** A quiet caps line over a part of the card. */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`m-0 text-eyebrow uppercase text-ink-soft ${className}`}>{children}</p>;
}

/** The care line (and Family's safety line): on the pillar's own soft colour with its deep edge, as it always was. */
export function CareLine({ relationship, children, className = '' }: { relationship: RelationshipKey; children: ReactNode; className?: string }) {
  return (
    <p className={`m-0 rounded-inner border-l-4 p-sm text-subhead ${className}`} style={{ borderColor: `var(--deep-${relationship})`, background: `var(--soft-${relationship})` }}>
      {children}
    </p>
  );
}

/** One field as a short line: its label, its words, and any note under them (a field with no picture of its own). */
export function FieldLine({ f }: { f: ReferenceField }) {
  return (
    <div>
      <dt className={LABEL}>{f.label}</dt>
      <dd className="m-0 text-subhead">
        <Sentences text={f.value} />
      </dd>
      {f.note && <dd className="mt-xs m-0 text-footnote text-ink-soft">{f.note}</dd>}
    </div>
  );
}

/** Fields as short lines, in the order given; a key the answer does not hold is skipped. */
export function FieldLines({ fields, className = '' }: { fields: (ReferenceField | undefined)[]; className?: string }) {
  const shown = fields.filter((f): f is ReferenceField => Boolean(f));
  if (!shown.length) return null;
  return (
    <dl className={`m-0 flex flex-col gap-sm ${className}`}>
      {shown.map((f) => (
        <FieldLine key={f.key} f={f} />
      ))}
    </dl>
  );
}

/** A tag in the pillar's soft colour: a word of the card shown as a mark (what it is about, focus words, a shadow word). */
export function SoftTag({ relationship, children }: { relationship: RelationshipKey; children: string }) {
  return (
    <li className="inline-flex min-h-[28px] items-center rounded-pill px-sm text-footnote font-medium text-ink" style={{ background: `var(--soft-${relationship})` }}>
      {upFirst(children)}
    </li>
  );
}

/** A row of tags under a label the screen reader hears first. */
export function TagRow({ label, words, relationship, className = '' }: { label: string; words: string[]; relationship: RelationshipKey; className?: string }) {
  if (!words.length) return null;
  return (
    <div className={className}>
      <p className={LABEL}>{label}</p>
      <ul className="fill-row-all mt-xs m-0 flex list-none flex-wrap gap-xs p-0">
        {words.map((w) => (
          <SoftTag key={w} relationship={relationship}>
            {w}
          </SoftTag>
        ))}
      </ul>
    </div>
  );
}

/** A word that starts a tag starts with a capital, as a tag reads ("survival" as Survival); the words themselves are the Worker's. */
export const upFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
