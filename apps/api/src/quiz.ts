import type { QuizQuestion } from '@kreators/shared';
import { str } from './db';

/**
 * The one cleaner for a lesson's quiz, whichever route writes it (the lesson routes in routes/studio.ts and a course draft in
 * routes/builder.ts): up to twenty multiple-choice questions, each a question of up to 300 letters, two to six text options of
 * up to 200, and one right answer inside the options. Anything else is dropped, so a quiz nobody can pass or draw never lands.
 */
export function cleanQuiz(v: unknown): QuizQuestion[] {
  if (!Array.isArray(v)) return [];
  const out: QuizQuestion[] = [];
  for (const q of v.slice(0, 20)) {
    if (!q || typeof q !== 'object') continue;
    const o = q as Record<string, unknown>;
    const options = Array.isArray(o.options) ? o.options.filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, 200)).filter(Boolean).slice(0, 6) : [];
    const answer = Number(o.answer);
    const text = str(o.q, 300);
    if (text && options.length >= 2 && Number.isInteger(answer) && answer >= 0 && answer < options.length) out.push({ q: text, options, answer });
  }
  return out;
}
