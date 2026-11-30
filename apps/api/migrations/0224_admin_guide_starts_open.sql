-- 0224: the Admin guide lesson that says what the Starts open switch sets (2026-11-30, round 11's verify
-- pass): Profile, Features now starts each group the way the person picked, as Apps and the menu do, so lesson 05's step three, item 4,
-- says the switch sets the Apps page, the menu and Features, not the Apps page and the menu only. From its file by
-- scripts/admin-guide/build.mjs --sync, --only 05. (05 was last in 0223; this file runs later, so its words win.) The Admin guide's sync
-- also writes each lesson's place in its reading order, as its build always does (the same places 0223 wrote). Safe to run again.
UPDATE learning_items SET sequence = 1 WHERE id = 'prog-admin-guide-l01' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 2 WHERE id = 'prog-admin-guide-l02' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 3 WHERE id = 'prog-admin-guide-l03' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 4 WHERE id = 'prog-admin-guide-l24' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 5 WHERE id = 'prog-admin-guide-l04' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Profile, apps and the public page', body = 'Riya wants two things now. She wants the app to show only what she uses. And she wants brands to find her work in one link. The Profile tab does the first. Her public page does the second.

In this lesson you''ll learn:

- What sits on the Profile tab, from top to bottom.
- How Riya hides and unhides apps, sets how groups open and puts apps in her own order.
- How she changes what she came for, and sees the apps that fit.
- How she builds her public page, with links and switches.
- Where her badges and her year live, and what an admin can do.

## Step one: the Profile tab

The Profile tab opens with a cover: her picture, her name and a small badge for her role. **Sign out** sits at the top right and always asks first. Three buttons sit on the cover: **See my public page**, **Edit page** and **Plans and credits**.

Under it, the tab reads in four parts: who she is first, then **Your progress**, **Your people** and **Apps and settings**, each under a quiet label. Most parts start as closed folds, each with a short line saying where it stands, so the tab stays short.

## Step two: Who you are and What you came for

Under **Who you are**, one line says her tags. Every tag is a tile to pick, like Content creator and Freelancer, inside the closed **Change your tags** fold.

1. She now shoots for brands too, so she opens **Change your tags**, then **For clients**, and taps the **Videographer** tile. It saves at once.
2. Tags mark the apps that fit her. Picking one never changes her apps.
3. To change her apps by her answers, she taps **Match my apps again**. The setup chat opens with her last answers filled in, and only the chat shows and hides apps for her.

Tags never show on her public page.

Right under Who you are, **What you came for** keeps what she told the setup chat: up to three things she wants, and what gets in her way.

1. She opens **What you want** and taps **Sort out my money**. It saves at once.
2. The change never shows or hides an app. Finance is hidden for her, so **These apps fit your new answers** lists it under the folds, with why and an outline **Show**. She leaves it for the Finance lesson.
3. The cross beside it, **Not now**, sets an app aside on that device, until a new answer fits it again.
4. The **Apps** page has a list like it under its count, **These apps fit your answers**. It leaves out the apps the setup chat already offered her. Once her strategy session ranks her five areas, the first area''s own app can join it, like Finance for Financial.

## Step three: Features and Appearance

**Features** lists her apps in groups, always in this order: Contribution, Reflection, Connection, Creation and Essentials. A sixth group, Operations, is for the team only.

1. Each group shows how many apps it shows, like "3 of 7 shown". Riya opens Creation.
2. Each app has a round eye that hides it, and hidden apps wait under **Hidden apps** at the end of the group. Nothing is deleted.
3. An app that fits her answers says **Fits you**, and why.
4. Each group has a switch, **Starts open on Apps and in the menu**. She turns it on for Contribution and Creation, the two she uses most. It sets how each group starts on the Apps page, in the menu and here in **Features**. The groups in **All tables** always start closed.
5. She taps **Arrange apps**. Now she can drag an app by its handle, or use **Move up** and **Move down**. Apps stay inside their group. She taps **Done**.
6. To undo an order, the group''s More menu has **Reset order**.

