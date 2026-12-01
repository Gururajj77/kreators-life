import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from './env';

/**
 * An email before anything other people can see (2026-11-29, the founder: "apply best practice" on "a device session is a full account").
 *
 * Welcome opens a device session (POST /auth/anon) so the setup chat can start before an account exists. That session is a full account to
 * the server, and making one costs nothing, so until it has an email it makes nothing another person reads: no post, reply, reaction or follow,
 * no channel line, friend request, chat or introduction, no listing, offer or line in a listing's chat, no event, run, club, circle seat or talk
 * line, no product review, no published product or program, no mail to a client and no ask that lands in someone's inbox. Its own apps (Daily,
 * Journal, the trackers, Pillars, the setup chat and the strategy session) are never asked. The event attendee's way in signs up with an email
 * first, so it is never stopped here. A device account's public page reads as switched off to others (`pageFor` in routes/store.ts).
 *
 * The one list, read by one guard in index.ts after the session check and the module gate, before the per-person limits, so a refused request
 * spends no limit. Patterns follow Hono's, as in ROUTE_LIMITS. `when` reads the body and asks only when it would make something others see.
 * The team's own doors (a help message, a Club application, a pitch, a tool suggestion) stay open: they reach the team, never another member.
 * An answer is asked only when it is a yes (2026-11-29, the round-3 review): a no reaches nobody, so a device account can always turn
 * something down quietly.
 */
type Body = Record<string, unknown>;
export interface EmailFirstDoor {
  method: 'POST' | 'PUT' | 'PATCH';
  path: string;
  /**
   * Asked only when the body would make the thing seen: a product or program made public or private, paper sent to a client, a client's
   * link switched on, an answer that is a yes, the leaderboard switched on. A request with no body is read as an empty one.
   */
  when?: (body: Body) => boolean;
}

const goesOut = (b: Body) => b.status === 'live' || b.status === 'private';
const programOut = (b: Body) => b.visibility === 'public' || b.visibility === 'private' || b.published === true;
/** A yes to an ask (`status: 'accepted'` or `yes: true`): it tells the one who asked, by name. */
const accepted = (b: Body) => b.status === 'accepted';
const saysYes = (b: Body) => b.yes === true;
/** Paper leaving draft: its link (/k/, /d/, /i/) shows the owner's words, and an invoice's bank details, to whoever opens it. */
const sentOut = (b: Body) => b.status === 'sent';
const invoiceOut = (b: Body) => b.status === 'sent' || b.status === 'paid' || b.status === 'void';
/** A client's link (/a/, /t/) opened or renewed: anything but switching it off. */
const linkOn = (b: Body) => b.on !== false;
/** Typed words a creator reads (2026-12-01, round 12, to-do r3-04): a Priority DM's question, a checkout's or a booking's answers, a booking's note. */
const hasWords = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== '';
const typedForSeller = (b: Body) => hasWords(b.question) || hasWords(b.note) || (Array.isArray(b.intake) && b.intake.some(hasWords));

