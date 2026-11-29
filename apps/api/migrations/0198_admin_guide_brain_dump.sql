-- 0198: the Admin guide lessons that name what round 4 added on Daily and Journal (2026-11-29), from their files by
-- scripts/admin-guide/build.mjs --sync, --only 03,06. 03: the Brain dump under Add a task and Home's line, From your brain dump in Plan
-- my week, This day in your apps in a past day's month calendar sheet, Today in your apps under Habits, and the brain dump among what is
-- hers; 06: Today in your apps on Journal, This day in your apps in a past day's panel, and that the cards show her counts only (03 and
-- 06 were in 0193 too; this file runs later, so its words win). The Admin guide's sync also writes each lesson's place in its reading
-- order, as its build always does.

UPDATE learning_items SET sequence = 1 WHERE id = 'prog-admin-guide-l01' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 2 WHERE id = 'prog-admin-guide-l02' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Daily: the boxes, the tasks and the week', body = 'Riya''s pillars are built. Now she needs one place to see what to do today. That is the Daily tab. It is where her plan turns into ticks.

In this lesson you''ll learn:

- How Riya checks in and does her small act.
- How she plans a task: do date, due date, repeat, priority and area of life.
- How the month calendar, the Brain dump, Plan my week and time blocks help.
- How the not to do list, Habits and Today in your apps work, and what an admin can do.

## Step one: show up

At the top of Daily is **Show up**.

1. Riya taps **I showed up today**. That is her check-in. It pays 10 xp and 10 points and keeps her streak. Every seventh day in a row pays a bonus of 50 points.
2. Under it is her morning routine from the strategy session, folded shut, with today''s count of steps beside it. She taps it open and ticks each morning step, then each block of the day as she does it. A day counts toward her deal once every morning step is ticked.

## Step two: the small act

Next is her guide''s small act for today, like "Dew''s small act for today". It is one two-minute thing for her weakest pillar. Ticking it pays 15 xp.

## Step three: tasks

Under **Tasks** sit the tasks from her pillars. A task pays 20 xp when ticked. Her first three ticks have no wait. After that, a task must be ten minutes old and ten minutes after her last tick.

She ticks a task with the box at its left. To plan one, she taps the task itself. The plan opens right under the task. Its first field, **Task**, is the task''s name, so she can change the words there. **Delete task**, at the plan''s foot, asks first.

1. **Do on:** the do date. The task shows on Daily from that day, and cannot be ticked before. **Tomorrow** and **Next week** are quick picks.
2. **Due by:** the deadline. After it the task shows Overdue, but it never stops a tick.
3. **Repeat:** Every day, Weekdays, Every week, Every month or Every year, every one or more. She can pick the days of the week and a **Stop after** day.
4. **Count it as a habit:** shows while a repeat is set, and is on to start. The task then wears the Habit tag.
5. **Priority:** P0 Do now, P1 Important, P2 Normal or P3 Whenever. It sorts the list and never changes what a tick pays.
6. **Area of life:** No area, or Physical, Financial, Mental, Emotional or Spiritual. The task wears that tag, and a tick counts toward that area in Life.
7. **Remember:** a tag. With a day, one note lands in her inbox on that day, at the task''s time, or at 9:00 when it has none.
8. **Bring it to my review:** the task waits for her next review.
9. **Time** and **Minutes:** when she will do it and how long it should take.

She taps **Save plan**. With minutes set, **Start focus** opens Mindfulness with the task picked and the timer set to that length.

Riya plans "Edit the brand reel": do date Thursday, due Friday, P1, Financial, 90 minutes.

> **Pro tip:** the do date and the due date are not the same. The do date is when she will work on it. The due date is when it must be done. The do date cannot come after the due date.

## Step four: sort and kind of day

- **Kind of day:** a dropdown of her day templates. It starts on **Follow your week**, with the template her week gives that day, like Everyday. Riya picks Deep work day on edit days, and only that date changes. The next lesson covers day templates and her usual week.
- **Area:** once a task has an area, a filter shows every area, one area, or No area.
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 first, and inside each priority puts the pillars her day template leads with first. Above the list sit three tabs, **Today**, **Past due** and **Upcoming**, each with its count; **Past due** keeps its own sort, and the eye, **View**, hides the parts of Daily she does not use.
- **By time block** and **By area** draw her tasks in coloured boxes that open and fold, with P0 first in each box.

