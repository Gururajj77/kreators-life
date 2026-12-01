import { Hono } from 'hono';
import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import type { AppEnv } from '../env';
import { clearPillars } from '../clearPillars';
import { objectBody } from '../db';

/**
 * A pillar's 7RP reference (2026-11-30, pillarReference.ts): GET /api/pillars/:key/reference, for someone signed in, core, so it answers
 * whatever apps are on. It reads nothing from D1 (the session check and the limit `pillarReference` are the only round trips) and answers
 * no-store like every signed-in answer (index.ts). Never to AI chat: no tool names it, and a call the assistant's dispatcher marks is refused.
 * The words load the first time a card is asked for, so a cold start of any other route never builds them.
 */
export const pillars = new Hono<AppEnv>();

pillars.get('/:key/reference', async (c) => {
  const key = c.req.param('key');
  // RELATIONSHIP_BY_KEY has no prototype, and its own keys are the seven, so "constructor" or any other word is a plain 404.
  if (!Object.hasOwn(RELATIONSHIP_BY_KEY, key)) return c.json({ error: 'not found' }, 404);
  if (c.req.header('X-Kreators-Via') === 'assistant') return c.json({ error: 'The 7RP reference is not shared with AI chat.' }, 403);
  const rel = RELATIONSHIP_BY_KEY[key as RelationshipKey];
  const { pillarReference } = await import('../pillarReference');
  return c.json({ ...pillarReference(rel.key), name: rel.name });
});

/**
 * Clear my pillars (2026-12-01, clearPillars.ts): every pyramid and every task not ticked, the vibe check answers, and with `session: true` the
 * strategy session's checks, routine and contract. `session` must be said either way, so a body that forgot it never clears the wrong amount.
 * Core and owner only, no password (the sheet asks first), limit `clearPillars`; never AI chat (no tool names it, and a marked call is refused).
 */
pillars.post('/clear', async (c) => {
  if (c.req.header('X-Kreators-Via') === 'assistant') return c.json({ error: 'AI chat cannot clear your pillars.' }, 403);
  const body = await objectBody<{ session?: unknown }>(c);
  if (typeof body.session !== 'boolean') return c.json({ error: 'Say whether to clear your strategy session too.' }, 400);
  return c.json(await clearPillars(c.env.DB, c.get('user'), { relationship: null, session: body.session }));
});

/** Clear this pyramid: one pillar's pyramids and tasks not ticked, and its vibe check answers. The strategy session stays. */
pillars.post('/:key/clear', async (c) => {
  const key = c.req.param('key');
  // Read through RELATIONSHIP_BY_KEY's own keys, so "constructor" or any other word is a plain 404, before anything else is read.
  if (!Object.hasOwn(RELATIONSHIP_BY_KEY, key)) return c.json({ error: 'not found' }, 404);
  if (c.req.header('X-Kreators-Via') === 'assistant') return c.json({ error: 'AI chat cannot clear your pillars.' }, 403);
  return c.json(await clearPillars(c.env.DB, c.get('user'), { relationship: RELATIONSHIP_BY_KEY[key as RelationshipKey].key, session: false }));
});
