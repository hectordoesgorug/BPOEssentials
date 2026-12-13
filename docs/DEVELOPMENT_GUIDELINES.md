# Development guidelines

## Keep the implementation simple

Implement approved requirements with the simplest maintainable approach. Reuse components where duplication is meaningful; avoid speculative abstractions, unnecessary dependencies, additional environments and infrastructure without a demonstrated need. Reassess complexity when requirements change.

## Verification and release controls

Follow the preview-first workflow in [Deployment](DEPLOYMENT.md). Introduce CI with runnable foundation checks, then expand coverage as new functionality warrants it. Record actual verification results and limitations. Do not conflate implementation, testing, integration and publication.

## Documentation

Use concise, neutral developer-facing language. Record requirements, decisions, implementation details, limitations and evidence where they are useful. Avoid internal coordination labels, handover mechanics, invented first-hand accounts and repetitive status prose. Keep authoritative planning documents aligned with accepted decisions; distinguish planned, implemented, verified and released work.
