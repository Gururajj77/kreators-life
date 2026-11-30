import { RETENTION_DAYS, type Node } from '@kreators/shared';
import { DUMP_DONE_PREFIX, DUMP_PAGE_PREFIX, DUMP_TITLE_MAX, DUMP_WORDS, dumpAddedLine, dumpDoneCount, dumpLines, type TaskDump } from '@kreators/shared/brainDump';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ClipboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../lib/api';
import { DUMP_KEY, dumpApi } from '../lib/brainDumpApi';
import { shortDay } from '../lib/date';
import { errorText } from '../lib/errors';
import { afterRemove, focusHeading, focusHeadingAfter } from '../lib/focusHeading';
import { useAuthed, useRefreshAll } from '../lib/queries';
import { sayStatus } from '../lib/sayStatus';
import { FIELD, FIELD_LINE } from '../lib/ui';
import { useTapTwice } from '../lib/useTapTwice';
import { Button } from './Button';
import { CheckRow } from './CheckRow';
import { DumpProjectSelect } from './DumpProjectSelect';
import { ErrorLine } from './ErrorLine';
import { Fold } from './Fold';
import { Icon } from './Icon';
import { Inert } from './Inert';
import { Pager, TEN_A_PAGE, usePage } from './Pager';
import { SkeletonList } from './Skeleton';
import { TapTwiceIcon } from './TapTwiceIcon';

/**
 * The Brain dump on Daily (2026-11-29, the founder: "when a task is added, allow dumping task that can later be pulled up by the weekly
 * planner and assigned to a particular project ... these are just dumps"; routes/brainDump.ts, `@kreators/shared/brainDump`). Under Add a
 * task, where a task is added: one line to type a task in and press Enter (saved at once, the field keeps its focus for the next; a paste of
 * several lines makes one a line), then a closed "Brain dump" fold with how many wait. Each one is a tick row: the box ticks it off (done, no
 * xp, with an Undo line), a tap on it opens Sort in place (a project, grouped by pillar, and a day if you like; it becomes an ordinary task),
 * and the trash removes it on a second tap. The ticked ones wait in a closed Done fold inside, ten a page, each with Bring back. Its own
 * chunk, after the first paint; View can hide the whole of it.
 */

const COPY = {
  field: 'Brain dump',
  placeholder: 'Brain dump: type a task, press Enter',
  add: 'Add to your brain dump',
  title: 'Brain dump',
  lede: 'Tick one when it is done; that pays no xp. Tap one to sort it into a project.',
  loading: 'Loading your brain dump',
  failed: 'Could not load your brain dump. Try again in a moment.',
  done: 'Done',
  // The founder's yes of 2026-11-30: a done one is deleted ninety days after it was ticked off (the cron's tidy-up), said in this one quiet line.
  doneLede: `Kept for ${RETENTION_DAYS.doneDumps} days after you tick one off. Bring one back to sort it.`,
  bringBack: 'Bring back',
  project: 'Project',
  pickProject: 'Pick a project',
  day: 'Do date',
  dayHint: 'Leave it empty and it waits under Not scheduled yet.',
  save: 'Make it a task',
  cancel: 'Cancel',
  noProject: 'A task needs a project. Set up a pillar first, then sort this one.',
} as const;

/** The query key of one page of a list. */
const listKey = (list: 'open' | 'done', pq: string) => [...DUMP_KEY, list, pq] as const;

/**
 * After a write that changes only the dump (an add, a tick, an undo, a remove, a Bring back; 2026-11-29): its own lists, the count on Home,
 * Plan my week and the Brain dump table in All tables, never the rest of Daily, so ten quick Enters never read the day ten times. A sort makes a task, so it
 * keeps `useRefreshAll`.
 */
function useRefreshDump() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: DUMP_KEY }),
      qc.invalidateQueries({ queryKey: ['home'] }),
      qc.invalidateQueries({ queryKey: ['weekPlan'] }),
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'table-page' && q.queryKey[2] === 'brainDump' }),
    ]).then(() => undefined);
}

