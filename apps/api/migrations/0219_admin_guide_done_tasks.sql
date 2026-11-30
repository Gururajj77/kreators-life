-- 0219: the Admin guide lessons that teach the Done tasks page, the ninety days a done Brain dump task is kept, and a coach's view of a
-- member's life plan (2026-11-30, round 10: the founder's "put all done tasks in a different page for review or reflection linked in daily
-- itself", and his yes to deleting done dumps after ninety days and to a coach seeing the plan behind the Life map answers switch), from
-- their files by scripts/admin-guide/build.mjs --sync, --only 03,11. 03: Riya opens Done tasks from See all done tasks on a Friday (the
-- week's top card, How it went, Look back with Write your weekly review, Tasks you ticked by project and area), the Brain dump's Done fold
-- keeping a ticked one ninety days after its tick, and an admin check on where a member's old ticks are (Done tasks unticks only today's, a
-- pillar's page any, and a done dump goes after ninety days unless brought back). 11: Life map answers also shares her life plan (where she
-- is now, her areas ranked from what she said and placed, her moves), never her map walk, examples or ideal day, and an admin check on why
-- a coach's ranks can differ from her own life map. Moving on after two checks and the plan's own AI chat switch were already taught in
-- 0217. (03 was last in 0213 and 11 in 0163; this file runs later, so its words win.) The Admin guide's sync also writes each lesson's
-- place in its reading order, as its build always does (the same places 0217 wrote). Safe to run again.

UPDATE learning_items SET sequence = 1 WHERE id = 'prog-admin-guide-l01' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 2 WHERE id = 'prog-admin-guide-l02' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Daily: the boxes, the tasks and the week', body = 'Riya''s pillars are built. Now she needs one place to see what to do today. That is the Daily tab. It is where her plan turns into ticks.

In this lesson you''ll learn:

- How Riya checks in and does her small act.
- How she plans a task: do date, due date, repeat, priority and area of life.
- How the month calendar, the Brain dump, Plan my week and time blocks help.
- How Done tasks shows every task she ticked, by period.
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
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 first, and inside each priority puts the pillars her day template leads with first, then her focus pillars from the strategy session. Above the list sit three tabs, **Today**, **Past due** and **Upcoming**, each with its count; **Past due** keeps its own sort, and the eye, **View**, hides the parts of Daily she does not use.
- **By time block** and **By area** draw her tasks in coloured boxes that open and fold, with P0 first in each box.

## Step five: the month and the week

1. **Month calendar** opens a month grid. Each day shows how many tasks are left. She taps a day to see its tasks, or to **Add a task on this day**. Each day wears its kind of day''s colour, and in a day''s sheet she can set that date''s Kind of day, past or future, or pick Follow your week to clear it. A day gone by ends its sheet with **This day in your apps**, whose cards open that day in her Journal, Mood and Fitness. **Print this month** gives a clean paper page.
2. **Add a task**, under the list, asks "What is the task?" and "Which project does it hold up?".
3. **Brain dump**, right under Add a task, is for a task with no home yet. Riya types "Call the printer about the poster" and presses Enter. It saves at once, with no pillar or project, and waits in the **Brain dump** fold with the count beside it. Later she taps it, picks a **Project** and a **Do date**, and taps **Make it a task**. A dumped task she just ticks off pays no xp, and the trash removes one on a second tap. **Done**, inside the fold, keeps the ticked ones for 90 days after each tick, then deletes them. **Bring back** puts one back to sort before then, and it stays. On Home, the Daily card shows **Brain dump** with how many wait to sort.
4. **Plan my week**, beside the Tasks heading, gives each task with no day a suggested day in the next seven, and a time block. She sets **Hours of planned work a day**. Higher priority comes first, then tasks in her focus pillars, then tasks made from a pillar. A task placed for her focus says "in your focus", and one line under **Suggested days** names her focus. **Worth a look** lists problems, each with a **Fix**. **Add your own** finds any open task. While her Brain dump holds anything, **From your brain dump** comes first: she picks a project, and a day if she likes, for the ones to plan. Nothing changes until she taps **Keep what fits**, which also makes those dumped tasks into tasks.
5. **Time blocks**, beside Plan my week, opens the page where she shapes her days. On Daily, the **Your day** fold shows each block of her day as a band, with its tasks inside, the free time left and any block that runs over.

