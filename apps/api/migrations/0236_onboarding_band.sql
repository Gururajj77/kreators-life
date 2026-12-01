-- 0236: the onboarding lessons for the band finder and what follows it (2026-12-01, round 12, workflow C: the founder approved the plan with
-- "basically apply your suggestions", and on the same day asked for Next buttons, more kinds of question, what you carry and its journal
-- questions, two direct questions and the band list), from their files by scripts/onboarding-guide/build.mjs --sync, --order, --only
-- 02,03,04,05,06,07,14,15,18,20,21. 03: the strategy session both ways, the band finder (the seven bands, each kind of question, Next only,
-- the reveal with your own answer, where you sit inside your band, the plan card with What you carry, two pyramids at signing) and the short
-- session for everyone not on the pilot, and Clear my pillars. 21 (new, read right after 03, to-do r9-06): a band user's Pillars, the pillar
-- page's state line, the circle's four quarters, Your plan, the morning and evening cards, Your questions, the monthly band check, moving on,
-- and the short session's life map and monthly check, moved from 03. 02: the 7RP card's five pictures, Pillars with a band. 04: By context
-- with a band, the month calendar under the list. 05: the band's practice in the routine. 06: Home's real order (to-do r8-08): the line of the
-- day, the card, water, Breathe and focus as one row on a phone, the brief's band line. 07: the cards and Your questions, the Journal's order,
-- a past day's Daily card, Life's folds. 14, 15, 20: a coach and AI chat see the band and where you sit, never the picks. 18: Edit kind of
-- day on a month day's sheet. Framing only: never a line of the founder's table. (Each was last in 0222, 0222, 0218, 0222, 0222, 0206,
-- 0222, 0222, 0212 and 0222, and 21 is new; this file runs later, so its words win.) --order writes every lesson's place, 21 fourth. Safe to run again.

UPDATE learning_items SET sequence = 1 WHERE id = 'prog-onboarding-l01' AND program_id = 'prog-onboarding';
UPDATE learning_items SET module_title = 'The seven pillars and the pyramid', body = 'Your life is not one thing. It is work, friends, family, love, yourself, the people who teach you, and what you believe in. When one of them is weak, the others feel it. kreators.app gives each of these a place of its own, called a pillar.

In this lesson you''ll learn:

- What the seven pillars are, and who guides each one.
- How every pillar is built as a pyramid with six layers.
- What happens when you tick a task.
- What each pillar page holds, including its 7RP reference.
- How a pillar grows over weeks and months.

## The seven pillars

Open the **Pillars** tab. It is titled **Your seven pillars**, one for each relationship in your life. Each one has a colour and a guide, a small character who looks after it.

- **Servitude**, with Ember, guide to servitude: your work, your money, and the people who count on you.
- **Friends**, with Pip, guide to friends.
- **Family**, with Sunny, guide to family.
- **Love**, with Clover, guide to love.
- **Yourself**, with Dew, guide to yourself: your body, your rest, your mind.
- **Teachers**, with Sage, guide to teachers: the people you learn from.
- **Faith**, with Lumen, guide to faith: your practice and your sense of meaning.

Each guide asks you one plain question. Sunny asks, "Did family hear from you?" Sage asks, "What did you learn on purpose?"

## Why pillars, and not just a to-do list

Most apps start with tasks, and tasks fade in a week. Here, every task hangs from something you care about. When you know why a task matters, it is easier to do on a tired day.

## The pyramid: six layers

Every pillar is a pyramid that stands on its point. The wide layer at the top is the foundation. The small point at the bottom is today''s task.

1. **Foundation:** one thing you will not let break, ever. For Family, it might be "Family gets the first call".
2. **Guiding principle:** a line you live by, so the foundation holds.
3. **Value goal:** how you want to feel more often. No numbers, just the feeling.
4. **Goal outcome:** what you would see when that feeling is real.
5. **Project:** a bunch of tasks with a finish line.
6. **Task:** one small thing you can tick off today.

Read it from the top down and it tells you why. Read it from the bottom up and it tells you how.

Seven pillars, each a pyramid: together they have a short name, **7RP**, the 7 Relationships Pyramid. You will see it on the site, on the 7RP page, and in the 7RP Challenge card game.

> **Pro tip:** keep each task small enough to finish in one go. "Call Mum for ten minutes" works better than "Fix things with family".

## Setting up a pillar

There are two ways in.

- **The strategy session**, on the dark card at the top of Pillars. A few quick taps find the relationships that need work, and your first pyramid is built when you sign your plan. The next lesson covers it.
- **One pillar at a time.** Tap a pillar card that says "Not asked yet". Its guide asks you three short questions. Then you see what was built from your answers, and you tap **Set up 1 pillar**. You get a foundation, a guiding principle, a value goal, a goal outcome, a project and three tasks.

If you answered the questions but did not set it up, the pillar''s page offers the same pyramid again. It also has **Or start by hand with a foundation**, so you can write each layer yourself.

## Inside a pillar

Tap a set-up pillar to open its page.

- **Tasks to do** lists the open tasks for this pillar, with **Add a task** under them. A task needs a project to hang from.
- **The pyramid** shows each layer. Open a layer to see what is there, change it, or add to it. A layer only opens for adding after the one above it has something in it.
- A project with a due day shows its pace: **On track**, **Slipping** or **Behind**. That comes from how many of its tasks are done, set against how much time has gone. Tap **Add a due day to see the pace.** to set one.

Tap any item to change or remove it. Removing asks first, since it takes everything under it too.

## The 7RP reference

Every pillar page has a closed fold called **7RP reference**, under the pyramid, set up or not. Open it to read what the 7RP table pairs with that relationship, drawn from old traditions, as five pictures you swipe between: **Place**, **Body**, **Who**, **Shadow** and **Way up**.

It is a tradition to reflect with. It is not advice, and it is not science. Read it as a mirror, then come back to your own pyramid. If something in your body hurts or keeps coming back, see a doctor. The reference shows only while you are signed in, and AI chat never reads it.

## Lower on the Pillars tab

Under the seven pillar cards, a few parts wait in closed folds, so the tab stays short.

- **Not to do:** the same list as on Daily, with how many you kept today beside it.
- **The scale:** the chart your map is drawn on.

When your monthly check is due, a card above the pillar cards says **Do your monthly check**. The lesson after next covers it.

Once you have a band from the band finder, Pillars changes shape: your seven bands with their states, two cards for what you work on now, and your circle. The not to do list then lives on Daily. The next two lessons cover it.

## What happens when you tick a task

This is the heart of the app. When you tick a task on Daily, the glow lands on the task and runs up the pyramid to the foundation.

- The task pays **20 xp**.
- A smaller ripple of xp goes to each layer above it: 10 to the project, 8 to the goal outcome, 6 to the value goal, 4 to the guiding principle and 2 to the foundation.
- Clear every task in a project and you get **30 xp** more.

Xp is progress. It fills your level and your pillars. It is never spent. Up to six tasks a day pay xp. The rest still count as done.

## What emerges over time

As you tick, things start to show.

- **Levels:** each pillar card has a ring that fills as its xp grows. Each level needs a bit more than the last.
- **Your weakest pillar:** the one with the least xp sends your small act on Daily, a two-minute task to help it catch up.
- **Badges:** setting up all seven pillars earns the All seven badge. Others come from clearing projects.
- **Patterns:** after a few weeks, the app may notice a task you keep doing, and whether those days went better. It says what went together, never what caused what.

## What develops

The real change is not in the app. It is in you. A strong foundation makes hard weeks easier, and a clear guiding principle makes choices faster. The pyramid simply makes that growth visible.

You do not need all seven at once. Start with the ones that need work, as many as you can carry. The others wait until you are ready.

> **Result:** you know what each pillar is for, how its six layers fit, and why a small tick today makes the whole pyramid stronger.

## The bottom line

Seven pillars, one for each relationship. Each is a pyramid, from the foundation at the top to today''s task at the point. Tick the task, and the glow runs all the way up.', sequence = 2 WHERE id = 'prog-onboarding-l02' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l02', 'prog-onboarding', 'The seven pillars and the pyramid', 'lesson', NULL, 'Your life is not one thing. It is work, friends, family, love, yourself, the people who teach you, and what you believe in. When one of them is weak, the others feel it. kreators.app gives each of these a place of its own, called a pillar.

In this lesson you''ll learn:

- What the seven pillars are, and who guides each one.
- How every pillar is built as a pyramid with six layers.
- What happens when you tick a task.
- What each pillar page holds, including its 7RP reference.
- How a pillar grows over weeks and months.

## The seven pillars

Open the **Pillars** tab. It is titled **Your seven pillars**, one for each relationship in your life. Each one has a colour and a guide, a small character who looks after it.

- **Servitude**, with Ember, guide to servitude: your work, your money, and the people who count on you.
- **Friends**, with Pip, guide to friends.
- **Family**, with Sunny, guide to family.
- **Love**, with Clover, guide to love.
- **Yourself**, with Dew, guide to yourself: your body, your rest, your mind.
- **Teachers**, with Sage, guide to teachers: the people you learn from.
- **Faith**, with Lumen, guide to faith: your practice and your sense of meaning.

Each guide asks you one plain question. Sunny asks, "Did family hear from you?" Sage asks, "What did you learn on purpose?"

## Why pillars, and not just a to-do list

Most apps start with tasks, and tasks fade in a week. Here, every task hangs from something you care about. When you know why a task matters, it is easier to do on a tired day.

## The pyramid: six layers

Every pillar is a pyramid that stands on its point. The wide layer at the top is the foundation. The small point at the bottom is today''s task.

1. **Foundation:** one thing you will not let break, ever. For Family, it might be "Family gets the first call".
2. **Guiding principle:** a line you live by, so the foundation holds.
3. **Value goal:** how you want to feel more often. No numbers, just the feeling.
4. **Goal outcome:** what you would see when that feeling is real.
5. **Project:** a bunch of tasks with a finish line.
6. **Task:** one small thing you can tick off today.

Read it from the top down and it tells you why. Read it from the bottom up and it tells you how.

Seven pillars, each a pyramid: together they have a short name, **7RP**, the 7 Relationships Pyramid. You will see it on the site, on the 7RP page, and in the 7RP Challenge card game.

> **Pro tip:** keep each task small enough to finish in one go. "Call Mum for ten minutes" works better than "Fix things with family".

## Setting up a pillar

There are two ways in.

- **The strategy session**, on the dark card at the top of Pillars. A few quick taps find the relationships that need work, and your first pyramid is built when you sign your plan. The next lesson covers it.
- **One pillar at a time.** Tap a pillar card that says "Not asked yet". Its guide asks you three short questions. Then you see what was built from your answers, and you tap **Set up 1 pillar**. You get a foundation, a guiding principle, a value goal, a goal outcome, a project and three tasks.

If you answered the questions but did not set it up, the pillar''s page offers the same pyramid again. It also has **Or start by hand with a foundation**, so you can write each layer yourself.

## Inside a pillar

Tap a set-up pillar to open its page.

- **Tasks to do** lists the open tasks for this pillar, with **Add a task** under them. A task needs a project to hang from.
- **The pyramid** shows each layer. Open a layer to see what is there, change it, or add to it. A layer only opens for adding after the one above it has something in it.
- A project with a due day shows its pace: **On track**, **Slipping** or **Behind**. That comes from how many of its tasks are done, set against how much time has gone. Tap **Add a due day to see the pace.** to set one.

Tap any item to change or remove it. Removing asks first, since it takes everything under it too.

## The 7RP reference

Every pillar page has a closed fold called **7RP reference**, under the pyramid, set up or not. Open it to read what the 7RP table pairs with that relationship, drawn from old traditions, as five pictures you swipe between: **Place**, **Body**, **Who**, **Shadow** and **Way up**.

It is a tradition to reflect with. It is not advice, and it is not science. Read it as a mirror, then come back to your own pyramid. If something in your body hurts or keeps coming back, see a doctor. The reference shows only while you are signed in, and AI chat never reads it.

## Lower on the Pillars tab

Under the seven pillar cards, a few parts wait in closed folds, so the tab stays short.

- **Not to do:** the same list as on Daily, with how many you kept today beside it.
- **The scale:** the chart your map is drawn on.

When your monthly check is due, a card above the pillar cards says **Do your monthly check**. The lesson after next covers it.

Once you have a band from the band finder, Pillars changes shape: your seven bands with their states, two cards for what you work on now, and your circle. The not to do list then lives on Daily. The next two lessons cover it.

## What happens when you tick a task

This is the heart of the app. When you tick a task on Daily, the glow lands on the task and runs up the pyramid to the foundation.

- The task pays **20 xp**.
- A smaller ripple of xp goes to each layer above it: 10 to the project, 8 to the goal outcome, 6 to the value goal, 4 to the guiding principle and 2 to the foundation.
- Clear every task in a project and you get **30 xp** more.

Xp is progress. It fills your level and your pillars. It is never spent. Up to six tasks a day pay xp. The rest still count as done.

## What emerges over time

As you tick, things start to show.

- **Levels:** each pillar card has a ring that fills as its xp grows. Each level needs a bit more than the last.
- **Your weakest pillar:** the one with the least xp sends your small act on Daily, a two-minute task to help it catch up.
- **Badges:** setting up all seven pillars earns the All seven badge. Others come from clearing projects.
- **Patterns:** after a few weeks, the app may notice a task you keep doing, and whether those days went better. It says what went together, never what caused what.

## What develops

The real change is not in the app. It is in you. A strong foundation makes hard weeks easier, and a clear guiding principle makes choices faster. The pyramid simply makes that growth visible.

You do not need all seven at once. Start with the ones that need work, as many as you can carry. The others wait until you are ready.

> **Result:** you know what each pillar is for, how its six layers fit, and why a small tick today makes the whole pyramid stronger.

## The bottom line

Seven pillars, one for each relationship. Each is a pyramid, from the foundation at the top to today''s task at the point. Tick the task, and the glow runs all the way up.', 2, 1);
UPDATE learning_items SET module_title = 'The strategy session: where you start', body = 'Some parts of your life pull harder than others. The strategy session finds where you start, in a few quick picks. You leave with a plan, a routine and your first pyramids.

In this lesson you''ll learn:

- The two ways the session runs today: the band finder and the short session.
- The kinds of question in the band finder, and why every screen waits for **Next**.
- How the reveal shows where your answers point, and why you always have the last word.
- What your plan card holds, and what signing builds.
- How the short session finds the relationships that need work.
- How **Clear my pillars** lets you start fresh.

## Starting the session

On the **Pillars** tab, tap the dark card **Set up your pillars: the strategy session**. It opens as a chat, like the setup chat, and Bumling hosts it all the way.

The header names the step you are on, with a bar under it. It never counts the questions. It also has **Start over** and **Close**. What you finish stays saved, so you can come back later. Under each card, **Tell me more** explains it, and **Change my last answer** takes you one step back. Stuck on a word, like "band" or "floor"? Type it in the box at the bottom, and Bumling explains it.

## Two ways in

The session runs one of two ways today.

- **The band finder.** It is a pilot for now, for the people the team adds to it. If your session opens with the seven bands, you''re on it. A line on the first screens says so: "You are on the band finder pilot. The team sees your finding and the band you chose, never your picks." **Leave the pilot**, beside it, takes you off on a second tap.
- **The short session.** Everyone else gets this one. It comes later in this lesson.

## Your seven bands

In the band finder, your seven relationships are seven bands, each in its colour, from the base up: red for Servitude, orange for Friends, yellow for Family, green for Love, blue for Yourself, indigo for Teachers and violet for Faith. Each band holds up the one above it, and each has a light side and a shadow. The finder looks for one band: where you mostly live right now, and where you most often get stuck.

The first screen lists the seven, Servitude at the base, each with one plain line about what it holds. It has no colours, and nothing on it says which later pick belongs to which band. Read it, then tap **Next**.

## The kinds of question

Each screen asks one kind of question. A tap only picks, and you can change it. Nothing moves on until you tap **Next**, which stays off until the screen is done. On a keyboard, the arrow keys move a pick, and Enter works only on the button. The last button reads **Show me my band**.

1. **Seven sets of three.** Bumling starts with: "Each one shows three lines. Tap the one most like you and the one least like you. They may all fit, or none. That is fine. Go with your first feeling." Every colour shows up three times and meets every other colour once, so no band gets more chances. The circles you tap are plain ink, never a band''s colour.
2. **Words.** Seven words a good friend might use for you, all kind ones. Pick the two most like you and the two least like you.
3. **This or that.** Three pairs of lines on one screen. In each pair, tap the one that''s more like you.
4. **A real situation.** One everyday moment, and four ways people react to it. Tap the one most like you and the one least like you.
5. **How much it sounds like you.** Two lines, each with five steps, from **Not like me** to **Very like me**.
6. **Your own answer.** Two plain questions: where you spend most of your days, and where you feel most stuck. Each lists the seven bands, Faith at the top and Servitude at the base, with one plain line each. They come after the other picks, so they never steer them.
7. **A feeling, now and then.** When your answers point to Teachers or Faith, one tap asks which feeling comes up most lately.
8. **What you carry.** Six short lines from the bands your answers lean to. Pick up to three that you carry, or **None of these**. **Add your own** opens a field for a line in your own words, up to 80 letters. Your picks and your own lines come to three at most.

The lines are about everyday life, so you never need a partner, a teacher or a faith to see yourself in one. Love, Teachers and Faith stay in the picks even if you set one aside.

## The reveal

Then Bumling says where your answers point, in your band''s colour, with its guide.

- **The first line,** like "Your picks point to the yellow band: Family." When your picks and your own answer agree, it says so: "Your picks and your own answer both point to the yellow band: Family." When they differ, it names both.
- **What it means:** "This is where you mostly live right now, and where you most often get stuck."
- **Your seven bands** as a small picture, with yours lit. No numbers.
- **The lines you picked** as most like you. Then the band at its best, where it catches you, and the way up.
- **Where you''d start,** like "So we''d start with Family, with Yourself alongside. Then Love."

The finding is the band your answers pull to most. A close call goes to the lower band first, and the other one is offered beside it. Teachers or Faith are named only when they lead clearly. If the feeling you tapped is a heavy one, a lower band comes first.

You answer in one of three ways:

- **Yes, that''s me.**
- **Closer to green, Love:** only when another band is close behind.
- **Let me pick:** any of the seven.

Under them: "Your picks are a starting point. You know yourself best." Every reveal also says: "If something here feels heavy, talk to someone you trust. In India, Tele-MANAS is free on 14416." And: "This compares your picks with each other, not with other people. A band is a way to reflect, not a label or a score." The whole picture stays in view, with no button over it.

## Where you sit inside your band

One more pick follows: three lines about your band, one for each step inside it. One is the shadow side, one is turning, and one is the light side. Your pick sets your marker, where you sit inside the band right now. The marker only moves at a monthly check.

## Your days

Next come two days, in two times each: wake-up and lights out.

- **Last day:** how your last usual day really went.
- **I''d like:** the times you''d like to keep. Under them, the card says what will move, like "Wake-up 1 hr 30 min earlier." It needs 12 to 20 hours between waking up and lights out.

**My work hours** is a closed fold for when your work starts and ends. Tap **That''s my day**. Your routine starts from the last day, not a perfect one. Each week you keep your deal, wake-up and lights out move thirty minutes toward the times you''d like.

## Your plan card

Bumling puts your plan on one card.

- **The line,** like "Work on Family, with Yourself alongside. Love is next." Yourself always sits alongside your band, unless your band is Yourself.
- **Your five areas of life,** in the order your band suggests. **Change the order** puts them your way. Once you move one, your order sticks.
- **What you carry:** the lines you picked and your own, with "Only you see these." under them.
- **Your deal:** one line, like five days a week with a check-in at 9:00 pm, and what a short week costs. **Change the deal**, a closed fold, sets how many days a week you keep your morning routine, your check-in time, and what a short week costs: the streak breaks, only the times wait, or the coach sees it.

Then one button signs it with your account''s name, like **Sign it as Asha**. With no name on your account, a field asks for one first. On your check-in time, a reminder lands in your inbox on any day you have not checked in.

Signing builds two pyramids from their templates, your band''s and Yourself''s, with no more questions. If your band is Yourself, it builds one. Their first tasks are on Daily today. Your routine starts tomorrow morning, with your band''s practice in it.

Three choices end the chat:

- **Open my pillars.**
- **Add my practices:** opens your practices.
- **Ask for a live call:** a person goes through your plan with you, for ₹10,000. Nothing is charged yet. The team writes to you to set a time.

The next lesson covers what comes after: your plan, your circle, the Journal''s morning and evening cards, your monthly check and moving on.

## Coming back to the session

Open the session again and Bumling reads what is saved.

- **Not signed yet:** **Welcome back!** with **Carry on** or **Start again**.
- **Signed, with a pyramid still to build:** a button to build it.
- **All done:** **Change my deal**, **Start again** and **Do my monthly check**. With a band, the check shows only while it is due.

**Change my deal** changes only your deal: the days a week, the check-in time and what a short week costs. Your plan, your routine and its streak stay as they are. **Start again** asks it all again, and signing again starts your routine and its streak fresh. The short session also offers **Change my focus**, which keeps your deal and your routine.

## The short session

Everyone not on the pilot gets the short session. It asks how often a few everyday lines sound like you, then names the relationships that need work.

1. **What weighs on you.** Pick up to three, then tap **That''s it**, or tap **Nothing big right now**. Each choice points to one or two of your relationships.
2. **Sounds like you.** A few lines, one at a time, from Servitude at the base up to Faith. Mark each one **Often**, **Sometimes** or **Not really**, then tap **Next**. **Back** undoes one, and **Skip this one** leaves a line out. A thin bar shows how far along you are, with no count. On the first line for Love, Teachers or Faith, a link like **Love is not part of my life now** sets that one aside.
3. **What I hear.** Bumling shows your relationships pyramid, each bar with its state: **Needs work**, **Steady**, **Set aside** or **Not placed**. Each one that needs work gets a card with up to two of your lines, and the lowest comes first. Tap **Yes, that''s me**, or **Not quite** to change your marks. If you marked any line Often, the care line follows.
4. **What matters most.** Pick one of the five areas of life, then tap **Next**. Bumling suggests an order for all five, and **Change the order** puts them your way.
5. **Your days.** The same two days as above.
6. **Your plan.** Every relationship that needs work starts ticked. Untick any you want to leave for later, and keep at least one. Then your deal, and **Sign it as Asha**. The pyramid of the lowest one is built from its template, and the rest wait on your life map.

