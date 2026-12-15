# MCC deployment and operations

This guide records the deployment safeguards prepared on `User/deployment-hardening` and evidence collected on 2026-12-14 and 2026-12-15. No production migration, record change, Render configuration change, or production deployment was performed. The GitHub `Production` environment was restricted to `main` on 2026-12-15.

## Current status

### December 15 follow-up

Render accepted a merge of four settings with deployment disabled. Outreach, inventory notices and archive scheduling are explicitly enabled as in the blueprint. Automatic SMS is disabled. The provider listed all four keys after saving. Verify effective values at the next controlled deployment. The archive purge still requires its separate application setting. No database credential or startup migration switch changed.

The [hardening checks](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49455799216) and [V1 checks](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49455814693) passed on d8e38e4 and dbbb981. The primary Vercel preview for dbbb981 showed the same synthetic Sunday service in the teaser and agenda. The [restore check](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49458124383) restored a fresh MySQL schema into a second database, reran migrations and exercised the revision integration suite. This does not establish TiDB backup recoverability or a populated production upgrade.

Full lockfile audits found 21 moderate API findings and five moderate frontend findings, with no high or critical findings. Both CI jobs now check the high severity threshold. GitHub Production has DB_SSL=true and a main-only policy. The operator can use the single administrator procedure in DATABASE-MIGRATIONS.md once the database credentials and recovery checks are complete.

### Earlier evidence

- Deployment-hardening pull request [#39](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) is open and remains a draft.
- The initial tested hardening commit was `dac380ad0bd0fd01c55f55567485caa981757dc6` on `User/deployment-hardening`. GitHub Actions run [#164](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49216147832) passed all three jobs on Node.js 24: API tests, fresh database migrations plus QR browser flow, and frontend tests plus production build.
- Pull request [#39](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) remains a draft; no production promotion or deployment was performed.
- Main branch protection is now enabled. Pull requests and up-to-date branches are required, with API tests, Fresh database migrations, and Frontend production build as required checks. Force pushes and branch deletion are blocked. The rule does not require an independent approving review, and administrator bypass remains available.
- The GitHub `Production` environment now permits the `main` branch only. Its policy was read back through the API. No independent reviewer is configured; the active account is the only repository administrator.
- The primary Vercel `cms-mcc` project has Vite, `cms-frontend`, `npm ci`, `npm run build`, `build` output, and Node.js 24 settings. The preview for this exact commit is Ready as deployment `dpl_4EVQgsgkAL7jWyymhp6w68kTdsUo` at [the hardening preview](https://cms-m5ox52s4p-lesters-projects-17d9e437.vercel.app/). It has no production alias.
- The preview displayed the synthetic-data banner and rendered the System Admin, Finance Team, Registration Team, Ministry Leader, and Member views. Finance and member forms were inspected and canceled without submitting. Reset returned the preview to System Admin. On a fresh dashboard load, browser tracing recorded 53 network events and no request to Render or any `/api` endpoint. A direct preview `/api/unknown` request returned the fail-closed `PREVIEW_API_ROUTE_UNAVAILABLE` JSON with HTTP 404 from the preview host. Broader feature-by-feature network traces remain unverified.
- Render's PLWM workspace and `plwm-mcc-api` dashboard are accessible. The production service remains on commit `340fa0faf0d29421fc4fd3a473b6116f165c4bb5`. The first direct `/health` request timed out at 20 seconds while the free instance was waking; a second request completed with HTTP 200, `status=ok`, and `db=connected` (reported uptime about 58 seconds). This confirms Render-to-TiDB connectivity at the probe time and also shows that cold-start latency can exceed 20 seconds. Render still supplied no corresponding request-log or HTTP metric samples. The matched TiDB connection is PLWM-MCC `main`. `MIGRATE_ON_START=true`, absent explicit scheduler flags, missing `/health/live` and `/health/ready`, and the root database account remain blockers.
- The Render application database account is the TiDB cluster `root` account. Read-only grant inspection showed global privileges including `SUPER`, user/role administration, and grant option. This is a P1 release blocker. The hardening branch now rejects this account for runtime use and requires separate migration credentials.
- TiDB `main` has 108 tables and 134 distinct `SequelizeMeta` names. All 132 release-baseline migrations are recorded; the only ledger-only names are `20261001000001-align-inventory-request-schema.js` and `20261001000002-align-member-status-history-enum.js`. Their exact source files were absent from all 13 visible GitHub branches and local checkouts. Read-only TiDB DDL job history corroborates the apparent schema intent. The inventory model declares `idx_ir_requester_status`; this hardening branch adds a forward-only idempotent migration to ensure that index on clean installs and skip DDL where it already exists. It is pending on production; no production migration ran.
- TiDB backup settings showed a daily schedule with 30-day retention, while the latest listed backup showed an expiry one day after its creation. Treat that discrepancy as unresolved until the TiDB owner confirms the effective retention. No restore rehearsal has been performed.
- The original dirty local checkout remains intact. Its 176 pending entries include 52 unique paths relative to cached GitHub main. See [SOURCE-RECONCILIATION.md](./SOURCE-RECONCILIATION.md).

The release assessment remains **Blocked** because the production database account is over-privileged, backup retention evidence conflicts, restore recovery is unrehearsed, the protected migration environment lacks separate migration credentials, and preview coverage is incomplete.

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

1. Review the recorded dispositions in SOURCE-RECONCILIATION.md. The original changes are backed up and excluded from this release.
2. Finish preview isolation coverage across the remaining feature-specific routes. The exact candidate is now deployed and the dashboard-load trace plus fail-closed unknown API route were checked; no Render request appeared in that trace.
3. Replace the Render application's TiDB root account with a schema-scoped runtime account before releasing the hardening branch; the new configuration validator intentionally blocks the current account.
4. Keep the two historical TiDB-only migration entries intact. Their likely DDL mapping is documented with bounded TiDB history evidence; original source bodies remain absent. The candidate contains a new forward-only index migration; run it only after the protected migration credential, backup, and release gates are satisfied.
5. Resolve the TiDB backup retention discrepancy and rehearse restoration in an isolated environment before any production schema change.
6. Provision separate migration credentials. The sole administrator can follow the documented manual approval procedure in DATABASE-MIGRATIONS.md.
7. Review main's open Dependabot alerts and verify each enabled Brevo, object storage, and YouTube integration.
8. Review the separate V1 homepage in [PR #40](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/40).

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
