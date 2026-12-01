import { useEffect, useState } from 'react';
import type { RelationshipKey } from '@kreators/shared';
import { request } from './api';
import { useSession } from './store';

/**
 * A pillar page's 7RP reference (2026-11-30): GET /api/pillars/:key/reference, read the first time the fold opens. Kept out of lib/api.ts
 * (the first download) and loaded only with components/PillarReference.tsx's lazy chunk. The words live in the Worker alone (the founder's
 * table says "Do not Share elsewhere"), so they are never in a web chunk; this file holds only their shape.
 */
export interface ReferenceField {
  /** The field's key (2026-12-01), so the picture card places it beside its picture; a field the card does not place is still shown. */
  key: string;
  label: string;
  value: string;
  /** A plain line under the value. */
  note?: string;
  /** A plain line under the note saying where the words come from: only the scale's credit line (2026-12-01, round 12, to-do 26). */
  credit?: string;
  /** A line drawn in the pillar's colour under the value: the care line under Body clues, Family's safety line. */
  care?: string;
}
export interface ReferenceGroup {
  key: string;
  title: string;
  fields: ReferenceField[];
}
/** The keys the drawings use (generic art, never a word of the table): which element, practice, emblem and animal mark. */
export type ReferenceElement = 'earth' | 'fire' | 'metal' | 'water' | 'wood';
export type ReferencePractice = 'hug' | 'move' | 'sky' | 'still' | 'sun' | 'voice' | 'walk';
export type ReferenceEmblem = 'caregiver' | 'creator' | 'hero' | 'lover' | 'magician' | 'orphan' | 'sage';
export type ReferenceAnimal = 'bird' | 'breath' | 'paw' | 'watch';
/**
 * What the pictures draw by (2026-12-01, the picture card): keys for the art, and short pieces of the card's own words the Worker cut out
 * (a clause, a list item, a sentence), so this file and the drawings hold none.
 */
export interface ReferenceVisual {
  /** The centre's place on the body column, from its foot (0) to its crown (6), the seven bands' own order. */
  centre: number;
  chips: { colour: string; centre: string; element: string };
  element: ReferenceElement | null;
  seed: { sound: string; also: string | null };
  qigong: string | null;
  animal: ReferenceAnimal;
  about: string[];
  traits: { lead: string; focus: string[] };
  emblem: ReferenceEmblem;
  shadow: string[];
  transformed: { from: string; to: string };
  scale: { from: string; to: string };
  steps: string[];
  practice: ReferencePractice;
}
export interface PillarReferenceAnswer {
  key: RelationshipKey;
  name: string;
  source: string;
  credit: string;
  groups: ReferenceGroup[];
  /** Absent only from a Worker older than the picture card; the card then shows its words as lines. */
  visual?: ReferenceVisual;
}

/**
 * Kept for the tab in memory, not in the query cache: the card never changes, and every write's refresh (`useRefreshAll`) would read an open
 * card again for nothing. A failed read is forgotten, so opening the fold again tries again; another account's sign-in starts afresh.
 */
const kept = new Map<string, Promise<PillarReferenceAnswer>>();
let keptFor: string | null = null;

function load(key: RelationshipKey, token: string): Promise<PillarReferenceAnswer> {
  if (keptFor !== token) {
    kept.clear();
    keptFor = token;
  }
  const had = kept.get(key);
  if (had) return had;
  const p = request<PillarReferenceAnswer>(`/pillars/${encodeURIComponent(key)}/reference`);
  kept.set(key, p);
  p.catch(() => {
    if (kept.get(key) === p) kept.delete(key);
  });
  return p;
}

export type ReferenceState = { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; data: PillarReferenceAnswer };

/** One pillar's card, read while the component that asks is drawn (the fold's content, so only once it is open). */
export function usePillarReference(key: RelationshipKey): ReferenceState {
  const token = useSession((s) => s.token);
  const [state, setState] = useState<ReferenceState>({ status: 'loading' });
  useEffect(() => {
    if (!token) return;
    let live = true;
    setState({ status: 'loading' });
    load(key, token).then(
      (data) => live && setState({ status: 'ready', data }),
      (error: unknown) => live && setState({ status: 'error', error }),
    );
    return () => {
      live = false;
    };
  }, [key, token]);
  return state;
}
