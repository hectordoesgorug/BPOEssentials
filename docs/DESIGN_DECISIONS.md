# Design decisions

This log records accepted design decisions, alternatives, rationale and consequences. Proposals are not binding until approved. Superseded decisions should remain visible with a reference to their replacement.

**Standing engineering rule** — Avoid overengineering. Choose the simplest reliable solution that meets the approved requirements.

## DD142-A — Career draft retention within a tab

Refine DD139-A to retain independent résumé and cover letter drafts in application memory while navigating between pages in the same document, including browser history navigation. Track changes to document fields, section order, visibility and applied design settings against the last loaded or explicitly prepared draft file. Use the native browser departure warning while either draft has unsaved changes. A new or clean draft, preview zoom and editor navigation do not require a warning. Native warnings depend on browser support and interaction and cannot protect against crashes, forced termination or every mobile lifecycle event.

Loading a valid draft or preparing a draft download establishes a clean baseline. File preparation does not confirm that the browser saved the file to disk. Confirmed tool Reset clears only the selected builder; Design Reset preserves document content. Cancelled or invalid replacement leaves the draft intact. Keep both drafts outside persistent browser storage and application backups.

## DD141-A — Immediate note deletion and checklist cleanup

Only two actions bypass confirmation. Delete note removes the selected saved note. Clear in a checklist removes its completed one-off tasks and keeps unfinished tasks, recurring tasks and other lists. Both act on the first activation without an undo step. Keep revision and generation checks, report failed writes and preserve records on failure.

This supersedes the confirmation rules in DD051 and DD140-A for these actions only. Keep safeguards for unsaved edits, individual tasks, whole lists, resets and backup replacement.

## DD140-A — Directory, tool navigation and shared actions

Keep the directory search in the homepage banner and use stable category anchors for tool breadcrumbs. Reveal the active entry within the navigation pane. Place About after Recently Used and move version and licensing information there from Settings.

Between Reset and Favorite, offer Share for the registered public tool URL only. Use the production origin even on previews. Native cancellation ends the action. Other failures fall back to clipboard copy and then a selectable URL. A development route may be unavailable on production until release.

Use unboxed Clear controls with tool-specific descriptions and boxed Copy controls with contextual labels where needed. Keep dedicated icon controls and color swatches distinct. Preserve existing payloads, confirmation rules and storage boundaries.

## DD139-A — Career resources and local documents

Place Career & Resources last in the shared directory. Count reference pages as registered entries and use bundled, manually reviewed data with official links and verification dates. Keep résumé and cover letter drafts in memory.

Use the existing PDF and DOCX libraries for local exports. Standard PDF fonts have limited character coverage, so reject unsupported text and offer editable DOCX. Broader PDF font support requires a separate decision on font assets and embedding. Preserve the existing storage and backup formats.

## DD001 — Product direction

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Progressive Hybrid

### Context

The product must offer practical utilities while remaining straightforward to develop and operate initially. Future tools may benefit from saved data or synchronization, but those needs have not yet been established.

### Alternatives

| Option | Description | Trade-offs |
| --- | --- | --- |
| A | Independent utility toolkit without accounts or personal cloud workspaces | Lowest initial complexity; less emphasis on planned extensibility |
| B | Personal workspace with accounts, dashboards and synchronized records | Higher initial complexity, data stewardship and operational requirements |
| C | Account-free toolkit with optional browser-local persistence and an extensible design | Low initial infrastructure needs while retaining a path to future cloud features |

### Decision

Start with Option C. Tools must not require registration or cloud accounts at launch. Local persistence may be introduced where an approved tool needs it. Authentication, centralized user storage and cross-device synchronization are deferred; their introduction requires separate design decisions.

### Rationale

Prioritize usable utilities and foundational web development while avoiding unnecessary authentication, database infrastructure and privacy exposure. Preserve flexibility without implementing speculative infrastructure.

### Consequences

- Prefer browser-side processing where suitable.
- Define what each tool stores, where and why before implementation.
- Keep local data limitations visible: browser/device dependence and possible loss on clearing site data.
- Design modular tool boundaries; do not build a cloud workspace preemptively.
- Any server-side processing or third-party integration must be justified and evaluated separately.
- No specific storage library, framework, individual tool or license is selected by this decision.

### Acceptance criteria

The initial product can be used without an account. Tools with approved local persistence behave according to their individual storage requirements. No cloud user-record database or synchronization is required for initial operation.

## DD002 — Feature scope and release strategy

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Incremental development, staged by difficulty

### Alternatives

| Option | Description |
| --- | --- |
| A | Complete all selected utilities before the first release |
| B | Limit the first release to a small subset and evaluate the rest later |
| C | Maintain an approved feature catalog and deliver tools in successive difficulty-based batches |

### Decision

Develop and verify tools incrementally, starting with low-complexity functionality and progressing toward increasingly difficult tools. Advanced or uncertain features, including OCR, background removal, PDF editing and PDF-to-Word conversion, are queued for later batches. Complexity, prerequisites and feasibility inform batch placement; category alone does not determine implementation order.

### Consequences

- Each batch has a bounded scope and tool-specific acceptance criteria.
- Shared application foundations and dependency prerequisites precede dependent tools.
- New approved tools can be assigned to an appropriate difficulty batch without waiting for all categories to be complete.
- High-risk or uncertain tools require feasibility validation before implementation.
- A batch may be released independently once verified and separately authorized. No release numbering or deployment policy is established here.
- Batch assignments are provisional until individual tool requirements and dependencies are reviewed. This decision does not approve any individual tool for implementation.

## DD003 — Technology stack

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Next.js and TypeScript with the supporting stack below.

### Alternatives

| Approach | Trade-offs |
| --- | --- |
| Next.js + TypeScript | Integrated frontend and optional server functionality; additional framework conventions and client/server boundaries |
| React + Vite + TypeScript | Simpler client-focused foundation; backend functionality would need separate architectural choices |

### Decision

Use Next.js, TypeScript, React, Tailwind CSS, shadcn/ui and Lucide. Use Node.js LTS and npm for development, Vitest for unit tests and Playwright for browser tests. GitHub and Vercel remain the source and hosting platforms. No authentication system or cloud user-record database is required initially (DD001).

### Rationale

Support an account-free, browser-first toolkit with a path to justified server functionality while using a consistent component and testing ecosystem.

### Consequences

- Keep client and server responsibilities explicit; do not introduce server processing unnecessarily.
- Select compatible stable versions and a supported Node.js LTS version at initialization; pin the runtime and commit the npm lockfile.
- Review dependency licenses and deployment compatibility before installation.
- Use reusable accessible components, separate testable tool logic from UI, and verify production builds.
- The exact versions, routing conventions, tool specifications, deployment policy and license remain open. This decision does not authorize application implementation or dependency installation.

## DD004 — Application layout and navigation

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Adaptive workspace

### Alternatives

| Option | Description | Trade-offs |
| --- | --- | --- |
| A | Dashboard with a persistent desktop sidebar and mobile drawer | Straightforward tool navigation; less flexibility for wide workspaces |
| B | Traditional website with top navigation and tool directory | Simpler layout; less convenient for frequent tool switching |
| C | Adaptive workspace with collapsible desktop sidebar, dedicated tool pages and mobile-optimized navigation | Flexible workspace and scalable navigation; additional responsive and accessibility considerations |

### Decision

Use an adaptive workspace with a categorized home directory and tool search, favorites and recently used tools, collapsible desktop category navigation, responsive mobile navigation, dedicated bookmarkable tool pages and centralized settings for appearance, preferences and local data management. Tool workspaces must adapt to available screen space. Unfinished tools should not appear as nonfunctional placeholders in production.

### Consequences

- Shared navigation and tool discovery must scale as additional batches are released.
- Dedicated tool routes must support direct navigation, browser back/forward and refresh.
- Responsive layouts must preserve access to navigation and tool controls without obstructing the workspace.
- Navigation, search and collapsible controls must support keyboard use, appropriate focus management and accessible labels.
- Exact breakpoints, mobile navigation pattern, route conventions, visual identity, storage rules for favorites and recents, and detailed interface specifications remain pending. Conceptual wireframes are not final designs.
- This decision establishes the layout direction; it does not authorize application implementation.

## DD005 — Data storage and privacy

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Selective persistence, browser-first processing and centralized local data management

### Alternatives

| Option | Description | Trade-offs |
| --- | --- | --- |
| A | Session-only storage | Minimal retention; settings and saved work lost on reload |
| B | Automatic persistence of tool inputs and records | Convenience at the cost of unnecessary retention and privacy exposure |
| C | Selective persistence of preferences and intentionally saved records | Balances convenience with data minimization; needs explicit storage rules |

### Decision

Process inputs and files in the browser by default. Persist only approved preferences and supported records, not arbitrary tool inputs or uploaded files. External processing requires a separate approved decision. No centralized user-record database or account system initially (DD001).

### Retention policy

| Data | Default |
| --- | --- |
| Theme, application preferences, favorites, world clock locations | Remember locally |
| Recently used tools | Remember tool identifiers and usage timestamps only |
| Notes, daily checklists, custom email templates | Save locally as part of their intended workflows |
| Calculator and text-processing inputs, uploaded images and PDFs, conversion results | Temporary; no automatic persistent copies |
| Generated documents | Download on request; no automatic persistent application copy |
| Clipboard | Never monitor automatically |

The initial plan used localStorage for small preferences and reserved IndexedDB for larger records. DD031 now governs preference storage. Specify per-tool storage boundaries before implementation. Temporary data should be cleared on reset or session end; this is not a guarantee of secure erasure from browser or operating-system memory.

### Data management

