-- 0186: a private Party event's link is its invite (2026-11-29, the founder: "link is invite and uniquely generated").
-- Before this, a private event's id was its link, and ids travel in lists, notes and addresses. Now each private event holds its own key,
-- 32 hex characters from SQLite's randomblob (the platform's own strong random source), and its link is /party/<id>?invite=<key>. Only the
-- host, events staff, someone already on the event and someone holding the key can open it; the host's Make a new link stops the old one.
-- No index: the key is only ever compared on the one event row read by its id.
ALTER TABLE events ADD COLUMN invite_key TEXT;
UPDATE events SET invite_key = lower(hex(randomblob(16))) WHERE visibility = 'private' AND invite_key IS NULL;
