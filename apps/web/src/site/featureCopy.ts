import { byKey, MODULE_BY_KEY, type AppModule, type LifeAreaKey, type ListingType, type RelationshipKey } from '@kreators/shared';
import { FEATURE_TAGLINES, SITE_FEATURES } from './content.ts';

// The rest of each app's public story, split from content.ts (2026-11-29) so the landing page in the entry carries only the taglines.
// Read by the lazy /features/<app> page and /7rp (Rollup makes one small chunk for the two) and by scripts/seo/build-static.mjs, which
// loads this file with Node's strip-types (hence the .ts in the import above). Nothing in the first download imports it.

/** The public story for each part of the app: what it is, how it goes, which relationships it serves. */
export interface FeatureCopy {
  tagline: string;
  /** At most two short sentences: what you get, then how. A phone shows only this above the fold. */
  pitch: string;
  /** The rest of the story, a sentence or two a line, shown as a short list: under a "More" fold on a phone, open from md up. */
  more?: string[];
  steps: [string, string, string];
  relationships: RelationshipKey[];
  /** What the public site can list for it. */
  listing?: ListingType;
}

/** Everything but the tagline, by the same keys as FEATURE_TAGLINES (the build and a shared test hold the two key lists equal). */
export const FEATURE_BODY: Record<string, Omit<FeatureCopy, 'tagline'>> = {
  home: {
    pitch: 'Open Home and you’ll see what’s changed, then three next steps worth taking. Plain rules work them out from your own numbers, so it costs you nothing.',
    more: ['Your numbers, your water and your reminders sit right under the brief.', 'At the top there’s a line for the day, from a philosopher one day and from us the next. You won’t see the same one twice in about a year.', 'The Books section opens the founder’s books and the courses made from them.'],
    steps: ['Open Home first thing and read the brief.', 'Take the next step it suggests, or open any number to dig in.', 'Come back tomorrow for a new line at the top.'],
    relationships: ['servant_leader', 'friendship', 'parent_child', 'lover_partner', 'self', 'guru', 'divine'],
  },
  assistant: {
    pitch: 'Bumling, our own guide, waits in the corner of every screen. Tapping through its shortcuts is free, and a plan lets you type instead.',
    more: ['It asks you before it removes anything.', 'Typing to it needs a plan. Tapping never does.'],
    steps: ['Tap the round button, or type a line like “I edited the vlog and slept six hours” if you have a plan.', 'Let it make each change in the app as you, and list what it did.', 'Change your mind, and most changes undo in one tap.'],
    relationships: ['self', 'servant_leader'],
  },
  today: {
    pitch: 'On a busy day, all Daily asks is a check-in, one small act and one task. Every tick pays xp, and checking in pays points you can spend.',
    more: ['Give a task the day you’ll do it, a deadline if it has one, and a priority from P0 (do now) to P3 (whenever).', 'A task can repeat as a habit, hold a checklist of subtasks and start a focus timer.', 'Time blocks give your day a shape. Pick a day template, like Deep work day or Family day, and that pillar’s tasks move up the list.', 'Most starting templates come from Shubham Aggarwal’s books. Change any of them, or make your own.', 'Plan my week suggests a day for each task that hasn’t got one, without piling up any single day. Nothing moves until you tap Keep what fits.', 'Your not to do list keeps a streak for each thing you’re staying away from.'],
    steps: ['Open the app and check in, even if you’re still in bed.', 'Do the small act for whichever pillar is weakest right now.', 'Each task you tick on its day lights up its pyramid.'],
    relationships: ['servant_leader', 'friendship', 'parent_child', 'lover_partner', 'self', 'guru', 'divine'],
  },
  tower: {
    pitch: 'Your seven relationships, from your work to your faith, are your pillars, and each one is a pyramid. Tick a task and the whole pyramid grows.',
    more: ['The foundation is the one thing you won’t let break, and the guiding principle is a line you live by.', 'Below them sit a value goal, a goal outcome and a project, with your tasks at the tip.', 'Give a project a due day and you’ll see its pace: on track, slipping or behind.'],
    steps: ['Mark a few everyday lines Often, Sometimes or Not really, and skip any you like.', 'We build your pyramids. You never fill in a form.', 'Tick a little each day, and watch your characters grow.'],
    relationships: ['servant_leader', 'friendship', 'parent_child', 'lover_partner', 'self', 'guru', 'divine'],
  },
  school: {
    pitch: 'Tutorials only get you so far. In School, a mentor reads the work you hand in, and you finish once they’ve approved it.',
    more: ['Your first course, Onboarding into kreators.app, is free and always open.', 'Three more come from Shubham Aggarwal’s books, The Relationship Method and the two Dictionaries of Mistakes.', 'Each lesson marks what comes from the book and gives you one thing to try.', 'Every cohort has its own discussion, just for the people in it. You stay private there unless you choose to show your @username.'],
    steps: ['Pick a program and the cohort that fits your dates.', 'Do the lessons and hand in your work for a mentor to read.', 'Once it’s approved you’ve finished, and you can head straight into Work.'],
    relationships: ['guru', 'servant_leader', 'self'],
    listing: 'program',
  },
  work: {
    pitch: 'Apply for gigs, roles and collabs from brands and the team, with your portfolio already attached.',
    steps: ['Browse what’s open and who each one is for.', 'Add a short note to say why you fit.', 'Your application shows each step, from shortlisted to done.'],
    relationships: ['servant_leader'],
    listing: 'opportunity',
  },
  army: {
    pitch: 'Brand feedback gets lost in DMs. Army keeps every version and every note on a campaign in one thread, from brief to approved work.',
    more: ['Usage rights and exclusivity are written down before anyone shoots.', 'On a campaign, you can bring its deliverables into Agency, send the brand a version from there and see their answer come back.'],
    steps: ['Accept a campaign you’re offered, once you’ve read its brief and terms.', 'Send each version to the brand on the campaign.', 'Their notes and the approval come back to the same place.'],
    relationships: ['servant_leader'],
    listing: 'campaign',
  },
  agency: {
    pitch: 'Each client gets a page showing what’s waiting on them and what went live. Use it on your own, or with your content agency’s team.',
    more: ['Move every deliverable from idea to published, on a list or on a board, and log your time.', 'Make GST invoices with the TDS worked out for you, and write agreements from templates or from your own.', 'Your client’s page never shows what you charge per piece, or your private notes.', 'Invoices and agreements save as a PDF, and a client can leave a comment to ask for a change.'],
    steps: ['Add a client, then the deliverables you owe them.', 'Share their page with only the parts you pick, so they can approve a piece or send it back.', 'Invoice the month, then check how it went in Reviews.'],
    relationships: ['servant_leader'],
  },
  win: {
    pitch: 'Your follower count doesn’t matter here. A brand funds a pool and sets a rate for every thousand views we check.',
    steps: ['Pick a reward and read the brand’s brief first.', 'Post your video, then paste its public link here.', 'Once the views are checked and a reviewer confirms, points land in your balance.'],
    relationships: ['servant_leader'],
    listing: 'reward',
  },
  party: {
    pitch: 'Find a meetup near you or host your own, and RSVP to save a seat. The team runs workshops and parties too.',
    steps: ['Find something near you, or one you can join online.', 'RSVP, and if it’s full you’ll go on the waitlist for the next open seat.', 'Check in at the door, meet people, and say yes to introductions if you’d like.'],
    relationships: ['friendship', 'parent_child', 'lover_partner', 'guru', 'divine'],
    listing: 'event',
  },
  run: {
    pitch: 'Running’s easier with people waiting at the start. Each club run pays xp and points, but only once you enter the host’s code.',
    more: ['Your minutes count toward your physical score.', 'There are badges for your first run, your tenth and your hundredth kilometre.', 'You can log a solo run or walk too. It counts as movement, but pays nothing.', 'A club’s host can take on brand collabs with giveaways.'],
    steps: ['Join a club near you, or start your own.', 'Turn up, and enter the host’s code at the start line.', 'Your kilometres add up, run by run.'],
    relationships: ['friendship', 'lover_partner', 'self'],
  },
  community: {
    pitch: 'Post under your own name or a made-up one, so the awkward questions get asked too. Each topic has its own room, and guides look after it.',
    more: ['Share real days, not highlight reels.'],
    steps: ['Pick the topic your question belongs to.', 'Post your question, or reply to someone who’s asked one.', 'React to what helps. When someone answers a thread you follow, it’s in your inbox.'],
    relationships: ['friendship', 'parent_child', 'guru', 'divine'],
  },
  club: {
    pitch: 'Apply once, and a reviewer on the team reads it. If you’re in, you get Club events and the Work openings kept for members.',
    more: ['A reviewer can also name someone on the team as your manager.'],
    steps: ['Tell us about your work in a short note.', 'Hear back in your inbox once a reviewer has read it.', 'Once they say yes, you’re in for a year, unless the reviewer sets another length.'],
    relationships: ['friendship', 'servant_leader', 'guru'],
  },
  bond: {
    pitch: 'Met someone at an event? Ask for an introduction, and contact details move only after the other person says yes.',
    more: ['Block anyone, any time.'],
    steps: ['Switch introductions on in Bond.', 'Ask to meet someone you crossed paths with at an event.', 'You’re introduced the moment they agree, and can reach each other.'],
    relationships: ['friendship', 'lover_partner'],
  },
  circles: {
    pitch: 'Join this week’s circle in your city. Two days before, you’re seated at a small table of people nearby whose interests fit yours.',
    more: ['A table pairs the writer with the editor, the one on camera with the one behind it.', 'Everyone has an alias, and the group chat opens a day before you meet.', 'New to the city, or quiet in a crowd? A small table is an easier start than a big room.'],
    steps: ['Pick your interests and the city you’re in.', 'Join this week’s circle, and you’ll get your table two days before.', 'Agree on a place in the chat, then meet them in red if you’re single or white if you’re committed.'],
    relationships: ['friendship', 'lover_partner', 'divine'],
    listing: 'circle',
  },
  life: {
    pitch: 'Life scores your physical, financial, mental, emotional and spiritual areas from what you already log. Each part opens the screen where you can do something about it.',
    more: ['Pick any period, from a day to a year, and see the five areas and seven pillars next to the one before.', 'Emerging points out what goes together in what you log. It never says one thing caused another.', 'Only you see the scores, and a life coach sees only the numbers you choose to share.'],
    steps: ['Keep logging your mood, sleep and money the way you already do.', 'Check your five scores and how each one moved since last week.', 'Tap the weakest one to land where you can work on it.'],
    relationships: ['self', 'servant_leader', 'parent_child', 'lover_partner', 'guru', 'divine'],
  },
  wellbeing: {
    pitch: 'Mood, sleep, stress and mindful minutes add up to one number you can watch week by week. Only you see it, unless you share it with a life coach.',
    steps: ['Log how you feel in two taps, whenever you think of it.', 'Look at your week on one chart, any time.', 'Open What makes it to see which part moved your number.'],
    relationships: ['self', 'lover_partner'],
  },
  mood: {
    pitch: 'Pick a face and see the week. That’s it.',
    steps: ['Open Mood once a day, whenever suits you.', 'Pick the face that’s closest to how you feel.', 'A few weeks in, you can read your month at a glance.'],
    relationships: ['self', 'parent_child', 'lover_partner'],
  },
  sleep: {
    pitch: 'A sleep log only works if it’s quick. Log last night in a few seconds, before your day takes over.',
    steps: ['Slide the ruler to last night’s hours.', 'Pick how it felt, from Rough to Deep.', 'Your nights line up on a chart, so the short ones stand out.'],
    relationships: ['self', 'parent_child', 'lover_partner'],
  },
  fitness: {
    pitch: 'Log a walk or a workout in a few taps, and tick your meals once a day. Only you see the charts, unless you share them with a life coach.',
    more: ['Mark each meal Good fuel, Tasty or both, and note your fruit and vegetables. Fasting? Tick that instead.', 'Add up your protein by what you ate, in katoris, eggs and scoops, against a goal you set.', 'There’s no BMI, no sizes and no calories, and your weight is never saved.', 'If you take supplements, you can keep your own list, and it stays off until you switch it on. The app never suggests one and does not check them.', 'It pays nothing, so the numbers stay honest. Club runs with a start code live in Kreators Run.'],
    steps: ['Log what you did and for how long, even a ten-minute walk.', 'Tick the meals you ate today, or Fasting if you didn’t eat.', 'Your active minutes for the month draw one line, and a quiet week shows as a dip.'],
    relationships: ['self', 'parent_child', 'lover_partner', 'friendship'],
  },
  stress: {
    pitch: 'Stress is easier to spot once it’s written down. Log it in a few taps, and the chart keeps count of what caused it.',
    steps: ['Pick today’s level, from Calm to Overwhelmed.', 'Tick the causes, like money, family or sleep.', 'The causes you tick most grow into the biggest bubbles.'],
    relationships: ['self', 'servant_leader', 'parent_child', 'lover_partner'],
  },
  mindful: {
    pitch: 'Breathe along with the circles for a minute first, then work in Pomodoro rounds with breaks in between.',
    more: ['The minutes count toward your wellbeing score.', 'Play rain, ocean or lo-fi in the background, all made right in your browser.', 'One switch turns every sound off, and your choices follow you to every device.'],
    steps: ['Pick a length to breathe, or start a focus session on a task.', 'Breathe with the circle, or work and rest in rounds with a sound on.', 'Rate how focused you felt. Your week of focus builds up on one chart.'],
    relationships: ['self', 'lover_partner', 'divine'],
  },
  journal: {
    pitch: 'Write what’s on your mind and tag how you felt. Brands, staff, the leaderboard and Club selection never see it, and a life coach only if you share it.',
    more: ['Each day there’s room for three lines of gratitude, each under its own prompt. One you’ve answered won’t come back until you’ve seen the rest.', 'Stuck for words? Tap Prompt me for a question, and it tells you why it helps.'],
    steps: ['Write a few lines, even half a thought.', 'Tag how you felt and how stressed you were.', 'A month later, tap that day on the calendar and read what it was really like.'],
    relationships: ['self', 'parent_child', 'lover_partner', 'divine'],
  },
  reviews: {
    pitch: 'See this week’s numbers from every app beside last week’s, or any period up to a year. Then answer a few questions, and save the one line worth remembering.',
    more: ['Each review walks one layer of your pyramids, pillar by pillar, from a day’s tasks up to a year’s foundations.', 'The numbers come from every app you use, from tasks and sleep to money and sales.', 'Each built-in question says the idea it comes from, such as CBT, ACT or the Gita.', 'You’ll get a reminder in your inbox when a planned review is due.', 'If you run a business, one switch adds business metrics, for your eyes only.'],
    steps: ['Pick a period, or put the next review on the calendar so it repeats.', 'Read the numbers, your layer pillar by pillar, and the tasks you brought.', 'Come back months later, and your saved review still shows the numbers as they were.'],
    relationships: ['self', 'parent_child', 'lover_partner', 'guru', 'divine'],
  },
  companion: {
    pitch: 'Talk through your week, and the Companion reflects it back and asks you a question or two. It is not a therapist and never pretends to be one.',
    steps: ['Say what’s on your mind, in your own words.', 'Read the question it asks back, and take your time.', 'You decide what to do with it, and when.'],
    relationships: ['self', 'parent_child', 'lover_partner', 'guru', 'divine'],
  },
  profile: {
    pitch: 'Send people from your bio to one page with your work, your links and everything you sell, at your own address.',
    steps: ['Pick a page name people will remember.', 'Add your skills, portfolio pieces and links in any order.', 'Each link shows its taps, so you can move the best ones up.'],
    relationships: ['servant_leader', 'friendship', 'self'],
  },
  shop: {
    pitch: 'Got a course in you, or advice worth booking? Sell it from your shop, with coupons and refunds ready when you need them.',
    more: ['Downloads, memberships and bundles sell the same way. So do event tickets, locked posts and paid questions.', 'Anyone can share your product with their own affiliate link. When a sale paid in points comes through it, they get a share of the points.'],
    steps: ['Make a product in a minute.', 'Share its link, and it sits on your public page too.', 'Points move instantly; money follows when payments are connected.'],
    relationships: ['servant_leader'],
  },
  store: {
    pitch: 'Buy new gear through the team’s partner links. Or make an offer on someone’s used mic, and settle it in the chat.',
    more: ['Kits tell you what to buy at your stage, within your budget.', 'A featured listing sits at the top for a week.'],
    steps: ['Pick a category, your stage and what you can spend.', 'Tap Get it on new gear, or make an offer on a pre-owned piece.', 'Agree a price in the chat, then settle the money and the handover between you.'],
    relationships: ['servant_leader'],
  },
  audience: {
    pitch: 'See who follows your page and who’s left their details on it. When you’ve got news, one broadcast reaches your followers or your buyers.',
    steps: ['Share your page, and let people follow it or leave their details.', 'Read your leads in one list, with where each one came from.', 'Write your news once, and it lands in their inboxes.'],
    relationships: ['servant_leader', 'friendship'],
  },
  content: {
    pitch: 'Save a brand’s best links in its own folder, and Content reads what’s working before it drafts your next script.',
    steps: ['Add a post and copy its tracked link.', 'Share that link wherever you’d have put the plain one.', 'Some posts bring clicks and some bring sales, and now you can tell which.'],
    relationships: ['servant_leader'],
  },
  automations: {
    pitch: 'Ask people to comment a word, like “guide”, and Auto-DM sends each of them your tracked link.',
    more: ['Funnels show where people drop off on the way from your post to a sale.'],
    steps: ['Pick a post and the word people should comment.', 'Write the message they’ll get, with your link in it.', 'Then count how many of those comments turned into sales.'],
    relationships: ['servant_leader'],
  },
  finance: {
    pitch: 'Log what comes in and what goes out, and sort it by category as you go. Brands and the leaderboard never see it.',
    more: ['What the platform pays you shows up next to everything else.', 'Client invoices live in Agency.'],
    steps: ['Log what came in and what went out, and who it was from or to.', 'Track what you owe and what you’re owed, and settle each with a tap.', 'Your budgets and goals fill in as the month goes.'],
    relationships: ['self', 'servant_leader', 'parent_child'],
  },
  library: {
    pitch: 'Everything you buy from a creator lands here, from a course to an event ticket.',
    steps: ['Buy a course, a download or a session from a creator.', 'Open Library, and you’ll find it there.', 'Pick up a course right where you left off.'],
    relationships: ['guru', 'self'],
  },
  knowledge: {
    pitch: 'Read the team’s guides on the seven relationships and on making things. Every one names where its ideas come from.',
    steps: ['Browse by tag, or search for a title.', 'Read one for ten minutes, wherever you are.', 'Then try the exercise, and see how it fits your own life.'],
    relationships: ['guru', 'divine'],
  },
  tools: {
    pitch: 'From video editors to scheduling apps, the team checks every tool before everyone sees it. If you get one through a partner link, we may earn a share.',
    steps: ['Pick a category, like editing or audio.', 'Open the tool, or get it through its partner link.', 'Suggest one we missed, and you’ll see it on your list straight away.'],
    relationships: ['self', 'servant_leader', 'guru'],
    listing: 'tool',
  },
  tv: {
    pitch: 'Tell the team about your show, with a plan and a budget, and a reviewer reads it. Then follow it stage by stage.',
    steps: ['Write the pitch, the plan and a budget.', 'Send it in, and change it any time until a reviewer starts on it.', 'Each decision lands in your inbox, with any note the reviewer leaves.'],
    relationships: ['servant_leader'],
  },
  fund: {
    pitch: 'Apply for a grant or backing for your project, then follow it through review to a decision.',
    steps: ['Describe the project and how much it needs.', 'Follow it through review and diligence.', 'Read the decision when it comes, with the reviewer’s note if they left one.'],
    relationships: ['servant_leader'],
  },
  leaderboard: {
    pitch: 'Opt in, and you’ll see where you stand on xp, streaks and badges. Your follower count never comes into it, and neither do your journal or your wellbeing.',
    steps: ['Opt in on the Profile tab.', 'Pick a board, like your city or one of your pillars.', 'Sort by xp, streak or badges, and find your name.'],
    relationships: ['friendship', 'servant_leader', 'self'],
  },
  tables: {
    pitch: 'Every table of your own data is here, from last month’s spending to your moods. Sort it, filter it and download it as a CSV.',
    more: ['Pick how many rows a page you want, and download the rows you tick or every row that matches.', 'Only you can edit or remove a row, by the same rules as its own screen. Records like xp, orders and signed paper stay as they are.', 'A life coach sees a table only if you switch it on for them, and can never change it. A table with other people’s details, such as buyers or guests, never reaches a coach.', 'An admin never sees your journal, gratitude, body and mind tables or a table with other people’s details. Every table an admin opens is logged.'],
    steps: ['Open All tables and pick the one you want.', 'Sort, filter or search it until only the rows you need are left.', 'Tick those rows, and you can copy, download or edit them.'],
    relationships: ['self', 'guru'],
  },
  help: {
    pitch: 'Most questions have an answer here already. When yours doesn’t, someone on the team writes back.',
    steps: ['Type your question in Search, or read how each app works.', 'Write to the team if you’re still stuck.', 'Look for their reply in your inbox.'],
    relationships: ['friendship', 'guru'],
  },
  discover: {
    pitch: 'Take a quiz about how you think, feel and act, and see your top three strengths across the seven relationships. Then try the one small thing it suggests.',
    more: ['You’ll pick what’s most and least like you, solve puzzles that adjust as you go and judge a few real situations.', 'You also get a read on five personality traits and on your reasoning. It is not an IQ test.', 'How your mind works shows signs, never a diagnosis.', 'Human design and numerology are there for reflection, not science.', 'Only you see it, and you choose what the assistant and your next steps may learn.'],
    steps: ['Answer in short parts, and it saves as you go.', 'Add more if you like, such as love languages or 16 personality types (MBTI-style).', 'See your strengths, and watch your next steps on Home start to fit you.'],
    relationships: ['self', 'guru', 'divine', 'lover_partner', 'servant_leader', 'friendship', 'parent_child'],
  },
  cards: {
    pitch: 'Friends over and the talk’s gone quiet? Pick a card game for a date, your family or your friends, and play it right on your phone.',
    more: ['No cards come in the post. You play them on screen.'],
    steps: ['Unlock a game in Rewards with your points.', 'Pick a deck, shuffle it and tap the pile to draw a card.', 'Pass the phone round, and turn on focus mode so the table fills your screen.'],
    relationships: ['friendship', 'lover_partner', 'parent_child', 'self', 'servant_leader'],
  },
  coaching: {
    pitch: 'Every life coach here was chosen by the team. Your coach sees only what you switch on, and you can end it any time.',
    more: ['Ask one, say yes when one asks, or open a coach’s invite link.', 'Your coach reads a report of only the parts you share, and leaves notes and tasks for you.', 'You can also share whole tables from All tables, one by one. Each stays off until you switch it on, and your coach can read it but never change it.', 'Every step they take is in a change log you both read.'],
    steps: ['Find a life coach and ask, or answer a coach who asked you.', 'Pick what they see, from your Daily ticks to your life map.', 'Read their notes, and tick the tasks they add for you.'],
    relationships: ['guru', 'lover_partner', 'self', 'divine'],
  },
};