## Step five: the month and the week

1. **Month calendar** opens a month grid. Each day shows how many tasks are left. She taps a day to see its tasks, or to **Add a task on this day**. Each day wears its kind of day''s colour, and in a day''s sheet she can set that date''s Kind of day, past or future, or pick Follow your week to clear it. A day gone by ends its sheet with **This day in your apps**, whose cards open that day in her Journal, Mood and Fitness. **Print this month** gives a clean paper page.
2. **Add a task**, under the list, asks "What is the task?" and "Which project does it hold up?".
3. **Brain dump**, right under Add a task, is for a task with no home yet. Riya types "Call the printer about the poster" and presses Enter. It saves at once, with no pillar or project, and waits in the **Brain dump** fold with the count beside it. Later she taps it, picks a **Project** and a **Do date**, and taps **Make it a task**. A dumped task she just ticks off pays no xp, and the trash removes one on a second tap. **Done**, inside the fold, keeps the ticked ones with **Bring back**. On Home, the Daily card shows **Brain dump** with how many wait to sort.
4. **Plan my week**, beside the Tasks heading, gives each task with no day a suggested day in the next seven, and a time block. She sets **Hours of planned work a day**. **Worth a look** lists problems, each with a **Fix**. **Add your own** finds any open task. While her Brain dump holds anything, **From your brain dump** comes first: she picks a project, and a day if she likes, for the ones to plan. Nothing changes until she taps **Keep what fits**, which also makes those dumped tasks into tasks.
5. **Time blocks**, beside Plan my week, opens the page where she shapes her days. On Daily, the **Your day** fold shows each block of her day as a band, with its tasks inside, the free time left and any block that runs over.

## Step six: the lists below

- **To remember:** Remember tasks with no day yet. She picks a day to move one into Tasks.
- **Not scheduled yet:** tasks with no do date and no due date. They never join the main list until she picks a day.
- **Done today:** what she ticked, struck through with the time. It starts folded, with the day''s count beside it. Tapping one unticks it and takes back its xp. It shows ten at a time, with 25 or 50 and the next page under it, so a long day never makes a long page. A pillar''s done tasks and a coach''s view of her day page the same way.

## Step seven: close the unfinished

Riya keeps thinking about a course she stopped and a talk she put off with her sister. Both are tasks already, so she marks them.

1. She taps "Finish the colour course" and picks **Unfinished** under **Bottleneck**, then **Save plan**. "Talk to Meera about Diwali" gets **Unresolved**. A third kind, **Undecided**, is for a choice she keeps turning over.
2. On Home she taps **Close the unfinished**, which shows on the Daily card while a marked task is open. Daily opens with **Bottlenecks** picked in **Sort**: only the marked tasks, one coloured box for each kind, each with its one question.
3. She ends each one from its panel, under **End it**. The course: **Give it a time and date**, Saturday at 10:00, which turns Remember on, so a note comes that day. The talk: **Do it**, which puts it on today. An old guitar plan: **Let it go**, on a second tap. It leaves her lists and reminders and waits under **Let go**, below the boxes, where **Bring back** returns it.

The kind is a tag like the area: it never changes what a tick pays, and **By context** puts these tasks after every priority. Letting go is the archive a task already had, so nothing new is stored but the kind.

## Step eight: not to do, Habits and her other apps

**Not to do** is the list of things she stays away from, up to seven. Riya adds "No phone in bed" and taps **Add**. Each day she ticks the ones she kept. A kept day pays 5 xp and grows the streak. The three-dot button opens **I slipped today** and **Remove from the list**. A quiet line under the list, **Yesterday: 2 not marked**, marks yesterday in place, and never an earlier day.

**Habits** sits under it. When a task she ticked on three or more days in eight weeks lines up with better or worse days, it shows as a **Good habit** or a **Bad habit**. A line says what went together, never what caused what. A bad one can go to the not to do list.

