import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COURAGE, MAP_LEVELS, RELATIONSHIPS } from './index';
import { EXAMPLE_KEYS, EXAMPLES, examplesFor } from './levelExamples';
import { LEVEL_LINES } from './levelLines';

const all = (): string[] => Object.values(EXAMPLES).flatMap((levels) => Object.values(levels).flat());

describe('everyday examples of the top of the map and of courage', () => {
  it('covers exactly the seven relationships', () => {
    expect(Object.keys(EXAMPLES).sort()).toEqual(RELATIONSHIPS.map((r) => r.key).sort());
  });

  it('has a key for each level at Inner light and above, and one for Courage', () => {
    expect(EXAMPLE_KEYS.filter((k) => k !== 'courage')).toEqual(MAP_LEVELS.filter((l) => l.value >= 400).map((l) => String(l.value)));
    expect(MAP_LEVELS.find((l) => l.value === COURAGE)?.name).toBe('Courage');
    for (const r of RELATIONSHIPS) expect(Object.keys(EXAMPLES[r.key]).sort()).toEqual([...EXAMPLE_KEYS].sort());
  });

  it('gives three different, non-empty lines under 140 characters for every relationship and key', () => {
    for (const r of RELATIONSHIPS) {
      for (const k of EXAMPLE_KEYS) {
        const lines = EXAMPLES[r.key][k];
        expect(lines).toHaveLength(3);
        expect(new Set(lines).size).toBe(3);
        for (const line of lines) {
          expect(line.trim()).toBe(line);
          expect(line.length).toBeGreaterThan(0);
          expect(line.length).toBeLessThan(140);
        }
      }
    }
    expect(all()).toHaveLength(RELATIONSHIPS.length * EXAMPLE_KEYS.length * 3);
  });

  it('never uses a line twice, here or in the level lines', () => {
    const lines = all();
    expect(new Set(lines).size).toBe(lines.length);
    const levelLines = new Set(Object.values(LEVEL_LINES).flatMap((l) => Object.values(l)));
    for (const line of lines) expect(levelLines.has(line)).toBe(false);
  });

  it('keeps each line one plain first-person sentence about something that keeps happening', () => {
    for (const line of all()) {
      expect(line).toMatch(/^[A-Z]/);
      expect(line).toMatch(/\.$/);
      // One sentence: no full stop, question or exclamation mark before the end.
      expect(line.slice(0, -1)).not.toMatch(/[.?!]/);
      expect(line).toMatch(/\b(I|me|my|myself)\b|\bI’/);
      // Never tied to one moment: the founder asked for what happens often or keeps coming back.
      expect(line).not.toMatch(/\b(last week|yesterday|last month|this week|today)\b/i);
      // No claim, diagnosis or therapy talk, and none of the words the app does not use.
      expect(line).not.toMatch(/\b(guarantee|diagnos|therap|trauma|depress|anxi|disorder)/i);
      expect(line).not.toMatch(/\b(always will|cure[sd]?|heal(s|ed|ing)?|toxic|tower|spark|rung|ladder|energy|drain(s|ed)?)\b/i);
    }
  });

  it('looks a key up through own keys only', () => {
    expect(examplesFor('self', '400')).toBe(EXAMPLES.self['400']);
    expect(examplesFor('divine', 'courage')).toBe(EXAMPLES.divine.courage);
    expect(examplesFor('self', '350')).toBeNull();
    expect(examplesFor('constructor', '400')).toBeNull();
    expect(examplesFor('self', 'constructor')).toBeNull();
    expect(examplesFor('__proto__', 'toString')).toBeNull();
  });

  it('is a leaf that imports nothing', () => {
    const src = readFileSync(new URL('./levelExamples.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/^\s*import\b/m);
    expect(src).not.toMatch(/\bfrom\s+['"]/);
  });
});
