-- 0191: round 3 of the whole-site pass (2026-11-29). One index. Nothing is rewritten.

-- Dev Tools' growth funnel (GET /api/internal/funnel, growthFunnel.ts) counts the accounts made in the last eight weeks. users had no index
-- on created_at, so the funnel read the newest 5,000 accounts by rowid and had to work out which of them fell in the window, and its "was
-- the cap reached" read went through those same rows. This lets both read only the accounts made since the first week's Monday, newest
-- first, through the index, still at most FUNNEL_SCAN_MAX (5,000) of them, and the cap's count from the index alone.
CREATE INDEX IF NOT EXISTS idx_users_created ON users (created_at);