**Today in your apps** comes next: one card for each app she has not hidden, Journal among them, with one fact about today, like "Slept 7 h 30 m". A tap opens that app. The cards hold numbers and counts only, never her words, and **View** can hide them.

> **Result:** Riya opens Daily, ticks the check-in, her routine, her small act and her edit task. Her week is planned, and her phone stays out of bed.

## What an admin checks

Daily is core and always on. You cannot switch it off for anyone.

1. **Privacy:** her tasks, brain dump, not to do list, habits and unfinished business are hers. Only **Tables** in **People** shows them to a super admin, read only, and each table you open goes in the audit log.
2. **Coaches:** a coach sees Daily and streaks only if Riya shares it on their link, or switches its tables on for them.
3. **XP by hand:** in **Admin**, **People**, tap her row. Under **XP**, add or take away xp with a note. The note and your name go to the audit log.
4. **Reviews:** Reviews starts hidden. Riya unhides it herself under **Apps** (Reflection). **What does this person see?** only allows or blocks an app; it never unhides one for her.
5. **Wait and cap:** after her first three ticks, a task must be ten minutes old and ten minutes after her last tick, and only six ticks a day pay xp. These guard against people gaming the boxes.

## The bottom line

Daily is three kinds of boxes and one list of tasks. A do date says when, a due date says by when, and the plan says the rest. As an admin, you keep its rules fair and leave the tasks to their owner.', sequence = 3 WHERE id = 'prog-admin-guide-l03' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l03', 'prog-admin-guide', 'Daily: the boxes, the tasks and the week', 'lesson', NULL, 'Riya''s pillars are built. Now she needs one place to see what to do today. That is the Daily tab. It is where her plan turns into ticks.

In this lesson you''ll learn:

- How Riya checks in and does her small act.
- How she plans a task: do date, due date, repeat, priority and area of life.
- How the month calendar, the Brain dump, Plan my week and time blocks help.
- How the not to do list, Habits and Today in your apps work, and what an admin can do.

## Step one: show up

At the top of Daily is **Show up**.

1. Riya taps **I showed up today**. That is her check-in. It pays 10 xp and 10 points and keeps her streak. Every seventh day in a row pays a bonus of 50 points.
2. Under it is her morning routine from the strategy session, folded shut, with today''s count of steps beside it. She taps it open and ticks each morning step, then each block of the day as she does it. A day counts toward her deal once every morning step is ticked.

## Step two: the small act

Next is her guide''s small act for today, like "Dew''s small act for today". It is one two-minute thing for her weakest pillar. Ticking it pays 15 xp.

## Step three: tasks

Under **Tasks** sit the tasks from her pillars. A task pays 20 xp when ticked. Her first three ticks have no wait. After that, a task must be ten minutes old and ten minutes after her last tick.

She ticks a task with the box at its left. To plan one, she taps the task itself. The plan opens right under the task. Its first field, **Task**, is the task''s name, so she can change the words there. **Delete task**, at the plan''s foot, asks first.

1. **Do on:** the do date. The task shows on Daily from that day, and cannot be ticked before. **Tomorrow** and **Next week** are quick picks.
2. **Due by:** the deadline. After it the task shows Overdue, but it never stops a tick.
3. **Repeat:** Every day, Weekdays, Every week, Every month or Every year, every one or more. She can pick the days of the week and a **Stop after** day.
4. **Count it as a habit:** shows while a repeat is set, and is on to start. The task then wears the Habit tag.
5. **Priority:** P0 Do now, P1 Important, P2 Normal or P3 Whenever. It sorts the list and never changes what a tick pays.
6. **Area of life:** No area, or Physical, Financial, Mental, Emotional or Spiritual. The task wears that tag, and a tick counts toward that area in Life.
7. **Remember:** a tag. With a day, one note lands in her inbox on that day, at the task''s time, or at 9:00 when it has none.
8. **Bring it to my review:** the task waits for her next review.
9. **Time** and **Minutes:** when she will do it and how long it should take.

She taps **Save plan**. With minutes set, **Start focus** opens Mindfulness with the task picked and the timer set to that length.

Riya plans "Edit the brand reel": do date Thursday, due Friday, P1, Financial, 90 minutes.

> **Pro tip:** the do date and the due date are not the same. The do date is when she will work on it. The due date is when it must be done. The do date cannot come after the due date.

