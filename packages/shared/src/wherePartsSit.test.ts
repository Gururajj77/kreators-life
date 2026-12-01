import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOW_TO } from './help';
import { RECHECK_DAYS } from './lifePlan';
import { TERMS } from './terms';

// Where a part sits, and the words that send people there, agree (2026-11-30, round 11's review of the load cuts): a fold that moved a button
// took the popup drives, /privacy, Help and the lessons with it, and a short line hid a promise on a phone. Each check reads the screen's own
// source, so a later move that breaks one says so here instead of in a drive the lead runs at the end.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const WEB = '../../../apps/web/src/';
const you = () => read(`${WEB}screens/You.tsx`);
const tower = () => read(`${WEB}screens/Tower.tsx`);
/** The source from a marker to the next one after it. */
const between = (src: string, from: string, to: string) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + from.length);
  expect(a, `missing ${from}`).toBeGreaterThan(-1);
  expect(b, `missing ${to} after ${from}`).toBeGreaterThan(a);
  return src.slice(a, b);
};

describe('Profile, Account holds export and delete, as /privacy and Privacy choices say', () => {
  it('Your data is a card inside the Account fold, with the buttons the words name', () => {
    const account = between(you(), 'id="account-settings"', '<div data-land="dates">');
    for (const w of ['Change password', 'Sign out everywhere', 'id="your-data"', 'Export my data', 'Erase everything', 'Delete my account']) expect(account).toContain(w);
    expect(read(`${WEB}site/policyText.ts`)).toContain('Profile, Account');
    expect(read(`${WEB}components/PrivacyChoices.tsx`)).toContain('export and delete are under Account');
  });
  it('a hash to #your-data opens the Account fold that holds it (the inactivity note)', () => {
    expect(you()).toMatch(/<div data-land="your-data">\s*<Fold id="account-settings"/);
  });
  it('a device-only account sees Account open, so Create an account stays in view', () => {
    expect(you()).toMatch(/<Fold id="account-settings" title="Account"[^>]*defaultOpen=\{!user\.email\}/);
  });
  it('the popup drives open Account before its three popups', () => {
    const cases = read('../../../scripts/smoke/popupCases.mjs');
    for (const key of ['password', 'delete-account', 'erase']) expect(cases).toMatch(new RegExp(`key: '${key}', path: '/you', steps: \\[/\\^Account/, `));
  });
});

describe('a promise a page needs is never cut on a phone', () => {
  it('the gratitude card says who sees the lines at every width', () => {
    const src = read(`${WEB}components/GratitudeCard.tsx`);
    expect(src).toContain('Only you see them, unless you share the Gratitude table');
    expect(src).not.toMatch(/hidden sm:[a-z]+">\s*Only you see them/);
  });
  it('Home says "Results first" only where Your numbers sits first, never by width alone', () => {
    const src = read(`${WEB}screens/Home.tsx`);
    expect(src).not.toMatch(/sm:inline">Results first/);
    expect(src).toContain("lede={phone ? 'Your results so far.' : 'Results first. Everything below is what moves them.'}");
  });
});

describe('Pillars: one solid action and one way to the monthly check', () => {
  it('the check card is in the card look, never ink, and the life map leaves out its own link while it shows', () => {
    const card = between(tower(), 'function CheckDueCard(', '\n}\n');
    expect(card).not.toContain('bg-ink');
    expect(card).toContain('bg-card');
    expect(tower()).toContain('<LifeMapPanel checkDue={due} />');
    // A band user has no monthly check yet (2026-12-01, round 12, workflow B), so the link may also wait on `!banded`.
    expect(read(`${WEB}components/LifeMapPanel.tsx`)).toMatch(/\{!checkDue && (?:!banded && )?\(\s*<Link to="\/session\?check=monthly"/);
  });
  it('the card, the glossary and Help describe the same short check', () => {
    const card = between(tower(), 'function CheckDueCard(', '\n}\n');
    expect(card).toContain('A few quick taps and a few lines');
    expect(card).not.toMatch(/Walk your areas/);
    expect(TERMS['monthly check']).toMatch(/a few quick taps/);
    expect(HOW_TO.tower.steps.join(' ')).toMatch(/monthly check asks a few lines/);
  });
  it('due reads the review as the server keeps it, not a guess from the device’s zone', () => {
    expect(tower()).toContain('c.monthlyDue <= today');
    expect(read('../../../apps/api/src/routes/session.ts')).toContain('monthlyDue: c.next_monthly');
  });
  it('with no contract, due counts from the check’s own day in the account’s zone, the day the plan’s dueOn counts from', () => {
    // Tower's half: the server's day first, plus the same thirty days as the plan; the device's day of the check only for an older answer.
    const fn = between(tower(), 'function checkDue(', '\n}\n');
    expect(fn.indexOf('c.monthlyDue <= today')).toBeLessThan(fn.indexOf('s.latestCheck?.day'));
    expect(fn).toContain('const own = s.latestCheck?.day;');
    expect(fn).toMatch(/const day = own && DAY_RE\.test\(own\) \? own : localDateTimeValue\(new Date\(at\)\)\.slice\(0, 10\);/);
    expect(fn.indexOf('localDateTimeValue(new Date(at))')).toBeGreaterThan(fn.indexOf('s.latestCheck?.day'));
    expect(fn).toMatch(/return addDays\(day, CHECK_EVERY\) <= today;\s*$/);
    expect(tower()).toContain(`const CHECK_EVERY = ${RECHECK_DAYS};`);
    // The server's half: the newest check of any kind in the plan's own order, its day read in the account's zone (dayInZone, the plan's dayOf).
    const newest = between(read('../../../apps/api/src/routes/session.ts'), 'async function newestCheckRead(', '\n}\n');
    expect(newest).toContain('ORDER BY created_at DESC, rowid DESC LIMIT 1');
    expect(newest).toContain('day: dayInZone(zone, new Date(row.created_at))');
  });
  it('a cold visit holds the check card’s room while the session loads', () => {
    expect(tower()).toMatch(/hint\?\.map && hint\.due && \(\s*<Ghost className="mt-md">\s*<CheckDueCard className="" \/>/);
  });
  it('the focus line lists names as a sentence does, never "a and b and c"', () => {
    const summary = between(tower(), 'function MapSummary(', '\n}\n');
    expect(summary).not.toContain("join(' and ')");
    expect(tower()).toMatch(/namesInWords\(names, 'and'\)/);
  });
});

describe('Help and the lessons name where things sit now', () => {
  it('Home’s period step says where it waits on a phone; the 7RP reference is not said to end the page', () => {
    expect(HOW_TO.home.steps.join(' ')).toMatch(/On a phone it waits in More on Home/);
    expect(HOW_TO.home.steps.length).toBe(5);
    expect(HOW_TO.tower.steps.join(' ')).not.toMatch(/ends with a 7RP reference/);
  });
  it('the lessons follow the Profile tab’s folds and Home’s More on Home', () => {
    const lesson = (p: string) => read(`../../../scripts/${p}`);
    expect(lesson('onboarding-guide/lessons/16-switching-apps.md')).not.toMatch(/same groups, all open/);
    expect(lesson('onboarding-guide/lessons/01-welcome-and-first-steps.md')).toMatch(/Change your tags/);
    expect(lesson('onboarding-guide/lessons/06-home.md')).toMatch(/More on Home/);
    expect(lesson('onboarding-guide/lessons/15-privacy-and-your-data.md')).toMatch(/open \*\*Account\*\* under Settings/);
    expect(lesson('admin-guide/lessons/05-profile-apps-public-page.md')).toMatch(/Change your tags/);
  });
});