Here each relationship gets two points. Your **core** is where you usually live, most days. Your **floor** is where you drop under stress. Courage is the line that matters in the short session. Below it, fear, guilt or shame run the show. A relationship whose floor drops below Courage needs work. A line marked Often puts both points at that line''s feeling. Sometimes puts your floor there and keeps your core at Courage.

Want more detail? **Walk the whole map instead**, under the lines, takes the long way: sixteen feelings in three parts. For each one, tap the relationships where it shows up, then **That is my map**. A relationship placed at Inner light or higher gets three everyday examples, and two of the three must happen for that placement to stand.

The next lesson covers the short session''s life map and monthly check too.

## Clear my pillars

**Clear my pillars**, at the foot of Pillars, clears every pyramid and every task you haven''t ticked, after one question in a sheet. Its switch, **Also clear my strategy session**, takes your map, checks, routine, practices and contract too. Your xp, badges and the tasks you ticked stay. Each pillar''s page has **Clear this pyramid** for just that one.

> **Pro tip:** answer for a usual week, not your best one. A starting point that only shows good days can''t help you on bad ones.

## What emerges and what develops

Where you start is a starting point, not a grade. Over the weeks, your routine streak grows, your times move toward the ones you''d like, and your first pyramids fill with xp. Each month, a short check shows what moved. The real growth is quiet: getting stuck less often, and finding your way back sooner.

> **Result:** you know where you start, what you carry and what to work on first. You have a signed plan, a routine that moves toward the times you''d like, and your first pyramids.

## The bottom line

The strategy session finds where you start. The band finder asks a few kinds of question, each waiting for your **Next**. Then it shows where your answers point, and you say yes, pick the band close behind, or pick your own. The short session asks how a few lines sound and names what needs work. Either way, one tap signs your plan and builds your first pyramids.', sequence = 3 WHERE id = 'prog-onboarding-l03' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l03', 'prog-onboarding', 'The strategy session: where you start', 'lesson', NULL, 'Some parts of your life pull harder than others. The strategy session finds where you start, in a few quick picks. You leave with a plan, a routine and your first pyramids.

In this lesson you''ll learn:

- The two ways the session runs today: the band finder and the short session.
- The kinds of question in the band finder, and why every screen waits for **Next**.
- How the reveal shows where your answers point, and why you always have the last word.
- What your plan card holds, and what signing builds.
- How the short session finds the relationships that need work.
- How **Clear my pillars** lets you start fresh.

## Starting the session

On the **Pillars** tab, tap the dark card **Set up your pillars: the strategy session**. It opens as a chat, like the setup chat, and Bumling hosts it all the way.

The header names the step you are on, with a bar under it. It never counts the questions. It also has **Start over** and **Close**. What you finish stays saved, so you can come back later. Under each card, **Tell me more** explains it, and **Change my last answer** takes you one step back. Stuck on a word, like "band" or "floor"? Type it in the box at the bottom, and Bumling explains it.

## Two ways in

The session runs one of two ways today.

- **The band finder.** It is a pilot for now, for the people the team adds to it. If your session opens with the seven bands, you''re on it. A line on the first screens says so: "You are on the band finder pilot. The team sees your finding and the band you chose, never your picks." **Leave the pilot**, beside it, takes you off on a second tap.
- **The short session.** Everyone else gets this one. It comes later in this lesson.

## Your seven bands

In the band finder, your seven relationships are seven bands, each in its colour, from the base up: red for Servitude, orange for Friends, yellow for Family, green for Love, blue for Yourself, indigo for Teachers and violet for Faith. Each band holds up the one above it, and each has a light side and a shadow. The finder looks for one band: where you mostly live right now, and where you most often get stuck.

The first screen lists the seven, Servitude at the base, each with one plain line about what it holds. It has no colours, and nothing on it says which later pick belongs to which band. Read it, then tap **Next**.

## The kinds of question

Each screen asks one kind of question. A tap only picks, and you can change it. Nothing moves on until you tap **Next**, which stays off until the screen is done. On a keyboard, the arrow keys move a pick, and Enter works only on the button. The last button reads **Show me my band**.

1. **Seven sets of three.** Bumling starts with: "Each one shows three lines. Tap the one most like you and the one least like you. They may all fit, or none. That is fine. Go with your first feeling." Every colour shows up three times and meets every other colour once, so no band gets more chances. The circles you tap are plain ink, never a band''s colour.
2. **Words.** Seven words a good friend might use for you, all kind ones. Pick the two most like you and the two least like you.
3. **This or that.** Three pairs of lines on one screen. In each pair, tap the one that''s more like you.
4. **A real situation.** One everyday moment, and four ways people react to it. Tap the one most like you and the one least like you.
5. **How much it sounds like you.** Two lines, each with five steps, from **Not like me** to **Very like me**.
6. **Your own answer.** Two plain questions: where you spend most of your days, and where you feel most stuck. Each lists the seven bands, Faith at the top and Servitude at the base, with one plain line each. They come after the other picks, so they never steer them.
7. **A feeling, now and then.** When your answers point to Teachers or Faith, one tap asks which feeling comes up most lately.
8. **What you carry.** Six short lines from the bands your answers lean to. Pick up to three that you carry, or **None of these**. **Add your own** opens a field for a line in your own words, up to 80 letters. Your picks and your own lines come to three at most.

The lines are about everyday life, so you never need a partner, a teacher or a faith to see yourself in one. Love, Teachers and Faith stay in the picks even if you set one aside.

## The reveal

Then Bumling says where your answers point, in your band''s colour, with its guide.

- **The first line,** like "Your picks point to the yellow band: Family." When your picks and your own answer agree, it says so: "Your picks and your own answer both point to the yellow band: Family." When they differ, it names both.
- **What it means:** "This is where you mostly live right now, and where you most often get stuck."
- **Your seven bands** as a small picture, with yours lit. No numbers.
- **The lines you picked** as most like you. Then the band at its best, where it catches you, and the way up.
- **Where you''d start,** like "So we''d start with Family, with Yourself alongside. Then Love."

The finding is the band your answers pull to most. A close call goes to the lower band first, and the other one is offered beside it. Teachers or Faith are named only when they lead clearly. If the feeling you tapped is a heavy one, a lower band comes first.

You answer in one of three ways:

- **Yes, that''s me.**
- **Closer to green, Love:** only when another band is close behind.
- **Let me pick:** any of the seven.

Under them: "Your picks are a starting point. You know yourself best." Every reveal also says: "If something here feels heavy, talk to someone you trust. In India, Tele-MANAS is free on 14416." And: "This compares your picks with each other, not with other people. A band is a way to reflect, not a label or a score." The whole picture stays in view, with no button over it.

## Where you sit inside your band

One more pick follows: three lines about your band, one for each step inside it. One is the shadow side, one is turning, and one is the light side. Your pick sets your marker, where you sit inside the band right now. The marker only moves at a monthly check.

## Your days

Next come two days, in two times each: wake-up and lights out.

- **Last day:** how your last usual day really went.
- **I''d like:** the times you''d like to keep. Under them, the card says what will move, like "Wake-up 1 hr 30 min earlier." It needs 12 to 20 hours between waking up and lights out.

**My work hours** is a closed fold for when your work starts and ends. Tap **That''s my day**. Your routine starts from the last day, not a perfect one. Each week you keep your deal, wake-up and lights out move thirty minutes toward the times you''d like.

## Your plan card

Bumling puts your plan on one card.

- **The line,** like "Work on Family, with Yourself alongside. Love is next." Yourself always sits alongside your band, unless your band is Yourself.
- **Your five areas of life,** in the order your band suggests. **Change the order** puts them your way. Once you move one, your order sticks.
- **What you carry:** the lines you picked and your own, with "Only you see these." under them.
- **Your deal:** one line, like five days a week with a check-in at 9:00 pm, and what a short week costs. **Change the deal**, a closed fold, sets how many days a week you keep your morning routine, your check-in time, and what a short week costs: the streak breaks, only the times wait, or the coach sees it.

Then one button signs it with your account''s name, like **Sign it as Asha**. With no name on your account, a field asks for one first. On your check-in time, a reminder lands in your inbox on any day you have not checked in.

Signing builds two pyramids from their templates, your band''s and Yourself''s, with no more questions. If your band is Yourself, it builds one. Their first tasks are on Daily today. Your routine starts tomorrow morning, with your band''s practice in it.

Three choices end the chat:

- **Open my pillars.**
- **Add my practices:** opens your practices.
- **Ask for a live call:** a person goes through your plan with you, for ₹10,000. Nothing is charged yet. The team writes to you to set a time.

The next lesson covers what comes after: your plan, your circle, the Journal''s morning and evening cards, your monthly check and moving on.

## Coming back to the session

Open the session again and Bumling reads what is saved.

- **Not signed yet:** **Welcome back!** with **Carry on** or **Start again**.
- **Signed, with a pyramid still to build:** a button to build it.
- **All done:** **Change my deal**, **Start again** and **Do my monthly check**. With a band, the check shows only while it is due.

**Change my deal** changes only your deal: the days a week, the check-in time and what a short week costs. Your plan, your routine and its streak stay as they are. **Start again** asks it all again, and signing again starts your routine and its streak fresh. The short session also offers **Change my focus**, which keeps your deal and your routine.

## The short session

Everyone not on the pilot gets the short session. It asks how often a few everyday lines sound like you, then names the relationships that need work.

1. **What weighs on you.** Pick up to three, then tap **That''s it**, or tap **Nothing big right now**. Each choice points to one or two of your relationships.
2. **Sounds like you.** A few lines, one at a time, from Servitude at the base up to Faith. Mark each one **Often**, **Sometimes** or **Not really**, then tap **Next**. **Back** undoes one, and **Skip this one** leaves a line out. A thin bar shows how far along you are, with no count. On the first line for Love, Teachers or Faith, a link like **Love is not part of my life now** sets that one aside.
3. **What I hear.** Bumling shows your relationships pyramid, each bar with its state: **Needs work**, **Steady**, **Set aside** or **Not placed**. Each one that needs work gets a card with up to two of your lines, and the lowest comes first. Tap **Yes, that''s me**, or **Not quite** to change your marks. If you marked any line Often, the care line follows.
4. **What matters most.** Pick one of the five areas of life, then tap **Next**. Bumling suggests an order for all five, and **Change the order** puts them your way.
5. **Your days.** The same two days as above.
6. **Your plan.** Every relationship that needs work starts ticked. Untick any you want to leave for later, and keep at least one. Then your deal, and **Sign it as Asha**. The pyramid of the lowest one is built from its template, and the rest wait on your life map.

Here each relationship gets two points. Your **core** is where you usually live, most days. Your **floor** is where you drop under stress. Courage is the line that matters in the short session. Below it, fear, guilt or shame run the show. A relationship whose floor drops below Courage needs work. A line marked Often puts both points at that line''s feeling. Sometimes puts your floor there and keeps your core at Courage.

Want more detail? **Walk the whole map instead**, under the lines, takes the long way: sixteen feelings in three parts. For each one, tap the relationships where it shows up, then **That is my map**. A relationship placed at Inner light or higher gets three everyday examples, and two of the three must happen for that placement to stand.

The next lesson covers the short session''s life map and monthly check too.

## Clear my pillars

**Clear my pillars**, at the foot of Pillars, clears every pyramid and every task you haven''t ticked, after one question in a sheet. Its switch, **Also clear my strategy session**, takes your map, checks, routine, practices and contract too. Your xp, badges and the tasks you ticked stay. Each pillar''s page has **Clear this pyramid** for just that one.

> **Pro tip:** answer for a usual week, not your best one. A starting point that only shows good days can''t help you on bad ones.

## What emerges and what develops

Where you start is a starting point, not a grade. Over the weeks, your routine streak grows, your times move toward the ones you''d like, and your first pyramids fill with xp. Each month, a short check shows what moved. The real growth is quiet: getting stuck less often, and finding your way back sooner.

> **Result:** you know where you start, what you carry and what to work on first. You have a signed plan, a routine that moves toward the times you''d like, and your first pyramids.

## The bottom line

The strategy session finds where you start. The band finder asks a few kinds of question, each waiting for your **Next**. Then it shows where your answers point, and you say yes, pick the band close behind, or pick your own. The short session asks how a few lines sound and names what needs work. Either way, one tap signs your plan and builds your first pyramids.', 3, 1);
UPDATE learning_items SET module_title = 'Your plan, your circle and your monthly check', body = 'Signing your plan is day one. This lesson covers the weeks after it: where your plan lives, how you see yourself moving, and the short check that comes each month.

In this lesson you''ll learn:

- What Pillars shows once you have a band, and what each band''s state means.
- How your circle fills, and why it never goes down.
- What waits on **Your plan**.
- How the Journal''s morning and evening cards and **Your questions** work.
- How your monthly check shows what moved, and when it offers to move you on.
- Where the short session keeps your life map, and how its monthly check works.

The first part is for anyone with a band, from the band finder. The last part covers the short session.

## Pillars, once you have a band

Pillars opens with **Your seven pillars** and one line: "Where you are, and the way up." It fits on about two screens.

- **Your seven bands,** Faith at the top and Servitude at the base. Each one says its state in words: **You are here** for your band, **Alongside** for Yourself, **Next**, **Later**, and **Your base** for the bands below. After Faith, Love comes back as **The loop back**. A Love, Teachers or Faith you set aside says **Set aside**. Tap a band to open its pillar.
- **Two cards, Working on now and Alongside.** Each names the relationship, the line you picked as most like you, and its next task. Tap the task to open it on Daily. If your band''s pyramid isn''t built yet, **Build the Family pyramid** is the one solid button.
- **How you''re moving:** one line, like "In Family''s band, turning, for two checks.", and your circle.
- **Your plan:** a link to the page that holds the rest.

When your monthly check is due, its card sits above the bands. **Clear my pillars** waits quietly at the foot. With a band, the not to do list lives on Daily, and your patterns from Emerging live on Your plan.

## On each pillar''s page

Each pillar''s page says its state in one line, like "Working on now, Turning", "Your base" or "Next, after Family". Then comes its pyramid, then its 7RP reference.

On your band''s own page, a short pick sits just above the 7RP reference: three lines, each a way the shadow side shows up day to day. Tap the one most like you, then **That''s the one**. It counts toward your circle.

## Your circle

Your circle is the work you do while you are on a band. It has four quarters.

- **See it:** the session, and the line you pick on your band''s page.
- **Notice it:** days with a morning or evening card on Journal. Seven days fill it.
- **Practise it:** mornings with your routine done. Ten fill it.
- **Live it:** tasks you tick in your band''s relationship. Ten fill it.

It starts with a slice already filled, since the session counts toward See it. It fills as you go, it never goes down, and a missed day costs nothing. A quarter whose app you''ve hidden is left out, drawn dashed with a line like "Off while Journal is hidden". Your circle cheers you on, and it never blocks a move.

## Your plan

**Your plan**, linked from Pillars, holds the rest.

- **Your plan''s line**, each band''s state, and where you sit inside yours.
- **What you carry**, with "Lighter now" beside any line you stopped carrying at a check.
- **How you''ve moved:** each band check, newest first, with its day, its band and where you sat inside it. A move reads like "Family: from the shadow side to turning." or "Moved on from Family to Love." Checks from before the band finder show as the earlier way, and no move is counted across them.
- **Your routine, your practices and the contract,** with the day your monthly review falls.
- **Emerging,** your patterns.
- **Clear my pillars,** at the foot.

## Your day, with a band

Your band shows up quietly across the app.

- **Daily''s routine:** the morning holds your band''s practice, as a step named like "Family''s practice". Open your routine on Daily to read what it is and how to do it.
- **Daily''s By context sort** puts your band''s tasks first inside each priority, then Yourself''s. **Plan my week** brings them forward too.
- **Home:** one line in the daily brief, like "Family: tonight''s reflection is waiting. Your circle is half full." Tap it to open the Journal while a card waits, or Pillars after.

## The morning and evening cards

On Journal, under Gratitude for today, a card waits for you twice a day.

- **Morning,** until noon or until you answer: a prompt about your band, with three ways to practise it today. Tap one, then **Keep it**. Then, if you want, **Add a line** gives you a question to answer in a few words, and **Save my line**.
- **Evening,** from five in the afternoon: how today went. When you answered the morning card, it quotes you: "This morning you wrote: ''…''. How did it go?" Then three choices: the light side, the shadow side, or Neither. Tap one, then **Keep it**, and a short question follows.

Mornings are about your band. Evenings take turns between your band and Yourself. A tap never saves by itself, only the button does. Over a month, the evening card shows your own change, like how many evenings went the shadow''s way in week one, against week four. Its lines change as your marker moves. Every evening, a quiet **If today felt heavy** opens the care line. Family''s prompts about limits carry Family''s safety line beside them.

## Your questions

Under the cards, **Your questions** is a closed fold with five to seven questions for you. They come from your band, where you sit inside it, the lines you carry and the lines you picked as most like you. A line in your own words gets questions too. Tap **Write about this** to start a journal entry, with the question shown above it. The entry keeps which question it answers, never the question''s words.

The cards and your questions are private, like the journal, and they pay nothing. A life coach sees them only if you switch their table on for that coach. AI chat reads them only on a model that keeps nothing, and only when you switch them on.

> **Pro tip:** answer the evening card before bed, not the next day. The quote from your morning only works while the day is still fresh.

## Your monthly check

About thirty days after your session, your monthly check is due.

- **Halfway,** about fifteen days before, a note lands in your inbox: **Halfway to your monthly check**, with your circle in words.
- **On the day,** at nine in the morning, another: **Your monthly check is due**, with "A few quick picks, then see what changed." Home''s brief adds it, and Pillars shows its card above your bands. If you skip it, it stays due until you do it.

The check opens with "Time for your monthly check." and a line like "Last time: yellow." Then come the same kinds of question as the session, with each screen''s **Next**, from a second set of lines. The two sets take turns, so every second check repeats a set. Each line you carried last time comes back first, with **Yes, still** or **Lighter now**. Your own lines come back too, and you can add new ones, three at most in all.

Then the reveal:

- **The same band:** the reveal as you know it.
- **A lower band:** a line like "This time your picks lean to orange, Friends.", then "Seeing more of the shadow is part of the work." **Stay with Family** is the main button. **Move to orange, Friends** moves you, and your circle starts again with Friends. **Let me pick** is there too.
- **A higher band:** the same kind of line, with **Stay with Family** and **Let me pick**. You move up only by moving on, below.

Next, one pick says where you sit inside your band now. Then **What moved**: where you sat then and now; a line you picked the other way round from the same set, like "In March you picked ''…'' as most like you. Today, least."; the lines that feel lighter; and your circle. It ends with the day of your next check.

## Moving on

When your marker reads your band''s light side on two checks in a row, three weeks or more apart, Pillars offers: "Family looks steady now. Move on to Love?"

- **Yes, move me on:** a short celebration and a note. Family becomes your base, Love opens, and Yourself stays alongside. Then you pick where you sit inside Love.
- **Stay here a while:** nothing changes. A later check can offer it again.

Your circle never blocks a move. If it isn''t full, the offer says what is left, and you decide. After Yourself comes Teachers. After Faith comes the loop back to Love, a gentle stage that brings it all together. A Love, Teachers or Faith you set aside is passed over. Nothing changes your band without your yes, and no pace is promised.

## The short session: your life map

Without a band, everything the short session found is kept on Pillars, under the pillar list, as **Your life map**. The line under its title says when your session was, and when you last checked. Its buttons sit at the top:

- **Do your monthly check:** while it is due, Pillars shows it above your pillar cards instead.
- **Run the session again** and **Walk the whole map**.
- **Build the pillars for your focus:** shows while a focus pillar has no pyramid yet. Each one''s guide asks three short questions, then its pyramid is built.

Then these parts, top down:

- **Where you are now:** a card for each relationship that needs work, with where it is, its next step up in its own words, and the way there through its own pyramid. Tap the task to open it on Daily. Under the cards, plain lines name the rest. Then **Your five areas today**, each with its rank and the main reason, opening the app that looks after it.
- **How you have moved:** after one check, a line says when your next one is due. From the second, every move, newest first, with its date: **Up**, **Above Courage**, **Easier**, **Harder**, or plainly **Down**. Small charts show each relationship and each area check by check.
- **Where each one sits:** a closed fold with a bar from floor to core for each relationship.
- **What you filled:** your answers, as you gave them, each group in a closed fold. **Name what holds you back** sits inside What gets in the way.
- **The rest:** **Part of your life?** to set Love, Teachers or Faith aside, **The whole map**, **Your routine** (change any time right there), **Your practices** with **Save my practices**, and **The contract**, with your deal, your routine streak and your next review.

Each pillar card shows its line from floor to core. A pillar''s page says where it sits, with one quiet line naming its next step up and its last move.

## The short session: your monthly check

About thirty days after your session, a note lands in your inbox that morning: **Your monthly check is due**. Home''s brief adds it, and Pillars shows **Do your monthly check** above your pillar cards. You can start it early from your life map.

It asks the same few quick taps: what weighs on you, the same lines with **Last time: Often** under each one you marked before, and what matters most, with **Your pick last time.** marked. Then Bumling shows **What moved**. Each relationship that moved up also gets a note in your inbox, and a move down never sends one. While a relationship is still below Courage, the lines can''t tell how far it moved, so it never shows a step up there.

When a focus pillar holds at Courage or above, even under stress, on two checks in a row, at least three weeks apart, you can move on. One good month can be luck, and two in a row means it holds. Bumling names the next relationship that needs work, with **Build the Friends pyramid**, **Add Friends to my focus** or **Not now**. A card then sets your focus for the month: tick the pillars to keep working on, then tap **Work on these**.

## What emerges and what develops

