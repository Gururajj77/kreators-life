import { formatCount, RELATIONSHIP_BY_KEY, RELATIONSHIPS, type RelationshipKey, type TagTone } from '@kreators/shared';
import type { BandHow, BandPilotPage, BandPilotPerson, BandSettingsView, BandSibling, BandWordRow, BandWordsPage, PilotCheckState } from '@kreators/shared/band';
import type { ConnectPerson } from '@kreators/shared/connect';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../lib/api';
import { bandAdminApi } from '../lib/bandAdminApi';
import { useCopy } from '../lib/clipboard';
import { longDate } from '../lib/date';
import { FIELD } from '../lib/ui';
import { Button } from './Button';
import { ConfirmDelete, DELETE_BTN_SM } from './ConfirmDelete';
import { PersonField } from './ConnectPersonField';
import { DataTable } from './DataTable';
import { ErrorLine, errorText } from './ErrorLine';
import { FieldLabel } from './Field';
import { FilterBar, FilterSelect } from './FilterSelect';
import { Fold } from './Fold';
import { SectionHead } from './SectionHead';
import { StatusTag } from './StatusTag';
import { TapTwice } from './TapTwice';
import { Toggle } from './Toggle';

/**
 * Admin, Band finder (2026-12-01, round 12 workflow B; the founder's answer 5: nothing reaches everyone until he has read every line and 8 of
 * 10 people he coached match his own read). A super admin's own session only (routes/adminBand.ts). Three parts: every line of the bank to
 * read and mark, the pilot, and the switch that opens the band finder to everyone. Every word of the bank comes from the server's answer and
 * stays in memory: this file holds none of them.
 */

const bandName = (k: RelationshipKey | null) => (k ? RELATIONSHIP_BY_KEY[k].name : 'Every band');
const BAND_ITEMS = RELATIONSHIPS.map((r) => ({ key: r.key, label: r.name }));

// ---------------------------------------------------------------- the words
type Show = '' | 'unread' | 'change' | 'ok';
const SHOW_ITEMS: readonly { key: Show; label: string }[] = [
  { key: '', label: 'Every line' },
  { key: 'unread', label: 'Unread' },
  { key: 'change', label: 'Change' },
  { key: 'ok', label: 'OK' },
];
/** A line counts as read only while the words still read as they did then. */
const stateOf = (r: BandWordRow): Exclude<Show, ''> => (!r.review || !r.review.current ? 'unread' : r.review.status === 'ok' ? 'ok' : 'change');
const countsOk = (r: BandWordRow) => Boolean(r.review && r.review.status === 'ok' && r.review.current && r.review.founder);

function ReviewTag({ row }: { row: BandWordRow }) {
  const r = row.review;
  if (!r) return <StatusTag tone="neutral">Unread</StatusTag>;
  if (!r.current) return <StatusTag tone="warm">Changed since you read it</StatusTag>;
  if (r.status === 'change') return <StatusTag tone="warm">Change</StatusTag>;
  return r.founder ? <StatusTag tone="good">OK</StatusTag> : <StatusTag tone="neutral">{`OK by ${r.reviewer}, not counted`}</StatusTag>;
}

const SAME_WORDS: Record<BandSibling['same'], string> = { set: 'In the same set', slot: 'The same place in the other bands', column: 'From the same column' };

/** Where a line came from, as the founder's table names it. */
const fromLine = (r: BandWordRow) => (r.band ? `${bandName(r.band)}'s row, ${r.from.join(', ')}` : `For every band, ${r.from.join(', ')}`);

