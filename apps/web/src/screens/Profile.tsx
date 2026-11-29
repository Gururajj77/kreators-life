import { AVAILABILITY, CATEGORIES, EXPERIENCE_LEVELS, GOALS, SKILLS, CURRENCIES, DEFAULT_ZONE, money, type DateFormat, type PortfolioItem, type Socials, type TimeFormat, type User, DEFAULT_PUBLIC, PUBLIC_SETTING_META, type PublicSettings } from '@kreators/shared';
import { afterRemove } from '../lib/focusHeading';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useBlocker } from 'react-router';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { Button } from '../components/Button';
import { InterestPicker } from '../components/InterestPicker';
import { LinksEditor } from '../components/LinksEditor';
import { AppCover } from '../components/AppCover';
import { Screen } from '../components/Screen';
import { Toggle } from '../components/Toggle';
import { useTapTwice } from '../lib/useTapTwice';
import { api } from '../lib/api';
import { DatesAndTimes, datePrefsChange } from '../components/DatesAndTimes';
import { useAuthed, useMe, useRefreshAll } from '../lib/queries';
import { Icon } from '../components/Icon';
import { ArrowUpRight, ShoppingBag, UserRound, type LucideIcon } from 'lucide-react';
import { FIELD } from '../lib/ui';
import { ErrorLine } from '../components/ErrorLine';
import { StickyAction } from '../components/StickyAction';
import { useCopy } from '../lib/clipboard';