Month by month, your plan gets a history. Your circle fills, your marker moves, and each check shows what moved, in your own picks. The lines you carry get lighter, or you notice they don''t, which counts too. When a band holds on its light side, you move on, and the band you leave becomes part of your base.

> **Result:** you know where your plan lives, what your circle counts, how the morning and evening cards and your questions work, and what your monthly check does. You know when you''ll be offered to move on, and that the choice is always yours.

## The bottom line

Pillars shows where you are and the way up. Your circle fills with what you do, and never goes down. Twice a day, the Journal asks one small question about your band. Each month, a short check shows what moved, and when your band holds on its light side, you can move on, on your yes.', sequence = 4 WHERE id = 'prog-onboarding-l21' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l21', 'prog-onboarding', 'Your plan, your circle and your monthly check', 'lesson', NULL, 'Signing your plan is day one. This lesson covers the weeks after it: where your plan lives, how you see yourself moving, and the short check that comes each month.

In this lesson you''ll learn:

- What Pillars shows once you have a band, and what each band''s state means.
- How your circle fills, and why it never goes down.
- What waits on **Your plan**.
- How the Journal''s morning and evening cards and **Your questions** work.
- How your monthly check shows what moved, and when it offers to move you on.
- Where the short session keeps your life map, and how its monthly check works.

The first part is for anyone with a band, from the band finder. The last part covers the short session.

## Pillars, once you have a band

Pillars opens with **Your seven pillars** and one line: "Where you are, and the way up." It fits on about two screens.

- **Your seven bands,** Faith at the top and Servitude at the base. Each one says its state in words: **You are here** for your band, **Alongside** for Yourself, **Next**, **Later**, and **Your base** for the bands below. After Faith, Love comes back as **The loop back**. A Love, Teachers or Faith you set aside says **Set aside**. Tap a band to open its pillar.
- **Two cards, Working on now and Alongside.** Each names the relationship, the line you picked as most like you, and its next task. Tap the task to open it on Daily. If your band''s pyramid isn''t built yet, **Build the Family pyramid** is the one solid button.
- **How you''re moving:** one line, like "In Family''s band, turning, for two checks.", and your circle.
- **Your plan:** a link to the page that holds the rest.

When your monthly check is due, its card sits above the bands. **Clear my pillars** waits quietly at the foot. With a band, the not to do list lives on Daily, and your patterns from Emerging live on Your plan.

## On each pillar''s page

Each pillar''s page says its state in one line, like "Working on now, Turning", "Your base" or "Next, after Family". Then comes its pyramid, then its 7RP reference.

On your band''s own page, a short pick sits just above the 7RP reference: three lines, each a way the shadow side shows up day to day. Tap the one most like you, then **That''s the one**. It counts toward your circle.

## Your circle

Your circle is the work you do while you are on a band. It has four quarters.

- **See it:** the session, and the line you pick on your band''s page.
- **Notice it:** days with a morning or evening card on Journal. Seven days fill it.
- **Practise it:** mornings with your routine done. Ten fill it.
- **Live it:** tasks you tick in your band''s relationship. Ten fill it.

It starts with a slice already filled, since the session counts toward See it. It fills as you go, it never goes down, and a missed day costs nothing. A quarter whose app you''ve hidden is left out, drawn dashed with a line like "Off while Journal is hidden". Your circle cheers you on, and it never blocks a move.

## Your plan

**Your plan**, linked from Pillars, holds the rest.

- **Your plan''s line**, each band''s state, and where you sit inside yours.
- **What you carry**, with "Lighter now" beside any line you stopped carrying at a check.
- **How you''ve moved:** each band check, newest first, with its day, its band and where you sat inside it. A move reads like "Family: from the shadow side to turning." or "Moved on from Family to Love." Checks from before the band finder show as the earlier way, and no move is counted across them.
- **Your routine, your practices and the contract,** with the day your monthly review falls.
- **Emerging,** your patterns.
- **Clear my pillars,** at the foot.

## Your day, with a band

Your band shows up quietly across the app.

- **Daily''s routine:** the morning holds your band''s practice, as a step named like "Family''s practice". Open your routine on Daily to read what it is and how to do it.
- **Daily''s By context sort** puts your band''s tasks first inside each priority, then Yourself''s. **Plan my week** brings them forward too.
- **Home:** one line in the daily brief, like "Family: tonight''s reflection is waiting. Your circle is half full." Tap it to open the Journal while a card waits, or Pillars after.

## The morning and evening cards

On Journal, under Gratitude for today, a card waits for you twice a day.

- **Morning,** until noon or until you answer: a prompt about your band, with three ways to practise it today. Tap one, then **Keep it**. Then, if you want, **Add a line** gives you a question to answer in a few words, and **Save my line**.
- **Evening,** from five in the afternoon: how today went. When you answered the morning card, it quotes you: "This morning you wrote: ''…''. How did it go?" Then three choices: the light side, the shadow side, or Neither. Tap one, then **Keep it**, and a short question follows.

Mornings are about your band. Evenings take turns between your band and Yourself. A tap never saves by itself, only the button does. Over a month, the evening card shows your own change, like how many evenings went the shadow''s way in week one, against week four. Its lines change as your marker moves. Every evening, a quiet **If today felt heavy** opens the care line. Family''s prompts about limits carry Family''s safety line beside them.

## Your questions

Under the cards, **Your questions** is a closed fold with five to seven questions for you. They come from your band, where you sit inside it, the lines you carry and the lines you picked as most like you. A line in your own words gets questions too. Tap **Write about this** to start a journal entry, with the question shown above it. The entry keeps which question it answers, never the question''s words.

The cards and your questions are private, like the journal, and they pay nothing. A life coach sees them only if you switch their table on for that coach. AI chat reads them only on a model that keeps nothing, and only when you switch them on.

> **Pro tip:** answer the evening card before bed, not the next day. The quote from your morning only works while the day is still fresh.

## Your monthly check

About thirty days after your session, your monthly check is due.

- **Halfway,** about fifteen days before, a note lands in your inbox: **Halfway to your monthly check**, with your circle in words.
- **On the day,** at nine in the morning, another: **Your monthly check is due**, with "A few quick picks, then see what changed." Home''s brief adds it, and Pillars shows its card above your bands. If you skip it, it stays due until you do it.

The check opens with "Time for your monthly check." and a line like "Last time: yellow." Then come the same kinds of question as the session, with each screen''s **Next**, from a second set of lines. The two sets take turns, so every second check repeats a set. Each line you carried last time comes back first, with **Yes, still** or **Lighter now**. Your own lines come back too, and you can add new ones, three at most in all.

Then the reveal:

- **The same band:** the reveal as you know it.
- **A lower band:** a line like "This time your picks lean to orange, Friends.", then "Seeing more of the shadow is part of the work." **Stay with Family** is the main button. **Move to orange, Friends** moves you, and your circle starts again with Friends. **Let me pick** is there too.
- **A higher band:** the same kind of line, with **Stay with Family** and **Let me pick**. You move up only by moving on, below.

Next, one pick says where you sit inside your band now. Then **What moved**: where you sat then and now; a line you picked the other way round from the same set, like "In March you picked ''…'' as most like you. Today, least."; the lines that feel lighter; and your circle. It ends with the day of your next check.

## Moving on

When your marker reads your band''s light side on two checks in a row, three weeks or more apart, Pillars offers: "Family looks steady now. Move on to Love?"

- **Yes, move me on:** a short celebration and a note. Family becomes your base, Love opens, and Yourself stays alongside. Then you pick where you sit inside Love.
- **Stay here a while:** nothing changes. A later check can offer it again.

Your circle never blocks a move. If it isn''t full, the offer says what is left, and you decide. After Yourself comes Teachers. After Faith comes the loop back to Love, a gentle stage that brings it all together. A Love, Teachers or Faith you set aside is passed over. Nothing changes your band without your yes, and no pace is promised.

## The short session: your life map

Without a band, everything the short session found is kept on Pillars, under the pillar list, as **Your life map**. The line under its title says when your session was, and when you last checked. Its buttons sit at the top:

- **Do your monthly check:** while it is due, Pillars shows it above your pillar cards instead.
- **Run the session again** and **Walk the whole map**.
- **Build the pillars for your focus:** shows while a focus pillar has no pyramid yet. Each one''s guide asks three short questions, then its pyramid is built.

Then these parts, top down:

- **Where you are now:** a card for each relationship that needs work, with where it is, its next step up in its own words, and the way there through its own pyramid. Tap the task to open it on Daily. Under the cards, plain lines name the rest. Then **Your five areas today**, each with its rank and the main reason, opening the app that looks after it.
- **How you have moved:** after one check, a line says when your next one is due. From the second, every move, newest first, with its date: **Up**, **Above Courage**, **Easier**, **Harder**, or plainly **Down**. Small charts show each relationship and each area check by check.
- **Where each one sits:** a closed fold with a bar from floor to core for each relationship.
- **What you filled:** your answers, as you gave them, each group in a closed fold. **Name what holds you back** sits inside What gets in the way.
- **The rest:** **Part of your life?** to set Love, Teachers or Faith aside, **The whole map**, **Your routine** (change any time right there), **Your practices** with **Save my practices**, and **The contract**, with your deal, your routine streak and your next review.

Each pillar card shows its line from floor to core. A pillar''s page says where it sits, with one quiet line naming its next step up and its last move.

## The short session: your monthly check

About thirty days after your session, a note lands in your inbox that morning: **Your monthly check is due**. Home''s brief adds it, and Pillars shows **Do your monthly check** above your pillar cards. You can start it early from your life map.

It asks the same few quick taps: what weighs on you, the same lines with **Last time: Often** under each one you marked before, and what matters most, with **Your pick last time.** marked. Then Bumling shows **What moved**. Each relationship that moved up also gets a note in your inbox, and a move down never sends one. While a relationship is still below Courage, the lines can''t tell how far it moved, so it never shows a step up there.

When a focus pillar holds at Courage or above, even under stress, on two checks in a row, at least three weeks apart, you can move on. One good month can be luck, and two in a row means it holds. Bumling names the next relationship that needs work, with **Build the Friends pyramid**, **Add Friends to my focus** or **Not now**. A card then sets your focus for the month: tick the pillars to keep working on, then tap **Work on these**.

## What emerges and what develops

Month by month, your plan gets a history. Your circle fills, your marker moves, and each check shows what moved, in your own picks. The lines you carry get lighter, or you notice they don''t, which counts too. When a band holds on its light side, you move on, and the band you leave becomes part of your base.

> **Result:** you know where your plan lives, what your circle counts, how the morning and evening cards and your questions work, and what your monthly check does. You know when you''ll be offered to move on, and that the choice is always yours.

## The bottom line

Pillars shows where you are and the way up. Your circle fills with what you do, and never goes down. Twice a day, the Journal asks one small question about your band. Each month, a short check shows what moved, and when your band holds on its light side, you can move on, on your yes.', 4, 1);
UPDATE learning_items SET module_title = 'Daily, part one: tasks and your week', body = 'Your pillars say why. Daily says what, today. It is where your plan turns into ticks. This lesson covers the top of Daily and your tasks. The next one covers habits, the not to do list, reminders and your routine.

In this lesson you''ll learn:

- How to check in and do your small act.
- How to plan a task with a do date, a due date, a priority and an area of life.
- How to sort the list, add a task, and use the month calendar.
- How the Brain dump holds a task before you know where it belongs.
- How Done tasks lets you look back at every task you ticked.
- How Plan my week spreads your tasks so no day is too full, and gives each one a block.

## The top of Daily

Daily opens with **Show up**. Tap **I showed up today** to check in. It pays 10 xp and 10 points and keeps your streak going. Every seventh day in a row pays 50 bonus points. Once you tap it, the row reads "Checked in, day" and your streak count.

Next is your guide''s small act for today, like "Dew''s small act for today". It is one two-minute thing for your weakest pillar, and it pays 15 xp.

## Your tasks

Under **Tasks** you see what is open for today, from the pillars you set up. Three tabs sit over the list, each with its count:

- **Today:** what is set for today. Six show at a time. The rest wait in a fold that says how many, like **8 more waiting**.
- **Past due:** open tasks from days gone by, oldest first, ten a page. Tick one, or give it a new day with **Plan my week**.
- **Upcoming:** what is set for later, soonest first, ten a page, with the day over each run. One with a do date waits for its day.

Tap the box at a task''s left to tick it. It pays 20 xp and sends a ripple up its pyramid.

Your first three ticks have no wait. After that, a task must be ten minutes old, and ten minutes after your last tick. So you do the thing first, then tick it. Up to six tasks a day pay xp. The rest still count as done.

## Planning a task

Tap the task itself, or the small pencil at its top right. Its plan opens right under it. The first field, **Task**, is its name, so you can change the words right there.

1. **Do on:** the do date, the day you will do it. The task shows on Daily from that day, and cannot be ticked before. **Today**, **Tomorrow** and **Next week** are quick picks.
2. **Due by:** the deadline. After it the task shows Overdue, but you can still tick it.
3. **Priority:** P0 Do now, P1 Important, P2 Normal or P3 Whenever. It helps you choose and sort. It never changes what a tick pays.
4. **Area of life:** No area, or Physical, Financial, Mental, Emotional or Spiritual. The task wears that tag, and a tick counts toward that area in Life.
5. **Time block:** leave it on By its time, or pick a block of your day, like Deep work. Part three of Daily covers blocks.
6. **Time** and **Minutes:** when you will do it, and how long it should take. Quick picks run from 15 minutes to an hour and a half.
7. **Subtasks:** small steps inside the task, up to twenty. They pay nothing and never stop you ticking the task.

Tap **Save plan**. Once a task has minutes, **Start focus** opens Mindfulness with the task picked and the timer set to that length. **Delete task**, at the foot of the plan, asks for a second tap: it turns red and reads **Tap again to delete**.

> **Pro tip:** the do date and the due date are not the same thing. The do date is when you will work on it. The due date is when it must be done. The do date can never come after the due date.

## Sorting the list

- **Kind of day:** a dropdown that starts on **Follow your week**, with the day template your week gives today, like Everyday. Pick another, like Deep work day, Family day or Low energy day, to change today only. Your kind of day is a day template. Part three of Daily covers them.
- **Area:** shows once a task has an area. Pick one area, every area, or No area.
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 on top. Inside each priority, it puts first the pillar your day template leads with, then its second, then the focus pillars from your strategy session. Once you have a band, your band''s tasks come first inside each priority, then Yourself''s, then the rest as before. **Past due** keeps its own sort.
- **By time block** and **By area** show your tasks in coloured boxes you can open and fold, with P0 first in each box.
- **View:** the eye at the end of the row. It hides parts of Daily you do not use, like **Habits** or **Month calendar**, on every device. A quiet line says how many are hidden, with **Show all**.

## Place my day

Under **Your day**, a line says how many of today''s tasks with no block or time fit your blocks. **Place my day** gives each one a start in the block that fits, P0 first, never on top of a task that already has a time. Nothing is saved until you tap it. A task that repeats waits for a time from you, since its time would carry to the next ones.

## Adding a task

Under the list, open **Add a task**. Type the task, pick which project it holds up, and add it. A line under it says where it went. A task always hangs from a project, so it always has a reason.

## Brain dump

Some tasks come to you before you know where they belong. Right under **Add a task** is a line for them, **Brain dump**. Type a task and press Enter. It saves at once, and the line is ready for the next one. Paste a list, and each line becomes its own task, up to twenty at a time.

A dumped task has no pillar and no project yet. It waits in the **Brain dump** fold under the line, with the count beside it.

- **Tick the box** when it is done. It pays no xp, since xp belongs to a pillar. For about ten seconds, **Undo** brings it back.
- **Tap the task** to sort it. Pick a **Project** and, if you like, a **Do date**, then tap **Make it a task**. It takes the project''s pillar and becomes a task like any other. With no do date, it waits under Not scheduled yet.
- **The trash** removes it on a second tap.
- **Done**, a fold inside, holds the ones you ticked off. Each one stays for 90 days after you tick it off, then it is deleted. **Bring back** puts one back to sort, and then it stays.

Nothing picks a project for you. A dumped task stays out of the tabs above and sends no reminder. On Home, the Daily card shows **Brain dump** with how many wait to sort, and opens it here. In **All tables**, the Brain dump table sits under Daily.

## The lists below

- **Not scheduled yet:** tasks with no do date and no due date. They stay out of Tasks until you pick a day. Then they move up.
- **Done today:** what you ticked, struck through, with the time. It starts folded, with the day''s count beside it; tap it to open. Tap one to untick it. That takes back its xp. It shows ten at a time. Pick 25 or 50 under it, or go to the next page. **See all done tasks** sits under it, even on a day you have not ticked anything yet.
- **Hidden tasks:** tasks you hid from your lists. In a task''s plan, tap **Hide this task**, then **Until tomorrow** or **Until I unhide it**. A hidden task sends no reminder and keeps its days. It waits in this fold, last under Tasks, with **Unhide** under it. A tick there still counts.

## Done tasks

Done today shows only today. To look further back, tap **See all done tasks**. It opens **Done tasks**, a page of every task you ticked. A pillar''s page has the same link under its done tasks, and it opens on that pillar alone.

1. **Pick a period:** Day, Week, Month, Quarter, Half year, Year or **All time**. It starts on this week. The arrows step to the one before or after.
2. **The top card:** how many tasks you ticked, and the pillar you ticked most for. A period also shows the one before it.
3. **How it went:** the xp your ticks paid, how many you ticked by the due day, your P0 and P1 tasks, and your habit ticks. Bars show your ticks by pillar and by area of life.
4. **Look back:** how many tasks you marked For review, with **Show them**. While Reviews is on, a link opens that period''s review, like **Write your weekly review**.
5. **Tasks you ticked:** pick **By day**, **By pillar** or **By project**, and search by title. Filters for Pillar, Project, Priority, Area, Block and Sort sit under it. The chips Habit, For review, From pillar, From your coach and Remember narrow it more.

Tap a tag on a task to show only tasks with it, as on Daily. Ten show at a time. Each row has its time, its tags and the xp it paid. Only today''s ticks can be undone here, as in Done today.

> **Pro tip:** at the end of a week, open Done tasks before your weekly review. Seeing what you did makes the review easy to write.

## Close the unfinished

Things you left open tend to stay on your mind: a course you stopped, a talk you put off, a choice you keep turning over. Any task can be marked as one of three kinds. Tap the task and pick under **Bottleneck**:

- **Unfinished:** you started it and did not finish. Do you still want it enough to give it more time?
- **Unresolved:** it is with other people, like a talk to have or a fight. Have the talk, or decide to let it go.
- **Undecided:** a choice you keep thinking about. Get what you need to decide, or decide that you cannot yet.

Once it has a kind, the same panel offers three ways to end it, under **End it**. **Do it** puts it on today; tick it when it is done. **Give it a time and date** picks a day and a time, with a reminder. **Let it go** takes a second tap. It leaves your lists and reminders.

To see only these tasks, pick **Bottlenecks** in **Sort**, or tap **Close the unfinished** on Home, which shows while one of these is open. Each kind sits in its own coloured box with its question. Under the boxes, **Let go** lists what you let go, with **Bring back**. A kind is a tag like the area, and **By context** puts these tasks after every priority.

## The month calendar

Open **Month calendar** under your task list, right after **Your day**.

- Each day shows how many tasks are still to do, or a tick when all are done.
- Tap a day to see its tasks, tick them, or **Add a task on this day**.
- Each day wears a small mark in its kind of day''s colour. In the day''s sheet, **Kind of day** sets the kind for that date, past or future. **Follow your week** puts it back.
- A day gone by ends its sheet with **This day in your apps**: one card for each of your other apps, with what it held that day. Journal, Mood and Fitness open on that day.
- **Print this month** gives you a clean paper copy.

## Plan my week

Beside the Tasks heading sits **Plan my week**. It looks at your open tasks with no day and suggests a day for each, in the next seven days, and a time block too.

1. Set **Hours of planned work a day**. It starts at four.
2. Higher priority tasks are placed first, each on the lightest day it fits. After priority come tasks in your focus pillars, then tasks made from a pillar. A task placed for your focus says "in your focus", and one line under **Suggested days** names your focus pillars.
3. **Plan strength** says Strong, Fair or Light. Days with something planned, days that are not overloaded, and tasks with a length all help.
4. **Worth a look** lists anything to fix, like a heavy day, a block that is too full, or a task with no length. Each line has a **Fix**.
5. Each suggestion shows its block under the title, picked from the task''s area of life and pillar. A select beside it changes the block.
6. **Add your own** finds any open task by name and plans it here too.
7. The gear at the top opens **Time blocks**, where you shape your days.

When your Brain dump holds anything, **From your brain dump** comes first, with your newest dumped tasks. Pick a project for any you want to plan, and a day if you like. The rest stay on **Leave it in the dump**.

Nothing changes until you tap **Keep what fits**. It also makes each dumped task you gave a project into a task. **Skip them all** leaves your week as it was.

## Why it works this way

A list that grows forever stops being useful. Do dates keep today short. Due dates keep deadlines in view without holding you back. The wait between ticks keeps the xp honest.

## What emerges and what develops

After a few weeks, Daily starts to reflect you back. Your streak grows and your pillars level up. On Home, the daily brief notes when you ticked more than the week before, or when tasks run late.

What develops is a skill: planning a day you can actually finish. That small skill, kept up, is what moves the bigger things in your life.

> **Result:** you check in, do your small act, plan your tasks with clear dates, lay out a week that fits, and look back at what you did.

## The bottom line

Daily is three small things: check in, do the small act, tick a task. Give each task a do date, a priority and, if you like, an area. Let Plan my week spread the rest.', sequence = 5 WHERE id = 'prog-onboarding-l04' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l04', 'prog-onboarding', 'Daily, part one: tasks and your week', 'lesson', NULL, 'Your pillars say why. Daily says what, today. It is where your plan turns into ticks. This lesson covers the top of Daily and your tasks. The next one covers habits, the not to do list, reminders and your routine.

In this lesson you''ll learn:

- How to check in and do your small act.
- How to plan a task with a do date, a due date, a priority and an area of life.
- How to sort the list, add a task, and use the month calendar.
- How the Brain dump holds a task before you know where it belongs.
- How Done tasks lets you look back at every task you ticked.
- How Plan my week spreads your tasks so no day is too full, and gives each one a block.

