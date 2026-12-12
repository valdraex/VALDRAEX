# VALDRÆX — Pirate King edition · 12 December 2026

Work continues on codex/pirate-king-preview from 5a1790d. Production data and deployment are unchanged. Require owner acceptance of the verified preview before production migration or promotion.

## Implemented
- Existing Next.js app plus standalone release. Seven editable routines, IST days, New York sessions, snapshot weights, scheduled rest, holidays, streaks, history, calendar and manual corrections. Equal completion is the default. Choose timed credit for 75% grace credit. Changes start tomorrow. Corrections adjust personal stats separately from sealed history and rank.
- Manual accounts, fees and slippage, drawdown estimates, risk warnings, trade search, edit, soft delete and restore, private screenshots, hypothetical execution reviews, PNG export, reading, goals, reviews, ranks and reminders. No broker connection or background push.
- Figma tokens in DJ4crAR8s3iHKpuc0xCQis. Local Inter and Bangers with licenses. Hokusai, The Great Wave, The Met, public domain, https://www.metmuseum.org/art/collection/search/36491. Procedural wind overlay. No AI illustrations included.

## Files and data
- public/os/{core,ui,icons}.mjs, style.css, two wave WebPs, wind.mp4, font files and licenses, public/sw.js, scripts/{icons,portable}.mjs and serve.mjs. Local release/VALDRAEX-Pirate.html leaves the old HTML intact.
- lib/{supabase,workspace}.ts and next.config.mjs. Existing records and private bucket with owner policies. Applied 20261212151019_voyage_clock and 20261212162840_daily_completion in isolated Supabase loljfavwxjpyqpghgpeq only. voyage_sync enforces timestamps, locks and original scores. Cloud check-ins require a connection. Device mode works offline and uses local time.
- tests/core.test.mjs, tests/browser.mjs, tests/voyage.sql. Run SQL only in isolated QA. Run pnpm lint, pnpm test, pnpm typecheck and VOYAGE_PREVIEW=1 pnpm build. Run node scripts/portable.mjs release/VALDRAEX-Pirate.html then node tests/browser.mjs release/VALDRAEX-Pirate.html.

## Evidence and remaining checks
- 12 unit tests, syntax checks, TypeScript, optimized build and Edge workflows across 320, 375, 390, 430, 768, 1024 and 1440 px passed. Includes offline and portable reload, reminders, task lock, grace, rollover, historical adjustment, local images, zoom, trade edits, goals, reading and journal drafts.
- Two disposable preview users tested password login, owner record merge, private image upload and byte-matched download, cross-user denial, note reload, UI task submission and logout. Cleaned up test users, rows and images. SQL checked anon restrictions, direct write denial, server timestamps and immutable completions.
- Pending manual verification of signup and recovery email redirects, real iOS/Android installs, export appearance and all motion states. Default Supabase email delivery has restrictions. JSON contains image references only. Review custom account rules with the firm's data. No claims of full-device coverage.

Next deploy the checked commit as a Vercel preview of valdraex-discipline-os, verify the live bundle targets the isolated project, then obtain owner approval.
