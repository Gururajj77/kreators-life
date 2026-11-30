// Every kind of popup and the way in to each (drive-popups.mjs checks their rails, drive-tips.mjs the names their buttons show). Moved here
// from drive-popups.mjs on 2026-11-12 so both open them the same way.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const MODAL = '[role="dialog"][aria-modal="true"]';

// A way in: the first visible control whose words or label match, in order. `min` and `max` hold a popup to the widths it exists at.
// `frame` names a popup that is not a Sheet, `close` its Close, and `rails` how many buttons its rail should hold at least.
// `phoneClose: 'header'` is a popup whose Close leaves the rail on a phone (the app's `md` step not met: under 48rem wide or 30rem tall)
// for the panel's own header, the rail then hidden: drive-popups checks that one visible Close there instead of the rail, and on a laptop
// counts only a Close that is drawn (the header's, hidden there, is not one that "stays inside the panel").
export const CASES = [
  { key: 'week-plan', path: '/today', steps: [/^Plan my week$/], rails: 2 },
  { key: 'sign-out', path: '/you', steps: [/^Sign out$/] },
  // Profile's Settings (2026-11-30): Change password, Erase everything and Delete my account sit inside the closed Account fold (Your data is a
  // card in it), so the fold opens first. Its button reads its title, then its hint (the email), so the step is anchored at the start only.
  { key: 'password', path: '/you', steps: [/^Account/, /^Change password$/] },
  { key: 'delete-account', path: '/you', steps: [/^Account/, /^Delete my account$/] },
  { key: 'erase', path: '/you', steps: [/^Account/, /^Erase everything$/] },
  { key: 'money-out', path: '/finance', steps: [/^Money out$/] },
  { key: 'owed', path: '/finance', steps: [/^Owed$/] },
  { key: 'budgets', path: '/finance', steps: [/^Budgets$/] },
  { key: 'write-post', path: '/community', steps: [/^Write a post$/] },
  { key: 'new-entry', path: '/journal', steps: [/^New entry$/] },
  { key: 'launch-reward', path: '/win', steps: [/^Launch a reward$/] },
  { key: 'start-club', path: '/run', steps: [/^Start a club$/] },
  { key: 'new-program', path: '/school', steps: [/^New program$/] },
  { key: 'sell', path: '/store', steps: [/^Sell something$/] },
  { key: 'timer-settings', path: '/mindful', steps: [/^Timer settings$/] },
  { key: 'task-picker', path: '/mindful', steps: [/^Focus on a task$/] },
  { key: 'apps-menu', path: '/home', steps: [/^Apps menu$/], max: 767 },
  { key: 'month-day', path: '/today', steps: [/^Month calendar$/, /(no tasks|\d+ tasks?)/] },
  { key: 'read-all', path: '/cards/funflow', steps: [/^Draw a card$/, /^Draw a card$/, /^Draw a card$/, /^Draw a card$/, /^Read all$/], optional: true },
  { key: 'water-sheet', path: '/cards/funflow', steps: [/^Water and reminders/], min: 768, rails: 4 },
  { key: 'tab-all', path: '/inbox', steps: [/^All$/], optional: true },
  // A sheet over a sheet: a project's edit sheet on a pillar page, then asking before removing it and everything it holds up. (A movement
  // in Fitness's day sheet was the case until 2026-11-13, when small personal removes became a second tap with no popup.)
  { key: 'nested-confirm', path: '/realm/self', steps: [/^\d+Projects \d/, /Holds up:/, /^Remove this project$/], nested: true, optional: true },
  { key: 'bubble', path: '/today', steps: [/^Water \d/], min: 1024, frame: '[role="dialog"][aria-label="Water and reminders"]', close: 'Close water and reminders', rails: 4 },
  // The assistant (2026-11-17): on a phone the panel fills the window and its Close sits in its own header; on a laptop it is in the rail.
  { key: 'assistant', path: '/today', steps: [/^Open the assistant$/], frame: '[data-assistant-panel]', close: 'Close', rails: 1, phoneClose: 'header' },
  // Admin's sheets (2026-11-09): the account must be an admin (shots-all.mjs makes one).
  { key: 'admin-override', path: '/admin?tab=flags', steps: [/^Add override$/] },
  { key: 'admin-listing', path: '/admin?tab=listings', steps: [/^New event$/] },
  { key: 'admin-discount', path: '/admin?tab=discounts', steps: [/^Make a code$/] },
  { key: 'admin-connections', path: '/admin?tab=people', steps: [/^Connections of /] },
  { key: 'admin-delete', path: '/admin?tab=people', steps: [/^Delete (?!all)/] },
];

/**
 * Opens one case on a page that is already signed in: goes to its path, answers no unasked privacy card, and taps each step in turn (in
 * the top popup once one is open). Returns whether it opened and the name of what was tapped last (focus goes home to it).
 */
export async function openCase(page, c, origin) {
  await page.goto(`${origin}${c.path}`, { waitUntil: 'networkidle2', timeout: 25000 });
  await sleep(400);
  // An unanswered privacy card is not the subject here.
  await page.evaluate(() => {
    for (const b of document.querySelectorAll('[role="dialog"]:not([aria-modal]) button')) if (/^Reject all$/.test(b.textContent.trim())) b.click();
  });
  let opened = true;
  let openerName = '';
  for (const step of c.steps) {
    const hit = await page.evaluate(
      (src, flags, top) => {
        const re = new RegExp(src, flags);
        const open = [...document.querySelectorAll(top)].pop();
        const list = [...(open ?? document).querySelectorAll('button, a, [role="button"]')].filter((b) => b.getClientRects().length > 0 && !b.disabled);
        const el = list.find((b) => re.test(b.textContent.trim())) ?? list.find((b) => re.test(b.getAttribute('aria-label') ?? ''));
        if (!el) return false;
        el.scrollIntoView({ block: 'center' });
        el.focus();
        el.click();
        return el.getAttribute('aria-label') || el.textContent.trim();
      },
      step.source,
      step.flags,
      MODAL,
    );
    if (!hit) {
      opened = false;
      break;
    }
    openerName = hit;
    await sleep(600);
  }
  return { opened, openerName };
}
