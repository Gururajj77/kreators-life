import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useSession } from '../lib/store';
import { Button } from './Button';
import { ConfirmDelete } from './ConfirmDelete';
import { ErrorLine } from './ErrorLine';
import { Fold } from './Fold';
import { Toggle } from './Toggle';
import { copyPlain } from '../lib/clipboard';

/** The words on this card, in short plain sentences. */
const COPY = {
  lede: 'See your tasks in Google, Apple or Outlook Calendar. One private link does it.',
  switch: 'Show my tasks in my calendar',
  switchHint: 'Off until you switch it on. Off and on again makes a new link.',
  inside: 'Each open task that has a day shows up. You see its title, its pillar and its priority, and the time when it has one.',
  never: 'Your notes, your journal, your mood and anything from a tracker are never in it.',
  oneWay: 'It shows your tasks in your calendar. It does not change your tasks from your calendar.',
  updates: 'Your calendar app checks the link by itself, about once an hour.',
  secret: 'Anyone with this link can see those titles. Do not share it.',
  fresh: 'Make a fresh link',
  freshTitle: 'Make a fresh link?',
  freshAsk: 'The old link stops at once, so every calendar that uses it needs the new one.',
  google: 'Google Calendar: open Other calendars, then From URL, and paste the link.',
  apple: 'Apple Calendar: choose File, then New Calendar Subscription, and paste the link.',
  outlook: 'Outlook: choose Add calendar, then Subscribe from web, and paste the link.',
  failed: 'That did not save. Try again.',
} as const;

/** The private calendar link on Profile: one secret address a calendar app can subscribe to. */
export function CalendarLink() {
  const qc = useQueryClient();
  const token = useSession((s) => s.token);
  const q = useQuery({ queryKey: ['me', 'calendar'], queryFn: api.calendarLink, enabled: Boolean(token) });
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const save = useMutation({
    mutationFn: (body: { on?: boolean; fresh?: boolean }) => api.calendarSwitch(body),
    onSuccess: (res, body) => {
      qc.setQueryData(['me', 'calendar'], res);
      if (body.fresh) setSure(false);
    },
  });
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const on = q.data?.enabled === true;
  const url = on && q.data?.token ? `${window.location.origin}/api/public/calendar/${q.data.token}.ics` : '';
  const copy = () => {
    void copyPlain(url).then((ok) => ok && setCopied(true));
  };

  return (
    <section className="mt-lg" aria-labelledby="calendar-heading">
      <h2 id="calendar-heading" className="text-title2">
        Calendar
      </h2>
      <p className="mt-xs m-0 text-balance text-subhead text-ink-soft">{COPY.lede}</p>
      <div className="mt-sm rounded-card bg-card p-md shadow-toy-soft">
        <Toggle on={on} onChange={(v) => save.mutate({ on: v })} label={COPY.switch} hint={COPY.switchHint} disabled={q.isPending || save.isPending} />
        {(save.isError || q.isError) && <ErrorLine e={COPY.failed} className="mt-sm" />}
        {on && url && (
          <div className="mt-sm">
            <label className="block text-subhead font-semibold" htmlFor="calendar-url">
              Your private link
            </label>
            <input id="calendar-url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="mt-xs w-full rounded-tile border-2 border-line bg-paper px-sm py-sm text-subhead" />
            <div className="mt-xs flex flex-wrap items-center gap-xs">
              <Button size="sm" onClick={copy}>
                {copied ? 'Copied' : 'Copy link'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={save.isPending}
                onClick={() => {
                  save.reset();
                  setSure(true);
                }}
              >
                {COPY.fresh}
              </Button>
            </div>
            <ConfirmDelete
              open={sure}
              title={COPY.freshTitle}
              body={COPY.freshAsk}
              pending={save.isPending}
              failed={save.isError}
              onYes={() => save.mutate({ on: true, fresh: true })}
              onClose={() => setSure(false)}
              yes="Yes, make a fresh link"
              keep="Keep this link"
            />
            <p className="mt-sm m-0 text-caption text-ink-soft">{COPY.secret}</p>
            <Fold className="mt-sm" title="How to add it">
              <ul className="m-0 flex list-none flex-col gap-xs p-sm text-subhead text-ink-soft">
                <li>{COPY.google}</li>
                <li>{COPY.apple}</li>
                <li>{COPY.outlook}</li>
              </ul>
            </Fold>
          </div>
        )}
        <p className="mt-sm m-0 text-subhead text-ink-soft">{COPY.never}</p>
        <Fold className="mt-xs" title="What it shows">
          <ul className="m-0 flex list-disc flex-col gap-xs pl-md text-subhead text-ink-soft">
            <li>{COPY.inside}</li>
            <li>{COPY.oneWay}</li>
            <li>{COPY.updates}</li>
          </ul>
        </Fold>
      </div>
    </section>
  );
}
