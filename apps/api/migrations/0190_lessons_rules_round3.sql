-- 0190: the lessons that name what round 3's rules changed (2026-11-29), from their files by build.mjs --sync, --only those lessons.
-- Onboarding 03 (the strategy session): every short week leaves the times, the three choices by their new names, and the weekly check that
-- moves wake-up and lights-out. Admin guide 02 (pillars and the session): the same for an admin; 12 (Community): the From window on Popular
-- and Most replies; 18 (Agency): whole rupees on a rupee invoice. The Admin guide's sync also writes each lesson's place in its reading
-- order, as its build always does.
-- Made again the same day by the lessons agent, so Admin guide 02 also names 7RP, the 7 Relationships Pyramid; the other three lessons
-- read as the rules agent left them.

UPDATE learning_items SET module_title = 'The strategy session and your life map', body = 'Some days you want the whole picture: where each relationship stands, what drags you down, and what to work on first. That is what the strategy session is for. It takes a few minutes, and you leave with a map, a routine and a plan.

In this lesson you''ll learn:

- How the session places all seven relationships on a map.
- What your core, your floor and the Courage line mean.
- How your focus, routine and contract are built.
- Where your life map lives, and how to run it again.

## Starting the session

On the **Pillars** tab, tap the dark card **Set up your pillars: the strategy session**. It opens as a chat, like the setup chat. Bumling hosts most of it. Lumen, guide to faith, hosts the part about practices. Each pillar''s own guide asks that pillar''s questions.

The header has **Start over** and **Close**. What you finish stays saved, so you can come back later.

## Part one: your map

For each relationship, you see a list of feelings, from Shame and Fear up through Courage to Oneness. Each one comes with how it sounds in your head, like "I''m scared and I''m doing it anyway" for Courage.

1. Tick every feeling you have in that relationship, on good days and on bad ones. Each feeling carries two tags: its number on the scale and its dimension. You still pick by the words.
2. If words come easier than lists, open **Say it in your own words**. Type how it feels, then tap **Read my words**. It suggests feelings, and you choose which to tick. With a plan, **Read with AI** does the same with a model.
3. Love, Teachers and Faith have a switch, **Not part of my life right now**. Set one aside and it stays out of your focus and gets no pyramid.

When all seven are done, tap **That is my map**.

## Core, floor and Courage

From your ticks, the app finds two points for each relationship.

- **Your core:** where you usually live. It is where most of your ticks sit.
- **Your floor:** where you drop under stress. It is the lowest feeling you ticked.

Courage is the line that matters most. Below it, fear, blame or shame run the show. At Courage and above, you show up even when it is hard.

- **A floor under Courage** marks that relationship as a good place to start.
- **A big drop**, more than 150 between floor and core, gets a note to check it weekly.
- **A core at Inner light or higher** asks for proof: one thing you did last week that shows it. Without it, the core is placed at Acceptance.

> **Pro tip:** tick the hard feelings too. A map that only shows good days cannot help you on bad ones.

## Part two: what gets in the way, and your scores

Next, you name your fears and insecurities, each tied to a pillar, and pick how heavy each feels. Naming them early lets the plan answer them.

Then comes a scorecard with stars, from Very poor to Great, for your health, your wealth and the seven relationships.

## Part three: your real day

You say when you wake up, when the lights go out, and your work hours. The routine is built from this real day, not a perfect one.

## Part four: your focus

Bumling shows your map and suggests up to two relationships to work on first. Floors under Courage come first. You can keep the picks or choose your own, then tap **Work on these**. Two at a time works better than seven at once.

## Part five: routine, practices and the contract

- **Your routine:** six blocks for the day. They are the morning routine, food and water, work, people, learning and reflection, and lights out. You tick each block on Daily as you do it, and the morning has its own short steps too. Each block fits your real day: if work runs late, people and learning move to the time that is left, and nothing runs past lights out. Each week you keep your deal, wake-up and lights-out move thirty minutes earlier, toward 6:30 and 11:30 at night.
- **Practices:** Lumen offers a mantra, a breathing exercise, a line to say and something to read. You can use your own words, or none for now.
- **The contract:** how many days a week you will keep the routine (five to start), a check-in time, and what a short week costs. A short week never moves your times. On top of that, you pick from three: the streak breaks, only the times wait, or the coach sees it. You sign by typing your name, then tap **Sign it**.
- **The live call:** a switch on the same card, **I would like a live call with a coach**. A person goes through your answers with you, for ₹10,000. Say yes and your ask goes to the team, who write to you to set a time. Nothing is charged yet, and saying no changes nothing. You can also ask later from the contract on your life map.

On your check-in time, a reminder lands in your inbox on any day you have not checked in.

Each week runs Monday to Sunday. Once your Sunday is over, the app checks it and tells you in your inbox. A kept week moves your times and adds a week to your routine streak. A short week moves nothing and costs what you picked. Your routine card on Daily shows this week''s times and what happened.

## Part six: your pillars

Now each focus pillar''s guide asks its short questions. A question with choices also has **Write my own**. Then one card lets you pick the value goal and project for each pillar, from six of each, each with a plain why. Tap **Build my pillars**, and the pyramids are made. The chat ends with **Open my pillars**, or **Add my interests** first.

## Your life map

Everything the session found is kept on the Pillars tab, under the pillar list, as **Your life map**.

- **Month one:** your focus pillars.
- **Where each one sits:** a bar from floor to core for each relationship, with a thin line for Courage.
- **Day zero scores**, **What gets in the way**, **Your routine** and **The contract**.

You can change the routine right there. A block that would end before it starts, or start while you are asleep, is not saved, and the field says why. Each pillar card above it also shows its line from floor to core.

## What emerges and what develops

The first map is a starting point, not a grade. Over weeks, your routine streak grows, wake-up moves earlier, and your focus pillars fill with xp. When you are ready, tap **Run the session again** and place yourself afresh. The real growth is a floor that rises: dropping less far on hard days.

> **Result:** you have a map of all seven relationships, a focus of one or two, a routine from your real day, and a signed plan.

## The bottom line

The strategy session shows where you usually live and where you drop. It points you to start where the floor is lowest, and builds a routine and a contract around your real day. Run it again whenever you want to see how far you have come.' WHERE id = 'prog-onboarding-l03' AND program_id = 'prog-onboarding';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-onboarding-l03', 'prog-onboarding', 'The strategy session and your life map', 'lesson', NULL, 'Some days you want the whole picture: where each relationship stands, what drags you down, and what to work on first. That is what the strategy session is for. It takes a few minutes, and you leave with a map, a routine and a plan.

