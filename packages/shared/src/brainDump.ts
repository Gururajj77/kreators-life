// ---------------------------------------------------------------------------
// Brain dump (2026-11-29, the founder: "when a task is added, allow dumping task that can later be pulled up by the weekly planner and
// assigned to a particular project, these tasks can live under daily itself, but need not have a pillar or project, these are just dumps").
// He picked the name "Brain dump", let a dumped task be ticked off without being sorted ("yes allow": done, and it pays no xp, since xp
// belongs to a pillar) and left the project to the person ("leave to you": nothing suggests one).
//
// A dump lives in a table of its own (`task_dumps`, migration 0194), never a node: a node holds up a pillar, and xp, pillar pages, reviews,
// Emerging, coaches and All tables' task table all read a task as one. Sorting a dump makes an ordinary task under a project the person picks
// (POST /today/dump/:id/sort, through createNode), and from then on it is a task like any other.
//
// A leaf (it imports only types) and a subpath export, `@kreators/shared/brainDump`, in its own chunk (`shared-brain-dump`), read by the API,
// Daily's lazy Brain dump block, Plan my week's body and the tests, so none of it sits in the shared chunk or the first download.
// ---------------------------------------------------------------------------
import type { Node } from './api.ts';
import type { Page } from './core.ts';
import type { MonthProject } from './tasks.ts';

/** A dump's words: one line, as long as a task's title may be. */
export const DUMP_TITLE_MAX = 140;
/** The most open dumps a person keeps, checked inside every insert (and when one is brought back), so the list cannot grow without end. */
export const DUMP_OPEN_MAX = 200;
/** The most lines one paste makes (one dump a line). More is refused out loud, before anything is written. */
export const DUMP_PASTE_MAX = 20;
/** The most open dumps Plan my week lists at once, newest first; the rest wait on Daily. */
export const DUMP_PLAN_MAX = 50;
/**
 * A sorted dump's row stays this long (so a second tap of Sort answers with the task it made), then the next sort clears it. Its words are
 * cleared the moment it is sorted (2026-11-29): the row keeps only when it was dumped and sorted and the task's id, so words a person deletes
 * with the task never outlive it here, nor reach their export.
 */
export const DUMP_SORTED_KEEP_DAYS = 30;
/**
 * The Done fold's count reads no further than this (2026-11-29): done dumps have no cap, so past it the fold says "99+", as the inbox's
 * unread dot does, and a year of ticked-off dumps never makes each Daily open read them all.
 */
export const DUMP_DONE_COUNT_MAX = 99;
/** The page prefixes in Daily's address: the open list and the Done fold inside it. Ten a page (10, 25 or 50). */
export const DUMP_PAGE_PREFIX = 'bd';
export const DUMP_DONE_PREFIX = 'bdd';

/** One dump as the screens get it. */
export interface TaskDump {
  id: string;
  title: string;
  /** When it was dumped (a UTC instant). */
  createdAt: string;
  /** When it was ticked off without being sorted, or null while it is open. */
  doneAt: string | null;
}

/** GET /today/dump: one page of the open dumps (or, with `list=done`, the done ones), and both counts. */
export interface BrainDumpResponse {
  list: 'open' | 'done';
  items: TaskDump[];
  page: Page;
  openTotal: number;
  /** How many are done, counted to DUMP_DONE_COUNT_MAX + 1 at most (shown through `dumpDoneCount`). */
  doneTotal: number;
}

/** POST /today/dump: the dumps made, newest first, and how many did not fit under DUMP_OPEN_MAX. */
export interface BrainDumpAddResponse {
  added: TaskDump[];
  /** Lines that did not fit: the brain dump already held DUMP_OPEN_MAX. */
  full: number;
  openTotal: number;
}

/** POST /today/dump/:id/sort: the task it became. */
export interface BrainDumpSortResponse {
  node: Node;
  dumpId: string;
}

/** What Plan my week's read carries for its "From your brain dump" section: the newest open dumps, how many are open, and the projects. */
export interface WeekPlanDumps {
  items: TaskDump[];
  total: number;
  /** The person's active projects (up to 100), grouped by pillar on the screen. */
  projects: MonthProject[];
}

