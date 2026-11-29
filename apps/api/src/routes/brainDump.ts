import { Hono } from 'hono';
import { DUMP_DONE_PREFIX, DUMP_OPEN_MAX, DUMP_PAGE_PREFIX, DUMP_SORTED_KEEP_DAYS, DUMP_WORDS, dumpLines, dumpTitle, type BrainDumpAddResponse, type BrainDumpResponse, type BrainDumpSortResponse } from '@kreators/shared/brainDump';
import type { AppEnv } from '../env';
import { DATE_RE, getNode, newId, nowIso, objectBody, pageOf, paged, TEN_A_PAGE, toNode, type NodeRow } from '../db';
import { nodeInsert, TASK_DAY_PROBLEM } from './nodes';
import { DUMP_COUNTS, DUMP_OPEN_COUNT, DUMPS_DONE, DUMPS_OPEN, toDump, type DumpRow } from '../brainDumpRead';

/**
 * The Brain dump (2026-11-29, the founder; migration 0194, `@kreators/shared/brainDump`): tasks typed in a line with no pillar or project,
 * kept on Daily until the person ticks one off (done, no xp) or sorts it into a project (an ordinary task from then on). Mounted at
 * /today/dump, so it is core like the rest of Daily. Owner only: every statement filters by the session user. Every write is in ROUTE_LIMITS
 * under `task`; every write is guarded on the row's state and safe to send twice.
 */
export const brainDump = new Hono<AppEnv>();


/** A dump's id as sent in a path: never a slash or a dot, and never longer than an id. */
const isDumpId = (v: string): boolean => /^[\w-]{1,64}$/.test(v);

// One page of the open dumps (or, with list=done, the done ones), newest first, ten a page (10, 25 or 50; prefixes bd and bdd), with both
// counts, the done one stopping at DUMP_DONE_COUNT_MAX + 1 (DUMP_COUNTS).
brainDump.get('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const list = c.req.query('list') === 'done' ? 'done' : 'open';
  const ask = pageOf(c, list === 'done' ? DUMP_DONE_PREFIX : DUMP_PAGE_PREFIX, TEN_A_PAGE);
  const [rows, counts] = await Promise.all([
    db
      .prepare(list === 'done' ? `SELECT id, title, created_at, done_at FROM ${DUMPS_DONE} ORDER BY done_at DESC LIMIT ?2 OFFSET ?3` : `SELECT id, title, created_at, done_at FROM ${DUMPS_OPEN} ORDER BY created_at DESC LIMIT ?2 OFFSET ?3`)
      .bind(user.id, ask.limit, ask.offset)
      .all<DumpRow>(),
    db.prepare(DUMP_COUNTS).bind(user.id).first<{ open: number; done: number }>(),
  ]);
  const { items, page } = paged(rows.results, ask);
  const res: BrainDumpResponse = { list, items: items.map(toDump), page, openTotal: Number(counts?.open ?? 0), doneTotal: Number(counts?.done ?? 0) };
  return c.json(res);
});

// Dump one task ({ title }) or several pasted lines ({ lines: [...] } or { text: '...' }, one a line, up to DUMP_PASTE_MAX). Each insert checks
// the cap of DUMP_OPEN_MAX open dumps inside its own statement, so two tabs at once never pass it; lines that do not fit are counted, never
// written. The first line is the newest (a millisecond apart), so a pasted list reads top down as it was pasted.
brainDump.post('/', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const body = await objectBody<{ title?: unknown; lines?: unknown; text?: unknown }>(c);
  const read = body.lines !== undefined || body.text !== undefined ? dumpLines(body.lines ?? body.text) : dumpTitle(body.title);
  if ('problem' in read) return c.json({ error: read.problem }, 400);
  const lines = 'lines' in read ? read.lines : [read.title];
  const now = Date.now();
  const inserts = lines.map((title, i) => {
    const at = new Date(now - i).toISOString();
    return db
      .prepare(`INSERT INTO task_dumps (id, user_id, title, created_at, updated_at) SELECT ?2, ?1, ?3, ?4, ?4 WHERE (SELECT COUNT(*) FROM ${DUMPS_OPEN}) < ?5 RETURNING id, title, created_at, done_at`)
      .bind(user.id, newId(), title, at, DUMP_OPEN_MAX);
  });
  // Only the open count: an add's answer never says how many are done, so it never reads them.
  const out = await db.batch([...inserts, db.prepare(DUMP_OPEN_COUNT).bind(user.id)]);
  const added = out.slice(0, inserts.length).flatMap((r) => (r.results as DumpRow[]).map(toDump));
  const open = Number((out[inserts.length]?.results[0] as { open?: number } | undefined)?.open ?? 0);
  if (added.length === 0) return c.json({ error: DUMP_WORDS.full, openTotal: open }, 409);
  const res: BrainDumpAddResponse = { added, full: lines.length - added.length, openTotal: open };
  return c.json(res, 201);
});