## The top of Daily

Daily opens with **Show up**. Tap **I showed up today** to check in. It pays 10 xp and 10 points and keeps your streak going. Every seventh day in a row pays 50 bonus points. Once you tap it, the row reads "Checked in, day" and your streak count.

Next is your guide''s small act for today, like "Dew''s small act for today". It is one two-minute thing for your weakest pillar, and it pays 15 xp.

## Your tasks

Under **Tasks** you see what is open for today, from the pillars you set up. Three tabs sit over the list, each with its count:

- **Today:** what is set for today. Six show at a time. The rest wait in a fold that says how many, like **8 more waiting**.
- **Past due:** open tasks from days gone by, oldest first, ten a page. Tick one, or give it a new day with **Plan my week**.
- **Upcoming:** what is set for later, soonest first, ten a page, with the day over each run. One with a do date waits for its day.

Tap the box at a task''s left to tick it. It pays 20 xp and sends a ripple up its pyramid.

Your first three ticks have no wait. After that, a task must be ten minutes old, and ten minutes after your last tick. So you do the thing first, then tick it. Up to six tasks a day pay xp. The rest still count as done.

## Planning a task

Tap the task itself, or the small pencil at its top right. Its plan opens right under it. The first field, **Task**, is its name, so you can change the words right there.

1. **Do on:** the do date, the day you will do it. The task shows on Daily from that day, and cannot be ticked before. **Today**, **Tomorrow** and **Next week** are quick picks.
2. **Due by:** the deadline. After it the task shows Overdue, but you can still tick it.
3. **Priority:** P0 Do now, P1 Important, P2 Normal or P3 Whenever. It helps you choose and sort. It never changes what a tick pays.
4. **Area of life:** No area, or Physical, Financial, Mental, Emotional or Spiritual. The task wears that tag, and a tick counts toward that area in Life.
5. **Time block:** leave it on By its time, or pick a block of your day, like Deep work. Part three of Daily covers blocks.
6. **Time** and **Minutes:** when you will do it, and how long it should take. Quick picks run from 15 minutes to an hour and a half.
7. **Subtasks:** small steps inside the task, up to twenty. They pay nothing and never stop you ticking the task.

Tap **Save plan**. Once a task has minutes, **Start focus** opens Mindfulness with the task picked and the timer set to that length. **Delete task**, at the foot of the plan, asks for a second tap: it turns red and reads **Tap again to delete**.

> **Pro tip:** the do date and the due date are not the same thing. The do date is when you will work on it. The due date is when it must be done. The do date can never come after the due date.

## Sorting the list

- **Kind of day:** a dropdown that starts on **Follow your week**, with the day template your week gives today, like Everyday. Pick another, like Deep work day, Family day or Low energy day, to change today only. Your kind of day is a day template. Part three of Daily covers them.
- **Area:** shows once a task has an area. Pick one area, every area, or No area.
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 on top. Inside each priority, it puts first the pillar your day template leads with, then its second, then the focus pillars from your strategy session. Once you have a band, your band''s tasks come first inside each priority, then Yourself''s, then the rest as before. **Past due** keeps its own sort.
- **By time block** and **By area** show your tasks in coloured boxes you can open and fold, with P0 first in each box.
- **View:** the eye at the end of the row. It hides parts of Daily you do not use, like **Habits** or **Month calendar**, on every device. A quiet line says how many are hidden, with **Show all**.

## Place my day

Under **Your day**, a line says how many of today''s tasks with no block or time fit your blocks. **Place my day** gives each one a start in the block that fits, P0 first, never on top of a task that already has a time. Nothing is saved until you tap it. A task that repeats waits for a time from you, since its time would carry to the next ones.

## Adding a task

Under the list, open **Add a task**. Type the task, pick which project it holds up, and add it. A line under it says where it went. A task always hangs from a project, so it always has a reason.

## Brain dump

Some tasks come to you before you know where they belong. Right under **Add a task** is a line for them, **Brain dump**. Type a task and press Enter. It saves at once, and the line is ready for the next one. Paste a list, and each line becomes its own task, up to twenty at a time.

A dumped task has no pillar and no project yet. It waits in the **Brain dump** fold under the line, with the count beside it.

- **Tick the box** when it is done. It pays no xp, since xp belongs to a pillar. For about ten seconds, **Undo** brings it back.
- **Tap the task** to sort it. Pick a **Project** and, if you like, a **Do date**, then tap **Make it a task**. It takes the project''s pillar and becomes a task like any other. With no do date, it waits under Not scheduled yet.
- **The trash** removes it on a second tap.
- **Done**, a fold inside, holds the ones you ticked off. Each one stays for 90 days after you tick it off, then it is deleted. **Bring back** puts one back to sort, and then it stays.

Nothing picks a project for you. A dumped task stays out of the tabs above and sends no reminder. On Home, the Daily card shows **Brain dump** with how many wait to sort, and opens it here. In **All tables**, the Brain dump table sits under Daily.

## The lists below

- **Not scheduled yet:** tasks with no do date and no due date. They stay out of Tasks until you pick a day. Then they move up.
- **Done today:** what you ticked, struck through, with the time. It starts folded, with the day''s count beside it; tap it to open. Tap one to untick it. That takes back its xp. It shows ten at a time. Pick 25 or 50 under it, or go to the next page. **See all done tasks** sits under it, even on a day you have not ticked anything yet.
- **Hidden tasks:** tasks you hid from your lists. In a task''s plan, tap **Hide this task**, then **Until tomorrow** or **Until I unhide it**. A hidden task sends no reminder and keeps its days. It waits in this fold, last under Tasks, with **Unhide** under it. A tick there still counts.

## Done tasks

Done today shows only today. To look further back, tap **See all done tasks**. It opens **Done tasks**, a page of every task you ticked. A pillar''s page has the same link under its done tasks, and it opens on that pillar alone.

1. **Pick a period:** Day, Week, Month, Quarter, Half year, Year or **All time**. It starts on this week. The arrows step to the one before or after.
2. **The top card:** how many tasks you ticked, and the pillar you ticked most for. A period also shows the one before it.
3. **How it went:** the xp your ticks paid, how many you ticked by the due day, your P0 and P1 tasks, and your habit ticks. Bars show your ticks by pillar and by area of life.
4. **Look back:** how many tasks you marked For review, with **Show them**. While Reviews is on, a link opens that period''s review, like **Write your weekly review**.
5. **Tasks you ticked:** pick **By day**, **By pillar** or **By project**, and search by title. Filters for Pillar, Project, Priority, Area, Block and Sort sit under it. The chips Habit, For review, From pillar, From your coach and Remember narrow it more.

Tap a tag on a task to show only tasks with it, as on Daily. Ten show at a time. Each row has its time, its tags and the xp it paid. Only today''s ticks can be undone here, as in Done today.

> **Pro tip:** at the end of a week, open Done tasks before your weekly review. Seeing what you did makes the review easy to write.

## Close the unfinished

Things you left open tend to stay on your mind: a course you stopped, a talk you put off, a choice you keep turning over. Any task can be marked as one of three kinds. Tap the task and pick under **Bottleneck**:

- **Unfinished:** you started it and did not finish. Do you still want it enough to give it more time?
- **Unresolved:** it is with other people, like a talk to have or a fight. Have the talk, or decide to let it go.
- **Undecided:** a choice you keep thinking about. Get what you need to decide, or decide that you cannot yet.

Once it has a kind, the same panel offers three ways to end it, under **End it**. **Do it** puts it on today; tick it when it is done. **Give it a time and date** picks a day and a time, with a reminder. **Let it go** takes a second tap. It leaves your lists and reminders.

To see only these tasks, pick **Bottlenecks** in **Sort**, or tap **Close the unfinished** on Home, which shows while one of these is open. Each kind sits in its own coloured box with its question. Under the boxes, **Let go** lists what you let go, with **Bring back**. A kind is a tag like the area, and **By context** puts these tasks after every priority.

## The month calendar

Open **Month calendar** under your task list, right after **Your day**.

- Each day shows how many tasks are still to do, or a tick when all are done.
- Tap a day to see its tasks, tick them, or **Add a task on this day**.
- Each day wears a small mark in its kind of day''s colour. In the day''s sheet, **Kind of day** sets the kind for that date, past or future. **Follow your week** puts it back.
- A day gone by ends its sheet with **This day in your apps**: one card for each of your other apps, with what it held that day. Journal, Mood and Fitness open on that day.
- **Print this month** gives you a clean paper copy.

## Plan my week

Beside the Tasks heading sits **Plan my week**. It looks at your open tasks with no day and suggests a day for each, in the next seven days, and a time block too.

1. Set **Hours of planned work a day**. It starts at four.
2. Higher priority tasks are placed first, each on the lightest day it fits. After priority come tasks in your focus pillars, then tasks made from a pillar. A task placed for your focus says "in your focus", and one line under **Suggested days** names your focus pillars.
3. **Plan strength** says Strong, Fair or Light. Days with something planned, days that are not overloaded, and tasks with a length all help.
4. **Worth a look** lists anything to fix, like a heavy day, a block that is too full, or a task with no length. Each line has a **Fix**.
5. Each suggestion shows its block under the title, picked from the task''s area of life and pillar. A select beside it changes the block.
6. **Add your own** finds any open task by name and plans it here too.
7. The gear at the top opens **Time blocks**, where you shape your days.

When your Brain dump holds anything, **From your brain dump** comes first, with your newest dumped tasks. Pick a project for any you want to plan, and a day if you like. The rest stay on **Leave it in the dump**.

Nothing changes until you tap **Keep what fits**. It also makes each dumped task you gave a project into a task. **Skip them all** leaves your week as it was.

## Why it works this way

A list that grows forever stops being useful. Do dates keep today short. Due dates keep deadlines in view without holding you back. The wait between ticks keeps the xp honest.

## What emerges and what develops

After a few weeks, Daily starts to reflect you back. Your streak grows and your pillars level up. On Home, the daily brief notes when you ticked more than the week before, or when tasks run late.

What develops is a skill: planning a day you can actually finish. That small skill, kept up, is what moves the bigger things in your life.

> **Result:** you check in, do your small act, plan your tasks with clear dates, lay out a week that fits, and look back at what you did.

## The bottom line

Daily is three small things: check in, do the small act, tick a task. Give each task a do date, a priority and, if you like, an area. Let Plan my week spread the rest.', 5, 1);
UPDATE learning_items SET module_title = 'Daily, part two: habits, reminders and your routine', body = 'A good day is what you do again and again, and what you stay away from. This lesson covers the parts of Daily that work across many days: repeats and habits, the not to do list, Remember, water and reminders, and your routine. It also shows the cards that lead to your other apps.

In this lesson you''ll learn:

- How to make a task repeat, and when it counts as a habit.
- How the not to do list and its streaks work.
- How Today in your apps shows the rest of your day.
- How Remember and your own reminders reach you, and how your Inbox works.
- How your morning routine fits under Show up.

## Making a task repeat

Tap a task to open its plan. Under **Repeat**, pick Every day, Weekdays, Every week, Every month or Every year, or every two weeks, say. For a weekly task, pick the days. **Stop after** is an optional last day.

A repeat needs a do date or a due date to count from. When you tick the task, the next one appears by itself, with the same words, time and length. If you untick it, the new one goes away again.

A monthly task that starts on the 31st lands on the last day of a short month, then goes back to the 31st.

## Habits

While a repeat is set, the plan shows **Count it as a habit**. It is on to start, and the task wears the **Habit** tag. Turn it off if the task only comes back and is not really a habit, like paying a bill.

Further down Daily sits a section called **Habits**. Here the app sets a task you keep doing beside how those days went. It needs a few weeks of ticks, and enough days with the task and without it.

- If those days went clearly better, the task shows as a **Good habit**. You might see **Make it a habit**, which sets up a repeat.
- If they went clearly worse, it shows as a **Bad habit**. It can offer **Add to not to do**.
- If it is too soon to tell, it waits and keeps watching.

"Better" is read from your mood, sleep and stress, and from your other tasks and focus time, only from the apps you have on. The line always says things went together. It never says one caused the other.

> **Pro tip:** log your mood or sleep for a few weeks, even roughly. The more days you log, the sooner Habits can tell a good habit from a bad one.

## Not to do

The **Not to do** list holds the things you are staying away from, like "No phone in bed". You can keep up to seven.

1. Tap **Add one**, type it, and pick a pillar or leave it on Any pillar. Tap **Add**.
2. Each day, tick each one you kept. A kept day pays 5 xp and grows its streak.
3. The three-dot button opens the row in place. It shows your best run, **I slipped today** and **Remove from the list**.

A slip or a missed day starts the streak over. Forgot to mark yesterday? A quiet line under the list, **Yesterday: 2 not marked**, opens those items in place, each with **Kept** and **Slipped**. It works for yesterday only, never earlier. Removing an item asks first. The xp you earned stays. The same list shows on the Pillars tab, under your seven pillars, in a closed fold with how many you kept today.

## Today in your apps

Below Not to do and Habits sits **Today in your apps**. It has one small card for each app you have not hidden, Journal among them. Each card gives one fact about today, like "2 entries, 3 gratitude lines" or "Slept 7 h 30 m". Tap a card to open that app.

The cards show numbers and counts only, never words you wrote. If you do not want them, hide them with **View**, the eye beside the Tasks heading.

On a phone, Daily keeps it short. Today in your apps, the patterns and **Who you are becoming** wait together in one closed fold near the foot, **More for today**. Tap it to open them. A link to one of them opens the fold for you. A laptop shows them as before.

## Remember

In a task''s plan, **Remember** is a tag for things you want to keep in mind.

- **With a day:** one note lands in your inbox on that day, at the task''s time, or at 9:00 when it has none.
- **With no day:** the task waits in **To remember** on Daily, always in sight. Pick a day to move it into Tasks, with its inbox note.

## Your Inbox

Every note the app sends you lands in one place. Tap the bell at the top of the app to open it. It shows your unread count. On a phone it sits at the top right, beside the theme button. On a tablet or a laptop it sits at the top of the sidebar.

- **The tabs:** **Everything** holds it all. Each note also sits in one tab of its own: **Replies and mentions**, **Following**, **Reminders**, **Events**, **Friends**, **Work**, **Shop and money** or **School and coaching**. **Agency** shows while you use it.
- **Tap a note:** it opens the page and the section it is about.
- **Mark all read:** it marks every note in the tab you are on.
- **Archive read items:** it puts away what you have read. After you archive one note, **Undo** stays for a few seconds.
- **The date and time:** they sit at the bottom right of each card.

## Water and your reminders

On a phone or a tablet, Daily has a **Water and reminders** section. Tap **+ Glass** each time you drink. On a laptop, the same panel opens from a small bubble at the left of the screen.

Open it and you get one card with three round buttons: Water, Reminders and Settings.

- **Water:** a glass fills toward your daily goal. Pick an amount and add it, or undo the last one. Below it, the last seven days show which days met the goal.
- **Settings:** your daily goal and the size of your glass.
- **Reminders:** your own reminders, like "Stretch for five minutes". Each has a time and the days it repeats. You can keep up to twelve.

Water pays no xp. It is there to help you keep one simple goal. The app does not remind you to drink. If you want a nudge, add your own reminder.

## Your routine under Show up

If you did the strategy session, **Your routine** sits right under Show up. It starts folded, with today''s count of morning steps beside it. Tap it to open it.

- The dots show this week, and the line says how many days you kept against your deal.
- Open, it starts with this week''s times to wake up and for lights out. Under them are how last week went and your routine streak.
- Pick **Normal day** or **Exceptional day**, for days that do not follow the usual shape.
- Tick each morning step as you do it. Each one shows its minutes.
- Once you have a band, the morning holds your band''s practice too, a five-minute step named like "Family''s practice". Open your routine to read what the practice is and how to do it, right under its step. Tick it like any other step.
- Every other block, like work, people and lights out, is a tick row too, with its times. Tick it when you have done it.
- The day counts toward your deal once every morning step is ticked. The other blocks pay nothing and never change that count.

If you have not done the session yet, this spot offers **Run the strategy session** instead.

## Why it works this way

Willpower comes and goes. Repeats, reminders and streaks carry you on the days it is low. What you stay away from matters as much as what you do.

## What emerges and what develops

Over weeks, streaks build, and Habits starts to show which tasks lift your days. Each week you keep the deal, wake-up and lights out move thirty minutes toward the times you''d like, from your strategy session, until they get there. A short week leaves them where they are. What develops is a calmer default: you keep promises to yourself without having to think about it.

> **Result:** your good tasks repeat by themselves, the things you avoid have streaks, and reminders reach you at the right time.

## The bottom line

Make the tasks that matter repeat, keep a short not to do list, and let Remember and your reminders do the remembering. Then tick your morning routine and let the streaks grow.', sequence = 6 WHERE id = 'prog-onboarding-l05' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l05', 'prog-onboarding', 'Daily, part two: habits, reminders and your routine', 'lesson', NULL, 'A good day is what you do again and again, and what you stay away from. This lesson covers the parts of Daily that work across many days: repeats and habits, the not to do list, Remember, water and reminders, and your routine. It also shows the cards that lead to your other apps.

In this lesson you''ll learn:

- How to make a task repeat, and when it counts as a habit.
- How the not to do list and its streaks work.
- How Today in your apps shows the rest of your day.
- How Remember and your own reminders reach you, and how your Inbox works.
- How your morning routine fits under Show up.

## Making a task repeat

Tap a task to open its plan. Under **Repeat**, pick Every day, Weekdays, Every week, Every month or Every year, or every two weeks, say. For a weekly task, pick the days. **Stop after** is an optional last day.

A repeat needs a do date or a due date to count from. When you tick the task, the next one appears by itself, with the same words, time and length. If you untick it, the new one goes away again.

A monthly task that starts on the 31st lands on the last day of a short month, then goes back to the 31st.

## Habits

While a repeat is set, the plan shows **Count it as a habit**. It is on to start, and the task wears the **Habit** tag. Turn it off if the task only comes back and is not really a habit, like paying a bill.

Further down Daily sits a section called **Habits**. Here the app sets a task you keep doing beside how those days went. It needs a few weeks of ticks, and enough days with the task and without it.

- If those days went clearly better, the task shows as a **Good habit**. You might see **Make it a habit**, which sets up a repeat.
- If they went clearly worse, it shows as a **Bad habit**. It can offer **Add to not to do**.
- If it is too soon to tell, it waits and keeps watching.

"Better" is read from your mood, sleep and stress, and from your other tasks and focus time, only from the apps you have on. The line always says things went together. It never says one caused the other.

> **Pro tip:** log your mood or sleep for a few weeks, even roughly. The more days you log, the sooner Habits can tell a good habit from a bad one.

## Not to do

The **Not to do** list holds the things you are staying away from, like "No phone in bed". You can keep up to seven.

1. Tap **Add one**, type it, and pick a pillar or leave it on Any pillar. Tap **Add**.
2. Each day, tick each one you kept. A kept day pays 5 xp and grows its streak.
3. The three-dot button opens the row in place. It shows your best run, **I slipped today** and **Remove from the list**.

A slip or a missed day starts the streak over. Forgot to mark yesterday? A quiet line under the list, **Yesterday: 2 not marked**, opens those items in place, each with **Kept** and **Slipped**. It works for yesterday only, never earlier. Removing an item asks first. The xp you earned stays. The same list shows on the Pillars tab, under your seven pillars, in a closed fold with how many you kept today.

## Today in your apps

Below Not to do and Habits sits **Today in your apps**. It has one small card for each app you have not hidden, Journal among them. Each card gives one fact about today, like "2 entries, 3 gratitude lines" or "Slept 7 h 30 m". Tap a card to open that app.

The cards show numbers and counts only, never words you wrote. If you do not want them, hide them with **View**, the eye beside the Tasks heading.

On a phone, Daily keeps it short. Today in your apps, the patterns and **Who you are becoming** wait together in one closed fold near the foot, **More for today**. Tap it to open them. A link to one of them opens the fold for you. A laptop shows them as before.

## Remember

In a task''s plan, **Remember** is a tag for things you want to keep in mind.

- **With a day:** one note lands in your inbox on that day, at the task''s time, or at 9:00 when it has none.
- **With no day:** the task waits in **To remember** on Daily, always in sight. Pick a day to move it into Tasks, with its inbox note.

## Your Inbox

Every note the app sends you lands in one place. Tap the bell at the top of the app to open it. It shows your unread count. On a phone it sits at the top right, beside the theme button. On a tablet or a laptop it sits at the top of the sidebar.

- **The tabs:** **Everything** holds it all. Each note also sits in one tab of its own: **Replies and mentions**, **Following**, **Reminders**, **Events**, **Friends**, **Work**, **Shop and money** or **School and coaching**. **Agency** shows while you use it.
- **Tap a note:** it opens the page and the section it is about.
- **Mark all read:** it marks every note in the tab you are on.
- **Archive read items:** it puts away what you have read. After you archive one note, **Undo** stays for a few seconds.
- **The date and time:** they sit at the bottom right of each card.

## Water and your reminders

On a phone or a tablet, Daily has a **Water and reminders** section. Tap **+ Glass** each time you drink. On a laptop, the same panel opens from a small bubble at the left of the screen.

Open it and you get one card with three round buttons: Water, Reminders and Settings.

- **Water:** a glass fills toward your daily goal. Pick an amount and add it, or undo the last one. Below it, the last seven days show which days met the goal.
- **Settings:** your daily goal and the size of your glass.
- **Reminders:** your own reminders, like "Stretch for five minutes". Each has a time and the days it repeats. You can keep up to twelve.

Water pays no xp. It is there to help you keep one simple goal. The app does not remind you to drink. If you want a nudge, add your own reminder.

## Your routine under Show up

If you did the strategy session, **Your routine** sits right under Show up. It starts folded, with today''s count of morning steps beside it. Tap it to open it.