> **Pro tip:** the order and the open groups are saved on her account, so they follow her to every device. The Apps page and the menu use them too.

Under Features, **Settings** sits at the foot. Each part is a closed fold, and its line says where it stands. **Appearance** has three buttons: **Match device**, **Light** and **Dark**.

## Step four: privacy, account and data

**Privacy choices** and **Account** are folds under **Settings**. She taps one to open it.

- **Privacy choices:** the same three choices as the first privacy card. Each tick saves at once.
- **Account:** her email, **Change password**, **Sign out everywhere** and **Sign out**.
- **Your data:** a card inside **Account**. **Export my data** gives everything as one file. **Erase everything** clears her pillars, xp, streak and badges, and asks first. **Delete my account** asks her to type DELETE. All three ask for her password first. A line on the card says an account nobody opens for a year is closed, then deleted a month later.

## Step five: her progress and her people

These sit under **Your progress**.

1. **Who you are becoming** shows her form now and the next one. **Every form**, a closed fold, lists all five.
2. **Points** shows her balance, with **Rewards** to spend them and **Rank** for the leaderboard.
3. **Your year** is a grid of days, like a calendar for the whole year. It shows xp or tasks ticked each day. Only she sees it.
4. **Badges** are medals the app earns for her by its own count. She taps one to see the next step. Some families, like Focus and Money, show only to her.
5. **Awarded**, a closed fold under the badges, lists honors the team gave her, or that time in the app unlocked. **Your vibe check** is a closed fold too.

**Your people** holds her life coach, suggestions and asks to join a brand''s team, **Invite people** when she may make codes, and **My QR code** as a closed fold.

Under **Settings**, **Your details** holds her name, her phone, **Dates and times** and **Show me on the leaderboard**. She ticks that and taps **Save profile**.

## Step six: the public page

Riya taps **Edit page**. This is the Public page app.

1. **Username:** her page address, like /u/riya_edits. Three to twenty letters, numbers or underscores.
2. **Bio**, **Photo link** and **Links** for Instagram, YouTube and a website.
3. **Dates and times** (time zone, date format, time format), **Currency** and **City**. The Profile tab has the same **Dates and times**, in **Your details** under Settings, and every screen and reminder follows it.
4. **What is public:** ten switches. **My page is public** comes first, and every other switch needs it on. The rest are social icons, links, portfolio, what she sells, posts, activity, badges, friend requests and chats.
5. She taps **Save profile**. At the top, **Copy** copies her page link and **Open** shows it.

Then she builds the **Links** part, like a link-in-bio page.

1. She adds a block: **Link**, **Header**, **Text**, **Image**, **Video** or **Carousel**.
2. For her showreel she picks **Link**, adds the button text and the https address, and ticks **Featured: big and in colour**.
3. She taps **Add to my page**. Each change saves on its own.
4. **Hide** takes a block off the page without deleting it.
5. Each block shows how many taps it got, for her eyes only.

Her journal and wellbeing never appear on her page. The page ends with "Made with kreators.app".

> **Result:** Riya sees only her apps, in her order. Brands get one link with her showreel on top, and she can see which links they tap.

## What an admin checks

1. **One person''s apps:** in **Admin**, **People**, tap her row. Under **What does this person see?** tick to allow and untick to block. A struck-through app is not allowed for her. **Reset** brings the usual rules back. Locked apps, like Daily, cannot be blocked.
2. **Everyone''s apps:** the **Flags** tab sets an app''s on or off, its **Minimum role** and its **Rollout %**. An override can force it for one person, one role or one brand, and can expire.
3. **Badges and honors:** in her row, **Badges given by hand** and **Honors**. A badge she earned is never taken away there.
4. **Her page:** you cannot change her page. If a page breaks the terms, the account can be deleted from People, after a sheet asks first. A page opens to others only while its account has an email and is not closed. If someone says their page reads as not open, check those two before the switches.
5. **Her tags:** tags are private. They never reach her public page.
6. **What she came for:** it is hers, and no admin screen changes it. It never switches an app, and an app the team keeps closed for her is never suggested. If two of her tabs change it at once, the later one reloads and says "Changed somewhere else. Reloaded."

