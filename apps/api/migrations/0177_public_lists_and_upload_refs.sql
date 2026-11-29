-- 0177: the whole-site pass (2026-11-29). Four indexes, each for a read that walked a whole table. Nothing is rewritten.

-- Every read of upcoming public events (GET /api/public/events, Explore's events and its stats count, the /events page head and the
-- sitemap in routes/go.ts) asks for visibility = 'public' AND status = 'published' AND ends_at >= now. events had only idx_events_starts
-- and idx_events_host_starts, so each of those read every event ever made, past, private and cancelled ones too. This serves them by the
-- end time, and holds a row only for a public, published event.
CREATE INDEX IF NOT EXISTS idx_events_public_upcoming ON events (ends_at) WHERE visibility = 'public' AND status = 'published';

-- Explore's open rewards and its stats count ask for status = 'open' AND ends_at >= now, which read every reward ever launched.
CREATE INDEX IF NOT EXISTS idx_bounties_open ON bounties (ends_at) WHERE status = 'open';

-- Explore's open circles ask for status = 'open' AND starts_at >= now. circle_events gains a row a week for every weekly circle, and its
-- only index starts on the city, so the list read all of them.
CREATE INDEX IF NOT EXISTS idx_circle_events_open ON circle_events (starts_at) WHERE status = 'open';

-- An upload a person no longer uses is now deleted (freeUnusedUploads in routes/media.ts): when a picture leaves a set, and at the 60-file
-- cap. Before it goes, each file is looked up in every set of pictures, whoever's, by the id inside its address, which may be the app's own
-- `/api/public/media/<id>` or a pasted full link. media_items had only the owner index, so each look read every set's rows. This serves it
-- by the 36-character id after the prefix (18 characters), and holds a row only for an address that names an upload. The query compares
-- with `+media_files.id`, the same expression, so the index is searched.
CREATE INDEX IF NOT EXISTS idx_media_items_upload ON media_items (substr(url, instr(url, '/api/public/media/') + 18, 36)) WHERE instr(url, '/api/public/media/') > 0;