- The dots show this week, and the line says how many days you kept against your deal.
- Open, it starts with this week''s times to wake up and for lights out. Under them are how last week went and your routine streak.
- Pick **Normal day** or **Exceptional day**, for days that do not follow the usual shape.
- Tick each morning step as you do it. Each one shows its minutes.
- Once you have a band, the morning holds your band''s practice too, a five-minute step named like "Family''s practice". Open your routine to read what the practice is and how to do it, right under its step. Tick it like any other step.
- Every other block, like work, people and lights out, is a tick row too, with its times. Tick it when you have done it.
- The day counts toward your deal once every morning step is ticked. The other blocks pay nothing and never change that count.

If you have not done the session yet, this spot offers **Run the strategy session** instead.

## Why it works this way

Willpower comes and goes. Repeats, reminders and streaks carry you on the days it is low. What you stay away from matters as much as what you do.

## What emerges and what develops

Over weeks, streaks build, and Habits starts to show which tasks lift your days. Each week you keep the deal, wake-up and lights out move thirty minutes toward the times you''d like, from your strategy session, until they get there. A short week leaves them where they are. What develops is a calmer default: you keep promises to yourself without having to think about it.

> **Result:** your good tasks repeat by themselves, the things you avoid have streaks, and reminders reach you at the right time.

## The bottom line

Make the tasks that matter repeat, keep a short not to do list, and let Remember and your reminders do the remembering. Then tick your morning routine and let the streaks grow.', 6, 1);
UPDATE learning_items SET module_title = 'Daily, part three: time blocks and the shape of your day', body = 'A list of tasks says what to do. It does not say when. Time blocks give your day a shape, so each task has a place to land. This lesson covers blocks, day templates, your usual week, and how tasks fall into blocks.

In this lesson you''ll learn:

- What a time block is, and how to make one in your own colour.
- How a day template sets your kind of day.
- How your usual week works, and how to change just one day.
- How tasks fall into blocks, and how to see them in coloured boxes on Daily.
- How Plan my week suggests a block for each task.

## Where to find it

On Daily, tap **Time blocks** beside the Tasks heading. The same page opens from the gear at the top of Plan my week, and from **Edit kind of day** on a day of the month calendar. It is part of Daily, so it is always on. Nothing on it costs points or credits.

## Blocks

A time block is a named stretch of your day, like Deep work or Sleep. Each block has:

- **A name**, like Deep work.
- **A tag**, a word or two that groups blocks, like Focus, Admin, Self care or Recovery. You can type your own.
- **A colour.** Its boxes and bands on Daily wear it.
- **An area of life and a pillar**, if you like. They help the app suggest a block for a task.

You start with 18 blocks. Ten of them make up a normal day, from Morning hygiene at 7 am to Sleep at 11 pm. Eight more are used by some of the day templates: Travel, Family time, Date, Reflection, and four for making content, Shoot, Edit, Plan and prep, and Post. You can keep up to 24.

Under **Blocks**, tap a block to change it, then tap **Save**. **Add a block** makes a new one. **Arrange** lets you change their order. To delete a block, open it and tap the bin beside **Save**. It asks first. Your tasks stay; they just lose that block.

## Your own colour

The colour row holds eleven colours round a wheel, from amber to lime. The last button, with a pipette, is your own colour.

1. Tap the pipette. A small card opens just under it.
2. Type a hex code like 1E90FF, or a colour name like teal. A dot shows how it looks.
3. Tap the tick. The button now wears your colour, and so does the block.

Tap the pipette again any time to change it.

## Day templates: your kind of day

A day template lays your blocks on the clock. Deep work from 10 am to 1 pm, Recovery from 1 pm to 3 pm, and so on. It also names the pillar that leads the day, and a second one.

A day template is your kind of day. You start with 17, like Everyday, Deep work day, Family day, Recovery day, Low energy day and Travel day. Each one is a starting point. Change anything.

Three of them are for making content: **Edit day**, **Shoot day** and **Plan and post day**. You make, edit and post on different days. On a day set to one of them, Daily shows a short list of steps inside each of its content blocks, like "Write the shot list" and "Charge every battery". The list is there to read, not to tick. **Add to my tasks** under it makes one task for that block, on that day, with the steps as its subtasks. Pick the project it goes under once; the app remembers your pick.

Tap a template under **Day templates** to open it.

1. Change its name, **Pillar that leads**, **Second pillar** and **Colour**, the same picker as a block''s.
2. Each slot is a block with a start and an end. An end before the start runs past midnight, like Sleep from 11 pm to 7 am.
3. Slots can never overlap. A gap is fine and shows as free time.
4. Tap **Save**, or **Save as new** to keep a copy.

The three dots hold **Make it the default**, **Copy** and **Delete**. You can keep up to 24 templates. Your default cannot be deleted until another one is the default.

> **Pro tip:** do not build a perfect week on day one. Use Everyday for a week. Then change only the block that kept going wrong.

## Your usual week, and one-day changes

Every day starts on your default template, **Everyday**. Under **Your usual week**, open **Set each weekday** to give a weekday its own template. Say Sunday is Family day. Each change saves at once.

Some days do not fit the pattern. A trip, a sick day, a launch. Change just that day, and your week stays as it was:

- **On Daily**, the **Kind of day** dropdown starts on **Follow your week**. Pick another template, and it is for that date only.
- **In the month calendar on Daily**, each day shows the colour of its kind. Tap a day, past or future, and pick its **Kind of day** in the sheet. **Follow your week** clears it. The sheet also says whether the day was set for this day only or comes from your usual week.
- **On the Time blocks page**, tap a day under **This week**. You see its blocks in order, with the free time between. Its **Kind of day** works the same way. A changed day wears a **Changed** tag.
- **Use it on more days** puts that template on other weekdays. Pick **Every week** to change your pattern, or **This week only** for just those dates. Then tap the **Apply** button, which says how many days.

Pick **Follow your week** again to undo a one-day change.

**This month** on the Time blocks page counts how many days of each kind you have had so far this month. Days on Everyday are not counted.

## How tasks fall into blocks

A task finds its block in one of four ways.

1. **You pick it.** In a task''s plan, the **Time block** select lists the blocks of that day first, then your other blocks.
2. **By its time.** Leave it on **By its time**, and a task at 11 am sits in the block that covers 11 am.
3. **Plan my week suggests one**, from the task''s area of life and pillar.
4. **Daily suggests one.** A task with no block and no time shows inside the block that fits, until you say.

## Seeing your day in blocks

On Daily, **Sort** now has six choices: Day, Priority, Due date, By context, By time block and By area.

- **By time block** shows your tasks in coloured boxes, one per block, in clock order. Each box shows its times and a count, like "3 tasks · 1 h 30 of 3 h". A task with no block and no time shows as **Suggested** inside the block that fits, with **Keep here**. Nothing is saved until you tap. It never suggests your night''s sleep, a full block or a block already over. Tasks with no block sit in **No block yet**.
- **A task in the wrong block:** a timed task in a block meant for something else gets one quiet line, with **Move it** or **Keep here**. The task''s form says the same under its time.
- **By area** shows a box for each area of life that has tasks, in the order physical, financial, mental, emotional and spiritual. Tasks with no area sit in **No area**.
- Inside every box, P0 comes first.
- Tap a box to fold it. **Open all** and **Fold all** sit above them.
- These two views show up to 60 tasks, not six, so you can see the whole day.

**By context** reads the pillar your day template leads with. On a Family day, family tasks come first inside each priority, and your focus pillars come right after the day''s own. On a day that follows your default, the list sorts by day, unless you pick another sort.

Just above the list, **Your day** is a fold that shows each block as a band, with its tasks inside. It says how much room is left, like "45 min free", or "Over by 30 min" when you planned too much. A line like **3 tasks have no time or block yet** opens those tasks, each with a block picker.

## Plan my week suggests a block

Plan my week now gives each task a day and a block. It leans on the block''s area and pillar:

- A task in the financial area goes to a financial block, like Deep work or Busy work. A task with no area goes by its pillar.
- P0 and P1 tasks lean to a block tagged Focus. P2 and P3 tasks lean to the others.
- A block with room left wins over a full one.

Each suggestion shows its block under the title, with a select to change it. **Worth a look** adds two new lines. One says when a block is too full, like "Deep work on Tue holds 4h 30m of 3h." The other says when a Focus block is empty, and its **Fix** lets you drop a task in. Nothing changes until you tap **Keep what fits**.

## Why it works this way

A day has only so many hours. When you see the day as blocks, you see the room before you fill it. A day template saves you from planning the same shape again and again. And a one-day change means a bad day never breaks your week.

## What emerges and what develops

After a few weeks, Emerging on Daily starts to read your blocks back to you. It may say "You ticked 14 of 20 Deep work tasks inside the block." It also sets the tasks you tick on one kind of day beside your other days.

**Your kinds of day** shows your last four weeks by kind, each in its own colour, and how each kind went beside your other days: tasks ticked, and focus minutes and mood while those apps are on. A day counts as the kind you set for it, else the one your week gives it. Days on Everyday count as no kind. You see it on Daily, on the Time blocks page, under Emerging and on Reviews. Each line says what went together, never what caused what.

What develops is a sense of your own rhythm. You learn which hours are for deep work and which are for rest, and you plan around them.

> **Result:** your day has a shape. Each weekday has its kind of day, one-off days are easy to change, and your tasks fall into the blocks where they fit.

## The bottom line

Blocks are the parts of your day. A day template puts them on the clock and is your kind of day. Your usual week picks one for each weekday, and one date can change without touching the rest. Let tasks fall into blocks, and sort By time block to see where your day goes.', sequence = 7 WHERE id = 'prog-onboarding-l18' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l18', 'prog-onboarding', 'Daily, part three: time blocks and the shape of your day', 'lesson', NULL, 'A list of tasks says what to do. It does not say when. Time blocks give your day a shape, so each task has a place to land. This lesson covers blocks, day templates, your usual week, and how tasks fall into blocks.

In this lesson you''ll learn:

- What a time block is, and how to make one in your own colour.
- How a day template sets your kind of day.
- How your usual week works, and how to change just one day.
- How tasks fall into blocks, and how to see them in coloured boxes on Daily.
- How Plan my week suggests a block for each task.

## Where to find it

On Daily, tap **Time blocks** beside the Tasks heading. The same page opens from the gear at the top of Plan my week, and from **Edit kind of day** on a day of the month calendar. It is part of Daily, so it is always on. Nothing on it costs points or credits.

## Blocks

A time block is a named stretch of your day, like Deep work or Sleep. Each block has:

- **A name**, like Deep work.
- **A tag**, a word or two that groups blocks, like Focus, Admin, Self care or Recovery. You can type your own.
- **A colour.** Its boxes and bands on Daily wear it.
- **An area of life and a pillar**, if you like. They help the app suggest a block for a task.

You start with 18 blocks. Ten of them make up a normal day, from Morning hygiene at 7 am to Sleep at 11 pm. Eight more are used by some of the day templates: Travel, Family time, Date, Reflection, and four for making content, Shoot, Edit, Plan and prep, and Post. You can keep up to 24.

Under **Blocks**, tap a block to change it, then tap **Save**. **Add a block** makes a new one. **Arrange** lets you change their order. To delete a block, open it and tap the bin beside **Save**. It asks first. Your tasks stay; they just lose that block.

## Your own colour

The colour row holds eleven colours round a wheel, from amber to lime. The last button, with a pipette, is your own colour.

1. Tap the pipette. A small card opens just under it.
2. Type a hex code like 1E90FF, or a colour name like teal. A dot shows how it looks.
3. Tap the tick. The button now wears your colour, and so does the block.

Tap the pipette again any time to change it.

## Day templates: your kind of day

A day template lays your blocks on the clock. Deep work from 10 am to 1 pm, Recovery from 1 pm to 3 pm, and so on. It also names the pillar that leads the day, and a second one.

A day template is your kind of day. You start with 17, like Everyday, Deep work day, Family day, Recovery day, Low energy day and Travel day. Each one is a starting point. Change anything.

Three of them are for making content: **Edit day**, **Shoot day** and **Plan and post day**. You make, edit and post on different days. On a day set to one of them, Daily shows a short list of steps inside each of its content blocks, like "Write the shot list" and "Charge every battery". The list is there to read, not to tick. **Add to my tasks** under it makes one task for that block, on that day, with the steps as its subtasks. Pick the project it goes under once; the app remembers your pick.

Tap a template under **Day templates** to open it.

1. Change its name, **Pillar that leads**, **Second pillar** and **Colour**, the same picker as a block''s.
2. Each slot is a block with a start and an end. An end before the start runs past midnight, like Sleep from 11 pm to 7 am.
3. Slots can never overlap. A gap is fine and shows as free time.
4. Tap **Save**, or **Save as new** to keep a copy.

The three dots hold **Make it the default**, **Copy** and **Delete**. You can keep up to 24 templates. Your default cannot be deleted until another one is the default.

> **Pro tip:** do not build a perfect week on day one. Use Everyday for a week. Then change only the block that kept going wrong.

## Your usual week, and one-day changes

Every day starts on your default template, **Everyday**. Under **Your usual week**, open **Set each weekday** to give a weekday its own template. Say Sunday is Family day. Each change saves at once.

Some days do not fit the pattern. A trip, a sick day, a launch. Change just that day, and your week stays as it was:

- **On Daily**, the **Kind of day** dropdown starts on **Follow your week**. Pick another template, and it is for that date only.
- **In the month calendar on Daily**, each day shows the colour of its kind. Tap a day, past or future, and pick its **Kind of day** in the sheet. **Follow your week** clears it. The sheet also says whether the day was set for this day only or comes from your usual week.
- **On the Time blocks page**, tap a day under **This week**. You see its blocks in order, with the free time between. Its **Kind of day** works the same way. A changed day wears a **Changed** tag.
- **Use it on more days** puts that template on other weekdays. Pick **Every week** to change your pattern, or **This week only** for just those dates. Then tap the **Apply** button, which says how many days.

Pick **Follow your week** again to undo a one-day change.

**This month** on the Time blocks page counts how many days of each kind you have had so far this month. Days on Everyday are not counted.

## How tasks fall into blocks

A task finds its block in one of four ways.

1. **You pick it.** In a task''s plan, the **Time block** select lists the blocks of that day first, then your other blocks.
2. **By its time.** Leave it on **By its time**, and a task at 11 am sits in the block that covers 11 am.
3. **Plan my week suggests one**, from the task''s area of life and pillar.
4. **Daily suggests one.** A task with no block and no time shows inside the block that fits, until you say.

## Seeing your day in blocks

On Daily, **Sort** now has six choices: Day, Priority, Due date, By context, By time block and By area.

- **By time block** shows your tasks in coloured boxes, one per block, in clock order. Each box shows its times and a count, like "3 tasks · 1 h 30 of 3 h". A task with no block and no time shows as **Suggested** inside the block that fits, with **Keep here**. Nothing is saved until you tap. It never suggests your night''s sleep, a full block or a block already over. Tasks with no block sit in **No block yet**.
- **A task in the wrong block:** a timed task in a block meant for something else gets one quiet line, with **Move it** or **Keep here**. The task''s form says the same under its time.
- **By area** shows a box for each area of life that has tasks, in the order physical, financial, mental, emotional and spiritual. Tasks with no area sit in **No area**.
- Inside every box, P0 comes first.
- Tap a box to fold it. **Open all** and **Fold all** sit above them.
- These two views show up to 60 tasks, not six, so you can see the whole day.

**By context** reads the pillar your day template leads with. On a Family day, family tasks come first inside each priority, and your focus pillars come right after the day''s own. On a day that follows your default, the list sorts by day, unless you pick another sort.

Just above the list, **Your day** is a fold that shows each block as a band, with its tasks inside. It says how much room is left, like "45 min free", or "Over by 30 min" when you planned too much. A line like **3 tasks have no time or block yet** opens those tasks, each with a block picker.

## Plan my week suggests a block

Plan my week now gives each task a day and a block. It leans on the block''s area and pillar:

- A task in the financial area goes to a financial block, like Deep work or Busy work. A task with no area goes by its pillar.
- P0 and P1 tasks lean to a block tagged Focus. P2 and P3 tasks lean to the others.
- A block with room left wins over a full one.

Each suggestion shows its block under the title, with a select to change it. **Worth a look** adds two new lines. One says when a block is too full, like "Deep work on Tue holds 4h 30m of 3h." The other says when a Focus block is empty, and its **Fix** lets you drop a task in. Nothing changes until you tap **Keep what fits**.

## Why it works this way

A day has only so many hours. When you see the day as blocks, you see the room before you fill it. A day template saves you from planning the same shape again and again. And a one-day change means a bad day never breaks your week.

## What emerges and what develops

After a few weeks, Emerging on Daily starts to read your blocks back to you. It may say "You ticked 14 of 20 Deep work tasks inside the block." It also sets the tasks you tick on one kind of day beside your other days.

**Your kinds of day** shows your last four weeks by kind, each in its own colour, and how each kind went beside your other days: tasks ticked, and focus minutes and mood while those apps are on. A day counts as the kind you set for it, else the one your week gives it. Days on Everyday count as no kind. You see it on Daily, on the Time blocks page, under Emerging and on Reviews. Each line says what went together, never what caused what.

What develops is a sense of your own rhythm. You learn which hours are for deep work and which are for rest, and you plan around them.

> **Result:** your day has a shape. Each weekday has its kind of day, one-off days are easy to change, and your tasks fall into the blocks where they fit.

## The bottom line

Blocks are the parts of your day. A day template puts them on the clock and is your kind of day. Your usual week picks one for each weekday, and one date can change without touching the rest. Let tasks fall into blocks, and sort By time block to see where your day goes.', 7, 1);
UPDATE learning_items SET module_title = 'Home: your day on one screen', body = 'You open the app with a busy day ahead. You do not want to hunt through ten apps to see where you stand. Home puts the day on one screen. It shows what changed, what to do next, and the numbers that tell you how you are doing.

In this lesson you''ll learn:

- What sits at the top of Home, and why it comes in that order.
- How the daily brief and Getting started point the way.
- How Breathe and focus and the line of the day fit in.
- How to read your xp, your level and your Life score.

## Why Home is there

Every app in kreators.app does one job. Home is where they meet. It reads your own numbers and shows them back in a calm order: first where you stand, then what to do.

## The line of the day

Home opens with the line of the day, at the very top. It takes turns: a line from a philosopher one day, then a line written for the app the next. Every line shows once before any comes back. Tap the round **Another line** button to see a new one. It then takes turns between a tip, a small thing to do today, and a line to think about.

## Your card

Right under it sits your own card. **My page**, your public page, is at its top left, and your picture at its top right opens the Profile tab. Then the date and a greeting with your first name. Under the name are three small links:

- **Your level:** opens your pillars.
- **Your streak:** how many days in a row you checked in. It opens Daily.
- **Your mood:** today''s face, or "Log your mood" if you have not picked one. It shows while Mood is on.

**Search anything** sits at the foot of the card, with results right under it as you type. Your Inbox has its bell at the top of the app, not on this card.

## Water and reminders

Next comes **Water and reminders**. Tap **+ Glass** each time you drink. Three round buttons switch the card between **Water**, **Reminders**, where you add your own, and **Settings**, where you set your goal and your glass.

## Breathe and focus

Next is **Breathe and focus**, the same panel you find in Mindfulness. It has four tabs: **Breathe**, **Timer**, **Pomodoro** and **Stopwatch**. It shows here while Mindfulness is on. On a phone it starts as one row, with today''s focus minutes; tap it to open the whole panel. A clock that is running keeps the panel open. The Mindfulness lesson covers it in full.

## Your daily brief

**Your daily brief** shows two short lists:

- **What changed:** three things that moved in your own numbers.
- **Next steps:** three small things to do next.

The brief can also note a good week of movement, offer a short walk on a day you have not moved, and remind you of your eating check-in and the day''s gratitude, each only while its app is on.

Once you have a band from the band finder, one line sits under the next steps instead, like "Family: tonight''s reflection is waiting. Your circle is half full." Tap it to open the Journal while a card waits, or Pillars after.

Without a band, after your strategy session, **Start here** sits under the next steps. It is one line for the area of life to work on first, like "Start with Emotional. Next for Family: Call Mum". Tap it to go where that step is done. It shows while Life or that area''s own app is on, and only when a reason of yours is behind that rank: something you said, logged or placed on your map.

Your life plan also adds two next steps:

- **Your monthly check is due.** It shows once the day of your check has come. Tap it to open the check: a few quick taps on the same lines as last time, then what moved.
- **Start here''s line,** when Life and that area''s app are both hidden. Start here cannot show then, so its line joins the next steps instead.

The brief runs on plain rules, not AI, so it never costs credits. It never points at an app you have hidden. If you take the Discover quiz and allow it, the steps start to fit how you work.

## Getting started

A new account also sees **Getting started** for its first 14 days. It is a list of seven first steps:

- Check in on Daily.
- Tick your first task.
- Do a small act.
- Pick two interests.
- Choose your username.
- Join a circle, an event or a run club.
- Take the strategy session.

You cannot tick them by hand. Each one ticks itself when you do the thing. Tap the heading, which shows a count like "3 of 7", to fold the list away or open it again. It goes by itself once every step is done, or after 14 days.

> **Pro tip:** do the Getting started steps in order on your first day. Each one opens the place where you do it, so the list doubles as a tour.

## Your numbers

Below the brief, Home shows numbers before actions. Results come first, and everything below is what moves them. On a phone, **Your numbers**, **By period**, **This week** and the xp chart wait in **More on Home**, a fold near the foot of the page, since the cover and the Daily card say the same at a glance.

- **Your metrics:** your Life score, your mood and your wellbeing. Tap one for the detail.
- **Your numbers:** your day streak, xp today, your points and your level, with a bar for how far you are into it.
- **Emerging:** up to three patterns from your own logs, or one quiet line and **See all** while nothing is ready. A later lesson covers it.
- **Daily:** today''s boxes, to tick right here.
- **Up next:** events, runs and circles you joined.
- **Xp, last 14 days:** pick **By day** for a line with a green dot on each day you ticked a task, or **By source** for a ring of where your xp came from.
- **Your pillars:** a bar for each of the seven.
- **Go to:** every app you have not hidden, as picture tiles: a sideways row on a phone.

Everything on Home that belongs to an app shows only while that app is not hidden.

## Xp and levels

