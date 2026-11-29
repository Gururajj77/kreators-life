import { INVOICE_STATUS_NAME, INVOICE_STATUS_TONE, amountInWords, invoiceAsText, invoiceTotals, money } from '@kreators/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Button } from '../components/Button';
import { DocActions } from '../components/DocActions';
import { Inert } from '../components/Inert';
import { Busy, Skeleton, SkeletonCard } from '../components/Skeleton';
import { InvoiceView, invoiceDate } from '../components/InvoiceView';
import { CopyTextButton, LinkTrouble, isLockedAnswer } from '../components/PortalLock';
import { StatusTag } from '../components/StatusTag';
import { inZone, todayLocal } from '../lib/date';
import { publicApi, type PublicInvoice } from '../lib/api';
import { fileTitle, useAutoPrint } from '../lib/printDoc';
import { queryGone } from '../lib/queryGone';
import { sayStatus } from '../lib/sayStatus';
import { pageTitle, usePageMeta } from '../lib/usePageMeta';
import { SiteLayout } from './SiteLayout';
import { FIELD } from '../lib/ui';

/** A paid or revised mark is an instant, so its day is read in the reader's zone (never cut to its UTC day), in the invoice's own dd/mm/yyyy shape. */
const shownDay = (at: string) => inZone(at, { day: '2-digit', month: '2-digit', year: 'numeric' });

/**
 * The few things a client opens an invoice for, first: how much, by when, and whether it is paid. The due day and the total in words
 * show only where the invoice's own switches allow (the server already took out what is off). An overdue one is said kindly.
 */
function InvoiceSummary({ invoice: inv, canWrite }: { invoice: PublicInvoice['invoice']; /** The note box is open to the client, so the overdue line can point at it. */ canWrite: boolean }) {
  const t = invoiceTotals(inv.items, inv.doc);
  const pay = t.tdsDeducted > 0 ? t.netReceivable : t.total;
  const overdue = inv.status === 'sent' && Boolean(inv.dueDate && inv.dueDate < todayLocal());
  const tone = overdue ? 'bad' : inv.status === 'sent' ? 'warn' : INVOICE_STATUS_TONE[inv.status];
  const word = overdue ? 'Overdue' : inv.status === 'sent' ? 'To pay' : INVOICE_STATUS_NAME[inv.status];
  return (
    <section className="no-print rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="inv-sum">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <h1 id="inv-sum" className="m-0 min-w-0 text-title2">{`${inv.doc.title || 'Invoice'} ${inv.number}`}</h1>
        <StatusTag tone={tone}>{word}</StatusTag>
      </div>
      <p className="mt-sm m-0 text-large-title type-figure leading-none tabular-nums">{money(pay, inv.currency)}</p>
      <p className="mt-xs m-0 text-subhead text-ink-soft">{t.tdsDeducted > 0 ? `${inv.status === 'paid' ? 'After TDS' : 'To pay after TDS'}, of ${money(t.total, inv.currency)} in all` : inv.status === 'paid' ? 'Total' : 'Total to pay'}</p>
      {inv.doc.show.words && <p className="mt-xs m-0 text-subhead text-ink-soft">{amountInWords(pay, inv.currency)}</p>}
      {inv.status === 'paid' ? (
        <p className="mt-sm m-0 text-headline">{inv.paidAt ? `Paid on ${shownDay(inv.paidAt)}. Thank you.` : 'Paid. Thank you.'}</p>
      ) : overdue && inv.dueDate ? (
        <p className="mt-sm m-0 rounded-inner p-sm text-headline" style={{ background: 'var(--tint-orange)' }}>
          {`This was due on ${invoiceDate(inv.dueDate)}. If it is already on its way, thank you, and you can ignore this.${canWrite ? ' If something is holding it up, write below.' : ''}`}
        </p>
      ) : inv.dueDate ? (
        <p className="mt-sm m-0 text-headline">{`Due by ${invoiceDate(inv.dueDate)}`}</p>
      ) : null}
      {inv.status !== 'paid' && inv.status !== 'void' && inv.doc.show.bank && (inv.doc.bank.account || inv.doc.bank.upi) && <p className="mt-xs m-0 text-subhead text-ink-soft">How to pay is on the invoice below, under the bank details.</p>}
    </section>
  );
}

