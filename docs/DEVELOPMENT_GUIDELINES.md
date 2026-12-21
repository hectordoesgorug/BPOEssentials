# Development guide

[AGENTS.md](../AGENTS.md) contains repository-wide development instructions. Follow it together with the [design decisions](DESIGN_DECISIONS.md), [architecture](ARCHITECTURE.md) and relevant specifications.

## Prerequisites and setup

Use Node.js **26.13.0** (see [.nvmrc](../.nvmrc)) and npm **11.20.0**, as pinned in [package.json](../package.json). From the repository root on Windows or Linux:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Stop the server with Ctrl+C. No environment file or external service is required. If PowerShell blocks `npm.ps1`, use `npm.cmd` and `npx.cmd`. The npm scripts disable Next.js telemetry without changing machine settings.

## Project layout

| Location | Purpose |
| --- | --- |
| `src/app/` | App Router pages, layouts and styles |
| `src/components/` | Shell, shared UI and tool workspaces |
| `src/lib/` | Tool logic, registry, validation and persistence |
| `tests/` | Playwright browser tests and fixtures |
| `src/` | Colocated Vitest unit tests |
| `scripts/` | Build-time PDF and OCR asset preparation |
| `assets/`, `public/` | Bundled assets and public data |
| `docs/` | Specifications, architecture, decisions and verification records |

Keep implementation simple and modular; introduce dependencies and infrastructure only when justified. See [current structure](ARCHITECTURE.md#current-structure).

## Verification commands

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run TypeScript checks |
| `npm test` | Run Vitest |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build locally |
| `npm run test:e2e` | Start the production build on port 3100 and run Playwright |

Run `npx playwright install chromium --only-shell` before the first Chromium browser test. Rebuild after application changes. See the [test plan](TEST_PLAN.md) for Linux prerequisites, browser coverage, failure cases and verification limitations. Use isolated synthetic data; follow [file and data safety](FILE_SAFETY.md).

Start with focused checks for feedback, then run the applicable required checks. Documentation-only changes require diff and link review; do not claim application tests passed when they were not run.

## CI and integration

The [CI workflow](../.github/workflows/ci.yml) runs on pushes and pull requests targeting `develop` and `main`. The protected main branch requires the `checks` status. Main integration and release validation run clean dependency installation, lint, type checking, Vitest, production build, Chromium installation and Playwright regression across desktop, tablet and mobile viewports.

Eligible pushes to `develop` and pull requests into `develop` may use the documentation lane ([DD133-A](DESIGN_DECISIONS.md#dd133-a--conservative-ci-optimization)). It compares verified revisions and checks modified allowlisted Markdown for structure, links, inbound heading references and diff whitespace. Changes to policy, licenses, workflows, unknown files, additions, renames or deletions require full validation. The workflow defaults to full checks when classification cannot establish eligibility. Failed documentation validation fails the required `checks` gate.

Run `node --test scripts/ci-shadow.test.mjs` to test the classifier and validator against isolated synthetic repositories. The validator checks repository-style inline links and ATX headings. External links require separate review. Affected browser testing and sharding remain subject to separate evaluation.

Use `develop` for development integration and protected `main` for approved production-ready changes. Follow the [preview-first workflow](DEPLOYMENT.md#approved-workflow): Git integration, release tagging and manual production promotion are separate operations. Confirm automatic production-domain assignment is disabled before promotion.

## Documentation

Write concise, accurate developer-facing documentation. Preserve technical history and verification provenance, and keep authoritative records aligned with accepted decisions. Record release changes in [CHANGELOG.md](../CHANGELOG.md), current state in [PROGRESS.md](../PROGRESS.md), decisions in [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md) and future work in [ROADMAP.md](ROADMAP.md). Report security vulnerabilities through [SECURITY.md](../SECURITY.md).
