# Architecture

**Status:** Technology stack accepted (DD003); detailed architecture and dependency versions remain pending.

## Confirmed constraints

GitHub source control, Vercel hosting, independently implemented tools and DD001 account-free initial operation with optional local persistence.

## Approved stack (DD003)

| Layer | Selection |
| --- | --- |
| Framework | Next.js |
| Language | TypeScript |
| UI | React |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Icons | Lucide |
| Runtime/package management | Node.js LTS / npm |
| Unit tests | Vitest |
| Browser tests | Playwright |

Exact versions and compatibility must be verified during authorized initialization. Pin the supported Node.js runtime, commit the npm lockfile and review dependency licenses. No initial authentication or cloud user-record database.

## Proposed modular structure

Shared application shell and navigation, independent tool modules, reusable UI components, pure calculation/validation logic where practical, and shared preferences/storage services only as needed. Keep browser-only and server-only responsibilities explicit.

## Tool registry (DD013)

Use a simple typed TypeScript registry for stable tool IDs, names, descriptions, routes, categories, icons, predefined search keywords and availability. Derive navigation, directory, search and favorites/recents lookups from this source. Keep tool modules independent; no dynamic plugin framework. Verify unique identifiers and routes, and exclude unfinished tools from production discovery.

## Approved layout direction (DD004)

Use a shared adaptive application shell with collapsible desktop category navigation, responsive mobile navigation, a standard categorized home directory with search, favorites and recently used tools outside the homepage, dedicated tool routes and centralized settings. DD016 excludes personalized homepage sections and dashboard widgets; it does not remove favorites or recents. DD028 places Favorites and Recently Used in separate sidebar entries and the mobile navigation drawer. DD017 uses case-insensitive registry filtering across names, descriptions, categories and predefined keywords, without external search services or extra search dependencies. Tool workspaces adapt to available viewport space. Hide unfinished tools from production navigation and discovery. Exact responsive breakpoints, mobile navigation pattern, route conventions and visual styling remain to be specified.

## Design language (DD006)

Modern productivity styling with a neutral foundation and distinctive accents; Light, Dark and System themes; shared semantic design tokens, consistent typography, spacing, controls and Lucide icons. Prefer compact readable layouts, accessible contrast and keyboard interaction, restrained transitions and reduced-motion support. DD030 requires an original logo, wordmark and favicon; exact artwork, tokens and component designs remain pending.

## Data and privacy (DD005)

Browser-first processing with selective persistence. Source and static assets reside in the repository, subject to licensing. Use browser memory for temporary inputs, uploaded files and outputs; do not automatically persist them. Use one versioned application-specific localStorage record for Batch 1 (DD029); introduce IndexedDB only for justified later requirements. Retain favorites, clock locations, preferences and recent tool identifiers/timestamps; retain notes, checklists and custom templates as intended by their workflows. Do not monitor clipboard content automatically.

Centralized settings will support storage usage, manual backup export/import, clearing recents and clearing all application data. DD014 specifies versioned JSON export and full-replacement restore after complete validation and confirmation. Exclude transient content; preserve unrelated browser data and protect existing application records on failure. See [Foundation specification](FOUNDATION_SPEC.md) for the proposed state and backup schemas, bounds, single-record replacement and failure handling. Handle unavailable storage, quota failures and schema migrations. Local persistence is not a cloud backup or an inherent encryption/access-control boundary.

No initial cloud user-record database or authentication (DD001). External processing, APIs and telemetry require separate approval; do not transmit user content by default. Keep private credentials in server-side environment variables, never in the repository or browser.

## Engineering principles (DD008)

Prefer straightforward, maintainable solutions. Introduce shared abstractions, dependencies, services and infrastructure only when required by approved functionality. Add lightweight CI with the first runnable application checks; expand verification as the application grows. See [Deployment](DEPLOYMENT.md).

## Initial delivery and telemetry (DD011–DD012)

Deliver a conventional responsive website. PWA installability, application-managed service workers, offline caching and update management are deferred. Client-side processing is not a guarantee of offline availability. Do not add application analytics, tracking scripts, usage telemetry or external error reporting initially. Local recents remain local; provider operational logs may exist.

## Browser compatibility (DD015)

Target current stable Chrome, Edge, Firefox and Safari, including relevant mobile browsers. Use standard web APIs, detect missing capabilities and document tool-specific limitations. Avoid legacy compatibility layers without an approved need.

## Tool processing (DD018)

Select immediate processing or an explicit action per tool. Use lightweight automatic updates where suitable; require deliberate actions for heavier processing. Define triggers, validation, outputs and relevant resource limits in individual tool specifications.

The [foundation specification](FOUNDATION_SPEC.md) defines the proposed route, navigation, state and backup conventions for implementation review.
