# Project specification

## Career & Resources

The development directory includes four searchable reference pages and two local document builders. Reference data is bundled and updated manually. The builders use temporary inputs, live previews and local exports. They do not provide AI writing, network processing or persistent drafts. See the [feature catalog](FEATURE_CATALOG.md#career-and-resources) for coverage and export limits.

## Prepared v0.6.0 utility scope

The prepared v0.6.0 development directory contains 61 entries across 12 categories, including 17 additions since published v0.5.0. Work & Billing places the QA Scorecard after KPI Calculators and Sales & Conversion Tracker before Invoice Generator. Tool inputs and generated results remain temporary unless a documented save or export action is used. IndexedDB remains at version 5, preference schema 4 and backup format 4. See the [feature catalog](FEATURE_CATALOG.md#version-060-additions) and [file safety](FILE_SAFETY.md#local-encryption-format).

Phone Number Formatter provides country calling codes and numbering-pattern validation. The pinned English NANP dataset supports local prefix descriptions and country-specific area selection where the numbering metadata establishes an association. See the [coverage and provenance](ROADMAP.md#geographic-area-data-feasibility).

**Status:** Working draft — 2026-12-13.

## Purpose

Provide practical browser-based tools for BPO professionals, virtual assistants and remote workers through an independently designed application.

## Confirmed scope principles

- Project name: BPO Essentials.
- Independently implement practical utilities and introduce additional BPO-specific functionality.
- Initial account-free utility toolkit, with optional local persistence (DD001).
- Cloud accounts, cloud databases and synchronization are not initial requirements.
- GitHub is the source repository; Vercel is the deployment platform.
- Deliver approved tools incrementally in difficulty-based batches, deferring complex or uncertain functionality (DD002).
- Use the technology stack accepted in DD003; see [Architecture](ARCHITECTURE.md) for the selected versions.
- Use an adaptive workspace with responsive navigation, a searchable categorized directory, dedicated tool pages, favorites, recently used tools and centralized settings (DD004).
- Process user content in the browser by default, selectively persist approved data and provide centralized local data management, including manual backup and restore (DD005).
- Adopt a modern productivity design language with Light, Dark and System themes, consistent components and accessible, compact layouts (DD006).
- Complete the shared application foundation and all nine Batch 1 utilities before the first public release (DD007).
- Use preview-first deployment with explicit production approval and early lightweight CI (DD008).
- Prefer simple maintainable solutions; keep developer documentation concise, accurate and grounded in verified project state.
- License original project source and documentation under MIT; respect third-party licenses and notices (DD009).
- Use Semantic Versioning and lightweight milestone release records (DD010).
- Launch as a conventional responsive website; defer PWA and offline support (DD011).
- Do not introduce application analytics or telemetry initially (DD012).
- Use a centralized typed tool registry for navigation and discovery (DD013).
- Use versioned JSON backups with validated, confirmed full replacement of supported application data on restore (DD014).
- Target current stable Chrome, Edge, Firefox and Safari, including relevant mobile browsers (DD015).
- Use a standard searchable, categorized homepage directory without personalized homepage sections or widgets; keep favorites and recents accessible elsewhere (DD016).
- Search tool names, descriptions, categories and predefined keywords with lightweight case-insensitive registry filtering (DD017).
- Select automatic or explicit processing according to individual tool requirements (DD018).
- Provide separate Favorites and Recently Used navigation entries on desktop and mobile (DD028).
- Store preferences in one native IndexedDB record and apply each change in a read/write transaction (DD031, superseding DD029). Import valid legacy preferences once and preserve recovery options (DD032). Report pending and failed operations and guard user-requested saves during navigation (DD033).
- Develop an original logo, wordmark and favicon without a comprehensive brand system (DD030).

## Proposed audience

BPO employees, customer service representatives, virtual assistants, freelancers, remote workers, team leaders and applicants. Audience prioritization remains open.

## Requirements and success criteria

Detailed tool behavior, validated formulas, data handling, responsive layout, accessibility and browser compatibility requirements will be specified before implementation. Candidate features are not accepted requirements until approved. First-release coverage is measured against the foundation and nine Batch 1 utilities approved in DD007. Tool-specific approved scope and technical baselines are recorded in [Batch 1 specifications](BATCH_1_SPEC.md). The [Batch 2 specifications](BATCH_2_SPEC.md) cover ten additions implemented in development version 0.1.1 under DD042–DD057 and released in 0.2.0. The [Batch 3 specifications](BATCH_3_SPEC.md) cover eleven utilities implemented in 0.3.0-dev.1 under DD059–DD090. The [Batch 4 specification](BATCH_4_SPEC.md) defines fifteen approved additions under DD094–DD118, targeting 46 utilities across twelve categories. The published inventory remains 31. Shared technical baselines are recorded in [Foundation specification](FOUNDATION_SPEC.md).

## Out of initial scope

Mandatory registration, personal cloud workspaces and synchronized user records are deferred under DD001. Batches 2–4 and additional tools are not required for the first public release; Batch 1 requirements must be detailed before implementation.

## Open decisions

Batch 3 implementation and release checks follow the [roadmap](ROADMAP.md#batch-3-milestones-dd080). Batch 4 follows the [M18–M21 roadmap](ROADMAP.md#batch-4-milestones-dd118-a). Candidate dependency versions, final OCR model selection, passphrase word-list licensing and typing scoring conventions require implementation-time review. External integrations require separate approval.
