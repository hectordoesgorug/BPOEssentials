# Roadmap

## Career resource coverage

The local collections contain 23 job boards, 33 software resources, 24 individual courses, six provider resources, 14 articles and 15 books. Coverage remains below the proposed targets. Supplied links that could not be checked directly are labeled in the directory. Expand after checking official sources and terms.

International PDF text coverage remains open. Standard PDF fonts cannot encode all names and scripts. Broader coverage requires a separately approved font and embedding approach. DOCX preserves Unicode in the meantime.

## Previous local additions

Sales & Conversion Tracker and QA Scorecard are under Work & Billing. Add Caption, Encrypt/Decrypt File and Phone Number Formatter are implemented locally.

The approved dependency is `libphonenumber-js@1.13.19` using its full metadata entry point. It provides parsing, national and international formatting, validity and possibility checks, country detection where determinable, and number types. Its MIT license and Google's Apache-2.0 metadata attribution require preserving applicable notices. The package has no direct dependencies. The installed max metadata is 156,693 bytes uncompressed, plus parser code. The formatter route imports it directly. The npm installation audit reported zero vulnerabilities.

Calling codes remain available for library-supported countries and territories. The application bundles a separate, pinned NANP prefix dataset.

The package is pinned in package.json and package-lock.json and included in third-party notices. See the [package documentation](https://www.npmjs.com/package/libphonenumber-js).

Before geographic data integration, the local production HTML referenced 955,597 bytes of JavaScript for the phone route and 766,885 for Unit Converter. These historical uncompressed script totals include shared application code and route components. Browser caching and transfer compression affect network cost.

## Geographic area data feasibility

The [NANPA reports](https://nanpa.com/reports/npa-reports) link to the [NPA CSV](https://reports.nanpa.com/public/npa_report.csv). This is a live report without a pinned release version. The geographic in-service report dated December 20, 2026 lists 212 as NY and 414 as WI. It identifies NANP regions and separately reports non-geographic and planned codes. It does not provide city-level descriptions. The [NANPA user agreement](https://nanpa.com/sites/default/files/2026-02/NANPA_User_Agreement.pdf) restricts redistribution and commercial use except where permitted by law or expressly authorized. Redistribution permission for the CSV has not been established.

The alternative is Google libphonenumber [v9.0.46](https://github.com/google/libphonenumber/tree/15ae408750dccae67aad8a4ecae13a014da7d3d2/resources/geocoding/en), commit `15ae408750dccae67aad8a4ecae13a014da7d3d2`. The English prefix files carry Apache-2.0 notices. Redistribution requires the license and applicable notices, including notices for any modified files. The 151 English files total 6,544,391 uncompressed bytes. They cover multiple calling codes with uneven geographic detail. Shared calling codes do not uniquely identify a country. Prefix descriptions can describe a city or a broader region and do not establish a subscriber's location.

The proposed scope for separate approval is the pinned English `resources/geocoding/en/1.txt` file only, 701,831 bytes before filtering. It contains `1212|New York, NY` and `1414|Wisconsin`. The latter does not identify Milwaukee. The file has 32,498 prefix records spanning 422 distinct three-digit NPA candidates. An exploratory mapping using the installed numbering metadata and a synthetic suffix associated candidates with the US, Canada, Bahamas, US Virgin Islands, Cayman Islands, Turks and Caicos, Guam, Dominican Republic and Jamaica. This mapping does not validate geographic status or establish complete territory coverage. Other NANP territories may have calling codes without geographic entries in this file.

The source contains 32,498 prefix records. Descriptions can vary within an NPA, so the lookup retains the most specific matching record. The Area selector excludes non-geographic and unresolved associations.

The approved Google file is bundled at the revision above. Its SHA-256 is `c19641bcd99f823989f35c546afdd9d6d1a203318819260b9d87b37be789db42`. The manual import script verifies the source bytes, serializes the prefix records and retains the source comments as a header. Copyright and license attribution are retained in the generated source and third-party notices.

Lookup validates the number and uses the longest matching prefix. Only fixed-line and mobile NANP numbers are considered. The Area selector associates candidates with a single country using validated numbering metadata. It checks a synthetic suffix and, where needed, numbers formed from source prefixes. Countries and prefixes without a reliable match remain unavailable. Prefix descriptions represent numbering metadata and can be dated or broader than a city. No runtime lookup or automatic updates occur. Review the upstream revision, coverage and notices before a manual update.

The current metadata associates 422 candidates with the US (359), Canada (56), and one each for the Bahamas, US Virgin Islands, Cayman Islands, Turks and Caicos, Guam, Dominican Republic and Jamaica. These counts describe the pinned data and validation method, not complete NANP coverage.

The finder lists distinct geographic-label and area-code pairs for the selected country. Search accepts city, region or area code and displays the first 100 matches. Prefix-level labels can describe only part of an area code. Number lookup continues to use the longest matching prefix. The finder validates seven subscriber digits for a selected NANP area or a complete national number when no area is selected. Only validated numbers can be copied in E.164 format.

The production phone page references 1,721,529 uncompressed JavaScript bytes across 13 scripts, or 456,667 bytes when each script is gzipped separately. The script containing the geographic data is 964,349 bytes uncompressed and 216,459 bytes gzipped, including other code. The generated source is 766,999 bytes and 165,113 bytes gzipped. The earlier 955,597-byte route measurement above is a historical comparison, not a controlled build comparison.

**Status:** [BPO Essentials 0.1.0](DEPLOYMENT.md#first-public-release) launched on December 14, 2026. [Version 0.2.0](DEPLOYMENT.md#batch-2-publication) shipped on December 15, 2026 with 19 utilities across seven categories. [Patch 0.2.1](../CHANGELOG.md#021--2026-12-15) followed the same day. [Version 0.3.0](DEPLOYMENT.md#version-030-publication) published on December 17 with 31 utilities across eleven categories. [Version 0.4.0](DEPLOYMENT.md#version-040-publication) published on December 18 with 46 utilities across twelve categories. M20 is complete under DD131-B and M21 publication and repository synchronization are complete. See the [recorded limitations](TEST_PLAN.md#v040-release-acceptance).

## Version 0.6.0 development

The first approved batch adds six utilities, expands Notes formatting and changes invoice layout. Local implementation and verification precede release preparation. Other candidates remain outside this batch. See the [current contracts](FEATURE_CATALOG.md#version-060-development).

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Discovery, feature discovery, product decisions and specifications | Complete for Batch 1 |
| 1 | Application foundation, common interface, test infrastructure and early lightweight CI (DD008) | Complete for Batch 1 |
| 2 | Incremental utility batches, ordered by difficulty (DD002), including approved BPO-specific tools | Batches 1–4 released |
| 3 | Advanced utility feasibility and later batches | Batch 4 specification complete under DD094–DD118 |
| 4 | Responsive layout, accessibility, interface refinement | Accepted for Batches 1 and 2 within recorded limits |
| 5 | Functional, calculation, privacy, security and browser verification | Accepted with DD041 and DD058 limitations |
| 6 | Release readiness, documentation and authorized production deployments | Versions through 0.4.1 published |
| 7 | Ongoing maintenance and future feature evaluation | In progress |

After the common application foundation, development proceeds through difficulty-based batches. The four-batch queue is in [Feature catalog](FEATURE_CATALOG.md). Release and quality checks apply to each batch; phases are not a requirement to finish every tool before publication. Implementation phases may be adjusted once feature scope is approved. Accessibility, security and testing should also be addressed during implementation, not only at final review.

## First public release (DD007)

The first public release includes the application foundation and all nine Batch 1 tools. Future batches require separate scope and approval.

SemVer milestone targets (DD010): v0.0.x foundation previews; v0.1.0 Batch 1; v0.2.0 Batch 2; v0.3.0 Batch 3; v0.4.0 onward advanced/additional utilities; v1.0.0 following a stable-release readiness review. These targets may be adjusted as scope and readiness evolve. PWA support is deferred to a separately specified milestone (DD011); it is not a first-release blocker. Application analytics and telemetry are excluded initially (DD012).

## First-release implementation milestones

| Milestone | Scope |
| --- | --- |
| M0 | Planning, specifications and readiness review |
| M1 | Project initialization, dependency configuration and early CI |
| M2 | Application shell, navigation, themes and branding |
| M3 | Preferences, favorites, recents, backup and restore |
| M4 | Word Counter, Case Converter and Text Cleaner |
| M5 | World Clock, Caption Formatter and Hashtag Organizer |
| M6 | JSON Formatter, Base64 and URL Encoder/Decoder |
| M7 | Integration testing, polishing and release readiness |
| M8 | Website, annotated tag and GitHub Release published. |

M0 through M8 are complete for Batch 1.

## Batch 2 milestones (DD054)

| Milestone | Scope | Target |
| --- | --- | --- |
| M9 | [Specification and documentation](BATCH_2_SPEC.md) | 0.1.0 |
| M10 | Storage foundation and all ten utilities | 0.1.1 |
| M11 | Integration, verification and release readiness | 0.2.0-rc.1 |
| M12 | Public release | 0.2.0 |

M9 defined the scope and M10 implemented the following work in 0.1.1. The [0.2.0-rc.1 review](TEST_PLAN.md#owner-acceptance) concluded with the limitations in [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations). M12 publication and repository synchronization are complete. Patch 0.2.1 remains live. See the [synchronization record](../PROGRESS.md#2026-12-15--version-021-published).

1. Storage and backup foundation.
2. Four Time & Scheduling utilities.
3. Two Communication utilities.
4. Three Productivity utilities.
5. Performance Metrics Calculator.
6. Shared integration across all 19 tools, including removal of the `In development` label while keeping the version visible.

These steps imply no separate releases or required commit boundaries. Follow the [approved workflow](DEPLOYMENT.md#approved-workflow) on `develop` with protected previews, required CI checks, a pull request to protected `main` and explicit approval for the exact staged deployment, revision and version before promotion.

## Batch 3 milestones (DD080)

The [Batch 3 specification](BATCH_3_SPEC.md) defines the approved scope. M14–M15 form one development milestone. M16 readiness and M17 publication are complete.

| Milestone | Scope | Target version |
| --- | --- | --- |
| M13 | Feasibility and specification | 0.2.1 |
| M14–M15 | Shared foundations and all eleven Batch 3 utilities | 0.3.0-dev.1 |
| M16 | Integration and release readiness, complete | 0.3.0-rc.1 |
| M17 | Release preparation and publication complete | 0.3.0 |

The [candidate acceptance](TEST_PLAN.md#release-preparation-and-acceptance) covers automated checks, same-origin recovery and the maintainer-reported protected-preview review. Native-browser and manual accessibility limitations were explicitly accepted. The public site serves v0.3.0.

## Batch 4 milestones (DD118-A)

The [Batch 4 specification](BATCH_4_SPEC.md) defines fifteen additions. M18 completes discovery, feasibility and specification. M19 groups share one development target and do not require separate releases.

| Milestone | Scope | Target |
| --- | --- | --- |
| M18 | Discovery, feasibility and specification, complete | 0.3.0 |
| M19A | Text Comparison, Typing Speed Test, Keyboard Shortcut Directory, Random Number Generator, Password Generator, Keyboard Tester, Speaker and Headphone Tester | 0.4.0-dev.1 |
| M19B | Device Information, Microphone Tester, Webcam Tester, QR Code Generator and Scanner | 0.4.0-dev.1 |
| M19C | Image-to-Text, PDF Compressor, PDF Editor, PDF-to-Word Converter | 0.4.0-dev.1 |
| M20 | Integration and release readiness, complete under DD131-B | 0.4.0-rc.1 |
| M21 | Publication and repository synchronization complete | 0.4.0 |

M19A–M19C and M20 are complete. Version 0.4.0 was published under DD131-B using the preview-first workflow. M21 repository synchronization is complete at `3a56573d08f3433be505d871d2814d928120edea`. See the [synchronization record](../PROGRESS.md#2026-12-18--version-040-published).

## Engineering and maintenance foundation (DD132-A)

M22 focuses on maintenance and development workflow improvements without additional utility batches or an application version increment.

| Area | Scope |
| --- | --- |
| Repository standards | Align public documentation and reconcile the release status |
| CI feasibility | Measure existing runs and evaluate affected Playwright coverage and sharding |
| CI implementation | Conditional on benchmark and routing validation; preserve the full required gate |
| Dependency and security maintenance | Assess Dependabot, CodeQL and action pinning before configuration |
| Closure | Review changes and evidence without promoting a deployment |

Product stabilization and v1.0.0 readiness remain future work. Corrections can justify a 0.4.x release; any release candidate or version increment requires separate scope and readiness review.

## Version 0.5.0 — Layout Redesign

**Status:** [Version 0.5.0](DEPLOYMENT.md#version-050-publication) is published with 44 utilities across 11 categories. Release preparation and publication are complete. No new tools were added in this release.

Use more of the available workspace on large desktops while retaining comfortable outer margins and preserving mobile and tablet behavior. Removing gutters does not mean applying zero padding across the site.

The Word Counter mockup served as a design reference for the workspace refinements.

The release refines the shared workspace and selected existing tools. Invoice drafts use separate local storage. See the [storage contract](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5) for backup and recovery limits.

## Version 0.6.0 — Feature batch planning

**Status:** Proposed final feature batch for the pre-1.0 series. Priorities guide specification; they do not commit features to shipping.

| Priority | Category | Candidate and scope |
| --- | --- | --- |
| High | Communication | **Phone Number Formatter:** format numbers, look up country and area codes, and explain how to dial from a selected origin. |
| High | Productivity | **Sales & Conversion Tracker:** record counts and calculate conversion rates with an explicit denominator such as calls or leads. |
| High | Productivity | **QA & Call/Chat Audit Scorecard:** weighted criteria, not-applicable handling, and a separate critical-fail rule. |
| Medium | Communication | **End-of-Day & Shift Handoff Generator:** copy-ready summaries of completed work, open items, blockers, and next actions. |
| Medium | Developer | **Unit Converter:** common unit families and clear conversions, without network requests once loaded. |
| Medium | File | **File Encrypt/Decrypt:** evaluate password-based, on-device processing that never overwrites the original file. Document format limits and the absence of password recovery. |

### Career & Resources

High-priority proposed category for BPO agents, virtual assistants, and freelancers. Prefer a curated reference collection over accounts or a crowdsourced directory.

- **Résumé and cover letter builder:** generate output from user-entered details, with on-device processing and no automatic saving by default.
- **Job search:** job-site directory and common interview questions.
- **On the job:** BPO, call-center, VA, and freelance terminology, plus useful tools such as CRMs; prefer free options.
- **Learning and certificates:** free courses and certificates where available. Distinguish free coursework from paid certificates.
- **Suggested reading:** prioritize freely accessible articles and add a short book list.

### Revisit deferred tools

Review the [catalog](FEATURE_CATALOG.md) and [earlier feasibility decisions](DESIGN_DECISIONS.md#dd097-a--defer-background-removal). Prototype **Background Remover** against fine edges, product photos, and complex backgrounds. Evaluate **Internet Speed Test** only after identifying a measurement endpoint, expected bandwidth use, and the privacy implications of network requests. Neither is a release requirement until feasibility is verified. Grammar Checker remains deferred; Website Palette Extractor remains discarded, and Salary and Pay Calculator remains outside the standalone backlog.

### Polish and pre-release acceptance

After feature freeze, polish About, Install guidance, and small visual details, then complete a scoped cleanup and presentation review of the repository. Install guidance does not imply PWA or offline support; that scope remains separate.

Run the final planned minor-release audit on the exact release candidate. Require full CI and tool-by-tool manual acceptance, including representative real desktop and mobile browsers, keyboard and assistive-technology workflows, data persistence and recovery, and file integrity and failure handling. Record unverified cases explicitly and complete go/no-go review before publication.

## Post-v0.3.0 — CI optimization

**Status:** [DD133-A](DESIGN_DECISIONS.md#dd133-a--conservative-ci-optimization) records the CI approach. Eligible develop pushes and pull requests into develop may use the documentation lane. Main integration and release validation retain full checks. Affected browser testing and sharding remain subject to separate evaluation.

The full CI lane runs lint, type checking, the unit test suite, a production build and Chromium Playwright regression tests across desktop, tablet and mobile viewports. Evaluate further ways to reduce feedback time without weakening release validation:

1. Inspect and compare step durations from representative slow CI runs before selecting an optimization.
2. For isolated tool-only changes on `develop`, consider running affected Playwright specifications plus a small shared smoke suite, while retaining lint, type checking, full unit tests and the production build.
3. Fall back to the full regression suite for shared navigation, storage, the PDF engine, dependency or CI configuration changes, and any change with uncertain impact.
4. Preserve full regression coverage and the existing required `checks` gate for pull requests into `main`.
5. If Playwright is the principal bottleneck, evaluate two parallel shards without reducing coverage. Compare elapsed time, total runner usage and maintenance complexity against the current baseline.
6. Avoid workflow-level path filters on the required workflow, because skipped workflows can leave required checks pending.

Prefer straightforward, maintainable test selection. Any workflow, branch protection or release-gate changes require a separate review and authorization.

## Phase 0 exit criteria

Reviewed feature inventory; approved first-release scope (DD007); settled blocking design decisions; agreed technical stack; Batch 1 tool requirements and proportionate acceptance criteria; explicit implementation authorization.

## M19B development status

At the M19B checkpoint, Device Information, Microphone Tester, Webcam Tester and QR Code Generator and Scanner were implemented. M19C was pending at that point.

### Batch 4 implementation status

All fifteen approved additions are implemented in the development inventory of 46 utilities. Integration and release readiness are complete under DD131-B. Version 0.4.0 is published.

## v0.5.0 workspace refinements

The local development scope includes responsive tool controls, compact Work Hours entry, accessible media selection and PDF workspace previews. The active inventory contains 44 tools across 11 categories after retirement of the Social Media tools. IndexedDB remains at version 5 and preference and backup formats remain at version 4. Version 0.5.0 is published. The proposed v0.6.0 feature batch requires separate approval.

Local refinements add sequential PDF compression, image batch workspaces and a shared comparison slider. Image Converter adds output-only SVG and ICO. The inventory and storage contracts remain unchanged.

The current polish also aligns PDF results and navigation, formats read-only notes, restores the Font Browser and Bulk File Renamer width limits, and reorganizes image analysis and Settings. QR generation adds SMS, vCard, events and Bitcoin content. Legacy hashtag collections remain recoverable through backups.