## Step four: sort and kind of day

- **Kind of day:** a dropdown of her day templates. It starts on **Follow your week**, with the template her week gives that day, like Everyday. Riya picks Deep work day on edit days, and only that date changes. The next lesson covers day templates and her usual week.
- **Area:** once a task has an area, a filter shows every area, one area, or No area.
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 first, and inside each priority puts the pillars her day template leads with first. Above the list sit three tabs, **Today**, **Past due** and **Upcoming**, each with its count; **Past due** keeps its own sort, and the eye, **View**, hides the parts of Daily she does not use.
- **By time block** and **By area** draw her tasks in coloured boxes that open and fold, with P0 first in each box.

## Step five: the month and the week

1. **Month calendar** opens a month grid. Each day shows how many tasks are left. She taps a day to see its tasks, or to **Add a task on this day**. Each day wears its kind of day''s colour, and in a day''s sheet she can set that date''s Kind of day, past or future, or pick Follow your week to clear it. A day gone by ends its sheet with **This day in your apps**, whose cards open that day in her Journal, Mood and Fitness. **Print this month** gives a clean paper page.
2. **Add a task**, under the list, asks "What is the task?" and "Which project does it hold up?".
3. **Brain dump**, right under Add a task, is for a task with no home yet. Riya types "Call the printer about the poster" and presses Enter. It saves at once, with no pillar or project, and waits in the **Brain dump** fold with the count beside it. Later she taps it, picks a **Project** and a **Do date**, and taps **Make it a task**. A dumped task she just ticks off pays no xp, and the trash removes one on a second tap. **Done**, inside the fold, keeps the ticked ones with **Bring back**. On Home, the Daily card shows **Brain dump** with how many wait to sort.
4. **Plan my week**, beside the Tasks heading, gives each task with no day a suggested day in the next seven, and a time block. She sets **Hours of planned work a day**. **Worth a look** lists problems, each with a **Fix**. **Add your own** finds any open task. While her Brain dump holds anything, **From your brain dump** comes first: she picks a project, and a day if she likes, for the ones to plan. Nothing changes until she taps **Keep what fits**, which also makes those dumped tasks into tasks.
5. **Time blocks**, beside Plan my week, opens the page where she shapes her days. On Daily, the **Your day** fold shows each block of her day as a band, with its tasks inside, the free time left and any block that runs over.

## Step six: the lists below

- **To remember:** Remember tasks with no day yet. She picks a day to move one into Tasks.
- **Not scheduled yet:** tasks with no do date and no due date. They never join the main list until she picks a day.
- **Done today:** what she ticked, struck through with the time. It starts folded, with the day''s count beside it. Tapping one unticks it and takes back its xp. It shows ten at a time, with 25 or 50 and the next page under it, so a long day never makes a long page. A pillar''s done tasks and a coach''s view of her day page the same way.

## Step seven: close the unfinished

Riya keeps thinking about a course she stopped and a talk she put off with her sister. Both are tasks already, so she marks them.

1. She taps "Finish the colour course" and picks **Unfinished** under **Bottleneck**, then **Save plan**. "Talk to Meera about Diwali" gets **Unresolved**. A third kind, **Undecided**, is for a choice she keeps turning over.
2. On Home she taps **Close the unfinished**, which shows on the Daily card while a marked task is open. Daily opens with **Bottlenecks** picked in **Sort**: only the marked tasks, one coloured box for each kind, each with its one question.
3. She ends each one from its panel, under **End it**. The course: **Give it a time and date**, Saturday at 10:00, which turns Remember on, so a note comes that day. The talk: **Do it**, which puts it on today. An old guitar plan: **Let it go**, on a second tap. It leaves her lists and reminders and waits under **Let go**, below the boxes, where **Bring back** returns it.

The kind is a tag like the area: it never changes what a tick pays, and **By context** puts these tasks after every priority. Letting go is the archive a task already had, so nothing new is stored but the kind.

## Step eight: not to do, Habits and her other apps

