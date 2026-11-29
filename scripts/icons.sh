#!/usr/bin/env bash
# Renders the share card (apps/web/public/og.png, 1200 by 630) in the new logo: the app icon beside the wordmark and the card's three lines
# (scripts/icons/og.mjs, the installed Chrome through puppeteer-core, the self-hosted font, colours from app.css; 2026-11-29). The app's
# icons and favicons are drawn by `node scripts/icons/build.mjs` from the logo itself; run it first when the icon changes, since the card
# reads its icon-512.png. ICONS_CHROME can point at any Chrome or Chromium binary.
set -e
cd "$(dirname "$0")/.."
node scripts/icons/og.mjs
