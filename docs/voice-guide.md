<!-- The public site's voice guide (2026-12-01, round 12). Moved here from the lead's scratch folder; CLAUDE.md's rule "The public site's voice" points to it. The research behind it (neil-patel.md, pierre-herubel.md) stayed in that folder. -->

# kreators.app voice guide: the public site (round 12, 2026-12-01)

The founder, 2026-12-01: "make the language on the entire site in the style of neil patel and pierre herubel as they sound very human and currently the entire site feels very ai like with a few exceptions".

This guide is for every writer and reviewer in the round-12 copy pass. The scope is the one `inventory.md` sets: its eight areas are in, and its Excluded list stays out (the legal pages, /contact, consent wording, client paper, the founder's own words, the 7RP reference card, in-app screens, workflow B's files). The research behind it is in `neil-patel.md` and `pierre-herubel.md`, next to this file.

Order of law: CLAUDE.md first, then this guide, then `docs/copy-brief.md`. This guide replaces the brief's tone rule (section 2, rule 2: "calm", "no slang"). Every other brief rule still holds, and so do its honesty gate (sections 5 and 7A) and its list of what we don't take from CopyOS (section 8). The brief's plan prices are out of date: plans are priced in rupees now, and the copy reads them from `PLANS`, never from the brief.

## 1. The voice

The people who build kreators.app, in India, are talking to one person across a table. We build every screen we write about, so we say it plainly: what the app does, what it doesn't, and what we think. We're warm and direct, and now and then a little cheeky ("Go to bed." where a slogan used to be). We never hype, never shout, and never promise what the code doesn't keep. Your real day comes first (the 3am edit, the money that comes late, the friend you keep meaning to call), and the app comes second. Most lines are short, a longer one comes when the thought needs it, and a question comes only when you'd ask it out loud. If a line could sit on any other app's homepage, it isn't ours yet.

## 2. The rules

Each rule ends with a check a reviewer can run on the changed line. Sections 5 and 6 beat any rule here: when a rule below and a guardrail or a pinned line disagree, the guardrail or the pin wins.

1. **Start with the reader's day.** The first sentence of a page, band or card names something the reader does, feels, wants or puts up with. It never opens with a definition ("X is the Y"), "Welcome to" or a mission line.
   Check: the first sentence has "you" or "your", or a scene a person could picture, and doesn't start with "kreators.app is" or "<App> is". Two exceptions. First, the answer-first heads: every siteMeta title, description and `opening`, and every question-bank answer. A page with no `opening` (20 of the 44 feature pages) puts its description first in the static HTML and the `.md` copy (`scripts/seo/build-static.mjs`), and llms.txt lists each app by it. So the first sentence there names kreators.app and what the app is, and the reader comes in by the second (docs/aeo-kit.md). Second, /7rp's lede keeps "7RP is the 7 Relationships Pyramid" (CLAUDE.md). Its sentences may be reordered so the reader comes first, but the definition stays in the lede.

2. **One reader, one team.** "You" is the reader. "We" is the team that builds kreators.app. "I" is only a named guide in his own line (Bumling, or Ember, guide to servitude), or the founder in words he wrote himself (his books). Never write "users", "one" or "creators like you" as a narrator, and never put a new first-person line in the founder's mouth without his yes.
   Both writers sound human because a real person tells a dated, specific thing they did. We can't fake that, so: (a) the lead asks the founder for five to ten true first-person lines in his own words (the monk story, why he built it, a real day of his), each used only with his yes; (b) Bumling and the named guides carry more of the "I", inside the blobs they already have (`GuideLine`); (c) a "we" story names only a real thing the team did that docs/DECISIONS.md records, with no number the code doesn't hold.
   Check: every paragraph has "you", "your", "we" or "our". Every "I" sits in a guide's line or the founder's own text, and every "we" story has its DECISIONS line.

3. **Contract the way you'd say it.** Write you'll, don't, it's, can't, we'll, that's, isn't, there's. Keep the full form only where it carries weight: a rule, a warning, a privacy line ("Nobody else ever sees them."), or a phrase a test pins ("not on sale yet"). Use the site's own apostrophe, ’.
   Check: each "do not", "does not", "is not", "it is", "you are", "you will", "we will", "cannot" or "that is" in a changed line has one of those reasons. If it doesn't, contract it.

4. **Short, then longer.** Mix a short line with a longer one, the way a person talks. A short line (seven words or fewer) is welcome, at least one a section, but not on a timer. Don't chop to a beat: long, long, then a one-word line ("Simple.") reads as generated. No sentence runs over 25 words, and the average stays at 15 or under.
   Check: count the words, and read the section aloud for a drumbeat.

