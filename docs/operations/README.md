# MCC deployment and operations

This guide records the deployment safeguards prepared on User/deployment-hardening and evidence collected on 2026-12-14. Production remains unchanged and read-only. No production migration, record change, provider setting change, or deployment was performed.

## Current status

- Deployment-hardening pull request [#39](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) is open and remains a draft.
- GitHub Actions run [#161](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49182554046) passed on code commit 20e26d2fed36973c4919572d277c191129d4db7f. API tests, fresh database migrations, QR browser flow, frontend tests, and production build passed.
- Documentation head ff44f13414e8cedf9c615ea55c3068dc324e9d3f also passed [run #162](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49187370306).
- Main branch protection is now enabled. Pull requests and up-to-date branches are required, with API tests, Fresh database migrations, and Frontend production build as required checks. Force pushes and branch deletion are blocked. The rule does not require an independent approving review, and administrator bypass remains available.
- The primary Vercel cms-mcc project has Vite, cms-frontend, npm ci, npm run build, build output, and Node.js 24 settings. Preview deployment dpl_6AqwfTALUZURDc2epkEs4CD8LBfW is Ready for the current candidate.
- The V2 project also has Node.js 24, but its existing preview for commit 20e26d2 was built before the runtime setting changed. The new primary-project preview supplies the current Node.js 24 build evidence.
- On the current primary-project preview, the synthetic banner, Finance Team dashboard and totals, Giving categories, member serving group choices, finance form, and event draft form were checked. Both forms were closed without saving. A direct /api/unknown request returned PREVIEW_API_ROUTE_UNAVAILABLE. The isolated local preview now also renders the Member portal, ministry schedule, announcements, and substitute-request history with synthetic records; its RSVP mutation stays in browser-local data. A fresh Vercel deployment of the latest candidate and final request-network review remain open.
- Render's PLWM workspace and `plwm-mcc-api` dashboard were accessible during the 2026-12-14 follow-up. The service remains on commit `340fa0faf0d29421fc4fd3a473b6116f165c4bb5`. An earlier `/health` request returned `status=ok` and `db=connected`; a later direct retry timed out. The latest Render query found no `/health` request logs or HTTP metric samples for Dec 13–14, so current availability needs a fresh check. Masked Render settings still match the PLWM-MCC TiDB `main` connection. `MIGRATE_ON_START=true`, the absent explicit scheduler flags, and missing `/health/live` and `/health/ready` remain deployment blockers or follow-up work.
- The Render application database account is the TiDB cluster `root` account. Read-only grant inspection showed global privileges including `SUPER`, user/role administration, and grant option. This is a P1 release blocker. The hardening branch now rejects this account for runtime use and requires separate migration credentials.
- TiDB `main` has 108 tables and 134 distinct `SequelizeMeta` names. All 132 release-baseline migrations are recorded; the only ledger-only names are `20261001000001-align-inventory-request-schema.js` and `20261001000002-align-member-status-history-enum.js`. Their exact source files were absent from all 13 visible GitHub branches and local checkouts. Read-only TiDB DDL job history corroborates the apparent schema intent. The inventory model declares `idx_ir_requester_status`; this hardening branch adds a forward-only idempotent migration to ensure that index on clean installs and skip DDL where it already exists. It is pending on production; no production migration ran.
- TiDB backup settings showed a daily schedule with 30-day retention, while the latest listed backup showed an expiry one day after its creation. Treat that discrepancy as unresolved until the TiDB owner confirms the effective retention. No restore rehearsal has been performed.
- The original dirty local checkout remains intact. Its 176 pending entries include 52 unique paths relative to cached GitHub main. See [SOURCE-RECONCILIATION.md](./SOURCE-RECONCILIATION.md).

The release assessment remains **Blocked** because the production database account is over-privileged, backup retention evidence conflicts, restore recovery is unrehearsed, the protected migration environment lacks separate migration credentials, local revisions remain unreconciled, and preview coverage is incomplete.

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
2. Verify the fresh Vercel preview of the latest candidate, remaining staff role workflows, and final browser-network isolation. Local Member portal preview workflows are now covered; the exact latest candidate is not yet deployed to a Vercel preview.
3. Replace the Render application's TiDB root account with a schema-scoped runtime account before releasing the hardening branch; the new configuration validator intentionally blocks the current account.
4. Review the owner-facing record for the two historical TiDB-only migration entries. Their DDL intent is corroborated by DDL history, but the original source bodies are absent. The candidate contains a new forward-only index migration; run it only after the protected migration credential, backup, and release gates are satisfied.
5. Resolve the TiDB backup retention discrepancy and rehearse restoration in an isolated environment before any production schema change.
6. Configure GitHub production environment reviewers, main-only deployment restriction, and separate `MIGRATION_DB_USER` / `MIGRATION_DB_PASSWORD` credentials. The production environment remains unconfigured.
7. Review main's open Dependabot alerts and verify each enabled Brevo, object storage, and YouTube integration.
8. Reconcile the original dirty checkout and the separate revision-acceptance worktree; neither was imported into the hardening branch.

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
