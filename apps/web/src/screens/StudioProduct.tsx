import { PRODUCT_KIND_META, productPayWays, productStatusLabel, statusesFor, type ProductInvite, type ProductStatus, type CourseDraft, type Lesson, type QuizQuestion, PUBLIC_BADGES, HONORS, FAQ_A_MAX, FAQ_Q_MAX, MAX_FAQ, type ProductFaq, type Product, money, typedCents, formatCount } from '@kreators/shared';
import { eventTime, localDateTimeValue, longDate } from '../lib/date';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../components/Button';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { MoreMenu, type MoreMenuItem } from '../components/MoreMenu';
import { Fold } from '../components/Fold';
import { Segmented } from '../components/fx/Segmented';
import { ErrorLine, errorText } from '../components/ErrorLine';
import { queryGone, refusedRead } from '../lib/queryGone';
import { MediaSection, useMediaMenuItem } from '../components/MediaSection';
import { AppCover } from '../components/AppCover';
import { BackLink } from '../components/PageHeader';
import { Busy, Skeleton, SkeletonCard } from '../components/Skeleton';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/Sheet';
import { Pager, TEN_A_PAGE, usePage } from '../components/Pager';
import { api } from '../lib/api';
import { useAuthed, useRefreshAll, useStudio } from '../lib/queries';
import { useSession } from '../lib/store';
import { FIELD, FIELD_LINE, LABEL } from '../lib/ui';
import { IconButton } from '../components/IconButton';
import { CloseButton } from '../components/CloseButton';
import { Check } from 'lucide-react';
import { StickyAction } from '../components/StickyAction';



