# BPO Essentials — Development Instructions

## Project scope

BPO Essentials is a modular web toolkit for BPO professionals, virtual assistants and remote workers. The approved initial product is account-free, browser-first and selectively persistent. The four initial utility batches are complete in v0.4.0. Maintenance, stabilization and future additions require separately defined scope.

The approved stack is Next.js, TypeScript, React, Tailwind CSS, shadcn/ui, Lucide, Node.js LTS, npm, Vitest and Playwright. GitHub is the source repository and Vercel is the hosting platform. Exact dependency versions and source layout are established during implementation, not assumed from this document.

Read [README.md](README.md), [project specification](docs/PROJECT_SPEC.md), [design decisions](docs/DESIGN_DECISIONS.md), and relevant architecture, feature and test documentation before substantial changes. Inspect the actual repository and working tree. Report discrepancies between approved requirements and implementation rather than guessing which is authoritative.

## Core engineering rules

- **DO NOT ENGINEER BEYOND WHAT IS SPECIFIED.** Make the smallest complete change that satisfies approved acceptance criteria. Avoid speculative abstractions, redundant services, unnecessary dependencies, unrelated refactoring, cleanup and broad reformatting. Report optional improvements separately; stop when an essential prerequisite would change scope or safety.
- Keep tools modular. Separate testable calculations, transformations and validation from presentation; reuse components where meaningful.
- Use existing conventions and dependencies where practical. Explain and obtain applicable authorization for new dependencies, infrastructure or consequential architectural changes.
- Implement only approved scope. Do not introduce later-batch features, accounts, cloud storage, PWA service workers, offline caching, telemetry or external processing preemptively. Follow DD011 and DD012.
- Preserve existing behavior, unrelated changes, user data and branding. Treat uncommitted work as protected.
- Keep accessibility, responsiveness, correctness and performance in view without overengineering.

## Web architecture and interface

- Follow [architecture](docs/ARCHITECTURE.md) and the accepted design decisions. Keep browser and server responsibilities explicit; avoid unnecessary server processing.
- Keep a consistent adaptive application shell, standard categorized homepage directory, accessible navigation, dedicated tool routes and shared settings. Follow DD016 and DD028: separate Favorites and Recently Used entries in sidebar and mobile navigation; no personalized homepage sections or dashboard widgets.
- Use semantic controls, meaningful labels, keyboard interaction, visible focus, readable contrast and reduced-motion support. Preserve usability on desktop and mobile.
- Maintain Light, Dark and System themes using shared design tokens and components. Follow DD030: original logo, wordmark and favicon; review actual artwork and design tokens before adoption.
- Use the centralized typed tool registry (DD013) for discovery and navigation; keep stable IDs and routes consistent. Follow DD017: case-insensitive search of names, descriptions, categories and keywords without a separate search dependency. Do not expose unfinished tools as nonfunctional production placeholders.
- Target current stable Chrome, Edge, Firefox and Safari, including relevant mobile browsers (DD015). Detect missing capabilities; avoid speculative legacy support.
- Follow DD018: use the approved per-tool processing trigger; avoid unnecessary expensive automatic computation.
- Validate inputs and outputs at appropriate logic boundaries. Handle invalid, empty, oversized and unsupported inputs, time-zone boundaries, precision and resource failures where relevant.

## Privacy, security and data integrity

- Process user content in the browser by default. Do not transmit user inputs, uploaded files or generated content to external services without an approved exception.
- Follow DD005: persist only approved preferences and records. Do not automatically save arbitrary tool inputs, files or conversion results. Recents retain only tool identifiers and usage timestamps. Never monitor clipboard contents automatically.
- Follow DD031–DD033. Keep one authoritative IndexedDB preference record. Use localStorage only for legacy migration and confirmed cleanup. Handle unavailable storage, quota limits, schema changes and failed writes without silently losing existing records.
- Read [file and data safety](docs/FILE_SAFETY.md) for file, storage and recovery work. Treat imported backups, uploaded documents, URLs and other external inputs as untrusted. Follow DD014: versioned JSON backups, complete validation before confirmed full replacement, no merge, no transient content, and preservation of existing data on failure. Prevent injection, unsafe file handling and unintended overwrites; confirm destructive actions. Follow the foundation specification; never clear unrelated site storage.
- Never commit credentials, API keys, confidential client data or real private fixtures. Keep server secrets out of client bundles, public configuration, logs and URLs.
- Keep test data isolated. Do not modify or delete real user data without explicit authorization. Do not claim browser storage is encrypted, fully private or a cloud backup without supporting evidence.

