-- 0193: the Admin guide lessons that name what round 3 changed (2026-11-29), from their files by scripts/admin-guide/build.mjs --sync,
-- --only 01,05,13,14,16,21,22,23. 01: age on her own date, Sign out everywhere, ninety days away, an account with no email; 05: the Account
-- and Your data cards, a page open only with an email and not closed; 13: Bond chats as threads, Report and Block inside a chat, a deleted
-- line kept hidden thirty days, a chat's report for the team only; 14: a private event's invite link, Cancel event for an event with
-- guests; 16: Customers without emails and Share my email; 21: the member's password asks and an account nobody uses for a year; 22: Cancel
-- event in Listings, a Bond chat's report in the help queue, Help on the public site; 23: the Growth funnel and the Change log in Dev Tools,
-- the password and a year unused under data requests. (Admin guide 02 names 7RP in 0190, which was made again for it.) The Admin guide's
-- sync also writes each lesson's place in its reading order, as its build always does.

UPDATE learning_items SET module_title = 'Signing up and the setup chat', body = 'Riya edits videos in Pune. She posts her own Reels, and she edits for brands on the side. Today she opens kreators.app for the first time. In a few taps the app should know who she is and show what fits her.

In this lesson you''ll learn:

- How a new person gets from Welcome to Home.
- What the account card and the privacy card ask, and why.
- How devices and passwords work.
- What you, as an admin, can check and change.

## Step one: Welcome

Riya taps Start free on the site. That opens Welcome. It says "Seven relationships. One you." and shows one big button.

While **Invite only** is on, Welcome asks for an invite code first. Riya''s friend on the team sent her an invite link, so her code is already in and Welcome works as below. Someone with no code types one in, or taps **Join the waitlist** and leaves a name and email. Each code makes one account, once.

1. She taps **Start with a short chat**.
2. The app opens a session on her phone, so nothing she says is lost.
3. The setup chat opens with Bumling, the app''s own guide.

If she stops halfway, the button says **Carry on setting up** next time. The line under it says her answers are saved on this device.

## Step two: the account card

Bumling asks for the account first. The card has four fields.

1. **Your name:** Riya types "Riya".
2. **Email:** her work email.
3. **Password:** eight or more letters, numbers or signs. It cannot be her email or a common one.
4. **Password again:** the same one, so a typo cannot lock her out.

She taps **Next**. The eye button inside each password field shows or hides what she typed.

## Step three: the private card

Next comes a second, small card with two private details.

- **Phone:** she types her ten-digit number. A number with no country code is read as Indian and gets +91.
- **Date of birth:** you must be 18 or older to join, counted on today''s date on her phone. Nobody else ever sees it.
- **The terms box:** "I agree to the Terms of use and have read the Privacy policy." It starts unticked. She must tick it herself.

She taps **Make my account**. The chat says she is in.

## Step four: the few questions

Now Bumling asks a few quick questions. Each list comes in small groups of chips. Riya taps what fits and then **Next**.

1. **What she wants:** up to three goals. Riya picks "Earn from my content", "Manage my clients and invoices" and "Plan my week and stay on track".
2. **Who she is:** she picks "I make content" and "I freelance for clients".
3. **What she makes:** since she does both, she gets two groups, "Your own content" and "For clients". She picks "Reels and Shorts" and "Editing".
4. **What gets in the way:** she picks "Not enough time".

After each answer, Bumling says it back in plain words. Under every question sit **Tell me more** and **Change my last answer**. The typing box works at any time. Riya types "what is Army?" and gets a plain answer. Then her choices come back.

## Step five: the apps

Bumling shows a short list of apps, each with one line. Since Riya said time is tight, the list is short on purpose. **Why these apps?** shows the reason for each one. She could untick any app she does not want. She keeps all three and taps **Show 3 apps**. Every other app the chat can show or hide is hidden, and she can show any of them later.

The last card offers a few next steps: **Go to Home**, the strategy session, the Discover quiz, and **Add my interests**. Riya picks Go to Home.

> **Pro tip:** tell new people they can run this again any time. On the Profile tab, **Match my apps again** opens the same chat with their last answers filled in.

## Step six: the privacy card

A small card called **Your privacy** sits at the bottom left. It asks about three things, and all three start off.

- **Remember which link brought me:** a cookie for thirty days that tells a creator which tracked link sent you.
- **Show videos from YouTube and Vimeo:** off means a video waits for a tap.
- **Send me news and offers by email:** off means only the mail you need, like receipts.

Riya can tap **Reject all** or **Accept all**. They look the same, so neither is pushed. **Choose for each** opens the three switches and a **Save my choices** button. She can change them later on the Profile tab, under Privacy choices.

## Devices and passwords

- **Four devices at once:** an account can be signed in on four devices. A fifth signs out the oldest one. That device''s sign-in screen then says why.
- **Change password:** on the Profile tab, under Account, Riya taps **Change password**. She types the current one, then the new one twice. Every other device is signed out.
- **Sign out everywhere:** beside Change password. It signs out every other device at once, and her phone too if she switches on **Sign out this device too**.
- **Ninety days away:** with an email on the account, a device left unused for 90 days is signed out, and its sign-in screen says why.
- **Forgot it:** the sign-in screen has **Forgot your password?** It mails a one-time link that works for thirty minutes.

> **Result:** Riya has an account, her tags, her apps and her privacy choices. Home is open.

## What an admin checks

Open **Admin** from the Operations group on Apps. Only admins see it.

1. Go to the **People** tab. Search by name, email, page or id.
2. Find Riya''s row. You see her role, plan, credits, xp and points. You never see her password, phone or date of birth.
3. Tap her row. You can give permissions, honors, points, xp, badges and a plan.
4. Under **What does this person see?** tick or untick an app for her alone. **Reset** brings the usual rules back.
5. A wrong sign-up can be removed with the delete icon at the end of the row. It asks first in a sheet. An admin account, or your own, cannot be deleted there.

A few more things to know:

- **No email yet:** an account kept only on its device uses its own apps, but anything others would see, like a post, a chat or an RSVP, asks for an email first, with **Add an email**. Its page is not open to others, and it is never on the Leaderboard.
- **Founder emails:** an address on the admin list gets the admin role at sign-up, and needs no invite code. Sign up with yours before anyone else can.
- **Invites:** the **Invites** tab holds the waitlist, the codes and the **Invite only** switch. Admin: People walks through it.
- **Alerts:** many failed sign-ins in a short time send a note to every admin''s inbox, at most once an hour.
- **Logs:** a super admin can read refusals and failed sign-ins under Logs. No message bodies are kept there.
- **Audit:** every role change and hand-given xp shows on the **Audit** tab.

## The bottom line

Sign-up is one chat. Two small cards make the account, a few taps pick the apps, and privacy starts off. As an admin, you check people in People and leave their private details alone.', sequence = 1 WHERE id = 'prog-admin-guide-l01' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l01', 'prog-admin-guide', 'Signing up and the setup chat', 'lesson', NULL, 'Riya edits videos in Pune. She posts her own Reels, and she edits for brands on the side. Today she opens kreators.app for the first time. In a few taps the app should know who she is and show what fits her.

In this lesson you''ll learn:

- How a new person gets from Welcome to Home.
- What the account card and the privacy card ask, and why.
- How devices and passwords work.
- What you, as an admin, can check and change.

## Step one: Welcome

Riya taps Start free on the site. That opens Welcome. It says "Seven relationships. One you." and shows one big button.

While **Invite only** is on, Welcome asks for an invite code first. Riya''s friend on the team sent her an invite link, so her code is already in and Welcome works as below. Someone with no code types one in, or taps **Join the waitlist** and leaves a name and email. Each code makes one account, once.

1. She taps **Start with a short chat**.
2. The app opens a session on her phone, so nothing she says is lost.
3. The setup chat opens with Bumling, the app''s own guide.

If she stops halfway, the button says **Carry on setting up** next time. The line under it says her answers are saved on this device.

## Step two: the account card

Bumling asks for the account first. The card has four fields.

1. **Your name:** Riya types "Riya".
2. **Email:** her work email.
3. **Password:** eight or more letters, numbers or signs. It cannot be her email or a common one.
4. **Password again:** the same one, so a typo cannot lock her out.

She taps **Next**. The eye button inside each password field shows or hides what she typed.

## Step three: the private card

Next comes a second, small card with two private details.

- **Phone:** she types her ten-digit number. A number with no country code is read as Indian and gets +91.
- **Date of birth:** you must be 18 or older to join, counted on today''s date on her phone. Nobody else ever sees it.
- **The terms box:** "I agree to the Terms of use and have read the Privacy policy." It starts unticked. She must tick it herself.

She taps **Make my account**. The chat says she is in.

## Step four: the few questions

Now Bumling asks a few quick questions. Each list comes in small groups of chips. Riya taps what fits and then **Next**.

1. **What she wants:** up to three goals. Riya picks "Earn from my content", "Manage my clients and invoices" and "Plan my week and stay on track".
2. **Who she is:** she picks "I make content" and "I freelance for clients".
3. **What she makes:** since she does both, she gets two groups, "Your own content" and "For clients". She picks "Reels and Shorts" and "Editing".
4. **What gets in the way:** she picks "Not enough time".

After each answer, Bumling says it back in plain words. Under every question sit **Tell me more** and **Change my last answer**. The typing box works at any time. Riya types "what is Army?" and gets a plain answer. Then her choices come back.

## Step five: the apps

Bumling shows a short list of apps, each with one line. Since Riya said time is tight, the list is short on purpose. **Why these apps?** shows the reason for each one. She could untick any app she does not want. She keeps all three and taps **Show 3 apps**. Every other app the chat can show or hide is hidden, and she can show any of them later.

The last card offers a few next steps: **Go to Home**, the strategy session, the Discover quiz, and **Add my interests**. Riya picks Go to Home.

> **Pro tip:** tell new people they can run this again any time. On the Profile tab, **Match my apps again** opens the same chat with their last answers filled in.

## Step six: the privacy card

A small card called **Your privacy** sits at the bottom left. It asks about three things, and all three start off.

- **Remember which link brought me:** a cookie for thirty days that tells a creator which tracked link sent you.
- **Show videos from YouTube and Vimeo:** off means a video waits for a tap.
- **Send me news and offers by email:** off means only the mail you need, like receipts.

Riya can tap **Reject all** or **Accept all**. They look the same, so neither is pushed. **Choose for each** opens the three switches and a **Save my choices** button. She can change them later on the Profile tab, under Privacy choices.

## Devices and passwords

- **Four devices at once:** an account can be signed in on four devices. A fifth signs out the oldest one. That device''s sign-in screen then says why.
- **Change password:** on the Profile tab, under Account, Riya taps **Change password**. She types the current one, then the new one twice. Every other device is signed out.
- **Sign out everywhere:** beside Change password. It signs out every other device at once, and her phone too if she switches on **Sign out this device too**.
- **Ninety days away:** with an email on the account, a device left unused for 90 days is signed out, and its sign-in screen says why.
- **Forgot it:** the sign-in screen has **Forgot your password?** It mails a one-time link that works for thirty minutes.

> **Result:** Riya has an account, her tags, her apps and her privacy choices. Home is open.

## What an admin checks

Open **Admin** from the Operations group on Apps. Only admins see it.

1. Go to the **People** tab. Search by name, email, page or id.
2. Find Riya''s row. You see her role, plan, credits, xp and points. You never see her password, phone or date of birth.
3. Tap her row. You can give permissions, honors, points, xp, badges and a plan.
4. Under **What does this person see?** tick or untick an app for her alone. **Reset** brings the usual rules back.
5. A wrong sign-up can be removed with the delete icon at the end of the row. It asks first in a sheet. An admin account, or your own, cannot be deleted there.

A few more things to know:

- **No email yet:** an account kept only on its device uses its own apps, but anything others would see, like a post, a chat or an RSVP, asks for an email first, with **Add an email**. Its page is not open to others, and it is never on the Leaderboard.
- **Founder emails:** an address on the admin list gets the admin role at sign-up, and needs no invite code. Sign up with yours before anyone else can.
- **Invites:** the **Invites** tab holds the waitlist, the codes and the **Invite only** switch. Admin: People walks through it.
- **Alerts:** many failed sign-ins in a short time send a note to every admin''s inbox, at most once an hour.
- **Logs:** a super admin can read refusals and failed sign-ins under Logs. No message bodies are kept there.
- **Audit:** every role change and hand-given xp shows on the **Audit** tab.

## The bottom line

Sign-up is one chat. Two small cards make the account, a few taps pick the apps, and privacy starts off. As an admin, you check people in People and leave their private details alone.', 1, 1);
UPDATE learning_items SET sequence = 2 WHERE id = 'prog-admin-guide-l02' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 3 WHERE id = 'prog-admin-guide-l03' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 4 WHERE id = 'prog-admin-guide-l24' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 5 WHERE id = 'prog-admin-guide-l04' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Profile, apps and the public page', body = 'Riya wants two things now. She wants the app to show only what she uses. And she wants brands to find her work in one link. The Profile tab does the first. Her public page does the second.

