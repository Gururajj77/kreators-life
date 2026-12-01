import { AFFILIATE_SHARE, CONSENT_PURPOSES, LIVE_CALL_CENTS, MIN_AGE, PAID_PLANS, PAYMENTS_LIVE, PLAN_CURRENCY, PLAN_DAYS, PLANS, RETENTION, TOPUP_PACKS, formatCount, money, shopFeePercent } from '@kreators/shared';

// ---------------------------------------------------------------------------------------------------------------------------------------
// The words of the terms, the privacy page, the refunds page and the pricing page, as plain data (2026-11-29), so the page (Policy.tsx)
// and the build-time pages for readers that run no script (scripts/seo/build-static.mjs, which loads this file with Node's strip-types)
// read the same words and can never drift. Moved here word for word from Policy.tsx, so LEGAL_VERSION did not move. Change a word here
// and it changes on the page and in the static copy at once; a change to the terms or the privacy policy still moves LEGAL_VERSION.
// What depends on the business's own details (who runs it, the Grievance Officer, the contact page, the brands' email) stays in
// Policy.tsx as a `slot`, since those are Worker variables the build never sees. Not in the shared barrel and not in the first download:
// only the lazy Policy page and the build import it.
// ---------------------------------------------------------------------------------------------------------------------------------------

/** A run of words: plain text, a link inside the site (`hit` gives one that stands nearly alone its 44px tap area), or a bold part. */
export type PolicyInline = string | { link: string; text: string; hit?: true } | { strong: string };

/** One block of a policy page, in reading order. A `slot` is drawn by the page from the business details. */
export type PolicyBlock =
  | { h: string }
  | { p: PolicyInline[] }
  | { bullets: PolicyInline[][] }
  | { grid: { label: string; head: string[]; rows: string[][] } }
  | { slot: 'who' | 'grievance' };

/** The plans with their prices, from the one list in shared, in the plan's own currency. */
export const PLAN_PRICES = PAID_PLANS.map((k) => `${PLANS[k].name} ${money(PLANS[k].priceCents, PLAN_CURRENCY)}`).join(', ');
/** Each plan with its price and the credits it holds, for the pricing card: "Pro ₹1,499 for 10,000 credits, Pro Max ₹12,499 for 1,00,000, …". */
export const PLAN_OFFERS = PAID_PLANS.map((k, i) => `${PLANS[k].name} ${money(PLANS[k].priceCents, PLAN_CURRENCY)} for ${formatCount(PLANS[k].credits)}${i === 0 ? ' credits' : ''}`).join(', ');
/** The top-up packs from the one list in shared: "8,000 credits for ₹899, 20,000 for ₹2,299 or 40,000 for ₹4,499". */
const TOPUP_PARTS = TOPUP_PACKS.map((t, i) => `${formatCount(t.credits)}${i === 0 ? ' credits' : ''} for ${money(t.priceCents, PLAN_CURRENCY)}`);
export const TOPUP_OFFERS = TOPUP_PARTS.length > 1 ? `${TOPUP_PARTS.slice(0, -1).join(', ')} or ${TOPUP_PARTS[TOPUP_PARTS.length - 1]}` : TOPUP_PARTS.join('');
export const RUPEE_LINE = 'Prices are in Indian rupees. GST is added where it applies and shown before you pay.';

/**
 * Why we handle each kind of data, and the ground for it, in plain words. India comes first: under the DPDP Act a use rests on your consent
 * or on a use the Act allows (such as one you asked for, or a legal duty). The last column is the GDPR ground, only for people in the EU and UK.
 */
