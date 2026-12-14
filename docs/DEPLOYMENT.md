# Deployment

**Status:** Preview-first workflow approved (DD008). [GitHub Actions run 49109579688](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49109579688) passed for the initial application at `41a8f0a`. [Run 49111193388](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49111193388) passed for 0.0.2 at `e4b88b0`. [Run 49113006054](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49113006054) passed for 0.0.3 at `84de8d0`. [Run 49114841386](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49114841386) passed for 0.0.4 at `0dd81acb98e9156d1a2544e2a1387e15c8eb1064`. [Run 49116780994](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49116780994) passed for 0.0.5 at `ae2893520cbb2c67951fc520d8e32e4ad59ed04e`. [Run 49145658019](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49145658019) passed for 0.0.6 at `6078ccd851271d1b5b76cfb1969dd17bac28466f`. [Run 49150526001](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49150526001) failed for 0.0.7 at `f7c5524a0a4037031a581dc63255176c8c6c9681` in the mobile appearance and backup test. [Run 49193196573](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49193196573) passed for 0.0.8 at `a8b03a17660d3e3c1c58a6834eff27a46aa5dbd1` with 170 Vitest and 192 Playwright tests. [Run 49196931952](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49196931952) passed for 0.0.9 at `dbc45ede8c90294fff5f61265850a63448a000d3` with 170 Vitest and 225 Playwright tests. Hosted verification for 0.0.10 is pending. Vercel is unconfigured.

## Approved workflow

GitHub is the source repository; Vercel will host the website. Next.js and Node.js LTS are approved under DD003.

1. Develop locally and run applicable checks.
2. Commit and push authorized changes to a non-production branch.
3. Run CI and inspect the Vercel preview.
4. Review functionality, test evidence and release readiness.
5. Merge or promote only after explicit production approval; verify the production deployment.

Use main for approved production-ready code and develop for ongoing integration. Short-lived feature and fix branches are useful when isolation is needed; release branches are optional. Do not add a separate staging environment without a demonstrated need.

The first public release requires the shared foundation and all nine Batch 1 tools (DD007). Development previews may precede publication only under appropriate access controls. Do not treat an unlisted preview URL as access protection.

## Continuous integration

The [GitHub Actions workflow](../.github/workflows/ci.yml) runs the [local checks](TEST_PLAN.md) on pushes and pull requests targeting develop or main. It has read-only repository access and no deployment step. Run checks for proposed code changes and require passing results before approved integration or publication. Keep CI separate from production release authorization.

## Versioning and releases (DD010)

Use Semantic Versioning with package.json as the application version source, a visible About or Settings version, CHANGELOG.md, vX.Y.Z tags and GitHub Releases for public milestones. Record the source revision for each deployment release. Require CI, preview verification and explicit production approval before publishing. Verify Vercel rollback support and data compatibility before production setup. No automated release bots or downloadable artifacts are required.

## Initial delivery and privacy (DD011–DD012)

Do not enable application analytics, usage telemetry or external error reporting. Review hosting logs and avoid sending user content through URLs or logs. Provider operational logs may still exist. PWA support, application-managed service workers and offline caching are deferred.

## Configuration to settle

Verify available Vercel plan features, preview access restrictions, production branch and promotion settings, GitHub branch protection availability, CI triggers, build command, runtime version, project/domain names, environment variables, rollback procedure and cost limits before enabling deployment. If automatic deployment cannot be gated appropriately, use a controlled manual production workflow. Do not connect automatic production deployment before these controls are verified.

Never store credentials in the repository. Use separate preview and production configuration when external services warrant it. No public domain, Vercel plan, database or external API integration has been selected.

## Pre-deployment review for 0.0.10

### Application

| Area | Assessment | Evidence or remaining work |
| --- | --- | --- |
| Functional completeness | Passed | All nine tools exercised locally |
| Data integrity | Passed | Transaction ordering, failed writes, legacy migration and reset protection |
| Backup compatibility | Passed | Version 1 export, validation, cancellation and confirmed replacement |
| Privacy | Passed with documented limitation | Synthetic markers absent from observed requests, saved preferences and backups. Hosting logs untested |
| Security | Passed with documented limitation | [Local response policy](ARCHITECTURE.md) and dependency review. Inline scripts remain allowed. Recheck vendored server code |
| Licensing | Blocked | Browser texts available. Resolve [server distribution questions](../THIRD_PARTY_NOTICES.md) before publication |
| Accessibility | Passed with documented limitation | Reflow, keyboard and dialog checks. Speech and OS scaling need acceptance. A saved appearance can apply after first paint |
| Desktop browsers | Passed with documented limitation | [Windows browser results](TEST_PLAN.md). Native macOS Safari outstanding |
| Mobile browsers | Blocked | No physical Android Chrome or iOS Safari acceptance |
| Performance | Passed with documented limitation | [Desktop measurements](TEST_PLAN.md). Mobile latency unknown |
| Documentation | Passed | Development status, recovery limitations, local notices and checks documented |
| Visual acceptance | Not verified | Owner review of branding, themes and responsive layouts outstanding |

### Infrastructure

| Area | Assessment | Remaining work |
| --- | --- | --- |
| Hosted CI | Not verified | Require a successful workflow for the exact candidate revision |
| Deployment controls | Deferred by approved scope | No hosting project connected. No preview or production approval verified |
| HTTPS and host response policy | Not verified | Inspect actual preview and production responses when authorized |

Before connecting a host, the owner must decide intended use and eligible Vercel plan, spending limits and alerts, preview audience, domain, log access and retention, production approver and rollback authority. Verify supported Node.js and Next.js versions, GitHub branch rules and required checks. Demonstrate that an ordinary push cannot publish without approval. Use manual promotion if needed.

On an authorized protected preview, check TLS, redirects, duplicate or overridden headers, error pages, assets and source maps. Decide HSTS scope only after reviewing domains and subdomains. Inspect infrastructure logging for unexpected content. Rehearse rollback to a known build and verify preference compatibility before reverting. Require explicit owner review of incomplete browser coverage and a separate final production decision.