/** The client's view of an invoice, from the link the creator sent: read it, save a copy as a PDF, or ask for a change. */
export function InvoicePage() {
  const { token = '' } = useParams();
  const q = useQuery({ queryKey: ['invoice', token], queryFn: () => publicApi.invoice(token), retry: false });
  const d = q.data;
  const inv = d?.invoice;
  // "Download" on the client's page opens this with ?print=1: the print window opens once the invoice is here, if it may be downloaded.
  useAutoPrint(Boolean(inv && d?.canDownload), fileTitle(inv?.doc.title || 'Invoice', inv?.number));
  // A real refusal (or a first read with nothing to show) puts the trouble card in the invoice's place; a failed refetch keeps it. A page
  // that locked again keeps the invoice for the moment the gate takes to bring its lock screen back (never a "not found" in between).
  const gone = queryGone(q) && !(inv && isLockedAnswer(q.error));
  usePageMeta(null, inv && !gone ? { title: pageTitle(`${inv.doc.title || 'Invoice'} ${inv.number}`) } : undefined);
  const [text, setText] = useState('');
  const [done, setDone] = useState('');
  // A failed note lands in the same line as a sent one, so it is said as an alert, not a polite status.
  const [bad, setBad] = useState(false);
  const [asking, setAsking] = useState(false);
  // Cancel and Send take the note box away with the button that was pressed, so "Ask for a change" takes the keyboard's place back.
  const back = useRef(false);
  // Only the mount right after the box closed takes focus (autoFocus runs in that commit, before this).
  useEffect(() => {
    if (!asking) back.current = false;
  }, [asking]);
  const send = useMutation({
    mutationFn: () => publicApi.invoiceComment(token, text),
    onSuccess: async () => {
      const line = 'Sent. The person who made this invoice has been told.';
      back.current = true;
      setText('');
      setAsking(false);
      setBad(false);
      setDone(line);
      sayStatus(line);
      await q.refetch();
    },
    // A page that locked again shows its lock screen in a moment (PortalDocGate), so the code word "locked" is not shown.
    onError: (e: Error) => {
      if (isLockedAnswer(e)) return;
      setBad(true);
      setDone(e.message);
    },
  });
  return (
    <SiteLayout wide={false} minimal>
      <div className={`pt-lg ${q.isPending ? 'min-h-dvh' : ''}`}>
        {q.isPending && (
          <Busy label="Loading the invoice" className="grid gap-md">
            <Skeleton className="h-[48px] w-1/2" />
            <SkeletonCard lines={8} />
          </Busy>
        )}
        {/* A refetch that fails keeps the invoice on screen; only a real refusal, or a first read with nothing to show, says so, in its place. */}
        {gone && <LinkTrouble error={q.error} what="invoice" onRetry={() => void q.refetch()} />}
        {inv && d && !gone && (
          <>
            <InvoiceSummary invoice={inv} canWrite={d.canComment} />
            <div className="no-print mt-sm mb-sm flex flex-wrap items-center gap-sm">
              {inv.revisedAt && <StatusTag tone="warn">{`Revised ${shownDay(inv.revisedAt)}`}</StatusTag>}
              <DocActions fileName={fileTitle(inv.doc.title || 'Invoice', inv.number)} canDownload={d.canDownload} />
              <CopyTextButton text={() => invoiceAsText(inv)} />
            </div>
            <InvoiceView invoice={inv} />
            {inv.revisedAt && <p className="no-print mt-sm m-0 text-subhead text-ink-soft">This invoice was changed after it was first sent. What you see is the latest version.</p>}

            {(d.canComment || d.comments.length > 0) && (
              <section className="no-print mt-lg rounded-card bg-card p-md shadow-toy-soft" aria-labelledby="inv-ask">
                <h2 id="inv-ask" className="text-title2">
                  Questions about this invoice
                </h2>
                <p className="mt-xs m-0 text-subhead text-ink-soft">Spot a mistake, or need a PO number on it? Write here. The invoice does not change until the sender changes it.</p>
                {d.comments.length > 0 && (
                  <ul className="mt-sm m-0 flex list-none flex-col gap-xs p-0">
                    {d.comments.map((c) => (
                      <li key={c.id} className={`rounded-tile p-sm ${c.author === 'client' ? 'bg-paper' : 'bg-card-strong'}`}>
                        <p className="m-0 text-eyebrow uppercase text-ink-soft">{c.author === 'client' ? 'You' : inv.ownerName}</p>
                        <p className="m-0 whitespace-pre-wrap text-subhead">
                          <Inert text={c.body} />
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                {d.canComment && !asking && (
                  <div className="mt-sm flex flex-wrap items-center gap-sm">
                    <Button
                      low
                      variant="outline"
                      autoFocus={back.current}
                      onClick={() => {
                        back.current = false;
                        setAsking(true);
                      }}
                      aria-expanded={false}
                    >
                      Ask for a change
                    </Button>
                    {/* Said through the one live region when it lands (it comes in with the button, already holding its words). */}
                    {done && <p role={bad ? 'alert' : undefined} className="m-0 text-subhead">{done}</p>}
                  </div>
                )}
                {d.canComment && asking && (
                  <>
                    <label htmlFor="inv-ask-text" className="mt-sm block text-subhead font-semibold">
                      Your note
                    </label>
                    {/* Opened by a tap, so the keyboard lands in it at once. */}
                    <textarea id="inv-ask-text" autoFocus rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} className={FIELD} />
                    <div className="mt-xs flex flex-wrap items-center gap-sm">
                      <Button low className="flex-1" onClick={() => send.mutate()} disabled={!text.trim() || send.isPending}>
                        {send.isPending ? 'Sending' : 'Send'}
                      </Button>
                      <Button
                        low
                        variant="ghost"
                        onClick={() => {
                          back.current = true;
                          setAsking(false);
                        }}
                      >
                        Cancel
                      </Button>
                      {done && (
                        <p role={bad ? 'alert' : 'status'} className="m-0 text-subhead">
                          {done}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}
            <p className="no-print mt-md m-0 text-caption text-ink-mute">Sent with kreators.app.</p>
          </>
        )}
      </div>
    </SiteLayout>
  );
}
