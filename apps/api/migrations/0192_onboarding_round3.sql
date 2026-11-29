-- 0192: the onboarding lessons that name what round 3 changed for a member (2026-11-29), from their files by
-- scripts/onboarding-guide/build.mjs --sync, --only 01,02,05,11,12,13,15,16. 01: age counted on today's date where you are, the two skip
-- links and the not-found page; 02: 7RP, the 7 Relationships Pyramid; 05: the routine card's week times, last week and streak, and both
-- times moving thirty minutes earlier; 11: an email before anything others see, Community's From, Bond chats as threads with Report, Block
-- and a deleted line kept hidden thirty days, a private Party event's invite link; 12: an email first, buyers seen without their email and
-- Share my email; 13: the Leaderboard needs an email; 15: the password before the export, an erase and the delete, Sign out everywhere,
-- ninety days away, a year unused, the page and the email, Bond chat block and report; 16: Help open on the public site.
-- Titles and words only; no lesson's place in School changes.

UPDATE learning_items SET module_title = 'Welcome and your first steps', body = 'Most apps hand you a long list of buttons on day one. kreators.app starts with a short chat instead. You tell it who you are and what you want, and it shows the apps that fit. Everything else waits until you need it.

In this lesson you''ll learn:

- How to get from Welcome to Home.
- What the setup chat asks, and why.
- Which apps you get, and how to change them later.
- How to find your way around the tabs.

## Step one: Welcome

When you open the app for the first time, you land on Welcome. It says "Seven relationships. One you." There is one big button.

While joining is by invite, Welcome first asks for an invite code. If you came from an invite link, your code is already in, and Welcome goes on as below. If not, type the code you were given. No code yet? **Join the waitlist** takes your name and email, and the team emails you a code when there is a place. Each code makes one account, once.

1. Tap **Start with a short chat**.
2. The app opens a session on your device, so nothing you say gets lost.
3. The setup chat opens. Your guide is Bumling, a friendly grey robot with a gold antenna. Bumling is the app''s own guide, not one of the seven.

If you stop halfway, no problem. Next time the button says **Carry on setting up**, and you pick up where you left off.

## Step two: your account

Bumling asks for your account first, in two small cards.

- **The first card:** your name, your email, and a password typed twice. Then tap **Next**.
- **The second card:** your phone number and your date of birth. You must be 18 or older to join, counted on today''s date where you are. Nobody else ever sees these two details.
- **The terms box:** it starts unticked. You tick it yourself, then tap **Make my account**.

## Step three: a few questions

Now Bumling asks a few quick questions. Each one comes as small groups of chips. Tap what fits, then tap **Next**.

1. **What you want:** pick up to three goals, like "Learn a new skill", "Meet new people" or "Feel better day to day".
2. **Who you are:** chips like "I''m a student", "I make content" or "I look after family". Pick as many as fit, or tap **None of these**.
3. **What you make:** this one only shows if you make things, for yourself or for clients.
4. **What gets in your way:** chips like "Not enough time" or "Hard to focus (ADHD counts)". You can tap **Nothing, skip**.

After each answer, Bumling says it back in plain words. That way you know it heard you right.

Under every question you will see two small links:

- **Tell me more** explains why the question is there.
- **Change my last answer** takes you one step back.

The typing box at the bottom works at any time. Type "what is School?" and you get a plain answer. Then your choices come back, just as you left them.

> **Pro tip:** be honest about what gets in your way. If time is short or focus is hard, Bumling shows fewer apps. A short list you use beats a long list you ignore.

## Step four: your apps

Bumling now shows a short list of apps, at most five. Each one has a single line about what it does. Tap **Why these apps?** to see the reason for each one.

- Untick any app you do not want.
- Tap the button, like **Show 3 apps**.

The apps that fit are shown. Most of the others are hidden. Nothing is lost: you can show any app later.

The last card offers a few next steps. You may see **Go to Home**, an app to open, **Start the strategy session**, **Take the Discover quiz** and **Add my interests**. Pick whichever feels right today.

## Finding your way around

On a phone, the tab bar sits at the bottom with five tabs:

- **Home:** your day at a glance, and the daily brief.
- **Daily:** what to do today, and where you tick it off.
- **Pillars:** your seven relationships, each built as a pyramid.
- **Apps:** every app you have, in groups.
- **Profile:** your tags, your account, your badges and your data.

At the top left sits the kreators.app logo, which takes you Home. At the top right are three buttons: the bell for your Inbox, the theme switch, for light or dark, and the apps menu. On a laptop, the tabs and your apps live in a sidebar on the left. You can fold it into a thin row of icons.

Using a keyboard? The first Tab shows **Skip to main content**, and the next **Skip to the menu**. Each one jumps straight there. And if a link ever leads nowhere, you land on a page with a search, **Go to Home** and **Help**.

The round button with Bumling at the bottom right is the assistant. A later lesson covers it. On a long page, once you scroll down, a smaller round button with an up arrow shows just left of it. Tap it to go back to the top. Its thin ring fills as you scroll.

## Getting started

For your first two weeks, Home shows a short list called **Getting started**. It has seven small steps, like "Check in on Daily", "Tick your first task" and "Choose your username". Each one ticks itself when you do the real thing. It pays nothing. It only points the way. You can fold it away whenever you like.

## Why it works this way

The app is big. It has apps for learning, earning, money, friends, calm and more. If all of them showed at once, you would not know where to start. The chat keeps your first week small, so you can build a habit before you add more.

## What develops over time

Your first answers are not set in stone. As you change, your apps can change too.

- On the **Profile** tab, **Match my apps again** runs the same chat again, with your last answers filled in.
- Under **Profile**, then **Features**, every app can be hidden or unhidden. Apps that suit your answers say "Fits you".
- On the **Apps** tab, open a group to see its apps, hide one, or show one again under **Hidden apps**.

Your tags mark the apps that fit you. Tap a tile under **Who you are** to change one. They never show on your public page.

> **Result:** you have an account, a few apps that fit you, and a clear way around. Home is open.

## The bottom line

Start with the chat, keep your first apps few, and let Getting started point the way. You can change your tags and apps any time from Profile.' WHERE id = 'prog-onboarding-l01' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l01', 'prog-onboarding', 'Welcome and your first steps', 'lesson', NULL, 'Most apps hand you a long list of buttons on day one. kreators.app starts with a short chat instead. You tell it who you are and what you want, and it shows the apps that fit. Everything else waits until you need it.

In this lesson you''ll learn:

- How to get from Welcome to Home.
- What the setup chat asks, and why.
- Which apps you get, and how to change them later.
- How to find your way around the tabs.

## Step one: Welcome

When you open the app for the first time, you land on Welcome. It says "Seven relationships. One you." There is one big button.

While joining is by invite, Welcome first asks for an invite code. If you came from an invite link, your code is already in, and Welcome goes on as below. If not, type the code you were given. No code yet? **Join the waitlist** takes your name and email, and the team emails you a code when there is a place. Each code makes one account, once.

1. Tap **Start with a short chat**.
2. The app opens a session on your device, so nothing you say gets lost.
3. The setup chat opens. Your guide is Bumling, a friendly grey robot with a gold antenna. Bumling is the app''s own guide, not one of the seven.

If you stop halfway, no problem. Next time the button says **Carry on setting up**, and you pick up where you left off.

## Step two: your account

Bumling asks for your account first, in two small cards.

- **The first card:** your name, your email, and a password typed twice. Then tap **Next**.
- **The second card:** your phone number and your date of birth. You must be 18 or older to join, counted on today''s date where you are. Nobody else ever sees these two details.
- **The terms box:** it starts unticked. You tick it yourself, then tap **Make my account**.

## Step three: a few questions

Now Bumling asks a few quick questions. Each one comes as small groups of chips. Tap what fits, then tap **Next**.