In this lesson you''ll learn:

- What sits on the Profile tab, from top to bottom.
- How Riya hides and unhides apps, sets how groups open and puts apps in her own order.
- How she builds her public page, with links and switches.
- Where her badges and her year live, and what an admin can do.

## Step one: the Profile tab

The Profile tab opens with a cover: her picture, her name and a small badge for her role. **Sign out** sits at the top right and always asks first. Three buttons sit on the cover: **See my public page**, **Edit page** and **Plans and credits**.

## Step two: who you are

Under **Who you are**, every tag is a tile to pick, like Content creator and Freelancer.

1. She now shoots for brands too, so under **For clients** she taps the **Videographer** tile. It saves at once.
2. Tags mark the apps that fit her. Picking one never changes her apps.
3. To change her apps by her answers, she taps **Match my apps again**. The setup chat opens with her last answers filled in, and only the chat shows and hides apps for her.

Tags never show on her public page.

## Step three: Appearance and Features

**Appearance** has three buttons: **Match device**, **Light** and **Dark**.

**Features** lists her apps in groups, always in this order: Contribution, Reflection, Connection, Creation and Essentials. A sixth group, Operations, is for the team only.

1. Each group shows how many apps it shows, like "3 of 7 shown". Riya opens Creation.
2. Each app has a round eye that hides it, and hidden apps wait under **Hidden apps** at the end of the group. Nothing is deleted.
3. An app that fits her answers says **Fits you**, and why.
4. Each group has a switch, **Starts open on Apps and in the menu**. She turns it on for Contribution and Creation, the two she uses most. It sets the Apps page and the menu only: the groups in **All tables** always start closed.
5. She taps **Arrange apps**. Now she can drag an app by its handle, or use **Move up** and **Move down**. Apps stay inside their group. She taps **Done**.
6. To undo an order, the group''s More menu has **Reset order**.

> **Pro tip:** the order and the open groups are saved on her account, so they follow her to every device. The Apps page and the menu use them too.

## Step four: privacy, account and data

- **Privacy choices:** the same three choices as the first privacy card. Each tick saves at once.
- **Account:** her email, **Change password**, **Sign out everywhere** and **Sign out**.
- **Your data:** **Export my data** gives everything as one file. **Erase everything** clears her pillars, xp, streak and badges, and asks first. **Delete my account** asks her to type DELETE. All three ask for her password first. A line on the card says an account nobody opens for a year is closed, then deleted a month later.

## Step five: points, her year and badges

1. **Points** shows her balance, with **Rewards** to spend them and **Rank** for the leaderboard.
2. **Your year** is a grid of days, like a calendar for the whole year. It shows xp or tasks ticked each day. Only she sees it.
3. **Badges** are medals the app earns for her by its own count. She taps one to see the next step. Some families, like Focus and Money, show only to her.
4. **Awarded** lists honors the team gave her, or that time in the app unlocked.

Lower down, the profile form has **Show me on the leaderboard**. She ticks it and taps **Save profile**.

## Step six: the public page

Riya taps **Edit page**. This is the Public page app.

1. **Username:** her page address, like /u/riya_edits. Three to twenty letters, numbers or underscores.
2. **Bio**, **Photo link** and **Links** for Instagram, YouTube and a website.
3. **Dates and times** (time zone, date format, time format), **Currency** and **City**. The Profile tab has the same **Dates and times**, and every screen and reminder follows it.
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

## The bottom line

Profile is Riya''s control room: tags, apps, privacy, data and badges. The public page is her front door, built from blocks and guarded by switches she owns. As an admin, you change what apps people can open, and leave their page and tags to them.', sequence = 6 WHERE id = 'prog-admin-guide-l05' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l05', 'prog-admin-guide', 'Profile, apps and the public page', 'lesson', NULL, 'Riya wants two things now. She wants the app to show only what she uses. And she wants brands to find her work in one link. The Profile tab does the first. Her public page does the second.

In this lesson you''ll learn:

- What sits on the Profile tab, from top to bottom.
- How Riya hides and unhides apps, sets how groups open and puts apps in her own order.
- How she builds her public page, with links and switches.
- Where her badges and her year live, and what an admin can do.

## Step one: the Profile tab

The Profile tab opens with a cover: her picture, her name and a small badge for her role. **Sign out** sits at the top right and always asks first. Three buttons sit on the cover: **See my public page**, **Edit page** and **Plans and credits**.

## Step two: who you are

Under **Who you are**, every tag is a tile to pick, like Content creator and Freelancer.

1. She now shoots for brands too, so under **For clients** she taps the **Videographer** tile. It saves at once.
2. Tags mark the apps that fit her. Picking one never changes her apps.
3. To change her apps by her answers, she taps **Match my apps again**. The setup chat opens with her last answers filled in, and only the chat shows and hides apps for her.

Tags never show on her public page.

## Step three: Appearance and Features

**Appearance** has three buttons: **Match device**, **Light** and **Dark**.

**Features** lists her apps in groups, always in this order: Contribution, Reflection, Connection, Creation and Essentials. A sixth group, Operations, is for the team only.

1. Each group shows how many apps it shows, like "3 of 7 shown". Riya opens Creation.
2. Each app has a round eye that hides it, and hidden apps wait under **Hidden apps** at the end of the group. Nothing is deleted.
3. An app that fits her answers says **Fits you**, and why.
4. Each group has a switch, **Starts open on Apps and in the menu**. She turns it on for Contribution and Creation, the two she uses most. It sets the Apps page and the menu only: the groups in **All tables** always start closed.
5. She taps **Arrange apps**. Now she can drag an app by its handle, or use **Move up** and **Move down**. Apps stay inside their group. She taps **Done**.
6. To undo an order, the group''s More menu has **Reset order**.

> **Pro tip:** the order and the open groups are saved on her account, so they follow her to every device. The Apps page and the menu use them too.

## Step four: privacy, account and data

- **Privacy choices:** the same three choices as the first privacy card. Each tick saves at once.
- **Account:** her email, **Change password**, **Sign out everywhere** and **Sign out**.
- **Your data:** **Export my data** gives everything as one file. **Erase everything** clears her pillars, xp, streak and badges, and asks first. **Delete my account** asks her to type DELETE. All three ask for her password first. A line on the card says an account nobody opens for a year is closed, then deleted a month later.

## Step five: points, her year and badges

1. **Points** shows her balance, with **Rewards** to spend them and **Rank** for the leaderboard.
2. **Your year** is a grid of days, like a calendar for the whole year. It shows xp or tasks ticked each day. Only she sees it.
3. **Badges** are medals the app earns for her by its own count. She taps one to see the next step. Some families, like Focus and Money, show only to her.
4. **Awarded** lists honors the team gave her, or that time in the app unlocked.

Lower down, the profile form has **Show me on the leaderboard**. She ticks it and taps **Save profile**.

## Step six: the public page

Riya taps **Edit page**. This is the Public page app.

1. **Username:** her page address, like /u/riya_edits. Three to twenty letters, numbers or underscores.
2. **Bio**, **Photo link** and **Links** for Instagram, YouTube and a website.
3. **Dates and times** (time zone, date format, time format), **Currency** and **City**. The Profile tab has the same **Dates and times**, and every screen and reminder follows it.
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
UPDATE learning_items SET module_title = 'Bond: friends, codes, chats and blocks', body = 'Riya met an editor called Arjun at a meetup. They want to swap tips, maybe share a client. Bond lets them become friends, talk, and stay safe while they do. Nothing moves in Bond until both people say yes.

In this lesson you''ll learn:

- How usernames and friend codes work.
- How Riya adds a friend and answers a request.
- How anonymous chats and private channels differ.
- How introductions after an event work.
- How blocks work, and what an admin can check.

## Find it

Bond starts hidden on a new account, unless the setup chat showed it for her. Riya opens **Apps**, opens the **Connection** group, opens **Hidden apps** at its end and taps the eye beside **Bond**.

## Usernames and friend codes

Every account has two things that find it.

- **Username:** her page address, like @riya_edits. A new account gets one that starts with user_ and a few letters, so it is never blank. She changes it in the **Public page** app, in the **Username** field. It takes three to twenty letters, numbers or underscores, and nobody else can have it.
- **Friend code:** eight letters and numbers, shown on Bond. It is only for adding friends.

## Step by step: adding Arjun

1. Riya opens **Bond** and scrolls to **Friends**.
2. Under **Your friend code** she taps **Copy** and sends the code to Arjun.
3. Arjun opens Bond, types it in **Add a friend by code** and taps **Send request**.
4. On Riya''s Bond, a card says "Arjun would like to be friends". She taps **Yes**.
5. Arjun now shows in her list as **Friends**, with a **Chat** button.

There is a second way. Riya opens someone''s public page and taps **Add friend**. If they asked her first, the button reads **Accept request**. A request she sent shows as "Request sent, waiting" with **Cancel**. **Remove** ends a friendship. Both ask first in a sheet.

## Chats under aliases

A chat in Bond always runs under two made-up names. Nobody''s real name moves through it, even between friends.

1. Riya taps **Chat** beside Arjun.
2. The chat opens under her alias and his.
3. She writes and sends. The chat shows under **Chats** at the top of Bond.

A chat can also start from someone at her circle table, or from a person''s page with **Chat anonymously**. A chat from a circle table is a thread of its own, under new names, so it never joins up with a chat the two have in Bond. There is no reveal button. That is the rule.

Inside a chat, the **More** menu has two things:

- **Report this chat:** an optional line on what went wrong, then **Send the report**. The team gets the chat''s recent lines, still under aliases.
- **Block** with the other alias: it asks first, then closes this one chat both ways. It touches no friendship, post or other chat.

Riya can delete a line of her own with two taps on its bin. It leaves the chat for both of them at once. For safety, its words stay hidden for thirty days, so a report in that time still shows what was said, and then they are removed.

## Channels for friends

A channel is different: a small private room where names show.

1. Under **Channels**, Riya taps **New channel**.
2. She names it "Pune editors" and taps **Make the channel**.
3. Inside it she taps **Ask friends** and taps **Ask** beside Arjun and two others.
4. Each of them sees "You were asked into this channel" with **Say yes** or **No thanks**.

Only accepted friends can be asked. A room holds up to twelve people, counting the ones asked, and Riya can own up to five rooms. As the owner she can take someone out with the small cross by their name, take down any line, and **Close channel**. Anyone else can **Leave**. A person not in the room cannot open it at all. Nobody is anonymous in a Bond channel.

## Introductions after an event

Bond also helps people meet the ones they crossed paths with.

1. When Riya signs up for a Party event, she ticks **Introduce me to other guests**.
2. On Bond, under **Introductions**, she turns on **Open to introductions**.
3. People from her events who said yes show under **People you met**.
4. She taps **Introduce** beside one, writes **Why you would like to meet**, and taps **Send the request**.
5. They see her name and her note, and tap **Yes, introduce us** or **No thanks**.

Her details only move after the other person says yes.

## Blocks

Riya can block anyone, any time. She finds **Block** in many places: a post''s **More** menu in Community, a channel line''s **More**, a reply, or an introduction card.

A block works both ways:

- **Friendship:** it ends.
- **Posts and replies:** neither sees the other''s.
- **Event and channel lines:** hidden both ways.
- **The leaderboard:** neither shows on the other''s board.
- **Asks:** neither can send the other a friend request or an introduction.

The blocked person is not told. Blocking from an introduction offers a **Reason, for the team only** box. Riya can lift a block any time under **People you blocked** with **Unblock**, which asks first. A block made from a made-up name is listed under that name, so it never names the writer.

## Her page''s switches

On the **Public page** app, under **What is public**, two switches shape Bond:

- **Let people add me as a friend:** off hides the Add friend button.
- **Let friends start a chat:** off means nobody can open a chat with her.

The server enforces both, not only the screen.

> **Pro tip:** tell new members to share their friend code, not their phone number. A code adds a friend and gives nothing else away.

> **Result:** Riya has Arjun as a friend, a private room with three editors, and a chat that never shows her name. She knows she can block anyone in one tap.

## What the admin checks

- **Anonymity:** chats and circle members are aliases only. Member ids never reach the browser, and there is no reveal, for you either.
- **Deleted accounts:** a deleted member never shows in friends or requests.
- **Switches:** in **Admin**, **Flags**, the Bond row sets **On**, **Minimum role**, **Rollout %** and **Overrides**. In **People**, tap a row, then **What does this person see?** to set it for one person.
- **Reports:** a reported channel line becomes a help ticket with the line''s words, in the support queue. A reported Bond chat becomes a ticket too, and its recent lines, deleted ones from the last thirty days among them, show only to the team, under **For the team only**. The member who sent it never sees them there.
- **Public page:** the friend and chat switches are the member''s own choice. Do not ask them to turn them on.

