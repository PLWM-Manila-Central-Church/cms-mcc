# MCC deployment and operations

This guide records the deployment safeguards prepared on User/deployment-hardening and evidence collected on 2026-12-14. Production remains unchanged and read-only. No production migration, record change, provider setting change, or deployment was performed.

## Current status

- Deployment-hardening pull request [#39](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) is open and remains a draft.
- GitHub Actions run [#161](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49182554046) passed on code commit 20e26d2fed36973c4919572d277c191129d4db7f. API tests, fresh database migrations, QR browser flow, frontend tests, and production build passed.
- Documentation head ff44f13414e8cedf9c615ea55c3068dc324e9d3f also passed [run #162](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49187370306).
- Main branch protection is now enabled. Pull requests and up-to-date branches are required, with API tests, Fresh database migrations, and Frontend production build as required checks. Force pushes and branch deletion are blocked. The rule does not require an independent approving review, and administrator bypass remains available.
- The primary Vercel cms-mcc project has Vite, cms-frontend, npm ci, npm run build, build output, and Node.js 24 settings. Preview deployment dpl_6AqwfTALUZURDc2epkEs4CD8LBfW is Ready for the current candidate.
- The V2 project also has Node.js 24, but its existing preview for commit 20e26d2 was built before the runtime setting changed. The new primary-project preview supplies the current Node.js 24 build evidence.
- On the current primary-project preview, the synthetic banner, Finance Team dashboard and totals, Giving categories, member serving group choices, finance form, and event draft form were checked. Both forms were closed without saving. A direct /api/unknown request returned PREVIEW_API_ROUTE_UNAVAILABLE.
- Render remains on commit 340fa0faf0d29421fc4fd3a473b6116f165c4bb5. Its dashboard shows 30 deployments and the latest auto-deploy eight days ago; the free instance can sleep when idle. Its MCP connection currently requires reauthentication. The dashboard shows MIGRATE_ON_START=true, missing explicit scheduler flags, and no /health/live or /health/ready endpoints.
- TiDB production/main access remains unverified. The SQL Editor was labeled PREVIEW and had no selected database. The most recently observed backup retention was one day, with no restore rehearsal.
- The original dirty local checkout remains intact. Its 176 pending entries include 52 unique paths relative to cached GitHub main. See [SOURCE-RECONCILIATION.md](./SOURCE-RECONCILIATION.md).

The release assessment remains **Blocked** because production TiDB state and recovery, protected migration credentials, Render alignment, and full candidate preview workflows are not verified.

## Implemented candidate safeguards

- Vercel API routing sends /api requests to Render only from the canonical production host. Other hosts use synthetic browser fixtures and a fail-closed preview route.
- Vercel previews display a synthetic-data banner with role selection and reset behavior. The preview API client rejects cross-origin API calls.
- npm run config:check and npm run config:check:production report safe variable statuses without printing values.
- Production startup validates configuration, TiDB TLS, strong JWT and metrics secrets, explicit scheduler and delivery states, and MIGRATE_ON_START=false.
- Production schema changes use a manually dispatched, serialized migration workflow with typed confirmation, backup reference, and a protected production environment.
- /health preserves its existing response contract. /health/live and /health/ready provide separate process liveness and bounded database readiness checks.
- Scheduler startup is explicit. Upload middleware uses MAX_FILE_SIZE_MB as a global ceiling while retaining smaller route-specific limits.
- Backend, frontend package engines, and CI use Node.js 24.
- GitHub Actions run #161 passed on the hardening code commit. The ExcelJS production chunk remains approximately 930 kB and emits a build-size warning.
- The hardening candidate has no high or critical npm audit findings. Five moderate frontend production dependency findings remain; dependency alerts on main require separate review.

## Remaining P1 release gates

1. Reconcile and preserve all local-only revisions before selecting a final release commit. The exact-path breakdown is in SOURCE-RECONCILIATION.md.
2. Complete the remaining role/form workflows and final browser-network inspection on the primary cms-mcc preview. The exact candidate was built under Node.js 24 and selected synthetic pages and forms have been checked.
3. Reauthenticate Render MCP or use its dashboard to reconfirm runtime settings, deployment history, environment names, and the current service commit. Do not change production settings before the code release is approved.
4. Obtain an authorized read-only TiDB production/main connection and compare exact schema and migration names.
5. Verify backup retention and rehearse restoration in an isolated environment before any production schema change.
6. Configure GitHub production environment reviewers, main-only deployment restriction, and an approved migration credential path. The branch protection rule now exists, but the production environment remains unconfigured.
7. Review main's open Dependabot alerts and verify each enabled Brevo, object storage, and YouTube integration.
8. Reconcile the separate revision-acceptance worktree and its V1-only changes; it was not merged into the hardening branch.

## Service map

GitHub main runs GitHub Actions. Vercel serves the public Vite frontend; only the canonical production host forwards /api to the Render API. Render connects to TiDB and, when configured, S3-compatible storage, Brevo email, Mocean SMS, and the YouTube Data API.

## Operating rules

- Never place production credentials in examples, source, frontend bundles, or reports.
- Do not point preview or local writes at production TiDB.
- Run schema changes only through the reviewed migration procedure after verifying a recoverable backup.
- Keep database changes backward-compatible across the API rollout and rollback window.
- Do not claim a service or workflow is verified unless its result was observed in the intended environment.
- Keep pull request #39 as a draft until the remaining release gates are reviewed.

See the focused guides in this directory for local setup, deployment, migration, recovery, monitoring, and maintenance procedures.