1. **What you want:** pick up to three goals, like "Learn a new skill", "Meet new people" or "Feel better day to day".
2. **Who you are:** chips like "I''m a student", "I make content" or "I look after family". Pick as many as fit, or tap **None of these**.
3. **What you make:** this one only shows if you make things, for yourself or for clients.
4. **What gets in your way:** chips like "Not enough time" or "Hard to focus (ADHD counts)". You can tap **Nothing, skip**.

After each answer, Bumling says it back in plain words. That way you know it heard you right.

Under every question you will see two small links:

- **Tell me more** explains why the question is there.
- **Change my last answer** takes you one step back.

The typing box at the bottom works at any time. Type "what is School?" and you get a plain answer. Then your choices come back, just as you left them.

> **Pro tip:** be honest about what gets in your way. If time is short or focus is hard, Bumling shows fewer apps. A short list you use beats a long list you ignore.

## Step four: your apps

Bumling now shows a short list of apps, at most five. Each one has a single line about what it does. Tap **Why these apps?** to see the reason for each one.

- Untick any app you do not want.
- Tap the button, like **Show 3 apps**.

The apps that fit are shown. Most of the others are hidden. Nothing is lost: you can show any app later.

The last card offers a few next steps. You may see **Go to Home**, an app to open, **Start the strategy session**, **Take the Discover quiz** and **Add my interests**. Pick whichever feels right today.

## Finding your way around

On a phone, the tab bar sits at the bottom with five tabs:

- **Home:** your day at a glance, and the daily brief.
- **Daily:** what to do today, and where you tick it off.
- **Pillars:** your seven relationships, each built as a pyramid.
- **Apps:** every app you have, in groups.
- **Profile:** your tags, your account, your badges and your data.

At the top left sits the kreators.app logo, which takes you Home. At the top right are three buttons: the bell for your Inbox, the theme switch, for light or dark, and the apps menu. On a laptop, the tabs and your apps live in a sidebar on the left. You can fold it into a thin row of icons.

Using a keyboard? The first Tab shows **Skip to main content**, and the next **Skip to the menu**. Each one jumps straight there. And if a link ever leads nowhere, you land on a page with a search, **Go to Home** and **Help**.

The round button with Bumling at the bottom right is the assistant. A later lesson covers it. On a long page, once you scroll down, a smaller round button with an up arrow shows just left of it. Tap it to go back to the top. Its thin ring fills as you scroll.

## Getting started

For your first two weeks, Home shows a short list called **Getting started**. It has seven small steps, like "Check in on Daily", "Tick your first task" and "Choose your username". Each one ticks itself when you do the real thing. It pays nothing. It only points the way. You can fold it away whenever you like.

## Why it works this way

The app is big. It has apps for learning, earning, money, friends, calm and more. If all of them showed at once, you would not know where to start. The chat keeps your first week small, so you can build a habit before you add more.

## What develops over time

Your first answers are not set in stone. As you change, your apps can change too.

- On the **Profile** tab, **Match my apps again** runs the same chat again, with your last answers filled in.
- Under **Profile**, then **Features**, every app can be hidden or unhidden. Apps that suit your answers say "Fits you".
- On the **Apps** tab, open a group to see its apps, hide one, or show one again under **Hidden apps**.

Your tags mark the apps that fit you. Tap a tile under **Who you are** to change one. They never show on your public page.

> **Result:** you have an account, a few apps that fit you, and a clear way around. Home is open.

## The bottom line

Start with the chat, keep your first apps few, and let Getting started point the way. You can change your tags and apps any time from Profile.', 1, 1);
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

You do not need all seven at once. Start with one or two. The others wait until you are ready.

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

You do not need all seven at once. Start with one or two. The others wait until you are ready.

> **Result:** you know what each pillar is for, how its six layers fit, and why a small tick today makes the whole pyramid stronger.

## The bottom line

Seven pillars, one for each relationship. Each is a pyramid, from the foundation at the top to today''s task at the point. Tick the task, and the glow runs all the way up.', 2, 1);
UPDATE learning_items SET module_title = 'Daily, part two: habits, reminders and your routine', body = 'A good day is what you do again and again, and what you stay away from. This lesson covers the parts of Daily that work across many days: repeats and habits, the not to do list, Remember, water and reminders, and your routine.

In this lesson you''ll learn:

- How to make a task repeat, and when it counts as a habit.
- How the not to do list and its streaks work.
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

Over weeks, streaks build, and Habits starts to show which tasks lift your days. Each week you keep the deal, wake-up and lights out move thirty minutes earlier, until they reach their goal. A short week leaves them where they are. What develops is a calmer default: you keep promises to yourself without having to think about it.

> **Result:** your good tasks repeat by themselves, the things you avoid have streaks, and reminders reach you at the right time.

## The bottom line

Make the tasks that matter repeat, keep a short not to do list, and let Remember and your reminders do the remembering. Then tick your morning routine and let the streaks grow.' WHERE id = 'prog-onboarding-l05' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l05', 'prog-onboarding', 'Daily, part two: habits, reminders and your routine', 'lesson', NULL, 'A good day is what you do again and again, and what you stay away from. This lesson covers the parts of Daily that work across many days: repeats and habits, the not to do list, Remember, water and reminders, and your routine.

In this lesson you''ll learn:

- How to make a task repeat, and when it counts as a habit.
- How the not to do list and its streaks work.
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

Over weeks, streaks build, and Habits starts to show which tasks lift your days. Each week you keep the deal, wake-up and lights out move thirty minutes earlier, until they reach their goal. A short week leaves them where they are. What develops is a calmer default: you keep promises to yourself without having to think about it.

> **Result:** your good tasks repeat by themselves, the things you avoid have streaks, and reminders reach you at the right time.

## The bottom line

Make the tasks that matter repeat, keep a short not to do list, and let Remember and your reminders do the remembering. Then tick your morning routine and let the streaks grow.', 5, 1);
UPDATE learning_items SET module_title = 'Connection: the people around you', body = 'Most of what you build here, you build with people. A friend who checks on you. A run club that waits for you on Sunday. The Connection apps are where that happens, and each one asks for a yes before anything moves.

In this lesson you''ll learn:

- How to post, react and reply in Community, and when to stay anonymous.
- How Bond turns people you meet into friends.
- How events, runs and circles pay you for showing up in person.
- What the Games app is for.
- Which people make a community work, and how you might become one.

## Find them

**Community**, **Bond**, **Party**, **Kreators Run**, **Circles**, **Club** and **Games** start hidden on a new account, unless the setup chat showed them for you. Open **Apps**, open the **Connection** group, open **Hidden apps** at its end and tap the eye beside each one you want.

Anything other people see here needs an email on your account: a post, a like, a chat, a friend ask or an RSVP. If your account lives only on this device, the app says so and shows **Add an email**. It opens the account card, then offers to take you back to where you were.

## Community: posts and replies

1. Open **Community** and tap **Write a post**.
2. Under **Pick a category**, pick the one that fits, like Creative or Support.
3. Write your post and tap **Create post**.

Under any post you can react with Like, Celebrate, Support, Love, Insightful or Funny. Tap the same one again to take it back. Tap the reply count to answer. Type @ and a username to tell someone. **Show**, **Sort** and **Topic** above the feed help you find things. Sort by **Popular** or **Most replies** and a **From** list picks how far back to look, from the past week to all time. It starts on the past month.

Small acts here pay small amounts:

- **A post:** 5 xp, up to three a day.
- **A reply:** 2 xp, up to five a day.
- **A like you give:** 1 xp, up to ten a day.
- **A like on your post:** 1 point for you.
- **A new follower:** 2 points for you.

The pay is small on purpose. The point is to show up, not to farm.

## When to stay anonymous

Some questions are hard to ask with your name on them. Turn on **Post anonymously** before you post. Readers see a made-up name, the same all through that thread. They never see your name, your page or your followers. If someone reports a post, the team can still act on it, so anonymous never means anything goes.