export const BASES: [string, string, string, string][] = [
  ['Running your account and the app: profile, pillars, tasks, logs, trackers, circles, events, Agency', 'You asked us for the service, and this is how it works.', 'Consent, given when you sign up', 'Contract'],
  ['Your date of birth and phone number', 'To keep anyone under eighteen out, and to reach you about your account.', 'Consent, given when you sign up', 'Legitimate interests, and the law where it sets an age'],
  ['Orders, bookings, payouts, invoices and money records', 'To take payment, pay creators and keep the books.', 'A use you asked for, and a legal duty for the records', 'Contract, and legal duty for the records'],
  ['Emails you need: receipts, password resets, payout notices', 'To do what you asked.', 'A use you asked for', 'Contract'],
  ['Sign-in sessions, device limit, rate limits and the app log', 'To keep accounts safe, to stop abuse and to find faults.', 'Consent, given when you sign up', 'Legitimate interests'],
  ['The assistant and the writing in Content, when you use them', 'To do the job you typed. Only what the job needs is sent.', 'A use you asked for', 'Contract'],
  ['Click counts on tracked links (an address hash, never the address)', 'So a creator can see which link worked.', 'Consent', 'Legitimate interests'],
  ['The tracked-link cookie, videos from YouTube and Vimeo, and news and offers by email', 'These are your choices, and none is needed to use the app.', 'Consent', 'Consent'],
  ['Supplements you list (Fitness)', 'To keep your own list and the days you took each one. Only you see it, unless you switch its table on for a life coach or for AI chat.', 'Your consent, given when you switch it on', 'Explicit consent for health data (GDPR Art. 9(2)(a))'],
  ['Your public page, leaderboard place and coach sharing', 'Only what you switch on is shown.', 'Consent, which you can take back', 'Your choice, which you can withdraw'],
  ['Whole tables you switch on for a life coach, such as your journal, your moods or your money', 'So that one coach can read them. Each table starts off, and you can switch it off at any time. A table that holds other people’s details, such as buyers, guests, clients or chats, is never offered.', 'Your consent, given table by table, which you can take back', 'Explicit consent, given table by table, including for health data (GDPR Art. 9(2)(a))'],
  ['Whole tables you switch on for AI chat (the assistant and the Companion), such as your tasks, your money or your moods', 'So they can read them when you chat with them. Each table starts off. The journal, gratitude, body and mind tables and any table that holds other people’s details go only to a model that keeps nothing.', 'Your consent, given table by table, which you can take back', 'Explicit consent, given table by table, including for health data (GDPR Art. 9(2)(a))'],
  ['Your life plan, when you switch on Let AI chat read my life plan (on your life map, or under AI chat on your Profile tab)', 'So the assistant and the Companion can read it in words: how your five areas rank, what needs work and what moved. It starts off, and only a model that keeps nothing reads it.', 'Your consent, which you can take back', 'Explicit consent, including for health data (GDPR Art. 9(2)(a))'],
  ['The band finder: your picks, what you carry, the band you choose, where you sit inside it and your circle', 'To find where you start and to show how you move. Only you see your picks, what you carry and your circle. A coach and AI chat see only your band and where you sit inside it, and only behind your own switches.', 'Consent, given when you take the strategy session', 'Contract'],
  ['Your morning and evening reflections on Journal', 'To keep what you chose and wrote, as part of your journal. Only you see them, unless you switch their table on for a life coach or for AI chat, which reads them only on a model that keeps nothing.', 'Consent, given when you answer one', 'Explicit consent, as for your journal (GDPR Art. 9(2)(a))'],
  ['A place on the band finder pilot', 'So the team can check that the band finder reads people well before it opens to everyone. The team sees your finding and the band you chose after your yes, never your picks.', 'Your consent, given when you say yes to the pilot, which you can take back', 'Consent'],
  ['A super admin reading your tables, never your journal, gratitude, body and mind tables or a table that holds other people’s details', 'To help when you ask, to look into a fault or a report, and to keep the service safe. Each table opened or downloaded is logged.', 'Consent, given when you sign up', 'Legitimate interests'],
];

const link = (to: string, text: string): PolicyInline => ({ link: to, text });
const strong = (text: string): PolicyInline => ({ strong: text });
const h = (text: string): PolicyBlock => ({ h: text });
const p = (...parts: PolicyInline[]): PolicyBlock => ({ p: parts });