## Step six: the lists below

- **To remember:** Remember tasks with no day yet. She picks a day to move one into Tasks.
- **Not scheduled yet:** tasks with no do date and no due date. They never join the main list until she picks a day.
- **Done today:** what she ticked, struck through with the time. It starts folded, with the day''s count beside it. Tapping one unticks it and takes back its xp. It shows ten at a time, with 25 or 50 and the next page under it, so a long day never makes a long page. A pillar''s done tasks and a coach''s view of her day page the same way. **See all done tasks** sits under it.

On Friday Riya taps **See all done tasks**. It opens **Done tasks**, every task she ever ticked.

1. She picks **Week**. The top card shows how many she ticked, how many the week before, and the pillar she ticked most for.
2. **How it went** shows the xp they paid, how many she ticked by the due day, her P0 and P1 tasks and her habit ticks. Bars show them by pillar and by area of life.
3. **Look back** counts the tasks she marked For review. While Reviews is on, **Write your weekly review** opens Reviews on the same week.
4. Under **Tasks you ticked** she picks **By project** and the Financial area, and sees what her money work came to. A tap on a task''s tag filters by it, as on Daily.

The period can be a day, a week, a month, a quarter, a half year, a year or **All time**. A pillar''s page has the same link under its done tasks, and opens on that pillar over all time. Only today''s ticks can be undone on Done tasks.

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
6. **Where her old ticks are:** if a member asks where last week''s ticked tasks went, point her to **See all done tasks** under Done today. Done tasks only unticks today''s, while a pillar''s page still unticks any. A ticked Brain dump task is not there: it stays in the Brain dump''s **Done** fold for 90 days after the tick, then it is deleted. **Bring back** keeps one.
7. **Her focus sets the order:** By context and Plan my week bring her focus pillars forward, but never ahead of a higher priority. Her focus changes only on her own focus card, in the strategy session or the monthly check. If a member asks why a task moved up, that may be why.

## The bottom line

Daily is three kinds of boxes and one list of tasks. A do date says when, a due date says by when, and the plan says the rest. As an admin, you keep its rules fair and leave the tasks to their owner.', sequence = 3 WHERE id = 'prog-admin-guide-l03' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l03', 'prog-admin-guide', 'Daily: the boxes, the tasks and the week', 'lesson', NULL, 'Riya''s pillars are built. Now she needs one place to see what to do today. That is the Daily tab. It is where her plan turns into ticks.

In this lesson you''ll learn:

- How Riya checks in and does her small act.
- How she plans a task: do date, due date, repeat, priority and area of life.
- How the month calendar, the Brain dump, Plan my week and time blocks help.
- How Done tasks shows every task she ticked, by period.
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
- **Sort:** Day, Priority, Due date, By context, By time block or By area, at the right beside **Area**. By context keeps P0 first, and inside each priority puts the pillars her day template leads with first, then her focus pillars from the strategy session. Above the list sit three tabs, **Today**, **Past due** and **Upcoming**, each with its count; **Past due** keeps its own sort, and the eye, **View**, hides the parts of Daily she does not use.
- **By time block** and **By area** draw her tasks in coloured boxes that open and fold, with P0 first in each box.

## Step five: the month and the week