/** Words for each refusal, in plain words, the same on the server and the screen. */
export const DUMP_WORDS = {
  empty: 'Type a task first.',
  long: `Keep it to ${DUMP_TITLE_MAX} letters.`,
  notText: 'Send the task as words.',
  tooMany: `Paste up to ${DUMP_PASTE_MAX} lines at once.`,
  full: `Your brain dump holds ${DUMP_OPEN_MAX}. Sort or tick a few first.`,
  pickProject: 'Pick a project to sort it into.',
  sorted: 'It was sorted into a task already.',
  done: 'It is ticked off. Bring it back first.',
} as const;

// Control characters (and the zero-width ones) never reach a title; a tab or a run of spaces is one space.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‍⁠﻿]/g;
/** A list mark a pasted line starts with ("- ", "* ", "• ", "1. ", "2) ", "[ ] "), which is not part of the task. */
const LIST_MARK = /^(?:[-*•–—]\s+|\d{1,3}[.)]\s+|\[[ xX]?\]\s+)/;

/** One line of words as a title: control characters gone, spaces folded, trimmed. May be '' or too long; the reader checks. */
export function cleanDumpLine(raw: string): string {
  return raw.replace(CONTROL, '').replace(/\s+/g, ' ').trim().replace(LIST_MARK, '').trim();
}

/** The one reader of a title sent alone: the clean words, or why not. A line break is refused (a paste goes through `dumpLines`). */
export function dumpTitle(raw: unknown): { title: string } | { problem: string } {
  if (typeof raw !== 'string') return { problem: DUMP_WORDS.notText };
  if (/[\r\n]/.test(raw.trim())) return { problem: 'One task a line. Paste several lines to dump several.' };
  const title = cleanDumpLine(raw);
  if (!title) return { problem: DUMP_WORDS.empty };
  if (title.length > DUMP_TITLE_MAX) return { problem: DUMP_WORDS.long };
  return { title };
}

/**
 * The one reader of pasted text: one dump a line, each cleaned (a list mark off the front), empty lines skipped, the same line twice kept
 * once. Refused out loud, before anything is written, when nothing is left, a line is longer than a title may be, or there are more than
 * DUMP_PASTE_MAX lines.
 */
export function dumpLines(raw: unknown): { lines: string[] } | { problem: string } {
  const parts = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/\r\n|\r|\n/) : null;
  if (!parts) return { problem: DUMP_WORDS.notText };
  const lines: string[] = [];
  const seen = new Set<string>();
  for (const [i, p] of parts.entries()) {
    if (typeof p !== 'string') return { problem: DUMP_WORDS.notText };
    const t = cleanDumpLine(p);
    if (!t) continue;
    if (t.length > DUMP_TITLE_MAX) return { problem: `Line ${i + 1} is longer than ${DUMP_TITLE_MAX} letters.` };
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(t);
  }
  if (lines.length === 0) return { problem: DUMP_WORDS.empty };
  if (lines.length > DUMP_PASTE_MAX) return { problem: DUMP_WORDS.tooMany };
  return { lines };
}

/** The status line after a dump lands: "Added “Call the bank” to your brain dump.", or how many for a paste, and any that did not fit. */
export function dumpAddedLine(added: readonly { title: string }[], full: number): string {
  const n = added.length;
  const first = n === 1 ? `Added “${added[0]!.title}” to your brain dump.` : n > 1 ? `Added ${n} tasks to your brain dump.` : '';
  const left = full > 0 ? ` ${full === 1 ? 'One did' : `${full} did`} not fit: it holds ${DUMP_OPEN_MAX}.` : '';
  return `${first}${left}`.trim();
}

/** The Done fold's count: the number, or "99+" once the count ran past DUMP_DONE_COUNT_MAX. */
export const dumpDoneCount = (n: number): string => (n > DUMP_DONE_COUNT_MAX ? `${DUMP_DONE_COUNT_MAX}+` : String(Math.max(0, n)));

/** The count line Home's Daily card and Plan my week use: "3 in your brain dump". */
export const dumpCountLine = (n: number): string => `${n} in your brain dump`;
