# Deployment

**Status:** Preview-first workflow approved (DD008). [GitHub Actions run 49109579688](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49109579688) passed for the initial application at `41a8f0a`. [Run 49111193388](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49111193388) passed for 0.0.2 at `e4b88b0`. [Run 49113006054](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49113006054) passed for 0.0.3 at `84de8d0`. [Run 49114841386](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49114841386) passed for 0.0.4 at `0dd81acb98e9156d1a2544e2a1387e15c8eb1064`. [Run 49116780994](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49116780994) passed for 0.0.5 at `ae2893520cbb2c67951fc520d8e32e4ad59ed04e`. [Run 49145658019](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49145658019) passed for 0.0.6 at `6078ccd851271d1b5b76cfb1969dd17bac28466f`. [Run 49150526001](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49150526001) failed for 0.0.7 at `f7c5524a0a4037031a581dc63255176c8c6c9681` in the mobile appearance and backup test. [Run 49193196573](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49193196573) passed for 0.0.8 at `a8b03a17660d3e3c1c58a6834eff27a46aa5dbd1` with 170 Vitest and 192 Playwright tests. [Run 49196931952](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49196931952) passed for 0.0.9 at `dbc45ede8c90294fff5f61265850a63448a000d3` with 170 Vitest and 225 Playwright tests. [Run 49230449578](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49230449578) passed for 0.0.10 at `774196a785227c04c6035a28765c6c7a5989d948` with 170 Vitest and 231 Chromium Playwright tests. Vercel is unconfigured.

## Approved workflow

Use one Vercel project with the standard Next.js integration, the existing GitHub Actions workflow and a Vercel-provided domain. Keep hosting free. Confirm the intended use qualifies for Hobby before setup. If it does not, stop for review. No paid services or custom deployment pipelines are approved. See [DD034–DD039](DESIGN_DECISIONS.md#dd034--hosting-plan).

1. After controlled initialization, use `develop` for integration. Run CI and review the protected preview of the exact revision.
2. Merge into `main` only with approval. Check CI again on the merged commit and verify its staged production deployment through the protected URL.
3. Obtain explicit owner approval for the verified deployment ID, commit and version. [Promote the staged production build](https://vercel.com/docs/deployments/promoting-a-deployment) manually. Promoting a preview instead would rebuild it.
4. At the first authorized launch, expose only the approved production domains. Verify public access there and confirm previews still require owner authentication. Record the release and its rollback target.

The first public release requires the shared foundation and all nine Batch 1 tools (DD007). Development previews may precede publication only under appropriate access controls. Do not treat an unlisted preview URL as access protection.

## Continuous integration

The [GitHub Actions workflow](../.github/workflows/ci.yml) runs the [local checks](TEST_PLAN.md) on pushes and pull requests targeting develop or main. It has read-only repository access and no deployment step. Run checks for proposed code changes and require passing results before approved integration or publication. Keep CI separate from production release authorization.

## Versioning and releases (DD010)

Use Semantic Versioning with package.json as the application version source, a visible About or Settings version, CHANGELOG.md, vX.Y.Z tags and GitHub Releases for public milestones. Record the source revision for each deployment release. Require CI, preview verification and explicit production approval before publishing. Verify Vercel rollback support and data compatibility before production setup. No automated release bots or downloadable artifacts are required.

## Initial delivery and privacy (DD011–DD012)

Do not enable application analytics, usage telemetry or external error reporting. Review hosting logs and avoid sending user content through URLs or logs. Provider operational logs may still exist. PWA support, application-managed service workers and offline caching are deferred.

## Controlled initialization

[Vercel treats the first deployment as Production](https://vercel.com/docs/deployments/environments#first-deployment), even when targeting Preview. Avoid importing and deploying the current foundation on `main`.

1. After authorization, create an empty project without Git. Set owner-only [Vercel Authentication](https://vercel.com/docs/deployment-protection) to All Deployments. Disable automatic production domain assignment. Stop if either control cannot be verified.
2. Authorize the first protected deployment separately. Use a maintenance page only if necessary for safe initialization. Confirm anonymous visitors cannot retrieve application content through generated URLs, aliases or production domains.
3. Verify the runtime, `npm ci` and `npm run build` on a protected build. Check an authorized `develop` preview before connecting Git. Keep credentials out of the repository.
4. Check branch rules and required CI checks. Connect only this repository after approval. Confirm `main` stages production builds and ordinary pushes cannot publish them. Keep deployments manual if these controls are unavailable.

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
| Hosted CI | Passed at `774196a` | Require a successful workflow for each subsequent candidate |
| Deployment controls | Approved, unconfigured | Verify protection and manual promotion before connecting Git |
| HTTPS and host response policy | Not verified | Inspect actual preview and production responses when authorized |

Confirm Hobby eligibility, log access and retention, and rollback authority before setup.

On an authorized protected preview, check TLS, redirects, duplicate or overridden headers, error pages, assets and source maps. Decide HSTS scope only after reviewing domains and subdomains. Inspect infrastructure logging for unexpected content. Rehearse rollback to a known build and verify preference compatibility before reverting. Require explicit owner review of incomplete browser coverage and a separate final production decision.
