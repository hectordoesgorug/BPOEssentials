# BPO Essentials

![BPO Essentials: Browser tools for BPO teams, virtual assistants, and remote workers.](docs/assets/readme-banner.svg)

A modular web-based toolkit for BPO professionals, virtual assistants and remote workers.

[Open BPO Essentials](https://bpo-essentials.vercel.app/) — Version 0.4.0 offers 46 browser-based utilities across twelve categories. No account is required.

[v0.4.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.0) was published on December 18, 2026 PHT. See the [release notes](CHANGELOG.md#040--2026-12-18) and [deployment record](docs/DEPLOYMENT.md#version-040-publication).

## Version 0.3.0

Version 0.3.0 adds twelve utilities, including [file, image, design and document tools](docs/FEATURE_CATALOG.md#batch-3--file-image-design-and-document-utilities-11) and Holiday Calendar. The Holiday Calendar bundles 2026–2027 dates where official schedules are available and labels partial or unavailable country/year coverage. Its [coverage record](docs/HOLIDAY_CALENDAR_DATA.md) documents jurisdiction limits, sources and update steps. [Release acceptance](docs/TEST_PLAN.md#release-preparation-and-acceptance) is complete within the recorded limitations. Files, signatures, invoice contents and previews are temporary. Download your results before leaving. If a WebP opens in the browser, use **Download ZIP** in the image tools.

**Before upgrading on the same site**, use **Settings → Export backup** in 0.2.1 and keep that file. Close older tabs. Version 0.3.0 upgrades IndexedDB to version 4, uses preference schema 4, imports backup versions 1–4 and writes version 4. Version 0.2.1 cannot open the upgraded database or restore a version 4 backup. If the site rolls back, keep site data intact and return to a compatible build on that same site to recover later edits.

## Original nine tools

| Tool | Route | Behavior |
| --- | --- | --- |
| Word and Character Counter | `/tools/word-character-counter` | Live counts and reading and speaking estimates |
| Case Converter | `/tools/case-converter` | Live conversion in nine formats with a separate output |
| Text Cleaner | `/tools/text-cleaner` | Choose operations and select **Clean Text**. Editing the source or options clears the previous result. |
| World Clock | `/tools/world-clock` | Filter 30 cities by name and select **Add City**. Keep up to 20 clocks in order and choose 12-hour or 24-hour time. |
| Caption Formatter | `/tools/caption-formatter` | Preview three spacing presets and count output characters |
| Hashtag Organizer | `/tools/hashtag-organizer` | Remove duplicates, optionally sort and choose spaces, commas or line breaks |
| JSON Formatter and Validator | `/tools/json-formatter-validator` | Select **Format**, **Minify** or **Validate**. Validation alone clears the output. |
| Base64 Encoder/Decoder | `/tools/base64-encoder-decoder` | Convert between UTF-8 text and standard Base64 as you type. Base64 provides no encryption. |
| URL Encoder/Decoder | `/tools/url-encoder-decoder` | Convert a component or complete URI without visiting or validating the address. |

JSON formatting and minification preserve number spelling, duplicate members and string escapes. They support up to 128 nested containers and 500,000 UTF-16 units of output. If formatting exceeds the output limit, try less indentation or **Minify**. **Validate** checks syntax independently of those limits.

World Clock starts with Manila, New York, London and Sydney in 12-hour time. It uses your device clock and browser time zone data. Day and night use fixed local hours. You can remove all cities and keep the list empty.

Text stays in the browser. The app doesn’t save drafts, outputs or text formatting options. Edits over 200,000 UTF-16 units are rejected in full. Some emoji use multiple units. **Copy Output** writes only on request. If the browser blocks it, select the output and copy manually. See the [text conventions](docs/BATCH_1_SPEC.md) for counting and conversion details.

## New tools in 0.2.0

| Tool | Route | Behavior |
| --- | --- | --- |
| Time Zone Converter | `/tools/time-zone-converter` | Convert a local date and time across cities and time zones. |
| Meeting Planner | `/tools/meeting-planner` | Find shared working hours and export a calendar event. |
| Work Hours Calculator | `/tools/work-hours-calculator` | Total shifts, breaks, regular hours and overtime. |
| Date and Working Days Calculator | `/tools/date-working-days-calculator` | Compare dates or add and subtract calendar or working days. |
| Communication Templates | `/tools/communication-templates` | Prepare replies from built-in or custom templates. |
| Phonetic Alphabet | `/tools/phonetic-alphabet` | Spell letters and numbers using a searchable reference. |
| Focus & Break Timer | `/tools/focus-break-timer` | Run a countdown, Pomodoro session, short or long break, or lunch timer. |
| Daily Checklist | `/tools/daily-checklist` | Organize reusable tasks and reset completion on your schedule. |
| Notes | `/tools/notes` | Write, pin and export plain-text notes in this browser. |
| Performance Metrics Calculator | `/tools/performance-metrics-calculator` | Calculate sixteen contact center metrics with explained formulas. |

Use the [Batch 2 specifications](docs/BATCH_2_SPEC.md) for calculation conventions and limits. Select an occurrence when the same local time happens twice. Meeting Planner checks the whole meeting, including overnight work, and downloads a local calendar file. Work Hours uses wall-clock time, so a daylight saving transition may change actual elapsed time.

The timer runs across pages in the same tab. Reloading stops it. A suspended tab can alert late and sound may be blocked. World Clock uses fixed Monday–Friday, 9 AM–5 PM hours in each city; Meeting Planner retains configurable schedules. Checklist cards can be expanded independently. Daily resets use the device clock and catch up once after missed days. Notes autosave after 500 ms idle. Wait for **Saved** before closing the tab. If saving fails, keep the tab open and copy or download the draft before recovery.

## PDF Compressor development preview

[PDF Compressor](/tools/pdf-compressor) defaults to Balanced raster compression in the browser. Structural Optimization remains available for supported PDF content. Raster mode can remove text, vectors and navigation. Compare the actual sizes and retain the original if the output grows. See the [processing limits](docs/BATCH_4_SPEC.md#pdf-compressor).

## Using the shell

- Search the directory at `/` by tool name, description, category or keyword. Only available tools appear.
- Use the sidebar or mobile menu to open Favorites (`/favorites`) and Recently Used (`/recent`). Use the star on a tool card or workspace to add or remove a favorite. Recently Used shows the latest visit first, even if your device clock moves backward. Each tool appears once with its actual visit time.
- Choose System, Light or Dark in Settings (`/settings`). System follows your device’s appearance. The selection survives reload when IndexedDB is available and the change commits. System can appear briefly while preferences load.

## Local data

Settings estimates serialized usage across preferences, custom template definitions, checklists, notes and saved hashtag collections. These five IndexedDB stores share a 10 MiB budget excluding database overhead. Browser quota may run out sooner. Preferences, favorites, recent visits and World Clock settings stay in this browser profile for this site’s origin. They don’t sync across devices. Clearing browser data can remove them. The app doesn’t encrypt saved data. Other scripts or software with access may read it.

- **Export backup** requests a dated JSON download. Keep it private. Version 4 backups contain preferences, saved notes, checklists, custom template definitions and hashtag collections. They exclude transient inputs, placeholder values, generated responses, active timers, unsaved drafts and unrelated browser data.
- **Restore backup** checks a local JSON file up to 12 MiB before asking to replace all app data. The release accepts backup formats 1–4. Restoring a version 1 backup removes all newer records and resets new settings. There is no merge. Export a copy first if you want to keep the current data.
- **Clear Recently Used** removes only visit history. **Clear All Data** removes saved records, resets preferences to defaults, returns to System appearance and then removes any older localStorage copy. A revision stays in IndexedDB to prevent reimport. Both require confirmation. Downloaded files remain on disk.

Saving requires writable IndexedDB. If storage is unavailable, changes are temporary. You can export temporary preferences, but restore and clearing require access. Allow site storage and reload to resume saving.

With larger text, the header can wrap and the version remains available in Settings. Each tool has a distinct browser tab title. When you remove a favorite from Favorites or a city from World Clock with the keyboard, focus follows the remaining items. Removing the last one returns focus to the Favorites heading or the city controls.

Wait for **Updating preferences…** above the page heading to finish before reloading or leaving. Export waits until updates finish. A browser may prompt you before leaving during a manual save. Mobile browsers can omit the warning and forced closure can interrupt a save. Automatic visits never trigger it. Switching tools within the app keeps the shared preference service active.

Tabs apply edits in turn. A later selection of the same setting takes precedence. If data changes during confirmation, review it and confirm again. Clearing history checks only the visit list.

Tabs use BroadcastChannel to announce changes. If unavailable, another tab may show an older value until focus returns or the page reloads.

### Moving between versions

Close or refresh older tabs. The first launch imports valid preferences from localStorage once and keeps that copy until **Clear All Data**. New changes live in IndexedDB. Older tabs can still modify their own copy. Those edits won’t be merged. If cleanup fails after reset, the app reports it and continues using the reset values.

Before upgrading from 0.1.0 to 0.2.0 or 0.2.1 on the same origin, export a version 1 backup. The upgrade preserves valid preferences. Rolling back the website leaves the browser database upgraded. Version 0.1.0 cannot open that database or read a version 2 backup. Keep a current version 2 export for use in a compatible build.

If saved data is unreadable or from an unsupported version, ordinary edits leave it untouched. If Settings allows recovery, restore a compatible backup or confirm a reset. For a blocked upgrade close old tabs. If migration fails, use a compatible build to inspect the original data.

## Browser compatibility

We target current Chrome, Edge, Firefox and Safari. Local Windows checks cover Chromium, installed Chrome and Edge, Playwright Firefox and WebKit. For the first release the owner tested Chrome on a Poco X6 running Android 16. The 0.2.0 preview received a satisfactory Android visual review. Native Safari on macOS and iOS remains untested. See [test results and limitations](docs/TEST_PLAN.md). Browser restrictions can prevent clipboard access or persistent storage. An internet connection may be needed to load pages. Offline use is not guaranteed.

## First release

The first public release launched with nine utilities and displayed `In development · v0.1.0`. [Version 0.2.0](CHANGELOG.md#020--2026-12-15) displayed `v0.2.0` without the development label. The annotated tag and [GitHub Release v0.1.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.1.0) were published on December 14, 2026. See the [deployment record](docs/DEPLOYMENT.md#first-public-release).

## Planning documentation

- [Project specification](docs/PROJECT_SPEC.md)
- [Design decisions](docs/DESIGN_DECISIONS.md)
- [Feature discovery](docs/FEATURE_DISCOVERY.md)
- [Feature catalog](docs/FEATURE_CATALOG.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Foundation specification](docs/FOUNDATION_SPEC.md)
- [Batch 1 tool specifications](docs/BATCH_1_SPEC.md)
- [Batch 2 specifications](docs/BATCH_2_SPEC.md)
- [Batch 3 specifications and development inventory](docs/BATCH_3_SPEC.md)
- [Batch 4 specifications](docs/BATCH_4_SPEC.md)
- [Roadmap](docs/ROADMAP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Repository development instructions](AGENTS.md)
- [Development guidelines](docs/DEVELOPMENT_GUIDELINES.md)
- [Test plan](docs/TEST_PLAN.md)
- [Progress](PROGRESS.md)
- [Changelog](CHANGELOG.md)

## Development

Use Node.js 26.13.0 LTS (see [.nvmrc](.nvmrc)) with its bundled npm 11.20.0. From the repository root on Windows or Linux, run

```sh
npm ci
npm run dev
```

If PowerShell blocks `npm.ps1`, use `npm.cmd` in place of `npm` and `npx.cmd` in place of `npx`.

Open [localhost:3000](http://localhost:3000). Stop the server with Ctrl+C. No environment file or external service is required. The npm scripts set `NEXT_TELEMETRY_DISABLED=1` for Next.js without changing machine settings.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check source and configuration with ESLint |
| `npm run typecheck` | Generate route types and run strict TypeScript checks |
| `npm test` | Run Vitest once |
| `npm run build` | Create a production build |
| `npm run start` | Serve the build locally |
| `npm run test:e2e` | Start the production build on port 3100 and run Chromium regression tests |

Run `npx playwright install chromium --only-shell` before the first browser test and rebuild after application changes. See the [test plan](docs/TEST_PLAN.md) for Linux prerequisites and CI.

## License

Project source code and original documentation are licensed under the [MIT License](LICENSE). Third-party materials retain their respective licenses. Settings → About BPO Essentials shows the application version and links to both local license sections and the GitHub repository. See the [third-party notices](public/third-party-notices.txt) and [distribution inventory](THIRD_PARTY_NOTICES.md).

## Version 0.4.0

Image-to-Text recognizes one local JPEG, PNG or WebP in six languages. Select a rectangular region or use the whole image, then edit, copy or download the text. Recognition quality varies with the image.

PDF-to-Word Converter offers simplified editable text and page-image output. Complex layouts can change in editable mode. PDF Editor adds visual overlays and organizes pages. Whiteout can leave underlying content recoverable. Keep the original PDF and download the validated result when ready.

Version 0.4.0 adds 15 utilities to the directory. Files and editing sessions remain in memory. IndexedDB, preferences and backups remain at version 4. See the [release acceptance record](docs/TEST_PLAN.md#v040-release-acceptance) for verification and accepted limitations.
