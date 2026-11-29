import { PRODUCT_KIND_META, productHasOwnCover, productPayWays, productStatusLabel, unlockAt, type DiscountCheck, money, formatCount } from '@kreators/shared';
import { dateTime } from '../lib/date';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { AppIcon } from '../components/AppIcon';
import { Button } from '../components/Button';
import { DiscountField } from '../components/DiscountField';
import { LockedButton } from '../components/LockedButton';
import { MediaSection } from '../components/MediaSection';
import { TrustBadge } from '../components/TrustBadge';
import { useCelebrate } from '../components/Celebration';
import { BackLink } from '../components/PageHeader';
import { Screen } from '../components/Screen';
import { ApiError, api, errorText, publicApi } from '../lib/api';
import { useMe, useRefreshAll } from '../lib/queries';
import { storedRef, useSession } from '../lib/store';
import { Stars } from '../components/Stars';
import { FIELD } from '../lib/ui';
import { Fold } from '../components/Fold';
import { loadRazorpay } from '../lib/razorpay';
import { clipDescription, pageTitle, usePageMeta } from '../lib/usePageMeta';
import { ErrorLine } from '../components/ErrorLine';
import { useNoIndex } from '../lib/useNoIndex';
import { ConfirmSpend } from '../components/ConfirmSpend';
import { queryGone, refusedRead } from '../lib/queryGone';
import { SkeletonList } from '../components/Skeleton';

