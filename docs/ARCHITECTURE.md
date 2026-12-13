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

## Approved layout direction (DD004)

Use a shared adaptive application shell with collapsible desktop category navigation, responsive mobile navigation, a categorized searchable home directory, favorites, recently used tools, dedicated tool routes and centralized settings. Tool workspaces adapt to available viewport space. Hide unfinished tools from production navigation and discovery. Exact responsive breakpoints, mobile navigation pattern, route conventions and visual styling remain to be specified.

## Data and privacy

- Source and static references: repository, subject to licensing.
- Transient calculations: browser memory where suitable.
- Local preferences and small approved data: browser storage candidates.
- Larger structured local records: IndexedDB candidate where needed.
- External APIs and server-side functions: only when justified.
- Credentials: server-side environment variables; never commit secrets or expose private keys to the browser.
- Cloud user-record database and authentication: deferred per DD001.

Local persistence is not a cloud backup. Sensitive work or customer information must not be collected by default. Review per-tool retention, security and deletion requirements before implementation.