5. **Show the thing, not the category.** Every block carries one picture a teenager could see: a time of day, an object, a place, a person or a real screen ("up at three, editing again", "ten logins", "a katori of dal", "the Done tasks page"). An abstract noun (experience, productivity, wellbeing, growth, success, potential, content strategy) never stands alone, and never in a pair. India first: the picture can be Indian (a katori, a rupee, a GST invoice) if anyone anywhere can read it. Every picture stays true, so never paint a result the app can't promise ("your followers will…").
   Check: underline the concrete noun in each block. If there isn't one, rewrite.

6. **Take a side.** Each section says what we think in one plain sentence, with no hedge. The view is about how the app works, or the founder's big idea from the brief (your work is one of seven relationships, and when it eats the rest it suffers too). It's never a promised result. One already on the site: "It pays nothing, so the numbers stay honest."
   Check: no "may help", "can potentially", "might", "could help you" or "designed to" inside a stance. No stance about the reader's outcome.

7. **Ask only what a person would ask.** There's no quota. Neither writer has one, and a question every third block is a tic of generated copy. A block may open on a question only where a reader would really say it out loud, at most two on a page, and never the same opener shape twice on a page ("Got…?", "Want…?", "Ready to…?", "Wondering…?"). The next sentence or two answers it ("Got a course in you, or advice worth booking? Sell it from your shop."). A tagline shows alone (a /features card note, a Home chip's tip), so it's a statement or an instruction, never a question. Mood's "How are you, really?" is the one question tagline today, and its writer decides whether it stays. Never two questions in a row, never one left hanging, and never a "right?" about someone's own mood, money or tasks.
   Check: count the "?" openers on the page (two at most, no shape twice), every "?" has its answer within two sentences, and no tagline ends in "?" unless it's Mood's.

8. **One idea a block.** Paragraphs run one to three sentences and a card one or two. A lede is one line on a phone. A laptop may say more behind `sm:` reveals, but never something different.
   A Help or FAQ answer is a reading block (`prose-long`, which the density probe skips), so it may run longer: 40 to 90 words, sentences of 25 words or fewer, and still one topic.
   Check: the density probe at 390 is clean, and each FAQ answer is inside those limits.

9. **Headings are sentences someone would say.** A heading is a claim, a question or an instruction, 12 words or fewer. It's never a lone label, a framework name (The problem, The story, The fix, The change, The offer) or three abstract nouns. Leave the page-name h1s and the section titles the tests pin alone (Pricing, Events, Explore, an app's own name, Fair questions, Words we use, Talk to the team).
   Check: read the page's headings alone, in order. They should tell its story.

10. **Say what you get, after the problem.** A benefit has "you" and a verb of something the reader does or gets ("you'll see which nights slip", "you get back what you paid"). It comes after the problem is named. Never praise the product with an adjective: powerful, intuitive, beautiful, smart, robust, seamless or effortless. "Simple" and "easy" only with the proof beside them ("in two taps").
    Check: no product adjective. Every benefit line has "you" and a verb.