/** Paise as the rupees a person would type: 129950 is "1299.50", 129900 is "1299". Integer maths, no float. */
const typedFromCents = (cents: number): string => {
  const c = Math.max(0, Math.round(cents));
  const rest = c % 100;
  return `${(c - rest) / 100}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
};
/** The money price typed in rupees ("1,299.50") as paise, read from its digits with `typedCents`. A price that is not a number is refused. */
const moneyPriceCents = (typed: string): number => {
  const cents = typedCents(typed);
  if (!Number.isFinite(cents) || cents < 0) throw new Error('Type the money price as a number, like 1,299.50.');
  return cents;
};

/** A client-only id for a row being edited, so removing one from the middle never hands its field to the next. Stripped before saving. */
const rowKey = (): string => crypto.randomUUID();
type FaqRow = ProductFaq & { key: string };
type IntakeRow = { key: string; text: string };
type QuizRow = QuizQuestion & { key: string; optKeys: string[] };
const quizRow = (qn: QuizQuestion): QuizRow => ({ ...qn, key: rowKey(), optKeys: qn.options.map(() => rowKey()) });

export function StudioProduct() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const opg = usePage('o');
  const bpg = usePage('b');
  const token = useSession((s) => s.token);
  // The Buyers and Bookings pagers are part of the key, so while a page turns the last answer stays on screen (never another product's).
  const q = useQuery({
    queryKey: ['studio-product', id, opg.query, bpg.query],
    queryFn: () => api.studioProduct(id, `${opg.query}&${bpg.query}`),
    enabled: Boolean(token),
    placeholderData: (prev, prevQuery) => (prevQuery?.queryKey[1] === id ? prev : undefined),
  });
  // This product's coupons and the ones for every product, a page at a time (prefix `cp`, ten by default).
  const cpg = usePage('cp', TEN_A_PAGE);
  const coupons = useAuthed(['coupons', id, cpg.query], () => api.coupons(id, cpg.query));
  const studio = useStudio();
  const refresh = useRefreshAll();
  const d = q.data;
  const p = d?.product;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pricePoints, setPricePoints] = useState('0');
  const [priceCents, setPriceCents] = useState('0');
  const [url, setUrl] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [durationMin, setDurationMin] = useState('30');
  const [capacity, setCapacity] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [cover, setCover] = useState('');
  const [pwyw, setPwyw] = useState(false);
  const [intake, setIntake] = useState<IntakeRow[]>([]);
  const [faq, setFaq] = useState<FaqRow[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [replayUrl, setReplayUrl] = useState('');
  const [replayPoints, setReplayPoints] = useState('0');
  const [bundleIds, setBundleIds] = useState<string[]>([]);
  const [lockedBody, setLockedBody] = useState('');
  const [responseDays, setResponseDays] = useState('3');
  const [leadMagnet, setLeadMagnet] = useState(false);
  const [certificate, setCertificate] = useState(false);
  const [bufferMin, setBufferMin] = useState('0');
  const [noticeHours, setNoticeHours] = useState('2');
  const [maxDaysAhead, setMaxDaysAhead] = useState('30');
  const [periodMonths, setPeriodMonths] = useState('');
  const [minPoints, setMinPoints] = useState('0');
  const [minXp, setMinXp] = useState('0');
  const [badge, setBadge] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [lesson, setLesson] = useState<Lesson | 'new' | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponOff, setCouponOff] = useState('20');

  const fill = (x: Product) => {
    setTitle(x.title);
    setDescription(x.description);
    setPricePoints(String(x.pricePoints));
    setPriceCents(typedFromCents(x.priceCents));
    setUrl(x.url ?? '');
    setStartsAt(x.startsAt ? localDateTimeValue(new Date(x.startsAt)) : '');
    setDurationMin(String(x.durationMin ?? 30));
    setCapacity(x.capacity ? String(x.capacity) : '');
    setMeetingUrl(x.meetingUrl ?? '');
    setCover(x.cover);
    setPwyw(x.pwyw);
    setIntake(x.intake.map((text) => ({ key: rowKey(), text })));
    setFaq((x.faq ?? []).map((f) => ({ ...f, key: rowKey() })));
    setReplayUrl(x.replayUrl ?? '');
    setReplayPoints(String(x.replayPoints));
    setBundleIds(x.bundleIds);
    setLockedBody(x.lockedBody);
    setResponseDays(String(x.responseDays ?? 3));
    setLeadMagnet(x.leadMagnet);
    setCertificate(x.certificate);
    setBufferMin(String(x.bufferMin));
    setNoticeHours(String(x.noticeHours));
    setMaxDaysAhead(String(x.maxDaysAhead));
    setPeriodMonths(x.periodMonths ? String(x.periodMonths) : '');
    setMinPoints(String(x.minPoints));
    setMinXp(String(x.minXp ?? 0));
    setBadge(x.badge);
  };
  // The form is filled once for each product, and again only from this page's own save: a page turn of Buyers or Bookings, or a refetch
  // after a sale or a review, brings a new copy of the product and must not wipe what the creator typed and has not saved. A copy kept from
  // an earlier visit is filled at once and, when it was old enough to be fetched again on arrival, once more by that answer, so a change
  // made elsewhere in the meantime is what the form shows and saves, never the old copy. Only that one fetch fills again; no later one does.
  const filled = useRef<{ id: string; waiting: boolean } | null>(null);
  useEffect(() => {
    if (!p) return;
    const was = filled.current;
    if (was?.id === p.id) {
      if (!was.waiting || q.isFetching || q.isPlaceholderData) return;
      filled.current = { id: p.id, waiting: false };
      fill(p);
      return;
    }
    filled.current = { id: p.id, waiting: q.isFetching && !q.isPlaceholderData };
    fill(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, q.isFetching, q.isPlaceholderData]);

  const save = useMutation({
    mutationFn: (status?: ProductStatus) =>
      api.updateProduct(id, {
        title,
        description,
        pricePoints: Number(pricePoints) || 0,
        priceCents: moneyPriceCents(priceCents),
        url: url || null,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        durationMin: Number(durationMin) || 30,
        capacity: capacity ? Number(capacity) : null,
        meetingUrl: meetingUrl || null,
        cover,
        pwyw,
        intake: intake.map((r) => r.text.trim()).filter(Boolean),
        faq: faq.map((f) => ({ q: f.q.trim(), a: f.a.trim() })).filter((f) => f.q && f.a),
        replayUrl: replayUrl || null,
        replayPoints: Number(replayPoints) || 0,
        bundleIds,
        lockedBody,
        responseDays: Number(responseDays) || 3,
        leadMagnet,
        certificate,
        bufferMin: Number(bufferMin) || 0,
        noticeHours: Number(noticeHours) || 0,
        maxDaysAhead: Number(maxDaysAhead) || 30,
        periodMonths: periodMonths ? Number(periodMonths) : null,
        minPoints: Number(minPoints) || 0,
        minXp: Number(minXp) || 0,
        badge,
        ...(status ? { status } : {}),
      }),
    // What the server kept (trimmed words, a cleaned price) goes back into the form, as the refill on [p] used to do.
    onSuccess: (r) => {
      if (r.product) fill(r.product);
      return refresh();
    },
  });
  const remove = useMutation({
    mutationFn: () => api.deleteProduct(id),
    onSuccess: () => {
      refresh();
      nav('/shop');
    },
  });
  const addCoupon = useMutation({ mutationFn: () => api.createCoupon({ code: couponCode, percentOff: Number(couponOff), productId: id }), onSuccess: () => coupons.refetch() });
  const delCoupon = useMutation({
    mutationFn: (cid: string) => api.deleteCoupon(cid),
    onSuccess: () => {
      setDroppingCoupon(null);
      coupons.refetch();
    },
  });
  // A coupon's delete asks first, with the code it is about.
  const [droppingCoupon, setDroppingCoupon] = useState<{ id: string; code: string; all: boolean } | null>(null);
  // Pictures and videos open from the More menu, so the form's Save stays the one solid button.
  const [editingMedia, setEditingMedia] = useState(false);
  const mediaItem = useMediaMenuItem('product', id, () => setEditingMedia(true));

  // A refetch that fails keeps the product on screen (queryGone); only a real refusal, or a first read with nothing to show, swaps it out.
  if (queryGone(q)) {
    const out = refusedRead(q.error);
    return (
      <Screen>
        <AppCover back={{ to: '/shop', label: 'Shop' }} title={out ? 'Not yours, or gone' : 'Could not load this'} lede={out ? 'That product is not yours or does not exist.' : errorText(q.error)} />
      </Screen>
    );
  }
  if (!p || !d) {
    // While the product loads, the way back and a placeholder, never an empty page.
    return (
      <Screen>
        <header className="pt-lg">
          <BackLink to="/shop">Shop</BackLink>
        </header>
        <Busy label="Loading the product" className="mt-md grid gap-md">
          <Skeleton className="h-[36px] w-1/3" />
          <SkeletonCard lines={6} />
        </Busy>
      </Screen>
    );
  }
  const meta = PRODUCT_KIND_META[p.kind];
  const mine = coupons.data?.coupons ?? [];
  // A private course never goes in a bundle: a bundle is sold to anyone.
  const others = (studio.data?.products ?? []).filter((x) => x.id !== id && x.kind !== 'bundle' && x.status !== 'private');
  const priced = p.kind !== 'link';
  const setIntakeAt = (key: string, v: string) => setIntake((list) => list.map((x) => (x.key === key ? { ...x, text: v } : x)));
  const more: MoreMenuItem[] = [
    ...(mediaItem ? [mediaItem] : []),
    ...(p.status === 'live' ? [{ key: 'unpublish', label: 'Unpublish', onSelect: () => save.mutate('draft'), disabled: save.isPending }] : []),
    ...(p.status === 'live' || p.status === 'private' ? [{ key: 'view', label: 'View as buyer', onSelect: () => nav(`/p/${p.id}`) }] : []),
    // Deleting for good is the last step, and only from Archived; a product people have bought stays archived (the server refuses it).
    ...(p.status === 'archived' && p.sold === 0 ? [{ key: 'delete', label: 'Delete for good', destructive: true, onSelect: () => setDeleting(true) }] : []),
  ];
  const states = statusesFor(p.kind).map((v) => ({ value: v, label: productStatusLabel(v, p.kind) }));

  return (
    <Screen>
      <AppCover
        back={{ to: '/shop', label: 'Shop' }}
        title={p.title}
        lede={`${meta.name}, ${productStatusLabel(p.status, p.kind).toLowerCase()}, ${formatCount(p.sold)} sold${p.rating ? `, rated ${p.rating}` : ''}`}
        actions={
          <>
            {p.status === 'draft' && (
              <Button variant="outline" onClick={() => save.mutate('live')} disabled={save.isPending}>
                Publish
              </Button>
            )}
            <MoreMenu items={more} label="More for this product" />
          </>
        }
      />

      <MediaSection type="product" id={p.id} trigger={null} open={editingMedia} onOpenChange={setEditingMedia} />

      <section className="mt-md rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="state-heading">
        <h2 id="state-heading" className="m-0 text-title3">
          Who can see it
        </h2>
        {/* The states span the full width in equal parts, by the room the card has: one row, or two by two for a course's four when the
            card is narrower than 23rem (the founder, 2026-11-06; `grid!` beats the capsule's inline-flex). */}
        <div className="mt-sm @container">
          <Segmented
            className={`grid! w-full grid-flow-col auto-cols-fr [&>button]:px-xs! ${states.length > 3 ? '@max-[23rem]:grid-flow-row @max-[23rem]:grid-cols-2' : ''}`}
            label="State"
            value={p.status}
            onChange={(v) => v !== p.status && !save.isPending && save.mutate(v)}
            options={states}
          />
        </div>
        <p className="mt-xs m-0 text-caption text-ink-soft">{stateLine(p.status, p.kind === 'course')}</p>
        {save.isError && <ErrorLine className="mt-xs" e={save.error} />}
        {p.kind === 'course' && p.status === 'private' && <InviteFold productId={p.id} />}
      </section>

      <form
        className="mt-md flex flex-col gap-md rounded-card bg-card p-md shadow-toy-soft"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(undefined);
        }}
      >
        <label className="block">
          <span className="block text-subhead font-semibold">Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required className={FIELD} />
          <span className="mt-xs block text-caption text-ink-soft">Buyers see it on the card and the page.</span>
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Description</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={4} className={FIELD} />
          <span className="mt-xs block text-caption text-ink-soft">Shown on the product page. Up to 2,000 characters.</span>
        </label>
        <div className="grid grid-cols-2 gap-xs">
          <label className="block">
            <span className="block text-subhead font-semibold">Emoji cover</span>
            <input value={cover} onChange={(e) => setCover(e.target.value)} maxLength={8} className={FIELD} />
            <span className="mt-xs block text-caption text-ink-soft">One emoji, shown on the card and the page.</span>
          </label>
          {priced && (
            <label className="block">
              <span className="block text-subhead font-semibold">{pwyw ? 'Minimum points' : 'Points price'}</span>
              <input type="number" inputMode="numeric" min={0} value={pricePoints} onChange={(e) => setPricePoints(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">{pwyw ? 'The least a buyer pays in points.' : 'Whole points. Zero means no points price.'}</span>
            </label>
          )}
        </div>
        {priced && (
          <label className="block">
            <span className="block text-subhead font-semibold">Money price ({money(0, p.currency).replace(/0$/, '').trim()})</span>
            <input type="text" inputMode="decimal" value={priceCents} onChange={(e) => setPriceCents(e.target.value)} placeholder="1,299.50" className={FIELD} />
            <span className="mt-xs block text-caption text-ink-soft">Type it like 1,299.50. Zero means no money price.</span>
          </label>
        )}
        {priced && (
          <p className="m-0 text-caption text-ink-soft">
            {(() => {
              const w = productPayWays({ pricePoints: Number(pricePoints) || 0, priceCents: Math.max(0, typedCents(priceCents) || 0), pwyw });
              return w.free ? 'With both prices at 0 this is free.' : w.points && w.money ? 'Buyers can pay with points or with money.' : w.money ? 'Buyers pay with money only. Set a points price above 0 to let them pay with points too.' : 'Buyers pay with points only. Add a money price to let them pay with money too.';
            })()}
          </p>
        )}
        <fieldset className="m-0 rounded-tile border-2 border-line p-sm">
          <legend className="px-xs text-subhead font-semibold">Who can buy</legend>
          <p className="m-0 text-caption text-ink-soft">Empty means anyone can. Set any mix, and only people who earned it can buy.</p>
          <div className="mt-xs grid grid-cols-2 gap-xs">
            <label className="block">
              <span className="block text-subhead font-semibold">Xp of at least</span>
              <input type="number" inputMode="numeric" min={0} value={minXp} onChange={(e) => setMinXp(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">All the xp they have earned.</span>
            </label>
            <label className="block">
              <span className="block text-subhead font-semibold">Points of at least</span>
              <input type="number" inputMode="numeric" min={0} value={minPoints} onChange={(e) => setMinPoints(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">Points they hold. None are spent.</span>
            </label>
            {/* The third field takes the whole second row, so the row is filled (the form rules, 2026-11-06). */}
            <label className="col-span-2 block">
              <span className="block text-subhead font-semibold">Holds the badge</span>
              <select value={badge} onChange={(e) => setBadge(e.target.value)} className={FIELD}>
                <option value="">Any badge or none</option>
                {PUBLIC_BADGES.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.name}
                  </option>
                ))}
                {HONORS.map((h) => (
                  <option key={h.key} value={h.key}>
                    {h.name}
                  </option>
                ))}
              </select>
              <span className="mt-xs block text-caption text-ink-soft">Only public badges and honors are listed.</span>
            </label>
          </div>
        </fieldset>
        {(p.kind === 'payment' || p.kind === 'digital' || p.kind === 'locked') && (
          <label className="flex min-h-[44px] items-center gap-sm text-subhead font-semibold">
            <input type="checkbox" checked={pwyw} onChange={(e) => setPwyw(e.target.checked)} className="size-[20px] accent-ink" />
            <span>
              Pay what you want, this price is the minimum
              <span className="block text-caption text-ink-soft">Buyers paying in points can give more, never less.</span>
            </span>
          </label>
        )}
        {p.kind === 'digital' && (
          <label className="flex min-h-[44px] items-center gap-sm text-subhead font-semibold">
            <input type="checkbox" checked={leadMagnet} onChange={(e) => setLeadMagnet(e.target.checked)} className="size-[20px] accent-ink" />
            <span>
              Capture the buyer as a lead
              <span className="block text-caption text-ink-soft">Works when the price is zero. Buyers who tick Share my email become a lead.</span>
            </span>
          </label>
        )}
        {(p.kind === 'digital' || p.kind === 'link') && (
          <label className="block">
            <span className="block text-subhead font-semibold">{p.kind === 'link' ? 'Link' : 'Download link, shown after purchase'}</span>
            <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={500} className={FIELD} placeholder="https://" />
            <span className="mt-xs block text-caption text-ink-soft">{p.kind === 'link' ? 'Where the button on your page sends people.' : 'The file buyers get, as a web link.'}</span>
          </label>
        )}
        {p.kind === 'locked' && (
          <label className="block">
            <span className="block text-subhead">The post, shown only after purchase</span>
            <textarea value={lockedBody} onChange={(e) => setLockedBody(e.target.value)} rows={8} maxLength={20000} className={FIELD} placeholder="Text, links, a video address" />
            <span className="mt-xs block text-caption text-ink-soft">Up to 20,000 characters.</span>
          </label>
        )}
        {p.kind === 'bundle' && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="text-subhead font-semibold">Products in this bundle</legend>
            {others.length === 0 && <p className="mt-xs m-0 text-subhead text-ink-soft">Make a few other products first.</p>}
            <div className="mt-xs flex flex-col gap-xs">
              {others.map((o) => {
                const on = bundleIds.includes(o.id);
                return (
                  <label key={o.id} className="flex min-h-[44px] items-center gap-sm rounded-tile bg-paper p-xs text-subhead font-semibold">
                    <input type="checkbox" checked={on} onChange={(e) => setBundleIds((list) => (e.target.checked ? [...list, o.id] : list.filter((x) => x !== o.id)))} className="size-[20px] accent-ink" />
                    <span className="min-w-0 flex-1 truncate">
                      {o.title} <span className="text-ink-soft">{PRODUCT_KIND_META[o.kind].name}, {o.pricePoints === 0 && o.priceCents > 0 ? money(o.priceCents, o.currency) : `${formatCount(o.pricePoints)} pts`}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <span className="mt-xs block text-caption text-ink-soft">Buyers get every product inside at the bundle price.</span>
          </fieldset>
        )}
        {p.kind === 'dm' && (
          <label className="block">
            <span className="block text-subhead font-semibold">Answer within this many days</span>
            <input type="number" inputMode="numeric" min={1} max={30} value={responseDays} onChange={(e) => setResponseDays(e.target.value)} className={FIELD} />
            <span className="mt-xs block text-caption text-ink-soft">Questions arrive under Shop, Priority DMs.</span>
          </label>
        )}
        {p.kind === 'event' && (
          <>
            <label className="block">
              <span className="block text-subhead font-semibold">Starts at</span>
              <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">In the time zone of this device.</span>
            </label>
            <label className="block">
              <span className="block text-subhead font-semibold">Capacity, blank for unlimited</span>
              <input type="number" inputMode="numeric" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">Sales stop once this many are sold.</span>
            </label>
            <label className="block">
              <span className="block text-subhead">Recording link, shown to ticket holders afterwards</span>
              <input value={replayUrl} onChange={(e) => setReplayUrl(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={500} className={FIELD} placeholder="https://" />
              <span className="mt-xs block text-caption text-ink-soft">A web link. Leave it empty until you have one.</span>
            </label>
            <label className="block">
              <span className="block text-subhead">Price for people who missed it, in points</span>
              <input type="number" inputMode="numeric" min={0} value={replayPoints} onChange={(e) => setReplayPoints(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">Zero means the replay is not for sale.</span>
            </label>
          </>
        )}
        {(p.kind === 'event' || p.kind === 'session') && (
          <label className="block">
            <span className="block text-subhead">Joining link, shown to ticket holders</span>
            <input value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={500} className={FIELD} placeholder="Zoom, Meet, anything" />
            <span className="mt-xs block text-caption text-ink-soft">A web link that starts with https:// or http://.</span>
          </label>
        )}
        {p.kind === 'session' && (
          <>
            <label className="block">
              <span className="block text-subhead font-semibold">Length in minutes</span>
              <input type="number" inputMode="numeric" min={5} max={600} value={durationMin} onChange={(e) => setDurationMin(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">Slots come from your availability under Shop, Bookings.</span>
            </label>
            <div className="grid grid-cols-3 gap-xs">
              <label className="block">
                <span className="block text-subhead font-semibold">Buffer, minutes</span>
                <input type="number" inputMode="numeric" min={0} max={120} step={5} value={bufferMin} onChange={(e) => setBufferMin(e.target.value)} className={FIELD} />
                <span className="mt-xs block text-caption text-ink-soft">Kept free before and after.</span>
              </label>
              <label className="block">
                <span className="block text-subhead font-semibold">Notice, hours</span>
                <input type="number" inputMode="numeric" min={0} max={720} value={noticeHours} onChange={(e) => setNoticeHours(e.target.value)} className={FIELD} />
                <span className="mt-xs block text-caption text-ink-soft">How soon someone can book.</span>
              </label>
              <label className="block">
                <span className="block text-subhead font-semibold">Book up to, days</span>
                <input type="number" inputMode="numeric" min={1} max={365} value={maxDaysAhead} onChange={(e) => setMaxDaysAhead(e.target.value)} className={FIELD} />
                <span className="mt-xs block text-caption text-ink-soft">How far ahead it opens.</span>
              </label>
            </div>
          </>
        )}
        {p.kind === 'membership' && (
          <label className="block">
            <span className="block text-subhead">Lasts this many months, blank for forever</span>
            <input type="number" inputMode="numeric" min={1} max={36} value={periodMonths} onChange={(e) => setPeriodMonths(e.target.value)} className={FIELD} placeholder="Forever" />
            <span className="mt-xs block text-caption text-ink-soft">When it runs out the member sees a Renew button and buys again.</span>
          </label>
        )}
        <fieldset className="m-0 border-0 p-0">
          <legend className="text-subhead">Questions buyers ask (shown on the page)</legend>
          <p className="mt-xs m-0 text-caption text-ink-soft">Answer the doubts that stop people buying: who it is for, what they get, how long it takes. Up to {MAX_FAQ}. Questions up to {FAQ_Q_MAX} characters, answers up to {FAQ_A_MAX}.</p>
          <div className="mt-xs flex flex-col gap-xs">
            {faq.map((f, i) => (
              <div key={f.key} className="flex flex-col gap-xs rounded-tile bg-paper p-sm">
                <input value={f.q} onChange={(e) => setFaq((list) => list.map((x) => (x.key === f.key ? { ...x, q: e.target.value } : x)))} maxLength={FAQ_Q_MAX} aria-label={`Question ${i + 1}`} placeholder="A question a buyer asks" className="rounded-tile border-2 border-line bg-card px-sm py-sm text-body" />
                <textarea value={f.a} onChange={(e) => setFaq((list) => list.map((x) => (x.key === f.key ? { ...x, a: e.target.value } : x)))} maxLength={FAQ_A_MAX} rows={3} aria-label={`Answer ${i + 1}`} placeholder="Your answer, in plain words" className="rounded-tile border-2 border-line bg-card px-sm py-sm text-body" />
                <Button variant="ghost" onClick={() => setFaq((list) => list.filter((x) => x.key !== f.key))} aria-label={`Remove question ${i + 1}`}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
          {faq.length < MAX_FAQ && (
            <Button variant="outline" className="mt-xs" full plusToX onClick={() => setFaq((list) => [...list, { key: rowKey(), q: '', a: '' }])}>
              Add a question
            </Button>
          )}
        </fieldset>
        {(p.kind === 'session' || p.kind === 'dm') && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="text-subhead">{p.kind === 'session' ? 'Questions to answer when booking' : 'Questions to answer at checkout'}</legend>
            <p className="mt-xs m-0 text-caption text-ink-soft">Up to 8 questions, each up to 200 characters.</p>
            <div className="mt-xs flex flex-col gap-xs">
              {intake.map((qn, i) => (
                <div key={qn.key} className="flex items-center gap-xs">
                  <input value={qn.text} onChange={(e) => setIntakeAt(qn.key, e.target.value)} maxLength={200} aria-label={`Question ${i + 1}`} className={`${FIELD_LINE} min-w-0 flex-1`} />
                  <Button variant="ghost" onClick={() => setIntake((list) => list.filter((x) => x.key !== qn.key))} aria-label={`Remove question ${i + 1}`}>
                    Remove
                  </Button>
                </div>
              ))}
            </div>
            {intake.length < 8 && (
              <Button variant="outline" className="mt-xs" full plusToX onClick={() => setIntake((list) => [...list, { key: rowKey(), text: '' }])}>
                Add a question
              </Button>
            )}
          </fieldset>
        )}
        {p.kind === 'course' && (
          // The box sits by the first line of its words (not the middle of three) and keeps its own 20px, never squeezed by them.
          <label className="flex min-h-[44px] items-start gap-sm text-subhead font-semibold">
            <input type="checkbox" checked={certificate} onChange={(e) => setCertificate(e.target.checked)} className="size-[20px] shrink-0 accent-ink" />
            <span>
              Issue a certificate on completion
              <span className="block text-caption text-ink-soft">Every lesson done and every gated quiz passed. Anyone can check the code at /c/code.</span>
            </span>
          </label>
        )}
        {save.isError && <ErrorLine e={save.error instanceof Error ? save.error.message : 'Could not save.'} />}
        {/* The form runs well past a phone's screen: its Save stays in reach above the tab bar (StickyAction). */}
        <StickyAction>
          <Button type="submit" full disabled={save.isPending}>
            Save
          </Button>
        </StickyAction>
      </form>

      {p.kind === 'course' && (
        <section className="mt-lg" aria-labelledby="lessons-heading">
          <h2 id="lessons-heading" className="text-title2">
            Lessons
          </h2>
          {/* Under 34rem (a phone) each button fills its own line; from there up they sit at the right, each its own width. */}
          <div className="@container mt-sm">
            <div className="flex flex-wrap justify-end gap-xs">
              <Button variant="outline" className="basis-full justify-center @min-[34rem]:basis-auto" onClick={() => setDrafting(true)}>
                Draft from notes
              </Button>
              <Button variant="outline" className="basis-full justify-center @min-[34rem]:basis-auto" onClick={() => setLesson('new')}>
                Add lesson
              </Button>
            </div>
          </div>
          <ol className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
            {d.lessons.map((l, i) => (
              <li key={l.id}>
                <button type="button" onClick={() => setLesson(l)} className="toy toy-soft flex w-full items-center gap-sm rounded-tile bg-card p-sm text-left">
                  <span className="flex size-[32px] shrink-0 items-center justify-center rounded-pill bg-r3 text-subhead font-medium text-ink-fixed" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-card-title">{l.title}</span>
                    <span className="block text-card-note text-ink-soft">
                      {l.dripDays > 0 ? `Unlocks ${l.dripDays} days after enrolling` : 'Available at once'}
                      {l.quiz.length > 0 ? `, quiz of ${l.quiz.length}${l.passScore > 0 ? `, pass at ${l.passScore}%` : ''}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {p.kind === 'membership' && (
        <section className="mt-lg flex flex-wrap-reverse items-center justify-between gap-sm rounded-card bg-card p-md shadow-toy-soft">
          <div className="min-w-0 flex-1 basis-[60%]">
            <h2 className="text-title2">Members feed</h2>
            <p className="mt-xs m-0 text-subhead text-ink-soft">Members and you can post in a feed only they can see.</p>
          </div>
          <Link to={`/community?product=${p.id}`} className="toy toy-ink inline-flex min-h-[40px] md:min-h-[48px] tap-pad items-center rounded-pill border-2 border-ink bg-card px-md font-semibold">
            Open members feed
          </Link>
        </section>
      )}

      {priced && (
        <section className="mt-lg" aria-labelledby="coupon-heading">
          <h2 id="coupon-heading" className="text-title2">
            Coupons
          </h2>
          <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
            {mine.map((c) => (
              <li key={c.id} className="flex items-center gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
                <span className="flex-1 text-headline">
                  {c.code}, {c.percentOff}% off{c.productId ? '' : ', all products'}, used {c.uses}
                  {c.maxUses ? ` of ${c.maxUses}` : ''}
                </span>
                <Button
                  variant="ghost"
                  onClick={() => {
                    delCoupon.reset();
                    setDroppingCoupon({ id: c.id, code: c.code, all: c.productId === null });
                  }}
                  aria-label={`Remove coupon ${c.code}`}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <Pager page={coupons.data?.page} prefix="cp" label="coupons" only={TEN_A_PAGE} />
          <form
            className="mt-sm flex items-end gap-xs"
            onSubmit={(e) => {
              e.preventDefault();
              if (couponCode.trim()) addCoupon.mutate();
            }}
          >
            <label className="block min-w-0 flex-1">
              <span className="block text-caption">Code</span>
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} maxLength={24} autoCapitalize="characters" autoCorrect="off" spellCheck={false} autoComplete="off" className={FIELD} placeholder="LAUNCH20" />
            </label>
            <label className="block w-[96px]">
              <span className="block text-caption">% off</span>
              <input type="number" inputMode="numeric" min={1} max={100} value={couponOff} onChange={(e) => setCouponOff(e.target.value)} className={FIELD} />
            </label>
            <Button type="submit" variant="outline" disabled={addCoupon.isPending}>
              Add
            </Button>
          </form>
          {addCoupon.isError && <ErrorLine e={addCoupon.error instanceof Error ? addCoupon.error.message : 'Could not add.'} className="mt-xs" />}
        </section>
      )}

      {(d.orders.length > 0 || d.bookings.length > 0) && (
        <section className="mt-lg" aria-labelledby="buyers-heading">
          <h2 id="buyers-heading" className="text-title2">
            {p.kind === 'event' ? 'Attendees' : p.kind === 'session' ? 'Sessions booked' : 'Buyers'}
          </h2>
          <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
            {d.orders.map((o) => (
              <li key={o.id} className="rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
                <span className="font-semibold">{o.buyerName}</span>, {o.points > 0 ? `${formatCount(o.points)} points` : `${money(o.cents, o.currency)}, ${o.status}`}
                {o.variant === 'replay' ? ', replay' : ''}
                {o.sourceLabel ? `, via ${o.sourceLabel}` : ''}, {longDate(o.createdAt)}
                {o.intake.length > 0 && (
                  <ul className="mt-xs list-none p-0 m-0 text-ink-soft">
                    {o.intake.map((a, i) => (
                      <li key={i}>
                        {p.intake[i] ? `${p.intake[i]}: ` : ''}
                        {a}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
            {d.bookings.map((b) => (
              <li key={b.id} className="rounded-tile bg-card p-sm text-subhead shadow-toy-soft">
                <span className="font-semibold">{b.buyerName}</span>, {eventTime(b.startsAt)}, {b.status}
                {b.intake.length > 0 && (
                  <ul className="mt-xs list-none p-0 m-0 text-ink-soft">
                    {b.intake.map((a, i) => (
                      <li key={i}>
                        {p.intake[i] ? `${p.intake[i]}: ` : ''}
                        {a}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          {d.orders.length > 0 && <Pager page={d.orderPage} prefix="o" label="buyers" />}
          {d.bookings.length > 0 && <Pager page={d.bookingPage} prefix="b" label="bookings" />}
        </section>
      )}

      <ConfirmDelete
        open={droppingCoupon !== null}
        title="Delete this coupon?"
        body={`${droppingCoupon?.code ?? ''}${droppingCoupon?.all ? ', on all your products' : ''}. Buyers can no longer use it. This cannot be undone.`}
        pending={delCoupon.isPending}
        failed={delCoupon.isError}
        onYes={() => droppingCoupon && delCoupon.mutate(droppingCoupon.id)}
        onClose={() => setDroppingCoupon(null)}
      />
      <ConfirmDelete
        open={deleting}
        title={`Delete ${p.title} for good?`}
        body={`It goes for good, with its ${p.kind === 'course' ? 'lessons, ' : ''}reviews and invites. This cannot be undone.`}
        yes="Yes, delete it for good"
        pending={remove.isPending}
        failed={remove.isError}
        error={remove.isError ? errorText(remove.error) : undefined}
        onYes={() => remove.mutate()}
        onClose={() => setDeleting(false)}
      />

      <LessonSheet productId={id} lesson={lesson} onClose={() => setLesson(null)} onSaved={() => q.refetch()} />
      {p.kind === 'course' && <DraftSheet productId={id} title={p.title} open={drafting} onClose={() => setDrafting(false)} onSaved={() => q.refetch()} />}
    </Screen>
  );
}

/** One plain line for what the picked state means. */
function stateLine(status: ProductStatus, course: boolean): string {
  if (status === 'draft') return 'Only you can see it. Nobody can buy it yet.';
  if (status === 'private') return 'Only the people you invite can see it and enrol.';
  if (status === 'live') return course ? 'Anyone can find it and enrol.' : 'Anyone can find it and buy it.';
  return 'Hidden from everyone, and nobody new can buy it. Buyers keep what they have.';
}

/** The invite list of a private course: one field (email, @username or friend code) and the people asked, each removed only after a yes. */
function InviteFold({ productId }: { productId: string }) {
  const pg = usePage('i');
  const list = useAuthed(['product-invites', productId, pg.query], () => api.productInvites(productId, pg.query));
  const [who, setWho] = useState('');
  const [said, setSaid] = useState('');
  const [removing, setRemoving] = useState<ProductInvite | null>(null);
  const [open, setOpen] = useState(false);
  const invite = useMutation({
    mutationFn: () => api.inviteToProduct(productId, who.trim()),
    onSuccess: (r) => {
      setSaid(r.already ? `${r.invite?.name ?? 'They'} was already invited.` : `Invited ${r.invite?.name ?? 'them'}. They got a note in their inbox.`);
      setWho('');
      list.refetch();
    },
  });
  const uninvite = useMutation({
    mutationFn: (userId: string) => api.uninviteFromProduct(productId, userId),
    onSuccess: () => {
      setRemoving(null);
      list.refetch();
    },
  });
  const invites = list.data?.invites ?? [];
  return (
    <Fold className="mt-sm" adds title="Invite people" open={open} onOpenChange={setOpen}>
      {/* The small-input card of the design rules: the label, a quiet example, then the field with its tick and a cross that folds it. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaid('');
          if (who.trim()) invite.mutate();
        }}
      >
        <label htmlFor={`invite-${productId}`} className={LABEL}>
          Email, @username or friend code
        </label>
        <p className="m-0 text-caption text-ink-soft">Like asha@example.com, @asha or their 8-character code.</p>
        <div className="mt-xs flex items-center gap-xs">
          <input
            id={`invite-${productId}`}
            value={who}
            onChange={(e) => setWho(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
              }
            }}
            maxLength={120}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={`${FIELD_LINE} min-w-0 flex-1`}
          />
          <IconButton
            icon={Check}
            label="Invite them"
            tip="br"
            onClick={() => {
              setSaid('');
              if (who.trim()) invite.mutate();
            }}
            disabled={invite.isPending || !who.trim()}
          />
          <CloseButton onClick={() => setOpen(false)} label="Close" />
        </div>
      </form>
      {invite.isError && <ErrorLine className="mt-xs" e={invite.error} />}
      {said && (
        <p role="status" className="mt-xs m-0 text-subhead">
          {said}
        </p>
      )}
      {invites.length > 0 && (
        <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
          {invites.map((i) => (
            <li key={i.userId} className="flex flex-wrap-reverse items-center justify-between gap-xs rounded-tile bg-paper p-xs pl-sm">
              <span className="min-w-0 text-subhead">
                <span className="font-semibold">{i.name}</span>
                {i.handle ? <span className="text-ink-soft"> @{i.handle}</span> : null}
              </span>
              <Button variant="outline" onClick={() => setRemoving(i)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      {list.data && <Pager page={list.data.page} prefix="i" label="invites" />}
      <ConfirmDelete
        open={removing !== null}
        title={`Remove ${removing?.name ?? 'them'}?`}
        body="They can no longer see this course or enrol. If they already enrolled, they keep what they have."
        yes="Yes, remove them"
        pending={uninvite.isPending}
        failed={uninvite.isError}
        onYes={() => removing && uninvite.mutate(removing.userId)}
        onClose={() => setRemoving(null)}
      />
    </Fold>
  );
}

/** Turn pasted notes, a transcript or an outline into draft lessons. Nothing is published; lessons land on the course to edit. */
function DraftSheet({ productId, title, open, onClose, onSaved }: { productId: string; title: string; open: boolean; onClose: () => void; onSaved: () => void }) {
  const [source, setSource] = useState('');
  const preview = useMutation({ mutationFn: () => api.draftCourse({ source, title }) });
  const draft: CourseDraft | undefined = preview.data?.draft;
  const save = useMutation({
    mutationFn: () => api.saveDraft(productId, draft?.lessons ?? []),
    onSuccess: () => {
      preview.reset();
      setSource('');
      onSaved();
      onClose();
    },
  });
  return (
    <Sheet open={open} onClose={onClose} title="Draft lessons from your notes">
      <div className="flex flex-col gap-md">
        <label className="block">
          <span className="block text-subhead">Your notes, a transcript, or an outline</span>
          <textarea value={source} onChange={(e) => setSource(e.target.value)} rows={8} maxLength={20000} className={FIELD} placeholder={'# Lesson one\nWhat it covers, in a few lines.\nWhich cut keeps the energy up?\n- Cut on action *\n- Cut at random'} />
          <span className="mt-xs block text-caption text-ink-soft">Lessons and quizzes are written from your notes, or read from an outline.</span>
        </label>
        <Fold title="How an outline reads">
          <ul className="m-0 flex list-disc flex-col gap-xs pl-md text-caption text-ink-soft">
            <li>A line starting with # is a lesson.</li>
            <li>A line ending with ? is a question.</li>
            <li>Lines starting with - are its options, and * marks the right one.</li>
          </ul>
        </Fold>
        <Button variant="outline" onClick={() => preview.mutate()} disabled={preview.isPending || source.trim().length < 20}>
          {preview.isPending ? 'Drafting' : 'Preview draft'}
        </Button>
        {preview.isError && <ErrorLine e={preview.error instanceof Error ? preview.error.message : 'Could not draft that.'} />}
        {draft && (
          <>
            <p className="m-0 text-subhead font-semibold">
              {draft.lessons.length} {draft.lessons.length === 1 ? 'lesson' : 'lessons'}, {draft.source === 'ai' ? 'written by AI from your notes' : 'parsed from your outline'}
              {preview.data && !preview.data.aiAvailable && draft.source === 'outline' ? '. No AI on this server, so headings and questions came straight from the text.' : '.'}
            </p>
            <ol className="m-0 flex list-none flex-col gap-xs p-0">
              {draft.lessons.map((l, i) => (
                <li key={i} className="rounded-tile bg-paper p-sm">
                  <p className="m-0 text-card-title">
                    {i + 1}. {l.title}
                  </p>
                  <p className="mt-xs m-0 text-card-note text-ink-soft">
                    {l.body ? `${l.body.slice(0, 140)}${l.body.length > 140 ? '…' : ''}` : 'No text yet.'}
                    {l.quiz.length > 0 ? ` Quiz of ${l.quiz.length}.` : ''}
                  </p>
                </li>
              ))}
            </ol>
            {save.isError && <ErrorLine e={save.error instanceof Error ? save.error.message : 'Could not add them.'} />}
            <Button size="lg" full onClick={() => save.mutate()} disabled={save.isPending || draft.lessons.length === 0}>
              Add to course
            </Button>
          </>
        )}
      </div>
    </Sheet>
  );
}

const blankQuestion = (): QuizQuestion => ({ q: '', options: ['', ''], answer: 0 });

function LessonSheet({ productId, lesson, onClose, onSaved }: { productId: string; lesson: Lesson | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const existing = lesson && lesson !== 'new' ? lesson : null;
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [drip, setDrip] = useState('0');
  const [quiz, setQuiz] = useState<QuizRow[]>([]);
  const [passScore, setPassScore] = useState('0');
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    setTitle(existing?.title ?? '');
    setBody(existing?.body ?? '');
    setVideoUrl(existing?.videoUrl ?? '');
    setDrip(String(existing?.dripDays ?? 0));
    setQuiz((existing?.quiz ?? []).map(quizRow));
    setDeleting(false);
    setPassScore(String(existing?.passScore ?? 0));
  }, [lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  const cleanQuiz = quiz.map(({ key: _key, optKeys: _optKeys, ...qn }) => ({ ...qn, q: qn.q.trim(), options: qn.options.map((o) => o.trim()) })).filter((qn) => qn.q && qn.options.filter(Boolean).length >= 2);
  const payload = { title, body, videoUrl: videoUrl || null, dripDays: Number(drip) || 0, quiz: cleanQuiz, passScore: Number(passScore) || 0 };
  const save = useMutation({
    mutationFn: () => (existing ? api.updateLesson(existing.id, payload) : api.createLesson(productId, payload)),
    onSuccess: () => {
      onSaved();
      onClose();
    },
  });
  const remove = useMutation({
    mutationFn: () => api.deleteLesson(existing!.id),
    onSuccess: () => {
      onSaved();
      onClose();
    },
  });
  const setQ = (i: number, patch: Partial<QuizRow>) => setQuiz((list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setOpt = (i: number, k: number, v: string) => setQ(i, { options: (quiz[i]?.options ?? []).map((o, m) => (m === k ? v : o)) });
  return (
    <Sheet open={lesson !== null} onClose={onClose} title={existing ? 'Edit lesson' : 'New lesson'}>
      <form
        className="flex flex-col gap-md"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) save.mutate();
        }}
      >
        <label className="block">
          <span className="block text-subhead font-semibold">Title</span>
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} required className={FIELD} />
          <span className="mt-xs block text-caption text-ink-soft">Up to 140 characters.</span>
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Lesson text</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={20000} className={FIELD} />
          <span className="mt-xs block text-caption text-ink-soft">Plain text, shown with the lesson.</span>
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Video link</span>
          <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={500} className={FIELD} placeholder="Optional" />
          <span className="mt-xs block text-caption text-ink-soft">A web link. Learners open it from the lesson.</span>
        </label>
        <label className="block">
          <span className="block text-subhead">Drip: unlock this many days after enrolling</span>
          <input type="number" inputMode="numeric" min={0} max={365} value={drip} onChange={(e) => setDrip(e.target.value)} className={FIELD} />
          <span className="mt-xs block text-caption text-ink-soft">Zero opens it the day they enrol.</span>
        </label>

        <fieldset className="m-0 border-0 p-0">
          <legend className="text-subhead font-semibold">Quiz</legend>
          <p className="mt-xs m-0 text-caption text-ink-soft">Multiple choice. Mark the right option. Passing marks the lesson done.</p>
          <ol className="mt-xs flex list-none flex-col gap-sm p-0 m-0">
            {quiz.map((qn, i) => (
              <li key={qn.key} className="rounded-tile bg-paper p-sm">
                <label className="block">
                  <span className="block text-caption">Question {i + 1}</span>
                  <input value={qn.q} onChange={(e) => setQ(i, { q: e.target.value })} maxLength={300} className={FIELD} />
                  <span className="mt-xs block text-caption text-ink-soft">Then mark the right option below.</span>
                </label>
                <div className="mt-xs flex flex-col gap-xs" role="radiogroup" aria-label={`Right answer for question ${i + 1}`}>
                  {qn.options.map((o, k) => (
                    <div key={qn.optKeys[k] ?? k} className="flex items-center gap-xs">
                      <input type="radio" name={`q-${i}`} checked={qn.answer === k} onChange={() => setQ(i, { answer: k })} aria-label={`Option ${k + 1} is right`} className="size-[20px] accent-ink" />
                      <input value={o} onChange={(e) => setOpt(i, k, e.target.value)} maxLength={200} placeholder={`Option ${k + 1}`} aria-label={`Option ${k + 1}`} className="min-w-0 flex-1 rounded-tile border-2 border-line bg-card px-sm py-sm text-body" />
                      {qn.options.length > 2 && (
                        <Button variant="ghost" aria-label={`Remove option ${k + 1}`} onClick={() => setQ(i, { options: qn.options.filter((_, m) => m !== k), optKeys: qn.optKeys.filter((_, m) => m !== k), answer: qn.answer >= k && qn.answer > 0 ? qn.answer - 1 : qn.answer })}>
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-xs flex flex-wrap gap-xs">
                  {qn.options.length < 6 && (
                    <Button variant="outline" onClick={() => setQ(i, { options: [...qn.options, ''], optKeys: [...qn.optKeys, rowKey()] })}>
                      Add option
                    </Button>
                  )}
                  <Button variant="ghost" onClick={() => setQuiz((list) => list.filter((_, j) => j !== i))}>
                    Remove question
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          {quiz.length < 20 && (
            <Button variant="outline" className="mt-xs" full plusToX onClick={() => setQuiz((list) => [...list, quizRow(blankQuestion())])}>
              Add a question
            </Button>
          )}
          {quiz.length > 0 && (
            <label className="mt-sm block">
              <span className="block text-subhead">Percent needed to pass, zero for no gate</span>
              <input type="number" inputMode="numeric" min={0} max={100} value={passScore} onChange={(e) => setPassScore(e.target.value)} className={FIELD} />
              <span className="mt-xs block text-caption text-ink-soft">A whole number from 0 to 100.</span>
            </label>
          )}
        </fieldset>

        {save.isError && <ErrorLine e={save.error instanceof Error ? save.error.message : 'Could not save.'} />}
        {/* The main Save takes the width and Delete lesson sits at its right on the same line (2026-11-06, the form rules). */}
        <StickyAction className="flex gap-xs">
          <Button type="submit" size="lg" className="min-w-0 flex-1" disabled={save.isPending || !title.trim()}>
            {existing ? 'Save lesson' : 'Add lesson'}
          </Button>
          {existing && (
            <button type="button" disabled={remove.isPending} onClick={() => setDeleting(true)} className="toy inline-flex min-h-[40px] md:min-h-[48px] tap-pad items-center justify-center rounded-pill border-2 border-r1/40 bg-transparent px-md text-headline text-r1 hover:bg-r1/10 disabled:opacity-50">
              Delete lesson
            </button>
          )}
        </StickyAction>
      </form>
      <ConfirmDelete open={deleting} title="Delete this lesson?" body={`"${existing?.title ?? ''}". Its text and quiz go. This cannot be undone.`} pending={remove.isPending} failed={remove.isError} onYes={() => remove.mutate()} onClose={() => setDeleting(false)} />
    </Sheet>
  );
}