Beside the feed sits **Channels**: chat rooms, one topic each. Join one to write in it, anonymously too if you like.

## Bond: from met to friends

Bond is for the people you actually know.

1. Open **Bond** and find **Your friend code**. It is eight letters and numbers.
2. Share it with a friend. They type it under **Add a friend by code** and tap **Send request**.
3. You say yes, and you are friends.

Meeting in person? Open **My QR code** on your Profile, in Bond or on an event''s page. It shows your @username and friend code. The other person scans it, their page opens with **Add friend**, and you still say yes. If your code has spread too far, tap **Make a new code**, and the old one stops working.

Now and then the team thinks two people would get on. The suggestion shows on your Profile tab under **Suggested by the team**, with **Yes** and **No, thanks**. You become friends only if you both say yes, and nobody is told who said no. A yes from both pays you each 10 xp.

Chats in Bond always run under two made-up names, even between friends. A chat you start at a circle table is a thread of its own, with new names, apart from one you start in Bond. Inside a chat, **More** has **Report this chat** and **Block**. Tap the bin by a line of your own twice to delete it, and it leaves the chat for you both. For safety, its words stay hidden for thirty days in case the chat is reported, then they go.

Bond''s own **Channels** are different: small private rooms where names show, and only friends you ask can join.

Under **Introductions**, turn on **Open to introductions** to meet people from events you went to. Your details move only after the other person says yes.

## Blocking

You can block anyone, any time, from a post''s **More** menu or under a line in a channel. A block works both ways. Neither of you sees the other''s posts, replies or lines, and neither can send the other a request. The other person is not told. Lift it under **People you blocked** with **Unblock**. A block you made from a made-up name is listed under that name, so it never tells you who wrote it. A block from inside a Bond chat closes that one chat, both ways, and changes nothing else.

## Events, runs and circles

- **Party:** meetups, workshops and bigger days. Tap **RSVP**, or **Join the waitlist** when it is full. Anyone can **Host a meetup**. Pick **People with the link** and the link is the invite: nobody else finds the event. **Copy invite link** shares it, and **Make a new link** stops the old one, while guests keep their seats. Each public event also has its own page on the site, under **Events**. A friend who is new can join there and make an account in one go. They land on the event, with its chat, Community and Bond one tap away, and a bar invites them to **Finish setting up** when they like.
- **Kreators Run:** run clubs near you. Join one, or **Start a club** of your own. At the start line, tap **Enter the start code** to log your run. **Discussions** has one thread per run, for its people, open until thirty days after it. On your own, **Log a run or walk** under **My runs** needs no club and no code. It counts as movement and pays nothing.
- **Circles:** small groups that meet each week, matched by interests. Everyone at the table has a made-up name.
- **Club:** a membership you apply to. People get in on the quality of their work and how they show up, never on follower counts.

A host can set xp for guests and show an **attendee code** at the event. Type it where it says **The host''s code**. An event or circle pays up to 50 xp, once each, for up to three events in any 24 hours. A run pays up to 50 xp and 10 points, two runs a day. This xp feeds your Friends pillar, and a run''s minutes count as movement in your Life score.

## Games

**Games** holds nine card games, like FunFlow and the 7RP Challenge. You unlock one with points in **Rewards**, and it is yours for good. Tap **Draw a card** and play with the people around you.

## The people a community needs

A good community does not run itself. It needs people in a few roles:

- **Hosts** who plan a meetup or start a run club.
- **Guides** who keep Community calm and kind.
- **Life coaches** who walk beside someone for a while.
- **Mentors** who give honest feedback in School.
- **Creators** who make things others learn from.
- **Brands** who bring real work and rewards.

Anyone can host a meetup or start a club today. Guide, mentor and life coach are roles you can grow into once people know you. If you coach people already, open **Coaching** and look for **Are you a life coach?** The next lesson walks through coaching.

## What grows over time

Show up and your Friends pillar fills in. Your trust score climbs as your xp and streaks grow. Community badges arrive as you post and reply. And your Friends board on the Leaderboard starts to count you, if you opt in.

> **Pro tip:** start with one place, not seven. Join one channel or one run club and show up there every week. A small habit with people beats a big burst you cannot keep.

> **Result:** you have a friend or two in Bond, a room where you can ask for help, and a reason to leave the house each week.

## The bottom line

Connection here is built on consent. Friends need a yes, introductions need a yes, and blocks need none. Start small, show up often, and the people around you become part of your life, not just your feed.' WHERE id = 'prog-onboarding-l11' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l11', 'prog-onboarding', 'Connection: the people around you', 'lesson', NULL, 'Most of what you build here, you build with people. A friend who checks on you. A run club that waits for you on Sunday. The Connection apps are where that happens, and each one asks for a yes before anything moves.

In this lesson you''ll learn:

- How to post, react and reply in Community, and when to stay anonymous.
- How Bond turns people you meet into friends.
- How events, runs and circles pay you for showing up in person.
- What the Games app is for.
- Which people make a community work, and how you might become one.

## Find them

**Community**, **Bond**, **Party**, **Kreators Run**, **Circles**, **Club** and **Games** start hidden on a new account, unless the setup chat showed them for you. Open **Apps**, open the **Connection** group, open **Hidden apps** at its end and tap the eye beside each one you want.

Anything other people see here needs an email on your account: a post, a like, a chat, a friend ask or an RSVP. If your account lives only on this device, the app says so and shows **Add an email**. It opens the account card, then offers to take you back to where you were.

## Community: posts and replies

1. Open **Community** and tap **Write a post**.
2. Under **Pick a category**, pick the one that fits, like Creative or Support.
3. Write your post and tap **Create post**.

Under any post you can react with Like, Celebrate, Support, Love, Insightful or Funny. Tap the same one again to take it back. Tap the reply count to answer. Type @ and a username to tell someone. **Show**, **Sort** and **Topic** above the feed help you find things. Sort by **Popular** or **Most replies** and a **From** list picks how far back to look, from the past week to all time. It starts on the past month.

Small acts here pay small amounts:

- **A post:** 5 xp, up to three a day.
- **A reply:** 2 xp, up to five a day.
- **A like you give:** 1 xp, up to ten a day.
- **A like on your post:** 1 point for you.
- **A new follower:** 2 points for you.

The pay is small on purpose. The point is to show up, not to farm.

## When to stay anonymous

Some questions are hard to ask with your name on them. Turn on **Post anonymously** before you post. Readers see a made-up name, the same all through that thread. They never see your name, your page or your followers. If someone reports a post, the team can still act on it, so anonymous never means anything goes.

Beside the feed sits **Channels**: chat rooms, one topic each. Join one to write in it, anonymously too if you like.

## Bond: from met to friends

Bond is for the people you actually know.

1. Open **Bond** and find **Your friend code**. It is eight letters and numbers.
2. Share it with a friend. They type it under **Add a friend by code** and tap **Send request**.
3. You say yes, and you are friends.

Meeting in person? Open **My QR code** on your Profile, in Bond or on an event''s page. It shows your @username and friend code. The other person scans it, their page opens with **Add friend**, and you still say yes. If your code has spread too far, tap **Make a new code**, and the old one stops working.

Now and then the team thinks two people would get on. The suggestion shows on your Profile tab under **Suggested by the team**, with **Yes** and **No, thanks**. You become friends only if you both say yes, and nobody is told who said no. A yes from both pays you each 10 xp.

Chats in Bond always run under two made-up names, even between friends. A chat you start at a circle table is a thread of its own, with new names, apart from one you start in Bond. Inside a chat, **More** has **Report this chat** and **Block**. Tap the bin by a line of your own twice to delete it, and it leaves the chat for you both. For safety, its words stay hidden for thirty days in case the chat is reported, then they go.