export const EMAIL_FIRST: readonly EmailFirstDoor[] = [
  // Community: posts, replies, reactions, follows and a post's words changed.
  { method: 'POST', path: '/community' },
  { method: 'PATCH', path: '/community/:id' },
  { method: 'POST', path: '/community/:id/replies' },
  { method: 'POST', path: '/community/:id/like' },
  { method: 'PUT', path: '/community/:id/reaction' },
  { method: 'POST', path: '/community/replies/:id/react' },
  { method: 'PUT', path: '/community/replies/:id/reaction' },
  { method: 'POST', path: '/community/follow/:userId' },
  // Channels in Community and Bond: opening one, asking people in, a line.
  ...(['community', 'bond'] as const).flatMap((app): EmailFirstDoor[] => [
    { method: 'POST', path: `/${app}/channels` },
    { method: 'POST', path: `/${app}/channels/:id/members` },
    { method: 'POST', path: `/${app}/channels/:id/messages` },
  ]),
  // Bond: a friend request or a yes to one, a chat and its lines, an introduction or a yes to one. A no tells nobody, so it stays open.
  { method: 'POST', path: '/bond/friends' },
  { method: 'POST', path: '/bond/friends/:id', when: accepted },
  { method: 'POST', path: '/bond/chats' },
  { method: 'POST', path: '/bond/chats/:id/messages' },
  { method: 'POST', path: '/bond/intros' },
  { method: 'POST', path: '/bond/intros/:id', when: accepted },
  // Circles: a seat at a table (others see an alias there), a line, the plan.
  { method: 'POST', path: '/circles/events/:id/join' },
  { method: 'POST', path: '/circles/groups/:id/messages' },
  { method: 'POST', path: '/circles/groups/:id/plan' },
  // The Store: a listing, an offer or its accept, a line in a listing's chat, a featured week; a creator's page followed; a product review.
  { method: 'POST', path: '/market/listings' },
  { method: 'POST', path: '/market/listings/:id/offers' },
  { method: 'POST', path: '/market/offers/:id', when: (b) => b.action === 'accept' },
  { method: 'POST', path: '/market/listings/:id/messages' },
  { method: 'POST', path: '/market/feature' },
  { method: 'POST', path: '/store/follow/:handle' },
  { method: 'POST', path: '/store/:productId/review' },
  { method: 'PATCH', path: '/store/reviews/:id' },
  // A buy or a booking that carries typed words the creator reads (2026-12-01, round 12, to-do r3-04): a Priority DM's question, the
  // answers to a product's questions, a booking's note. A plain purchase and a plain booking stay open ("buying stays open").
  { method: 'POST', path: '/store/:productId/checkout', when: typedForSeller },
  { method: 'POST', path: '/store/:productId/book', when: typedForSeller },
  // The Shop: a product made public (or a private course, whose invites reach people), its invites, a broadcast.
  { method: 'POST', path: '/studio/products', when: goesOut },
  { method: 'PATCH', path: '/studio/products/:id', when: goesOut },
  { method: 'POST', path: '/studio/products/:id/invites' },
  { method: 'POST', path: '/studio/broadcasts' },
  // Auto-DMs: their words go to the people who comment on a post. Switching one off stays open.
  { method: 'POST', path: '/studio/automations' },
  { method: 'PATCH', path: '/studio/automations/:id', when: (b) => b.active !== false },
  // Party: an event, a copy of one, a seat (the host's guest list), feedback to the host; an event's talk, photos, being listed to guests.
  { method: 'POST', path: '/party/events' },
  { method: 'POST', path: '/party/events/:id/duplicate' },
  { method: 'POST', path: '/party/events/:id/rsvp' },
  { method: 'POST', path: '/party/events/:id/feedback' },
  { method: 'POST', path: '/connect/:app/:id/messages' },
  { method: 'PUT', path: '/connect/:app/:id/photos' },
  { method: 'PUT', path: '/connect/:app/:id/networking' },
  { method: 'POST', path: '/connect/:app/:id/people/:userId/connect' },
  // Kreators Run: a club, joining one, a run, a collab, applying to one, a line in a run's talk.
  { method: 'POST', path: '/run/clubs' },
  { method: 'POST', path: '/run/clubs/:id/join' },
  { method: 'POST', path: '/run/clubs/:id/runs' },
  { method: 'POST', path: '/run/collabs' },
  { method: 'POST', path: '/run/collabs/:id/apply' },
  { method: 'POST', path: '/run/talk/:runId/messages' },
  // School: a program made public or private, its invites, a line in a cohort's talk.
  { method: 'POST', path: '/school/programs', when: programOut },
  { method: 'PATCH', path: '/school/programs/:id', when: programOut },
  { method: 'POST', path: '/school/programs/:id/invites' },
  { method: 'POST', path: '/school/cohorts/:id/talk' },
  // A hand-in: its words and link go to the cohort's manager and mentors for feedback (2026-12-01, round 12, to-do r3-04).
  { method: 'POST', path: '/school/assignments/:id/submit' },
  // Work, Win and Army: a listing and an application, a reward and an entry, a brand and an ask onto its team.
  { method: 'POST', path: '/work/opportunities' },
  { method: 'POST', path: '/work/opportunities/:id/apply' },
  { method: 'POST', path: '/win' },
  { method: 'POST', path: '/win/:id/submit' },
  { method: 'POST', path: '/orgs' },
  { method: 'POST', path: '/orgs/:id/members' },
  // A role a campaign offered, taken up (staying out is open), and work sent to the brand.
  { method: 'POST', path: '/army/assignments/:id', when: (b) => b.status !== 'declined' && b.status !== 'done' },
  { method: 'POST', path: '/army/deliverables/:id/versions' },
  // Asks that land in another person's inbox or mailbox: an Agency teammate (or the ask sent again), a client's paper by email, a coach
  // asked, a student asked.
  { method: 'POST', path: '/agency/team' },
  { method: 'POST', path: '/agency/team/:id/resend' },
  { method: 'POST', path: '/agency/invoices/:id/email' },
  { method: 'POST', path: '/agency/contracts/:id/email' },
  { method: 'POST', path: '/agency/docs/:id/email' },
  { method: 'POST', path: '/coach/ask/:coachId' },
  { method: 'POST', path: '/coach/requests' },
  // A yes that tells the one who asked, by name: a coach's ask or invite link, a friend the team suggested, a brand's or an Agency's team.
  { method: 'POST', path: '/me/coach/links/:id/answer', when: saysYes },
  { method: 'POST', path: '/me/coach/join/:token' },
  { method: 'POST', path: '/me/suggestions/:id/answer', when: saysYes },
  { method: 'POST', path: '/me/org-invites/:orgId/answer', when: saysYes },
  { method: 'POST', path: '/me/teams/:id/answer', when: saysYes },
  // A client's paper sent, and the links that show a client their page (2026-11-29): each is a kreators.app page with the owner's words, and
  // an invoice's bank or UPI details, for whoever opens it. Agency's invoices and Finance's are one table and one public page.
  { method: 'PATCH', path: '/agency/contracts/:id', when: sentOut },
  { method: 'PATCH', path: '/agency/docs/:id', when: sentOut },
  { method: 'PATCH', path: '/agency/invoices/:id', when: invoiceOut },
  { method: 'PATCH', path: '/finance/invoices/:id', when: invoiceOut },
  { method: 'POST', path: '/agency/clients/:id/portal', when: linkOn },
  { method: 'POST', path: '/agency/clients/:id/team-link', when: linkOn },
  // The leaderboard switched on: a name and numbers on a board everyone reads.
  { method: 'PATCH', path: '/me', when: (b) => b.leaderboardOptIn === true },
];

/** The words of the refusal, the same everywhere; the screen adds the way to add an email (`reason: 'email'`). */
export const EMAIL_FIRST_ERROR = 'Add an email to your account first. Anything other people see needs one.';

/** The guard for one door: an account with an email passes; one without is refused before the route reads anything of its own. */
export const emailFirst =
  (when?: EmailFirstDoor['when']): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    const user = c.get('user');
    if (!user || user.email) return next();
    if (when) {
      // Hono keeps the body as text, so the route still reads it after this. No body, or one that is not JSON, is read as an empty one, as
      // the routes read it (a client's link opens with none); JSON that is not an object asks nothing here, since objectBodyOnly refuses it.
      const body: unknown = await c.req.json().catch(() => ({}));
      if (!body || typeof body !== 'object' || Array.isArray(body) || !when(body as Body)) return next();
    }
    return c.json({ error: EMAIL_FIRST_ERROR, reason: 'email' }, 403);
  };
