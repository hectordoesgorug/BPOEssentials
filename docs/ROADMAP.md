# Roadmap

**Status:** First-release scope approved (DD007); subsequent development sequence remains provisional. The shell, local preferences and all nine Batch 1 utilities are implemented through M6. M7 is in progress. Version 0.0.8 introduced transactional IndexedDB preferences. Development version 0.0.9 addresses reflow, keyboard focus, browser titles and preference status. Development version 0.0.10 adds local licenses, response headers and cross-engine checks. Initial appearance can still change as preferences load. Browser acceptance and release checks remain open. Use the [readiness checklist](DEPLOYMENT.md) before hosting. At M8, change the development label only for an approved public version and synchronize package and lock versions, visible version, changelog, tag and release notes. Later milestones require separate authorization.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Discovery, feature discovery, product decisions and specifications | In progress |
| 1 | Application foundation, common interface, test infrastructure and early lightweight CI (DD008) | In progress |
| 2 | Incremental utility batches, ordered by difficulty (DD002), including approved BPO-specific tools | In progress |
| 3 | Advanced utility feasibility and later batches | Planned |
| 4 | Responsive layout, accessibility, interface refinement | Planned |
| 5 | Functional, calculation, privacy, security and browser verification | Planned |
| 6 | Release readiness, documentation and authorized production deployments | Planned |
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
