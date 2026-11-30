import { RELATIONSHIP_BY_KEY, RELATIONSHIPS, type RelationshipKey } from '@kreators/shared';
import { readBackRowLine, readBackWords, SOUNDS_CARE_LINE, type ReadBack, type SessionWords } from '@kreators/shared/sessionSounds';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';
import { ON_FILL, fillVar } from '../../lib/relFill';

const STATE_WORD = { needs: 'Needs work', steady: 'Steady', away: 'Set aside' } as const;

/**
 * What I hear (2026-11-30, the short strategy session): the seven relationships as one pyramid, Servitude the widest at its base and Faith the
 * narrowest at its top (the widths of the site's own tower, `site/SevenRP.tsx`), each bar naming its relationship and its state in words, so
 * colour is never the only sign: one that needs work in its full colour, a steady one in its soft tint, one set aside with a dashed edge. Under
 * it, each relationship that needs work, bottom up: where it drops, up to two lines the person marked, what it is about and what it holds up.
 *
 * Drawn only from the server's answer (`readBack` on POST /session/assessment, PUT /session/check and GET /session?plan=1, the lead's call:
 * one source), never worked out on the device. The words of the lines, the about and holds-up lines are the Worker's (GET /session/words).
 */
export function ReadBackCard({ rb, words }: { rb: ReadBack; words: SessionWords }) {
  const reduce = useReducedMotion();
  const list = useRef<HTMLOListElement>(null);
  // The bars rise once, from the base up; under reduced motion they are simply there.
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const bars = Array.from(el.querySelectorAll('[data-bar]'));
    if (reduce) {
      gsap.set(bars, { opacity: 1, y: 0 });
      return;
    }
    const tween = gsap.fromTo(bars, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.07 });
    return () => {
      tween.kill();
    };
  }, [reduce]);
  const rowOf = (k: RelationshipKey) => rb.rows.find((r) => r.relationship === k) ?? null;
  const needs = rb.rows.filter((r) => r.state === 'needs');
  return (
    <div>
      {/* In reading order from the base up; drawn reversed, so Faith sits on top. */}
      <ol ref={list} aria-label="Your relationships pyramid, from the base up" className="m-0 mx-auto flex w-full max-w-[420px] list-none flex-col-reverse items-center gap-[6px] p-0">
        {RELATIONSHIPS.map((r) => {
          const row = rowOf(r.key);
          const state = row?.state ?? null;
          const width = 46 + (7 - r.floor) * 8;
          const look =
            state === 'needs'
              ? { background: fillVar(r), color: ON_FILL }
              : state === 'steady'
                ? { background: `var(--soft-${r.key})` }
                : undefined;
          return (
            <li key={r.key} data-bar data-pillar={r.key} style={{ width: `${width}%`, ...look }} className={`flex h-[44px] items-center justify-center rounded-pill px-xs text-footnote font-semibold ${state === 'needs' ? '' : state === 'steady' ? 'text-ink' : 'border-2 border-dashed border-line text-ink-soft'}`}>
              <span className="truncate whitespace-nowrap">
                {r.name} · {state ? STATE_WORD[state] : 'Not placed'}
              </span>
            </li>
          );
        })}
      </ol>
      {needs.length > 0 && (
        <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
          {needs.map((row) => (
            <li key={row.relationship} data-pillar={row.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <p className="m-0 flex items-center gap-xs text-card-title">
                <span aria-hidden="true" className="size-[12px] shrink-0 rounded-pill" style={{ background: fillVar(RELATIONSHIP_BY_KEY[row.relationship]) }} />
                {readBackRowLine(row)}
              </p>
              {row.quotes.length > 0 && (
                <div className="mt-xs">
                  <p className="m-0 text-eyebrow uppercase text-ink-soft">You said</p>
                  {row.quotes.map((q) => (
                    <p key={q} className="mt-xs m-0 text-subhead">
                      “{words.lines[q] ?? ''}”
                    </p>
                  ))}
                </div>
              )}
              {words.about[row.relationship] && <p className="mt-xs m-0 text-card-note text-ink-soft">{words.about[row.relationship]}</p>}
              {words.holdsUp[row.relationship] && <p className="mt-xs m-0 text-card-note text-ink-soft">{words.holdsUp[row.relationship]}</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-sm m-0 text-subhead font-semibold">{readBackWords(rb).aim}</p>
      {/* The care line (the lead's call, 2026-11-30): once, quiet, whenever any line was marked Often. */}
      {rb.care && <p className="mt-xs m-0 text-caption text-ink-soft">{SOUNDS_CARE_LINE}</p>}
    </div>
  );
}
