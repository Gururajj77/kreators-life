-- 0218: the onboarding lessons that teach the Done tasks page, the ninety days a done Brain dump task is kept, and a coach's view of a
-- student's life plan (2026-11-30, round 10: the founder's "put all done tasks in a different page for review or reflection linked in daily
-- itself", and his yes to deleting done dumps after ninety days and to a coach seeing the plan behind the Life map answers switch), from
-- their files by scripts/onboarding-guide/build.mjs --sync, --only 04,20. 04: a new part, Done tasks (See all done tasks under Done today,
-- even on a day with nothing ticked, and under a pillar's done tasks; the six periods and All time, this week first; the top card, How it
-- went, Look back with Show them and the period's review, Tasks you ticked with its views, search, filters, chips and tags; only today's
-- ticks undone there), and the Brain dump's Done fold keeping a ticked one ninety days after its tick, a brought back one staying. 20: on
-- the coach's side, a student's page shows their life plan while Life map answers is on, ranked from what they said and placed, so it can
-- differ from the student's own life map. Moving on after two checks and the plan's own AI chat switch were already taught in 0217. (04
-- was last in 0212 and 20 in 0217; this file runs later, so its words win.) Safe to run again.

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
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 on top. Inside each priority, it puts first the pillar your day template leads with, then its second, then the focus pillars from your strategy session. **Past due** keeps its own sort.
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

Open **Month calendar** under the Tasks heading.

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

Daily is three small things: check in, do the small act, tick a task. Give each task a do date, a priority and, if you like, an area. Let Plan my week spread the rest.' WHERE id = 'prog-onboarding-l04' AND program_id = 'prog-onboarding';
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
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 on top. Inside each priority, it puts first the pillar your day template leads with, then its second, then the focus pillars from your strategy session. **Past due** keeps its own sort.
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

Open **Month calendar** under the Tasks heading.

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

Daily is three small things: check in, do the small act, tick a task. Give each task a do date, a priority and, if you like, an area. Let Plan my week spread the rest.', 4, 1);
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
4. **Life map answers:** where each pillar sits, your scores, your fears and what weighs on you. It also shows your plan: how your areas rank from what you said and placed, what needs work, and how you moved between checks. Never your map walk, your examples or your ideal day.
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

A coach helps most when you set the terms. Say yes only when you want to, pick what they see, and keep the switch in your own hands. Your journal stays yours: a coach sees it only if you switch its table on.' WHERE id = 'prog-onboarding-l20' AND program_id = 'prog-onboarding';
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
4. **Life map answers:** where each pillar sits, your scores, your fears and what weighs on you. It also shows your plan: how your areas rank from what you said and placed, what needs work, and how you moved between checks. Never your map walk, your examples or your ideal day.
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

A coach helps most when you set the terms. Say yes only when you want to, pick what they see, and keep the switch in your own hands. Your journal stays yours: a coach sees it only if you switch its table on.', 14, 1);
