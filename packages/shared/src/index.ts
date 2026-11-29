// kreators.app — shared domain model (used by both the web app and the API).
// This file is only the barrel: every name lives in a file of its own domain, listed here in load order (a file comes after
// the files it reads at load time). The extensions stay on, so Node (the smoke scripts load this straight from TypeScript)
// follows them. A new name goes in its domain's file; a new file gets a line here.
export * from './core.ts';
export * from './pillars.ts';
export * from './rewards.ts';
export * from './work.ts';
export * from './community.ts';
export * from './dates.ts';
export * from './api.ts';
export * from './events.ts';
export * from './eventJoin.ts';
export * from './runTalk.ts';
export * from './cohortTalk.ts';
export * from './store.ts';
export * from './badges.ts';
export * from './tasks.ts';
export * from './dayTypes.ts';
export * from './dayKinds.ts';
export * from './timeBlocks.ts';
export * from './periods.ts';
export * from './reviewPrompts.ts';
export * from './leaderboard.ts';
export * from './roles.ts';
export * from './modules.ts';
// studio.ts (MAX_DEVICES, MAX_FAQ) and accountLife.ts (SESSION_IDLE_DAYS) import nothing at load time; wellbeing.ts's HELP_FAQ reads them.
export * from './accountLife.ts';
export * from './studio.ts';
export * from './wellbeing.ts';
export * from './profile.ts';
export * from './account.ts';
export * from './session.ts';
export * from './money.ts';
export * from './circles.ts';
export * from './life.ts';
export * from './discounts.ts';
export * from './coaching.ts';
// The glossary (TERMS) is here; How each app works (HOW_TO) is help.ts, the subpath `@kreators/shared/help`, never this barrel.
export * from './terms.ts';
export * from './discover.ts';
export * from './design.ts';
export * from './home.ts';
export * from './setup.ts';
export * from './assistant.ts';
export * from './companion.ts';
export * from './focus.ts';
export * from './lines.ts';
export * from './invoice.ts';
export * from './contract.ts';
export * from './agency.ts';
export * from './agencyPaper.ts';
export * from './agencyTeam.ts';
export * from './legal.ts';
export * from './activity.ts';
export * from './books.ts';
export * from './insightPlaces.ts';
