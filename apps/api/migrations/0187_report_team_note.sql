-- 0187: what a report carries for the team only (2026-11-29). A report about a Bond chat brings the chat's recent lines to the team, the lines
-- their writers deleted in the last thirty days among them (migration 0185 keeps those words hidden for that long, for safety). Those words must
-- never reach the person who reported, so they sit here: the support queue shows this to the team, while the reporter's own list of messages,
-- their export and All tables never read it. Empty for every other message.
ALTER TABLE support_tickets ADD COLUMN team_note TEXT NOT NULL DEFAULT '';
