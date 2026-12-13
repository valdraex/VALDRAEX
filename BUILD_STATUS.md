# Build status

## Local landscape release

- The Today screen now includes a landscape picker, quick dashboard customization, a crystal that responds to the daily score, and links to the next protocol or calendar. The sidebar condenses on tablets, and the phone layout uses a floating tab bar.
- The standalone builder embeds the Lucide module and all landscape files. The PWA cache includes those same assets so navigation survives offline reloads.
- Local verification covers 1440 px desktop, 1024 and 768 px tablet widths, 430, 390 and 375 px phone widths, theme and landscape selection, and standalone persistence. The browser tests use a temporary Edge profile.
- This release updates the local files. The deployment links below describe earlier builds.

## Delivered in this milestone

- Reminders bell, custom IST times, repeat schedules, alert pause, quiet hours, delivery tests, and glass controls on Today. Browser coverage includes delayed ticks, duplicate suppression, quiet-hour suppression, system notifications, and portable in-app delivery.
- The [reminders and glass preview](https://valdraex-discipline-r853cjbds-valdraex-5526.vercel.app/) serves the updated app shell, styles, UI module and service worker. Application source commit: `631ea54fa9b0cee6d09dde923c1a39e043a0f03c`.

- Today, Calendar, Trading, Journal, Profile, Protocols, Fitness and Analytics.
- Editable routine and task ordering, duplication and deletion. Date snapshots, weighted discipline, consistency and streaks.
- Trading accounts, manual balance and equity history, premarket plans, execution journal, private screenshots and replay comparisons.
- Searchable dated journal, autosaved text drafts, Markdown formatting controls and private image attachments. Fitness activity, workout templates, training and recovery history.
- Reorderable dashboard modules, light and dark themes, original progress-responsive crystal, motion preferences, mobile navigation and dismissible sheets.
- Supabase sign-in, owner-scoped records and uploads, reconnect retries and a legacy Firebase adapter. Standalone PWA and portable HTML remain available.

## Verification

- JavaScript syntax checks, TypeScript, the Next.js production build and eight scoring and record serialization tests passed.
- Headless Edge verified local CRUD, chart upload and readback, journal drafting, dashboard preferences, offline reload and date rollover. Checked desktop and 375, 390 and 430 px mobile widths and inspected screenshots at 1440 and 390 px.
- Figma holds seven CSS-mapped color variables per theme in separate collections because the file supports one mode per collection.
- Supabase policy inspection and a rolled-back two-account SQL test verified owner record writes, owner storage access, cross-account denials, and merged checkbox changes. The test surfaced a JSON merge precedence bug fixed by the second migration.
- The local production Next.js build loaded at 1920 px and rendered the sign-in, account creation and password reset forms.
- Vercel built and served the [protected preview](https://valdraex-discipline-9tkfj1fjr-valdraex-5526.vercel.app/). The app root, UI module, PWA manifest and service worker returned HTTP 200. The preview was built from the workspace source in commit `0549c5d6b3dafc2cdd3b399c0e71b9918d53c561`. The production release remains on its existing deployment.

## Remaining coverage

- Confirm email delivery and callback URLs on the target preview hostname, then exercise real browser sign-in, two-device sync and authenticated end-to-end binary upload.
- Closed-app web push, device-specific iPhone PWA verification, dashboard background and avatar uploads, and arbitrary locale time zone preferences remain open.
- Fitness exercises and screenshot annotations use text fields. Screen changes have a platform view transition where supported. Shared-element expansion between screens, continuous parallax, detailed milestone motion and live broker connections remain open.
- The signed-in workspace uses an account-scoped browser cache. First visit, new authentication and binary upload require connectivity. Existing device records are available in the device workspace.
