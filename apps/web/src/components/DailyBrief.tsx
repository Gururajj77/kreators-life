import { GETTING_STARTED_DAYS, type BriefLine } from '@kreators/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { api } from '../lib/api';
import { setBriefFolded, useBriefFolded } from '../lib/briefFold';
import { HomeStartHereSlot } from './AreaPanelSlot';
import { lazyNamed } from '../lib/lazy';
import { Suspense } from 'react';
import type { HomeBand } from './band/HomeBandLine';

// Home's band line (2026-12-01, round 12, workflow C): its own small chunk with the band's words, fetched only for a band user.
const HomeBandLine = lazyNamed(() => import('./band/HomeBandLine'), 'HomeBandLine');
/** The brief's band facts, read from the answer wherever the server puts them (on the brief, or beside it). */
const bandOf = (d: unknown): HomeBand | null => {
  const o = d as { brief?: { band?: HomeBand | null }; band?: HomeBand | null } | null;
  return o?.brief?.band ?? o?.band ?? null;
};
import { Icon } from './Icon';
import { Skeleton } from './Skeleton';
import { useAuthed, useMe } from '../lib/queries';
import { StickyClose, useTallOpen } from './StickyClose';
import { ToggleChevron } from './ToggleMark';

const TONE: Record<BriefLine['tone'], string> = { good: 'var(--color-r4)', watch: 'var(--color-r1)', neutral: 'var(--color-line)' };

