import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { clearedLine, clearPillarsApi } from '../lib/clearPillarsApi';
import { errorText } from '../lib/errors';
import { forgetKept } from '../lib/kept';
import { useMe, useRefreshAll } from '../lib/queries';
import { sayStatus } from '../lib/sayStatus';
import { dialogOpen } from '../lib/useDialogFocus';
import { Button } from './Button';
import { ConfirmDelete } from './ConfirmDelete';
import { Toggle } from './Toggle';

/**
 * Clear my pillars and Clear this pyramid (2026-12-01, the founder: "there is no way to clear all entries in the pillars section"; plan-final
 * section 5). A quiet outline button at the foot of Pillars, the life map and each pillar page, asking in a sheet first (history that cannot
 * be undone asks in a sheet, never a second tap): the red yes, the outline keep and, for every pillar, one switch, on by default, that clears
 * the strategy session too. The server keeps every ticked task and the xp (apps/api/src/clearPillars.ts) and answers the counts, which the
 * status line says; the keyboard's place goes to the page's heading at the top. Lazy, its own chunk with its calls (lib/clearPillarsApi.ts).
 *
 * `has` says whether there is anything to clear: the button shows only then, while the sheet stays mounted so a clear that empties the page
 * still closes it calmly. `onCleared` hands the line to the page, which shows it in sight under its heading.
 */
export function ClearPillars({ relationship, has, onCleared, className = 'mt-lg' }: { relationship?: RelationshipKey; has: boolean; onCleared?: (line: string) => void; className?: string }) {
  const me = useMe();
  const refresh = useRefreshAll({ insights: true, plan: true });
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(true);
  const rel = relationship ? RELATIONSHIP_BY_KEY[relationship] : null;
  const clear = useMutation({
    mutationFn: () => (relationship ? clearPillarsApi.one(relationship) : clearPillarsApi.all(session)),
    onSuccess: (r) => {
      const line = clearedLine(r, rel?.name);
      setOpen(false);
      const user = me.data?.user.id ?? 'none';
      // The strategy session's chats kept for the tab start again from the server (a session cleared, or a pyramid it was building gone).
      forgetKept(`session:${user}`);
      forgetKept(`session-check:${user}`);
      void refresh();
      onCleared?.(line);
      sayStatus(line);
      landOnHeading();
    },
  });
  const ask = () => {
    clear.reset();
    setSession(true);
    setOpen(true);
  };
  return (
    <>
      {has && (
        <div className={className}>
          <Button variant="outline" onClick={ask}>
            {rel ? 'Clear this pyramid' : 'Clear my pillars'}
          </Button>
        </div>
      )}
      <ConfirmDelete
        open={open}
        title={rel ? `Clear the ${rel.name} pyramid?` : 'Clear your pillars?'}
        body={
          // Every thing that goes is named before the yes (the round-12 review): the answers and the score they gave go too.
          rel
            ? `Every pyramid on ${rel.name} goes, with its tasks you have not ticked yet. Your answers to its three questions and its score go too. Your xp and the tasks you ticked stay, and so does your strategy session.`
            : 'Every pyramid on all seven pillars goes, with the tasks you have not ticked yet. Your vibe check answers and the scores they gave go too. Your xp, badges and the tasks you ticked stay.'
        }
        yes={clear.isPending ? 'Clearing' : rel ? 'Yes, clear this pyramid' : 'Yes, clear my pillars'}
        keep={rel ? 'Keep it' : 'Keep my pillars'}
        pending={clear.isPending}
        failed={clear.isError}
        error={clear.isError ? errorText(clear.error) : undefined}
        onYes={() => clear.mutate()}
        onClose={() => setOpen(false)}
      >
        {!rel && (
          <Toggle
            on={session}
            onChange={setSession}
            disabled={clear.isPending}
            label="Also clear my strategy session"
            hint="Your map, checks, routine, practices and contract go too, so you can run the session fresh."
          />
        )}
      </ConfirmDelete>
    </>
  );
}

/**
 * Once the sheet has let go (a modal one hands focus back as it closes), the page's own heading takes the keyboard's place, made focusable
 * for the moment and never a tab stop, and the page goes back to its top, where the cleared pillars and the line under the heading are.
 */
function landOnHeading() {
  const until = performance.now() + 1500;
  const go = () => {
    if (dialogOpen() && performance.now() < until) {
      requestAnimationFrame(go);
      return;
    }
    const h = document.querySelector<HTMLElement>('main h1');
    if (!h) return;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
  requestAnimationFrame(go);
}
