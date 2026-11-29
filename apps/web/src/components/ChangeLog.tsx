import { formatCount } from '@kreators/shared';
import { CHANGE_KIND_NAMES, CHANGE_PRIORITIES, CHANGE_PRIORITY_META, CHANGE_STATUS_META, CHANGE_STATUSES, type ChangeEntry, type ChangeLogResponse, type ChangePriority } from '@kreators/shared/changeLog';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StatTile } from './Charts';
import { CloseButton } from './CloseButton';
import { DataTable, type Column } from './DataTable';
import { ErrorLine } from './ErrorLine';
import { FilterSelect } from './FilterSelect';
import { Pager, TEN_A_PAGE, usePage } from './Pager';
import { Section } from './Section';
import { SkeletonList } from './Skeleton';
import { StatusTag } from './StatusTag';
import { StickyClose, useTallOpen } from './StickyClose';
import { request } from '../lib/api';
import { evenGrid, evenTile } from '../lib/bento';
import { longDate } from '../lib/date';
import { FIELD_FILTER } from '../lib/ui';
import { useDebounced } from '../lib/useDebounced';
import { useParamState } from '../lib/useParamState';

/**
 * Dev Tools' change log (2026-11-29, the founder: "maintain an implementation log in dev tools"): the counts in his five groups first, then the
 * log a page at a time with a search and four filters, each row opening its whole entry in a panel under the table (never a sheet). A super
 * admin's only: the server answers anyone else 403, and the entries never sit in this chunk, since they describe fixed security weaknesses.
 * The filters, the search and the page live in the address (prefix `cl`), so Back and a reload keep them.
 */

// Five across only from 1280: in Dev Tools' column a laptop of 1024 leaves a tile about 113px for its eyebrow, so it takes two over three
// (round 3, 2026-11-29: a label that wraps drops its figure a line below the others).
const STATUS_COLS = { base: 2, lg: 3, xl: 5 } as const;
const PRIORITY_TONE = (p: ChangePriority) => CHANGE_PRIORITY_META[p].tone;
/**
 * The five columns need about 760px: Date, Priority, Status and Area keep their words on one line, and Change keeps at least 250px. A
 * narrower table (a phone, a tablet beside the sidebar, a laptop of 1024) draws the Change column alone, the area over each entry's words and
 * its priority and state under them, so a title and its line read as a rectangle and nothing scrolls sideways (round 3, 2026-11-29).
 */
const FULL_TABLE = 760;
const changeColumn = (tags: boolean): Column<ChangeEntry> => ({
  key: 'change',
  label: 'Change',
  get: (e) => e.page,
  // Alone, the cell reads as the open entry does: the area as its eyebrow, the words, then the priority and the state as two tags at its foot
  // (two, so they never leave one alone on a line).
  render: (e) => (
    <>
      {tags && <span className="mb-xs block text-eyebrow uppercase text-ink-soft">{e.area}</span>}
      <span className="block font-semibold">{e.page}</span>
      <span className="block text-caption text-ink-soft">{e.issue}</span>
      {tags && (
        <span className="mt-xs flex flex-wrap items-center gap-xs">
          <StatusTag tone={PRIORITY_TONE(e.priority)}>{e.priority}</StatusTag>
          <StatusTag tone={CHANGE_STATUS_META[e.status].tone}>{CHANGE_STATUS_META[e.status].name}</StatusTag>
        </span>
      )}
    </>
  ),
  wrap: true,
  sortable: false,
});
const COLUMNS_FULL: Column<ChangeEntry>[] = [
  { key: 'date', label: 'Date', get: (e) => e.date, render: (e) => longDate(e.date), sortable: false, wide: true },
  { key: 'priority', label: 'Priority', get: (e) => e.priority, render: (e) => <StatusTag tone={PRIORITY_TONE(e.priority)}>{e.priority}</StatusTag>, sortable: false },
  { key: 'status', label: 'Status', get: (e) => CHANGE_STATUS_META[e.status].name, render: (e) => <StatusTag tone={CHANGE_STATUS_META[e.status].tone}>{CHANGE_STATUS_META[e.status].name}</StatusTag>, sortable: false },
  changeColumn(false),
  { key: 'area', label: 'Area', get: (e) => e.area, sortable: false, wide: true },
];
const COLUMNS_NARROW: Column<ChangeEntry>[] = [changeColumn(true)];
const FIELDS: { key: keyof ChangeEntry; label: string }[] = [
  { key: 'issue', label: 'What was wrong' },
  { key: 'change', label: 'What changed' },
  { key: 'reason', label: 'Why' },
  { key: 'impact', label: 'Expected impact' },
  { key: 'validation', label: 'How it was checked' },
  { key: 'rollback', label: 'How to undo it' },
];

