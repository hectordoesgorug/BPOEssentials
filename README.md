# BPO Essentials

A planned modular web-based toolkit for BPO professionals, virtual assistants and remote workers.

**Status:** Requirements and design planning. No working application or public deployment is available yet.

The project aims to provide independently implemented practical utilities with its own interface, branding and architecture.

The initial product will be account-free, with optional browser-local persistence. Cloud synchronization and accounts are deferred unless justified by future requirements. The first public release will include the shared application foundation and nine foundational utilities (Batch 1).

## Planning documentation

- [Project specification](docs/PROJECT_SPEC.md)
- [Design decisions](docs/DESIGN_DECISIONS.md)
- [Feature discovery](docs/FEATURE_DISCOVERY.md)
- [Feature catalog](docs/FEATURE_CATALOG.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Foundation specification](docs/FOUNDATION_SPEC.md)
- [Batch 1 tool specifications](docs/BATCH_1_SPEC.md)
- [Roadmap](docs/ROADMAP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Repository development instructions](AGENTS.md)
- [Development guidelines](docs/DEVELOPMENT_GUIDELINES.md)
- [Test plan](docs/TEST_PLAN.md)
- [Progress](PROGRESS.md)
- [Changelog](CHANGELOG.md)

## Development

GitHub is the source repository; Vercel is the intended hosting platform. The approved stack uses Next.js, TypeScript, React, Tailwind CSS, shadcn/ui, Lucide, Node.js LTS, npm, Vitest and Playwright. Exact dependency versions remain to be established during initialization.

## License

Project source code and original documentation are licensed under the [MIT License](LICENSE). Third-party materials retain their respective licenses and notices.
