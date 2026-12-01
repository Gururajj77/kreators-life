/**
 * Every rate limit in the app, in one place. Change a number here and it changes everywhere.
 * A limit counts hits per window: by the signed-in person, or by the address on the doors that
 * take no session. Going over answers 429 with Retry-After and words that say how long the window has left (`tooMany` and `waitWords` in
 * ops.ts): "too many tries, try again in about 23 minutes", "too many tries, wait a minute" in its last minute, and "too many tries today,
 * try again tomorrow" for a day. A refusal more than LOG_OVER (100) past its limit writes nothing and leaves no line in Logs.
 */
export const LIMITS = {
  // Doors without a session, counted per address.
  signin: { max: 10, windowSec: 60 },
  /** Per email, whatever the address, on top of the per-address limit. */
  signinEmail: { max: 20, windowSec: 900 },
  signup: { max: 10, windowSec: 3600 },
  forgot: { max: 10, windowSec: 3600 },
  /** Per email: a reset link goes out at most this often. */
  forgotEmail: { max: 3, windowSec: 3600 },
  reset: { max: 20, windowSec: 3600 },
  /**
   * Device sessions (POST /auth/anon, Welcome's door), per address (an IPv6 sender by its /64): ten an hour, the same as `signup` (2026-11-29, the
   * founder: "apply best practice"; sixty before). One person makes one per device, and Welcome makes it only when the device holds none, so ten
   * leaves room for a family or a classroom behind one shared address (mobile networks in India share an IPv4 between many phones), and an event's
   * page, which makes one per guest before their sign-up, is held by `signup`'s ten in any case. Each one is an account row the free plan writes;
   * sixty an hour let one address make 1,440 a day.
   */
  anon: { max: 10, windowSec: 3600 },
  lead: { max: 5, windowSec: 60 },
  /** The same lead form over an hour, per address: five a minute alone let one address leave 7,200 made-up leads and inbox notes a day (2026-11-29). */
  leadHour: { max: 20, windowSec: 3600 },
  /**
   * Guesses at the shared admin key (X-Admin-Key on /api/admin): ten in ten minutes, then even the right key waits. A right key takes its place
   * back and an admin's own session never takes one (`adminKeyDoor` in ops.ts). Ten, since the Admin screen opens with five calls at once.
   */
  adminKey: { max: 10, windowSec: 600 },
  // Signed in, counted per person.
  checkout: { max: 10, windowSec: 60 },
  post: { max: 10, windowSec: 3600 },
  reply: { max: 30, windowSec: 3600 },
  like: { max: 120, windowSec: 3600 },
  follow: { max: 60, windowSec: 3600 },
  /** Chat messages: Bond, circle tables and pre-owned listings. */
  message: { max: 120, windowSec: 3600 },
  /** Friend requests, introductions and new chats. */
  intro: { max: 20, windowSec: 3600 },
  offer: { max: 20, windowSec: 3600 },
  /** Things a person puts up: listings, products, events, clubs, opportunities, proposals, rewards. */
  create: { max: 30, windowSec: 3600 },
  ticket: { max: 5, windowSec: 3600 },
  /** Applications and entries: Work, Win, Club, collabs. */
  apply: { max: 10, windowSec: 3600 },
  /** Run entries with a start code. */
  entry: { max: 10, windowSec: 3600 },
  /** Content research runs: reads, searches, outliers, transcripts. Each one reaches out to another site. */
  research: { max: 40, windowSec: 3600 },
  /** Pieces the strategist writes. Each one is a model call. */
  generate: { max: 20, windowSec: 3600 },
  /** The setup chat's save: tags, goals and the apps that come on. */
  setup: { max: 20, windowSec: 3600 },
  /** Attendee codes typed at an event: Party and Circles. Wrong guesses count, so a custom word cannot be guessed at. */
  claim: { max: 10, windowSec: 3600 },
  /** Water taps, and making or changing a reminder. */
  reminder: { max: 240, windowSec: 3600 },
  /** Pictures and GIFs a person uploads. */
  upload: { max: 30, windowSec: 3600 },
  /** Messages typed to the assistant. Each one is a model call paid in credits; the plan's own caps come on top. */
  assistant: { max: 60, windowSec: 3600 },
  /** "Read with AI" on the strategy session's map card. A model call paid in credits, a line at a time. */
  feelings: { max: 30, windowSec: 3600 },
  /** Lines typed to the Companion, on any path: the model, Workers AI or the rules. Stop is counted with them. */
  companion: { max: 60, windowSec: 3600 },
  /** Coaching asks: a coach asking a student, a student asking a coach, and asking the team to be made a life coach. */
  coachAsk: { max: 20, windowSec: 3600 },
  /** Connections the team makes or ends in Admin, Connect people. /admin is a door before the session check, so it counts per address. */
  connect: { max: 60, windowSec: 3600 },
  /** What a life coach writes for a student: notes, and tasks added or changed. */
  coachWrite: { max: 60, windowSec: 3600 },
  /** A coach's page for one student: a period's report and the patterns, each many reads on the server. */
  coachRead: { max: 300, windowSec: 3600 },
  /** The box on Coaching looking up a @username or friend code as the coach types (one read 300 ms after the last key). */
  coachLookup: { max: 120, windowSec: 3600 },
  /** Opening or answering a coach's invite link, per address. */
  coachJoin: { max: 60, windowSec: 3600 },
  /** The same, per coach whatever the address, so a shared link cannot be worn out or used to fill a coach's list. */
  coachJoinLink: { max: 300, windowSec: 3600 },
  /** A broken screen reporting itself, per address. */
  clientError: { max: 20, windowSec: 600 },
  /** A page's speed numbers, sent once as the visitor leaves it, per address. */
  vitals: { max: 60, windowSec: 3600 },
  /** A copyright notice or counter-notice sent through the public form, and a one-click unsubscribe, per address. */
  notice: { max: 5, windowSec: 3600 },
  unsubscribe: { max: 30, windowSec: 3600 },
  /** Finishing the Discover quiz: each one is scored and kept. */
  discover: { max: 30, windowSec: 3600 },
  /** Saving the timer settings, which happens as a person taps a stepper or a switch. */
  prefs: { max: 240, windowSec: 3600 },
  /** Gratitude for the day on Journal, saved as the person types (one save 800 ms after the last change), so a few dozen saves a day. */
  gratitude: { max: 240, windowSec: 3600 },
  /** The Journal's morning and evening cards (round 12): a pick and a line a card, kept one tap at a time, so a few saves a day. */
  reflection: { max: 240, windowSec: 3600 },
  /**
   * Reading Emerging (GET /insights and /insights/dashboard), per person. Every screen shares one cached answer per device day (2026-11-05),
   * so a person asks a few times an hour; stepping through periods on the page (2026-11-07) asks twice a step, so someone looking back over a
   * year stays well inside this. Each ask rebuilds weeks of rows, so a script looping on it is held to it.
   */
  insights: { max: 240, windowSec: 3600 },
  /**
   * Reading a Leaderboard board (GET /leaderboard), per person. The season and badge sorts visit every task of up to 200 people; a person
   * stepping through boards asks once a change (2026-11-29). Its own name, so Emerging's `insights` budget is never shared.
   */
  leaderboard: { max: 300, windowSec: 3600 },
  /**
   * Search under the box as a person types (GET /search, one ask 300 ms after the last key), per person. Each search reads several whole tables
   * (people, posts, products, store items) when few rows match, so a script looping on it is held to this (2026-11-29).
   */
  search: { max: 240, windowSec: 3600 },
  /**
   * The Done tasks page (GET /today/done-list, 2026-11-30), per person: one ask a period, filter, sort, view or page change, and a search 300
   * ms after the last key. All time reads every ticked task's numbers through its index, so a script looping on it is held to this.
   */
  doneList: { max: 300, windowSec: 3600 },
  /**
   * The same page's numbers (`numbers=1`: the period's aggregate, the comparison and its projects, each a walk of every tick in the period),
   * per person, counted beside `doneList` (the round-10 review, 2026-11-30). The screen asks for them only when the period changes or a write
   * marked them stale, so a page turn, a sort, a view or a filter never spends one; this holds a script asking for All time's numbers in a
   * loop to well under the rows a day allows.
   */
  doneListNumbers: { max: 120, windowSec: 3600 },
  /**
   * All tables (2026-11-13): reading a page of a table, per person, whoever's tables they are (their own, a student's as a coach, a member's as
   * an admin). Each page is one round trip of reads; paging, sorting and filtering a big table asks a few times a minute at most.
   */
  tables: { max: 600, windowSec: 3600 },
  /** All tables' "Download all": up to 5,000 rows a file, so thirty an hour. */
  tablesCsv: { max: 30, windowSec: 3600 },
  /**
   * And ten a day, per person, whoever's tables they are (their own, a student's, a member's): at most 5,000 rows a file, so one person reads at
   * most about 50,000 rows a day this way. Thirty an hour all day would be past the free plan's daily rows for everyone (2026-11-13).
   */
  tablesCsvDay: { max: 10, windowSec: 86400 },
  /**
   * All tables' Select, Delete and Select all (POST /tables/:table/bulk: every round, its preview and the matching ids), per person. A round
   * reaches a few rows (each is its app's own route), so a hundred rows take some forty calls; this holds about six of those an hour, apart from
   * `prefs`, so a big clean-up never locks the everyday settings saves (the review of 2026-11-14).
   */
  tablesBulk: { max: 240, windowSec: 3600 },
  /**
   * A row's change through All tables: the Edit door (POST /tables/:table/edit), and each delegated row call that would spend `prefs` (`VIA_TABLES`
   * below), per person. A thousand rows an hour, apart from `prefs`. Only a call the Tables doors made themselves inside the Worker spends it
   * (`tablesCalls` in assistant/dispatch.ts); the `X-Kreators-Via: tables` header alone counts for nothing, so a person who sends it still spends `prefs`.
   */
  tablesRows: { max: 1000, windowSec: 3600 },
  /** Everyday Agency work: moving a deliverable, a note, a time entry. */
  agency: { max: 600, windowSec: 3600 },
  /** Asking someone to join your Agency team: an inbox note and maybe a friend request go out, so twenty a day. */
  teamInvite: { max: 20, windowSec: 86400 },
  /** Inviting someone to a private School program: an inbox note goes out each time, so a hundred a day (a cohort's worth). */
  programInvite: { max: 100, windowSec: 86400 },
  /** Inviting someone to a private course: each sends an inbox note, so a hundred a day is room for a class without a way to spam. */
  courseInvite: { max: 100, windowSec: 86400 },
  /** Asking whether a discount code works, per person; the same number again per address (`discountAddress`), so many accounts on one address cannot guess codes. */
  discount: { max: 20, windowSec: 600 },
  discountAddress: { max: 60, windowSec: 600 },
  /** Emailing a copy of an invoice, agreement or document to a client: real mail goes out, so it is held to ten an hour per person. */
  docEmail: { max: 10, windowSec: 3600 },
  /** A client at their link: approving, sending back, commenting, accepting. The link is the only key, so it is counted per address. */
  portal: { max: 30, windowSec: 600 },
  /**
   * A client's onboarding form saving as they go, per address: every field left saves, so a long form makes many saves. A budget of its
   * own, so the saves never use up `portal` and the one Send at the end is never refused.
   */
  onboardingSave: { max: 300, windowSec: 600 },
  /** The client's brief answers at an agreement link, saved as they type (PUT /public/contracts/:token/answers): generous like onboardingSave, and its own budget, so it never eats `portal`, which signing and comments use. */
  contractAnswers: { max: 300, windowSec: 600 },
  /** Sending the onboarding form, per address: it is sent once, so ten in ten minutes is room for a retry after a typing slip. */
  onboardingSubmit: { max: 10, windowSec: 600 },
  /** The password on a client link, per address: five tries in ten minutes. */
  portalLogin: { max: 5, windowSec: 600 },
  /** The same password, per client whatever the address, so many addresses cannot share the guessing. */
  portalLoginLink: { max: 20, windowSec: 600 },
  /** A client asking for a new password from the lock screen, per address: it needs no session, so it is held to three an hour. */
  portalPasswordAsk: { max: 3, windowSec: 3600 },
  /** The password on a team link (the client's own team), per address: five tries in ten minutes, a budget of its own. */
  teamLinkLogin: { max: 5, windowSec: 600 },
  /** The same team link's password, per client whatever the address. */
  teamLinkLoginLink: { max: 20, windowSec: 600 },
  /** A client choosing a retainer length, and the owner's lifecycle calls (stage, password, offer, confirm). */
  lifecycle: { max: 120, windowSec: 3600 },
  /** Changing the password from Profile, per person: the current password is checked, so a stolen session cannot guess it. */
  passwordChange: { max: 5, windowSec: 900 },
  /**
   * The current password typed before the export, erasing progress or deleting the account (2026-11-29, the founder: "ask password"), per
   * person whatever the route, each password tried (`passwordAsk` in routes/me.ts), as sign-in counts per email.
   */
  accountPassword: { max: 10, windowSec: 900 },
  /** Sign out everywhere on the Profile tab, per person (2026-11-29). */
  signOutAll: { max: 10, windowSec: 3600 },
  /** Opening a device-only account again after it closed for a year unused (POST /auth/reopen), per address (2026-11-29). */
  reopen: { max: 20, windowSec: 3600 },
  /** Lines written in Community and Bond channels. A room is chattier than a one-to-one chat, so this is above `message`. */
  channelMessage: { max: 180, windowSec: 3600 },
  /** The public list of events and one event's landing page (/events, /events/:id), read without an account, per address. */
  eventsPublic: { max: 300, windowSec: 600 },
  /**
   * A creator's public page by id and a product page (GET /public/people/:id, /public/products/:id), per address: neither has a shared copy,
   * since each reads its viewer. Generous, so a real visitor never meets it; it bounds one script looping on a page (2026-11-29).
   */
  publicRead: { max: 300, windowSec: 600 },
  /** Joining an event from its public page (POST /party/events/:id/arrive), per person. */
  eventJoin: { max: 30, windowSec: 3600 },
  /** Whether an invite code works (GET /public/invite/:code), per address: enough for a few typos, too few to guess at a ten-character code. */
  inviteCheck: { max: 30, windowSec: 600 },
  /** Joining the waitlist, per address. The answer is the same for every email, and a new row sends one mail. */
  waitlist: { max: 5, windowSec: 3600 },
  /** Making invite codes (up to twenty at a time) and taking one back, per person. */
  inviteMake: { max: 30, windowSec: 3600 },
  /**
   * Task writes on Daily and a pillar page, per person (2026-11-29): making, changing, ticking, unticking and deleting a task and its subtasks.
   * Generous, so a real planning session never meets it; it bounds a client stuck in a loop, since rows written are a daily limit for everyone.
   */
  task: { max: 600, windowSec: 3600 },
  /**
   * The whole data export (GET /me/export), per person: it reads every table the person has in one go, some of them not through a per-person
   * index, so thirty a day. A person needs one; a script looping on it would spend the free plan's daily rows for everyone (2026-11-29).
   */
  dataExport: { max: 30, windowSec: 86400 },
  /** A creator's broadcast, per person: each one writes a note into every follower's or buyer's inbox, so five an hour (2026-11-29). */
  broadcast: { max: 5, windowSec: 3600 },
  /**
   * Explore on the public site (the list, its counts and one listing), per address, read without an account (2026-11-29). Each ask reads up to
   * a few hundred rows; the numbers match the public events list. /api/* runs Worker first (run_worker_first in wrangler.jsonc), so no CDN copy
   * sits in front of it: the one copy is this data centre's Workers cache, and the count is taken only when that cache has none (wired in
   * routes/explore.ts after its cache, not in ROUTE_LIMITS), so a visitor answered from the copy writes no row for it.
   */
  explorePublic: { max: 300, windowSec: 600 },
  /** A tap on a link block of a public page (POST /public/:handle/click), per address: the owner reads these as real taps (2026-11-29). */
  pageClick: { max: 60, windowSec: 600 },
  /**
   * A tracked link's click (/go/:code) and a partner link's tap (/out/:kind/:id), per address and per link: past this the redirect still goes
   * out at once and only the row is not written, so a script cannot inflate a creator's numbers (2026-11-29). Read in routes/go.ts.
   */
  linkClick: { max: 20, windowSec: 600 },
  /**
   * Dev Tools' change log and growth funnel (GET /internal/changelog and /internal/funnel), per person, team only (2026-11-29). The log's
   * search asks once 300 ms after the last key; the funnel reads up to 5,000 accounts, so a script looping on it is held to this.
   */
  devTools: { max: 600, windowSec: 3600 },
  /**
   * A pillar page's 7RP reference (GET /pillars/:key/reference, 2026-11-30), per person: read once when its fold opens, so 300 an hour is far
   * past a person reading all seven again and again. It only bounds repeat reads: each answer is a whole pillar's card, so seven reads give
   * any session the whole table. What keeps the table in the app is that the Worker serves it only to a session (a visitor gets 401), never
   * as a file under /assets/, the public site or AI chat; who may hold a session is the sign-up's rule (Invite only), not this limit's.
   */
  pillarReference: { max: 300, windowSec: 3600 },
  /**
   * Clear my pillars and Clear this pyramid (POST /pillars/clear and /pillars/:key/clear, 2026-12-01, clearPillars.ts), per person. Each asks
   * in a sheet first and removes every pyramid node and open task in one batch, which writes every row it removes times its indexes, so ten
   * an hour is room for a person who clears a few pillars one by one and a cap on a script.
   */
  clearPillars: { max: 10, windowSec: 3600 },
  /**
   * The band finder's words (GET /band/words, 2026-12-01, round 12), per person: one step's keys at a time (the picks, the reveal, the marker),
   * as the 7RP reference is read. 300 an hour is far past a person going back and forth through a run; it bounds repeat reads.
   */
  bandWords: { max: 300, windowSec: 3600 },
  /**
   * Admin's Band finder (2026-12-01, round 12), per super admin: reading every line of the bank and saying OK is 295 writes, so 600 an hour
   * leaves room for a full read and the pilot list's changes.
   */
  bandAdmin: { max: 600, windowSec: 3600 },
} as const;

