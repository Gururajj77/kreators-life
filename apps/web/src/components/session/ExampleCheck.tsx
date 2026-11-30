import { levelByValue, RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { EXAMPLE_MARKS, type ExampleAnswers, type ExampleLevelKey, type ExampleMark } from '@kreators/shared/lifePlan';
import { cleanAsks, exampleAnswersOf, exampleCount, exampleDraftFrom, exampleDraftKey, examplesSaid, type ExampleDraft } from '@kreators/shared/lifePlanCards';
import { useEffect, useId, useRef, useState } from 'react';
import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { ChatActions } from '../Chat';
import { Busy, Skeleton } from '../Skeleton';
import { StickyAction } from '../StickyAction';
import { radioSegment } from './radioPill';

export interface ExampleCheckProps {
  /** Each relationship and level to ask about, in order (`examplesNeeded(placementsFromScale(scale))` fits as it is). */
  checks: readonly { relationship: RelationshipKey; key: ExampleLevelKey }[];
  /** A kept answer (Change my last answer). */
  initial?: ExampleAnswers | null;
  /** The card's own draft (`onDraft`), when a word asked in the typing box draws it again: every mark kept (the verify pass, 2026-11-30). */
  draft?: ExampleDraft | null;
  onDraft?: (draft: ExampleDraft) => void;
  /** The marks in the shape `parseExamples` reads (only sets with all three marked; the button waits until every line is), and the person's line. */
  onSend: (value: ExampleAnswers, label: string) => void;
}

type ExamplesModule = typeof import('@kreators/shared/levelExamples');
let loaded: ExamplesModule | null = null;
let loading: Promise<ExamplesModule> | null = null;
/**
 * The example lines are their own chunk (`shared-level-examples`), fetched only when this card first shows, since most people place no
 * relationship that high, and kept for the tab once fetched; a failed fetch can be tried again.
 */
function loadLevelExamples(): Promise<ExamplesModule> {
  loading ??= import('@kreators/shared/levelExamples').then(
    (m) => (loaded = m),
    (e: unknown) => {
      loading = null;
      throw e;
    },
  );
  return loading;
}

const where = (key: ExampleLevelKey) => (key === 'courage' ? 'When it takes courage' : `You placed it at ${levelByValue(Number(key))?.name ?? ''}.`);

/**
 * Three examples in place of one question about last week (2026-11-29, the founder: "use 3 examples where they can confirm even if it is not
 * just last week, it can be a recurring pattern too"): for each relationship placed high, its three everyday situations, each marked Often,
 * Sometimes or Not really in a real radio group, so the arrow keys move inside it.
 */
export function ExampleCheck({ checks, initial, draft: kept = null, onDraft, onSend }: ExampleCheckProps) {
  const asks = cleanAsks(checks);
  const [draft, setDraft] = useState<ExampleDraft>(() => kept ?? exampleDraftFrom(asks, initial));
  useEffect(() => {
    onDraft?.(draft);
    // The draft follows the card's own state; onDraft is the chat's steady writer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  const [lines, setLines] = useState<ExamplesModule | null>(loaded);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const ids = useId();
  // After Try again the button goes with the error, so once the lines come the keyboard's place moves to the card instead of the page's top.
  const root = useRef<HTMLDivElement>(null);
  const retried = useRef(false);
  useEffect(() => {
    if (!lines || !retried.current) return;
    retried.current = false;
    root.current?.focus({ preventScroll: true });
  }, [lines]);
  useEffect(() => {
    if (lines) return;
    let live = true;
    setFailed(false);
    loadLevelExamples().then(
      (m) => live && setLines(m),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [lines, tries]);
  const shown = lines ? asks.filter((a) => lines.examplesFor(a.relationship, a.key)) : [];
  const { marked, total } = exampleCount(shown, draft);
  const mark = (id: string, i: number, m: ExampleMark) =>
    setDraft((d) => {
      const row = [...(d[id] ?? [null, null, null])];
      row[i] = m;
      return { ...d, [id]: row };
    });
  const send = () => {
    const value = exampleAnswersOf(shown, draft);
    onSend(value, examplesSaid(shown, value));
  };
  if (failed) {
    return (
      <div className="rounded-tile bg-card p-sm shadow-toy-soft">
        <p className="m-0 text-subhead" role="alert">
          The examples did not load. Check your connection and try again.
        </p>
        <div className="mt-xs">
          <Button
            variant="outline"
            onClick={() => {
              retried.current = true;
              setTries((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }
  if (!lines) {
    return (
      <Busy label="Loading the examples" className="flex flex-col gap-sm">
        {asks.map((a) => (
          <div key={exampleDraftKey(a)} className="rounded-tile bg-card p-sm shadow-toy-soft">
            <Skeleton className="h-[20px] w-1/3" />
            <div className="mt-sm flex flex-col gap-sm">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[44px] w-full" />
              ))}
            </div>
          </div>
        ))}
      </Busy>
    );
  }
  // The guide's line just above says what to do (how often, a pattern counts), so the card starts with the examples themselves.
  return (
    <div ref={root} tabIndex={-1} role="group" aria-label="How often these happen" className="outline-none">
      <ul className="m-0 flex list-none flex-col gap-sm p-0">
        {shown.map((a) => {
          const id = exampleDraftKey(a);
          const three = lines.examplesFor(a.relationship, a.key)!;
          const row = draft[id] ?? [null, null, null];
          const r = RELATIONSHIP_BY_KEY[a.relationship];
          return (
            <li key={id} data-pillar={a.relationship} className="rounded-tile bg-card p-sm shadow-toy-soft">
              <div className="flex items-center gap-sm">
                <Avatar relationship={a.relationship} size={32} decorative still />
                <span className="min-w-0 flex-1">
                  <span className="block text-card-title">{r.name}</span>
                  <span className="block text-card-note text-ink-soft">{where(a.key)}</span>
                </span>
              </div>
              <ul className="mt-sm m-0 flex list-none flex-col gap-sm p-0">
                {three.map((line, i) => {
                  const lineId = `${ids}-${a.relationship}-${a.key}-${i}`;
                  return (
                    <li key={line}>
                      <p id={lineId} className="m-0 text-subhead">
                        {line}
                      </p>
                      <div role="radiogroup" aria-labelledby={lineId} className="mt-xs grid grid-cols-3 gap-xs">
                        {EXAMPLE_MARKS.map((m) => (
                          <label key={m.key} className={radioSegment(row[i] === m.key)}>
                            <input type="radio" name={lineId} value={m.key} checked={row[i] === m.key} onChange={() => mark(id, i, m.key)} className="sr-only" />
                            <span className="whitespace-nowrap">{m.name}</span>
                          </label>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
      <p className="mt-xs m-0 text-caption text-ink-soft">When fewer than two happen, the map holds that one at Acceptance for now.</p>
      {/* Held just above the chat's typing box on a phone while the examples run past the window; it waits in its place until every line is marked. */}
      <StickyAction label="Send how often">
        <ChatActions full next="That is how often" extra={total ? `${marked} of ${total}` : undefined} ready={marked === total} onNext={send} />
      </StickyAction>
    </div>
  );
}