**Not to do** is the list of things she stays away from, up to seven. Riya adds "No phone in bed" and taps **Add**. Each day she ticks the ones she kept. A kept day pays 5 xp and grows the streak. The three-dot button opens **I slipped today** and **Remove from the list**. A quiet line under the list, **Yesterday: 2 not marked**, marks yesterday in place, and never an earlier day.

**Habits** sits under it. When a task she ticked on three or more days in eight weeks lines up with better or worse days, it shows as a **Good habit** or a **Bad habit**. A line says what went together, never what caused what. A bad one can go to the not to do list.

**Today in your apps** comes next: one card for each app she has not hidden, Journal among them, with one fact about today, like "Slept 7 h 30 m". A tap opens that app. The cards hold numbers and counts only, never her words, and **View** can hide them.

> **Result:** Riya opens Daily, ticks the check-in, her routine, her small act and her edit task. Her week is planned, and her phone stays out of bed.

## What an admin checks

Daily is core and always on. You cannot switch it off for anyone.

1. **Privacy:** her tasks, brain dump, not to do list, habits and unfinished business are hers. Only **Tables** in **People** shows them to a super admin, read only, and each table you open goes in the audit log.
2. **Coaches:** a coach sees Daily and streaks only if Riya shares it on their link, or switches its tables on for them.
3. **XP by hand:** in **Admin**, **People**, tap her row. Under **XP**, add or take away xp with a note. The note and your name go to the audit log.
4. **Reviews:** Reviews starts hidden. Riya unhides it herself under **Apps** (Reflection). **What does this person see?** only allows or blocks an app; it never unhides one for her.
5. **Wait and cap:** after her first three ticks, a task must be ten minutes old and ten minutes after her last tick, and only six ticks a day pay xp. These guard against people gaming the boxes.

## The bottom line

Daily is three kinds of boxes and one list of tasks. A do date says when, a due date says by when, and the plan says the rest. As an admin, you keep its rules fair and leave the tasks to their owner.', 3, 1);
UPDATE learning_items SET sequence = 4 WHERE id = 'prog-admin-guide-l24' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 5 WHERE id = 'prog-admin-guide-l04' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 6 WHERE id = 'prog-admin-guide-l05' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Journal and prompts', body = 'Riya edits videos all day. By night her head is full of client notes, cuts and half ideas. The Journal is where she puts it down, and nobody else reads it unless she shares it with her coach. Not a brand, and never you, the admin.

In this lesson you''ll learn:

- How Riya opens the Journal and writes her first entry.
- How the calendar lets her add or fix any past day.
- How Prompt me gives her a question when she does not know what to write.
- How Gratitude for today keeps three short lines a day.
- How Today in your apps links her day in the other apps.
- What an admin can and cannot do with the Journal.

## Where the Journal lives

The Journal is in the Reflection group of apps. It shows on every new account, so Riya does not need to unhide it. She finds it under Apps, in the Reflection group, or she taps Journal from the Wellbeing screen.

The screen opens with a back link to Wellbeing and the title Journal. Under it sits the water and reminders section. On a laptop it is a small bubble at the left instead.

## Step by step: Riya''s first entry

1. Riya opens the Journal and taps **New entry**. It is the one solid button on the screen.
2. In **Title** she types "Long edit day".
3. In **Say anything that is on your mind** she writes a few lines. A count of her words shows beside the label.
4. Under **Emotion** she taps a face: Low, Sad, Neutral, Happy or Overjoyed. She can tap it again to clear it.
5. She moves the **Stress level** slider from 1 to 5.
6. Under **Stressor** she taps Work. She can pick more than one, from Work, Money, Family, Health, Loneliness, Relationship, Sleep and Something else.
7. She taps **Save entry**.

The entry now shows under **My journals**, with its face, the time, the stressors she picked and the first lines of what she wrote.

## The hero and the calendar

Once Riya has an entry, a sky blue card shows at the top. It says how many entries she has so far and how many this month. Two small pills count the positive entries and the heavy ones.

Inside the card is **This month**, a calendar. Every day is a button.

1. Riya taps last Tuesday. A panel opens right under the calendar, never in a popup.
2. It lists what she wrote that day. She taps one to open it.
3. If the day is empty, she taps **Write an entry for this day**. If it has entries, the button reads **Add another entry for this day**.
4. A day gone by ends its panel with **This day in your apps**, cards from her other apps for that day. Mood and Fitness open on that day.
5. She closes the day with the round close button, or with Escape.

