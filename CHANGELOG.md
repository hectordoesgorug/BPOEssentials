# Changelog

## 0.3.0-rc.1 — Unreleased

- Add responsive directory columns, independently collapsible navigation categories and shared category accents. Show empty previews for Notes and Sign PDF.
- Compact signing controls, support keyboard placement movement and move compatibility warnings below the preview.

- Add consented removal of recognized PDF Content Credentials, compact PDF controls, visual text and date placement, and automatic downloads with recovery. Refine converter page selection and resolution presets.

- Add individual rename exclusions, consented PDF navigation removal and a read-only Content Credentials exception for raster conversion. Align PDF page controls and reset pending work on Clear.

- Refine template and clock colors, work-hour controls, image workspace clearing and target sizes, rename export controls and JSON actions. Assess PDF navigation removal in synthetic tests only.

- Add additional paid overtime, invoice draft clearing, categorized templates and responsive metric cards.
- Expand image formats and presets, simplify caption and hashtag controls, and load the font catalog progressively.
- Replace rename rules with literal patterns and preserve simple web links in PDF copies. Show PDF raster limits before selection.
- Add shared segmented selectors for clock format, note sorting, invoice tabs and text tools.

- Add restricted Markdown editing and preview for notes, and expand the communication template bank with optional subjects.
- Start Work Hours with weekday shifts, give performance metrics independent cards and add session-only Work Hours invoice imports.
- Organize invoice details into tabs and structured contact fields. Add PDF workspace clearing, merge ordering and clearer admission diagnostics. Rename the signature placement utility to Sign PDF.

