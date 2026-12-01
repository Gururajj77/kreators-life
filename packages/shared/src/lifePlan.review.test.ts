import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { affirmationFor, DEFAULT_REAL_DAY, idealDayMoves, LIFE_AREA_ORDER, namesInWords, routineFor, type Placement, type RelationshipKey } from './index';
import { areaPriority, areaSuggestions, problemRelationships, type AreaInputs } from './lifePlan';
import { applyAreaHint, areaHints, areasSaid, daysSaid, hintUsed } from './lifePlanCards';

// The fixer's review of step 2 of the life plan (2026-11-29): what each finding broke, held here so it cannot come back. The words a card
// says live in the screens, so a few checks read them as text, as other tests here read a route.

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const SESSION = '../../../apps/web/src/components/session/';
const chat = () => read('../../../apps/web/src/screens/SessionChat.tsx');

describe('the area card: "Put Financial first" moves only Financial', () => {
  it('keeps every other move the person made, and is used while that area is first', () => {
    const hint = areaHints(areaSuggestions({ goals: ['money'] })).find((h) => h.kind === 'order')!;
    expect(hint.action).toBe('Put Financial first');
    expect(hint.area).toBe('financial');
    const moved: AreaInputs = { order: ['physical', 'spiritual', 'mental', 'financial', 'emotional'], struggle: { mental: 4 } };
    const after = applyAreaHint(moved, hint);
    expect(after.order).toEqual(['financial', 'physical', 'spiritual', 'mental', 'emotional']);
    expect(after.struggle).toEqual({ mental: 4 });
    expect(hintUsed(moved, hint)).toBe(false);
    expect(hintUsed(after, hint)).toBe(true);
    // Another order with Financial first still counts as the suggestion used.
    expect(hintUsed({ order: ['financial', 'emotional', 'mental', 'physical', 'spiritual'], struggle: {} }, hint)).toBe(true);
    // With no order yet, the rest follow the one order of the five.
    expect(applyAreaHint({ order: [], struggle: {} }, hint).order).toEqual(['financial', 'physical', 'mental', 'emotional', 'spiritual']);
  });
  it('an order hint that points to several areas still sets the whole order', () => {
    const hint = areaHints(areaSuggestions({ goals: ['earn', 'move'] })).find((h) => h.kind === 'order')!;
    expect(hint.area).toBeUndefined();
    expect(applyAreaHint({ order: ['spiritual', 'mental', 'physical', 'financial', 'emotional'], struggle: {} }, hint).order).toEqual(hint.order);
  });
});

describe('the area card: a list nobody moved is no order', () => {
  it('sends no order until the person moves one or uses the order suggestion', () => {
    const card = read(`${SESSION}AreaCard.tsx`);
    expect(card).toMatch(/order: touched \? \[\.\.\.v\.order\] : \[\]/);
    expect(card).toMatch(/setTouched\(true\)/);
  });
  it('and then no area ranks by "what matters most"', () => {
    const ranks = areaPriority({ order: [], struggle: { mental: 4 } });
    expect(ranks.every((r) => r.mattersAt === null && r.parts.matters === 0)).toBe(true);
    expect(ranks.some((r) => r.reasons.some((x) => /on what matters most/.test(x)))).toBe(false);
    expect(areasSaid({ order: [], struggle: { mental: 4 } })).toBe('Mental is a big struggle.');
  });
  it('a suggestion is not drawn as used before a tap, and the card never uses aria-pressed for one', () => {
    const card = read(`${SESSION}AreaCard.tsx`);
    // An order suggestion once an order was given, a struggle one once tapped (the walk, 2026-11-29: a rating that matched read as used).
    expect(card).toMatch(/h\.kind === 'order' \? touched : tapped\.has\(h\.key\)\) && hintUsed/);
    expect(card).not.toMatch(/aria-pressed=/);
    expect(card).toMatch(/aria-disabled=\{used/);
  });
  it('a rating can go back to Not rated', () => {
    expect(read(`${SESSION}AreaCard.tsx`)).toMatch(/aria-label=\{`Clear \$\{name\(a\)\}, back to not rated`\}/);
  });
});

