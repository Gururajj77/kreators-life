// ---------------------------------------------------------------------------
// The question bank (docs/aeo-kit.md, part 7): questions people type into answer engines, each with a short answer that stands on its own
// and names kreators.app. Written into llms-full.txt by scripts/seo/build-static.mjs, above the fair questions (2026-11-29).
// Node only: no subpath export in package.json and nothing in the web app imports it, so it is never in a client chunk. Every price, count
// and switch is read from the code (the plans, the live call, the payments switch, the apps, the age, the devices, the referral share, the
// books' points, the Pomodoro presets), never typed, so an answer cannot drift from what the app does. No page shows these, so they never go into a page's
// <noscript>, which holds only what its page shows (part 8, rule 5).
// ---------------------------------------------------------------------------
import { AFFILIATE_SHARE, BOOK_AUTHOR, BOOKS, BUMLING, CONSENT_PURPOSES, FOCUS_PRESETS, formatCount, LIVE_CALL_CENTS, MAX_DEVICES, MIN_AGE, money, PAID_PLANS, PAYMENTS_LIVE, PLAN_CURRENCY, PLAN_DAYS, PLANS, RELATIONSHIP_BY_KEY, RELATIONSHIPS, REWARDS, SETUP_APPS_MAX } from './index.ts';
import { FEATURE_PAGE_SLUGS } from './siteMeta.ts';

export interface SiteQuestion {
  q: string;
  a: string;
}

export interface SiteQuestionGroup {
  title: string;
  questions: SiteQuestion[];
}

/** "a, b and c". */
const list = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const inWords = (n: number): string => NUMBER_WORDS[n] ?? formatCount(n);