In this lesson you''ll learn:

- How the session places all seven relationships on a map.
- What your core, your floor and the Courage line mean.
- How your focus, routine and contract are built.
- Where your life map lives, and how to run it again.

## Starting the session

On the **Pillars** tab, tap the dark card **Set up your pillars: the strategy session**. It opens as a chat, like the setup chat. Bumling hosts most of it. Lumen, guide to faith, hosts the part about practices. Each pillar''s own guide asks that pillar''s questions.

The header has **Start over** and **Close**. What you finish stays saved, so you can come back later.

## Part one: your map

For each relationship, you see a list of feelings, from Shame and Fear up through Courage to Oneness. Each one comes with how it sounds in your head, like "I''m scared and I''m doing it anyway" for Courage.

1. Tick every feeling you have in that relationship, on good days and on bad ones. Each feeling carries two tags: its number on the scale and its dimension. You still pick by the words.
2. If words come easier than lists, open **Say it in your own words**. Type how it feels, then tap **Read my words**. It suggests feelings, and you choose which to tick. With a plan, **Read with AI** does the same with a model.
3. Love, Teachers and Faith have a switch, **Not part of my life right now**. Set one aside and it stays out of your focus and gets no pyramid.

When all seven are done, tap **That is my map**.

## Core, floor and Courage

From your ticks, the app finds two points for each relationship.

- **Your core:** where you usually live. It is where most of your ticks sit.
- **Your floor:** where you drop under stress. It is the lowest feeling you ticked.

Courage is the line that matters most. Below it, fear, blame or shame run the show. At Courage and above, you show up even when it is hard.

- **A floor under Courage** marks that relationship as a good place to start.
- **A big drop**, more than 150 between floor and core, gets a note to check it weekly.
- **A core at Inner light or higher** asks for proof: one thing you did last week that shows it. Without it, the core is placed at Acceptance.

> **Pro tip:** tick the hard feelings too. A map that only shows good days cannot help you on bad ones.

## Part two: what gets in the way, and your scores

Next, you name your fears and insecurities, each tied to a pillar, and pick how heavy each feels. Naming them early lets the plan answer them.

Then comes a scorecard with stars, from Very poor to Great, for your health, your wealth and the seven relationships.

## Part three: your real day

You say when you wake up, when the lights go out, and your work hours. The routine is built from this real day, not a perfect one.

## Part four: your focus

Bumling shows your map and suggests up to two relationships to work on first. Floors under Courage come first. You can keep the picks or choose your own, then tap **Work on these**. Two at a time works better than seven at once.

## Part five: routine, practices and the contract

- **Your routine:** six blocks for the day. They are the morning routine, food and water, work, people, learning and reflection, and lights out. You tick each block on Daily as you do it, and the morning has its own short steps too. Each block fits your real day: if work runs late, people and learning move to the time that is left, and nothing runs past lights out. Each week you keep your deal, wake-up and lights-out move thirty minutes earlier, toward 6:30 and 11:30 at night.
- **Practices:** Lumen offers a mantra, a breathing exercise, a line to say and something to read. You can use your own words, or none for now.
- **The contract:** how many days a week you will keep the routine (five to start), a check-in time, and what a short week costs. A short week never moves your times. On top of that, you pick from three: the streak breaks, only the times wait, or the coach sees it. You sign by typing your name, then tap **Sign it**.
- **The live call:** a switch on the same card, **I would like a live call with a coach**. A person goes through your answers with you, for ₹10,000. Say yes and your ask goes to the team, who write to you to set a time. Nothing is charged yet, and saying no changes nothing. You can also ask later from the contract on your life map.

On your check-in time, a reminder lands in your inbox on any day you have not checked in.

Each week runs Monday to Sunday. Once your Sunday is over, the app checks it and tells you in your inbox. A kept week moves your times and adds a week to your routine streak. A short week moves nothing and costs what you picked. Your routine card on Daily shows this week''s times and what happened.

## Part six: your pillars

Now each focus pillar''s guide asks its short questions. A question with choices also has **Write my own**. Then one card lets you pick the value goal and project for each pillar, from six of each, each with a plain why. Tap **Build my pillars**, and the pyramids are made. The chat ends with **Open my pillars**, or **Add my interests** first.

## Your life map

Everything the session found is kept on the Pillars tab, under the pillar list, as **Your life map**.

- **Month one:** your focus pillars.
- **Where each one sits:** a bar from floor to core for each relationship, with a thin line for Courage.
- **Day zero scores**, **What gets in the way**, **Your routine** and **The contract**.

You can change the routine right there. A block that would end before it starts, or start while you are asleep, is not saved, and the field says why. Each pillar card above it also shows its line from floor to core.

## What emerges and what develops

The first map is a starting point, not a grade. Over weeks, your routine streak grows, wake-up moves earlier, and your focus pillars fill with xp. When you are ready, tap **Run the session again** and place yourself afresh. The real growth is a floor that rises: dropping less far on hard days.

> **Result:** you have a map of all seven relationships, a focus of one or two, a routine from your real day, and a signed plan.

## The bottom line

The strategy session shows where you usually live and where you drop. It points you to start where the floor is lowest, and builds a routine and a contract around your real day. Run it again whenever you want to see how far you have come.', 3, 1);

UPDATE learning_items SET sequence = 1 WHERE id = 'prog-admin-guide-l01' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Pillars and the strategy session', body = 'Riya has her apps. But apps alone do not tell her where her life needs work. The Pillars tab does. It holds the seven relationships of her life, and the strategy session sets them up in one sitting.

In this lesson you''ll learn:

- How Riya runs the strategy session, part by part.
- What the pyramid is, and its six layers.
- Where the life map, the routine and the contract live after.
- What an admin can and cannot see.

## The seven pillars

Riya opens the **Pillars** tab. It reads "Your seven pillars". Each pillar is one relationship: Servitude, Friends, Family, Love, Yourself, Teachers and Faith. Each has its own guide, like Ember for Servitude and Dew for Yourself. Together, the seven pillars and their pyramids are called **7RP**, the 7 Relationships Pyramid. The site''s 7RP page and the 7RP Challenge game use the name, so members may ask what it means.

Before the session, a dark card sits near the top: **Set up your pillars: the strategy session**. She taps it.

## Step one: the map

The session is one chat, hosted by Bumling. First comes the map.