describe('the rank card says the reason that decided the rank', () => {
  it('leads with the struggle and the map, not "fifth on what matters most"', () => {
    const problems = problemRelationships([{ relationship: 'divine', core: 20, floor: 20, evidence: '' }]);
    const ranks = areaPriority({ order: ['physical', 'financial', 'mental', 'emotional', 'spiritual'], struggle: { spiritual: 5 } }, { problems });
    const spiritual = ranks.find((r) => r.area === 'spiritual')!;
    // 2026-12-01 (the founder: the person's order sticks): a full order is the ranking, so Spiritual stays fifth where they put it; this
    // case pinned it first. Its lead is still the fact that says most about it, and the one tap below still lets the struggle lead the rank.
    expect(spiritual.rank).toBe(5);
    expect(spiritual.reasons[0]).toBe('Fifth on what matters most to you.');
    expect(spiritual.lead).toBe('You rated it the biggest struggle.');
    const tapped = areaPriority({ order: ['physical'], struggle: { spiritual: 5 } }, { problems }).find((r) => r.area === 'spiritual')!;
    expect(tapped.rank).toBe(1);
    expect(tapped.lead).toBe('You rated it the biggest struggle.');
    // The order leads only where it gives the most, and "nothing logged" never leads while another part has a line.
    expect(ranks.find((r) => r.area === 'physical')!.lead).toBe('First on what matters most to you.');
    for (const r of ranks) expect(r.lead).not.toMatch(/Nothing logged/);
  });
  it('a logged score or the map can lead too, and an area with nothing to say keeps its first line', () => {
    const live = areaPriority({ order: [], struggle: {} }, { live: { emotional: { score: 10, logged: 2 } } });
    expect(live.find((r) => r.area === 'emotional')!.lead).toBe('From what you logged this week, your emotional score is 10 of 100.');
    const map = areaPriority(null, { problems: [{ relationship: 'parent_child', floor: 20 }] });
    expect(map.find((r) => r.area === 'emotional')!.lead).toBe('On your map, Family drops below Courage.');
    const quiet = areaPriority(null).find((r) => r.area === 'physical')!;
    expect(quiet.lead).toBe(quiet.reasons[0]);
  });
  it('the rank card shows the lead', () => {
    // Since the short session (2026-11-30) the order suggested for all five shows each area's lead, only when it says something about this person.
    expect(read(`${SESSION}AreaOrderCard.tsx`)).toMatch(/rankSaysWhy\(r\) && r\.lead/);
  });
});

