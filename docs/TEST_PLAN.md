# Test plan

**Status:** The shell, local data, World Clock and text utility checks below run locally. Later acceptance cases describe planned coverage.

## Approved test tooling (DD003)

Use the [pinned runtime](../README.md#development) from the repository root. On Windows, run

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

On Ubuntu CI, use `npx playwright install --with-deps --only-shell chromium` for system libraries and the headless shell.

Vitest checks Tailwind class overrides, registry metadata, unique IDs and routes, availability, grouping and search. Test-only fixtures render populated categories and links, including an uppercase keyword match for Case Converter.

Unit tests also cover schema validation, empty selections, corrupt and future legacy records, revision and history comparisons, reset defaults, favorite controls, visit ordering and limits, and backup round trips. Fixtures supply available tools without changing the production registry.

Playwright starts the production server on 127.0.0.1:3100. Keep the port free and rebuild before testing changes. Chromium runs at 1280×800, 768×1024 and 360×740. Coverage includes branding, version, empty states, search, direct routes, refresh, history, navigation, keyboard focus, drawer dismissal, overflow, 404 recovery and browser errors. Appearance checks cover device changes, explicit overrides, navigation, reload and browser storage. Review the artwork, contrast and keyboard experience separately before acceptance.

Chromium uses isolated profiles and synthetic data to test export contents, restore and cancellation, malformed and oversized files, confirmed clearing, unrelated keys and changes from another tab. Simulated blocked storage, quota and removal errors check recovery paths. Real browser quotas, private browsing policies and interactions with released tools still need separate testing.

### Interface regressions in 0.0.9

[Interface checks](../tests/interface.spec.ts) cover page titles on direct load and refresh, client navigation and browser history. Exercise first, middle, last and only removals on Favorites and World Clock. Include cross-tab removal, failed writes, focus moved during a held transaction, navigation, an empty filter result and tall confirmation dialogs.

Compare the header and workspace at 320, 360, 390, 640, 768, 1024, 1280 and 1920 CSS pixels with normal and doubled root text. Check both the page and its controls. Verify the drawer, visible keyboard focus and reserved status space during delayed initialization, a held update and failure. Check native browser zoom separately from viewport resizing and root font changes.

Compare the saved theme attribute change with first contentful paint over repeated reloads using an opposing system appearance. Record negative offsets as changes before paint. These measurements do not establish how long a flash was visible. Check the live system preference, unavailable storage, recovery and keyboard access while loading.

### Transactional preferences in 0.0.8

[Concurrency tests](../tests/preferences.spec.ts) hold a native read/write transaction open with a chain of requests while initiating edits in other tabs. Release the transaction once the intended operations are pending. Check both tabs and independent reads for unique favorites, competing appearance choices, concurrent visits, city additions, format changes and last-slot contention. Queue ordinary edits before and after restore and reset. Reject stale history confirmation while preserving unrelated edits. Abort after a successful put to verify that only transaction completion counts.

[Migration and lifecycle tests](../tests/migration.spec.ts) exercise simultaneous initialization, retained legacy values, blocked or interrupted storage, incompatible records, confirmed cleanup, notification fallback, rapid selections and version changes. Dismiss a real departure prompt during a held write and verify the listener is removed after completion. Force closure separately and accept only an intact previous or committed record. Check revision-only notifications and export contents.

The appearance and backup regression checks the saved Dark and Light choices through independent IndexedDB reads before each hard navigation. Keep destination appearance, workspace defaults, synthetic content checks and backup assertions. Use the mobile, desktop and tablet projects and repeat with two workers. Keep future, mixed and equal timestamp histories in event order.

## World Clock

Fixed instants cover the four default cities, midnight, noon, day boundaries, date rollover, seasonal offsets and fractional hours. Vitest and Chromium check all 30 zones. Chromium exercises filtering, the 20-city limit, empty selections, restored order and format, reset, failed writes and cross-tab changes. A simulated unsupported zone checks the per-city fallback. A controlled clock and visibility event exercise resumption and an interval check covers navigation away. Real device suspension still needs review.

## Text tools

Vitest covers the [transformation conventions](BATCH_1_SPEC.md), including code points, sentence boundaries, mixed line endings, multiline cleanup, caption presets, hashtag normalization, deterministic sorting, separators and unchanged input when no operations are selected. Chromium exercises actual routes, card and workspace stars, visit ordering, search, stale output, keyboard controls, permitted clipboard writes and simulated denial. A synthetic marker checks observed page requests, console output, URLs, local and session storage and downloaded backups. These checks cover the exercised browser paths only.

### Performance checks

On Windows 11, a repeated ASCII sample with spaces, tabs and line breaks was inserted into the production build in headless Chromium 160.0.8195.19. Timing ran from assigning the textarea value and dispatching input through two animation frames, with an extra frame and button click for cleaning. The repeated lines produced short cleaned output. These single observations include browser layout and are not performance guarantees.

| Input length | Counter | Toggle Case | Default cleaner |
| --- | --- | --- | --- |
| 100,000 | 51 ms | 85 ms | 55 ms |
| 200,000 | 96 ms | 172 ms | 85 ms |
| 500,000 | 216 ms | 438 ms | 199 ms |
| 1,000,000 | 502 ms | 907 ms | 414 ms |

The larger samples were measured before adding the 200,000 UTF-16 unit safeguard. At the limit, verify that the text is accepted. Above it, verify that the previous value remains intact and the warning is visible. Recheck on physical phones before release.

In 0.0.5, the same two-frame measurement at 200,000 UTF-16 units used repeated multiline captions with blank lines and descending numbered tags with sorting enabled. Both editors accepted the full input. Chromium rejected 200,001 units without replacing the prior text.

| Chromium viewport | Preserve paragraph spacing | Sorted hashtags |
| --- | --- | --- |
| 1280×800 | 189 ms | 71 ms |
| 768×1024 | 226 ms | 83 ms |
| 360×740 | 161 ms | 88 ms |

These are single Windows desktop measurements with viewport emulation. Physical mobile performance remains unverified.

### Developer tools in 0.0.6

Vitest checks JSON syntax, original lexemes and escapes, duplicate keys, all indent choices and exact limits. Converter cases cover canonical padding, pad bits, malformed Unicode, a leading byte-order mark, native URI delimiters and single-pass decoding. Chromium exercises explicit actions, live updates, stale output, reset, oversized edits, clipboard success and simulated denial. Synthetic markers cover developer inputs, encoded data and an unused test hostname across storage, backups, page requests, URLs and console messages.

The production build ran in Chromium headless shell 160.0.8195.19 on Windows 11. Each observation includes two animation frames after dispatching an edit for live conversion or clicking the JSON action with the source already loaded. Lengths are UTF-16 units. Times are milliseconds.

| Operation | Input | Output | Desktop | Tablet | Mobile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Format numeric array, two spaces | 199,999 | 299,999 | 244 | 245 | 254 |
| Format numeric array, four spaces | 142,859 | 500,000 | 554 | 645 | 647 |
| Format above output limit | 199,999 | Rejected | 36 | 43 | 48 |
| Minify compact array | 199,999 | 199,999 | 50 | 83 | 100 |
| Format 128 nested arrays, four spaces | 257 | 66,049 | 33 | 35 | 33 |
| Encode Base64 | 200,000 | 800,000 | 229 | 299 | 314 |
| Decode Base64 | 200,000 | 150,000 | 54 | 86 | 71 |
| Encode URI component | 200,000 | 1,800,000 | 335 | 373 | 370 |
| Decode complete URI | 200,000 | 100,000 | 50 | 39 | 43 |

Four-space indentation expanded 257 units to 66,049 at depth 128. The depth bound limits this growth and caps indentation at 512 spaces per line. A separate 500,000-unit ceiling bounds wide arrays as well. Rendering that much multiline output already took over half a second. Depth 129 and output length 500,001 produced no partial result. Live encoding used repeated three-byte characters to exercise maximum expansion. These are single measurements at emulated viewport sizes. Recheck large pastes on physical devices.

## Continuous integration (DD008)

The [workflow](../.github/workflows/ci.yml) runs these checks on Ubuntu for pushes and pull requests targeting develop or main. It cancels superseded runs on the same ref and retains failed Playwright traces for seven days. [Initial hosted checks passed](DEPLOYMENT.md). Each new revision needs its own CI result. Branch protection remains unverified. CI results support, but do not replace, preview acceptance and production release approval.

## First-release gate (DD007)

Verify the complete shared foundation and all nine Batch 1 tools before the first public release. Tool-specific acceptance criteria, build verification, privacy, accessibility and responsive checks, and a verified deployment candidate are required before separate publication authorization.

## Foundation acceptance cases

See [Foundation specification](FOUNDATION_SPEC.md) for navigation, theme, IndexedDB, migration, backup and reset acceptance cases. Verify a single-record full replacement, failed writes preserving the previous record, confirmation cancellation, no mutation of unrelated storage keys and exclusion of temporary content. Verify separate Favorites and Recently Used views, responsive navigation and original branding across themes.

## Batch 1 tool acceptance cases

See [Batch 1 specifications](BATCH_1_SPEC.md) for tool-specific inputs, outputs, processing triggers and acceptance cases. DD019–DD027 cover all nine approved first-release tools: extended text statistics, seven case transformations, selectable text cleaning, customizable world clocks, caption presets, hashtag organization, extended JSON formatting, UTF-8 Base64 and component/complete URI transformation. Verify original input preservation, Unicode and whitespace behavior, explicit copy actions and temporary-only text content. For World Clock, verify current-instant conversion, daylight-saving changes, date rollover, fractional offsets, background-tab resumption, unsupported zones, persisted city/format preferences and backup coverage. For JSON, verify token preservation, large numbers, duplicate object members, valid top-level values and syntax errors. For Base64 and URI tools, verify Unicode round trips, malformed data rejection, correct encoding semantics, original input preservation and absence of network requests.

## Proposed coverage

| Area | Verification |
| --- | --- |
| Tool logic | Unit tests for valid, invalid, boundary and precision cases; documented expected values |
| Interface | Input validation, tool-specific automatic or explicit processing triggers, reset behavior, keyboard navigation, copy/export where applicable |
| Persistence | Approved local storage, reload/reset/deletion, versioned JSON export, validated full-replacement restore, malformed and incompatible backup rejection, failed writes and preservation of existing/unrelated data; verify temporary content is excluded; test quota errors and migrations where relevant |
| Time calculations | Time zones, daylight saving transitions, overnight shifts and date boundaries where relevant |
| Compensation/metrics | Explicit formulas, units, rounding, assumptions and independently checked sample cases |
| Responsive design | Desktop and mobile viewport checks; collapsible navigation, usable workspace and unobstructed controls |
| Navigation | Registry ID and route uniqueness/consistency, standard categorized homepage without personalized sections, case-insensitive search of names/descriptions/categories/keywords, direct tool URLs, refresh, back/forward, favorites and recents outside the homepage, and absence of unfinished tools from production discovery |
| Accessibility | Semantic controls, focus, contrast, labels, keyboard operation and reduced-motion support |
| Visual consistency | Light, Dark and System themes, theme persistence, readable spacing, component states and contrast across themes |
| Security and privacy | No exposed secrets, unnecessary collection, application analytics or telemetry, unapproved external transmission, sensitive content in logs/URLs, automatic clipboard monitoring or unsafe handling of untrusted inputs |
| Browser compatibility | Current stable Chrome, Edge, Firefox and Safari including relevant mobile browsers; feature availability, disclosed limitations and graceful degradation |
| Deployment | Build verification, preview smoke tests, consistent version metadata and production release checks; offline/PWA tests deferred until that milestone |

Initial automated smoke coverage focuses on Chromium, expanding Firefox and WebKit coverage as appropriate. Record actual browser/platform versions and verification gaps; Playwright WebKit does not establish actual Safari verification. Tool-specific acceptance cases are recorded in BATCH_1_SPEC.md; review technical conventions and expand cases where required before implementation. Record actual test results, environment, commit and limitations; do not mark unexecuted checks as passed.