function Chips({ legend, options, value, onChange, max, hint }: { legend: string; options: readonly string[]; value: string[]; onChange: (next: string[]) => void; max?: number; hint?: string }) {
  const toggle = (o: string) => {
    if (value.includes(o)) onChange(value.filter((v) => v !== o));
    else if (!max || value.length < max) onChange([...value, o]);
  };
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="text-subhead">
        {legend}
        {max ? <span className="text-ink-soft"> (up to {max})</span> : ''}
      </legend>
      {hint && <p className="mt-xs m-0 text-caption text-ink-soft">{hint}</p>}
      <div className="fill-row-all mt-xs flex flex-wrap gap-xs">
        {options.map((o) => {
          const on = value.includes(o);
          const full = Boolean(max && value.length >= max && !on);
          return (
            <button key={o} type="button" aria-pressed={on} disabled={full} onClick={() => toggle(o)} className={`toy min-h-[36px] md:min-h-[44px] tap-pad rounded-pill border-2 px-sm py-0 md:py-xs text-subhead font-medium disabled:opacity-50 ${on ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card'}`}>
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function OneOf({ legend, options, value, onChange }: { legend: string; options: readonly string[]; value: string; onChange: (next: string) => void }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="text-subhead font-semibold">{legend}</legend>
      <div className="fill-row-all mt-xs flex flex-wrap gap-xs">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(value === o ? '' : o)} className={`toy min-h-[36px] md:min-h-[44px] tap-pad rounded-pill border-2 px-sm py-0 md:py-xs text-subhead font-medium ${value === o ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card'}`}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Profile() {
  const me = useMe();
  if (!me.data) return null;
  return <ProfileView key={me.data.user.id} user={me.data.user} />;
}

function ProfileView({ user }: { user: User }) {
  const refresh = useRefreshAll();
  const [handle, setHandle] = useState(user.handle ?? '');
  const [bio, setBio] = useState(user.bio);
  const [skills, setSkills] = useState<string[]>(user.skills);
  const [categories, setCategories] = useState<string[]>(user.categories);
  const [goals, setGoals] = useState<string[]>(user.goals);
  const [experienceLevel, setExperience] = useState(user.experienceLevel);
  const [availability, setAvailability] = useState(user.availability);
  const [location, setLocation] = useState(user.location);
  const [openToIntros, setOpenToIntros] = useState(user.openToIntros);
  const [pub, setPub] = useState<PublicSettings>({ ...DEFAULT_PUBLIC, ...user.publicSettings });
  const [interests, setInterests] = useState<string[]>(user.interests);
  const [city, setCity] = useState(user.city);
  const [area, setArea] = useState(user.area);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null | undefined>(undefined);
  const [locating, setLocating] = useState(false);
  // Set when the browser has no location, the person said no, or it timed out, so the button never goes quiet on a failure.
  const [locateFailed, setLocateFailed] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [socials, setSocials] = useState<Socials>(user.socials);
  const [timezone, setTimezone] = useState(user.timezone || DEFAULT_ZONE);
  const [currency, setCurrency] = useState(user.currency || 'INR');
  const [dateFormat, setDateFormat] = useState<DateFormat>(user.datePrefs.date);
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(user.datePrefs.time);
  const [saved, setSaved] = useState(false);
  // What the form holds, as one string, against what was last saved: the save bar shows only while they differ.
  const current = JSON.stringify({ handle, bio, skills, categories, goals, experienceLevel, availability, location, openToIntros, interests, city, area, avatarUrl, socials, timezone, currency, dateFormat, timeFormat, pub, coords });
  const [baseline, setBaseline] = useState(current);
  const dirty = current !== baseline;
  // Changes not saved yet are never lost by a slip (2026-11-13, the frictionless pass): leaving for another page asks first, and closing or
  // reloading the tab gets the browser's own question.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [dirty]);
  const save = useMutation({
    mutationFn: () => api.updateMe({ handle: handle || null, bio, skills, categories, goals, experienceLevel, availability, location, openToIntros, interests, city, area, avatarUrl, socials, timezone, currency, publicSettings: pub, ...(coords === undefined ? {} : { lat: coords?.lat ?? null, lng: coords?.lng ?? null }), ...datePrefsChange(user.datePrefs, dateFormat, timeFormat) }),
    onSuccess: () => {
      refresh();
      setBaseline(current);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    },
  });
  const link = user.handle ? `${window.location.origin}/u/${user.handle}` : null;
  const copier = useCopy();

  return (
    <Screen>
      <AppCover
        back={{ to: '/apps', label: 'Apps' }}
        title="Profile"
        lede="What brands, hosts and other people see. Your journal and wellbeing never appear here."
      >
        {link ? (
          // The same 16px inset as the form card under it, so the two share one left edge.
          <div className="rounded-tile bg-card p-md shadow-toy-soft">
            <p className="m-0 text-subhead font-semibold">Your public page</p>
            <p className="m-0 break-all text-callout">{link}</p>
            <div className="mt-sm flex flex-wrap gap-xs">
              <Button variant="outline" onClick={() => void copier.copy(link)}>
                {copier.said === 'Copied' ? 'Copied' : 'Copy'}
              </Button>
              {/* Always mounted, so a failure's words land in a live region that is already there and are read out. A copy that worked is said by useCopy itself. */}
              <p role="status" className={copier.said && copier.said !== 'Copied' ? 'm-0 basis-full text-subhead text-ink-soft' : 'sr-only'}>{copier.said && copier.said !== 'Copied' ? copier.said : ''}</p>
              <Link to={`/u/${user.handle}`} className="toy inline-flex min-h-[40px] md:min-h-[48px] tap-pad items-center rounded-pill bg-ink px-md font-semibold text-on-ink">
                Open
              </Link>
            </div>
          </div>
        ) : (
          <p className="m-0 rounded-tile bg-r3 p-sm text-subhead text-ink-fixed">Pick a page name below so people can find you.</p>
        )}
      </AppCover>

      <form
        className="mt-lg grid grid-cols-1 gap-md rounded-card bg-card p-md shadow-toy-soft"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <label className="block">
          <span className="block text-subhead font-semibold">Username</span>
          <div className="mt-xs flex items-center gap-xs">
            <span className="text-headline text-ink-soft">/u/</span>
            <input id="username" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())} maxLength={20} pattern="[a-z0-9_]{3,20}" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" placeholder="yourname" className="min-w-0 flex-1 rounded-tile border-2 border-line bg-paper px-sm py-sm text-body" />
          </div>
          <span className="mt-xs block text-caption text-ink-soft">Yours alone, and it is your page address. Three to twenty characters: letters, numbers, underscore.</span>
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Bio</span>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} rows={3} className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Photo link</span>
          <div className="mt-xs flex items-center gap-sm">
            {avatarUrl && <img src={avatarUrl} alt="Your profile picture, as it will show" width={64} height={64} decoding="async" className="size-[64px] shrink-0 rounded-pill object-cover" />}
            <input type="url" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} maxLength={500} placeholder="https://… a square image" className="min-w-0 flex-1 rounded-tile border-2 border-line bg-paper px-sm py-sm text-body" />
          </div>
          <span className="mt-xs block text-caption text-ink-soft">Shown on your page in place of the first letter of your name.</span>
        </label>
        <fieldset className="m-0 border-0 p-0">
          <legend className="text-subhead font-semibold">Links</legend>
          <div className="mt-xs grid grid-cols-2 gap-xs md:grid-cols-4">
            {(
              [
                ['instagram', 'Instagram'],
                ['youtube', 'YouTube'],
                ['x', 'X'],
                ['website', 'Website'],
              ] as [keyof Socials, string][]
            ).map(([k, label]) => (
              <label key={k} className="block">
                <span className="block text-caption text-ink-soft">{label}</span>
                <input type="url" value={socials[k]} onChange={(e) => setSocials({ ...socials, [k]: e.target.value })} maxLength={200} placeholder="https://" className="mt-xs w-full rounded-tile border-2 border-line bg-paper px-sm py-sm text-body" />
              </label>
            ))}
          </div>
        </fieldset>
        <DatesAndTimes timezone={timezone} onZone={setTimezone} dateFormat={dateFormat} onDate={setDateFormat} timeFormat={timeFormat} onTime={setTimeFormat} />
        <label className="block">
          <span className="block text-subhead font-semibold">Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={FIELD}>
            {CURRENCIES.map((k) => (
              <option key={k} value={k}>
                {k} ({money(0, k).replace(/0$/, '').trim()})
              </option>
            ))}
          </select>
          <span className="mt-xs block text-caption text-ink-soft">Money you add in Finance is kept in this currency unless you pick another. Rupees unless you change it.</span>
        </label>
        <div>
          <Chips legend="Skills" options={SKILLS} value={skills} onChange={setSkills} max={12} hint="What you can be hired for." />
        </div>
        <div>
          <Chips legend="Categories" options={CATEGORIES} value={categories} onChange={setCategories} max={12} hint="What your work is about." />
        </div>
        <div>
          <Chips legend="Goals" options={GOALS} value={goals} onChange={setGoals} max={12} hint="What you want from kreators.app. It shapes what we suggest." />
        </div>
        <OneOf legend="Experience" options={EXPERIENCE_LEVELS} value={experienceLevel} onChange={setExperience} />
        <OneOf legend="Availability" options={AVAILABILITY} value={availability} onChange={setAvailability} />
        <div id="interests" className="scroll-mt-[64px]">
          <InterestPicker value={interests} onChange={setInterests} hint="What you are into. Circles seat you with people whose interests fit yours." />
        </div>
        <div className="grid grid-cols-2 gap-xs">
          <label className="block">
            <span className="block text-subhead font-semibold">City</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} placeholder="Bengaluru" className={FIELD} />
          </label>
          <label className="block">
            <span className="block text-subhead font-semibold">Area</span>
            <input value={area} onChange={(e) => setArea(e.target.value)} maxLength={80} placeholder="Indiranagar" className={FIELD} />
          </label>
        </div>
        <button
          type="button"
          disabled={locating}
          onClick={() => {
            if (coords || user.hasLocation) {
              setCoords(null);
              return;
            }
            if (!navigator.geolocation) {
              setLocateFailed(true);
              return;
            }
            setLocateFailed(false);
            setLocating(true);
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                setCoords({ lat: Math.round(pos.coords.latitude * 1000) / 1000, lng: Math.round(pos.coords.longitude * 1000) / 1000 });
                setLocating(false);
              },
              () => {
                setLocating(false);
                setLocateFailed(true);
              },
              { timeout: 8000 },
            );
          }}
          className="toy toy-soft inline-flex min-h-[40px] md:min-h-[48px] tap-pad items-center justify-center rounded-pill bg-card px-md text-subhead font-medium disabled:opacity-60"
        >
          {locating ? 'Finding you' : coords ? 'Position ready to save; tap to clear' : coords === null ? 'Position will be removed on save' : user.hasLocation ? 'Position saved; tap to remove' : 'Use my position for nearby matching'}
        </button>
        {/* The form's own gap sets it under the button, as the portfolio form's error line is set. */}
        {locateFailed && <ErrorLine e="Could not get your position. Type your city instead." warning />}
        <label className="block">
          <span className="block text-subhead font-semibold">Location on your page</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} placeholder="City, country" className={FIELD} />
        </label>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-sm text-subhead font-semibold">
          <input type="checkbox" checked={openToIntros} onChange={(e) => setOpenToIntros(e.target.checked)} className="size-[20px] accent-ink" />
          Open to introductions from people I meet at events
        </label>
        <fieldset className="m-0 border-0 p-0">
          <legend className="text-headline">What is public</legend>
          <p className="mt-xs m-0 text-subhead text-ink-soft">Off shows a part only to you. Your journal and wellbeing are never here.</p>
          <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
            {PUBLIC_SETTING_META.map((m) => (
              <li key={m.key} className={m.key !== 'pagePublic' && !pub.pagePublic ? 'opacity-60' : ''}>
                <Toggle on={pub[m.key]} onChange={(on) => setPub((p) => ({ ...p, [m.key]: on }))} label={m.name} hint={m.blurb} disabled={m.key !== 'pagePublic' && !pub.pagePublic} />
              </li>
            ))}
          </ul>
        </fieldset>
        {/* One save, in a bar that sticks to the bottom of the screen while there is something to save (StickyAction: above the tab bar on a
            phone, the assistant's button rising over it; from the tablet it rests above that button until the laptop column is clear of it). */}
        {(dirty || saved || save.isError) && (
          <StickyAction className="-mx-xs flex flex-wrap items-center justify-between gap-sm rounded-tile border-2 border-line bg-card-strong p-sm shadow-toy-soft md:sticky md:bottom-[calc(var(--spacing-xl)+var(--spacing-md)+var(--spacing-xs))] md:z-10 xl:bottom-md" label="Save your profile" role="region">
            <div className="min-w-0 flex-1">
              {save.isError ? <ErrorLine e={save.error} /> : <p className="m-0 text-subhead text-ink-soft" aria-live="polite">{saved && !dirty ? 'Saved.' : 'You have changes that are not saved yet.'}</p>}
            </div>
            <Button type="submit" disabled={save.isPending || (!dirty && !save.isError)}>
              {save.isPending ? 'Saving' : saved && !dirty ? 'Saved' : 'Save profile'}
            </Button>
          </StickyAction>
        )}
      </form>

      <Portfolio />

      <section className="mt-lg" aria-labelledby="links-heading">
        <h2 id="links-heading" className="text-title2">
          Links
        </h2>
        <p className="mt-xs m-0 text-subhead text-ink-soft">Stack links, text, pictures and videos, best first. Each change saves on its own.</p>
        <div className="mt-sm">
          <LinksEditor key={user.id} initial={user.links} />
        </div>
      </section>

      <section className="mt-lg" aria-labelledby="more-heading">
        <h2 id="more-heading" className="text-title2">
          More of your page
        </h2>
        <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
          {(
            [
              ['/shop/page', ShoppingBag, 'Products and your page', 'What you sell, and the lead form.'],
              ['/you', UserRound, 'Profile', 'Name, focus, features, account.'],
            ] as [string, LucideIcon, string, string][]
          ).map(([to, glyph, title, blurb]) => (
            <li key={to}>
              <Link to={to} className="group toy toy-soft flex items-center gap-sm rounded-tile bg-card p-sm text-ink">
                <span className="flex size-[48px] shrink-0 items-center justify-center rounded-pill bg-paper" aria-hidden="true">
                  <Icon icon={glyph} size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-card-title">{title}</span>
                  <span className="mt-xs block text-card-note text-ink-soft">{blurb}</span>
                </span>
                <Icon icon={ArrowUpRight} size={20} strokeWidth={3} className="transition-transform motion-safe:group-hover:translate-x-xs motion-safe:group-hover:-translate-y-xs row-chevron text-ink-mute" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <ConfirmDelete
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        body="Your changes to this page are not saved yet. Leave and they are lost."
        pending={false}
        failed={false}
        yes="Leave"
        keep="Keep editing"
        onYes={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </Screen>
  );
}

function Portfolio() {
  const q = useAuthed(['portfolio'], api.portfolio);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<PortfolioItem['visibility']>('public');
  const add = useMutation({
    mutationFn: () => api.addPortfolio({ title, url, description, visibility }),
    onSuccess: () => {
      setTitle('');
      setUrl('');
      setDescription('');
      q.refetch();
    },
  });
  // A piece is the person's own, added again in seconds: a second tap removes it (the founder, 2026-11-13), never a popup.
  const ask = useTapTwice<string>();
  const remove = useMutation({
    mutationFn: (id: string) => api.removePortfolio(id),
    onSuccess: () => {
      q.refetch();
    },
  });
  const items = q.data?.items ?? [];
  return (
    <section className="mt-lg" aria-labelledby="portfolio-heading">
      <h2 id="portfolio-heading" className="text-title2">
        Portfolio
      </h2>
      <p className="mt-xs m-0 text-subhead text-ink-soft">Your best work, as links. Public ones show on your page, and up to five go with each application.</p>
      {q.data && items.length === 0 && <p className="mt-sm m-0 text-subhead text-ink-soft">Nothing here yet. Add the piece you are proudest of.</p>}
      <ul className="mt-sm flex list-none flex-col gap-xs p-0 m-0">
        {items.map((it) => (
          <li key={it.id} className="flex items-start gap-sm rounded-tile bg-card p-sm shadow-toy-soft">
            <span className="min-w-0 flex-1">
              <a href={it.url} target="_blank" rel="noreferrer" className="block truncate text-card-title underline-offset-4 hover:underline">
                {it.title}
              </a>
              {it.description && <span className="block text-card-note text-ink-soft">{it.description}</span>}
              <span className="block text-caption text-ink-mute">{it.visibility === 'public' ? 'Public' : 'Only you'}</span>
            </span>
            <Button
              variant="ghost"
              className={`shrink-0 ${ask.isArmed(it.id) ? 'red-armed' : ''}`}
              aria-label={`${ask.isArmed(it.id) ? 'Tap again to remove' : 'Remove'} ${it.title}`}
              onClick={() => {
                remove.reset();
                ask.tap(it.id, () => remove.mutate(it.id, { onSuccess: afterRemove('Piece removed.') }));
              }}
              disabled={remove.isPending}
            >
              <span aria-hidden={ask.isArmed(it.id) || undefined}>{ask.isArmed(it.id) ? 'Tap again to remove' : 'Remove'}</span>
<span className="sr-only" aria-live="polite">{ask.isArmed(it.id) ? 'Tap again to remove' : ''}</span>
            </Button>
          </li>
        ))}
      </ul>
      {remove.isError && <ErrorLine e={remove.error} className="mt-xs" />}
      <form
        className="mt-sm flex flex-col gap-md rounded-card bg-card p-md shadow-toy-soft"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && url.trim()) add.mutate();
        }}
      >
        <label className="block">
          <span className="block text-subhead font-semibold">Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Link</span>
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} required placeholder="https://" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">One line about it</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} className={FIELD} />
        </label>
        <fieldset className="m-0 border-0 p-0">
          <legend className="text-subhead font-semibold">Who sees it</legend>
          <div className="mt-xs flex flex-wrap gap-xs">
            {(
              [
                ['public', 'Everyone'],
                ['private', 'Only you'],
              ] as [PortfolioItem['visibility'], string][]
            ).map(([v, label]) => (
              <button key={v} type="button" aria-pressed={visibility === v} onClick={() => setVisibility(v)} className={`toy min-h-[36px] md:min-h-[44px] tap-pad rounded-pill border-2 px-sm py-0 md:py-xs text-subhead font-medium ${visibility === v ? 'border-ink bg-ink text-on-ink' : 'toy-soft border-line bg-card'}`}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <ErrorLine e={add.isError ? add.error : null} />
        <Button type="submit" full disabled={add.isPending || !title.trim() || !url.trim()}>
          Add to portfolio
        </Button>
      </form>
    </section>
  );
}