## The bottom line

Profile is Riya''s control room: tags, apps, privacy, data and badges. The public page is her front door, built from blocks and guarded by switches she owns. As an admin, you change what apps people can open, and leave their page and tags to them.', sequence = 6 WHERE id = 'prog-admin-guide-l05' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l05', 'prog-admin-guide', 'Profile, apps and the public page', 'lesson', NULL, 'Riya wants two things now. She wants the app to show only what she uses. And she wants brands to find her work in one link. The Profile tab does the first. Her public page does the second.

In this lesson you''ll learn:

- What sits on the Profile tab, from top to bottom.
- How Riya hides and unhides apps, sets how groups open and puts apps in her own order.
- How she changes what she came for, and sees the apps that fit.
- How she builds her public page, with links and switches.
- Where her badges and her year live, and what an admin can do.

## Step one: the Profile tab

The Profile tab opens with a cover: her picture, her name and a small badge for her role. **Sign out** sits at the top right and always asks first. Three buttons sit on the cover: **See my public page**, **Edit page** and **Plans and credits**.

Under it, the tab reads in four parts: who she is first, then **Your progress**, **Your people** and **Apps and settings**, each under a quiet label. Most parts start as closed folds, each with a short line saying where it stands, so the tab stays short.

## Step two: Who you are and What you came for

Under **Who you are**, one line says her tags. Every tag is a tile to pick, like Content creator and Freelancer, inside the closed **Change your tags** fold.

1. She now shoots for brands too, so she opens **Change your tags**, then **For clients**, and taps the **Videographer** tile. It saves at once.
2. Tags mark the apps that fit her. Picking one never changes her apps.
3. To change her apps by her answers, she taps **Match my apps again**. The setup chat opens with her last answers filled in, and only the chat shows and hides apps for her.

Tags never show on her public page.

Right under Who you are, **What you came for** keeps what she told the setup chat: up to three things she wants, and what gets in her way.

1. She opens **What you want** and taps **Sort out my money**. It saves at once.
2. The change never shows or hides an app. Finance is hidden for her, so **These apps fit your new answers** lists it under the folds, with why and an outline **Show**. She leaves it for the Finance lesson.
3. The cross beside it, **Not now**, sets an app aside on that device, until a new answer fits it again.
4. The **Apps** page has a list like it under its count, **These apps fit your answers**. It leaves out the apps the setup chat already offered her. Once her strategy session ranks her five areas, the first area''s own app can join it, like Finance for Financial.

## Step three: Features and Appearance

**Features** lists her apps in groups, always in this order: Contribution, Reflection, Connection, Creation and Essentials. A sixth group, Operations, is for the team only.

1. Each group shows how many apps it shows, like "3 of 7 shown". Riya opens Creation.
2. Each app has a round eye that hides it, and hidden apps wait under **Hidden apps** at the end of the group. Nothing is deleted.
3. An app that fits her answers says **Fits you**, and why.
4. Each group has a switch, **Starts open on Apps and in the menu**. She turns it on for Contribution and Creation, the two she uses most. It sets how each group starts on the Apps page, in the menu and here in **Features**. The groups in **All tables** always start closed.
5. She taps **Arrange apps**. Now she can drag an app by its handle, or use **Move up** and **Move down**. Apps stay inside their group. She taps **Done**.
6. To undo an order, the group''s More menu has **Reset order**.

> **Pro tip:** the order and the open groups are saved on her account, so they follow her to every device. The Apps page and the menu use them too.

Under Features, **Settings** sits at the foot. Each part is a closed fold, and its line says where it stands. **Appearance** has three buttons: **Match device**, **Light** and **Dark**.

## Step four: privacy, account and data

**Privacy choices** and **Account** are folds under **Settings**. She taps one to open it.