/** A refusal that means the dump changed in another tab or on another device (sorted, ticked or removed there), not a rule to show. */
const changedElsewhere = (e: unknown): boolean => e instanceof ApiError && (e.status === 404 || (e.status === 409 && e.message !== DUMP_WORDS.full));

/** The line for a dump that changed somewhere else, in the words the other reloads in the app use. */
const changedLine = (d: TaskDump) => `“${d.title}” changed somewhere else. Reloaded.`;

/**
 * Where the keyboard goes once a row left with the button that had focus (a sort, a Bring back, a row changed elsewhere; 2026-11-29): once
 * the lists are read again, the toggle of the first of these folds still drawn, else the Tasks heading. Never moves the page, and never takes focus
 * from a control the person moved to in the meantime; while the control it left from is still drawn it waits, a second and a half at most.
 */
function landAfter(done: Promise<unknown>, folds: readonly string[]) {
  const from = document.activeElement;
  void done
    .catch(() => undefined)
    .then(() => {
      const until = performance.now() + 1500;
      const go = () => {
        const now = document.activeElement;
        if (now && now !== document.body) {
          if (now === from && performance.now() < until) requestAnimationFrame(go);
          return;
        }
        const toggle = folds.map((f) => document.querySelector<HTMLButtonElement>(`#${f} > button[aria-expanded]`)).find(Boolean);
        if (toggle) toggle.focus({ preventScroll: true });
        else focusHeading('tasks-heading', { preventScroll: true });
      };
      requestAnimationFrame(go);
    });
}

/** The field and the fold together, in the place Daily gives them (under Add a task). */
export function BrainDump({ date }: { date: string }) {
  const pg = usePage(DUMP_PAGE_PREFIX, TEN_A_PAGE);
  const q = useAuthed(listKey('open', pg.query), () => dumpApi.list('open', pg.query));
  const open = q.data?.openTotal ?? 0;
  const done = q.data?.doneTotal ?? 0;
  const hasList = open + done > 0 || pg.page !== 1;
  return (
    <div className="mt-xs">
      <DumpField landHere={!q.isPending && !hasList} />
      {/* A first read that failed has no counts, so no fold: say so under the field, never as if the dump were empty (2026-11-29). */}
      {q.isError && !q.data && !hasList && <ErrorLine e={COPY.failed} className="mt-xs" />}
      {hasList && (
        // An address that names a page or a size of this list opens it, so Back and a shared link land on the page they show.
        <Fold id="brain-dump" className="mt-xs" title={COPY.title} hint={String(open)} defaultOpen={pg.page !== 1 || pg.size !== TEN_A_PAGE.fallback}>
          <p className="m-0 text-caption text-ink-soft">{COPY.lede}</p>
          {q.isPending ? (
            <SkeletonList className="mt-xs" count={2} lines={1} label={COPY.loading} />
          ) : q.isError || !q.data ? (
            <ErrorLine e={COPY.failed} className="mt-xs" />
          ) : (
            <>
              <OpenDumps items={q.data.items} date={date} />
              <Pager page={q.data.page} prefix={DUMP_PAGE_PREFIX} label="tasks in your brain dump" only={TEN_A_PAGE} />
            </>
          )}
          {done > 0 && <DoneDumps total={done} />}
        </Fold>
      )}
    </div>
  );
}