If someone says they cannot add a friend, check three things: Bond is on for both, the other person allows friend requests, and neither has blocked the other. A block reads the same as an unknown person, on purpose.

## The bottom line

Bond is built on consent. Friends need a yes, introductions need a yes, and channels need a yes. Teach members to use friend codes and to block without guilt. As an admin, protect the aliases and leave the privacy switches to each person.', sequence = 15 WHERE id = 'prog-admin-guide-l13' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l13', 'prog-admin-guide', 'Bond: friends, codes, chats and blocks', 'lesson', NULL, 'Riya met an editor called Arjun at a meetup. They want to swap tips, maybe share a client. Bond lets them become friends, talk, and stay safe while they do. Nothing moves in Bond until both people say yes.

In this lesson you''ll learn:

- How usernames and friend codes work.
- How Riya adds a friend and answers a request.
- How anonymous chats and private channels differ.
- How introductions after an event work.
- How blocks work, and what an admin can check.

## Find it

Bond starts hidden on a new account, unless the setup chat showed it for her. Riya opens **Apps**, opens the **Connection** group, opens **Hidden apps** at its end and taps the eye beside **Bond**.

## Usernames and friend codes

Every account has two things that find it.

- **Username:** her page address, like @riya_edits. A new account gets one that starts with user_ and a few letters, so it is never blank. She changes it in the **Public page** app, in the **Username** field. It takes three to twenty letters, numbers or underscores, and nobody else can have it.
- **Friend code:** eight letters and numbers, shown on Bond. It is only for adding friends.

## Step by step: adding Arjun

1. Riya opens **Bond** and scrolls to **Friends**.
2. Under **Your friend code** she taps **Copy** and sends the code to Arjun.
3. Arjun opens Bond, types it in **Add a friend by code** and taps **Send request**.
4. On Riya''s Bond, a card says "Arjun would like to be friends". She taps **Yes**.
5. Arjun now shows in her list as **Friends**, with a **Chat** button.

There is a second way. Riya opens someone''s public page and taps **Add friend**. If they asked her first, the button reads **Accept request**. A request she sent shows as "Request sent, waiting" with **Cancel**. **Remove** ends a friendship. Both ask first in a sheet.

## Chats under aliases

A chat in Bond always runs under two made-up names. Nobody''s real name moves through it, even between friends.

1. Riya taps **Chat** beside Arjun.
2. The chat opens under her alias and his.
3. She writes and sends. The chat shows under **Chats** at the top of Bond.

A chat can also start from someone at her circle table, or from a person''s page with **Chat anonymously**. A chat from a circle table is a thread of its own, under new names, so it never joins up with a chat the two have in Bond. There is no reveal button. That is the rule.

Inside a chat, the **More** menu has two things:

- **Report this chat:** an optional line on what went wrong, then **Send the report**. The team gets the chat''s recent lines, still under aliases.
- **Block** with the other alias: it asks first, then closes this one chat both ways. It touches no friendship, post or other chat.

Riya can delete a line of her own with two taps on its bin. It leaves the chat for both of them at once. For safety, its words stay hidden for thirty days, so a report in that time still shows what was said, and then they are removed.

## Channels for friends

A channel is different: a small private room where names show.

1. Under **Channels**, Riya taps **New channel**.
2. She names it "Pune editors" and taps **Make the channel**.
3. Inside it she taps **Ask friends** and taps **Ask** beside Arjun and two others.
4. Each of them sees "You were asked into this channel" with **Say yes** or **No thanks**.

Only accepted friends can be asked. A room holds up to twelve people, counting the ones asked, and Riya can own up to five rooms. As the owner she can take someone out with the small cross by their name, take down any line, and **Close channel**. Anyone else can **Leave**. A person not in the room cannot open it at all. Nobody is anonymous in a Bond channel.

## Introductions after an event

Bond also helps people meet the ones they crossed paths with.

1. When Riya signs up for a Party event, she ticks **Introduce me to other guests**.
2. On Bond, under **Introductions**, she turns on **Open to introductions**.
3. People from her events who said yes show under **People you met**.
4. She taps **Introduce** beside one, writes **Why you would like to meet**, and taps **Send the request**.
5. They see her name and her note, and tap **Yes, introduce us** or **No thanks**.

Her details only move after the other person says yes.

## Blocks

Riya can block anyone, any time. She finds **Block** in many places: a post''s **More** menu in Community, a channel line''s **More**, a reply, or an introduction card.

A block works both ways:

- **Friendship:** it ends.
- **Posts and replies:** neither sees the other''s.
- **Event and channel lines:** hidden both ways.
- **The leaderboard:** neither shows on the other''s board.
- **Asks:** neither can send the other a friend request or an introduction.

The blocked person is not told. Blocking from an introduction offers a **Reason, for the team only** box. Riya can lift a block any time under **People you blocked** with **Unblock**, which asks first. A block made from a made-up name is listed under that name, so it never names the writer.

## Her page''s switches

On the **Public page** app, under **What is public**, two switches shape Bond:

- **Let people add me as a friend:** off hides the Add friend button.
- **Let friends start a chat:** off means nobody can open a chat with her.

The server enforces both, not only the screen.

> **Pro tip:** tell new members to share their friend code, not their phone number. A code adds a friend and gives nothing else away.

> **Result:** Riya has Arjun as a friend, a private room with three editors, and a chat that never shows her name. She knows she can block anyone in one tap.

## What the admin checks

- **Anonymity:** chats and circle members are aliases only. Member ids never reach the browser, and there is no reveal, for you either.
- **Deleted accounts:** a deleted member never shows in friends or requests.
- **Switches:** in **Admin**, **Flags**, the Bond row sets **On**, **Minimum role**, **Rollout %** and **Overrides**. In **People**, tap a row, then **What does this person see?** to set it for one person.
- **Reports:** a reported channel line becomes a help ticket with the line''s words, in the support queue. A reported Bond chat becomes a ticket too, and its recent lines, deleted ones from the last thirty days among them, show only to the team, under **For the team only**. The member who sent it never sees them there.
- **Public page:** the friend and chat switches are the member''s own choice. Do not ask them to turn them on.

If someone says they cannot add a friend, check three things: Bond is on for both, the other person allows friend requests, and neither has blocked the other. A block reads the same as an unknown person, on purpose.

## The bottom line

Bond is built on consent. Friends need a yes, introductions need a yes, and channels need a yes. Teach members to use friend codes and to block without guilt. As an admin, protect the aliases and leave the privacy switches to each person.', 15, 1);
UPDATE learning_items SET module_title = 'Party, Run and Circles: events, codes and meeting people', body = 'Riya spends her days at a screen. She wants to meet creators in Pune, and maybe run again. Party, Kreators Run and Circles get people out of the house, and one rule ties them together: the attendee code.

In this lesson you''ll learn:

- How Riya hosts a meetup and checks guests in.
- How attendee codes pay xp, and who can see them.
- How a run club works, from the start code to Discussions.
- How Circles seat people under aliases.
- What the team runs, and what an admin checks.

## Find them

All three start hidden on a new account, unless the setup chat showed them for her. Riya opens **Apps**, opens the **Connection** group, opens **Hidden apps** at its end and taps the eye beside **Party**, **Kreators Run** and **Circles**.

## Step by step: Riya hosts a meetup

1. She opens **Party** and taps **Host a meetup**.
2. Under **What kind** she picks **Meetup**. Party, Workshop, Camp and Kreators Day are run by the team.
3. She fills in **Title** ("Editors'' chai, Koregaon Park"), **What to expect**, **Starts** and **Minutes**.
4. She types a **Venue**. Left empty, it is an online event with an **Online link**.
5. She sets **Seats** to 12. Blank means no limit.
6. She leaves **Price in points** at 0.
7. Under **Who can see it** she picks **Everyone**. The other choices are **Club members** and **People with the link**. For that last one, the link is the invite: no list shows the event, and its page has **Copy invite link**. **Make a new link** asks first, then the old link stops and guests keep their seats.
8. Under **Xp for each guest, optional**, she types 20 in **Xp** and leaves **Your own code** empty for a random one.
9. She taps **Publish event**.

Guests get a reminder a day and an hour before.

## Guests sign up

Arjun opens the event. He ticks **Introduce me to other guests** and taps **RSVP**. A priced event reads **RSVP for** and the points. A full room reads **Join the waitlist**. If a seat opens, the first person waiting gets it and a note. **Cancel my RSVP** gives back any points paid.

## The attendee code

Only the host, events staff and admins ever see the code.

- **When it works:** from thirty minutes before the start to three hours after the end.
- **Who can use it:** only the event''s own guests, once each.
- **How often:** up to three events in any 24 hours per person.
- **The xp:** up to 50. It is fixed once the code opens. The code itself can change any time.

On the event page, Riya''s card shows the code, the xp and "0 of 12 guests claimed it". **Set xp**, **Use it** (her own word, four to twelve letters or digits) and **New random code** change it. At the door she shows the code. Arjun types it in **The host''s code** and taps **Get 20 xp**. A Party claim also checks him in. Riya can also tap **Check in** beside a guest''s name.

## After the event

- **Mark done** closes it. **Cancel event** asks first, then tells everyone.
- **Run it again** opens a date field and **Make the new event**. The xp carries over with a fresh code. Guests do not.
- Guests rate it under **How was it?** and tap **Send feedback**.
- Under **Photos**, the host shares one folder link with **Share the folder**. It must be Google Drive or Photos, Dropbox, iCloud, OneDrive or WeTransfer.
- **Meet other guests** lists those who ticked **List me so other guests can connect with me**. **Connect** sends a friend request.

## Kreators Run

Riya starts a club.

1. She opens **Kreators Run** and taps **Start a club**.
2. She fills in **Name**, **City**, **Pace**, **When and where you usually meet** and **About the club**.
3. Under **Who can find it** she picks **Everyone** or **People with the link**.
4. She taps **Start the club**. She is its host and first member.
5. On the club page she taps **Add a run**, sets **Title**, **Starts**, **Minutes**, **Kilometres** and **Meeting point**, and taps **Add the run**. **Xp for each runner** is 20 unless she sets it, up to 50.

Each run gets a start code only the host sees: six letters and numbers, or a word she picks. A member taps **Enter the start code**, types it in **Log this run**, and adds kilometres and minutes. A logged run pays its xp and 10 points, up to two paid runs a day. Its minutes count as movement in Life. Riya never logs her own run.

The app has four sections: **Clubs**, **My runs**, **Brand collabs** and **Discussions**.

- **My runs:** kilometres over thirty days, a weekly streak, and badges. **Log a run or walk**, at its top, needs no club and no code. It counts as movement in Life and pays nothing.
- **Brand collabs:** posted by events staff or a brand''s own team. Only a host applies, with **Apply with a club**.
- **Discussions:** one per run, for its host, club members and runners who logged it. Open for thirty days after the run. A line can be anonymous.

## Circles

Circles are small weekly tables, run by the team.

1. Riya opens **Circles**, finds this week''s in Pune and taps **Join**.
2. A sheet asks **How will you show up?**: Single (wear something red), Committed (something white) or Rather not say.
3. She taps **Join this week''s circle**. Signups close thirty-six hours before.

Two days before, tables are set from interests that fit. Everyone has an alias and keeps it. The table chat opens a day before, and they agree on the place. At the meetup she types the code on her table page, from thirty minutes before to five hours after the start.

Staff with the Events permission see **Circles you run**. They tap **Open a circle**, fill in **Title**, **City**, **Area (optional)**, **Starts**, **People per table** and **Venue hint**, and can turn on the weekly switch. **Open it** saves it. **Set the tables now** works once three people sign up. A circle''s host sees counts, never names.

> **Pro tip:** set the xp when you make the event. Once the code opens, thirty minutes before the start, the xp is fixed.

> **Result:** Riya hosts a chai meetup with a code at the door, runs on Sundays with a club she started, and sits at a weekly table under an alias.

## What the admin checks

1. **Event hosts:** give **Events** in **Admin**, **People**, under **Permissions**. Events needs the Staff role.
2. **Codes:** **Admin**, **Attendee codes** lists every Party, Run and Circles event with guests, from a week ago on. You can set any xp or code by the same rules. The host is told, and it is audited.
3. **Switches:** in **Flags**, each app''s row sets **On**, **Minimum role**, **Rollout %** and **Overrides**.
4. **An event with guests:** under **Listings**, **Hide** is refused, since people hold seats. A super admin taps **Cancel event** in its row instead. It asks first, gives back every ticket paid in points, and tells each guest and the host.

If a code fails, check the time window and the guest list.

## The bottom line

Events pay only when people show up. Teach hosts to set xp early and show the code at the door. As an admin, give Events to the people who run the big days, and use Attendee codes when a host needs help.', sequence = 16 WHERE id = 'prog-admin-guide-l14' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l14', 'prog-admin-guide', 'Party, Run and Circles: events, codes and meeting people', 'lesson', NULL, 'Riya spends her days at a screen. She wants to meet creators in Pune, and maybe run again. Party, Kreators Run and Circles get people out of the house, and one rule ties them together: the attendee code.

