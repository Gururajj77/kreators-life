/**
 * How much two lines of the band words bank share (2026-12-01, round 12): the one rule the words bank's test (packages/shared/src/bandWords.test.ts,
 * its near-duplicate check) and Admin's Band finder (routes/adminBand.ts, "Closest other band") both read, so the page and the test never
 * disagree on what two lines have in common. Moved here word for word from the test; it holds no word of the founder's table, only the
 * common words a comparison leaves out. It imports nothing, so the test can load it.
 */

/**
 * Words that carry no meaning of their own here: function words, and the frames every prompt of a kind shares (a morning card's quoted line
 * and its ask to practise, an evening card's "I was more like", a marker pick's "lately"), so two prompts are compared by what they
 * are about, not by the frame the spec gives them.
 */
export const STOP = new Set(
  `a an and are as at be been being but by can could did do does doing done for from get gets got had has have having he her here him his
  how i i'd i'll i'm i've if in into is it it's its just let lets like little lot lately me more most much my myself no nor not now of off on
  one or our out over own same so some still such than that the their them then there these they this those to today today's too up us very
  was way we were what when where which while who whom why will with would yet you your yours yourself feel feels felt really less line
  practise try about all any even only`.split(/\s+/).filter(Boolean),
);
/** A word's stem, roughly: an ending of -s, -es, -ed or -ing set aside, so "hurt" and "hurts" are one word. */
export const stem = (w: string) => w.replace(/'s$/, '').replace(/(ing|ed|es|s)$/, '');
export function contentWords(text: string): Set<string> {
  const words = text.replace(/[’]/g, "'").toLowerCase().match(/[a-z][a-z']*/g) ?? [];
  return new Set(words.filter((w) => !STOP.has(w)).map(stem).filter((w) => w.length > 2));
}

/** The content words two lines share (stems, as `contentWords` gives them), in the order the first line has them. Admin's "Closest other band". */
export function sharedWords(a: string, b: string): string[] {
  const y = contentWords(b);
  return [...contentWords(a)].filter((w) => y.has(w));
}
