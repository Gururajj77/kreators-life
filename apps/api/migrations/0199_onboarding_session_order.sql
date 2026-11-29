-- 0199: the onboarding lessons that teach the strategy session in its new order (2026-11-29, step 2 of the founder's life plan), from
-- their files by scripts/onboarding-guide/build.mjs --sync, --only 02,03,05. 03: the five areas first (what matters most, moved with the
-- up and down arrows, and how hard each is, 1 to 5, with the setup chat's answers as suggestions), the map walked once in three parts with
-- Say it in your own words, what needs work (every relationship below Courage, any number) with its next step up, three examples for a
-- placement at Inner light or higher, what gets in the way, the last day and the ideal day, a focus of any number of pillars, the routine
-- moving toward the ideal day, and What comes next (the areas ranked, the order to work through, the apps with Show, the next check);
-- no star ratings or question about last week any more. 02: start with the pillars that need work, not one or two. 05: wake-up and
-- lights out move toward the ideal day (03 was in 0190, 02 in 0192 and 05 in 0192 and 0197 too; this file runs later, so its words win).
-- Titles and words only; no lesson's place in School changes.

UPDATE learning_items SET module_title = 'The seven pillars and the pyramid', body = 'Your life is not one thing. It is work, friends, family, love, yourself, the people who teach you, and what you believe in. When one of them is weak, the others feel it. kreators.app gives each of these a place of its own, called a pillar.

In this lesson you''ll learn:

- What the seven pillars are, and who guides each one.
- How every pillar is built as a pyramid with six layers.
- What happens when you tick a task.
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

- **The strategy session**, on the dark card at the top of Pillars. It sets up the pillars you most need to work on, along with a routine and a plan. The next lesson covers it.
- **One pillar at a time.** Tap a pillar card that says "Not asked yet". Its guide asks you three short questions. Then you see what was built from your answers, and you tap **Set up 1 pillar**. You get a foundation, a guiding principle, a value goal, a goal outcome, a project and three tasks.

If you answered the questions but did not set it up, the pillar''s page offers the same pyramid again. It also has **Or start by hand with a foundation**, so you can write each layer yourself.

## Inside a pillar

Tap a set-up pillar to open its page.

- **Tasks to do** lists the open tasks for this pillar, with **Add a task** under them. A task needs a project to hang from.
- **The pyramid** shows each layer. Open a layer to see what is there, change it, or add to it. A layer only opens for adding after the one above it has something in it.
- A project with a due day shows its pace: **On track**, **Slipping** or **Behind**. That comes from how many of its tasks are done, set against how much time has gone. Tap **Add a due day to see the pace.** to set one.

Tap any item to change or remove it. Removing asks first, since it takes everything under it too.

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

Seven pillars, one for each relationship. Each is a pyramid, from the foundation at the top to today''s task at the point. Tick the task, and the glow runs all the way up.' WHERE id = 'prog-onboarding-l02' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l02', 'prog-onboarding', 'The seven pillars and the pyramid', 'lesson', NULL, 'Your life is not one thing. It is work, friends, family, love, yourself, the people who teach you, and what you believe in. When one of them is weak, the others feel it. kreators.app gives each of these a place of its own, called a pillar.

In this lesson you''ll learn:

- What the seven pillars are, and who guides each one.
- How every pillar is built as a pyramid with six layers.
- What happens when you tick a task.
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

- **The strategy session**, on the dark card at the top of Pillars. It sets up the pillars you most need to work on, along with a routine and a plan. The next lesson covers it.
- **One pillar at a time.** Tap a pillar card that says "Not asked yet". Its guide asks you three short questions. Then you see what was built from your answers, and you tap **Set up 1 pillar**. You get a foundation, a guiding principle, a value goal, a goal outcome, a project and three tasks.

If you answered the questions but did not set it up, the pillar''s page offers the same pyramid again. It also has **Or start by hand with a foundation**, so you can write each layer yourself.

## Inside a pillar

Tap a set-up pillar to open its page.

- **Tasks to do** lists the open tasks for this pillar, with **Add a task** under them. A task needs a project to hang from.
- **The pyramid** shows each layer. Open a layer to see what is there, change it, or add to it. A layer only opens for adding after the one above it has something in it.
- A project with a due day shows its pace: **On track**, **Slipping** or **Behind**. That comes from how many of its tasks are done, set against how much time has gone. Tap **Add a due day to see the pace.** to set one.

Tap any item to change or remove it. Removing asks first, since it takes everything under it too.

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
UPDATE learning_items SET module_title = 'The strategy session and your life map', body = 'Some days you want the whole picture: which areas of your life need care, which relationships drag you down, and what to work on first. That is what the strategy session is for. It takes a few minutes, and you leave with a map, a routine and a plan.

In this lesson you''ll learn:

- How you put your five areas of life in order, and say how hard each one is.
- How one walk down the map finds every relationship that needs work.
- What your core, your floor and the Courage line mean.
- How your focus, routine and contract are built from your last day and your ideal day.
- What comes next: your areas ranked, the apps that fit, and your next check.

## Starting the session

On the **Pillars** tab, tap the dark card **Set up your pillars: the strategy session**. It opens as a chat, like the setup chat. Bumling hosts most of it. Lumen, guide to faith, hosts the part about practices. Each pillar''s own guide asks that pillar''s questions.

The header has **Start over** and **Close**. What you finish stays saved, so you can come back later. Under each card, **Tell me more** explains it, and **Change my last answer** takes you one step back. Stuck on a word, like "floor"? Type it in the box at the bottom, and Bumling explains it.

## Part one: your five areas

Bumling starts with the frame. A good life rests on five areas, each holding up the next, and on your seven relationships. Then one card asks two things.

1. **What matters most to you?** The five start in their usual order: physical, financial, mental, emotional, spiritual. Use the up and down arrows at the right of each row to move the one that matters most to the top. Leave them as they are to skip this. The button reads **Next** until you move one, then **That is my order**.
2. **How hard is each right now?** Each area has five boxes, from 1, not a struggle, to 5, the biggest struggle. Skip one if you are not sure. **Clear** takes a pick back.

If you did the setup chat, a box called **From your setup** may sit on the card. It turns what you said there into suggestions, like **Put Financial first** or **Set to Some struggle**, each with a short line on why. Nothing changes until you tap one, and a used one shows a tick.

On a phone, the main button stays just above the typing box, so you never scroll back up for it.

## Part two: your map

Next you walk the map once. It is sixteen feelings in three parts: **At ease** at the top, then **Owning it**, then **Stuck**. Each feeling comes with how it sounds in your head, like "I''m scared and I''m doing it anyway" for Courage. It also carries two tags: its number on the scale and its dimension. You still pick by the words.

1. For each feeling, tap the relationships where it shows up for you, on good days and on bad ones. A feeling can show up in many, or in none.
2. **Next** and **Back** move you between the three parts.
3. On the first part, Love, Teachers and Faith each have a switch, like **Love is not part of my life now**. Set one aside and it stays off the map and gets no pyramid.
4. If words come easier than lists, open **Say it in your own words**. Pick a relationship, type how it feels, and tap **Read my words**. It suggests feelings. Tap **Yes, tick these**, or **No, I will pick**. With a plan, **Read with AI** does the same with a model that keeps nothing.
5. On the last part, tap **That is my map**. A relationship with nothing ticked stays off the map this time, and the card names it.

## Core, floor and Courage

From your ticks, the app finds two points for each relationship.

- **Your core:** where you usually live. It is where most of your ticks sit.
- **Your floor:** where you drop under stress. It is the lowest feeling you ticked.

Courage is the line that matters most. Below it, fear, blame or shame run the show. At Courage and above, you show up even when it is hard. A big drop, more than 150 between floor and core, gets a note to check it each week.

## Part three: what needs work

Every relationship whose floor drops below Courage needs work. Any number can, not only one or two. Bumling lists each one with why, and its **Next step up**: one feeling above your floor, in that relationship''s own words. That is the aim for now, not a jump to the top.

Tap **Got it** to go on, or **Change my map** to walk it again. If nothing drops below Courage, the chat says that is a strong start.

## Part four: three examples

Did you place a relationship at Inner light or higher? Then Bumling checks it with three everyday examples. Mark each one **Often**, **Sometimes** or **Not really**, then tap **That is how often**. A pattern that keeps coming back counts, not only last week.

If two of the three happen, your placement stands. With fewer, the map holds that relationship at Acceptance for now. It is not a punishment. The plan is built from where you act, not where you hope.

> **Pro tip:** tick the hard feelings too. A map that only shows good days cannot help you on bad ones.

## Part five: what gets in the way

Next, you name your fears and insecurities. A fear shows up when you are about to act. An insecurity is what you worry other people notice. Pick any that fit, or add your own words. Tie each one to the relationship it holds back, and say how heavy an insecurity feels, from A little to Very heavy. Then tap **That is what gets in the way**. Sending it empty is a fine answer.

## Part six: your last day and your ideal day

One card asks about two days.

- **Your last day:** how your last usual day really went. When you woke up, when the lights went out, and when work started and ended. If you like, add a gym time and what your last hour before sleep usually is.
- **Your ideal day:** the day you would like, in two times, wake-up and lights out. It starts as a copy of your last day, so change what you want to move. Under it, the card says what will move, like "Wake-up 1 hr 30 min earlier." It needs 12 to 20 hours between waking up and lights out.

Tap **That is my day**. Your routine starts from the last day, not a perfect one, and moves toward the ideal one.

## Part seven: your focus

Bumling shows your map: each relationship you placed, from where you drop under stress to where you usually live. Every relationship that needs work starts ticked, however many there are. If nothing drops below Courage, Bumling picks where to start from what matters most to you.

Untick any you want to leave for later, or tick more. Keep at least one, then tap **Work on these**. Each one you keep gets its own pyramid. More pillars means more small tasks each day, so keep what you can carry. The rest stay on your map, and you can set one up later from Pillars.

## Part eight: routine, practices and the contract

- **Your routine:** six blocks for the day. They are the morning routine, food and water, work, people, learning and reflection, and lights out. You tick each block on Daily as you do it, and the morning has its own short steps too. Each block fits your last day: if work runs late, people and learning move to the time that is left, and nothing runs past lights out. Each week you keep your deal, wake-up and lights out move thirty minutes toward your ideal day, until you get there. If your ideal day matches your last day, they stay where they are.
- **Practices:** Lumen offers a mantra, a breathing exercise, a line to say and something to read. You can use your own words, or none for now.
- **The contract:** how many days a week you will keep the routine (five to start), a check-in time, and what a short week costs. A short week never moves your times. On top of that, you pick from three: the streak breaks, only the times wait, or the coach sees it. You sign by typing your name, then tap **Sign it**.
- **The live call:** a switch on the same card, **I would like a live call with a coach**. A person goes through your answers with you, for ₹10,000. Say yes and your ask goes to the team, who write to you to set a time. Nothing is charged yet, and saying no changes nothing. You can also ask later from the contract on your life map.

On your check-in time, a reminder lands in your inbox on any day you have not checked in.

Each week runs Monday to Sunday. Once your Sunday is over, the app checks it and tells you in your inbox. A kept week moves your times and adds a week to your routine streak. A short week moves nothing and costs what you picked. Your routine card on Daily shows this week''s times and what happened.

## Part nine: your pillars

Now each focus pillar''s guide asks a few short questions. A question with choices also has **Write my own**. Then one card lets you pick the value goal and project for each pillar, from six of each, each with a plain why. Tap **Build my pillars**, and every pillar in your focus gets its pyramid.

## What comes next

The chat ends by showing what your answers built.

- **Your pyramids:** one for each focus pillar, from the foundation at the top to your first task at the point.
- **Your five areas:** in their usual order, each with where it ranks for you now and the main reason why. The rank mixes your order, how hard each area is, what you log in its app, and the relationships below Courage that hold it up. So it moves as those change.
- **The order to work through:** what needs work comes first. Start with your focus pillars this month. When those hold at Courage, move on to the next one.
- **Apps for your areas:** the app that looks after each one, the top area first, like Finance for Financial or Mood for Emotional. Tap **Show** to add one to your apps. Nothing is shown unless you tap it.
- **Your next check:** the date to run the session again, about thirty days on.

Then pick **Open my pillars**, or **Add my interests** first.

## Your life map

Everything the session found is kept on the Pillars tab, under the pillar list, as **Your life map**.

- **Month one:** your focus pillars.
- **Where each one sits:** a bar from floor to core for each relationship you placed, with a thin line for Courage.
- **Part of your life?:** switches to set Love, Teachers or Faith aside, or to bring one back.
- **The whole map**, **What gets in the way**, **Your routine** and **The contract**, with the dates of your next weekly check and monthly review.

A session from before the areas and the ideal day came in also keeps **Day zero scores**, the star ratings it asked for then.

You can change the routine right there. A block that would end before it starts, or start while you are asleep, is not saved, and the field says why. Each pillar card above it also shows its line from floor to core.

## What emerges and what develops

The first map is a starting point, not a grade. Over weeks, your routine streak grows, your times move toward your ideal day, and your focus pillars fill with xp. As you log, the ranks of your areas move too. On your next check, tap **Run the session again**. **Place me again** walks it from your areas, with your last answers filled in. **Keep my map, go to the focus** skips straight to the focus. The real growth is a floor that rises: dropping less far on hard days.

> **Result:** you know which area comes first for you and which relationships need work. You have a focus of as many as you chose, a routine that moves toward your ideal day, and a signed plan.

## The bottom line

The strategy session ranks your five areas, walks the map once, and finds every relationship that drops below Courage. It builds a routine from your last day that moves toward your ideal one, with a contract around it. Then it shows the apps that fit and dates your next check. Run it again whenever you want to see how far you have come.' WHERE id = 'prog-onboarding-l03' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l03', 'prog-onboarding', 'The strategy session and your life map', 'lesson', NULL, 'Some days you want the whole picture: which areas of your life need care, which relationships drag you down, and what to work on first. That is what the strategy session is for. It takes a few minutes, and you leave with a map, a routine and a plan.

In this lesson you''ll learn:

- How you put your five areas of life in order, and say how hard each one is.
- How one walk down the map finds every relationship that needs work.
- What your core, your floor and the Courage line mean.
- How your focus, routine and contract are built from your last day and your ideal day.
- What comes next: your areas ranked, the apps that fit, and your next check.

## Starting the session

On the **Pillars** tab, tap the dark card **Set up your pillars: the strategy session**. It opens as a chat, like the setup chat. Bumling hosts most of it. Lumen, guide to faith, hosts the part about practices. Each pillar''s own guide asks that pillar''s questions.

The header has **Start over** and **Close**. What you finish stays saved, so you can come back later. Under each card, **Tell me more** explains it, and **Change my last answer** takes you one step back. Stuck on a word, like "floor"? Type it in the box at the bottom, and Bumling explains it.

## Part one: your five areas

Bumling starts with the frame. A good life rests on five areas, each holding up the next, and on your seven relationships. Then one card asks two things.

1. **What matters most to you?** The five start in their usual order: physical, financial, mental, emotional, spiritual. Use the up and down arrows at the right of each row to move the one that matters most to the top. Leave them as they are to skip this. The button reads **Next** until you move one, then **That is my order**.
2. **How hard is each right now?** Each area has five boxes, from 1, not a struggle, to 5, the biggest struggle. Skip one if you are not sure. **Clear** takes a pick back.

If you did the setup chat, a box called **From your setup** may sit on the card. It turns what you said there into suggestions, like **Put Financial first** or **Set to Some struggle**, each with a short line on why. Nothing changes until you tap one, and a used one shows a tick.

On a phone, the main button stays just above the typing box, so you never scroll back up for it.

## Part two: your map

Next you walk the map once. It is sixteen feelings in three parts: **At ease** at the top, then **Owning it**, then **Stuck**. Each feeling comes with how it sounds in your head, like "I''m scared and I''m doing it anyway" for Courage. It also carries two tags: its number on the scale and its dimension. You still pick by the words.

1. For each feeling, tap the relationships where it shows up for you, on good days and on bad ones. A feeling can show up in many, or in none.
2. **Next** and **Back** move you between the three parts.
3. On the first part, Love, Teachers and Faith each have a switch, like **Love is not part of my life now**. Set one aside and it stays off the map and gets no pyramid.
4. If words come easier than lists, open **Say it in your own words**. Pick a relationship, type how it feels, and tap **Read my words**. It suggests feelings. Tap **Yes, tick these**, or **No, I will pick**. With a plan, **Read with AI** does the same with a model that keeps nothing.
5. On the last part, tap **That is my map**. A relationship with nothing ticked stays off the map this time, and the card names it.

## Core, floor and Courage

From your ticks, the app finds two points for each relationship.

- **Your core:** where you usually live. It is where most of your ticks sit.
- **Your floor:** where you drop under stress. It is the lowest feeling you ticked.

Courage is the line that matters most. Below it, fear, blame or shame run the show. At Courage and above, you show up even when it is hard. A big drop, more than 150 between floor and core, gets a note to check it each week.

## Part three: what needs work

Every relationship whose floor drops below Courage needs work. Any number can, not only one or two. Bumling lists each one with why, and its **Next step up**: one feeling above your floor, in that relationship''s own words. That is the aim for now, not a jump to the top.

Tap **Got it** to go on, or **Change my map** to walk it again. If nothing drops below Courage, the chat says that is a strong start.

## Part four: three examples

Did you place a relationship at Inner light or higher? Then Bumling checks it with three everyday examples. Mark each one **Often**, **Sometimes** or **Not really**, then tap **That is how often**. A pattern that keeps coming back counts, not only last week.

If two of the three happen, your placement stands. With fewer, the map holds that relationship at Acceptance for now. It is not a punishment. The plan is built from where you act, not where you hope.

> **Pro tip:** tick the hard feelings too. A map that only shows good days cannot help you on bad ones.

## Part five: what gets in the way

Next, you name your fears and insecurities. A fear shows up when you are about to act. An insecurity is what you worry other people notice. Pick any that fit, or add your own words. Tie each one to the relationship it holds back, and say how heavy an insecurity feels, from A little to Very heavy. Then tap **That is what gets in the way**. Sending it empty is a fine answer.

## Part six: your last day and your ideal day

One card asks about two days.

- **Your last day:** how your last usual day really went. When you woke up, when the lights went out, and when work started and ended. If you like, add a gym time and what your last hour before sleep usually is.
- **Your ideal day:** the day you would like, in two times, wake-up and lights out. It starts as a copy of your last day, so change what you want to move. Under it, the card says what will move, like "Wake-up 1 hr 30 min earlier." It needs 12 to 20 hours between waking up and lights out.

Tap **That is my day**. Your routine starts from the last day, not a perfect one, and moves toward the ideal one.

## Part seven: your focus

Bumling shows your map: each relationship you placed, from where you drop under stress to where you usually live. Every relationship that needs work starts ticked, however many there are. If nothing drops below Courage, Bumling picks where to start from what matters most to you.

Untick any you want to leave for later, or tick more. Keep at least one, then tap **Work on these**. Each one you keep gets its own pyramid. More pillars means more small tasks each day, so keep what you can carry. The rest stay on your map, and you can set one up later from Pillars.

## Part eight: routine, practices and the contract

- **Your routine:** six blocks for the day. They are the morning routine, food and water, work, people, learning and reflection, and lights out. You tick each block on Daily as you do it, and the morning has its own short steps too. Each block fits your last day: if work runs late, people and learning move to the time that is left, and nothing runs past lights out. Each week you keep your deal, wake-up and lights out move thirty minutes toward your ideal day, until you get there. If your ideal day matches your last day, they stay where they are.
- **Practices:** Lumen offers a mantra, a breathing exercise, a line to say and something to read. You can use your own words, or none for now.
- **The contract:** how many days a week you will keep the routine (five to start), a check-in time, and what a short week costs. A short week never moves your times. On top of that, you pick from three: the streak breaks, only the times wait, or the coach sees it. You sign by typing your name, then tap **Sign it**.
- **The live call:** a switch on the same card, **I would like a live call with a coach**. A person goes through your answers with you, for ₹10,000. Say yes and your ask goes to the team, who write to you to set a time. Nothing is charged yet, and saying no changes nothing. You can also ask later from the contract on your life map.

On your check-in time, a reminder lands in your inbox on any day you have not checked in.

Each week runs Monday to Sunday. Once your Sunday is over, the app checks it and tells you in your inbox. A kept week moves your times and adds a week to your routine streak. A short week moves nothing and costs what you picked. Your routine card on Daily shows this week''s times and what happened.

## Part nine: your pillars

Now each focus pillar''s guide asks a few short questions. A question with choices also has **Write my own**. Then one card lets you pick the value goal and project for each pillar, from six of each, each with a plain why. Tap **Build my pillars**, and every pillar in your focus gets its pyramid.

## What comes next

The chat ends by showing what your answers built.

- **Your pyramids:** one for each focus pillar, from the foundation at the top to your first task at the point.
- **Your five areas:** in their usual order, each with where it ranks for you now and the main reason why. The rank mixes your order, how hard each area is, what you log in its app, and the relationships below Courage that hold it up. So it moves as those change.
- **The order to work through:** what needs work comes first. Start with your focus pillars this month. When those hold at Courage, move on to the next one.
- **Apps for your areas:** the app that looks after each one, the top area first, like Finance for Financial or Mood for Emotional. Tap **Show** to add one to your apps. Nothing is shown unless you tap it.
- **Your next check:** the date to run the session again, about thirty days on.

Then pick **Open my pillars**, or **Add my interests** first.

## Your life map

Everything the session found is kept on the Pillars tab, under the pillar list, as **Your life map**.

- **Month one:** your focus pillars.
- **Where each one sits:** a bar from floor to core for each relationship you placed, with a thin line for Courage.
- **Part of your life?:** switches to set Love, Teachers or Faith aside, or to bring one back.
- **The whole map**, **What gets in the way**, **Your routine** and **The contract**, with the dates of your next weekly check and monthly review.

A session from before the areas and the ideal day came in also keeps **Day zero scores**, the star ratings it asked for then.

You can change the routine right there. A block that would end before it starts, or start while you are asleep, is not saved, and the field says why. Each pillar card above it also shows its line from floor to core.

## What emerges and what develops

The first map is a starting point, not a grade. Over weeks, your routine streak grows, your times move toward your ideal day, and your focus pillars fill with xp. As you log, the ranks of your areas move too. On your next check, tap **Run the session again**. **Place me again** walks it from your areas, with your last answers filled in. **Keep my map, go to the focus** skips straight to the focus. The real growth is a floor that rises: dropping less far on hard days.

> **Result:** you know which area comes first for you and which relationships need work. You have a focus of as many as you chose, a routine that moves toward your ideal day, and a signed plan.

## The bottom line

The strategy session ranks your five areas, walks the map once, and finds every relationship that drops below Courage. It builds a routine from your last day that moves toward your ideal one, with a contract around it. Then it shows the apps that fit and dates your next check. Run it again whenever you want to see how far you have come.', 3, 1);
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

A slip or a missed day starts the streak over. Forgot to mark yesterday? A quiet line under the list, **Yesterday: 2 not marked**, opens those items in place, each with **Kept** and **Slipped**. It works for yesterday only, never earlier. Removing an item asks first. The xp you earned stays. The same list shows on the Pillars tab, under your seven pillars.

## Today in your apps

Below Not to do and Habits sits **Today in your apps**. It has one small card for each app you have not hidden, Journal among them. Each card gives one fact about today, like "2 entries, 3 gratitude lines" or "Slept 7 h 30 m". Tap a card to open that app.

The cards show numbers and counts only, never words you wrote. If you do not want them, hide them with **View**, the eye beside the Tasks heading.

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
- Every other block, like work, people and lights out, is a tick row too, with its times. Tick it when you have done it.
- The day counts toward your deal once every morning step is ticked. The other blocks pay nothing and never change that count.

If you have not done the session yet, this spot offers **Run the strategy session** instead.

## Why it works this way

Willpower comes and goes. Repeats, reminders and streaks carry you on the days it is low. What you stay away from matters as much as what you do.

## What emerges and what develops

Over weeks, streaks build, and Habits starts to show which tasks lift your days. Each week you keep the deal, wake-up and lights out move thirty minutes toward the ideal day you gave in the strategy session, until they get there. A short week leaves them where they are. What develops is a calmer default: you keep promises to yourself without having to think about it.

> **Result:** your good tasks repeat by themselves, the things you avoid have streaks, and reminders reach you at the right time.

## The bottom line

Make the tasks that matter repeat, keep a short not to do list, and let Remember and your reminders do the remembering. Then tick your morning routine and let the streaks grow.' WHERE id = 'prog-onboarding-l05' AND program_id = 'prog-onboarding';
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

A slip or a missed day starts the streak over. Forgot to mark yesterday? A quiet line under the list, **Yesterday: 2 not marked**, opens those items in place, each with **Kept** and **Slipped**. It works for yesterday only, never earlier. Removing an item asks first. The xp you earned stays. The same list shows on the Pillars tab, under your seven pillars.

## Today in your apps

Below Not to do and Habits sits **Today in your apps**. It has one small card for each app you have not hidden, Journal among them. Each card gives one fact about today, like "2 entries, 3 gratitude lines" or "Slept 7 h 30 m". Tap a card to open that app.

The cards show numbers and counts only, never words you wrote. If you do not want them, hide them with **View**, the eye beside the Tasks heading.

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
- Every other block, like work, people and lights out, is a tick row too, with its times. Tick it when you have done it.
- The day counts toward your deal once every morning step is ticked. The other blocks pay nothing and never change that count.

If you have not done the session yet, this spot offers **Run the strategy session** instead.

## Why it works this way

Willpower comes and goes. Repeats, reminders and streaks carry you on the days it is low. What you stay away from matters as much as what you do.

## What emerges and what develops

Over weeks, streaks build, and Habits starts to show which tasks lift your days. Each week you keep the deal, wake-up and lights out move thirty minutes toward the ideal day you gave in the strategy session, until they get there. A short week leaves them where they are. What develops is a calmer default: you keep promises to yourself without having to think about it.

> **Result:** your good tasks repeat by themselves, the things you avoid have streaks, and reminders reach you at the right time.

## The bottom line

Make the tasks that matter repeat, keep a short not to do list, and let Remember and your reminders do the remembering. Then tick your morning routine and let the streaks grow.', 5, 1);