In this lesson you''ll learn:

- How Riya hosts a meetup and checks guests in.
- How attendee codes pay xp, and who can see them.
- How a run club works, from the start code to Discussions.
- How Circles seat people under aliases.
- What the team runs, and what an admin checks.

## Find them

All three start hidden on a new account, unless the setup chat showed them for her. Riya opens **Apps**, opens the **Connection** group, opens **Hidden apps** at its end and taps the eye beside **Party**, **Kreators Run** and **Circles**.

## Step by step: Riya hosts a meetup

1. She opens **Party** and taps **Host a meetup**.
2. Under **What kind** she picks **Meetup**. Party, Workshop, Camp and Kreators Day are run by the team.
3. She fills in **Title** ("Editors'' chai, Koregaon Park"), **What to expect**, **Starts** and **Minutes**.
4. She types a **Venue**. Left empty, it is an online event with an **Online link**.
5. She sets **Seats** to 12. Blank means no limit.
6. She leaves **Price in points** at 0.
7. Under **Who can see it** she picks **Everyone**. The other choices are **Club members** and **People with the link**. For that last one, the link is the invite: no list shows the event, and its page has **Copy invite link**. **Make a new link** asks first, then the old link stops and guests keep their seats.
8. Under **Xp for each guest, optional**, she types 20 in **Xp** and leaves **Your own code** empty for a random one.
9. She taps **Publish event**.

Guests get a reminder a day and an hour before.

## Guests sign up

Arjun opens the event. He ticks **Introduce me to other guests** and taps **RSVP**. A priced event reads **RSVP for** and the points. A full room reads **Join the waitlist**. If a seat opens, the first person waiting gets it and a note. **Cancel my RSVP** gives back any points paid.

## The attendee code

Only the host, events staff and admins ever see the code.

- **When it works:** from thirty minutes before the start to three hours after the end.
- **Who can use it:** only the event''s own guests, once each.
- **How often:** up to three events in any 24 hours per person.
- **The xp:** up to 50. It is fixed once the code opens. The code itself can change any time.

On the event page, Riya''s card shows the code, the xp and "0 of 12 guests claimed it". **Set xp**, **Use it** (her own word, four to twelve letters or digits) and **New random code** change it. At the door she shows the code. Arjun types it in **The host''s code** and taps **Get 20 xp**. A Party claim also checks him in. Riya can also tap **Check in** beside a guest''s name.

## After the event

- **Mark done** closes it. **Cancel event** asks first, then tells everyone.
- **Run it again** opens a date field and **Make the new event**. The xp carries over with a fresh code. Guests do not.
- Guests rate it under **How was it?** and tap **Send feedback**.
- Under **Photos**, the host shares one folder link with **Share the folder**. It must be Google Drive or Photos, Dropbox, iCloud, OneDrive or WeTransfer.
- **Meet other guests** lists those who ticked **List me so other guests can connect with me**. **Connect** sends a friend request.

## Kreators Run

Riya starts a club.

1. She opens **Kreators Run** and taps **Start a club**.
2. She fills in **Name**, **City**, **Pace**, **When and where you usually meet** and **About the club**.
3. Under **Who can find it** she picks **Everyone** or **People with the link**.
4. She taps **Start the club**. She is its host and first member.
5. On the club page she taps **Add a run**, sets **Title**, **Starts**, **Minutes**, **Kilometres** and **Meeting point**, and taps **Add the run**. **Xp for each runner** is 20 unless she sets it, up to 50.

Each run gets a start code only the host sees: six letters and numbers, or a word she picks. A member taps **Enter the start code**, types it in **Log this run**, and adds kilometres and minutes. A logged run pays its xp and 10 points, up to two paid runs a day. Its minutes count as movement in Life. Riya never logs her own run.

The app has four sections: **Clubs**, **My runs**, **Brand collabs** and **Discussions**.

- **My runs:** kilometres over thirty days, a weekly streak, and badges. **Log a run or walk**, at its top, needs no club and no code. It counts as movement in Life and pays nothing.
- **Brand collabs:** posted by events staff or a brand''s own team. Only a host applies, with **Apply with a club**.
- **Discussions:** one per run, for its host, club members and runners who logged it. Open for thirty days after the run. A line can be anonymous.

## Circles

Circles are small weekly tables, run by the team.

1. Riya opens **Circles**, finds this week''s in Pune and taps **Join**.
2. A sheet asks **How will you show up?**: Single (wear something red), Committed (something white) or Rather not say.
3. She taps **Join this week''s circle**. Signups close thirty-six hours before.

Two days before, tables are set from interests that fit. Everyone has an alias and keeps it. The table chat opens a day before, and they agree on the place. At the meetup she types the code on her table page, from thirty minutes before to five hours after the start.

Staff with the Events permission see **Circles you run**. They tap **Open a circle**, fill in **Title**, **City**, **Area (optional)**, **Starts**, **People per table** and **Venue hint**, and can turn on the weekly switch. **Open it** saves it. **Set the tables now** works once three people sign up. A circle''s host sees counts, never names.

> **Pro tip:** set the xp when you make the event. Once the code opens, thirty minutes before the start, the xp is fixed.

> **Result:** Riya hosts a chai meetup with a code at the door, runs on Sundays with a club she started, and sits at a weekly table under an alias.

## What the admin checks

1. **Event hosts:** give **Events** in **Admin**, **People**, under **Permissions**. Events needs the Staff role.
2. **Codes:** **Admin**, **Attendee codes** lists every Party, Run and Circles event with guests, from a week ago on. You can set any xp or code by the same rules. The host is told, and it is audited.
3. **Switches:** in **Flags**, each app''s row sets **On**, **Minimum role**, **Rollout %** and **Overrides**.
4. **An event with guests:** under **Listings**, **Hide** is refused, since people hold seats. A super admin taps **Cancel event** in its row instead. It asks first, gives back every ticket paid in points, and tells each guest and the host.

If a code fails, check the time window and the guest list.

## The bottom line

Events pay only when people show up. Teach hosts to set xp early and show the code at the door. As an admin, give Events to the people who run the big days, and use Attendee codes when a host needs help.', 16, 1);
UPDATE learning_items SET sequence = 17 WHERE id = 'prog-admin-guide-l15' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Shop, Store, Tools and Content: selling and making', body = 'Riya cuts reels that keep people watching, and other creators keep asking how. Here she turns that skill into a course, sells sessions, lists her old camera and plans content for a brand.

In this lesson you''ll learn:

- How Riya makes a product and a course in the Shop.
- How a course moves through Draft, Private, Public and Archived, with invites.
- How coupons, customers and bookings work.
- How the Store, Tools and Content apps help her.
- What an admin can see and change.

## The Shop

The Shop is on for a new account. Its sections are **Overview**, **My page**, **Customers**, **Bookings**, **Content**, **Priority DMs**, **Reviews**, **Audience** and **Auto-DM**. Points work today. Money checkout is in test mode until a payment provider is connected, and a money order is paid only once the provider confirms it.

First, Riya picks her page name under **My page**, so people can find her products.

## Step by step: Riya''s course

1. On **Overview**, she taps **New product**.
2. Under **What are you selling?** she picks **Course**. Other kinds are Download, Membership, Session, Event, Link, Payment link, Bundle, Locked post and Priority DM.
3. She types the **Title**, "Reels that hold", and a **Price in points**. Zero makes it free.
4. She taps **Create draft**. The product page opens.
5. Under **Lessons** she taps **Add lesson**, or **Draft from notes** to turn an outline into draft lessons. Each lesson has text, an optional video link, a drip day and an optional quiz.
6. In the form she can add a money price, up to ₹10,00,000, and set **Who can buy**: **Xp of at least**, **Points of at least** and **Holds the badge**. Empty means anyone. A higher money price is not saved, and the form says why.

## The four states of a course

At the top of the product page, **Who can see it** shows the state. A course has four:

- **Draft:** only Riya can see it. Nobody can buy it yet.
- **Private:** only the people she invites can see it and enrol. It is in no list, search or public page, and never in a bundle.
- **Public:** anyone can find it and enrol.
- **Archived:** hidden from everyone, and nobody new can buy it. Buyers keep what they have.

Every other kind has three: Draft, Live and Archived.

Riya wants three students to test her course first.

1. She taps **Private**.
2. **Invite people** opens. She types an email, @username or friend code and taps **Invite**. Each person gets an inbox note.
3. Later she taps **Public**, or **Publish** while it is a draft.
4. **Remove** takes an invite back, after a sheet asks. Anyone who already enrolled keeps what they have.

When she makes a new version, she taps **Archived** on the old one. **Delete for good** appears in the **More** menu only once it is archived, and asks first. A product someone has bought is never deleted; it stays archived so their order and access stay.

## Coupons, customers and bookings

- **Coupons:** on the product page, type a **Code** like LAUNCH20 and a **% off**, then **Add**. **Remove** asks first. A buyer can also type a team discount code; Riya is still paid the full price.
- **Customers:** each buyer shows by name and @username, never their email. A free download with **Capture the buyer as a lead** makes a lead only when the buyer ticks **Share my email** on its page. Without the tick they still get the download.
- **Sessions:** a Session product sets its length, buffer, notice and how far ahead people can book. Under **Bookings**, **Availability** holds her weekly windows: a day, **From** and **To**, then **Add**. She can block a date or give it its own hours. A request shows with **Confirm**, which takes an optional meeting link, and **Decline**, which asks first.

## The Store

The Store starts hidden on a new account. It has three shelves: new gear picked by the team, pre-owned gear from creators, and kits by budget.

1. Riya taps **Sell something** to list her old camera.
2. She fills in **What is it**, **Category**, **Condition**, **Asking price**, and optional extras like **What comes with it** and picture links.
3. She taps **List it**.
4. A buyer taps her listing, types an amount and taps **Make the offer**.
5. Riya taps **Accept** or **Decline**. A chat opens for the handover.
6. When it is done she taps **Mark as sold**.

The two of them settle the money and the handover; kreators.app takes nothing. **Feature for 7 days · 200 points** puts her listing at the top for a week. She can have up to twenty open listings.

New gear goes out through a partner link, and the card says "Partner link. Kreators may earn a share."

## Tools

Tools is a directory checked by the team. **Get it** goes through a partner link, **Open** goes straight to the tool. Riya taps **Suggest a tool**, fills in **Name**, **Link**, **Category** and **What it is good for**, and sends it. She sees it at once; everyone else sees it after a reviewer checks it.

## Content: the strategist

Riya edits for a chai brand. Content gives her a folder for it.

1. She opens **Content** and taps **New brand**.
2. She fills in **Brand**, **Niche**, **What it is** and **How it sounds**, and taps **Make the folder**.
3. Under **Links** she adds the brand''s site and channels, and ticks **This is a competitor** for rivals.
4. Under **Research** she picks a kind and taps **Run it**.
5. Under **Create** she picks a piece, like Hooks or Four-week calendar, and writes the brief. **Research first** reads unread links before writing.

Eight strategy steps guide the order, from the brand''s voice to a month of posts. Only that folder goes to the model, never her journal or customers.

> **Pro tip:** keep a new course Private for a week with a few invited testers. Fix what confuses them, then make it Public.

> **Result:** Riya has a course her testers finished, sessions people book from her hours, a camera sold to another editor, and a month of posts planned for her client.

## What the admin checks

1. **Every course:** an admin sees and changes every product of every creator, in every state. A change to someone else''s product goes to the audit log.
2. **Store shelves:** staff see **Team actions** on the Store, with **Add a product** and **Make a kit**.
3. **Tools:** a reviewer''s **More** menu on a tool has **Verify**, **Mark as partner link**, **Feature for a week** and **Remove**.
4. **Discount codes:** made under **Admin**, **Discount codes**, which needs the Finance permission.
5. **Orders:** **Admin**, **Orders** shows each order with a timeline and a refund.
6. **Switches:** in **Flags**, each app''s row sets **On**, **Minimum role**, **Rollout %** and **Overrides**.

## The bottom line

The Shop lets a creator start small and grow: draft, test with invites, open to all, archive when done. Teach creators to use Private before Public. As an admin, you can open any course in any state, so use that power to help, and let the audit log show it.', sequence = 18 WHERE id = 'prog-admin-guide-l16' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l16', 'prog-admin-guide', 'Shop, Store, Tools and Content: selling and making', 'lesson', NULL, 'Riya cuts reels that keep people watching, and other creators keep asking how. Here she turns that skill into a course, sells sessions, lists her old camera and plans content for a brand.

In this lesson you''ll learn:

- How Riya makes a product and a course in the Shop.
- How a course moves through Draft, Private, Public and Archived, with invites.
- How coupons, customers and bookings work.
- How the Store, Tools and Content apps help her.
- What an admin can see and change.