1. A row of seven faces sits at the top, one per relationship.
2. For each one, Riya ticks every feeling she knows from it, on good days and bad ones. Each feeling carries two tags, its number on the scale and its dimension, and she still picks by the words.
3. The feelings come in three groups: **Stuck**, **Owning it** and **At ease**.
4. Love, Teachers or Faith can be set aside with **Not part of my life right now**.
5. If ticking is hard, **Say it in your own words** opens a box. **Read my words** suggests feelings for free. **Read with AI** shows only with a plan.
6. She taps **That is my map**.

From her ticks, the app works out where she usually is and where she drops under stress. The key line is **Courage**. A relationship that drops below it is a good place to start. If she places one at Inner light or higher, she is asked for one thing she did last week that shows it.

## Step two: what gets in the way

Next she names fears and insecurities. A fear shows up when she is about to act. An insecurity is what she worries others notice. She picks the relationship each one touches, then taps **That is what gets in the way**. Sending it empty is fine.

## Step three: the scorecard and her real day

1. She rates her health, her wealth and each relationship from one to five stars, then taps **Those are my stars**.
2. If a high score does not match her map, one quick question asks how many days last week she acted with courage there.
3. She fills in a normal day as it is now: **Wake up**, **Lights out**, **Work starts**, **Work ends** and a few more. Then **That is my day**.

## Step four: focus, routine and practices

1. Bumling shows her map and suggests where to start. Riya keeps the picks or chooses her own, up to two, and taps **Work on these**.
2. Her routine appears. It has six blocks, built from her real day. She ticks each block on Daily as she does it, and the morning has its own short steps too. She taps **Looks right**.
3. Lumen, guide to faith, asks for her morning practices: a mantra, a breathing exercise, a line to say and something to read. **Those are my practices**.

For every week she keeps the routine on five days, her wake-up and lights-out each move thirty minutes earlier, until half past six and half past eleven. Once her Sunday is over, the app checks the week, changes her routine and tells her in her inbox. Her routine card on Daily shows this week''s times and what happened.

## Step five: the contract

The contract turns the plan into a promise.

- **Days a week, at least:** five to start with.
- **Daily check-in time:** a reminder lands in her inbox at that time on any day she has not checked in.
- **When a week falls short:** her times never move. On top of that she picks The streak breaks, Only the times wait, or The coach sees it. The streak breaks puts her routine streak back to zero. The coach sees it marks the week below the plan on a life coach''s list, if one sees her routine.
- **Type your name to sign:** she types "Riya" and taps **Sign it**.

A switch offers a live call with a coach, for ₹10,000. Saying yes asks the team and charges nothing while payments are off. Saying no changes nothing.

## Step six: the pyramids

Each focus pillar gets a pyramid. A pyramid has six layers, from the top down:

1. **Foundation:** one thing she will not let break, ever.
2. **Guiding principle:** a line she lives by, so the foundation holds.
3. **Value goal:** how she wants to feel more often.
4. **Goal outcome:** what she would see when the value goal is real.
5. **Project:** a bunch of tasks with a finish line.
6. **Task:** the point at the bottom, one small thing she can tick today.

Each pillar''s guide asks three quick questions. **Write my own** lets her answer in her own words. Then she picks a value goal and a project for each pillar, from six of each, each with a plain why, and taps **Build my pillars**. The chat ends with **Open my pillars** or **Add my interests**.

> **Pro tip:** a person who skips the session can still build a pillar by hand. On a pillar''s page, **Set up this pillar** offers the guide''s ready pyramid, or **Or start by hand with a foundation**.

## After the session

- **Pillar cards:** each card on Pillars now shows where that relationship sits on the map.
- **A pillar''s page:** **Tasks to do** with **Add a task**, then **The pyramid**, where each layer opens to change it or add to it.
- **The life map:** at the bottom of Pillars, under "Your life map". It holds Month one, Where each one sits, Part of your life?, The whole map, Day zero scores, What gets in the way, Your routine and The contract.
- **Your routine:** she can change any block''s times, add or remove morning steps and set their minutes. A block that would end before it starts, or start while she is asleep, is not saved, and the field says why.
- **Again later:** **Run the session again** and **Build the pillars for your focus** sit at the top of the life map.

> **Result:** Riya has a map, one or two focus pillars, a routine, a signed contract and her first pyramids. Her first tasks will show on Daily.

## What an admin checks

The strategy session and Pillars are core. You cannot switch them off for anyone, and they are always open.

1. **Privacy:** her map, scores, fears and contract are hers. The one door is **Tables** in **People**: a super admin can read them there, never change them, and each table you open goes in the audit log. Open one only to answer her question.
2. **Coaches:** a life coach sees only what Riya shares on that link. There are six switches: Daily and streaks, Pillars and pyramids, Routine and contract, Life map answers, Reflection and Patterns. She can turn any off. She can also switch on whole tables for them, one by one, read only.
3. **Making a coach:** use the **Life coaches** tab in Admin to answer people who asked to coach.
4. **The live call:** a person asks from the contract or the life map, every admin hears once in the inbox, and the team writes to set a time. Once payments are live it is paid first, and only the signed webhook marks it paid.
5. **An older routine:** each block now fits the real day, so when work runs late, people and learning move to the time that is left. A routine saved before 14 November 2026 with a block that ran backwards, or an empty one, is put right the next time it is opened. If a member asks why an evening block moved, that is why.

## The bottom line

Pillars is the heart of the app. One session gives Riya her map, her routine, her contract and her pyramids. As an admin, you keep it open, make coaches carefully, and never look inside.', sequence = 2 WHERE id = 'prog-admin-guide-l02' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l02', 'prog-admin-guide', 'Pillars and the strategy session', 'lesson', NULL, 'Riya has her apps. But apps alone do not tell her where her life needs work. The Pillars tab does. It holds the seven relationships of her life, and the strategy session sets them up in one sitting.

In this lesson you''ll learn:

- How Riya runs the strategy session, part by part.
- What the pyramid is, and its six layers.
- Where the life map, the routine and the contract live after.
- What an admin can and cannot see.

## The seven pillars

Riya opens the **Pillars** tab. It reads "Your seven pillars". Each pillar is one relationship: Servitude, Friends, Family, Love, Yourself, Teachers and Faith. Each has its own guide, like Ember for Servitude and Dew for Yourself. Together, the seven pillars and their pyramids are called **7RP**, the 7 Relationships Pyramid. The site''s 7RP page and the 7RP Challenge game use the name, so members may ask what it means.

Before the session, a dark card sits near the top: **Set up your pillars: the strategy session**. She taps it.

## Step one: the map

The session is one chat, hosted by Bumling. First comes the map.