export type LimitName = keyof typeof LIMITS;

/**
 * A delegated row call from All tables spends this budget in place of the route's own: only the Request the edit and bulk doors' caller built in
 * this Worker (`tablesCalls` in assistant/dispatch.ts, read by `rateLimit` in ops.ts), never a request that only carries the `X-Kreators-Via: tables`
 * header, which anyone can send. Only `prefs` and `task` (a clean-up of tasks never locks Daily's own task writes, 2026-11-29): every other route
 * limit (create, message, checkout and the rest) holds as it is, so Tables never makes a thing cheaper to do than it is on its own screen (the
 * review of 2026-11-14).
 */
export const VIA_TABLES: Partial<Record<LimitName, LimitName>> = { prefs: 'tablesRows', task: 'tablesRows' };

type Door = { method: 'POST' | 'PATCH' | 'PUT' | 'DELETE'; path: string; limit: LimitName };
/** The same doors for the channels of each app: /community/channels (public, guides) and /bond/channels (private, friends). */
const CHANNEL_DOORS: Door[] = (['community', 'bond'] as const).flatMap((app): Door[] => [
  { method: 'POST', path: `/${app}/channels`, limit: 'create' },
  { method: 'PATCH', path: `/${app}/channels/:id`, limit: 'prefs' },
  { method: 'POST', path: `/${app}/channels/:id/archive`, limit: 'prefs' },
  { method: 'POST', path: `/${app}/channels/:id/join`, limit: 'follow' },
  { method: 'POST', path: `/${app}/channels/:id/leave`, limit: 'follow' },
  { method: 'POST', path: `/${app}/channels/:id/members`, limit: 'intro' },
  { method: 'DELETE', path: `/${app}/channels/:id/members/:userId`, limit: 'prefs' },
  { method: 'POST', path: `/${app}/channels/:id/messages`, limit: 'channelMessage' },
  { method: 'DELETE', path: `/${app}/channels/:id/messages/:mid`, limit: 'prefs' },
  { method: 'POST', path: `/${app}/channels/:id/messages/:mid/report`, limit: 'ticket' },
  { method: 'POST', path: `/${app}/channels/:id/messages/:mid/block-author`, limit: 'follow' },
]);

