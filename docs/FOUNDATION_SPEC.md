# Application foundation

**Status:** Version 0.2.0 extends the 0.1.0 foundation with [Batch 2 storage](#batch-2-storage-and-backup).

## Application shell and routes

- The Next.js App Router shares the [application shell](ARCHITECTURE.md) across pages. The sidebar switches to a modal drawer below 56rem.
- Home: a searchable categorized directory of completed, approved tools, without personalized homepage sections.
- Shared navigation: Home, Favorites, Recently Used, About, available tool categories and Settings. Favorites and Recently Used have separate views, accessible from the desktop collapsible sidebar and mobile navigation drawer. Hide empty categories and unfinished tools.
- Shared routes are `/`, `/favorites`, `/recent`, `/about`, `/privacy`, `/settings` and `/licenses`. About shows the package version. The development label was removed in 0.1.1. See [registered tool routes](../src/lib/tools.ts). Both license sections must work by keyboard without external requests. Settings links to About. The footer follows the content, links to `/privacy` and `/about#contact`, and stays out of printed and exported documents. Contact opens the user’s email app with a subject for bug reports, tool suggestions or general feedback. Text Tools adds `/tools/word-character-counter`, `/tools/case-converter` and `/tools/text-cleaner`. Time & Scheduling adds `/tools/world-clock`. Developer Tools adds `/tools/json-formatter-validator`, `/tools/base64-encoder-decoder` and `/tools/url-encoder-decoder`. The typed registry supplies stable IDs, names, descriptions, categories, icons, keywords, routes and availability. Use standard links and browser navigation. Unknown routes show an appropriate not-found page.
- Tool breadcrumbs link to Home and the category section. The current tool is plain text. Header actions appear in Reset, Share, Favorite order. Share sends only the registered production URL, excluding query strings, fragments and tool data.
- Search matches names, descriptions, categories and predefined keywords case-insensitively. Star buttons sit beside tool links on cards and in workspace headers. Favorites and Recently Used preserve registered IDs but hide unavailable entries. Opening an available tool moves it to the top of Recently Used. Searches, prefetches and shared pages do not count.
- Keep shared controls consistent; use accessible labels, visible focus, keyboard operation, responsive layouts and reduced-motion support. Use a collapsible sidebar on wider screens and a dismissible drawer on narrow screens. Choose breakpoints using actual layout tests instead of device-specific assumptions.
- Use the product name alone for Home and `Page name · BPO Essentials` elsewhere, including `Page Not Found`. On saved lists, card headings follow the page heading directly. On Home, they sit under category headings.
- Reflow the header, tool headings, settings and editor controls as space narrows or text grows. Keep the version available in About and allow long values to wrap. Preserve browser zoom and keyboard access.
- When a focused removal control disappears, prefer the next remaining item, then the preceding one. Empty Favorites returns focus to its heading. Empty World Clock uses the city selector or the filter if there are no matches. Respect subsequent focus changes. Open oversized confirmations at their heading so keyboard users can review the warning. After confirmation, focus Local data while the action is disabled.
- Use Light, Dark and System themes; default to System. Use semantic theme tokens and Lucide icons. The SVG symbol, wordmark and teal palette passed owner visual review. The theme persists after an IndexedDB transaction commits. Reset returns to System.

Keep controls that need a snapshot disabled through reload, including browsers that restore form state. Capture the trigger before opening a dialog even if pointer activation leaves it unfocused.

## Batch 1 persistent state

The following single-record and backup rules describe 0.1.0.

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
- Restore in 0.1.0: accept a user-selected JSON file, check the 1 MiB limit before reading UTF-8 data, parse and validate the entire supported schema and bounds before asking for replacement confirmation. Reject malformed, incompatible or unsupported data. Do not merge.
- Recheck the confirmed source, revision and record inside the write transaction. A stale restore or reset needs new confirmation. Check only the ordered visit list including timestamps for Clear Recently Used and preserve other preferences. Never replay rejected changes automatically.
- Restore replaces all preferences. Clear All Data commits defaults with a new revision, then separately attempts removal of the application’s legacy key. Report incomplete cleanup if removal fails. A failed cleanup cannot undo the committed reset or cause automatic reimport. Never clear unrelated keys or databases. Removing browser data manually can remove initialization metadata. No secure erasure guarantee applies.

## Foundation acceptance checks

Verify responsive shell, keyboard navigation and focus, direct tool routes, search, favorite toggles, recent ordering/deduplication and absence of unfinished tools from production discovery. Verify System theme behavior and persistence of explicit theme preferences. Verify IndexedDB initialization, legacy migration, valid reload, intentionally empty lists, unavailable storage, malformed state, quota/write failures, valid backup round trip, invalid/incompatible backup rejection before mutation, confirmation cancellation, clearing recents and application-only reset. Verify no transient Batch 1 text content in persistent state, outbound requests or backups.

## Initialization boundary

The first implementation milestone establishes the runnable application, compatible pinned Node.js LTS and dependencies, npm lockfile, TypeScript configuration, a minimal framework page, project checks and lightweight GitHub Actions CI. The shell follows initialization. Persistence and individual tools remain separate milestones. Keep unfinished utilities out of public navigation. No Vercel connection or public deployment before approved setup and release controls.

## Batch 2 storage and backup

[DD053](DESIGN_DECISIONS.md#dd053--persistent-tool-data-and-backup-compatibility) retains one preference record, adds three collections and requires version 2 backups with version 1 import. This section describes the 0.1.1 through 0.2.1 contract. Batch 3 uses the [version 3 contract](#batch-3-storage-and-backup). [DD055](DESIGN_DECISIONS.md#dd055--storage-limits-and-compatibility-safeguards) sets the limits and compatibility rules for M10. The preceding version 1 contract describes 0.1.0. The record fields below apply to 0.2.0 and 0.2.1.

### Records

The historical v2 contract uses four stores: preferences, templates, checklists and notes. Open `bpo-essentials` at database version 2. Retain `preferences` key `state` with its positive safe integer revision. Make this revision cover every committed mutation, including collection changes. Keep a replacement generation in the same wrapper, initially zero, advanced on restore and Clear All Data. Neither counter belongs in a backup. Never wrap counters on overflow.

Preference schema 2 retains theme, ordered favorites, recents and World Clock exactly as above, accepting the expanded registry for favorites and recents. Require these additional groups and use their defaults for fresh installs and v1 imports.

| Group | Saved fields and initial values |
| --- | --- |
| converter | source (null initially), ordered destinations (empty), format (12h or 24h, initially 12h) |
| planner | ordered locations (empty, first is reference), each with working weekdays and start/end, intervalMinutes (15, 30 or 60, initially 30), durationMinutes (1–1,440, initially 30) |
| workingDays | excludedWeekdays (Saturday and Sunday initially, at most six) |
| timer | countdown, focus, shortBreak, longBreak and workplace durations of 1–180 minutes (defaults 15, 25, 5, 15, 15), sound and autoTransition booleans (false) |

Use unique location keys per tool, up to 20 total. Prefix city IDs with `city:` and IANA names with `zone:`. Allow up to 100 characters after the prefix. Validate city membership and zone support. Report unsupported imported zones before replacement. Preserve existing selections if local zone support changes. Weekdays are distinct ISO integers 1–7. Require at least one workday for a planner location. Use 24-hour HH:mm strings and [utility rules](BATCH_2_SPEC.md) for windows, timer ranges and template syntax.

Add three object stores keyed by `id`. Each record contains an immutable random UUID, createdAt and updatedAt UTC timestamps using the version 1 timestamp syntax, and a local revision assigned from the global revision on write. Use revisions for conflicts even if the clock moves backward. Duplicate with fresh identifiers and timestamps. Export identity and timestamps, excluding local revisions. Reject duplicate IDs within a store. All fields required. Use strict types, exact keys, nonblank names and well-formed Unicode. Lengths below count UTF-16 units.

| Store | Additional fields | Limits and field lengths |
| --- | --- | --- |
| templates | title, category, body (custom definitions only) | 250 records, nonblank body 20,000, 50 distinct placeholders, title 120 and category 60 |
| checklists | name, ordered tasks with unique UUID, text and completed boolean, dailyEnabled boolean, resetTime, lastReset (null when disabled, otherwise local date and UTC instant of last processed boundary) | 100 lists, 200 tasks per list, name 120 and nonblank task text 500 |
| notes | title, body, pinned boolean | 500 notes, body 200,000, title 200, both strings may be empty |

Limit combined persistent data to **10 MiB (10,485,760 bytes)** across preferences and all saved collections. Individual maxima remain subject to this budget. Measure the UTF-8 bytes of compact serialized JSON after escaping, including keys and separators. Exclude the backup envelope and internal database metadata from the persistent payload. Before committing changes or importing, verify the resulting payload fits and can produce a valid, reimportable backup. Never truncate or automatically delete records to free space. Report approximate serialized usage for preferences and all three collections, excluding internal metadata and database overhead. Origin quota can fail sooner.

### Upgrade and recovery

1. During the [IndexedDB upgrade](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB), create missing stores and read the existing preference key in the version change transaction. Validate against the original v1 schema and original nine IDs before extending. Preserve all existing values, including empty arrays and visit order. Add defaults, advance revision and initialize empty collections. Never replace a present malformed record with defaults.
2. For a fresh database or genuinely absent v1 key, follow DD032 legacy initialization once. Validate legacy v1 before conversion. Keep the legacy copy until confirmed cleanup. Abort on inaccessible legacy data, malformed state, unknown schema, unexpected stores or failed writes. Preserve the prior database and source. Offer guidance to reopen the compatible build for confirmed recovery or retry after resolving the problem. Never delete the database to unblock an upgrade.
3. Verify committed state by independent reread, accounting for later revisions. A failed verification requires a fresh read before editing. A subsequent v2 open must not repeat migration. Close connections on version change, warn users to close old tabs and reload, and abort a delayed upgrade after reporting it blocked. If unavailable, allow clearly temporary work with copy/export of drafts where possible. Disable durable actions and full backups without a reliable snapshot. A separately identified temporary preference download includes no saved collections. Rolling back production leaves the local IndexedDB version unchanged. Older builds may be unable to open the upgraded database. Version 0.1.0 has no v2 backup compatibility guarantee. Never automatically downgrade or delete an incompatible database. Preserve a pre-upgrade backup for rollback. A v1 backup cannot recover records created after upgrade. For a rollback, retain a v2 export for a compatible build.

### Writes and conflicting edits

Use one read/write transaction over preferences and affected stores, including all stores needed for limits. Recheck generation, expected record revision or absence, capacity and validated new data inside that transaction. Apply independent preference edits to the latest state. For saved records reject stale updates, deletes and accidental recreation after removal. Serialize automatic reset with checklist edits. Advance the global revision once per committed mutation. Broadcast only that revision after transaction completion. Reread on notification, focus, visibility change and page restoration. A missed notification must never permit a stale write.

Autosave notes after 500 ms idle and flush pending edits before internal navigation where possible. Preserve unsaved edits if a write fails. Show pending until completion, then saved only for the exact submitted edit. On conflict, quota error, lost connection or abort, keep the last durable data and unsaved local draft distinct. Explain the failure and offer reload after confirmation, retry after review or saving a separate copy as applicable. Never replay stale writes. Warn before departure while dirty and before discarding any local draft. An abrupt shutdown may lose uncommitted edits.

### Backup version 2 and clearing

- Warn that backups include private user-created content. IndexedDB supplies no inherent application-level encryption or access control. Export only on request after pending edits settle. Read all stores in one consistent transaction. Validate the snapshot. Do not present a partial export as complete.
- Keep the existing filename and format identifier. Require exactly `format`, `backupVersion` (2), `exportedAt` (UTC), `state` (schema 2), `templates`, `checklists` and `notes` (arrays). Include only the fields above. Exclude built-ins, internal counters, uncommitted drafts, placeholder values, generated responses, active timer state, clipboard data, transient inputs, calculations, selected meeting slots and history beyond approved recents. Include committed note text, template definitions and checklist state.
- Check the **12 MiB (12,582,912 bytes)** import limit before reading either supported version. Count actual file bytes including envelope and whitespace. Measure exports in UTF-8 bytes and require every generated file to pass the same format and size checks on reimport. Decode strict UTF-8 and validate the entire JSON envelope, fields, IDs, timestamps, types, bounds, uniqueness and relationships before any mutation. Reject unsupported versions and missing v2 collections. For v1 use the original schema, preserve its preferences, add new defaults and initialize all three collections empty. No merge.
- Show current and incoming record counts before explicit full replacement. For v1 prominently warn that newer settings revert to defaults and **all current saved records will be removed**. Allow cancellation and backup first. For the current v4 contract, recheck the confirmed revision and generation in one transaction covering all five stores: preferences, templates, checklists, notes and hashtag collections. If stale, require fresh confirmation. Clear collections, insert validated records with fresh local revisions and replace preferences atomically. Abort the whole transaction on any failure. Refresh views after commit and reject pending writes from the previous generation.
- Clear All Data requires the same confirmation and atomic replacement with defaults and empty collections. Retain initialization metadata, then attempt legacy cleanup and report any failure separately. Leave downloads and unrelated site data alone. Clear Recently Used compares and clears only the visit list. See [planned storage tests](TEST_PLAN.md#batch-2-acceptance-plan).

## Batch 3 storage and backup

The 0.3.0-dev.1 development build implements this contract. Public version 0.2.1 uses the [Batch 2 contract](#batch-2-storage-and-backup). [DD083](DESIGN_DECISIONS.md#dd083--versioned-forward-migration) specifies forward compatibility and [DD090](DESIGN_DECISIONS.md#dd090--indexeddb-version-3-and-rollback-safety) sets the IndexedDB version boundary.

### Database and migration

- Open `bpo-essentials` at IndexedDB version 3. Retain `preferences` and its `state` key plus the existing `templates`, `checklists` and `notes` stores. Keep database version, preference schema version, backup version, global revision and replacement generation distinct.
- Use the version-change transaction to validate the current store layout, preference wrapper and all saved collections, then advance preference schema to 3. Preserve supported settings, favorites and recent visit order and timestamps, and preserve saved collection rows with identifiers, timestamps and existing local record revisions. Advance the global revision and replacement generation for the migration without counter overflow. Handle fresh opens and the supported legacy paths. Abort atomically on malformed or unsupported stored state, unexpected stores, insufficient capacity or write failure.
- Close older connections on version change. If the upgrade is blocked, tell users to close old tabs and retry. Leave the prior database intact and abort an upgrade that unblocks after it was already reported as failed. Confirm the committed snapshot by rereading and avoid reapplying the migration on subsequent opens.
- Read current state inside each transaction before any durable edit, reset or restore. Reject incompatible writes and stale revisions, generations or destructive confirmations. Preserve saved data and report the conflict. Keep temporary work distinguishable from saved data.

### Batch 3 saved data and backup format 3 (historical)

This section records the Batch 3 contract. The current persistence section below supersedes its schema, store-count and backup-version details.

Persist approved non-sensitive options such as preferred output formats, image quality, PDF resolution, font display settings, invoice currency and paper size. Omit default Batch 3 values where appropriate and resolve defaults on read. Favorites and recents retain tool identifiers and approved visit metadata. Exclude file data and filenames, generated outputs, signatures, invoice contents, palettes, custom preview text, rename rules and other temporary work from storage and backups.

Keep DD055's **10 MiB** combined serialized UTF-8 budget for preferences and the three saved collections and **12 MiB** input file limit for backups. Check valid output can be reimported within the limits. Default omission allows an existing payload at the budget to migrate without adding default values. Reject any later change that would exceed the budget without truncating or evicting records.

Export backup format 3, including schema 3 preferences and validated saved collections. Exclude database counters and local record revisions. Continue importing valid v1 and v2 backups through their original validators. Convert approved legacy fields and supply defaults for fields absent in those formats. A confirmed restore replaces saved app data atomically. A v1 restore clears saved collections because v1 carries none. Explain the scope before confirmation. Reject oversize, malformed, unsupported or incompatible imports before changing storage, and recheck the confirmation against current data before writing. See the [acceptance plan](TEST_PLAN.md#batch-3-acceptance-plan).

### Batch 3 rollback boundary (historical)

Recommend a v0.2.1 backup before upgrading. Rolling back the website leaves IndexedDB version 3 on the origin. A build that explicitly opens version 2 is blocked from opening or clearing that database. Recover migrated data by returning to a v3-compatible build on the same origin. Use a pre-upgrade backup for recovery in a compatible older environment. That backup represents the state at export time, and v0.2.1 rejects format 3. Keep the original database intact and avoid automatic downgrade or deletion. See the [deployment recovery guidance](DEPLOYMENT.md#database-compatibility-during-rollback).

### Current persistence contract (IndexedDB 4)

This contract describes the v0.4.0 release. The separate invoice draft in the current development build uses the [IndexedDB 5 contract](#invoice-draft-storage-indexeddb-5).

The refinement candidate opens IndexedDB version **4** with five stores: preferences, templates, checklists, notes and hashtag collections. Preference schema and backup format are **4**. The serialized UTF-8 payload remains capped at 10 MiB and backup import at 12 MiB. World Clock uses fixed Monday–Friday, 09:00–17:00 hours; legacy customized clock schedules remain in preferences and backups for compatibility. The timer's existing `workplace` duration stores Lunch minutes: new installations default to 60, while existing values are retained. Notes and recurring checklists default to the neutral accent. Checklists include a separate one-off task list. Hashtag collections are explicit saved records with stable IDs and revisions. These records share the aggregate budget and replacement generation safeguards.

Opening a valid version 2 or 3 database migrates preferences and records in one version-change transaction, creates the hashtag store, adds neutral note/checklist colors and empty one-off/hashtag collections, and advances the preference revision and replacement generation. Invalid rows, unexpected store layouts, blocked upgrades or a migrated payload over budget abort the transaction, leaving the prior database version authoritative. A fresh database uses the version 4 schema. The build imports backup formats 1, 2, 3 and 4; imports of formats 1–3 receive neutral colors, default clock schedule behavior and empty new collections. Format 4 exports all validated collections. Restore remains a full atomic replacement.

Website rollback does not downgrade IndexedDB. A pre-upgrade backup is recommended before opening the version 4 build on an origin with saved data. Older builds that request an earlier database version cannot open or clear a version 4 database. Recovery requires a compatible version 4 build on the same origin or a suitable backup in an environment that supports its format. Never delete the upgraded database to make an older build open.

## Batch 4 boundaries

DD098-C requires separately loaded media documents in dedicated tabs for Microphone Tester and Webcam Tester exclusively. Ordinary documents deny capture. Preserve main-tab session state, use full document navigation across permission contexts, avoid opener access and stop tracks on teardown. The [architecture](ARCHITECTURE.md#batch-4-architecture) describes the worker policy and media boundaries.

DD116-A retains IndexedDB 4, preference schema 4 and backup format 4. Batch 4 adds no durable stores. Files, media buffers, diagnostic reports, generated credentials, QR payloads and OCR text stay in memory and outside backups. Existing preferences, favorites and recents retain their current contracts.

Retain PDF admission limits of 25 MiB mobile and 50 MiB desktop input, 150 and 300 pages, 10 and 16 MP per rendered page, and 32 MiB decoded-content inspection. Preserve structural and output limits and existing acknowledgment rules. OCR starts at 4 MP mobile and 12 MP desktop. Further workspace and output bounds require measurement and review.

The microphone and webcam documents use route-specific Permissions-Policy headers. Ordinary routes, including the retired QR media path, deny both capture capabilities. Media documents allow local blob playback or images through their scoped CSP. No media content, QR payloads or Wi-Fi credentials enter the version 4 stores or backups.

## Tool-specific reset

A confirmed tool reset preserves theme, favorites, recents and unrelated records. Notes, checklists and custom templates are cleared in their respective stores. Legacy hashtag collections are cleared only by Clear All Data. Built-in templates remain available. Exclusively owned preferences are restored to defaults. Shared image quality and unused legacy fields are preserved.

The transaction advances the existing generation when clearing a record store. Stale new-record saves cannot recreate deleted data. Existing records require matching revisions. Other tabs refresh after the committed reset. The database, preference and backup versions remain 4.

### Reset coverage

| Utility | Saved data cleared or restored |
| --- | --- |
| Notes | All notes |
| Daily Checklist | All checklists and their tasks |
| Communication Templates | Custom templates, with built-in templates available |
| World Clock | City selection, time format and legacy clock schedules |
| Time Zone Converter | Reference, destinations and time format |
| Meeting Planner | Locations, interval and duration |
| Date and Working Days Calculator | Excluded weekdays |
| Focus & Break Timer | Duration and sound/transition preferences |
| Image Converter | Output format |
| Font Browser and Preview | Preview font size |
| Invoice Generator | Currency and paper size |

PDF Compressor resets its selected file, results, acknowledgments and active work through component teardown. It restores Raster Compression, the Balanced preset and grayscale off.

The remaining utilities reset their working state. Image quality remains shared and is preserved. These utilities are listed below.

- Word and Character Counter
- Case Converter
- Text Cleaner
- Work Hours Calculator
- Holiday Calendar
- Phonetic Alphabet
- Performance Metrics Calculator
- JSON Formatter and Validator
- Base64 Encoder/Decoder
- URL Encoder/Decoder
- Bulk File Renamer
- Image Compressor
- Image Resizer
- Image Color Analysis
- PDF Merger
- PDF Splitter
- Sign PDF
- PDF-to-Image Converter
- Text Comparison
- Typing Speed Test
- Keyboard Shortcut Directory
- Random Number Generator
- Password Generator
- Keyboard Tester
- Speaker and Headphone Tester
- Device Information
- Microphone Tester
- Webcam Tester
- QR Code Generator and Scanner

## OCR and PDF workspace reset

Image-to-Text, PDF-to-Word Converter and PDF Editor use the shared two-activation Reset with a five-second expiry. Reset cancels active work and clears the owning workspace, including previews, results and history. These tools add no IndexedDB stores or backup fields. Global preferences, favorites and recents remain intact.

## Invoice draft storage (IndexedDB 5)

Version 0.5.0 opened IndexedDB version 5 with the existing five stores and a separate `invoiceDraft` store. The published v0.6.0 build retains that layout. The version 4 upgrade adds the store in the version-change transaction without changing existing records. Earlier supported upgrades create it alongside the other stores. Preference schema and backup format remain 4, with imports of formats 1–4.

The invoice editor saves one draft and an optional PNG, JPEG or WebP logo of up to 5 MiB in the current browser profile. It validates field bounds before writing and uses a token to detect competing writes. Failed or conflicting saves retain the editor contents and display a warning. Reload to review a draft changed in another tab. Browser storage is not encrypted by the app.

The invoice draft is excluded from backup export and remains untouched when a backup is restored. Clear All Data and the confirmed invoice reset clear it. A tombstone prevents stale tabs from recreating a cleared draft. Currency and paper preferences remain in the preference record. Generated PDFs stay in memory.

Local same-origin Chromium verification migrated v0.4.1 from IndexedDB 4 to 5 and preserved the existing records. Opening v0.4.1 again produced `VersionError` without changing the database. Returning to the v5-compatible build recovered the records and draft. Keep browser data intact during recovery. Production-origin migration and rollback remain unverified. See the [verification record](TEST_PLAN.md#indexeddb-migration-and-recovery-verification).

## Retired tool compatibility

Caption Formatter and Hashtag Organizer no longer have active routes. Valid historical preferences and backups may contain their IDs. Loading and importing remove those IDs from active favorites and recents while preserving other validated data. Legacy hashtag collections remain in the existing store and backup format. Clear All Data removes them after confirmation. IndexedDB remains at version 5 and preferences and backups at version 4.