1. A row of seven faces sits at the top, one per relationship.
2. For each one, Riya ticks every feeling she knows from it, on good days and bad ones. Each feeling carries two tags, its number on the scale and its dimension, and she still picks by the words.
3. The feelings come in three groups: **Stuck**, **Owning it** and **At ease**.
4. Love, Teachers or Faith can be set aside with **Not part of my life right now**.
5. If ticking is hard, **Say it in your own words** opens a box. **Read my words** suggests feelings for free. **Read with AI** shows only with a plan.
6. She taps **That is my map**.

From her ticks, the app works out where she usually is and where she drops under stress. The key line is **Courage**. A relationship that drops below it is a good place to start. If she places one at Inner light or higher, she is asked for one thing she did last week that shows it.

## Step two: what gets in the way

Next she names fears and insecurities. A fear shows up when she is about to act. An insecurity is what she worries others notice. She picks the relationship each one touches, then taps **That is what gets in the way**. Sending it empty is fine.

## Step three: the scorecard and her real day

1. She rates her health, her wealth and each relationship from one to five stars, then taps **Those are my stars**.
2. If a high score does not match her map, one quick question asks how many days last week she acted with courage there.
3. She fills in a normal day as it is now: **Wake up**, **Lights out**, **Work starts**, **Work ends** and a few more. Then **That is my day**.

## Step four: focus, routine and practices

1. Bumling shows her map and suggests where to start. Riya keeps the picks or chooses her own, up to two, and taps **Work on these**.
2. Her routine appears. It has six blocks, built from her real day. She ticks each block on Daily as she does it, and the morning has its own short steps too. She taps **Looks right**.
3. Lumen, guide to faith, asks for her morning practices: a mantra, a breathing exercise, a line to say and something to read. **Those are my practices**.

For every week she keeps the routine on five days, her wake-up and lights-out each move thirty minutes earlier, until half past six and half past eleven. Once her Sunday is over, the app checks the week, changes her routine and tells her in her inbox. Her routine card on Daily shows this week''s times and what happened.

## Step five: the contract

The contract turns the plan into a promise.

- **Days a week, at least:** five to start with.
- **Daily check-in time:** a reminder lands in her inbox at that time on any day she has not checked in.
- **When a week falls short:** her times never move. On top of that she picks The streak breaks, Only the times wait, or The coach sees it. The streak breaks puts her routine streak back to zero. The coach sees it marks the week below the plan on a life coach''s list, if one sees her routine.
- **Type your name to sign:** she types "Riya" and taps **Sign it**.

A switch offers a live call with a coach, for ₹10,000. Saying yes asks the team and charges nothing while payments are off. Saying no changes nothing.

## Step six: the pyramids

Each focus pillar gets a pyramid. A pyramid has six layers, from the top down:

1. **Foundation:** one thing she will not let break, ever.
2. **Guiding principle:** a line she lives by, so the foundation holds.
3. **Value goal:** how she wants to feel more often.
4. **Goal outcome:** what she would see when the value goal is real.
5. **Project:** a bunch of tasks with a finish line.
6. **Task:** the point at the bottom, one small thing she can tick today.

Each pillar''s guide asks three quick questions. **Write my own** lets her answer in her own words. Then she picks a value goal and a project for each pillar, from six of each, each with a plain why, and taps **Build my pillars**. The chat ends with **Open my pillars** or **Add my interests**.

> **Pro tip:** a person who skips the session can still build a pillar by hand. On a pillar''s page, **Set up this pillar** offers the guide''s ready pyramid, or **Or start by hand with a foundation**.

## After the session

- **Pillar cards:** each card on Pillars now shows where that relationship sits on the map.
- **A pillar''s page:** **Tasks to do** with **Add a task**, then **The pyramid**, where each layer opens to change it or add to it.
- **The life map:** at the bottom of Pillars, under "Your life map". It holds Month one, Where each one sits, Part of your life?, The whole map, Day zero scores, What gets in the way, Your routine and The contract.
- **Your routine:** she can change any block''s times, add or remove morning steps and set their minutes. A block that would end before it starts, or start while she is asleep, is not saved, and the field says why.
- **Again later:** **Run the session again** and **Build the pillars for your focus** sit at the top of the life map.

> **Result:** Riya has a map, one or two focus pillars, a routine, a signed contract and her first pyramids. Her first tasks will show on Daily.

## What an admin checks

The strategy session and Pillars are core. You cannot switch them off for anyone, and they are always open.

1. **Privacy:** her map, scores, fears and contract are hers. The one door is **Tables** in **People**: a super admin can read them there, never change them, and each table you open goes in the audit log. Open one only to answer her question.
2. **Coaches:** a life coach sees only what Riya shares on that link. There are six switches: Daily and streaks, Pillars and pyramids, Routine and contract, Life map answers, Reflection and Patterns. She can turn any off. She can also switch on whole tables for them, one by one, read only.
3. **Making a coach:** use the **Life coaches** tab in Admin to answer people who asked to coach.
4. **The live call:** a person asks from the contract or the life map, every admin hears once in the inbox, and the team writes to set a time. Once payments are live it is paid first, and only the signed webhook marks it paid.
5. **An older routine:** each block now fits the real day, so when work runs late, people and learning move to the time that is left. A routine saved before 14 November 2026 with a block that ran backwards, or an empty one, is put right the next time it is opened. If a member asks why an evening block moved, that is why.

## The bottom line

Pillars is the heart of the app. One session gives Riya her map, her routine, her contract and her pyramids. As an admin, you keep it open, make coaches carefully, and never look inside.', 2, 1);
UPDATE learning_items SET sequence = 3 WHERE id = 'prog-admin-guide-l03' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 4 WHERE id = 'prog-admin-guide-l24' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 5 WHERE id = 'prog-admin-guide-l04' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 6 WHERE id = 'prog-admin-guide-l05' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 7 WHERE id = 'prog-admin-guide-l06' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 8 WHERE id = 'prog-admin-guide-l07' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 9 WHERE id = 'prog-admin-guide-l25' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 10 WHERE id = 'prog-admin-guide-l08' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 11 WHERE id = 'prog-admin-guide-l09' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 12 WHERE id = 'prog-admin-guide-l10' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 13 WHERE id = 'prog-admin-guide-l11' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Community and channels: posts, reactions and guides', body = 'Riya edits videos all day, mostly alone. She wants a place to ask a question, share a win and help someone newer. Community is that place, and guides keep it kind.

In this lesson you''ll learn:

- How Riya writes her first post and earns from it.
- How reactions, replies, mentions and follows work.
- How anonymous posts stay anonymous.
- How channels work beside the feed.
- How a guide holds, pins, hides and mutes, and how you make one.

## Find it

Community starts hidden on a new account, unless the setup chat showed it for her. Riya opens **Apps**, opens the **Connection** group, opens **Hidden apps** at its end and taps the eye beside **Community**.

## Step by step: Riya''s first post

1. Riya opens **Community**. It opens on **Feed**, with **Channels** beside it.
2. She taps **Write a post**.
3. Under **Pick a category** she taps **Creative**. The others are Self care, Mindfulness, Stories, Support, Learning, Stress, Affirmation and Awareness.
4. Under **Your post** she writes: "Finished my first brand edit in Pune this week. What do you charge for a reel?"
5. She leaves **Post anonymously** off, so her name shows.
6. She taps **Create post**.

## What a post pays

- **A post:** 5 xp, up to three a day.
- **A reply:** 2 xp, up to five a day.
- **A reaction you give:** 1 xp, up to ten a day.
- **A reaction on your post:** a point for you.
- **A new follower:** two points, up to twenty points a day from both.

Each thing pays once. If Riya changes her reaction, nothing more is paid. The full list is under **How posts pay** on the cover.

## Reactions, replies and mentions

- **React:** tap **Pick a reaction** under a post and choose Like, Celebrate, Support, Love, Insightful or Funny. Tapping the same one again takes it back.
- **Reply:** tap the speech bubble with the reply count. A sheet opens. Type in **Write a reply** and tap **Send**. Tap **Reply** under someone''s reply to answer them. Answers nest up to four levels deep.
- **Mention:** type @ and a page name, like @arjun_cuts. That person is told. A post can tell up to five people.
- **Follow:** open a post''s **More** menu and pick **Follow the post** to hear about new replies. The writer and everyone who replies follow it on their own.

Use **Show**, **Sort** and **Topic** above the feed to filter. Show is Everyone, Following or Mine. Sort is Recent, Popular or Most replies. With Popular or Most replies a **From** box appears: Past week, Past month, Past 3 months, Past year or All time. It starts at Past month, so old posts never sit on top for good. Pinned posts in a topic stay first.

## Anonymous posts

Riya wants advice on a client who will not pay. She does not want her name on it.

1. She taps **Write a post** and picks **Support**.
2. She ticks **Post anonymously**.
3. She taps **Create post**.

Readers see a made-up name, the same all through that one thread and different in the next. They never see her name, page, followers or rank. An anonymous post never shows under Following, on a public page, or in a search by name. Staff keep the link to her account, so a report can be acted on. She can still delete her own post, because the app knows it is hers.

## Channels

Channels are chat rooms, one topic each, beside the feed.

1. Riya taps **Channels**. A dot shows rooms with lines she has not read.
2. She opens a room and taps **Join** with the room''s name.
3. She writes in the box at the bottom. She can tick **Post anonymously** here too.
4. Under any line, **Reply** answers it. **More** gives **Report**, **Block** and, for a guide, **Mute**.

**Leave** takes her out, and she can join again later.

Only a guide opens a room. A guide taps **New channel**, fills in **Name** and **What it is for (optional)**, and taps **Make the channel**. Inside a room, a guide has **Edit** and **Close channel**. A closed room can still be read, and **Open again** brings it back. Guides can tick **Show closed channels** in the list.

## Guides and ranks

A guide is anyone who holds the **Moderation** permission. A creator can hold it, so Riya can become one.

There are four ranks: member, guide, staff and admin. A guide can mute or hide only someone of a lower rank. Undoing it needs the same rank or a higher one. So a guide acts on members, staff act on guides and members, and an admin acts on everyone except another admin.

## What a guide does

Once Riya is a guide, she sees more on the Feed.

- **For guides:** a switch, **Hold a new member''s first post until a guide says okay**. It is off by default. While it is on, a new member''s first post is seen only by them until a guide taps **Say okay**. Only then does it pay, and its mentions are told.
- **Pin:** in a post''s **More** menu. Up to three posts are pinned at the top of each category.
- **Hide:** in **More**, asked first in a sheet. The post leaves the feed for everyone, and **Unhide** brings it back.
- **Mute:** in **More**, asked first. The person can read but cannot post or reply. **Muted members** lists them, and **Lift** ends a mute.
- **Take down:** in a channel, under a line. A takedown by someone else is audited and wipes the words.

A report on a channel line becomes a help ticket with the line''s words. Every post, reply and line shows web addresses as plain text, never as links.

> **Pro tip:** before making someone a guide, read a few of their posts. A good guide is calm, replies often, and never argues in public.

> **Result:** Riya posts, reacts and earns small amounts each day, asks a hard question without her name, and, once trusted, helps keep Community kind.

## What the admin checks

1. **Make a guide:** open **Admin**, then **People**. Search for Riya and tap her row. Under **Permissions**, tap **Moderation**. Taking a permission away asks first in a sheet.
2. **The queue:** a staff member with Moderation sees a **Moderation** tile on **Manage** that opens Community. A creator guide does all of it from Community itself.
3. **Switches:** in **Admin**, **Flags**, the Community row sets **On**, **Minimum role**, **Rollout %** and **Overrides**. In **People**, **What does this person see?** sets it for one person.
4. **Audit:** every role and permission change is in **Audit**.

## The bottom line

Community works when people feel safe to speak. Teach members to post, react and reply, and to use anonymous posts for the hard things. As an admin, choose guides with care, give them Moderation, and let the rank rules keep every guide in their lane.', sequence = 14 WHERE id = 'prog-admin-guide-l12' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l12', 'prog-admin-guide', 'Community and channels: posts, reactions and guides', 'lesson', NULL, 'Riya edits videos all day, mostly alone. She wants a place to ask a question, share a win and help someone newer. Community is that place, and guides keep it kind.

In this lesson you''ll learn:

- How Riya writes her first post and earns from it.
- How reactions, replies, mentions and follows work.
- How anonymous posts stay anonymous.
- How channels work beside the feed.
- How a guide holds, pins, hides and mutes, and how you make one.

## Find it

Community starts hidden on a new account, unless the setup chat showed it for her. Riya opens **Apps**, opens the **Connection** group, opens **Hidden apps** at its end and taps the eye beside **Community**.

## Step by step: Riya''s first post

1. Riya opens **Community**. It opens on **Feed**, with **Channels** beside it.
2. She taps **Write a post**.
3. Under **Pick a category** she taps **Creative**. The others are Self care, Mindfulness, Stories, Support, Learning, Stress, Affirmation and Awareness.
4. Under **Your post** she writes: "Finished my first brand edit in Pune this week. What do you charge for a reel?"
5. She leaves **Post anonymously** off, so her name shows.
6. She taps **Create post**.

