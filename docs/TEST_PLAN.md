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

Unit tests also cover schema validation, empty selections, corrupt and future records, failed writes, app-only reset, favorite controls, visit ordering and limits, and backup round trips. Fixtures supply available tools without changing the production registry.

Playwright starts the production server on 127.0.0.1:3100. Keep the port free and rebuild before testing changes. Chromium runs at 1280×800, 768×1024 and 360×740. Coverage includes branding, version, empty states, search, direct routes, refresh, history, navigation, keyboard focus, drawer dismissal, overflow, 404 recovery and browser errors. Appearance checks cover device changes, explicit overrides, navigation, reload and browser storage. Review the artwork, contrast and keyboard experience separately before acceptance.

Chromium uses isolated profiles and synthetic data to test export contents, restore and cancellation, malformed and oversized files, confirmed clearing, unrelated keys and changes from another tab. Simulated blocked storage, quota and removal errors check recovery paths. Real browser quotas, private browsing policies and interactions with released tools still need separate testing.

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

## Continuous integration (DD008)

The [workflow](../.github/workflows/ci.yml) runs these checks on Ubuntu for pushes and pull requests targeting develop or main. It cancels superseded runs on the same ref and retains failed Playwright traces for seven days. [Initial hosted checks passed](DEPLOYMENT.md). Each new revision needs its own CI result. Branch protection remains unverified. CI results support, but do not replace, preview acceptance and production release approval.

## First-release gate (DD007)

Verify the complete shared foundation and all nine Batch 1 tools before the first public release. Tool-specific acceptance criteria, build verification, privacy, accessibility and responsive checks, and a verified deployment candidate are required before separate publication authorization.

## Foundation acceptance cases

See [Foundation specification](FOUNDATION_SPEC.md) for navigation, theme, localStorage, backup and reset acceptance cases. Verify a single-record full replacement, failed writes preserving the previous record, confirmation cancellation, no mutation of unrelated storage keys and exclusion of temporary content. Verify separate Favorites and Recently Used views, responsive navigation and original branding across themes.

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