function Lines({ title, lines, label }: { title: string; lines: BriefLine[]; label: string }) {
  if (lines.length === 0) return null;
  return (
    <div className="mt-sm">
      <p className="m-0 text-eyebrow uppercase text-ink-soft">{title}</p>
      <ul className="mt-xs flex list-none flex-col gap-xs p-0 m-0" aria-label={label}>
        {lines.map((l) => {
          const inner = (
            <>
              {/* The dot sits on the middle of the first line (a box one line tall), not 8px down, where it hung below the words. */}
              <span className="flex h-[1lh] shrink-0 items-center text-subhead" aria-hidden="true">
                <span className="size-[10px] rounded-pill" style={{ background: TONE[l.tone] }} />
              </span>
              <span className="min-w-0 flex-1 text-subhead">{l.text}</span>
            </>
          );
          return (
            <li key={l.key}>
              {l.to ? (
                // 44px at least: one line of the tighter subhead (19px) and its padding came to 43, a pixel under a tap target.
                <Link to={l.to} className="toy toy-soft flex min-h-[44px] items-start gap-sm rounded-tile bg-paper p-sm">
                  {inner}
                </Link>
              ) : (
                <span className="flex items-start gap-sm rounded-tile bg-paper p-sm">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Whether the brief is folded, per person, kept in memory for the visit and on the device when it allows (lib/briefFold.ts, shared with Home,
// whose Daily card follows it): open unless this person folded it. Storage that refuses (a private window) leaves it open on a new visit.

/**
 * The daily brief, then the first-week checklist while it is open. Both are worked out on the server from the
 * person's own numbers (briefFor and gettingStarted in shared), so there is nothing to tick here: doing the thing
 * ticks it. Each is a toggle; open and taller than the room the window has (a long brief on a phone on its side), its
 * close stays in view beside it (`StickyClose`, 2026-11-14, the founder: "the close buttons that need one to scroll
 * back top need the close button to be sticky outside the toggle tab"): standing out it takes the chevron's place,
 * running in a slim bar with its name and the close sticks under the top bar (2026-11-17), and Escape anywhere in the card folds it.
 */
export function DailyBrief({ date, hour }: { date: string; hour: number }) {
  const q = useAuthed(['brief', date, hour], () => api.brief(date, hour));
  const fold = useMutation({ mutationFn: (folded: boolean) => api.foldGettingStarted(folded), onSuccess: () => void q.refetch() });
  const userId = useMe().data?.user.id;
  // The brief is a toggle (the founder, 2026-11-13): open by default, its folded state kept on the device for this person.
  const briefFolded = useBriefFolded(userId);
  const toggleBrief = () => setBriefFolded(userId, !briefFolded);
  const d = q.data;
  // The cards are drawn only once the brief and the account are in, so each is measured from then on (the skeleton has no toggle).
  const drawn = !q.isPending && Boolean(userId) && Boolean(d);
  const briefRoot = useRef<HTMLElement>(null);
  const briefToggle = useRef<HTMLButtonElement>(null);
  const briefRail = useTallOpen(briefRoot, !briefFolded, drawn);
  const startRoot = useRef<HTMLElement>(null);
  const startToggle = useRef<HTMLButtonElement>(null);
  const startRail = useTallOpen(startRoot, d ? !d.gettingStarted.folded : false, drawn && Boolean(d?.gettingStarted.show));
  // Getting started's toggle is disabled while its fold saves, which drops the keyboard's place to the page; a toggle that held it (a tap
  // on it, or its sticky close, which hands it focus first) takes it back once the save is done and the button is drawn enabled again.
  const foldStart = (folded: boolean) => {
    const held = document.activeElement === startToggle.current;
    fold.mutate(folded, {
      onSettled: () => {
        if (!held) return;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const now = document.activeElement;
            if (!now || now === document.body) startToggle.current?.focus({ preventScroll: true });
          }),
        );
      },
    });
  };
  // While it loads, a block about the brief's own height keeps its place, so Home does not jump when it lands.
  // A block of its own after Breathe and focus's last line (or the line of the day), so it sits a section's 32px away; Getting
  // started under it stays close, as its pair.
  // It waits for the account too, so a person who folded it never sees it drawn open and then fold (review 2026-11-13). The brief is read
  // even while folded: Getting started under it comes in the same answer.
  if (q.isPending || !userId) return <Skeleton className={`span-all mt-lg rounded-card ${userId && briefFolded ? 'h-[68px]' : 'h-[232px]'}`} />;
  if (!d) return null;
  const g = d.gettingStarted;
  return (
    <>
      {/* A toggle like Getting started under it: the heading is the button, so the brief folds away and opens again. */}
      <section ref={briefRoot} data-sticky-close-root="" className="span-all mt-lg rounded-card bg-card p-sm shadow-toy-soft" aria-labelledby="brief-heading">
        <h2 className="m-0">
          <button ref={briefToggle} type="button" aria-expanded={!briefFolded} aria-controls={briefFolded ? undefined : 'brief-body'} onClick={toggleBrief} className="toy toy-flat flex min-h-[44px] w-full items-center justify-between gap-sm rounded-tile px-sm text-left">
            <span id="brief-heading" className="text-headline">
              Your daily brief
            </span>
            {/* While the sticky close stands out beside it, the chevron keeps its slot unseen (`sticky-close-mark`). */}
            <span className="flex shrink-0 items-center text-ink-soft sticky-close-mark">
              <ToggleChevron open={!briefFolded} size={14} strokeWidth={3} />
            </span>
          </button>
        </h2>
        {briefRail && <StickyClose onClose={toggleBrief} label="Close Your daily brief" opener={() => briefToggle.current} />}
        {!briefFolded && (
          <div id="brief-body" className="px-sm pb-sm">
            <p className="m-0 text-subhead text-ink-soft">Three things that changed, and three next steps, from your own numbers.</p>
            <Lines title="What changed" lines={d.brief.signals} label="What changed" />
            <Lines title="Next steps" lines={d.brief.actions} label="Next steps" />
            {/* Start here (2026-11-29, the life plan's step 4): the area ranked first today and its next step, from the plan's own read (lazy, its
                own chunk), never from the brief's, so the brief's reads are as they were. Only while Life or that area's app is on. */}
            <HomeStartHereSlot />
            {/* A band user's one line (2026-12-01, round 12; plan-final section 4), where Start here sits for everyone else: tonight's or this
                morning's reflection waiting, and the circle in words. Only while the brief carries a band. */}
            {bandOf(d) && (
              <Suspense fallback={null}>
                <HomeBandLine band={bandOf(d)!} />
              </Suspense>
            )}
            {d.brief.coach && <Lines title="Your students" lines={d.brief.coach} label="Your students" />}
            {d.brief.team && <Lines title="For the team" lines={d.brief.team} label="For the team" />}
          </div>
        )}
      </section>
      {g.show && (
        <section ref={startRoot} data-sticky-close-root="" className="span-all mt-md rounded-card bg-card p-sm shadow-toy-soft" aria-labelledby="start-heading">
          {/* A small toggle: the heading is the button, so the list can be folded away and opened again. */}
          <button ref={startToggle} type="button" aria-expanded={!g.folded} aria-controls="start-list" onClick={() => foldStart(!g.folded)} disabled={fold.isPending} className="toy toy-flat flex min-h-[44px] w-full items-center justify-between gap-sm rounded-tile px-sm text-left">
            <span id="start-heading" className="text-headline">
              Getting started
            </span>
            <span className="flex shrink-0 items-center gap-xs text-subhead text-ink-soft">
              {g.done} of {g.items.length}
              <ToggleChevron open={!g.folded} size={14} strokeWidth={3} className="sticky-close-mark" />
            </span>
          </button>
          {startRail && (
            <StickyClose
              onClose={() => {
                if (!fold.isPending) foldStart(true);
              }}
              label="Close Getting started"
              opener={() => startToggle.current}
            />
          )}
          {!g.folded && (
            <div id="start-list" className="px-sm pb-sm">
              <p className="m-0 text-subhead text-ink-soft">Your first {GETTING_STARTED_DAYS} days. Each one ticks itself when you do it.</p>
              <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
                {g.items.map((i) => (
                  <li key={i.key}>
                    <Link to={i.to} className={`toy toy-soft flex items-center gap-sm rounded-tile p-sm ${i.done ? 'bg-paper text-ink-soft' : 'bg-paper'}`}>
                      <span className={`flex size-[24px] shrink-0 items-center justify-center rounded-pill border-2 ${i.done ? 'border-r4 bg-r4 text-on-fill' : 'border-[color:var(--tick-empty)]'}`} aria-hidden="true">
                        {i.done ? <Icon icon={Check} size={14} strokeWidth={3} /> : ''}
                      </span>
                      <span className={`min-w-0 flex-1 text-body ${i.done ? 'line-through' : ''}`}>{i.label}</span>
                      <span className="sr-only">{i.done ? 'done' : 'not yet'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </>
  );
}