Xp is how the app counts what you do. A check-in pays 10 xp. A small act pays 15. A ticked task pays 20. The Level tile under Your numbers says how much xp you need for the next level. Levels get further apart as you climb, so each one means a little more.

## The Life score

The Life score is one number out of 100. It is the average of your five areas of life: physical, financial, mental, emotional and spiritual. Each area is built from what you already log, like sleep, money, stress, mood and mindful minutes. Only you see it. The next lesson explains why the five areas come in that order.

## What emerges over time

On day one, Home is mostly empty lines. That is fine. Each check-in, task and log fills it in. After a week, the brief has real changes to talk about. After a few weeks, Emerging starts to spot patterns, and your xp line shows the shape of your weeks.

## What develops

Home does not ask you to do more. It shows you what is already true. Over time you learn to read your day at a glance, then act. That habit is what Home builds in you.

> **Result:** in one scroll you drink a glass of water, read a line, start a focus clock, check your brief and tick today''s boxes. You never leave Home.

## The bottom line

Home is the day in one place. Read the brief, do one next step, and let the numbers fill in as you go. The more you use the other apps, the more Home has to show you.', sequence = 8 WHERE id = 'prog-onboarding-l06' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l06', 'prog-onboarding', 'Home: your day on one screen', 'lesson', NULL, 'You open the app with a busy day ahead. You do not want to hunt through ten apps to see where you stand. Home puts the day on one screen. It shows what changed, what to do next, and the numbers that tell you how you are doing.

In this lesson you''ll learn:

- What sits at the top of Home, and why it comes in that order.
- How the daily brief and Getting started point the way.
- How Breathe and focus and the line of the day fit in.
- How to read your xp, your level and your Life score.

## Why Home is there

Every app in kreators.app does one job. Home is where they meet. It reads your own numbers and shows them back in a calm order: first where you stand, then what to do.

## The line of the day

Home opens with the line of the day, at the very top. It takes turns: a line from a philosopher one day, then a line written for the app the next. Every line shows once before any comes back. Tap the round **Another line** button to see a new one. It then takes turns between a tip, a small thing to do today, and a line to think about.

## Your card

Right under it sits your own card. **My page**, your public page, is at its top left, and your picture at its top right opens the Profile tab. Then the date and a greeting with your first name. Under the name are three small links:

- **Your level:** opens your pillars.
- **Your streak:** how many days in a row you checked in. It opens Daily.
- **Your mood:** today''s face, or "Log your mood" if you have not picked one. It shows while Mood is on.

**Search anything** sits at the foot of the card, with results right under it as you type. Your Inbox has its bell at the top of the app, not on this card.

## Water and reminders

Next comes **Water and reminders**. Tap **+ Glass** each time you drink. Three round buttons switch the card between **Water**, **Reminders**, where you add your own, and **Settings**, where you set your goal and your glass.

## Breathe and focus

Next is **Breathe and focus**, the same panel you find in Mindfulness. It has four tabs: **Breathe**, **Timer**, **Pomodoro** and **Stopwatch**. It shows here while Mindfulness is on. On a phone it starts as one row, with today''s focus minutes; tap it to open the whole panel. A clock that is running keeps the panel open. The Mindfulness lesson covers it in full.

## Your daily brief

**Your daily brief** shows two short lists:

- **What changed:** three things that moved in your own numbers.
- **Next steps:** three small things to do next.

The brief can also note a good week of movement, offer a short walk on a day you have not moved, and remind you of your eating check-in and the day''s gratitude, each only while its app is on.

Once you have a band from the band finder, one line sits under the next steps instead, like "Family: tonight''s reflection is waiting. Your circle is half full." Tap it to open the Journal while a card waits, or Pillars after.

Without a band, after your strategy session, **Start here** sits under the next steps. It is one line for the area of life to work on first, like "Start with Emotional. Next for Family: Call Mum". Tap it to go where that step is done. It shows while Life or that area''s own app is on, and only when a reason of yours is behind that rank: something you said, logged or placed on your map.

Your life plan also adds two next steps:

- **Your monthly check is due.** It shows once the day of your check has come. Tap it to open the check: a few quick taps on the same lines as last time, then what moved.
- **Start here''s line,** when Life and that area''s app are both hidden. Start here cannot show then, so its line joins the next steps instead.

The brief runs on plain rules, not AI, so it never costs credits. It never points at an app you have hidden. If you take the Discover quiz and allow it, the steps start to fit how you work.

## Getting started

A new account also sees **Getting started** for its first 14 days. It is a list of seven first steps:

- Check in on Daily.
- Tick your first task.
- Do a small act.
- Pick two interests.
- Choose your username.
- Join a circle, an event or a run club.
- Take the strategy session.

You cannot tick them by hand. Each one ticks itself when you do the thing. Tap the heading, which shows a count like "3 of 7", to fold the list away or open it again. It goes by itself once every step is done, or after 14 days.

> **Pro tip:** do the Getting started steps in order on your first day. Each one opens the place where you do it, so the list doubles as a tour.

## Your numbers

Below the brief, Home shows numbers before actions. Results come first, and everything below is what moves them. On a phone, **Your numbers**, **By period**, **This week** and the xp chart wait in **More on Home**, a fold near the foot of the page, since the cover and the Daily card say the same at a glance.

- **Your metrics:** your Life score, your mood and your wellbeing. Tap one for the detail.
- **Your numbers:** your day streak, xp today, your points and your level, with a bar for how far you are into it.
- **Emerging:** up to three patterns from your own logs, or one quiet line and **See all** while nothing is ready. A later lesson covers it.
- **Daily:** today''s boxes, to tick right here.
- **Up next:** events, runs and circles you joined.
- **Xp, last 14 days:** pick **By day** for a line with a green dot on each day you ticked a task, or **By source** for a ring of where your xp came from.
- **Your pillars:** a bar for each of the seven.
- **Go to:** every app you have not hidden, as picture tiles: a sideways row on a phone.

Everything on Home that belongs to an app shows only while that app is not hidden.

## Xp and levels

Xp is how the app counts what you do. A check-in pays 10 xp. A small act pays 15. A ticked task pays 20. The Level tile under Your numbers says how much xp you need for the next level. Levels get further apart as you climb, so each one means a little more.

## The Life score

The Life score is one number out of 100. It is the average of your five areas of life: physical, financial, mental, emotional and spiritual. Each area is built from what you already log, like sleep, money, stress, mood and mindful minutes. Only you see it. The next lesson explains why the five areas come in that order.

## What emerges over time

On day one, Home is mostly empty lines. That is fine. Each check-in, task and log fills it in. After a week, the brief has real changes to talk about. After a few weeks, Emerging starts to spot patterns, and your xp line shows the shape of your weeks.

## What develops

Home does not ask you to do more. It shows you what is already true. Over time you learn to read your day at a glance, then act. That habit is what Home builds in you.

> **Result:** in one scroll you drink a glass of water, read a line, start a focus clock, check your brief and tick today''s boxes. You never leave Home.

## The bottom line

Home is the day in one place. Read the brief, do one next step, and let the numbers fill in as you go. The more you use the other apps, the more Home has to show you.', 8, 1);
UPDATE learning_items SET module_title = 'Journal, trackers and the five areas of life', body = 'You can tell when a hard week hits you. You sleep late, your mood dips and your stress climbs. These apps turn that feeling into a few taps a day, so you can see it change.

In this lesson you''ll learn:

- How to write in the Journal, how Prompt me helps when you are stuck, and how Gratitude for today works.
- How Today in your apps links your day in the other apps.
- How the morning and evening cards and Your questions work, once you have a band.
- How Mood, Sleep and Stress take a minute a day.
- How Wellbeing turns them into one score.
- How Life scores the five areas of life, and why they come in that order.
- How Life shows where to start, and how each area lives in its own app.

## Why these apps are there

Your pillars are about what you do. These apps are about how you are. They are all private. Your journal and your wellbeing numbers never reach a brand, the team or the leaderboard. A life coach sees your numbers only if you let them, and your journal only if you switch its table on for them.

## Find them

Journal and Life show on every new account. Mood, Sleep, Stress and Wellbeing start hidden on a new account, unless the setup chat showed one for you. Open **Apps**, open the **Reflection** group, open **Hidden apps** at its end and tap the eye beside each one.

## The Journal

1. Open **Journal** and tap **New entry**.
2. Give it a **Title**.
3. In **Say anything that is on your mind**, write as much or as little as you like.
4. Under **Emotion**, tap a face: Low, Sad, Neutral, Happy or Overjoyed.
5. Move the **Stress level** slider, and tap any **Stressor** that fits, such as Work, Money or Sleep.
6. Tap **Save entry**.

Your entries show under **My journals**, at the foot of the page. Once you have one, a calendar called **This month** shows up, after Gratitude for today. Tap a past day to read it, or to write an entry for that day.

To change an entry, tap it and **Save changes**. To remove it, tap **Delete entry**. A box asks first, with a red yes.

## Today in your apps

Under **New entry** sits **Today in your apps**: one small card for each other app you have not hidden, like Daily, Mood, Sleep and Fitness. Each card gives one fact about today, like "Slept 7 h 30 m" or "No tasks ticked yet". Tap a card to open that app.

Tap a past day on the calendar, and its panel ends with **This day in your apps**: the same cards for that day. Mood and Fitness open on that day, and Daily''s card opens that day''s ticks on the Done tasks page. The cards show numbers and counts only, never words you wrote.

## Your morning and evening cards

Once you have a band from the band finder, two more things sit under Gratitude for today.

- **Your morning and evening cards:** one small prompt about your band before noon, and one about how the day went from five in the afternoon. Tap a choice, then **Keep it**. Add a line if you like.
- **Your questions:** a closed fold with five to seven questions for you. **Write about this** starts an entry with the question above it.

Both are private, like the rest of your journal. The lesson on your plan and your circle covers them in full.

## Prompt me

Some nights the box stays empty. Further down the page is **Not sure what to write?**

- Pick a **Category**, or leave it on Every category. There are sixteen, from Shadow work and Inner child to Gratitude and joy and Weekly reset.
- Tap **Prompt me**. A card shows a question and about how long it takes.
- Open **Why this prompt** and **What to expect** if you want to know more.
- Tap **Write about this** to start an entry with the prompt as its title.
- Tap **Another prompt** if it does not fit.

No prompt comes back until you have seen the whole set. The heavier categories end with a care note: if it gets too much, stop and talk to a professional or someone you trust.

## Gratitude for today

Under **Today in your apps** sits **Gratitude for today**: three short lines on what went right. Each line has its own prompt, from one of your seven pillars or from the day itself.

- **It saves as you type.** There is no button to tap.
- **Today or yesterday here.** On Journal, older days are read only. In **All tables**, you can change or clear an older day.
- **A dot on the calendar** marks a day with gratitude. Tap the day to read its lines.
- **Pick another pillar:** on an empty line, tap the pillar''s name and choose from the list.
- **Another prompt:** the round arrows give you a new one from the same pillar.
- **Your usual three:** **Make these my usual three** keeps those pillars for each new day. **Stop my usual three** mixes them again.

A prompt you wrote under or skipped comes back only after the rest of that pillar''s prompts. It pays nothing, on purpose. You write these lines for yourself, not for xp.

## Mood, Sleep and Stress

Each takes about a minute.

- **Mood:** under "How are you feeling today?", tap a face and **Set mood**. Three sliders ask how active you were, how well you ate and how you slept. Then **Save today''s mood**.
- **Sleep:** under **Last night**, drag the ruler to the hours you slept and pick a **Quality**. Then **Save last night**. Seven to eight hours scores full marks.
- **Stress:** under **Right now**, move the slider from Calm to Overwhelmed. Under **What is behind it**, tap what is weighing on you. Then **Save today**.

Each app shows a line over the last 30 days. Mood also has a month calendar, so you can fill in a day you missed.

> **Pro tip:** log for one full week before you judge any score. Seven days of mood, sleep and stress make every chart honest.

## Wellbeing: one score

Wellbeing pulls the trackers into one number out of 100, from the last seven days. Mood counts most, then sleep, then stress, then your mindful minutes and your check-in streak. If you have not logged mood, sleep or stress yet, that part counts as middling, so a blank week does not drag you down. From Wellbeing you can jump to Journal to write it down, or to the Companion to talk it through.

## Life and the five areas

Life scores five areas of life, always in this order: physical, financial, mental, emotional, spiritual.

The order is the point. Each area holds up the next one. When your body is worn out, money choices get worse. When money is tight, your mind gets loud. A loud mind pulls your feelings down, and low feelings make it hard to feel any meaning. It works the other way too. A strong area lifts the one after it. So when one area slips, look at the one before it first.

Each area is built from what you already log:

- **Physical:** sleep, movement, mindful minutes and, once you log it in Fitness, eating.
- **Financial:** this month''s money, budgets, invoices and goals, from Finance.
- **Mental:** stress, the tasks you ticked, and your progress in School.
- **Emotional:** mood, your journal, and your friends, love and family pillars.
- **Spiritual:** stillness, small acts, and your teachers and faith pillars.

A task you tag with an area on Daily counts toward that area too. In each area''s card, the parts with a score come first, and the rest wait in one quiet fold, like "2 more, not tracked yet". A part with nothing logged does not count against you. The week''s two charts wait in a closed fold, **This week, as charts**, with the biggest move beside it. Movement is logged right on the Life page: open **Log movement**, type the minutes and tap **Add minutes**. Fitness logs the same minutes with their kind, distance and effort. A hundred and fifty a week gives full marks.

## Where to start

After your strategy session, your five areas are ranked by what matters most to you, how hard each one is, what you log and your map. The ranks move as those change.

- **Start with:** a card right under the score names the one to work on first, like **Start with Emotional**. It gives the main reason and your next step. Tap the step to go where it is done, or tap the link at its foot, like **Open Mood**, for the area''s own app.
- **Rank tags:** the five areas keep their usual order. Each one wears a small tag with its rank today, like "First to work on".

With a band, your five areas follow the order on your plan card: the one your band suggests, or your own once you change it. The rank tags show that order, and the Start with card stays away.

When nothing you said, logged or placed on your map sets one area apart, the card and the tags stay away. Then the usual order alone would decide, and that says nothing about you.

## Each area in its own app

Each area also lives in the app that looks after it:

- **Physical** in Fitness.
- **Financial** in Finance.
- **Mental** in Stress.
- **Emotional** in Mood.
- **Spiritual** in Mindfulness.

In each one, right after **By period**, a part like **Your emotional area** shows:

- **Its rank today**, like "Second of your five areas to work on today", and the main reason.
- **Small tags** for what you said and logged, like "From what you logged: 75 of 100". A tag the reason already says is left out.
- **Its rank, check by check:** a closed fold, once you have two checks.
- **The pillars that hold it up:** Friends, Family and Love for emotional, for example. Each card says where that relationship is now, its next step up, and the way there through its own pyramid. One below Courage says **Needs work** and comes first.
- **Life map:** a link to Where you are now, on your life map.

Before your strategy session, the part is one quiet line that points you to it. Hide one of these apps and its part goes with it. Life and your life map still show all five areas.

## What emerges over time

After a month, you see your own shape: the nights that wreck the next day, the stress that comes back every month end. Emerging, a later lesson, points at what tends to go together.

## What develops

You get better at naming how you feel. That is where change starts. You stop guessing why a week went wrong, and see which area pulled the next one down.

> **Result:** a few taps a day give you a private record of how you are, one score for your wellbeing, and a clear view of the five areas of your life.

## The bottom line

Write when you need to, log a minute a day, and let Life show you which area needs care first. Its Start with card names one from your own answers, and that area''s own app shows the way. When an area slips, look at the one before it too, since each one holds up the next.', sequence = 9 WHERE id = 'prog-onboarding-l07' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l07', 'prog-onboarding', 'Journal, trackers and the five areas of life', 'lesson', NULL, 'You can tell when a hard week hits you. You sleep late, your mood dips and your stress climbs. These apps turn that feeling into a few taps a day, so you can see it change.

In this lesson you''ll learn:

- How to write in the Journal, how Prompt me helps when you are stuck, and how Gratitude for today works.
- How Today in your apps links your day in the other apps.
- How the morning and evening cards and Your questions work, once you have a band.
- How Mood, Sleep and Stress take a minute a day.
- How Wellbeing turns them into one score.
- How Life scores the five areas of life, and why they come in that order.
- How Life shows where to start, and how each area lives in its own app.

## Why these apps are there

Your pillars are about what you do. These apps are about how you are. They are all private. Your journal and your wellbeing numbers never reach a brand, the team or the leaderboard. A life coach sees your numbers only if you let them, and your journal only if you switch its table on for them.

## Find them

Journal and Life show on every new account. Mood, Sleep, Stress and Wellbeing start hidden on a new account, unless the setup chat showed one for you. Open **Apps**, open the **Reflection** group, open **Hidden apps** at its end and tap the eye beside each one.

## The Journal

1. Open **Journal** and tap **New entry**.
2. Give it a **Title**.
3. In **Say anything that is on your mind**, write as much or as little as you like.
4. Under **Emotion**, tap a face: Low, Sad, Neutral, Happy or Overjoyed.
5. Move the **Stress level** slider, and tap any **Stressor** that fits, such as Work, Money or Sleep.
6. Tap **Save entry**.

Your entries show under **My journals**, at the foot of the page. Once you have one, a calendar called **This month** shows up, after Gratitude for today. Tap a past day to read it, or to write an entry for that day.

To change an entry, tap it and **Save changes**. To remove it, tap **Delete entry**. A box asks first, with a red yes.

## Today in your apps

Under **New entry** sits **Today in your apps**: one small card for each other app you have not hidden, like Daily, Mood, Sleep and Fitness. Each card gives one fact about today, like "Slept 7 h 30 m" or "No tasks ticked yet". Tap a card to open that app.

Tap a past day on the calendar, and its panel ends with **This day in your apps**: the same cards for that day. Mood and Fitness open on that day, and Daily''s card opens that day''s ticks on the Done tasks page. The cards show numbers and counts only, never words you wrote.

## Your morning and evening cards

Once you have a band from the band finder, two more things sit under Gratitude for today.

- **Your morning and evening cards:** one small prompt about your band before noon, and one about how the day went from five in the afternoon. Tap a choice, then **Keep it**. Add a line if you like.
- **Your questions:** a closed fold with five to seven questions for you. **Write about this** starts an entry with the question above it.

Both are private, like the rest of your journal. The lesson on your plan and your circle covers them in full.

## Prompt me

Some nights the box stays empty. Further down the page is **Not sure what to write?**

- Pick a **Category**, or leave it on Every category. There are sixteen, from Shadow work and Inner child to Gratitude and joy and Weekly reset.
- Tap **Prompt me**. A card shows a question and about how long it takes.
- Open **Why this prompt** and **What to expect** if you want to know more.
- Tap **Write about this** to start an entry with the prompt as its title.
- Tap **Another prompt** if it does not fit.

No prompt comes back until you have seen the whole set. The heavier categories end with a care note: if it gets too much, stop and talk to a professional or someone you trust.

## Gratitude for today

Under **Today in your apps** sits **Gratitude for today**: three short lines on what went right. Each line has its own prompt, from one of your seven pillars or from the day itself.

- **It saves as you type.** There is no button to tap.
- **Today or yesterday here.** On Journal, older days are read only. In **All tables**, you can change or clear an older day.
- **A dot on the calendar** marks a day with gratitude. Tap the day to read its lines.
- **Pick another pillar:** on an empty line, tap the pillar''s name and choose from the list.
- **Another prompt:** the round arrows give you a new one from the same pillar.
- **Your usual three:** **Make these my usual three** keeps those pillars for each new day. **Stop my usual three** mixes them again.

A prompt you wrote under or skipped comes back only after the rest of that pillar''s prompts. It pays nothing, on purpose. You write these lines for yourself, not for xp.

## Mood, Sleep and Stress

Each takes about a minute.

- **Mood:** under "How are you feeling today?", tap a face and **Set mood**. Three sliders ask how active you were, how well you ate and how you slept. Then **Save today''s mood**.
- **Sleep:** under **Last night**, drag the ruler to the hours you slept and pick a **Quality**. Then **Save last night**. Seven to eight hours scores full marks.
- **Stress:** under **Right now**, move the slider from Calm to Overwhelmed. Under **What is behind it**, tap what is weighing on you. Then **Save today**.

Each app shows a line over the last 30 days. Mood also has a month calendar, so you can fill in a day you missed.

> **Pro tip:** log for one full week before you judge any score. Seven days of mood, sleep and stress make every chart honest.

## Wellbeing: one score

Wellbeing pulls the trackers into one number out of 100, from the last seven days. Mood counts most, then sleep, then stress, then your mindful minutes and your check-in streak. If you have not logged mood, sleep or stress yet, that part counts as middling, so a blank week does not drag you down. From Wellbeing you can jump to Journal to write it down, or to the Companion to talk it through.

## Life and the five areas

Life scores five areas of life, always in this order: physical, financial, mental, emotional, spiritual.

The order is the point. Each area holds up the next one. When your body is worn out, money choices get worse. When money is tight, your mind gets loud. A loud mind pulls your feelings down, and low feelings make it hard to feel any meaning. It works the other way too. A strong area lifts the one after it. So when one area slips, look at the one before it first.

Each area is built from what you already log:

- **Physical:** sleep, movement, mindful minutes and, once you log it in Fitness, eating.
- **Financial:** this month''s money, budgets, invoices and goals, from Finance.
- **Mental:** stress, the tasks you ticked, and your progress in School.
- **Emotional:** mood, your journal, and your friends, love and family pillars.
- **Spiritual:** stillness, small acts, and your teachers and faith pillars.

A task you tag with an area on Daily counts toward that area too. In each area''s card, the parts with a score come first, and the rest wait in one quiet fold, like "2 more, not tracked yet". A part with nothing logged does not count against you. The week''s two charts wait in a closed fold, **This week, as charts**, with the biggest move beside it. Movement is logged right on the Life page: open **Log movement**, type the minutes and tap **Add minutes**. Fitness logs the same minutes with their kind, distance and effort. A hundred and fifty a week gives full marks.

## Where to start