1. **Month calendar** opens a month grid. Each day shows how many tasks are left. She taps a day to see its tasks, or to **Add a task on this day**. Each day wears its kind of day''s colour, and in a day''s sheet she can set that date''s Kind of day, past or future, or pick Follow your week to clear it. A day gone by ends its sheet with **This day in your apps**, whose cards open that day in her Journal, Mood and Fitness. **Print this month** gives a clean paper page.
2. **Add a task**, under the list, asks "What is the task?" and "Which project does it hold up?".
3. **Brain dump**, right under Add a task, is for a task with no home yet. Riya types "Call the printer about the poster" and presses Enter. It saves at once, with no pillar or project, and waits in the **Brain dump** fold with the count beside it. Later she taps it, picks a **Project** and a **Do date**, and taps **Make it a task**. A dumped task she just ticks off pays no xp, and the trash removes one on a second tap. **Done**, inside the fold, keeps the ticked ones for 90 days after each tick, then deletes them. **Bring back** puts one back to sort before then, and it stays. On Home, the Daily card shows **Brain dump** with how many wait to sort.
4. **Plan my week**, beside the Tasks heading, gives each task with no day a suggested day in the next seven, and a time block. She sets **Hours of planned work a day**. Higher priority comes first, then tasks in her focus pillars, then tasks made from a pillar. A task placed for her focus says "in your focus", and one line under **Suggested days** names her focus. **Worth a look** lists problems, each with a **Fix**. **Add your own** finds any open task. While her Brain dump holds anything, **From your brain dump** comes first: she picks a project, and a day if she likes, for the ones to plan. Nothing changes until she taps **Keep what fits**, which also makes those dumped tasks into tasks.
5. **Time blocks**, beside Plan my week, opens the page where she shapes her days. On Daily, the **Your day** fold shows each block of her day as a band, with its tasks inside, the free time left and any block that runs over.

## Step six: the lists below

- **To remember:** Remember tasks with no day yet. She picks a day to move one into Tasks.
- **Not scheduled yet:** tasks with no do date and no due date. They never join the main list until she picks a day.
- **Done today:** what she ticked, struck through with the time. It starts folded, with the day''s count beside it. Tapping one unticks it and takes back its xp. It shows ten at a time, with 25 or 50 and the next page under it, so a long day never makes a long page. A pillar''s done tasks and a coach''s view of her day page the same way. **See all done tasks** sits under it.

On Friday Riya taps **See all done tasks**. It opens **Done tasks**, every task she ever ticked.

1. She picks **Week**. The top card shows how many she ticked, how many the week before, and the pillar she ticked most for.
2. **How it went** shows the xp they paid, how many she ticked by the due day, her P0 and P1 tasks and her habit ticks. Bars show them by pillar and by area of life.
3. **Look back** counts the tasks she marked For review. While Reviews is on, **Write your weekly review** opens Reviews on the same week.
4. Under **Tasks you ticked** she picks **By project** and the Financial area, and sees what her money work came to. A tap on a task''s tag filters by it, as on Daily.

The period can be a day, a week, a month, a quarter, a half year, a year or **All time**. A pillar''s page has the same link under its done tasks, and opens on that pillar over all time. Only today''s ticks can be undone on Done tasks.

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
6. **Where her old ticks are:** if a member asks where last week''s ticked tasks went, point her to **See all done tasks** under Done today. Done tasks only unticks today''s, while a pillar''s page still unticks any. A ticked Brain dump task is not there: it stays in the Brain dump''s **Done** fold for 90 days after the tick, then it is deleted. **Bring back** keeps one.
7. **Her focus sets the order:** By context and Plan my week bring her focus pillars forward, but never ahead of a higher priority. Her focus changes only on her own focus card, in the strategy session or the monthly check. If a member asks why a task moved up, that may be why.

## The bottom line

Daily is three kinds of boxes and one list of tasks. A do date says when, a due date says by when, and the plan says the rest. As an admin, you keep its rules fair and leave the tasks to their owner.', 3, 1);
UPDATE learning_items SET sequence = 4 WHERE id = 'prog-admin-guide-l24' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 5 WHERE id = 'prog-admin-guide-l04' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 6 WHERE id = 'prog-admin-guide-l05' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 7 WHERE id = 'prog-admin-guide-l06' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 8 WHERE id = 'prog-admin-guide-l07' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 9 WHERE id = 'prog-admin-guide-l25' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 10 WHERE id = 'prog-admin-guide-l08' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 11 WHERE id = 'prog-admin-guide-l09' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 12 WHERE id = 'prog-admin-guide-l10' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Companion, Coaching and Emerging', body = 'Some days Riya wants to talk a day through. Some months she wants a real person to keep her on track. And sometimes she wants to know what her own logs are telling her. Three parts of the app cover this: the Companion, Coaching and Emerging.

In this lesson you''ll learn:

