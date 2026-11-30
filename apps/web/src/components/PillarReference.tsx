import { Fragment } from 'react';
import type { RelationshipKey } from '@kreators/shared';
import { LABEL } from '../lib/ui';
import { usePillarReference } from '../lib/pillarReferenceApi';
import { ErrorLine } from './ErrorLine';
import { Fold } from './Fold';
import { SkeletonList } from './Skeleton';

/**
 * What a pillar page's closed "7RP reference" fold holds (2026-11-30, the founder's table, rewritten so it claims nothing): the source line
 * and the credit, then the card in four groups, Body and sound, Who you are here, Story and shadow and The way up, each a closed fold so a
 * phone opens one at a time. A lazy chunk drawn only once the fold is open; the words come from the Worker (lib/pillarReferenceApi.ts), never
 * from this file. The care line under Body clues and Family's safety line sit on the pillar's own soft colour with its deep edge.
 */
export function PillarReference({ relationship }: { relationship: RelationshipKey }) {
  const s = usePillarReference(relationship);
  if (s.status === 'loading') return <SkeletonList count={2} lines={3} label="Loading the 7RP reference" />;
  if (s.status === 'error') return <ErrorLine e={s.error} />;
  const d = s.data;
  return (
    // A reference to read once opened, so the density check reads it as a reading block (`data-reading`, as Help's words do).
    <div className="px-sm pb-xs" data-reading="">
      <p className="m-0 text-subhead text-ink-soft">{d.source}</p>
      <p className="mt-xs m-0 text-footnote text-ink-soft">{d.credit}</p>
      <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
        {d.groups.map((g) => (
          <li key={g.key}>
            <Fold title={g.title}>
              <dl className="m-0 flex flex-col gap-sm px-sm pb-xs">
                {g.fields.map((f) => (
                  <div key={f.label}>
                    <dt className={LABEL}>{f.label}</dt>
                    <dd className="m-0 text-subhead">
                      <Sentences text={f.value} />
                    </dd>
                    {f.note && <dd className="mt-xs m-0 text-footnote text-ink-soft">{f.note}</dd>}
                    {f.care && (
                      <dd className="mt-xs m-0 rounded-inner border-l-4 p-sm text-subhead" style={{ borderColor: `var(--deep-${relationship})`, background: `var(--soft-${relationship})` }}>
                        {f.care}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </Fold>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A value's sentences, at a space after a full stop, question or exclamation mark (closing quotes kept with it) and never inside a quote. */
function sentencesOf(text: string): string[] {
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
 * words it always was. On a phone's narrow column the words alone left a short line under a long one that the text fixer cannot mend (the
 * rag rule, "Text is a rectangle" in CLAUDE.md; round 11's browser pass: Yourself's Backstory at 72%, Faith's affirmation at 76%); kept
 * whole as inline-blocks instead, a sentence that wraps left its own short last line. One sentence stays plain text. */
function Sentences({ text }: { text: string }) {
  const parts = sentencesOf(text);
  if (parts.length < 2) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="block sm:inline">{p}</span>
        </Fragment>
      ))}
    </>
  );
}