/** Which doors each limit guards: the method and the path under /api. Patterns follow Hono's. */
export const ROUTE_LIMITS: readonly {
  /** GET only for a read heavy enough to need one (Emerging), or a door every method goes through (the admin key). */
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  limit: LimitName;
  /** Count the address instead of the person. */
  by?: 'address';
  /** Count only a request whose body carries a discount code, so an ordinary checkout, enrolment or RSVP never spends the code budget. `adminKey` counts only a wrong key. */
  when?: 'discountCode' | 'appPrefs' | 'datePrefs' | 'dailyView' | 'intake' | 'adminKey' | 'session' | 'doneNumbers';
}[] = [
  ...CHANNEL_DOORS,
  ...(['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] as const).map((method) => ({ method, path: '/admin/*', limit: 'adminKey' as const, by: 'address' as const, when: 'adminKey' as const })),
  { method: 'POST', path: '/auth/signin', limit: 'signin' },
  { method: 'POST', path: '/auth/signup', limit: 'signup' },
  { method: 'POST', path: '/auth/forgot', limit: 'forgot' },
  { method: 'POST', path: '/auth/reset', limit: 'reset' },
  { method: 'POST', path: '/auth/anon', limit: 'anon' },
  { method: 'POST', path: '/auth/reopen', limit: 'reopen' },
  { method: 'POST', path: '/public/:handle/lead', limit: 'lead' },
  { method: 'POST', path: '/public/:handle/lead', limit: 'leadHour' },
  { method: 'POST', path: '/store/:productId/checkout', limit: 'checkout' },
  { method: 'POST', path: '/community', limit: 'post' },
  { method: 'POST', path: '/community/:id/replies', limit: 'reply' },
  { method: 'POST', path: '/community/:id/like', limit: 'like' },
  { method: 'POST', path: '/community/follow/:userId', limit: 'follow' },
  { method: 'POST', path: '/store/follow/:handle', limit: 'follow' },
  { method: 'POST', path: '/bond/chats/:id/messages', limit: 'message' },
  { method: 'POST', path: '/circles/groups/:id/messages', limit: 'message' },
  { method: 'POST', path: '/market/listings/:id/messages', limit: 'message' },
  { method: 'POST', path: '/bond/intros', limit: 'intro' },
  { method: 'POST', path: '/bond/friends', limit: 'intro' },
  { method: 'POST', path: '/bond/chats', limit: 'intro' },
  { method: 'POST', path: '/market/listings/:id/offers', limit: 'offer' },
  { method: 'POST', path: '/market/listings', limit: 'create' },
  { method: 'POST', path: '/studio/products', limit: 'create' },
  { method: 'POST', path: '/studio/products/:id/invites', limit: 'courseInvite' },
  { method: 'POST', path: '/party/events', limit: 'create' },
  { method: 'POST', path: '/run/clubs', limit: 'create' },
  { method: 'POST', path: '/work/opportunities', limit: 'create' },
  { method: 'POST', path: '/proposals', limit: 'create' },
  { method: 'POST', path: '/win', limit: 'create' },
  { method: 'POST', path: '/support', limit: 'ticket' },
  { method: 'PATCH', path: '/support/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/support/:id', limit: 'prefs' },
  { method: 'POST', path: '/work/opportunities/:id/apply', limit: 'apply' },
  { method: 'POST', path: '/win/:id/submit', limit: 'apply' },
  { method: 'POST', path: '/club/apply', limit: 'apply' },
  { method: 'POST', path: '/run/collabs/:id/apply', limit: 'apply' },
  { method: 'POST', path: '/run/runs/:id/entry', limit: 'entry' },
  { method: 'POST', path: '/studio/brands', limit: 'create' },
  // A course drafted by Workers AI shares the strategist's budget (each is a model call); filling a product's lessons from a draft makes up
  // to forty rows, so it counts as making things; Stop writes one row a run, an everyday save (2026-11-29).
  { method: 'POST', path: '/studio/draft', limit: 'generate' },
  { method: 'POST', path: '/studio/products/:id/draft', limit: 'create' },
  // Tracking a post, refreshing its numbers and reading a Win entry's views each ask the YouTube API on the server's one key, which the cron and
  // Win's checks share, so they count as research (2026-11-29).
  { method: 'POST', path: '/studio/content', limit: 'research' },
  { method: 'POST', path: '/studio/content/:id/refresh', limit: 'research' },
  { method: 'POST', path: '/win/submissions/:id/metrics', limit: 'research' },
  // Writes that put a note in other people's inboxes (2026-11-29): a broadcast to every follower or buyer, the host told of a join, every entrant
  // told of a reward's change, every guest of a new photo link, the seller of a booking, a move, a cancel or a review.
  { method: 'POST', path: '/studio/broadcasts', limit: 'broadcast' },
  { method: 'POST', path: '/run/clubs/:id/join', limit: 'follow' },
  { method: 'PATCH', path: '/win/:id', limit: 'create' },
  { method: 'PUT', path: '/connect/:app/:id/photos', limit: 'create' },
  { method: 'POST', path: '/store/:productId/book', limit: 'create' },
  { method: 'POST', path: '/store/:productId/review', limit: 'create' },
  { method: 'POST', path: '/store/bookings/:id/reschedule', limit: 'prefs' },
  { method: 'POST', path: '/store/bookings/:id/cancel', limit: 'prefs' },
  { method: 'POST', path: '/assistant/stop', limit: 'prefs' },
  { method: 'POST', path: '/assistant', limit: 'assistant' },
  { method: 'POST', path: '/assistant/feelings', limit: 'feelings' },
  { method: 'POST', path: '/companion', limit: 'companion' },
  { method: 'POST', path: '/companion/stop', limit: 'companion' },
  { method: 'DELETE', path: '/companion/messages/:id', limit: 'prefs' },
  { method: 'POST', path: '/party/events/:id/claim', limit: 'claim' },
  { method: 'POST', path: '/circles/events/:id/claim', limit: 'claim' },
  { method: 'POST', path: '/party/events/:id/duplicate', limit: 'create' },
  // A private event's new invite link (2026-11-29): a setting the host changes, under `prefs`.
  { method: 'POST', path: '/party/events/:id/invite-link', limit: 'prefs' },
  // Inside a Bond chat (2026-11-29): blocking the other side behind their made-up name, as a line's block-author does, and reporting the chat.
  { method: 'POST', path: '/bond/chats/:id/block', limit: 'follow' },
  { method: 'POST', path: '/bond/chats/:id/report', limit: 'ticket' },
  // The event attendee's way in (2026-11-07): the public list and landing page per address, the join per person.
  { method: 'GET', path: '/public/events', limit: 'eventsPublic', by: 'address' },
  { method: 'GET', path: '/public/events/:id', limit: 'eventsPublic', by: 'address' },
  // A creator's public page by id and a product page, per address (2026-11-29). Never '/public/:handle': that pattern matches every
  // one-segment GET under /public (join, business, books, explore and the rest).
  { method: 'GET', path: '/public/people/:id', limit: 'publicRead', by: 'address' },
  { method: 'GET', path: '/public/products/:id', limit: 'publicRead', by: 'address' },
  // Explore on the public site is limited per address too (`explorePublic`), but in routes/explore.ts after its Workers cache, so a visitor
  // the copy answers writes no row for the count: every open door here runs before the routes and their caches.
  { method: 'POST', path: '/public/:handle/click', limit: 'pageClick', by: 'address' },
  { method: 'POST', path: '/party/events/:id/arrive', limit: 'eventJoin' },
  { method: 'POST', path: '/community/:id/follow-post', limit: 'follow' },
  { method: 'POST', path: '/community/replies/:id/react', limit: 'like' },
  // All tables' Edit and Delete for the owner in the Connection apps (2026-11-14): each its app's own limit, the rest `prefs`.
  { method: 'PATCH', path: '/community/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/community/replies/:id', limit: 'prefs' },
  { method: 'PUT', path: '/community/:id/reaction', limit: 'like' },
  { method: 'DELETE', path: '/community/:id/reaction', limit: 'like' },
  { method: 'PUT', path: '/community/replies/:id/reaction', limit: 'like' },
  { method: 'DELETE', path: '/community/replies/:id/reaction', limit: 'like' },
  { method: 'DELETE', path: '/community/:id/follow-post', limit: 'follow' },
  { method: 'DELETE', path: '/community/follow/:userId', limit: 'follow' },
  { method: 'DELETE', path: '/community/followers/:userId', limit: 'follow' },
  { method: 'DELETE', path: '/bond/intros/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/bond/chats/:id/messages/:mid', limit: 'prefs' },
  { method: 'PATCH', path: '/club/apply', limit: 'prefs' },
  { method: 'DELETE', path: '/club/apply', limit: 'prefs' },
  { method: 'DELETE', path: '/party/events/:id/feedback', limit: 'prefs' },
  // A host's change to an event, run, club or collab (2026-11-14, the review: their words and place came with All tables' Edit, and a new place
  // tells every guest). The event's is `create`, as making one is; the notes it sends are one per guest rewritten in place, never piled up.
  { method: 'PATCH', path: '/party/events/:id', limit: 'create' },
  { method: 'PATCH', path: '/run/runs/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/run/clubs/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/run/collabs/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/run/collabs/:id/applications/:appId', limit: 'prefs' },
  { method: 'DELETE', path: '/run/collabs/:id/applications/:appId', limit: 'prefs' },
  { method: 'DELETE', path: '/circles/groups/:id/messages/:mid', limit: 'prefs' },
  { method: 'POST', path: '/coach/requests', limit: 'coachAsk' },
  { method: 'POST', path: '/coach/ask/:coachId', limit: 'coachAsk' },
  { method: 'POST', path: '/coach/apply', limit: 'coachAsk' },
  { method: 'GET', path: '/coach/lookup', limit: 'coachLookup' },
  { method: 'GET', path: '/coach/students/:id/report', limit: 'coachRead' },
  { method: 'GET', path: '/coach/students/:id/patterns', limit: 'coachRead' },
  { method: 'POST', path: '/coach/students/:id/patterns/ask', limit: 'coachWrite' },
  { method: 'POST', path: '/coach/invite', limit: 'coachWrite' },
  { method: 'PUT', path: '/me/coach/prefs', limit: 'prefs' },
  // AI chat's tables, one switch or the whole list (2026-11-14).
  { method: 'PATCH', path: '/me/ai-tables', limit: 'prefs' },
  { method: 'GET', path: '/public/coach-join/:token', limit: 'coachJoin', by: 'address' },
  { method: 'GET', path: '/me/coach/join/:token', limit: 'coachJoin', by: 'address' },
  { method: 'POST', path: '/me/coach/join/:token', limit: 'coachJoin', by: 'address' },
  { method: 'POST', path: '/discover/submit', limit: 'discover' },
  { method: 'PUT', path: '/wellbeing/focus-settings', limit: 'prefs' },
  { method: 'PUT', path: '/journal/gratitude/:day', limit: 'gratitude' },
  { method: 'DELETE', path: '/journal/gratitude/:day', limit: 'gratitude' },
  // Gratitude prompts per person (migration 0106): Another prompt, the pillar picker and the usual three share the card's budget.
  { method: 'POST', path: '/journal/gratitude/:day/another', limit: 'gratitude' },
  { method: 'POST', path: '/journal/gratitude/:day/pick', limit: 'gratitude' },
  { method: 'PUT', path: '/journal/gratitude-settings', limit: 'gratitude' },
  // The Journal's morning and evening cards (round 12). Its two GETs have none: one person's few lines a day, read again after every write.
  { method: 'PUT', path: '/journal/reflection/:day', limit: 'reflection' },
  { method: 'DELETE', path: '/journal/reflection/:day', limit: 'reflection' },
  { method: 'PATCH', path: '/wellbeing/focus/:id', limit: 'prefs' },
  { method: 'POST', path: '/wellbeing/focus', limit: 'prefs' },
  { method: 'DELETE', path: '/wellbeing/focus/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/wellbeing/mindful/:id', limit: 'prefs' },
  // Fitness (2026-11-07) and Kreators Run's own run-or-walk tool: the same movement log, under the everyday limit.
  { method: 'POST', path: '/fitness/move', limit: 'prefs' },
  { method: 'PATCH', path: '/fitness/move/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/fitness/move/:id', limit: 'prefs' },
  { method: 'PUT', path: '/fitness/eat', limit: 'prefs' },
  { method: 'DELETE', path: '/fitness/eat/:id', limit: 'prefs' },
  { method: 'PUT', path: '/fitness/protein-goal', limit: 'prefs' },
  // Supplements (2026-11-07): every write under prefs, like the rest of Fitness.
  { method: 'PUT', path: '/fitness/supplements/settings', limit: 'prefs' },
  { method: 'POST', path: '/fitness/supplements', limit: 'prefs' },
  { method: 'DELETE', path: '/fitness/supplements', limit: 'prefs' },
  { method: 'POST', path: '/fitness/supplements/day', limit: 'prefs' },
  { method: 'PATCH', path: '/fitness/supplements/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/fitness/supplements/:id', limit: 'prefs' },
  { method: 'POST', path: '/fitness/supplements/:id/move', limit: 'prefs' },
  { method: 'PUT', path: '/fitness/supplements/:id/day', limit: 'prefs' },
  { method: 'POST', path: '/run/move', limit: 'prefs' },
  { method: 'DELETE', path: '/run/move/:id', limit: 'prefs' },
  { method: 'POST', path: '/me/calendar', limit: 'prefs' },
  /** A new friend code: the old one, and every QR code made from it, stops working. */
  { method: 'POST', path: '/me/friend-code', limit: 'prefs' },
  { method: 'PUT', path: '/session/away', limit: 'prefs' },
  // The focus after a monthly check (2026-11-30, the life plan's step 5): one guarded write on the person's own map.
  { method: 'PUT', path: '/session/focus', limit: 'prefs' },
  // A check of the life map (2026-11-29, the life plan): the strategy session's and each monthly one. Each reads Life's summary and writes a
  // row a placement, so it shares the setup chat's budget; the history reads a year of checks, so it shares Emerging's.
  { method: 'POST', path: '/session/assessment', limit: 'setup' },
  // The short strategy session (2026-11-30): a change to the newest check (what matters most, the days, the lines said again) reads Life's
  // summary and rewrites the check's placements like the check itself, so it shares its budget; the practices and what holds you back,
  // named on the life map now, are everyday settings saves.
  { method: 'PUT', path: '/session/check', limit: 'setup' },
  { method: 'PUT', path: '/session/practices', limit: 'prefs' },
  { method: 'PUT', path: '/session/way', limit: 'prefs' },
  // Change the order of the five areas from the life map, a signed plan included (2026-12-01): one guarded write of the area inputs.
  { method: 'PUT', path: '/session/areas', limit: 'prefs' },
  // Change my deal (2026-12-01, round 12): the days a week, the check-in time and what a short week costs, an everyday settings save.
  { method: 'PUT', path: '/session/contract', limit: 'prefs' },
  { method: 'GET', path: '/session/progress', limit: 'insights' },
  // A yes to the live call: a paid service, so it shares the checkout budget (a provider order is made only while payments are live).
  { method: 'POST', path: '/session/call', limit: 'checkout' },
  { method: 'POST', path: '/session/call/:id/withdraw', limit: 'checkout' },
  { method: 'PATCH', path: '/session/day/:date', limit: 'prefs' },
  { method: 'DELETE', path: '/session/day/:date', limit: 'prefs' },
  { method: 'PUT', path: '/today/day-type', limit: 'prefs' },
  { method: 'PATCH', path: '/today/not-to-do/:id', limit: 'prefs' },
  // Time blocks, day templates and the weekly pattern (docs/time-blocks.md): settings, so under `prefs` like the kind of day.
  { method: 'POST', path: '/time-blocks/blocks', limit: 'prefs' },
  { method: 'PATCH', path: '/time-blocks/blocks/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/time-blocks/blocks/:id', limit: 'prefs' },
  { method: 'PUT', path: '/time-blocks/blocks/order', limit: 'prefs' },
  { method: 'POST', path: '/time-blocks/templates', limit: 'prefs' },
  { method: 'PATCH', path: '/time-blocks/templates/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/time-blocks/templates/:id', limit: 'prefs' },
  { method: 'PUT', path: '/time-blocks/pattern', limit: 'prefs' },
  { method: 'PUT', path: '/time-blocks/days', limit: 'prefs' },
  { method: 'POST', path: '/time-blocks/restore', limit: 'prefs' },
  { method: 'GET', path: '/insights', limit: 'insights' },
  { method: 'GET', path: '/leaderboard', limit: 'leaderboard' },
  { method: 'GET', path: '/me/export', limit: 'dataExport' },
  // The export for an account with a password (2026-11-29): its password goes in the body of a POST. The same daily count as the GET.
  { method: 'POST', path: '/me/export', limit: 'dataExport' },
  { method: 'GET', path: '/search', limit: 'search' },
  { method: 'GET', path: '/today/done-list', limit: 'doneList' },
  { method: 'GET', path: '/today/done-list', limit: 'doneListNumbers', when: 'doneNumbers' },
  { method: 'GET', path: '/internal/changelog', limit: 'devTools' },
  { method: 'GET', path: '/internal/funnel', limit: 'devTools' },
  { method: 'GET', path: '/pillars/:key/reference', limit: 'pillarReference' },
  { method: 'POST', path: '/pillars/clear', limit: 'clearPillars' },
  { method: 'POST', path: '/pillars/:key/clear', limit: 'clearPillars' },
  // The band finder (2026-12-01, round 12): the words per person; the picks and the confirm as the session's own steps (`setup`, 20 an hour,
  // so one run spends two of them with Your days the third); the pilot's yes and the marker as preferences.
  { method: 'GET', path: '/band/words', limit: 'bandWords' },
  { method: 'PUT', path: '/band/pilot', limit: 'prefs' },
  { method: 'POST', path: '/band/checks', limit: 'setup' },
  { method: 'PUT', path: '/band/checks/:id/confirm', limit: 'setup' },
  { method: 'PUT', path: '/band/checks/:id/marker', limit: 'prefs' },
  // The band's path (2026-12-01, round 12, workflow C): the See it lines as the finder's words, its pick, the offer's answer and a moved
  // stage's marker as preferences, and moving on as a step of the session (`setup`). GET /band/path has none, like GET /session.
  { method: 'GET', path: '/band/see', limit: 'bandWords' },
  { method: 'POST', path: '/band/see', limit: 'prefs' },
  { method: 'POST', path: '/band/move', limit: 'setup' },
  { method: 'PUT', path: '/band/stages/:id/stay', limit: 'prefs' },
  { method: 'PUT', path: '/band/stages/:id/marker', limit: 'prefs' },
  // All tables (2026-11-13): reads per person, a download its own count (by the hour, then by the day: each row is its own check, the hourly
  // first, so a download it refuses never spends a day's place), and a change or an archive action as a preference (the route it is sent to
  // keeps its own limit too).
  { method: 'GET', path: '/tables', limit: 'tables' },
  { method: 'GET', path: '/tables/:table', limit: 'tables' },
  { method: 'GET', path: '/tables/:table/csv', limit: 'tablesCsv' },
  { method: 'GET', path: '/tables/:table/csv', limit: 'tablesCsvDay' },
  { method: 'POST', path: '/tables/:table/edit', limit: 'tablesRows' },
  { method: 'POST', path: '/tables/:table/bulk', limit: 'tablesBulk' },
  { method: 'GET', path: '/tables/coach/:studentId', limit: 'tables' },
  { method: 'GET', path: '/tables/coach/:studentId/:table', limit: 'tables' },
  { method: 'GET', path: '/tables/coach/:studentId/:table/csv', limit: 'tablesCsv' },
  { method: 'GET', path: '/tables/coach/:studentId/:table/csv', limit: 'tablesCsvDay' },
  { method: 'GET', path: '/tables/admin/:userId', limit: 'tables' },
  { method: 'GET', path: '/tables/admin/:userId/:table', limit: 'tables' },
  { method: 'GET', path: '/tables/admin/:userId/:table/csv', limit: 'tablesCsv' },
  { method: 'GET', path: '/tables/admin/:userId/:table/csv', limit: 'tablesCsvDay' },
  { method: 'GET', path: '/insights/dashboard', limit: 'insights' },
  { method: 'POST', path: '/discover/more/:kind/submit', limit: 'discover' },
  { method: 'POST', path: '/public/client-error', limit: 'clientError' },
  { method: 'POST', path: '/public/vitals', limit: 'vitals' },
  { method: 'POST', path: '/public/copyright-notice', limit: 'notice' },
  { method: 'POST', path: '/public/unsubscribe/:token', limit: 'unsubscribe' },
  { method: 'POST', path: '/coach/students/:id/notes', limit: 'coachWrite' },
  { method: 'POST', path: '/coach/students/:id/tasks', limit: 'coachWrite' },
  { method: 'PATCH', path: '/coach/students/:id/tasks/:taskId', limit: 'coachWrite' },
  { method: 'POST', path: '/studio/brands/:id/sources/:sid/read', limit: 'research' },
  { method: 'POST', path: '/studio/brands/:id/research', limit: 'research' },
  { method: 'POST', path: '/studio/brands/:id/pieces', limit: 'generate' },
  { method: 'POST', path: '/onboarding/setup', limit: 'setup' },
  { method: 'POST', path: '/media/upload', limit: 'upload' },
  { method: 'POST', path: '/reminders/water', limit: 'reminder' },
  { method: 'PUT', path: '/reminders/water/settings', limit: 'reminder' },
  { method: 'POST', path: '/reminders/custom', limit: 'reminder' },
  { method: 'PATCH', path: '/reminders/custom/:id', limit: 'reminder' },
  { method: 'PATCH', path: '/reminders/water/:id', limit: 'reminder' },
  { method: 'DELETE', path: '/reminders/water/:id', limit: 'reminder' },
  { method: 'PUT', path: '/media/for/:type/:id', limit: 'create' },
  { method: 'POST', path: '/connect/:app/:id/messages', limit: 'message' },
  // A run's discussion: lines take the event conversation's limit; the rest are the channel doors' limits.
  { method: 'POST', path: '/run/talk/:runId/messages', limit: 'message' },
  { method: 'DELETE', path: '/run/talk/:runId/messages/:mid', limit: 'prefs' },
  { method: 'POST', path: '/run/talk/:runId/messages/:mid/report', limit: 'ticket' },
  { method: 'POST', path: '/run/talk/:runId/messages/:mid/block-author', limit: 'follow' },
  // A School cohort's discussion: lines take the conversation limit, the rest the channel doors' limits.
  { method: 'POST', path: '/school/cohorts/:id/talk', limit: 'message' },
  // A program's state, invites and the delete from archived.
  { method: 'POST', path: '/school/programs/:id/invites', limit: 'programInvite' },
  { method: 'DELETE', path: '/school/programs/:id/invites/:userId', limit: 'prefs' },
  { method: 'DELETE', path: '/school/programs/:id', limit: 'prefs' },
  // The person's own removes and changes from All tables (2026-11-14): turn an invite down, leave a cohort, take a hand-in back, a cohort's
  // name and seats, a Work listing's words and a never-published draft, leave a brand, withdraw a Win entry, and a time entry.
  { method: 'DELETE', path: '/school/programs/:id/invite', limit: 'prefs' },
  { method: 'POST', path: '/school/enrollments/:id/leave', limit: 'prefs' },
  { method: 'DELETE', path: '/school/submissions/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/school/cohorts/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/work/opportunities/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/work/opportunities/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/orgs/:id/membership', limit: 'prefs' },
  { method: 'DELETE', path: '/win/submissions/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/agency/time/:id', limit: 'agency' },
  // Editing a program in place on School: its name and words, its order (an admin), and its lessons (add, change, move, remove).
  { method: 'PATCH', path: '/school/programs/:id', limit: 'prefs' },
  { method: 'POST', path: '/school/programs/:id/move', limit: 'prefs' },
  { method: 'POST', path: '/school/programs/:id/items', limit: 'create' },
  { method: 'PATCH', path: '/school/items/:id', limit: 'prefs' },
  { method: 'POST', path: '/school/items/:id/move', limit: 'prefs' },
  { method: 'DELETE', path: '/school/items/:id', limit: 'prefs' },
  { method: 'POST', path: '/school/items/:id/resources', limit: 'prefs' },
  { method: 'PATCH', path: '/school/items/:id/resources/:resourceId', limit: 'prefs' },
  { method: 'DELETE', path: '/school/items/:id/resources/:resourceId', limit: 'prefs' },
  { method: 'POST', path: '/school/items/:id/resources/:resourceId/move', limit: 'prefs' },
  { method: 'PUT', path: '/school/cohorts/:id/talk/me', limit: 'prefs' },
  { method: 'DELETE', path: '/school/cohorts/:id/talk/:lineId', limit: 'prefs' },
  { method: 'POST', path: '/school/cohorts/:id/talk/:lineId/report', limit: 'ticket' },
  { method: 'POST', path: '/school/cohorts/:id/talk/:lineId/block-author', limit: 'follow' },
  { method: 'POST', path: '/connect/:app/:id/people/:userId/connect', limit: 'intro' },
  { method: 'POST', path: '/reviews/kpis', limit: 'create' },
  { method: 'PUT', path: '/reviews/kpis/:id/value', limit: 'prefs' },
  { method: 'PATCH', path: '/reviews/kpis/:id/values/:period', limit: 'prefs' },
  { method: 'DELETE', path: '/reviews/kpis/:id/values/:period', limit: 'prefs' },
  { method: 'PUT', path: '/reviews/kpis/settings', limit: 'prefs' },
  { method: 'POST', path: '/agency/clients', limit: 'create' },
  { method: 'POST', path: '/agency/clients/:id/invoice', limit: 'create' },
  { method: 'POST', path: '/agency/invoices', limit: 'create' },
  { method: 'POST', path: '/agency/invoices/:id/duplicate', limit: 'create' },
  { method: 'POST', path: '/reviews/schedule', limit: 'create' },
  { method: 'PATCH', path: '/reviews/schedule/:id', limit: 'prefs' },
  { method: 'PATCH', path: '/reviews/:id', limit: 'prefs' },
  { method: 'POST', path: '/agency/templates', limit: 'create' },
  { method: 'POST', path: '/agency/contracts', limit: 'create' },
  { method: 'POST', path: '/agency/contracts/:id/duplicate', limit: 'create' },
  { method: 'POST', path: '/agency/invoices/:id/restore', limit: 'agency' },
  { method: 'POST', path: '/agency/contracts/:id/restore', limit: 'agency' },
  { method: 'POST', path: '/agency/docs', limit: 'create' },
  { method: 'POST', path: '/agency/docs/:id/duplicate', limit: 'create' },
  { method: 'POST', path: '/agency/invoices/:id/email', limit: 'docEmail' },
  { method: 'POST', path: '/agency/contracts/:id/email', limit: 'docEmail' },
  { method: 'POST', path: '/agency/docs/:id/email', limit: 'docEmail' },
  { method: 'POST', path: '/agency/items', limit: 'agency' },
  { method: 'PATCH', path: '/agency/items/:id', limit: 'agency' },
  { method: 'POST', path: '/agency/items/:id/notes', limit: 'agency' },
  { method: 'POST', path: '/agency/items/:id/army/send', limit: 'agency' },
  { method: 'POST', path: '/agency/time', limit: 'agency' },
  { method: 'POST', path: '/agency/comments/:type/:id', limit: 'message' },
  { method: 'PUT', path: '/agency/settings', limit: 'prefs' },
  { method: 'POST', path: '/public/agency/:token/items/:id', limit: 'portal' },
  { method: 'POST', path: '/public/agency/:token/unlock', limit: 'portalLogin', by: 'address' },
  { method: 'POST', path: '/public/contracts/:token/unlock', limit: 'portalLogin', by: 'address' },
  { method: 'POST', path: '/public/invoices/:token/unlock', limit: 'portalLogin', by: 'address' },
  { method: 'POST', path: '/public/agency/doc/:token/unlock', limit: 'portalLogin', by: 'address' },
  { method: 'POST', path: '/public/agency/:token/retainer', limit: 'portal' },
  // Client onboarding at the link (saved as they go, sent once) and the ask for a new password, all per address: the link is the only key.
  { method: 'PUT', path: '/public/agency/:token/onboarding', limit: 'onboardingSave', by: 'address' },
  { method: 'POST', path: '/public/agency/:token/onboarding/submit', limit: 'onboardingSubmit', by: 'address' },
  { method: 'POST', path: '/public/agency/password-request', limit: 'portalPasswordAsk', by: 'address' },
  // The team link (the client's own team): its unlock per address, and a note or approval from it per address like the client link.
  { method: 'POST', path: '/public/team-link/:token/unlock', limit: 'teamLinkLogin', by: 'address' },
  { method: 'POST', path: '/public/team-link/:token/items/:id', limit: 'portal', by: 'address' },
  // The owner's side of the team link: a fresh link or a new password ends every team session, so they count as lifecycle calls.
  { method: 'POST', path: '/agency/clients/:id/team-link', limit: 'lifecycle' },
  { method: 'PUT', path: '/agency/clients/:id/team-link/password', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/team-link/password-request/close', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/password-request/close', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/stage', limit: 'lifecycle' },
  { method: 'PUT', path: '/agency/clients/:id/lifecycle', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/checklist', limit: 'lifecycle' },
  { method: 'PUT', path: '/agency/clients/:id/password', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/trial-video', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/retainer', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/retainers/:id/confirm', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/retainers/:id/end', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/retainers/:id/auto-send', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/retainers/:id/withdraw', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/items/:id/changes', limit: 'agency' },
  { method: 'PUT', path: '/public/contracts/:token/answers', limit: 'contractAnswers', by: 'address' },
  { method: 'POST', path: '/public/contracts/:token/accept', limit: 'portal' },
  { method: 'POST', path: '/public/contracts/:token/comments', limit: 'portal' },
  { method: 'POST', path: '/public/invoices/:token/comments', limit: 'portal' },
  { method: 'POST', path: '/public/agency/doc/:token/approve', limit: 'portal' },
  { method: 'POST', path: '/public/agency/doc/:token/comments', limit: 'portal' },
  { method: 'POST', path: '/discounts/check', limit: 'discount' },
  { method: 'POST', path: '/discounts/check', limit: 'discountAddress', by: 'address' },
  // Every checkout that quotes a team code shares the same budget as the check above, so codes cannot be guessed through them.
  ...(['/credits/checkout', '/school/cohorts/:id/enroll', '/party/events/:id/rsvp', '/store/:productId/checkout'] as const).flatMap((path) => [
    { method: 'POST' as const, path, limit: 'discount' as const, when: 'discountCode' as const },
    { method: 'POST' as const, path, limit: 'discountAddress' as const, by: 'address' as const, when: 'discountCode' as const },
  ]),
  { method: 'POST', path: '/me/password', limit: 'passwordChange' },
  { method: 'POST', path: '/me/sign-out-everywhere', limit: 'signOutAll' },
  // How the app groups start and the order of apps in them (Profile, Features): counted only when a save carries it.
  { method: 'PATCH', path: '/me', limit: 'prefs', when: 'appPrefs' },
  // The date and time format (Profile): likewise.
  { method: 'PATCH', path: '/me', limit: 'prefs', when: 'datePrefs' },
  // Daily's View menu (the sections hidden, 2026-11-12): likewise.
  { method: 'PATCH', path: '/me', limit: 'prefs', when: 'dailyView' },
  // Profile's What you came for (the setup chat's goals and what gets in the way, changed later, 2026-11-29): likewise.
  { method: 'PATCH', path: '/me', limit: 'prefs', when: 'intake' },
  // Daily's Place my day (one write for the whole plan) and a content day's Add to my tasks (one task and its steps), 2026-11-12.
  { method: 'POST', path: '/nodes/place', limit: 'prefs' },
  { method: 'POST', path: '/nodes/breakdown', limit: 'create' },
  // The everyday writes of Daily and the trackers (2026-11-29): tasks and subtasks under their own generous `task`, the day's marks, a journal
  // entry, a tracker's log and a saved review as everyday saves, and spending points on a reward as a checkout. Each kind of log is named, so a
  // focus round (POST /wellbeing/focus, already `prefs`) is never counted twice.
  { method: 'POST', path: '/nodes', limit: 'task' },
  { method: 'PATCH', path: '/nodes/:id', limit: 'task' },
  { method: 'DELETE', path: '/nodes/:id', limit: 'task' },
  { method: 'POST', path: '/nodes/:id/complete', limit: 'task' },
  { method: 'POST', path: '/nodes/:id/uncomplete', limit: 'task' },
  { method: 'POST', path: '/nodes/:id/subtasks', limit: 'task' },
  { method: 'PATCH', path: '/nodes/subtasks/:sid', limit: 'task' },
  { method: 'DELETE', path: '/nodes/subtasks/:sid', limit: 'task' },
  // The Brain dump (2026-11-29): a dump, its words, its tick, its remove and its sort into a project are task writes like the rest.
  { method: 'POST', path: '/today/dump', limit: 'task' },
  { method: 'PATCH', path: '/today/dump/:id', limit: 'task' },
  { method: 'DELETE', path: '/today/dump/:id', limit: 'task' },
  { method: 'POST', path: '/today/dump/:id/sort', limit: 'task' },
  { method: 'POST', path: '/today/checkin', limit: 'prefs' },
  { method: 'POST', path: '/today/spark', limit: 'prefs' },
  { method: 'POST', path: '/today/not-to-do', limit: 'prefs' },
  { method: 'POST', path: '/today/not-to-do/:id/day', limit: 'prefs' },
  { method: 'DELETE', path: '/today/not-to-do/:id', limit: 'prefs' },
  { method: 'POST', path: '/journal', limit: 'prefs' },
  { method: 'PATCH', path: '/journal/:id', limit: 'prefs' },
  ...(['mood', 'sleep', 'stress', 'mindful', 'move'] as const).map((kind) => ({ method: 'POST' as const, path: `/wellbeing/${kind}`, limit: 'prefs' as const })),
  { method: 'PUT', path: '/reviews', limit: 'prefs' },
  { method: 'POST', path: '/rewards/:key/redeem', limit: 'checkout' },
  // The other doors that take or give back points: a seat, an enrolment, a featured week and a seller's refund as a checkout (2026-11-29).
  // The two cancels are everyday saves (`prefs`), since All tables' Remove sends them a row at a time, up to 100 a round, and VIA_TABLES
  // turns `prefs` into `tablesRows` for those calls; `checkout` would stop a clean-up at its tenth row.
  { method: 'POST', path: '/rewards/redemptions/:id/cancel', limit: 'prefs' },
  { method: 'POST', path: '/party/events/:id/rsvp', limit: 'checkout' },
  { method: 'POST', path: '/party/events/:id/cancel-rsvp', limit: 'prefs' },
  { method: 'POST', path: '/school/cohorts/:id/enroll', limit: 'checkout' },
  { method: 'POST', path: '/market/feature', limit: 'checkout' },
  { method: 'POST', path: '/studio/orders/:id/refund', limit: 'checkout' },
  // Hiding and showing your own apps, one at a time or several in one write.
  { method: 'PATCH', path: '/me/modules', limit: 'prefs' },
  // The rest of Agency's writes: everyday work under `agency`, the heavy ones (a fresh client link ends every session, an
  // import reaches Army) under `lifecycle`, and the business metrics under `prefs`.
  { method: 'PATCH', path: '/agency/clients/:id', limit: 'agency' },
  { method: 'DELETE', path: '/agency/clients/:id', limit: 'agency' },
  { method: 'POST', path: '/agency/clients/:id/portal', limit: 'lifecycle' },
  { method: 'POST', path: '/agency/clients/:id/army-import', limit: 'lifecycle' },
  { method: 'DELETE', path: '/agency/items/:id', limit: 'agency' },
  { method: 'DELETE', path: '/agency/notes/:id', limit: 'agency' },
  { method: 'POST', path: '/agency/items/:id/army/sync', limit: 'agency' },
  { method: 'DELETE', path: '/agency/time/:id', limit: 'agency' },
  { method: 'PATCH', path: '/agency/templates/:id', limit: 'agency' },
  { method: 'DELETE', path: '/agency/templates/:id', limit: 'agency' },
  { method: 'PATCH', path: '/agency/invoices/:id', limit: 'agency' },
  { method: 'DELETE', path: '/agency/invoices/:id', limit: 'agency' },
  { method: 'DELETE', path: '/agency/comments/:id', limit: 'agency' },
  { method: 'PATCH', path: '/agency/contracts/:id', limit: 'agency' },
  { method: 'POST', path: '/agency/contracts/:id/print', limit: 'agency' },
  { method: 'POST', path: '/agency/docs/:id/print', limit: 'agency' },
  { method: 'DELETE', path: '/agency/contracts/:id', limit: 'agency' },
  { method: 'PATCH', path: '/agency/docs/:id', limit: 'agency' },
  { method: 'DELETE', path: '/agency/docs/:id', limit: 'agency' },
  { method: 'PATCH', path: '/reviews/kpis/:id', limit: 'prefs' },
  { method: 'DELETE', path: '/reviews/kpis/:id', limit: 'prefs' },
  // The Agency team: an invite under its own daily count, the owner's other changes as everyday Agency work, and the member's answer or
  // leaving as a preference. A member's own work on the owner's Agency counts against the member, since these run before the team gate.
  { method: 'POST', path: '/agency/team', limit: 'teamInvite' },
  { method: 'PATCH', path: '/agency/team/:id', limit: 'agency' },
  { method: 'POST', path: '/agency/team/:id/resend', limit: 'agency' },
  { method: 'DELETE', path: '/agency/team/:id', limit: 'agency' },
  { method: 'POST', path: '/me/teams/:id/answer', limit: 'prefs' },
  { method: 'POST', path: '/me/teams/:id/leave', limit: 'prefs' },
  // Connect people (2026-11-09): the team's connect and end, and a person's answer to a friend suggestion, which may send a friend request.
  // Since 2026-11-10 staff reach it too, at /manage/connect: one count per person whichever door, and per address only for the key.
  { method: 'POST', path: '/admin/connect', limit: 'connect', when: 'session' },
  { method: 'DELETE', path: '/admin/connect/:id', limit: 'connect', when: 'session' },
  // Admin's Band finder (2026-12-01, round 12): a super admin's own session only (the key gets 403 from the route), counted per person.
  { method: 'PUT', path: '/admin/band/words/:key', limit: 'bandAdmin', when: 'session' },
  { method: 'POST', path: '/admin/band/pilot', limit: 'bandAdmin', when: 'session' },
  { method: 'PATCH', path: '/admin/band/pilot/:userId', limit: 'bandAdmin', when: 'session' },
  { method: 'DELETE', path: '/admin/band/pilot/:userId', limit: 'bandAdmin', when: 'session' },
  { method: 'PUT', path: '/admin/band/settings', limit: 'bandAdmin', when: 'session' },
  { method: 'POST', path: '/manage/connect', limit: 'connect' },
  { method: 'DELETE', path: '/manage/connect/:id', limit: 'connect' },
  { method: 'POST', path: '/me/suggestions/:id/answer', limit: 'intro' },
  // A brand's ask onto its team and the person's answer (2026-11-10), and the team naming who runs a cohort.
  { method: 'POST', path: '/orgs/:id/members', limit: 'intro' },
  { method: 'POST', path: '/me/org-invites/:orgId/answer', limit: 'intro' },
  { method: 'PATCH', path: '/school/cohorts/:id/manager', limit: 'prefs' },
  // The cohort page's own lookup for a new manager (2026-11-10, for a program's maker who is not on staff): a lookup's budget, as a coach's.
  { method: 'GET', path: '/school/cohorts/:id/manager/person', limit: 'coachLookup' },
  // Joining by invite (2026-11-10): a code checked and the waitlist per address (no session), a maker's codes per person, Admin's under the
  // admin key's own door like every /admin call, with the make and take-back counted too.
  { method: 'GET', path: '/public/invite/:code', limit: 'inviteCheck', by: 'address' },
  { method: 'POST', path: '/public/waitlist', limit: 'waitlist', by: 'address' },
  { method: 'POST', path: '/me/invites', limit: 'inviteMake' },
  { method: 'DELETE', path: '/me/invites/:id', limit: 'inviteMake' },
  { method: 'PATCH', path: '/me/invites/:id', limit: 'inviteMake' },
  { method: 'POST', path: '/admin/invites', limit: 'inviteMake' },
  { method: 'DELETE', path: '/admin/invites/:id', limit: 'inviteMake' },
  { method: 'POST', path: '/admin/invites/waitlist/:id/approve', limit: 'inviteMake' },
  { method: 'POST', path: '/admin/invites/waitlist/:id/decline', limit: 'inviteMake' },
  { method: 'DELETE', path: '/admin/invites/waitlist/:id', limit: 'inviteMake' },
  // All tables' Edit and Delete for the Creation apps (2026-11-14): the owner routes the table reaches, each the app's own, under `prefs`.
  ...([
    ['PATCH', '/finance/transactions/:id'], ['PATCH', '/finance/dues/:id'], ['PATCH', '/finance/goals/:id'], ['PATCH', '/finance/recurring/:id'], ['DELETE', '/finance/budgets/:category'],
    ['PATCH', '/studio/coupons/:id'], ['PATCH', '/studio/availability/:id'], ['DELETE', '/studio/leads/:id'], ['DELETE', '/studio/broadcasts/:id'], ['PATCH', '/studio/links/:id'],
    ['PATCH', '/studio/content/:id'], ['PATCH', '/studio/automations/:id'], ['PATCH', '/studio/funnels/:id'], ['PATCH', '/studio/sequences/:id'], ['PATCH', '/studio/brands/:id/sources/:sid'],
    ['DELETE', '/store/invites/:productId'], ['PATCH', '/store/reviews/:id'], ['DELETE', '/store/reviews/:id'], ['DELETE', '/market/listings/:id/messages/:mid'], ['PATCH', '/me/portfolio/:id'],
    ['PATCH', '/tools/:id'], ['DELETE', '/tools/:id'],
  ] as const).map(([method, path]) => ({ method, path, limit: 'prefs' as const })),
];

/** The doors that take no session are limited before the session check; everything else after it, per person. /admin is mounted before that check too. */
export const isOpenDoor = (path: string): boolean => path.startsWith('/auth/') || path.startsWith('/public/') || path.startsWith('/admin/');