Settings will provide local storage usage information, manual backup export, backup import/restore, clearing recent tools, and clearing all locally stored application data. Backup scope, format, restore conflict behavior, validation and delivery milestones require detailed specification. Destructive actions need confirmation. Browser storage is not a cloud backup or an inherent encryption/access-control boundary; exported backups may contain sensitive information.

### Consequences and verification

- Do not send user content to external services or telemetry by default.
- Do not silently retain tool content in browser persistence, URLs or logs.
- Verify retention across reloads, reset, backup/restore, quota errors and unavailable storage.
- Introduce storage schema versioning where persistent records require it.
- Clearly explain local-only data limitations, including shared browser profiles and browser data clearing.
- Define any analytics, external API integrations and processing exceptions separately before adoption.
- No implementation or dependency installation is authorized by this decision.

## DD006 — Visual identity and design language

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Modern productivity

### Alternatives

| Option | Description |
| --- | --- |
| A | Corporate professional: structured business styling with navy and blue accents |
| B | Modern minimalist: restrained neutral palette and sparse decoration |
| C | Modern productivity: contemporary application styling with a neutral foundation and distinctive accents |

### Decision

Adopt a modern productivity design language. Support Light, Dark and System theme options with consistent typography, spacing, controls and Lucide icons. Favor compact, readable layouts, restrained transitions, accessible contrast and keyboard navigation. Avoid decorative gradients, excessive shadows, glass effects and unnecessary animations.

### Consequences

- Establish semantic design tokens and shared components across tool pages.
- Respect system theme and reduced-motion preferences; remember explicit theme selection under DD005.
- Maintain readable layouts and accessible states across themes and viewport sizes.
- Conceptual color palettes and wireframes are illustrative only. Exact accent colors, typography, logo, density, breakpoints and component details remain pending.
- No implementation or dependency installation is authorized by this decision.

## DD007 — First-release scope

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Application foundation and Batch 1

### Alternatives

| Option | First public release | Initial utilities |
| --- | --- | --- |
| A | Application foundation only | 0 |
| B | Application foundation and Batch 1 | 9 |
| C | Application foundation and Batches 1–2 | 16 |

### Decision

Complete the shared application foundation and all nine Batch 1 utilities before the first public release. Development previews may precede that release, subject to separately approved deployment controls. Do not publish an empty application shell as the first public release.

### Required foundation

Responsive application shell, categorized navigation, dedicated tool routes, tool search, favorites, recently used tools, Light/Dark/System themes, settings, local data management, manual backup and restore, and automated test infrastructure. DD001–DD006 continue to govern the design.

### First-release utilities

Word and character counter; case converter; text cleaner; world clock; caption formatter; hashtag organizer; JSON formatter and validator; Base64 encoder/decoder; URL encoder/decoder.

### Release readiness

Complete tool-specific requirements and acceptance criteria before implementing each utility. Verify functionality, build, responsive layout, accessibility, local data handling and privacy. Complete release documentation and verify the deployment candidate before separate authorization to publish. Later batches are not first-release requirements. Additional tools require explicit scope approval before inclusion.

### Provisional versioning

A possible sequence is v0.0.x for foundation previews, v0.1.0 for Batch 1, v0.2.0 for Batch 2, v0.3.0 for Batch 3, v0.4.0 onward for advanced/additional utilities, and v1.0.0 after a comprehensive stable-release review. Version assignments are not finalized by this decision.

This decision approves the first-release scope, not application implementation, dependency installation, deployment, or publication.

## DD008 — Development and deployment workflow

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Preview-first deployment

### Alternatives

| Option | Approach |
| --- | --- |
| A | Direct production deployments from main |
| B | Review and verify preview deployments before approved production publication |
| C | Separate development, preview, staging and production environments |

### Decision

Use GitHub for version control and Vercel for preview and production deployments. Keep main production-ready once deployment is configured. Use develop as the ongoing integration branch; create short-lived feature or fix branches when their isolation is useful. Release branches are optional, not mandatory. Avoid a separate staging environment unless a concrete need arises.

Review local verification, CI results and a Vercel preview before approving changes for production. Commit and push authorization remain distinct from authorization to deploy or publish. Do not allow automatic production deployment to bypass the release gate. Before connecting Vercel, verify the actual plan, preview access controls and production promotion behavior. The first public release must satisfy DD007.

### Engineering practices

- Prefer the simplest maintainable solution that satisfies approved requirements. Introduce abstractions, services, dependencies and infrastructure only when justified by a concrete need.
- Introduce a lightweight GitHub Actions CI workflow during application foundation work, as soon as runnable checks exist. Use the pinned Node.js runtime and npm lockfile; run reproducible dependency installation, lint, type checking, Vitest and production build checks as applicable. Add a focused Playwright smoke suite when testable pages exist.
- CI should validate proposed code changes before integration or publication. Start with a single straightforward workflow; expand only when needed. Do not use CI to publish production releases automatically without an approved release gate.
- Maintain concise developer-authored documentation describing actual project behavior, technical decisions, limitations and verified results. Exclude internal coordination terminology, agent handover mechanics and unsupported claims.
- Keep authorization and verification explicit. A successful build or preview does not itself constitute release approval.

Exact workflow triggers, branch protection availability, access controls, runtime versions and Vercel configuration remain to be verified at setup. No branches, CI workflows or deployments are created by this planning decision.

## DD009 — Project licensing

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — MIT License

### Alternatives

| Option | Approach |
| --- | --- |
| A | MIT: permissive open-source licensing with preservation of copyright and license notices |
| B | GPLv3: copyleft licensing for covered distributed derivatives |
| C | All rights reserved: no general permission to modify or redistribute |

### Decision

License the original project source code and documentation under MIT. Include the standard license text at the repository root, using the existing project copyright convention (2026 hectordoesgorug).

Third-party dependencies, fonts, assets and models retain their own licenses and notices. Review compatibility and comply with applicable attribution and distribution obligations before integration. Do not assume the repository license supersedes third-party terms.

## DD010 — Versioning and release management

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — Semantic Versioning

### Alternatives

| Option | Approach |
| --- | --- |
| A | Semantic Versioning |
| B | Calendar Versioning |
| C | Continuous deployment without formal version numbers |

### Decision

Use Semantic Versioning, with development releases in the 0.x series and v1.0.0 following a stable-release readiness review. Maintain the application version in package.json and expose it in About or Settings. Maintain CHANGELOG.md, vX.Y.Z Git tags and GitHub Releases for public milestone releases. Keep version metadata consistent with the deployed revision.

The initial milestone targets are v0.0.x for foundation previews, v0.1.0 for the first public release (Batch 1), v0.2.0 for Batch 2, v0.3.0 for Batch 3 and v0.4.0 onward for advanced and additional utilities. These are planning targets, not fixed assignments. Stable release readiness does not require every advanced candidate.

### Release controls

Require applicable CI checks, Vercel preview verification and explicit production authorization under DD008. Record the released version and corresponding source revision. Use Vercel deployment history for rollback where supported; verify the rollback procedure and any data compatibility implications before production setup. No downloadable release artifacts, automatic version bumping or release bots are required. Tagging, publication and deployment require separate authorization.

## DD011 — Progressive Web App support

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Defer PWA support

### Alternatives

| Option | Approach |
| --- | --- |
| A | Conventional website only |
| B | Installable PWA with essential offline functionality at first release |
| C | Conventional website initially; evaluate PWA support in a later milestone |

### Decision

Release a conventional responsive website first. Defer application-managed service workers, installability, offline caching and PWA update management to a separately specified milestone. Browser-first processing under DD005 does not imply that the application can be loaded without a network connection. Do not advertise installability or guaranteed offline operation at launch.

## DD012 — Analytics and telemetry

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — No application analytics or telemetry initially

### Alternatives

| Option | Approach |
| --- | --- |
| A | No application analytics or telemetry |
| B | Privacy-conscious aggregate traffic analytics |
| C | Detailed usage and per-tool analytics |

### Decision

Do not integrate application analytics, tracking scripts, usage reporting or external error-reporting telemetry initially. Local favorites and recently used tool identifiers remain supported under DD004 and DD005 and must not be transmitted as usage analytics. Hosting infrastructure may maintain operational logs; this policy does not guarantee the absence of provider logs. Avoid exposing user content in URLs, logs or outbound requests. Any future analytics or telemetry requires a separate decision and privacy review.

## DD013 — Tool organization and registration

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Centralized typed tool registry

### Alternatives

| Option | Approach |
| --- | --- |
| A | Maintain tool listings and navigation independently |
| B | Centralized typed registry shared by navigation, discovery and favorites |
| C | Dynamic plugin discovery and loading system |

### Decision

Use a small, typed TypeScript registry as the source of truth for tool identifiers, display names, routes, categories, icons and availability. Derive the homepage directory, navigation, search and favorite/recents lookups from it. Keep individual tool implementations independent. Expose only completed, approved tools in production discovery; registry metadata must not be treated as a security boundary. Validate uniqueness and route consistency. Do not introduce a dynamic plugin architecture.

## DD014 — Backup and restore

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — Validated full replacement

### Alternatives

| Option | Approach |
| --- | --- |
| A | Replace existing application data after validation and confirmation |
| B | Merge imported records |
| C | Offer both replacement and merge |

### Decision

Export supported persistent application data as a versioned JSON file. Include supported preferences and saved records; exclude temporary inputs, uploaded files and transient conversion outputs under DD005.

