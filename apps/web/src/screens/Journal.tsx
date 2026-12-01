import { addDays, MODULE_BY_KEY, MOODS, STRESSORS, type JournalEntry } from '@kreators/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, useEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { PeriodPanel } from '../components/PeriodPanel';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { CalendarGrid } from '../components/ChartsMore';
import { CloseButton } from '../components/CloseButton';
import { Hero } from '../components/Hero';
import { MoodFace } from '../components/MoodFace';
import { BackLink } from '../components/PageHeader';
import { RemindersSection } from '../components/Reminders';
import { Screen } from '../components/Screen';
import { Skeleton, SkeletonList } from '../components/Skeleton';
import { Sheet } from '../components/Sheet';
import { api } from '../lib/api';
import { FIELD, WATER_LANE } from '../lib/ui';
import { useTapTwice } from '../lib/useTapTwice';
import { ErrorLine } from '../components/ErrorLine';
import { todayLocal, dateTime, fullDay, inZone } from '../lib/date';
import { lazyNamed } from '../lib/lazy';
import { useDayParam } from '../lib/dayParam';
import { useJournal, useMe, useRefreshAll } from '../lib/queries';
import { useKept } from '../lib/kept';
import { reflectionApi } from '../lib/reflectionApi';
import { Section } from '../components/Section';
import type { QuestionPick } from '../components/YourQuestions';
import { Pager, usePage } from '../components/Pager';
import { AppIcon } from '../components/AppIcon';
import { EmergenceSlot } from '../components/EmergenceSlot';
import { GratitudeCard, GratitudeLines } from '../components/GratitudeCard';
import { StickyAction } from '../components/StickyAction';
import { StickyClose, useTallOpen } from '../components/StickyClose';

// The prompt list is a large block of text, so it downloads only when the Journal opens.
const JournalPrompt = lazyNamed(() => import('../components/JournalPrompt'), 'JournalPrompt');
// The day in your apps (2026-11-29): today’s under New entry, and a past day’s inside its panel; its own chunk and its own read.
const DayLinks = lazyNamed(() => import('../components/DayLinks'), 'DayLinks');
// The morning and evening cards and Your questions (2026-12-01, round 12): only for someone with a band, so their own chunks, read only then.
const ReflectionCard = lazyNamed(() => import('../components/ReflectionCard'), 'ReflectionCard');
const YourQuestions = lazyNamed(() => import('../components/YourQuestions'), 'YourQuestions');

/**
 * What a new entry starts with: a prompt’s title and first line (Prompt me), or a question from Your questions (round 12), shown over the entry
 * while it is written; the entry keeps the question’s key only (an own line’s question is its title instead, so it carries no key).
 */
type EntryStart = { title: string; body: string; question?: QuestionPick };