## The Shop

The Shop is on for a new account. Its sections are **Overview**, **My page**, **Customers**, **Bookings**, **Content**, **Priority DMs**, **Reviews**, **Audience** and **Auto-DM**. Points work today. Money checkout is in test mode until a payment provider is connected, and a money order is paid only once the provider confirms it.

First, Riya picks her page name under **My page**, so people can find her products.

## Step by step: Riya''s course

1. On **Overview**, she taps **New product**.
2. Under **What are you selling?** she picks **Course**. Other kinds are Download, Membership, Session, Event, Link, Payment link, Bundle, Locked post and Priority DM.
3. She types the **Title**, "Reels that hold", and a **Price in points**. Zero makes it free.
4. She taps **Create draft**. The product page opens.
5. Under **Lessons** she taps **Add lesson**, or **Draft from notes** to turn an outline into draft lessons. Each lesson has text, an optional video link, a drip day and an optional quiz.
6. In the form she can add a money price, up to ₹10,00,000, and set **Who can buy**: **Xp of at least**, **Points of at least** and **Holds the badge**. Empty means anyone. A higher money price is not saved, and the form says why.

## The four states of a course

At the top of the product page, **Who can see it** shows the state. A course has four:

- **Draft:** only Riya can see it. Nobody can buy it yet.
- **Private:** only the people she invites can see it and enrol. It is in no list, search or public page, and never in a bundle.
- **Public:** anyone can find it and enrol.
- **Archived:** hidden from everyone, and nobody new can buy it. Buyers keep what they have.

Every other kind has three: Draft, Live and Archived.

Riya wants three students to test her course first.

1. She taps **Private**.
2. **Invite people** opens. She types an email, @username or friend code and taps **Invite**. Each person gets an inbox note.
3. Later she taps **Public**, or **Publish** while it is a draft.
4. **Remove** takes an invite back, after a sheet asks. Anyone who already enrolled keeps what they have.

When she makes a new version, she taps **Archived** on the old one. **Delete for good** appears in the **More** menu only once it is archived, and asks first. A product someone has bought is never deleted; it stays archived so their order and access stay.

## Coupons, customers and bookings

- **Coupons:** on the product page, type a **Code** like LAUNCH20 and a **% off**, then **Add**. **Remove** asks first. A buyer can also type a team discount code; Riya is still paid the full price.
- **Customers:** each buyer shows by name and @username, never their email. A free download with **Capture the buyer as a lead** makes a lead only when the buyer ticks **Share my email** on its page. Without the tick they still get the download.
- **Sessions:** a Session product sets its length, buffer, notice and how far ahead people can book. Under **Bookings**, **Availability** holds her weekly windows: a day, **From** and **To**, then **Add**. She can block a date or give it its own hours. A request shows with **Confirm**, which takes an optional meeting link, and **Decline**, which asks first.

## The Store

The Store starts hidden on a new account. It has three shelves: new gear picked by the team, pre-owned gear from creators, and kits by budget.

1. Riya taps **Sell something** to list her old camera.
2. She fills in **What is it**, **Category**, **Condition**, **Asking price**, and optional extras like **What comes with it** and picture links.
3. She taps **List it**.
4. A buyer taps her listing, types an amount and taps **Make the offer**.
5. Riya taps **Accept** or **Decline**. A chat opens for the handover.
6. When it is done she taps **Mark as sold**.

The two of them settle the money and the handover; kreators.app takes nothing. **Feature for 7 days · 200 points** puts her listing at the top for a week. She can have up to twenty open listings.

New gear goes out through a partner link, and the card says "Partner link. Kreators may earn a share."

## Tools

Tools is a directory checked by the team. **Get it** goes through a partner link, **Open** goes straight to the tool. Riya taps **Suggest a tool**, fills in **Name**, **Link**, **Category** and **What it is good for**, and sends it. She sees it at once; everyone else sees it after a reviewer checks it.

## Content: the strategist

Riya edits for a chai brand. Content gives her a folder for it.

1. She opens **Content** and taps **New brand**.
2. She fills in **Brand**, **Niche**, **What it is** and **How it sounds**, and taps **Make the folder**.
3. Under **Links** she adds the brand''s site and channels, and ticks **This is a competitor** for rivals.
4. Under **Research** she picks a kind and taps **Run it**.
5. Under **Create** she picks a piece, like Hooks or Four-week calendar, and writes the brief. **Research first** reads unread links before writing.

Eight strategy steps guide the order, from the brand''s voice to a month of posts. Only that folder goes to the model, never her journal or customers.

> **Pro tip:** keep a new course Private for a week with a few invited testers. Fix what confuses them, then make it Public.

> **Result:** Riya has a course her testers finished, sessions people book from her hours, a camera sold to another editor, and a month of posts planned for her client.

## What the admin checks

1. **Every course:** an admin sees and changes every product of every creator, in every state. A change to someone else''s product goes to the audit log.
2. **Store shelves:** staff see **Team actions** on the Store, with **Add a product** and **Make a kit**.
3. **Tools:** a reviewer''s **More** menu on a tool has **Verify**, **Mark as partner link**, **Feature for a week** and **Remove**.
4. **Discount codes:** made under **Admin**, **Discount codes**, which needs the Finance permission.
5. **Orders:** **Admin**, **Orders** shows each order with a timeline and a refund.
6. **Switches:** in **Flags**, each app''s row sets **On**, **Minimum role**, **Rollout %** and **Overrides**.

## The bottom line

The Shop lets a creator start small and grow: draft, test with invites, open to all, archive when done. Teach creators to use Private before Public. As an admin, you can open any course in any state, so use that power to help, and let the audit log show it.', 18, 1);
UPDATE learning_items SET sequence = 19 WHERE id = 'prog-admin-guide-l17' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 20 WHERE id = 'prog-admin-guide-l18' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 21 WHERE id = 'prog-admin-guide-l19' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET sequence = 22 WHERE id = 'prog-admin-guide-l20' AND program_id = 'prog-admin-guide';
UPDATE learning_items SET module_title = 'Admin: People', body = 'Riya has been on the app for a few months. She helps new editors in Community, and the team wants her to give feedback in the editing program. That means a new job, maybe a badge and a plan. All of it happens in one place: Admin, People.

In this lesson you''ll learn:

- How to open Admin and find a person.
- What roles and permissions are, and how to give them.
- How to give xp, points, honors and badges.
- How to set what a person sees, start a plan and delete an account, and what happens to one nobody uses.
- How to connect two people, and how invites and the waitlist work.

## Open Admin

Admin is in the Operations group, which only the team sees.

1. Open the Apps tab and open the Operations group.
2. Tap **Admin**.
3. Signed in as an admin, no key is needed. The cover says so.

The sections are tabs: **People, Connect people, Invites, Listings, Redemptions, Orders, KYC, Life coaches, Flags, Discount codes, Attendee codes, Agency templates, Audit, Webhooks and Ops**. The row shows what fits, and **All** lists the rest.

Who is an admin? The founders'' email addresses are set on the server. Signing up or in with one of them gives the admin role, and that is written to the audit log.

## Find Riya

1. On the **People** tab, type her name, email, page or id in the search box.
2. Tap **Search**.
3. The table lists who matched. Sort by any column, filter, or page through.

You can change **Role** and **Plan** right in the row. Picking Admin in the row asks first, since an admin can change roles, delete accounts and switch apps for everyone. Tap the row itself to open her panel.

## Roles and permissions

There are three roles:

- **Creator:** learns, works, connects and sells. Every new account is one.
- **Staff:** runs parts of the app, as far as their permissions go.
- **Admin:** everything, including roles, permissions and which features exist.

A permission is a job someone is trusted with. There are ten: **Talent manager, Cohort manager, Event host, Finance, Moderator, Support, Reviewer, Mentor, Life coach and Inviter.**

- **A creator can hold four:** Mentor, Life coach, Moderator and Inviter. The rest need the Staff role.
- **An admin holds all but Life coach.** Life coach is always given on purpose.
- **Only an admin changes a role,** and never their own.

## Give Riya a job

The team wants Riya to give feedback on assignments, and to help as a guide in Community.

1. Open her panel.
2. Under **Permissions**, tap **Mentor**. It turns on at once.
3. Tap **Moderator** too. Anyone with it is a guide in Community.
4. To take one away, tap it again. A sheet asks first.

Riya keeps the Creator role. She now gets the mentor tools in School and the guide tools in Community. The Manage screen is for staff only, so it stays closed to her.

## Give xp, points, honors and badges

Riya ran a free editing workshop, so the team thanks her.

1. Under **Honors**, pick one from the list, add a note if you like, and tap **Grant**. Tap an honor she holds to take it away; a sheet asks first.
2. Under **Points**, type an amount and tap **Add**.
3. Under **XP**, type an amount and tap **Add**. A minus number takes xp away, but never below zero.
4. Under **Badges given by hand**, pick a badge and tap **Give**.

A badge you gave shows on her profile and counts for unlocks and the leaderboard. Taking it away never touches a badge she earned herself.

## Start a plan or add credits

Payments are not live yet, so plans start here.

1. Under **Plan and credits**, pick a plan and the number of days.
2. Tap **Start**.
3. To add extra credits, type a number and tap **Add credits**, with a short reason.

## What does this person see?

1. Tap **What does this person see?** at the foot of her panel.
2. Every app is listed as a tick row.
3. Untick an app to block it for her. Tick it to allow it.
4. **Reset** removes what you set, and the usual rules decide again.

A struck-through app is one she is not allowed. A line under it says why: blocked for her, needs a higher role, not rolled out to her yet, or switched off for everyone. Locked apps cannot be blocked, and the server refuses it too.

This only decides what she may use. She still hides and unhides her own apps.

## Change many people at once

Tick several rows. The buttons that appear are **Make creator, Make staff, Make admin, Make life coach, Start Pro and End plan**. The ones that take power away ask first, and so does Make admin.

## Connect two people

Riya''s friend Kabir wants a life coach, and the team knows one who fits. Connect people, right after People, is where the team joins two people.

1. Open **Connect people**. Under **Kind of connection**, pick one: a life coach and a student, an Agency team member, a private School program, a private Shop course, a Club manager, a cohort manager, a brand team member, or two friends.
2. Find each person by email, @username, friend code or id. A small card shows their picture, name and @username, never their email or phone.
3. Pick **Ask them** or, where the kind allows it, **Link now**. Link now needs a line under **Why they are linked now**, kept only in the audit log.
4. Tap **Send this connection**.

Each kind runs the app''s own steps. A coach''s student says yes or no on their Profile tab. Two friends are both asked there, and become friends only when both say yes; nobody is told who said no. An Agency member answers in their inbox and sees nothing until the owner gives them access. A program or course invite shows the price, and nothing is bought for them. A Club manager is named at once, and the member is told. A cohort manager is named at once too, with a reason, and the new and the old manager are told. A brand team member says yes or no on their Profile tab, and joins only with a yes.

**Connections the team made** lists every one with its state: Asked, Connected, Said no or Ended. **Withdraw** takes back an ask, and **End** ends a link; both ask first. On People, the link icon in a row opens that person''s **Connections**, with **Connect to someone** to start from them.

A connection pays each side 10 xp when it comes true, but never the person who made it, and never a manager named to a job: a Club manager link pays the member only. An invite to a place its sender made or owns pays nobody, as the place''s own invite never did. Each pair pays once for a kind and a place, so one ended and made again pays nothing more, even after an erase.

Staff use it too, from **Manage**, then **Connect people**, but only for the jobs they hold. Cohorts covers School programs, Shop courses and cohort managers. Reviewer covers Club managers, Talent manager covers brand teams, and Moderator covers friends. A staff member sees only those kinds in the form and in the list. A coach and a student, and an Agency team, stay with admins.

Each place keeps its own rule there. Staff invite only to the private programs they made and the private courses they own; a creator''s is theirs and an admin''s. Staff end only what staff made. A row an admin made says so, and only an admin ends it, takes it back or changes it, here or on the place''s own page. On a place that is their own, a maker keeps that power.

## Invites and the waitlist

While **Invite only** is on, a new account needs an invite code. Signing in, and the founders'' own addresses, never need one. There are two ways in.

1. **The waitlist:** someone with no code leaves a name and email. Open **Invites**, find them under **Waitlist** and tap **Approve**. They get a code by email, and the code and its link show in place, with **Copy link** and **Copy code**, in case mail is not set up. **Decline**, tapped twice, sends nothing.
2. **Invite codes:** tap **Make codes**, pick **How many**, add a label for who they are for, and pick how long they stay open. Share each one as a link or as the code.

Each code works for one account, once, and an account uses one code at most. **Take it back** stops a code nobody has used; it asks first. The list shows who made each code and, once used, who joined with it.

Staff, and anyone you give the **Inviter** permission, make codes from **Invite people** on their own Profile tab. The person who joins is credited to whoever made the code, like an affiliate link. Once that person has used the app on three different days, ticking a task or checking in on Daily, the maker earns xp and points, unless the maker is an admin.

