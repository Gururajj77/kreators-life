-- 0174: the PAN's hash on a payout profile (2026-11-29, the security pass). kyc_profiles.pan_hash held an unsalted SHA-256 of 'pan:' + the PAN,
-- next to pan_last4. A PAN is five letters, four digits and a letter, so with the last four known about 119 million values are left: a few
-- seconds of hashing turns every stored hash back into the full PAN, beside the legal name, address, IFSC and bank last four in the same row.
-- Nothing reads the column, and it cannot be keyed again without the PAN, so the old values are cleared. New ones are keyed with CLICK_SALT
-- (routes/kyc.ts). The column stays, so the export and the delete are unchanged. Only rows that hold one are written.
UPDATE kyc_profiles SET pan_hash = '' WHERE pan_hash <> '';