export function ChangeLog() {
  const pg = usePage('cl', TEN_A_PAGE);
  const [status, setStatus] = useParamState('clstatus', '');
  const [priority, setPriority] = useParamState('clpri', '');
  const [area, setArea] = useParamState('clarea', '');
  const [day, setDay] = useParamState('clday', '');
  const [q, setQ] = useParamState('clq', '');
  const [typed, setTyped] = useState(q);
  const words = useDebounced(typed.trim(), 300);
  useEffect(() => {
    // Only words that really changed go back to page 1: the first run on opening keeps the page the address names.
    if (words === q) return;
    setQ(words);
    pg.reset();
  }, [words]);
  // Any filter change starts from the first page (the two writes go out as one navigation).
  const pick = (set: (v: string) => void) => (v: string) => {
    set(v);
    pg.reset();
  };

  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  if (area) params.set('area', area);
  if (day) params.set('day', day);
  if (q) params.set('q', q);
  if (pg.query) for (const [k, v] of new URLSearchParams(pg.query)) params.set(k, v);
  const path = `/internal/changelog?${params.toString()}`;
  const d = useQuery({ queryKey: ['changelog', path], queryFn: () => request<ChangeLogResponse>(path), placeholderData: keepPreviousData });
  const data = d.data;

  // The entry whose words are open under the table, and the row it was opened from, for the keyboard's way back.
  const [open, setOpen] = useState<ChangeEntry | null>(null);
  const tableBox = useRef<HTMLDivElement>(null);
  const fromRow = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const rail = useTallOpen(panel, open !== null);
  // Whether the table's box holds all five columns, read before the first paint and again as the box changes size (the sidebar folding,
  // a phone turning). The box is a plain block, so what the table draws never changes its width.
  const [roomy, setRoomy] = useState(false);
  const loaded = data !== undefined;
  useLayoutEffect(() => {
    const el = tableBox.current;
    if (!el) return;
    const read = () => setRoomy(el.clientWidth >= FULL_TABLE);
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loaded]);
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open?.id]);
  // A page or a filter that no longer holds the open entry closes it.
  useEffect(() => {
    if (open && data && !data.entries.some((e) => e.id === open.id)) setOpen(null);
  }, [data]);
  const backToRow = (): HTMLElement | null => {
    const box = tableBox.current;
    if (!box) return null;
    if (fromRow.current?.isConnected && box.contains(fromRow.current)) return fromRow.current;
    return box.querySelector<HTMLElement>('tbody tr.bg-paper');
  };
  const close = () => {
    const row = backToRow();
    setOpen(null);
    row?.focus();
  };

  const statusItems = [{ key: '', label: 'Every status' }, ...CHANGE_STATUSES.map((s) => ({ key: s, label: CHANGE_STATUS_META[s].name }))];
  const priorityItems = [{ key: '', label: 'Every priority' }, ...CHANGE_PRIORITIES.map((p) => ({ key: p, label: `${p}, ${CHANGE_PRIORITY_META[p].line.toLowerCase()}` }))];
  const areaItems = [{ key: '', label: 'Every area' }, ...(data?.areas ?? []).map((a) => ({ key: a.name, label: `${a.name} (${formatCount(a.n)})` }))];
  const dayItems = [{ key: '', label: 'Every day' }, ...(data?.days ?? []).map((x) => ({ key: x.day, label: `${longDate(x.day)} (${formatCount(x.n)})` }))];

  return (
    <Section id="obs-changelog" title="Change log" lede="Every change, why it was made, how it was checked and how to undo it.">
      {d.isPending && <SkeletonList count={3} label="Loading the change log" />}
      {d.isError && !data && <ErrorLine e={d.error instanceof Error ? d.error.message : 'Could not load the change log. Refresh the page to try again.'} />}
      {data && (
        <>
          <div className={`grid gap-xs ${evenGrid(CHANGE_STATUSES.length, STATUS_COLS)}`} role="group" aria-label="Changes by status">
            {CHANGE_STATUSES.map((s, i) => (
              <StatTile
                key={s}
                label={CHANGE_STATUS_META[s].name}
                value={formatCount(data.counts[s])}
                hint={CHANGE_STATUS_META[s].line}
                className={evenTile(i, CHANGE_STATUSES.length, STATUS_COLS)}
                pressed={status === s}
                onClick={() => pick(setStatus)(status === s ? '' : s)}
              />
            ))}
          </div>

          <label className="mt-md block">
            <span className="sr-only">Search the change log</span>
            <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search the change log" autoComplete="off" className={FIELD_FILTER} />
          </label>
          {/* One per line until a laptop, then two by two: Dev Tools' column is at most 768px, so four in a row cut their own words ("Every
              stat…"). Every label keeps the phone's 76px, so the dropdowns line up down each column (round 3, 2026-11-29). */}
          <div role="group" aria-label="Filters" className="mt-sm grid gap-xs lg:grid-cols-2 lg:gap-md [&_label]:w-[76px]">
            <FilterSelect label="Status" value={status} items={statusItems} onChange={pick(setStatus)} />
            <FilterSelect label="Priority" value={priority} items={priorityItems} onChange={pick(setPriority)} />
            <FilterSelect label="Area" value={area} items={areaItems} onChange={pick(setArea)} />
            <FilterSelect label="Day" value={day} items={dayItems} onChange={pick(setDay)} />
          </div>
          <p className="mt-sm m-0 text-subhead text-ink-soft" role="status">
            {data.matched === data.total ? `${formatCount(data.total)} changes. Tap one to read it whole.` : `${formatCount(data.matched)} of ${formatCount(data.total)} changes match.`}
          </p>

          <div ref={tableBox}>
            <DataTable<ChangeEntry>
              rows={data.entries}
              rowKey={(e) => e.id}
              rowName={(e) => e.page}
              label="Changes"
              search={false}
              pageSize={100}
              busy={d.isFetching}
              activeKey={open?.id ?? null}
              onRowClick={(e) => {
                fromRow.current = document.activeElement instanceof HTMLElement ? document.activeElement.closest('tr') : null;
                setOpen(e);
              }}
              empty="No change matches. Clear the search or a filter."
              columns={roomy ? COLUMNS_FULL : COLUMNS_NARROW}
            />
          </div>
          <Pager page={data.page} prefix="cl" only={TEN_A_PAGE} label="changes" />

          {open && (
            <div ref={panel} data-sticky-close-root="" className="mt-md rounded-card bg-card p-md shadow-toy-soft">
              <div className="flex items-start justify-between gap-sm">
                <div className="min-w-0">
                  <p className="m-0 text-eyebrow uppercase text-ink-soft">{open.area}</p>
                  <h3 ref={heading} tabIndex={-1} className="mt-xs m-0 text-title3 outline-none">
                    {open.page}
                  </h3>
                </div>
                <CloseButton onClick={close} label="Close this change" className="sticky-close-mark" />
              </div>
              {rail && <StickyClose onClose={() => setOpen(null)} label="Close this change" title={open.page} opener={backToRow} />}
              <p className="fill-row-all mt-sm m-0 flex flex-wrap items-center gap-xs">
                <StatusTag tone={PRIORITY_TONE(open.priority)}>{`${open.priority}, ${CHANGE_PRIORITY_META[open.priority].line.toLowerCase()}`}</StatusTag>
                <StatusTag tone={CHANGE_STATUS_META[open.status].tone}>{CHANGE_STATUS_META[open.status].name}</StatusTag>
                <StatusTag tone={open.outcome === 'passed' ? 'good' : open.outcome === 'failed' ? 'bad' : 'neutral'}>{open.outcome === 'not run' ? 'Checks not run' : `Checks ${open.outcome}`}</StatusTag>
                {open.kind && <StatusTag tone="calm">{CHANGE_KIND_NAMES[open.kind]}</StatusTag>}
                <StatusTag tone="neutral">{longDate(open.date)}</StatusTag>
              </p>
              <dl className="m-0">
                {FIELDS.map((f) => (
                  <div key={f.key} className="mt-md">
                    <dt className="text-subhead font-semibold">{f.label}</dt>
                    <dd className="mt-xs m-0 text-prose text-ink-soft">{String(open[f.key])}</dd>
                  </div>
                ))}
                {open.files.length > 0 && (
                  <div className="mt-md">
                    <dt className="text-subhead font-semibold">Files</dt>
                    <dd className="mt-xs m-0">
                      <ul className="m-0 flex list-none flex-col gap-xs p-0">
                        {open.files.map((f) => (
                          <li key={f} className="text-caption text-ink-soft [overflow-wrap:anywhere]">
                            {f}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
              </dl>
              <p className="mt-md m-0 text-caption text-ink-mute">Entry {open.id}</p>
            </div>
          )}
        </>
      )}
    </Section>
  );
}

