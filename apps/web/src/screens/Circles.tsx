import { CIRCLE_STATUS_META, CIRCLE_STATUSES, dressCodeFor, INTERESTS, type CircleEvent, type CircleStatus } from '@kreators/shared';
import { useMutation } from '@tanstack/react-query';
import { Inert } from '../components/Inert';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { ErrorLine, errorText } from '../components/ErrorLine';
import { queryGone, refusedRead } from '../lib/queryGone';
import { MediaSection } from '../components/MediaSection';
import { AppCover } from '../components/AppCover';
import { Screen } from '../components/Screen';
import { RouteFallback } from '../components/RouteFallback';
import { SkeletonList } from '../components/Skeleton';
import { Sheet } from '../components/Sheet';
import { Toggle } from '../components/Toggle';
import { Fold } from '../components/Fold';
import { Icon } from '../components/Icon';
import { Check } from 'lucide-react';
import { attendeeBody, AttendeeFields, attendeeProblem, ClaimCard, HostCodeCard, type CodeChange } from '../components/AttendeeCode';
import { Pager, TEN_A_PAGE, usePage } from '../components/Pager';
import { ApiError, api } from '../lib/api';
import { useAuthed, useMe, useRefreshAll } from '../lib/queries';
import { useSeedOnce } from '../lib/useSeed';
import { useNow } from '../lib/useNow';
import { FIELD } from '../lib/ui';
import { eventTime, clockTime, weekday } from '../lib/date';
import { StatusTag } from '../components/StatusTag';

const when = eventTime;
const weekly = (iso: string) => `Every ${weekday(iso, 'long')} at ${clockTime(iso)}`;
const countdown = (iso: string, now: number) => {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'now';
  const h = Math.floor(ms / 3600_000);
  const d = Math.floor(h / 24);
  if (d >= 2) return `${d} days`;
  if (h >= 1) return `${h} h ${Math.floor((ms % 3600_000) / 60_000)} min`;
  return `${Math.ceil(ms / 60_000)} min`;
};

