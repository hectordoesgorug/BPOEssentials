# Deployment

**Status:** Version 0.1.0 is unpublished. The protected preview runs 0.0.10. Branch safeguards and Git-triggered production staging remain open.

## Hosted evidence

The Vercel Hobby project `bpo-essentials` is connected to [BPOEssentials](https://github.com/hectordoesgorug/BPOEssentials). Production tracks `main`. Automatic production domain assignment, Web Analytics and Speed Insights are disabled. The dashboard requires manual promotion.

On 2026-12-14, all 92 uploaded source files for [the protected preview](https://bpo-essentials-zfogb0ppp-hectordoesgorug.vercel.app/) (`dpl_J5EXUv49oBgeC8NMWXvdUvM6FPd4`) matched [079f191](https://github.com/hectordoesgorug/BPOEssentials/commit/079f191fd6fd0b45225359f01a090e1f32579b8c). Owner access succeeded. Anonymous preview access was denied. An anonymous request to [the permanent domain](https://bpo-essentials.vercel.app/) returned HTTP 404 with `DEPLOYMENT_NOT_FOUND`.

The build succeeded with Node.js 26.15.0 and npm 11.21.3. Vercel selects the Node.js major version. npm warned that the build environment differed from the exact local pins of 26.13.0 and 11.20.0.

### CI history

[GitHub Actions run 49109579688](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49109579688) passed for the initial application at `41a8f0a`. [Run 49111193388](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49111193388) passed for 0.0.2 at `e4b88b0`. [Run 49113006054](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49113006054) passed for 0.0.3 at `84de8d0`. [Run 49114841386](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49114841386) passed for 0.0.4 at `0dd81acb98e9156d1a2544e2a1387e15c8eb1064`. [Run 49116780994](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49116780994) passed for 0.0.5 at `ae2893520cbb2c67951fc520d8e32e4ad59ed04e`. [Run 49145658019](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49145658019) passed for 0.0.6 at `6078ccd851271d1b5b76cfb1969dd17bac28466f`. [Run 49150526001](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49150526001) failed for 0.0.7 at `f7c5524a0a4037031a581dc63255176c8c6c9681` in the mobile appearance and backup test. [Run 49193196573](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49193196573) passed for 0.0.8 at `a8b03a17660d3e3c1c58a6834eff27a46aa5dbd1` with 170 Vitest and 192 Playwright tests. [Run 49196931952](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49196931952) passed for 0.0.9 at `dbc45ede8c90294fff5f61265850a63448a000d3` with 170 Vitest and 225 Playwright tests. [Run 49230449578](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49230449578) passed for 0.0.10 at `774196a785227c04c6035a28765c6c7a5989d948` with 170 Vitest and 231 Chromium Playwright tests. [Run 49246992854](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49246992854) passed after the navigation fix at `079f191`.

## Approved workflow

Use one Vercel project with the standard Next.js integration, the existing GitHub Actions workflow and a Vercel-provided domain. Keep hosting free. Confirm continued Hobby eligibility before launch. Stop for review if the intended use no longer qualifies. No paid services or custom deployment pipelines are approved. See [DD034–DD039](DESIGN_DECISIONS.md#dd034--hosting-plan).

1. Use `develop` for integration. Configure and verify [Protect main](DESIGN_DECISIONS.md#dd040--github-branch-safeguards) before merging. Run CI and review the protected preview of the exact revision.
2. Merge into `main` by approved pull request after `checks` passes. Check CI again on the merged commit. Verify that Git triggered a protected, staged production build of that commit. Before first launch, confirm the permanent domain still serves no application content. Stop if either check fails.
3. Obtain explicit owner approval for the verified deployment ID, commit and version. [Promote the staged production build](https://vercel.com/docs/deployments/promoting-a-deployment) manually. Promoting a preview instead would rebuild it.
4. At the first authorized launch, expose only the approved production domains. Verify public access there and confirm previews still require owner authentication. Record the release and its rollback target.

The first public release requires the shared foundation and all nine Batch 1 tools (DD007). Development previews may precede publication only under appropriate access controls. Do not treat an unlisted preview URL as access protection.

## Continuous integration

The [GitHub Actions workflow](../.github/workflows/ci.yml) runs the [local checks](TEST_PLAN.md) on pushes and pull requests targeting develop or main. It has read-only repository access and no deployment step. Run checks for proposed code changes and require passing results before approved integration or publication. Keep CI separate from production release authorization.

## Versioning and releases (DD010)

Use Semantic Versioning with package.json as the application version source, a visible About or Settings version, CHANGELOG.md, vX.Y.Z tags and GitHub Releases for public milestones. Record the source revision for each deployment release. Require CI, preview verification and explicit production approval before publishing. Verify Vercel rollback support and data compatibility before production setup. No automated release bots or downloadable artifacts are required.

## Initial delivery and privacy (DD011–DD012)

Do not enable application analytics, usage telemetry or external error reporting. Review hosting logs and avoid sending user content through URLs or logs. Provider operational logs may still exist. PWA support, application-managed service workers and offline caching are deferred.

## Controlled initialization for a new project

[Vercel treats the first deployment as Production](https://vercel.com/docs/deployments/environments#first-deployment), even when targeting Preview. Avoid importing and deploying the current foundation on `main`.

1. After authorization, create an empty project without Git. Set owner-only [Vercel Authentication](https://vercel.com/docs/deployment-protection) to All Deployments. Disable automatic production domain assignment. Stop if either control cannot be verified.
2. Authorize the first protected deployment separately. Use a maintenance page only if necessary for safe initialization. Confirm anonymous visitors cannot retrieve application content through generated URLs, aliases or production domains.
3. Verify the runtime, `npm ci` and `npm run build` on a protected build. Check an authorized `develop` preview before connecting Git. Keep credentials out of the repository.
4. Check branch rules and required CI checks. Connect only this repository after approval. Confirm `main` stages production builds and ordinary pushes cannot publish them. Keep deployments manual if these controls are unavailable.

## Release checklist

| Area | Evidence | Remaining work |
| --- | --- | --- |
| Application | [Protected preview acceptance](TEST_PLAN.md#protected-preview-and-device-acceptance) passed for the foundation and all nine tools. | Verify the exact candidate and its displayed version. |
| Privacy and accessibility | Synthetic data checks and owner review passed within the recorded scope. A saved appearance may apply after first paint. | Review provider log access and retention. Keep claims within [DD041](DESIGN_DECISIONS.md#dd041--first-release-verification-limitations). |
| Security | Sampled preview responses matched the [configured policy](ARCHITECTURE.md). Inline scripts remain allowed. | Verify HTTPS, redirects, headers, error pages, assets and source maps on staged production. Review domain scope before changing HSTS. |
| Distribution | [Browser-hosted assessment](../THIRD_PARTY_NOTICES.md) accepted with limitations. | Reassess before distributing server binaries. |
| GitHub | The `checks` job passed at `079f191`. Inspection found no classic branch protection or rulesets. | Configure and verify DD040. Require fresh CI for the release revision. |
| Production | Branch tracking and manual promotion settings verified. | Verify the Git trigger, rollback authority, recovery target and preference compatibility. Obtain separate publication approval. |
