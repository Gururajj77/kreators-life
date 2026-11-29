# kreators.app in Google Play and the App Store

General information, not legal advice. Store rules change often: re-read every store-policy line below in the store's own text on the
day you act on it. This page decides nothing. It lists what is ready, what the founder still has to choose, and the steps, so the work
can start when he says so.

The plan it assumes is the simplest one the code allows: the store apps show the live site, https://kreators.app, and nothing is
bundled inside them. Section 7 says why.

## 1. What is ready

- [x] A web app manifest (`apps/web/vite.config.ts`): name kreators.app, `start_url` `/today`, `scope` `/`, `display` `standalone`,
  icons at 192 and 512, a maskable 512 and a monochrome 512, drawn from the logo (2026-11-29, see section 3).
- [x] A service worker (vite-plugin-pwa, Workbox) that keeps the app's first screen, the fonts and each screen's code once it has
  been opened on the device (`workbox` in `vite.config.ts` says which), so the app and the screens already opened work offline; the
  data still needs the network. It never answers `/api/`, `/go/`, `/out/`, `/.well-known/` or the crawler files with the
  app shell (`navigateFallbackDenylist`).
- [x] An offline launch with nothing kept shows "Could not reach the server." with Try again, never a blank page (`Shell` in
  `apps/web/src/App.tsx`).
- [x] A signed-out launch lands on sign-in with `next=/today`, and signing in goes back there (`toSignIn` in App.tsx).
- [x] Account deletion inside the app: the Profile tab, Account, Your data (`apps/web/src/screens/You.tsx`, `#account-heading`), with
  the export beside it. The privacy policy names the same place ("Profile, Account", `apps/web/src/site/policyText.ts`).
- [x] Nobody under 18 gets an account (`MIN_AGE` in shared, checked at sign-up).
- [x] Anyone can block anyone (`POST /bond/block`), and a guide can hide a post or a reply.
- [x] The pages a store listing asks for: `/privacy`, `/terms`, `/refunds` and `/contact`.
- [x] No web push and no notification permission prompt: notes live in the app's own Inbox.
- [x] Nothing is sold with money while `PAYMENTS_LIVE` is false (shared `assistant.ts`): plans, top-ups and the live call say plainly
  that nothing was charged.

## 2. Open decisions for the founder

Questions only. Each answer changes the steps after it.

- [ ] Android first, as a Trusted Web Activity (a store app that is Chrome showing the site), or both stores at once, or neither yet?
- [ ] iOS: a wrapper app (a small native app with a web view showing the site), or Add to Home Screen only for now?
- [ ] What is sold inside the store apps: nothing (plans, top-ups, paid products, paid programs and the live call hidden in store
  builds), store billing for digital items, or something else? And how should the site know it is inside a store app?