A day in the future cannot take an entry. The server refuses it.

## Prompt me

Some nights Riya stares at the box. Further down the page is a section called **Not sure what to write?**

1. She picks a **Category** from the dropdown, or leaves it on Every category.
2. She taps **Prompt me**.
3. A card shows the prompt, its category, and about how many minutes it takes.
4. She opens **Why this prompt** to see why it helps and how to write it.
5. She opens **What to expect** to see what may come up.
6. She taps **Write about this**. The entry sheet opens with the prompt as its title and first line.
7. If it does not fit, she taps **Another prompt**.

There are sixteen categories, such as Shadow work, Inner child, Gratitude and joy, Energy and boundaries, Money and abundance mindset, 3-6-9 writing and Weekly reset. A line under the card says how many she has seen. None comes back until she has seen them all.

Which prompts she has seen stays on her own device. It is never sent to the server. The heavy categories end with a care note: stop, and talk to a professional or someone you trust.

## Today in your apps

Under **New entry** sits **Today in your apps**: one small card for each other app she has not hidden, like Daily, Mood and Fitness. Each card gives one fact about today, like "Slept 7 h 30 m" or "No tasks ticked yet", and a tap opens that app. Daily has the same cards, with Journal among them, saying how many entries and gratitude lines her day holds.

## Gratitude for today

Under **Today in your apps** sits **Gratitude for today**: three short lines, each under its own prompt, from one of the seven pillars or the day itself.

1. Riya types a line. It saves as she types, with no button to tap.
2. On an empty line, she taps the pillar''s name to pick another. The round arrows give her **Another prompt** from the same pillar.
3. **Make these my usual three** keeps those pillars for each new day.

A prompt she wrote under or skipped comes back only after the rest of that pillar''s prompts. On Journal only today and yesterday can change, and a dot on the calendar marks a day with lines. In **All tables**, Riya can change or clear an older day herself, never a day still to come or one before she joined. It pays nothing.

## Changing or deleting an entry

1. Riya taps an entry in My journals. The sheet opens with her words.
2. She changes what she likes and taps **Save changes**.
3. To remove it, she taps **Delete entry**. It turns red and reads **Tap again to delete**.
4. A second tap deletes it. If she waits a few seconds instead, it goes back to **Delete entry** and nothing changes.

## The rest of the screen

- **By period:** a block that picks a day, a week, a month, a quarter or a half year and shows her journal and wellbeing numbers for it.
- **Emerging:** patterns from her own logs, when there is one ready. It reads when she wrote, never what she wrote.
- **How it works:** the steps of the app, folded at the foot.

> **Pro tip:** tell new people to pick an emotion on every entry. The Life app''s emotional area and the Journal''s hero both read it. An entry with no emotion still counts as written, but says less.

> **Result:** Riya has a private page for her thoughts, a calendar to fill any past day, and a prompt whenever she is stuck.

## What the admin checks

The Journal is the most private part of the app. You cannot read it, and you should never try to.

- **No staff view:** no admin screen shows a journal entry or a gratitude line, not even a member''s tables, which leave both out. Journal data never reaches brands, staff, the leaderboard or Club picks.
- **Counts only:** Today in your apps, here and on Daily, shows her numbers and counts, for her alone, never a word she wrote.
- **A coach only if she shares it:** a life coach sees the journal or gratitude only as a whole table she switches on for that coach, read only. Nobody can switch it on for her.
- **The assistant:** it reads the journal only for its owner, only when the owner asks about it, and only through a model that keeps no data. It also needs her yes: **Show to AI chat** on the Journal entries table, and on the Gratitude table for her gratitude lines. Both start off.
- **Logs stay clean:** the Logs page never holds journal words. At most it keeps a bare error line with no person and no path.
- **Switching it:** in Admin, **Flags**, you can turn the Journal off for everyone, set a rollout share or a minimum role. Use this with care, since it is on for all new accounts.
- **One person:** in Admin, **People**, open a person and use **What does this person see?** to tick or untick Journal for them.
- **Their data, their call:** a person''s export holds their entries and gratitude, and deleting the account deletes them.