function WordCard({ row, onSaved }: { row: BandWordRow; onSaved: (row: BandWordRow, ok: number, total: number, said: string) => void }) {
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const sending = useRef(false);
  const send = async (status: 'ok' | 'change') => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const r = await bandAdminApi.review(row.key, { status, note: status === 'change' ? note.trim() : '', hash: row.hash });
      setWriting(false);
      setNote('');
      onSaved(r.row, r.ok, r.total, status === 'ok' ? 'Marked OK.' : 'Saved your note.');
    } catch (e) {
      // The line changed since this page read it: the server hands it back as it is now, and the card shows that.
      const fresh = e instanceof ApiError && e.status === 409 ? (e.data.row as BandWordRow | undefined) : undefined;
      if (fresh) onSaved(fresh, -1, -1, errorText(e));
      else setError(e);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const groups = (['set', 'slot', 'column'] as const).map((same) => ({ same, items: row.siblings.filter((s) => s.same === same) })).filter((g) => g.items.length);
  return (
    <li className="rounded-tile bg-card p-sm shadow-toy-soft">
      <div className="flex flex-wrap items-start justify-between gap-xs">
        <span className="min-w-0 flex-[1_1_14rem] font-mono text-caption text-ink-soft">{row.key}</span>
        <ReviewTag row={row} />
      </div>
      <p className="mt-xs m-0 text-body">{row.text}</p>
      {row.choices && (
        <ul className="mt-xs m-0 grid list-disc gap-xs pl-md text-subhead">
          {row.choices.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}
      {row.follow && <p className="mt-xs m-0 text-subhead">{`Asked after the second choice: ${row.follow}`}</p>}
      <p className="mt-xs m-0 text-caption text-ink-soft">{fromLine(row)}</p>
      {row.skip && <p className="mt-xs m-0 text-caption text-ink-soft">{`Left out. ${row.skipReason ?? ''}`}</p>}
      {row.safety === 'family' && <p className="mt-xs m-0 text-caption text-ink-soft">Family's safety line shows right beside it.</p>}
      {/* No pilot counts per line (2026-12-01, fix-b2): a pilot person was promised the team never sees the lines they pick. */}
      {row.closest && (
        <p className="mt-xs m-0 flex flex-wrap gap-xs">
          <StatusTag tone="warm">{`Closest other band: ${bandName(row.closest.band)} (${row.closest.shared.join(', ')})`}</StatusTag>
        </p>
      )}
      {row.review && (
        <p className="mt-xs m-0 text-caption text-ink-soft">
          {`${row.review.status === 'ok' ? 'OK' : 'Change'} by ${row.review.reviewer}, ${longDate(row.review.reviewedAt)}.`}
          {row.review.note && <span className="block text-subhead text-ink">{row.review.note}</span>}
        </p>
      )}
      {groups.map((g) => (
        <div key={g.same} className="mt-sm">
          <p className="m-0 text-eyebrow text-ink-soft">{SAME_WORDS[g.same]}</p>
          <ul className="mt-xs m-0 grid gap-xs pl-0 text-subhead">
            {g.items.map((s) => (
              <li key={s.key} className="list-none">
                <span className="font-semibold">{bandName(s.band)}:</span> {s.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {writing ? (
        <form
          className="mt-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void send('change');
          }}
        >
          <FieldLabel label="What should change?">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className={FIELD} />
          </FieldLabel>
          <ErrorLine e={error} className="mt-xs" />
          <span className="mt-xs flex flex-wrap justify-end gap-xs">
            <Button size="sm" variant="outline" type="button" onClick={() => (setWriting(false), setError(null))}>
              Cancel
            </Button>
            <Button size="sm" variant="outline" type="submit" disabled={busy || !note.trim()}>
              Save
            </Button>
          </span>
        </form>
      ) : (
        <>
          <ErrorLine e={error} className="mt-xs" />
          <span className="mt-sm flex flex-wrap justify-end gap-xs">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void send('ok')}>
              OK
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => (setNote(row.review?.status === 'change' ? row.review.note : ''), setWriting(true))}>
              Change
            </Button>
          </span>
        </>
      )}
    </li>
  );
}

/** Every line as plain text, for reading away from the page: each step's title, then each line with its band and columns. */
function asText(page: BandWordsPage): string {
  const out: string[] = [];
  for (const s of page.steps) {
    out.push(s.title);
    for (const r of s.items) {
      out.push(`${r.key} (${bandName(r.band)}) [${r.from.join(', ')}]: ${r.text}`);
      for (const c of r.choices ?? []) out.push(`  - ${c}`);
      if (r.follow) out.push(`  Asked after the second choice: ${r.follow}`);
      if (r.skip) out.push(`  Left out. ${r.skipReason ?? ''}`);
    }
    out.push('');
  }
  return out.join('\n');
}

function Words({ onChange }: { onChange: () => void }) {
  const [page, setPage] = useState<BandWordsPage | null>(null);
  const [show, setShow] = useState<Show>('');
  const [error, setError] = useState<unknown>(null);
  const [said, setSaid] = useState('');
  const { copy, said: copied } = useCopy();
  useEffect(() => {
    let live = true;
    bandAdminApi
      .words()
      .then((p) => live && setPage(p))
      .catch((e: unknown) => live && setError(e));
    return () => {
      live = false;
    };
  }, []);
  const saved = (row: BandWordRow, ok: number, total: number, line: string) => {
    setPage((p) => {
      if (!p) return p;
      const steps = p.steps.map((s) => ({ ...s, items: s.items.map((r) => (r.key === row.key ? row : r)) }));
      const all = steps.flatMap((s) => s.items);
      return { steps, ok: ok >= 0 ? ok : all.filter(countsOk).length, total: total >= 0 ? total : all.length };
    });
    setSaid(line);
    // The switch's "Not yet" line counts the lines OK, so it reads again (fix-b2, 2026-12-01).
    onChange();
  };
  return (
    <section className="mt-lg" aria-labelledby="band-words-heading">
      <SectionHead id="band-words-heading" title="Every line" lede="Read each line the band finder can show. Mark it OK, or say what should change." />
      {page && (
        <p className="mt-sm m-0 text-subhead font-semibold">{`${formatCount(page.ok)} of ${formatCount(page.total)} read and OK by a founder`}</p>
      )}
      <div className="mt-sm flex flex-wrap items-end justify-between gap-sm">
        <div className="min-w-0 flex-[1_1_16rem]">
          <FilterBar count={1} label="Filter the lines">
            <FilterSelect label="Show" value={show} items={SHOW_ITEMS} onChange={setShow} />
          </FilterBar>
        </div>
        <Button variant="outline" disabled={!page} onClick={() => page && void copy(asText(page))}>
          Copy all as text
        </Button>
      </div>
      {/* useCopy says "Copied" itself, so here it is only seen; a failure is still read out. */}
      {copied && (
        <p role="status" className="mt-xs m-0 text-caption text-ink-soft">
          <span aria-hidden={copied === 'Copied' || undefined}>{copied}</span>
        </p>
      )}
      {said && (
        <p role="status" className="mt-xs m-0 text-caption text-ink-soft">
          {said}
        </p>
      )}
      <ErrorLine e={error} className="mt-sm" />
      {!page && !error && <p className="mt-sm m-0 text-subhead text-ink-soft">Reading the lines</p>}
      {page && (
        <div className="mt-sm grid gap-sm">
          {page.steps.map((s) => {
            const items = s.items.filter((r) => !show || stateOf(r) === show);
            const okHere = s.items.filter(countsOk).length;
            // By band, the lines every band shares first, then the seven in their order.
            const groups = [null, ...RELATIONSHIPS.map((r) => r.key)].map((b) => ({ band: b, items: items.filter((r) => r.band === b) })).filter((g) => g.items.length);
            return (
              <Fold key={s.key} title={s.title} hint={`${formatCount(okHere)} of ${formatCount(s.items.length)} OK`}>
                {items.length ? (
                  <div className="grid gap-md pt-sm">
                    {groups.map((g) => (
                      <div key={g.band ?? 'every'}>
                        <p className="m-0 text-eyebrow text-ink-soft">{bandName(g.band)}</p>
                        <ul className="mt-xs m-0 grid gap-sm pl-0">
                          {g.items.map((r) => (
                            <WordCard key={r.key} row={r} onSaved={saved} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 pt-sm text-subhead text-ink-soft">No lines here match.</p>
                )}
              </Fold>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- the pilot
const STATE_WORDS: Record<PilotCheckState, { name: string; tone: TagTone }> = {
  asked: { name: 'Asked', tone: 'neutral' },
  none: { name: 'Said yes, no check yet', tone: 'info' },
  older: { name: 'Taken on older lines', tone: 'warm' },
  counted: { name: 'Counted', tone: 'good' },
};
const HOW_WORDS: Record<BandHow, string> = { yes: 'Said yes to it', alternative: 'Took the one close behind', picked: 'Picked it themselves' };
/** Whether the person's own answer agreed with the finding (round 12 C): never which band they said. */
const OWN_WORDS: Record<NonNullable<BandPilotPerson['own']>, string> = { agreed: 'Agreed', differed: 'Differed', finding: 'Was the finding' };

function Pilot({ onChange }: { onChange: () => void }) {
  const [page, setPage] = useState<BandPilotPage | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [who, setWho] = useState('');
  const [person, setPerson] = useState<ConnectPerson | null>(null);
  const [read, setRead] = useState<'' | RelationshipKey>('');
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [removing, setRemoving] = useState<BandPilotPerson | null>(null);
  const sending = useRef(false);
  const load = useCallback(async () => {
    try {
      setPage(await bandAdminApi.pilot());
    } catch (e) {
      setError(e);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  // The cohort page's way of finding someone, through the band finder's own lookup (a name, a handle and a picture, never an email).
  const find = useCallback((q: string) => bandAdminApi.person(q).then((r) => ({ person: { id: r.person.userId, name: r.person.name, handle: r.person.handle ?? '', avatarUrl: r.person.avatarUrl ?? '' } })), []);
  const act = async (fn: () => Promise<string>) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      setSaid(await fn());
      await load();
      // The switch's "Not yet" line counts the pilot's findings and matches, so it reads again (fix-b2, 2026-12-01).
      onChange();
    } catch (e) {
      setError(e);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const people = page?.people ?? [];
  return (
    <section className="mt-lg" aria-labelledby="band-pilot-heading">
      <SectionHead id="band-pilot-heading" title="Pilot" lede="People you've coached. Add your own read of their band, then see if their picks agree." />
      {page && (
        <p className="mt-sm m-0 text-subhead font-semibold">{`${formatCount(page.matches)} of ${formatCount(page.withFinding)} match`}</p>
      )}
      {/* Round 12 C (2026-12-01): the picks alone, with the two direct answers weighing nothing, so you see whether the lines work by themselves. */}
      {page && page.picksOnlyCounted > 0 && (
        <p className="mt-xs m-0 text-subhead text-ink-soft">{`On the picks alone: ${formatCount(page.picksOnlyMatches)} of ${formatCount(page.picksOnlyCounted)} match`}</p>
      )}
      <form
        className="mt-sm grid gap-sm rounded-tile bg-card p-sm shadow-toy-soft"
        onSubmit={(e) => {
          e.preventDefault();
          if (!person || !read) return;
          void act(async () => {
            await bandAdminApi.add(person.id, read);
            const name = person.name;
            setWho('');
            setPerson(null);
            setRead('');
            return `Added ${name}. They'll be asked first, and nothing of theirs shows here until they say yes.`;
          });
        }}
      >
        <PersonField door="" find={find} label="Who" value={who} onChange={setWho} onFound={setPerson} />
        <FilterBar count={1} label="Your read">
          <FilterSelect label="Your read" value={read} items={[{ key: '' as const, label: 'Pick a band' }, ...BAND_ITEMS]} onChange={setRead} />
        </FilterBar>
        <span className="flex justify-end">
          <Button type="submit" disabled={busy || !person || !read}>
            Add a person
          </Button>
        </span>
      </form>
      {said && (
        <p role="status" className="mt-xs m-0 text-subhead">
          {said}
        </p>
      )}
      <ErrorLine e={removing ? null : error} className="mt-sm" />
      <div className="mt-sm">
        <DataTable<BandPilotPerson>
          rows={people}
          rowKey={(r) => r.userId}
          label="Pilot"
          search={false}
          busy={busy}
          empty={page ? 'Nobody on the pilot yet. Add someone above.' : 'Reading the pilot'}
          columns={[
            { key: 'person', label: 'Person', get: (r) => r.name, render: (r) => (<><span className="block font-semibold">{r.name}</span>{r.handle && <span className="block text-caption text-ink-soft">@{r.handle}</span>}</>), wrap: true },
            {
              key: 'read',
              label: 'Your read',
              get: (r) => bandName(r.read),
              edit: {
                kind: 'select',
                options: BAND_ITEMS.map((b) => ({ value: b.label, label: b.label })),
                onEdit: (r, v) => {
                  const next = BAND_ITEMS.find((b) => b.label === String(v))?.key;
                  if (next && next !== r.read) void act(async () => (await bandAdminApi.setRead(r.userId, next), `Your read of ${r.name} is ${bandName(next)} now.`));
                },
              },
            },
            { key: 'state', label: 'State', get: (r) => STATE_WORDS[r.state].name, filter: true, render: (r) => <StatusTag tone={STATE_WORDS[r.state].tone}>{STATE_WORDS[r.state].name}</StatusTag> },
            { key: 'finding', label: 'Their finding', get: (r) => (r.finding ? bandName(r.finding) : '') },
            { key: 'confirmed', label: 'What they confirmed', get: (r) => (r.confirmed ? bandName(r.confirmed) : ''), render: (r) => (r.confirmed ? (<><span className="block">{bandName(r.confirmed)}</span>{r.how && <span className="block text-caption text-ink-soft">{HOW_WORDS[r.how]}</span>}</>) : null), wrap: true },
            { key: 'match', label: 'Match', get: (r) => (r.match === null ? '' : r.match ? 'Yes' : 'No'), filter: true },
            // Round 12 C (2026-12-01): the finding from the picks alone, and whether the person's own answer agreed (never the answer itself).
            { key: 'picksOnly', label: 'On the picks alone', get: (r) => (r.picksOnly ? `${bandName(r.picksOnly)}${r.picksOnlyMatch ? ', a match' : ''}` : ''), wrap: true, wide: true },
            { key: 'own', label: 'Their own answer', get: (r) => (r.own ? OWN_WORDS[r.own] : ''), filter: true, wide: true },
            {
              key: 'ranking',
              label: 'Their ranking',
              get: (r) => (r.ranking ? r.ranking.map(bandName).join(', ') : ''),
              // One band a line, first to last (2026-12-01, browser-b: as one comma line it wrapped in the narrow column and left "Servitude" alone).
              render: (r) =>
                r.ranking ? (
                  <ol className="m-0 list-none p-0">
                    {r.ranking.map((b) => (
                      <li key={b}>{bandName(b)}</li>
                    ))}
                  </ol>
                ) : null,
              wrap: true,
              wide: true,
            },
            { key: 'added', label: 'Added', get: (r) => r.addedAt, render: (r) => longDate(r.addedAt), wide: true },
          ]}
          actions={(r) => (
            <span className="flex items-center gap-xs">
              <TapTwice size="sm" rest="Ask them again" ask="Tap again to ask them again" name={r.name} disabled={busy} onYes={() => void act(async () => (await bandAdminApi.askAgain(r.userId), `${r.name}'s next band check is the one that counts now.`))} />
              <button type="button" className={DELETE_BTN_SM} disabled={busy} onClick={() => (setError(null), setRemoving(r))}>
                Remove
              </button>
            </span>
          )}
        />
      </div>
      <ConfirmDelete
        open={Boolean(removing)}
        title={removing ? `Take ${removing.name} off the pilot?` : 'Take them off the pilot?'}
        body="Their band and checks stay theirs. You just stop seeing them here."
        yes="Yes, take them off"
        keep="Keep them"
        pending={busy}
        failed={Boolean(error)}
        error={error ? errorText(error) : undefined}
        onClose={() => setRemoving(null)}
        onYes={() => {
          if (!removing) return;
          const r = removing;
          void act(async () => {
            await bandAdminApi.remove(r.userId);
            setRemoving(null);
            return `Took ${r.name} off the pilot.`;
          });
        }}
      />
    </section>
  );
}

// ---------------------------------------------------------------- the switch
/** The switch. `rev` moves whenever a line is marked or the pilot changes on this page, so its "Not yet" line and its counts read again. */
function Gate({ rev }: { rev: number }) {
  const [view, setView] = useState<BandSettingsView | null>(null);
  const [asking, setAsking] = useState<'open' | 'close' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const sending = useRef(false);
  useEffect(() => {
    let live = true;
    bandAdminApi
      .settings()
      .then((v) => live && setView(v))
      .catch((e: unknown) => live && setError(e));
    return () => {
      live = false;
    };
  }, [rev]);
  const save = async (open: boolean) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      setView(await bandAdminApi.setOpen(open));
      setAsking(null);
    } catch (e) {
      setError(e);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const words = useMemo(
    () =>
      asking === 'open'
        ? { title: 'Open the band finder to everyone?', body: "Everyone who opens the strategy session gets the band finder, not today's short session.", yes: 'Yes, open it', keep: 'Keep it closed' }
        : { title: 'Close it again?', body: 'Only super admins and the pilot can take the band finder. Bands already found stay as they are.', yes: 'Yes, close it', keep: 'Keep it open' },
    [asking],
  );
  return (
    <section className="mt-lg" aria-labelledby="band-gate-heading">
      <SectionHead id="band-gate-heading" title="Open to everyone" lede="Until this is on, everyone else keeps today's strategy session." />
      {view && (
        <div className="mt-sm">
          <Toggle
            on={view.open}
            disabled={busy}
            label="Open the band finder to everyone"
            hint={view.open ? `On since ${view.changedAt ? longDate(view.changedAt) : 'it opened'}.` : 'Off. Only super admins and the pilot can take it.'}
            onChange={(next) => (setError(null), setAsking(next ? 'open' : 'close'))}
          />
          {!view.open && view.why && <p className="mt-xs m-0 text-subhead text-ink-soft">{view.why}</p>}
          {!view.open && !view.founder && <p className="mt-xs m-0 text-subhead text-ink-soft">Only a founder can open it.</p>}
        </div>
      )}
      <ErrorLine e={asking ? null : error} className="mt-xs" />
      <ConfirmDelete
        open={asking !== null}
        title={words.title}
        body={words.body}
        yes={words.yes}
        keep={words.keep}
        pending={busy}
        failed={Boolean(error)}
        error={error ? errorText(error) : undefined}
        onYes={() => void save(asking === 'open')}
        onClose={() => setAsking(null)}
      />
    </section>
  );
}

/** Admin, Band finder: the words, the pilot, then the switch. */
export function AdminBand() {
  const [rev, setRev] = useState(0);
  const changed = useCallback(() => setRev((r) => r + 1), []);
  return (
    <section className="mt-md" aria-labelledby="band-heading">
      <SectionHead id="band-heading" title="Band finder" lede="Read every line, try it with people you've coached, then open it to everyone." />
      <Words onChange={changed} />
      <Pilot onChange={changed} />
      <Gate rev={rev} />
    </section>
  );
}
