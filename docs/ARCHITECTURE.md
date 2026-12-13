# Architecture

**Status:** Development version 0.0.7 includes World Clock, eight text workspaces, the shared shell, discovery interface and local data management.

## Confirmed constraints

GitHub source control, Vercel hosting, independently implemented tools and DD001 account-free initial operation with optional local persistence.

## Approved stack (DD003)

| Layer | Selection |
| --- | --- |
| Framework | Next.js 16.5.1 (App Router) |
| Language | TypeScript 6.0.3 (strict) |
| UI | React and React DOM 19.3.1 |
| Styling | Tailwind CSS and its PostCSS plugin 4.3.5, PostCSS 8.5.35 |
| Components | Manual shadcn/ui configuration, clsx 2.1.1 and tailwind-merge 3.7.3 |
| Icons | lucide-react 1.91.0 |
| Runtime/package management | Node.js 26.13.0 LTS, npm 11.20.0, cross-env 10.1.0 |
| Lint | ESLint 10.17.0, @eslint/js 10.0.1, typescript-eslint 8.75.0, Next.js plugin 16.5.1 and React Hooks plugin 7.1.1 |
| Unit tests | Vitest 5.1.2 |
| Browser tests | Playwright 1.66.0 |

[package.json](../package.json) pins direct dependencies and supplies the displayed version. [package-lock.json](../package-lock.json) records the resolved dependency tree. The TypeScript lint parser requires TypeScript below 6.1. The Next.js plugin runs directly because several plugins in the full Next.js preset still require ESLint 9 or earlier.

## Current structure