/** The one line: type and press Enter, or paste several lines. Saved at once; the field keeps its focus for the next one. */
function DumpField({ landHere }: { /** No list yet: a link to #brain-dump lands on the field. */ landHere: boolean }) {
  const refresh = useRefreshDump();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [said, setSaid] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const add = useMutation({
    // `typed` is the words in the field when they were what was sent; a paste of several lines sends none.
    mutationFn: ({ lines }: { lines: string[]; typed?: string }) => (lines.length === 1 ? dumpApi.add(lines[0]!) : dumpApi.addLines(lines)),
    onSuccess: (r, v) => {
      // Only words sent from the field leave it, and only while it still holds just them (2026-11-29): words typed before a paste of several
      // lines, or while a save was on its way, stay where they are, never lost.
      if (v.typed !== undefined) setText((t) => (t === v.typed ? '' : t));
      setProblem(null);
      setSaid(dumpAddedLine(r.added, r.full));
      void refresh();
      input.current?.focus({ preventScroll: true });
    },
    onError: (e) => {
      setSaid('');
      setProblem(errorText(e));
    },
  });
  const send = (raw: string, typed: boolean) => {
    const read = dumpLines(raw);
    if ('problem' in read) {
      setSaid('');
      setProblem(read.problem);
      return;
    }
    add.mutate({ lines: read.lines, typed: typed ? raw : undefined });
  };
  // A paste of several lines (a list from notes or a chat) makes one dump a line; one line pastes into the field as ever.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!/[\r\n]/.test(pasted.trim())) return;
    e.preventDefault();
    send(pasted, false);
  };
  return (
    <>
      <form
        id={landHere ? 'brain-dump' : undefined}
        className="flex items-center gap-xs"
        onSubmit={(e) => {
          e.preventDefault();
          if (!add.isPending) send(text, true);
        }}
      >
        <input
          ref={input}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (problem) setProblem(null);
          }}
          onPaste={onPaste}
          maxLength={DUMP_TITLE_MAX}
          placeholder={COPY.placeholder}
          aria-label={COPY.field}
          aria-invalid={problem ? true : undefined}
          enterKeyHint="send"
          autoComplete="off"
          className={`${FIELD_LINE} min-w-0 flex-1`}
        />
        <button type="submit" className="mf-round toy shrink-0 disabled:opacity-50" data-tip={COPY.add} aria-label={COPY.add} disabled={add.isPending || !text.trim()}>
          <Icon icon={Plus} size={20} />
        </button>
      </form>
      <ErrorLine e={problem} className="mt-xs" />
      {/* Always in the tree, hidden from sight while empty, so a reader hears the words when they land. */}
      <p role="status" className={said ? 'mt-xs m-0 text-subhead text-ink-soft' : 'sr-only'}>
        {said}
      </p>
    </>
  );
}