- How Riya chats with the Companion, and when it uses credits.
- How she finds a life coach and picks what the coach sees.
- How Emerging shows her patterns, including good and bad habits.
- What an admin does for each.

## The Companion

The Companion is a chat that knows how her day is going. It is not a therapist, and not for emergencies. It starts hidden, so Riya unhides it under **Apps**, in the **Reflection** group.

1. Riya opens **Companion**. The hero shows her check-in streak.
2. With no lines yet, she can tap a starter, such as "I feel tired today" or "I am stressed about work".
3. Or she types in **Say what is on your mind** and sends it.
4. While it answers, she can tap the stop square.
5. To clear the chat, she taps the trash button. A sheet asks "Clear this conversation?" and says it cannot be undone.

Each reply says who answered. With a plan, credits and room in the day''s cap, a model answers and she can pick it. Without a plan, or when credits or the day''s cap run out, the built-in companion answers for free. It never shows a paywall.

If her words show she may be in danger, it tells her to call the local emergency number, go to the nearest hospital, or call Tele-MANAS on 14416 in India.

## Coaching: finding a life coach

Coaching starts hidden too. Riya unhides it in the **Reflection** group.

1. Riya opens **Coaching** and scrolls to **Find a life coach**. It lists coaches the team chose who are taking new students.
2. She taps **Ask to be coached** on one. The coach says yes or no.
3. Once the coach says yes, her coach shows under **Your life coach**, here and on her **Profile** tab.
4. Under **What they see**, she picks from six switches: Daily and streaks, Pillars and pyramids, Routine and contract, Life map answers, Reflection and Patterns. Patterns is on for a link she says yes to, and off on older links. Life map answers also shares her life plan: where she is now, her five areas ranked from what she said and placed, and how she moved between checks. Never her map walk, her examples or her ideal day.
5. She can tap **End coaching** at any time. A sheet asks first.

A coach can also ask her, by email, @username or friend code. She then taps **Say yes** or **Say no**. She can have up to three coaches. After a no, the same coach can ask again in thirty days.

The six switches never show her journal, gratitude, a tracker''s note, her money, water, supplements, the Companion or a review''s snapshot. She can also switch on whole tables for one coach under **Tables your coach can see**, or with **Show to my coach** at the top of a table, each off until she turns it on. The coach reads them from a **Tables** link on her page and can never change them. A table that holds other people''s details, such as her buyers, guests, clients or chats, is never offered to a coach, and neither are her Discover and Companion tables. A review''s snapshot is never a table. With Pillars and pyramids on, a coach can add and edit tasks under her projects. Those tasks wear the tag From your coach. A coach never ticks or removes them.

**Notes from your coach** lists every note, and each one lands in her inbox. The **Change log** shows every ask, yes, note and task change, with the time.

## Becoming a coach

If Riya coaches other editors, she can ask under **Are you a life coach?** She writes who she coaches and taps **Ask the team**. She can also say "I''m a life coach" in the setup chat.

Once she is one, she adds a student by @username, friend code or email, or shares her invite link, and each one must say yes. Each student has a report by day, week, month or quarter. **Show on this page** folds away what she does not need. Suggestions fill a note or a task, and nothing goes until she sends it.

## Emerging: patterns in her own logs

Emerging reads across the apps Riya uses and finds things that happen together. It never says one thing causes another. There is nothing to switch on.

1. On Home, under **Emerging**, Riya sees her top patterns, or one quiet line while nothing is ready. She taps **See all**.
2. At the top of the **Emerging** page she can pick a day, a week, a month, a quarter, a half year or a year. With none picked, it stays on the last 8 weeks.
3. **Your life** shows that period: the five areas of life, then the seven pillars, each next to the period before.
4. Two counts follow, Patterns found and Still watching.
5. **What stands out** lists patterns by area of life, strongest first.
6. **Good and bad habits** compares the days she ticked a task with the days she did not, using mood, sleep, stress, tasks and focus.
7. **Still watching** says what each pattern still needs.

Each card has a number, a tag, one sentence, a small chart and one action:

- **Good habit:** her "Evening walk" goes with better mood. She taps **Make it a habit**, checks the repeat, the first day and the time, then taps **Keep**.
- **Bad habit:** a habit that goes with worse days. She taps **Add to not to do** to put it on her not to do list.
- **More:** **Not now** hides a card on this device. **Show again** brings it back.

