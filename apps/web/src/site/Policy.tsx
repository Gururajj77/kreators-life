import { LEGAL_VERSION, type BusinessInfo } from '@kreators/shared';
import { useQuery } from '@tanstack/react-query';
import { Fragment, type ReactNode } from 'react';
import { publicApi } from '../lib/api';
import { A, ActionLink, StartLink, Bullets, Fact, Grid, Grievance, H, LegalPage, Mail, NOT_SET, P, Strong, contactEmail, useBusiness, versionDate } from './legalBits';
import { usePageMeta } from '../lib/usePageMeta';
import { PRICING_FINE_PRINT, PRIVACY_TEXT, REFUNDS_TEXT, TERMS_TEXT, pricingCards, type PolicyBlock, type PolicyInline } from './policyText';

type Kind = 'terms' | 'privacy' | 'refunds' | 'contact' | 'pricing';

const VERSION_LINE = `Version ${LEGAL_VERSION}, in force from ${versionDate()}.`;

/** Each page's title, a one-line lede, the version line where there is one, its one action, and whether it is a reading page. */
const TITLES: Record<Kind, { title: string; lede: string; note?: string; action: [string, string] | null; reading: boolean }> = {
  terms: { title: 'Terms of use', lede: 'The plain-language rules for using kreators.app.', note: VERSION_LINE, action: ['/contact', 'Questions? Write to us'], reading: true },
  privacy: { title: 'Privacy', lede: 'What we keep, who sees it, and how to take it or delete it.', note: VERSION_LINE, action: ['/contact', 'Ask about your data'], reading: true },
  refunds: { title: 'Refunds and cancellations', lede: 'How money and points come back when something goes wrong.', action: ['/contact', 'Ask for a refund'], reading: true },
  contact: { title: 'Contact', lede: 'A person answers. Help inside the app is fastest.', action: null, reading: false },
  pricing: { title: 'Pricing', lede: 'Use it every day and never pay a rupee. Selling has a fee, and typing to the assistant needs a plan.', action: ['/start', 'Start free'], reading: false },
};

/** A run of words from policyText.ts: plain text, a link (with its tap area when it stands nearly alone) or a bold part. */
function Words({ parts }: { parts: PolicyInline[] }) {
  return (
    <>
      {parts.map((x, i) => (
        <Fragment key={i}>{typeof x === 'string' ? x : 'link' in x ? <A to={x.link} hit={x.hit}>{x.text}</A> : <Strong>{x.strong}</Strong>}</Fragment>
      ))}
    </>
  );
}

/** Who runs kreators.app, from the business details the Worker sends (an empty one is said as not set, never invented). */
function WhoWeAre({ business, loading, email }: { business: BusinessInfo | null; loading: boolean; email: string }) {
  return business?.name ? (
    <P>
      kreators.app is run by <Strong>{business.name}</Strong>
      {business.address ? `, ${business.address.replace(/\n+/g, ', ')}` : ''}. We decide why and how your personal data is used. For anything about your data, write to <Mail address={email} />, which is also our privacy contact.
    </P>
  ) : (
    <P>
      {/* While the details load, the not-set sentence holds its box unseen (screen readers hear Loading), so the sections under it do not move. */}
      {loading && <span className="sr-only">Loading the business details.</span>}
      <span className={loading ? 'invisible' : undefined} aria-hidden={loading || undefined}>
        The legal name and address of the business that runs kreators.app are not set yet. They will be listed on the contact page. Until then, for anything about your data, write to <Mail address={email} />, which is also our privacy contact.
      </span>
    </P>
  );
}

/** A policy page's words, block by block, from policyText.ts (the same data the build writes for readers that run no script). */
function Blocks({ blocks, slots }: { blocks: readonly PolicyBlock[]; slots: Record<'who' | 'grievance', ReactNode> }) {
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>
          {'h' in b ? (
            <H>{b.h}</H>
          ) : 'p' in b ? (
            <P>
              <Words parts={b.p} />
            </P>
          ) : 'bullets' in b ? (
            <Bullets items={b.bullets.map((item, j) => <Words key={j} parts={item} />)} />
          ) : 'grid' in b ? (
            <Grid label={b.grid.label} head={b.grid.head} rows={b.grid.rows} />
          ) : (
            slots[b.slot]
          )}
        </Fragment>
      ))}
    </>
  );
}