Restore replaces supported application data, not unrelated browser/site data. Validate the complete backup before modifying existing records. Reject malformed, incompatible or unsupported backups and request explicit confirmation before replacement. Handle write failures without silently discarding existing data; choose a proportionate transactional or recovery mechanism appropriate to the storage backend. Do not implement merge or conflict-resolution workflows initially. Define the precise schema, bounds, compatibility and failure handling before implementation. Inform users that backups may contain personal or confidential data.

## DD015 — Browser compatibility

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Current major browsers

### Alternatives

| Option | Approach |
| --- | --- |
| A | Chrome and Edge only |
| B | Current stable Chrome, Edge, Firefox and Safari, including relevant mobile browsers |
| C | Extended compatibility with legacy browser versions |

### Decision

Target current stable Chrome, Edge, Firefox and Safari on relevant desktop and mobile platforms. Use standard web APIs where practical. Detect unsupported capabilities and provide clear limitations or graceful degradation. Do not add speculative compatibility layers for legacy browsers.

Initially focus automated browser smoke tests on essential Chromium workflows; expand Firefox and WebKit coverage where appropriate. Verify supported browser behavior before release, documenting browser versions, actual checks and any tool-specific limitations. Playwright WebKit automation is not proof of testing in actual Safari.

## DD016 — Homepage organization

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — Standard directory

### Alternatives

| Option | Approach |
| --- | --- |
| A | Searchable categorized tool directory without personalized homepage sections |
| B | Directory with favorites and recently used homepage sections |
| C | Customizable productivity dashboard with widgets |

### Decision

Use a straightforward homepage with tool search and a categorized directory of available tools. Do not add personalized homepage sections, dashboard widgets or drag-and-drop customization. Favorites and recently used tools remain approved under DD004 and DD005 and must remain accessible through shared navigation or dedicated views; only their placement on the homepage is excluded. Exact placement outside the homepage remains to be specified.

## DD017 — Tool search

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Keyword-based search

### Alternatives

| Option | Approach |
| --- | --- |
| A | Search tool names only |
| B | Search names, descriptions, categories and predefined keywords |
| C | Advanced fuzzy search with suggestions and relevance scoring |

### Decision

Use lightweight, case-insensitive filtering of available tools against their names, descriptions, categories and predefined keywords in the centralized typed registry (DD013). Extend registry metadata to include descriptions and keywords. For example, uppercase should match Case Converter via its keywords. No external search service, dedicated search engine or additional search dependency is required. Unfinished tools must not appear in production search results.

## DD018 — Tool processing behavior

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option C — Tool-dependent processing

### Alternatives

| Option | Approach |
| --- | --- |
| A | All tools process inputs automatically |
| B | All tools require an explicit processing action |
| C | Select automatic or explicit processing according to each tool |

### Decision

Use immediate processing for lightweight operations where appropriate and explicit user actions for heavier tasks. Avoid unnecessary computation, especially for large files and expensive transformations. Each tool specification must define its processing trigger, validation, output behavior and relevant limits.

Illustrative candidates include real-time word counting and case conversion, automatically updated world clocks, and explicit text cleaning, JSON formatting, image compression and PDF merging. These examples are provisional until the individual tool requirements are approved. This decision does not approve new tools or implementation.

## DD019 — Word and Character Counter

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Extended statistics

### Alternatives

| Option | Approach |
| --- | --- |
| A | Word and character counts only |
| B | Extended statistics, including lines, sentences, paragraphs and estimated reading/speaking time |
| C | Extended statistics with keyword frequency and readability analysis |

### Decision

Provide live word, character, non-whitespace character, line, sentence and paragraph counts and estimated reading and speaking times. Keep input temporary and label time estimates. Keyword-frequency and readability analysis are not included. See [Batch 1 tool specifications](BATCH_1_SPEC.md) for technical baseline and acceptance cases.

## DD020 — Case Converter

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Seven case formats

### Alternatives

| Option | Approach |
| --- | --- |
| A | Uppercase, lowercase, title case and sentence case |
| B | A plus toggle case, snake_case and kebab-case |
| C | B plus camelCase, PascalCase and other developer formats |

### Decision

Provide the seven selected formats, with real-time conversion, separate original input and output, copy output and clear controls. Keep both input and output temporary. Do not include additional developer formats initially. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD021 — Text Cleaner

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Selectable cleaning operations

### Alternatives

| Option | Approach |
| --- | --- |
| A | Fixed whitespace cleaning |
| B | Selectable cleaning operations |
| C | Regular expressions, custom rules and saved presets |

### Decision

Provide selectable line trimming, repeated-space cleanup, empty-line removal, duplicate-line removal and line-break removal. Run only after an explicit Clean text action. Preserve the original input and display a separate copyable output. Keep content temporary; exclude custom regular expressions and saved presets. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD022 — World Clock

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Customizable world clock

### Alternatives

| Option | Approach |
| --- | --- |
| A | Fixed selection of major cities |
| B | Customizable city list, local time, date, UTC offset, day/night indicator and 12/24-hour format |
| C | B plus meeting planning and interactive time-zone comparison |

### Decision

Provide a customizable list of cities with automatically updated local times, dates, current UTC offsets, approximate day/night indicators and a 12/24-hour display preference. Use browser time-zone APIs and IANA identifiers, with daylight-saving adjustments according to available browser time-zone data. Remember city selections and display format locally under DD005. No external time service, meeting planner or time-zone conversion feature is required. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD023 — Caption Formatter

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Formatting presets and preview

### Alternatives

| Option | Approach |
| --- | --- |
| A | Basic spacing and line-break formatting |
| B | Formatting presets, character count, separate preview and copy |
| C | B plus AI generation and social platform publishing |

### Decision

Provide presets for paragraph spacing, compact lines and a single paragraph, with a separate live plain-text preview, output character count and explicit copy action. Preserve original text and keep all caption content temporary. No AI, account integration or publishing. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD024 — Hashtag Organizer

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Extended organization

### Alternatives

| Option | Approach |
| --- | --- |
| A | Hashtag normalization and duplicate removal |
| B | A plus counts, alphabetical sorting and multiple output formats |
| C | B plus saved collections, recommendations and trend analysis |

### Decision

Normalize hashtag prefixes and remove duplicates, with input, unique and duplicate counts, optional alphabetical sorting and space-, comma- or newline-separated outputs. Provide a separate live preview and explicit copy action. Keep content temporary and processing local. No saved collections, recommendations or trend analysis. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD025 — JSON Formatter and Validator

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Extended formatting

### Alternatives

| Option | Approach |
| --- | --- |
| A | Formatting and syntax validation |
| B | A plus minification, configurable indentation and error feedback |
| C | B plus tree editing, JSON Schema validation and document comparison |

### Decision

Provide explicit Format, Minify and Validate actions with two-space, four-space or tab indentation for formatting. Report invalid JSON syntax clearly. Preserve the original input and show separate copyable output. Formatting and minification must preserve numeric precision and duplicate object members rather than silently rewriting them through ordinary JavaScript object serialization. Keep content temporary. No tree editor, schema validation or document comparison. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD026 — Base64 Encoder/Decoder

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — UTF-8 text only

### Alternatives

| Option | Approach |
| --- | --- |
| A | UTF-8 text encoding and decoding |
| B | A plus Base64URL and bounded file processing |
| C | B plus batch processing and binary inspection |

### Decision

Support standard Base64 encoding and decoding of UTF-8 text, with separate input and output, validation, explicit copy and clear controls. Identify Base64 as encoding, not encryption. Reject invalid Base64 or decoded bytes that are not valid UTF-8 rather than silently substituting characters. Keep content temporary. Defer Base64URL, file processing, batch operations and binary inspection. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD027 — URL Encoder/Decoder

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — URL components and complete URIs

### Alternatives

| Option | Approach |
| --- | --- |
| A | URL-component encoding and decoding |
| B | Component and complete URI modes |
| C | B plus URL builder, query editor and parser |

### Decision

Provide encoding and decoding in component and complete URI modes with distinct explanations, separate live output, copy and clear controls and malformed-input feedback. Use standard browser URI functions with their documented semantics. Treat all content as text; never navigate to, inspect or request the supplied URL. Keep content temporary. No URL builder, query editor or parser. See [Batch 1 tool specifications](BATCH_1_SPEC.md).

## DD028 — Navigation placement

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option A — Separate sidebar sections

### Alternatives

| Option | Approach |
| --- | --- |
| A | Separate Favorites and Recently Used entries in shared navigation |
| B | Dedicated Quick Access page containing both |
| C | Header shortcuts and popovers |

### Decision

Provide separate Favorites and Recently Used entries in desktop sidebar navigation and the mobile navigation drawer. Keep the homepage a standard searchable categorized directory as required by DD016. No personalized dashboard or quick-access popovers are required.

## DD029 — Initial storage architecture

- **Date:** 2026-12-13
- **Status:** Superseded by DD031 on 2026-12-14
- **Selected:** Option A — localStorage only for Batch 1

### Alternatives

| Option | Approach |
| --- | --- |
| A | localStorage exclusively for Batch 1; introduce IndexedDB when justified |
| B | Establish localStorage and IndexedDB immediately |
| C | Comprehensive multi-backend storage abstraction |

### Decision

Persist only theme preference, favorite tool IDs, recently used tool IDs and timestamps, World Clock city selections and clock display format in a small versioned application-specific localStorage record. Keep temporary tool content in browser memory. Use the versioned JSON backup and validated full-replacement restore policy in DD014. Do not introduce IndexedDB, a database or a generic multi-backend storage abstraction for Batch 1. See [Foundation specification](FOUNDATION_SPEC.md) for the technical baseline.

## DD030 — Branding and interface identity

- **Date:** 2026-12-13
- **Status:** Accepted
- **Selected:** Option B — Custom logo and wordmark

### Alternatives

