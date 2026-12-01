import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { AnimatePresence } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import {
  CLEARED_TICK_LOCK,
  DONE_PAGE_SIZE,
  DONE_PAGE_SIZES,
  LIFE_AREA_ORDER,
  LIFE_AREAS,
  PERIOD_KINDS,
  PERIOD_META,
  RELATIONSHIP_BY_KEY,
  TASK_TAG_FLAGS,
  TASK_TAG_FLAG_WORDS,
  formatCount,
  isRealDay,
  mondayOf,
  openTag,
  parseLifeArea,
  parseTaskTags,
  periodFor,
  periodLabel,
  reviewNameFor,
  taskTagOn,
  taskTagsKey,
  toggleTaskTag,
  type Period,
  type RelationshipKey,
} from '@kreators/shared';
import { DONE_LIST_PREFIX, DONE_NO_PROJECT, DONE_PILLAR_ORDER, DONE_SEARCH_MAX, DONE_SORTS, DONE_SORT_WORDS, DONE_VIEWS, DONE_VIEW_WORDS, doneGroups, onTimeShare, parseDoneKind, parseDoneSort, parseDoneView, type DoneListResponse, type DoneListTask, type DoneSort, type DoneView } from '@kreators/shared/doneList';
import { Screen } from '../components/Screen';
import { BackLink } from '../components/PageHeader';
import { Hero, HeroNumber } from '../components/Hero';
import { PeriodFilter } from '../components/PeriodFilter';
import { HBars, StatTile } from '../components/Charts';
import { Section, SeeAll } from '../components/Section';
import { Segmented } from '../components/fx/Segmented';
import { FilterBar, FilterSelect } from '../components/FilterSelect';
import { Pager, usePage } from '../components/Pager';
import { TaskRow } from '../components/TaskRow';
import { TagFilterHint } from '../components/TagFilterHint';
import { StatusTag } from '../components/StatusTag';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ErrorLine } from '../components/ErrorLine';
import { Busy, Skeleton } from '../components/Skeleton';
import { api, ApiError } from '../lib/api';
import { clockTime, dayLabel, longDate, stamp, todayLocal, weekday } from '../lib/date';
import { useAuthed, useRefreshAll } from '../lib/queries';
import { useModules } from '../lib/modules';
import { useActionQueue } from '../lib/useActionQueue';
import { useDebounced } from '../lib/useDebounced';
import { useParamState, writeParams } from '../lib/useParamState';
import { useTimeBlocks } from '../lib/useTimeBlocks';
import { TagFilterContext, tagChips, tagSentence, type TagFilter } from '../lib/taskTagFilter';
import { sayStatus } from '../lib/sayStatus';
import { focusHeadingAfter } from '../lib/focusHeading';
import { evenGrid, evenTile } from '../lib/bento';
import { fillVar } from '../lib/relFill';
import { BTN_MD, FIELD_FILTER, chip } from '../lib/ui';

/** Done tasks are paged like every done list: 10, 25 or 50, ten by default (prefix `dl`). */
const DONE_PAGES = { sizes: DONE_PAGE_SIZES, fallback: DONE_PAGE_SIZE };
const TILE_COLS = { base: 2, lg: 4 } as const;
/** The keys the page's filters live under in the address; a change to any of them goes back to page 1. */
const LIST_KEYS = ['tags', 'area', 'project', 'q', 'sort'] as const;
/** How long the period's numbers and a filter's count rest before a page turn reads them again (as the life plan rests). */
const PART_REST_MS = 5 * 60_000;

/**
 * A part of the answer kept under its own key (the period's numbers, or how many match a filter): what was read, unless it was never read,
 * a write marked it stale (`useRefreshAll` reaches every `doneList` key), it was forgotten, or it rested past PART_REST_MS. Undefined says
 * ask the server for it (the round-10 review, 2026-11-30: a page turn, a sort or a view read the whole period again).
 */
/** A read of the page: the server's answer, and the 429's words when its numbers were refused and the page was read without them. */
type DoneRead = DoneListResponse & { numbersWait: string | null };

