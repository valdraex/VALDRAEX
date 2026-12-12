# VALDRÆX

VALDRÆX is a personal workspace for daily protocols, discipline scoring, trading, fitness and journaling. The hosted app uses Supabase. The standalone edition keeps records in the current browser.

## Run locally

- Install Node.js 24 and pnpm, then run `pnpm install --frozen-lockfile` and `pnpm dev`. Open the root route to use Supabase sign-in.
- Run `node serve.mjs` and open http://127.0.0.1:4173 for the device-only PWA. On Windows, `Open-VALDRAEX.cmd` starts it.
- Run `node scripts/portable.mjs release/VALDRAEX.html` for the standalone HTML. Keep the file path and browser profile stable to retain device records.

## Workspace data

Open Settings to sign in, export records or set quiet hours. Device and signed-in records have separate storage. Private images are stored under the authenticated owner in Supabase Storage and cached in the current browser's IndexedDB. JSON and trade CSV exports contain records, with attachments referenced by ID. Copy attachments separately before deleting a browser profile or workspace.

The Next.js app defaults to the existing VALDRÆX Supabase project using its public publishable configuration. To point it at another authorized project, set both Supabase variables from `.env.example` and apply its migration. Configure the site URL and allowed email callback URLs in Supabase Auth before using account creation, email confirmation and password recovery on a new hostname. The optional Firebase adapter remains available for existing configured installations via `NEXT_PUBLIC_WORKSPACE_PROVIDER=firebase`. Each build uses one provider.

- Daily scores use completed eligible effective weights divided by total eligible effective weights. A protocol's configured weight is allocated proportionally among its tasks. Rest days and future days are excluded. The day keeps a snapshot of the routine so later template edits preserve closed history.
- Weekly and monthly scores include the current day's progress. The current day enters the streak when it reaches its threshold.
- New York trading blocks display in India time and adjust for New York daylight saving. Calendar activity and quiet-hour inputs use India time.
- Brokerage data is entered manually in USD. Financial performance and rule adherence are calculated separately.
- The Reminders bell next to the India-time clock opens custom timed alerts, daily and weekly recurrence, protocol alerts, quiet hours, and a test alert. In-app protocol reminders default to enabled for workspaces without an explicit selection.
- Keep the workspace open for scheduled reminders. The standalone HTML shows in-app alerts. On the hosted or localhost version, select **Enable system alerts** and grant browser permission.

## Verification

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. The lint command runs JavaScript syntax checks. For isolated Edge browser checks, run `node tests/browser.mjs release/VALDRAEX.html`. Set `BROWSER_PATH` to use another Chromium executable.

See [BUILD_STATUS.md](BUILD_STATUS.md) for the verification and release notes.