Bond''s own **Channels** are different: small private rooms where names show, and only friends you ask can join.

Under **Introductions**, turn on **Open to introductions** to meet people from events you went to. Your details move only after the other person says yes.

## Blocking

You can block anyone, any time, from a post''s **More** menu or under a line in a channel. A block works both ways. Neither of you sees the other''s posts, replies or lines, and neither can send the other a request. The other person is not told. Lift it under **People you blocked** with **Unblock**. A block you made from a made-up name is listed under that name, so it never tells you who wrote it. A block from inside a Bond chat closes that one chat, both ways, and changes nothing else.

## Events, runs and circles

- **Party:** meetups, workshops and bigger days. Tap **RSVP**, or **Join the waitlist** when it is full. Anyone can **Host a meetup**. Pick **People with the link** and the link is the invite: nobody else finds the event. **Copy invite link** shares it, and **Make a new link** stops the old one, while guests keep their seats. Each public event also has its own page on the site, under **Events**. A friend who is new can join there and make an account in one go. They land on the event, with its chat, Community and Bond one tap away, and a bar invites them to **Finish setting up** when they like.
- **Kreators Run:** run clubs near you. Join one, or **Start a club** of your own. At the start line, tap **Enter the start code** to log your run. **Discussions** has one thread per run, for its people, open until thirty days after it. On your own, **Log a run or walk** under **My runs** needs no club and no code. It counts as movement and pays nothing.
- **Circles:** small groups that meet each week, matched by interests. Everyone at the table has a made-up name.
- **Club:** a membership you apply to. People get in on the quality of their work and how they show up, never on follower counts.

A host can set xp for guests and show an **attendee code** at the event. Type it where it says **The host''s code**. An event or circle pays up to 50 xp, once each, for up to three events in any 24 hours. A run pays up to 50 xp and 10 points, two runs a day. This xp feeds your Friends pillar, and a run''s minutes count as movement in your Life score.

## Games

**Games** holds nine card games, like FunFlow and the 7RP Challenge. You unlock one with points in **Rewards**, and it is yours for good. Tap **Draw a card** and play with the people around you.

## The people a community needs

A good community does not run itself. It needs people in a few roles:

- **Hosts** who plan a meetup or start a run club.
- **Guides** who keep Community calm and kind.
- **Life coaches** who walk beside someone for a while.
- **Mentors** who give honest feedback in School.
- **Creators** who make things others learn from.
- **Brands** who bring real work and rewards.

Anyone can host a meetup or start a club today. Guide, mentor and life coach are roles you can grow into once people know you. If you coach people already, open **Coaching** and look for **Are you a life coach?** The next lesson walks through coaching.

## What grows over time

Show up and your Friends pillar fills in. Your trust score climbs as your xp and streaks grow. Community badges arrive as you post and reply. And your Friends board on the Leaderboard starts to count you, if you opt in.

> **Pro tip:** start with one place, not seven. Join one channel or one run club and show up there every week. A small habit with people beats a big burst you cannot keep.

> **Result:** you have a friend or two in Bond, a room where you can ask for help, and a reason to leave the house each week.

## The bottom line

Connection here is built on consent. Friends need a yes, introductions need a yes, and blocks need none. Start small, show up often, and the people around you become part of your life, not just your feed.', 13, 1);
UPDATE learning_items SET module_title = 'Creation and contribution: learn, make and earn', body = 'You are good at something. Maybe you edit, write, shoot or teach. The Contribution and Creation apps are where that skill turns into learning, work and income. You do not need all of them. Pick the two or three that match what you do this year.

In this lesson you''ll learn:

- What each app in Contribution and Creation is for, in a line or two.
- Which ones show from the start and which you unhide.
- How work here gets checked by a real person before it pays.
- What grows as you use them.

## What shows from the start

A new account starts with **School**, **Work**, **Army** and the **Shop** on. The rest start hidden on a new account, unless the setup chat showed them for you. Open **Apps**, open the **Contribution** or **Creation** group, open **Hidden apps** at its end and tap the eye beside each app you want.

Anything you put in front of other people, like an application, a listing or a product anyone can buy, needs an email on your account first.

## Contribution: learn and earn

These apps are about giving your skill to others and getting better at it.

- **School:** cohorts with lessons, assignments, live sessions and a mentor''s feedback. Tap **Enrol** beside a cohort. You are in one right now: this program lives in School. A program priced in points asks again before it spends. A lesson ends in its ways in, up to six: **Download resource**, **Watch video**, **Open resource** or a book. A video plays right in the lesson. Each cohort has its own **Discussion**, where you stay private unless you pick Public.
- **Work:** opportunities from brands and the team. Write **A short note** and tap **Send application**. Your public portfolio and skills go with it, one application per person. You can **Withdraw** later.
- **Army:** brand campaigns from brief to delivery. You see a brief once the team assigns you to it. Then you tap **Upload a version**, and the brand approves it or asks for changes.
- **Win:** content rewards. A brand funds a pool, you post a video about them, and verified views turn into points. Each reward has **What could I earn?** so you can see the payout first. When your video is up, tap **Submit my video**.
- **Agency:** for a content agency or a freelance creator. Clients, content pieces from idea to published, retainers, time, approvals and invoices, in one place. Each client gets their own page to approve work.

## Creation: make and sell

These apps are about making things and running your own small business.

- **Shop:** sell downloads, courses, memberships, sessions, events and more. Points work today. Paying with money is in test mode until a payment provider is connected. You see your buyers by name and @username, never their email. A free download passes on the buyer''s email only if they tick **Share my email**, and the same holds when you are the one taking it.
- **Store:** gear new from partners, or pre-owned from other creators. Tap **Sell something** to list your old camera. Buyers make offers, and you settle the money and the handover between you. A week at the top costs 200 points.
- **Tools:** a directory of creator tools, checked by the team. **Get it** goes through a partner link, and the card says so. Know a good one? Tap **Suggest a tool**.
- **Content:** a strategist for every brand you work on. Feed a folder links, let it research, and get plans, calendars, hooks and scripts back.
- **My purchases:** everything you bought, in one list.
- **Knowledge:** short reads and exercises from the guides. Each takes a few minutes.
- **TV** and **Fund:** pitch a series, or apply for backing for a project.

## A course of your own

Say you cut reels that keep people watching, and friends keep asking how. In the **Shop**, you can turn that into a course.

1. Tap **New product** and pick **Course**.
2. Add a title and a price in points, or zero to make it free. You can add a money price too, up to ₹10,00,000.
3. Add your lessons.
4. Choose who can see it.

A course has four states. **Draft** is only for you. **Private** is only for the people you invite. **Public** is open to anyone. **Archived** is hidden, and buyers keep what they bought. Start private with a few friends, fix what confuses them, then make it public.

You can also ask for a lock: some xp, some points, or a badge before someone can buy. Locks reward the people who show up.

## A person checks before anything pays

Nothing here pays on a claim alone. A mentor reads your hand-in in School. A brand approves your version in Army. A reviewer checks your views in Win. Money from a sale is paid only once the payment provider confirms it. This is slower than a button that pays at once. It is also why the points and the work here mean something.

## The roles you grow into

These apps need people on both sides. Learners need mentors. Brands need creators. Buyers need sellers they trust. As you deliver good work, you may be asked to mentor a cohort, run campaigns or teach a course. Nobody is born into these roles. They come from showing up and doing the work well.

## What grows over time

- **Your trust score:** sales and good ratings feed it, beside your xp and streaks. Buyers see it on your products and listings.
- **Your badges:** the Creator family counts products, sales and content rewards. The Learning family counts lessons finished and certificates earned.
- **Your Servitude pillar:** its question is "Who did you serve today?" A client, a learner or a brand counts. Put that work in its pyramid as projects and tasks.
- **You:** a skill shared becomes a skill sharpened. Teaching what you know is one of the fastest ways to learn it better.

