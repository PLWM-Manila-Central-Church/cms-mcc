# Live service verification

Checked read-only on 2026-12-14. No provider settings, production records, or database schema were changed. Secret values and identifiable records were not included.

## Current state

| Service | Observed state | Operational consequence |
|---|---|---|
| GitHub `main` | `883ea76931858718f47db497bc8b897a374e3f17`; latest visible CI run passed. No branch protection rule is configured. | Passing CI does not currently gate merging into `main`. |
| GitHub `production` environment | No required reviewer, deployment branch restriction, environment secret, or environment variable was configured. Repository Actions secrets are empty. | The manual migration workflow in this branch cannot connect to TiDB until an approved credential path is configured. Do not copy Render secrets into GitHub as a convenience. |
| Render `plwm-mcc-api` | Live deployment is `340fa0faf0d29421fc4fd3a473b6116f165c4bb5`, from `main`; service is Free and sleeps when idle. Its current `/health` endpoint returned HTTP 200 with database connected. | Cold starts are expected. The new `/health/live` and `/health/ready` endpoints are not deployed and returned 404, so keep the existing health check until a backend release adds them. |
| Vercel `cms-mcc` | Production deployment is Ready at `cms-mcc.vercel.app`, built from `883ea76`. Preview access protection is enabled. The project uses Node.js 24, `cms-frontend`, `npm run build`, and `build`. | The source-level synthetic preview implementation has not yet been deployed or tested in a real preview. The stale `REACT_APP_API_URL` variable remains listed in all scopes. |
| TiDB Cloud | Active Starter cluster `PLWM-MCC`, TiDB v8.5.3, Singapore. The SQL Editor returned metadata for `church_cms`: 108 base tables and 134 `SequelizeMeta` rows. The release checkout contains 132 migration files. The SQL Editor did not show its branch context; the cluster's branch list shows `mcc-local-dev` parented to `main`. | Confirm the SQL Editor targets `main` before treating these counts as production state. Then reconcile exact migration names before any migration or backend release. Counts alone do not prove that a migration is missing or that data is damaged. |

GitHub's default-branch Dependabot list currently reports **21 open alerts: 11 high, 9 medium, and 1 low**. The hardening candidate's `npm audit` reports no high or critical findings in either dependency tree; its backend production tree has zero findings, while the frontend production tree has five moderate findings. The backend full dependency tree has 21 moderate development-dependency findings. The high alerts remain open on `main` until a reviewed dependency update is merged.

## Render configuration evidence

The following safe runtime values were inspected: `NODE_ENV=production`, `DB_SSL=true`, `MIGRATE_ON_START=true`, `EMAIL_NOTIFICATION_DELIVERY_ENABLED=false`, `SMS_DELIVERY_ENABLED=false`, and `SMS_ALLOW_ALL_OPTED_IN=false`. Secret values were left masked.

The deployed service lists the database, authentication, storage, Brevo, Mocean, YouTube, upload, and metrics variable names. It does not list `OUTREACH_SCHEDULER_ENABLED`, `ARCHIVE_RETENTION_ENABLED`, `INVENTORY_DUE_NOTICES_ENABLED`, `DB_CA_PATH`, or `LOG_LEVEL`. The three scheduler switches are expected by the hardening branch; add them only with the approved code rollout and an intentional job policy.

Render's metrics page showed plan limits of 512 MB memory and 0.15 CPU, but indicated that actual application CPU and memory metrics require a paid compute plan. Capacity headroom is therefore unverified on the current plan. The dashboard showed 477 MB outbound bandwidth for the month. The service events page showed successful deployments, most recently on 2026-12-05; no failure event was visible in the reviewed list. Application logs were not inspected, and that event view is not a complete incident-history review.

Vercel's aggregated production runtime-error view returned no errors for the last seven days. GitHub Actions run [#154](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49170352559) passed on 2026-12-14 Asia/Manila: API tests, fresh isolated MySQL migrations plus the QR browser flow, and frontend tests plus production build.

A manual preview-only build of `ed50b3437f0ec441023a99b0a62c85ad7bd92d04` is available at [the protected Vercel preview](https://cms-dlg5xhoil-lesters-projects-17d9e437.vercel.app/), deployment `dpl_CpYgC7xUM77X8nKcptvQ6SGNnw7P`. It returned the homepage with `X-Robots-Tag: noindex, nofollow`; the synthetic preview banner and role selector rendered. A direct `/api/unknown` request returned HTTP 404 with `PREVIEW_API_ROUTE_UNAVAILABLE` and `Cache-Control: no-store`. Browser network inspection of the homepage and dashboard showed no requests to the Render API host. Navigating as Finance Team to `/dashboard` exposed a runtime error because the synthetic dashboard response lacked the `finance` object. The isolation checks passed, but this preview build is not suitable for acceptance until the fixture fix is rebuilt and the role workspace is verified.

`MIGRATE_ON_START=true` is the most urgent drift. The hardening branch requires controlled migrations and `MIGRATE_ON_START=false`, but changing the live flag before the matching code and migration procedure are released could alter current startup behavior. Resolve it in the controlled release sequence, not as an isolated dashboard edit.

## TiDB backup evidence

- The latest backup shown was `2026-12-13 18:00:30 UTC`, status Succeeded, expiring `2026-12-14 18:00:30 UTC`.
- The backup settings showed a daily cycle at `00:00 UTC` with 30-day retention.
- No restore rehearsal was observed. The listed backup proves backup completion, not recoverability.
- The cluster UI lists an active `mcc-local-dev` branch with parent `main` and 0 MiB row storage. The SQL Editor query context did not identify which branch it used, so confirm the target before treating the observed schema and migration counts as production evidence.
- The SQL editor's pre-existing saved draft was restored after metadata inspection. The draft query was not executed.
- Queries were limited to database names, table/column/constraint metadata, and migration-history metadata. No production row-level records were exported.

## Operational record

The observed production baseline and its identifiers are captured in [RELEASE-HISTORY.md](./RELEASE-HISTORY.md). These entries record existing deployments only; they do not represent a release from this branch.

## Vercel and GitHub follow-up

1. Deploy the preview-isolation code to a protected preview and verify that `/api` cannot reach Render and synthetic workflows remain functional.
2. Remove `REACT_APP_API_URL` from Vercel scopes only after the approved code is live and the preview and production routing checks pass.
3. Add branch protections and production environment approvals in GitHub after the release workflow and reviewer ownership are agreed.
4. Provide the migration workflow with a protected credential path. Keep database secrets in an approved secret store; do not expose them in issues, logs, or frontend builds.

## Release gate

**Blocked.** Do not run migrations or deploy the hardening branch until the TiDB query target is confirmed as `main`, migration names are compared, backup restore is rehearsed, a protected migration path is available, backend readiness is deployed, and Vercel preview isolation is verified. The production app remains on the current deployed versions.

PR [#39](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) is open as a draft from `User/deployment-hardening`. CI run #154 passed. Preview routing isolation has been exercised in Vercel, but the Finance Team workspace defect must be fixed and the updated preview checked before acceptance. The draft does not promote or deploy to production.