If a member writes to Help about a lost entry, you cannot restore it. A deleted entry is gone for good, and the app says so before it goes.

## The bottom line

The Journal is Riya''s alone. Your job as an admin is to keep it switched on and to keep it private. Help people find Prompt me and the calendar, and never ask them to share what they wrote.', sequence = 7 WHERE id = 'prog-admin-guide-l06' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l06', 'prog-admin-guide', 'Journal and prompts', 'lesson', NULL, 'Riya edits videos all day. By night her head is full of client notes, cuts and half ideas. The Journal is where she puts it down, and nobody else reads it unless she shares it with her coach. Not a brand, and never you, the admin.

In this lesson you''ll learn:

- How Riya opens the Journal and writes her first entry.
- How the calendar lets her add or fix any past day.
- How Prompt me gives her a question when she does not know what to write.
- How Gratitude for today keeps three short lines a day.
- How Today in your apps links her day in the other apps.
- What an admin can and cannot do with the Journal.

## Where the Journal lives

The Journal is in the Reflection group of apps. It shows on every new account, so Riya does not need to unhide it. She finds it under Apps, in the Reflection group, or she taps Journal from the Wellbeing screen.

The screen opens with a back link to Wellbeing and the title Journal. Under it sits the water and reminders section. On a laptop it is a small bubble at the left instead.

## Step by step: Riya''s first entry

1. Riya opens the Journal and taps **New entry**. It is the one solid button on the screen.
2. In **Title** she types "Long edit day".
3. In **Say anything that is on your mind** she writes a few lines. A count of her words shows beside the label.
4. Under **Emotion** she taps a face: Low, Sad, Neutral, Happy or Overjoyed. She can tap it again to clear it.
5. She moves the **Stress level** slider from 1 to 5.
6. Under **Stressor** she taps Work. She can pick more than one, from Work, Money, Family, Health, Loneliness, Relationship, Sleep and Something else.
7. She taps **Save entry**.

The entry now shows under **My journals**, with its face, the time, the stressors she picked and the first lines of what she wrote.

## The hero and the calendar

Once Riya has an entry, a sky blue card shows at the top. It says how many entries she has so far and how many this month. Two small pills count the positive entries and the heavy ones.

Inside the card is **This month**, a calendar. Every day is a button.

1. Riya taps last Tuesday. A panel opens right under the calendar, never in a popup.
2. It lists what she wrote that day. She taps one to open it.
3. If the day is empty, she taps **Write an entry for this day**. If it has entries, the button reads **Add another entry for this day**.
4. A day gone by ends its panel with **This day in your apps**, cards from her other apps for that day. Mood and Fitness open on that day.
5. She closes the day with the round close button, or with Escape.

A day in the future cannot take an entry. The server refuses it.

## Prompt me

Some nights Riya stares at the box. Further down the page is a section called **Not sure what to write?**

1. She picks a **Category** from the dropdown, or leaves it on Every category.
2. She taps **Prompt me**.
3. A card shows the prompt, its category, and about how many minutes it takes.
4. She opens **Why this prompt** to see why it helps and how to write it.
5. She opens **What to expect** to see what may come up.
6. She taps **Write about this**. The entry sheet opens with the prompt as its title and first line.
7. If it does not fit, she taps **Another prompt**.

There are sixteen categories, such as Shadow work, Inner child, Gratitude and joy, Energy and boundaries, Money and abundance mindset, 3-6-9 writing and Weekly reset. A line under the card says how many she has seen. None comes back until she has seen them all.

Which prompts she has seen stays on her own device. It is never sent to the server. The heavy categories end with a care note: stop, and talk to a professional or someone you trust.

## Today in your apps

Under **New entry** sits **Today in your apps**: one small card for each other app she has not hidden, like Daily, Mood and Fitness. Each card gives one fact about today, like "Slept 7 h 30 m" or "No tasks ticked yet", and a tap opens that app. Daily has the same cards, with Journal among them, saying how many entries and gratitude lines her day holds.

## Gratitude for today

Under **Today in your apps** sits **Gratitude for today**: three short lines, each under its own prompt, from one of the seven pillars or the day itself.