> **Pro tip:** do not keep every app here showing at once. Pick one way to learn and one way to earn. Add a third only when those two feel easy.

> **Result:** you know which apps fit your work, you have one showing to learn and one to earn, and you know who checks your work before it pays.

## The bottom line

Contribution and Creation are where your skill meets other people. Learn in School, earn in Work, Army and Win, and build your own thing in the Shop and Agency. Start with two, do them well, and let your trust grow with each piece you deliver.' WHERE id = 'prog-onboarding-l12' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l12', 'prog-onboarding', 'Creation and contribution: learn, make and earn', 'lesson', NULL, 'You are good at something. Maybe you edit, write, shoot or teach. The Contribution and Creation apps are where that skill turns into learning, work and income. You do not need all of them. Pick the two or three that match what you do this year.

In this lesson you''ll learn:

- What each app in Contribution and Creation is for, in a line or two.
- Which ones show from the start and which you unhide.
- How work here gets checked by a real person before it pays.
- What grows as you use them.

## What shows from the start

A new account starts with **School**, **Work**, **Army** and the **Shop** on. The rest start hidden on a new account, unless the setup chat showed them for you. Open **Apps**, open the **Contribution** or **Creation** group, open **Hidden apps** at its end and tap the eye beside each app you want.

Anything you put in front of other people, like an application, a listing or a product anyone can buy, needs an email on your account first.

## Contribution: learn and earn

These apps are about giving your skill to others and getting better at it.

- **School:** cohorts with lessons, assignments, live sessions and a mentor''s feedback. Tap **Enrol** beside a cohort. You are in one right now: this program lives in School. A program priced in points asks again before it spends. A lesson ends in its ways in, up to six: **Download resource**, **Watch video**, **Open resource** or a book. A video plays right in the lesson. Each cohort has its own **Discussion**, where you stay private unless you pick Public.
- **Work:** opportunities from brands and the team. Write **A short note** and tap **Send application**. Your public portfolio and skills go with it, one application per person. You can **Withdraw** later.
- **Army:** brand campaigns from brief to delivery. You see a brief once the team assigns you to it. Then you tap **Upload a version**, and the brand approves it or asks for changes.
- **Win:** content rewards. A brand funds a pool, you post a video about them, and verified views turn into points. Each reward has **What could I earn?** so you can see the payout first. When your video is up, tap **Submit my video**.
- **Agency:** for a content agency or a freelance creator. Clients, content pieces from idea to published, retainers, time, approvals and invoices, in one place. Each client gets their own page to approve work.

## Creation: make and sell

These apps are about making things and running your own small business.

- **Shop:** sell downloads, courses, memberships, sessions, events and more. Points work today. Paying with money is in test mode until a payment provider is connected. You see your buyers by name and @username, never their email. A free download passes on the buyer''s email only if they tick **Share my email**, and the same holds when you are the one taking it.
- **Store:** gear new from partners, or pre-owned from other creators. Tap **Sell something** to list your old camera. Buyers make offers, and you settle the money and the handover between you. A week at the top costs 200 points.
- **Tools:** a directory of creator tools, checked by the team. **Get it** goes through a partner link, and the card says so. Know a good one? Tap **Suggest a tool**.
- **Content:** a strategist for every brand you work on. Feed a folder links, let it research, and get plans, calendars, hooks and scripts back.
- **My purchases:** everything you bought, in one list.
- **Knowledge:** short reads and exercises from the guides. Each takes a few minutes.
- **TV** and **Fund:** pitch a series, or apply for backing for a project.

## A course of your own

Say you cut reels that keep people watching, and friends keep asking how. In the **Shop**, you can turn that into a course.

1. Tap **New product** and pick **Course**.
2. Add a title and a price in points, or zero to make it free. You can add a money price too, up to ₹10,00,000.
3. Add your lessons.
4. Choose who can see it.

A course has four states. **Draft** is only for you. **Private** is only for the people you invite. **Public** is open to anyone. **Archived** is hidden, and buyers keep what they bought. Start private with a few friends, fix what confuses them, then make it public.

You can also ask for a lock: some xp, some points, or a badge before someone can buy. Locks reward the people who show up.

## A person checks before anything pays

Nothing here pays on a claim alone. A mentor reads your hand-in in School. A brand approves your version in Army. A reviewer checks your views in Win. Money from a sale is paid only once the payment provider confirms it. This is slower than a button that pays at once. It is also why the points and the work here mean something.

## The roles you grow into

These apps need people on both sides. Learners need mentors. Brands need creators. Buyers need sellers they trust. As you deliver good work, you may be asked to mentor a cohort, run campaigns or teach a course. Nobody is born into these roles. They come from showing up and doing the work well.

## What grows over time

- **Your trust score:** sales and good ratings feed it, beside your xp and streaks. Buyers see it on your products and listings.
- **Your badges:** the Creator family counts products, sales and content rewards. The Learning family counts lessons finished and certificates earned.
- **Your Servitude pillar:** its question is "Who did you serve today?" A client, a learner or a brand counts. Put that work in its pyramid as projects and tasks.
- **You:** a skill shared becomes a skill sharpened. Teaching what you know is one of the fastest ways to learn it better.

> **Pro tip:** do not keep every app here showing at once. Pick one way to learn and one way to earn. Add a third only when those two feel easy.

> **Result:** you know which apps fit your work, you have one showing to learn and one to earn, and you know who checks your work before it pays.

## The bottom line

Contribution and Creation are where your skill meets other people. Learn in School, earn in Work, Army and Win, and build your own thing in the Shop and Agency. Start with two, do them well, and let your trust grow with each piece you deliver.', 15, 1);
UPDATE learning_items SET module_title = 'Xp, points, badges and your money', body = 'You have been checking in for a few weeks. Xp, points, a streak and a few badges are piling up. What are they for? This lesson sorts them out, then shows you Finance, the private book for your real money.

In this lesson you''ll learn:

- The difference between xp and points, and how each is earned.
- What points can buy, from rewards to card games.
- How badges and honors work, and which ones stay private.
- How the Leaderboard works, and why it is your choice.
- What your trust score is made of.
- How Finance keeps your real money, in your own currency.

## Xp and points are not the same

- **Xp shows effort.** You earn it by doing things: a check-in, the small act, a ticked task, a post, an event. It moves your level, your stage and your pillars.
- **Points can be spent.** You earn them more slowly, and you trade them for real things.

Here is what the everyday things pay:

- **Check in:** 10 xp and 10 points. The first box on Daily.
- **A week in a row:** every seventh day of a check-in streak pays 50 points more.
- **The small act:** 15 xp.
- **A task:** 20 xp. Six a day pay, and the rest still count as done.
- **A kept day on the not to do list:** 5 xp.
- **Clearing a project:** 30 xp, when every task in it is done.

Posts, events and runs pay a little more. Two more pay when people come together:

- **Someone you invited:** if the team lets you make invite codes, under **Invite people** on the Profile tab, a person who joins with yours pays you 50 xp and 20 points once they have used the app on three different days.
- **A connection the team made:** when it comes true, such as you and a friend both saying yes, it pays each of you 10 xp, once for each pair.

An admin earns neither. The full list is in **Help**, under **How you earn**.

Your stage grows with xp and days together. You start as a Seed, become a Sprout at 300 xp and 3 days, and grow on up to Luminary. A stage cannot be rushed.

## What points buy

On the **Profile** tab, find **Points**. It has two buttons: **Rewards** and **Rank**.

1. Tap **Rewards**. **Your balance** shows at the top.
2. Scroll the **Catalog**. Its shelves include Books, Games, Apparel and wearables, Tech accessories and Experiences.
3. Tap **Reserve** on a thing you want. A sheet asks again before any points move.
4. It shows under **Your reservations**. Gear stays a reservation until a drop ships.