| Option | Approach |
| --- | --- |
| A | Text-based identity with a simple icon |
| B | Original logo, wordmark and favicon |
| C | Comprehensive brand system with extensive assets and guidelines |

### Decision

Develop an original logo, wordmark and favicon for BPO Essentials, consistent with DD006. Keep the identity recognizable, legible at small sizes and suitable for both light and dark themes. Do not introduce a comprehensive brand system or extensive decorative assets. The illustrative concepts are not approved final artwork; review the actual design before adoption.

## DD031 — Transactional preference storage

- **Date:** 2026-12-14
- **Status:** Accepted, supersedes DD029
- **Selected:** Option C — Native IndexedDB with one authoritative preference record

### Decision

Keep the approved preference fields in one record. Read, validate, apply the requested change and write in one native read/write transaction. Publish only after completion. Use BroadcastChannel for revision notifications and reread IndexedDB on receipt or resumption.

Exclusive Web Locks still allowed stale localStorage reads across renderer processes. A delay reduced observed losses without establishing a visibility guarantee. A separate messaging protocol would have to handle interrupted writers and suspended tabs. Native transactions provide serialization without a custom lock or database dependency.

## DD032 — Legacy migration and recovery

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option C — One-time automatic migration of valid legacy data

### Decision

Initialize defaults or migrate validated version 1 preferences only when the authoritative record is absent. Verify initialization by reading the committed state independently. Keep the old copy until confirmed cleanup. A reset writes defaults with a new revision so older values cannot silently return. Preserve malformed and unsupported data for explicit recovery. Keep metadata out of version 1 backups. See the [foundation specification](FOUNDATION_SPEC.md) for interruption and downgrade rules.

## DD033 — Preference operation lifecycle

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option C — Completion-aware controls, targeted navigation safeguards and explicit feedback

### Decision

Show pending work promptly, distinguish temporary changes and failures, and coordinate backup export with committed state. Keep ordinary client navigation available. Request departure protection only during outstanding user-initiated persistent changes. Automatic visits must never cause a departure warning. Browser prompts are conditional and forced termination can interrupt work.

## DD034 — Hosting plan

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option A — Hobby, subject to eligibility