- **Privacy choices:** the same three choices as the first privacy card. Each tick saves at once.
- **Account:** her email, **Change password**, **Sign out everywhere** and **Sign out**.
- **Your data:** a card inside **Account**. **Export my data** gives everything as one file. **Erase everything** clears her pillars, xp, streak and badges, and asks first. **Delete my account** asks her to type DELETE. All three ask for her password first. A line on the card says an account nobody opens for a year is closed, then deleted a month later.

## Step five: her progress and her people

These sit under **Your progress**.

1. **Who you are becoming** shows her form now and the next one. **Every form**, a closed fold, lists all five.
2. **Points** shows her balance, with **Rewards** to spend them and **Rank** for the leaderboard.
3. **Your year** is a grid of days, like a calendar for the whole year. It shows xp or tasks ticked each day. Only she sees it.
4. **Badges** are medals the app earns for her by its own count. She taps one to see the next step. Some families, like Focus and Money, show only to her.
5. **Awarded**, a closed fold under the badges, lists honors the team gave her, or that time in the app unlocked. **Your vibe check** is a closed fold too.

**Your people** holds her life coach, suggestions and asks to join a brand''s team, **Invite people** when she may make codes, and **My QR code** as a closed fold.

Under **Settings**, **Your details** holds her name, her phone, **Dates and times** and **Show me on the leaderboard**. She ticks that and taps **Save profile**.

## Step six: the public page

Riya taps **Edit page**. This is the Public page app.

1. **Username:** her page address, like /u/riya_edits. Three to twenty letters, numbers or underscores.
2. **Bio**, **Photo link** and **Links** for Instagram, YouTube and a website.
3. **Dates and times** (time zone, date format, time format), **Currency** and **City**. The Profile tab has the same **Dates and times**, in **Your details** under Settings, and every screen and reminder follows it.
4. **What is public:** ten switches. **My page is public** comes first, and every other switch needs it on. The rest are social icons, links, portfolio, what she sells, posts, activity, badges, friend requests and chats.
5. She taps **Save profile**. At the top, **Copy** copies her page link and **Open** shows it.

Then she builds the **Links** part, like a link-in-bio page.

1. She adds a block: **Link**, **Header**, **Text**, **Image**, **Video** or **Carousel**.
2. For her showreel she picks **Link**, adds the button text and the https address, and ticks **Featured: big and in colour**.
3. She taps **Add to my page**. Each change saves on its own.
4. **Hide** takes a block off the page without deleting it.
5. Each block shows how many taps it got, for her eyes only.

Her journal and wellbeing never appear on her page. The page ends with "Made with kreators.app".

> **Result:** Riya sees only her apps, in her order. Brands get one link with her showreel on top, and she can see which links they tap.

## What an admin checks

1. **One person''s apps:** in **Admin**, **People**, tap her row. Under **What does this person see?** tick to allow and untick to block. A struck-through app is not allowed for her. **Reset** brings the usual rules back. Locked apps, like Daily, cannot be blocked.
2. **Everyone''s apps:** the **Flags** tab sets an app''s on or off, its **Minimum role** and its **Rollout %**. An override can force it for one person, one role or one brand, and can expire.
3. **Badges and honors:** in her row, **Badges given by hand** and **Honors**. A badge she earned is never taken away there.
4. **Her page:** you cannot change her page. If a page breaks the terms, the account can be deleted from People, after a sheet asks first. A page opens to others only while its account has an email and is not closed. If someone says their page reads as not open, check those two before the switches.
5. **Her tags:** tags are private. They never reach her public page.
6. **What she came for:** it is hers, and no admin screen changes it. It never switches an app, and an app the team keeps closed for her is never suggested. If two of her tabs change it at once, the later one reloads and says "Changed somewhere else. Reloaded."

## The bottom line

Profile is Riya''s control room: tags, apps, privacy, data and badges. The public page is her front door, built from blocks and guarded by switches she owns. As an admin, you change what apps people can open, and leave their page and tags to them.', 6, 1);
UPDATE learning_items SET sequence = 7 WHERE id = 'prog-admin-guide-l06' AND program_id = 'prog-admin-guide';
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