1. Riya types a line. It saves as she types, with no button to tap.
2. On an empty line, she taps the pillar''s name to pick another. The round arrows give her **Another prompt** from the same pillar.
3. **Make these my usual three** keeps those pillars for each new day.

A prompt she wrote under or skipped comes back only after the rest of that pillar''s prompts. On Journal only today and yesterday can change, and a dot on the calendar marks a day with lines. In **All tables**, Riya can change or clear an older day herself, never a day still to come or one before she joined. It pays nothing.

## Changing or deleting an entry

1. Riya taps an entry in My journals. The sheet opens with her words.
2. She changes what she likes and taps **Save changes**.
3. To remove it, she taps **Delete entry**. It turns red and reads **Tap again to delete**.
4. A second tap deletes it. If she waits a few seconds instead, it goes back to **Delete entry** and nothing changes.

## The rest of the screen

- **By period:** a block that picks a day, a week, a month, a quarter or a half year and shows her journal and wellbeing numbers for it.
- **Emerging:** patterns from her own logs, when there is one ready. It reads when she wrote, never what she wrote.
- **How it works:** the steps of the app, folded at the foot.

> **Pro tip:** tell new people to pick an emotion on every entry. The Life app''s emotional area and the Journal''s hero both read it. An entry with no emotion still counts as written, but says less.

> **Result:** Riya has a private page for her thoughts, a calendar to fill any past day, and a prompt whenever she is stuck.

## What the admin checks

The Journal is the most private part of the app. You cannot read it, and you should never try to.

- **No staff view:** no admin screen shows a journal entry or a gratitude line, not even a member''s tables, which leave both out. Journal data never reaches brands, staff, the leaderboard or Club picks.
- **Counts only:** Today in your apps, here and on Daily, shows her numbers and counts, for her alone, never a word she wrote.
- **A coach only if she shares it:** a life coach sees the journal or gratitude only as a whole table she switches on for that coach, read only. Nobody can switch it on for her.
- **The assistant:** it reads the journal only for its owner, only when the owner asks about it, and only through a model that keeps no data. It also needs her yes: **Show to AI chat** on the Journal entries table, and on the Gratitude table for her gratitude lines. Both start off.
- **Logs stay clean:** the Logs page never holds journal words. At most it keeps a bare error line with no person and no path.
- **Switching it:** in Admin, **Flags**, you can turn the Journal off for everyone, set a rollout share or a minimum role. Use this with care, since it is on for all new accounts.
- **One person:** in Admin, **People**, open a person and use **What does this person see?** to tick or untick Journal for them.
- **Their data, their call:** a person''s export holds their entries and gratitude, and deleting the account deletes them.

If a member writes to Help about a lost entry, you cannot restore it. A deleted entry is gone for good, and the app says so before it goes.

## The bottom line

The Journal is Riya''s alone. Your job as an admin is to keep it switched on and to keep it private. Help people find Prompt me and the calendar, and never ask them to share what they wrote.', 7, 1);
UPDATE learning_items SET sequence = 8 WHERE id = 'prog-admin-guide-l07' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 9 WHERE id = 'prog-admin-guide-l25' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 10 WHERE id = 'prog-admin-guide-l08' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 11 WHERE id = 'prog-admin-guide-l09' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 12 WHERE id = 'prog-admin-guide-l10' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 13 WHERE id = 'prog-admin-guide-l11' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 14 WHERE id = 'prog-admin-guide-l12' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 15 WHERE id = 'prog-admin-guide-l13' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 16 WHERE id = 'prog-admin-guide-l14' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 17 WHERE id = 'prog-admin-guide-l15' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 18 WHERE id = 'prog-admin-guide-l16' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 19 WHERE id = 'prog-admin-guide-l17' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 20 WHERE id = 'prog-admin-guide-l18' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 21 WHERE id = 'prog-admin-guide-l19' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 22 WHERE id = 'prog-admin-guide-l20' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 23 WHERE id = 'prog-admin-guide-l21' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 24 WHERE id = 'prog-admin-guide-l22' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 25 WHERE id = 'prog-admin-guide-l23' AND program_id = 'prog-admin-guide';
