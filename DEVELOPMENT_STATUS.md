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

## Deployment
- Preview 74e2a3f on codex/pirate-king-preview is READY on the existing Next.js project. https://valdraex-discipline-e4sqshvwt-valdraex-5526.vercel.app/
- Authenticated Vercel HTTP checks returned 200 for root, compiled workspace, UI, core, CSS, manifest and service worker. Deployed auth chunk contains the isolated project ID and voyage_sync, with no production ID.
- Next step is owner review. Verify email redirects and mobile install before release. After explicit production approval, check current production schema and backup, apply the two new migrations in order, then rebuild with production environment variables and verify. Do not promote the preview bundle with sandbox credentials.


## Cover update · 12 December
- Full-screen first visit with Gear Five, Zoro and Straw Hats, using the three user-supplied files. Pause, swipe or use arrow keys. Backgrounds in the top bar has a replay control and individual dashboard scenes. Cinzel from Fontsource under OFL 1.1. Reference https://the-one-piece.net/en/ used for art direction only.
- Changed public/os/ui.mjs and style.css, WebP variants, zoro.mp4, Cinzel and its license, public/sw.js, scripts/portable.mjs and tests/browser.mjs. Rebuilt release/VALDRAEX-Pirate.html. No schema, credential or account changes.
- Passed 12 tests, syntax and types, Next build, browser suite with new cover checks, offline HTML, plus compiled mobile sign-in navigation, reduced motion and reload. Zoro uses the poster if video cannot load offline.
- Next verify the updated deployment. Check rights to the supplied fan artwork before a public release. Keep production unchanged pending approval.

## Discipline OS · Icon release · 13 December 2026
- Replaced the 32-icon set with enamel and brass artwork. Added a new mobile dock, compact Protocols heading, icon actions, group progress, completion seals, locks and larger check targets. Includes the dashboard Haki replay, supplied Zoro clip, animated headings and reduced motion support.
- Changed public/os/{ui.mjs,style.css,relics.webp,emblems.webp,haki.webp}, public/sw.js (v11), tests/browser.mjs, scripts/haki/{insignia,haki}.cjs and DEVELOPMENT_STATUS.md. No account, database or schema changes.
- Passed lint, types, 14 tests, Next production build and Edge desktop, mobile and standalone workflows. Added mobile dock checks at 320, 350, 390 and 430 px. Local package release/VALDRAEX-Haki.html. Set VX_ICON_PREVIEW to capture mobile fixtures.
- Next verify the Vercel preview, publish on valdraex-discipline-os and verify production assets. Native install testing and offline Windows repackaging remain separate.

## Focus and quick access · 13 December 2026
- Added a session timer on Home and Protocols, a searchable Ctrl+K menu, task jumps, a rank-relative ship progress bar and an updated dashboard. Timer state belongs to this tab and account. Reload resumes the timer. No automatic task completion or changes to cloud data.
- public/os/{controls.mjs,ui.mjs,style.css}, public/sw.js v12, app/page.tsx, components/{motion,ui/kbd}.tsx, package.json, pnpm-lock.yaml, scripts/{portable,windows,haki}, installer, Playwright config, .gitignore and tests. Next uses GSAP, @gsap/react, NumberFlow and a shadcn keyboard shortcut component. Standalone uses native controls and CSS motion.
- Passed lint, types, 14 unit tests, Next build and 9 browser tests including four widths, timer expiration, pause, reload, keyboard navigation, task lookup, scoped accessibility, reduced motion and layout stability. Run pnpm build and pnpm test:ui with VX_NEXT=1. Additional desktop, mobile and standalone workflows passed. Packaged release/VALDRAEX-Focus.html and unsigned release/VALDRAEX-Focus.exe (Windows x64 1.2.0, .NET Framework 4.8 and Edge WebView2).
- Next verify Vercel preview and production, then Windows self-test in both modes. Actual phone PWA refresh remains unverified.

## Focus alarms · 13 December 2026
- Gaming and all Focus sessions have an optional scheduled chime, Test sound, Stop alarm and a compact completion banner. Permission-based browser notifications work while the page runs. Sessions stay per tab and account. Pause and reset cancel the in-app alarm. No game, task or cloud data changes.
- public/os/{controls.mjs,ui.mjs,style.css}, public/sw.js v13, tests/discipline.spec.mjs, scripts/windows/{Build.ps1,Valdraex.cs}. Packaged VALDRAEX-Alarm.html and unsigned Windows x64 VALDRAEX-Alarm.exe 1.2.1 with a native timer for Live and Offline.
- Passed lint, types, 14 unit tests, Next build, 11 Edge tests and desktop/mobile/portable workflows. Verified Web Audio signal, hidden-page simulation, single notification, dismissal, pause, mute, reload, reset, compact banner, form preservation and iPhone shortcut link countdown.
- Web audio requires a running page. For iPhone gaming, set up VALDRAEX Timer in Shortcuts and run it from Focus or set a separate Clock timer with Siri. Clock runs independently. Physical phone and speaker output unverified.
- Next check Vercel preview and production, then run the Windows alarm self-test.