## What a post pays

- **A post:** 5 xp, up to three a day.
- **A reply:** 2 xp, up to five a day.
- **A reaction you give:** 1 xp, up to ten a day.
- **A reaction on your post:** a point for you.
- **A new follower:** two points, up to twenty points a day from both.

Each thing pays once. If Riya changes her reaction, nothing more is paid. The full list is under **How posts pay** on the cover.

## Reactions, replies and mentions

- **React:** tap **Pick a reaction** under a post and choose Like, Celebrate, Support, Love, Insightful or Funny. Tapping the same one again takes it back.
- **Reply:** tap the speech bubble with the reply count. A sheet opens. Type in **Write a reply** and tap **Send**. Tap **Reply** under someone''s reply to answer them. Answers nest up to four levels deep.
- **Mention:** type @ and a page name, like @arjun_cuts. That person is told. A post can tell up to five people.
- **Follow:** open a post''s **More** menu and pick **Follow the post** to hear about new replies. The writer and everyone who replies follow it on their own.

Use **Show**, **Sort** and **Topic** above the feed to filter. Show is Everyone, Following or Mine. Sort is Recent, Popular or Most replies. With Popular or Most replies a **From** box appears: Past week, Past month, Past 3 months, Past year or All time. It starts at Past month, so old posts never sit on top for good. Pinned posts in a topic stay first.

## Anonymous posts

Riya wants advice on a client who will not pay. She does not want her name on it.

1. She taps **Write a post** and picks **Support**.
2. She ticks **Post anonymously**.
3. She taps **Create post**.

Readers see a made-up name, the same all through that one thread and different in the next. They never see her name, page, followers or rank. An anonymous post never shows under Following, on a public page, or in a search by name. Staff keep the link to her account, so a report can be acted on. She can still delete her own post, because the app knows it is hers.

## Channels

Channels are chat rooms, one topic each, beside the feed.

1. Riya taps **Channels**. A dot shows rooms with lines she has not read.
2. She opens a room and taps **Join** with the room''s name.
3. She writes in the box at the bottom. She can tick **Post anonymously** here too.
4. Under any line, **Reply** answers it. **More** gives **Report**, **Block** and, for a guide, **Mute**.

**Leave** takes her out, and she can join again later.

Only a guide opens a room. A guide taps **New channel**, fills in **Name** and **What it is for (optional)**, and taps **Make the channel**. Inside a room, a guide has **Edit** and **Close channel**. A closed room can still be read, and **Open again** brings it back. Guides can tick **Show closed channels** in the list.

## Guides and ranks

A guide is anyone who holds the **Moderation** permission. A creator can hold it, so Riya can become one.

There are four ranks: member, guide, staff and admin. A guide can mute or hide only someone of a lower rank. Undoing it needs the same rank or a higher one. So a guide acts on members, staff act on guides and members, and an admin acts on everyone except another admin.

## What a guide does

Once Riya is a guide, she sees more on the Feed.

- **For guides:** a switch, **Hold a new member''s first post until a guide says okay**. It is off by default. While it is on, a new member''s first post is seen only by them until a guide taps **Say okay**. Only then does it pay, and its mentions are told.
- **Pin:** in a post''s **More** menu. Up to three posts are pinned at the top of each category.
- **Hide:** in **More**, asked first in a sheet. The post leaves the feed for everyone, and **Unhide** brings it back.
- **Mute:** in **More**, asked first. The person can read but cannot post or reply. **Muted members** lists them, and **Lift** ends a mute.
- **Take down:** in a channel, under a line. A takedown by someone else is audited and wipes the words.

A report on a channel line becomes a help ticket with the line''s words. Every post, reply and line shows web addresses as plain text, never as links.

> **Pro tip:** before making someone a guide, read a few of their posts. A good guide is calm, replies often, and never argues in public.

> **Result:** Riya posts, reacts and earns small amounts each day, asks a hard question without her name, and, once trusted, helps keep Community kind.

## What the admin checks

1. **Make a guide:** open **Admin**, then **People**. Search for Riya and tap her row. Under **Permissions**, tap **Moderation**. Taking a permission away asks first in a sheet.
2. **The queue:** a staff member with Moderation sees a **Moderation** tile on **Manage** that opens Community. A creator guide does all of it from Community itself.
3. **Switches:** in **Admin**, **Flags**, the Community row sets **On**, **Minimum role**, **Rollout %** and **Overrides**. In **People**, **What does this person see?** sets it for one person.
4. **Audit:** every role and permission change is in **Audit**.

## The bottom line

Community works when people feel safe to speak. Teach members to post, react and reply, and to use anonymous posts for the hard things. As an admin, choose guides with care, give them Moderation, and let the rank rules keep every guide in their lane.', 14, 1);
UPDATE learning_items SET sequence = 15 WHERE id = 'prog-admin-guide-l13' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 16 WHERE id = 'prog-admin-guide-l14' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 17 WHERE id = 'prog-admin-guide-l15' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 18 WHERE id = 'prog-admin-guide-l16' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 19 WHERE id = 'prog-admin-guide-l17' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Agency: clients, pipeline and paperwork', body = 'Riya edits videos in Pune. She makes her own content, and brands pay her to make videos too. Her clients lived in chats and a folder of invoices. Agency puts them in one place.

In this lesson you''ll learn:

- How Riya sets up her business details once.
- How she adds a client, moves them through the stages and sends paperwork.
- How the client link, the team link and the team work.
- What you, as an admin, can check and change.

## Find Agency

Agency starts hidden on a new account, unless the setup chat showed it for her. It sits in the Contribution group.

1. Riya opens the Apps tab and opens the Contribution group.
2. She opens **Hidden apps** at its end and taps the eye beside Agency.
3. She taps Agency to open it.

The screen has five tabs: **Overview, Pipeline, Clients, Paperwork and Team**. A round gear at the top opens **Agency settings**. Each number on Overview opens the list of exactly what it counts, so **Late** opens the pieces that are late.

## Set up the business once

Riya types her business only once. Every invoice, agreement and note is filled from it.

1. She taps the gear to open Agency settings.
2. She types her details right on the sample invoice and agreement paper: her name, business name, address, emails, phones and website.
3. Under **Packages and pricing** she types what a package counts, like Videos, and a row for each package with its count and fee.
4. Under **Signatures and courts** she adds her designation and the city for courts.
5. She opens **Currency and hours** and sets her currency and the hours she works in a week.