Turning **Invite only** off opens sign-up to everyone, so it asks first. Turning it on is one tap.

## Delete an account

Say Riya made a second account to test her page, and asks you to remove it.

1. Search for that account.
2. Tap the bin icon at the end of its row.
3. A sheet asks "Delete" and the name. Tap **Yes, delete it**, or **Keep this account**.

What is private goes. Their events, runs and sessions still to come are cancelled, and whoever was coming is told. Money records and what others rely on stay under "Deleted member", without their name. A buyer with a session or a paid question still open is told to write to the team under Help, and nothing refunds by itself, so you refund it from **Orders**. It cannot be undone. If a delete stops partway, ask again: nothing happens twice. An admin account, and your own, can never be deleted here.

Riya''s own **Delete my account**, **Erase everything** and **Export my data** on her Profile tab ask for her password first. Your delete from People does not, since its sheet asks you instead.

### An account nobody uses

An account nobody opens for a year closes by itself. After eleven months, the person gets a note, and an email if they have one, saying it closes in a month. An account with an email closes only once that email has really gone out. So while mail is not set up, only accounts kept on a device close this way.

At a year it closes. Its page is not open to others, and it leaves the boards. For thirty days, signing in opens it again with nothing lost. One kept on a device opens again from that device, with **Open my account again**. After that it is deleted the same way as here, with a line in the data requests that names nobody. Staff, admins and anyone on a paid plan still running are never closed.

## What an admin checks

- **The audit log:** every role, permission, honor, badge, xp, plan, connection, invite and delete is written to the **Audit** tab, with the before and after. So is each of a member''s tables you open or download.
- **Role changes are watched:** every admin''s inbox hears about role changes.
- **Never shown:** the panel never shows anyone''s journal, wellbeing or Discover answers. Their Finance shows only through **Tables**, below.
- **Their tables:** **Tables** on a row opens that member''s tables, read only, with your own session, never the admin key. It never opens the journal, gratitude or a body and mind table, and never a deleted member. It never lists a table that holds other people''s details either, such as their buyers, guests, clients, chats, Agency, Discover or the Companion: those are theirs and AI chat''s alone. The tables sit in the same groups as the Apps page, and a table shows only while its app is on for them. Each table you open or download is written to the audit log, and their export lists when. Open one only when you need to, such as to answer their question.
- **Only the member changes them:** your view has no **Edit** and no remove, only Copy and CSV, and the same holds for a coach and AI chat. The member ticks a row in **All tables** and taps **Edit**, or the button beside it in the app''s own word, such as **Delete** or **Withdraw**. A small thing asks for a second tap, and several rows, money, history or someone''s access ask in a sheet. Records such as xp, points, orders and badges stay greyed, with the reason. If a member says a big clean-up stopped, it hit the hour''s limit: the screen says how many were done, and the rest stay ticked for another try later.

> **Pro tip:** give a permission, not a role, wherever you can. A creator with Moderator is a guide, and nothing else about their account changes.

> **Result:** Riya is now a mentor and a guide, has a thank-you badge, and sees the apps the team meant her to see.

## The bottom line

People is where you give jobs and thanks. Search, tap the row, and use the panel. Give the smallest power that does the job, and trust the audit log to keep a record of each change.', sequence = 23 WHERE id = 'prog-admin-guide-l21' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l21', 'prog-admin-guide', 'Admin: People', 'lesson', NULL, 'Riya has been on the app for a few months. She helps new editors in Community, and the team wants her to give feedback in the editing program. That means a new job, maybe a badge and a plan. All of it happens in one place: Admin, People.

In this lesson you''ll learn:

- How to open Admin and find a person.
- What roles and permissions are, and how to give them.
- How to give xp, points, honors and badges.
- How to set what a person sees, start a plan and delete an account, and what happens to one nobody uses.
- How to connect two people, and how invites and the waitlist work.

## Open Admin

Admin is in the Operations group, which only the team sees.

1. Open the Apps tab and open the Operations group.
2. Tap **Admin**.
3. Signed in as an admin, no key is needed. The cover says so.

The sections are tabs: **People, Connect people, Invites, Listings, Redemptions, Orders, KYC, Life coaches, Flags, Discount codes, Attendee codes, Agency templates, Audit, Webhooks and Ops**. The row shows what fits, and **All** lists the rest.

Who is an admin? The founders'' email addresses are set on the server. Signing up or in with one of them gives the admin role, and that is written to the audit log.

## Find Riya

1. On the **People** tab, type her name, email, page or id in the search box.
2. Tap **Search**.
3. The table lists who matched. Sort by any column, filter, or page through.

You can change **Role** and **Plan** right in the row. Picking Admin in the row asks first, since an admin can change roles, delete accounts and switch apps for everyone. Tap the row itself to open her panel.

## Roles and permissions

There are three roles:

- **Creator:** learns, works, connects and sells. Every new account is one.
- **Staff:** runs parts of the app, as far as their permissions go.
- **Admin:** everything, including roles, permissions and which features exist.

A permission is a job someone is trusted with. There are ten: **Talent manager, Cohort manager, Event host, Finance, Moderator, Support, Reviewer, Mentor, Life coach and Inviter.**

- **A creator can hold four:** Mentor, Life coach, Moderator and Inviter. The rest need the Staff role.
- **An admin holds all but Life coach.** Life coach is always given on purpose.
- **Only an admin changes a role,** and never their own.

## Give Riya a job

The team wants Riya to give feedback on assignments, and to help as a guide in Community.

1. Open her panel.
2. Under **Permissions**, tap **Mentor**. It turns on at once.
3. Tap **Moderator** too. Anyone with it is a guide in Community.
4. To take one away, tap it again. A sheet asks first.

Riya keeps the Creator role. She now gets the mentor tools in School and the guide tools in Community. The Manage screen is for staff only, so it stays closed to her.

## Give xp, points, honors and badges

Riya ran a free editing workshop, so the team thanks her.

1. Under **Honors**, pick one from the list, add a note if you like, and tap **Grant**. Tap an honor she holds to take it away; a sheet asks first.
2. Under **Points**, type an amount and tap **Add**.
3. Under **XP**, type an amount and tap **Add**. A minus number takes xp away, but never below zero.
4. Under **Badges given by hand**, pick a badge and tap **Give**.

A badge you gave shows on her profile and counts for unlocks and the leaderboard. Taking it away never touches a badge she earned herself.

## Start a plan or add credits

Payments are not live yet, so plans start here.

1. Under **Plan and credits**, pick a plan and the number of days.
2. Tap **Start**.
3. To add extra credits, type a number and tap **Add credits**, with a short reason.

## What does this person see?

1. Tap **What does this person see?** at the foot of her panel.
2. Every app is listed as a tick row.
3. Untick an app to block it for her. Tick it to allow it.
4. **Reset** removes what you set, and the usual rules decide again.

A struck-through app is one she is not allowed. A line under it says why: blocked for her, needs a higher role, not rolled out to her yet, or switched off for everyone. Locked apps cannot be blocked, and the server refuses it too.

This only decides what she may use. She still hides and unhides her own apps.

## Change many people at once

Tick several rows. The buttons that appear are **Make creator, Make staff, Make admin, Make life coach, Start Pro and End plan**. The ones that take power away ask first, and so does Make admin.

## Connect two people

Riya''s friend Kabir wants a life coach, and the team knows one who fits. Connect people, right after People, is where the team joins two people.

1. Open **Connect people**. Under **Kind of connection**, pick one: a life coach and a student, an Agency team member, a private School program, a private Shop course, a Club manager, a cohort manager, a brand team member, or two friends.
2. Find each person by email, @username, friend code or id. A small card shows their picture, name and @username, never their email or phone.
3. Pick **Ask them** or, where the kind allows it, **Link now**. Link now needs a line under **Why they are linked now**, kept only in the audit log.
4. Tap **Send this connection**.

Each kind runs the app''s own steps. A coach''s student says yes or no on their Profile tab. Two friends are both asked there, and become friends only when both say yes; nobody is told who said no. An Agency member answers in their inbox and sees nothing until the owner gives them access. A program or course invite shows the price, and nothing is bought for them. A Club manager is named at once, and the member is told. A cohort manager is named at once too, with a reason, and the new and the old manager are told. A brand team member says yes or no on their Profile tab, and joins only with a yes.

**Connections the team made** lists every one with its state: Asked, Connected, Said no or Ended. **Withdraw** takes back an ask, and **End** ends a link; both ask first. On People, the link icon in a row opens that person''s **Connections**, with **Connect to someone** to start from them.

A connection pays each side 10 xp when it comes true, but never the person who made it, and never a manager named to a job: a Club manager link pays the member only. An invite to a place its sender made or owns pays nobody, as the place''s own invite never did. Each pair pays once for a kind and a place, so one ended and made again pays nothing more, even after an erase.

Staff use it too, from **Manage**, then **Connect people**, but only for the jobs they hold. Cohorts covers School programs, Shop courses and cohort managers. Reviewer covers Club managers, Talent manager covers brand teams, and Moderator covers friends. A staff member sees only those kinds in the form and in the list. A coach and a student, and an Agency team, stay with admins.

Each place keeps its own rule there. Staff invite only to the private programs they made and the private courses they own; a creator''s is theirs and an admin''s. Staff end only what staff made. A row an admin made says so, and only an admin ends it, takes it back or changes it, here or on the place''s own page. On a place that is their own, a maker keeps that power.

## Invites and the waitlist

While **Invite only** is on, a new account needs an invite code. Signing in, and the founders'' own addresses, never need one. There are two ways in.

1. **The waitlist:** someone with no code leaves a name and email. Open **Invites**, find them under **Waitlist** and tap **Approve**. They get a code by email, and the code and its link show in place, with **Copy link** and **Copy code**, in case mail is not set up. **Decline**, tapped twice, sends nothing.
2. **Invite codes:** tap **Make codes**, pick **How many**, add a label for who they are for, and pick how long they stay open. Share each one as a link or as the code.

Each code works for one account, once, and an account uses one code at most. **Take it back** stops a code nobody has used; it asks first. The list shows who made each code and, once used, who joined with it.

Staff, and anyone you give the **Inviter** permission, make codes from **Invite people** on their own Profile tab. The person who joins is credited to whoever made the code, like an affiliate link. Once that person has used the app on three different days, ticking a task or checking in on Daily, the maker earns xp and points, unless the maker is an admin.

Turning **Invite only** off opens sign-up to everyone, so it asks first. Turning it on is one tap.

## Delete an account

Say Riya made a second account to test her page, and asks you to remove it.

1. Search for that account.
2. Tap the bin icon at the end of its row.
3. A sheet asks "Delete" and the name. Tap **Yes, delete it**, or **Keep this account**.

What is private goes. Their events, runs and sessions still to come are cancelled, and whoever was coming is told. Money records and what others rely on stay under "Deleted member", without their name. A buyer with a session or a paid question still open is told to write to the team under Help, and nothing refunds by itself, so you refund it from **Orders**. It cannot be undone. If a delete stops partway, ask again: nothing happens twice. An admin account, and your own, can never be deleted here.

Riya''s own **Delete my account**, **Erase everything** and **Export my data** on her Profile tab ask for her password first. Your delete from People does not, since its sheet asks you instead.

### An account nobody uses

An account nobody opens for a year closes by itself. After eleven months, the person gets a note, and an email if they have one, saying it closes in a month. An account with an email closes only once that email has really gone out. So while mail is not set up, only accounts kept on a device close this way.

At a year it closes. Its page is not open to others, and it leaves the boards. For thirty days, signing in opens it again with nothing lost. One kept on a device opens again from that device, with **Open my account again**. After that it is deleted the same way as here, with a line in the data requests that names nobody. Staff, admins and anyone on a paid plan still running are never closed.

## What an admin checks

- **The audit log:** every role, permission, honor, badge, xp, plan, connection, invite and delete is written to the **Audit** tab, with the before and after. So is each of a member''s tables you open or download.
- **Role changes are watched:** every admin''s inbox hears about role changes.
- **Never shown:** the panel never shows anyone''s journal, wellbeing or Discover answers. Their Finance shows only through **Tables**, below.
- **Their tables:** **Tables** on a row opens that member''s tables, read only, with your own session, never the admin key. It never opens the journal, gratitude or a body and mind table, and never a deleted member. It never lists a table that holds other people''s details either, such as their buyers, guests, clients, chats, Agency, Discover or the Companion: those are theirs and AI chat''s alone. The tables sit in the same groups as the Apps page, and a table shows only while its app is on for them. Each table you open or download is written to the audit log, and their export lists when. Open one only when you need to, such as to answer their question.
- **Only the member changes them:** your view has no **Edit** and no remove, only Copy and CSV, and the same holds for a coach and AI chat. The member ticks a row in **All tables** and taps **Edit**, or the button beside it in the app''s own word, such as **Delete** or **Withdraw**. A small thing asks for a second tap, and several rows, money, history or someone''s access ask in a sheet. Records such as xp, points, orders and badges stay greyed, with the reason. If a member says a big clean-up stopped, it hit the hour''s limit: the screen says how many were done, and the rest stay ticked for another try later.

