# Changelog

## 0.6.1

[Version 0.6.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.6.1) was published on December 25, 2026 at 22:25:22 UTC (December 26 at 06:25:22 PHT). Both public hosts serve the same release revision.

- Add an independent Cloudflare static mirror of BPO Essentials while retaining Vercel as the primary host.
- Fix inconsistent phone region labels and ordering between server rendering and browser hydration using a frozen English region catalog.
- Share security response policies across both hosting configurations, preserving the dedicated camera, microphone and OCR exceptions.
- Add an explicit static build, artifact workflow and focused validation suite. Preserve the 61-entry directory, local data formats and existing app behavior.

See the [deployment record](docs/DEPLOYMENT.md#version-061-publication) for publication and verification.

## 0.6.0

[Version 0.6.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.6.0) was published on December 24, 2026 at 16:34:50 UTC (December 25 at 00:34:50 PHT). It contains 61 tools and resources across 12 categories. See the [deployment record](docs/DEPLOYMENT.md#version-060-publication).

### New tools and resources

- Add Color Picker, EOD/Handover Generator, Lorem Ipsum Generator, Markdown Editor, Stylized Text and Unit Converter.
- Add Sales & Conversion Tracker, QA Scorecard, Phone Number Formatter, Add Caption and Encrypt/Decrypt File.
- Add Career & Resources with Job Search, On the Job, Learning & Certificates, Suggested Reading, Résumé Builder and Cover Letter Builder.

### Existing tools and interface

- Extend Notes formatting and refine invoice layout, QA scoring and reports, sales exports, phone completion, image captions, encryption controls and tool-specific Clear descriptions.
- Add Career & Resources references, résumé and cover letter editing and design controls, PDF and DOCX exports, and in-tab draft retention with unsaved-change departure warnings.
- Add searchable homepage navigation, breadcrumbs, active sidebar highlighting, public tool links, category links, About, Privacy, Contact options and a shared footer.
- Refine workbench controls, document previews, shortcut filters, date validation, random-number result validity, and responsive layouts.

Phone Number Formatter uses the package's numbering metadata for number validation and formatting. Its bundled geographic labels cover only a subset of NANP prefixes; descriptions may be broader than a city and are not complete area-code coverage.

## 0.5.0

[Version 0.5.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.5.0) was published on December 21, 2026. See the [deployment record](docs/DEPLOYMENT.md#version-050-publication).

- Use scanner-oriented SMS and floating-time event QR payloads.
- Rename PDF to Word, PDF to Image, Image to Text and Keyboard Shortcuts. List Webcam Tester before Speaker and Headphone Tester in Diagnostics.
- Remove the legacy hashtag disclosure from Settings while retaining backup compatibility.

- Standardize the renamer drop zone, remove the template cancel prompt and hide idle keyboard capture.
- Round Work Hours invoice imports to two decimals and align Settings actions at wide widths.
- Refresh the README banner and theme-aware website wordmark.

- Retire Caption Formatter and Hashtag Organizer. Preserve legacy hashtag collections in backups.
- Format read-only notes, refine PDF and image workspaces, restore capped font and renamer layouts, and align Settings actions.
- Add SMS, vCard, event and Bitcoin QR payloads and group third-party notices into expandable sections.

- Add bounded sequential PDF compression, shared image/PDF comparison controls and direct single-file downloads.
- Refine invoice, picker and Notes layouts. Rename Image Format Converter to Image Converter and add controlled SVG and ICO output.

- Refine responsive statistics, shift entry, invoice items, notes, timer and keyboard controls.
- Unify media file selection and improve PDF workspace previews, page selection and compression comparison.
- Keep PDF Clear actions immediate and preserve feature-loss acknowledgments.

- Refine tool widths, text statistics, time-zone controls, notes, timers and work-hours summaries.
- Add a replaceable invoice sample and a locally saved invoice draft with responsive PDF preview.
- Expand keyboard shortcut references and rename Text Comparison to Text Diff. Preserve its route and saved tool ID.
- Upgrade IndexedDB to version 5 for the separate invoice draft. Preference and backup formats remain at version 4.

## 0.4.1

[Version 0.4.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.1) was published on December 18, 2026. See the [deployment record](docs/DEPLOYMENT.md#version-041-publication).

- Refresh the site wordmark and favicon, and add a matching repository banner.
- Improve repository documentation for development, security reporting, and safe file handling.
- Pin GitHub Actions to exact commits and evaluate documentation-only changes without skipping the full CI suite.
- Keep the existing 46 utilities, storage formats, and user data behavior unchanged.

## 0.4.0 — 2026-12-18

### New utilities

- **Text and productivity** — Text Comparison, Typing Speed Test and Keyboard Shortcut Directory.
- **Developer utilities** — Random Number Generator, Password Generator and QR Code Generator and Scanner.
- **Diagnostics** — Keyboard Tester, Speaker and Headphone Tester, Device Information, Microphone Tester and Webcam Tester.
- **Images and PDF** — Image-to-Text with six local language models, PDF Compressor, PDF-to-Word Converter and PDF Editor.

### Interface and processing

- Refine navigation, category ordering, segmented controls and tool-specific Reset behavior.
- Keep QR scanning limited to uploaded or dropped images. Microphone and webcam capture use dedicated documents with scoped permissions.
- Start OCR after valid upload and Word conversion after acknowledgment. Prepare DOCX downloads after edits and invalidate stale results.
- Provide responsive PDF previews, compact editor controls, bounded processing and explicit downloads. Whiteout is visual concealment and can leave underlying content recoverable.
- [v0.4.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.0) was published at 06:58:49 PHT on December 18 (22:58:49 UTC on December 17). The release contains 46 utilities across twelve categories. IndexedDB, preferences and backup formats remain at version 4. M20 is complete under DD131-B, with the [recorded verification limitations](docs/TEST_PLAN.md#v040-release-acceptance). See the [deployment record](docs/DEPLOYMENT.md#version-040-publication).

## 0.3.0 — 2026-12-17

[GitHub Release v0.3.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.3.0) was published at 02:11:21 PHT (18:11:21 UTC on December 16). The release adds twelve utilities to the 19 in v0.2.1, bringing the directory to 31 utilities across eleven categories. See the [production record](docs/DEPLOYMENT.md#version-030-publication).

### New utilities

- **File and image tools** — Bulk File Renamer exports collision-safe ZIPs with individual exclusions. Image Compressor, Image Resizer and Image Format Converter support local processing, presets, cancellation and download recovery.
- **Design tools** — Font Browser and Preview loads the local catalog progressively. Image Color Analysis samples images and exports palettes.
- **PDF tools** — Merge, split, visually sign and convert PDFs to images with page selection, previews and automatic downloads. Simple web links can be preserved in supported copies. Navigation and recognized Content Credentials removal require separate acknowledgments.
- **Work and scheduling** — Invoice Generator provides structured, tabbed editing and PDF export with optional session-only Work Hours import. Holiday Calendar bundles 2026–2027 dates with country and year coverage notes.

### Existing tools and interface

- Add restricted Markdown previews to Notes, expanded communication templates with subjects, additional paid overtime and earnings exports, independent metric cards, one-off checklist tasks and saved hashtag collections.
- Use fixed weekday hours in World Clock, retain legacy schedule fields for backup compatibility and keep Meeting Planner schedules configurable. Refine date results, timer modes, JSON actions, caption comparisons and segmented controls.
- Align directory cards, expand the responsive homepage to 1,440px, support independently collapsible navigation categories and improve keyboard focus and PDF placement controls.

### Storage and compatibility

**Before upgrading on the same site, export a backup from v0.2.1 in Settings and close older tabs.** Version 0.3.0 upgrades IndexedDB to version 4, uses preference schema 4 and exports backup format 4. It imports formats 1–4. Five stores share a 10 MiB saved-data budget; backup imports are limited to 12 MiB.

A deployment rollback does not downgrade IndexedDB. Version 0.2.1 cannot open the upgraded database or import a v4 backup. Keep site data intact and return to a v4-compatible build on the same origin to recover migrated records. A pre-upgrade backup can restore the earlier state in a build that supports it. See [rollback guidance](docs/DEPLOYMENT.md#database-compatibility-during-rollback).

### Processing limits

Files and generated content stay in the browser and are temporary unless explicitly saved. PDF tools reject unsupported attachments, active content and prohibited signed modifications. Raster exports omit document credentials; credential authenticity is not verified. Visual signatures do not provide certificate-based signing. Browser download behavior and device resource limits can vary. Native Safari and spoken screen-reader coverage remain limited as recorded in the [acceptance results](docs/TEST_PLAN.md#release-preparation-and-acceptance).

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
