// The free "what is …?" answers (apps/web/src/lib/explain.ts) read the glossary in shared, so they are checked here, beside it.
import { describe, expect, it } from 'vitest';
import { TERMS } from './terms.ts';
import { explainTyped } from '../../../apps/web/src/lib/explain.ts';

describe('explainTyped', () => {
  const sevenRp = `7RP: ${TERMS['7RP']}`;

  it('answers 7RP however it is typed (2026-11-29: the founder said "7 rp is 7 relationships pyramid")', () => {
    for (const asked of ['what is 7RP?', 'what is 7rp?', 'What is 7Rp', 'what does 7 rp mean', 'what is the 7 relationships pyramid?', 'seven relationships pyramid?']) {
      expect(explainTyped(asked), asked).toContain(sevenRp);
    }
  });

  it('gives 7RP once, and not the plain pyramid word beside it', () => {
    expect(explainTyped('what is 7RP?').filter((a) => a === sevenRp)).toHaveLength(1);
    expect(explainTyped('what is the 7 relationships pyramid?').some((a) => a.startsWith('Pyramid:'))).toBe(false);
  });

  it('still reads a word in capitals like ACT only as typed', () => {
    expect(explainTyped('how do I act on it?').some((a) => a.startsWith('ACT:'))).toBe(false);
  });
});