It saves as she types. A quiet line says Saved, with Undo.

## Add a client

1. On Overview or Clients, Riya taps **Add client**.
2. In **Add a client** she types the brand name and the contact''s email.
3. She sets a **Password for their page**, or taps **Generate one**.
4. She opens **More details** for the retainer a month, deliverables a month, hours and billing.
5. She saves. The password shows once, so she copies it now.

The app never sends a password. Riya shares it with the brand another way, like a call or a message.

## Move a client through the stages

A client goes through nine stages: **Enquiry, Agreement sent, Agreement signed, Strategy session, Trial video, Pilot month, Retainer proposed, Retainer active and Monthly delivery.**

1. Riya opens the client. The stage card sits at the top.
2. It says what the client does now and what she does now.
3. When a step is done, she taps **Move to** and the next stage''s name.
4. **Stage details** folds open the checklist.

Sending or signing an agreement moves the stage forward by itself. The app never moves a client back on its own. A step back sticks: an agreement already out moves them on only if it is sent or signed again.

The client page has four parts: **Work, Money, Paper and Link**. Above them, the tile **For them to look at** holds two links. The waiting number opens Work on In review, and the late number opens it on Late.

## Plan the work in the pipeline

1. On the Pipeline tab, Riya taps **Add deliverable**.
2. Each piece goes through **Idea, Script, Making, In review, Approved and Published**.
3. A switch picks **List** or **Board**. On the board she drags a card, or taps its Move button and picks a column.

## Send paperwork

Paperwork has three parts: **Invoices, Agreements and Documents**.

1. Riya taps **New agreement**, picks the client and a template: built in, her own or a house template.
2. The paper opens. She edits it right on the page, and it saves as she types.
3. In the More menu she taps **Fill in the details** to fill every blank in one list.
4. She taps **Send to client**. The brand reads it at their link and accepts by typing their name.

The screen says plainly that a typed name is not a certified e-signature.

- **Under the header:** while a paper can change, a bar holds **Who it is for** and the **Write comments** switch.
- **Under the paper:** a fold, **Password for** and the client''s name, holds the password for their link.
- **The brief:** the client''s answers save as they type, and Riya sees them on her page.
- **Print this section:** it sits in a section''s menu, and it works on a signed agreement too. It never changes the words.
- **Email a copy:** in More. It opens a note written for her to change, naming each paper with its own link. Nothing is attached. A first send names the agreement and the invoice together, from whichever she opened it on. If one has no link yet, the note says it will follow in a separate email, and the sheet says why, with a way to it. Other notes cover a change to the paper, a reply about clauses and a payment reminder. A note never holds the client''s password.

For money, she taps **New invoice**, fills the lines, then **Send to client**. On an invoice in rupees every amount is a whole rupee, half a rupee up: ₹3,333.50 becomes ₹3,334, and a package of 3 for ₹10,000 is 3 at ₹3,333. An invoice sent before this keeps its paise. When the brand pays, she taps **Mark paid**. A sent invoice can be voided from More, and **Restore** brings it back with the same number.

## The client link and the team link

The **Link** part holds the client link.

- **Copy link** copies it. **Switch it on** opens it again when it is off.
- **What your client sees** sets which parts show and what they can do.
- More has **Make a fresh link** and **Switch the link off**, which asks first.

A new client first sees a short form: legal name, brands, address, PIN code, state, tax numbers and contact. What the client''s record already holds fills itself in, so they are not asked twice. When they send it, their details land on the record and the trial agreement is made.

The brand''s junior staff get the **team link**. Riya taps **Switch the team link on** and must set a password first. It never shows invoices, agreements, money or private notes.

If a brand loses its password, it can ask for a new one. Riya then sees **Set a new password** as the page''s main button.

## Offer a retainer

1. After the pilot, on the client''s **Money** part, Riya taps **Offer a retainer**.
2. She offers up to four lengths, each from 1 to 24 months, with an optional discount.
3. The brand picks one at their link.
4. Riya taps **Confirm and start**.
5. **Send each month''s invoice by itself** decides whether each month''s invoice goes out or waits as a draft.

## Bring in a team

1. On the Team tab, Riya taps **Invite member**.
2. She types an email, @username or friend code.
3. She picks a role: **Content creator, Videographer, Video editor or Client**.
4. Under **What they can open**, she sets each tab to Off, View or Edit.
5. She taps **Send invite**.

A team can hold up to 25 people. A member never sees her bank, fees, private notes or the client link.

## What an admin checks

- **Allowing or blocking it:** in Admin, People, tap a row and use **What does this person see?** to allow or block Agency for that person. For a whole brand, add an override on Agency under Flags, for a brand. An override never unhides it: the person then unhides it from **Apps** (Contribution), as under Find Agency.
- **House templates:** only a super admin saves one, from their own paper, with **Save as house template** in More. They are listed under the **Agency templates** tab.
- **Counts only:** Dev Tools shows how much Agency is used. It never shows client names, amounts or notes.
- **Owner only:** no staff member or admin can open Riya''s clients, fees or notes. Her Agency tables in **All tables** are hers and AI chat''s alone, never a coach''s or yours.

> **Pro tip:** ask a new Agency user to fill Agency settings first. Every paper after that fills itself, and the "Not filled yet" marks go away.

> **Result:** Riya runs each brand from first enquiry to monthly delivery, with paperwork, passwords and a team in one place.

## The bottom line

Agency is Riya''s business desk. She types her business once, adds a client with a password, moves them stage by stage and sends paper that fills itself. You keep it switched on for the right people and never need to see what is inside.', sequence = 20 WHERE id = 'prog-admin-guide-l18' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l18', 'prog-admin-guide', 'Agency: clients, pipeline and paperwork', 'lesson', NULL, 'Riya edits videos in Pune. She makes her own content, and brands pay her to make videos too. Her clients lived in chats and a folder of invoices. Agency puts them in one place.

In this lesson you''ll learn:

- How Riya sets up her business details once.
- How she adds a client, moves them through the stages and sends paperwork.
- How the client link, the team link and the team work.
- What you, as an admin, can check and change.

## Find Agency

Agency starts hidden on a new account, unless the setup chat showed it for her. It sits in the Contribution group.

1. Riya opens the Apps tab and opens the Contribution group.
2. She opens **Hidden apps** at its end and taps the eye beside Agency.
3. She taps Agency to open it.

