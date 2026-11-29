-- 2026-11-29 (the security pass, the lead's choice for the founder): an Agency team invite typed as an email shows the owner that
-- address, masked (a***@acme.test, maskEmail in agencyPaper.ts), until the person says yes, never whose account it is: their name,
-- @username and picture stay off the Team tab while the invite waits, and after a no. NULL for an invite by @username or friend code
-- (the owner already knew who they asked) and for one the team made in Connect people. Only the masked words are kept, never the
-- address as typed. No index: it is read only on rows the owner's Team tab already finds by its own index.
ALTER TABLE agency_team ADD COLUMN asked_email TEXT;