export function ProductPage() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const token = useSession((s) => s.token);
  const me = useMe();
  const refresh = useRefreshAll();
  const celebrate = useCelebrate();
  const q = useQuery({ queryKey: ['product', id, token], queryFn: () => api.publicProduct(id) });
  const config = useQuery({ queryKey: ['payments-config'], queryFn: publicApi.config, staleTime: 60_000 });
  // A product the server says is not there (a draft, a private course, one taken down) asks not to be listed; a passing failure never does.
  useNoIndex(q.error instanceof ApiError && q.error.status === 404);
  const [coupon, setCoupon] = useState('');
  // A discount code from the team. The server prices it again at checkout; this is what the person is shown.
  const [discount, setDiscount] = useState<DiscountCheck | null>(null);
  const [offer, setOffer] = useState('');
  const [question, setQuestion] = useState('');
  // A free lead magnet asks before the buyer's email goes to the creator (2026-11-29): off until they tick it.
  const [shareEmail, setShareEmail] = useState(false);
  const [intake, setIntake] = useState<string[]>([]);
  const [pendingOrder, setPendingOrder] = useState<string | null>(null);
  // An order whose payment window was closed before it said it was paid (a UPI app can pay first): asked about quietly, so the buy
  // buttons stay free for someone who closed it by mistake.
  const [quietOrder, setQuietOrder] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // A spend of points asks once more in a sheet; which spend is kept apart so the sheet keeps its words while it slides away.
  const [spendOpen, setSpendOpen] = useState(false);
  const [spendReplay, setSpendReplay] = useState(false);
  const params = new URLSearchParams(loc.search);
  const src = params.get('src');
  const click = params.get('click');
  const d = q.data;
  const p = d?.product;
  // A live product names itself in the tab and for search, and its canonical drops ?src= and ?click=, so every tracked tap is one page.
  // A draft, private or archived one (its owner or an admin can open it) keeps the shell's words, as a private profile does.
  usePageMeta(
    null,
    p && p.status === 'live'
      ? {
          title: pageTitle(`${p.title} by ${p.ownerName}`),
          description: clipDescription(p.description.trim() || `${p.title}, by ${p.ownerName} on kreators.app.`),
          canonical: `/p/${encodeURIComponent(id)}`,
        }
      : undefined,
  );
  const meta = p ? PRODUCT_KIND_META[p.kind] : null;
  const points = me.data?.user.points ?? 0;
  const isPast = Boolean(p?.startsAt && new Date(p.startsAt).getTime() < Date.now());
  const replayForSale = Boolean(p && p.kind === 'event' && isPast && p.replayPoints > 0);
  const needsIntake = Boolean(p && p.kind !== 'session' && p.intake.length > 0);
  const price = p ? (p.pwyw ? Math.max(p.pricePoints, Number(offer) || 0) : p.pricePoints) : 0;
  const live = config.data?.mode === 'razorpay';
  // Not every product takes points: the buy box offers only the ways this one can be paid for.
  const ways = productPayWays({ pricePoints: p?.pricePoints ?? 0, priceCents: p?.priceCents ?? 0, pwyw: Boolean(p?.pwyw) });

  const finish = async () => {
    await refresh();
    q.refetch();
    celebrate({ title: 'It is yours', color: '#FACC15' });
    nav(`/library/${id}`);
  };

  // While the provider confirms a money order, ask every three seconds for up to two minutes.
  useEffect(() => {
    if (!pendingOrder) return;
    let ticks = 0;
    const t = window.setInterval(async () => {
      ticks += 1;
      try {
        const r = await api.order(pendingOrder);
        if (r.order.status === 'paid') {
          window.clearInterval(t);
          setPendingOrder(null);
          await finish();
        } else if (r.order.status === 'failed' || r.order.status === 'expired') {
          window.clearInterval(t);
          setPendingOrder(null);
          setMessage(r.order.status === 'failed' ? 'The payment did not go through. Nothing was charged; try again when you are ready.' : 'That payment window expired. Try again when you are ready.');
        } else if (ticks >= 40) {
          window.clearInterval(t);
          setPendingOrder(null);
          setMessage('Still waiting for the bank. If you paid, it will appear under My purchases within a few minutes.');
        }
      } catch {
        // Keep polling; a blip is not a failure.
      }
    }, 3000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOrder]);

  // After the window was closed, ask the same way for up to two minutes; a paid order finishes, anything else leaves the closed line as it is.
  // An answer that lands after the page has gone does nothing.
  useEffect(() => {
    if (!quietOrder) return;
    let ticks = 0;
    let alive = true;
    const t = window.setInterval(async () => {
      ticks += 1;
      try {
        const r = await api.order(quietOrder);
        if (!alive) return;
        if (r.order.status === 'paid') {
          window.clearInterval(t);
          setQuietOrder(null);
          await finish();
          return;
        }
        if (r.order.status === 'failed' || r.order.status === 'expired') {
          window.clearInterval(t);
          setQuietOrder(null);
          return;
        }
      } catch {
        // A blip is not a failure; the cap below still ends it.
      }
      if (alive && ticks >= 40) {
        window.clearInterval(t);
        setQuietOrder(null);
      }
    }, 3000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quietOrder]);

  const buy = useMutation({
    mutationFn: ({ pay, replay }: { pay: 'points' | 'money'; replay?: boolean }) =>
      api.checkout(id, {
        coupon: coupon || undefined,
        // The code goes only on the way of paying it takes something off: a percent takes points off, a fixed amount takes money off.
        discountCode: discount && ((pay === 'money' && discount.offCents > 0) || (pay === 'points' && discount.offPoints > 0)) ? discount.code : undefined,
        affiliate: storedRef(),
        pay,
        points: p?.pwyw ? price : undefined,
        question: p?.kind === 'dm' ? question : undefined,
        intake: needsIntake ? intake : undefined,
        replay,
        click,
        src,
        shareEmail: p?.leadMagnet && shareEmail ? true : undefined,
      }),
    onMutate: () => setQuietOrder(null),
    onSuccess: async (r) => {
      setMessage(null);
      if (r.payment && r.payment.mode === 'razorpay' && r.payment.providerOrderId && r.payment.keyId) {
        const orderId = r.order.id;
        let confirming = false;
        try {
          await loadRazorpay();
          if (!window.Razorpay) throw new Error('Could not load the payment window.');
          new window.Razorpay({
            key: r.payment.keyId,
            amount: r.payment.amountCents,
            currency: r.payment.currency,
            order_id: r.payment.providerOrderId,
            name: 'kreators.app',
            description: p?.title ?? 'Purchase',
            handler: () => {
              confirming = true;
              setQuietOrder(null);
              setMessage('Confirming your payment');
              setPendingOrder(orderId);
            },
            modal: {
              ondismiss: () => {
                // Once the window said it was paid the poll above has the order, so a close after that never starts a second one.
                if (confirming) return;
                setMessage('Payment window closed. If you paid, this page will update in a moment.');
                setQuietOrder(orderId);
              },
            },
          }).open();
        } catch (e) {
          setMessage(e instanceof Error ? e.message : 'Could not open the payment window.');
        }
        return;
      }
      await finish();
    },
  });

  const ready = (p?.kind !== 'dm' || question.trim().length > 0) && (!needsIntake || intake.filter((a) => a.trim()).length >= (p?.intake.length ?? 0)) && (!p?.pwyw || price >= (p?.pricePoints ?? 0));
  const payPoints = discount && discount.offPoints > 0 ? discount.payPoints : price;
  const buyLabel = (label: string) => (p?.pricePoints === 0 && !p?.pwyw ? `${label} for free` : payPoints === 0 ? `${label} for free` : `${label} for ${formatCount(payPoints)} points`);
  const busy = buy.isPending || pendingOrder !== null;
  const payCents = p ? (discount && discount.offCents > 0 ? discount.payCents : p.priceCents) : 0;
  const moneyLabel = p ? money(payCents, p.currency) : '';
  // A refetch that fails keeps the page it drew; a real refusal, or a first read that failed, shows the line instead.
  const gone = queryGone(q);
  // Points are asked about once more before they move; a free product or a free replay stays one tap, and so does paying money.
  const askSpend = (replay: boolean) => {
    const cost = replay ? (p?.replayPoints ?? 0) : payPoints;
    if (cost > 0) {
      setSpendReplay(replay);
      setSpendOpen(true);
    } else buy.mutate(replay ? { pay: 'points', replay: true } : { pay: 'points' });
  };

  return (
    <Screen tabs={false}>
      <header className="pt-lg">
        <BackLink to={p?.ownerHandle ? `/u/${p.ownerHandle}` : token ? '/apps' : '/'}>{p?.ownerName ?? 'Back'}</BackLink>
      </header>
      {q.isPending && <SkeletonList className="mt-md" count={2} lines={3} label="Loading" />}
      {gone && <p className="mt-md font-semibold">{refusedRead(q.error) ? 'That product is not available.' : errorText(q.error)}</p>}
      {p && meta && !gone && (
        <>
          <div className="mt-md rounded-card bg-card p-md shadow-toy-soft">
            <span className="block text-[48px] leading-none" aria-hidden="true">
              {productHasOwnCover(p.kind, p.cover) ? p.cover : <AppIcon name={meta.icon} size={48} />}
            </span>
            <p className="mt-sm m-0 text-subhead text-ink-soft">
              {meta.name} by {p.ownerName}
              {p.rating ? `, rated ${p.rating} by buyers` : ''}
            </p>
            <h1 className="text-large-title [overflow-wrap:anywhere]">{p.title}</h1>
            {/* The state note on the left and Edit in Studio at its bottom right, in line with it (the founder, 2026-11-06, like "Edit kind
                of day"); on a narrow phone the link wraps under the note, still at the right. */}
            {(p.status !== 'live' || d.canEdit) && (
              <div className="mt-xs flex flex-wrap items-end justify-between gap-x-sm">
                {p.status !== 'live' && (
                  <p className="m-0 min-w-0 flex-[1_1_240px] rounded-tile bg-paper px-sm py-xs text-subhead text-ink-soft">
                    {stateNote(p.status, d.canEdit)}
                  </p>
                )}
                {d.canEdit && (
                  <Link to={`/shop/products/${p.id}`} className={`inline-flex min-h-[44px] items-center text-subhead font-semibold underline ${p.status !== 'live' ? 'ml-auto' : ''}`}>
                    Edit in Studio
                  </Link>
                )}
              </div>
            )}
            {/* Top-aligned: the badge now folds out its breakdown under itself, and the caption stays level with the badge's line. */}
            <div className="mt-xs flex flex-wrap items-start gap-xs">
              <TrustBadge trust={d.seller.trust} size="sm" />
              <span className="text-caption text-ink-soft">The seller's trust, from what they earned here.</span>
            </div>
            {(d.unlock.minPoints > 0 || d.unlock.minXp > 0 || d.unlock.badge) && (
              <p className={`mt-sm m-0 rounded-tile px-sm py-xs text-subhead font-semibold ${d.unlock.ok ? 'bg-paper text-ink-soft' : 'bg-r1/15'}`}>
                {d.unlock.ok ? `For people who earned it. ${unlockAt(d.unlock)}. You have it.` : `${unlockAt(d.unlock)}. ${d.unlock.why}`}
              </p>
            )}
            {p.description && <p className="mt-sm m-0 whitespace-pre-wrap text-prose">{p.description}</p>}
            <ul className="mt-md flex list-none flex-col gap-xs p-0 m-0 text-subhead font-semibold">
              {p.kind === 'course' && <li>{d.lessonCount} lessons{p.certificate ? ', with a certificate at the end' : ''}</li>}
              {p.kind === 'event' && p.startsAt && <li>{dateTime(p.startsAt)}</li>}
              {p.kind === 'event' && p.capacity && (
                <li>
                  {Math.max(0, p.capacity - p.sold)} of {p.capacity} seats left
                </li>
              )}
              {p.kind === 'session' && <li>{p.durationMin} minutes, booked from the creator's availability after purchase</li>}
              {p.kind === 'membership' && <li>Access to a members-only feed{p.periodMonths ? `, for ${p.periodMonths} ${p.periodMonths === 1 ? 'month' : 'months'} per purchase` : ''}</li>}
              {p.kind === 'bundle' && <li>Includes {p.bundleIds.length} products</li>}
              {p.kind === 'locked' && <li>One post, shown to you after purchase</li>}
              {p.kind === 'dm' && <li>A written answer within {p.responseDays ?? 3} days</li>}
              {p.kind === 'payment' && <li>{p.pwyw ? `Pay what you want, from ${formatCount(p.pricePoints)} points` : 'A one-off payment'}</li>}
              {p.pwyw && p.kind !== 'payment' && <li>Pay what you want, from {formatCount(p.pricePoints)} points</li>}
              <li>{formatCount(p.sold)} {p.sold === 1 ? 'person has' : 'people have'} this</li>
            </ul>
          </div>

          <MediaSection type="product" id={p.id} />

          {d.owned ? (
            <Link to={`/library/${p.id}`} className="toy mt-md flex min-h-[48px] md:min-h-[56px] items-center justify-center rounded-pill bg-ink px-md text-headline text-on-ink">
              Open in my purchases
            </Link>
          ) : p.status === 'draft' || p.status === 'archived' ? (
            <p className="mt-md m-0 text-subhead text-ink-soft">{productStatusLabel(p.status, p.kind)}: nobody can buy it right now.</p>
          ) : !token ? (
            <Link to={`/signin?next=${encodeURIComponent(`${loc.pathname}${loc.search}`)}`} className="toy mt-md flex min-h-[48px] md:min-h-[56px] items-center justify-center rounded-pill bg-ink px-md text-headline text-on-ink">
              Join to {meta.buy.toLowerCase()}
            </Link>
          ) : (
            <section className="mt-md rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="buy-heading">
              <h2 id="buy-heading" className="text-title2">
                {replayForSale ? 'This event has happened' : meta.buy}
              </h2>
              {replayForSale && <p className="mt-xs m-0 text-subhead text-ink-soft">The recording is for sale. Ticket holders already have it in their purchases.</p>}
              {p.pwyw && !replayForSale && (
                <label className="mt-sm block">
                  <span className="block text-subhead">What you want to pay, in points</span>
                  <input type="number" inputMode="numeric" min={p.pricePoints} value={offer} onChange={(e) => setOffer(e.target.value)} placeholder={String(p.pricePoints)} className={FIELD} />
                  <span className="mt-xs block text-caption text-ink-soft">At least {formatCount(p.pricePoints)}.</span>
                </label>
              )}
              {p.kind === 'dm' && (
                <label className="mt-sm block">
                  <span className="block text-subhead font-semibold">Your question</span>
                  <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={4} maxLength={2000} required className={FIELD} placeholder="Be specific. You get one written answer." />
                </label>
              )}
              {needsIntake &&
                p.intake.map((qn, i) => (
                  <label key={i} className="mt-sm block">
                    <span className="block text-subhead font-semibold">{qn}</span>
                    <input value={intake[i] ?? ''} onChange={(e) => setIntake((list) => p.intake.map((_, j) => (j === i ? e.target.value : (list[j] ?? ''))))} maxLength={500} required className={FIELD} />
                  </label>
                ))}
              {!replayForSale && (
                <label className="mt-sm block">
                  <span className="block text-subhead font-semibold">Creator coupon</span>
                  <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Optional" autoCapitalize="characters" autoCorrect="off" spellCheck={false} autoComplete="off" maxLength={24} className={FIELD} />
                </label>
              )}
              {!replayForSale && d.unlock.ok && (p.pricePoints > 0 || p.priceCents > 0) && (
                <DiscountField
                  className="mt-sm"
                  area="product"
                  itemId={p.id}
                  points={p.pwyw ? price : undefined}
                  value={discount?.code ?? ''}
                  check={discount}
                  onChange={(_code, c) => setDiscount(c)}
                />
              )}
              {p.leadMagnet && p.pricePoints === 0 && p.priceCents === 0 && !replayForSale && (
                <label className="mt-sm flex min-h-[44px] cursor-pointer items-center gap-sm text-subhead font-semibold">
                  <input type="checkbox" checked={shareEmail} onChange={(e) => setShareEmail(e.target.checked)} className="size-[20px] accent-ink" />
                  <span>
                    Share my email with {p.ownerName}
                    <span className="block text-caption text-ink-soft">So they can write to you. You get it either way.</span>
                  </span>
                </label>
              )}
              {buy.isError && <ErrorLine e={buy.error instanceof Error ? buy.error.message : 'Could not complete that.'} className="mt-sm" />}
              {message && (
                <p role="status" className="mt-sm m-0 rounded-tile bg-paper p-sm text-subhead">
                  {message}
                  {pendingOrder ? '…' : ''}
                </p>
              )}
              {replayForSale ? (
                <Button full size="lg" className="mt-md" onClick={() => askSpend(true)} disabled={busy}>
                  Buy the replay for {formatCount(p.replayPoints)} points
                </Button>
              ) : !d.unlock.ok ? (
                <LockedButton unlock={d.unlock} className="mt-md" />
              ) : ways.points ? (
                <Button full size="lg" className="mt-md" onClick={() => askSpend(false)} disabled={busy || !ready}>
                  {buyLabel(meta.buy)}
                </Button>
              ) : null}
              {(ways.points || replayForSale) && <p className="mt-xs m-0 text-center text-caption text-ink-soft">You have {formatCount(points)} points.</p>}
              {ways.money && !replayForSale && d.unlock.ok && (
                <>
                  <Button variant={ways.points ? 'outline' : 'primary'} full size={ways.points ? 'md' : 'lg'} className={ways.points ? 'mt-sm' : 'mt-md'} onClick={() => buy.mutate({ pay: 'money' })} disabled={busy || !ready || !d.unlock.ok}>
                    {live ? `Pay ${moneyLabel}` : `Record a money order (test), ${moneyLabel}`}
                  </Button>
                  <p className="mt-xs m-0 text-center text-caption text-ink-soft">
                    {live ? 'UPI, cards and netbanking through Razorpay. Your purchase unlocks once the bank confirms.' : `Money checkout is not live yet, so this only records a test order and charges nothing.${ways.points ? ' Points work today.' : ''}`}
                  </p>
                </>
              )}
            </section>
          )}

          {p.faq && p.faq.length > 0 && (
            <section className="mt-lg" aria-labelledby="faq-heading">
              <h2 id="faq-heading" className="text-title2">
                Questions people ask
              </h2>
              <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
                {p.faq.map((f) => (
                  <li key={f.q}>
                    <Fold title={f.q}>
                      <p className="m-0 whitespace-pre-wrap px-sm text-subhead text-ink-soft">{f.a}</p>
                    </Fold>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {d.testimonials.length > 0 && (
            <section className="mt-lg" aria-labelledby="rev-heading">
              <h2 id="rev-heading" className="text-title2">
                Reviews
              </h2>
              <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
                {d.testimonials.map((t) => (
                  <li key={t.id} className="rounded-tile bg-card p-sm shadow-toy-soft">
                    <p className="m-0 text-subhead font-semibold">
                      <Stars n={t.rating} /> {t.authorName}
                    </p>
                    <p className="mt-xs m-0 text-callout">{t.body}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      {p && (
        <ConfirmSpend
          open={spendOpen}
          onClose={() => setSpendOpen(false)}
          title={spendReplay ? `Buy the replay of ${p.title}?` : `Buy ${p.title}?`}
          body={`It costs ${formatCount(spendReplay ? p.replayPoints : payPoints)} points. You have ${formatCount(points)}.`}
          action={`Yes, spend ${formatCount(spendReplay ? p.replayPoints : payPoints)} points`}
          busy={busy}
          onConfirm={() => buy.mutate(spendReplay ? { pay: 'points', replay: true } : { pay: 'points' })}
        />
      )}
    </Screen>
  );
}

/** One line for a page that is not open to everyone: what state it is in and who can see it. */
function stateNote(status: 'draft' | 'private' | 'archived', canEdit: boolean): string {
  if (status === 'private') return canEdit ? 'Private course. Only the people invited can see this page.' : 'Private course. You were invited to it.';
  if (status === 'draft') return 'Draft. Only its maker and admins can see this page.';
  // Only the maker and admins can open a draft or archived page (`canSeeProduct`); a buyer keeps it under My purchases.
  return 'Archived. Only its maker and admins can see this page.';
}