- [x] The app icon's mark: the logo's own "k" and seven-colour dot (2026-11-29, the founder: "fix it to new logo"; section 3).
- [ ] The bar and splash colours (the manifest keeps the light page's #eceffd for both; section 3).
- [ ] A reviewer account and an invite code for it: who makes it, who keeps the password.
- [ ] The Android package name and the iOS bundle ID. Both are for ever: an app cannot change them after the first upload.
- [ ] Which developer accounts: a personal one or one for the business (a business account usually needs a D-U-N-S number), and in
  which name (the same as `BUSINESS_NAME`).
- [ ] Which countries the store apps are offered in.

## 3. Web work first

What the site should do well before a store reviewer opens it. Several came from the 2026-11 whole-site pass; check each one landed.

- [ ] Android Back closes the newest popup before it leaves the page (a `CloseWatcher` in `lib/useDialogFocus.ts`).
- [ ] The manifest has an `id` (`/today`, so installs made before keep their identity), `categories` and `shortcuts` to Daily, Home
  and Pillars.
- [ ] A tap made while offline says so instead of hanging, and a dropped connection reads in plain words, never "Failed to fetch".
- [ ] A screen that fails to download twice says what to do in words that fit an installed app (it has no reload button).
- [ ] "Use my position" says when location is refused, times out or is missing.
- [ ] Left and right safe areas on wide pages, so nothing runs under a notch on a phone held sideways.
- [ ] iPhone zoom when a small form control gets focus (a decision: a viewport change on iOS only, or 16px controls on iOS only).
- [x] The icon set (2026-11-29): `node scripts/icons/build.mjs` draws every icon from the logo itself, BrandMark's compact "k" and its
  seven-colour dot in the self-hosted Google Sans Flex, rendered in Chrome, every colour read from the tokens in `app.css`: `any` icons
  at 192 and 512 (a rounded slate tile), a maskable 512 with the whole mark inside the centre 80% circle, a monochrome 512 (white on
  clear, for Android's themed icons), a 180 touch icon with no transparency, `favicon.ico` (16, 32 and 48) with PNGs at 16 and 32, and
  `icon-1024.png` with no transparency for a store listing (in `public/`, never in the manifest or the precache). The tile is
  `--color-ink-fixed`, the app's dark slate, so one icon reads on a light and a dark home screen. Run it again after a token changes.
  The share card (`og.png`, 1200 by 630) carries the new mark too: `scripts/icons.sh` draws it from the 512 icon and the wordmark
  (`scripts/icons/og.mjs`, under 300 kB so WhatsApp shows it; 2026-11-29).
- [ ] The bar and splash colours match the page in both themes, and a chosen theme shows from the first paint.
- [x] `/.well-known/assetlinks.json` (Android) and `/.well-known/apple-app-site-association` (iOS) are built, and appear the moment
  their values are set (2026-11-29): the build writes them from four values (section 3a), and writes nothing while those are unset.
  `/.well-known/*` now runs the Worker first (the dotfile rule `"/.*"` in `wrangler.jsonc`, `wellKnown` in `apps/api/src/index.ts`): a file there is handed on
  as it is, the iOS one as `application/json` (it has no extension), and an address with no file answers a real 404, never the app
  shell. The smoke section "Site: not found, public help, well-known" checks both. Neither value is a secret.

### 3a. The asset links: which values, where, and how to check them

The values do not exist until the store accounts and apps do (section 2). Never type a guess: a wrong value makes the store app show
the browser bar (Android) or open links in Safari (iOS), and the build stops on a value that is not the right shape.

| Value | What it is | Where to find it |
| --- | --- | --- |
| `ANDROID_PACKAGE_NAME` | The Android app's package name, such as `app.example.twa` | The one chosen in Bubblewrap (`twa-manifest.json`, `packageId`); it can never change after the first upload |
| `ANDROID_CERT_SHA256` | The SHA-256 fingerprint of each key that signs the app, comma between them | Play Console, the app, Test and release, App integrity, App signing: "App signing key certificate", SHA-256. Add the "Upload key certificate" SHA-256 too while test builds are installed straight from the machine |
| `APPLE_TEAM_ID` | The Apple developer team, ten capital letters and digits | developer.apple.com, Account, Membership details, Team ID |
| `IOS_BUNDLE_ID` | The iOS wrapper's bundle identifier, such as `app.example.ios` | Xcode, the app target, Signing and Capabilities, Bundle Identifier; it can never change after the first upload |

Each pair goes together (both or neither). A fingerprint may be written with colons, as Play Console shows it, or as 64 hex digits.

Where: in the environment of the build that deploys, the same place `SITE_URL` goes. Today the deploy is `pnpm deploy` on the
founder's machine, so the values go in front of it, for example
`ANDROID_PACKAGE_NAME=… ANDROID_CERT_SHA256=… APPLE_TEAM_ID=… IOS_BUNDLE_ID=… pnpm deploy` (or exported in the shell first). They are
read by `scripts/seo/build-static.mjs`, which runs after `vite build`, and never by the Worker, so `pnpm cf:secret` is not the place.
Every later deploy needs them too, or the files go away with the next build.

What the build writes:
- `assetlinks.json`: one statement, `delegate_permission/common.handle_all_urls`, for `android_app` with the package name and every
  fingerprint.
- `apple-app-site-association`: `applinks` for `TEAMID.BUNDLEID` over every page except `/api/*`, `/go/*` and `/out/*` (so tracked
  and partner links still leave the app), and `webcredentials` for the same app, so saved passwords work in it.

How to check, after the deploy:
- `curl -i https://kreators.app/.well-known/assetlinks.json` answers 200 with `content-type: application/json` and the values above;
  with no values set it answers 404.
- Google's Digital Asset Links statement list tester (Google's own page, searched on the day) says the site and the package match.
- `curl -i https://kreators.app/.well-known/apple-app-site-association` answers 200 with `content-type: application/json`.
- Apple reads the file through its own cache, which can take a day: `https://app-site-association.cdn-apple.com/a/v1/kreators.app`
  shows what Apple has. On a test iPhone, a long press on a kreators.app link in Notes offers "Open in" the app.
- [ ] Screenshots for each listing, taken from a real account after real use (never mocked, nothing private on screen), at the sizes
  each store asks for on the day. Once they exist they can also go in the manifest's `screenshots`.

## 4. Google Play steps

- [ ] Make a Play Console developer account. A new personal account must run a closed test before it can publish to production:
  check the current number of testers and days in Play's own help on the day.
- [ ] Build the app with Bubblewrap on the founder's own machine, outside this repo. It reads the live manifest. Keep the package name
  and the upload keystore for ever, with a backup, and never in git.
- [ ] Switch on location delegation in Bubblewrap's settings, so "Use my position" asks through Android.
- [ ] Upload the first build to internal testing.
- [ ] With Play App Signing, Google holds the key that signs what people install. Copy that key's SHA-256 from Play Console (App
  integrity) into `ANDROID_CERT_SHA256`, with the upload key's too if test builds are installed straight from the machine, and set
  `ANDROID_PACKAGE_NAME` beside it (section 3a). Deploy the site.