The **Games** shelf is different. A card game opens at once and is yours for good, so it cannot be cancelled. Some games also ask for some xp first, and a locked one says what is missing.

Points also pay for things priced in points in the Shop, School and Party, and for a featured week in the Store.

## Badges and honors

Badges are medals the app gives by its own count. Find them on the **Profile** tab, under **Badges**.

- **About sixty badges** in ten families, from Daily habits to Milestones.
- **Four tiers:** bronze, silver, gold and platinum.
- **One rule each:** a single count reaching a number. Tap a badge to see its next step and a bar.
- **Kept for good:** once earned, the app never takes a badge back on its own (only Erase everything clears them).
- **Some stay private:** the Reflection, Focus and Money families show only to you. They never appear on your page or the Leaderboard.
- **People count too:** Community holds Opened the door, for someone you invited who used the app on three different days, up to Fifty through the door, and Connected and Well connected, for connections the team made for you that came true.

A badge pays nothing, but some products, games and tools ask for one before they open.

Honors are different. They come from time in the app, like One week in and One year in, or from the team. They show under **Awarded**.

## The Leaderboard is your choice

The Leaderboard is on for everyone, but you are not on it until you say so. Your account needs an email to be on it.

1. On the **Profile** tab, tick **Show me on the leaderboard**.
2. Tap **Save profile**, or use **Show me on the boards** on the Leaderboard itself.
3. Tap **Rank** under Points to open it.

Pick a **Board**: Everyone, By goal, By pillar, By city, By who they are or By experience. Then pick **Rank by**: All time, This month, Streak or Badges. Each month is a season, and its top three get the Season top three honor.

Your journal, wellbeing and date of birth are never used. Nobody you blocked, and nobody who blocked you, is listed.

## Trust: what your work proves

Your trust score is one number out of a hundred. It reads New here, Getting known, Trusted or Well trusted. It is built only from what you earned: xp, points earned, your best streak, time here, sales and their rating, and honors. Nothing in it can be typed in. People see it on your public page, your products and your pre-owned listings. Tap it to see what it is made of.

## Finance: your real money

Points are the app''s. Finance is for your own money. It starts hidden on a new account, in the **Creation** group. No brand or leaderboard sees it. A coach sees it only if you switch its table on for them, and a super admin can read it to help you, with each look logged.

1. First, pick your currency. Open the **Public page** app, find **Currency** and save. It is rupees unless you change it.
2. Open **Finance**. Tap **Money in** or **Money out**, type the amount and who it was with, and save.
3. Use **Owed** for money someone owes you, or you owe them. **Monthly** posts a bill on the same day each month. **Goal** saves toward something. **Budgets** watches your spending.

Finance adds up only your currency. Other currencies are listed but not added in. If you use Agency, your sent invoices show as owed to you.

## What grows over time

Your level climbs, your badges fill in family by family, and your trust grows as you keep showing up. Finance turns a messy month into one clear line: what came in, what went out and what you kept.

> **Pro tip:** check in every day for your first week before you spend a single point. The seventh day pays the bonus, and you will know what you actually want by then.

> **Result:** you know what xp and points are for, you have reserved something real, you chose whether to be on the Leaderboard, and your money has one private home.

## The bottom line

Xp shows effort, points buy things, badges mark the road, and trust grows from what you prove. None of it can be bought or typed in. Show up, spend on what you will use, and keep your real money in Finance.' WHERE id = 'prog-onboarding-l13' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l13', 'prog-onboarding', 'Xp, points, badges and your money', 'lesson', NULL, 'You have been checking in for a few weeks. Xp, points, a streak and a few badges are piling up. What are they for? This lesson sorts them out, then shows you Finance, the private book for your real money.

In this lesson you''ll learn:

- The difference between xp and points, and how each is earned.
- What points can buy, from rewards to card games.
- How badges and honors work, and which ones stay private.
- How the Leaderboard works, and why it is your choice.
- What your trust score is made of.
- How Finance keeps your real money, in your own currency.

## Xp and points are not the same

- **Xp shows effort.** You earn it by doing things: a check-in, the small act, a ticked task, a post, an event. It moves your level, your stage and your pillars.
- **Points can be spent.** You earn them more slowly, and you trade them for real things.

Here is what the everyday things pay:

- **Check in:** 10 xp and 10 points. The first box on Daily.
- **A week in a row:** every seventh day of a check-in streak pays 50 points more.
- **The small act:** 15 xp.
- **A task:** 20 xp. Six a day pay, and the rest still count as done.
- **A kept day on the not to do list:** 5 xp.
- **Clearing a project:** 30 xp, when every task in it is done.

Posts, events and runs pay a little more. Two more pay when people come together:

- **Someone you invited:** if the team lets you make invite codes, under **Invite people** on the Profile tab, a person who joins with yours pays you 50 xp and 20 points once they have used the app on three different days.
- **A connection the team made:** when it comes true, such as you and a friend both saying yes, it pays each of you 10 xp, once for each pair.

An admin earns neither. The full list is in **Help**, under **How you earn**.

Your stage grows with xp and days together. You start as a Seed, become a Sprout at 300 xp and 3 days, and grow on up to Luminary. A stage cannot be rushed.

## What points buy

On the **Profile** tab, find **Points**. It has two buttons: **Rewards** and **Rank**.

1. Tap **Rewards**. **Your balance** shows at the top.
2. Scroll the **Catalog**. Its shelves include Books, Games, Apparel and wearables, Tech accessories and Experiences.
3. Tap **Reserve** on a thing you want. A sheet asks again before any points move.
4. It shows under **Your reservations**. Gear stays a reservation until a drop ships.

The **Games** shelf is different. A card game opens at once and is yours for good, so it cannot be cancelled. Some games also ask for some xp first, and a locked one says what is missing.

Points also pay for things priced in points in the Shop, School and Party, and for a featured week in the Store.

## Badges and honors

Badges are medals the app gives by its own count. Find them on the **Profile** tab, under **Badges**.

- **About sixty badges** in ten families, from Daily habits to Milestones.
- **Four tiers:** bronze, silver, gold and platinum.
- **One rule each:** a single count reaching a number. Tap a badge to see its next step and a bar.
- **Kept for good:** once earned, the app never takes a badge back on its own (only Erase everything clears them).
- **Some stay private:** the Reflection, Focus and Money families show only to you. They never appear on your page or the Leaderboard.
- **People count too:** Community holds Opened the door, for someone you invited who used the app on three different days, up to Fifty through the door, and Connected and Well connected, for connections the team made for you that came true.

A badge pays nothing, but some products, games and tools ask for one before they open.

Honors are different. They come from time in the app, like One week in and One year in, or from the team. They show under **Awarded**.

## The Leaderboard is your choice

The Leaderboard is on for everyone, but you are not on it until you say so. Your account needs an email to be on it.

1. On the **Profile** tab, tick **Show me on the leaderboard**.
2. Tap **Save profile**, or use **Show me on the boards** on the Leaderboard itself.
3. Tap **Rank** under Points to open it.

Pick a **Board**: Everyone, By goal, By pillar, By city, By who they are or By experience. Then pick **Rank by**: All time, This month, Streak or Badges. Each month is a season, and its top three get the Season top three honor.

Your journal, wellbeing and date of birth are never used. Nobody you blocked, and nobody who blocked you, is listed.

## Trust: what your work proves

Your trust score is one number out of a hundred. It reads New here, Getting known, Trusted or Well trusted. It is built only from what you earned: xp, points earned, your best streak, time here, sales and their rating, and honors. Nothing in it can be typed in. People see it on your public page, your products and your pre-owned listings. Tap it to see what it is made of.

## Finance: your real money

Points are the app''s. Finance is for your own money. It starts hidden on a new account, in the **Creation** group. No brand or leaderboard sees it. A coach sees it only if you switch its table on for them, and a super admin can read it to help you, with each look logged.

