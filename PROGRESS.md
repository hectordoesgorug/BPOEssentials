# Project progress

## Version 0.6.1 release closure

[Version 0.6.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.6.1) is published from [`3e6c83b99161ed2ccd895fa767f4f3ab9deded2c`](https://github.com/hectordoesgorug/BPOEssentials/commit/3e6c83b99161ed2ccd895fa767f4f3ab9deded2c) on both Vercel and Cloudflare. Full integration CI and four local and four hosted mirror smoke tests passed. The directory, IndexedDB 5, preference schema 4 and backup format 4 are unchanged. See the [release record](docs/DEPLOYMENT.md#version-061-publication) and [verification](docs/TEST_PLAN.md#v061-publication-verification).

## Independent static mirror published

The initial [Cloudflare mirror](https://bpo-essentials.hectordoesgorug.workers.dev/) served the verified revision [`9948304c05b31e19086d1f21992390bb5dc75c61`](https://github.com/hectordoesgorug/BPOEssentials/commit/9948304c05b31e19086d1f21992390bb5dc75c61), displaying v0.6.0. The original Vercel deployment and GitHub release tag remained unchanged at that checkpoint. [Develop CI #171](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51840898538) passed. The exact-revision static build and all four local and hosted mirror acceptance tests passed; preview URLs are disabled and no paid features or Git integration are enabled. The fixed English phone region catalog prevents Node/browser hydration mismatches. See the [deployment record](docs/DEPLOYMENT.md#independent-static-mirror) and [verification](docs/TEST_PLAN.md#independent-static-mirror-acceptance). The optional manual GitHub artifact workflow has not been run.

## Version 0.6.0 release closure

Version 0.6.0 is published from [`f2227e07328db6bc26d708c6892f7b42a33ce631`](https://github.com/hectordoesgorug/BPOEssentials/commit/f2227e07328db6bc26d708c6892f7b42a33ce631) through [PR #24](https://github.com/hectordoesgorug/BPOEssentials/pull/24). The production inventory is 61 tools and resources across 12 categories. The package version is 0.6.0; IndexedDB remains at version 5, preference schema 4 and backup format 4. See the [publication record](docs/DEPLOYMENT.md#version-060-publication).

Main CI #162 passed with 378 Vitest and 1,032 Playwright tests. The [production acceptance record](docs/TEST_PLAN.md#v060-publication-verification) documents hosted smoke checks and remaining limitations.

## About, privacy and workspace controls

About lists the registered categories and offers three email subjects. Privacy explains local processing, storage, backups, device access and hosting. The footer links to Privacy and the Contact section of About. Settings links to About.

Date Calculator groups Clear with Mode. Meeting Planner places Clear beside day navigation. Deleting the selected note and clearing completed one-off tasks now take effect immediately. Other confirmation rules remain in place. The [feature catalog](docs/FEATURE_CATALOG.md#clear-controls) lists what each Clear action removes. The new /privacy page leaves tool routes, inventory, storage formats and version unchanged.

## Directory and navigation

Version 0.6.0 adds a searchable homepage banner, tool breadcrumbs, public route sharing, active navigation highlighting and a dedicated About page. Clear and Copy controls share presentation across workspaces. The inventory is 61 entries across 12 categories. Visual and platform limitations remain documented in the [test plan](docs/TEST_PLAN.md).

## Career resources interface refinements

Local changes add resource ribbons, responsive cards, individual interview guidance, compact learning filters and additional directory entries. The inventory remains 61 entries across 12 categories. See the [feature catalog](docs/FEATURE_CATALOG.md#career-and-resources) for source limitations and asset policy.

## Version 0.6.0 career resources

The published build includes six Career & Resources entries in the 61-entry, 12-category directory. Reference datasets use no additional persistent storage. Résumé and cover letter drafts remain in memory in the same tab and are excluded from application backups; explicit JSON downloads are available.

The reference coverage and PDF character limitations are recorded in the [feature catalog](docs/FEATURE_CATALOG.md#career-and-resources).

## v0.6.0 implementation details

QA feedback fields keep stable table widths and support vertical resizing. Phone completion uses a compact prefix and copy control. Six utility names have changed while their IDs and routes remain stable.

QA exports now require audit details and failed-metric feedback. Phone Finder supports searchable geographic labels and validated number completion. Tool-specific Clear controls describe what they remove and retain. The development inventory and storage versions remain unchanged.

At this intermediate checkpoint, five additional utilities brought the development inventory to 55. Sales exports, category-based QA scoring, Add Caption preview and phone geography received local refinements. The approved NANP prefix data has limited coverage. The published v0.5.0 inventory remained 44 utilities. IndexedDB remained at 5, with preference and backup schemas at 4. See the [roadmap](docs/ROADMAP.md#geographic-area-data-feasibility) for data provenance and [file safety](docs/FILE_SAFETY.md#local-encryption-format) for encryption limits.

## Version 0.6.0 development

At the first feature-batch checkpoint, six temporary browser-local utilities were added and Notes formatting and invoice layout were extended. That checkpoint contained 50 utilities across 11 categories and still used package version 0.5.0. The accepted v0.6.0 build now contains 61 entries across 12 categories. IndexedDB 5, preference schema 4 and backup format 4 remain unchanged. See the [feature contracts](docs/FEATURE_CATALOG.md#version-060-development) for scope and limitations.

## Version 0.5.0 published

[GitHub Release v0.5.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.5.0) was published on December 21, 2026 at 02:12:42 UTC, release ID `490610328`. The annotated tag resolves to `39075a425a0753c1d6f7f8930176b2d1784579ff`. [Production](https://bpo-essentials.vercel.app/) was manually promoted to `dpl_EfjpiTHPpnnMbeWPqdzA4jLGNgXr` at 02:07:10 UTC. [Main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50709225931) passed.

Release preparation and publication are complete. The directory contains 44 utilities across 11 categories. IndexedDB is version 5, with preference schema and backup format 4. See the [deployment record](docs/DEPLOYMENT.md#version-050-publication) and [verification results](docs/TEST_PLAN.md#v050-publication-verification).

## Version 0.4.1 published

[GitHub Release v0.4.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.1) was published on December 18, 2026. The annotated tag resolves to `8f743deafc7fc686f30ec9d6ee1ddeae5a331c10`. Production serves deployment `dpl_6f5dg5e4488RzM8PufQmMm82YsPq`. See the [publication record](docs/DEPLOYMENT.md#version-041-publication).

## Version 0.5.0 QR and directory corrections

Local QR generation uses SMSTO messages and floating-time VEVENT fragments. The directory uses the updated PDF, image and keyboard tool names and places Webcam Tester before Speaker and Headphone Tester. Settings retains backup compatibility while omitting the legacy hashtag disclosure.

Local lint, type checking, build, 335 unit tests and 774 Chromium tests passed. At that checkpoint the inventory was 44 tools across 11 categories and the package was 0.4.1. Native scanner actions and release acceptance remain pending. See the [verification record](docs/TEST_PLAN.md#qr-and-directory-verification).

## Version 0.5.0 workspace polish

The local workspace refinements include the shared renamer picker, immediate template cancellation, two-decimal Work Hours imports, keyboard capture visibility, Settings action widths and revised branding. The inventory remains 44 tools across 11 categories. Verification and remaining device checks are recorded in the [test plan](docs/TEST_PLAN.md).

## 2026-12-18 — Version 0.5.0 workspace refinements

The local development build expands eligible tool workspaces, refines existing tool interfaces and adds a separate invoice draft store. No utilities or dependencies were added. Preference and backup formats remain at version 4; IndexedDB advances to version 5. The invoice draft is excluded from backups. See the [storage contract](docs/FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5).

Release publication remains unapproved. Verification results and remaining limits are recorded in the [test plan](docs/TEST_PLAN.md).

## 2026-12-18 — Version 0.4.1 release preparation

The patch release combines the corrected site and repository branding with documentation and CI maintenance. Full CI remains required; the documentation-only fast path is disabled. The release does not add utilities or alter persisted data formats. Publication is pending preview acceptance, staged production verification, and manual promotion.

## 2026-12-18 — Tailwind documentation source isolation

[DD134-A](docs/DESIGN_DECISIONS.md#dd134-a--explicit-tailwind-documentation-isolation) restricts Tailwind source detection for four explicitly identified documentation files. Four isolated production builds using the locked dependencies and Node.js 26.13.0 verified that each Markdown probe affected the original CSS, none affected the CSS after exclusions, and the unmodified baseline and both excluded builds generated identical CSS (56,806 bytes; SHA-256 3a242071c3fc5b39d8e885e447798c03b33dfcb943ef4b5eb28d40885d3739f8). Temporary probes were removed. Lint, type checking and all 320 Vitest tests across 31 files passed. Local Chromium regression was unavailable because the pinned browser download failed; hosted full CI remains required. The exclusions are prepared for review; targeted CI remains inactive.

## 2026-12-18 — CI documentation shadow evaluation

[DD133-A](docs/DESIGN_DECISIONS.md#dd133-a--conservative-ci-optimization) adopts conservative CI optimization. The documentation-only classifier and Markdown validator run as advisory shadow steps, preserving the existing full application checks. Historical timing of 30 recent CI runs identified Playwright as the main bottleneck (85.1% of job execution); validation and activation of any reduced execution path remain separate. See the [development guide](docs/DEVELOPMENT_GUIDELINES.md#ci-and-integration).

[PR #12](https://github.com/hectordoesgorug/BPOEssentials/pull/12) integrated the shadow workflow into `develop` at `6523a9c2fa9e90a4d278bada23be8b82376a417e`. [Pull-request CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50212668421) and [post-merge push CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50213981467) both passed using Node.js 26.13.0: 17 shadow helper tests, 320 Vitest tests across 31 files and all 681 Chromium Playwright tests. Both events correctly classified the workflow and script changes as `full`; documentation-only validation was not applicable. Total run durations were 9m 07s and 9m 39s, respectively. A hosted documentation-only changeset is still needed to validate the other classification path. Full CI remains required; `main`, v0.4.0 and production were unchanged.

## 2026-12-18 — Engineering maintenance

The initial four utility batches are complete. Development shifts to repository maintainability, CI evaluation and stabilization under [DD132-A](docs/DESIGN_DECISIONS.md#dd132-a--engineering-and-maintenance-foundation). The documentation standards review aligns the README, development guide, repository instructions, security policy and file-safety guidance. CI targeting, dependency automation and code scanning require separate evaluation and authorization. Application version and storage formats remain unchanged.

## 2026-12-18 — Version 0.4.0 published

M21 publication is complete. [GitHub Release v0.4.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.0) was published at 06:58:49 PHT (22:58:49 UTC on December 17), release ID `487144469`. [PR #9](https://github.com/hectordoesgorug/BPOEssentials/pull/9) merged at `9552afa4875919fbbf9d6f8568bbd8c9e30d6f38` and [main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50172833738) passed. The annotated tag resolves to that revision. Production serves deployment `dpl_7BLZYa9p8piV4ctW8t8CPEmZ1KsJ`. See the [deployment record](docs/DEPLOYMENT.md#version-040-publication) for acceptance and recovery details. Repository reconciliation through [PR #10](https://github.com/hectordoesgorug/BPOEssentials/pull/10) completed at `3a56573d08f3433be505d871d2814d928120edea`. Remote main and develop matched; [main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50188045334) and [synchronization CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50192634103) passed. The published tag and production deployment remain unchanged.

## 2026-12-18 — v0.4.0 prepared locally

M20 is complete under DD131-B with documented verification limitations. M21 release preparation is in progress. The prepared version contains 46 utilities across twelve categories and retains storage formats 4. Published v0.3.0 remains at 31 utilities across eleven categories. See the [acceptance record](docs/TEST_PLAN.md#v040-release-acceptance) and [roadmap](docs/ROADMAP.md).

## 2026-12-17 — PDF Compressor checkpoint

The development inventory contains 43 utilities across twelve categories. PDF Compressor defaults to Balanced raster compression and retains structural rewriting as an alternative. The interface shows processing progress and compares output sizes. Both modes retain bounded processing, consent and output validation. Version 0.4.0-dev.1 and storage formats 4 remain unchanged. See the [PDF contract](docs/BATCH_4_SPEC.md#pdf-compressor) and [verification](docs/TEST_PLAN.md#pdf-compressor-verification).

## 2026-12-17 — Site interface refinements checkpoint

Navigation uses the approved order and shorter sidebar labels. Tool workspaces share a confirmed Reset with scoped storage cleanup. Segmented controls share capsule styling, and Settings retains the license links. The development inventory remains 42 tools at 0.4.0-dev.1. See [the reset contract](docs/FOUNDATION_SPEC.md#tool-specific-reset) and [verification](docs/TEST_PLAN.md#site-interface-refinement-verification).

## 2026-12-17 — M19B development checkpoint

Device Information, Microphone Tester, Webcam Tester and QR Code Generator and Scanner bring the development inventory to 42 utilities across twelve categories. M19C remains pending. Version 0.4.0-dev.1 and storage formats 4 are unchanged. See the [consolidated verification record](docs/TEST_PLAN.md#m19b-qr-and-consolidated-verification).

The M19B polishing pass adds responsive QR and Device Information layouts, improves browser-reported graphics detection, and limits QR scanning to image files. See the [polishing verification](docs/TEST_PLAN.md#m19b-polishing-verification).

## 2026-12-13 — Discovery and planning

- Repository initialized on GitHub with a README.
- Project name and product direction established.
- Independent implementation and additional BPO-oriented tools are confirmed goals.
- GitHub source control and Vercel deployment selected.
- DD001: Progressive Hybrid product direction approved.
- DD002: Incremental development with difficulty-based batching approved.
- DD003: Next.js/TypeScript technology stack and supporting development/test tooling approved.
- DD004: Adaptive workspace layout and navigation direction approved.
- DD005: Selective persistence, browser-first processing and centralized local data management approved.
- DD006: Modern productivity design language and shared theme direction approved.
- DD007: Application foundation plus all nine Batch 1 utilities approved as the first public release scope.
- DD008: Preview-first deployment, lightweight development workflow and early CI approved.
- DD009: MIT License adopted; root LICENSE added.
- DD010: Semantic Versioning and lightweight milestone release management approved.
- DD011: PWA and offline support deferred.
- DD012: No application analytics or telemetry initially.
- DD013: Centralized typed tool registry approved.
- DD014: Versioned JSON backups and validated full-replacement restoration approved.
- DD015: Current major desktop and mobile browsers selected.
- DD016: Standard categorized homepage directory approved; favorites and recents remain available elsewhere.
- DD017: Case-insensitive registry keyword search approved.
- DD018: Tool-dependent automatic or explicit processing approved.
- DD019: Word and Character Counter extended statistics approved.
- DD020: Case Converter seven formats approved.
- DD021: Text Cleaner selectable operations approved.
- DD022: Customizable World Clock approved.
- DD023: Caption Formatter presets and preview approved.
- DD024: Hashtag Organizer extended organization approved.
- DD025: JSON Formatter and Validator extended formatting approved.
- DD026: Base64 Encoder/Decoder limited to UTF-8 text.
- DD027: URL Encoder/Decoder component and complete URI modes approved.
- DD028: Separate Favorites and Recently Used sidebar/navigation entries approved.
- DD029: localStorage-only Batch 1 persistence approved.
- DD030: Original logo, wordmark and favicon approved as branding scope.
- Repository-wide development instructions established in AGENTS.md.
- Four-batch queue for all 33 initial candidates documented; Batches 2–4 remain provisional.
- All nine Batch 1 tool scopes and shared foundation direction approved; technical baselines recorded for implementation review.

## 2026-12-13 — Project initialization

- Added the development landing page, pinned dependencies, local checks and a GitHub Actions workflow for version 0.0.1.
- Verified the working tree based on `beac71e` on Windows 11 with Node.js 26.13.0 and npm 11.20.0. Clean installation, lint, type checking, production build and development startup passed.
- Vitest passed one test. Chromium headless shell 160.0.8195.19 passed both production smoke tests (desktop and mobile viewport). No failures or skips. [GitHub Actions run 49109579688](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49109579688) subsequently passed for `41a8f0abbc30601f94eddbc4c89b385348385a52`. Other browsers remain unverified.

## 2026-12-13 — Application shell

- Added responsive navigation, the searchable directory, temporary appearance controls and original branding for development version 0.0.2. All nine tools are registered but unavailable.
- On Windows 11 with Node.js 26.13.0 and npm 11.20.0, the working tree based on `41a8f0a` passed clean installation, lint, type checking and production build. Vitest passed 9 tests. Chromium headless shell 160.0.8195.19 passed 21 tests across three viewports with no failures or skips on the final run.
- Reviewed local desktop and mobile renders. [GitHub Actions run 49111193388](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49111193388) subsequently passed for `e4b88b0e0eede3f44ba89cfe8096c32e9c299a58`.

## 2026-12-13 — Local data management

- Added versioned local preferences, favorites, visit history, backup and confirmed recovery in 0.0.3. All nine tools remain unavailable.
- On Windows 11 with Node.js 26.13.0 and npm 11.20.0, the working tree based on `e4b88b0` passed clean installation, lint, type checking and production build. Vitest passed 48 tests. Chromium headless shell 160.0.8195.19 passed 42 tests across three viewports. No tests failed or were skipped.
- An isolated Chromium fixture with two available tools and stand-in links exercised favorite toggles and visit ordering. Production utility navigation was still pending at that point.
- Reviewed desktop and mobile Settings renders in both themes with synthetic data. [GitHub Actions run 49113006054](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49113006054) subsequently passed for `84de8d0c3cfe8c91b4afee74c43dad6ac09ff8ec`.

## 2026-12-13 — Foundational text utilities

- Added Word and Character Counter, Case Converter and Text Cleaner in 0.0.4. Verified search, favorites and recent visits with the actual routes. The six remaining utilities return 404.
- On Windows 11 with Node.js 26.13.0 and npm 11.20.0, the working tree based on `84de8d0` passed clean installation, lint, type checking and production build. Vitest passed 69 tests. Chromium headless shell 160.0.8195.19 passed 60 tests across three viewports. No tests failed or were skipped.
- Reviewed desktop and mobile renders. [Large-input measurements](docs/TEST_PLAN.md) informed the 200,000 UTF-16 unit editor limit. [GitHub Actions run 49114841386](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49114841386) subsequently passed for `0dd81acb98e9156d1a2544e2a1387e15c8eb1064`.

## 2026-12-13 — World Clock and social media tools

- Added World Clock, Caption Formatter and Hashtag Organizer in 0.0.5. Six tools now appear in the directory. The three developer routes still return 404.
- Version 1 preferences and backups accept up to 20 ordered selections from 30 cities. Caption and hashtag content and options stay temporary. Synthetic markers were absent from observed requests, console messages, URLs, browser storage and exported backups.
- On Windows 11 with Node.js 26.13.0 and npm 11.20.0, the working tree based on `0dd81ac` passed lint, type checking, production build and dependency checks. npm audit reported zero vulnerabilities. Vitest passed 91 tests. Chromium headless shell 160.0.8195.19 passed 28 tests at each of three viewport sizes, 84 in total. No failures or skips.
- Reviewed light and dark layouts at desktop, tablet and mobile widths. [Performance checks](docs/TEST_PLAN.md) cover both new editors at the input limit. Clipboard denial, storage failures and tab resumption used simulations. Firefox, WebKit, actual Safari, physical devices, full accessibility and final visual acceptance remain open.
- [GitHub Actions run 49116780994](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49116780994) subsequently passed for `ae2893520cbb2c67951fc520d8e32e4ad59ed04e`.

## 2026-12-14 — Developer tools

- Added JSON Formatter and Validator, Base64 Encoder/Decoder and URL Encoder/Decoder in 0.0.6. All nine Batch 1 tools are available in four categories. The storage record and backup format remain at version 1.
- JSON transformations preserve number tokens, duplicate members and string escapes. The [performance checks](docs/TEST_PLAN.md) cover the 128-level nesting limit, 500,000-unit JSON output limit and maximum live encoding expansion at the 200,000-unit input limit.
- On Windows 11 with Node.js 26.13.0 and npm 11.20.0, the working tree based on `ae28935` passed lint, type checking and production build. The lockfile dependency tree is unchanged. npm audit reported zero vulnerabilities.
- Vitest passed 168 tests. The first Chromium run had nine failures because the warning locator also matched the route announcer. After scoping it to the workspace, Chromium headless shell 160.0.8195.19 passed 35 tests per viewport, 105 total, with no failures or skips. Synthetic developer content stayed out of observed requests, logs, URLs, browser storage and backups.
- Reviewed light and dark screenshots at desktop, tablet and mobile widths. Physical devices, additional browsers, accessibility and release readiness remain open.

## 2026-12-14 — Preference integrity and recovery

- [GitHub Actions run 49145658019](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49145658019) passed for 0.0.6 at `6078ccd851271d1b5b76cfb1969dd17bac28466f`. The subsequent local audit passed 273 automated checks but found silent lost updates in all 12 synchronized favorite trials and a failure after restoring future visit timestamps.
- Development version 0.0.7 serializes application edits and rechecks destructive confirmations. Recently Used follows navigation order with actual UTC times. Version 1 stays readable. Earlier builds can reject mixed timestamp order.
- A fresh 0.0.6 build lost one favorite in 12 of 12 synchronized trials. The final 0.0.7 build retained both in 12 of 12. The initial lock implementation still lost a city in 5 of 40 loaded Chrome trials. After adding a [short propagation delay](docs/ARCHITECTURE.md), 60 of 60 retained both cities and the format change. Browser cache timing remains a limitation.
- On Windows 11, lint, type checking, production build and all 170 Vitest tests passed. Chromium 160.0.8195.19 passed 45 tests at each of three viewport sizes. Chrome 158.0.8127.109 and Edge 159.0.4402.55 each passed 22 focused desktop tests. Final runs had no failures or skips. All three acquired exclusive locks on localhost. Light and Dark screenshots covered desktop and mobile widths. The dependency tree stayed unchanged and npm audit reported zero vulnerabilities.
- Firefox, WebKit, Safari, physical devices, hosted HTTPS and release approval remain pending. Release review remains open for narrow layouts, removal focus, titles and headings, initial appearance, distribution notices, deployment approval controls, browser and device acceptance, response headers, large live outputs, user documentation and release labeling.

## 2026-12-14 — Transactional preferences and migration

- [Hosted checks for 0.0.7](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49150526001) failed at `f7c5524`. The mobile appearance and backup test expected Light after navigation and found Dark. The other 134 browser tests passed. This reproduced locally once in 28 attempts. In 6 of 12 instrumented trials, immediate navigation interrupted the pending theme change before lock acquisition. The hosted trace alone could not establish lock timing.
- A separate localStorage probe observed 8 stale reads in 100 cross-process trials and none in 100 same-renderer trials. Development version 0.0.8 replaces the lock and delay with [IndexedDB transactions](docs/ARCHITECTURE.md). DD031–DD033 cover serialization, one-time migration, confirmed recovery and protection of pending edits. Version 1 backups remain compatible. Recently Used preserves event order across clock changes.
- On Windows 11, lint, type checking, production build and 170 Vitest tests passed. Chromium 160.0.8195.19 passed 64 tests per viewport at desktop, tablet and mobile widths. Installed Chrome 158.0.8127.109 and Edge 159.0.4402.55 passed 42 focused desktop tests each. Final suites had no failures or skips. The appearance test now checks each commit before navigation and passed 10 additional times per Chromium viewport with two workers. Separate tests exercised immediate departure during pending writes.
- All three browsers supported IndexedDB and BroadcastChannel locally. In 45 loaded Chrome trials with separate renderer processes, both editing tabs and an independent reader agreed after 24 paired favorite changes, 12 favorite and theme changes, six city and format races and three races for the last city slot. The database serializes overlapping writes. These trials cover specific schedules.
- Synthetic checks covered migration interruption before and after commit, stale confirmations, failed cleanup, transaction aborts and temporary content exclusion. Dependencies stayed unchanged and npm audit reported zero vulnerabilities.
- Desktop and mobile screenshots covered Light and Dark, pending and failed changes, recovery and confirmation dialogs. On 15 reloads with a saved Dark preference, the theme attribute changed from System to Dark 2.7–50.2 ms after first contentful paint. This measures DOM timing, not visible flash duration. Pending feedback can briefly cover text on narrow screens. Browser prompts can be suppressed and forced closure can interrupt uncommitted work.
- Hosted checks, Firefox, WebKit, Safari, physical devices, hosted HTTPS and the remaining release reviews are pending.

## 2026-12-14 — Reflow, keyboard focus and route titles

- [Hosted checks for 0.0.8](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49193196573) passed at `a8b03a17660d3e3c1c58a6834eff27a46aa5dbd1` with 170 Vitest and 192 Playwright tests. The 0.0.7 failure remains in the [deployment history](docs/DEPLOYMENT.md).
- At 200% root text, the 0.0.8 header needed 579 CSS pixels at 320 px and 968 at 640 px. Development version 0.0.9 wraps the header and stacks narrow workspace headings. Cards use available space, editor actions wrap, the caption preset can display on multiple lines and the search hint fits smaller fields. Preference updates occupy reserved space above the heading instead of covering content.
- Keyboard focus previously fell back to the document body after removing a city or the last favorite and after a confirmed reset. Removal now follows the remaining controls by ID. Empty lists have a defined focus destination. Oversized dialogs open at the warning, ordinary dialogs start on Cancel and confirmed actions focus Local data. Saved tool cards now use level-two headings. Tools and missing pages have distinct tab titles.
- In Chromium 160.0.8195.19, 14 pages at eight widths from 320 to 1920 px with normal and doubled root text passed 224 layout checks. Screenshots covered Light and Dark at 360, 768 and 1280 px. In a separate installed Chrome check, 400% browser zoom reduced a 1280 px World Clock viewport to 320 CSS pixels without horizontal overflow. Windows Narrator’s visible focus indicator followed keyboard removal to the preceding city and then the city selector. Spoken output was not verified.
- The Light control border against the page background measured 2.97:1 before and 3.30:1 after adjustment. Dark remains 4.92:1. The standalone return link on the missing page now has a larger target. These checks do not establish WCAG conformance.
- The original 0.0.8 appearance sample recorded 15 of 15 changes after first contentful paint, 2.7–50.2 ms later. In an initial 0.0.9 run overlapping other checks, 14 of 15 changes followed paint with one Chrome sample at 309.3 ms. With the regression suites finished, 16 of 17 measurable changes followed paint by 20.1–43.0 ms and one preceded paint by 15.7 ms. One other Chrome reload lacked a paint entry, so three additional Chrome samples waited for that entry. Keep System available immediately while IndexedDB opens. A saved override may still appear later. DOM timing does not measure visible flash duration.
- Lint, type checking, the production build and 170 Vitest tests passed on Windows 11. Chromium passed 75 tests per viewport across desktop, tablet and mobile. Chrome 158.0.8127.109 and Edge 159.0.4402.55 each passed 53 focused checks. The first full run caught incorrect initial focus in three restore tests. All 501 final executions passed with no skips after correcting dialog focus. The dependency tree stayed unchanged and npm audit reported zero vulnerabilities.
- Hosted checks for 0.0.9, broader assistive technology coverage, Firefox, WebKit, native Safari, physical devices and release review remain open.

## 2026-12-14 — Distribution checks

- [Run 49196931952](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49196931952) passed for 0.0.9 at `dbc45ede8c90294fff5f61265850a63448a000d3` with 170 Vitest and 225 Playwright tests.
- Development version 0.0.10 adds local license sections and an explicit source link in Settings, expands the [notice inventory](THIRD_PARTY_NOTICES.md) and applies [response restrictions](docs/ARCHITECTURE.md). Package versions for dependencies and CI configuration are unchanged.
- Fixed Firefox reload state while preferences load and WebKit dialog focus and link traversal. The [test plan](docs/TEST_PLAN.md) records browser coverage, local measurement methods and remaining hardware checks. The initial appearance limitation remains.
- Local lint, type checking, build and 170 Vitest cases passed. Chromium, Firefox and WebKit each passed 231 cases. Installed Chrome and Edge each passed 55. After the final keyboard adjustment, nine focused Firefox checks passed. No skips in these successful runs.
- At this review, server and native distribution questions, physical browser acceptance, assistive technology checks, owner review and hosted verification were still open. [Hosting controls](docs/DEPLOYMENT.md) had yet to be configured.

## 2026-12-14 — Navigation readiness and hosting decisions

- [Run 49230449578](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49230449578) passed for 0.0.10 at `774196a` with 170 Vitest and 231 Chromium Playwright tests. This result predates the navigation correction.
- The drawer and sidebar toggles now wait for the shell to initialize independently of preference loading. See the [Firefox regression evidence](docs/TEST_PLAN.md#navigation-readiness).
- [DD034–DD039](docs/DESIGN_DECISIONS.md#dd034--hosting-plan) approve zero-cost hosting on Hobby subject to intended-use eligibility, owner-only previews and manual production promotion. The project was still unconfigured at that decision.

## 2026-12-14 — First public release preparation

- [CI run 49246992854](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49246992854) passed at `079f191`. The [protected 0.0.10 deployment](docs/DEPLOYMENT.md#hosted-evidence) matched that revision. Hosted functionality, physical Android and owner visual acceptance passed.
- The [local regression run](docs/TEST_PLAN.md#local-release-preparation-for-010) for 0.1.0 passed with 170 Vitest and 234 Chromium tests.
- [DD040 and DD041](docs/DESIGN_DECISIONS.md#dd040--github-branch-safeguards) record the approved branch safeguards and accepted verification limitations.

## 2026-12-14 — First public release

[Version 0.1.0](https://bpo-essentials.vercel.app/) went live after [pull request #1](https://github.com/hectordoesgorug/BPOEssentials/pull/1) merged at `563ad77`. Development, pull request and post-merge CI passed. The [approved production build](docs/DEPLOYMENT.md#first-public-release) was promoted without a rebuild. The owner confirmed public access and continued protection of previews and generated deployment URLs.

The annotated tag and [GitHub Release v0.1.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.1.0) were published on December 14, 2026. The tag points to `563ad77eba3133c05cb1f88ff893e33aeb2f78c2`. Both remote branches subsequently reached the documentation-only merge `c12e8c7`.

### Release review findings

| Finding | Disposition |
| --- | --- |
| M7-F007 | Accepted for [browser-hosted distribution](THIRD_PARTY_NOTICES.md) with native inventory and llhttp provenance limitations. |
| M7-F008 | Closed. Verified `Protect main` (ID `29476574`), Git-triggered production staging and manual promotion. |
| M7-F009 | Physical Android acceptance complete. Native Safari coverage gaps accepted. |
| M7-F010 | Resolved within the sampled preview and [production response checks](docs/TEST_PLAN.md#public-production-inspection). |
| M7-F011 | Mobile performance accepted functionally. No quantitative phone benchmarks were recorded. |
| M7-F015 | Closed with a [clipboard verification limitation](docs/TEST_PLAN.md#protected-preview-and-device-acceptance). No application change warranted. |

## 2026-12-15 — Batch 2 specification

[DD042–DD054](docs/DESIGN_DECISIONS.md#dd042--revised-batch-2-scope) were approved on December 14. [DD055–DD057](docs/DESIGN_DECISIONS.md#dd055--storage-limits-and-compatibility-safeguards) finalized storage safeguards, calculation conventions and runtime behavior on December 15. M9 specifies [ten utilities](docs/BATCH_2_SPEC.md) and the [storage upgrade](docs/FOUNDATION_SPEC.md#batch-2-storage-and-backup).

## 2026-12-15 — Batch 2 development build

Version 0.1.1 implements the ten utilities, removes the development label and upgrades IndexedDB and JSON backups to version 2. Production still served 0.1.0 at that stage. See [local verification](docs/TEST_PLAN.md#batch-2-local-verification) for coverage and open checks.

## 2026-12-15 — Batch 2 release candidate

[CI passed for 0565bf7](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49355293958) on develop. Candidate 0.2.0-rc.1 added interface corrections and regression tests. See [verification](docs/TEST_PLAN.md#release-candidate-verification) for migration, timing measurements and remaining checks. Production still served 0.1.0 during candidate review.

## 2026-12-15 — Version 0.2.0 prepared locally

[CI passed for 8dfa6bf](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49361940965). The protected preview matched the candidate commit. Desktop manual acceptance covered all ten additions and the Android visual review was satisfactory. [DD058](docs/DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) records the deferred checks. The final version changes package metadata and documentation only. [Local checks](docs/TEST_PLAN.md#final-020-verification) cover the prepared build. Production still served v0.1.0 during preparation.

## 2026-12-15 — Version 0.2.0 published

M12 publication is complete. [Production](https://bpo-essentials.vercel.app/) serves 19 utilities across seven categories. Post-merge CI and public acceptance passed. The annotated tag and [GitHub Release v0.2.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.2.0) identify the [published build](docs/DEPLOYMENT.md#batch-2-publication). GitHub published the release at 07:16:58 PHT. The [DD058 limitations](docs/DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) remain in effect.

At publication, the checkout on `develop` was at `28eb09d` and `main` was at the published `7193f54`. The trees matched. After PR #4, both branches synchronized at `c6e8723`. The synchronization run exposed intermittent navigation and confirmation failures.

## 2026-12-15 — Version 0.2.1 published

[Hosted CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49448908756) passed on `develop` at `981bb50` for the navigation and confirmation fixes. The versioned revision `1b1ad9c` changed only metadata and documentation. [PR #5](https://github.com/hectordoesgorug/BPOEssentials/pull/5) merged it into `main` at `6acbe25`. [Hosted checks and browser acceptance](docs/TEST_PLAN.md#hosted-verification-and-acceptance-for-021) passed. After manual promotion, GitHub published [v0.2.1](docs/DEPLOYMENT.md#patch-021-publication) at 12:45:20 PHT. Patch publication is complete.

Repository reconciliation completed at `c93c1535c312c07548f760d93d6819a1fe81dfc2`. Local and remote `main` and `develop` matched, and the [synchronization CI run](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49468865737) passed. The public 0.2.1 tag and production deployment remain the release reference.

## 2026-12-15 — Batch 3 specification

M13 feasibility and specification are complete. [DD059–DD090](docs/DESIGN_DECISIONS.md#dd059--all-eleven-batch-3-utilities) approve the [eleven-tool scope](docs/BATCH_3_SPEC.md), bounded processing and the [IndexedDB and backup version 3 contract](docs/FOUNDATION_SPEC.md#batch-3-storage-and-backup). The [test plan](docs/TEST_PLAN.md#batch-3-feasibility-and-acceptance) distinguishes isolated prototype evidence from implementation and release checks.

## Batch 3 development build

Version 0.3.0-dev.1 introduced the eleven Batch 3 routes, the v3 migration and backup import compatibility. The font catalog serves 100 families from the application origin. [DD080](docs/DESIGN_DECISIONS.md#dd080--consolidated-implementation-one-release) combines M14 and M15 and retains M16 and M17 as separate gates.

[DD091](docs/DESIGN_DECISIONS.md#dd091--standard-pdf-fonts-for-invoices) replaces the invoice’s custom font embedding with standard PDF Helvetica and Helvetica Bold. The earlier bundled fontkit notice issue no longer applies to the development build. The Font Browser catalog remains available.

## Release candidate 0.3.0-rc.1

The local candidate includes restricted note formatting, expanded communication templates, weekday shift defaults, independent metric cards and a tabbed invoice editor with session-only Work Hours import. PDF utilities provide clearing and clearer diagnostics, and the merger provides ordered thumbnails. PDF writes support restricted web links and consented removal of navigation and recognized Content Credentials. Unsupported attachments and annotations remain restricted.

The candidate resolves indirect PDF names during admission. A synthetic over-limit scan that previously exported as a blank PNG now fails before rendering. [Local verification](docs/TEST_PLAN.md#batch-3-local-candidate) covers the integrated build and synthetic storage recovery.

The local candidate also includes theme-aware template and clock accents, aligned shift and image controls, cancellable image workspaces, ZIP-only renaming and aligned JSON actions. A synthetic PDF navigation-removal assessment is recorded in the [document specification](docs/BATCH_3_SPEC.md#pdf-admission-preview-and-export-dd076-dd082). The local candidate implements the approved consent paths while preserving original files.

## Current state

| Area | Status |
| --- | --- |
| Initial feature inventory | 33 historical candidates. [Revised inventory](docs/FEATURE_CATALOG.md) includes 37 batched and 3 unassigned tools |
| First-release scope | Foundation and nine Batch 1 tools approved (DD007) |
| Release strategy | Incremental, difficulty-based batches (DD002) |
| Technology stack | [Versions selected](docs/ARCHITECTURE.md) under DD003 |
| Layout and navigation | Responsive shell with separate Favorites and Recently Used routes |
| Data storage and privacy | IndexedDB v5 with separate invoice drafts. Preference schema and backup format remain 4; backups accept formats 1–4 and exclude drafts and logos |
| Visual identity | Owner visual acceptance passed |
| License | MIT (DD009) |
| Versioning | SemVer (DD010). v0.5.0 published December 21, 2026; v0.6.0 published December 24, 2026 UTC |
| PWA support | Deferred (DD011) |
| Application analytics | Excluded initially (DD012) |
| Tool registry | Published v0.6.0: 61 entries across 12 categories. v0.5.0: 44 utilities across eleven categories |
| Backup and restore | Versioned JSON export and confirmed full replacement implemented (DD014) |
| Browser compatibility | Windows automation recorded (DD015). Android visual review accepted for Batch 2. Native macOS and iOS Safari untested |
| Homepage | Standard directory (DD016) |
| Tool search | Keyword-based registry filtering (DD017) |
| Processing | Tool-dependent triggers (DD018) |
| Batch 1 tool specifications | 9 of 9 scoped in detail (DD019–DD027); technical conventions subject to implementation review |
| Application implementation | Batches 1–4 and v0.5.0 published; v0.6.0 published from the accepted baseline |
| Automated tests/builds and CI | Main CI #162 passed with 378 Vitest and 1,032 Playwright tests; release history and timeout correction are recorded in the deployment and test plan |
| Vercel setup and deployment | Production serves v0.6.0. Standard Protection and manual promotion remain enabled, with automatic domain assignment disabled; v0.5.0 recovery remains available |
| Releases | Website, annotated tags and GitHub Releases published through v0.6.0. |

## Release preparation

Version 0.3.0 includes categorized templates, additional paid overtime, invoice clearing, responsive metrics, expanded image presets and compression formats, a progressive font catalog and pattern-based renaming. Eligible PDF navigation and strictly recognized Content Credentials can be removed with separate acknowledgment. Other attachments and unsupported visible annotations remain restricted. Raster inspection permits the recognized manifest without authenticating it. See [utility specifications](docs/BATCH_3_SPEC.md) and [verification](docs/TEST_PLAN.md#local-utility-refinement-checks).

The directory, navigation, Notes and Sign PDF refinements are included in the release. Category expansion stays in shell memory and signing supports keyboard repositioning. See [verification results](docs/TEST_PLAN.md#interface-refinement-verification). M16 is complete. Protected-preview acceptance passed and deployment controls were confirmed by the maintainer. Native-browser and manual accessibility limitations were explicitly accepted.

## 2026-12-17 — Version 0.3.0 published

M17 publication is complete. [PR #7](https://github.com/hectordoesgorug/BPOEssentials/pull/7) merged the release at `afc82a1ef808daaf779ce6907110bb2d9eac465c`; [main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49860728786) passed. The approved production deployment `dpl_78N2CDsPEsYRtjJQbiDcwew4CAmR` serves the public site. [GitHub Release v0.3.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.3.0) was published at 02:11:21 PHT. The annotated tag resolves to the published revision. See the [deployment record](docs/DEPLOYMENT.md#version-030-publication) for recovery guidance and publication details.

## 2026-12-17 — Batch 4 specification

M18 discovery, feasibility and specification are complete. The [Batch 4 contract](docs/BATCH_4_SPEC.md) and [decisions](docs/DESIGN_DECISIONS.md#dd094--revised-utility-catalog) define fifteen additions for a planned total of 46 utilities across twelve categories. Version 0.3.0 remains published with 31 utilities across eleven categories.

The [verification plan](docs/TEST_PLAN.md#batch-4-verification-plan) records the isolated prototype evidence and outstanding production checks. At the M18 checkpoint, M19A was ready for implementation review and no M19 integration had started.

## 2026-12-17 — M19A development

Version 0.4.0-dev.1 adds seven browser-local utilities and Diagnostics to the registry, for 38 utilities across twelve categories. IndexedDB, preferences and backups remain at version 4. The published version remains 0.3.0. M19B and M19C are pending. See the [verification record](docs/TEST_PLAN.md#m19a-verification) and [distribution notices](THIRD_PARTY_NOTICES.md). The seven utilities have received interface refinements, including automatic comparison, a scrolling typing viewport and aligned keyboard grids. See the [refinement verification](docs/TEST_PLAN.md#m19a-interface-refinement-verification).

## 2026-12-18 — OCR and PDF development

Image-to-Text, PDF-to-Word Converter and PDF Editor bring the development inventory to 46 utilities across twelve categories. OCR uses six pinned local models. Word conversion supports editable text and bounded page images. The editor supports overlays and page operations with session history. Version 0.4.0-dev.1 and storage formats 4 remain unchanged.

The published v0.3.0 inventory remains 31 utilities. See the test plan for local verification and outstanding acceptance checks.

## OCR and PDF workspace polishing

Image-to-Text now recognizes uploaded images automatically, with Retry and cancellation controls and confirmation before replacing edited text. PDF-to-Word converts after acknowledgment and shows synchronized source and approximate document previews. PDF Editor places its controls beside the page workspace on wider screens. The utility inventory and storage formats remain unchanged.

## Utility interface tuning

Word conversion prepares downloads automatically and regenerates edited text after a short pause. PDF Editor uses compact page controls and a single export or download action. Communication Templates opens without a selection and keeps categories collapsed until expanded. The existing storage formats and reset scope remain unchanged.

## Local v0.5.0 workspace polish

The existing tool pages use responsive controls, compact shift entry and revised PDF file selection and previews. The PDF directory follows the approved order. No new utilities or storage formats were added. Verification and outstanding acceptance are recorded in the [test plan](docs/TEST_PLAN.md#local-workspace-polish-verification). Publication remains unapproved.

PDF Compressor and the three image workspaces accept bounded sequential batches. Image Converter supports JPEG, PNG, WebP, raster-embedded SVG and a single 256 px ICO output.

See the [workspace verification record](docs/TEST_PLAN.md#pdf-and-image-workspace-verification) for local checks and remaining acceptance limits.

## Local workspace polish and retirement

The development registry contains 44 utilities across 11 categories. Caption Formatter and Hashtag Organizer are retired. Existing hashtag collections remain available in backup exports. IndexedDB remains at version 5 and preferences and backups at version 4. The package version remains 0.4.1. See the [test plan](docs/TEST_PLAN.md) for verification and limits.