On Daily, a **Habits** section sits under Not to do with her good and bad habits.

> **Pro tip:** a habit needs a task ticked on at least three days in eight weeks, and at least five days with it and seven without, before it can be called good or bad. Tell people to keep logging mood and sleep. Emerging can only compare what they log.

> **Result:** Riya talks her day through, has a coach who sees only what she allows, and knows which habits lift her days.

## What the admin checks

- **Companion plans:** in Admin, **People**, the Plan column starts or ends a plan, and the Credits column shows what is left. Plans are only started by an admin until payments go live.
- **Life coaches:** in Admin, **Life coaches**, the table **Asked to be a life coach** lists asks. Tick rows and tap **Make life coach**, or **Say no**. The person is told.
- **A coach''s ranks differ from hers:** a coach sees her areas ranked only from what she said and placed. Her own life map also counts what she logged, so the two orders can differ. That is on purpose, and nothing needs fixing.
- **Taking the badge:** in the **Life coaches** table, **Take the badge** ends every link that coach has, and their students are told. It asks first.
- **Linking:** open **Connect people** in Admin, pick **Life coach and student**, enter both and choose **Ask them** or **Link now**. Use Link now only if the student already agreed.
- **Emerging:** it is computed when read and stored nowhere. No staff screen shows it. It reaches a coach only through the student''s own Patterns switch, and never the assistant or the leaderboard.
- **Switches:** in Admin, **Flags**, the Companion and Coaching rows set On, Minimum role, Rollout % and Overrides.

## The bottom line

The Companion listens, a coach guides, and Emerging shows what Riya''s days already say. As an admin, choose coaches with care, keep plans and credits honest, and leave the patterns to the person they belong to.', sequence = 13 WHERE id = 'prog-admin-guide-l11' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l11', 'prog-admin-guide', 'Companion, Coaching and Emerging', 'lesson', NULL, 'Some days Riya wants to talk a day through. Some months she wants a real person to keep her on track. And sometimes she wants to know what her own logs are telling her. Three parts of the app cover this: the Companion, Coaching and Emerging.

In this lesson you''ll learn:

- How Riya chats with the Companion, and when it uses credits.
- How she finds a life coach and picks what the coach sees.
- How Emerging shows her patterns, including good and bad habits.
- What an admin does for each.

## The Companion

The Companion is a chat that knows how her day is going. It is not a therapist, and not for emergencies. It starts hidden, so Riya unhides it under **Apps**, in the **Reflection** group.

1. Riya opens **Companion**. The hero shows her check-in streak.
2. With no lines yet, she can tap a starter, such as "I feel tired today" or "I am stressed about work".
3. Or she types in **Say what is on your mind** and sends it.
4. While it answers, she can tap the stop square.
5. To clear the chat, she taps the trash button. A sheet asks "Clear this conversation?" and says it cannot be undone.

Each reply says who answered. With a plan, credits and room in the day''s cap, a model answers and she can pick it. Without a plan, or when credits or the day''s cap run out, the built-in companion answers for free. It never shows a paywall.

If her words show she may be in danger, it tells her to call the local emergency number, go to the nearest hospital, or call Tele-MANAS on 14416 in India.

## Coaching: finding a life coach

Coaching starts hidden too. Riya unhides it in the **Reflection** group.

1. Riya opens **Coaching** and scrolls to **Find a life coach**. It lists coaches the team chose who are taking new students.
2. She taps **Ask to be coached** on one. The coach says yes or no.
3. Once the coach says yes, her coach shows under **Your life coach**, here and on her **Profile** tab.
4. Under **What they see**, she picks from six switches: Daily and streaks, Pillars and pyramids, Routine and contract, Life map answers, Reflection and Patterns. Patterns is on for a link she says yes to, and off on older links. Life map answers also shares her life plan: where she is now, her five areas ranked from what she said and placed, and how she moved between checks. Never her map walk, her examples or her ideal day.
5. She can tap **End coaching** at any time. A sheet asks first.

