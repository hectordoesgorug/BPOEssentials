# Roadmap

**Status:** The foundation and all nine Batch 1 utilities have passed acceptance. Version 0.1.0 is in preparation. The [release checklist](DEPLOYMENT.md) covers branch safeguards, staged production verification and publication approval. Keep the development label until public release is approved. Later batches remain provisional.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Discovery, feature discovery, product decisions and specifications | In progress |
| 1 | Application foundation, common interface, test infrastructure and early lightweight CI (DD008) | Complete for Batch 1 |
| 2 | Incremental utility batches, ordered by difficulty (DD002), including approved BPO-specific tools | In progress |
| 3 | Advanced utility feasibility and later batches | Planned |
| 4 | Responsive layout, accessibility, interface refinement | Accepted for Batch 1 |
| 5 | Functional, calculation, privacy, security and browser verification | Accepted with DD041 limitations for Batch 1 |
| 6 | Release readiness, documentation and authorized production deployments | In preparation |
| 7 | Ongoing maintenance and future feature evaluation | Planned |

After the common application foundation, development proceeds through difficulty-based batches. The provisional four-batch queue is in [Feature catalog](FEATURE_CATALOG.md). Release and quality checks apply to each batch; phases are not a requirement to finish every tool before publication. Implementation phases may be adjusted once feature scope is approved. Accessibility, security and testing should also be addressed during implementation, not only at final review.

## First public release (DD007)

The application foundation and all nine Batch 1 tools are required before the first public release. Development previews may precede public availability, subject to approved deployment controls. Subsequent batches are not release blockers.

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
| M8 | Separately authorized first public release |

Sequence is provisional; each milestone has a bounded scope and verification before proceeding. M1 does not authorize production deployment.

## Phase 0 exit criteria

Reviewed feature inventory; approved first-release scope (DD007); settled blocking design decisions; agreed technical stack; Batch 1 tool requirements and proportionate acceptance criteria; explicit implementation authorization.
