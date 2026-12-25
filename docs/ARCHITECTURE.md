# Architecture

## Career resources and documents

The shared registry supplies navigation and search for the six career pages. Reference pages filter typed, bundled data in the browser. The builders share a document model and pagination logic for preview and PDF export. DOCX export creates editable paragraphs and delegates pagination to the editor. PDF export uses standard fonts and reports unsupported characters. A provider at the application frame owns the two independent draft and baseline pairs across client navigation. It attaches a native departure handler only while at least one draft differs from its baseline. Neither builder writes drafts to storage.

**Status:** Version 0.2.0 adds ten tools and saved records to the original nine utilities.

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

- `src/app/layout.tsx` loads global styles and uses `src/components/application-frame.tsx` to select the shell or the dedicated capture frame. Both render `src/components/site-footer.tsx` outside the main content. Capture pages use full document navigation to restore the default permissions policy. The shell owns navigation, sidebar state and the shared preferences context. The package version is always available on About. The header can omit it at constrained widths.
- The root metadata template appends the product name. Server pages and the route layouts around client workspaces use `toolMetadata` to read the registry name. The home page uses the default title.
- `src/components/use-removal-focus.ts` checks the active button when React detaches its ref. A layout effect uses the previous ID order and the remaining mounted controls to recover focus only if it fell back to the body. No completion timer or deferred focus request survives navigation.
- `src/app/page.tsx` renders the directory at `/`. The Favorites and Recently Used routes (`/favorites`, `/recent`) render available cards in saved order. `/settings` includes appearance, local data controls and an About shortcut. `/about` uses the same registry groups and category anchors as the directory. It includes the package version, license links and email options at `/about#contact`. The footer links to that section and `/privacy`. Unknown paths use `src/app/not-found.tsx`.
- `src/components/tool-navigation.tsx` uses the registry for breadcrumbs and builds public share links from the production origin and registered route. Native sharing and clipboard writes run only on explicit activation.
- `src/components/directory.tsx` filters the registry in memory. Both the directory and navigation use `groupTools` from `src/lib/tools.ts` to exclude unavailable records before grouping. Tool cards and workspace headers share the same favorite button. The directory and shell share category icons, descriptions and accents from `src/lib/category-presentation.ts`. Tool headings and saved tool cards use the same accents. Home uses one, two or three columns based on available content width, with equal card heights within each row.
- The shell centers the homepage within the workspace and caps its width at 90rem. Other routes retain the 64rem content cap.
- The text editing pages under `src/app/tools/` keep original text, results and selections in memory. `src/lib/text.ts` contains deterministic calculations and transformations. `src/components/text-workspace.tsx` provides labels, editors, the input safeguard and explicit clipboard writes. Counting and conversion run on input. Cleaning runs on request. Word and Character Counter uses the locally bundled, source-dated platform catalog in `src/lib/platform-limits.ts` and the accessible meter in `src/components/limit-meter.tsx`.
- The JSON page calls `src/lib/json.ts` on explicit actions. Native parsing checks syntax. An iterative pass copies the original tokens and bounds indentation and output before joining the result. The two converters share `src/components/encoding-workspace.tsx` and memoize live conversions from `src/lib/encoding.ts`. All three use the shared text editors without adding saved fields.
- `src/lib/clock.ts` supplies the city catalog for selection, display and preference validation. World Clock shares one device timestamp across cards and reuses an `Intl.DateTimeFormat` per zone. It samples the clock every second and on visibility changes and page restoration. The grid releases its timer and listeners on unmount.
- `src/components/theme.tsx` shares the shell’s selection between Settings and the compact header picker. CSS `color-scheme` and `light-dark()` resolve the palette before hydration and follow device changes in System mode. After hydration the shell applies the validated preference when IndexedDB initialization completes. System can paint first. The server cannot see browser storage. Rendering the shell immediately keeps navigation available during a blocked open. There is no second stored theme, artificial wait or hidden shell.
- `src/lib/preferences.ts` validates versioned records and backups, updates favorites and recents and describes mutation intents. `src/lib/preference-store.ts` owns database operations. `src/components/preferences.tsx` shares a snapshot across routes. It records visits only when the current pathname matches an available registry entry. Prefetching and search don’t change visit history.
- `src/components/local-data.tsx` handles browser downloads, file selection and confirmation dialogs. File reading and confirmation finish before the app creates a transaction. See the [confirmation rules](FOUNDATION_SPEC.md#settings-and-backup).
- `@/*` resolves to `src/*`. [components.json](../components.json) maps shadcn/ui aliases, Tailwind CSS and Lucide. `src/lib/utils.ts` merges component classes. No component collection or CLI is installed.
- Vitest tests live beside source files. Playwright tests live in `tests/`. The [CI workflow](../.github/workflows/ci.yml) runs both.
- The static `/licenses` page reads the [project license](../LICENSE) and [third-party notices](../public/third-party-notices.txt) at build time. Rebuild after changing either file. See the [distribution inventory](../THIRD_PARTY_NOTICES.md) for coverage and open questions.

## Proposed modular structure

Shared application shell and navigation, independent tool modules, reusable UI components, pure calculation/validation logic where practical, and shared preferences/storage services only as needed. Keep browser-only and server-only responsibilities explicit.

## Tool registry (DD013)

Use a simple typed TypeScript registry for stable tool IDs, names, descriptions, routes, categories, icons, predefined search keywords and availability. Derive navigation, directory, search and favorites/recents lookups from this source. Keep tool modules independent; no dynamic plugin framework. Verify unique identifiers and routes, and exclude unfinished tools from production discovery.

## Approved layout direction (DD004)

Use a shared adaptive application shell with collapsible desktop category navigation, responsive mobile navigation, a standard categorized home directory with search, favorites and recently used tools outside the homepage, dedicated tool routes and centralized settings. DD016 excludes personalized homepage sections and dashboard widgets; it does not remove favorites or recents. DD028 places Favorites and Recently Used in separate sidebar entries and the mobile navigation drawer. DD017 uses case-insensitive registry filtering across names, descriptions, categories and predefined keywords, without external search services or extra search dependencies. Tool workspaces adapt to available viewport space. Hide unfinished tools from production navigation and discovery. At 56rem and above the sidebar can collapse to labeled icons. Narrower layouts use a native modal dialog. The drawer closes on navigation, Escape or a switch to desktop width. Categories expand independently in shell memory. Entering a tool opens its category; manual expansion survives ordinary navigation within the session. Compact sidebar category buttons expand the sidebar and open the category. Expansion is not persisted.

## Design language (DD006)

Modern productivity styling with a neutral foundation and distinctive accents; Light, Dark and System themes; shared semantic design tokens, consistent typography, spacing, controls and Lucide icons. Prefer compact readable layouts, accessible contrast and keyboard interaction, restrained transitions and reduced-motion support. The shell wordmark uses revised headset geometry and theme-aware colors. The compact header and drawer omit the tagline for legibility. The headset tile in `public/mark.svg` is the favicon. The repository README uses a matching banner.

## Data and privacy (DD005)

Browser-first processing with selective persistence. Source and static assets reside in the repository, subject to licensing. Use browser memory for temporary inputs, uploaded files and outputs; do not automatically persist them. Version 0.1.0 keeps one preference record in IndexedDB (DD031–DD033). Never monitor clipboard content automatically.

The following single-store design describes 0.1.0. See [Batch 2 integration](#batch-2-integration) for version 0.2.0.

The database `bpo-essentials` at version 1 contains the `preferences` object store. Its out-of-line key `state` holds `{ revision, state }`. The positive revision marks initialization and increments with every committed write, including reset. Only the nested state belongs to the version 1 preference schema. Database version, revision, preference schema and backup version are independent.

A native read/write transaction covers the entire store. Its cursor checks existence and reads the latest value. Within that request callback the app validates the record, checks confirmation when required, applies the requested change, validates the result and writes it. There is no asynchronous gap between the read and dependent write. Overlapping writers serialize through IndexedDB. Duplicate additions remain idempotent, capacity is checked inside the transaction and the last successful scalar selection wins. A successful request can still abort. Only transaction completion publishes the committed state.

The shell owns the connection across client navigation. BroadcastChannel sends just the revision after edits. Recipients reread the database and ignore older revisions. Focus, visibility changes and page restoration refresh state if a message was missed or channels are unavailable. A version change closes the connection. Blocked opening, an unexpected closure or an unsupported database version leaves the tab in temporary mode with recovery guidance. The app never deletes a database to force it open.

The legacy localStorage key is consulted on first initialization or to recheck an unresolved legacy recovery. The [foundation specification](FOUNDATION_SPEC.md) defines authority and cleanup. A storage event from an older tab can display a warning without importing its changes. The previous Web Locks implementation allowed stale cross-process reads even with serialized callbacks. Current writes use no lock or propagation timer.

Settings supports storage usage, manual backup export/import, clearing recents and clearing all application data. DD014 specifies versioned JSON export and full-replacement restore after complete validation and confirmation. Exclude transient content; preserve unrelated browser data and protect existing application records on failure. See [Foundation specification](FOUNDATION_SPEC.md) for the state and backup schemas, bounds, single-record replacement and failure handling. Handle unavailable storage, quota failures and schema migrations. Local persistence is not a cloud backup or an inherent encryption/access-control boundary.

No initial cloud user-record database or authentication (DD001). External processing, APIs and telemetry require separate approval; do not transmit user content by default. Keep private credentials in server-side environment variables, never in the repository or browser.

## Batch 2 integration

The [ten additional tools](BATCH_2_SPEC.md) use the same registry, route metadata, discovery, favorite controls and path-based visits. Three new categories join the existing four. The shell owns the timer, note draft and daily reset checks across routes. Records remain local. Navigation uses registry metadata and IDs.

[IndexedDB version 2](FOUNDATION_SPEC.md#batch-2-storage-and-backup) adds templates, checklists and notes. The preference service reads all stores in a single transaction and keeps a shared in-memory snapshot. Each mutation checks the serialized byte budget and writes the affected rows plus the global revision. Editors submit the record revision. Restore and reset advance the replacement generation. The shell broadcasts only revision numbers. Full snapshot reads and validation trade simplicity for extra work near 10 MiB. Measure repeated edits at that size on mobile before release.

The time tools reuse World Clock’s city catalog and `Intl.DateTimeFormat` support. World Clock formats one shared instant for each clock, applies fixed Monday–Friday 09:00–17:00 hours and compares the city’s actual offset with the device zone at the same instant. Legacy custom clock schedules remain in preferences and backups. Meeting Planner retains configurable weekly schedules, including overnight windows. The converter resolves a wall time to zero, one or multiple instants. Its Now action rounds one captured instant to a minute, converts it in the selected source zone and retains the matching occurrence during a repeated time. Feature-detect [Temporal.ZonedDateTime](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime). Compare earlier and later resolutions by round-tripping the requested fields. Without Temporal, the converter scans plausible UTC minutes using cached Intl formatters (±14 hours for 2000–2099), matching exact local fields and deduplicating instants. The planner enumerates actual minutes for the reference date and looks up cumulative unavailable minutes to test the full duration at each start. Its grid places locations in columns and chronological starts in rows while preserving the same duration calculation. Zone options load after hydration because server and browser lists can differ. See [local checks](TEST_PLAN.md#batch-2-local-verification) for the two resolution paths. Browser zone data may differ. Never parse source wall time in the device zone. Compare both paths against the [M10 verification cases](TEST_PLAN.md#batch-2-acceptance-plan). If browser-native results are unreliable, report reproducible failures and dependency alternatives with licensing implications. Obtain approval before introducing any dependency.

Keep the active timer in the client shell above route pages. Render a shared indicator, complete an expired phase once on return, start any automatic successor at that point without replaying missed cycles and release listeners, audio resources and callbacks on disposal. The tool page's horizontal progress is derived from the same phase duration, deadline and paused remainder; it does not own another interval or persist active progress. [Background throttling](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) prevents guaranteed on-time alerts. Use native browser facilities for sound and local downloads. Verify clipboard, audio activation and calendar import on actual devices. No new dependency is assumed.

Work Hours calculations use bounded integer minutes and keep overtime mode explicit: either threshold each shift independently or apply one threshold to the entered period with deterministic row-order allocation. Optional earnings use scaled integer rates and multipliers with currency-specific minor-unit rounding; the total is rounded from unrounded components and can differ by one minor unit from the displayed component sum. Currency selection labels the denomination and does not convert it. Copy and CSV exports are user initiated, and entries are not persisted.

## Batch 3 integration

The [eleven approved utilities](BATCH_3_SPEC.md) extend the existing typed registry and route workspaces. Keep the application shell, settings and existing tools independent of file-processing dependencies. Reuse file selection and validation, portable names, binary downloads, image decode/transform/encode, ZIP and PDF operations where callers share behavior. Keep signature coordinate conversion with PDF processing and invoice arithmetic and layout with the invoice tool. Keep browser-only code behind feature entry points.

| Production dependency | Pinned version | Role |
| --- | --- | --- |
| `fflate` | 0.8.4 | Stream ZIP entries |
| `pdf-lib` | 1.17.1 | Inspect and copy PDF pages, place visual signatures and generate invoices |
| `pdfjs-dist` | 6.5.438 | Render static previews and raster exports |

The build copies the exact PDF.js worker, CMaps, ICC profile, Foxit Type 1 fonts and JavaScript decoders into same-origin assets. Unembedded standard sans fonts use the browser’s system fallback. The build excludes PDF.js’s packaged Liberation binaries. The [distribution inventory](../THIRD_PARTY_NOTICES.md) records the separate license terms.

The invoice layout uses `pdf-lib`’s standard Helvetica font references and WinAnsi metrics under [DD091](DESIGN_DECISIONS.md#dd091--standard-pdf-fonts-for-invoices). It requires no font file fetch. The preview renders the generated PDF bytes with PDF.js and downloads those same bytes.

Load processors lazily on feature use and serve workers and version-matched assets from the same origin. Use a sequential job with progress and cancellation, favor same-origin workers, and support a Canvas fallback where needed. Prefer static Canvas previews and PDF.js without WASM. Verify effective production CSP, network requests and worker startup on the protected preview. Keep source files and working contents in browser memory, with no application upload, remote processing or new service. Dispose of temporary resources on cancellation, clearing or navigation.

Use the [version 4 preference contract](FOUNDATION_SPEC.md#current-persistence-contract-indexeddb-4) for settings and tool IDs. Preserve transactional boundaries. Keep temporary tool content and generated assets outside persistent state and backups. Version 0.5.0 adds a [separate invoice draft store](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5).

The Holiday Calendar uses a small, validated, statically bundled date-only dataset. It does not fetch a calendar service or persist the selected country or month. Every supported country/year has explicit coverage metadata, a stated jurisdiction, verification date and source links; partial and unavailable coverage must never be rendered as a verified empty month. Keep observed dates separate from actual dates and use local Gregorian date construction for display. See the [coverage and source record](HOLIDAY_CALENDAR_DATA.md) and [calendar acceptance cases](TEST_PLAN.md#holiday-calendar).

## Engineering principles (DD008)

Prefer straightforward, maintainable solutions. Introduce shared abstractions, dependencies, services and infrastructure only when required by approved functionality. Add lightweight CI with the first runnable application checks; expand verification as the application grows. See [Deployment](DEPLOYMENT.md).

## Initial delivery and telemetry (DD011–DD012)

Deliver a conventional responsive website. PWA installability, application-managed service workers, offline caching and update management are deferred. Client-side processing is not a guarantee of offline availability. Do not add application analytics, tracking scripts, usage telemetry or external error reporting initially. Local recents remain local; provider operational logs may exist.

## Browser compatibility (DD015)

Target current stable Chrome, Edge, Firefox and Safari, including relevant mobile browsers. Use standard web APIs, detect missing capabilities and document tool-specific limitations. Avoid legacy compatibility layers without an approved need.

## Tool processing (DD018)

Select immediate processing or an explicit action per tool. Use lightweight automatic updates where suitable; require deliberate actions for heavier processing. Define triggers, validation, outputs and relevant resource limits in individual tool specifications.

The [foundation specification](FOUNDATION_SPEC.md) documents the routes, navigation, state and backup formats.

## Production responses

[Next.js headers](../next.config.ts) apply to routes, errors and static resources. Disable framework identification, sniffing, referrers, embedding, child frames, plugins, base URL changes and event-handler attributes. Restrict forms to the same origin. Disable camera, microphone, geolocation, payment and USB access. Clipboard use still depends on browser policy and user action.

Production CSP defaults to the same origin, including network connections, and permits data images. Static rendering uses inline hydration scripts and styles. Allowing inline scripts leaves an injection risk. Keep external script origins and string evaluation disabled. A stricter policy needs a separate [CSP design review](https://nextjs.org/docs/app/guides/content-security-policy) across generated documents. Development retains the structural restrictions without production resource limits. Verify HTTPS, HSTS and effective host headers separately.

The optional Cloudflare static export shares [one response-policy source](../src/lib/deployment-security.ts) with Next.js. The export generates explicit header overrides for the two capture documents and the OCR worker without weakening default document restrictions. Route IDs remain the same; the static site uses trailing-slash URLs and local assets. The separate origin has independent IndexedDB records and no automatic data synchronization. The application remains browser-local; no Worker script or remote processing is required. The mirror is deployed independently on Cloudflare Workers Static Assets; see the [deployment record](DEPLOYMENT.md#independent-static-mirror).

The refinement persistence contract uses IndexedDB version 4, preference schema 4, backup format 4 and five stores. Its forward migration adds neutral note/checklist colors, empty checklist one-off tasks and a hashtag collection store. Checklist one-off tasks remain separate from recurring tasks in the owning checklist record, and recurring resets leave one-off completion unchanged. Note accents flow through the same revision-checked draft and autosave path as note text. Saved hashtag collections use their own validated store, up to 100 collections with 500 tags each and 100 units per tag; working input, output and per-use options stay temporary. World Clock uses fixed Monday–Friday 09:00–17:00 hours in each city. Legacy customized schedule fields remain in preferences and backups for compatibility and no longer control the interface. All stores share the 10 MiB serialized payload limit and transactional revision, generation, validation and restore rules. Version 4 backups include saved collections but never unsaved hashtag input. See the current persistence contract in the foundation specification for record limits, backup and rollback behavior.

<a id="planned-batch-4-architecture"></a>

## Batch 4 architecture

The registry and shared shell include Diagnostics and fifteen Batch 4 utility routes. Processing stays local, with tool-specific triggers for expensive jobs and no new durable stores. The existing Sign PDF route retains its admission and export checks.

Under DD098-C, open Microphone Tester and Webcam Tester in separately loaded dedicated browser tabs. Keep the ordinary document's camera and microphone policies denied. Each media document permits only its required capability, requests it after user action, and stops tracks on exit. Use full document navigation when crossing permission contexts. Preserve the main tab's timer and Work Hours-to-Invoice handoff. Avoid opener access and cross-tab synchronization.

Under DD099-A, serve designated workers, WASM and model assets from the application origin. Allow WASM in the worker response policy while retaining restrictive document CSP and blocking string evaluation. Worker CSP does not establish route authorization. Preserve PDF.js useWasm false and avoid global cross-origin isolation.

Lazy-load heavy processors on the relevant route and action. Use application-managed cancellation and terminate workers when work ends. Review exact dependencies, asset licenses, sizes and browser compatibility before integration. The published production headers and application remain unchanged. The M19A development implementation is described below.

## M19A implementation

The typed registry adds Diagnostics and seven local routes. Favorites and recents continue to use registry IDs with the existing version 4 validators and storage contracts. No tool inputs or generated credentials enter persistent records.

Text comparison runs in a same-origin worker with edit, time and output limits. Secure generators use browser cryptographic randomness. Passwords with required character types are sampled uniformly from the counted valid space. Passphrases load the verified local EFF list on demand. Keyboard events are scoped to the focused test area. Web Audio signals are user-initiated, bounded and disconnected after playback. No capture permissions are requested.

## Media documents

The microphone and webcam launch routes open `/media/microphone` and `/media/webcam` in separate tabs with `noopener` and `noreferrer`. The ordinary application retains its shell and session state. Media documents use a standalone frame with ordinary document links. Route-specific response headers allow only the required capture capability and permit local blob playback or images. All other routes retain the restrictive policy.

Capture begins after Start, and switching devices stops the previous tracks. Page hiding, navigation, interruption and teardown stop capture. Audio analysis connects only to an analyser. Recording and still-image URLs remain in memory and are revoked when cleared or replaced. Browser policy support and native permission prompts require platform verification.

QR generation loads qrcode-generator on demand. Uploaded or dropped images use the browser detector where available and jsqr as a local fallback. Image processing is bounded to 12 MiB and 16 megapixels, with a maximum decoded canvas dimension of 2048 pixels. Decoded content is rendered as text. Only validated HTTP and HTTPS links can be opened explicitly. SMS uses literal SMSTO bodies. Event QR codes use compact VEVENT fragments with floating wall-clock fields, which can represent different instants in different time zones. QR content and credentials remain outside persistent storage. Device Information queries the unmasked WebGL renderer where available, falls back to the standard renderer, and releases the temporary context.

## Tool reset and navigation

The shell remounts the active route after a confirmed reset. Component teardown cancels jobs and releases resources through the existing cleanup paths. The shared Reset control lives beside the favorite button. Dedicated media documents use the same confirmation control and remount their capture workspace.

The registry groups tools in presentation order without changing the registry array. The historical Batch 3 IDs remain explicit. Navigation uses short labels while the directory keeps the full category names. Segmented selectors share capsule styles and retain native radio or tab keyboard behavior. Timer modes and shortcut command categories use individual pressed-state buttons, while image presets use individual buttons with separate name and dimension lines.

Tool reset transactions clear only the owned store or preference fields. Image Converter retains the existing format preference; its fixed encoding settings do not use saved image quality. The notes, checklist and template stores advance the existing generation when cleared. Clear All Data also clears the legacy hashtag store. Stale new-record writes are rejected, and existing records still require matching revisions. Reset notifications carry the tool ID and refresh other tabs. A failed transaction leaves the workspace and stored data intact.

## PDF compression

The compressor uses the existing PDF admission and worker paths. Structural mode rewrites the admitted document with pdf-lib object streams. Raster mode renders visible pages sequentially with PDF.js, encodes JPEGs in the browser and assembles them in the PDF worker. Both paths reopen the output, check page geometry and render bounded previews before exposing a download. Existing navigation and Content Credentials consent rules apply. All files and results remain in memory.

PDF Compressor admits and processes documents sequentially. A shared setting applies to each document. One successful output downloads directly; multiple outputs use the bounded ZIP writer. Partial batches require an explicit download of successful outputs. Source and setting changes invalidate results. The comparison control renders the active original and actual output only. Image Compressor and Image Resizer use the same control.

PDF Compressor reports completed pages during raster rendering. Inspection, structural rewriting, assembly and output validation use indeterminate progress. Cancellation and Reset use the shared job lifecycle.

## Local OCR and PDF editing

The OCR integration serves verified LSTM core variants and language files from the application origin. A native worker is created on request and terminated on completion or cancellation. Its response allows WebAssembly while the document policy remains restrictive. The worker messages follow the pinned Tesseract.js worker protocol.

Word conversion reuses PDF read-only admission and PDF.js rendering. The DOCX generator loads on demand during conversion. Editable text changes invalidate the previous output and schedule a debounced generation job without repeating extraction. PDF Editor uses the existing write admission, coordinate transforms and pdf-lib page copying. Page IDs and overlay IDs remain stable through reordering. History retains immutable source and image references within the approved budgets.

## Tool workspace and invoice draft

The shared shell selects wide tool pages from the tool registry and uses a container query against the space remaining after the sidebar. At 1,280 CSS px of workspace, eligible tools use the full width with 32 px side padding. The compact tool set, diagnostics, remaining developer tools and non-tool routes retain the existing cap. Home and navigation remain unchanged.

The invoice editor owns a debounced, separately validated draft in the version 5 IndexedDB `invoiceDraft` store. Writes compare a token inside the transaction, and tabs refresh on broadcast or focus. The draft and logo are excluded from backups. See the [storage contract](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5) for reset and recovery behavior.

## Local workspace refinements

Container queries adapt tool panels to their available space. The shared media picker retains native file input semantics and supports drop, compact replacement and multi-file append. PDF preview renders use bounded canvases and abort on unmount. Compression comparison opens the source and the exact generated output independently. No additional persistent stores or processing services are used.

## Current workspace and compatibility changes

Notes use the same safe formatter in the editor preview and read-only view. PDF compression results sit below the controls, and PDF-to-Word navigation is centered over the source preview. Font Browser and Bulk File Renamer use the centered 64rem shell cap. Image analysis places its source and results in responsive columns.

The active registry omits Caption Formatter and Hashtag Organizer. Preference loading and backup import remove only those two IDs from favorites and recents after validation. The hashtagCollections store remains in IndexedDB 5 and backup format 4. QR payloads are generated locally and remain transient.

## Version 0.6.0 application scope

The published v0.6.0 build registers 61 tools and resources across 12 categories. It adds local sales and QA utilities, phone formatting with partial bundled NANP geographic labels, image captions, file and text encryption, six text and developer utilities, and six Career & Resources entries. Résumé and cover letter drafts remain in memory in the same tab; they are not written to IndexedDB or included in application backups. The build retains IndexedDB 5, preference schema 4 and backup format 4. Application version surfaces derive from `package.json`.