export const TERMS_TEXT: readonly PolicyBlock[] = [
  h('What kreators.app is'),
  p('A daily game for the seven relationships of a life, with tools for people who make things: learning, paid work, brand campaigns, content rewards, client work with invoices and agreements, events, run clubs, a shop, finance and meetups.'),
  h('Who may use it'),
  p(`You need to be ${MIN_AGE} or older. Sign-up asks for your date of birth and a phone number, and an account for anyone younger is refused. If we learn that an account belongs to someone under ${MIN_AGE}, we close it.`),
  h('Your account'),
  p('You start with a session on your device and may add an email. While joining is by invite, a new account needs an invite code, and each code makes one account only. Keep your password private. You are responsible for what happens under your account, and one person has one account. You can end your account at any time from Profile, Account: it deletes your personal details and your logs at once. Money records stay without your name, as the law asks, and so does what other people rely on, such as a product they bought.'),
  p('An account nobody opens for a year is closed, and deleted thirty days later the same way, unless you come back before then: sign in, or, for an account kept only on its device, open the app on that device. We tell you a month ahead, in the app and by email if the account has one, and an account with an email is not closed until that email has gone out. A sign-in on an account with an email ends after 90 days without a visit, and you sign in again. Staff accounts, and accounts on a paid plan that is still running, are not closed this way.'),
  h('Your content and the licence you give us'),
  p('What you write, upload or post stays yours. To run the service, you give us a licence to store it, show it to the people you chose, copy it as the system needs and, where you put it on a public page, display it there. The licence is only for running kreators.app, it is not exclusive, and it ends when you delete the content or your account, except for copies that other people already made by sharing it, and what stays for the people who rely on it, such as a product they bought. We do not use what you write to train AI models.'),
  h('Who owns what the app helps you make'),
  p('You do. That includes text that the assistant or the writing tool drafts for you. In some countries a text made by a machine may not be protected by copyright, so check before you rely on that. You are responsible for checking a draft before you use it.'),
  h('Points, rewards and money'),
  p('Points are earned by showing up and can be spent inside kreators.app. They are not money, cannot be cashed out, and have no value outside the app. Content rewards are paid in points after a reviewer confirms views; the pool and the rules on each reward are the whole deal. Money paid to creators through the shop goes through a payment provider under its own terms.'),
  h('Pricing and billing'),
  p(
    `Play is free. When you sell through the shop, the fee is ${shopFeePercent()} of each sale. A plan for the assistant (${PLAN_PRICES}) lasts ${PLAN_DAYS} days and does not renew by itself. When it ends, you pick again if you want one. An optional live call with a coach, who goes through your strategy session with you, costs ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}${PAYMENTS_LIVE ? '' : '. It is not on sale yet, so nothing is charged'}. ${RUPEE_LINE} The price shown is the price charged. See `,
    link('/pricing', 'Pricing'),
    '.',
  ),
  h('Refunds'),
  p('How refunds work, including your right to change your mind if you live in the EU or the UK, is on the ', link('/refunds', 'refunds page'), '.'),
  h('What you make and sell'),
  p('You keep the rights to what you make. By selling through the shop you promise it is yours to sell, is not unlawful or hateful, and does not promise financial returns. Brands and creators agree usage rights on each campaign in writing before anything is produced.'),
  h('Wellbeing, not medical care'),
  p('Mood, sleep, stress, breathing, movement, the eating check-in, the supplement list, the Companion, journal prompts and Discover help you look at your days and how you feel. They are not medical care, a diagnosis or a treatment. The supplement list keeps only what you type. It does not check amounts or mixes, so ask a doctor or pharmacist. If you are worried about your health, talk to a doctor or another trained person. Do not wait to get help because of something you read here.'),
  h('Money tools, not advice'),
  p('Finance, the tax sums in Agency and the money numbers in reviews help you keep track. They are not financial, tax or investment advice. Check with an accountant or another adviser before you rely on them.'),
  h('Invoices and agreements'),
  p('Agency lets you make invoices and agreements for your own clients. They are your documents, not ours, and you are responsible for what is in them and for the tax on them. The agreement templates are a starting point, not legal advice: have a lawyer read one before you rely on it. When a client types their name to accept, that is typed acceptance, not a certified electronic signature. We take nothing from what you invoice.'),
  h('Acceptable use'),
  p('No farming points, no fake views, no scraping, no impersonation, no posting what you do not have the right to post, no harassing people and no breaking the law. If these rules are broken we may remove content, hold payouts for review, or close the account, and we tell you why. If you think we got it wrong, write to the team through Help inside the app and a person will look again.'),
  p('Posts, replies, chat lines and coach notes are the views of the people who wrote them, not of kreators.app. Do not post anything meant to put down a religion, a community, a company or a person.'),
  h('Complaints'),
  p('For a complaint about the app, about something posted here or about your data, write first to our Grievance Officer, named on the ', link('/contact', 'contact page'), '. A person will look at it.'),
  h('Copyright'),
  p('If you think something here copies your work, or we took down something of yours by mistake, see the ', link('/copyright', 'copyright page'), '.'),
  h('Our limits'),
  p("kreators.app is provided as it is. We are not liable for indirect loss, for what other members do, or for a provider's outage. Where the law allows it, our liability is limited to what you paid us in the last three months. Nothing in these terms takes away rights you have by law, and nothing limits our liability for death, personal injury, fraud or anything else the law does not let us limit."),
  h('Changes'),
  p('When we change these terms we give the new text a new version number and date, show a notice in the app once, and keep the old text available on request. The new terms apply from the date shown on them. If you do not agree, you can delete your account.'),
  h('A draft for review'),
  p('These terms are a plain-language draft. A lawyer still has to review them for each country where kreators.app is offered, and they may change after that review.'),
];

