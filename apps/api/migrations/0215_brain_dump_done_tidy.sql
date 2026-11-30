-- 0215: done Brain dump tasks are deleted ninety days after they were ticked off (2026-11-30, the founder's yes to "Done brain dump tasks
-- are deleted after 90 days"; RETENTION_DAYS.doneDumps in shared legal.ts). The cron's tidy-up (tidyOld in cron.ts, DUMPS_DONE_TIDY in
-- brainDumpRead.ts) finds them across every person by the day they were ticked, which idx_task_dumps_done (user_id, done_at) cannot serve
-- without walking every person's done dumps. This index holds only the done ones that were never sorted, ordered by when, so a quiet hour
-- reads none of the rest and a busy one reads only the rows it deletes. Nothing is rewritten here.
CREATE INDEX IF NOT EXISTS idx_task_dumps_done_at ON task_dumps (done_at) WHERE done_at IS NOT NULL AND sorted_at IS NULL;
