/**
 * The one statement that writes an inbox note (`notifications`). Its kind is an `InboxKind`, so every note lands in one inbox
 * tab (`INBOX_TAB_META` in shared) and a kind with no tab does not compile; `scripts/scan.sh` refuses `INTO notifications`
 * anywhere else in the API. A type import only, so Node still loads this file (and alerts.ts, which uses it) with strip-types.
 */
import type { InboxKind } from '@kreators/shared';

export interface Note {
  /** A fixed id makes a note once a day or once ever (`once`) or one line rewritten in place (`renew`); `add` makes a fresh one when none is given. */
  id?: string;
  userId: string;
  kind: InboxKind;
  title: string;
  body?: string;
  link?: string | null;
  /** When it was written; now unless given. */
  at?: string;
}

/** add: a new row. once: INSERT OR IGNORE on its fixed id. renew: the row with that id rewritten (words, link, time), back to unread and out of the archive. */
export type NoteMode = 'add' | 'once' | 'renew';

const INTO = 'INTO notifications (id, user_id, kind, title, body, link, read_at, created_at)';
const VALUES = 'VALUES (?, ?, ?, ?, ?, ?, NULL, ?)';
const HEAD: Record<NoteMode, string> = { add: 'INSERT', once: 'INSERT OR IGNORE', renew: 'INSERT' };
const RENEW = ' ON CONFLICT(id) DO UPDATE SET title = excluded.title, body = excluded.body, link = excluded.link, created_at = excluded.created_at, read_at = NULL, archived_at = NULL';
const SQL: Record<NoteMode, string> = {
  add: `${HEAD.add} ${INTO} ${VALUES}`,
  once: `${HEAD.once} ${INTO} ${VALUES}`,
  renew: `${HEAD.renew} ${INTO} ${VALUES}${RENEW}`,
};

/**
 * A condition the note waits on, checked inside the same statement (so inside the batch's transaction): the note lands only when it
 * holds, as `WHERE <sql>` over the statements before it (2026-11-29: the weekly check's note says the times moved only when they did).
 * The words are the caller's own fixed SQL, its values bound.
 */
export interface NoteWhen {
  sql: string;
  bind: readonly unknown[];
}

export function noteStmt(db: D1Database, n: Note, mode: NoteMode = 'add', when?: NoteWhen): D1PreparedStatement {
  if (mode !== 'add' && !n.id) throw new Error(`an inbox note written with ${mode} needs its fixed id`);
  const values = [n.id ?? crypto.randomUUID(), n.userId, n.kind, n.title, n.body ?? '', n.link ?? null, n.at ?? new Date().toISOString()];
  if (!when) return db.prepare(SQL[mode]).bind(...values);
  // INSERT … SELECT with a WHERE (which an upsert after a SELECT needs anyway, so SQLite reads ON CONFLICT as the upsert).
  const sql = `${HEAD[mode]} ${INTO} SELECT ?, ?, ?, ?, ?, ?, NULL, ? WHERE ${when.sql}${mode === 'renew' ? RENEW : ''}`;
  return db.prepare(sql).bind(...values, ...when.bind);
}