After your strategy session, your five areas are ranked by what matters most to you, how hard each one is, what you log and your map. The ranks move as those change.

- **Start with:** a card right under the score names the one to work on first, like **Start with Emotional**. It gives the main reason and your next step. Tap the step to go where it is done, or tap the link at its foot, like **Open Mood**, for the area''s own app.
- **Rank tags:** the five areas keep their usual order. Each one wears a small tag with its rank today, like "First to work on".

With a band, your five areas follow the order on your plan card: the one your band suggests, or your own once you change it. The rank tags show that order, and the Start with card stays away.

When nothing you said, logged or placed on your map sets one area apart, the card and the tags stay away. Then the usual order alone would decide, and that says nothing about you.

## Each area in its own app

Each area also lives in the app that looks after it:

- **Physical** in Fitness.
- **Financial** in Finance.
- **Mental** in Stress.
- **Emotional** in Mood.
- **Spiritual** in Mindfulness.

In each one, right after **By period**, a part like **Your emotional area** shows:

- **Its rank today**, like "Second of your five areas to work on today", and the main reason.
- **Small tags** for what you said and logged, like "From what you logged: 75 of 100". A tag the reason already says is left out.
- **Its rank, check by check:** a closed fold, once you have two checks.
- **The pillars that hold it up:** Friends, Family and Love for emotional, for example. Each card says where that relationship is now, its next step up, and the way there through its own pyramid. One below Courage says **Needs work** and comes first.
- **Life map:** a link to Where you are now, on your life map.

Before your strategy session, the part is one quiet line that points you to it. Hide one of these apps and its part goes with it. Life and your life map still show all five areas.

## What emerges over time

After a month, you see your own shape: the nights that wreck the next day, the stress that comes back every month end. Emerging, a later lesson, points at what tends to go together.

## What develops

You get better at naming how you feel. That is where change starts. You stop guessing why a week went wrong, and see which area pulled the next one down.

> **Result:** a few taps a day give you a private record of how you are, one score for your wellbeing, and a clear view of the five areas of your life.

## The bottom line

Write when you need to, log a minute a day, and let Life show you which area needs care first. Its Start with card names one from your own answers, and that area''s own app shows the way. When an area slips, look at the one before it too, since each one holds up the next.', 9, 1);
UPDATE learning_items SET sequence = 10 WHERE id = 'prog-onboarding-l19' AND program_id = 'prog-onboarding';
UPDATE learning_items SET sequence = 11 WHERE id = 'prog-onboarding-l08' AND program_id = 'prog-onboarding';
UPDATE learning_items SET sequence = 12 WHERE id = 'prog-onboarding-l09' AND program_id = 'prog-onboarding';
UPDATE learning_items SET sequence = 13 WHERE id = 'prog-onboarding-l10' AND program_id = 'prog-onboarding';
UPDATE learning_items SET sequence = 14 WHERE id = 'prog-onboarding-l11' AND program_id = 'prog-onboarding';
UPDATE learning_items SET module_title = 'Working with a life coach', body = 'Some goals are easier with a person beside you. A life coach is someone who asks how the week went, notices what you missed and helps you pick the next step. Here, a coach only ever sees what you choose to share, and you can stop at any time.

In this lesson you''ll learn:

- How to find a coach, or say yes when one asks.
- What a coach can see, and the switch for each part.
- What a coach can do, and what stays yours.
- How to work as a coach, if that is you.

## Find it

Coaching starts hidden on a new account, unless the setup chat showed it for you. Open **Apps**, open the **Reflection** group, open **Hidden apps** at its end and tap the eye beside **Coaching**.

## Finding a coach

There are three ways in, and nothing is shared before you say yes.

- **Ask one:** under **Find a life coach**, tap **Ask to be coached**. The coach says yes or no.
- **Say yes when one asks:** a coach can ask you by email, @username or friend code. You tap **Say yes** or **Say no**.
- **Open an invite link:** a coach may send you a link or show a QR code. Open it, sign in, pick what they see, then tap **Yes**.

You can have up to three coaches at once. After a no, the same coach can ask again in thirty days.

## What they see

You choose in six parts, under **What they see**:

1. **Daily and streaks:** check-ins, streaks, xp, the tasks you ticked and your not to do list.
2. **Pillars and pyramids:** every layer of your pyramids, and how each project keeps pace.
3. **Routine and contract:** your routine, the days you kept it and the deal you signed.
4. **Life map answers:** where each pillar sits, your scores, your fears and what weighs on you. It also shows your plan: how your areas rank from what you said and placed, what needs work, and how you moved between checks. Never your map walk, the lines you marked, your examples or your ideal day. With a band, it shows only your band and where you sit inside it: the shadow side, turning or the light side. Never your picks, your circle, what you carry or your morning and evening cards.
5. **Reflection:** mood, sleep, stress, mindful minutes, movement, how you ate and your saved reviews.
6. **Patterns:** what the app finds in the parts above.

All six are on for a new coach, and Patterns is off for a coach you had before. A coach can ask once a week to see your patterns, and the choice stays yours. Change any part, or tap **End coaching**, under **Your life coach** on the Profile tab.

These six parts never show your journal, gratitude, supplements, money or a note.

## Whole tables

You can also share whole tables from **All tables** with one coach, one table at a time: your tasks, your money, your journal and more. A table that holds other people''s details, such as your buyers, guests, clients or chats, is never offered to a coach. Open **Tables your coach can see** under **Your life coach** on the Profile tab and switch on the ones you want. Or open the table itself and switch on **Show to my coach** at the top. Each one starts off. **Share all** and **Share none** change them all at once. A coach can read a table, but never change it, and the change log names the tables you switched, never what is in them.

> **Pro tip:** start with only the parts you want to talk about. You can turn on more once you trust them.

## Patterns

Patterns are found by plain rules, only in what you share, and kept nowhere. They say what goes together, never why. Your coach reads them as a way to ask better questions, and you stay the one who knows your life.

## What a coach does

- **Notes:** they land under **Notes from your coach** and in your inbox.
- **Tasks:** a coach can add a task under one of your projects, while your Pillars switch is on. It wears **From your coach** and can carry dates, a priority, a repeat and a length, never a time block. Only you tick it, and it pays the same as your own.
- **The change log:** every ask, yes, note and task change, with when it happened. You both read the same lines.

## If you are a coach

Say so in the setup chat, on your Profile tab, or under **Are you a life coach?** The team checks first. Once they say yes, your badge reads Life coach.

- **First steps:** a short list on Coaching. Each one ticks itself when you do it.
- **Add a student:** type an @username, a friend code or an email. Each person must say yes.
- **Your invite link:** one link for anyone you coach, with a QR code for a slide or a poster. **Make a new link** closes the old one.
- **Each student''s report:** pick a day, a week, a month or a quarter. **Show on this page** folds away what you do not need.
- **Their life plan:** while their Life map answers switch is on, their page shows where they are now, their five areas ranked and how they have moved. The ranks come from what they said and placed, never from what they logged, so they can differ from the student''s own life map.
- **Suggestions:** they can fill a note or a task for you, and nothing goes until you send it. No line is ever made about eating.
- **Tables:** the outline **Tables** link on a student''s page opens the tables they switched on for you. You can sort, filter, search, copy and download them, and never change them.

A short week shows on your list as **Below the plan last week** only if that person''s contract picked The coach sees it.

## What grows over time

The change log turns into a plain record of the work you did together. Over months, your coach''s notes and your own ticks tell the same story, and you can see which small steps stuck.

## What develops

You learn to ask for help on your own terms. You share what is useful, keep what is yours, and end it when it stops helping.

> **Result:** you have a coach who sees only what you chose, or you know how to find one, and you can change your mind at any time.

## The bottom line

A coach helps most when you set the terms. Say yes only when you want to, pick what they see, and keep the switch in your own hands. Your journal stays yours: a coach sees it only if you switch its table on.', sequence = 15 WHERE id = 'prog-onboarding-l20' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l20', 'prog-onboarding', 'Working with a life coach', 'lesson', NULL, 'Some goals are easier with a person beside you. A life coach is someone who asks how the week went, notices what you missed and helps you pick the next step. Here, a coach only ever sees what you choose to share, and you can stop at any time.

In this lesson you''ll learn:

- How to find a coach, or say yes when one asks.
- What a coach can see, and the switch for each part.
- What a coach can do, and what stays yours.
- How to work as a coach, if that is you.

## Find it

Coaching starts hidden on a new account, unless the setup chat showed it for you. Open **Apps**, open the **Reflection** group, open **Hidden apps** at its end and tap the eye beside **Coaching**.

## Finding a coach

There are three ways in, and nothing is shared before you say yes.

- **Ask one:** under **Find a life coach**, tap **Ask to be coached**. The coach says yes or no.
- **Say yes when one asks:** a coach can ask you by email, @username or friend code. You tap **Say yes** or **Say no**.
- **Open an invite link:** a coach may send you a link or show a QR code. Open it, sign in, pick what they see, then tap **Yes**.

You can have up to three coaches at once. After a no, the same coach can ask again in thirty days.

## What they see

You choose in six parts, under **What they see**:

1. **Daily and streaks:** check-ins, streaks, xp, the tasks you ticked and your not to do list.
2. **Pillars and pyramids:** every layer of your pyramids, and how each project keeps pace.
3. **Routine and contract:** your routine, the days you kept it and the deal you signed.
4. **Life map answers:** where each pillar sits, your scores, your fears and what weighs on you. It also shows your plan: how your areas rank from what you said and placed, what needs work, and how you moved between checks. Never your map walk, the lines you marked, your examples or your ideal day. With a band, it shows only your band and where you sit inside it: the shadow side, turning or the light side. Never your picks, your circle, what you carry or your morning and evening cards.
5. **Reflection:** mood, sleep, stress, mindful minutes, movement, how you ate and your saved reviews.
6. **Patterns:** what the app finds in the parts above.

All six are on for a new coach, and Patterns is off for a coach you had before. A coach can ask once a week to see your patterns, and the choice stays yours. Change any part, or tap **End coaching**, under **Your life coach** on the Profile tab.

These six parts never show your journal, gratitude, supplements, money or a note.

## Whole tables

You can also share whole tables from **All tables** with one coach, one table at a time: your tasks, your money, your journal and more. A table that holds other people''s details, such as your buyers, guests, clients or chats, is never offered to a coach. Open **Tables your coach can see** under **Your life coach** on the Profile tab and switch on the ones you want. Or open the table itself and switch on **Show to my coach** at the top. Each one starts off. **Share all** and **Share none** change them all at once. A coach can read a table, but never change it, and the change log names the tables you switched, never what is in them.

> **Pro tip:** start with only the parts you want to talk about. You can turn on more once you trust them.

## Patterns

Patterns are found by plain rules, only in what you share, and kept nowhere. They say what goes together, never why. Your coach reads them as a way to ask better questions, and you stay the one who knows your life.

## What a coach does

- **Notes:** they land under **Notes from your coach** and in your inbox.
- **Tasks:** a coach can add a task under one of your projects, while your Pillars switch is on. It wears **From your coach** and can carry dates, a priority, a repeat and a length, never a time block. Only you tick it, and it pays the same as your own.
- **The change log:** every ask, yes, note and task change, with when it happened. You both read the same lines.

## If you are a coach

Say so in the setup chat, on your Profile tab, or under **Are you a life coach?** The team checks first. Once they say yes, your badge reads Life coach.

- **First steps:** a short list on Coaching. Each one ticks itself when you do it.
- **Add a student:** type an @username, a friend code or an email. Each person must say yes.
- **Your invite link:** one link for anyone you coach, with a QR code for a slide or a poster. **Make a new link** closes the old one.
- **Each student''s report:** pick a day, a week, a month or a quarter. **Show on this page** folds away what you do not need.
- **Their life plan:** while their Life map answers switch is on, their page shows where they are now, their five areas ranked and how they have moved. The ranks come from what they said and placed, never from what they logged, so they can differ from the student''s own life map.
- **Suggestions:** they can fill a note or a task for you, and nothing goes until you send it. No line is ever made about eating.
- **Tables:** the outline **Tables** link on a student''s page opens the tables they switched on for you. You can sort, filter, search, copy and download them, and never change them.

A short week shows on your list as **Below the plan last week** only if that person''s contract picked The coach sees it.

## What grows over time

The change log turns into a plain record of the work you did together. Over months, your coach''s notes and your own ticks tell the same story, and you can see which small steps stuck.

## What develops

You learn to ask for help on your own terms. You share what is useful, keep what is yours, and end it when it stops helping.

> **Result:** you have a coach who sees only what you chose, or you know how to find one, and you can change your mind at any time.

## The bottom line

A coach helps most when you set the terms. Say yes only when you want to, pick what they see, and keep the switch in your own hands. Your journal stays yours: a coach sees it only if you switch its table on.', 15, 1);
UPDATE learning_items SET sequence = 16 WHERE id = 'prog-onboarding-l12' AND program_id = 'prog-onboarding';
UPDATE learning_items SET sequence = 17 WHERE id = 'prog-onboarding-l13' AND program_id = 'prog-onboarding';
UPDATE learning_items SET module_title = 'The assistant and the Companion', body = 'Some days you want to say "log my sleep and add a task for Friday" and be done. Other days you just want to talk the day through. The assistant does the first. The Companion does the second.

In this lesson you''ll learn:

- What the assistant does for free, and what needs a plan.
- How plans and credits work, in plain words.
- How every change can be undone.
- What the Companion is, and what it is not.
- Where to turn if you are ever in danger.

## Meet the assistant

The round button with Bumling in it, at the bottom right of every screen, is the assistant. On a phone it sits above the tab bar. Tap it, and the **Bumling AI assistant** panel opens. The page under it stays in view, so you can watch things land.

**Close** folds the panel back into the button and keeps your chat.

## The free half: flows

Flows are short taps that cost nothing. Each one says where its answer lands. A few of them:

- **Check in for today** and **Mark the small act done**, which land on Daily.
- **Add a task** and **Add to a pyramid**, which land in Pillars.
- **Mark my not to do list** and **Add to my not to do list**.
- **Log my mood**, **Log my sleep**, **Log my stress** and **Log mindful minutes**.
- **Write in my journal**, which nobody else sees unless you share it.
- **Add money in or out** and **Set a money goal**, when Finance is on.

A flow for an app you have hidden does not show. Flows use the same steps as your own taps, so the same rules apply.

## The paid half: typing

Typing a line, like "move my edit task to Friday", needs a plan.

1. Type what you want in the box at the bottom.
2. Bumling does it in the app, as you, with the same rules as your own taps.
3. Each change comes back as a row with **Undo**.
4. Removing something, or settling money owed, waits for you to tap **Confirm**.
5. While it works, the send arrow turns into a **Stop** square. What was already done stays, each with its Undo.

It can also log movement, your eating check-in and the day''s gratitude. It reads your supplements only if you switch their table on with **Show to AI chat**, and then only on a model that keeps nothing.

Each typed reply says **Answered by** and the model''s name, so you always know it came from a model and not a built-in line.

Without a plan, you can still type a question about a word, like "what is a layer?", and get a plain answer.

## Privacy and the model

When a model is connected, a model picker shows under the panel''s header. Some models keep nothing you send. Only with one of those can the assistant read your trackers, your journal and your gratitude. It reads the journal and gratitude only when you ask about them, and only while you have switched on **Show to AI chat** for their tables. If one is off, it tells you so and where to switch it on. The panel tells you under the picker what the chosen model may read.

It can also read a whole table from **All tables**, but only one you open to it. Switch on **Show to AI chat** at the top of the table, or under **AI chat** on the Profile tab. Each one starts off, and the assistant and the Companion can read it but never change it. A table with other people''s details, such as your buyers, guests or chats, goes only to a model that keeps nothing, just like your journal.

Your life plan has a switch of its own. Turn on **Let AI chat read my life plan**, on your life map or under **AI chat** on the Profile tab, and the assistant and the Companion can read your plan in words. Showing the Life map tables to AI chat opens only their rows, not the plan. That is how your five areas rank, which relationships need work and the next step up for each, your focus, what moved at your last check, and when your next check is due. Only a model that keeps nothing reads it. It never gets what you ticked on your map, the lines you marked, your examples or your ideal day. With a band, it reads your band and where you sit inside it, never your picks, your circle, what you carry or your morning and evening cards. So when you ask what to work on, it can look at your plan first.

If you took the Discover quiz, you choose whether the assistant learns from it. Find **Let your results help** on your Discover results. Your Discover tables reach AI chat only while that is on too.

## Plans and credits, in plain words

Open the **Profile** tab and tap **Plans and credits**.

- **A credit** is a tiny slice of what the model costs to run, worked out from the words it reads and writes.
- **A plan** gives you a set number of credits for 30 days. Pro is ₹1,499 for 10,000 credits, Pro Max is ₹12,499 for 100,000, and Ultra is ₹49,999 for 400,000. Credits left at the end of a plan do not carry over.
- **A top up** adds extra credits on top of a plan. They are used after the plan''s own and stay until you use them.

The page shows your plan, what you used today and every credit in and out. Some free models cost no credits at all, but typing still needs a plan. Payments are not live yet, so picking a plan charges nothing, and the page tells you so.

## Meet the Companion

The Companion is a chat that knows how you are doing. It is not a therapist. It lives in the **Reflection** group and starts hidden, so show it under **Apps**.

1. Open **Companion**.
2. Tap a starter, like "I feel tired today", or type in **Say what is on your mind**.
3. It answers in a few warm, short lines.

With a plan and credits left, a model answers. Without them, the built-in companion answers for free. You never hit a paywall here. Each line says who answered. The Companion only reads: it never adds, ticks or removes anything for you.

Your mood, sleep and wellbeing reach only a model that keeps nothing. To clear the chat, tap the trash button. A sheet asks first, because it cannot be undone.

## If you are ever in danger

The Companion watches for words that sound like danger, before any model sees them. If it hears them, it tells you to talk to a person right now. If you are in immediate danger, call your local emergency number or go to the nearest hospital. In India you can call Tele-MANAS on 14416, at any hour. Tell someone you trust too.

kreators.app cannot help in an emergency. A real person can.

## What grows over time

The more you use the app, the more the assistant has to work with, always as you and never past your own rules. The Companion reads your day and your routine, so its answers fit. And you get time back for the things only you can do.

> **Pro tip:** start with the free flows for a week. When you notice you keep wishing you could just type it, that is the moment a plan is worth it.

> **Result:** you log a whole evening in one panel, undo anything you did not mean, and have a quiet place to talk when the day was heavy.

## The bottom line

The flows are free for everyone. Typing needs a plan, and credits pay for the model. Every change has an Undo, and nothing leaves your own rules. The Companion listens, and never charges you to talk. And in danger, a real person always comes first.', sequence = 18 WHERE id = 'prog-onboarding-l14' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l14', 'prog-onboarding', 'The assistant and the Companion', 'lesson', NULL, 'Some days you want to say "log my sleep and add a task for Friday" and be done. Other days you just want to talk the day through. The assistant does the first. The Companion does the second.

In this lesson you''ll learn:

- What the assistant does for free, and what needs a plan.
- How plans and credits work, in plain words.
- How every change can be undone.
- What the Companion is, and what it is not.
- Where to turn if you are ever in danger.

## Meet the assistant

The round button with Bumling in it, at the bottom right of every screen, is the assistant. On a phone it sits above the tab bar. Tap it, and the **Bumling AI assistant** panel opens. The page under it stays in view, so you can watch things land.

**Close** folds the panel back into the button and keeps your chat.

## The free half: flows

Flows are short taps that cost nothing. Each one says where its answer lands. A few of them:

- **Check in for today** and **Mark the small act done**, which land on Daily.
- **Add a task** and **Add to a pyramid**, which land in Pillars.
- **Mark my not to do list** and **Add to my not to do list**.
- **Log my mood**, **Log my sleep**, **Log my stress** and **Log mindful minutes**.
- **Write in my journal**, which nobody else sees unless you share it.
- **Add money in or out** and **Set a money goal**, when Finance is on.

A flow for an app you have hidden does not show. Flows use the same steps as your own taps, so the same rules apply.

## The paid half: typing

Typing a line, like "move my edit task to Friday", needs a plan.

1. Type what you want in the box at the bottom.
2. Bumling does it in the app, as you, with the same rules as your own taps.
3. Each change comes back as a row with **Undo**.
4. Removing something, or settling money owed, waits for you to tap **Confirm**.
5. While it works, the send arrow turns into a **Stop** square. What was already done stays, each with its Undo.

It can also log movement, your eating check-in and the day''s gratitude. It reads your supplements only if you switch their table on with **Show to AI chat**, and then only on a model that keeps nothing.

Each typed reply says **Answered by** and the model''s name, so you always know it came from a model and not a built-in line.

Without a plan, you can still type a question about a word, like "what is a layer?", and get a plain answer.

## Privacy and the model

When a model is connected, a model picker shows under the panel''s header. Some models keep nothing you send. Only with one of those can the assistant read your trackers, your journal and your gratitude. It reads the journal and gratitude only when you ask about them, and only while you have switched on **Show to AI chat** for their tables. If one is off, it tells you so and where to switch it on. The panel tells you under the picker what the chosen model may read.

It can also read a whole table from **All tables**, but only one you open to it. Switch on **Show to AI chat** at the top of the table, or under **AI chat** on the Profile tab. Each one starts off, and the assistant and the Companion can read it but never change it. A table with other people''s details, such as your buyers, guests or chats, goes only to a model that keeps nothing, just like your journal.

Your life plan has a switch of its own. Turn on **Let AI chat read my life plan**, on your life map or under **AI chat** on the Profile tab, and the assistant and the Companion can read your plan in words. Showing the Life map tables to AI chat opens only their rows, not the plan. That is how your five areas rank, which relationships need work and the next step up for each, your focus, what moved at your last check, and when your next check is due. Only a model that keeps nothing reads it. It never gets what you ticked on your map, the lines you marked, your examples or your ideal day. With a band, it reads your band and where you sit inside it, never your picks, your circle, what you carry or your morning and evening cards. So when you ask what to work on, it can look at your plan first.

If you took the Discover quiz, you choose whether the assistant learns from it. Find **Let your results help** on your Discover results. Your Discover tables reach AI chat only while that is on too.