export const PRIVACY_TEXT: readonly PolicyBlock[] = [
  h('Who we are'),
  { slot: 'who' },
  h('What we keep'),
  p('Your profile (name, page name, bio, skills, interests, city), your date of birth and phone number, your pillars and daily logs, wellbeing and journal entries, your gratitude lines, the movement, eating check-ins and supplements you log in Fitness, orders, bookings, finance entries, what you sell, the names and emails of leads you gather, the events and clubs you host, the clients, deliverables, time, invoices and agreements you keep in Agency, the reviews you write and plan, messages in circles, and the events your device sends while you use the app.'),
  h('Why we use it, and on what ground'),
  p('The law asks us to name a ground for each use. In India, under the Digital Personal Data Protection Act 2023, a use rests on your consent or on a use the Act allows, such as one you asked for or a legal duty.'),
  { grid: { label: 'Why we use your data', head: ['What', 'Why', 'Ground in India', 'Ground in the EU and UK'], rows: BASES.map(([a, b, c, d]) => [a, b, c, d]) } },
  h('Who sees what'),
  p('Your journal, gratitude lines and wellbeing numbers are never shown to brands, staff, the leaderboard or Club selection. The supplements you list in Fitness are seen by you alone. A life coach sees them only if you switch their table on for that coach, and the assistant and the Companion only if you switch it on with Show to AI chat, and then only on a model that keeps nothing. Your public page shows only what you put on it. A life coach you share your life map answers with also sees your life plan from them: how your five areas rank, what needs work and what moved, never the feelings you ticked, the lines you marked, your examples or your ideal day. Staff see what their permission covers. A super admin can open your tables to read them, never to change them: your tasks, money and inbox titles, for example, but never your journal, gratitude or body and mind tables (mood, sleep, stress, mindful minutes, movement, eating, water, focus and supplements). Each table they open or download is written in the audit log. Tables that hold other people’s details or words, such as your buyers, guests, leads, clients, applicants and chats, and your Agency, Discover and Companion tables, never reach a coach or the team. AI chat reads one only if you switch it on, and only on a model that keeps nothing. A circle sees only your alias. A creator you buy from sees your name and @username, never your email, unless you tick Share my email on a free download. In a Bond chat you both stay aliases, and each place a chat starts, a friend or a circle table, is a chat of its own. A line you delete there leaves the chat for both of you at once, but its words are kept hidden for thirty days. If the chat is reported in that time, a copy stays with the report, and only the team can read it. Otherwise they are removed.'),
  p('The band finder is yours too. Your picks, the lines you carry, the lines you add in your own words, your circle and your morning and evening reflections are seen by you alone. A life coach you share your life map answers with, and AI chat while Let AI chat read my life plan is on, see only the band you work on and where you sit inside it: on the shadow side, turning or on the light side. Never your circle, your picks, what you carry or your reflections. A coach sees your reflections only if you switch their table on for that coach, and AI chat only if you switch it on, and then only on a model that keeps nothing. If you are on the band finder pilot, the team sees your finding and the band you chose after your yes, never your picks.'),
  p('Your Discover answers and results are private to you. They never reach brands, staff, the leaderboard or a life coach. You choose whether they shape your next steps on Home (plain rules, no AI, on until you switch it off), and whether the assistant may read a short summary of them (off until you switch it on, and only a model that keeps no data can read it). Their tables reach AI chat only while that is on and you switch on Show to AI chat for them, again only on a model that keeps nothing. You can delete a result at any time.'),
  h('Who gets it'),
  p(
    'We use a few companies to run the service, such as our hosting, email and payment providers. Each one is listed, with what it does, what data it gets and where, on the ',
    link('/subprocessors', 'subprocessors page'),
    '. They act on our instructions. We do not give your data to anyone else, except when the law makes us or when you ask us to, for example when you share a page.',
  ),
  h('Where your data is held'),
  p(
    'Your data is held and processed in India and abroad, by the companies on the ',
    link('/subprocessors', 'subprocessors page'),
    ". India's government may bar sending data to some countries, and we follow that. For people in the EU and the UK, when data leaves, we rely on contract terms such as the EU standard contractual clauses. We do not claim any certification, for ourselves or for them.",
  ),
  h('How long we keep it'),
  p('A daily tidy-up removes what has expired.'),
  { grid: { label: 'How long we keep each kind of data', head: ['What', 'How long', 'Why'], rows: RETENTION.map((r) => [r.category, r.keep, r.why]) } },
  h('If you live in India'),
  p('Under the Digital Personal Data Protection Act 2023 you are the data principal, and we are the data fiduciary. This page is our notice to you, in English: it says what we collect, why, and how to use your rights.'),
  {
    bullets: [
      [strong('A summary of your data.'), ' What we hold, what we do with it, and who we shared it with. Export everything as one file from Profile, Account.'],
      [strong('Fix it.'), ' Correct, complete or update what we hold. Most of it you can change yourself under Profile.'],
      [strong('Erase it.'), ' Delete your account from Profile, Account. Money records and what other people rely on stay without your name, as the table shows.'],
      [strong('Take back a consent.'), ' It is as easy as giving it: Profile, Privacy choices, one tap each.'],
      [strong('Name someone to act for you.'), ' If you die or cannot act, a person you name can use these rights for you. Tell our Grievance Officer who it is.'],
      [strong('Complain.'), ' Write first to our Grievance Officer, below. If you are not happy with the answer, you may go to the Data Protection Board of India.'],
    ],
  },
  { slot: 'grievance' },
  h('If you live in the EU or the UK'),
  p('You can ask to see what we hold, have it corrected, have it deleted, take a copy that a computer can read, object to a use that rests on our legitimate interests, or take back a consent. You can also complain to your data protection authority.'),
  {
    bullets: [
      ['Export everything as one file, or delete your account: Profile, Account.'],
      ['Change your three optional choices (below): Profile, Privacy choices.'],
      ['Anything else: the ', link('/contact', 'contact page'), ', or Help inside the app. We reply within the time the law sets.'],
    ],
  },
  p('Deleting removes your personal details and your logs. Money records stay without your name for the years the law asks. What other people rely on stays without your name too. The table shows both.'),
  p('If you do not open your account for a year, we close it and delete it thirty days later, so it is not kept for ever. A month before it closes we tell you, so you can come back to keep it or download your data first. While it is closed, signing in opens it again with nothing lost (or, for an account with no email, opening the app on its device). To keep accounts safe, a sign-in on an account with an email ends after 90 days without a visit, and the database keeps only a scrambled form of each sign-in, never the sign-in itself.'),
  h('Your three choices'),
  p('The app asks you once, and you can change each answer at any time under Profile, Privacy choices. Nothing here is needed to use the app, and the answer starts as no.'),
  { bullets: CONSENT_PURPOSES.map((c) => [strong(`${c.name}.`), ` ${c.line}`]) },
  h('Cookies and storage'),
  p('We set one optional cookie, called kl_click, when you follow a tracked link. It lasts thirty days and tells the creator which link brought you. In India, the EU, the rest of the EEA, the UK and Switzerland we set it only after your yes. Everywhere, it stays off if you say no or if your browser sends Global Privacy Control.'),
  p('Your sign-in session, your theme and your privacy choices are kept on your device, because the app cannot work without them. There are no third-party advertising trackers.'),
  p('When you leave or hide a page, it sends one short speed note: which kind of page it was, how fast it loaded, whether you were on a phone and, on the first page of a visit, the website that sent you, if it was another site. No account, address, device id or cookie is behind it, and none is sent under Do Not Track or Global Privacy Control. A mark in the tab says a visit has started, so only its first page counts as a new visit, and it goes when you close the tab.'),
  h('Do Not Track and Global Privacy Control'),
  p('We honour Global Privacy Control as a no to the link cookie, even if you said yes before. We do not follow you across other sites. A Do Not Track signal stops the page speed notes, and changes nothing else.'),
  h('Selling and sharing'),
  p('We do not sell your personal information, and we do not share it for advertising on other sites.'),
  h('Automated decisions'),
  p("We make no decision about you by machine that has a legal effect or a similar big one. The assistant, Discover, Emerging, a coach's tips and the daily brief only give suggestions. Some rules run by themselves, such as points limits and sign-in limits. If one gets something wrong, write to us and a person will look again."),
  h('Children'),
  p(`kreators.app is for people aged ${MIN_AGE} and over. If we learn that an account belongs to someone under ${MIN_AGE}, we delete it.`),
  h('AI'),
  p('We never use what you write to train AI models. Companies that run the assistant or the writing tool get only what the job needs. The assistant tells you which models keep data. Free models may keep what is sent to them, so they never receive your journal or your trackers.'),
  h('Security'),
  p('Passwords are stored as salted hashes, never as text. Connections use HTTPS. Staff powers are limited by role. Changes to roles are logged, and so is each of your tables a super admin opens or downloads. No system is perfectly safe, so we cannot promise that nothing will go wrong. If a breach puts your data at risk, we will tell you and the authority where the law asks.'),
  h('Agency and your clients'),
  p('What you keep about your clients is yours, and only you see it. You decide what to do with it, and we process it for you. A client sees only the page you share with them, and only the parts you switch on. Their page never carries your fees, your private notes, your time line by line or your other clients, whatever you switch on. A client can type a comment, an answer to a brief and their name to accept; those are kept with that invoice or agreement and shown to you. An invoice or an agreement opens only from its own long link, which a fresh link replaces. Your bank and tax details live on your own account and appear only on an invoice you choose to send, where you can switch them off. If you delete your account, your clients and agreements go, and an invoice stays for the books with its totals, but not who it was for, its lines, your bank details or its link. Business metrics in Reviews are for your eyes only.'),
  h('The calendar link'),
  p('If you switch on the private calendar link, anyone with that address can read the title, pillar and priority of your open tasks that have a day, and the reviews you planned, with their times. It never carries notes, your journal, your mood or anything from a tracker. It only shows your tasks; nothing changes them from a calendar. Make a fresh link or switch it off and the old address stops at once.'),
  h('Life coaches'),
  p('A life coach is someone our team chose. A coach sees nothing of yours until you say yes, and then only the parts you switch on: daily check-ins and tasks, your pillars, your routine and contract, your life map answers, your wellbeing numbers (mood, sleep, stress, mindful minutes, movement and the number for how you ate) with your saved reviews, and patterns. With your life map answers, a coach also sees your life plan: how your five areas rank from what you said and placed, the relationships that need work with their next step up, and what moved between your checks. Never the feelings you ticked, the lines you marked, your examples or your ideal day. With a band from the band finder, a coach sees your band and where you sit inside it, never your picks, your circle, what you carry or your reflections. Patterns are worked out by plain rules from those same parts when your coach opens your page, and kept nowhere. A coach also gets plain tips from the numbers you share. You can also switch on whole tables for one coach, one by one, from your Profile tab: for example your tasks, your money or your journal. Each table starts off, the coach can read it but never change it, and no other coach sees it. Unless you switch its table on, a coach never sees your journal, gratitude, the notes you add to your trackers, your supplements, your protein, your water, your money or your focus sessions. A coach never sees your Discover results, your Companion chats or any table that holds other people’s details, such as your buyers, guests or clients, and you cannot switch one on for them. You can switch a part or a table off, or end the coaching, at any time from your Profile tab, and the coach loses sight of it at once. Every ask, note and task a coach adds, and a line when you clear what that coach can see, is kept in a change log you can read. It all comes with your export and goes with your account.'),
  p('If a coach types an email that has no account, we send that address one email with the coach’s invite link, and keep only a masked address in the coach’s log. Nothing is shared unless the person says yes.'),
  h('Invites and the waitlist'),
  p('If you join the waitlist, we keep your name, your email and the line you wrote, so the team can say yes and email you a code. If you join with an invite code, the person who made it is told that someone joined with it, never who. Your account is credited to them as a referral, and the team can see which account used which code.'),
  h('Position'),
  p('If you share your position for nearby matching it is rounded, stored on the server only, used to keep tables within twenty kilometres, and never shown to anyone.'),
  h('Payments and KYC'),
  p('Card and bank details go to the payment provider, not to us. For payouts we keep your legal name, the last four digits of your PAN and bank account, your IFSC and address.'),
  h('The content strategist'),
  p("Content keeps a folder per brand: the links you add, what research brought back from them, and the pieces written from that. When a writing model is connected, that folder's research and your brief go to Anthropic to be written up, and nothing else about you goes with it: never your journal, your wellbeing logs or your customers. Research goes out through Agent Reach, a read-only tool that never posts or logs in for you. Folders are yours alone, come with your export, and go with your account."),
  h('The assistant'),
  p("The assistant's tap flows stay inside the app. When you type to it with a plan, what you type, the chat so far and what it looks up to do the job go to a language model through OpenRouter. That can be your tasks and money. While we try models out you can pick one in the assistant. Some keep nothing, and only those may read your trackers, or your journal and gratitude. Those two they read only when you ask about them, and only while you have switched their tables on with Show to AI chat. If you switch a table off, an answer that read it is left out of what the chat sends next. Free ones may keep what is sent to them, so they never get your journal or trackers, and the assistant tells you so when one is picked. The assistant and the Companion read a whole table of yours from All tables only when you switch on Show to AI chat for that table, at the top of it or under AI chat on your Profile tab; each starts off, they never change it, and the journal, gratitude, body and mind tables and any table that holds other people’s details go only to a model that keeps nothing. With Let AI chat read my life plan switched on, on your life map or under AI chat on your Profile tab, they can also read your life plan in words: how your five areas rank, what needs work and what moved. It starts off. Only a model that keeps nothing reads it, it never holds the lines you marked or what weighs on you, and your journal counts in it only while its table is on too. With a band, it names your band and where you sit inside it, never your picks, your circle, what you carry or your reflections. Switch any off at any time. The assistant acts as you, on your own things, with the same limits as a tap. It keeps a list of what it did, with an Undo: plain labels, never your journal text. The list comes with your export and goes with your account, and the credits each message used show in your history."),
  h('If you live elsewhere'),
  p('The rights above are open to everyone: write to us and we will help, wherever you live.'),
  p(strong('California notice at collection.'), ' We collect identifiers, account details, content you add, order records and use of the app, for the reasons in the table above. We do not sell or share personal information, and you can ask to know, correct or delete what we hold, as described above.'),
  h('Changes to this page'),
  p('When we change it, the version number and date at the top change, and the app shows you a one-time notice. Earlier versions are available if you write to the contact address.'),
];

