import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { MAX_MEDIA_CAPTION, MAX_MEDIA_ITEMS, MAX_UPLOAD_BYTES, MEDIA_OWNERS, mediaFromLink, OWN_MEDIA_PREFIX, UPLOAD_TYPES, type MediaItem, type MediaOwner } from '@kreators/shared';
import type { AppEnv, UserRow } from '../env';
import { audit, can, newId, nowIso, orgRole, str } from '../db';
import { cache } from '../cachecontrol';
import { accessTo } from './school';

/**
 * Pictures, GIFs and videos on listings and lessons. Uploaded files are small (the browser shrinks
 * pictures first) and live in the database; videos are always links. One table, `media_items`,
 * serves every app, and `canEditMedia` says who may change a given owner's set.
 */
export const mediaPublic = new Hono<AppEnv>();
export const media = new Hono<AppEnv>();

/** The most files one person keeps. */
const MAX_FILES_PER_PERSON = 60;
/** An upload younger than a day may still wait in an open editor (a set or a logo not saved yet), so the cap never frees one that new. */
const FRESH_UPLOAD_MS = 24 * 60 * 60 * 1000;

/**
 * Free the caller's own uploads that nothing holds any more (2026-11-29, for the founder: a picture taken off its last listing is deleted,
 * so the 60-file cap is never a dead end and a removed picture stops being served). An upload is held by any set of pictures, whoever's
 * (the app's own address or a pasted full link, through `idx_media_items_upload`), the person's own profile picture and link blocks, their
 * own Agency paper (business profile, invoices, agreements, documents and templates, where a logo is kept by its id), and every house
 * template. A house template's logo can be copied into anyone's paper, so for someone who ever made one, every paper's logo is read too.
 * The picture links a person types by hand are read too: their own pre-owned listings' pictures, and for staff the store items they added.
 * One statement, the owner's own files only, read on the rows as they are now; it answers how many went, and a failure deletes nothing.
 */
async function freeUnusedUploads(db: D1Database, user: Pick<UserRow, 'id' | 'role'>, scope: { ids: string[] } | { olderThan: string }): Promise<number> {
  const userId = user.id;
  const ids = 'ids' in scope ? [...new Set(scope.ids)].slice(0, MAX_MEDIA_ITEMS) : [];
  if ('ids' in scope && ids.length === 0) return 0;
  const which = 'ids' in scope ? `id IN (${ids.map((_, i) => `?${i + 2}`).join(', ')})` : 'created_at < ?2';
  // Every paper's logo, read only where the JSON is whole (CASE, so a broken row is skipped, never an error) and never a NULL, since one
  // NULL in an IN list would make every answer unknown and keep everything.
  const logo = (table: string, col: string, path: string) => `SELECT json_extract(${col}, '${path}') FROM ${table} WHERE CASE WHEN json_valid(${col}) THEN json_extract(${col}, '${path}') IS NOT NULL ELSE 0 END`;
  const sql = `DELETE FROM media_files WHERE owner_id = ?1 AND ${which}
    AND NOT EXISTS (SELECT 1 FROM media_items m WHERE instr(m.url, '${OWN_MEDIA_PREFIX}') > 0 AND substr(m.url, instr(m.url, '${OWN_MEDIA_PREFIX}') + ${OWN_MEDIA_PREFIX.length}, 36) = +media_files.id)
    AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = ?1 AND (instr(COALESCE(u.avatar_url, ''), media_files.id) > 0 OR instr(COALESCE(u.links_json, ''), media_files.id) > 0))
    AND NOT EXISTS (SELECT 1 FROM agency_house_templates h WHERE instr(h.doc_json, media_files.id) > 0)
    AND NOT EXISTS (SELECT 1 FROM agency_settings s WHERE s.user_id = ?1 AND instr(s.profile_json, media_files.id) > 0)
    AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.user_id = ?1 AND instr(i.doc_json, media_files.id) > 0)
    AND NOT EXISTS (SELECT 1 FROM agency_contracts k WHERE k.user_id = ?1 AND instr(k.doc_json, media_files.id) > 0)
    AND NOT EXISTS (SELECT 1 FROM agency_docs d WHERE d.user_id = ?1 AND instr(d.body_json, media_files.id) > 0)
    AND NOT EXISTS (SELECT 1 FROM agency_templates t WHERE t.user_id = ?1 AND instr(t.doc_json, media_files.id) > 0)
    AND NOT EXISTS (SELECT 1 FROM preowned_listings p WHERE p.seller_id = ?1 AND instr(p.images_json, media_files.id) > 0)
    ${user.role === 'user' ? '' : 'AND NOT EXISTS (SELECT 1 FROM store_items si WHERE si.created_by = ?1 AND instr(si.image_url, media_files.id) > 0)'}
    AND NOT (EXISTS (SELECT 1 FROM agency_house_templates h2 WHERE h2.created_by = ?1)
      AND media_files.id IN (${logo('invoices', 'doc_json', '$.style.logo')} UNION ALL ${logo('agency_contracts', 'doc_json', '$.style.logo')}
        UNION ALL ${logo('agency_docs', 'body_json', '$.style.logo')} UNION ALL ${logo('agency_templates', 'doc_json', '$.style.logo')}
        UNION ALL ${logo('agency_settings', 'profile_json', '$.docStyle.logo')}))`;
  try {
    const r = await db.prepare(sql).bind(userId, ...('ids' in scope ? ids : [scope.olderThan])).run();
    return r.meta.changes ?? 0;
  } catch {
    return 0;
  }
}

