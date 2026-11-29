-- 0176: who may show a hidden reply again (2026-11-29, the whole-site pass). A post keeps hidden_by, so undoing its hide asks canUndo against
-- the rank that hid it; a reply kept nothing, so a guide could show again a reply staff or an admin had hidden. This keeps the rank of whoever
-- hid a reply at the time they hid it ('guide', 'staff' or 'admin'), never their id, as community_mutes.muter_rank and team_connections.made_as
-- do: it names no person, so the member's own export carries no moderator's account, and a later change of that moderator's role changes
-- nothing. NULL for every reply hidden before this, which any guide may still show again, as before. No index: it is read only with its row.
ALTER TABLE community_replies ADD COLUMN hidden_rank TEXT;