1. First, pick your currency. Open the **Public page** app, find **Currency** and save. It is rupees unless you change it.
2. Open **Finance**. Tap **Money in** or **Money out**, type the amount and who it was with, and save.
3. Use **Owed** for money someone owes you, or you owe them. **Monthly** posts a bill on the same day each month. **Goal** saves toward something. **Budgets** watches your spending.

Finance adds up only your currency. Other currencies are listed but not added in. If you use Agency, your sent invoices show as owed to you.

## What grows over time

Your level climbs, your badges fill in family by family, and your trust grows as you keep showing up. Finance turns a messy month into one clear line: what came in, what went out and what you kept.

> **Pro tip:** check in every day for your first week before you spend a single point. The seventh day pays the bonus, and you will know what you actually want by then.

> **Result:** you know what xp and points are for, you have reserved something real, you chose whether to be on the Leaderboard, and your money has one private home.

## The bottom line

Xp shows effort, points buy things, badges mark the road, and trust grows from what you prove. None of it can be bought or typed in. Show up, spend on what you will use, and keep your real money in Finance.', 16, 1);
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
- **Your clock:** on the Profile tab, **Dates and times** sets your time zone and how dates and clocks read. Every screen and every reminder follows it, and printed paper keeps its own. If your device is on another clock, **Use this zone** moves you to it.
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

On the Profile tab, the **Your data** card has three buttons. If your account has a password, each one asks for it first, so nobody else holding your phone can do these.

1. **Export my data:** everything we hold about you, as one file you can keep.
2. **Erase everything:** your pillars, xp, streak and badges go, and you start over. A sheet asks first, with a red **Yes, erase everything** and **Keep my progress**. After it, the setup chat opens again. Your journal, gratitude, trackers and Fitness logs stay.
3. **Delete my account:** a sheet lists what happens. You type DELETE, and your password if you have one, then tap **Delete my account**. Your name, page, pillars, logs, journal and messages are gone. Your events, runs and sessions still to come are cancelled, and whoever was coming is told. What you never sold goes, and what you sold is archived for the people who bought it. Money records and what others rely on stay, without your name. A note already in someone else''s inbox keeps the words it was written with.

### If you stay away for a year

An account nobody opens for a year is closed, so it is not kept for ever. A month before, a note in the app, and an email if you have one, says so. That gives you time to come back, or to download your data first. While it is closed, nobody sees your page and you leave the boards. For thirty days, signing in opens it again with nothing lost. An account kept only on its device opens again from that device. After the thirty days, it is deleted the same way as **Delete my account**. A paid plan that is still running keeps an account open.

> **Result:** you know what is yours alone, which switch shares each part, how to change your own rows, and how to leave with your data.

## The bottom line

Your inner life stays yours: journal, wellbeing, Discover and your tags. Everything you share has a switch you own. And you can take your data with you, or wipe it, at any time.' WHERE id = 'prog-onboarding-l15' AND program_id = 'prog-onboarding';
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
- **Your clock:** on the Profile tab, **Dates and times** sets your time zone and how dates and clocks read. Every screen and every reminder follows it, and printed paper keeps its own. If your device is on another clock, **Use this zone** moves you to it.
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

On the Profile tab, the **Your data** card has three buttons. If your account has a password, each one asks for it first, so nobody else holding your phone can do these.

1. **Export my data:** everything we hold about you, as one file you can keep.
2. **Erase everything:** your pillars, xp, streak and badges go, and you start over. A sheet asks first, with a red **Yes, erase everything** and **Keep my progress**. After it, the setup chat opens again. Your journal, gratitude, trackers and Fitness logs stay.
3. **Delete my account:** a sheet lists what happens. You type DELETE, and your password if you have one, then tap **Delete my account**. Your name, page, pillars, logs, journal and messages are gone. Your events, runs and sessions still to come are cancelled, and whoever was coming is told. What you never sold goes, and what you sold is archived for the people who bought it. Money records and what others rely on stay, without your name. A note already in someone else''s inbox keeps the words it was written with.

### If you stay away for a year

An account nobody opens for a year is closed, so it is not kept for ever. A month before, a note in the app, and an email if you have one, says so. That gives you time to come back, or to download your data first. While it is closed, nobody sees your page and you leave the boards. For thirty days, signing in opens it again with nothing lost. An account kept only on its device opens again from that device. After the thirty days, it is deleted the same way as **Delete my account**. A paid plan that is still running keeps an account open.

> **Result:** you know what is yours alone, which switch shares each part, how to change your own rows, and how to leave with your data.

## The bottom line

Your inner life stays yours: journal, wellbeing, Discover and your tags. Everything you share has a switch you own. And you can take your data with you, or wipe it, at any time.', 18, 1);
UPDATE learning_items SET module_title = 'Hiding and unhiding your apps', body = 'kreators.app holds about forty apps. Nobody needs them all. A student needs different ones from a video editor. So every app can be hidden, and the app works best when you keep showing only the ones you use.

In this lesson you''ll learn:

- How the apps are grouped, and which ones are always there.
- How to hide and unhide an app, and what happens to your data.
- How to choose which groups start open, and put apps in your own order.
- Why fewer apps often means more grows.

## The five groups

Every app lives in one group. The groups always come in the same order, on every screen.

- **Contribution:** work for others and for pay, like School, Work, Army, Win and Agency.
- **Reflection:** looking inward, like Journal, Life, Mood, Sleep, Stress, Fitness, Mindfulness, Reviews, Discover, the Companion and Coaching.
- **Connection:** people, like Community, Bond, Party, Kreators Run, Circles, Club and Games.
- **Creation:** making and selling, like your Public page, Shop, Store, Finance, Knowledge and Tools.
- **Essentials:** the Leaderboard, Inbox, All tables and Help.

A few parts cannot be hidden, because the app is built on them. Home, Daily, Pillars, Search and the assistant are always there, so they do not show in the lists.

## Where your first apps came from

You did not start with a blank list. A new account comes with a few apps showing, like School, Work, Journal, Life and Shop. Then the setup chat read your answers and showed the apps that fit you, up to five. It hid the other apps it can, so your screen starts calm.

That was a first guess, not a rule. You can change it at any time, in two places.

## The Apps page

The **Apps** tab is the quick way.

1. Open **Apps**. The line at the top counts them, like "3 shown, 20 hidden".
2. Each group is one big card that says something like "3 of 7 shown". Tap it to open it.
3. Each app shows its icon, its name and one line on what it does. Tap its name to open it.
4. Tap the round eye at its right to hide it.
5. **Hidden apps**, at the end of the group, holds the rest. Open it and tap the eye beside an app to show it again.

While an app is hidden, a round **Hidden apps** button sits beside the count. It opens every hidden app in one place, so you can bring one back without opening its group. Home''s **Go to** has the same button.

To change several at once, tap **Select** beside the count. Each eye becomes a tick box. Tick the apps you want, or tap **Select all** for every app on the page. **Hide** and **Show** come up beside it, each with how many it will change. Tap one, and tap **Done** when you finish.

## Profile, Features

The **Features** part of the Profile tab shows the same groups, all open. It adds three things the Apps page does not have.

- **Fits you:** an app that matches your setup answers says so, with the reason. It is a hint, never a push.
- **Starts open on Apps and in the menu:** each group has this switch. Turn it on for the groups you use most. By default, Contribution and Essentials start open, and the rest start closed. It never changes **All tables**, where every group starts closed.
- **Arrange apps:** tap it and each app gets a drag handle, plus **Move up** and **Move down** buttons. Put the app you use most at the top. Apps move only inside their own group. Tap **Done** when you are happy.

A group you arranged also gets **Reset order** in its More menu, in case you want the old order back.

> **Pro tip:** your order and your open groups are saved on your account, not on one phone. Sign in on a laptop and the sidebar is already set up your way.