const isOwner = (t: string): t is MediaOwner => (MEDIA_OWNERS as readonly string[]).includes(t);

/** Base64 of some bytes, in slices so a big file cannot overflow the call stack. */
function toBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Does the file's first bytes say what the header says? A file is only served as the type it really is. */
function looksLike(mime: string, b: Uint8Array): boolean {
  const at = (s: string, off = 0) => [...s].every((ch, i) => b[off + i] === ch.charCodeAt(0));
  if (mime === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8;
  if (mime === 'image/png') return b[0] === 0x89 && at('PNG', 1);
  if (mime === 'image/gif') return at('GIF8');
  if (mime === 'image/webp') return at('RIFF') && at('WEBP', 8);
  if (mime === 'image/avif') return at('ftyp', 4);
  return false;
}

/**
 * What a stranger may see the pictures of, by owner: only what is public on its own page, by the rules Explore and the Shop use, so a draft
 * or private product, a private or Club-only event or listing, a hidden item or a campaign that is not public gives nothing away here
 * (2026-11-29). Each read binds the id. A lesson's pictures are for the people in its program, so they are only read after sign-in.
 */
const PUBLIC_OWNER: Record<Exclude<MediaOwner, 'lesson'>, string> = {
  reward: "SELECT 1 FROM bounties WHERE id = ? AND status = 'open'",
  opportunity: "SELECT 1 FROM opportunities WHERE id = ? AND status = 'published' AND club_only = 0",
  event: "SELECT 1 FROM events WHERE id = ? AND visibility = 'public' AND status = 'published'",
  program: 'SELECT 1 FROM programs WHERE id = ? AND published = 1',
  tool: 'SELECT 1 FROM tools WHERE id = ? AND verified = 1',
  campaign: 'SELECT 1 FROM campaigns WHERE id = ? AND public = 1',
  circle: 'SELECT 1 FROM circle_events WHERE id = ?',
  product: "SELECT 1 FROM products WHERE id = ? AND status = 'live'",
  item: "SELECT 1 FROM store_items WHERE id = ? AND status = 'live'",
  preowned: "SELECT 1 FROM preowned_listings WHERE id = ? AND status != 'withdrawn'",
};

// ---- public: the file itself and what a public listing shows
mediaPublic.get('/for/:type/:id', async (c) => {
  const type = c.req.param('type');
  if (!isOwner(type) || type === 'lesson') return c.json({ items: [] });
  // Both reads in one round trip; the set is sent only when its owner is public.
  const [open, items] = await Promise.all([c.env.DB.prepare(PUBLIC_OWNER[type]).bind(c.req.param('id')).first(), itemsOf(c.env.DB, type, c.req.param('id'))]);
  return c.json({ items: open ? items : [] });
});

// A file's bytes are written once with its id and never changed, so the browser keeps it for a year (an error is never kept).
mediaPublic.get('/:id', cache('immutable'), async (c) => {
  const row = await c.env.DB.prepare('SELECT mime, data FROM media_files WHERE id = ?').bind(c.req.param('id')).first<{ mime: string; data: string }>();
  if (!row) return c.json({ error: 'not found' }, 404);
  const bin = atob(row.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff' } });
});

export async function itemsOf(db: D1Database, type: MediaOwner, id: string): Promise<MediaItem[]> {
  const rows = await db.prepare('SELECT id, kind, url, caption FROM media_items WHERE owner_type = ? AND owner_id = ? ORDER BY position, created_at').bind(type, id).all<{ id: string; kind: MediaItem['kind']; url: string; caption: string }>();
  return rows.results.map((r) => ({ id: r.id, kind: r.kind, url: r.url, caption: r.caption }));
}

/** The media for many listings at once, by id, for the cards. Chunked: a query takes at most 100 values. */
export async function mediaForListings(db: D1Database, items: { type: MediaOwner; id: string }[]): Promise<Map<string, MediaItem[]>> {
  const out = new Map<string, MediaItem[]>();
  const chunks: { type: MediaOwner; id: string }[][] = [];
  for (let i = 0; i < items.length; i += 80) chunks.push(items.slice(i, i + 80));
  if (chunks.length === 0) return out;
  // Every chunk in one batch (one round trip), read in order so each owner's pictures keep their position.
  const got = await db.batch<{ owner_type: string; owner_id: string; id: string; kind: MediaItem['kind']; url: string; caption: string }>(
    chunks.map((chunk) =>
      db.prepare(`SELECT owner_type, owner_id, id, kind, url, caption FROM media_items WHERE owner_id IN (${chunk.map(() => '?').join(',')}) ORDER BY position, created_at`).bind(...chunk.map((x) => x.id)),
    ),
  );
  for (const rows of got) {
    for (const r of rows.results) {
      const key = `${r.owner_type}:${r.owner_id}`;
      out.set(key, [...(out.get(key) ?? []), { id: r.id, kind: r.kind, url: r.url, caption: r.caption }]);
    }
  }
  return out;
}

/** Who may change the media on this owner: the person who made it, their organization, or the staff whose area it is. */
export async function canEditMedia(db: D1Database, user: UserRow, type: MediaOwner, id: string): Promise<boolean> {
  const first = async <T>(sql: string) => db.prepare(sql).bind(id).first<T>();
  if (user.role === 'admin') return true;
  switch (type) {
    case 'reward': {
      const r = await first<{ created_by: string; organization_id: string | null }>('SELECT created_by, organization_id FROM bounties WHERE id = ?');
      return Boolean(r && (r.created_by === user.id || can(user, 'review') || can(user, 'talent') || (r.organization_id && (await orgRole(db, r.organization_id, user.id)))));
    }
    case 'opportunity': {
      const r = await first<{ created_by: string; organization_id: string | null }>('SELECT created_by, organization_id FROM opportunities WHERE id = ?');
      return Boolean(r && (r.created_by === user.id || can(user, 'talent') || (r.organization_id && (await orgRole(db, r.organization_id, user.id)))));
    }
    case 'event': {
      const r = await first<{ host_user_id: string }>('SELECT host_user_id FROM events WHERE id = ?');
      return Boolean(r && (r.host_user_id === user.id || can(user, 'events')));
    }
    case 'circle': {
      const r = await first<{ created_by: string | null }>('SELECT created_by FROM circle_events WHERE id = ?');
      return Boolean(r && (r.created_by === user.id || can(user, 'events')));
    }
    // A program and its lessons follow School's own rule (`accessTo(...).edit`): whoever runs it, or the cohorts team on a public one.
    case 'program':
      return (await accessTo(db, user, id))?.edit ?? false;
    case 'lesson': {
      const r = await first<{ program_id: string }>('SELECT program_id FROM learning_items WHERE id = ?');
      return Boolean(r && (await accessTo(db, user, r.program_id))?.edit);
    }
    case 'campaign': {
      const r = await first<{ owner_user_id: string | null; organization_id: string }>('SELECT owner_user_id, organization_id FROM campaigns WHERE id = ?');
      return Boolean(r && (r.owner_user_id === user.id || can(user, 'talent') || (await orgRole(db, r.organization_id, user.id))));
    }
    case 'tool':
      return user.role === 'sub_admin' && Boolean(await first<{ id: string }>('SELECT id FROM tools WHERE id = ?'));
    case 'product': {
      const r = await first<{ owner_id: string }>('SELECT owner_id FROM products WHERE id = ?');
      return Boolean(r && r.owner_id === user.id);
    }
    case 'item':
      return user.role === 'sub_admin' && Boolean(await first<{ id: string }>('SELECT id FROM store_items WHERE id = ?'));
    case 'preowned': {
      const r = await first<{ seller_id: string }>('SELECT seller_id FROM preowned_listings WHERE id = ?');
      return Boolean(r && r.seller_id === user.id);
    }
  }
}

/** A program's pictures are for those School shows it to; a lesson's for them and anyone enrolled in one of its cohorts. Other owners
 * are not School's and are read as before. */
async function canSeeSchoolMedia(db: D1Database, user: UserRow, type: MediaOwner, id: string): Promise<boolean> {
  if (type === 'program') return (await accessTo(db, user, id))?.visible ?? false;
  if (type !== 'lesson') return true;
  const r = await db.prepare('SELECT program_id FROM learning_items WHERE id = ?').bind(id).first<{ program_id: string }>();
  if (!r) return false;
  if ((await accessTo(db, user, r.program_id))?.visible) return true;
  const enrolled = await db
    .prepare("SELECT 1 FROM enrollments e JOIN cohorts k ON k.id = e.cohort_id WHERE k.program_id = ? AND e.learner_user_id = ? AND e.status != 'withdrawn'")
    .bind(r.program_id, user.id)
    .first();
  return Boolean(enrolled);
}

// ---- signed in
// A body sent with no length (chunked) is read only up to the cap, never buffered whole first (`bodyLimit` counts it as it streams).
const TOO_BIG = 'That file is too big. Keep it under 1 MB, or paste a link.';
media.post('/upload', bodyLimit({ maxSize: MAX_UPLOAD_BYTES, onError: (c) => c.json({ error: TOO_BIG }, 413) }), async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const mime = (c.req.header('Content-Type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (!(UPLOAD_TYPES as readonly string[]).includes(mime)) return c.json({ error: 'Upload a JPEG, PNG, WebP, AVIF or GIF. Link a video instead.' }, 415);
  const declared = Number(c.req.header('Content-Length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES) return c.json({ error: TOO_BIG }, 413);
  const data = await c.req.arrayBuffer();
  if (data.byteLength === 0) return c.json({ error: 'That file is empty.' }, 400);
  if (data.byteLength > MAX_UPLOAD_BYTES) return c.json({ error: TOO_BIG }, 413);
  if (!looksLike(mime, new Uint8Array(data.slice(0, 16)))) return c.json({ error: 'That file is not the kind of picture it says it is.' }, 400);
  const count = await db.prepare('SELECT COUNT(*) AS n FROM media_files WHERE owner_id = ?').bind(user.id).first<{ n: number }>();
  let kept = count?.n ?? 0;
  // At the cap, the person's own uploads that nothing holds any more (older than a day) are freed first, so the cap is never a dead end.
  if (kept >= MAX_FILES_PER_PERSON) kept -= await freeUnusedUploads(db, user, { olderThan: new Date(Date.now() - FRESH_UPLOAD_MS).toISOString() });
  if (kept >= MAX_FILES_PER_PERSON) return c.json({ error: 'You have reached the most uploads. Remove a picture you no longer use first.' }, 429);
  const id = newId();
  await db.prepare('INSERT INTO media_files (id, owner_id, mime, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, user.id, mime, data.byteLength, toBase64(new Uint8Array(data)), nowIso()).run();
  return c.json({ id, url: `${OWN_MEDIA_PREFIX}${id}`, kind: mime === 'image/gif' ? 'gif' : 'image' }, 201);
});

media.get('/for/:type/:id', async (c) => {
  const type = c.req.param('type');
  const id = c.req.param('id');
  if (!isOwner(type)) return c.json({ error: 'not found' }, 404);
  const canEdit = await canEditMedia(c.env.DB, c.get('user'), type, id);
  if (!canEdit && !(await canSeeSchoolMedia(c.env.DB, c.get('user'), type, id))) return c.json({ items: [], canEdit: false, max: MAX_MEDIA_ITEMS });
  return c.json({ items: await itemsOf(c.env.DB, type, id), canEdit, max: MAX_MEDIA_ITEMS });
});

// Replace the whole set: what is sent is what stays, in that order.
media.put('/for/:type/:id', async (c) => {
  const db = c.env.DB;
  const user = c.get('user');
  const type = c.req.param('type');
  const id = c.req.param('id');
  if (!isOwner(type)) return c.json({ error: 'not found' }, 404);
  if (!(await canEditMedia(db, user, type, id))) return c.json({ error: 'only the person who made this can change its pictures and videos' }, 403);
  const body = await c.req.json<{ items?: { url?: unknown; caption?: unknown }[] }>().catch(() => ({}) as { items?: { url?: unknown; caption?: unknown }[] });
  if (!Array.isArray(body.items)) return c.json({ error: 'send items' }, 400);
  if (body.items.length > MAX_MEDIA_ITEMS) return c.json({ error: `At most ${MAX_MEDIA_ITEMS} pictures and videos.` }, 400);
  const before = await itemsOf(db, type, id);
  const keep = new Set(before.map((b) => b.url));
  const rows: { kind: MediaItem['kind']; url: string; caption: string }[] = [];
  for (const raw of body.items) {
    const link = typeof raw.url === 'string' ? mediaFromLink(raw.url) : null;
    if (!link) return c.json({ error: 'A picture or video link starts with https. A video can be YouTube, Vimeo or a direct .mp4 link.' }, 400);
    if (link.url.startsWith(OWN_MEDIA_PREFIX) && !keep.has(link.url)) {
      // A file that is new to this owner has to be one the person uploaded themselves.
      const file = await db.prepare('SELECT mime FROM media_files WHERE id = ? AND owner_id = ?').bind(link.url.slice(OWN_MEDIA_PREFIX.length), user.id).first<{ mime: string }>();
      if (!file) return c.json({ error: 'That uploaded file is not yours.' }, 403);
      rows.push({ kind: file.mime === 'image/gif' ? 'gif' : 'image', url: link.url, caption: str(raw.caption, MAX_MEDIA_CAPTION) });
    } else {
      rows.push({ kind: link.kind, url: link.url, caption: str(raw.caption, MAX_MEDIA_CAPTION) });
    }
  }
  const now = nowIso();
  await db.batch([
    db.prepare('DELETE FROM media_items WHERE owner_type = ? AND owner_id = ?').bind(type, id),
    ...rows.map((r, i) => db.prepare('INSERT INTO media_items (id, owner_type, owner_id, kind, url, caption, position, added_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(newId(), type, id, r.kind, r.url, r.caption, i, user.id, now)),
  ]);
  // A file of the person's own that just left this set is deleted once nothing else holds it (another set, their profile, their paper).
  const kept = new Set(rows.map((r) => r.url));
  const left = before.filter((b) => b.url.startsWith(OWN_MEDIA_PREFIX) && !kept.has(b.url)).map((b) => b.url.slice(OWN_MEDIA_PREFIX.length));
  if (left.length > 0) await freeUnusedUploads(db, user, { ids: left });
  if (user.role !== 'user') await audit(db, user.id, 'media.set', type, id, `${before.length} items`, `${rows.length} items`);
  return c.json({ items: await itemsOf(db, type, id) });
});
