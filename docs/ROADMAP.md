# Roadmap

**Status:** [BPO Essentials 0.1.0](https://bpo-essentials.vercel.app/) launched on December 14, 2026. The [deployment record](DEPLOYMENT.md#first-public-release) identifies the published build. Batch 2 is prepared locally as 0.2.0. Publication is pending. Batches 3 and 4 remain provisional.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Discovery, feature discovery, product decisions and specifications | Complete for Batch 1 |
| 1 | Application foundation, common interface, test infrastructure and early lightweight CI (DD008) | Complete for Batch 1 |
| 2 | Incremental utility batches, ordered by difficulty (DD002), including approved BPO-specific tools | Batch 1 complete |
| 3 | Advanced utility feasibility and later batches | Planned |
| 4 | Responsive layout, accessibility, interface refinement | Accepted for Batch 1 |
| 5 | Functional, calculation, privacy, security and browser verification | Accepted with DD041 limitations for Batch 1 |
| 6 | Release readiness, documentation and authorized production deployments | Website published for Batch 1 |
| 7 | Ongoing maintenance and future feature evaluation | Planned |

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

M9 defined the scope and M10 implemented the following work in 0.1.1. The [0.2.0-rc.1 review](TEST_PLAN.md#owner-acceptance) concluded with the limitations in [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations). The final 0.2.0 revision still requires [hosted checks and publication approval](DEPLOYMENT.md#batch-2-release-preparation).

1. Storage and backup foundation.
2. Four Time & Scheduling utilities.
3. Two Communication utilities.
4. Three Productivity utilities.
5. Performance Metrics Calculator.
6. Shared integration across all 19 tools, including removal of the `In development` label while keeping the version visible.

These steps imply no separate releases or required commit boundaries. Follow the [approved workflow](DEPLOYMENT.md#approved-workflow) on `develop` with protected previews, required CI checks, a pull request to protected `main` and explicit approval for the exact staged deployment, revision and version before promotion.

## Phase 0 exit criteria

Reviewed feature inventory; approved first-release scope (DD007); settled blocking design decisions; agreed technical stack; Batch 1 tool requirements and proportionate acceptance criteria; explicit implementation authorization.
