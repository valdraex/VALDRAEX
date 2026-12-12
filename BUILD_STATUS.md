# Build status

## Delivered in this milestone

- Today, Calendar, Trading, Journal, Profile, Protocols, Fitness and Analytics.
- Editable routine and task ordering, duplication and deletion. Date snapshots, weighted discipline, consistency and streaks.
- Trading accounts, manual balance and equity history, premarket plans, execution journal, private screenshots and replay comparisons.
- Searchable dated journal, autosaved text drafts, Markdown formatting controls and private image attachments. Fitness activity, workout templates, training and recovery history.
- Reorderable dashboard modules, light and dark themes, original progress-responsive crystal, motion preferences, mobile navigation and dismissible sheets.
- Supabase sign-in, owner-scoped records and uploads, reconnect retries and a legacy Firebase adapter. Standalone PWA and portable HTML remain available.

## Verification

- Next.js production build and eight scoring and record serialization tests passed.
- Headless Edge verified local CRUD, chart upload and readback, journal drafting, dashboard preferences, offline reload and date rollover. Checked desktop and 375, 390 and 430 px mobile widths and inspected screenshots at 1440 and 390 px.
- Figma holds seven CSS-mapped color variables per theme in separate collections because the file supports one mode per collection.
- Supabase policy inspection and a rolled-back two-account SQL test verified owner record writes, owner storage access, cross-account denials, and merged checkbox changes. The test surfaced a JSON merge precedence bug fixed by the second migration.
- Existing Vercel production has been left in place. Preview status is reported with the delivery.

## Remaining coverage

- Confirm email delivery and callback URLs on the target preview hostname, then exercise real browser sign-in, two-device sync and authenticated end-to-end binary upload.
- Closed-app web push, device-specific iPhone PWA verification, dashboard background and avatar uploads, and arbitrary locale time zone preferences remain open.
- Fitness exercises and screenshot annotations use text fields. Screen changes have a platform view transition where supported. Shared-element expansion between screens, continuous parallax, detailed milestone motion and live broker connections remain open.
- The signed-in workspace uses an account-scoped browser cache. First visit, new authentication and binary upload require connectivity. Existing device records are available in the device workspace.
