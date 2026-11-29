-- 0178: the whole-site pass (2026-11-29). Five nullable columns the cron keeps as marks, and one index. Nothing is rewritten.

-- When the cron last tried to read a tracked post's or a reward entry's numbers and got none (a link with no video id, a video deleted or
-- made private). The two metrics jobs in cron.ts used to stop at the first such row, which stayed first in line, so no later post or entry
-- was read again. Now the row is marked and skipped for six hours. synced_at and updated_at are left alone: the owner reads synced_at as
-- when the numbers were read, and updated_at as when the entry changed.
ALTER TABLE content_items ADD COLUMN metrics_tried_at TEXT;
ALTER TABLE bounty_submissions ADD COLUMN metrics_tried_at TEXT;

-- The due day an invoice's "due today" and "past due" notes were sent for, and the due day an Agency piece's daily note named it on. The
-- note's own row was the only mark, so a note the person deleted from their archive came back, unread, on the next tick all through the day
-- (and for a week of past-due days). Written in the same batch as the note; a changed due day can be noted again.
ALTER TABLE invoices ADD COLUMN due_note_day TEXT;
ALTER TABLE invoices ADD COLUMN late_note_day TEXT;
ALTER TABLE agency_items ADD COLUMN due_note_day TEXT;

-- Home shows the two newest published reads on every load (routes/home.ts: published = 1 ORDER BY created_at DESC LIMIT 2). resources had
-- only its primary key, so each load read every read, draft ones too, and sorted them. This serves it from the index and stops after two.
CREATE INDEX IF NOT EXISTS idx_resources_published_created ON resources (published, created_at DESC);