11. **Write the sentence, not the list.** A list of more than three items in a sentence gets cut to the two that matter most, and the rest goes to `more`, a link or the page below. Don't use a colon list where a sentence would do. A block holds one list of three at most, and never two in a row.
    Four kinds of list stay whole, since the list is the point: a privacy or legal list whose meaning a rule keeps ("brands, staff, the leaderboard or Club selection"), the search words in a head or description (the home's "Courses, gigs, client invoices and a shop", CLAUDE.md), a sentence whose job is to name all five areas (in `LIFE_AREA_ORDER`) or all seven pillars, and a list a test pins.
    Check: count the items in each list and the lists of three in each block, leaving out those four kinds.

12. **Steps sound like someone showing you.** Each step starts with a verb and is a short, full sentence a friend would say. Step 3 is the reader's own result. Never three two-word commands ("Open Mood. Pick a face. See the pattern."). There are still exactly three steps.
    Check: at least one step runs past four words, and step 3 has "you" or "your" or names what the reader sees.

13. **Say it once a page.** A slogan, a formula or a stock phrase appears at most once on a page: "Free to start, free to stay", "Only you see it", "It is free.", "built in", "in one place", "each one a switch", "one switch at a time". The touchstone keeps the spots the brief and the tests pin (the hero first) until the lead says otherwise. Write no new "X, one Y" lines ("Five areas, one picture."), though the pinned ones stay.
    Check: count each phrase per page, in the source files and in the build's static copy (`dist/*.html`, `*.md`).

14. **Privacy is a plain fact with a who.** Say who can't see it ("Brands, staff, the leaderboard and Club selection never see it.") in words the code keeps, the whole list, never a shortened one. Vary the wording from page to page. Never write "your data is safe" or "secure" without the rule behind it.
    Check: every privacy line maps to a rule in CLAUDE.md.

15. **Own the limits.** When the app can't or doesn't, say so in one short line: "A web app can't block other apps." "Plans aren't on sale yet." Words that hang on a switch are built from the switch (`PAYMENTS_LIVE`).
    Check: no "coming soon", "soon" or date for something that isn't built.

16. **End on what happens next.** Each section ends on one concrete next step or one warm line, never a summary of itself. A button names the action ("Start free", "Open Daily", "See every feature"). Where there's room, a short caption says what the tap does, and it must match the first screen the button's route opens. Start free goes to /start, which is Welcome: while Invite only is on (on since migration 0125), Welcome shows the invite-code gate, and its own button ("Start with a short chat") opens the setup chat, whose first card makes the account. So a caption under Start free is built from `publicApi.join().inviteOnly`, as other switch words are: "You’ll need an invite code first." while it's on, and only when it's off something like "Next, make your account in a short chat." One solid button a page or band, as `site/buttons.ts` says (the home has two by design: the hero's and the last call to action's).
    Check: the last sentence of each section is a step or a warm line, and every caption is true to the first screen of its route, with the switch on and off.

17. **Join sentences the way people talk.** Start a sentence with But, So, And, Then, Still or Instead when it helps. Never write Moreover, Furthermore, Additionally, In conclusion, Overall, "It's worth noting" or "It's important to note". Leave out semicolons in marketing copy.
    Check: the banned grep in section 3, and no ";" in a changed marketing line.

18. **Warm, a little cheeky, never snide.** One light touch a section at most ("That's it.", "Go to bed."). It's never at the reader's expense, and never a dig at another app, a person or AI. No exclamation marks except in a guide's one warm moment ("Nice!"). No caps for shouting, and no slang a teenager in Pune or Leeds wouldn't get.
    Check: no "!" outside a guide's line, and no ordinary English word in all caps for emphasis. Acronyms and names stay in caps (7RP, GST, TDS, AI, IQ, DM, CSV, RSVP, the app called TV).

19. **Numbers like a person says them, and only the code's.** One real figure beats an adjective ("seven pillars" beats "comprehensive"), but every number about the app or the people in it (a count, a price, a limit, how long something takes or lasts, a result) is a constant or a live value, read from the code (`SITE_FEATURES`, `MAX_DEVICES`, `MIN_AGE`, `PLANS`). A time of day or a number inside a scene is fine ("up at three", "ten logins", "the 3am edit") as long as it can't read as a statistic. In onboarding, never a number or a length of time: say "a few".
    Check: every number about the app or its people traces to a constant or a live read, and every number in a scene couldn't be quoted as a fact.

## 3. Banned

**Words and phrases.** seamless(ly), unlock, elevate, empower, journey, holistic, leverage, robust, game-changer or game-changing, harness, ignite, skyrocket, supercharge, amplify, boost, delve, curated, synergy, ecosystem, landscape, solution(s), cutting-edge, revolutionary, ultimate, effortless, streamline, tailored, embark, next-level, all-in-one, one-stop, at your fingertips, look no further, say goodbye to, imagine a world, dive into or deep dive, "in today's world" (and "fast-paced world"), "whether you're X or Y", "not just X", "more than just", moreover, furthermore, additionally, in conclusion, "it's worth noting", powerful, intuitive, "transform your life", "Welcome to" as an opening, "Discover" as an opening verb (Discover the app keeps its name).

**Fake-casual tics.** A model told to sound like a blogger reaches for these, so they're banned too: "Here’s the thing", "Here’s the kicker", "The best part?", "The result?", "Spoiler:", "Let’s be honest", "Truth is", "Sound familiar?", "Ready to…?", "No fluff", "That’s where X comes in", "Enter X." as a hook, "It’s that simple", "We get it". And the shape "<Noun>? <Answer>." ("The catch? There isn't one.") as a hook more than once a page.

**Shapes.**
- An em dash or an en dash. Use a comma or a full stop instead.
- The PASTOR framework's names used as eyebrows (The problem, The story, The fix, The change, The offer).
- Poster pairs with no verb and no person ("One place. One login.", "A big goal. One tick today.").
- A pitch that is an inventory of five or more nouns ("Sell digital downloads, courses, memberships, sessions…").
- A colon list where a sentence would do ("The daily game: check in, a small act, a task").
- The triad as a habit: three-part lists in a row, or a three-beat step set like "Log hours. Rate the quality. Watch the week."
- New "X, one Y" lines ("Seven relationships. One you.", "One score, four signals.").
- The same scaffold five times ("How you beat {villain}", "Costs:", the "X is the Y in kreators.app. … It is free." opening template).
- "Not X but Y" more than once on a page. "Not just X" never.
- An answer that only restates its question (an answer-first head may lead with "Yes." or "No." and then name kreators.app).
- Rhetorical questions in a stack, an ellipsis that teases, caps for emphasis, "!!!".
- Hedges in a claim ("may help to potentially").

**Allowed exceptions.** These stay because they are names, not hype: the real control and state names the app shows (Rewards' and Games' "Unlock", "Locked", "Unlocks at…"), the app called Discover, the founder's chapter titles (`BOOK_CHAPTERS`, `CoverWords`, `BOOKS`, which are his words and excluded), and code comments. A pinned string (section 6) beats this list until its test and its copies change together.

**The grep for changed lines.** Run it over the diff, so only added lines are read:

```sh
RX="\b(seamless(ly)?|unlock(s|ed|ing)?|elevat(e|es|ed|ing)|empower(s|ed|ing|ment)?|journeys?|holistic(ally)?|leverag(e|es|ed|ing)|robust|game[- ]chang(er|ers|ing)|harness(es|ed|ing)?|ignite[sd]?|skyrocket(s|ed|ing)?|supercharg(e|es|ed|ing)|amplif(y|ies|ied)|boost(s|ed|ing)?|delve[sd]?|curated|synergy|ecosystem|landscape|solutions?|cutting[- ]edge|revolutionary|ultimate|effortless(ly)?|streamlined?|tailored|embark|next[- ]level|all-in-one|one-stop|at your fingertips|look no further|say goodbye|imagine a world|in today.s|whether you.re|not just|more than just|moreover|furthermore|additionally|in conclusion|worth noting|important to note|powerful|intuitive|dive (in|into)|deep dive|welcome to)\b"
RX2="here.s the (thing|kicker|deal)|the best part\?|the result\?|spoiler:|let.s be honest|truth is|sound familiar|ready to[^.?!]*\?|no fluff|that.s where .* comes in|it.s that simple|we get it"
git diff -U0 -- <files> | grep '^+' | grep -inE "$RX"
git diff -U0 -- <files> | grep '^+' | grep -inE "$RX2"
git diff -U0 -- <files> | perl -CSD -ne 'print if /^\+/ && /[\x{2013}\x{2014}]/'
git diff -U0 -- <files> | perl -CSD -ne 'print if /^\+/ && /\S\s-\s\S/'
```

All four must print nothing, apart from an exception above. The last one catches a spaced hyphen used as a dash ("Stage 1 - you…"), a habit borrowed writers bring in; a hit in code, a regular expression or a number range isn't copy, so read each by eye. "Enter X." and the "<Noun>? <Answer>." shape are read by eye too. Run against today's site files, the first grep found "curated" (Club's tagline and Knowledge's pitch), "not just" (Content's third step) and the names it allows. The second found only a regular expression in `searchIndex.ts`.

## 4. What we never borrow from them

We take the voice, never the person and never the selling tricks.
- **Made-up or unsourced numbers.** No "+1,208%", no "A whopping 27%", no "thousands of creators", no subscriber or follower counts.
- **Income, growth or result claims.** Nothing about earning, followers, views, traffic, revenue or "grow faster". The words say what a tool does, never what it will earn you.
- **Urgency and scarcity.** No deadlines, countdowns, "seats go fast", "price goes up", a P.S. that sells a second thing, or a discount with a date on it.
- **Proof by people.** No testimonials, ratings, stars, case studies, client results, logos, "as seen in", awards, credentials or borrowed experts.
- **Clickbait.** No "in 10 minutes flat", "most people overlook", "(but this will)", "the secret", or a curiosity gap the page doesn't pay off.
- **Their names and their lines.** Never name Neil Patel or Pierre Herubel anywhere on the site, its heads, llms.txt or the question bank. Never copy a sentence of theirs, their sign-offs ("Cheers,"), their openers ("Let's dive in", "Hello welcome to this edition") or their formats ("Tip #1:", "Fix:" labels, numbered "Tactic 1 -" headings). We take traits, never phrasing.
- **Engagement bait.** No "leave a comment", "save this post" or "follow me". The site has no comments.
- **Their rough edges.** No emoji in running copy, no arrow chains (A → B → C, since an arrow here means a link), no unexplained jargon (ICP, MRR, funnel, TOFU), no digs at others ("AI slop").
- **Cause claims.** No "X will boost Y". Emerging says things "went together", never that one caused the other.
- **A bragging "I" from the product.** The app never boasts. "I" is a guide or the founder's own words.
- **The "right?" gotcha** about someone's own data. It may appear once in a problem band about the setup, never inside a tracker.

## 5. Guardrails that never move

CLAUDE.md is the law. These hold whatever this guide says.
- **Only what the app does today.** Never invent a number, a quote, a testimonial, a customer, a result, a claim or a promise the app doesn't keep. When unsure, read the code: a route, a rule or a constant.
- **No pressure.** No fake urgency, scarcity or "limited time".
- **No badges we don't have.** No certification, SOC 2, compliance label, uptime number, award or customer logo.
- **No real people.** Never name or imitate Neil Patel, Pierre Herubel or any real person on the site. We take the voice, never the person.
- **The name.** kreators.app, lowercase with the dot, everywhere. Never "Kreators Life", "Kreators.app" or "KREATORS.APP".
- **India first, open to all.** Money comes from `money()` and the constants, in rupees for India, never typed by hand. Pictures may be Indian if anyone can read them. A phone, a time or a date follows the helpers.
- **Readable.** Flesch 60 or above (`python3 -I scripts/flesch.py --strings <file>`; for JSX text, which isn't quoted, paste the lines into a scratch `.txt` and score it without `--strings`). The scorer counts words with `[A-Za-z][A-Za-z']*`, so it splits every ’ contraction into two words and scores it low. Swap ’ for ' in a scratch copy first (`sed "s/’/'/g" <file> > <scratch>`), and quote the score of that copy.
- **Light on a phone.** One-line ledes, short cards, the action before the explanation, and headlines of 12 words or fewer.
- **The rectangle rule.** No line is much shorter than the one above it (80%). Break on purpose after a comma or a full stop, with inline-block parts where the words alone can't make a rectangle. Run the rag, orphan and lone probes.
- **The word rules.** pillars (never tower, floor, rung or ladder); a pyramid's six layers (foundation, guiding principle, value goal, goal outcome, project, task); the small act (never spark); the not to do list; reviews by period; the Daily tab (never Today as a screen name); the Profile tab (never You); Servitude for the servant_leader pillar; Mindfulness as the app's name. The five areas always go physical, financial, mental, emotional, spiritual (`LIFE_AREA_ORDER`). 7RP is the 7 Relationships Pyramid. A character is named with its role the first time ("Dew, guide to yourself").
- **Two words never on a screen.** Never "Map of Consciousness" (it's "the scale" or "the map"), and never "frequency".
- **No dashes.** No em or en dash in new copy. Use a plain comma or a full stop.
- **No emoji in interface copy.** The footer's "Built with ❤️ in India by BrandingBum" stays as it is.
- **Built from the switch.** Words that hang on a switch or a constant stay built from it: `PAYMENTS_LIVE`, `SITE_FEATURES`' count, `MAX_DEVICES`, `MIN_AGE`, `SESSION_IDLE_DAYS`, `PLANS`, `LIVE_CALL_CENTS` and the rest. Never type a number the code holds.
- **The limits the tests pin.** siteMeta titles are 60 characters or fewer with " | kreators.app" (so 45 of a page's own), and contain kreators.app. Descriptions run 120 to 170 characters. A question-bank answer runs 40 to 60 words and contains kreators.app. The FAQ keeps its shape (the invite question second while Invite only is on; `faqLd` as long as `SITE_FAQ`; "not on sale yet" while payments are off). An invite line is under 20 words, with no digit and none of hour, day, week, position, "place in line" or "soon". A tagline is 8 words or fewer, a pitch two short sentences at most, and an app's steps exactly three.
- **Onboarding words.** "A few" questions, never a number or a length of time ("a few minutes" only where a time must be named).

## 6. Lines that stay, and lines that change only together

**Stay word for word** (pinned by a test, a drive script, a measurement or CLAUDE.md):
- The hero hook "Grow your work without losing your life" and its hand breaks. The knot is measured against it in pixels.
- The StatusTag "Seven relationships, one life", the /7rp h1 "Seven relationships, one life.", the eyebrow "7RP", "Each one holds up the one above it." and "How each pyramid is built". /7rp's lede keeps "7RP is the 7 Relationships Pyramid" (its sentences may be reordered so the reader comes first, but the definition stays in the lede).
- The touchstone "One small act a day, for all seven. Free to start, free to stay." in the spots the brief pins, until the lead decides.
- Button words the scripts click or CLAUDE.md names: Start free, Open Daily, Go to app, Get started (FollowStart), Continue (the invite gate), "Join the waitlist…", Join this event, "Introduce me to other guests". Welcome's button keeps matching /short chat|setting up/, and Welcome keeps "Answer a few questions" and "Your invite code is ready."
- Headings the tests or the build copy: Fair questions, Words we use, Using kreators.app, How each app works, Talk to the team, Pricing, Help and answers, "How {name} works", More in this group, "Three books, three courses", "Pay for views that are checked, not claimed".
- The HELP_FAQ question starts and answer phrases in `helpCounts.test.ts`. A reworded question also gets a new anchor (`questionAnchor`).
- The question bank's search words (assistant plan cost, live call, "How many apps", "How old", "How can a brand", Pomodoro, link-in-bio).
- The truths in the feature copy: Fitness (no BMI, sizes or calories, and weight is never saved), Companion (not a therapist), Discover (not an IQ test, MBTI-style, Human design for reflection, not science), supplements (never suggested, never checked), Win (pays once a reviewer confirms), Shop ("Points move instantly; money follows when payments are connected"), Tower ("You never fill in a form").
- The footer's emergency line, never edited. The privacy line keeps its meaning.

**Change only together** (one line copied in several files): the h1s copied into siteMeta; the villain names and lines, the brands h2, `pricingLine`, the books paragraph and the "Talk to the team" paragraph copied into build-static and llms-full; the footer column names copied as `SITE_NAV`. Edit the page area first, then heads, then llms, in the inventory's order.

## 7. Ten before and after pairs

Each before is quoted from the file named. Each after is true to what the app does today, scores Flesch 60 or above, and is no longer than its before by more than a third, in words and in characters. Every score is the scorer's on the text printed here with ’ swapped for ' (section 5), and `pairs/pairs2.py` beside this file reproduces each count.

**1. The home's pitch under the hook.** `apps/web/src/site/Home.tsx`, the hero paragraph.
- Before: "Your work is one of seven relationships. kreators.app is a daily game that keeps all seven moving."
- After: "Your work is one of seven relationships. Starve the rest and it suffers too. kreators.app keeps them all moving."
- Why: a definition becomes the brief's big idea, said as a stance with a picture verb (rules 5 and 6). It doesn't end "for all seven", since the touchstone right under it ("One small act a day, for all seven.") says that (rule 13). 17 to 19 words and 98 to 112 characters, so the hero column barely grows, but the hero is shot again after any pitch change (section 8, item 14). Flesch 85.9.

**2. The Grind band's poster.** `apps/web/src/site/Home.tsx`, `ANSWERS` (villain `grind`, `poster`).
- Before: ['Keep your energy.', 'So the work lasts.']
- After: ['Go to bed.', 'The edit can wait till morning.']
- Why: a slogan pair with no person becomes a friend's advice, drawn from the band's own "Up at three, editing again" (rules 5 and 18). It claims nothing. 7 to 9 words, Flesch 98.9. The `how` line under it is out of date and its writer fixes it in the same change: it says wake-up and lights-out "move thirty minutes earlier for each week you keep it", but since the life plan's step 1 the weekly ramp moves toward the day you'd like, either way round the clock (`rampToward` in `packages/shared/src/session.ts`), and the short session asks every new person for that day. Say something like "…with wake-up and lights-out that move thirty minutes a week toward the day you’d like, for each week you keep it", and check the rest of the `how` against the code before it ships.

**3. The pricing lede.** `apps/web/src/site/Policy.tsx`, `TITLES.pricing.lede`.
- Before: "Free to start, free to stay. A fee when you sell, and a plan for the assistant."
- After: "Use it every day and never pay a rupee. Selling has a fee, and typing to the assistant needs a plan."
- Why: the slogan, said again, becomes a picture of using it, and the fragments become sentences (rules 5, 11 and 13). The paid parts stay named beside the "free". It doesn't say "only", so the live call in the fine print stays true. 17 to 21 words, Flesch 79.3.

**4. The Shop's pitch.** `apps/web/src/site/featureCopy.ts`, `FEATURE_BODY.shop.pitch`.
- Before: "Sell digital downloads, courses, memberships, sessions, events, payment links, bundles, locked posts and paid questions. Coupons, affiliates and refunds included."
- After: "Got a course in you, or advice worth booking? Sell it from your shop, with coupons and refunds ready when you need them."
- Why: an inventory of nine nouns becomes a question a seller would really ask, answered at once (rules 1, 7 and 11). The full list can live in `more`. Courses, bookable sessions, coupons and seller refunds are all real. This is the only after that opens on a question. 20 to 23 words, Flesch 92.2 (from 31.7).

**5. Stress's tagline.** `apps/web/src/site/content.ts`, `FEATURE_TAGLINES.stress`.
- Before: "Level, and what is behind it."
- After: "See what’s behind today’s stress."
- Why: a label becomes a plain instruction with "you" in it, since you pick a level and name the causes (rules 1 and 10). A tagline shows alone as a /features card note and a Home chip's tip, so it's a statement, not a question (rule 7). 6 to 5 words, Flesch 83.3.

**6. The /7rp close.** `apps/web/src/site/SevenRP.tsx`, the line under "Find out where yours stand".
- Before: "A short chat maps all seven, then builds a plan for the ones that need you most."
- After: "A short chat sets up your account. A second one shows which relationships need you now."
- Why: the button under it goes to /start: Welcome (with the invite-code gate while Invite only is on), then the setup chat, whose first card makes the account and whose questions pick your apps. The chat that shows which relationships need work is the strategy session, offered on the setup chat's last card every time. So the line says the two chats in order and promises no map from the first tap (rule 16). A signed-in reader's button reads Go to app, so its writer may build the line from `entry`, as the button is. 17 to 16 words, Flesch 87.7.

**7. Public Help's lede.** `apps/web/src/site/PublicHelp.tsx`, the `LegalPage` lede.
- Before: "The questions people ask first, how each app works, and the words we use. No account needed."
- After: "Check what it costs, and who sees your journal, before you sign up. No account needed."
- Why: this page shows only to a visitor with no session (`App.tsx`: someone signed in gets the app's own Help at the same address), so the lede speaks to someone deciding. A table of contents becomes two worries a visitor really has, both answered on the page ("What’s the catch?" and "Who sees my journal and Discover results?" are among its fair questions) (rules 1, 5 and 11). A statement, so it shares no opener with pair 4. 17 to 16 words, Flesch 93.0.

**8. The discount code answer.** `packages/shared/src/wellbeing.ts`, `HELP_FAQ`, "How do I use a discount code?"
- Before: "Where you pay, tap Have a discount code, type it and tap Apply. You see what it saves and the new total before you buy. A code can be for one thing or many, can run out or end on a day, and may be used once each. If it does not work, the message says why. The team pays for the discount, so a seller still gets the full price. A refund gives back what you paid, and the code is not given back."
- After: "Where you pay, tap Have a discount code, type it in and tap Apply. You’ll see what it saves, and your new total, before you buy. A code can run out or end on a set day, and some work only once for each person. If one doesn’t work, the message tells you why. We pay for the discount, so the seller still gets their full price. And if you get a refund, you get back what you paid, but not the code."
- Why: a rule dump becomes the same rules said to a person: "we", "you", contractions, a spoken "And" (rules 2, 3 and 17). Every rule still holds: the price is worked out on the server, there's a per-person limit, the platform pays, and a refund never gives the use back. The control's words (Have a discount code, Apply) stay exact. It's a reading block, so its six sentences fit rule 8 (85 to 83 words, the longest 18). Flesch 97.0.

**9. Welcome's lede.** `apps/web/src/screens/Welcome.tsx`, under "Seven relationships. One you."
- Before: "A daily game for all seven, with the apps a creator or an agency needs. Answer a few questions and the apps that fit you switch on."
- After: "Make your account, then answer a few questions about what you want and what gets in your way. You’ll see the apps that fit, and the rest stay hidden until you want them."
- Why: the category line, said for the fourth time on the site, becomes the setup chat in the order a new visitor meets it: the account card first (a device session has no email), then the goals and what gets in the way, then the apps (rules 1, 10 and 13). The invite gate under it, while Invite only is on, asks for its code itself. It keeps "a few questions" and names no number. 27 to 33 words and 131 to 169 characters, inside a third. Flesch 90.1.

**10. Mood's description.** `packages/shared/src/siteMeta.ts`, `FEATURE_HEAD.mood.description`.
- Before: "Mood on kreators.app is a simple mood tracker: pick a face for how you really are, then see the week and the month. Only you see it, unless you choose to share."
- After: "Mood on kreators.app is a two-tap mood tracker. Pick a face each day and watch your month fill in. Nobody else sees it unless you share."
- Why: a head is answer-first, so the first sentence still names kreators.app and the app (rule 1's exception). The colon list becomes two sentences, and "Only you see it" is said a new way (rules 11 and 13). It keeps the search words "mood tracker", and "two-tap" is the page title's own claim. 136 characters, inside 120 to 170. 32 to 26 words, Flesch 97.7.

Smaller ones, in the same spirit (rule 12 lets steps grow past a third, since three two-word commands are what it forbids):
- 404 heading, `NotFound.tsx` `HEADING`: "This page is not here" becomes "We can’t find that page".
- Events lede, `Events.tsx`: "Meetups, workshops and days you can join. Pick one to save your seat." becomes "Some happen in person, some online. Pick one and save your seat." (/events lists any member's public Party events, so the line promises nobody in particular.)
- Explore's empty line, `Explore.tsx`: "Nothing here yet. The team adds new listings; check back soon." becomes "Nothing’s open right now. New ones show up here as they’re posted."
- Sleep's steps, `featureCopy.ts`: "Log hours." "Rate the quality." "Watch the week." becomes "Slide the ruler to last night’s hours." "Pick how it felt, from Rough to Deep." "Your nights line up on a chart, so the short ones stand out." (Sleep sets hours on a `RulerPicker` and quality with five buttons, Rough, Light, Okay, Good and Deep, in `screens/Sleep.tsx`.)

## 8. The reviewer's checklist (every changed line)

A line ships only when every answer is yes. Items 1 to 4 block on their own.

1. **True?** Every claim maps to a route, a rule or a constant that exists today, and every number is a constant or a live value. No quote, testimonial, rating, logo, result, income promise, urgency or certification.
2. **Clean?** The banned grep and the dash check in section 3 print nothing (or only a listed exception). No emoji, no "!" outside a guide's line, no ordinary word in caps for emphasis (acronyms and names are fine), no "Kreators Life", no "Map of Consciousness", no "frequency".
3. **Pins kept?** The section 6 lines are unchanged, and any copied line changed in every place it's copied. `pnpm --filter @kreators/shared test` passes (siteMeta, helpCounts, siteQuestions, invites), and `pnpm build` passes (build-static stops on what's missing).
4. **Limits kept?** Titles 60 characters or fewer, descriptions 120 to 170, question-bank answers 40 to 60 words, FAQ answers 40 to 90, invite lines under 20 words with no digit or time word, taglines 8 words or fewer, pitches two sentences at most, three steps, headlines 12 words or fewer.
5. Does it open on the reader's day (rule 1), with "you" or "we" and contractions (rules 2 and 3)?
6. Is there a sentence of seven words or fewer, with none over 25 (rule 4)?
7. Can you point to the concrete picture (rule 5)? Is there one plain stance, unhedged (rule 6)?
8. Is every "?" answered within two sentences, with two question openers a page at most, no opener shape twice and no question tagline (rule 7)?
9. Is every list three items or fewer, with no colon list and no triad habit (rule 11)? Are the steps real sentences (rule 12)?
10. Is each slogan or stock phrase on this page once at most (rule 13)?
11. Does each section end on one next step or one warm line, with a caption true to the first screen of its route, Invite only on and off (rule 16)?
12. Flesch 60 or above on the file, scored on a copy with ’ swapped for ' (`python3 -I scripts/flesch.py --strings <file>`, or a scratch `.txt` for JSX text)?
13. Word rules: pillars, layers, small act, the Daily tab and the Profile tab, Servitude, Mindfulness, `LIFE_AREA_ORDER`, 7RP, and "a few" in onboarding?
14. On screen: the rag, orphan, lone and density probes are clean at 360, 390, 768 and 1280 in both themes. If the privacy card's line changed, its held room is measured again. The hero hook is untouched, and after any change to the hero's pitch the hero is shot again at 1280x800, 1440 and 1600x900 in both themes: the knot covers no word of the pitch, and the hook and Start free are on the first screen (CLAUDE.md).

## Review answers

One line a finding of the skeptic's review (2026-12-01), each checked against the sources and the code.

1. /7rp close (high): right. The button goes to /start (`SevenRP.tsx`), not the strategy session. Pair 6 now says the setup chat sets up the account and a second chat shows what needs work; its Why is rewritten.
2. Public Help's lede: right. `App.tsx` draws PublicHelp only without a session. Pair 7 now speaks to a visitor deciding (cost and who sees the journal, both in its fair questions).
3. Answer-first heads: right. 20 feature pages have no `opening`, and build-static leads with the description. Rule 1's exception now covers every siteMeta title, description and opening, and pair 10 opens on kreators.app.
4. Hero pitch: right. The pitch now ends "keeps them all moving" (19 words), and checklist item 14 shoots the hero again at 1280x800, 1440 and 1600x900.
5. Grind `how`: right. `rampToward` moves toward the ideal day. Pair 2's Why now has the `how` line fixed in the same change, and no longer vouches for it.
6. Rule 11: right. Four kinds of list stay whole, rule 14's example has the whole list, and section 2 says sections 5 and 6 win.
7. Question quota: right. The quota is gone. Two openers a page at most, no shape twice, no question tagline. One after of fourteen opens on a question now.
8. Fake-casual tics: right. They're added to section 3 with their own grep (RX2), and rule 4 asks for a short line a section, not a beat.
9. Who says "I": right. Rule 2 queues the ask to the founder, gives the guides more "I" and limits "we" stories to what DECISIONS records.
10. Rule 16's caption: right. Welcome comes first and shows the invite gate. The example is now built from `inviteOnly`, checked against /start.
11. Rule 19: right. It covers numbers about the app and its people, and allows a number in a scene.
12. Sleep's steps: right. A `RulerPicker` and five quality buttons (Rough to Deep). The steps now say slide and pick, in three shapes.
13. Pair 8 and rule 8: right. Rule 8 now holds FAQ answers to 40 to 90 words, with sentences of 25 or fewer.
14. Flesch and ’: right. Section 5 and item 12 swap ’ for ' first, and every pair is scored again on the printed text (`pairs/pairs2.py`).
15. Caps check: right. Acronyms and names are allowed, and only emphasis caps are flagged.
16. One solid button: right. It's one a page or band now, as `site/buttons.ts` says.
17. /7rp's lede: right. Rule 1 and section 6 keep "7RP is the 7 Relationships Pyramid" in the lede.
18. "Small team": right. The site never says it, so section 1 says "the people who build kreators.app, in India".
19. Welcome's lede: right. The account card comes first for a new visitor, so pair 9 opens "Make your account, then answer a few questions" (33 words, inside a third).
20. Events lede: right. /events lists any member's public events, so the line now says "Some happen in person, some online."
21. Spaced hyphen: right. A fourth check flags " - " on added lines, read by eye for code and ranges.
22. neil-patel.md's "we or our 32": right, story.txt has 30 (recounted). This step writes only the guide, and the guide doesn't use the figure, so the lead fixes the research file.
