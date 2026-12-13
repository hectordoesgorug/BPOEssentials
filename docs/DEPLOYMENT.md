# Deployment

**Status:** Preview-first workflow approved (DD008). No Vercel project, CI workflow or deployment has been established.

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

Introduce a simple GitHub Actions workflow as soon as application foundation checks are runnable. Use the pinned Node.js runtime, npm ci, lint, type checking, unit tests and production build checks as applicable. Add focused Playwright smoke tests when pages exist. Run checks for proposed code changes and require passing results before approved integration or publication. Keep CI separate from production release authorization.

## Versioning and releases (DD010)

Use Semantic Versioning with package.json as the application version source, a visible About or Settings version, CHANGELOG.md, vX.Y.Z tags and GitHub Releases for public milestones. Record the source revision for each deployment release. Require CI, preview verification and explicit production approval before publishing. Verify Vercel rollback support and data compatibility before production setup. No automated release bots or downloadable artifacts are required.

## Initial delivery and privacy (DD011–DD012)

Do not enable application analytics, usage telemetry or external error reporting. Review hosting logs and avoid sending user content through URLs or logs. Provider operational logs may still exist. PWA support, application-managed service workers and offline caching are deferred.

## Configuration to settle

Verify available Vercel plan features, preview access restrictions, production branch and promotion settings, GitHub branch protection availability, CI triggers, build command, runtime version, project/domain names, environment variables, rollback procedure and cost limits before enabling deployment. If automatic deployment cannot be gated appropriately, use a controlled manual production workflow. Do not connect automatic production deployment before these controls are verified.

Never store credentials in the repository. Use separate preview and production configuration when external services warrant it. No public domain, Vercel plan, database or external API integration has been selected.