A coach can also ask her, by email, @username or friend code. She then taps **Say yes** or **Say no**. She can have up to three coaches. After a no, the same coach can ask again in thirty days.

The six switches never show her journal, gratitude, a tracker''s note, her money, water, supplements, the Companion or a review''s snapshot. She can also switch on whole tables for one coach under **Tables your coach can see**, or with **Show to my coach** at the top of a table, each off until she turns it on. The coach reads them from a **Tables** link on her page and can never change them. A table that holds other people''s details, such as her buyers, guests, clients or chats, is never offered to a coach, and neither are her Discover and Companion tables. A review''s snapshot is never a table. With Pillars and pyramids on, a coach can add and edit tasks under her projects. Those tasks wear the tag From your coach. A coach never ticks or removes them.

**Notes from your coach** lists every note, and each one lands in her inbox. The **Change log** shows every ask, yes, note and task change, with the time.

## Becoming a coach

If Riya coaches other editors, she can ask under **Are you a life coach?** She writes who she coaches and taps **Ask the team**. She can also say "I''m a life coach" in the setup chat.

Once she is one, she adds a student by @username, friend code or email, or shares her invite link, and each one must say yes. Each student has a report by day, week, month or quarter. **Show on this page** folds away what she does not need. Suggestions fill a note or a task, and nothing goes until she sends it.

## Emerging: patterns in her own logs

Emerging reads across the apps Riya uses and finds things that happen together. It never says one thing causes another. There is nothing to switch on.

1. On Home, under **Emerging**, Riya sees her top patterns, or one quiet line while nothing is ready. She taps **See all**.
2. At the top of the **Emerging** page she can pick a day, a week, a month, a quarter, a half year or a year. With none picked, it stays on the last 8 weeks.
3. **Your life** shows that period: the five areas of life, then the seven pillars, each next to the period before.
4. Two counts follow, Patterns found and Still watching.
5. **What stands out** lists patterns by area of life, strongest first.
6. **Good and bad habits** compares the days she ticked a task with the days she did not, using mood, sleep, stress, tasks and focus.
7. **Still watching** says what each pattern still needs.

Each card has a number, a tag, one sentence, a small chart and one action:

- **Good habit:** her "Evening walk" goes with better mood. She taps **Make it a habit**, checks the repeat, the first day and the time, then taps **Keep**.
- **Bad habit:** a habit that goes with worse days. She taps **Add to not to do** to put it on her not to do list.
- **More:** **Not now** hides a card on this device. **Show again** brings it back.

On Daily, a **Habits** section sits under Not to do with her good and bad habits.

> **Pro tip:** a habit needs a task ticked on at least three days in eight weeks, and at least five days with it and seven without, before it can be called good or bad. Tell people to keep logging mood and sleep. Emerging can only compare what they log.

> **Result:** Riya talks her day through, has a coach who sees only what she allows, and knows which habits lift her days.

## What the admin checks

- **Companion plans:** in Admin, **People**, the Plan column starts or ends a plan, and the Credits column shows what is left. Plans are only started by an admin until payments go live.
- **Life coaches:** in Admin, **Life coaches**, the table **Asked to be a life coach** lists asks. Tick rows and tap **Make life coach**, or **Say no**. The person is told.
- **A coach''s ranks differ from hers:** a coach sees her areas ranked only from what she said and placed. Her own life map also counts what she logged, so the two orders can differ. That is on purpose, and nothing needs fixing.
- **Taking the badge:** in the **Life coaches** table, **Take the badge** ends every link that coach has, and their students are told. It asks first.
- **Linking:** open **Connect people** in Admin, pick **Life coach and student**, enter both and choose **Ask them** or **Link now**. Use Link now only if the student already agreed.
- **Emerging:** it is computed when read and stored nowhere. No staff screen shows it. It reaches a coach only through the student''s own Patterns switch, and never the assistant or the leaderboard.
- **Switches:** in Admin, **Flags**, the Companion and Coaching rows set On, Minimum role, Rollout % and Overrides.

## The bottom line

The Companion listens, a coach guides, and Emerging shows what Riya''s days already say. As an admin, choose coaches with care, keep plans and credits honest, and leave the patterns to the person they belong to.', 13, 1);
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