- `src/app/layout.tsx` loads global styles and wraps all routes in `src/components/shell.tsx`. The shell owns navigation, sidebar state and the shared preferences context. It displays the package version in the header or drawer.
- `src/app/page.tsx` renders the directory at `/`. The Favorites and Recently Used routes (`/favorites`, `/recent`) render available cards in saved order. `/settings` includes appearance, local data controls, project information and version. Unknown paths use `src/app/not-found.tsx`.
- `src/components/directory.tsx` filters the registry in memory. Both the directory and navigation use `groupTools` from `src/lib/tools.ts` to exclude unavailable records before grouping. Tool cards and workspace headers share the same favorite button.
- The eight text editing pages under `src/app/tools/` keep original text, results and selections in memory. `src/lib/text.ts` contains deterministic calculations and transformations. `src/components/text-workspace.tsx` provides labels, editors, the input safeguard and explicit clipboard writes. Counting and conversion run on input. Cleaning runs on request. Caption and hashtag previews use memoized transformations from `src/lib/social.ts`.
- The JSON page calls `src/lib/json.ts` on explicit actions. Native parsing checks syntax. An iterative pass copies the original tokens and bounds indentation and output before joining the result. The two converters share `src/components/encoding-workspace.tsx` and memoize live conversions from `src/lib/encoding.ts`. All three use the shared text editors without adding saved fields.
- `src/lib/clock.ts` supplies the city catalog for selection, display and preference validation. World Clock shares one device timestamp across cards and reuses an `Intl.DateTimeFormat` per zone. It samples the clock every second and on visibility changes and page restoration. The grid releases its timer and listeners on unmount.
- `src/components/theme.tsx` shares the shell’s selection between Settings and the compact header picker. CSS `color-scheme` and `light-dark()` resolve the palette before hydration and follow device changes in System mode. On hydration, a layout effect applies the validated local preference. The server cannot see browser storage.
- `src/lib/preferences.ts` validates versioned records and backups, updates favorites and recents and isolates storage access. `src/components/preferences.tsx` shares a snapshot across routes. It records visits only when the current pathname matches an available registry entry. Prefetching and search don’t change visit history.
- `src/components/local-data.tsx` handles browser downloads, file selection and confirmation dialogs. File reading and confirmation finish before the app requests a lock. See the [confirmation rules](FOUNDATION_SPEC.md#settings-and-backup).
- `@/*` resolves to `src/*`. [components.json](../components.json) maps shadcn/ui aliases, Tailwind CSS and Lucide. `src/lib/utils.ts` merges component classes. No component collection or CLI is installed.
- Vitest tests live beside source files. Playwright tests live in `tests/`. The [CI workflow](../.github/workflows/ci.yml) runs both.
- [Third-party notices](../public/third-party-notices.txt) cover the direct runtime packages and shadcn/ui. Preserve package licenses and review bundled assets and native dependencies again before distribution.

## Proposed modular structure

Shared application shell and navigation, independent tool modules, reusable UI components, pure calculation/validation logic where practical, and shared preferences/storage services only as needed. Keep browser-only and server-only responsibilities explicit.

## Tool registry (DD013)

Use a simple typed TypeScript registry for stable tool IDs, names, descriptions, routes, categories, icons, predefined search keywords and availability. Derive navigation, directory, search and favorites/recents lookups from this source. Keep tool modules independent; no dynamic plugin framework. Verify unique identifiers and routes, and exclude unfinished tools from production discovery.

## Approved layout direction (DD004)

Use a shared adaptive application shell with collapsible desktop category navigation, responsive mobile navigation, a standard categorized home directory with search, favorites and recently used tools outside the homepage, dedicated tool routes and centralized settings. DD016 excludes personalized homepage sections and dashboard widgets; it does not remove favorites or recents. DD028 places Favorites and Recently Used in separate sidebar entries and the mobile navigation drawer. DD017 uses case-insensitive registry filtering across names, descriptions, categories and predefined keywords, without external search services or extra search dependencies. Tool workspaces adapt to available viewport space. Hide unfinished tools from production navigation and discovery. At 56rem and above the sidebar can collapse to labeled icons. Narrower layouts use a native modal dialog. The drawer closes on navigation, Escape or a switch to desktop width.

## Design language (DD006)

Modern productivity styling with a neutral foundation and distinctive accents; Light, Dark and System themes; shared semantic design tokens, consistent typography, spacing, controls and Lucide icons. Prefer compact readable layouts, accessible contrast and keyboard interaction, restrained transitions and reduced-motion support. The original teal mark in `public/mark.svg` doubles as the favicon. A system-font wordmark accompanies it in the shell. The mark and semantic colors in `src/app/globals.css` await visual acceptance.

## Data and privacy (DD005)

Browser-first processing with selective persistence. Source and static assets reside in the repository, subject to licensing. Use browser memory for temporary inputs, uploaded files and outputs; do not automatically persist them. Use one versioned application-specific localStorage record for Batch 1 (DD029); introduce IndexedDB only for justified later requirements. The record contains only the schema version, theme, favorite IDs, recent IDs and timestamps, and clock preferences. Do not monitor clipboard content automatically.

All app writes and removals use the exclusive Web Lock `bpo-essentials:preferences`. This name creates no storage entry. Each operation rereads the record inside the lock, applies the requested change and validates the result. Stars and city controls request addition or removal explicitly. Duplicates are idempotent and the 20-city limit applies at execution. Independent edits coexist. The last successful selection wins for the same setting. Visits keep their original device timestamps in reverse execution order. Storage events trigger a fresh read.

Testing in Chrome showed that the next lock holder could read an older localStorage value immediately after a write. The app publishes the result locally and holds the lock for a further 16 ms to allow propagation. This delay is a mitigation. Browsers provide no acknowledgement here that every tab has refreshed its cache, and background timers can take longer. Coordination covers cooperating tabs sharing the same origin and storage. Older builds, manual changes and other scripts can bypass it. Without Web Locks, ordinary edits stay in memory. Use a secure context such as HTTPS or localhost.

Settings supports storage usage, manual backup export/import, clearing recents and clearing all application data. DD014 specifies versioned JSON export and full-replacement restore after complete validation and confirmation. Exclude transient content; preserve unrelated browser data and protect existing application records on failure. See [Foundation specification](FOUNDATION_SPEC.md) for the state and backup schemas, bounds, single-record replacement and failure handling. Handle unavailable storage, quota failures and schema migrations. Local persistence is not a cloud backup or an inherent encryption/access-control boundary.

No initial cloud user-record database or authentication (DD001). External processing, APIs and telemetry require separate approval; do not transmit user content by default. Keep private credentials in server-side environment variables, never in the repository or browser.

## Engineering principles (DD008)

Prefer straightforward, maintainable solutions. Introduce shared abstractions, dependencies, services and infrastructure only when required by approved functionality. Add lightweight CI with the first runnable application checks; expand verification as the application grows. See [Deployment](DEPLOYMENT.md).

## Initial delivery and telemetry (DD011–DD012)

Deliver a conventional responsive website. PWA installability, application-managed service workers, offline caching and update management are deferred. Client-side processing is not a guarantee of offline availability. Do not add application analytics, tracking scripts, usage telemetry or external error reporting initially. Local recents remain local; provider operational logs may exist.

## Browser compatibility (DD015)

Target current stable Chrome, Edge, Firefox and Safari, including relevant mobile browsers. Use standard web APIs, detect missing capabilities and document tool-specific limitations. Avoid legacy compatibility layers without an approved need.

## Tool processing (DD018)

Select immediate processing or an explicit action per tool. Use lightweight automatic updates where suitable; require deliberate actions for heavier processing. Define triggers, validation, outputs and relevant resource limits in individual tool specifications.

The [foundation specification](FOUNDATION_SPEC.md) documents the routes, navigation, state and backup formats.
