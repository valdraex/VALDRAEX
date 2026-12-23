# VALDRÆX trading journal

Open Trading and choose an account and trading date. Overview shows the account observations, daily risk estimate, realized net result, discipline score and session plan. Plans holds daily plans, weekly plans, reusable playbooks and the original premarket notes. Use **Log trade** on a plan to keep an immutable copy of it on the execution. Journal includes the account's executions, filters, CSV transfer and a details drawer. Review compares the original plan with execution and a linked replay.

## Calculation basis

The journal reports in USD. Record a broker contract specification or reference execution and select lots, contracts or units. Supply value per full point per size unit, tick size and tick value, or a completed reference execution with its entry, exit, size and gross USD P&L. Use a reference from the same broker, symbol, size unit and currency basis. For another quote currency, enter USD per currency unit. These calculations apply to linear instruments. The app relies on the contract evidence entered by the user.

Initial all-in risk is stop distance × position size × point value × currency rate, plus estimated costs. Planned R uses expected reward less estimated costs. Realized R uses realized proceeds less actual fees, plus signed swap, divided by the frozen original risk. Weighted fills and partial exits are entered one per line as size, price. Fill-derived results include the quoted spread. Extra slippage cost applies only to manually entered gross P&L. Initial risk stays frozen during later edits. The review's cumulative net curve is grouped by journal execution date. It cannot reconstruct the timestamp of each exit or intraday equity.

The reproducible USD example uses a $5,000 pre-trade balance, 0.5 lots, $10 per point per lot, a 20-point stop and $2 estimated costs. It produces $102 risk, 2.04% risk and 1.94R on $198 net. Missing valuation inputs block new estimates. Earlier records retain their original risk values and may still require checking against a broker statement.

## Storage, migration and rollback

Existing local keys, record IDs, Supabase table, owner isolation, authentication, screenshot bucket and sync adapter are retained. Existing protocols, reminders, time locks, calendar, fitness, daily journal, growth, analytics, themes, media, account management, screenshot comparison, settings and backup tools remain available. No destructive migration runs on startup. New plans use plan~ keys. New or edited trade records include a version and frozen plan/risk data. Form drafts are browser-local and scoped to the signed-in workspace, account and record. Reselect unsaved image files after reload.

For rollback, retain the full v2 JSON export and original screenshots. Run `node scripts/journal-rollback.mjs full-export.json legacy-copy.json` to produce a separate older-reader copy. The command refuses to overwrite an existing output. Original legacy executions edited in v2 are restored from their saved pre-edit snapshots. New live executions are flattened to realized net. Plans, simulated and missed executions remain in the full v2 backup. Test the copy in a disposable browser profile before any restore. An older app pointed directly at v2 records can misclassify simulated trades.

## Connections

CSV import expects ticket, date, instrument and net, with optional time (IST), direction and setup. Import one account at a time. Repeated account/ticket pairs are skipped. Imported net is already after costs. R is unavailable without original risk. The review assistant answers locally from the selected account and dates. It sends no journal data to a model. MT5 has no configured investor bridge. Automated broker fills, live equity and floating P&L require a server-side read-only integration and broker contract metadata.

## Local verification

Run the test, lint and typecheck scripts from package.json, then build Next.js. Run `node tests/browser.mjs release/VALDRAEX-Journal.html` after generating that portable file with scripts/portable.mjs. The Playwright suite includes a returning-user fixture, account switching and before/after captures. For Windows environments requiring a localhost debugging port, set VX_EDGE_PORT to an unused port and run Playwright with one worker. All screenshots in release/journal-qa use isolated synthetic records. The before screenshots use the previous Alarm portable release.
