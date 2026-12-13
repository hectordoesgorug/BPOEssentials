# Application foundation

**Status:** Version 0.0.7 connects the shell, preferences and backup workflow to all nine Batch 1 tools.

## Application shell and routes

- The Next.js App Router shares the [application shell](ARCHITECTURE.md) across pages. The sidebar switches to a modal drawer below 56rem.
- Home: a searchable categorized directory of completed, approved tools, without personalized homepage sections.
- Shared navigation: Home, Favorites, Recently Used, available tool categories and Settings. Favorites and Recently Used have separate views, accessible from the desktop collapsible sidebar and mobile navigation drawer. Hide empty categories and unfinished tools.
- Shared routes are `/`, `/favorites`, `/recent` and `/settings`. Text Tools adds `/tools/word-character-counter`, `/tools/case-converter` and `/tools/text-cleaner`. Time & Scheduling adds `/tools/world-clock`. Social Media adds `/tools/caption-formatter` and `/tools/hashtag-organizer`. Developer Tools adds `/tools/json-formatter-validator`, `/tools/base64-encoder-decoder` and `/tools/url-encoder-decoder`. The typed registry supplies stable IDs, names, descriptions, categories, icons, keywords, routes and availability. Use standard links and browser navigation. Unknown routes show an appropriate not-found page.
- Search matches names, descriptions, categories and predefined keywords case-insensitively. Star buttons sit beside tool links on cards and in workspace headers. Favorites and Recently Used preserve registered IDs but hide unavailable entries. Opening an available tool moves it to the top of Recently Used. Searches, prefetches and shared pages do not count.
- Keep shared controls consistent; use accessible labels, visible focus, keyboard operation, responsive layouts and reduced-motion support. Use a collapsible sidebar on wider screens and a dismissible drawer on narrow screens. Choose breakpoints using actual layout tests instead of device-specific assumptions.
- Use Light, Dark and System themes; default to System. Use semantic theme tokens and Lucide icons. The SVG symbol, wordmark and teal palette await visual acceptance. The theme persists when storage is writable and Web Locks are available. Reset returns to System.

## Batch 1 persistent state

The app stores a single JSON record under `bpo-essentials:state` in localStorage. Do not introduce IndexedDB or a generic storage framework. Use a small typed storage helper and validate persisted values. Browser storage is scoped to the site origin and browser profile; it is not a secure vault or cross-device sync.

### Schema version 1

| Field | Type and constraints |
| --- | --- |
| schemaVersion | Integer 1 |
| theme | system, light or dark |
| favorites | Array of unique approved tool IDs |
| recents | Up to 20 entries shaped like `{ toolId, lastVisited }`, unique by registered ID, most recent navigation first. Array order controls display. Reopening a tool moves it to the front with the device time, preserving the relative order of other entries. Equal and decreasing device times are valid. UTC timestamps use `Z` with optional fractional seconds (1–3 digits). |
| worldClock | `{ cityIds, format }` with unique supported city IDs and `12h` or `24h` |

Defaults are System, empty favorites and recents, and `12h` with `manila`, `new-york`, `london` and `sydney` in that order. Version 1 records and backups accept zero to 20 unique IDs in selection order from the [30-city catalog](../src/lib/clock.ts). Existing four-city and intentionally empty selections require no migration. New selections append to the list. All fields are required. Extra fields and unrecognized IDs are rejected.

A missing key uses defaults without writing. Blocked reads or missing Web Locks allow temporary changes and disable restore and clearing. Readable saved preferences remain available. Invalid or unsupported records remain untouched until confirmed recovery. Rejected lock requests and failed writes report failure and refresh visible data. Storage events reread the key without dismissing errors.

Version 1 records and backups remain readable without migration. Builds through 0.0.6 required descending timestamps. Before rolling back, export a backup and check visit order. An older build can reject the entire record or backup if a later array entry has a later timestamp.

## Settings and backup

- Theme control, visible application version, local data usage (approximate UTF-8 bytes of the stored JSON value only), backup export, restore, clear recent tools and clear all application data.
- Manual export: a JSON envelope with format identifier bpo-essentials-backup, integer backupVersion 1, exportedAt UTC ISO 8601 timestamp and state containing the supported versioned record above. The download uses `bpo-essentials-backup-YYYY-MM-DD.json` with the UTC export date. Exclude temporary content. Inform users that backups may contain private information.
- Restore: accept a user-selected JSON file, check the 1 MiB limit before reading UTF-8 data, parse and validate the entire supported schema and bounds before asking for replacement confirmation. Reject malformed, incompatible or unsupported data. Do not merge.
- Check the confirmed record again under the preference lock. A changed raw value cancels restore or reset. Clearing Recently Used checks the ordered history including timestamps and preserves unrelated edits. Require fresh confirmation on a mismatch. Never retry automatically.
- After confirmation, replace the single application record using a single localStorage setItem operation. Update visible state only after success; on failure report the error and retain the previous record and UI. Do not clear the storage area as part of restore. Preserve unrelated storage keys. Unsupported future schema versions are not silently migrated or downgraded.
- Clearing Recently Used requires confirmation and affects only recent entries. Clear all data requires confirmation and restores default application state; remove only application-owned data. Do not call localStorage.clear(). Do not claim secure erasure of browser or operating-system copies.

## Foundation acceptance checks

Verify responsive shell, keyboard navigation and focus, direct tool routes, search, favorite toggles, recent ordering/deduplication and absence of unfinished tools from production discovery. Verify System theme behavior and persistence of explicit theme preferences. Verify localStorage loading, valid reload, intentionally empty lists, unavailable storage, malformed state, quota/write failures, valid backup round trip, invalid/incompatible backup rejection before mutation, confirmation cancellation, clearing recents and application-only reset. Verify no text content in persistent state, outbound requests or backups.

## Initialization boundary

The first implementation milestone establishes the runnable application, compatible pinned Node.js LTS and dependencies, npm lockfile, TypeScript configuration, a minimal framework page, project checks and lightweight GitHub Actions CI. The shell follows initialization. Persistence and individual tools remain separate milestones. Keep unfinished utilities out of public navigation. No Vercel connection or public deployment before approved setup and release controls.
