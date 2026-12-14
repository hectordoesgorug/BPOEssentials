# Application foundation

**Status:** Unpublished version 0.1.0 connects the shell, preferences and backup workflow to all nine Batch 1 tools.

## Application shell and routes

- The Next.js App Router shares the [application shell](ARCHITECTURE.md) across pages. The sidebar switches to a modal drawer below 56rem.
- Home: a searchable categorized directory of completed, approved tools, without personalized homepage sections.
- Shared navigation: Home, Favorites, Recently Used, available tool categories and Settings. Favorites and Recently Used have separate views, accessible from the desktop collapsible sidebar and mobile navigation drawer. Hide empty categories and unfinished tools.
- Shared routes are `/`, `/favorites`, `/recent`, `/settings` and `/licenses`. Settings shows the package version and development label. Both license sections must work by keyboard without external requests. Only explicit activation of the source link opens GitHub. Text Tools adds `/tools/word-character-counter`, `/tools/case-converter` and `/tools/text-cleaner`. Time & Scheduling adds `/tools/world-clock`. Social Media adds `/tools/caption-formatter` and `/tools/hashtag-organizer`. Developer Tools adds `/tools/json-formatter-validator`, `/tools/base64-encoder-decoder` and `/tools/url-encoder-decoder`. The typed registry supplies stable IDs, names, descriptions, categories, icons, keywords, routes and availability. Use standard links and browser navigation. Unknown routes show an appropriate not-found page.
- Search matches names, descriptions, categories and predefined keywords case-insensitively. Star buttons sit beside tool links on cards and in workspace headers. Favorites and Recently Used preserve registered IDs but hide unavailable entries. Opening an available tool moves it to the top of Recently Used. Searches, prefetches and shared pages do not count.
- Keep shared controls consistent; use accessible labels, visible focus, keyboard operation, responsive layouts and reduced-motion support. Use a collapsible sidebar on wider screens and a dismissible drawer on narrow screens. Choose breakpoints using actual layout tests instead of device-specific assumptions.
- Use the product name alone for Home and `Page name · BPO Essentials` elsewhere, including `Page Not Found`. On saved lists, card headings follow the page heading directly. On Home, they sit under category headings.
- Reflow the header, tool headings, settings and editor controls as space narrows or text grows. Keep the version available in Settings and allow long values to wrap. Preserve browser zoom and keyboard access.
- When a focused removal control disappears, prefer the next remaining item, then the preceding one. Empty Favorites returns focus to its heading. Empty World Clock uses the city selector or the filter if there are no matches. Respect subsequent focus changes. Open oversized confirmations at their heading so keyboard users can review the warning. After confirmation, focus Local data while the action is disabled.
- Use Light, Dark and System themes; default to System. Use semantic theme tokens and Lucide icons. The SVG symbol, wordmark and teal palette passed owner visual review. The theme persists after an IndexedDB transaction commits. Reset returns to System.

Keep controls that need a snapshot disabled through reload, including browsers that restore form state. Capture the trigger before opening a dialog even if pointer activation leaves it unfocused.

## Batch 1 persistent state

The app stores one preference record with a durable revision in [IndexedDB](ARCHITECTURE.md). Browser storage is scoped to the site origin and browser profile; it is not a secure vault or cross-device sync.

### Schema version 1

| Field | Type and constraints |
| --- | --- |
| schemaVersion | Integer 1 |
| theme | system, light or dark |
| favorites | Array of unique approved tool IDs |
| recents | Up to 20 entries shaped like `{ toolId, lastVisited }`, unique by registered ID, most recent navigation first. Array order controls display. Reopening a tool moves it to the front with the device time, preserving the relative order of other entries. Equal and decreasing device times are valid. UTC timestamps use `Z` with optional fractional seconds (1–3 digits). |
| worldClock | `{ cityIds, format }` with unique supported city IDs and `12h` or `24h` |

Defaults are System, empty favorites and recents, and `12h` with `manila`, `new-york`, `london` and `sydney` in that order. Version 1 records and backups accept zero to 20 unique IDs in selection order from the [30-city catalog](../src/lib/clock.ts). Existing four-city and intentionally empty selections require no migration. New selections append to the list. All fields are required. Extra fields and unrecognized IDs are rejected.