/** The open dumps: each a tick row (no xp), a tap opens Sort in place, the trash removes it on a second tap. */
function OpenDumps({ items, date }: { items: TaskDump[]; date: string }) {
  const refresh = useRefreshDump();
  const ask = useTapTwice<string>();
  const [sorting, setSorting] = useState<string | null>(null);
  const [lastDone, setLastDone] = useState<TaskDump | null>(null);
  // A dump sorted, ticked or removed in another tab answers 409 or 404 here (2026-11-29): the line says so, the lists are read again, so
  // its row and any open Sort go, and the keyboard lands on the fold.
  const [note, setNote] = useState('');
  const stale = (d: TaskDump) => {
    setSorting((s) => (s === d.id ? null : s));
    setNote(changedLine(d));
    // Said once (the line may go with the fold, when nothing is left in it).
    sayStatus(changedLine(d));
    landAfter(refresh(), ['brain-dump']);
  };
  const tick = useMutation({
    mutationFn: (d: TaskDump) => dumpApi.setDone(d.id, true),
    onSuccess: (_r, d) => {
      setLastDone(d);
      void refresh();
    },
    onError: (e, d) => {
      if (changedElsewhere(e)) stale(d);
    },
  });
  const undo = useMutation({
    mutationFn: (d: TaskDump) => dumpApi.setDone(d.id, false),
    onSuccess: (_r, d) => {
      setLastDone(null);
      sayStatus(`“${d.title}” is back in your brain dump.`);
      focusHeadingAfter('tasks-heading');
      void refresh();
    },
    onError: (e, d) => {
      if (!changedElsewhere(e)) return;
      setLastDone(null);
      stale(d);
    },
  });
  const remove = useMutation({ mutationFn: (d: TaskDump) => dumpApi.remove(d.id) });
  // As Daily's own Undo for a tick: the row left, so focus moves to Undo, and the line goes after about ten seconds or the next tick.
  const undoBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!lastDone) return;
    undoBtn.current?.focus({ preventScroll: true });
    const t = window.setTimeout(() => {
      if (document.activeElement === undoBtn.current) focusHeadingAfter('tasks-heading');
      setLastDone(null);
    }, 10_000);
    return () => window.clearTimeout(t);
  }, [lastDone]);
  return (
    <>
      {/* The Undo line below stays when the last one is ticked, so the list may be empty here. */}
      {items.length > 0 && <ul className="mt-xs flex list-none flex-col gap-xs p-0 m-0">
        {items.map((d) => {
          const panelId = `dump-sort-${d.id}`;
          const open = sorting === d.id;
          // The trash, at the row's right from `sm`; under it, in Sort's panel at its bottom right, as a task's Delete task sits in its plan
          // (2026-11-29, the probe pass: beside the pencil it left the title half the row on a phone, so short titles broke in two).
          const trash = (display: string) => (
            <TapTwiceIcon
              armed={ask.isArmed(d.id)}
              ask="Tap again to remove"
              onClick={() => {
                remove.reset();
                ask.tap(d.id, () => {
                  setNote('');
                  // Where the keyboard goes once the row is gone: read now, while the trash still holds focus.
                  const after = afterRemove(`Removed “${d.title}” from your brain dump.`);
                  remove.mutate(d, {
                    onSuccess: () => {
                      after();
                      void refresh();
                    },
                    onError: (e) => {
                      if (changedElsewhere(e)) stale(d);
                    },
                  });
                });
              }}
              disabled={remove.isPending}
              label={`Remove “${d.title}” from your brain dump`}
              className={`${display} min-h-[44px] min-w-[44px] shrink-0 items-center justify-center self-center text-ink-soft hover:text-ink`}
            >
              <Icon icon={Trash2} size={18} />
            </TapTwiceIcon>
          );
          return (
            <li key={d.id}>
              <CheckRow
                checked={false}
                onToggle={() => {
                  setLastDone(null);
                  setNote('');
                  tick.mutate(d);
                }}
                title={<Inert text={d.title} />}
                subtitle={`Dumped ${shortDay(d.createdAt)}`}
                busy={tick.isPending && tick.variables?.id === d.id}
                hint={tick.isError && tick.variables?.id === d.id && !changedElsewhere(tick.error) ? errorText(tick.error) : null}
                open={{
                  onOpen: () => {
                    setNote('');
                    setSorting(open ? null : d.id);
                  },
                  label: open ? 'Close sorting for' : 'Sort',
                  expanded: open,
                  controls: panelId,
                }}
                // `hidden sm:flex`, never `flex hidden`: Tailwind 4 puts `flex` after `hidden` (CLAUDE.md, Commands).
                aside={trash('hidden sm:flex')}
              />
              {open && <SortForm id={panelId} dump={d} today={date} onDone={() => setSorting(null)} onStale={() => stale(d)} remove={trash('flex sm:hidden')} />}
            </li>
          );
        })}
      </ul>}
      {remove.isError && !changedElsewhere(remove.error) && <ErrorLine e={remove.error} className="mt-xs" />}
      {note && <p className="mt-xs m-0 text-subhead text-ink-soft">{note}</p>}
      {/* The one just ticked, offered back, as Daily's own Undo line does for a task. Always in the tree, so a reader hears it. */}
      <div role="status" className={lastDone ? 'mt-xs flex flex-wrap items-center gap-xs text-subhead text-ink-soft' : 'sr-only'}>
        {lastDone && (
          <>
            <span className="min-w-0">Ticked off “{lastDone.title}”.</span>
            <button ref={undoBtn} type="button" disabled={undo.isPending} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center font-semibold text-ink underline underline-offset-4" onClick={() => undo.mutate(lastDone)}>
              Undo
            </button>
          </>
        )}
      </div>
      {undo.isError && !changedElsewhere(undo.error) && <ErrorLine e={undo.error} className="mt-xs" />}
    </>
  );
}

