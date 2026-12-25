# Deployment

**Status:** [Production](https://bpo-essentials.vercel.app/) and the [Cloudflare mirror](https://bpo-essentials.hectordoesgorug.workers.dev/) serve v0.6.1 (61 tools and resources across 12 categories). Vercel Standard Protection covers previews and generated production URLs. Automatic production domain assignment is disabled; Vercel production deployments require explicit approval and manual promotion.

## Independent static mirror

[Cloudflare Workers Static Assets](https://bpo-essentials.hectordoesgorug.workers.dev/) is the independent secondary host on the Workers Free plan. It serves static files without a Worker script, backend, database, or dependency on Vercel. Vercel remains the primary production host. No Cloudflare Git integration, automatic publication, paid plan, or Zero Trust subscription is configured.

### Initial publication record — December 26, 2026

| Record | Value |
| --- | --- |
| Public mirror | [BPO Essentials on Cloudflare](https://bpo-essentials.hectordoesgorug.workers.dev/) |
| Source revision | [`9948304c05b31e19086d1f21992390bb5dc75c61`](https://github.com/hectordoesgorug/BPOEssentials/commit/9948304c05b31e19086d1f21992390bb5dc75c61) |
| Displayed version | v0.6.0 (mirror-specific revision; the original GitHub release tag is unchanged) |
| Cloudflare version | `007d9c28-0f1f-4fbc-a3f8-051c0e8de5b7`; 100% traffic; uploaded December 25, 2026 at 20:46:10.993 UTC (December 26 at 04:46:10.993 PHT) |
| CI | [Develop CI #171](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51840898538) passed all required checks |
| Build | Exact-commit archive, 70 application routes, eight header rules, 869 files (44,215,581 bytes before upload deduplication) |
| Hosted acceptance | HTTPS, all four focused Chromium suites, security header parity, synthetic device capture checks, and representative browser-local utilities passed |
| Routes | Production workers.dev URL enabled; preview URLs disabled; no custom domains or routes |
| Vercel | Production remains `dpl_DsWAemieFyPj7vTSKDUmuZ3W2D99` at `f2227e07328db6bc26d708c6892f7b42a33ce631` |

Private staging was omitted for the initial mirror because the Zero Trust Free activation required billing details and overage authorization. The exact revision was validated locally and explicitly approved for public publication before upload. The new account subdomain initially returned a TLS handshake error while provisioning; HTTPS succeeded at 20:47:52 UTC, followed by successful hosted acceptance. See [verification](TEST_PLAN.md#independent-static-mirror-acceptance). No previous Cloudflare version exists for rollback; disable the mirror route if the first deployment needs to be withdrawn, leaving Vercel unaffected.

### Build and inspect

- Run the usual `npm ci` and `npm run build` for Vercel. Its security policy and deployment workflow remain unchanged.
- Run `npm run build:cloudflare` from the repository root. It exports HTML, route payloads and local assets to `out/`; the post-build step generates the shared security rules as `out/_headers`, checks route/asset completeness and creates equivalent dotted route-payload aliases when Next.js emits nested payloads on Windows. Linux builds do not require those aliases.
- The [manual mirror build workflow](../.github/workflows/mirror-build.yml) builds on a pinned Node/npm toolchain and stores a short-lived artifact named with the source SHA. It has read-only permissions, no Cloudflare credentials and no deploy step. Existing required CI is unchanged. Do not upload `out/`, `.wrangler/`, credentials or test profiles to Git.
- Run the separate local browser suite against Cloudflare's local runtime. With a separately approved pinned Wrangler 4.177.0 installation, start `wrangler dev --local --ip 127.0.0.1 --port 8797` from the repository root, then run `npm run test:cloudflare`. The suite uses isolated Chromium and fake capture devices only. To use installed Chrome on Windows, set `$env:BPO_USE_SYSTEM_CHROME='1'` before running tests. Stop the local server afterward.

The tracked [Wrangler configuration](../wrangler.jsonc) has no Worker entry point or bindings and disables both the public workers.dev route and version URLs by default. For an explicitly approved public deployment, use a temporary untracked copy of that configuration with `workers_dev: true`, `preview_urls: false`, and an asset directory pointing to the exact verified `out/` build relative to the configuration file. Use the pinned Wrangler `deploy --config <temporary-config> --autoconfig=false --dry-run` first, then the same command without `--dry-run` only after publication authorization. Do not deploy the tracked disabled-route configuration to the live mirror, as that would disable public access. Keep credentials out of source and use only the account and Workers script permissions necessary for manual deployment. See [Cloudflare's static assets](https://developers.cloudflare.com/workers/static-assets/), [header handling](https://developers.cloudflare.com/workers/static-assets/headers/) and [version URL controls](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/).

### Verification and release gates

| Gate | Required evidence |
| --- | --- |
| Integration | Review the complete diff; existing required CI passes on the exact revision. Confirm the intended release version and SHA, and build a reproducible static artifact. Do not retag v0.6.0 or misidentify a modified build as its published revision. Keep Vercel's current alias unchanged. |
| Initialization | Separately authorize a free Cloudflare project. If private staging is selected, initialize only an empty or non-sensitive placeholder with every public route and version URL disabled. Verify configuration; no paid services, Git integration or credentials in source. |
| Private staging (optional) | Before exposing a private candidate, configure Cloudflare Access and verify anonymous denial and authenticated access. If this requires billing authorization, stop unless the configuration is separately approved or private staging is explicitly waived. When waived, verify the exact artifact locally before public publication and run hosted checks immediately afterward. |
| Verification | Verify the exact SHA/version and local mirror test suite before publication; run the focused hosted checks immediately after activation when private staging is waived. Check direct routes, HTTP headers including OCR and capture exceptions, fake-device permission boundaries, representative local utilities, local persistence, external request boundaries and preview URL settings. |
| Publication | Separately approve the specific version and public hostname. Activate only the verified candidate, keep preview URLs disabled unless separately protected and approved, verify HTTPS, response policies, public access and Vercel's unchanged alias. Record the deployment, immutable revision and rollback target. |

Use Cloudflare's free static asset hosting only; request limits and infrastructure behavior differ from Vercel. Browser response-policy parity does not establish identical provider-level security. Both sites have distinct browser origins: saved records, invoice drafts, settings and backups do not automatically synchronize. Supported Export/Restore backup data can move manually; excluded drafts need their own save/export workflow. Never use real client data for staging.

## Version 0.6.1 publication

Both hosts serve the same verified release revision. The existing hostnames, manual publication gates and data formats remain unchanged.

| Publication record | Value |
| --- | --- |
| Integration | [PR #27](https://github.com/hectordoesgorug/BPOEssentials/pull/27) |
| Published revision | [`3e6c83b99161ed2ccd895fa767f4f3ab9deded2c`](https://github.com/hectordoesgorug/BPOEssentials/commit/3e6c83b99161ed2ccd895fa767f4f3ab9deded2c) |
| Vercel | [`dpl_DDSxWos7w8qzBba5p7SLcjUx3QUK`](https://vercel.com/hectordoesgorug/bpo-essentials/DDSxWos7w8qzBba5p7SLcjUx3QUK), READY and manually promoted; public alias verified December 25, 2026 at approximately 22:22 UTC (December 26 at 06:22 PHT) |
| Cloudflare | Version `b3b62529-6dd8-4100-ac5b-f6c15fe48506`, 100% traffic, deployed December 25, 2026 at 22:22:19.760 UTC (December 26 at 06:22:19.760 PHT) |
| Annotated tag | `v0.6.1`, tag object `c5a6c4d3c24cb9a99351cda08add4f14492b4729`, resolves to the published revision |
| [GitHub Release v0.6.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.6.1) | ID `497783448`, published December 25, 2026 at 22:25:22 UTC (December 26 at 06:25:22 PHT) |
| CI | [Develop #172](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51849513297), [PR #173](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51851644795), [Main #174](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51854012115) all passed full checks. |
| Recovery targets | Vercel `dpl_DsWAemieFyPj7vTSKDUmuZ3W2D99`; Cloudflare version `007d9c28-0f1f-4fbc-a3f8-051c0e8de5b7` (both display v0.6.0). |

Both public homepages returned HTTP 200 with v0.6.1, 61 entries, and the five expected security response headers. Vercel preview access remained restricted. The Cloudflare exact-revision static build and all four local and hosted smoke suites passed. No new domain, Git integration or automatic mirror deployment is configured. See [release verification](TEST_PLAN.md#v061-publication-verification).

## Version 0.6.0 publication

| Publication record | Value |
| --- | --- |
| Integration | [PR #24](https://github.com/hectordoesgorug/BPOEssentials/pull/24) merged the release. |
| Published revision | [`f2227e07328db6bc26d708c6892f7b42a33ce631`](https://github.com/hectordoesgorug/BPOEssentials/commit/f2227e07328db6bc26d708c6892f7b42a33ce631) |
| Production deployment | [`dpl_DsWAemieFyPj7vTSKDUmuZ3W2D99`](https://vercel.com/hectordoesgorug/bpo-essentials/DsWAemieFyPj7vTSKDUmuZ3W2D99), promoted December 24, 2026 at 16:21:54.993 UTC (December 25 at 00:21:54.993 PHT) |
| Recovery deployment | [`dpl_EfjpiTHPpnnMbeWPqdzA4jLGNgXr`](https://vercel.com/hectordoesgorug/bpo-essentials/EfjpiTHPpnnMbeWPqdzA4jLGNgXr), retained READY as v0.5.0 |
| Annotated tag | `v0.6.0`, tag object `931ae44ff85b666f9aebb6f00a09143d056929df`, resolves to the published revision above |
| [GitHub Release v0.6.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.6.0) | ID `496360301`, published December 24, 2026 at 16:34:50 UTC (December 25 at 00:34:50 PHT) |
| [Main CI #162](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51617102057) | Passed: 378 Vitest and 1,032 Playwright tests |

CI #159 was cancelled after the `checks` job reached its 15-minute timeout. The workflow timeout was corrected from 15 to 30 minutes in [commit `7736a6561506d907391ef70ef27bf23676d3e4b9`](https://github.com/hectordoesgorug/BPOEssentials/commit/7736a6561506d907391ef70ef27bf23676d3e4b9); the required check, test steps, step timeouts and safeguards were preserved. Subsequent development CI #160, PR CI #161 and main CI #162 passed.

The public production smoke check returned HTTP 200, displayed v0.6.0 and the 61-entry, 12-category directory, and processed synthetic Word and Character Counter inputs. No sampled Playwright console or page errors were observed. Anonymous access to a generated deployment URL redirected to Vercel SSO. See [publication verification](TEST_PLAN.md#v060-publication-verification) for scope and limitations. IndexedDB 5, preference schema 4 and backup format 4 remain unchanged.

## Version 0.5.0 publication

| Publication record | Value |
| --- | --- |
| Published revision | [`39075a425a0753c1d6f7f8930176b2d1784579ff`](https://github.com/hectordoesgorug/BPOEssentials/commit/39075a425a0753c1d6f7f8930176b2d1784579ff) |
| Production deployment | [`dpl_EfjpiTHPpnnMbeWPqdzA4jLGNgXr`](https://vercel.com/hectordoesgorug/bpo-essentials/EfjpiTHPpnnMbeWPqdzA4jLGNgXr), manually promoted December 21, 2026 at 02:07:10 UTC |
| Annotated tag | `v0.5.0` through tag object `943e9263e9ffff318ea3957c311a5dadc3160020` |
| [GitHub Release v0.5.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.5.0) | ID `490610328`, published December 21, 2026 at 02:12:42 UTC |
| [Main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50709225931) | Full checks passed |

The public domain resolved to the approved READY deployment and returned HTTP 200. The site displayed v0.5.0 and 44 utilities across 11 categories. Synthetic JSON formatting and text counting passed. Sampled browser console and Vercel error logs showed no errors. See [publication verification](TEST_PLAN.md#v050-publication-verification).

Retain the v5-compatible recovery build. The v0.4.1 deployment `dpl_6f5dg5e4488RzM8PufQmMm82YsPq` cannot open an upgraded database. Keep site data intact and return to a v5-compatible build on the same origin if recovery is needed. See [IndexedDB compatibility](#indexeddb-5-compatibility).

## Version 0.4.1 publication

| Publication record | Value |
| --- | --- |
| Published revision | [`8f743deafc7fc686f30ec9d6ee1ddeae5a331c10`](https://github.com/hectordoesgorug/BPOEssentials/commit/8f743deafc7fc686f30ec9d6ee1ddeae5a331c10) |
| Production deployment | `dpl_6f5dg5e4488RzM8PufQmMm82YsPq` |
| Annotated tag | `v0.4.1` through tag object `d336208159c76e9f6f857009b856eb783e1c372e` |
| [GitHub Release v0.4.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.1) | ID `487643979`, published December 18, 2026 at 09:17:01 UTC |
| [Main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50279661904) | Passed |

The public domain resolved to this READY deployment during release verification. It is retained as the v0.4.1 deployment. See the [v0.5.0 publication record](#version-050-publication) for current production and compatibility limits.

## Version 0.5.0 preparation

The accepted 0.5.0-rc.1 revision was [`3fa426fcc808b44ad2a3e8c0f87f51d341472a36`](https://github.com/hectordoesgorug/BPOEssentials/commit/3fa426fcc808b44ad2a3e8c0f87f51d341472a36). [CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50675383944) passed and the matching protected preview was READY as `dpl_2XmGTVoD5CVaeamYuNgwyFVhaDux`.

Final version metadata and documentation were integrated through [PR #22](https://github.com/hectordoesgorug/BPOEssentials/pull/22). The staged production build passed acceptance and was manually promoted as recorded above. Subsequent documentation builds remain unpromoted.

## Version 0.4.0 publication

[PR #9](https://github.com/hectordoesgorug/BPOEssentials/pull/9) merged the release into main. The protected preview and staged production deployment passed [representative acceptance](TEST_PLAN.md#v040-release-acceptance). [Main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50172833738) passed on the merged revision. The main and develop trees matched at merge.

| Publication record | Value |
| --- | --- |
| Published revision | [`9552afa4875919fbbf9d6f8568bbd8c9e30d6f38`](https://github.com/hectordoesgorug/BPOEssentials/commit/9552afa4875919fbbf9d6f8568bbd8c9e30d6f38) |
| Production deployment | `dpl_7BLZYa9p8piV4ctW8t8CPEmZ1KsJ` |
| Annotated tag | `v0.4.0` through tag object `28ef393f0e0e2400a48909b097aef1943868c534` |
| [GitHub Release v0.4.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.0) | ID `487144469`, published December 18, 2026 at 06:58:49 PHT (December 17 at 22:58:49 UTC) |
| Retained recovery deployment | `dpl_78N2CDsPEsYRtjJQbiDcwew4CAmR` (v0.3.0) |

Manual promotion assigned the public domain to the approved deployment. Public verification returned HTTP 200 and displayed v0.4.0 with 46 utilities across twelve categories. Preview protection remains enabled and automatic production-domain assignment remains disabled. Keep later documentation builds unpromoted.

The recovery deployment remains available. Both versions use IndexedDB, preferences and backup format 4. Export a backup before recovery and keep site data intact. In-place production upgrade and rollback remain unverified. See [rollback guidance](#database-compatibility-during-rollback).

## Version 0.3.0 publication

M16 protected-preview acceptance passed according to the maintainer, who also confirmed deployment protection, disabled automatic production domain assignment and manual promotion. [CI passed on the accepted candidate](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49840400063). [PR #7](https://github.com/hectordoesgorug/BPOEssentials/pull/7) merged the release preparation into main and [main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49860728786) passed.

| Publication record | Value |
| --- | --- |
| Published commit | [`afc82a1ef808daaf779ce6907110bb2d9eac465c`](https://github.com/hectordoesgorug/BPOEssentials/commit/afc82a1ef808daaf779ce6907110bb2d9eac465c) |
| Production deployment | `dpl_78N2CDsPEsYRtjJQbiDcwew4CAmR` |
| Annotated tag | `v0.3.0` through tag object `9e37133ec4d85c04b49e5d8af47a8bd739bfc9f7` |
| [GitHub Release v0.3.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.3.0) | ID `485246795`, published December 17, 2026 at 02:11:21 PHT (December 16 at 18:11:21 UTC) |

The approved deployment was manually promoted after staged verification. It is retained as the v0.4.0 recovery target. Use synthetic records for acceptance. A preview origin has separate storage and cannot validate an in-place production upgrade. Include the [pre-upgrade backup and recovery advice](#database-compatibility-during-rollback) in release communications. Keep subsequent documentation-only deployments staged.

## Patch 0.2.1 publication

[PR #5](https://github.com/hectordoesgorug/BPOEssentials/pull/5) merged `develop` at `1b1ad9c` into `main`. Both revisions have the same committed tree. The protected preview and staged production build passed acceptance. Manual promotion assigned the public domain to the deployment below. [Public acceptance](TEST_PLAN.md#hosted-verification-and-acceptance-for-021) passed.

| Publication record | Value |
| --- | --- |
| Published commit | `6acbe25c3cfa7042714fcc5f3bbd0e78eb2e8446` |
| Production deployment | `dpl_52PwBZmgDY9eS5wzzehAUCF3d6aU` |
| Annotated tag | `v0.2.1` points to the published commit through tag object `a9c57315ff4610d4c096d48d7e20762b5a7e472a` |
| [GitHub Release v0.2.1](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.2.1) | ID `482690565`, published December 15, 2026 at 12:45:20 PHT (04:45:20 UTC) |

[Repository reconciliation](../PROGRESS.md#2026-12-15--version-021-published) completed at `c93c153`. The documentation-only build stayed unpromoted. The published commit and deployment above remain the release reference.

## Batch 2 release preparation

The 0.2.0-rc.1 [CI run](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49361940965) passed on `develop` at `8dfa6bf23610f5ef4278424342c415094f2db619`. The reported protected preview matched that revision. Authenticated access succeeded and anonymous access was denied. Production remained on v0.1.0 with automatic production domain assignment disabled. See [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) for the scope of acceptance.

## Batch 2 publication

[Pull request #3](https://github.com/hectordoesgorug/BPOEssentials/pull/3) merged `develop` at `28eb09d3e030e7a2c48b75382520da25e07f5394` into `main`. [Development CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49411222395), [PR checks](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49412835423) and [post-merge CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49413673867) passed. Both revisions have the same tracked tree.

| Publication record | Value |
| --- | --- |
| Published commit | [7193f548f29332a720ee028375acfd76ba0ab79e](https://github.com/hectordoesgorug/BPOEssentials/commit/7193f548f29332a720ee028375acfd76ba0ab79e) |
| Production deployment | `dpl_CpYP8ph2icCfGjVoaL5M6sJBEY7w` |
| Annotated tag | `v0.2.0` points to the published commit through tag object `aa26ec592276521ce536cfe5bfd28ff0c28fabca` |
| [GitHub Release v0.2.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.2.0) | ID `482435763`, published December 15, 2026 at 07:16:58 PHT |

Manual promotion assigned the production domain to this deployment. [Public acceptance](TEST_PLAN.md#final-020-verification) passed. Standard Protection covers previews and generated deployment URLs. Automatic production domain assignment remains disabled. Keep subsequent documentation builds staged and leave the published tag and domain unchanged during branch synchronization.

The hosted build succeeded with Node.js 26.15.0 and npm 11.21.3. npm warned about the difference from the pinned versions and the unknown `cache-dir` environment setting. Neither warning blocked publication. Review the setting before the next major npm upgrade.

## First public release

BPO Essentials 0.1.0 went live on December 14, 2026. The annotated tag and [GitHub Release v0.1.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.1.0) were published the same day.

[Pull request #1](https://github.com/hectordoesgorug/BPOEssentials/pull/1) merged `develop` at `d85c13d` into `main`. The published merge commit [563ad77eba3133c05cb1f88ff893e33aeb2f78c2](https://github.com/hectordoesgorug/BPOEssentials/commit/563ad77eba3133c05cb1f88ff893e33aeb2f78c2) has the same tracked contents. The annotated tag `v0.1.0` resolves to this commit.

The later documentation-only merge `c12e8c7` synchronized `main` and `develop`. Its staged deployment `dpl_485i8AnmjrWHTR3KmNFEtCYTbxge` remained unpromoted at synchronization. [Development CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49294500283), [PR checks](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49296366563), [post-merge CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49297270267) and [final synchronization](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49298509436) passed.

GitHub ruleset `Protect main` (ID `29476574`) was configured and verified under [DD040](DESIGN_DECISIONS.md#dd040--github-branch-safeguards). CI passed on [develop](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49286590966), [the pull request](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49289509937) and [main after merging](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49290160295).

The merge triggered staged production deployment `dpl_qjRJh5qs5N6E5YrM9VEZtBK1ADUc`. Manual promotion assigned the permanent domain to that exact build without rebuilding. Standard Protection remains enabled. The owner confirmed anonymous production access and protection of previews and generated deployment URLs. The sampled log inspection returned no runtime errors. No paid features were enabled.

The project API still reported `live: false` during the [public inspection](TEST_PLAN.md#public-production-inspection). The alias lookup identified the approved deployment, the deployment API reported `READY` at the published commit and the permanent domain served the application anonymously. Use the domain mapping and direct responses to verify availability.

## Hosted evidence

The Vercel Hobby project `bpo-essentials` is connected to [BPOEssentials](https://github.com/hectordoesgorug/BPOEssentials). Production tracks `main`. Automatic production domain assignment is disabled. The project API initially showed Web Analytics enabled. A second check confirmed it was disabled. The original setup recorded Speed Insights as disabled. The application has no analytics integration. A fresh Chromium visit to the production homepage showed no analytics requests. This sample does not establish how the host logs requests. See [Web Analytics setup](https://vercel.com/docs/analytics/quickstart) and [request logs](https://vercel.com/docs/logs/runtime). The dashboard requires manual promotion.

### Pre-launch preview

Before publication on 2026-12-14, all 92 uploaded source files for [the protected preview](https://bpo-essentials-zfogb0ppp-hectordoesgorug.vercel.app/) (`dpl_J5EXUv49oBgeC8NMWXvdUvM6FPd4`) matched [079f191](https://github.com/hectordoesgorug/BPOEssentials/commit/079f191fd6fd0b45225359f01a090e1f32579b8c). Owner access succeeded. Anonymous preview access was denied. An anonymous request to [the permanent domain](https://bpo-essentials.vercel.app/) returned HTTP 404 with `DEPLOYMENT_NOT_FOUND`.

The build succeeded with Node.js 26.15.0 and npm 11.21.3. Vercel selects the Node.js major version. npm warned that the build environment differed from the exact local pins of 26.13.0 and 11.20.0.

### CI history

[GitHub Actions run 49109579688](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49109579688) passed for the initial application at `41a8f0a`. [Run 49111193388](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49111193388) passed for 0.0.2 at `e4b88b0`. [Run 49113006054](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49113006054) passed for 0.0.3 at `84de8d0`. [Run 49114841386](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49114841386) passed for 0.0.4 at `0dd81acb98e9156d1a2544e2a1387e15c8eb1064`. [Run 49116780994](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49116780994) passed for 0.0.5 at `ae2893520cbb2c67951fc520d8e32e4ad59ed04e`. [Run 49145658019](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49145658019) passed for 0.0.6 at `6078ccd851271d1b5b76cfb1969dd17bac28466f`. [Run 49150526001](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49150526001) failed for 0.0.7 at `f7c5524a0a4037031a581dc63255176c8c6c9681` in the mobile appearance and backup test. [Run 49193196573](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49193196573) passed for 0.0.8 at `a8b03a17660d3e3c1c58a6834eff27a46aa5dbd1` with 170 Vitest and 192 Playwright tests. [Run 49196931952](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49196931952) passed for 0.0.9 at `dbc45ede8c90294fff5f61265850a63448a000d3` with 170 Vitest and 225 Playwright tests. [Run 49230449578](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49230449578) passed for 0.0.10 at `774196a785227c04c6035a28765c6c7a5989d948` with 170 Vitest and 231 Chromium Playwright tests. [Run 49246992854](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49246992854) passed after the navigation fix at `079f191`.

## Approved workflow

Use one Vercel project with the standard Next.js integration, the existing GitHub Actions workflow and a Vercel-provided domain. Keep hosting free. Check continued Hobby eligibility if the intended use changes. Stop for review if the intended use no longer qualifies. No paid services or custom deployment pipelines are approved. See [DD034–DD039](DESIGN_DECISIONS.md#dd034--hosting-plan).

1. Use `develop` for integration. Keep [Protect main](DESIGN_DECISIONS.md#dd040--github-branch-safeguards) enforced. Run CI and review the protected preview of the exact revision.
2. Merge into `main` by approved pull request after `checks` passes. Check CI again on the merged commit. Verify that Git triggered a protected, staged production build of that commit. Confirm the permanent domain still serves the previously approved build. Stop if either check fails.
3. Obtain explicit owner approval for the verified deployment ID, commit and version. [Promote the staged production build](https://vercel.com/docs/deployments/promoting-a-deployment) manually. Promoting a preview instead would rebuild it.
4. After promotion, verify the permanent domain serves the approved deployment and previews remain protected. Record the release and its rollback target.

The first public release requires the shared foundation and all nine Batch 1 tools (DD007). Development previews may precede publication only under appropriate access controls. Do not treat an unlisted preview URL as access protection.

### Database compatibility during rollback

Once the [Batch 2 migration](FOUNDATION_SPEC.md#batch-2-storage-and-backup) runs, rolling back production leaves each browser’s IndexedDB at version 2. The tagged 0.1.0 build reported unavailable storage in the [local rollback exercise](TEST_PLAN.md#release-candidate-verification). Returning to a compatible build on the same origin restored access. If this happens, stop editing in the older app, keep site data intact and return to a compatible build. Changes made in temporary storage will not migrate. Version 0.1.0 cannot import v2 backups. Check the recovery build against upgraded profiles before promotion. Retain a pre-upgrade v1 backup and preserve newer records in a v2 export for a compatible build. Never automatically downgrade or delete a database to recover access.

The v0.4.0 [persistence contract](FOUNDATION_SPEC.md#current-persistence-contract-indexeddb-4) uses IndexedDB v4, preference schema 4 and backup format 4. The five stores share a 10 MiB saved-data budget. Backup imports accept formats 1–4 up to 12 MiB. The [development contract](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5) adds an invoice draft store in IndexedDB 5.

Recommend exporting a v0.2.1 backup before upgrading and closing older tabs. A deployment rollback does not downgrade IndexedDB. Version 0.2.1 cannot open the upgraded database or import a v4 backup. Keep site data intact and return to a v4-compatible build on the same origin to recover migrated records. A pre-upgrade backup can restore the earlier state in a build that supports its format. Never automatically downgrade or delete the database.

## Continuous integration

The [GitHub Actions workflow](../.github/workflows/ci.yml) runs the [local checks](TEST_PLAN.md) on pushes and pull requests targeting develop or main. It has read-only repository access and no deployment step. Run checks for proposed code changes and require passing results before approved integration or publication. Keep CI separate from production release authorization.

## Versioning and releases (DD010)

Use Semantic Versioning with package.json as the application version source, a visible About or Settings version, CHANGELOG.md, vX.Y.Z tags and GitHub Releases for public milestones. Record the source revision for each deployment release. Require CI, preview verification and explicit production approval before publishing. Verify Vercel rollback support and data compatibility before each promotion. No automated release bots or downloadable artifacts are required.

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
| Application | [Protected preview acceptance](TEST_PLAN.md#protected-preview-and-device-acceptance) passed for the foundation and all nine original tools. [Candidate review](TEST_PLAN.md#owner-acceptance) covered the ten additions. | Confirm the revision and displayed version for each future promotion. |
| Privacy and accessibility | Synthetic data checks and owner review passed within the recorded scope. A saved appearance may apply after first paint. | Review provider log access and retention. Retain [DD041](DESIGN_DECISIONS.md#dd041--first-release-verification-limitations) and [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) limitations. |
| Security | Sampled preview and [public responses](TEST_PLAN.md#public-production-inspection) matched the configured policy. Inline scripts remain allowed. | Check the staged candidate before promotion and the public domain afterward. Review domain scope before changing HSTS. |
| Distribution | [Browser-hosted assessment](../THIRD_PARTY_NOTICES.md) accepted with limitations. | Reassess before distributing server binaries. |
| GitHub | DD040 verified. Release CI passed for 0.1.0, 0.2.0, 0.2.1 and 0.3.0. | Require fresh CI for subsequent revisions. |
| Production | Git-triggered staging and manual promotion verified. | Verify the recovery target and preference compatibility. Keep each new production build staged until separately approved. |

## IndexedDB 5 compatibility

Version 0.5.0 adds a separate invoice draft store in IndexedDB 5. Preference schema and backup format remain 4. Close older tabs and export existing saved records before an in-place upgrade. Invoice drafts and logos are excluded from JSON backups, so download any required invoice PDFs separately.

A local same-origin Chromium exercise upgraded the published v0.4.1 database from version 4 to 5. Returning to v0.4.1 produced `VersionError` and left the database unchanged. Returning to the v5-compatible build recovered the saved records and invoice draft. See the [verification record](TEST_PLAN.md#indexeddb-migration-and-recovery-verification).

Keep site data intact during recovery. Do not delete or downgrade the database to force an older build to open. Production-origin upgrade and rollback remain unverified.