### Initialization and recovery

In one read/write transaction, check the database record before consulting `bpo-essentials:state` in localStorage. An existing record takes precedence, even if malformed. With no database record, initialize defaults when the legacy key is absent or copy a valid record exactly. Keep empty lists, event order and device timestamps. Verify the initial commit through an independent read, allowing a later committed revision.

If the first write aborts, the legacy source survives and reload can restart initialization. After commit, reload uses IndexedDB, even if verification was interrupted. Keep the retired legacy value until explicit cleanup. Do not merge edits from older tabs. Close or refresh them. The app never writes new preferences to localStorage.

Blocked legacy reads during initialization, unavailable IndexedDB and unsupported database versions disable destructive actions. Invalid or unsupported preference records stay untouched until confirmed recovery. Ordinary edits can be temporary. Export identifies temporary values. A failed transaction preserves the last known committed state and reports failure.

For downgrade, export version 1 data and verify target compatibility before restoring with the target application. Builds through 0.0.7 only read the legacy storage mechanism. Builds through 0.0.6 can reject an entire record with mixed timestamp ordering. Returning to the newer build uses its own existing database.

### Save lifecycle

Reserve space above the page heading for loading and pending work. Show updates immediately and suppress live announcements for automatic visits. Keep temporary-storage warnings and failure alerts visible. Keep the shared shell alive across tool links. Register a departure warning only for a pending manual persistent edit and remove it after the last one settles. Automatic visits never request one. Browsers can require prior user activation and omit prompts on mobile. There is no unload write or guarantee against termination or power loss.

## Settings and backup

- Theme control, visible application version, local data usage (approximate UTF-8 bytes of the JSON preference payload, excluding database metadata and legacy storage), backup export, restore, clear recent tools and clear all application data.
- Disable export during outstanding changes. Read committed preferences again before download, or identify temporary values explicitly. Exclude the internal revision.
- Manual export: a JSON envelope with format identifier bpo-essentials-backup, integer backupVersion 1, exportedAt UTC ISO 8601 timestamp and state containing the supported versioned record above. The download uses `bpo-essentials-backup-YYYY-MM-DD.json` with the UTC export date. Exclude temporary content. Inform users that backups may contain private information.
- Restore: accept a user-selected JSON file, check the 1 MiB limit before reading UTF-8 data, parse and validate the entire supported schema and bounds before asking for replacement confirmation. Reject malformed, incompatible or unsupported data. Do not merge.
- Recheck the confirmed source, revision and record inside the write transaction. A stale restore or reset needs new confirmation. Check only the ordered visit list including timestamps for Clear Recently Used and preserve other preferences. Never replay rejected changes automatically.
- Restore replaces all preferences. Clear All Data commits defaults with a new revision, then separately attempts removal of the application’s legacy key. Report incomplete cleanup if removal fails. A failed cleanup cannot undo the committed reset or cause automatic reimport. Never clear unrelated keys or databases. Removing browser data manually can remove initialization metadata. No secure erasure guarantee applies.

## Foundation acceptance checks

Verify responsive shell, keyboard navigation and focus, direct tool routes, search, favorite toggles, recent ordering/deduplication and absence of unfinished tools from production discovery. Verify System theme behavior and persistence of explicit theme preferences. Verify IndexedDB initialization, legacy migration, valid reload, intentionally empty lists, unavailable storage, malformed state, quota/write failures, valid backup round trip, invalid/incompatible backup rejection before mutation, confirmation cancellation, clearing recents and application-only reset. Verify no text content in persistent state, outbound requests or backups.

## Initialization boundary

The first implementation milestone establishes the runnable application, compatible pinned Node.js LTS and dependencies, npm lockfile, TypeScript configuration, a minimal framework page, project checks and lightweight GitHub Actions CI. The shell follows initialization. Persistence and individual tools remain separate milestones. Keep unfinished utilities out of public navigation. No Vercel connection or public deployment before approved setup and release controls.
