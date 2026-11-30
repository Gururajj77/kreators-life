import { Hono } from 'hono';
import { RELATIONSHIP_BY_KEY, type RelationshipKey } from '@kreators/shared';
import type { AppEnv } from '../env';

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