## Plans and credits, in plain words

Open the **Profile** tab and tap **Plans and credits**.

- **A credit** is a tiny slice of what the model costs to run, worked out from the words it reads and writes.
- **A plan** gives you a set number of credits for 30 days. Pro is ₹1,499 for 10,000 credits, Pro Max is ₹12,499 for 100,000, and Ultra is ₹49,999 for 400,000. Credits left at the end of a plan do not carry over.
- **A top up** adds extra credits on top of a plan. They are used after the plan''s own and stay until you use them.

The page shows your plan, what you used today and every credit in and out. Some free models cost no credits at all, but typing still needs a plan. Payments are not live yet, so picking a plan charges nothing, and the page tells you so.

## Meet the Companion

The Companion is a chat that knows how you are doing. It is not a therapist. It lives in the **Reflection** group and starts hidden, so show it under **Apps**.

1. Open **Companion**.
2. Tap a starter, like "I feel tired today", or type in **Say what is on your mind**.
3. It answers in a few warm, short lines.

With a plan and credits left, a model answers. Without them, the built-in companion answers for free. You never hit a paywall here. Each line says who answered. The Companion only reads: it never adds, ticks or removes anything for you.

Your mood, sleep and wellbeing reach only a model that keeps nothing. To clear the chat, tap the trash button. A sheet asks first, because it cannot be undone.

## If you are ever in danger

The Companion watches for words that sound like danger, before any model sees them. If it hears them, it tells you to talk to a person right now. If you are in immediate danger, call your local emergency number or go to the nearest hospital. In India you can call Tele-MANAS on 14416, at any hour. Tell someone you trust too.

kreators.app cannot help in an emergency. A real person can.

## What grows over time

The more you use the app, the more the assistant has to work with, always as you and never past your own rules. The Companion reads your day and your routine, so its answers fit. And you get time back for the things only you can do.

> **Pro tip:** start with the free flows for a week. When you notice you keep wishing you could just type it, that is the moment a plan is worth it.

> **Result:** you log a whole evening in one panel, undo anything you did not mean, and have a quiet place to talk when the day was heavy.

## The bottom line

The flows are free for everyone. Typing needs a plan, and credits pay for the model. Every change has an Undo, and nothing leaves your own rules. The Companion listens, and never charges you to talk. And in danger, a real person always comes first.', 18, 1);
UPDATE learning_items SET module_title = 'Your privacy and your data', body = 'You write things here that you would not post: how you slept, what stressed you, a page in your journal. So you should know who sees what. Most of it is yours alone, and you hold the switches for the rest.

In this lesson you''ll learn:

- What only you see, and what the team may read.
- What others may see, and the switch for each part.
- How your devices and your password work.
- How to see all your data as tables, change it, take it with you, or wipe it.

## What only you see

Some things in the app are for your eyes only. They never reach brands, the team, the leaderboard or your public page. A coach sees one only if you switch it on for them.

- **Your journal:** every entry, every prompt you wrote about, and your gratitude lines. A coach sees them only if you switch that table on for them, and the assistant only if you switch it on with **Show to AI chat**.
- **Your wellbeing logs:** mood, sleep, stress, mindful minutes, your movement and how you ate, and the one wellbeing score. Only a coach you said yes to can see the numbers, and only while you allow it.
- **Your supplements:** if you keep the list in Fitness, only you see it. A coach sees it only if you switch its table on for them, and the assistant only if you switch it on with **Show to AI chat**, on a model that keeps nothing.
- **Discover:** your quiz answers, your results and the add-ons, like love languages and how your mind works.
- **Your band finder answers:** your picks, what you carry, your circle and your morning and evening cards. A coach and the assistant see only your band and where you sit inside it, and only behind your own switches. If you are on the band finder pilot, the team also sees your finding and the band you chose, never your picks.
- **Your phone and date of birth:** asked once at sign-up, never shown to anyone.
- **Your year:** the grid of days on the Profile tab.
- **Emerging:** the patterns the app notices. They are worked out fresh each time you look, and never saved. A coach sees them only if you switch Patterns on.

Your tags, the words you picked on Profile or in the setup chat, mark the apps that fit you. They never show on your public page. Some badges are private too. The Focus, Reflection and Money families show only to you, and only counts are used for them, never what you wrote.

## What others may see, and your switch for it

### Your public page

Your public page is your front door. On the Profile tab, **See my public page** shows it and **Edit page** changes it.

Under **What is public** there are ten switches. **My page is public** comes first. Turn it off and the whole page hides from everyone but you. The rest need it on:

- **Show my social icons**, **Show my links**, **Show my portfolio** and **Show what I sell**.
- **Show my posts** and **Show my badges**.
- **Show my activity:** your level, streak and how many pillars are set up. This one starts off.
- **Let people add me as a friend** and **Let friends start a chat**.

Tap **Save profile** when you are done.

Others can open your page only while your account has an email. An account kept only on this device has a page nobody else sees, whatever the switches say. The same goes for anything others would see: a post, a chat, an event or a listing asks for an email first.

### The leaderboard

You are not on it until you tick **Show me on the leaderboard** on the Profile tab, and it needs an email too. Your journal and wellbeing never count there.

### A life coach

If you work with a coach, you pick what they see, in six parts: Daily and streaks, pillars and pyramids, routine and contract, life map answers, reflection and patterns. All are on for a new coach, and Patterns is off for a coach you had before. Reflection is your wellbeing numbers and saved reviews. The six parts never show your journal, gratitude, supplements, money or a note.

You can also share whole tables with one coach, one at a time, under **Tables your coach can see** on the Profile tab, or with **Show to my coach** at the top of each table. Each starts off, and a coach can read a table but never change it. A table that holds other people''s details, such as your buyers, guests, clients or chats, is never offered to a coach. Turn any part or table off, or end the link, at any time.

### Your tables and the team

**All tables** shows your own lists, from tasks and moods to money, clients and events, as tables. They sit in the same groups as the Apps page, each closed until you open it, and a table shows only while its app does. A super admin on the team can open your tables to help you or to look into a problem. They can read them, never change them, and never open your journal, gratitude or body and mind tables. They never see a table that holds other people''s details either: those are for you and AI chat alone. Each table they open or download is written in a log, and your export lists when. Your money in Finance is one of the tables they can read.

### The assistant

The assistant reads your journal and gratitude only when you ask it about them, and only while you have switched on **Show to AI chat** for each of their tables. Each one starts off. Even then, only a model that keeps nothing may read them, and the picker marks those models "keeps nothing". Switch a table off and any answer that read it is left out of what the chat sends next. Discover reaches it only as a short summary, and only if you switch on **Let the assistant learn from them**. Your Discover tables need that switch too.

A whole table from **All tables** reaches the assistant and the Companion only if you switch on **Show to AI chat** for it, at the top of the table or under **AI chat** on the Profile tab. Each one starts off. They can read it, but never change it. The journal, gratitude, the body and mind tables and any table with other people''s details still go only to a model that keeps nothing.

Your life plan reaches them only while **Let AI chat read my life plan** is on, on your life map or under **AI chat** on the Profile tab, and only on a model that keeps nothing. They read it in words: how your areas rank, what needs work and what moved. They never get your map walk, the lines you marked, your examples or a score made from what you logged. With a band, they read your band and where you sit inside it, never your picks, your circle or what you carry.

### People you talk to

- **Post anonymously:** in Community you can post or reply under a made-up name. Others never see who you are.
- **Block:** in Bond, block anyone. Neither of you sees the other''s posts or friend asks. **People you blocked** lets you lift it later.
- **Inside a Bond chat:** **Block** closes that one chat, both ways. **Report this chat** sends its recent lines to the team, even a line deleted in the last thirty days. Nobody else ever reads a deleted line.
- **Your email stays yours:** a creator you buy from sees your name and @username, never your email, unless you tick **Share my email** on a free download.
- **No live links:** a web address in a post or a chat shows as plain text.

## Your privacy choices

The first time you visit, a small card called **Your privacy** asks about three things. All three start off.

- **Remember which link brought me:** a cookie for thirty days that tells a creator which link sent you.
- **Show videos from YouTube and Vimeo:** off means a video waits until you tap it.
- **Send me news and offers by email:** off means only the mail you need, like receipts.

**Reject all** and **Accept all** look the same, so neither is pushed. **Choose for each** opens the three switches. To change your mind later, open **Privacy choices** on the Profile tab. Each tick saves at once.

## Your devices and your password

- **Four devices at once:** your account can be open on four phones or laptops. Sign in on a fifth and the oldest one is signed out. That device then says why.
- **Change password:** on the Profile tab, under Account. Every other device is then signed out.
- **Sign out everywhere:** beside **Change password**. It signs out every other device at once, and this one too if you switch on **Sign out this device too**.
- **Ninety days away:** with an email on your account, a device you have not opened for 90 days is signed out, and it says why. An account kept only on its device is never signed out this way.
- **Forgot it:** the sign-in screen has **Forgot your password?** It mails you a link that works for thirty minutes.
- **Your clock:** on the Profile tab, under **Settings**, **Your details** holds **Dates and times**. It sets your time zone and how dates and clocks read. Every screen and every reminder follows it, and printed paper keeps its own. If your device is on another clock, **Use this zone** moves you to it.
- **Your calendar:** under **Calendar**, **Show my tasks in my calendar** starts off. It shows task titles, pillars, priorities and times, never your notes or journal. **Make a fresh link** stops the old one.

> **Pro tip:** if you lose a phone, tap **Sign out everywhere** from any other device. If someone may know your password, change it too.

## Take it with you, or wipe it

Open **All tables** to see your tasks, trackers, money and more as tables. Sort it, filter it, search it, then copy the rows you tick or download them as a CSV file.

You can change your own rows there too, and only you can.

- **Edit:** tap a cell under a pencil, or tick one row and tap **Edit** to change it in a form. Edit works on one row at a time.
- **Remove:** the button beside **Edit** uses the app''s own word, such as **Delete**, **Withdraw** or **Leave**. A small thing of your own, like a mood, asks for a second tap. Several rows, or anything with money, history or someone else''s access, ask in a sheet that counts what will happen first.
- **Select all:** it takes every row that matches, a hundred at a time. **Do the next 100** goes on.
- **Records stay:** xp, points, orders, badges and signed paper are greyed, with the reason beside them. A done task can go, and its xp stays.
- **Older days:** water, gratitude, supplement ticks and routine days keep to today and yesterday on their own screens. Here, an older day can change or go too.

Every change goes through the app''s own screen, so its rules and waits still apply. A coach, AI chat and a super admin can only read the tables the rules above let them see, and never change a row.

On the Profile tab, open **Account** under Settings. The **Your data** card inside it has three buttons. If your account has a password, each one asks for it first, so nobody else holding your phone can do these.

1. **Export my data:** everything we hold about you, as one file you can keep.
2. **Erase everything:** your pillars, xp, streak and badges go, and you start over. A sheet asks first, with a red **Yes, erase everything** and **Keep my progress**. After it, the setup chat opens again. Your journal, gratitude, trackers and Fitness logs stay.
3. **Delete my account:** a sheet lists what happens. You type DELETE, and your password if you have one, then tap **Delete my account**. Your name, page, pillars, logs, journal and messages are gone. Your events, runs and sessions still to come are cancelled, and whoever was coming is told. What you never sold goes, and what you sold is archived for the people who bought it. Money records and what others rely on stay, without your name. A note already in someone else''s inbox keeps the words it was written with.

### If you stay away for a year

An account nobody opens for a year is closed, so it is not kept for ever. A month before, a note in the app, and an email if you have one, says so. That gives you time to come back, or to download your data first. While it is closed, nobody sees your page and you leave the boards. For thirty days, signing in opens it again with nothing lost. An account kept only on its device opens again from that device. After the thirty days, it is deleted the same way as **Delete my account**. A paid plan that is still running keeps an account open.

> **Result:** you know what is yours alone, which switch shares each part, how to change your own rows, and how to leave with your data.

## The bottom line

Your inner life stays yours: journal, wellbeing, Discover and your tags. Everything you share has a switch you own. And you can take your data with you, or wipe it, at any time.', sequence = 19 WHERE id = 'prog-onboarding-l15' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l15', 'prog-onboarding', 'Your privacy and your data', 'lesson', NULL, 'You write things here that you would not post: how you slept, what stressed you, a page in your journal. So you should know who sees what. Most of it is yours alone, and you hold the switches for the rest.

In this lesson you''ll learn:

- What only you see, and what the team may read.
- What others may see, and the switch for each part.
- How your devices and your password work.
- How to see all your data as tables, change it, take it with you, or wipe it.

## What only you see

Some things in the app are for your eyes only. They never reach brands, the team, the leaderboard or your public page. A coach sees one only if you switch it on for them.

- **Your journal:** every entry, every prompt you wrote about, and your gratitude lines. A coach sees them only if you switch that table on for them, and the assistant only if you switch it on with **Show to AI chat**.
- **Your wellbeing logs:** mood, sleep, stress, mindful minutes, your movement and how you ate, and the one wellbeing score. Only a coach you said yes to can see the numbers, and only while you allow it.
- **Your supplements:** if you keep the list in Fitness, only you see it. A coach sees it only if you switch its table on for them, and the assistant only if you switch it on with **Show to AI chat**, on a model that keeps nothing.
- **Discover:** your quiz answers, your results and the add-ons, like love languages and how your mind works.
- **Your band finder answers:** your picks, what you carry, your circle and your morning and evening cards. A coach and the assistant see only your band and where you sit inside it, and only behind your own switches. If you are on the band finder pilot, the team also sees your finding and the band you chose, never your picks.
- **Your phone and date of birth:** asked once at sign-up, never shown to anyone.
- **Your year:** the grid of days on the Profile tab.
- **Emerging:** the patterns the app notices. They are worked out fresh each time you look, and never saved. A coach sees them only if you switch Patterns on.

Your tags, the words you picked on Profile or in the setup chat, mark the apps that fit you. They never show on your public page. Some badges are private too. The Focus, Reflection and Money families show only to you, and only counts are used for them, never what you wrote.

## What others may see, and your switch for it

### Your public page

Your public page is your front door. On the Profile tab, **See my public page** shows it and **Edit page** changes it.

Under **What is public** there are ten switches. **My page is public** comes first. Turn it off and the whole page hides from everyone but you. The rest need it on:

- **Show my social icons**, **Show my links**, **Show my portfolio** and **Show what I sell**.
- **Show my posts** and **Show my badges**.
- **Show my activity:** your level, streak and how many pillars are set up. This one starts off.
- **Let people add me as a friend** and **Let friends start a chat**.

Tap **Save profile** when you are done.

Others can open your page only while your account has an email. An account kept only on this device has a page nobody else sees, whatever the switches say. The same goes for anything others would see: a post, a chat, an event or a listing asks for an email first.

### The leaderboard

You are not on it until you tick **Show me on the leaderboard** on the Profile tab, and it needs an email too. Your journal and wellbeing never count there.

### A life coach

If you work with a coach, you pick what they see, in six parts: Daily and streaks, pillars and pyramids, routine and contract, life map answers, reflection and patterns. All are on for a new coach, and Patterns is off for a coach you had before. Reflection is your wellbeing numbers and saved reviews. The six parts never show your journal, gratitude, supplements, money or a note.

You can also share whole tables with one coach, one at a time, under **Tables your coach can see** on the Profile tab, or with **Show to my coach** at the top of each table. Each starts off, and a coach can read a table but never change it. A table that holds other people''s details, such as your buyers, guests, clients or chats, is never offered to a coach. Turn any part or table off, or end the link, at any time.

### Your tables and the team

**All tables** shows your own lists, from tasks and moods to money, clients and events, as tables. They sit in the same groups as the Apps page, each closed until you open it, and a table shows only while its app does. A super admin on the team can open your tables to help you or to look into a problem. They can read them, never change them, and never open your journal, gratitude or body and mind tables. They never see a table that holds other people''s details either: those are for you and AI chat alone. Each table they open or download is written in a log, and your export lists when. Your money in Finance is one of the tables they can read.

### The assistant

The assistant reads your journal and gratitude only when you ask it about them, and only while you have switched on **Show to AI chat** for each of their tables. Each one starts off. Even then, only a model that keeps nothing may read them, and the picker marks those models "keeps nothing". Switch a table off and any answer that read it is left out of what the chat sends next. Discover reaches it only as a short summary, and only if you switch on **Let the assistant learn from them**. Your Discover tables need that switch too.

A whole table from **All tables** reaches the assistant and the Companion only if you switch on **Show to AI chat** for it, at the top of the table or under **AI chat** on the Profile tab. Each one starts off. They can read it, but never change it. The journal, gratitude, the body and mind tables and any table with other people''s details still go only to a model that keeps nothing.

Your life plan reaches them only while **Let AI chat read my life plan** is on, on your life map or under **AI chat** on the Profile tab, and only on a model that keeps nothing. They read it in words: how your areas rank, what needs work and what moved. They never get your map walk, the lines you marked, your examples or a score made from what you logged. With a band, they read your band and where you sit inside it, never your picks, your circle or what you carry.

### People you talk to

- **Post anonymously:** in Community you can post or reply under a made-up name. Others never see who you are.
- **Block:** in Bond, block anyone. Neither of you sees the other''s posts or friend asks. **People you blocked** lets you lift it later.
- **Inside a Bond chat:** **Block** closes that one chat, both ways. **Report this chat** sends its recent lines to the team, even a line deleted in the last thirty days. Nobody else ever reads a deleted line.
- **Your email stays yours:** a creator you buy from sees your name and @username, never your email, unless you tick **Share my email** on a free download.
- **No live links:** a web address in a post or a chat shows as plain text.

## Your privacy choices

The first time you visit, a small card called **Your privacy** asks about three things. All three start off.

- **Remember which link brought me:** a cookie for thirty days that tells a creator which link sent you.
- **Show videos from YouTube and Vimeo:** off means a video waits until you tap it.
- **Send me news and offers by email:** off means only the mail you need, like receipts.

**Reject all** and **Accept all** look the same, so neither is pushed. **Choose for each** opens the three switches. To change your mind later, open **Privacy choices** on the Profile tab. Each tick saves at once.

## Your devices and your password

- **Four devices at once:** your account can be open on four phones or laptops. Sign in on a fifth and the oldest one is signed out. That device then says why.
- **Change password:** on the Profile tab, under Account. Every other device is then signed out.
- **Sign out everywhere:** beside **Change password**. It signs out every other device at once, and this one too if you switch on **Sign out this device too**.
- **Ninety days away:** with an email on your account, a device you have not opened for 90 days is signed out, and it says why. An account kept only on its device is never signed out this way.
- **Forgot it:** the sign-in screen has **Forgot your password?** It mails you a link that works for thirty minutes.
- **Your clock:** on the Profile tab, under **Settings**, **Your details** holds **Dates and times**. It sets your time zone and how dates and clocks read. Every screen and every reminder follows it, and printed paper keeps its own. If your device is on another clock, **Use this zone** moves you to it.
- **Your calendar:** under **Calendar**, **Show my tasks in my calendar** starts off. It shows task titles, pillars, priorities and times, never your notes or journal. **Make a fresh link** stops the old one.

> **Pro tip:** if you lose a phone, tap **Sign out everywhere** from any other device. If someone may know your password, change it too.

## Take it with you, or wipe it

Open **All tables** to see your tasks, trackers, money and more as tables. Sort it, filter it, search it, then copy the rows you tick or download them as a CSV file.

You can change your own rows there too, and only you can.

- **Edit:** tap a cell under a pencil, or tick one row and tap **Edit** to change it in a form. Edit works on one row at a time.
- **Remove:** the button beside **Edit** uses the app''s own word, such as **Delete**, **Withdraw** or **Leave**. A small thing of your own, like a mood, asks for a second tap. Several rows, or anything with money, history or someone else''s access, ask in a sheet that counts what will happen first.
- **Select all:** it takes every row that matches, a hundred at a time. **Do the next 100** goes on.
- **Records stay:** xp, points, orders, badges and signed paper are greyed, with the reason beside them. A done task can go, and its xp stays.
- **Older days:** water, gratitude, supplement ticks and routine days keep to today and yesterday on their own screens. Here, an older day can change or go too.

Every change goes through the app''s own screen, so its rules and waits still apply. A coach, AI chat and a super admin can only read the tables the rules above let them see, and never change a row.

On the Profile tab, open **Account** under Settings. The **Your data** card inside it has three buttons. If your account has a password, each one asks for it first, so nobody else holding your phone can do these.

1. **Export my data:** everything we hold about you, as one file you can keep.
2. **Erase everything:** your pillars, xp, streak and badges go, and you start over. A sheet asks first, with a red **Yes, erase everything** and **Keep my progress**. After it, the setup chat opens again. Your journal, gratitude, trackers and Fitness logs stay.
3. **Delete my account:** a sheet lists what happens. You type DELETE, and your password if you have one, then tap **Delete my account**. Your name, page, pillars, logs, journal and messages are gone. Your events, runs and sessions still to come are cancelled, and whoever was coming is told. What you never sold goes, and what you sold is archived for the people who bought it. Money records and what others rely on stay, without your name. A note already in someone else''s inbox keeps the words it was written with.

### If you stay away for a year

An account nobody opens for a year is closed, so it is not kept for ever. A month before, a note in the app, and an email if you have one, says so. That gives you time to come back, or to download your data first. While it is closed, nobody sees your page and you leave the boards. For thirty days, signing in opens it again with nothing lost. An account kept only on its device opens again from that device. After the thirty days, it is deleted the same way as **Delete my account**. A paid plan that is still running keeps an account open.

> **Result:** you know what is yours alone, which switch shares each part, how to change your own rows, and how to leave with your data.

## The bottom line

Your inner life stays yours: journal, wellbeing, Discover and your tags. Everything you share has a switch you own. And you can take your data with you, or wipe it, at any time.', 19, 1);
UPDATE learning_items SET sequence = 20 WHERE id = 'prog-onboarding-l16' AND program_id = 'prog-onboarding';
UPDATE learning_items SET sequence = 21 WHERE id = 'prog-onboarding-l17' AND program_id = 'prog-onboarding';