## Testing and CI

- Use the configured npm scripts and pinned Node.js runtime; use npm ci for reproducible installation from an existing lockfile. Review dependency compatibility and licenses.
- Preserve the current GitHub Actions workflow and required `checks` gate. CI runs lint, type checking, Vitest, the production build and Chromium Playwright regression tests. Evaluate targeting separately; do not reduce required integration or release coverage.
- Run proportionate focused checks during development and the full applicable suite before reporting completion. Verify relevant failure paths, regression cases, responsive layouts, accessibility, persistence and privacy boundaries.
- Do not skip, remove or weaken valid tests merely to obtain a passing result. Do not report nonexistent scripts or unexecuted checks as successful.
- Documentation-only changes require review of the diff and relevant links; application builds or tests are not required solely because Markdown changed.
- Report actual commands and outcomes, CI status when available, failures, skips and unavailable checks. Distinguish local results, CI results, manually reported browser tests and historical evidence. Do not equate Playwright WebKit with actual Safari verification.
- CI is a validation gate, not independent authorization to publish. Keep the workflow simple and maintainable.

## Repository workflow and authorization

Before editing, inspect branch, HEAD, working-tree status, relevant files, tests and documentation. Preserve unrelated changes. Make the smallest coherent change, review the complete diff, update affected documentation and report changed files, verification, limitations and final Git state.

Follow the preview-first workflow in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Use develop for ongoing integration and main for approved production-ready code once deployment is configured. Use short-lived feature or fix branches when useful; release branches are optional.

Do not stage, commit, push, merge, rebase, reset, rewrite history, discard changes, delete protected files, install dependencies, change credentials or permissions, create tags/releases, connect deployment services, deploy or publish without explicit authorization for the relevant action. Inspection or editing approval does not grant these permissions. Check actual deployment side effects before authorized Git operations. Do not bypass CI or the production approval gate.

Follow DD010: use SemVer, maintain package.json version and CHANGELOG.md, keep the displayed version consistent with release metadata, and use vX.Y.Z tags and GitHub Releases for authorized public milestones. Do not automate publication without approval.

## Licensing

Original project source and documentation use the [MIT License](LICENSE). Review third-party dependency, font, asset and model licenses before integration; preserve required attribution and notices. Do not assume MIT overrides third-party terms.

## Documentation and project status

Maintain existing documentation rather than creating redundant status files. Use this file for repository-wide development instructions, [development guidelines](docs/DEVELOPMENT_GUIDELINES.md) for the concise contributor overview, the design-decision log for accepted requirements, [PROGRESS.md](PROGRESS.md) for current status and [CHANGELOG.md](CHANGELOG.md) for release history.

Keep [README.md](README.md) public-facing and concise; link technical contracts, limitations and verification records rather than duplicating them. Follow [SECURITY.md](SECURITY.md) for private vulnerability reporting.

Keep documents synchronized with actual behavior. Distinguish proposed, approved, implemented, verified and released work. Preserve historical findings and record material limitations or changes accurately.

## GitHub writing standards

- Write documentation, READMEs, changelogs, issues, comments, pull requests, commit messages and release notes in an authentic developer voice. Describe technical work, decisions and evidence directly.
- Keep internal collaboration names, handover numbers, session identifiers and coordination mechanics out of repository-facing prose. Do not use unnecessary third-person coordination language.
- Never invent personal actions, test execution, approvals, implementation history or first-hand observations. Preserve verification provenance.
- Preserve meaningful dates, versions, commit identifiers, checksums, test counts, limitations and historical decisions. Prefer targeted edits over stylistic rewrites unrelated to the task.