export const REFUNDS_TEXT: readonly PolicyBlock[] = [
  h('Purchases in points'),
  p('The creator you bought from can refund any order in full from their shop while they still hold the points that sale paid them. If they no longer do, the team can refund it. The points come back to you at once. Ask the creator first through their page or a priority DM.'),
  h('Purchases in money'),
  p('Money refunds go back the way you paid, by UPI, card or bank, through Razorpay, our payment provider. That usually takes five to seven working days from when the creator or our team issues the refund.'),
  h('If a refund goes wrong'),
  p('Write to the team from Help inside the app. If that does not settle it, write to our Grievance Officer, named on the ', link('/contact', 'contact page'), '.'),
  h('If you live in the EU or the UK: changing your mind'),
  p('If you live in the EU or the UK and buy something from a distance, you can withdraw within 14 days, without giving a reason. For goods, the 14 days start the day you receive them. For everything else, they start the day you buy.'),
  p('There is one exception for digital content and services. The right ends once we start supplying them, if you gave your clear consent for us to start at once and you acknowledged at checkout that you lose the right. If you ask for a service to start inside the 14 days and then withdraw, you pay for the part already used.'),
  h('How to withdraw (EU and UK)'),
  p(
    'Write to us from Help inside the app, or through the ',
    link('/contact', 'contact page'),
    ', and say which order it is about. We confirm in writing that we received your request. For now, that Help form is our online withdrawal function. You do not need a special form or a reason.',
  ),
  h('How long a withdrawal refund takes (EU and UK)'),
  p('We refund you without delay, and within 14 days of learning that you withdrew. Money goes back the way you paid. Refunds in points are instant.'),
  h('Sessions'),
  p("You can move a booking to another open slot up to two hours before it starts. Cancel before then and ask the creator for a refund; no-shows are at the creator's discretion."),
  h('Live call'),
  p(`You can withdraw an ask for a live call at any time before you pay for it. Once it is paid, you can move the call, or cancel it for a full refund, up to two hours before the time you set with the team. The team issues the refund through Razorpay, and it goes back the way you paid.${PAYMENTS_LIVE ? '' : ' The live call is not on sale yet, so nothing is charged.'}`),
  h('Events and circles'),
  p('Cancel an event RSVP any time before it starts and your points come back. Circle signups can be withdrawn until the tables are set, two days before.'),
  h('Plans'),
  p(`A plan lasts ${PLAN_DAYS} days and does not renew by itself, so there is nothing to cancel. Credits left from the plan end with it. Top-up credits stay until you use them.`),
  h('Content rewards and payouts'),
  p('A rejected submission can be disputed once; a reviewer looks again. Payouts already released are final.'),
  h('Something else'),
  p('Write to the team from Help inside the app and a person will answer. Nothing on this page takes away rights you have by law.'),
];

