# Test plan

**Status:** Preliminary. No application tests or builds have been executed.

## Approved test tooling (DD003)

Vitest for unit tests and Playwright for browser tests. Exact versions, configuration and test scripts are pending initialization.

## Continuous integration (DD008)

Introduce a lightweight GitHub Actions workflow during foundation development as soon as runnable checks exist. Use reproducible installation from the npm lockfile and the pinned Node.js runtime; run lint, type checking, unit tests and production build checks as applicable. Add focused Playwright smoke tests once pages exist. Exact commands, triggers and required check settings will be verified during setup. CI results support, but do not replace, preview acceptance and production release approval.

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