The screen has five tabs: **Overview, Pipeline, Clients, Paperwork and Team**. A round gear at the top opens **Agency settings**. Each number on Overview opens the list of exactly what it counts, so **Late** opens the pieces that are late.

## Set up the business once

Riya types her business only once. Every invoice, agreement and note is filled from it.

1. She taps the gear to open Agency settings.
2. She types her details right on the sample invoice and agreement paper: her name, business name, address, emails, phones and website.
3. Under **Packages and pricing** she types what a package counts, like Videos, and a row for each package with its count and fee.
4. Under **Signatures and courts** she adds her designation and the city for courts.
5. She opens **Currency and hours** and sets her currency and the hours she works in a week.

It saves as she types. A quiet line says Saved, with Undo.

## Add a client

1. On Overview or Clients, Riya taps **Add client**.
2. In **Add a client** she types the brand name and the contact''s email.
3. She sets a **Password for their page**, or taps **Generate one**.
4. She opens **More details** for the retainer a month, deliverables a month, hours and billing.
5. She saves. The password shows once, so she copies it now.

The app never sends a password. Riya shares it with the brand another way, like a call or a message.

## Move a client through the stages

A client goes through nine stages: **Enquiry, Agreement sent, Agreement signed, Strategy session, Trial video, Pilot month, Retainer proposed, Retainer active and Monthly delivery.**

1. Riya opens the client. The stage card sits at the top.
2. It says what the client does now and what she does now.
3. When a step is done, she taps **Move to** and the next stage''s name.
4. **Stage details** folds open the checklist.

Sending or signing an agreement moves the stage forward by itself. The app never moves a client back on its own. A step back sticks: an agreement already out moves them on only if it is sent or signed again.

The client page has four parts: **Work, Money, Paper and Link**. Above them, the tile **For them to look at** holds two links. The waiting number opens Work on In review, and the late number opens it on Late.

## Plan the work in the pipeline

1. On the Pipeline tab, Riya taps **Add deliverable**.
2. Each piece goes through **Idea, Script, Making, In review, Approved and Published**.
3. A switch picks **List** or **Board**. On the board she drags a card, or taps its Move button and picks a column.

## Send paperwork

Paperwork has three parts: **Invoices, Agreements and Documents**.

1. Riya taps **New agreement**, picks the client and a template: built in, her own or a house template.
2. The paper opens. She edits it right on the page, and it saves as she types.
3. In the More menu she taps **Fill in the details** to fill every blank in one list.
4. She taps **Send to client**. The brand reads it at their link and accepts by typing their name.

The screen says plainly that a typed name is not a certified e-signature.

- **Under the header:** while a paper can change, a bar holds **Who it is for** and the **Write comments** switch.
- **Under the paper:** a fold, **Password for** and the client''s name, holds the password for their link.
- **The brief:** the client''s answers save as they type, and Riya sees them on her page.
- **Print this section:** it sits in a section''s menu, and it works on a signed agreement too. It never changes the words.
- **Email a copy:** in More. It opens a note written for her to change, naming each paper with its own link. Nothing is attached. A first send names the agreement and the invoice together, from whichever she opened it on. If one has no link yet, the note says it will follow in a separate email, and the sheet says why, with a way to it. Other notes cover a change to the paper, a reply about clauses and a payment reminder. A note never holds the client''s password.

For money, she taps **New invoice**, fills the lines, then **Send to client**. On an invoice in rupees every amount is a whole rupee, half a rupee up: ₹3,333.50 becomes ₹3,334, and a package of 3 for ₹10,000 is 3 at ₹3,333. An invoice sent before this keeps its paise. When the brand pays, she taps **Mark paid**. A sent invoice can be voided from More, and **Restore** brings it back with the same number.

## The client link and the team link

The **Link** part holds the client link.

- **Copy link** copies it. **Switch it on** opens it again when it is off.
- **What your client sees** sets which parts show and what they can do.
- More has **Make a fresh link** and **Switch the link off**, which asks first.

A new client first sees a short form: legal name, brands, address, PIN code, state, tax numbers and contact. What the client''s record already holds fills itself in, so they are not asked twice. When they send it, their details land on the record and the trial agreement is made.

The brand''s junior staff get the **team link**. Riya taps **Switch the team link on** and must set a password first. It never shows invoices, agreements, money or private notes.

If a brand loses its password, it can ask for a new one. Riya then sees **Set a new password** as the page''s main button.

## Offer a retainer

1. After the pilot, on the client''s **Money** part, Riya taps **Offer a retainer**.
2. She offers up to four lengths, each from 1 to 24 months, with an optional discount.
3. The brand picks one at their link.
4. Riya taps **Confirm and start**.
5. **Send each month''s invoice by itself** decides whether each month''s invoice goes out or waits as a draft.

## Bring in a team

1. On the Team tab, Riya taps **Invite member**.
2. She types an email, @username or friend code.
3. She picks a role: **Content creator, Videographer, Video editor or Client**.
4. Under **What they can open**, she sets each tab to Off, View or Edit.
5. She taps **Send invite**.

A team can hold up to 25 people. A member never sees her bank, fees, private notes or the client link.

## What an admin checks

- **Allowing or blocking it:** in Admin, People, tap a row and use **What does this person see?** to allow or block Agency for that person. For a whole brand, add an override on Agency under Flags, for a brand. An override never unhides it: the person then unhides it from **Apps** (Contribution), as under Find Agency.
- **House templates:** only a super admin saves one, from their own paper, with **Save as house template** in More. They are listed under the **Agency templates** tab.
- **Counts only:** Dev Tools shows how much Agency is used. It never shows client names, amounts or notes.
- **Owner only:** no staff member or admin can open Riya''s clients, fees or notes. Her Agency tables in **All tables** are hers and AI chat''s alone, never a coach''s or yours.

> **Pro tip:** ask a new Agency user to fill Agency settings first. Every paper after that fills itself, and the "Not filled yet" marks go away.

> **Result:** Riya runs each brand from first enquiry to monthly delivery, with paperwork, passwords and a team in one place.

## The bottom line

Agency is Riya''s business desk. She types her business once, adds a client with a password, moves them stage by stage and sends paper that fills itself. You keep it switched on for the right people and never need to see what is inside.', 20, 1);
UPDATE learning_items SET sequence = 21 WHERE id = 'prog-admin-guide-l19' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 22 WHERE id = 'prog-admin-guide-l20' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 23 WHERE id = 'prog-admin-guide-l21' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 24 WHERE id = 'prog-admin-guide-l22' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 25 WHERE id = 'prog-admin-guide-l23' AND program_id = 'prog-admin-guide';