/** The person's open projects, for Sort: the same nodes read a content day's Add to my tasks makes, only the open ones. */
export function useOpenProjects(enabled = true) {
  const q = useAuthed(['nodes', 'projects', 'all'], () => api.projects(null), enabled);
  const projects = (q.data?.nodes ?? []).filter((p: Node) => p.kind === 'project' && p.status === 'active');
  return { projects, isPending: q.isPending, isError: q.isError };
}

/** Sort, in place under the row: a project (grouped by pillar) and a day if you like. Saving makes it an ordinary task. */
function SortForm({ id, dump, today, onDone, onStale, remove }: { id: string; dump: TaskDump; today: string; onDone: () => void; /** It was sorted, ticked or removed somewhere else. */ onStale: () => void; /** The row's trash, drawn here under `sm` (it hides itself from `sm`). */ remove: ReactNode }) {
  const refresh = useRefreshAll({ insights: true });
  const { projects, isPending, isError } = useOpenProjects();
  const ready = !isPending && !isError && projects.length > 0;
  const [projectId, setProjectId] = useState('');
  const [day, setDay] = useState('');
  const dayId = useId();
  const sort = useMutation({
    mutationFn: () => dumpApi.sort(dump.id, projectId, day || null),
    onSuccess: (r) => {
      sayStatus(day ? `“${r.node.title}” is a task now, from ${shortDay(day)}.` : `“${r.node.title}” is a task now. It waits under Not scheduled yet.`);
      onDone();
      // The form and then the row go with the focused Make it a task: the keyboard lands on the fold, or the Tasks heading (2026-11-29).
      landAfter(refresh(), ['brain-dump']);
    },
    onError: (e) => {
      if (changedElsewhere(e)) onStale();
    },
  });
  return (
    <div id={id} role="group" aria-label={`Sort “${dump.title}”`} className="mt-xs rounded-tile bg-card p-sm shadow-toy-soft">
      {isPending ? (
        <SkeletonList count={1} lines={2} label="Loading your projects" />
      ) : isError ? (
        <ErrorLine e="Could not load your projects. Try again in a moment." />
      ) : projects.length === 0 ? (
        <div className="flex flex-wrap-reverse items-center justify-between gap-sm">
          <p className="m-0 min-w-0 flex-1 basis-[60%] text-subhead text-ink-soft">{COPY.noProject}</p>
          <Link to="/tower" className="toy inline-flex min-h-[40px] md:min-h-[48px] tap-pad items-center rounded-pill border border-ink/30 bg-card-strong px-md font-semibold text-ink">
            Set up a pillar
          </Link>
        </div>
      ) : null}
      {/* With no form to sit in, the trash takes a line of its own at the panel's bottom right (a phone only; from `sm` it is on the row). */}
      {!ready && <div className="mt-sm flex justify-end sm:hidden">{remove}</div>}
      {ready && (
        <form
          className="flex flex-col gap-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (projectId && !sort.isPending) sort.mutate();
          }}
        >
          <label className="block">
            <span className="block text-subhead font-semibold">{COPY.project}</span>
            <DumpProjectSelect projects={projects} value={projectId} onChange={setProjectId} label={`${COPY.project} for “${dump.title}”`} none={COPY.pickProject} />
            <span className="mt-xs block text-caption text-ink-soft">It takes the project’s pillar.</span>
          </label>
          <label className="block" htmlFor={dayId}>
            <span className="block text-subhead font-semibold">{COPY.day}</span>
            <input id={dayId} type="date" value={day} onChange={(e) => setDay(/^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : '')} min={today} className={FIELD} />
            <span className="mt-xs block text-caption text-ink-soft">{COPY.dayHint}</span>
          </label>
          <ErrorLine e={sort.isError ? errorText(sort.error) : null} />
          <div className="flex flex-wrap gap-xs">
            <Button type="submit" size="sm" disabled={!projectId || sort.isPending} className="flex-1">
              {sort.isPending ? 'Saving' : COPY.save}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onDone}>
              {COPY.cancel}
            </Button>
            {remove}
          </div>
        </form>
      )}
    </div>
  );
}

