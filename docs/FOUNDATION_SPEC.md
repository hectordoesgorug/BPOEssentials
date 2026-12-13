# Application foundation

**Status:** Shared foundation scope approved through DD030. The following technical defaults form the implementation baseline, subject to review at the relevant milestone. No application implementation or deployment is authorized by this document.

## Application shell and routes

- Use the approved Next.js and TypeScript stack; prefer the App Router and conventional project layout. Establish the actual layout and compatible dependency versions during initialization.
- Home: a searchable categorized directory of completed, approved tools, without personalized homepage sections.
- Shared navigation: Home, Favorites, Recently Used, available tool categories and Settings. Favorites and Recently Used have separate views, accessible from the desktop collapsible sidebar and mobile navigation drawer. Hide empty categories and unfinished tools.
- Proposed route conventions: /, /favorites, /recent, /settings and /tools/<stable-slug>. The typed registry supplies stable IDs, names, descriptions, categories, icons, keywords, routes and availability. Use standard links and browser navigation. Unknown routes show an appropriate not-found page.
- Search matches names, descriptions, categories and predefined keywords case-insensitively. Favorites can be toggled on available tool cards or pages. Recently Used records actual tool visits, not searches or text inputs.
- Keep shared controls consistent; use accessible labels, visible focus, keyboard operation, responsive layouts and reduced-motion support. Use a collapsible sidebar on wider screens and a dismissible drawer on narrow screens. Choose breakpoints using actual layout tests instead of device-specific assumptions.
- Use Light, Dark and System themes; default to System. Use semantic theme tokens and Lucide icons. Develop an original logo, wordmark and favicon; actual artwork and accent tokens are reviewed during shell work.

## Batch 1 persistent state

Use one namespaced localStorage key (proposed: bpo-essentials:state) containing a versioned JSON record. Do not introduce IndexedDB or a generic storage framework. Use a small typed storage helper and validate persisted values. Browser storage is scoped to the site origin and browser profile; it is not a secure vault or cross-device sync.

Proposed schema version 1:

| Field | Type and constraints |
| --- | --- |
| schemaVersion | Integer 1 |
| theme | system, light or dark |
| favorites | Array of unique approved tool IDs |
| recents | Array of unique approved tool IDs with UTC ISO 8601 last-visited timestamps; most recent first, up to 20 |
| worldClock | Selected city IDs from the bundled catalog and format (12h or 24h) |

Default state: System theme, empty favorites and recents, and World Clock defaults from the tool specification. Proposed clock format: 12-hour. Respect an intentionally empty city list. Validate stable IDs, enum values, timestamps, unique entries and bounded collection sizes. Derive maximum city selections from a documented supported catalog; suggested initial cap of 20. Do not persist temporary tool inputs, outputs, clipboard data or per-use text-processing settings.

Read only application-owned state. Handle missing state with defaults; report unavailable, malformed or incompatible storage without silently overwriting unreadable existing data. Allow temporary in-memory use if persistence is unavailable, with a clear indication. Validate candidate state before writing. Keep previous stored state intact on a failed replacement. Account for changes in other tabs using ordinary browser storage events where useful; simultaneous writes may be last-write-wins and do not require a synchronization engine.

## Settings and backup

- Theme control, visible application version, local data usage (approximate serialized application-state size, not browser-wide usage), backup export, restore, clear recent tools and clear all application data.
- Manual export: a JSON envelope with format identifier bpo-essentials-backup, integer backupVersion 1, exportedAt UTC ISO 8601 timestamp and state containing the supported versioned record above. Use a descriptive .json filename. Exclude temporary content. Inform users that backups may contain private information.
- Restore: accept a user-selected JSON file, apply a small documented size limit (proposed 1 MiB), parse and validate the entire supported schema and bounds before asking for replacement confirmation. Reject malformed, incompatible or unsupported data. Do not merge.
- After confirmation, replace the single application record using a single localStorage setItem operation. Update visible state only after success; on failure report the error and retain the previous record and UI. Do not clear the storage area as part of restore. Preserve unrelated storage keys. Unsupported future schema versions are not silently migrated or downgraded.
- Clear recents affects only recent entries. Clear all data requires confirmation and restores default application state; remove only application-owned data. Do not call localStorage.clear(). Do not claim secure erasure of browser or operating-system copies.

## Foundation acceptance checks

Verify responsive shell, keyboard navigation and focus, direct tool routes, search, favorite toggles, recent ordering/deduplication and absence of unfinished tools from production discovery. Verify System theme behavior and persistence of explicit theme preferences. Verify localStorage loading, valid reload, intentionally empty lists, unavailable storage, malformed state, quota/write failures, valid backup round trip, invalid/incompatible backup rejection before mutation, confirmation cancellation, clearing recents and application-only reset. Verify no text content in persistent state, outbound requests or backups.

## Initialization boundary

The first implementation milestone establishes the runnable application, compatible pinned Node.js LTS and dependencies, npm lockfile, TypeScript configuration, a minimal framework page, project checks and lightweight GitHub Actions CI. Later milestones implement the shell, persistence and individual tools. Keep unfinished utilities out of public navigation. No Vercel connection or public deployment before approved setup and release controls.
