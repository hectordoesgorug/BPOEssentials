# Deployment

**Status:** Planning only. No Vercel project or deployment is established by this repository.

## Confirmed

Vercel will host the website; GitHub is the source repository. Next.js and Node.js LTS are approved under DD003; exact runtime and build configuration remain pending. Under DD007, the first public release requires the complete shared foundation and all nine Batch 1 tools. Earlier development previews are permitted in principle; access controls and production promotion policy remain undecided.

## Proposed workflow

Local development and tests, GitHub commits, preview deployments for proposed changes, review and verification, and controlled production deployment from the designated production branch (candidate: main). Branching and promotion policies require approval before setup.

## Configuration to settle

Build command, runtime version, environment variables, project and domain names, preview protection, production release gates, rollback procedures, cost limits and optional external services.

Do not store credentials in the repository. Production and preview environments should use appropriate separate configuration when external services are introduced. Do not connect automatic production deployment until deployment policy is agreed.

A public domain, Vercel plan, database and external API integrations have not been selected.
