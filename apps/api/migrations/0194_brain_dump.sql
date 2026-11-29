-- 0194: the Brain dump (2026-11-29, the founder: "when a task is added, allow dumping task that can later be pulled up by the weekly
-- planner and assigned to a particular project, these tasks can live under daily itself, but need not have a pillar or project, these are
-- just dumps"). A table of its own, never a node: a node holds up a pillar (relationship is NOT NULL), and xp, pillar pages, reviews,
-- Emerging, coaches and All tables' task table all read a task as one. A dump is only its words and when it was dumped, its owner's alone.
-- Sorting one makes an ordinary task under a project the person picks (POST /today/dump/:id/sort, through createNode) and marks the dump
-- sorted in the same batch. Nothing else is rewritten.
CREATE TABLE task_dumps (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  -- One line, 1 to 140 characters (dumpTitle and dumpLines in shared brainDump.ts).
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  -- Ticked off without being sorted (the founder: "yes allow"): done, and it paid nothing, since xp belongs to a pillar. NULL while open.
  done_at TEXT,
  -- Sorted into a project: when, and the task it became. A sorted dump is no longer listed anywhere; it stays thirty days, so a second tap
  -- of Sort answers with the task the first one made, and a later sort clears it.
  sorted_at TEXT,
  sorted_node_id TEXT
);

-- Daily's Brain dump list and its count, newest first, and the cap of 200 open dumps that every insert (and a Bring back) checks inside
-- its own statement: partial, so the count reads at most the open ones, however long the person has used it.
CREATE INDEX IF NOT EXISTS idx_task_dumps_open ON task_dumps (user_id, created_at DESC) WHERE done_at IS NULL AND sorted_at IS NULL;
-- The Done fold inside it, newest done first, ten a page, and its count.
CREATE INDEX IF NOT EXISTS idx_task_dumps_done ON task_dumps (user_id, done_at DESC) WHERE done_at IS NOT NULL AND sorted_at IS NULL;
-- The sorted ones a sort clears once they are thirty days old: partial, so the clearing never walks the open or done ones.
CREATE INDEX IF NOT EXISTS idx_task_dumps_sorted ON task_dumps (user_id, sorted_at) WHERE sorted_at IS NOT NULL;
-- Every read by the owner alone, newest first: All tables' Brain dump table (its default sort), the export, the erase and the delete.
CREATE INDEX IF NOT EXISTS idx_task_dumps_user ON task_dumps (user_id, created_at);