## What happens when you hide an app

Hiding deletes nothing.

- Your pages, logs and tasks stay put. Show the app again and they are there.
- A hidden app leaves the sidebar, the phone menu and Home.
- The tables that belong to it leave **All tables** too, and come back when you show it.
- Emerging stops reading it. A pattern only runs while every app it reads is showing, so hide Sleep and the app stops looking for links with your sleep.

If you want your data gone, that is a different step: **Erase everything** or **Delete my account** under Your data on the Profile tab. The privacy lesson covers both.

## Where your apps show up

Once an app is showing, it appears in a few places at once.

- **On a laptop:** the sidebar lists your apps under their groups. The round button on its edge folds it to a slim row of icons, and opens it again.
- **On a phone:** the button at the top right opens **Your apps**, the same groups in a menu.
- **On Home:** the **Go to** section shows every app you have not hidden, as picture tiles: a sideways row on a phone. **All apps** opens the Apps page.

Inside a group, every app keeps its place, so you find it where you last saw it. If you arranged the group, your own order comes first. The rest keep the app''s own order, with the ones that are showing on top.

Every app''s main screen ends with a **How it works** card. Tap it to read the steps and the words the app uses. **Help** has every word in one place, under **Words we use**. Help is open on the public site too, with no account needed, so a friend can read its answers before they join.

## Run the setup chat again

Life changes. Maybe you started freelancing, or you joined a run club. On the Profile tab, under **Who you are**, tap **Match my apps again**. The setup chat opens with your last answers filled in. Change what is different, and it suggests a fresh set of apps.

Read its list before you say yes. Like the first time, it hides the other apps it can. Your data in them stays safe.

The tag tiles under **Who you are** never change your apps. They only mark the apps that fit you, and only the chat shows and hides apps for you.

Some apps also show by themselves when you earn them. Unlock a card game in Rewards, for example, and **Games** appears.

## Why fewer is better

Each app you add asks for some of your time. Three to five apps you open every week beat fifteen you forget. Start small, and add an app when you need it.

> **Result:** your screen shows the apps you use, in the groups you open, in the order you chose, on every device.

## The bottom line

Every app can be hidden, and hiding never deletes. Use the Apps page to hide and unhide fast, and Profile, Features to set which groups open and in what order. Keep the list short, and let it grow with you.' WHERE id = 'prog-onboarding-l16' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l16', 'prog-onboarding', 'Hiding and unhiding your apps', 'lesson', NULL, 'kreators.app holds about forty apps. Nobody needs them all. A student needs different ones from a video editor. So every app can be hidden, and the app works best when you keep showing only the ones you use.

In this lesson you''ll learn:

- How the apps are grouped, and which ones are always there.
- How to hide and unhide an app, and what happens to your data.
- How to choose which groups start open, and put apps in your own order.
- Why fewer apps often means more grows.

## The five groups

Every app lives in one group. The groups always come in the same order, on every screen.

- **Contribution:** work for others and for pay, like School, Work, Army, Win and Agency.
- **Reflection:** looking inward, like Journal, Life, Mood, Sleep, Stress, Fitness, Mindfulness, Reviews, Discover, the Companion and Coaching.
- **Connection:** people, like Community, Bond, Party, Kreators Run, Circles, Club and Games.
- **Creation:** making and selling, like your Public page, Shop, Store, Finance, Knowledge and Tools.
- **Essentials:** the Leaderboard, Inbox, All tables and Help.

A few parts cannot be hidden, because the app is built on them. Home, Daily, Pillars, Search and the assistant are always there, so they do not show in the lists.

## Where your first apps came from

You did not start with a blank list. A new account comes with a few apps showing, like School, Work, Journal, Life and Shop. Then the setup chat read your answers and showed the apps that fit you, up to five. It hid the other apps it can, so your screen starts calm.

That was a first guess, not a rule. You can change it at any time, in two places.

## The Apps page

The **Apps** tab is the quick way.

1. Open **Apps**. The line at the top counts them, like "3 shown, 20 hidden".
2. Each group is one big card that says something like "3 of 7 shown". Tap it to open it.
3. Each app shows its icon, its name and one line on what it does. Tap its name to open it.
4. Tap the round eye at its right to hide it.
5. **Hidden apps**, at the end of the group, holds the rest. Open it and tap the eye beside an app to show it again.

While an app is hidden, a round **Hidden apps** button sits beside the count. It opens every hidden app in one place, so you can bring one back without opening its group. Home''s **Go to** has the same button.

To change several at once, tap **Select** beside the count. Each eye becomes a tick box. Tick the apps you want, or tap **Select all** for every app on the page. **Hide** and **Show** come up beside it, each with how many it will change. Tap one, and tap **Done** when you finish.

## Profile, Features

The **Features** part of the Profile tab shows the same groups, all open. It adds three things the Apps page does not have.

- **Fits you:** an app that matches your setup answers says so, with the reason. It is a hint, never a push.
- **Starts open on Apps and in the menu:** each group has this switch. Turn it on for the groups you use most. By default, Contribution and Essentials start open, and the rest start closed. It never changes **All tables**, where every group starts closed.
- **Arrange apps:** tap it and each app gets a drag handle, plus **Move up** and **Move down** buttons. Put the app you use most at the top. Apps move only inside their own group. Tap **Done** when you are happy.

A group you arranged also gets **Reset order** in its More menu, in case you want the old order back.

> **Pro tip:** your order and your open groups are saved on your account, not on one phone. Sign in on a laptop and the sidebar is already set up your way.

## What happens when you hide an app

Hiding deletes nothing.

- Your pages, logs and tasks stay put. Show the app again and they are there.
- A hidden app leaves the sidebar, the phone menu and Home.
- The tables that belong to it leave **All tables** too, and come back when you show it.
- Emerging stops reading it. A pattern only runs while every app it reads is showing, so hide Sleep and the app stops looking for links with your sleep.

If you want your data gone, that is a different step: **Erase everything** or **Delete my account** under Your data on the Profile tab. The privacy lesson covers both.

## Where your apps show up

Once an app is showing, it appears in a few places at once.

- **On a laptop:** the sidebar lists your apps under their groups. The round button on its edge folds it to a slim row of icons, and opens it again.
- **On a phone:** the button at the top right opens **Your apps**, the same groups in a menu.
- **On Home:** the **Go to** section shows every app you have not hidden, as picture tiles: a sideways row on a phone. **All apps** opens the Apps page.

Inside a group, every app keeps its place, so you find it where you last saw it. If you arranged the group, your own order comes first. The rest keep the app''s own order, with the ones that are showing on top.

Every app''s main screen ends with a **How it works** card. Tap it to read the steps and the words the app uses. **Help** has every word in one place, under **Words we use**. Help is open on the public site too, with no account needed, so a friend can read its answers before they join.

## Run the setup chat again

Life changes. Maybe you started freelancing, or you joined a run club. On the Profile tab, under **Who you are**, tap **Match my apps again**. The setup chat opens with your last answers filled in. Change what is different, and it suggests a fresh set of apps.

Read its list before you say yes. Like the first time, it hides the other apps it can. Your data in them stays safe.

The tag tiles under **Who you are** never change your apps. They only mark the apps that fit you, and only the chat shows and hides apps for you.

Some apps also show by themselves when you earn them. Unlock a card game in Rewards, for example, and **Games** appears.

## Why fewer is better

Each app you add asks for some of your time. Three to five apps you open every week beat fifteen you forget. Start small, and add an app when you need it.

> **Result:** your screen shows the apps you use, in the groups you open, in the order you chose, on every device.

## The bottom line

Every app can be hidden, and hiding never deletes. Use the Apps page to hide and unhide fast, and Profile, Features to set which groups open and in what order. Keep the list short, and let it grow with you.', 19, 1);
