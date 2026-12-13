# BPO Essentials

A modular web-based toolkit for BPO professionals, virtual assistants and remote workers.

**Status:** Development version 0.0.2 includes the application shell. The directory is empty. The nine planned utilities have yet to be implemented. There is no public deployment.

## Using the shell

- Search the directory at `/` by tool name, description, category or keyword. Only available tools appear.
- Use the sidebar or mobile menu to open Favorites (`/favorites`) and Recently Used (`/recent`). Both show empty states. This version doesn’t save favorites or track visits.
- Choose System, Light or Dark in Settings (`/settings`). The selection applies across pages until reload. System follows your device’s appearance.

## First release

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

Use Node.js 26.13.0 LTS (see [.nvmrc](.nvmrc)) with its bundled npm 11.20.0. From the repository root on Windows or Linux, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Stop the server with Ctrl+C. No environment file or external service is required. The npm scripts set `NEXT_TELEMETRY_DISABLED=1` for Next.js without changing machine settings.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check source and configuration with ESLint |
| `npm run typecheck` | Generate route types and run strict TypeScript checks |
| `npm test` | Run Vitest once |
| `npm run build` | Create a production build |
| `npm run start` | Serve the build locally |
| `npm run test:e2e` | Start the production build on port 3100 and run Chromium smoke tests |

Run `npx playwright install chromium --only-shell` before the first browser test and rebuild after application changes. See the [test plan](docs/TEST_PLAN.md) for Linux prerequisites and CI.

## License

Project source code and original documentation are licensed under the [MIT License](LICENSE). Third-party materials retain their respective licenses. See the [third-party notices](public/third-party-notices.txt).