/** The ones ticked off, newest first, ten a page, each with Bring back (only while the brain dump has room). */
function DoneDumps({ total }: { total: number }) {
  const pg = usePage(DUMP_DONE_PREFIX, TEN_A_PAGE);
  return (
    <Fold id="brain-dump-done" className="mt-xs" title={COPY.done} hint={dumpDoneCount(total)} defaultOpen={pg.page !== 1 || pg.size !== TEN_A_PAGE.fallback}>
      <DoneList pg={pg} />
    </Fold>
  );
}

function DoneList({ pg }: { pg: ReturnType<typeof usePage> }) {
  const refresh = useRefreshDump();
  const q = useAuthed(listKey('done', pg.query), () => dumpApi.list('done', pg.query));
  const [note, setNote] = useState('');
  const back = useMutation({
    mutationFn: (d: TaskDump) => dumpApi.setDone(d.id, false),
    onMutate: () => setNote(''),
    onSuccess: (_r, d) => {
      sayStatus(`“${d.title}” is back in your brain dump.`);
      // Its row goes with the focused Bring back: the keyboard lands on the Done fold, or the Brain dump fold, or the Tasks heading (2026-11-29).
      landAfter(refresh(), ['brain-dump-done', 'brain-dump']);
    },
    onError: (e, d) => {
      if (!changedElsewhere(e)) return;
      setNote(changedLine(d));
      sayStatus(changedLine(d));
      landAfter(refresh(), ['brain-dump-done', 'brain-dump']);
    },
  });
  if (q.isPending) return <SkeletonList className="mt-xs" count={2} lines={1} label="Loading the done ones" />;
  if (q.isError || !q.data) return <ErrorLine e={COPY.failed} className="mt-xs" />;
  return (
    <>
      <p className="m-0 text-caption text-ink-soft">{COPY.doneLede}</p>
      <ul className="mt-xs flex list-none flex-col gap-xs p-0 m-0">
        {q.data.items.map((d) => (
          // Text left, Bring back right (2026-11-29, the probe pass): the words keep 60%, so a short title shares the line with it, and on a
          // narrow phone the button wraps above them at the right, never alone at the left.
          <li key={d.id} className="flex flex-wrap-reverse items-center justify-between gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
            <p className="m-0 min-w-0 flex-1 basis-[60%]">
              <span className="block text-body text-ink-mute line-through">
                <Inert text={d.title} />
              </span>
              <span className="block text-card-note text-ink-soft">{d.doneAt ? `Done ${shortDay(d.doneAt)}` : ''}</span>
            </p>
            <Button variant="outline" size="sm" disabled={back.isPending} onClick={() => back.mutate(d)} aria-label={`Bring back “${d.title}”`} className="ml-auto">
              {COPY.bringBack}
            </Button>
          </li>
        ))}
      </ul>
      {back.isError && !changedElsewhere(back.error) && <ErrorLine e={back.error} className="mt-xs" />}
      {note && <p className="mt-xs m-0 text-subhead text-ink-soft">{note}</p>}
      <Pager page={q.data.page} prefix={DUMP_DONE_PREFIX} label="done ones" only={TEN_A_PAGE} />
    </>
  );
}
