import { JOURNAL_QUESTION_TITLE } from '@kreators/shared/bandPath';
import { useId } from 'react';
import { todayLocal } from '../lib/date';
import { useMe } from '../lib/queries';
import { useQuestions, type QuestionsView } from '../lib/reflectionApi';
import { Button } from './Button';
import { ErrorLine } from './ErrorLine';
import { Fold } from './Fold';
import { SkeletonList } from './Skeleton';

/**
 * A question Write about this opens: the key the entry keeps and the title the sheet starts with (`JOURNAL_QUESTION_TITLE`), or for an own
 * line's question no key, and the question itself as the title (it holds the person's own words, never the founder's table).
 */
export interface QuestionPick {
  key: string | null;
  text: string;
  title: string;
}

/**
 * Your questions on the Journal (2026-12-01, round 12; the founder: "what about insecurities and probable questions list generated for
 * journals"), for someone with a band only: five to seven questions chosen by rules from their band, where they sit inside it, what they carry
 * and the lines they picked as most like them, and two of the app's own for each line they carry in their own words. Each has Write about
 * this, which opens a new entry with the question over it. A closed fold, so the page stays light. The words come from GET
 * /journal/reflection/questions (the founder's table stays in the Worker), held in memory only.
 */
export function YourQuestions({ onWrite }: { onWrite: (q: QuestionPick) => void }) {
  const me = useMe();
  const banded = Boolean(me.data?.user.band?.stage);
  const q = useQuestions(todayLocal(), banded);
  if (!banded) return null;
  const list = q.data?.questions ?? [];
  return (
    <Fold id="your-questions" className="mt-lg" title="Your questions" hint={q.data ? `${list.length} for you` : undefined}>
      {q.isPending && <SkeletonList count={2} lines={2} label="Opening your questions" />}
      {q.isError && <ErrorLine e="Could not open your questions. Try again in a moment." />}
      {q.data && <QuestionList view={q.data} onWrite={onWrite} />}
    </Fold>
  );
}

function QuestionList({ view, onWrite }: { view: QuestionsView; onWrite: (q: QuestionPick) => void }) {
  // Family's safety line sits once, right before the first of Family's questions, on Family's soft colour with its deep edge.
  const firstFamily = view.familySafety ? view.questions.findIndex((x) => x.family) : -1;
  const ids = useId();
  return (
    <>
      <p className="m-0 text-subhead text-ink-soft">Pick one that pulls at you, and write a few lines.</p>
      <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
        {view.questions.map((x, i) => (
          <li key={x.key} className="flex flex-col gap-xs">
            {i === firstFamily && view.familySafety && (
              <p data-pillar="parent_child" className="m-0 rounded-tile border-2 p-sm text-subhead" style={{ background: 'var(--soft-parent_child)', borderColor: 'var(--deep-parent_child)' }}>
                {view.familySafety}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-xs rounded-tile bg-card p-sm">
              <p id={`${ids}-${i}`} className="m-0 min-w-0 flex-[1_1_14rem] text-subhead">
                {x.text}
              </p>
              <Button variant="outline" size="sm" className="ml-auto" aria-describedby={`${ids}-${i}`} onClick={() => onWrite(x.from === 'own' ? { key: null, text: x.text, title: x.text } : { key: x.key, text: x.text, title: JOURNAL_QUESTION_TITLE })}>
                Write about this
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