/** Policy and information pages the payment provider and the app stores ask for before launch. */
export function Policy({ kind }: { kind: Kind }) {
  usePageMeta(`/${kind}`);
  const t = TITLES[kind];
  const { business, loading } = useBusiness();
  const email = contactEmail(business);
  // Pricing's fine print names the invite only while joining is by invite (the switch in Admin, Invites).
  const join = useQuery({ queryKey: ['site', 'join'], queryFn: publicApi.join, staleTime: 5 * 60_000, enabled: kind === 'pricing' });
  return (
    <LegalPage
      title={t.title}
      lede={t.lede}
      note={t.note}
      action={t.action ? t.action[0] === '/start' ? <StartLink /> : <ActionLink to={t.action[0]}>{t.action[1]}</ActionLink> : undefined}
      reading={t.reading}
      wide={kind === 'pricing'}
    >
      {(kind === 'terms' || kind === 'privacy' || kind === 'refunds') && (
        <Blocks
          blocks={kind === 'terms' ? TERMS_TEXT : kind === 'privacy' ? PRIVACY_TEXT : REFUNDS_TEXT}
          slots={{ who: <WhoWeAre business={business} loading={loading} email={email} />, grievance: <Grievance business={business} loading={loading} /> }}
        />
      )}

      {kind === 'contact' && (
        <>
          <H>The business</H>
          {/* Three to five facts, some optional: an odd last one takes the whole row, so none sits alone beside a hole. */}
          <div className="mt-sm grid gap-sm md:grid-cols-2 md:[&>:last-child:nth-child(odd)]:col-span-2">
            <Fact label="Legal name" value={business?.name} unset={loading ? 'Loading.' : NOT_SET} />
            <Fact label="Registered address" value={business?.address} unset={loading ? 'Loading.' : NOT_SET} />
            <Fact label="Email" value={email} unset="" />
            <Fact label="CIN or registration number" value={business?.registration} unset="" optional />
            <Fact label="GSTIN or tax number" value={business?.vat} unset="" optional />
          </div>
          {!loading && !business?.email && <P>This is our support address until the business email is set.</P>}
          <H>Support</H>
          <P>
            Open Help inside the app and write to the team; replies land in your inbox. Signed out, email <Mail address={email} />.
          </P>
          <H>Grievance Officer</H>
          <P>For a complaint about your data, about something posted here, or about the app, write first to our Grievance Officer.</P>
          <Grievance business={business} loading={loading} />
          <H>Privacy</H>
          <P>
            For your data and your rights, write to <Mail address={email} /> and say it is about privacy. The <A to="/privacy">privacy page</A> says what you can ask for.
          </P>
          <H>Copyright</H>
          <P>
            To report a copied work, or to answer a notice, use the <A to="/copyright">copyright page</A>, which names our designated agent.
          </P>
          <H>Brands and partners</H>
          <P>
            Create your organization from Army after signing in, or email <Mail address={email} />.
          </P>
        </>
      )}

      {kind === 'pricing' && (
        <>
          {/* Two across on a tablet (three narrow cells broke "5% of each sale" and left Free a half-empty box beside the long Assistant
              cell), with the Assistant and Brands each across the row; two by two on a laptop, so no price sits alone on a row of its own. */}
          <div className="mt-lg grid gap-sm md:grid-cols-2">
            {pricingCards(email).map(([name, price, blurb], i) => (
              <div key={name} className={`rounded-card bg-card p-md shadow-toy-soft ${['', '', 'md:col-span-2 lg:col-span-1', 'md:col-span-2 lg:col-span-1'][i]}`}>
                <p className="m-0 type-eyebrow text-ink-mute">{name}</p>
                <p className="mt-xs m-0 type-hook text-display-3">{price}</p>
                <p className="mt-sm m-0 text-subhead text-ink-soft">{blurb}</p>
              </div>
            ))}
          </div>
          <H>The fine print</H>
          <Bullets
            items={[
              ...(join.data?.inviteOnly ? ['For now you need an invite code. Join the waitlist and we can send you one, free.'] : []),
              ...PRICING_FINE_PRINT,
              <>
                See also <A to="/refunds" hit>Refunds</A>.
              </>,
            ]}
          />
        </>
      )}
    </LegalPage>
  );
}
