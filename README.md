# VALDRÆX — 2027 Life OS

## Life OS 1.1

The Today greeting links to the next active routine or scheduled block. The clock counts down to its scheduled end, then to the end of grace. When several blocks overlap, the earliest active deadline takes priority. The routine card advances through unfinished tasks as you complete them. Open All routines to see the full record.

## Reports and appearance

Open **Reports** or use the `#reports` link. Select a paired bar or a table row to update the monthly headline, completion gauge, task breakdown and trading metrics. Arrows change the six-month window. Current returns to this month. Download report saves the displayed six months in CSV format. Account selection applies to journal metrics only.

Task counts include eligible records through today in India. The percentage uses earned weight divided by total eligible weight across the month. Unfinished tasks still in their recording window are pending. Priorities and habits close at day end. Missing months have no score. Year uses an average across finalized days, so its percentage can differ from Reports. Trading uses live journal entries including unplanned executions, omits backtests and missed trades, and shows recorded realized results in USD. Rule adherence only counts assessed trades.

New workspaces open in Aurora. Choose Afterglow for the darker version, or change the palette under Me. Existing explicit theme choices stay saved. The landscape selector still works on Today.

## Open Life OS

Open the portable HTML in a desktop browser for offline use. For an installable version, follow **Run locally** below and use the browser's install command. On iPhone open the hosted site in Safari and choose Share → Add to Home Screen. Open it once online so the service worker can cache the workspace. Browser profiles, portable files and hosted URLs have separate local storage.

- **Today** shows the current date in India. Use the sliders to move, hide or widen widgets. Focus filters the dashboard. Use the timer for a timed session. Click the score to see eligible tasks and weights.
- **Week** starts Monday. Enter “Backtest NAS100 Tuesday 8am” and check the date and time before saving. Drag an upcoming single block to a different day or open it to edit. Open a recurring block to excuse one date or stop the series. Grace is configurable per block.
- **Trading** retains the journal. Create an account, open Plans, then link executions and backtests. The session clock reflects US daylight saving. Use Review to compare rule adherence and P&L separately. Your own account and contract inputs determine the calculations.
- **Year** starts in 2027. Select a month for weekly averages, a day for the breakdown or Goal for targets and quarterly milestones. Use the arrows to view other years.
- **Notes** saves edits locally as you type. The preview supports headings, emphasis and bold. Dictation depends on the browser and may use its speech service.
- **Me** includes themes, appearance controls, reminders, schedule editing, Classic mode and the setup interview. Export setup to obtain a version 1 JSON template. Keep all its keys and string values, edit it locally or with an assistant, paste into Import setup and inspect the preview. Habits, theme and health targets apply directly. Free-text answers are reference material. Timed schedules and measurable goals have separate editors.

## Scoring and storage

Life OS counts completed weight divided by eligible weight, including priorities, habits, routine tasks and scheduled blocks. The other wellness and market checklists are reference logs. Rest, excused and future dates never reduce completed history. Weekly and monthly aggregates average only finalized scored dates. Change task weights using the routine editor and enable Weighted in Settings. New schedules apply to future snapshots. A scheduled block locks after its chosen grace period. Existing sealed routine completions retain their one-hour server grace rule. Use the historical correction flow for those records. The Classic reports retain their original routine-only formula.

**Backup and restore.** In Me, choose Backup JSON. Keep it private. Restore accepts the earlier unversioned backup or version 2 JSON, shows the record count and opens a separate local copy after Save. Select Return to original workspace to leave it. No restore writes into an authenticated workspace. Use the same browser and URL to reopen your original device records. Backup exports reference chart IDs and do not package the private image files. Keep independent copies of attachments. Trades CSV is for analysis. It cannot restore all workspace data.

## Build and preview

The existing Next.js React and TypeScript host is retained so the Supabase adapters and previous routes keep working. The portable build uses the same browser modules with embedded assets. Run `pnpm portable` to generate `release/VALDRAEX-Life-OS.html`. Run `pnpm build` and `pnpm start` for a production build. Vercel detects Next.js using package.json and the pnpm lockfile. Deploy a non-main branch to Preview. The existing next.config.mjs uses the isolated preview Supabase project when VERCEL_ENV is preview or VOYAGE_PREVIEW is 1. Keep credentials out of source control. Test authentication with a preview account before a production promotion.

Run `pnpm test`, `pnpm typecheck`, `pnpm portable` and `pnpm test:ui`. The Playwright tests use Edge on Windows and Chromium elsewhere. The first two browser suites explicitly exercise Classic mode. The Life OS suite tests the default shell.

## Classic workspace

VALDRÆX is a personal workspace for daily protocols, discipline scoring, trading, fitness and journaling. The hosted app uses Supabase. The standalone edition keeps records in the current browser.

### Personalize Classic Today

Use the landscape button beside the clock to choose a photograph or follow the time of day in India. Automatic mode shows Waikato in the morning, Chamonix in the afternoon, Alpenglow in the evening and Starlight at night. Twilight is available in the picker. The sliders beside Log trade open dashboard customization. Settings includes light and dark themes and a reduced motion option.

The [Alpenglow photograph](https://unsplash.com/photos/snow-capped-mountains-illuminated-by-pink-sunset-light-YLsVvKpNAXc) is by Valomukitse Arva-Zika on Unsplash. The remaining scenes use the landscape assets in this project. All five scenes and the original discipline crystal are included in the offline build. [Lucide](https://github.com/lucide-icons/lucide) icons are bundled with their license in `public/os/icons.mjs`. Regenerate them with `node scripts/icons.mjs` after changing the selection.

The design draws on the [VALDRÆX brief](https://github.com/valdraex/VALDRAEX), the [UI UX Pro Max material guidelines](https://github.com/valdraex/ui-ux-pro-max-skill), [Apple’s navigation and control examples](https://developer.apple.com/videos/play/wwdc2025/284/), [Linear’s interface redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) and [Opal](https://opalapp.com/).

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

## Classic verification

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. The lint command runs JavaScript syntax checks. For isolated Edge browser checks, run `node tests/browser.mjs release/VALDRAEX.html`. Set `BROWSER_PATH` to use another Chromium executable.