/** The whole story of each app: its tagline from content.ts with the rest. No prototype, so a typed key (the page's address) finds nothing it should not. */
export const FEATURES: Record<string, FeatureCopy> = byKey(
  Object.keys(FEATURE_BODY)
    .filter((k) => FEATURE_TAGLINES[k] !== undefined)
    .map((k) => [k, { tagline: FEATURE_TAGLINES[k], ...FEATURE_BODY[k] }] as const),
);

export function featureFor(key: string): { module: AppModule; copy: FeatureCopy } | null {
  const module = MODULE_BY_KEY[key];
  const copy = FEATURES[key];
  return module && copy ? { module, copy } : null;
}

/** Features that serve a relationship, for the seven floors section. */
export function featuresForRelationship(key: RelationshipKey): AppModule[] {
  return SITE_FEATURES.filter((m) => FEATURES[m.key]?.relationships.includes(key) && !['home', 'today', 'tower', 'help'].includes(m.key));
}

/** The five areas of life, and which apps serve each. Another way to read the same seven relationships. */
export const LIFE_AREA_FEATURES: Record<LifeAreaKey, string[]> = {
  physical: ['fitness', 'run', 'wellbeing', 'sleep', 'mindful', 'life', 'store'],
  financial: ['finance', 'shop', 'work', 'army', 'agency', 'win', 'fund', 'store', 'audience', 'content'],
  mental: ['stress', 'school', 'knowledge', 'library', 'tools', 'reviews', 'tv'],
  emotional: ['mood', 'journal', 'companion', 'discover', 'coaching', 'bond', 'community', 'party', 'circles', 'cards', 'profile'],
  spiritual: ['today', 'tower', 'mindful', 'club', 'leaderboard'],
};
export function featuresForLifeArea(key: LifeAreaKey): AppModule[] {
  return LIFE_AREA_FEATURES[key].map((k) => MODULE_BY_KEY[k]).filter((m): m is AppModule => Boolean(m && m.key in FEATURES));
}