export function Journal() {
  const pg = usePage();
  const q = useJournal(pg.query);
  const refresh = useRefreshAll();
  // A band (round 12): only then are the cards' and the questions' chunks fetched, so nobody without one downloads the band's words or code.
  const banded = Boolean(useMe().data?.user.band?.stage);
  const [editing, setEditing] = useState<JournalEntry | null | 'new'>(null);
  // The calendar: the month on show, the day tapped, and the date a new entry is written for.
  const [month, setMonth] = useState(todayLocal().slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const [newFor, setNewFor] = useState<string | undefined>(undefined);
  // A prompt the person chose to write about: it sets the new entry’s title and its first line. It lives only in this screen, never on the server.
  // From Your questions (round 12) it also carries the question, shown over the entry; the entry keeps only its key.
  const [start, setStart] = useState<EntryStart | null>(null);
  // Gratitude for the day: the day on show in its card (today, or a day opened from the calendar) and its heading, for focus.
  const [gratDay, setGratDay] = useState(todayLocal());
  const gratHead = useRef<HTMLHeadingElement>(null);
  // The calendar’s days, so the day panel can hand focus back to the day that opened it.
  const calendar = useRef<HTMLDivElement>(null);
  const openGratitude = (date: string) => {
    setGratDay(date);
    window.requestAnimationFrame(() => {
      gratHead.current?.focus({ preventScroll: true });
      gratHead.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  };
  // A link to a day (`?date=`, the day links on Daily and elsewhere) opens it as a tap on the calendar would; closing the day takes it off.
  const clearDay = useDayParam((d) => {
    setMonth(d.slice(0, 7));
    setDay(d);
  });
  const monthQ = useQuery({ queryKey: ['journal-days', month], queryFn: () => api.journalDays(month) });
  const gratitudeDots = Object.fromEntries((monthQ.data?.gratitude ?? []).map((d) => [d, true]));
  const marks = Object.fromEntries(
    (monthQ.data?.days ?? []).map((d) => {
      const m = d.emotion ? MOODS.find((x) => x.value === d.emotion) : null;
      return [d.date, { color: m?.color ?? 'var(--color-r4)', mood: m?.value }];
    }),
  );
  const entries = q.data?.entries ?? [];
  const stats = q.data?.stats;

  return (
    // From the laptop width the Water bubble sits at the bottom left, as on Daily: the column keeps its lane (WATER_LANE), so New entry is never under it.
    <Screen className={WATER_LANE}>
      <header className="pt-lg">
        <BackLink to="/wellbeing">Wellbeing</BackLink>
        <h1 className="text-large-title">Journal</h1>
      </header>

      {/* While the journal loads, a block of the hero’s height holds its place, so New entry under it never jumps (the hero holds the number,
          its two pills and Dew since the load audit’s item 8, 2026-12-01: about 176px at 390). */}
      {q.isPending && <Skeleton className="mt-md h-[176px] w-full rounded-card" />}
      {stats && (
        <Hero color="var(--color-r5)" deep="var(--deep-self)" className="mt-md">
          {/* The dew drop stands in front of the flower in the corner, so the calendar below can use the whole width, on a phone too. */}
          <span className="absolute top-0 right-0 z-10" aria-hidden="true">
            <Avatar relationship="self" size={72} mood={stats.thisMonth > 0 ? 'happy' : 'sleepy'} decorative />
          </span>
          <div className="pr-xl">
            <p className="m-0 text-figure-hero type-figure leading-none">{stats.total}</p>
            <p className="mt-xs m-0 text-headline">{stats.total === 1 ? 'entry' : 'entries'} so far, {stats.thisMonth} this month</p>
          </div>
          <div className="mt-md flex gap-xs">
            <span className="inline-flex items-center gap-xs rounded-pill bg-card px-sm py-xs text-subhead font-medium text-ink">
              <span className="block size-[10px] rounded-pill bg-r4" aria-hidden="true" />
              {stats.positive} positive
            </span>
            <span className="inline-flex items-center gap-xs rounded-pill bg-card px-sm py-xs text-subhead font-medium text-ink">
              <span className="block size-[10px] rounded-pill bg-r2" aria-hidden="true" />
              {stats.negative} heavy
            </span>
          </div>
        </Hero>
      )}
      {/* New entry right under the hero (the load audit’s item 8, 2026-12-01); the month’s calendar has a section of its own further down.
          In a block of its own, so the water lane’s left margin narrows it instead of pushing it past the column’s right edge. */}
      <div className="mt-md">
        <Button full size="lg" onClick={() => setEditing('new')}>
          New entry
        </Button>
      </div>
      {/* Water and reminders comes after the journal’s own number, its calendar and New entry (the hero rule: the number first). New entry
          is this screen’s one solid button, so the glass tap is an outline here. */}
      <RemindersSection quiet />

      {/* Today in your apps (2026-11-29, the founder: "journal should have option to navigate to other updates for the day"): near the top,
          after the journal’s own number, its calendar and New entry, and before the day’s gratitude; in the column, so the water lane
          narrows it on a laptop. A link card for each app that is on, with the day’s one fact. */}
      <Suspense fallback={<Skeleton className="mt-lg h-[180px] w-full" />}>
        <DayLinks date={todayLocal()} place="journal" title="Today in your apps" id="journal-day-apps" className="mt-lg" />
      </Suspense>

      <GratitudeCard ref={gratHead} day={gratDay} onDay={openGratitude} />

      {/* The morning and evening cards and Your questions (2026-12-01, round 12): only for someone with a band (each draws nothing otherwise),
          after the day’s gratitude and before the month. Not even fetched without a band. */}
      {banded && (
        <Suspense fallback={null}>
          <ReflectionCard />
          <YourQuestions
            onWrite={(question) => {
              setNewFor(undefined);
              setStart({ title: question.title, body: '', question });
              setEditing('new');
            }}
          />
        </Suspense>
      )}

      {/* This month (the load audit’s item 8, 2026-12-01): the calendar left the hero for a section of its own, after the day’s own cards and
          before Prompt me. The day tapped opens here, under it, never in a popup: its entries and a way to write another; `?date=` opens it too. */}
      <Section id="journal-month-heading" title="This month" lede="Tap a day to read, add or change what it holds.">
        {/* Under 380px the card gives its sides to the calendar, so each day stays a 44px target. */}
        <div ref={calendar} className="rounded-card bg-card p-sm shadow-toy-soft max-[380px]:px-0">
          <CalendarGrid month={month} today={todayLocal()} maxDate={todayLocal()} selected={day} onMonth={setMonth} onPick={setDay} marks={marks} dots={gratitudeDots} dotLabel="gratitude written" label="Journal calendar. A dot under a day means gratitude was written. Tap a day to read, add or change what it holds." />
        </div>
        <DayPanel
          date={day}
          calendar={calendar}
          onClose={() => {
            setDay(null);
            clearDay();
          }}
          onOpen={(e) => {
            setNewFor(undefined);
            setEditing(e);
          }}
          onNew={(date) => {
            setNewFor(date);
            setEditing('new');
          }}
          onGratitude={openGratitude}
        />
      </Section>

      <Suspense fallback={null}>
        <JournalPrompt
          onWrite={(s) => {
            setNewFor(undefined);
            setStart(s);
            setEditing('new');
          }}
        />
      </Suspense>

      <PeriodPanel id="journal-period" parts={['journal', 'wellbeing']} />
      <EmergenceSlot app="journal" max={2} />
      <section className="mt-lg" aria-labelledby="entries-heading">
        <h2 id="entries-heading" className="text-title2">
          My journals
        </h2>
        {q.isPending && <SkeletonList className="mt-sm" count={3} lines={2} label="Opening your journal" />}
        {q.isError && <ErrorLine e="Could not load your journal. Try again in a moment." className="mt-sm" />}
        {q.data && entries.length === 0 && <p className="mt-xs m-0 text-subhead text-ink-soft">Nothing written yet. This page is only for you. Write what is on your mind.</p>}
        <ol className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
          {entries.map((e) => {
            const m = e.emotion ? MOODS.find((x) => x.value === e.emotion) : null;
            return (
              <li key={e.id}>
                <button type="button" onClick={() => setEditing(e)} className="toy toy-soft flex w-full items-start gap-sm rounded-tile bg-card p-sm text-left">
                  {m ? (
                    <MoodFace value={m.value} size={40} />
                  ) : (
                    <span className="flex size-[40px] shrink-0 items-center justify-center rounded-pill bg-paper text-ink-soft">
                      <AppIcon name={MODULE_BY_KEY.journal?.icon} size={20} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-card-title">
                      {e.title}
                    </span>
                    <span className="block text-card-note text-ink-soft">
                      {dateTime(e.createdAt)}
                      {e.stressors.length ? `. ${e.stressors.join(', ')}` : ''}
                    </span>
                    <span className="mt-xs block text-card-prose">{e.body.slice(0, 140)}{e.body.length > 140 ? '…' : ''}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <Pager page={q.data?.page} label="entries" />
      </section>

      <EntrySheet
        entry={editing}
        date={newFor}
        start={start}
        onClose={() => {
          setEditing(null);
          setNewFor(undefined);
          setStart(null);
        }}
        onSaved={() => {
          refresh();
          void monthQ.refetch();
        }}
      />
    </Screen>
  );
}

/**
 * One day of the calendar, shown in a card right under it (the day keeps its ring on the calendar): what was written that day, a way to
 * open each entry, and a way to add another. Focus moves to its heading when a day is picked; Escape or the close button folds it and
 * hands focus back to the day that opened it. New entry stays the screen’s one solid button, so the panel’s button is an outline.
 * Taller than the window has room for (a day of many entries and its gratitude, a phone on its side), its close stays in view beside it
 * as the page scrolls (`StickyClose`, 2026-11-14, as a task’s open plan on Daily), standing in for the one at its top, so there are never two.
 */
function DayPanel({ date, calendar, onClose, onOpen, onNew, onGratitude }: { date: string | null; calendar: RefObject<HTMLElement | null>; onClose: () => void; onOpen: (e: JournalEntry) => void; onNew: (date: string) => void; onGratitude: (date: string) => void }) {
  const q = useQuery({ queryKey: ['journal-day', date], queryFn: () => api.journalDay(date!), enabled: Boolean(date) });
  const entries = q.data?.entries ?? [];
  // The day’s gratitude, read only here; today and yesterday open in the gratitude card to change.
  const g = useQuery({ queryKey: ['gratitude', date], queryFn: () => api.gratitude(date!), enabled: Boolean(date) });
  const thankful = (g.data?.gratitude?.lines ?? []).filter((l) => l.text.trim());
  const today = todayLocal();
  const canChange = date === today || date === addDays(today, -1);
  const pretty = date ? fullDay(date) : '';
  const box = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const railOn = useTallOpen(box, Boolean(date));
  useEffect(() => {
    if (!date) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = document.activeElement;
    if (from instanceof HTMLElement && !box.current?.contains(from)) back.current = from;
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    const el = box.current;
    if (!el) return;
    if (reduced) {
      gsap.set(el, { opacity: 1, y: 0 });
      return;
    }
    const tween = gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: 'expo.out' });
    return () => {
      tween.kill();
    };
  }, [date]);
  if (!date) return null;
  // What takes focus back on a close: the day on the calendar that opened the panel, else what had focus before it opened (a tap in
  // Safari focuses no button, so that can be the page itself, which takes nothing).
  const opener = () => dayButton(calendar.current, date) ?? (back.current?.isConnected && back.current !== document.body ? back.current : null);
  const close = () => {
    const to = opener();
    back.current = null;
    onClose();
    to?.focus({ preventScroll: true });
  };
  return (
    <section
      ref={box}
      aria-labelledby="journal-day-heading"
      className="mt-md rounded-card bg-card p-md shadow-toy-soft"
      onKeyDown={(e) => {
        // While the sticky close shows it owns Escape, and also brings the day back into view.
        if (railOn) return;
        if (e.key === 'Escape' && !e.defaultPrevented && box.current?.contains(e.target as Node)) {
          e.preventDefault();
          close();
        }
      }}
    >
      {/* The sticky close’s root sits inside the card’s padding, so its close stands level with the heading: past the card where the page
          has room, else down the card where the close at the top sits. */}
      <div data-sticky-close-root="">
        <div className="flex items-start justify-between gap-sm">
          <h3 id="journal-day-heading" ref={head} tabIndex={-1} className="m-0 min-w-0 text-title3 outline-none">
            {pretty}
          </h3>
          <CloseButton onClick={close} label="Close this day" className="sticky-close-mark" />
        </div>
        {railOn && (
          <StickyClose
            onClose={() => {
              back.current = null;
              onClose();
            }}
            label="Close this day"
            title={pretty}
            opener={opener}
          />
        )}
        <div className="mt-sm flex flex-col gap-sm">
          {q.isPending && <SkeletonList count={1} lines={2} label="Opening" />}
          {q.data && entries.length === 0 && <p className="m-0 text-subhead text-ink-soft">Nothing written on this day yet.</p>}
          {entries.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-xs p-0">
              {entries.map((e) => {
                const m = e.emotion ? MOODS.find((x) => x.value === e.emotion) : null;
                return (
                  <li key={e.id}>
                    <button type="button" onClick={() => onOpen(e)} className="toy toy-soft flex w-full items-center gap-sm rounded-tile bg-paper p-sm text-left">
                      {m && <MoodFace value={m.value} size={36} />}
                      <span className="min-w-0 flex-1">
                        {e.question && <span className="block text-card-note text-ink-soft">{e.question}</span>}
                        <span className="block truncate text-card-title">{e.title}</span>
                        <span className="block truncate text-card-note text-ink-soft">{e.body}</span>
                      </span>
                      <span className="text-subhead text-ink-soft">Edit</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <Button variant="outline" full onClick={() => onNew(date)}>
            {entries.length > 0 ? 'Add another entry for this day' : 'Write an entry for this day'}
          </Button>
          {g.data && (thankful.length > 0 || canChange) && (
            <div className="mt-xs flex flex-col gap-sm rounded-tile bg-paper p-sm">
              <h3 className="m-0 text-headline">Gratitude</h3>
              {thankful.length > 0 ? <GratitudeLines lines={thankful} /> : <p className="m-0 text-subhead text-ink-soft">No gratitude written on this day yet.</p>}
              {canChange && (
                <Button variant="outline" full onClick={() => onGratitude(date)}>
                  {thankful.length > 0 ? 'Change this day’s gratitude' : 'Write gratitude for this day'}
                </Button>
              )}
            </div>
          )}
          {/* A past day’s other apps (2026-11-29): each link opens that app on this day where it has one (`?date=`). Today’s sit above. */}
          {date < today && (
            <Suspense fallback={<Skeleton className="mt-xs h-[140px] w-full" />}>
              <DayLinks date={date} place="journal" title="This day in your apps" id="journal-day-links" level={3} onCard className="mt-xs" />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  );
}

/** The calendar’s button for `day` (its face carries the day as its title): the day that opened the panel. */
function dayButton(calendar: HTMLElement | null, day: string): HTMLElement | null {
  return calendar?.querySelector(`[title="${day}"]`)?.closest('button') ?? null;
}

function EntrySheet({ entry, date, start, onClose, onSaved }: { entry: JournalEntry | null | 'new'; date?: string; start?: EntryStart | null; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [emotion, setEmotion] = useState<number | null>(null);
  const [stress, setStress] = useState(2);
  const [stressors, setStressors] = useState<string[]>([]);
  // A journal entry is the person’s own words they can write again: a second tap deletes it (the founder, 2026-11-13), never a panel or a popup.
  const ask = useTapTwice();
  const existing = entry && entry !== 'new' ? entry : null;
  const qc = useQueryClient();
  // A new entry not yet saved is kept for the tab (2026-11-13, the frictionless pass), so Escape, the scrim or Close never loses the words:
  // the sheet opens on them again for the same day. Never sent anywhere; saving clears it, and signing out forgets it with every kept thing.
  const me = useMe();
  const [draft, setDraft] = useKept<{ date: string; title: string; body: string } | null>(`journal-draft:${me.data?.user.id ?? 'none'}`, 'new', null);
  const draftHere = entry === 'new' && !start && draft && draft.date === (date ?? '') ? draft : null;

  useEffect(() => {
    setTitle(existing?.title ?? start?.title ?? draftHere?.title ?? '');
    setBody(existing?.body ?? start?.body ?? draftHere?.body ?? '');
    setEmotion(existing?.emotion ?? null);
    setStress(existing?.stress ?? 2);
    setStressors(existing?.stressors ?? []);
    ask.disarm();
  }, [entry]); // eslint-disable-line react-hooks/exhaustive-deps

  const keepDraft = (t: string, b: string) => {
    if (entry === 'new') setDraft(t.trim() || b.trim() ? { date: date ?? '', title: t, body: b } : null);
  };

  // The question over the entry: the one Write about this opened it with, or the one an entry written from Your questions keeps.
  const asked = existing ? (existing.question ?? null) : entry === 'new' && start?.question?.key ? start.question.text : null;
  const questionKey = entry === 'new' && start?.question?.key ? start.question.key : null;
  const save = useMutation({
    mutationFn: () =>
      existing
        ? api.updateEntry(existing.id, { title, body, emotion, stress, stressors })
        : questionKey
          ? reflectionApi.writeFromQuestion({ title, body, emotion, stress, stressors, questionKey, today: todayLocal(), ...(date ? { date } : {}) })
          : api.createEntry({ title, body, emotion, stress, stressors, ...(date ? { date } : {}) }),
    onSuccess: () => {
      if (!existing) setDraft(null);
      onSaved();
      void qc.invalidateQueries({ queryKey: ['journal-day'] });
      onClose();
    },
  });
  const remove = useMutation({
    mutationFn: () => api.deleteEntry(existing!.id),
    onSuccess: () => {
      onSaved();
      void qc.invalidateQueries({ queryKey: ['journal-day'] });
      onClose();
    },
  });
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <Sheet open={entry !== null} onClose={onClose} title={existing ? 'Edit entry' : date ? `New entry for ${inZone(date, { day: 'numeric', month: 'long' })}` : 'New entry'}>
      <form
        className="flex flex-col gap-md"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim() || title.trim()) save.mutate();
        }}
      >
        {asked && (
          <p className="m-0 rounded-tile bg-paper p-sm text-headline">
            <span className="block text-caption font-medium text-ink-soft">Your question</span>
            {asked}
          </p>
        )}
        <label className="block">
          <span className="block text-subhead font-semibold">Title</span>
          <input autoFocus value={title} onChange={(e) => {
              setTitle(e.target.value);
              keepDraft(e.target.value, body);
            }} maxLength={120} placeholder="Feeling good today" className={FIELD} />
        </label>
        <label className="block">
          <span className="flex justify-between text-subhead">
            <span>Say anything that is on your mind</span>
            <span className="text-ink-soft">{words} words</span>
          </span>
          <textarea value={body} onChange={(e) => {
              setBody(e.target.value);
              keepDraft(title, e.target.value);
            }} maxLength={5000} rows={6} className={FIELD} />
        </label>
        <fieldset className="m-0 border-0 p-0">
          <legend className="text-subhead font-semibold">Emotion</legend>
          <div className="mt-xs grid grid-cols-5 gap-xs">
            {MOODS.map((m) => (
              <button key={m.value} type="button" aria-pressed={emotion === m.value} onClick={() => setEmotion(emotion === m.value ? null : m.value)} className="toy toy-soft flex min-h-[56px] flex-col items-center justify-center rounded-tile bg-card text-caption" style={emotion === m.value ? { background: m.color, color: m.text } : undefined}>
                <MoodFace value={m.value} size={28} />
                {m.name}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="flex justify-between text-subhead font-semibold">
            <span>Stress level</span>
            <span>{stress} of 5</span>
          </span>
          <input type="range" min={1} max={5} value={stress} onChange={(e) => setStress(Number(e.target.value))} className="mt-xs w-full accent-ink" />
        </label>
        <fieldset className="m-0 border-0 p-0">
          <legend className="text-subhead font-semibold">Stressor</legend>
          <div className="fill-row mt-xs flex flex-wrap gap-xs">
            {STRESSORS.map((s) => {
              const on = stressors.includes(s);
              return (
                <button key={s} type="button" aria-pressed={on} onClick={() => setStressors((p) => (on ? p.filter((x) => x !== s) : [...p, s]))} className={`pick-pill min-h-[36px] md:min-h-[44px] tap-pad rounded-pill border-2 px-sm py-0 md:py-xs text-subhead font-medium ${on ? 'border-ink bg-ink text-on-ink' : 'border-line bg-card'}`}>
                  {s}
                </button>
              );
            })}
          </div>
        </fieldset>
        {save.isError && (
          <ErrorLine e={save.error instanceof Error ? save.error.message : 'Could not save.'} />
        )}
        {/* The main save takes the free width, with Delete at its right on the same line (the founder’s form rule, 2026-11-06). */}
        <StickyAction className="flex flex-wrap items-center gap-xs">
          <Button type="submit" size="lg" className="flex-1" disabled={save.isPending || (!body.trim() && !title.trim())}>
            {existing ? 'Save changes' : 'Save entry'}
          </Button>
          {existing && (
            <Button variant="ghost" className={ask.isArmed(true) ? 'red-armed' : ''} disabled={remove.isPending} onClick={() => ask.tap(true, () => remove.mutate())}>
              <span aria-hidden={ask.isArmed(true) || undefined}>{ask.isArmed(true) ? 'Tap again to delete' : 'Delete entry'}</span>
<span className="sr-only" aria-live="polite">{ask.isArmed(true) ? 'Tap again to delete' : ''}</span>
            </Button>
          )}
        </StickyAction>
        {remove.isError && <ErrorLine e={remove.error} />}
      </form>
    </Sheet>
  );
}
