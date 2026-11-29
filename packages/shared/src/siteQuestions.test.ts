import { describe, expect, it } from 'vitest';
import { DEFAULT_PUBLIC, FOCUS_PRESETS, LIVE_CALL_CENTS, MIN_AGE, PAID_PLANS, PAYMENTS_LIVE, PLAN_CURRENCY, PLANS, money } from './index';
import { FEATURE_PAGE_SLUGS } from './siteMeta';
import { siteQuestions } from './siteQuestions';

const O = 'https://kreators.app';
const all = siteQuestions(O).flatMap((g) => g.questions);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe('the question bank', () => {
  it('answers each question in 40 to 60 words, naming kreators.app as it is written', () => {
    expect(all.length).toBeGreaterThanOrEqual(30);
    for (const x of all) {
      expect(words(x.a), x.q).toBeGreaterThanOrEqual(40);
      expect(words(x.a), x.q).toBeLessThanOrEqual(60);
      expect(`${x.q} ${x.a}`, x.q).toContain('kreators.app');
      for (const t of [x.q, x.a]) {
        expect(t).not.toMatch(/Kreators Life/i);
        expect(t).not.toContain('Kreators.app');
        expect(t).not.toContain('{{');
      }
    }
    expect(new Set(all.map((x) => x.q)).size).toBe(all.length);
  });

  it('says "not on sale" only while payments are off', () => {
    const text = JSON.stringify(all);
    if (PAYMENTS_LIVE) expect(text).not.toMatch(/not on sale|test mode/i);
    else expect(text).toMatch(/not on sale yet/);
  });

  it('reads prices, counts and the age from the code', () => {
    const plan = all.find((x) => x.q.includes('assistant plan cost'));
    for (const k of PAID_PLANS) expect(plan?.a).toContain(money(PLANS[k].priceCents, PLAN_CURRENCY));
    expect(all.find((x) => x.q.includes('live call'))?.a).toContain(money(LIVE_CALL_CENTS, PLAN_CURRENCY));
    expect(all.find((x) => x.q.startsWith('How many apps'))?.a).toContain(`${FEATURE_PAGE_SLUGS.length - 1} apps`);
    expect(all.find((x) => x.q.startsWith('How old'))?.a).toContain(`${MIN_AGE} or older`);
    expect(all.find((x) => x.q.startsWith('How can a brand'))?.a).toContain(`${O}/contact`);
    // The Pomodoro presets come from FOCUS_PRESETS, never typed (2026-11-29).
    const pomodoro = all.find((x) => x.q.includes('Pomodoro'))?.a ?? '';
    for (const p of FOCUS_PRESETS) expect(pomodoro, p.name).toContain(`${p.name} is ${p.focus}`);
    expect(pomodoro).not.toContain('{{');
  });

  it('claims a switch only for parts of the public page that have one', () => {
    // PublicSettings has switches for the page, socials, link blocks, portfolio, products, posts, activity, badges and the two asks;
    // the bio and skills show whenever the page is open (2026-11-29).
    const bio = all.find((x) => x.q.includes('link-in-bio'))?.a ?? '';
    expect(bio).not.toMatch(/each part has its own switch/i);
    expect(bio).toContain('Your links, portfolio and what you sell each have their own switch');
    for (const k of ['showBlocks', 'showPortfolio', 'showProducts'] as const) expect(Object.keys(DEFAULT_PUBLIC)).toContain(k);
    expect(Object.keys(DEFAULT_PUBLIC).some((k) => /bio|skill/i.test(k))).toBe(false);
  });
});