> **Pro tip:** give a permission, not a role, wherever you can. A creator with Moderator is a guide, and nothing else about their account changes.

> **Result:** Riya is now a mentor and a guide, has a thank-you badge, and sees the apps the team meant her to see.

## The bottom line

People is where you give jobs and thanks. Search, tap the row, and use the panel. Give the smallest power that does the job, and trust the audit log to keep a record of each change.', 23, 1);
UPDATE learning_items SET module_title = 'Admin: the queues', body = 'Riya now sells a short editing course, reserved a Kreators tee with her points, wants her payouts and hosts a meet-up for editors. Each of those lands in a queue the team works through. This lesson walks one week of Riya''s life through every queue.

In this lesson you''ll learn:

- Where each queue lives and what each button does.
- Which ones ask first, and which cannot be undone.
- Where the help queue and Community tools sit outside Admin.

## Where the queues are

Most queues are tabs in Admin: **Listings, Redemptions, Orders, KYC, Life coaches, Discount codes, Attendee codes, Agency templates and Webhooks.** Every list is a table you can sort, search, filter and page through. Tick rows to act on many at once.

Staff without the Admin role use **Manage** instead. **Your queues** shows a tile for each permission they hold, with how many are waiting.

## Listings

Listings are what the public site shows on Explore and each feature page.

1. On the **Listings** tab, the buttons start with **New**: New event, New program, New tool and so on.
2. Make one, then turn **Live** on in its row to publish it.
3. Turn **Featured** on to lift it to the top.
4. Tick several and use **Publish, Hide, Feature or Unfeature**.

A Party event with guests cannot be hidden, since people hold seats. A super admin''s row shows **Cancel event** instead. It asks first, gives back every ticket paid in points, and tells each guest and the host.

Brands make their own campaigns public from Army, so there is no New campaign here.

## Redemptions

Riya spends points on a Kreators tee. Gear stays a reservation until a drop ships, and her points are held until then.

1. Open **Redemptions**. The tab shows how many wait.
2. When the tee ships, tick her row and tap **Mark fulfilled**. A sheet asks first, since a fulfilled reward cannot be cancelled or refunded here.
3. If it cannot ship, tap **Cancel and refund**. A sheet asks first, and her points go back.

Card games are not here. They unlock at once when redeemed.

## Orders and refunds

A buyer of Riya''s course asks for their money back.

1. Open **Orders** and search by order, payment, buyer or page.
2. Tap the row to see its timeline and the provider''s events.
3. Type a **Refund reason**.
4. Tap **Refund in full**. The sheet says the amount and asks again: **Yes, refund it** or **Keep the order**.

A refund cannot be undone. A money order becomes paid only after the payment provider''s signed message arrives. The **Webhooks** tab lists every one of those messages, and **Replay** runs one again.

## KYC

Riya wants payouts, so she fills **Payout details** on her Shop''s Customers screen.

1. Open **KYC**. Only the last digits of her PAN and bank account are stored.
2. Check that the bank account and PAN match her legal name.
3. If she should hear why, type a line under **Note to them** first.
4. Tap **Approve**, or **Reject**, which asks first.

She sees the note beside her payout details.

## Discount codes

Riya''s course launch gets a code from the team.

1. Open **Discount codes** and tap **Make a code**.
2. Under **What it takes off**, pick a percent or an amount.
3. Under **Where it works**, pick the places, like Shop products. Use **Only one item** to tie it to her course.
4. Set **Times it can be used**, **Times per person**, **First day** and **Last day**.
5. Add a **Note for the team** and tap **Make the code**.

The platform pays the discount, so Riya still gets her full price. A code''s word and worth never change; a new deal is a new code. **Switch off** stops one at once.

## Attendee codes

Riya hosts a Party meet-up. Guests claim xp with a code.

1. Open **Attendee codes**. It lists Party, Run and Circles events with guests, soonest first.
2. Set the **Xp each**, up to 50, until the code opens thirty minutes before the start.
3. Set a **Code**, or tick rows and tap **New random codes**.

Only the event''s own guests can use the code, once each. The host is told about your change.

## Life coaches

Riya''s friend asks to become a life coach.

1. Open **Life coaches**. **Asked to be a life coach** lists the asks.
2. Tick a row and tap **Make life coach**, or **Say no**.
3. Under **Life coaches**, **Take the badge** ends every link of theirs, tells their students and closes their invite link.
4. **Every link** lists them all, with **End**.

To link a coach and a student, use **Connect people** (see Admin: People). It offers **Ask them** or **Link now**. Link now only if the student already agreed.

Making someone a life coach also switches Coaching on for them. **Link now** starts with Patterns off, since the student never saw that switch. A student who says yes sees all six and picks. A student can have up to three coaches.

## Agency templates

These are house templates every Agency user can copy. A super admin saves one from their own paper with **Save as house template**. It never carries who it was for, and carries business details only when **Include my business details** is on. Turn **Active** off to retire one.

## The help queue

Help requests sit on the **Help** screen, under **Open tickets**, for anyone with the Support permission. Each ticket has **Send reply**. A report about a Bond chat also shows the chat''s recent lines under **For the team only**, deleted ones from the last thirty days among them.

Help is open on the public site too, so a visitor can read its questions and words before they join.

## Community tools

Guides are anyone with the Moderator permission. On Community:

- **For guides** has the switch **Hold a new member''s first post until a guide says okay**. A held post waits with **Say okay**.
- A post''s More menu has **Pin** (up to three a topic), **Hide** and **Mute**.
- Hide and Mute ask first. You can only mute someone of a lower rank.

## What an admin checks

- **The Audit tab:** who changed what, with the before and after.
- **Ops:** funnels counted from the app''s own tables, and the **Email outbox**.

> **Pro tip:** clear Redemptions and KYC first each week. Those are the queues where a real person is waiting on points or money.

> **Result:** Riya''s tee ships, her refund is fair, her payouts are checked and her meet-up pays its guests.

## The bottom line

Each queue has one job and plain buttons. Anything that takes back money, points or power asks first, and every change lands in the audit log.', sequence = 24 WHERE id = 'prog-admin-guide-l22' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l22', 'prog-admin-guide', 'Admin: the queues', 'lesson', NULL, 'Riya now sells a short editing course, reserved a Kreators tee with her points, wants her payouts and hosts a meet-up for editors. Each of those lands in a queue the team works through. This lesson walks one week of Riya''s life through every queue.

In this lesson you''ll learn:

- Where each queue lives and what each button does.
- Which ones ask first, and which cannot be undone.
- Where the help queue and Community tools sit outside Admin.

## Where the queues are

Most queues are tabs in Admin: **Listings, Redemptions, Orders, KYC, Life coaches, Discount codes, Attendee codes, Agency templates and Webhooks.** Every list is a table you can sort, search, filter and page through. Tick rows to act on many at once.

Staff without the Admin role use **Manage** instead. **Your queues** shows a tile for each permission they hold, with how many are waiting.

## Listings

Listings are what the public site shows on Explore and each feature page.

1. On the **Listings** tab, the buttons start with **New**: New event, New program, New tool and so on.
2. Make one, then turn **Live** on in its row to publish it.
3. Turn **Featured** on to lift it to the top.
4. Tick several and use **Publish, Hide, Feature or Unfeature**.

A Party event with guests cannot be hidden, since people hold seats. A super admin''s row shows **Cancel event** instead. It asks first, gives back every ticket paid in points, and tells each guest and the host.

Brands make their own campaigns public from Army, so there is no New campaign here.

## Redemptions

Riya spends points on a Kreators tee. Gear stays a reservation until a drop ships, and her points are held until then.

1. Open **Redemptions**. The tab shows how many wait.
2. When the tee ships, tick her row and tap **Mark fulfilled**. A sheet asks first, since a fulfilled reward cannot be cancelled or refunded here.
3. If it cannot ship, tap **Cancel and refund**. A sheet asks first, and her points go back.

Card games are not here. They unlock at once when redeemed.

## Orders and refunds

A buyer of Riya''s course asks for their money back.

1. Open **Orders** and search by order, payment, buyer or page.
2. Tap the row to see its timeline and the provider''s events.
3. Type a **Refund reason**.
4. Tap **Refund in full**. The sheet says the amount and asks again: **Yes, refund it** or **Keep the order**.

A refund cannot be undone. A money order becomes paid only after the payment provider''s signed message arrives. The **Webhooks** tab lists every one of those messages, and **Replay** runs one again.

## KYC

Riya wants payouts, so she fills **Payout details** on her Shop''s Customers screen.

1. Open **KYC**. Only the last digits of her PAN and bank account are stored.
2. Check that the bank account and PAN match her legal name.
3. If she should hear why, type a line under **Note to them** first.
4. Tap **Approve**, or **Reject**, which asks first.

She sees the note beside her payout details.

## Discount codes

Riya''s course launch gets a code from the team.

1. Open **Discount codes** and tap **Make a code**.
2. Under **What it takes off**, pick a percent or an amount.
3. Under **Where it works**, pick the places, like Shop products. Use **Only one item** to tie it to her course.
4. Set **Times it can be used**, **Times per person**, **First day** and **Last day**.
5. Add a **Note for the team** and tap **Make the code**.

The platform pays the discount, so Riya still gets her full price. A code''s word and worth never change; a new deal is a new code. **Switch off** stops one at once.

## Attendee codes

Riya hosts a Party meet-up. Guests claim xp with a code.

1. Open **Attendee codes**. It lists Party, Run and Circles events with guests, soonest first.
2. Set the **Xp each**, up to 50, until the code opens thirty minutes before the start.
3. Set a **Code**, or tick rows and tap **New random codes**.

Only the event''s own guests can use the code, once each. The host is told about your change.

## Life coaches

Riya''s friend asks to become a life coach.

1. Open **Life coaches**. **Asked to be a life coach** lists the asks.
2. Tick a row and tap **Make life coach**, or **Say no**.
3. Under **Life coaches**, **Take the badge** ends every link of theirs, tells their students and closes their invite link.
4. **Every link** lists them all, with **End**.

To link a coach and a student, use **Connect people** (see Admin: People). It offers **Ask them** or **Link now**. Link now only if the student already agreed.

Making someone a life coach also switches Coaching on for them. **Link now** starts with Patterns off, since the student never saw that switch. A student who says yes sees all six and picks. A student can have up to three coaches.

## Agency templates

These are house templates every Agency user can copy. A super admin saves one from their own paper with **Save as house template**. It never carries who it was for, and carries business details only when **Include my business details** is on. Turn **Active** off to retire one.

## The help queue

Help requests sit on the **Help** screen, under **Open tickets**, for anyone with the Support permission. Each ticket has **Send reply**. A report about a Bond chat also shows the chat''s recent lines under **For the team only**, deleted ones from the last thirty days among them.

Help is open on the public site too, so a visitor can read its questions and words before they join.

## Community tools

Guides are anyone with the Moderator permission. On Community:

- **For guides** has the switch **Hold a new member''s first post until a guide says okay**. A held post waits with **Say okay**.
- A post''s More menu has **Pin** (up to three a topic), **Hide** and **Mute**.
- Hide and Mute ask first. You can only mute someone of a lower rank.

## What an admin checks

- **The Audit tab:** who changed what, with the before and after.
- **Ops:** funnels counted from the app''s own tables, and the **Email outbox**.

> **Pro tip:** clear Redemptions and KYC first each week. Those are the queues where a real person is waiting on points or money.

> **Result:** Riya''s tee ships, her refund is fair, her payouts are checked and her meet-up pays its guests.

## The bottom line

Each queue has one job and plain buttons. Anything that takes back money, points or power asks first, and every change lands in the audit log.', 24, 1);
UPDATE learning_items SET module_title = 'Running the platform', body = 'Riya never sees most of what keeps the app running. She sees an app appear, a page that loads, and a privacy card that asks once. Behind that, the team decides what is live, watches for trouble and keeps her data where it belongs.

In this lesson you''ll learn:

- How to switch an app on for everyone, a share of people or one person.
- How to read Dev Tools, the build map and the Logs.
- Your duties for privacy: the privacy card, data requests and the Grievance Officer.
- What must never reach staff.

## Feature flags

Every app is a module with a switch the team controls. A person''s own Hide and Show is only a preference. If the team switches an app off, the server refuses it, not only the screen.

1. Open Admin and the **Flags** tab. The heading is **Feature flags**.
2. Each app is a row: **Module, Group, On, Minimum role, Rollout % and Overrides**.
3. Turn **On** off to hide an app for everyone. A sheet asks first; turning it back on is one tap.
4. Set **Minimum role** so only staff or admins can open it.
5. Set **Rollout %** to show it to a steady share of people.