- [ ] Check the file with Google's Digital Asset Links statement list tester.
- [ ] Install from internal testing and confirm there is no address bar. A failed asset link shows the browser bar at the top.
- [ ] Test on a phone: Back on a sheet and on a page, an offline launch, sign-in and sign-out, Print on an invoice, a CSV download
  from All tables, Share on My QR code, Use my position, the assistant's panel, the theme switch.
- [ ] The listing: name, short and full description (plain words, no claim the app cannot back), icon, feature picture, screenshots.
- [ ] Content rating questionnaire: people talk to each other, posts can be anonymous, the app is for 18 and over.
- [ ] Target audience: 18 and over, to match `MIN_AGE`.
- [ ] Data safety form, filled from `/privacy`, `RETENTION` and `SUBPROCESSORS` (section 6).
- [ ] App access: the reviewer account's email and password, and a line saying no invite code is needed once the account exists.
- [ ] Account deletion: Play asks for a web address where a person can ask to delete their account. Check whether `/privacy` (which
  says "Delete your account from Profile, Account") is enough or a page of its own is needed.
- [ ] Check which other declarations Play asks for on the day (for example health features, given Fitness, Mood, Sleep and Stress, and
  financial features, given Finance and invoices).
- [ ] Closed test, then production.

## 5. App Store steps

- [ ] Join the Apple Developer Program.
- [ ] A wrapper project in its own repo (never in this one) that loads https://kreators.app.
- [ ] `WKAppBoundDomains` in the app's Info.plist, listing kreators.app. Without it a web view runs no service worker, so nothing works
  offline.
- [ ] The location usage string (`NSLocationWhenInUseUsageDescription`), in plain words: the purpose the
  button already gives, nearby matching, and only when the person taps Use my position.
- [ ] Native handling for what a web view does not do by itself: print, saving a file, links that open a new tab, and possibly share
  (section 7).
- [ ] Associated domains (`applinks:` and `webcredentials:` for kreators.app) in the wrapper's entitlements. The site's side is built:
  set `APPLE_TEAM_ID` and `IOS_BUNDLE_ID` for the deploy (section 3a) and the file leaves `/api/*`, `/go/*` and `/out/*` out of the app
  links, so tracked links and partner links still leave the app.
- [ ] A privacy manifest (`PrivacyInfo.xcprivacy`) in the wrapper, and the App Privacy answers, filled from `/privacy`, `RETENTION`
  and `SUBPROCESSORS` (section 6).
- [ ] The encryption question: the app uses HTTPS only; check how that is answered on the day.
- [ ] Review notes: the reviewer account, what to tap first, that the app is for 18 and over, and where account deletion is.
- [ ] TestFlight, then review.

## 6. Policy facts to recheck

Each line is a summary from general knowledge. Read the store's own text before acting on it.

- [ ] Digital goods and services used inside the app (plans, credits and top-ups, courses, downloads, memberships, locked posts,
  paid programs, online events) fall under each store's own billing. The assistant's credits and the plans are digital.
- [ ] Physical goods and services used outside the app (Rewards gear, partner links in the Store, pre-owned gear settled between two
  people, an event in a real place) can usually be paid for another way.
- [ ] One-to-one services between two people in real time (a session, the live call) have their own rule on Apple; check whether
  Sessions, Priority DMs and the live call fit it.
- [ ] India has had a billing choice programme on Play; check whether it is open to this app and what it costs on the day.
- [ ] Rules on linking out to buy have changed in some storefronts (the US among them); check each country the app is offered in.
- [ ] While `PAYMENTS_LIVE` is false nothing is sold with money. Decide what the store apps show on `/plans`, the Shop and the live
  call before payments go live (section 2).
- [ ] The team's discount codes are not store offer codes and do not apply to store purchases.
- [ ] Apple can refuse an app that is only a website in a frame (its minimum-functionality rule). The app does far more than a
  website, but expect the question and answer it in the review notes.
- [ ] Apple asks for one more sign-in choice that keeps data private (Sign in with Apple is one) only when an app offers another
  company's sign-in. kreators.app has email and password only; recheck.