/** Anonymous small groups near you. */
export function Circles() {
  const hostPage = usePage('host');
  // Upcoming circles and your tables, each a page at a time (prefixes `up` and `gt`, ten by default).
  const upPage = usePage('up', TEN_A_PAGE);
  const gtPage = usePage('gt', TEN_A_PAGE);
  const cq = `${hostPage.query}&${upPage.query}&${gtPage.query}`;
  // Turning any of its three pagers keeps the last answer until the next lands (ux-flows-8), so the page and the pager stay put.
  const q = useAuthed(['circles', cq], () => api.circles(cq), true, true);
  const me = useMe();
  const refresh = useRefreshAll();
  const d = q.data;
  const [creating, setCreating] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [joining, setJoining] = useState<CircleEvent | null>(null);
  const join = useMutation({
    mutationFn: (v: { id: string; status: CircleStatus }) => api.joinCircle(v.id, v.status),
    onSuccess: () => {
      setJoining(null);
      void q.refetch();
    },
  });
  // Leaving asks first in a sheet, with its own red yes (CLAUDE.md, Confirmations: leaving is one of the sheet's kinds; the review of 2026-11-14).
  const [leaving, setLeaving] = useState<CircleEvent | null>(null);
  const leave = useMutation({
    mutationFn: (id: string) => api.leaveCircle(id),
    onSuccess: () => {
      setLeaving(null);
      void q.refetch();
    },
  });
  const match = useMutation({ mutationFn: (id: string) => api.matchCircle(id), onSuccess: () => refresh() });
  const ready = (d?.interests.length ?? 0) >= 2 && Boolean(d?.city);

  return (
    <Screen>
      <AppCover
        back={{ to: '/apps', label: 'Apps' }}
        title="Circles"
        lede="Small anonymous groups near you each week, seated by interests that fit."
        actions={
          d?.canCreate ? (
            <Button variant="outline" onClick={() => setCreating(true)}>
              Open a circle
            </Button>
          ) : undefined
        }
      >
        <ul className="m-0 flex list-disc flex-col gap-xs pl-md text-caption text-ink-soft">
          <li>Everyone has an alias and keeps it.</li>
          <li>Red if you are single, white if you are committed.</li>
          <li>The chat opens a day before you meet.</li>
        </ul>
        {d && !ready && (
          <p className="mt-sm m-0 rounded-tile bg-r3 p-sm text-subhead text-ink-fixed">
            To join a circle, pick at least two interests and your city under{' '}
            <Link to="/profile" className="underline underline-offset-4">
              Profile
            </Link>
            .
          </p>
        )}
        {d && ready && (
          <p className="mt-sm m-0 text-subhead text-ink-soft">
            Matching on {d.interests.slice(0, 4).join(', ')} in {d.area ? `${d.area}, ` : ''}
            {d.city}
            {d.hasLocation ? ', within twenty kilometres of you' : ''}.
          </p>
        )}
      </AppCover>
      {/* A failed read says so, never a page that looks like there are no circles (ux-consistency-2). */}
      <ErrorLine e={q.isError ? q.error : null} className="mt-md" />

      {d && d.hosting.length > 0 && (
        <section className="mt-lg" aria-labelledby="hosting-heading">
          <h2 id="hosting-heading" className="text-title2">
            Circles you run
          </h2>
          <p className="mt-xs m-0 text-subhead text-ink-soft">Every city, until each code closes. Set the tables and the attendee code here.</p>
          {codeError && <ErrorLine e={`The circle is open, but its xp was not set: ${codeError} Set it on its card.`} className="mt-sm" />}
          {match.isError && <ErrorLine e={match.error instanceof Error ? match.error.message : 'Could not set the tables.'} className="mt-sm" />}
          <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
            {d.hosting.map((e) => (
              <HostCard
                key={e.id}
                e={e}
                busy={match.isPending}
                onMatch={() => match.mutate(e.id)}
                onCode={async (change) => {
                  await api.setCircleCode(e.id, change);
                  setCodeError(null);
                  await q.refetch();
                }}
              />
            ))}
          </ul>
          <Pager page={d.hostingPage} prefix="host" label="circles you run" />
        </section>
      )}

      {d && (d.groups.length > 0 || d.groupsPage.page > 1) && (
        <section className="mt-lg" aria-labelledby="tables-heading">
          <h2 id="tables-heading" className="text-title2">
            Your tables
          </h2>
          <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
            {d.groups.map((g) => (
              <li key={g.id}>
                <Link to={`/circles/${g.id}`} className="toy toy-soft flex items-center gap-sm rounded-tile bg-card p-sm">
                  <span className="flex shrink-0 -space-x-[12px]" aria-hidden="true">
                    {g.members.slice(0, 4).map((m) => (
                      <Avatar key={m.alias} relationship={m.character} size={32} decorative still />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-balance text-card-title [overflow-wrap:anywhere]">
                      {g.eventTitle}, {g.name}
                    </span>
                    <span className="block text-card-note text-ink-soft">
                      {when(g.startsAt)}, {g.members.length} people. {g.chatOpen ? 'Chat is open.' : `Chat opens ${when(g.chatOpensAt)}.`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pager page={d.groupsPage} prefix="gt" label="your tables" only={TEN_A_PAGE} />
        </section>
      )}

      <section className="mt-lg" aria-labelledby="events-heading">
        <h2 id="events-heading" className="text-title2">
          Upcoming{d?.city ? ` in ${d.city}` : ''}
        </h2>
        {q.isPending && <SkeletonList className="mt-sm" count={3} lines={2} label="Loading circles" />}
        {d && d.events.length === 0 && <p className="mt-xs m-0 text-subhead text-ink-soft">No circles here yet. The team opens them city by city; check Explore for other cities.</p>}
        <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
          {d?.events.map((e) => (
            <EventCard
              key={e.id}
              e={e}
              ready={ready}
              busy={join.isPending || leave.isPending}
              onJoin={() => setJoining(e)}
              onLeave={() => {
                leave.reset();
                setLeaving(e);
              }}
            />
          ))}
        </ul>
        <Pager page={d?.eventsPage} prefix="up" label="upcoming circles" only={TEN_A_PAGE} />
        {join.isError && <ErrorLine e={join.error instanceof Error ? join.error.message : 'Could not join.'} className="mt-sm" />}
        <p className="mt-sm m-0 text-caption text-ink-mute">
          Your interests: {me.data?.user.interests.length ? me.data.user.interests.join(', ') : 'none yet'}. Pairs that gel include {INTERESTS[0]} with {INTERESTS[9]}, Writing with Video, Yoga with Meditation.
        </p>
      </section>

      <CreateSheet
        open={creating}
        onClose={() => setCreating(false)}
        onDone={(error) => {
          setCodeError(error);
          void q.refetch();
        }}
      />
      <ConfirmDelete
        open={leaving !== null}
        title={leaving ? `Leave ${leaving.title}?` : 'Leave this circle?'}
        body="Your place at it goes. Sign up again while it takes sign-ups."
        yes="Yes, leave the circle"
        keep="Keep my place"
        pending={leave.isPending}
        failed={leave.isError}
        error={leave.error instanceof Error ? leave.error.message : undefined}
        onYes={() => leaving && leave.mutate(leaving.id)}
        onClose={() => setLeaving(null)}
      />
      <JoinSheet event={joining} onClose={() => setJoining(null)} busy={join.isPending} error={join.isError ? (join.error instanceof Error ? join.error.message : 'Could not join.') : null} onJoin={(status) => joining && join.mutate({ id: joining.id, status })} />
    </Screen>
  );
}

/** Before joining, say how you will show up. Only you see the answer; the table sees the colour. */
function JoinSheet({ event, onClose, busy, error, onJoin }: { event: CircleEvent | null; onClose: () => void; busy: boolean; error: string | null; onJoin: (status: CircleStatus) => void }) {
  const [status, setStatus] = useState<CircleStatus | ''>('');
  return (
    <Sheet open={Boolean(event)} onClose={onClose} title="How will you show up?">
      {event && (
        <p className="m-0 text-subhead text-ink-soft">
          {event.title}, {when(event.startsAt)}. The table reads itself by colour, so nobody has to ask: red means single, white means committed. Your answer stays with you; others only see what you wear.
        </p>
      )}
      <ul className="mt-md flex list-none flex-col gap-xs p-0 m-0" role="radiogroup" aria-label="How will you show up">
        {CIRCLE_STATUSES.map((k) => {
          const m = CIRCLE_STATUS_META[k];
          const on = status === k;
          return (
            <li key={k} role="none">
              <label className={`toy toy-soft flex cursor-pointer items-center gap-sm rounded-tile bg-card p-sm has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-[color:var(--deep-self)] ${on ? 'outline-[3px] outline-ink' : ''}`}>
                <input type="radio" name="status" className="sr-only" checked={on} onChange={() => setStatus(k)} />
                <span className="flex size-[32px] shrink-0 items-center justify-center rounded-pill border-[3px] border-ink" style={{ background: k === 'single' ? 'var(--color-r1)' : k === 'committed' ? 'var(--color-card)' : 'transparent' }} aria-hidden="true">
                  {on && <Icon icon={Check} size={18} strokeWidth={3.5} color={k === 'single' ? 'var(--color-on-ink)' : 'var(--color-ink-fixed)'} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-row-title">
                    {m.name}, wear {m.wear}
                  </span>
                  <span className="block text-card-note text-ink-soft">{m.blurb}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error && <ErrorLine e={error} className="mt-sm" />}
      <Button size="lg" full className="mt-md" disabled={!status || busy} onClick={() => status && onJoin(status)}>
        Join this week&rsquo;s circle
      </Button>
    </Sheet>
  );
}

/** One circle for the team that runs it: when and where, who signed up and who is seated, the tables and the code. */
function HostCard({ e, busy, onMatch, onCode }: { e: CircleEvent; busy: boolean; onMatch: () => void; onCode: (change: CodeChange) => Promise<void> }) {
  const seated = e.hostCode?.guests;
  return (
    <li className="rounded-tile bg-card p-sm shadow-toy-soft">
      <div className="flex items-start justify-between gap-sm">
        <div className="min-w-0">
          <p className="m-0 text-card-title">{e.title}</p>
          <p className="m-0 text-card-note text-ink-soft">
            {when(e.startsAt)}, {[e.area, e.city].filter(Boolean).join(', ')}. {e.signups} signed up{seated !== undefined ? `, ${seated} seated` : ''}.
          </p>
          {e.repeat === 'weekly' && <p className="m-0 text-caption text-ink-mute">{weekly(e.startsAt)}</p>}
        </div>
        <StatusTag tone={e.status === 'matched' ? 'good' : 'info'}>{e.status === 'matched' ? 'tables set' : 'signups'}</StatusTag>
      </div>
      {e.status === 'open' && e.signups >= 3 && (
        <Button variant="outline" className="mt-xs" onClick={onMatch} disabled={busy}>
          Set the tables now
        </Button>
      )}
      <Fold className="mt-sm" title={e.hostCode ? `Attendee code, +${e.hostCode.xp} xp` : 'Attendee code'}>
        <HostCodeCard value={e.hostCode} startsAt={e.startsAt} onSave={onCode} guests="people seated" />
      </Fold>
    </li>
  );
}

function EventCard({ e, ready, busy, onJoin, onLeave }: { e: CircleEvent; ready: boolean; busy: boolean; onJoin: () => void; onLeave: () => void }) {
  const now = useNow();
  const closes = new Date(e.startsAt).getTime() - 36 * 3600_000;
  const open = e.status === 'open' && now < closes;
  return (
    <li className="rounded-tile bg-card p-sm shadow-toy-soft">
      <div className="flex items-start justify-between gap-sm">
        <div className="min-w-0">
          <p className="m-0 text-card-title">{e.title}</p>
          <p className="m-0 text-card-note text-ink-soft">
            {/* When and where, then the tables: two parts kept whole, so the line breaks at the full stop. */}
            <span className="inline-block">
              {when(e.startsAt)}, {[e.area, e.city].filter(Boolean).join(', ')}.
            </span>{' '}
            <span className="inline-block">
              Tables of {e.groupSize}. {e.signups} signed up.
            </span>
          </p>
          {e.repeat === 'weekly' && <p className="m-0 text-caption text-ink-mute">{weekly(e.startsAt)}. The next one opens once this week&rsquo;s tables are set.</p>}
          {e.venueHint && <p className="m-0 text-card-note text-ink-soft">{e.venueHint}</p>}
          {e.attendeeXp ? <p className="m-0 mt-xs text-caption text-ink-soft">+{e.attendeeXp} xp for the people seated, with the code at the meetup</p> : null}
        </div>
        <StatusTag tone={e.status === 'matched' ? 'good' : open ? 'warn' : 'neutral'}>{e.status === 'matched' ? 'tables set' : open ? `closes in ${countdown(new Date(closes).toISOString(), now)}` : 'closed'}</StatusTag>
      </div>
      <div className="mt-xs flex flex-wrap gap-xs">
        {e.myGroupId ? (
          <Link to={`/circles/${e.myGroupId}`} className="toy inline-flex min-h-[40px] md:min-h-[48px] tap-pad items-center rounded-pill bg-ink px-md font-semibold text-on-ink">
            Your table
          </Link>
        ) : e.joined ? (
          <>
            <span className="inline-flex min-h-[40px] md:min-h-[48px] items-center text-subhead">You are in{e.myStatus ? `, wearing ${CIRCLE_STATUS_META[e.myStatus].wear}` : ''}. Tables are set two days before.</span>
            {open && (
              <Button variant="ghost" aria-label={`Leave ${e.title}`} onClick={onLeave} disabled={busy}>
                Leave
              </Button>
            )}
          </>
        ) : open ? (
          <Button aria-label={`Join ${e.title}`} onClick={onJoin} disabled={busy || !ready}>
            Join
          </Button>
        ) : null}
      </div>
    </li>
  );
}

function CreateSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (codeError: string | null) => void }) {
  const me = useMe();
  const [title, setTitle] = useState('');
  // A new circle starts in the host's own city and area, from Profile; events staff change it for another city.
  const [city, setCity] = useState(me.data?.user.city ?? '');
  const [area, setArea] = useState(me.data?.user.area ?? '');
  useSeedOnce(me.data?.user, (u) => {
    setCity((c) => c || u.city);
    setArea((a) => a || u.area);
  });
  const [startsAt, setStartsAt] = useState('');
  const [venueHint, setVenueHint] = useState('');
  const [groupSize, setGroupSize] = useState('5');
  const [repeat, setRepeat] = useState(true);
  const [attendeeXp, setAttendeeXp] = useState('');
  const [attendeeCode, setAttendeeCode] = useState('');
  const create = useMutation({
    mutationFn: () => api.createCircle({ title, city, area, startsAt: new Date(startsAt).toISOString(), venueHint, groupSize: Number(groupSize) || 5, repeat: repeat ? 'weekly' : 'none', ...attendeeBody(attendeeXp, attendeeCode) }),
    onSuccess: (r) => {
      setTitle('');
      onDone(r.codeError);
      onClose();
    },
  });
  return (
    <Sheet open={open} onClose={onClose} title="Open a circle">
      <form
        className="flex flex-col gap-md"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && city.trim() && startsAt) create.mutate();
        }}
      >
        <label className="block">
          <span className="block text-subhead font-semibold">Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} placeholder="Wednesday creators table" className={FIELD} />
        </label>
        <div className="grid grid-cols-2 gap-xs">
          <label className="block">
            <span className="block text-subhead font-semibold">City</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} required maxLength={80} className={FIELD} />
          </label>
          <label className="block">
            <span className="block text-subhead font-semibold">Area (optional)</span>
            <input value={area} onChange={(e) => setArea(e.target.value)} maxLength={80} className={FIELD} />
          </label>
          <label className="block">
            <span className="block text-subhead font-semibold">Starts</span>
            <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={FIELD} />
          </label>
          <label className="block">
            <span className="block text-subhead font-semibold">People per table</span>
            <input type="number" inputMode="numeric" min={3} max={8} value={groupSize} onChange={(e) => setGroupSize(e.target.value)} className={FIELD} />
          </label>
        </div>
        <label className="block">
          <span className="block text-subhead font-semibold">Venue hint</span>
          <input value={venueHint} onChange={(e) => setVenueHint(e.target.value)} maxLength={200} placeholder="A cafe near the metro; each table picks the exact one" className={FIELD} />
        </label>
        <Toggle on={repeat} onChange={setRepeat} label="Every week at this time. The next one opens on its own once tables are set." />
        <AttendeeFields xp={attendeeXp} onXp={setAttendeeXp} code={attendeeCode} onCode={setAttendeeCode} one="person seated" many="people seated" note={repeat ? 'Each week’s circle keeps this xp, with a new random code.' : undefined} />
        {create.isError && <ErrorLine e={create.error instanceof Error ? create.error.message : 'Could not open it.'} />}
        <Button type="submit" size="lg" full disabled={create.isPending || attendeeProblem(attendeeXp, attendeeCode) !== null}>
          Open it
        </Button>
      </form>
    </Sheet>
  );
}

/** One table: who is at it (by alias), the plan, and the chat once it opens. */
export function CircleGroup() {
  const { id = '' } = useParams();
  const q = useAuthed(['circle-group', id], () => api.circleGroup(id));
  const now = useNow();
  const g = q.data?.group;
  const [text, setText] = useState('');
  const [venue, setVenue] = useState('');
  const [plan, setPlan] = useState('');
  const [planning, setPlanning] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  // The words go as the mutation's own, so the box is free for the next line at once; a failure puts them back if the box is still empty.
  const say = useMutation({
    mutationFn: (sent: string) => api.circleSay(id, sent),
    onMutate: () => setText(''),
    onSuccess: () => void q.refetch(),
    onError: (_e, sent) => setText((cur) => cur || sent),
  });
  // A table the server says is gone (403 or 404) is not asked again every 8 seconds.
  const lost = useRef(false);
  lost.current = q.error instanceof ApiError && (q.error.status === 403 || q.error.status === 404);
  const savePlan = useMutation({
    mutationFn: () => api.circlePlan(id, { venue, plan }),
    onSuccess: () => {
      // Back to Edit with focus on it, as Cancel and Escape do, so a save never drops focus on the page.
      setPlanning(false);
      window.requestAnimationFrame(() => document.getElementById('plan-edit')?.focus());
      void q.refetch();
    },
  });
  // The plan is edited in place in its own card (2026-11-06, no sheet): Edit fills the fields from what is saved and moves focus into
  // them, Escape or Cancel puts the card back as it was, and focus returns to Edit.
  const venueRef = useRef<HTMLInputElement>(null);
  const startPlan = () => {
    if (!g) return;
    setVenue(g.venue);
    setPlan(g.plan);
    savePlan.reset();
    setPlanning(true);
  };
  const stopPlan = () => {
    setPlanning(false);
    window.requestAnimationFrame(() => document.getElementById('plan-edit')?.focus());
  };
  useEffect(() => {
    if (planning) venueRef.current?.focus();
  }, [planning]);
  const nav = useNavigate();
  const chat = useMutation({ mutationFn: (alias: string) => api.openChat({ groupId: id, alias }), onSuccess: (r) => nav(`/bond/chats/${r.chat.id}`) });

  // The chat refreshes itself while it is open, and only while the tab is in view, so a table left in the background asks nothing.
  useEffect(() => {
    if (!g?.chatOpen) return;
    const t = window.setInterval(() => {
      if (!lost.current && document.visibilityState === 'visible') void q.refetch();
    }, 8000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g?.chatOpen, id]);
  useEffect(() => {
    // Scroll the list's own box to its newest line, never the page (scrollIntoView moves every scrolling ancestor, the window too).
    const box = endRef.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [g?.messages.length]);

  // Only when there is nothing to show or the server said so: a failed poll or refocus keeps the last good screen (React Query keeps its data).
  if (queryGone(q))
    return (
      <Screen>
        <p className="pt-lg font-semibold">{refusedRead(q.error) ? 'That table is not yours.' : errorText(q.error)}</p>
      </Screen>
    );
  // The route's own loading frame until the first read lands, never a blank page between it and the table (ux-flows-9).
  if (!g) return <RouteFallback />;
  const me = g.members.find((m) => m.isMe);

  return (
    <Screen columns={false}>
      <AppCover
        back={{ to: '/circles', label: 'Circles' }}
        eyebrow={`${g.eventTitle}, ${when(g.startsAt)}`}
        title={g.name}
        lede={
          <>
            You are <span className="font-bold text-ink">{g.myAlias}</span> here. {g.chatOpen ? 'The chat is open.' : `The chat opens in ${countdown(g.chatOpensAt, now)}, a day before you meet.`}
          </>
        }
      />

      <section className="mt-md rounded-card p-md" style={{ background: 'var(--tint-yellow)' }} aria-labelledby="show-heading">
        <h2 id="show-heading" className="text-title3">
          How to show up
        </h2>
        <dl className="mt-xs m-0 grid grid-cols-[auto_1fr] gap-x-sm gap-y-xs text-subhead">
          <dt className="font-bold">When</dt>
          <dd className="m-0">
            {when(g.startsAt)}
            {g.repeat === 'weekly' ? `, and ${weekly(g.startsAt).toLowerCase()}` : ''}
          </dd>
          <dt className="font-bold">Where</dt>
          <dd className="m-0">{g.venue || `${[g.area, g.city].filter(Boolean).join(', ')}. The exact place gets agreed in the chat.`}</dd>
          <dt className="font-bold">Wear</dt>
          <dd className="m-0">{dressCodeFor(g.myStatus)}</dd>
          <dt className="font-bold">Say</dt>
          <dd className="m-0">Ask for the table under your alias, {g.myAlias}. Aliases only, before and after.</dd>
        </dl>
      </section>

      <section className="mt-md" aria-labelledby="who-heading">
        <h2 id="who-heading" className="text-title2">
          At the table
        </h2>
        <ul className="mt-xs flex list-none flex-col gap-xs p-0 m-0">
          {g.members.map((m) => (
            <li key={m.alias} data-pillar={m.character} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
              <Avatar relationship={m.character} size={40} decorative still />
              <span className="min-w-0 flex-1">
                <span className="block text-card-title">
                  {m.alias}
                  {m.isMe ? ' (you)' : ''}
                </span>
                <span className="block text-balance text-card-note text-ink-soft">{m.interests.join(', ') || 'interests hidden'}</span>
              </span>
              {!m.isMe && (
                <button type="button" aria-label={`Chat with ${m.alias}`} onClick={() => chat.mutate(m.alias)} disabled={chat.isPending} className="toy toy-soft inline-flex min-h-[36px] md:min-h-[44px] tap-pad shrink-0 items-center rounded-pill bg-paper px-sm text-subhead font-medium">
                  Chat
                </button>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-xs m-0 text-caption text-ink-soft">Chat opens an anonymous one-to-one under Bond. Both of you keep an alias there too.</p>
        {chat.isError && <ErrorLine e={chat.error instanceof Error ? chat.error.message : 'Could not open a chat.'} className="mt-xs" />}
      </section>

      <section className="mt-md rounded-tile bg-card p-sm shadow-toy-soft" aria-labelledby="plan-heading">
        {/* The plan's words at the left and Edit at their bottom right, in line with them (the founder, 2026-11-06, as "Edit kind of
            day"); on a narrow phone Edit wraps under the words, still at the right. */}
        <div className="flex flex-wrap items-end justify-between gap-sm">
          <div className="min-w-0 flex-[1_1_220px]">
            <h2 id="plan-heading" className="m-0 text-title3">
              The plan
            </h2>
            {!planning && (
              <>
                <p className="mt-xs m-0 text-headline">{g.venue || 'Where: not decided yet'}</p>
                <p className="m-0 text-subhead text-ink-soft">{g.plan || 'Agree on the exact time and table in the chat, then write it here so everyone sees it.'}</p>
              </>
            )}
          </div>
          {!planning && (
            <div className="ml-auto -mb-sm">
              <Button id="plan-edit" variant="ghost" onClick={startPlan}>
                Edit
              </Button>
            </div>
          )}
        </div>
        {planning && (
          <form
            id="plan-form"
            className="mt-sm flex flex-col gap-md"
            onSubmit={(e) => {
              e.preventDefault();
              savePlan.mutate();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                stopPlan();
              }
            }}
          >
            <label className="block">
              <span className="block text-subhead font-semibold">Where</span>
              <input ref={venueRef} value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={200} className={FIELD} />
            </label>
            <label className="block">
              <span className="block text-subhead font-semibold">Details</span>
              <textarea value={plan} onChange={(e) => setPlan(e.target.value)} maxLength={500} rows={3} placeholder="7 pm, ask for the table under the alias Quiet Ember" className={FIELD} />
            </label>
            {savePlan.isError && <ErrorLine e={savePlan.error instanceof Error ? savePlan.error.message : 'Could not save the plan.'} />}
            <div className="flex flex-wrap gap-xs">
              <Button type="submit" variant="outline" disabled={savePlan.isPending}>
                Save for the table
              </Button>
              <Button type="button" variant="ghost" onClick={stopPlan}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>

      <MediaSection type="circle" id={g.eventId} title="Pictures and videos from this circle" />

      {q.data?.attendee && (
        <section className="mt-md" aria-labelledby="code-heading">
          <h2 id="code-heading" className="text-title2">
            Attendee code
          </h2>
          <ClaimCard
            view={q.data.attendee}
            onClaim={async (code) => {
              const r = await api.claimCircleCode(g.eventId, code);
              await q.refetch();
              return r;
            }}
          />
        </section>
      )}

      <section className="mt-md" aria-labelledby="chat-heading">
        <h2 id="chat-heading" className="text-title2">
          Chat
        </h2>
        {!g.chatOpen && (
          <div className="mt-xs rounded-card border-2 border-dashed border-line p-md text-center">
            <p className="m-0 text-headline">Opens in {countdown(g.chatOpensAt, now)}</p>
            <p className="mt-xs m-0 text-subhead text-ink-soft">{now > new Date(g.chatClosesAt).getTime() ? 'This chat has closed.' : 'Everyone gets the same day to plan, so nobody is waiting on strangers for a week.'}</p>
          </div>
        )}
        {g.chatOpen && (
          <>
            <div role="log" aria-live="polite" aria-relevant="additions" aria-label={`Table chat, ${g.name}`} tabIndex={0} className="mt-xs flex max-h-[420px] flex-col gap-xs overflow-y-auto rounded-card bg-paper p-sm">
              {g.messages.length === 0 && <p className="m-0 text-subhead text-ink-soft">Nobody has said anything yet. Suggest a place and a time.</p>}
              {g.messages.map((m) => (
                <div key={m.id} className={`max-w-[85%] rounded-card p-sm text-subhead ${m.mine ? 'self-end rounded-br-[8px] bg-ink text-on-ink' : 'self-start rounded-bl-[8px] bg-card shadow-toy-soft'}`}>
                  {!m.mine && <span className="block text-caption text-ink-mute">{m.alias}</span>}
                  {m.mine && <span className="sr-only">You: </span>}
                  <Inert text={m.body} />
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <form
              className="mt-xs flex gap-xs"
              onSubmit={(e) => {
                e.preventDefault();
                const sent = text.trim();
                if (sent) say.mutate(sent);
              }}
            >
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={`Say something as ${g.myAlias}`} aria-label="Message" enterKeyHint="send" className="min-w-0 flex-1 rounded-pill border-2 border-line bg-card px-md py-sm text-body" />
              <Button type="submit" disabled={say.isPending || !text.trim()}>
                Send
              </Button>
            </form>
            {say.isError && <ErrorLine e={say.error instanceof Error ? say.error.message : 'Could not send.'} className="mt-xs" />}
            <p className="mt-md m-0 text-caption text-ink-soft">Everyone here stays {me ? `an alias, like ${me.alias}` : 'an alias'}. There is no reveal.</p>
          </>
        )}
      </section>

    </Screen>
  );
}
