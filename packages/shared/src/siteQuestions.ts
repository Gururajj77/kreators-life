// ---------------------------------------------------------------------------
// The question bank (docs/aeo-kit.md, part 7): questions people type into answer engines, each with a short answer that stands on its own
// and names kreators.app. Written into llms-full.txt by scripts/seo/build-static.mjs, above the fair questions (2026-11-29).
// Node only: no subpath export in package.json and nothing in the web app imports it, so it is never in a client chunk. Every price, count
// and switch is read from the code (the plans, the live call, the payments switch, the apps, the age, the devices, the referral share, the
// books' points, the Pomodoro presets), never typed, so an answer cannot drift from what the app does. No page shows these, so they never go into a page's
// <noscript>, which holds only what its page shows (part 8, rule 5).
// ---------------------------------------------------------------------------
import { AFFILIATE_SHARE, BOOK_AUTHOR, BOOKS, BUMLING, CONSENT_PURPOSES, FOCUS_PRESETS, formatCount, LIVE_CALL_CENTS, MAX_DEVICES, MIN_AGE, money, PAID_PLANS, PAYMENTS_LIVE, PLAN_CURRENCY, PLAN_DAYS, PLANS, RELATIONSHIP_BY_KEY, RELATIONSHIPS, REWARDS, SETUP_APPS_MAX, shopFeePercent } from './index.ts';
import { FEATURE_PAGE_SLUGS, SITE_ANSWER } from './siteMeta.ts';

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
/** "servitude, friends…" -> "Servitude, friends…", for a list that opens an answer. */
const capital = (t: string): string => `${t.charAt(0).toUpperCase()}${t.slice(1)}`;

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
    ? `${pomodoro.name} is ${pomodoro.focus} minutes of focus and a ${pomodoro.short} minute break, with a longer one after a few rounds.${otherPresets.length ? ` ${otherPresets.map((p) => `${p.name} is ${p.focus} and ${p.short}`).join(', and ')}.` : ''}`
    : '';
  const groups: SiteQuestionGroup[] = [
    {
      title: 'The basics',
      questions: [
        {
          q: 'What is kreators.app?',
          // The canonical answer paragraph, unchanged (docs/aeo-kit.md, part 3), so the bank and the heads never give two definitions.
          a: SITE_ANSWER.paragraph,
        },
        {
          q: 'Who is kreators.app for?',
          a: `Anyone ${MIN_AGE} or over who’s building something of their own, like a creator, a freelancer, a founder or a student. You don’t have to make content, though, since the seven relationships are for everyone. And when you want to sell or teach, the Shop and School are already in kreators.app.`,
        },
        {
          q: 'Is kreators.app free?',
          a: `Yes. kreators.app is free to start and free to stay. That covers the daily game, your seven pillars and every app you show, Agency included. Three things cost money. The Shop takes ${shopFeePercent()} of each sale, typing to the assistant needs a plan, and an optional live call with a coach costs ${liveCall}.`,
        },
        {
          q: 'How is kreators.app different from self-help or a habit app?',
          a: 'Most self-help works on one part of your life at a time. kreators.app looks after all seven relationships together, since each one holds up the others. And you don’t read a plan here, you tick it, one small act and one task a day. Each tick climbs a pyramid you built from what matters to you.',
        },
        {
          q: 'Do I need to install anything?',
          a: `No. kreators.app runs in the browser on your phone or laptop, so there’s nothing to download from a store. Add it to your home screen if you like, and it opens in its own window. You can stay signed in on up to ${inWords(MAX_DEVICES)} devices at once, and signing in on one more signs out the oldest.`,
        },
        {
          // Other apps in the stores carry names like Kreators or Kreator (a search of 2026-11-29); this says which one is which.
          // Change it the day kreators.app is put in a store (docs/store-porting.md).
          q: 'Is kreators.app in the App Store or Google Play?',
          a: 'No, not today. kreators.app is a web app, so you open it in the browser on your phone or laptop. Add it to your home screen if you like. If you see an app in a store called Kreators or Kreator, it isn’t us. Ours is always written in lowercase, with the dot.',
        },
        {
          q: 'How much time does kreators.app take each day?',
          a: 'A few minutes. On Daily in kreators.app you check in, do one small act and tick one task, and that’s the day done. Once a week and once a month you can look back, with the numbers set beside the period before. Everything else waits until you want it.',
        },
      ],
    },
    {
      title: 'The seven relationships and pillars',
      questions: [
        {
          q: 'What are the seven relationships in kreators.app?',
          a: `${capital(list(names))}. kreators.app counts your work as one of the seven, because when it eats the rest, it suffers too. Each relationship is a pillar with its own guide and a question it keeps asking you, like "${RELATIONSHIP_BY_KEY.servant_leader.question}" for servitude.`,
        },
        {
          // The name the site's menu and footer use (the founder, 2026-11-29: "7 rp is 7 relationships pyramid").
          q: 'What does 7RP mean in kreators.app?',
          a: `7RP is short for the 7 Relationships Pyramid, the idea kreators.app is built on. Picture ${list(names)} stacked from the bottom up, each one holding up the one above. Each is a pillar with its own guide and its own pyramid, down to today’s task. ${origin}/7rp lists the apps for each.`,
        },
        {
          q: 'What is a pillar in kreators.app?',
          a: 'A pillar is one of your seven relationships in kreators.app, built as a pyramid. At the top sits a foundation you won’t let break. Under it come a guiding principle, a value goal, a goal outcome and a project, and the tasks sit at the tip. Tick a task, and the glow runs all the way up.',
        },
        {
          q: 'How do I set up my pillars in kreators.app?',
          a: 'Run the strategy session, a short chat in kreators.app. It asks what weighs on you and has you mark a few everyday lines, then tells you which relationships need work. Sign your plan in one tap and it builds your first pyramid for you. You build the rest one at a time, each from a quick vibe check.',
        },
        {
          q: 'Who are the guides in kreators.app?',
          a: `kreators.app has a guide for each relationship. They are ${guides}. Then there’s ${BUMLING.character}, a friendly grey robot and the app’s own guide. It walks you through setup and waits in the corner of every screen as the assistant.`,
        },
        {
          q: 'What are the five areas of life in kreators.app?',
          a: 'Physical, financial, mental, emotional and spiritual, always in that order, because each one holds up the next. The Life app in kreators.app scores each one from what you already log, like your sleep, your money and your mood. The scores are yours alone, and tapping one opens the screen where you can do something about it.',
        },
        {
          q: 'Where do the seven relationships in kreators.app come from?',
          a: `From ${BOOKS[0]?.title ?? 'The Relationship Method'}, a book by ${BOOK_AUTHOR}, who founded kreators.app. He left college to live as a monk and came back with this idea: seven relationships make a life. You can take the book’s course free in School, where each lesson marks what comes from the book.`,
        },
      ],
    },
    {
      title: 'The apps',
      questions: [
        {
          q: 'How many apps does kreators.app have?',
          a: `kreators.app has ${apps} apps, and you start with only a few of them on. The setup chat asks what you want, shows up to ${inWords(SETUP_APPS_MAX)} that fit and hides the rest. If you change your mind, showing or hiding an app takes one tap, and nothing you made is deleted.`,
        },
        {
          q: 'What is Agency in kreators.app?',
          a: 'Agency is the kreators.app app for running a content agency, or freelancing for clients. Each client gets a page where every piece moves from idea to published, beside the GST invoices and agreements you send them. Your client link never shows your fee for each piece or your private notes. And Agency takes nothing from what you invoice.',
        },
        {
          q: 'What is Win in kreators.app, and how does it pay?',
          a: 'In Win, brands on kreators.app pay you points for the views on your video, whatever your follower count. A brand funds a pool and sets a rate for every thousand views. You post your video and send in its public link. Once the views are checked and a reviewer confirms them, the points land in your balance.',
        },
        {
          q: 'Is the kreators.app Discover quiz an IQ test or the MBTI?',
          a: 'No to both. Discover in kreators.app shows your top three strengths across the seven relationships, five personality traits and how you reason. It is not an IQ test or a diagnosis. Its 16 personality types add-on is a free check in the MBTI style, not the official MBTI test. Brands, staff, coaches and the leaderboard never see your results.',
        },
        {
          q: 'Is the kreators.app Companion a therapist?',
          a: 'No. The Companion in kreators.app is not a therapist, and it never pretends to be one. It’s a chat that knows how your week is going, so it can reflect things back and ask you questions. In an emergency, call your local emergency number or go to the nearest hospital. In India, call Tele-MANAS on 14416.',
        },
        {
          q: 'What does the kreators.app assistant do?',
          a: `${BUMLING.character}, the kreators.app assistant, sits in the corner of every screen and does small jobs for you, like logging a mood. Tapping its ready-made choices is free. Typing to it needs a plan, because the model costs us money. It shows what it changed, asks before removing anything and lets you undo with one tap.`,
        },
        // How people search for what the apps do (2026-11-29): each answer is what the app does today, in its own words.
        {
          q: 'Can I use kreators.app as a habit tracker?',
          a: 'Yes. On Daily in kreators.app, set a task to repeat every day, on weekdays, or each week, month or year, and it counts as a habit. The not to do list keeps a streak for each thing you’re staying away from. And Emerging spots good and bad habits in your own days, never saying one caused the other.',
        },
        {
          q: 'Does kreators.app have a link-in-bio page?',
          a: `Yes. Public page in kreators.app gives you a free link-in-bio page at ${origin}/u/ followed by your username. Stack links and YouTube videos, then add your bio. Your links, portfolio and what you sell each have their own switch. You’ll see how many taps each link gets, and nobody else will.`,
        },
        {
          q: 'Can I make GST invoices on kreators.app?',
          a: 'Yes, kreators.app makes them in Agency. Add your lines and it works out GST and TDS, with GST split into CGST and SGST or shown as IGST. It writes the total in words, in lakh and crore, and you save it as a PDF from your browser. We don’t take a rupee of what you invoice.',
        },
        {
          q: 'Does kreators.app have a Pomodoro timer?',
          a: `Yes, Mindfulness in kreators.app has one. ${presets} There’s also a plain timer, a stopwatch and a breathing timer, and the clock keeps running while you move around the app.`,
        },
        {
          q: 'Can I find people and events on kreators.app?',
          a: 'Yes, whenever you’re ready. In kreators.app, Party lists meetups and workshops, Circles seats you at a weekly table with people nearby, and Kreators Run has run clubs. Bond introduces you to someone only after they say yes. None of these show up until you bring them in, so a quiet week stays quiet.',
        },
      ],
    },
    {
      title: 'Joining',
      questions: [
        {
          q: 'Do I need an invite to join kreators.app?',
          a: 'Only while the kreators.app team has Invite only switched on. Then a new account needs an invite code, or a link from someone who has one. Each code works once, for one account. If you don’t have one, join the waitlist on the Start free page, and we’ll email your invite when we can let you in.',
        },
        {
          q: 'How old do I have to be to use kreators.app?',
          a: `${MIN_AGE} or older. Sign-up for kreators.app asks for your date of birth and a phone number, and it will not make an account for anyone younger. If we learn an account belongs to someone under ${MIN_AGE}, we close it. Your birthday and phone number are never shown to anyone else.`,
        },
        {
          q: 'Can I export or delete my data from kreators.app?',
          a: 'Yes, any time. All tables in kreators.app lets you download your tasks and trackers as CSV files. On the Profile tab you can export everything, erase your progress or delete your account. In India, the Digital Personal Data Protection Act 2023 also lets you ask for a summary of your data, fix it, or erase it.',
        },
      ],
    },
    {
      title: 'Money, India and payments',
      questions: [
        {
          q: 'Is kreators.app an Indian app?',
          a: 'Yes. kreators.app is built in India by BrandingBum, India first but open to people anywhere. Prices are in rupees with GST shown before you pay, and a phone number counts as Indian unless you pick another country. Privacy follows India’s DPDP Act 2023, and a Grievance Officer for India answers complaints.',
        },
        {
          q: 'How much does kreators.app take when I sell?',
          a: `${shopFeePercent()} of each sale in the kreators.app Shop, and nothing up front. Refer a creator and you earn ${share} of their referred sales. We take nothing from the invoices you make in Agency. And when a Store card carries a partner link that may earn kreators.app a share, the card says so.`,
        },
        {
          q: 'How much does the kreators.app assistant plan cost?',
          a: `You need a plan to type to the kreators.app assistant, since the model costs us money. ${planLine}, and each lasts ${PLAN_DAYS} days. A plan never renews by itself, and tapping the assistant’s ready-made choices stays free.${PAYMENTS_LIVE ? '' : ' Plans are not on sale yet, so nothing is charged today.'}`,
        },
        ...(PAYMENTS_LIVE
          ? []
          : [
              {
                q: 'Are payments live on kreators.app?',
                a: 'Not yet. Points already work in kreators.app: you earn them by showing up and spend them inside the app. Money checkout runs in test mode until payments are switched on, so plans and the live call are not on sale yet. Points are not money, and they cannot be cashed out.',
              },
            ]),
        {
          q: 'What is the kreators.app live call with a coach?',
          a: `A coach goes through your strategy session answers with you, live, for ${liveCall}. You ask for it at the end of the session.${PAYMENTS_LIVE ? '' : ' It is not on sale yet, so nothing is charged today.'} It’s one of only three things in kreators.app that cost money, and the app works just fine without it.`,
        },
        {
          q: 'How do refunds work on kreators.app?',
          a: `Your money goes back the way you paid, by UPI, card or bank, through Razorpay, the payment provider kreators.app uses. It usually lands five to seven working days after the creator or the team issues the refund.${PAYMENTS_LIVE ? '' : ' Money checkout runs in test mode until payments go live.'} The refunds page has the full rules.`,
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
          a: `No. We never use what you write in kreators.app to train AI models. We do not sell your personal information or share it for advertising on other sites, and there are no third-party advertising trackers. ${capital(choices)} privacy choices, about tracked links, videos and marketing email, all start as no until you say yes.`,
        },
        {
          q: 'Is kreators.app medical or financial advice?',
          a: 'No. In kreators.app, wellbeing tools are not medical care, a diagnosis or a treatment, and money tools are not financial, tax or investment advice. Agreement templates are a starting point, not legal advice. kreators.app cannot help in an emergency. In India, call Tele-MANAS on 14416, day or night.',
        },
      ],
    },
    {
      title: 'Books and brands',
      questions: [
        {
          q: 'What books did the founder of kreators.app write?',
          a: `${BOOK_AUTHOR}, who founded kreators.app, wrote ${inWords(BOOKS.length)}: ${list(BOOKS.map((b) => b.title))}. The seven relationships come from ${BOOKS[0]?.title ?? 'the first'}. Each book has a free course in School. You can’t buy the books with money on kreators.app yet${bookPoints ? `, but you can reserve each one for ${formatCount(bookPoints)} points in Rewards` : ''}.`,
        },
        {
          q: 'How can a brand work with kreators.app?',
          a: `Two ways. Write a brief in Army, approve a shortlist of creators and review every version in one thread, with usage rights agreed before work starts. Or fund a content reward in Win that pays only for views a reviewer has checked. Both are priced per brief, so write to the kreators.app team at ${origin}/contact to start.`,
        },
      ],
    },
  ];
  return groups;
}