// Change a dump's words ({ title }), tick it off ({ done: true }, no xp) or bring it back ({ done: false }, while the dump has room). Each
// write is guarded on the row's state; the row is read back in the same batch, so a second send answers the row as it is (200).
brainDump.patch('/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  if (!isDumpId(id)) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ title?: unknown; done?: unknown }>(c);
  if (body.title === undefined && body.done === undefined) return c.json({ error: 'Send new words, or whether it is done.' }, 400);
  if (body.done !== undefined && typeof body.done !== 'boolean') return c.json({ error: 'Send done as yes or no.' }, 400);
  let title: string | null = null;
  if (body.title !== undefined) {
    const t = dumpTitle(body.title);
    if ('problem' in t) return c.json({ error: t.problem }, 400);
    title = t.title;
  }
  const at = nowIso();
  const writes: D1PreparedStatement[] = [];
  if (title !== null) writes.push(db.prepare('UPDATE task_dumps SET title = ?3, updated_at = ?4 WHERE id = ?2 AND user_id = ?1 AND sorted_at IS NULL').bind(user.id, id, title, at));
  if (body.done === true) writes.push(db.prepare('UPDATE task_dumps SET done_at = ?3, updated_at = ?3 WHERE id = ?2 AND user_id = ?1 AND sorted_at IS NULL AND done_at IS NULL').bind(user.id, id, at));
  if (body.done === false)
    writes.push(db.prepare(`UPDATE task_dumps SET done_at = NULL, updated_at = ?3 WHERE id = ?2 AND user_id = ?1 AND sorted_at IS NULL AND done_at IS NOT NULL AND (SELECT COUNT(*) FROM ${DUMPS_OPEN}) < ?4`).bind(user.id, id, at, DUMP_OPEN_MAX));
  const out = await db.batch([...writes, db.prepare('SELECT id, title, created_at, done_at, sorted_at FROM task_dumps WHERE id = ?2 AND user_id = ?1').bind(user.id, id)]);
  const row = out[writes.length]?.results[0] as DumpRow | undefined;
  if (!row) return c.json({ error: 'not found' }, 404);
  if (row.sorted_at) return c.json({ error: DUMP_WORDS.sorted }, 409);
  if (body.done === false && row.done_at) return c.json({ error: DUMP_WORDS.full }, 409);
  return c.json({ dump: toDump(row) });
});

// Remove a dump, open or done (a second tap on Daily and in All tables). A sorted one is a task now and is not here.
brainDump.delete('/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  if (!isDumpId(id)) return c.json({ error: 'not found' }, 404);
  const r = await db.prepare('DELETE FROM task_dumps WHERE id = ?2 AND user_id = ?1 AND sorted_at IS NULL').bind(user.id, id).run();
  if (!r.meta.changes) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true });
});

// Sort a dump into a project: the person's own active project (any pillar, the task takes its pillar) and an optional do date. The task is
// made through createNode's own checks and insert (`nodeInsert`), held back unless the dump is still open, and the dump is claimed in the same
// batch only once that task exists: both land or neither does. A second send finds it sorted and answers 409 with the task it became.
brainDump.post('/:id/sort', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const id = c.req.param('id');
  if (!isDumpId(id)) return c.json({ error: 'not found' }, 404);
  const body = await objectBody<{ projectId?: unknown; doDate?: unknown }>(c);
  if (typeof body.projectId !== 'string' || !isDumpId(body.projectId)) return c.json({ error: DUMP_WORDS.pickProject }, 400);
  const day = body.doDate === undefined || body.doDate === null || body.doDate === '' ? null : body.doDate;
  if (day !== null && (typeof day !== 'string' || !DATE_RE.test(day))) return c.json({ error: TASK_DAY_PROBLEM }, 400);
  const [dump, project] = await Promise.all([
    db.prepare('SELECT id, title, created_at, done_at, sorted_at, sorted_node_id FROM task_dumps WHERE id = ?2 AND user_id = ?1').bind(user.id, id).first<DumpRow>(),
    getNode(db, user.id, body.projectId),
  ]);
  const settled = async (row: DumpRow | null) => {
    if (!row) return c.json({ error: 'not found' }, 404);
    if (row.sorted_at) {
      const made = row.sorted_node_id ? await getNode(db, user.id, row.sorted_node_id) : null;
      return c.json({ error: DUMP_WORDS.sorted, node: made ? toNode(made) : null }, 409);
    }
    return c.json({ error: DUMP_WORDS.done }, 409);
  };
  if (!dump || dump.sorted_at || dump.done_at) return settled(dump);
  if (!project || project.kind !== 'project' || project.status !== 'active') return c.json({ error: 'That project is not one of your open projects.' }, 400);
  const made = await nodeInsert(db, user.id, { kind: 'task', parentId: project.id, relationship: project.relationship, title: dump.title, doDate: day }, null, {
    sql: 'EXISTS (SELECT 1 FROM task_dumps WHERE id = ?23 AND user_id = ?2 AND done_at IS NULL AND sorted_at IS NULL)',
    binds: [dump.id],
  });
  if ('error' in made) return c.json({ error: made.error }, made.status);
  const at = nowIso();
  const cutoff = new Date(Date.now() - DUMP_SORTED_KEEP_DAYS * 86_400_000).toISOString();
  const out = await db.batch([
    made.stmt,
    // The claim clears the words (2026-11-29): the task holds them now, and a task deleted later must not leave them here, in the export.
    db.prepare("UPDATE task_dumps SET title = '', sorted_at = ?3, sorted_node_id = ?4, updated_at = ?3 WHERE id = ?2 AND user_id = ?1 AND done_at IS NULL AND sorted_at IS NULL AND EXISTS (SELECT 1 FROM nodes WHERE id = ?4 AND user_id = ?1)").bind(user.id, dump.id, at, made.id),
    // The sorted ones past thirty days go, through their own index: they hold no words, only the task's id for a second Sort's answer.
    db.prepare('DELETE FROM task_dumps INDEXED BY idx_task_dumps_sorted WHERE user_id = ?1 AND sorted_at IS NOT NULL AND sorted_at < ?2').bind(user.id, cutoff),
  ]);
  const row = out[0]?.results[0] as NodeRow | undefined;
  if (!row) return settled(await db.prepare('SELECT id, title, created_at, done_at, sorted_at, sorted_node_id FROM task_dumps WHERE id = ?2 AND user_id = ?1').bind(user.id, id).first<DumpRow>());
  const res: BrainDumpSortResponse = { node: toNode(row), dumpId: dump.id };
  return c.json(res, 201);
});
