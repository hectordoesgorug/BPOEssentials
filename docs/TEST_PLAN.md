# Test plan

**Status:** Preliminary. No application tests or builds have been executed.

## Approved test tooling (DD003)

Vitest for unit tests and Playwright for browser tests. Exact versions, configuration and test scripts are pending initialization.

## First-release gate (DD007)

Verify the complete shared foundation and all nine Batch 1 tools before the first public release. Tool-specific acceptance criteria, build verification, privacy, accessibility and responsive checks, and a verified deployment candidate are required before separate publication authorization.

## Proposed coverage

| Area | Verification |
| --- | --- |
| Tool logic | Unit tests for valid, invalid, boundary and precision cases; documented expected values |
| Interface | Input validation, reset behavior, keyboard navigation, copy/export where applicable |
| Persistence | Approved local storage, reload behavior, reset and deletion, backup export/import, unavailable storage, quota errors and schema migration where relevant; verify temporary content is not automatically persisted |
| Time calculations | Time zones, daylight saving transitions, overnight shifts and date boundaries where relevant |
| Compensation/metrics | Explicit formulas, units, rounding, assumptions and independently checked sample cases |
| Responsive design | Desktop and mobile viewport checks; collapsible navigation, usable workspace and unobstructed controls |
| Navigation | Tool search and categories, direct tool URLs, refresh, back/forward, favorites and recents, and absence of unfinished tools from production discovery |
| Accessibility | Semantic controls, focus, contrast, labels, keyboard operation and reduced-motion support |
| Visual consistency | Light, Dark and System themes, theme persistence, readable spacing, component states and contrast across themes |
| Security and privacy | No exposed secrets, unnecessary collection, unapproved external transmission, sensitive content in logs/URLs, automatic clipboard monitoring or unsafe handling of untrusted inputs |
| Browser compatibility | Agreed browser matrix; feature availability and graceful degradation |
| Deployment | Build verification, preview smoke tests and production release checks |

Supported browsers and exact acceptance criteria remain open. Each approved tool requires specific test cases before implementation. Record actual test results, environment, commit and limitations; do not mark unexecuted checks as passed.