Confirm that the intended use qualifies under [Vercel’s terms](https://vercel.com/legal/terms) before setup. Free access and an MIT license alone do not establish eligibility. Reassess if the project’s use changes.

## DD035 — Hosting budget

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option A — Zero-cost hosting

Stay within the included allowances. If eligibility or capacity becomes a problem, review the options before making any paid commitment.

## DD036 — Deployment workflow

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option C — Controlled initialization followed by Git-integrated staged production

Use one project, standard Next.js hosting, the existing branches and GitHub Actions. Avoid extra services and custom deployment pipelines. Verify protection and manual promotion before connecting Git. See the [deployment procedure](DEPLOYMENT.md).

## DD037 — Preview access

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option A — Owner-only Vercel Authentication

Protect all deployments during setup, including production domains. Keep previews restricted after launch. The application remains account-free.

## DD038 — Initial domain

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option C — Vercel-provided domain initially

Defer a custom domain. A change of origin leaves preferences behind. Use version 1 backup and restore to transfer them.

## DD039 — Production approval

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Explicit approval of the verified staged production deployment

Require owner approval for the exact staged deployment before manual promotion and public access. Record the version, commit and deployment ID. A successful build, CI run or merge does not grant publication approval.

## DD040 — GitHub branch safeguards

- **Date:** 2026-12-14
- **Status:** Accepted, configured and verified on 2026-12-14
- **Selected:** Option A — Protect main

Use one active GitHub ruleset named `Protect main` targeting only `main`. Require a pull request and a successful `checks` job from GitHub Actions. Set required approving reviews to zero so the single maintainer can merge after CI passes. Block force pushes and restrict deletion. Allow no routine bypasses and leave the merge queue disabled. Keep `develop` unrestricted.

GitHub ruleset `Protect main` (ID `29476574`) was verified for [pull request #1](https://github.com/hectordoesgorug/BPOEssentials/pull/1). See the [deployment record](DEPLOYMENT.md#first-public-release).

## DD041 — First-release verification limitations

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option A — Accept the documented limitations for 0.1.0

The [acceptance results](TEST_PLAN.md) support the first browser-hosted release within these limits.

- Native Safari on macOS and iOS remains untested. Playwright WebKit covers a separate environment.
- The owner accepted Android performance functionally without recording the Chrome version or quantitative timings.
- Clipboard interference under automation remains unexplained. Ordinary narrow-window copies succeeded, but exact native readback at maximum size was not verified.
- The exact hosted native runtime inventory and the original llhttp WebAssembly compilation revision remain unavailable. Reassess [distribution terms](../THIRD_PARTY_NOTICES.md) before shipping server packages.
- Vercel selected different Node.js and npm versions from the [development pins](ARCHITECTURE.md). Record actual versions for each production candidate.

Limit compatibility, privacy, accessibility and performance claims to the tested environments and observed behavior.

## DD042 — Revised Batch 2 scope

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B, modified — Revised Batch 2 scope

Approve ten utilities in the [revised catalog](FEATURE_CATALOG.md), including Meeting Planner. Expand Email Templates into Communication Templates and Focus Timer into Focus & Break Timer. Defer Bulk File Renamer to provisional Batch 3. This replaces the provisional seven-tool grouping under DD002 and preserves DD007 and the nine released tools. [DD059](#dd059--all-eleven-batch-3-utilities) later approves Bulk File Renamer as part of Batch 3.

## DD043 — Time Zone Converter

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Time Zone Converter

Convert one editable local date and time to multiple destinations automatically. Resolve repeated times explicitly and flag gaps. Save only locations and display preferences. DD022 remains a current-time display.

## DD044 — Meeting Planner

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Meeting Planner

Compare local working schedules across locations and find slots that fit the entire meeting. Support overnight schedules, summary copying and local iCalendar export. Save locations and scheduling preferences only.

## DD045 — Work Hours Calculator

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Work Hours Calculator

Calculate single and multiple shifts, breaks, regular time and overtime using local clock arithmetic. Exclude payroll and saved attendance.

## DD046 — Date and Working Days Calculator

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Date and Working Days Calculator

Compare dates and shift dates by calendar or working days with manual holidays. Save only preferred excluded weekdays.

## DD047 — Communication Templates

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Communication Templates

Provide original or licensed built-ins and editable custom templates across communication channels. Store custom definitions only. Keep substitutions and generated replies temporary.

## DD048 — Phonetic Alphabet

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Phonetic Alphabet

Offer a searchable ICAO/NATO reference and automatic plain-text spelling with ordinary English digit names. Keep conversions temporary.

## DD049 — Focus & Break Timer

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Focus & Break Timer

Run one timestamp-based timer per tab across app navigation with countdown, Pomodoro and workplace break modes. Store preferences only.

## DD050 — Daily Checklist

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Daily Checklist

Save reusable lists, ordered tasks, completion and reset settings. Support manual reset and optional daily reset for overnight workers without retaining history. DD141-A defines immediate cleanup of completed one-off tasks.

## DD051 — Notes

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Notes

Autosave intentionally created plain-text notes and metadata. Support search, pinning, sorting, copying and text export. Preserve failed edits. DD141-A supersedes the original requirement to confirm deletion.

## DD052 — Performance Metrics Calculator

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Performance Metrics Calculator

Provide sixteen transparent calculations in one utility with defined populations, units and validation. Explain employer differences. Keep all figures temporary.

## DD053 — Persistent tool data and backup compatibility

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option B — Persistent tool data and backup compatibility

Extend DD005, DD014 and DD031–DD033. Keep one preference record and separate saved templates, checklists and notes in the same database. Export version 2, accept valid version 1 backups and confirm atomic full replacement. See the [foundation proposal](FOUNDATION_SPEC.md#batch-2-storage-and-backup).

## DD054 — Single implementation milestone

- **Date:** 2026-12-14
- **Status:** Accepted
- **Selected:** Option A — Single implementation milestone

Group storage and all ten utilities in M10. Separate specification, integration verification and release in the [roadmap](ROADMAP.md). Keep DD010’s 0.2.0 target and DD036–DD040 release controls.

## DD055 — Storage limits and compatibility safeguards

- **Date:** 2026-12-15 (Asia/Manila)
- **Status:** Accepted
- **Selected:** Option B — Storage limits and compatibility safeguards

Allow 250 custom templates with 20,000 UTF-16 units and 50 distinct placeholders per body, 100 checklists with 200 tasks each and 500 notes with 200,000 UTF-16 units per body. Autosave notes after 500 ms idle. Flush pending edits before internal navigation where possible and preserve unsaved edits on failure.

All records share a 10 MiB persistent data budget. Measure serialized UTF-8 bytes and ensure every generated backup fits the supported import format and 12 MiB file limit. Never evict records for space or let stale tabs recreate deletions or overwrite restored data.

Preserve valid 0.1.0 preferences on database upgrade from v1 to v2. Import valid v1 backups. A deployment rollback leaves IndexedDB upgraded. Older clients may fail to open it and 0.1.0 cannot be relied on to import v2 backups. Never automatically downgrade or delete an incompatible database. See [storage and recovery](FOUNDATION_SPEC.md#batch-2-storage-and-backup).

## DD056 — Explicit calculation conventions and limits

- **Date:** 2026-12-15 (Asia/Manila)
- **Status:** Accepted
- **Selected:** Option B — Explicit calculation conventions and limits

Apply the [Batch 2 calculation rules](BATCH_2_SPEC.md). Preserve internal precision and round only for display, with ties away from zero.

- Both time-zone tools support 20 locations total per tool and dates in 2000–2099. Meetings last 1–1,440 minutes. Overnight work belongs to the starting weekday.
- Allow 100 shifts of up to 24 hours each. Apply the regular threshold independently, defaulting to 8 hours per shift. Infer overnight only for an earlier undated end. Require explicit dates for 24 hours. Deduct only unpaid breaks and reject impossible break totals.
- Use dates in 1900–2199, steps within ±100,000 days and up to 1,000 holiday entries. Reject reversed differences. Include the start and optionally the end. Arithmetic starts at day zero and counts subsequent or preceding eligible days. Exclude a holiday only once, even on an excluded weekday.
- Limit phonetic input to 20,000 UTF-16 units. Keep all sixteen DD052 formulas and show their denominators without employer presets. Accept up to 1 billion per count field and display metrics to two decimal places. Count at most one successful conversion per eligible opportunity and reject rates above 100%.

## DD057 — Runtime behavior and browser-native feasibility

- **Date:** 2026-12-15 (Asia/Manila)
- **Status:** Accepted
- **Selected:** Option B — Runtime behavior and browser-native feasibility

Reuse World Clock’s cities and Intl.DateTimeFormat. Evaluate native Temporal and a bounded Intl fallback against the [M10 verification requirements](TEST_PLAN.md#batch-2-acceptance-plan). If reliability falls short, report evidence and alternatives for approval before adding any dependency.

- Allow 1–180 minutes per timer phase. After suspension, complete an expired phase once and start any automatic successor on return. Never credit missed cycles. Explain delayed or blocked alerts.
- Use each checklist’s device-local reset time. Catch up once after missed periods without reconstructing history. Recalculate on zone changes and prevent duplicate resets during repeated hours or travel.
- Use named plain-text placeholders. Repeated names share a field and missing values stay identifiable in previews. Never evaluate expressions, execute templates or render HTML.

## DD058 — Release acceptance limitations

- **Date:** 2026-12-15 (Asia/Manila)
- **Status:** Accepted
- **Selected:** Option B — Complete Android and visual acceptance, and defer unavailable verification.

Accept the reported desktop and Android visual results for 0.2.0 preparation. The [protected preview](DEPLOYMENT.md#batch-2-release-preparation) matched `8dfa6bf` (0.2.0-rc.1). Authenticated access succeeded and anonymous access was denied. Production still served v0.1.0 with automatic production domain assignment disabled.

The directory offered 19 utilities in seven categories. Desktop manual acceptance exercised all ten new utilities successfully. The review confirmed distinct repeated times and timetable reflow in Meeting Planner, aligned Performance Metrics inputs, persistence of custom templates, checklists and notes across reloads, and timer continuity during internal navigation. It covered Light, Dark and System appearance, actual Chrome zoom at 200% and inspection of the accessibility tree. Android visual acceptance was reported satisfactory. No reproducible application defect emerged during these checks.

Defer the following checks and keep them separate from the [automated and manual evidence](TEST_PLAN.md#owner-acceptance).

- Native Safari on macOS and iOS.
- Import into an actual calendar client.
- Genuine browser quota exhaustion.
- Spoken screen-reader output.
- Physical-device suspension and background timer alerts.
- Android functional scenarios outside the reported visual review.

The decision accepts these verification gaps for release preparation. The exact final revision still requires CI, protected preview verification and the [approved publication workflow](DEPLOYMENT.md#approved-workflow).

## DD059 — All eleven Batch 3 utilities

- **Status:** Accepted
- **Selected:** Option A — All eleven Batch 3 utilities

Approve all eleven tools in the [Batch 3 specification](BATCH_3_SPEC.md) for 0.3.0. The release target is 30 utilities across eleven categories. Later batches retain their existing status.

## DD060 — Extended Bulk File Renamer

- **Status:** Accepted
- **Selected:** Option B — Extended Bulk File Renamer

Approve literal name patterns, stem transformations, sorting, numbering and padding, extension case, preview and collision handling. Download individual copies or a ZIP. The original files stay intact. See the [pattern contract](BATCH_3_SPEC.md#bulk-file-renamer-dd060).

## DD061 — Extended Image Compressor

- **Status:** Accepted
- **Selected:** Option B — Extended Image Compressor

Approve single and batch compression, adjustable lossy quality, optional target size, previews, size comparisons, transparency handling and ZIP. Keep the oriented dimensions and apply DD087–DD089.

## DD062 — Extended Image Resizer

- **Status:** Accepted
- **Selected:** Option B — Extended Image Resizer

Approve pixel and percentage resizing, aspect-ratio controls, presets, fit, padded fit, center fill, stretch and upscaling prevention for individual and batch inputs. Apply the geometry rules in [DD088](#dd088--prototype-validated-image-processing-conventions).

## DD063 — Extended Image Format Converter

- **Status:** Accepted
- **Selected:** Option B — Extended Image Format Converter

Approve individual and batch conversion, shared or per-file output format, lossy quality, transparency backgrounds, previews, size comparison and ZIP. Use the supported formats and safeguards under DD081 and DD087.

## DD064 — Extended Font Browser and Preview

- **Status:** Accepted
- **Selected:** Option B — Extended Font Browser and Preview

Approve a searchable, categorized font catalog, custom preview text, typography and color controls, license information and official source links. Display all matching cards and load nearby faces with at most four concurrent requests.

## DD065 — Extended Image Color Analysis

- **Status:** Accepted
- **Selected:** Option B — Extended Image Color Analysis

Approve pixel sampling and 2–16 representative colors with HEX, RGB, HSL and estimated distributions. Provide individual copying and CSS variable, PNG, JSON and plain-text exports. Use the sampling and alpha rules in DD088.

## DD066 — Extended PDF Merger

- **Status:** Accepted
- **Selected:** Option B — Extended PDF Merger

Approve multiple documents, document ordering, page selection, thumbnails, page counts and configurable combined export under DD076 and DD082.

## DD067 — Extended PDF Splitter

- **Status:** Accepted
- **Selected:** Option B — Extended PDF Splitter

Approve selected-page extraction, ranges, fixed intervals and individual-page outputs. Include thumbnails, individual downloads and ZIP under DD076 and DD082.

## DD068 — Extended PDF Signature Placement

- **Status:** Accepted
- **Selected:** Option B — Extended PDF Signature Placement

Approve drawn, typed and uploaded visual signatures, page navigation, multiple placements, position, resize, rotation, opacity and PDF export. Verify placement on rotated and cropped pages. Cryptographic signing remains outside scope.

## DD069 — Extended PDF-to-Image Converter

- **Status:** Accepted
- **Selected:** Option B — Extended PDF-to-Image Converter

Approve selected pages, thumbnails, resolution presets and custom DPI within limits, quality controls, pixel dimensions and individual or ZIP exports. Treat DPI as rasterization resolution.

## DD070 — Extended Invoice Generator

- **Status:** Accepted
- **Selected:** Option B — Extended Invoice Generator

Approve issuer and client details, optional logo, invoice number and dates, currency, line items, discounts, tax, payment instructions, notes, A4 and US Letter, accent color, live preview and multipage PDF export. Limit invoices to 100 line items and apply DD077 and DD084.

## DD071 — Modular shared processing foundations

- **Status:** Accepted
- **Selected:** Option B — Modular shared processing foundations

Share file validation and portable names, image processing, ZIP creation, PDF processing and placement geometry where needed. Keep invoice calculations and layout together. Use local processing and bounded, cancellable work without a backend processing service, global queue, virtual filesystem or persistent file workspace.

## DD072 — Tool-specific resource safeguards

- **Status:** Accepted
- **Selected:** Option B — Tool-specific resource safeguards

Apply the [desktop and mobile targets](BATCH_3_SPEC.md#resource-targets), checking input, decoded resources and outputs independently. Verify representative physical devices and lower ceilings if needed to maintain stability.

## DD073 — Selective dependencies

- **Status:** Accepted
- **Selected:** Option B — Selective dependencies

Prefer browser capabilities. Approve the pinned [processing dependencies](ARCHITECTURE.md#batch-3-integration), subject to fresh security, license and redistribution reviews at adoption. Keep heavy processing off the existing utilities’ initial loading path.

## DD074 — Curated self-hosted fonts

- **Status:** Accepted
- **Selected:** Option B — Curated self-hosted fonts

Serve a curated, openly licensed catalog from the same origin. Load preview faces on demand. Record per-family provenance and license terms and prefer official source links for complete packages. Apply DD085’s size targets.

## DD075 — Controlled image compatibility

- **Status:** Accepted
- **Selected:** Option B — Controlled image compatibility

Verify input decoding and output encoding independently on supported browsers. Check animation, orientation, metadata and transparency using the final admission and processing rules in DD081 and DD087–DD089.

## DD076 — Controlled PDF compatibility

- **Status:** Accepted
- **Selected:** Option B — Controlled PDF compatibility

Support ordinary unencrypted workplace PDFs. Preserve supported text, vectors, scans, page boxes and rotations during manipulation. Use static rendering and reject unsupported input under DD082.

## DD077 — Currency-aware exact arithmetic

- **Status:** Accepted
- **Selected:** Option B — Currency-aware exact arithmetic

Use scaled BigInt for quantity and unit price with up to four decimal places. Reject negative values. Round each line to the currency minor unit using ties away from zero. Sum rounded lines, apply the rounded discount within the subtotal, then calculate and round tax on the discounted amount.

## DD078 — Four specialized navigation categories

- **Status:** Accepted
- **Selected:** Option B — Four specialized navigation categories

Add File Utilities (one tool), Image Utilities (three), Design Utilities (two) and Document Utilities (five). Preserve shared navigation, search, favorites, recents and accessibility behavior.

## DD079 — Selective persistence

- **Status:** Accepted
- **Selected:** Option B — Selective persistence

Persist approved non-sensitive preferences and existing navigation data. Keep files, outputs, temporary previews and working content out of saved records and backups. Apply DD083 and DD090.

## DD080 — Consolidated implementation, one release

- **Status:** Accepted
- **Selected:** Combined M14–M15 development milestone, followed by separate readiness and release gates

M13 establishes scope and feasibility. M14–M15 deliver the shared foundations and both tool groups in 0.3.0-dev.1. The initial decision assigned separate development milestones to the two groups. M16 remains the integration and release-readiness gate. M17 remains the single public release. Follow the [approved versions](ROADMAP.md#batch-3-milestones-dd080).

## DD081 — Core image format coverage

- **Status:** Accepted
- **Selected:** Option B — Core image format coverage

Require JPEG, PNG and WebP decoding and encoding for initial coverage. DD087 defers optional inputs considered during feasibility.

## DD082 — Controlled PDF admission and export

- **Status:** Accepted
- **Selected:** Option B — Controlled PDF admission and export

Reject unsupported encryption, malformed files, interactive forms and active content. Reject detected digital signatures on the write path. Keep advanced annotation, link and bookmark preservation outside initial write support unless verified. Detect resource omissions, validate output by reopening it, and review the font and codec assets before redistribution.

## DD083 — Versioned forward migration

- **Status:** Accepted
- **Selected:** Option B — Versioned forward migration

Migrate supported earlier preferences and collections atomically to preference schema 3 with backup format 3. Continue importing v1 and v2 backups. DD090 defines the IndexedDB version boundary and supersedes the preference for retaining database version 2.

## DD084 — Extended Latin coverage and 20 currencies

- **Status:** Accepted
- **Selected:** Option B — Extended Latin coverage and 20 currencies

Support English, Filipino, Spanish, French, German and Portuguese invoice text with Atkinson Hyperlegible Regular and Bold. Normalize text, detect unsupported glyphs before export and use ISO currency codes for the [approved 20 currencies](BATCH_3_SPEC.md#invoice-generator-dd070-dd077-dd084), defaulting to PHP.

[DD091](#dd091--standard-pdf-fonts-for-invoices) supersedes the invoice typeface. Language samples, validation and currency requirements remain in effect.

## DD085 — Approximately 100 fonts with asset budgets

- **Status:** Accepted
- **Selected:** Option B — Approximately 100 fonts with asset budgets

Target 35 Sans Serif, 25 Serif, 15 Display, 15 Handwriting and 10 Monospace families. Target 15 MiB of catalog assets and 500 KiB for a typical cold four-family comparison. Assemble and review the catalog during M14–M15.

## DD086 — Bounded feasibility prototypes

- **Status:** Accepted
- **Selected:** Option B — Bounded feasibility prototypes

Authorize isolated feasibility work with synthetic inputs. The completed prototypes inform the specifications. Production implementation requires its own milestone authorization. Proceed with remaining checks during M14–M16.

## DD087 — Simplified image admission and metadata policy

- **Status:** Accepted
- **Selected:** Option B — Simplified image admission and metadata policy

Limit initial support to still JPEG, PNG and WebP. Defer additional formats, including optional BMP, GIF, ICO and AVIF inputs explored under DD075 and DD081. Reject unsupported animation and ambiguous orientation, normalize ordinary EXIF orientation, rely on native color management with documented limits, and strip source metadata from exports.

## DD088 — Prototype-validated image processing conventions

- **Status:** Accepted
- **Selected:** Option B — Prototype-validated image processing conventions

Use 5–95% JPEG/WebP quality and at most eight target-size trials, with explicit acceptance for a result that misses the target. Re-encode PNG losslessly and preserve dimensions during compression. Use nearest-integer resize geometry with a one-pixel minimum, and deterministic median-cut with a 256-pixel long-edge sample and alpha weighting.

## DD089 — Portable export and bounded processing

- **Status:** Accepted
- **Selected:** Option B — Portable export and bounded processing

Use NFC filenames, portable sanitization, case-insensitive collision handling and a 240 UTF-8-byte filename ceiling. Emit flat ZIP entries, preferring store mode for already-compressed media. Process sequentially with progress, cancellation and cleanup. Use same-origin workers where practical and a Canvas fallback. Additional codecs and CSP changes require demonstrated need.

## DD090 — IndexedDB version 3 and rollback safety

- **Status:** Accepted
- **Selected:** Option B — IndexedDB version 3 and rollback safety

Require IndexedDB version 3 with the existing four stores, preference schema 3 and backup format 3. The version boundary prevents older reset and restore paths from overwriting migrated records. Preserve supported data, update revision and generation, omit default Batch 3 values as appropriate and retain the DD055 budgets. After migration, use a v3-compatible build to recover migrated data. Recommend a v0.2.1 backup before upgrade. This supersedes retaining IndexedDB version 2 for Batch 3.

## DD091 — Standard PDF fonts for invoices

- **Status:** Accepted
- **Selected:** Option B — Use standard PDF Helvetica and Helvetica Bold

Use `StandardFonts.Helvetica` and `StandardFonts.HelveticaBold` through the approved `pdf-lib` dependency. This supersedes DD084’s invoice-specific Atkinson Hyperlegible requirement and removes the invoice-only fontkit approval under DD073. Keep Atkinson Hyperlegible in the Font Browser catalog under DD074 and DD085.

Measure and wrap the same NFC-normalized WinAnsi text that the PDF writes. Report unsupported code points before export. Preserve the six approved language samples, all 20 currencies and the shared invoice preview and download. The PDF references standard font names without embedding font programs. Viewers can substitute a local or built-in font. See the [invoice specification](BATCH_3_SPEC.md#invoice-generator-dd070-dd077-dd084) and [distribution inventory](../THIRD_PARTY_NOTICES.md#batch-3-development-distribution).

## DD092 — Candidate interface refinements

- **Status:** Accepted for the unreleased 0.3.0 candidate

Align directory cards by grid row and link Settings from the header. Show compact platform counts, including configured comparison limits for Instagram, Facebook and TikTok. These three values are not independently verified official limits.

World Clock uses fixed local weekday hours from 09:00 to 17:00. Retain legacy clock schedule preferences for backup compatibility; Meeting Planner continues to use configurable schedules. Use reference terminology in the converter and a time-row timetable in the planner, with confirmed location reset.

Provide independent timer modes for short breaks, long breaks and lunch. Reuse the existing `workplace` duration for Lunch, defaulting to 60 minutes on fresh installations. Use independently collapsible checklist cards and a compact note action toolbar. Notes remain plain text under DD051; [formatting feasibility](BATCH_2_SPEC.md#notes-dd051) is a proposal requiring review.

## DD093 — Utility editing and local handoff

- **Status:** Accepted for the unreleased 0.3.0 candidate

Use restricted Markdown in the existing note body, with `++text++` for underline. Render only supported formatting as text and semantic elements. Keep copies, exports and backups in the existing plain-text format.

Add an optional 200-unit template subject to version 4 records. Validate placeholders across subject and body. Older strict validators may reject the added field. See the [template contract](BATCH_2_SPEC.md#communication-templates-dd047).

Keep the most recent valid Work Hours result in the current application session for explicit invoice import. Invalidate it on edits or reset. Require review of rates, currency and rounding before importing. The snapshot and invoice content remain outside persistent storage.

Keep the PDF write restriction for outlines, internal destinations and unsupported annotations until preservation and destination mapping can be verified. Simple direct HTTP(S) link annotations with restricted properties can be copied and reopened. Keep the decoded-content budget at 32 MiB per document. See the [PDF support boundary](BATCH_3_SPEC.md#pdf-admission-preview-and-export-dd076-dd082).

Use shared, keyboard-accessible segmented selectors for clock format, note sorting, invoice tabs, encoding operation, URI mode and JSON indentation. Preserve existing preference values and processing behavior.

## Interface refinements and PDF assessment

Use theme-aware category and clock status accents with visible text labels. Keep temporary image workspace clearing separate from saved preferences. The [PDF assessment](BATCH_3_SPEC.md#pdf-admission-preview-and-export-dd076-dd082) informed an opt-in navigation-removal path. Require acknowledgment of navigation and document-level losses, inspect the source and validate reconstructed output. Allow a structurally recognized C2PA manifest for read-only raster inspection. Generated images omit the original credentials and do not authenticate provenance.

For PDF writes, allow removal of the same strictly recognized credential manifest after separate acknowledgment. Reconstruct pages and validate the output with the normal write checks. Disclose possible loss of catalog information and preserve the original source. Continue rejecting other attachments and unsupported content. Use automatic downloads with recovery actions, bounded page previews and shared visual placement controls for signatures, text and dates.

## Pending details

The [first release](DEPLOYMENT.md#first-public-release) includes the published tag and GitHub Release. External integrations and future promotions require separate approval.

## Final interface refinements

Use one category presentation mapping for the directory, navigation, tool headings and saved tool cards. Keep category expansion in shell memory, open the current utility's category automatically and allow multiple expanded groups. Use available content width for the directory grid.

Use shared empty states for Notes and Sign PDF while preserving active drafts and distinct loading and error states. Keep signing coordinates internal and support pointer and keyboard movement in the preview. Place compatibility disclosures below the preview and retain independent export acknowledgments.

## DD094 — Revised utility catalog

- **Status:** Accepted for Batch 4 planning

Accept fifteen Batch 4 utilities and add Diagnostics as the twelfth category. The planned total is 46. Keep released inventory at 31 until implementation and publication.

## DD095-A — Feasibility before specification

- **Status:** Accepted for Batch 4 planning

Investigate uncertain utilities before approving implementation contracts. Preserve the distinction between research evidence and production acceptance.

## DD096-A — Consolidated isolated prototypes

- **Status:** Accepted for Batch 4 planning

Evaluate OCR, segmentation, media and worker security, PDF compression and PDF-to-Word in isolation. Defer Internet Speed Test. Prototype results do not establish production readiness.

## DD097-A — Defer background removal

- **Status:** Accepted for Batch 4 planning

Defer Background Remover after compact segmentation produced inadequate fine edges and complex-background results. Exclude ONNX Runtime and segmentation models from Batch 4. Discard Website Palette Extractor and remove Salary and Pay Calculator from the standalone backlog. Grammar Checker remains deferred.

## DD098-C — Dedicated media documents

- **Status:** Accepted for Batch 4 planning

Open Microphone Tester and Webcam Tester in separately loaded dedicated browser tabs. Deny capture in the ordinary document and permit only the needed capability in each media document. Use full document navigation across permission contexts, preserve the main tab's session state, avoid opener access and cross-tab synchronization, and stop tracks on teardown. QR scanning uses uploaded images only.

The M19B refinement limits this decision to Microphone Tester and Webcam Tester.

## DD099-A — Worker-scoped WebAssembly

- **Status:** Accepted for Batch 4 planning

Serve designated workers, runtime and model assets from the same origin. Allow WebAssembly in the worker response policy while keeping document CSP restrictive and string evaluation disabled. Preserve PDF.js useWasm behavior and avoid global cross-origin isolation. Worker CSP alone does not authorize a route.

## DD100-A — Six-language Image-to-Text

- **Status:** Accepted for Batch 4 planning

Support JPEG, PNG and WebP, whole images and rectangular regions, six explicitly selected languages, optional preprocessing and editable output. Use managed cancellation and no durable model cache. Compare Filipino and Tagalog on broader text before selecting the final model.

## DD101-A — PDF compression modes

- **Status:** Accepted for Batch 4 planning

The original default was Structural Optimization. DD124-A supersedes that default. Preserve admission and acknowledgment rules, validate output and warn when it grows. Do not guarantee savings or lossless preservation.

## DD102-A — Visual PDF editing

- **Status:** Accepted for Batch 4 planning

Support overlays, freehand drawing subject to manageable complexity and accessibility, object adjustment, undo and redo, and basic page operations. Preserve originals and keep Sign PDF independent. Whiteout is visual concealment. Exclude native text editing, cropping, redaction and advanced page decorations.

## DD103-A — PDF-to-Word conversion

- **Status:** Accepted for Batch 4 planning

Offer simplified editable text and bounded page-image appearance modes. Warn about reading order and missing text. Defer scanned-page OCR and avoid guarantees for complex layouts.

## DD104-A — Text Comparison

- **Status:** Accepted for Batch 4 planning

Support line, word and character comparisons, side-by-side and unified views, filters and counts. Export a patch from the actual unfiltered sources. Limit each input to 200,000 characters.

## DD105-A — Timed Typing Speed Test

- **Status:** Accepted for Batch 4 planning

Offer 1, 3 and 5 minute tests with three difficulty levels and original bundled passages. Start on first input, highlight characters and report WPM, raw WPM, accuracy and counts. Restrict paste only in the active test. Review scoring conventions in the specification before implementation. Exclude persistent history and leaderboards.

## DD106-A — Keyboard Shortcut Directory

- **Status:** Accepted for Batch 4 planning

Curate searchable Windows, macOS and Linux shortcuts, including common application commands and desktop-environment distinctions. Keep the directory local and exclude custom shortcut management.

## DD107-A — Microphone testing

- **Status:** Accepted for Batch 4 planning

Provide device selection, input level, spectrum, dBFS, recording and local playback or download. Cap recordings at 60 seconds. Require explicit permission in a dedicated media document and keep buffers temporary.

## DD108-A — Speaker and headphone testing

- **Status:** Accepted for Batch 4 planning

Offer user-initiated channel, balance, frequency and phase tests with volume and immediate stop. Keep playback bounded and conservative. No microphone permission or calibrated hearing claims.

## DD109-A — Webcam testing

- **Status:** Accepted for Batch 4 planning

Provide camera selection, preview, supported facing-mode switching, mirror, reported settings and still capture. Use a dedicated media document. Exclude video recording and recognition.

## DD110-A — Visual Keyboard Tester

- **Status:** Accepted for Batch 4 planning

Show full-size and compact layouts, pressed and tested keys, key and code values and modifiers. Limit events to the active tester, clear state on reset or blur and disclose reserved-key limitations.

## DD111-A — Device Information

- **Status:** Accepted for Batch 4 planning

Report browser-exposed system, display, storage and environment information with estimates and unavailable values labeled. Provide local copy, TXT export and native-specification checking guidance for Windows, macOS and Linux.

## DD112-A — Random Number Generator

- **Status:** Accepted for Batch 4 planning

Generate bounded integers or decimals with secure unbiased sampling, optional uniqueness and sorting. Limit results to 1,000 and precision to six decimal places. Validate representable ranges and unique counts.

## DD113-A — Password Generator

- **Status:** Accepted for Batch 4 planning

Provide password, passphrase and PIN modes with secure unbiased generation, selected character constraints and honest entropy estimates. Cap passwords at 128 characters, passphrases at 12 words, PINs at 12 digits and results at 20. Approve the word-list license before integration. Keep credentials temporary.

## DD114-A — QR generation and scanning

- **Status:** Accepted for Batch 4 planning

Register one utility with Generate and Scan modes. Support text, URLs, Wi-Fi, email and telephone, PNG and SVG export, and local image upload or drag-and-drop scanning. Validate link opening and never automatically navigate. Image scanning requests no capture or clipboard access.

The M19B refinement revises scanning to image files only.

## DD115-A — Conditional dependency approval

- **Status:** Accepted for Batch 4 planning

Evaluate Tesseract.js and core, docx, QR generation and decoding, jsdiff and a licensed passphrase list. Pin and review exact versions, artifacts, licenses and notices before integration. Final OCR model, jsdiff version and word-list source remain open. Exclude segmentation dependencies.

## DD116-A — Conservative processing limits

- **Status:** Accepted for Batch 4 planning

Start OCR at 4 MP mobile and 12 MP desktop. Retain existing PDF input, page, rendered-pixel, decoded-content, structural and output limits. Measure additional workspace and output bounds before accepting them. Review material relaxations.

## DD117-A — Risk-based verification

- **Status:** Accepted for Batch 4 planning

Use focused checks during development and full regression for consolidated release readiness. Verify permissions, state preservation, worker security, privacy, secure randomness, conversion outputs and accessibility. Include native-browser and physical Android acceptance.

## DD118-A — One consolidated release

- **Status:** Accepted for Batch 4 planning

M18 covers discovery and specification. M19A, M19B and M19C implement seven, four and four utilities in 0.4.0-dev.1. M20 targets 0.4.0-rc.1 readiness and M21 targets authorized 0.4.0 publication. Development groups have no mandatory release boundaries.

See the [Batch 4 specification](BATCH_4_SPEC.md) and [verification plan](TEST_PLAN.md#batch-4-verification-plan).

## DD119-A — Typing scoring

- **Status:** Accepted
- Count committed Unicode character-entry attempts for raw WPM and accuracy. Net WPM uses correct characters remaining. Count spaces and punctuation, exclude Backspace, and retain historical errors after corrections. End when the passage finishes or the deadline is reached. Count completed reference words by matching their characters.

## DD120-A — Text comparison dependency

- **Status:** Accepted
- Pin kpdecker/jsdiff as diff@9.0.0. The package supplies TypeScript declarations and browser ESM exports under BSD-3-Clause. The production audit and advisory review found no affected versions for the pinned package. Bound edit distance, execution time and output in a same-origin worker. Export patches from unfiltered inputs.

## DD121-A — Passphrase word list

- **Status:** Accepted
- Use the EFF Long Wordlist, 7,776 distinct entries, with independent secure selection. Default to six words separated by hyphens and limit selection to twelve words. The unchanged source artifact, checksum and CC BY 4.0 attribution are recorded in [third-party notices](../THIRD_PARTY_NOTICES.md).

## DD122-A — QR dependency review

**Status:** Accepted

Use qrcode-generator 2.0.4 (MIT) for generation and jsqr 1.4.0 (Apache-2.0) for local decoding when native detection is unavailable or unsuccessful. The exact versions were approved on 2026-12-17. The [dependency assessment](../THIRD_PARTY_NOTICES.md#qr-dependency-candidates) records artifact integrity, license and security checks.

## DD123-A — Tool resets and interface consistency

- **Status:** Accepted

Use a two-activation page-level Reset beside the favorite control. Disarm after five seconds, on Escape or on navigation. Reset temporary work and exclusively owned saved data or preferences while preserving global settings, favorites, recents and other tools. Keep contextual actions and timer controls available.

Use shortened category labels in navigation, the approved category and utility ordering, and shared capsule styling for compact modes, views and tabs. Keep full category names in the directory. Remove the source link from Settings while retaining license links.

Keep invoice tabs sized to their contents. Use separate buttons for timer modes and shortcut command categories, and separate selectable cards for image presets with names and dimensions on distinct lines. Keep the shared segmented controls for shortcut operating systems and applications.

## DD124-A — PDF Compressor defaults and feedback

- **Status:** Accepted

Default to Raster Compression with the Balanced preset, 110 DPI, 75% JPEG quality and grayscale off. Reset restores these defaults. Retain Structural Optimization as an alternative for supported documents that need selectable text and vectors. Already optimized PDFs may not become smaller.

Use shared segmented controls for mode and preset, wrapping the groups when space is limited. Show completed pages during rendering and indeterminate progress for other stages. Compare exact byte counts before formatting Before and After sizes. Distinguish smaller, unchanged and larger outputs, and recommend retaining the original when output grows. The original remains available in memory for another attempt.

## DD125-A — OCR runtime

**Status:** Accepted

Pin Tesseract.js and Tesseract.js Core to 7.0.0. Serve the LSTM worker and core variants from the same origin on demand. Permit WebAssembly in the designated worker response only. Keep document CSP and PDF.js WebAssembly restrictions unchanged. Do not cache models in IndexedDB.

## DD126-A — OCR models and limits

**Status:** Accepted

Use English, Filipino, Spanish, French, German and Portuguese from tessdata_fast revision 87416418657359cb625c412a48b6e1d6d41c29bd. Load one selected model per job. Limit images to 25 MiB and 4 MP on mobile or 12 MP on desktop. Preserve line breaks by default and offer optional paragraph reconstruction. Support managed cancellation and editable text.

## DD127-A — DOCX dependency

**Status:** Accepted

Use docx 9.17.0 under MIT. Load the generator when producing a DOCX. Keep conversion in the browser.

## DD128-A — Word appearance limits

**Status:** Accepted

Offer 96, 150 and 200 DPI, defaulting to 150. Limit cumulative encoded images to 32 MiB mobile and 64 MiB desktop, and DOCX output to 50 MiB and 100 MiB respectively. Retain the PDF rendering and admission limits.

## DD129-A — Editor fonts

**Status:** Accepted

Use standard Helvetica and Helvetica Bold with WinAnsi encoding. Normalize to NFC and identify unsupported characters before export. Custom font embedding and fontkit remain excluded.

## DD130-A — Editor limits

**Status:** Accepted

Limit overlays to 500/1,000 total and 100/200 per page on mobile/desktop. Limit images to 20/40 and cumulative image source bytes to 20/40 MiB. Allow 100/200 freehand paths, 1,000 points per path and 20,000/50,000 points overall. Limit history to 25/50 steps, total pages to 150/300, cumulative PDF sources to 25/50 MiB and output to 50/100 MiB. These ceilings require device validation.

## DD131-B — Final release readiness

**Status:** Accepted. Supersedes DD131-A.

M20 is complete with residual verification risk accepted. Development and polishing, consolidated local and release-candidate regression, supplemental Firefox and Playwright WebKit checks, and protected-preview safeguards support the decision. Representative hosted acceptance covered all fifteen Batch 4 utilities, including successful OCR, validated PDF output and Microsoft Word opening both generated DOCX modes. Existing storage, backup and recovery verification also supports acceptance. See the [release acceptance record](TEST_PLAN.md#v040-release-acceptance) for scope and provenance.

The actual hosted OCR worker response CSP, complete model-request and lazy-loading trace, and independent inspection of the downloaded hosted v4 backup were unavailable. Physical devices and native media permissions, additional native-browser acceptance, native screen-reader announcements, exhaustive Microsoft Word visual-fidelity comparison, and in-place production upgrade and rollback remain unverified. These limitations do not establish failed functionality. Production upgrade and rollback were deliberately not tested on real profiles.

The analytics metadata discrepancy was investigated. No tracking integration or sampled analytics traffic was identified, and no application or hosting correction was established as necessary. DD131-B accepts residual risk within the recorded scope and does not establish exhaustive verification. M21 publication remains subject to separate authorization and the preview-first workflow.

## DD132-A — Engineering and maintenance foundation

**Status:** Accepted — December 18, 2026.

Version 0.4.0 completes the initial four utility batches. Prioritize repository standards alignment, measured CI evaluation and stabilization ahead of additional features. Preserve browser-local processing, storage compatibility, protected integration and manual production promotion.

Maintain a concise public README and a single authoritative source for each technical contract, decision, progress record and verification result. Retain suitable existing documentation equivalents rather than duplicating them.

Evaluate affected Playwright selection and parallel sharding against measured full-suite performance. Preserve the required `checks` gate and full applicable regression coverage for main integration and release preparation. Evaluate dependency automation and code scanning separately before any configuration change. No application version increment is required for documentation and development-infrastructure maintenance.

Alternatives considered: stabilization-only work and reactive maintenance without a dedicated engineering phase. Workflow improvements are prioritized to reduce repeated maintenance friction without expanding product scope. Existing DD131-B residual verification limitations remain recorded.

## DD133-A — Conservative CI optimization

**Status:** Accepted — December 18, 2026. The documentation lane is active for eligible develop pushes and pull requests into develop. Main integration and release validation retain full checks.

Actions timing showed Playwright consumed most CI job execution, including documentation-only changes. The initial decision introduced a dependency-free documentation classifier and Markdown validation in advisory shadow mode. Classify complete push or pull-request changes at verified revisions and route missing, uncertain, shared, risky or unrecognized changes to full CI. Require full validation for main integration and releases.

The documentation lane defaults to full validation when eligibility cannot be established. Changes to policy, licenses, workflows, unknown files, additions, renames or deletions require full checks. Evaluate an affected-utility allowlist and shared smoke suite separately, compare selected tests with full regression, and benchmark two-shard execution before adopting it. Preserve full lint, type checking, Vitest and build checks for application changes.

## DD134-A — Explicit Tailwind documentation isolation

**Status:** Accepted — December 18, 2026. Targeted CI activation remains separate.

Exclude only README.md, CHANGELOG.md, PROGRESS.md and docs/ROADMAP.md from Tailwind source detection. Verify that changes to each file no longer affect generated CSS and that the exclusions preserve existing CSS output. Other documentation and uncertain changes retain full validation. Maintain the existing required CI workflow and release safeguards.

## Tool workspace and invoice draft

The shared shell measures workspace width after the sidebar. Eligible tools expand at 1,280 CSS px of workspace with 32 px gutters. Compact tools and non-tool pages keep their existing widths. Existing tool grids determine their own reflow.

Store one invoice draft separately in IndexedDB 5 so editing can resume after navigation or reload. Keep preferences and backup format 4. Exclude the draft and logo from backups, preserve them during restore, and clear them on confirmed invoice reset or Clear All Data. Compare draft tokens inside write transactions to protect newer edits from stale tabs. See the [storage contract](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5).

## Active inventory and legacy data

Retire Caption Formatter and Hashtag Organizer from the active directory. Preserve historical release records and the existing hashtag collection store and backup format. Validate historical preferences before removing the two retired IDs from active navigation. Clear All Data continues to remove all local collections after confirmation.

## Work Hours invoice precision

Round imported quantities and rates to two decimal places using integer arithmetic and ties away from zero. Calculate overtime rates from the source rate and multiplier before rounding. Preserve four-decimal manual invoice inputs and show any difference from the Work Hours estimate during review.

## QR scanner compatibility and display names

Use literal SMSTO message bodies and compact VEVENT fragments with floating local dates and times for QR generation. The same wall time can represent different instants across time zones. Scanner actions vary by device. Preserve safe web-only navigation in the scanner and the existing vCard format.

Use PDF to Word, PDF to Image, Image to Text and Keyboard Shortcuts as display names while retaining existing IDs and routes. Exchange the positions of Webcam Tester and Speaker and Headphone Tester in Diagnostics.

## DD135-A — Local work and file utilities

Add Sales & Conversion Tracker and QA Scorecard to Work & Billing. Keep contact and audit data in memory. Use integer cents for sales and normalize audit scores over applicable weights. Critical failures override the effective score while retaining the raw score.

Add Caption uses local canvas rendering and existing image limits. Encrypt/Decrypt File uses native Web Crypto with a fixed authenticated EVRY v1 format. See [file safety](FILE_SAFETY.md#local-encryption-format) for the byte layout and limits. Phone Number Formatter uses full numbering metadata. Geographic area selection remains unavailable pending verified data.

## DD136-A — Local utility refinement

Show sales quota deficits and surpluses in exact minor units. Save scorecard definitions after validation and retain them when clearing an assessment. Use the passing rate to indicate the effective score's status. Export structured audit reports without branding or certification claims.

Custom captions use image-relative coordinates and shared canvas text layout for preview and export. Support pointer and keyboard movement. Clear preserves the image. Reset clears the workspace. Keep the encryption format and storage versions unchanged. Evaluate geographic data separately before bundling it.

## DD137-A — Category scoring and local geographic prefixes

Weight QA categories and calculate their performance from applicable binary outcomes. Exclude all-N/A categories from the denominator and normalize the remaining weights. Retain raw scores during Auto-Fail overrides. Clear assessment values while preserving definitions and the passing rate.

Use the approved pinned Google English NANP prefix file for longest-prefix lookup after number validation. Derive country-specific area choices from numbering metadata. Retain attribution and review updates manually. See the [data contract](ROADMAP.md#geographic-area-data-feasibility).

## DD138-A — Audit validation and geographic completion

Require contact ID, channel, contact date, evaluator and agent for audit downloads. Require feedback for each failed applicable metric, including when Auto-Fail is selected. Keep category scoring and N/A normalization unchanged. Use labeled semantic colors in QA reports and retain explicit status text.

Derive searchable geographic labels from the pinned prefix records and associate each with its area code and country. Labels can cover only part of an area code. Validate subscriber or national input with the numbering library before copying E.164 output.

Provide tool-specific Clear descriptions on hover and keyboard focus. Preserve each action's existing behavior and the separate Reset and Settings contracts.