- [ ] Both stores ask for account deletion inside the app (ready, section 1) and Play also for a web address (section 4).
- [ ] Both stores ask for a way to report content and block people where people write to each other. The code has Report and Block
  on lines in Community and Bond channels, run discussions and cohort discussions, Block on Community posts and replies and on the
  people listed in Bond, and the list of blocks under Bond. Report was not found on Community posts and replies, and neither Report
  nor Block on event conversations, anonymous Bond chats, circle tables or the Store's chat: check those before review (a help
  message is the fallback today).
- [ ] The privacy answers list only what `/privacy`, `RETENTION` (shared `legal.ts`) and `SUBPROCESSORS` say, never a guess. Kinds to
  check against them: name, email and phone; date of birth; the city typed, and a position rounded to about 100 m only when the person
  taps Use my position; what people write (posts, chats, the journal); health and fitness (mood, sleep, stress, movement, eating,
  supplements); money entered in Finance, orders and invoices; payments (card and bank details go to Razorpay, never to us); the app's
  own log and errors; the tracked-link cookie, and whether it counts as tracking under each store's meaning of the word.

## 7. The platform seam

The API refuses a write whose Origin is not the site itself (`originAllowed` in `apps/api/src/headers.ts`, used in
`apps/api/src/index.ts`), and there is no CORS. Bundled files run on another origin (such as `capacitor://localhost`), so they could
not sign in or save anything. A store app must load https://kreators.app.

A Trusted Web Activity is Chrome, so it needs nothing for any call below, apart from location delegation. It also shares Chrome's
storage for the site, so someone signed in on Chrome is signed in in the app, on one of their four devices (`MAX_DEVICES`). A web
view in an iOS wrapper keeps its own storage, so signing in there takes one more of the three.

| What | Where in the code | Android (TWA) | iOS (web view wrapper) |
| --- | --- | --- | --- |
| Print and Save as PDF | `lib/printDoc.ts` (`window.print`), invoices, agreements, documents, the month calendar | Works | Needs native handling: a message from the page that opens the system print sheet |
| Download a file (a Blob and an anchor) | `lib/api.ts` (`downloadCsv`), `lib/tablesApi.ts` (CSV), `screens/You.tsx` (the export) | Works | Needs native handling of downloads, then the share sheet or Files |
| A link that opens a new tab | `window.open` in `screens/AgencyClient.tsx`, `components/ClientLink.tsx`, `components/TeamLink.tsx`; `target="_blank"` links in about twenty files; `/go/` and `/out/` | Works (another site opens in a Chrome tab) | Needs native handling: open in the system browser or an in-app Safari view |
| Location | `screens/Profile.tsx`, `screens/VibeCheck.tsx` (`getCurrentPosition`) | Location delegation | The usage string; test both prompts |
| Share | `components/FriendQr.tsx` (`navigator.share`, shown only when present) | Works | Check on a device; Copy link always works |
| Copy | `lib/clipboard.ts` | Works | Works after a tap; check |
| Vibrate | `components/fx/haptics.ts`, `components/FocusRounds.tsx` | Works | Not in iOS; the code skips it |
| Keep the screen awake | `components/FocusRounds.tsx` (`wakeLock`) | Works | Check; the code skips it when missing |
| Full screen | `components/FocusRounds.tsx`, `screens/CardTable.tsx` | Works | Not on iPhone; focus mode still works without it |
| Spoken cues and sounds | `lib/sound.ts` (`speechSynthesis`), `lib/audioCore.ts` | Works after a tap | Works after a tap; sound may stop when the app goes to the background |
| Payment | `lib/razorpay.ts` (Razorpay's script and frames) | Works; store billing rules apply (section 6) | Check its pop-up windows and UPI app links; store billing rules apply |
| Email and phone links | `mailto:` and `tel:` links | Works | Works |

## 8. Releases

- A web deploy (`pnpm deploy`) reaches both store apps at once, with no new store submission: the apps show the live site, and the
  service worker takes the new build on the next launch.
- Only a change to the native part goes back through review: the package or bundle, the icon and splash baked into the app, the
  asset links or associated domains, location, Bubblewrap's or the wrapper's settings.
- Play raises the Android level an app must target from time to time: rebuild and upload with Bubblewrap when it does.
- Recheck each store's rule on changes that reach an app without review before a large change to what the app does.

## 9. Open items

- [ ] The founder's answers to section 2.
- [ ] The web work in section 3.
- [ ] Report and Block on every place people write to each other (section 6).
- [ ] Developer accounts made.
- [ ] Reviewer account and invite code made, setup done, password kept safe.
- [ ] Android: Bubblewrap build, keystore backed up, `assetlinks.json` live and tested, internal test, closed test, listing, forms.
- [ ] iOS: wrapper project, app-bound domains, native print, downloads, new tabs and share, associated domains, privacy answers,
  TestFlight, review.
- [ ] A line in docs/DECISIONS.md for each answer and each store launch.