A change takes a few seconds to reach everyone.

## Try an app with Riya first

Say the team wants to test Run with a small group before everyone gets it.

1. Set Run''s **Rollout %** to 10.
2. Tap **Add override** on Run''s row.
3. Under **For**, pick **One person (user id)** and paste Riya''s id.
4. Set **Force on**, add **Expires in days** if it should end, and a **Reason**.
5. Tap **Save override**.

The **Overrides** list shows every one, with **Remove**. **For** can also be **A role** or **A brand (organization id)**. In People, **What does this person see?** writes the same kind of override for one person in one tap.

## Dev Tools

Dev Tools is in the Operations group. Staff and admins can open it. It never shows journals or wellbeing.

- **People in numbers:** every account that is not deleted.
- **Growth funnel:** the accounts made in each of the last eight weeks, and how far they went: an email, setup, an event or an invite, a first task, three days of use and the strategy session''s contract. Counts only, from what the app already keeps.
- **People per app:** how many have each app on.
- **Games, Discover and Agency:** counts only, never names, answers or amounts.
- **Daily and the ways in:** open bottlenecks by kind, own time blocks, people who came through an event and are not set up, and new QR codes.
- **Life coaches and School:** coach links by state, invite links, links the team made, programs by state, lesson resources and cohort talk.
- **What the team did:** in the last 30 days, people connected by kind and what was given by hand.
- **Invites:** whether Invite only is on, codes made, used, open, taken back and ended, how many joined with one this week and finished setup, and the waitlist by state.
- **The log, last 24 hours:** changes, refused requests and errors, counted.
- **People:** accounts, newest first. Only an admin changes a role from a row''s menu, and a sheet asks first.
- **Change log:** at the very end, for a super admin only. It lists every change made to the app, why, how it was checked and how to undo it. Its tiles count Completed, Tried, not kept, Needs approval, Outside tools and Not built yet, and each tile filters the list. Tap a row to read the whole entry.

## The build map

The **Build map** at the foot of Dev Tools shows the state of every part of the app.

- **Green** is built and checked.
- **Yellow** needs a key.
- **Orange** is test mode, or not tried live.
- **Dashed** is not built.

**Where things live** lists the files to open when something needs changing. Read the map before you promise anyone a feature.

## Logs

Only a super admin opens Logs, because the lines name people.

1. On Dev Tools, tap **Logs** at the top.
2. Search a path, message or name.
3. Pick **Every line, Errors, Refused or Changes**.
4. Pick a person, or **Everyone**, and an area.

Lines are kept for thirty days. A line never holds what someone wrote. The journal, wellbeing, Fitness, the Companion, Discover and the assistant only ever leave a bare error line, with no person and no path.

## Alerts in your inbox

Every admin''s inbox hears about bursts of failed sign-ins, too many requests, server errors and role changes, under the **Team** tab. Each kind comes at most once an hour. Each new note also goes out as one private email, with counts only. Until mail is set up on the server, the note says the inbox is the only alert. A copyright notice from the public site lands there too.

The shared admin key has a limit of its own: ten tries in ten minutes from one address. Past that, even the right key waits. A signed-in admin is never counted.

## The privacy card

A visitor and a new member see a small card called **Your privacy**. It asks once about three things: the tracked-link cookie, videos from YouTube and Vimeo, and marketing email.

- **All three start off.** **Reject all** and **Accept all** are equal, side by side.
- **Choose for each** opens the three switches.
- **Riya changes them any time** on the Profile tab, under **Privacy choices**. The footer''s **Privacy choices** button brings the card back.

If a browser sends Global Privacy Control, the tracked-link cookie is never set, even after an earlier yes. Marketing email goes only with a recorded yes.

## Data requests

Riya owns her data. On the Profile tab, **Your data** holds **Export my data**, **Erase everything** and **Delete my account**.

- **Each one asks first** in a sheet, and for her password when the account has one.
- **A year unused:** an account nobody opens for a year closes, and is deleted thirty days later unless the person comes back. Admin: People says how.
- **Each request is logged without a name.** Those rows are kept for three years.
- **You never do it for her by hand.** If she writes in, point her to that row. Deleting an account from Admin, People is the same delete.

## The Grievance Officer

India''s privacy law asks for a named person to take complaints. The business''s details, the Grievance Officer''s name and email among them, are set on the server by whoever deploys the app. They are never typed into the code.

1. Open the public **Contact** page.
2. Check that the Grievance Officer''s name and email show.
3. If a field says "not set yet", ask whoever deploys to set it before launch.

The privacy card points questions to that officer. Never state a reply time unless the business sets one. Never claim a certification, a compliance label or an uptime number in any copy.

## What never reaches staff

- **The journal and wellbeing:** never to brands, staff, the leaderboard or Club selection.
- **Discover answers and results:** only the owner sees them.
- **The Companion''s chats:** private to the person.
- **The Finance app:** private to the person, but a super admin can read its tables from Admin, **People**, **Tables**, read only, with each one in the audit log.
- **Fitness and supplements:** private to the person.
- **Agency clients, fees and notes:** owner only.
- **A life coach:** sees only what the student switched on: the six parts, and whole tables one by one, read only. The journal and supplements reach a coach only that way.
- **Tables with other people''s details:** buyers, guests, leads, clients, applicants, chats, friends and follows, coach notes, the inbox, Agency, Discover and the Companion. Only the person and AI chat on a model that keeps nothing read them, never a coach or staff, not even a super admin. In her orders and certificates, the seller''s name shows only to Riya.

> **Pro tip:** before you switch an app on for everyone, look at its card on the build map. If it says it needs a key, set the key first.

> **Result:** Riya gets new apps when they are ready, her choices stick, and her private things stay private.

## The bottom line

Flags decide what is live. Dev Tools and Logs show what is happening. Privacy is a duty, not a setting: check the Contact page, let people manage their own data, and never look where staff do not belong.', sequence = 25 WHERE id = 'prog-admin-guide-l23' AND program_id = 'prog-admin-guide';
INSERT OR IGNORE INTO learning_items (id, program_id, module_title, content_type, content_ref, body, sequence, published) VALUES ('prog-admin-guide-l23', 'prog-admin-guide', 'Running the platform', 'lesson', NULL, 'Riya never sees most of what keeps the app running. She sees an app appear, a page that loads, and a privacy card that asks once. Behind that, the team decides what is live, watches for trouble and keeps her data where it belongs.

In this lesson you''ll learn:

- How to switch an app on for everyone, a share of people or one person.
- How to read Dev Tools, the build map and the Logs.
- Your duties for privacy: the privacy card, data requests and the Grievance Officer.
- What must never reach staff.

## Feature flags

Every app is a module with a switch the team controls. A person''s own Hide and Show is only a preference. If the team switches an app off, the server refuses it, not only the screen.

1. Open Admin and the **Flags** tab. The heading is **Feature flags**.
2. Each app is a row: **Module, Group, On, Minimum role, Rollout % and Overrides**.
3. Turn **On** off to hide an app for everyone. A sheet asks first; turning it back on is one tap.
4. Set **Minimum role** so only staff or admins can open it.
5. Set **Rollout %** to show it to a steady share of people.

A change takes a few seconds to reach everyone.

## Try an app with Riya first

Say the team wants to test Run with a small group before everyone gets it.

1. Set Run''s **Rollout %** to 10.
2. Tap **Add override** on Run''s row.
3. Under **For**, pick **One person (user id)** and paste Riya''s id.
4. Set **Force on**, add **Expires in days** if it should end, and a **Reason**.
5. Tap **Save override**.

The **Overrides** list shows every one, with **Remove**. **For** can also be **A role** or **A brand (organization id)**. In People, **What does this person see?** writes the same kind of override for one person in one tap.

## Dev Tools

Dev Tools is in the Operations group. Staff and admins can open it. It never shows journals or wellbeing.

- **People in numbers:** every account that is not deleted.
- **Growth funnel:** the accounts made in each of the last eight weeks, and how far they went: an email, setup, an event or an invite, a first task, three days of use and the strategy session''s contract. Counts only, from what the app already keeps.
- **People per app:** how many have each app on.
- **Games, Discover and Agency:** counts only, never names, answers or amounts.
- **Daily and the ways in:** open bottlenecks by kind, own time blocks, people who came through an event and are not set up, and new QR codes.
- **Life coaches and School:** coach links by state, invite links, links the team made, programs by state, lesson resources and cohort talk.
- **What the team did:** in the last 30 days, people connected by kind and what was given by hand.
- **Invites:** whether Invite only is on, codes made, used, open, taken back and ended, how many joined with one this week and finished setup, and the waitlist by state.
- **The log, last 24 hours:** changes, refused requests and errors, counted.
- **People:** accounts, newest first. Only an admin changes a role from a row''s menu, and a sheet asks first.
- **Change log:** at the very end, for a super admin only. It lists every change made to the app, why, how it was checked and how to undo it. Its tiles count Completed, Tried, not kept, Needs approval, Outside tools and Not built yet, and each tile filters the list. Tap a row to read the whole entry.

## The build map

The **Build map** at the foot of Dev Tools shows the state of every part of the app.

- **Green** is built and checked.
- **Yellow** needs a key.
- **Orange** is test mode, or not tried live.
- **Dashed** is not built.

**Where things live** lists the files to open when something needs changing. Read the map before you promise anyone a feature.

## Logs

Only a super admin opens Logs, because the lines name people.

1. On Dev Tools, tap **Logs** at the top.
2. Search a path, message or name.
3. Pick **Every line, Errors, Refused or Changes**.
4. Pick a person, or **Everyone**, and an area.

Lines are kept for thirty days. A line never holds what someone wrote. The journal, wellbeing, Fitness, the Companion, Discover and the assistant only ever leave a bare error line, with no person and no path.

## Alerts in your inbox

Every admin''s inbox hears about bursts of failed sign-ins, too many requests, server errors and role changes, under the **Team** tab. Each kind comes at most once an hour. Each new note also goes out as one private email, with counts only. Until mail is set up on the server, the note says the inbox is the only alert. A copyright notice from the public site lands there too.

The shared admin key has a limit of its own: ten tries in ten minutes from one address. Past that, even the right key waits. A signed-in admin is never counted.

## The privacy card

A visitor and a new member see a small card called **Your privacy**. It asks once about three things: the tracked-link cookie, videos from YouTube and Vimeo, and marketing email.

- **All three start off.** **Reject all** and **Accept all** are equal, side by side.
- **Choose for each** opens the three switches.
- **Riya changes them any time** on the Profile tab, under **Privacy choices**. The footer''s **Privacy choices** button brings the card back.

If a browser sends Global Privacy Control, the tracked-link cookie is never set, even after an earlier yes. Marketing email goes only with a recorded yes.

## Data requests

Riya owns her data. On the Profile tab, **Your data** holds **Export my data**, **Erase everything** and **Delete my account**.

- **Each one asks first** in a sheet, and for her password when the account has one.
- **A year unused:** an account nobody opens for a year closes, and is deleted thirty days later unless the person comes back. Admin: People says how.
- **Each request is logged without a name.** Those rows are kept for three years.
- **You never do it for her by hand.** If she writes in, point her to that row. Deleting an account from Admin, People is the same delete.

## The Grievance Officer

India''s privacy law asks for a named person to take complaints. The business''s details, the Grievance Officer''s name and email among them, are set on the server by whoever deploys the app. They are never typed into the code.

1. Open the public **Contact** page.
2. Check that the Grievance Officer''s name and email show.
3. If a field says "not set yet", ask whoever deploys to set it before launch.

The privacy card points questions to that officer. Never state a reply time unless the business sets one. Never claim a certification, a compliance label or an uptime number in any copy.

## What never reaches staff

- **The journal and wellbeing:** never to brands, staff, the leaderboard or Club selection.
- **Discover answers and results:** only the owner sees them.
- **The Companion''s chats:** private to the person.
- **The Finance app:** private to the person, but a super admin can read its tables from Admin, **People**, **Tables**, read only, with each one in the audit log.
- **Fitness and supplements:** private to the person.
- **Agency clients, fees and notes:** owner only.
- **A life coach:** sees only what the student switched on: the six parts, and whole tables one by one, read only. The journal and supplements reach a coach only that way.
- **Tables with other people''s details:** buyers, guests, leads, clients, applicants, chats, friends and follows, coach notes, the inbox, Agency, Discover and the Companion. Only the person and AI chat on a model that keeps nothing read them, never a coach or staff, not even a super admin. In her orders and certificates, the seller''s name shows only to Riya.

> **Pro tip:** before you switch an app on for everyone, look at its card on the build map. If it says it needs a key, set the key first.

> **Result:** Riya gets new apps when they are ready, her choices stick, and her private things stay private.

## The bottom line

Flags decide what is live. Dev Tools and Logs show what is happening. Privacy is a duty, not a setting: check the Contact page, let people manage their own data, and never look where staff do not belong.', 25, 1);
