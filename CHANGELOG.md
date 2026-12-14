# Changelog

## 0.2.0-rc.1 — Local candidate

- Keep Meeting Planner start buttons readable on narrow screens and include the UTC offset to distinguish repeated times.
- Align Performance Metrics inputs when labels wrap. See [verification and pending acceptance](docs/TEST_PLAN.md#release-candidate-verification).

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