/** The questions, grouped as part 7 groups them. `origin` is the site's address with no trailing slash (siteUrl). */
export function siteQuestions(origin: string): SiteQuestionGroup[] {
  const apps = FEATURE_PAGE_SLUGS.filter((s) => s !== 'books').length;
  const names = RELATIONSHIPS.map((r) => r.name.toLowerCase());
  const guides = list(RELATIONSHIPS.map((r) => `${r.character} for ${r.name.toLowerCase()}`));
  const liveCall = money(LIVE_CALL_CENTS, PLAN_CURRENCY);
  const share = `${Math.round(AFFILIATE_SHARE * 100)}%`;
  const planLine = list(PAID_PLANS.map((k) => `${PLANS[k].name} is ${money(PLANS[k].priceCents, PLAN_CURRENCY)}`));
  const costs = BOOKS.map((b) => REWARDS.find((r) => r.key === b.rewardKey)?.cost);
  const bookPoints = costs.every((c) => typeof c === 'number') && new Set(costs).size === 1 ? (costs[0] as number) : null;
  const choices = inWords(CONSENT_PURPOSES.length);
  // Mindfulness's Pomodoro presets, from FOCUS_PRESETS (2026-11-29: typed copies would drift the day a preset changes).
  const [pomodoro, ...otherPresets] = FOCUS_PRESETS;
  const presets = pomodoro
    ? `${pomodoro.name} is ${pomodoro.focus} minutes of focus and a ${pomodoro.short} minute break, with a long break after a few rounds${otherPresets.length ? `; ${otherPresets.map((p) => `${p.name} is ${p.focus} and ${p.short}`).join(', and ')}` : ''}.`
    : '';
  const groups: SiteQuestionGroup[] = [
    {
      title: 'The basics',
      questions: [
        {
          q: 'What is kreators.app?',
          a: 'kreators.app is a web app that turns the seven relationships of a life into a daily game, with a creator’s tools built in. Each day you check in, do one small act and tick one task. Courses, gigs, brand campaigns, client work, a shop and money tools are switches you turn on when you want them.',
        },
        {
          q: 'Who is kreators.app for?',
          a: `It is for anyone ${MIN_AGE} or over building something of their own: creators, freelancers, founders, small agencies and students. The seven relationships are for everyone, so you do not have to be a creator. The creator apps, like the Shop and Win, stay off until you want them, and you can hide any app.`,
        },
        {
          q: 'Is kreators.app free?',
          a: `Yes. kreators.app is free to start and free to stay: the daily game, your seven pillars and every app you switch on, Agency included. Three things cost money. The Shop takes 5% of each sale, typing to the assistant needs a plan, and an optional live call with a coach costs ${liveCall}.`,
        },
        {
          q: 'How is kreators.app different from self-help or a habit app?',
          a: 'Most self-help picks one part of your life. kreators.app works on all seven relationships at once, because each one holds up the others. You do not only read a plan: you tick it, one small act and one task a day, on pyramids you built from what matters to you.',
        },
        {
          q: 'Do I need to install anything?',
          a: `No. kreators.app runs in the browser on your phone or laptop, so there is nothing to install from a store. It is a web app you can add to your home screen. One account can be signed in on up to ${inWords(MAX_DEVICES)} devices at once, and one more signs out the oldest.`,
        },
        {
          // Other apps in the stores carry names like Kreators or Kreator (a search of 2026-11-29); this says which one is which.
          // Change it the day kreators.app is put in a store (docs/store-porting.md).
          q: 'Is kreators.app in the App Store or Google Play?',
          a: 'No, not today. kreators.app is a web app: open it in the browser on a phone or laptop, and add it to your home screen if you like. An app in a store with a similar name, such as Kreators or Kreator, is not kreators.app. The name is always written in lowercase, with the dot.',
        },
        {
          q: 'How much time does kreators.app take each day?',
          a: 'A few minutes. The daily ask in kreators.app is three moves: check in, do one small act and tick one task. It counts reps, not hours. On Sunday there is a short week review, and each month a look back with the numbers next to the month before. Everything else is there when you want it.',
        },
      ],
    },
    {
      title: 'The seven relationships and pillars',
      questions: [
        {
          q: 'What are the seven relationships in kreators.app?',
          a: `They are ${list(names)}. kreators.app treats your work as one of these seven, not the whole of your life. Each relationship is a pillar with its own guide and its own question for the day, such as "${RELATIONSHIP_BY_KEY.servant_leader.question}" for servitude.`,
        },
        {
          // The name the site's menu and footer use (the founder, 2026-11-29: "7 rp is 7 relationships pyramid").
          q: 'What does 7RP mean in kreators.app?',
          a: `7RP is short for the 7 Relationships Pyramid, the idea kreators.app is built on. It names seven relationships: ${list(names)}. Each one is a pillar with its own guide, and each pillar is a pyramid from a foundation down to today’s task. The 7RP page at ${origin}/7rp shows the apps that serve each one.`,
        },
        {
          q: 'What is a pillar in kreators.app?',
          a: 'A pillar in kreators.app is one of the seven relationships, shown as a pyramid you build. Its layers run from a foundation you will not let break, through a guiding principle, a value goal, a goal outcome and a project, down to tasks at the tip. Tick a task and the whole pyramid grows.',
        },
        {
          q: 'How do I set up my pillars in kreators.app?',
          a: 'A short strategy session in kreators.app maps where you stand in all seven relationships. Then it builds a pyramid for the ones that need you most, from a short vibe check, so you never fill in a form. Your tasks then show up on Daily, and each tick climbs the pyramid to the reason you started.',
        },
        {
          q: 'Who are the guides in kreators.app?',
          a: `Each relationship in kreators.app has a guide: ${guides}. ${BUMLING.character} is the app’s own guide. It shows you around, shows the apps that fit you and sits in the corner of every screen as the assistant.`,
        },
        {
          q: 'What are the five areas of life in kreators.app?',
          a: 'They are physical, financial, mental, emotional and spiritual, always in that order, since each one holds up the next. The Life app in kreators.app scores each area from what you already log, such as sleep, money, focus, mood and stillness. Only you see the scores, and each part opens the screen where you act on it.',
        },
        {
          q: 'Where do the seven relationships in kreators.app come from?',
          a: `They come from ${BOOKS[0]?.title ?? 'The Relationship Method'}, a book by ${BOOK_AUTHOR}, the founder of kreators.app. He left college to live as a monk and came back with one idea: seven relationships make a life. The book’s course is in School, and each lesson marks what comes from the book.`,
        },
      ],
    },
    {
      title: 'The apps',
      questions: [
        {
          q: 'How many apps does kreators.app have?',
          a: `kreators.app has ${apps} apps in five groups: Contribution, Reflection, Connection, Creation and Essentials. Each one is a switch. Only a few are on to start, and the setup chat shows up to ${inWords(SETUP_APPS_MAX)} that fit what you told it and hides the rest. Hiding an app is one tap, and nothing is deleted.`,
        },
        {
          q: 'What is Agency in kreators.app?',
          a: 'Agency in kreators.app is for a content agency or a freelance creator. Each client gets a dashboard of deliverables moving from idea to published, your logged time, invoices with GST and TDS worked out, and agreements from templates. A client’s page never shows your fee for each piece or your private notes, and kreators.app takes nothing from what you invoice.',
        },
        {
          q: 'What is Win in kreators.app, and how does it pay?',
          a: 'Win in kreators.app is for content rewards. A brand funds a pool and sets a rate per thousand verified views, so no follower count is needed. You post your video and submit the public link. Once the views are checked and a reviewer confirms, points land in your balance. Everything that pays out has a check.',
        },
        {
          q: 'Is the kreators.app Discover quiz an IQ test or the MBTI?',
          a: 'No. Discover in kreators.app is a self-check that finds your top three strengths across the seven relationships and reads five personality traits and your reasoning. It is not an IQ test or a diagnosis. Its 16 personality types add-on is a free check in the MBTI style, not the official MBTI test. Only you see it.',
        },
        {
          q: 'Is the kreators.app Companion a therapist?',
          a: 'No. The Companion in kreators.app is a chat that knows how your week is going. It reflects and asks questions back, and it is not a therapist and never pretends to be one. In an emergency, call your local emergency number or go to the nearest hospital. In India, call Tele-MANAS on 14416.',
        },
        {
          q: 'What does the kreators.app assistant do?',
          a: `${BUMLING.character}, the kreators.app assistant, sits in the corner of every screen. Tapping its ready-made choices is free: log a mood, add a task, tick a box. Typing to it needs a plan, because the model costs money. It does the job in the app, lists what changed, asks before removing anything and lets you undo with one tap.`,
        },
        // How people search for what the apps do (2026-11-29): each answer is what the app does today, in its own words.
        {
          q: 'Can I use kreators.app as a habit tracker?',
          a: 'Yes. On Daily in kreators.app, a task can repeat every day, on weekdays, or every week, month or year, which makes it a habit. The not to do list keeps a streak for each thing you stay away from. Emerging marks a good or a bad habit from your own days, and never says one thing caused another.',
        },
        {
          q: 'Does kreators.app have a link-in-bio page?',
          a: `Yes. Public page in kreators.app is a free link-in-bio page at your own address, ${origin}/u/ and your username. Stack links, headers, text, pictures, YouTube videos and carousels, and add your bio, skills, portfolio and what you sell. Your links, portfolio and what you sell each have their own switch, and taps on your links are counted for you alone.`,
        },
        {
          q: 'Can I make GST invoices on kreators.app?',
          a: 'Yes, in Agency, the kreators.app app for a content agency or a freelance creator. Each invoice works out GST and TDS for you, with GST split into CGST and SGST or shown as IGST. It writes the total in words, in lakh and crore, and saves as a PDF from your browser. kreators.app takes nothing from what you invoice.',
        },
        {
          q: 'Does kreators.app have a Pomodoro timer?',
          a: `Yes. Mindfulness in kreators.app has a Pomodoro timer. ${presets} It also has a plain timer, a stopwatch, a breathing timer and sounds made in your browser. It is free.`,
        },
        {
          q: 'Can I find people and events on kreators.app?',
          a: 'Yes, when you are ready. In kreators.app, Party has meetups and workshops, Circles seats you at a weekly table of people nearby, Kreators Run has run clubs, and Community has a room for each topic. Bond makes introductions only after the other person says yes. These apps stay hidden until you bring them in.',
        },
      ],
    },
    {
      title: 'Joining',
      questions: [
        {
          q: 'Do I need an invite to join kreators.app?',
          a: 'Joining kreators.app may be by invite. While the team keeps Invite only on, a new account needs an invite code or a link from someone. Each code works once, for one account. With no code, you can join the waitlist on the Start free page, and you get an email when there is a place.',
        },
        {
          q: 'How old do I have to be to use kreators.app?',
          a: `You need to be ${MIN_AGE} or older to use kreators.app. Sign-up asks for your date of birth and a phone number, and an account for anyone younger is refused. If the team learns an account belongs to someone under ${MIN_AGE}, they close it. Neither your birthday nor your phone number is ever shown to anyone else.`,
        },
        {
          q: 'Can I export or delete my data from kreators.app?',
          a: 'Yes, any time. All tables in kreators.app downloads your tasks, trackers, money and more as CSV files, and from the Profile tab you can export everything, erase your progress, or delete your account. In India, the Digital Personal Data Protection Act 2023 also lets you ask for a summary of your data, fix it, or erase it.',
        },
      ],
    },
    {
      title: 'Money, India and payments',
      questions: [
        {
          q: 'Is kreators.app an Indian app?',
          a: 'kreators.app is built in India by BrandingBum and works India first. Prices are in Indian rupees with GST shown before you pay, a phone number is taken as Indian unless you pick another country, and privacy follows India’s DPDP Act 2023. Refunds run through Razorpay by UPI, card or bank, and a Grievance Officer for India answers complaints.',
        },
        {
          q: 'How much does kreators.app take when I sell?',
          a: `The kreators.app Shop takes 5% of each sale, with nothing up front. Refer a creator and you earn ${share} of their referred sales. kreators.app takes nothing from the invoices you make in Agency. Partner links in the Store may earn kreators.app a share, and every card says so.`,
        },
        {
          q: 'How much does the kreators.app assistant plan cost?',
          a: `Typing to the kreators.app assistant needs a plan: ${planLine}, each for ${PLAN_DAYS} days. Plans do not renew by themselves. Tapping the assistant’s ready-made choices stays free.${PAYMENTS_LIVE ? '' : ' Plans are not on sale yet, so nothing is charged today.'}`,
        },
        ...(PAYMENTS_LIVE
          ? []
          : [
              {
                q: 'Are payments live on kreators.app?',
                a: 'Not yet. Points work today in kreators.app: you earn them by showing up and spend them inside the app. Money checkout runs in test mode until payments are switched on, so plans and the live call are not on sale yet. Points are not money and cannot be cashed out.',
              },
            ]),
        {
          q: 'What is the kreators.app live call with a coach?',
          a: `It is an optional live call with a coach, priced at ${liveCall} in Indian rupees.${PAYMENTS_LIVE ? '' : ' It is not on sale yet, so nothing is charged today.'} It is one of only three things in kreators.app that cost money. The daily game, your seven pillars and every app you switch on stay free.`,
        },
        {
          q: 'How do refunds work on kreators.app?',
          a: `Money refunds on kreators.app go back the way you paid, by UPI, card or bank, through Razorpay, the payment provider. That usually takes five to seven working days from when the creator or the team issues the refund.${PAYMENTS_LIVE ? '' : ' Money checkout runs in test mode until payments go live.'} The full rules are on the refunds page.`,
        },
      ],
    },
    {
      title: 'Privacy and safety',
      questions: [
        {
          q: 'Who can see my journal on kreators.app?',
          a: 'Only you, unless you share. Your journal, wellbeing numbers and Discover results never reach brands, staff, the leaderboard or Club. A life coach sees your journal only if you switch its table on for them. The kreators.app assistant reads it only when you ask, only while its table is on for AI chat, and only on models that keep nothing.',
        },
        {
          q: 'Does kreators.app use my data to train AI?',
          a: `No. kreators.app never uses what you write to train AI models. It does not sell your personal information or share it for advertising on other sites, and it has no third-party advertising trackers. ${choices.charAt(0).toUpperCase()}${choices.slice(1)} privacy choices, about tracked links, videos and marketing email, all start as no until you say yes.`,
        },
        {
          q: 'Is kreators.app medical or financial advice?',
          a: 'No. In kreators.app, wellbeing tools are not medical care, a diagnosis or a treatment, and money tools are not financial, tax or investment advice. Agreement templates are a starting point, not legal advice. kreators.app cannot help in an emergency; in India, call Tele-MANAS on 14416, day or night.',
        },
      ],
    },
    {
      title: 'Books and brands',
      questions: [
        {
          q: 'What books did the founder of kreators.app write?',
          a: `${BOOK_AUTHOR} wrote three books: ${list(BOOKS.map((b) => b.title))}. ${BOOKS[0]?.title ?? 'The first'} is where the seven relationships come from. Each book has a course in School. The books are not sold for money on kreators.app yet${bookPoints ? `; each can be reserved for ${formatCount(bookPoints)} points in Rewards` : ''}.`,
        },
        {
          q: 'How can a brand work with kreators.app?',
          a: `A brand writes a brief, approves a shortlist of creators and reviews every version in one thread, with usage rights written down first. Or it funds a content reward in Win that pays creators per verified view. Campaigns and reward pools are priced per brief. To start, write to the kreators.app team from the contact page at ${origin}/contact.`,
        },
      ],
    },
  ];
  return groups;
}