- Align directory cards, add header Settings access and simplify platform limit cards. Label Instagram, Facebook and TikTok values as comparisons.
- Use fixed World Clock hours, reference terminology in the converter and a time-row meeting timetable with confirmed reset. Clarify date results and highlight holiday dates.
- Add independent break and lunch timer modes, collapsible checklist cards and a compact Notes toolbar. Preserve existing timer and clock preferences and the plain-text notes format.
- Prepared the eleven Batch 3 tools for [candidate acceptance](docs/TEST_PLAN.md#batch-3-candidate-checklist). Public production remains on 0.2.1.
- Fixed a PDF preflight gap that let an oversized image with an indirect subtype disappear from a successful raster export. Admission now resolves indirect names before checking images, Form streams, actions and fields.
- **Before upgrading**, export a backup from 0.2.1. The database upgrade is one-way. See [rollback guidance](docs/DEPLOYMENT.md#database-compatibility-during-rollback).

## 0.3.0-dev.1 — Development

- Added eleven local file, image, design and document utilities for a development inventory of 30 tools across eleven categories. See the [Batch 3 inventory](docs/FEATURE_CATALOG.md#batch-3--file-image-design-and-document-utilities-11).
- Upgraded IndexedDB and backups to version 3. The upgrade preserves supported records and imports older v1 and v2 backups. See the [storage and rollback contract](docs/FOUNDATION_SPEC.md#batch-3-storage-and-backup).
- Added on-demand processing and same-origin open font assets. See the [distribution inventory](THIRD_PARTY_NOTICES.md#batch-3-development-distribution).
- Switched invoices to standard PDF Helvetica and Helvetica Bold and removed the custom font embedding dependency. See the [encoding and font decision](docs/DESIGN_DECISIONS.md#dd091--standard-pdf-fonts-for-invoices).

## 0.2.1 — 2026-12-15

[GitHub Release v0.2.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.2.1) was published at 12:45:20 PHT (04:45:20 UTC). The [production patch](docs/DEPLOYMENT.md#patch-021-publication) retains all 19 utilities across seven categories.

- Fixed a race that could close the navigation drawer just after it opened on a narrow screen.
- Fixed a race that could remove the warning and action label when a clear or restore confirmation reopened immediately after Escape.

Four new [regression cases](docs/TEST_PLAN.md#post-release-lifecycle-checks) cover keyboard interaction, focus and confirmation behavior. No features, dependencies or storage schemas changed. Existing saved data and backups remain compatible. [DD058 limitations](docs/DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) still apply.

## 0.2.0 — 2026-12-15

[GitHub Release v0.2.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.2.0) was published at 07:16:58 PHT. The [production build](docs/DEPLOYMENT.md#batch-2-publication) adds ten utilities, bringing the directory to 19 tools across seven categories.

- **Time and scheduling** — Time Zone Converter and Meeting Planner use browser-native time-zone calculations. Choose between repeated times by UTC offset and download a meeting as an iCalendar file. Work Hours Calculator totals shifts, breaks and overtime. Date and Working Days Calculator handles weekends and holidays.
- **Communication** — Use named placeholders in Communication Templates without saving the values entered. Phonetic Alphabet spells letters and digits.
- **Productivity** — Focus & Break Timer continues across internal navigation. Daily Checklist supports scheduled resets. Notes autosaves plain text and exports individual notes.
- **Performance** — Performance Metrics Calculator provides 16 calculators with formulas, units, validation and interpretation.
- **Interface and accessibility** — The timetable keeps start controls readable on narrow screens and distinguishes repeated times for keyboard users. Metric fields stay aligned when labels wrap. The shell and Settings retain the version without the development label.

### Upgrading from 0.1.0

Export a version 1 backup before upgrading. IndexedDB version 2 preserves valid preferences and adds local storage for custom templates, checklists and notes. Version 2 backups include these records. Importing a version 1 backup replaces current data, removes saved collections and resets newer settings after confirmation.

A [website rollback](docs/DEPLOYMENT.md#database-compatibility-during-rollback) leaves the database at version 2. Keep site data intact and return to a compatible build to recover access. Version 0.1.0 cannot open the upgraded database or import version 2 backups.

[DD058](docs/DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) records the limits of Android visual coverage and outstanding native Safari, calendar import, quota exhaustion, spoken screen-reader and background timer checks.

## 0.2.0-rc.1 — Release candidate

- Keep Meeting Planner start buttons readable on narrow screens and include the UTC offset to distinguish repeated times.
- Align Performance Metrics inputs when labels wrap. See [candidate verification](docs/TEST_PLAN.md#release-candidate-verification).

## 0.1.1 — Unreleased

- Add [ten utilities](docs/BATCH_2_SPEC.md) for scheduling, communication, productivity and performance metrics. The directory now contains 19 tools across seven categories.
- Migrate valid preferences to IndexedDB version 2. Store custom templates, checklists and notes locally. Export version 2 backups and accept version 1 with a replacement warning. [Review rollback limitations](docs/DEPLOYMENT.md#database-compatibility-during-rollback) before changing versions.
- Keep the active timer and pending note edits across internal navigation. Remove the development label from the shell and Settings while keeping the version visible.

## [0.1.0](https://github.com/hectordoesgorug/BPOEssentials/commit/563ad77eba3133c05cb1f88ff893e33aeb2f78c2) — 2026-12-14

[GitHub Release v0.1.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.1.0) and first public release of [BPO Essentials](https://bpo-essentials.vercel.app/). The website includes the searchable tool directory, all nine Batch 1 utilities, local preferences and JSON backup and restore. The development label remains visible in this build.

### Development history

The 0.0.x builds below document how the application evolved before the public launch.

#### Changed

- Disable the drawer and sidebar toggles until the shell can handle keyboard and pointer input.
- Add local license texts and a source link to Settings in development version 0.0.10. Expand third-party notices to cover framework bundles, polyfills and server packages.
- Restrict framing, referrers, content types and browser capabilities. Limit production resource origins while allowing inline scripts and styles for static pages.
- Prevent Firefox from restoring stale control states during preference loading and preserve the return target for confirmation dialogs in WebKit. Keep drawer and license links in keyboard order.
- Move preferences to one IndexedDB record in development version 0.0.8. Apply concurrent edits transactionally and migrate valid older preferences once. Clear All Data also removes the retired localStorage copy after resetting preferences.
- Show pending updates and temporary operation. Protect pending user edits during departure where supported and export a fresh committed snapshot. Keep version 1 backups compatible.

#### Fixed

- In development version 0.0.9, wrap the header and workspace controls at larger text sizes, keep preference status above the content and improve the visibility of field borders in Light mode.
- Keep keyboard focus in the current task after removing a favorite or city. Show the start of long confirmation messages and return focus to Local data after confirmation.
- Give each tool and the missing page a distinct browser title. Use level-two headings on saved tool cards.

- Coordinate preference edits across tabs in development version 0.0.7. Recheck confirmations before replacing or clearing data and show a warning when changes can only be temporary.
- Keep Recently Used in visit order after clock corrections and imports with future timestamps. Preserve the original UTC values in version 1 records and backups.

#### Added

- Complete the nine Batch 1 utilities in development version 0.0.6. Add explicit JSON validation, formatting and minification that preserve source tokens.
- Add live UTF-8 Base64 and URI converters with separate output, input error feedback and explicit copying.

- Add World Clock in development version 0.0.5. Save up to 20 of 30 cities in selection order and include the time format in version 1 backups.
- Add Caption Formatter and Hashtag Organizer under Social Media with live previews, counts and explicit copying.

- Add Word and Character Counter, Case Converter and Text Cleaner under Text Tools in development version 0.0.4.
- Connect all three workspaces to search, favorites and recent visits. Keep text and tool options out of saved preferences and backups.

- Save appearance, favorites, recent tool visits and World Clock preferences in one validated local record in development version 0.0.3.
- Show local usage and add JSON export, confirmed full replacement, history clearing and app-only reset in Settings. Protect unreadable records and report failed writes.


- Add responsive navigation, an original SVG mark and a shared appearance selector in development version 0.0.2.
- Add a searchable directory backed by the nine planned tool records. Keep unfinished tools out of navigation and search.
- Add Favorites, Recently Used and Settings pages. In 0.0.2, theme selection lasted until reload.

- Initialize development version 0.0.1 with a temporary Next.js landing page and a pinned Node.js and npm setup.
- Add linting, strict type checks, a Vitest unit test, Chromium smoke tests and a GitHub Actions workflow.

#### Planning

- Establish the project direction and planning documentation.
- Record the approved account-free initial product model with optional local persistence.