describe('the chat says what the cards do', () => {
  it('never tells people to tap the areas in order, nor that they always show in one order', () => {
    const words = chat();
    expect(words).not.toMatch(/Tap them in the order/);
    expect(words).not.toMatch(/always show in the same order/);
  });
  it('says "a few" questions, never a number (the onboarding wording rule)', () => {
    expect(chat()).not.toMatch(/\b(one|two|three|four|five|six|seven|\d+) (quick |short )?questions\b/i);
  });
  it('promises no view of what moved until a screen shows it', () => {
    expect(chat()).not.toMatch(/you will see what moved/);
  });
  it('the read-back ranks nothing on the device, so what it says never differs from what the server kept', () => {
    // Since the short session (2026-11-30, the lead's call: one source) the chat draws what needs work only from the server's answer.
    const words = chat();
    expect(words).not.toMatch(/problemRelationships\(|areaPriority\(|placementsFromSounds\(/);
    expect(words).toMatch(/<ReadBackCard rb=\{rb\}/);
  });
});

describe('the ideal day', () => {
  it('moves nothing when it is the last day copied, so the chat says the times stay', () => {
    expect(idealDayMoves({ wake: '08:30', sleep: '00:30' }, { wake: '08:30', sleep: '00:30' })).toBe(false);
    expect(idealDayMoves({ wake: '08:30', sleep: '00:30' }, { wake: '07:00', sleep: '00:30' })).toBe(true);
    expect(idealDayMoves({ wake: '08:30', sleep: '00:30' }, { wake: '08:30', sleep: '23:30' })).toBe(true);
    // No ideal day: the ramp toward 6:30 and 11:30 always can.
    expect(idealDayMoves({ wake: '08:30', sleep: '00:30' }, null)).toBe(true);
    // And then the routine really stays where it is, however many weeks are kept.
    const real = { ...DEFAULT_REAL_DAY, wake: '08:30', sleep: '00:30' };
    const r = routineFor(real, 9, [], [], { wake: '08:30', sleep: '00:30' });
    expect(r.general.find((b) => b.key === 'morning')!.start).toBe('08:30');
    const words = chat();
    expect(words).toMatch(/idealDayMoves\(data\.realDay, data\.idealDay\)/);
    expect(words).toMatch(/The times you’d like match your last day/);
  });
  it('asks only wake-up and lights out, and the last day keeps its gym time and last hour', () => {
    const days = read(`${SESSION}DaysForm.tsx`);
    expect(days).toMatch(/const IDEAL_FIELDS = FIELDS\.filter/);
    expect(days).toMatch(/Gym or movement, if any/);
    expect(days).toMatch(/The last hour before sleep is usually/);
    const said = daysSaid({ wake: '08:30', sleep: '00:30', workStart: '10:00', workEnd: '18:30', gym: '19:00', evening: ' a show ' }, { wake: '07:00', sleep: '23:00', workStart: '', workEnd: '' }, (t) => t);
    expect(said).toBe('Last day: up at 08:30, lights out 00:30, work 10:00 to 18:30, gym 19:00, evenings: a show. Ideal day: up at 07:00, lights out 23:00.');
    // And the gym time reaches the routine's work note.
    expect(routineFor({ ...DEFAULT_REAL_DAY, gym: '19:00' }, 0, [], []).general.find((b) => b.key === 'work')!.note).toBe('Gym at 19:00, before dinner.');
  });
});

describe('many focus pillars read as a list', () => {
  const focus = (n: number) => (['friendship', 'parent_child', 'lover_partner', 'self', 'guru'] as RelationshipKey[]).slice(0, n);
  it('joins names with commas and a last "and" or "or"', () => {
    expect(namesInWords([], 'and')).toBe('');
    expect(namesInWords(['friends'], 'or')).toBe('friends');
    expect(namesInWords(['friends', 'family'], 'or')).toBe('friends or family');
    expect(namesInWords(['friends', 'family', 'love'], 'and')).toBe('friends, family and love');
  });
  it('the line of the day and the People note never chain four names', () => {
    expect(affirmationFor(focus(2))).toBe('I show up for friends and family today, scared or not. Courage first; the rest follows.');
    expect(affirmationFor(focus(3))).toBe('I show up for friends, family and love today, scared or not. Courage first; the rest follows.');
    expect(affirmationFor(focus(4))).not.toMatch(/ and .* and /);
    const note = (n: number, placements: Placement[] = []) => routineFor(DEFAULT_REAL_DAY, 0, focus(n), placements).general.find((b) => b.key === 'social')!.note;
    expect(note(3)).toBe('One real conversation a day for friends, family or love.');
    expect(note(4)).not.toMatch(/ or .* or /);
    const low = focus(4).map((relationship) => ({ relationship, core: 100, floor: 50, evidence: '' }));
    expect(note(4, low)).not.toMatch(/ and .* and /);
    expect(note(2, low.slice(0, 2))).toBe('One small scary thing a day for friends and family. Log it.');
  });
});

describe('the session cards on a phone and for a screen reader', () => {
  const cards = ['AreaCard', 'DaysForm', 'ScaleWalk', 'ExampleCheck', 'OwnWords'].map((f) => [f, read(`${SESSION}${f}.tsx`)] as const);
  it('no named region and no h3 under the chat page h1', () => {
    for (const [, src] of cards) {
      expect(src).not.toMatch(/<section\b/);
      expect(src).not.toMatch(/<h3\b/);
    }
  });
  it('a status line is in the page before its words come, never mounted with them', () => {
    for (const [, src] of cards) expect(src).not.toMatch(/&&\s*\(\s*<p[^>]*role="status"/);
  });
  it('the examples hold their button above the typing box and their pills are 44px', () => {
    const ex = read(`${SESSION}ExampleCheck.tsx`);
    expect(ex).toMatch(/<StickyAction label="Send how often">/);
    expect(ex).toMatch(/radioSegment\(/);
    expect(ex).toMatch(/retried\.current = true/);
    expect(read(`${SESSION}radioPill.ts`)).toMatch(/export const radioSegment/);
  });
  it('the map walk lands under the measured header, keeps each step name on one line, and offers the feelings reader', () => {
    const walk = read(`${SESSION}ScaleWalk.tsx`);
    expect(walk).not.toMatch(/scroll-mt-\[/);
    expect(walk).not.toMatch(/\.scrollIntoView\(/);
    expect(walk).toMatch(/whitespace-nowrap">\{MAP_BAND_META\[b\]\.name\}/);
    expect(walk).toMatch(/<OwnWords/);
    const own = read(`${SESSION}OwnWords.tsx`);
    expect(own).toMatch(/readFeelings\(words\)/);
    expect(own).toMatch(/api\.readFeelingsAi/);
  });
});

it('LIFE_AREA_ORDER is still the founder order', () => {
  expect(LIFE_AREA_ORDER).toEqual(['physical', 'financial', 'mental', 'emotional', 'spiritual']);
});