function knownPart<T>(qc: QueryClient, key: readonly unknown[]): T | undefined {
  const st = qc.getQueryState<T>(key);
  if (!st || st.data === undefined || st.isInvalidated || Date.now() - st.dataUpdatedAt > PART_REST_MS) return undefined;
  return st.data;
}

/** "this week", "today", or "in 16 to 22 Nov 2026" and "on 7 Nov 2026" for a period gone. */
function periodPhrase(p: Period | null, today: string): string {
  if (!p) return 'so far';
  if (p.start <= today && today <= p.end) return p.kind === 'day' ? 'today' : `this ${PERIOD_META[p.kind].short.toLowerCase()}`;
  return `${p.kind === 'day' ? 'on' : 'in'} ${periodLabel(p)}`;
}

/** A day's heading: "Today, Mon, 30 Nov", "Fri, 27 Nov", and with its year in another year. */
function dayHeading(day: string, today: string): string {
  if (day.slice(0, 4) !== today.slice(0, 4)) return `${weekday(day)}, ${longDate(day)}`;
  return day === today ? `Today, ${dayLabel(day)}` : dayLabel(day);
}

/**
 * The Done tasks page (2026-11-30, the founder: "put all done tasks in a different page for review or reflection linked in daily itself").
 * A page under Daily, not an app (core like Daily, as Time blocks is): every task the person ticked, by period, the period's numbers first,
 * then the list with Daily's filters and tags, a search, sorts, three views and pages of ten. Reached from Done today's foot and a pillar
 * page's Done tasks. Lazy, so none of it is in the first download.
 */