/**
 * The four cards at the top of /pricing: name, price, line. The brands' card ends with the business's email on the page (`email`); the
 * build's static copy passes none, since that address is a Worker variable, and the line then stops at "priced on its brief."
 */
export function pricingCards(email?: string): [string, string, string][] {
  return [
    ['Play', 'Free', 'You get the daily game, all seven pillars and every app you switch on, Agency too.'],
    ['Sell', `${shopFeePercent()} of each sale`, `You pay nothing up front. Share someone else’s product with your code and earn ${Math.round(AFFILIATE_SHARE * 100)}% of the points from each sale it brings.`],
    ['Assistant', `From ${money(PLANS.pro.priceCents, PLAN_CURRENCY)}`, `You need a plan to type to it (${PLAN_PRICES}, each for ${PLAN_DAYS} days). Its ready-made choices stay free to tap.${PAYMENTS_LIVE ? '' : ' Plans are not on sale yet.'}`],
    ['Brands', 'Per campaign', `Each campaign or content-reward pool is priced on its brief.${email ? ` Write to ${email} to talk it through.` : ''}`],
  ];
}

/**
 * Pricing's fine print that needs no live read, in the page's order (the invite line, which reads the Invite only switch, goes in front of
 * these on the page, and "See also Refunds" after them). The test-mode line shows only while payments are off, so it never says what is not so.
 */
export const PRICING_FINE_PRINT: readonly string[] = [
  // What each plan holds sits here, not on the plan card, so the card stays short on a phone (the density rule, 2026-11-29).
  `What each plan holds: ${PLAN_OFFERS}.`,
  'Plans do not renew by themselves, so nothing more is charged unless you pick one again.',
  `When a plan ends after ${PLAN_DAYS} days, its credits end with it.`,
  `Top-up credits stay until you use them: ${TOPUP_OFFERS}.${PAYMENTS_LIVE ? '' : ' Top-ups are not on sale yet.'}`,
  `${RUPEE_LINE} The price shown is the price charged.`,
  ...(PAYMENTS_LIVE ? [] : ['Money checkout runs in test mode until payments are switched on; points work today.']),
  'Taxes on our fee are shown on every creator invoice.',
  'We take nothing from the invoices you make in Agency.',
  `An optional live call with a coach costs ${money(LIVE_CALL_CENTS, PLAN_CURRENCY)}${PAYMENTS_LIVE ? '' : '. It is not on sale yet, so nothing is charged'}.`,
];
