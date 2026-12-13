# Architecture

**Status:** Preliminary proposal. No application architecture or dependency versions have been finalized.

## Confirmed constraints

GitHub source control, Vercel hosting, independently implemented tools and DD001 account-free initial operation with optional local persistence.

## Proposed stack

| Layer | Candidate |
| --- | --- |
| Framework | Next.js |
| Language | TypeScript |
| UI | React |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Icons | Lucide |
| Runtime/package management | Node.js / npm |
| Unit tests | Vitest |
| Browser tests | Playwright |

Evaluate suitability, version compatibility and alternatives before approval.

## Proposed modular structure

Shared application shell and navigation, independent tool modules, reusable UI components, pure calculation/validation logic where practical, and shared preferences/storage services only as needed. Keep browser-only and server-only responsibilities explicit.

## Data and privacy

- Source and static references: repository, subject to licensing.
- Transient calculations: browser memory where suitable.
- Local preferences and small approved data: browser storage candidates.
- Larger structured local records: IndexedDB candidate where needed.
- External APIs and server-side functions: only when justified.
- Credentials: server-side environment variables; never commit secrets or expose private keys to the browser.
- Cloud user-record database and authentication: deferred per DD001.

Local persistence is not a cloud backup. Sensitive work or customer information must not be collected by default. Review per-tool retention, security and deletion requirements before implementation.