export function DoneTasks() {
  const today = todayLocal();
  const [params, setParams] = useSearchParams();
  const refresh = useRefreshAll();
  const qc = useQueryClient();
  const queue = useActionQueue(refresh);
  const { modules } = useModules();
  const reviewsOn = modules.some((m) => m.key === 'reviews' && m.on);
  const searchId = useId();

  // The period: kind and a day inside it in the address, this week when none. A period still to come or a day not on the calendar opens that
  // kind's own period, as Reviews does; All time is `kind=all`.
  const kindQ = parseDoneKind(params.get('kind')) ?? 'week';
  const dateQ = params.get('date');
  const period: Period | null = (() => {
    if (kindQ === 'all') return null;
    const asked = periodFor(kindQ, isRealDay(dateQ) ? dateQ : today);
    return asked.start <= today ? asked : periodFor(kindQ, today);
  })();
  const pg = usePage(DONE_LIST_PREFIX, DONE_PAGES);
  const goPeriod = (p: Period | null) =>
    writeParams(setParams, {
      kind: p === null ? 'all' : p.kind === 'week' ? null : p.kind,
      date: p === null || p.start === periodFor(p.kind, today).start ? null : p.start,
      [`${DONE_LIST_PREFIX}page`]: null,
    });

  // The list's cuts, each in the address so Back and a shared link keep them: Daily's own tags and area, a project, a search, the sort and
  // the view. A change to any cut goes back to page 1.
  const [tagsRaw] = useParamState('tags', '');
  const [areaRaw] = useParamState('area', '');
  const [project] = useParamState('project', '');
  const [qUrl] = useParamState('q', '');
  const sort = parseDoneSort(params.get('sort'));
  const view = parseDoneView(params.get('view'));
  const cut = parseTaskTags(tagsRaw);
  const area = areaRaw === 'none' ? 'none' : (parseLifeArea(areaRaw) ?? '');
  const setList = (changes: Partial<Record<(typeof LIST_KEYS)[number] | 'view', string>>) => writeParams(setParams, { ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v || null])), [`${DONE_LIST_PREFIX}page`]: null });
  const setTags = (next: typeof cut) => setList({ tags: taskTagsKey(next) });

  // The search box types at once; the address and the read follow 300 ms after the last key.
  const [typed, setTyped] = useState(qUrl);
  const settled = useDebounced(typed.slice(0, DONE_SEARCH_MAX));
  useEffect(() => {
    if (settled.trim() !== qUrl) setList({ q: settled.trim() });
    // Only the settled words move the address; the setter is the same each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);
  // Back to an address with other words puts them in the box.
  useEffect(() => setTyped((t) => (t.trim() === qUrl ? t : qUrl)), [qUrl]);

  const ask = new URLSearchParams({ kind: period ? period.kind : 'all', ...(period ? { date: period.start } : {}), sort, view });
  if (tagsRaw) ask.set('tags', taskTagsKey(cut));
  if (area) ask.set('area', area);
  if (project) ask.set('project', project);
  if (qUrl) ask.set('q', qUrl);
  const askText = `${ask.toString()}&${pg.query}`;
  // The period's numbers and its projects depend on the period alone, and how many match on the period and the filters: each is kept under
  // its own key and asked for only when it is not known (`knownPart`), so a page turn, a sort or a view reads one page. The answer the
  // screen reads always holds all three.
  const periodAsk = `kind=${period ? period.kind : 'all'}${period ? `&date=${period.start}` : ''}`;
  const numbersKey = ['doneList', 'numbers', periodAsk];
  const countKey = ['doneList', 'count', periodAsk, tagsRaw ? taskTagsKey(cut) : '', area, project, qUrl];
  const q = useAuthed(
    ['doneList', askText],
    async (): Promise<DoneRead> => {
      const known = knownPart<Pick<DoneListResponse, 'summary' | 'projects' | 'noProject'>>(qc, numbersKey);
      const knownTotal = knownPart<number>(qc, countKey);
      const counted = knownTotal === undefined ? '&count=1' : '';
      // The period's numbers have a limit of their own (`doneListNumbers`): when it is spent, the same page is read again without them, so
      // the list still shows, and the hero and How it went say in the 429's words that the numbers wait (2026-12-01, round 12, the to-do
      // list's r10-02). Nothing is kept for them, so the next read asks again. Any other failure, or a second one, shows as before.
      let numbersWait: string | null = null;
      let r: DoneListResponse;
      try {
        r = await api.doneList(`${askText}${known ? '' : '&numbers=1'}${counted}`);
      } catch (e) {
        if (known || !(e instanceof ApiError) || e.status !== 429) throw e;
        numbersWait = e.message;
        r = await api.doneList(`${askText}${counted}`);
      }
      if (r.summary && r.projects) qc.setQueryData(numbersKey, { summary: r.summary, projects: r.projects, noProject: r.noProject ?? null });
      if (r.total !== null) qc.setQueryData(countKey, r.total);
      return { ...r, summary: r.summary ?? known?.summary ?? null, projects: r.projects ?? known?.projects ?? null, noProject: r.noProject ?? known?.noProject ?? null, total: r.total ?? knownTotal ?? null, numbersWait };
    },
    true,
    true,
  );
  const data: DoneRead | undefined = q.data;
  // The words for numbers that wait: the 429's own line, after a lead that says what waits.
  const waitLine = data?.numbersWait ? `The numbers wait for now: ${data.numbersWait.replace(/\.$/, '')}. Your ticks are below.` : null;
  const total = data?.total ?? 0;
  // A block tag that is not the person's (a block since deleted) is dropped by the server; the address follows.
  useEffect(() => {
    if (data && tagsRaw && data.tags !== taskTagsKey(cut) && !q.isPlaceholderData) setList({ tags: data.tags });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.tags]);

  const blocks = useTimeBlocks(mondayOf(today));
  const blockName = (id: string) => blocks.data?.blocks.find((b) => b.id === id)?.name;
  const cutOn = Boolean(tagsRaw || area || project || qUrl);
  const clearAll = () => {
    setTyped('');
    setList({ tags: '', area: '', project: '', q: '' });
    sayStatus('Filters cleared. Showing every task done.');
    focusHeadingAfter('done-list-heading');
  };
  // Tap a tag on a row to filter by it, as on Daily: the pillar, the priority, the flags, the kind of open business, the area, the block.
  const toggleTag = (token: string) => {
    if (token.startsWith('area:')) {
      const next = area === token.slice(5) ? '' : token.slice(5);
      setList({ area: next });
      sayStatus(next ? tagSentence(tagChips(cut, next, blockName)) : 'Filter removed.');
      return;
    }
    const was = taskTagOn(cut, token);
    const next = toggleTaskTag(cut, token);
    setTags(next);
    sayStatus(was ? 'Filter removed.' : tagSentence(tagChips(next, area, blockName)));
  };
  const tagFilter: TagFilter = { on: (token) => (token.startsWith('area:') ? area === token.slice(5) : taskTagOn(cut, token)), toggle: toggleTag, slots: [], pillar: true, time: false };

  const untick = (t: DoneListTask) =>
    queue.run(t.id, async () => {
      await api.uncomplete(t.id);
      sayStatus(`Unticked ${t.title}. It is back on Daily.`);
      focusHeadingAfter('done-list-heading');
    });

  const s = data?.summary;
  const leadKey: RelationshipKey = s && s.done > 0 ? DONE_PILLAR_ORDER.reduce<RelationshipKey>((best, k) => (s.byPillar[k] > s.byPillar[best] ? k : best), 'servant_leader') : 'self';
  const lead = RELATIONSHIP_BY_KEY[leadKey];
  const phrase = periodPhrase(data?.period ?? period, today);
  const maxPillar = s ? Math.max(1, ...DONE_PILLAR_ORDER.map((k) => s.byPillar[k])) : 1;
  const areaKeys = [...LIFE_AREA_ORDER, 'none'] as const;
  const maxArea = s ? Math.max(1, ...areaKeys.map((k) => s.byArea[k])) : 1;
  const share = s ? onTimeShare(s) : null;

  // Every project the list can be cut by: those in the period, the one picked first when the pillar picked hides it.
  const projectItems = [{ key: '', label: 'Every project' }, ...(data?.projects ?? []).filter((p) => !cut.pillar || p.relationship === cut.pillar || p.id === project).map((p) => ({ key: p.id, label: p.title }))];
  // "No project" (2026-12-01): ticks whose pyramid was cleared (Clear my pillars) sit under none, last, as By project lists them.
  if (data?.noProject || project === DONE_NO_PROJECT) projectItems.push({ key: DONE_NO_PROJECT, label: 'No project' });
  if (project && !projectItems.some((p) => p.key === project)) projectItems.push({ key: project, label: 'The project you picked' });
  const kindChip = cut.kind ? { token: `kind:${cut.kind}`, words: openTag(cut.kind) } : null;

  const groups = data ? doneGroups(data.tasks, data.view) : [];
  const groupTitle = (key: string, rows: DoneListTask[], v: DoneView) => (v === 'day' ? dayHeading(key, data?.today ?? today) : v === 'pillar' ? RELATIONSHIP_BY_KEY[key as RelationshipKey].name : (rows[0]?.projectTitle ?? 'No project'));
  // Each sentence kept whole as an inline block, so a narrow card breaks the line after the full stop, never leaving "Learn video editing"
  // short under the line above it (the rectangle rule; round 10's browser pass, 2026-11-30).
  const subtitleOf = (t: DoneListTask, v: DoneView) => {
    const when = t.completedAt ? (v === 'day' ? `Done at ${clockTime(t.completedAt)}` : `Done ${stamp(t.completedAt)}`) : 'Done';
    const first = `${when}${t.late ? ', after its due day' : ''}`;
    const project = v !== 'project' && t.projectTitle ? `Project: ${t.projectTitle}` : null;
    if (!project) return first;
    return (
      <>
        <span className="inline-block">{`${first}.`}</span> <span className="inline-block">{project}</span>
      </>
    );
  };
  const reviewLink = period ? `/reviews?kind=${period.kind}&date=${period.start}#review-heading` : null;

  return (
    <Screen howTo={false}>
      <header className="pt-lg">
        <BackLink to="/today">Daily</BackLink>
        <h1 className="text-large-title">Done tasks</h1>
        <p className="mt-xs m-0 text-subhead text-ink-soft">Every task you ticked, by period. Look back, then plan what comes next.</p>
      </header>

      <div className="mt-md">
        <PeriodFilter period={period} blank="Every task you ever ticked" onChange={goPeriod} today={today} kinds={PERIOD_KINDS} onAll={() => goPeriod(null)} />
      </div>

      {q.isPending && (
        <Busy label="Loading your done tasks" className="mt-md">
          <Skeleton className="h-[150px] w-full rounded-card sm:h-[144px]" />
        </Busy>
      )}
      {/* A read that failed says so; what was on screen stays under it. */}
      {q.isError && <ErrorLine e={q.error} className="mt-md" />}

      {/* The numbers refused (their own limit) and the list read without them: one card where the hero sits says so (round 12). */}
      {data && !s && waitLine && (
        <div className="mt-md rounded-card bg-card p-md shadow-toy-soft" role="status">
          <p className="m-0 text-headline">How it went</p>
          <p className="mt-xs m-0 text-subhead text-ink-soft">{waitLine}</p>
        </div>
      )}

      {s && data && (
        <>
          <Hero color={fillVar(lead)} deep={`var(--deep-${lead.key})`} yellow={lead.key === 'parent_child'} className="mt-md" character={lead.key} characterSize={64} mood={s.done === 0 ? 'sleepy' : s.before !== null && s.done > s.before ? 'excited' : 'happy'}>
            <HeroNumber value={formatCount(s.done)} label={`${s.done === 1 ? 'task' : 'tasks'} done ${phrase}`} />
            {(s.before !== null || s.done > 0) && (
              <p className="mt-xs m-0 text-subhead">
                {s.before !== null && (
                  <span className="inline-block">
                    {`${PERIOD_META[data.period?.kind ?? 'week'].previous.replace(/^the/, 'The')}${s.beforePart ? ', up to the same day' : ''}: ${formatCount(s.before)}.`}
                  </span>
                )}
                {s.before !== null && s.done > 0 && ' '}
                {s.done > 0 && <span className="inline-block">{`Most for ${lead.name}.`}</span>}
              </p>
            )}
          </Hero>

          <Section id="done-numbers-heading" title="How it went" lede="What the ticks paid, and where they went.">
            <ul className={`mt-sm grid list-none gap-sm p-0 m-0 ${evenGrid(4, TILE_COLS)}`}>
              <li className={evenTile(0, 4, TILE_COLS)}>
                <StatTile label="Xp" value={formatCount(s.xp)} hint="From these ticks" className="h-full" />
              </li>
              <li className={evenTile(1, 4, TILE_COLS)}>
                <StatTile label="On time" value={share === null ? '–' : `${formatCount(s.onTime)} of ${formatCount(s.onTime + s.late)}`} hint={share === null ? 'None had a due day' : s.late > 0 ? `${formatCount(s.late)} after the due day` : 'All by the due day'} className="h-full" />
              </li>
              <li className={evenTile(2, 4, TILE_COLS)}>
                <StatTile label="P0 and P1" value={formatCount(s.topDone)} hint="Top priority done" className="h-full" />
              </li>
              <li className={evenTile(3, 4, TILE_COLS)}>
                <StatTile label="Habit ticks" value={formatCount(s.habitTicks)} hint="Ticks of a habit" className="h-full" />
              </li>
            </ul>
            <div className="mt-sm grid gap-sm lg:grid-cols-2">
              <div className="rounded-card bg-card p-md shadow-toy-soft">
                <h3 className="text-title3">By pillar</h3>
                <div className="mt-sm">
                  <HBars
                    label={`Tasks done by pillar: ${DONE_PILLAR_ORDER.map((k) => `${RELATIONSHIP_BY_KEY[k].name} ${s.byPillar[k]}`).join(', ')}`}
                    rows={DONE_PILLAR_ORDER.map((k) => {
                      const r = RELATIONSHIP_BY_KEY[k];
                      return { key: k, label: r.name, value: s.byPillar[k] / maxPillar, text: formatCount(s.byPillar[k]), color: fillVar(r) };
                    })}
                  />
                </div>
              </div>
              <div className="rounded-card bg-card p-md shadow-toy-soft">
                <h3 className="text-title3">By area of life</h3>
                <div className="mt-sm">
                  <HBars
                    label={`Tasks done by area of life: ${areaKeys.map((k) => `${k === 'none' ? 'No area' : LIFE_AREAS[k].name} ${s.byArea[k]}`).join(', ')}`}
                    rows={areaKeys.map((k) => ({
                      key: k,
                      label: k === 'none' ? 'No area' : LIFE_AREAS[k].name,
                      value: s.byArea[k] / maxArea,
                      text: formatCount(s.byArea[k]),
                      color: k === 'none' ? 'var(--color-ink-mute)' : fillVar(RELATIONSHIP_BY_KEY[LIFE_AREAS[k].relationship]),
                    }))}
                  />
                </div>
              </div>
            </div>
          </Section>

          <Section id="done-look-back-heading" title="Look back" lede={reviewsOn && !period ? 'Pick a period to write its review.' : 'What went well, and what to carry on.'}>
            <div className="mt-sm flex flex-wrap-reverse items-center justify-between gap-sm rounded-card bg-card p-md shadow-toy-soft">
              <p className="m-0 min-w-0 flex-[1_1_14rem] text-subhead">
                {s.forReview > 0 ? `${formatCount(s.forReview)} ${s.forReview === 1 ? 'task' : 'tasks'} you brought to the review, marked For review.` : 'Mark a task For review in its plan, and it waits for that period’s review.'}
              </p>
              <div className="flex flex-wrap gap-xs">
                {s.forReview > 0 && (
                  <button type="button" aria-pressed={cut.review} onClick={() => toggleTag('review')} className={chip(cut.review)}>
                    {cut.review ? 'Showing them' : 'Show them'}
                  </button>
                )}
                {reviewsOn && period && reviewLink && (
                  <Link to={reviewLink} className={`toy toy-ink btn-outline inline-flex ${BTN_MD} items-center justify-center gap-xs rounded-pill border border-ink/30 bg-card-strong px-md text-headline text-ink select-none`}>
                    {`Write your ${reviewNameFor(period).toLowerCase()}`}
                    <Icon icon={ArrowUpRight} size={16} />
                  </Link>
                )}
              </div>
            </div>
          </Section>

        </>
      )}

      {data && (s || waitLine) && (
        <>
          <Section
            id="done-list-heading"
            title="Tasks you ticked"
            // Clear filters at the section's top right while rows show (an empty list's card holds its own), never alone on the tags' last line.
            action={
              cutOn && data.tasks.length > 0 ? (
                <Button variant="outline" size="sm" onClick={clearAll}>
                  Clear filters
                </Button>
              ) : undefined
            }
            lede={cutOn ? (s ? `${formatCount(total)} of ${formatCount(s.done)} match.` : `${formatCount(total)} match.`) : `${formatCount(total)} ${total === 1 ? 'task' : 'tasks'} ${phrase}.`}>
            <div className="@container mt-sm">
              <div className="flex flex-col gap-xs @min-[34rem]:flex-row @min-[34rem]:flex-wrap @min-[34rem]:items-center @min-[34rem]:gap-x-md @min-[34rem]:gap-y-sm">
                <Segmented<DoneView>
                  label="View"
                  value={view}
                  onChange={(v) => setList({ view: v === 'day' ? '' : v })}
                  options={DONE_VIEWS.map((v) => ({ value: v, label: DONE_VIEW_WORDS[v] }))}
                  className="@max-[34rem]:grid! @max-[34rem]:w-full @max-[34rem]:grid-flow-col @max-[34rem]:auto-cols-fr @max-[34rem]:[&>button]:px-xs!"
                />
                <div className="min-w-0 @min-[34rem]:ml-auto @min-[34rem]:w-[260px]">
                  <label htmlFor={searchId} className="sr-only">
                    Search done tasks
                  </label>
                  <input id={searchId} type="search" value={typed} maxLength={DONE_SEARCH_MAX} onChange={(e) => setTyped(e.target.value)} placeholder="Search by title" className={FIELD_FILTER} />
                </div>
              </div>
            </div>
            <div className="mt-sm">
              <FilterBar count={6}>
                <FilterSelect<string> label="Pillar" value={cut.pillar ?? ''} items={[{ key: '', label: 'Every pillar' }, ...DONE_PILLAR_ORDER.map((k) => ({ key: k, label: RELATIONSHIP_BY_KEY[k].name }))]} onChange={(k) => setTags({ ...cut, pillar: (k || null) as RelationshipKey | null })} />
                <FilterSelect<string> label="Project" value={project} items={projectItems} onChange={(k) => setList({ project: k })} />
                <FilterSelect<string> label="Priority" value={cut.priority === null ? '' : String(cut.priority)} items={[{ key: '', label: 'Any priority' }, ...[0, 1, 2, 3].map((p) => ({ key: String(p), label: `P${p}` }))]} onChange={(k) => setTags({ ...cut, priority: k === '' ? null : (Number(k) as 0 | 1 | 2 | 3) })} />
                <FilterSelect<string> label="Area" value={area} items={[{ key: '', label: 'Every area' }, ...LIFE_AREA_ORDER.map((k) => ({ key: k, label: LIFE_AREAS[k].name })), { key: 'none', label: 'No area' }]} onChange={(k) => setList({ area: k })} />
                <FilterSelect<string>
                  label="Block"
                  value={cut.block ?? ''}
                  items={[{ key: '', label: 'Every time block' }, ...(blocks.data?.blocks ?? []).map((b) => ({ key: b.id, label: b.name })), ...(cut.block && !blockName(cut.block) ? [{ key: cut.block, label: 'Time block' }] : [])]}
                  onChange={(k) => setTags({ ...cut, block: k || null })}
                />
                <FilterSelect<DoneSort> label="Sort" value={sort} items={DONE_SORTS.map((k) => ({ key: k, label: DONE_SORT_WORDS[k] }))} onChange={(k) => setList({ sort: k === 'newest' ? '' : k })} />
              </FilterBar>
            </div>
            {/* Under 42rem of row (a phone, a tablet's column) at most three to a line, so the five go three over two and never four
                over one; wider they share one line (round 10's browser pass, 2026-11-30). With a bottleneck's kind on, the six are two even
                lines of three under 42rem, three equal columns, a long label (From your coach) wrapping inside its own chip, never three,
                two and one (2026-12-01, round 12, the to-do list's r10-04). The wrapper is the container, so the row can query its own width.
                Clear filters sits at the section's top right. */}
            <div className="@container mt-sm">
              <div role="group" aria-label="Tags" className={`flex flex-wrap gap-xs fill-row-all ${kindChip ? '@max-[42rem]:grid @max-[42rem]:grid-cols-3' : ''}`}>
                {TASK_TAG_FLAGS.map((f) => (
                  <button key={f} type="button" aria-pressed={cut[f]} onClick={() => toggleTag(f)} className={`${chip(cut[f])} ${kindChip ? '@max-[42rem]:text-center' : '@max-[42rem]:basis-[28%]'}`}>
                    {TASK_TAG_FLAG_WORDS[f]}
                  </button>
                ))}
                {kindChip && (
                  <button type="button" aria-pressed onClick={() => toggleTag(kindChip.token)} className={`${chip(true)} @max-[42rem]:text-center`}>
                    {kindChip.words}
                  </button>
                )}
              </div>
            </div>

            {data.tasks.length > 0 ? (
              <TagFilterContext.Provider value={tagFilter}>
                <TagFilterHint />
                <div className="mt-sm flex flex-col gap-md">
                  {groups.map((g, gi) => {
                    const first = g.tasks[0]!;
                    const rel = RELATIONSHIP_BY_KEY[first.relationship];
                    return (
                      <div key={`${g.key}-${gi}`}>
                        <div className="flex flex-wrap items-center justify-between gap-x-sm">
                          <h3 className="min-w-0 flex-[1_1_14rem] text-headline">{groupTitle(g.key, g.tasks, data.view)}</h3>
                          {/* No project (ticks a clear kept) mixes pillars, so it names none; each row keeps its own link (round 12's browser pass). */}
                          {data.view !== 'day' && !(data.view === 'project' && g.key === '') && (
                            <SeeAll to={`/realm/${rel.key}`}>{data.view === 'pillar' ? `Open ${rel.name}` : rel.name}</SeeAll>
                          )}
                        </div>
                        <ul className="mt-xs flex list-none flex-col gap-xs p-0 m-0">
                          <AnimatePresence initial={false}>
                            {g.tasks.map((t) => {
                              const r = RELATIONSHIP_BY_KEY[t.relationship];
                              // Today's ticks can be undone here, never one whose pyramid was cleared (it has no project to go back to).
                              const mine = t.doneDay === data.today && t.parentId !== null;
                              return (
                                <TaskRow
                                  key={t.id}
                                  task={t}
                                  today={data.today}
                                  subtitle={subtitleOf(t, data.view)}
                                  pillarTag={data.view !== 'pillar'}
                                  busy={queue.isPending(t.id)}
                                  hint={queue.hint(t.id)}
                                  onToggle={() => (mine ? untick(t) : undefined)}
                                  doneLock={mine ? null : t.parentId === null ? CLEARED_TICK_LOCK : `Done ${dayLabel(t.doneDay)}. Only today’s ticks can be undone.`}
                                  mark={t.xp > 0 ? <StatusTag tone="warn">{`${formatCount(t.xp)} xp`}</StatusTag> : undefined}
                                  aside={
                                    // Level with the card's first line, as the box is on its left (the box's column is 56px tall).
                                    <span className="flex h-[56px] shrink-0 items-center self-start">
                                      <Link to={`/realm/${r.key}`} data-tip={`Open ${r.name}`} aria-label={`Open ${r.name}, the pillar of ${t.title}`} className="mf-round toy">
                                        <Icon icon={ArrowUpRight} size={20} />
                                      </Link>
                                    </span>
                                  }
                                />
                              );
                            })}
                          </AnimatePresence>
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </TagFilterContext.Provider>
            ) : data.page.empty ? null : (s ? s.done === 0 : false) || !cutOn ? (
              <div className="mt-sm flex flex-wrap-reverse items-center justify-between gap-sm rounded-card border-2 border-dashed border-line p-md">
                <p className="m-0 min-w-0 flex-[1_1_14rem] text-subhead text-ink-soft">{data.period ? `Nothing was ticked ${phrase}.` : 'Nothing ticked yet. Tick a task on Daily and it shows here.'}</p>
                <SeeAll to="/today">Daily</SeeAll>
              </div>
            ) : (
              <div className="mt-sm flex flex-wrap-reverse items-center justify-between gap-sm rounded-card border-2 border-dashed border-line p-md">
                <p className="m-0 min-w-0 flex-[1_1_14rem] text-subhead text-ink-soft">No tasks match these filters.</p>
                <Button variant="outline" onClick={clearAll}>
                  Clear filters
                </Button>
              </div>
            )}
            {/* One Pager in one place for every branch, so a page past the end that came back empty (its last tick undone, an old or shared
                link) still steps back, one page when it had rows a moment ago, else to the first; never the empty card in its place. */}
            {(data.tasks.length > 0 || data.page.empty === true) && <Pager page={data.page} prefix={DONE_LIST_PREFIX} label="done tasks" only={DONE_PAGES} />}
          </Section>
        </>
      )}
    </Screen>
  );
}
