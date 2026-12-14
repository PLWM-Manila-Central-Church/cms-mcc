# Live service verification

Checked read-only on 2026-12-14. No provider settings, production records, or database schema were changed. Secret values and identifiable records were not included.

## Follow-up state on 2026-12-14

This follow-up supersedes earlier statements in this snapshot about main branch protection and Vercel project settings.

- GitHub main protection is enabled. Pull requests, branches up to date with main, and API tests, Fresh database migrations, and Frontend production build checks are required. Force pushes and branch deletion are blocked. An independent approval is not required, and administrator bypass remains available.
- GitHub Actions run [#161](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49182554046) passed on commit 20e26d2fed36973c4919572d277c191129d4db7f. Pull request #39 remains a draft.
- Documentation-only head ff44f13414e8cedf9c615ea55c3068dc324e9d3f passed GitHub Actions [run #162](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49187370306).
- The primary Vercel cms-mcc project now uses Vite, Node.js 24, root cms-frontend, npm ci, npm run build, and build output. Production remains on commit 883ea76. A fresh preview for commit 20e26d2 is Ready as deployment dpl_6AqwfTALUZURDc2epkEs4CD8LBfW.
- Vercel project plwm-mcc-v2 now has Node.js 24. Its Ready preview for commit 20e26d2 was built before the runtime setting changed, so it does not verify a Node.js 24 build.
- The current primary-project preview showed the synthetic banner, Finance Team totals, Giving categories, Add Member group choices, and the finance and event forms. Both forms were closed without saving. Its direct /api/unknown response was PREVIEW_API_ROUTE_UNAVAILABLE. The final browser-network check and remaining role workflows are still open.
- Render MCP currently requires reauthentication, although its logged-in dashboard remains available in the browser. The Deploys page showed 30 records and the latest auto-deploy eight days ago. The Free instance can sleep when idle; CPU and memory headroom is not exposed on this plan.

## Current state

| Service | Observed state | Operational consequence |
|---|---|---|
| GitHub `main` | `883ea76931858718f47db497bc8b897a374e3f17`; latest visible CI run passed. Main branch protection now requires pull requests, up-to-date branches, and three named checks; force pushes and deletion are blocked. | The rule does not require an independent approving review, and administrator bypass remains available. |
| GitHub `production` environment | No required reviewer, deployment branch restriction, environment secret, or environment variable was configured. Repository Actions secrets are empty. | The manual migration workflow in this branch cannot connect to TiDB until an approved credential path is configured. Do not copy Render secrets into GitHub as a convenience. |
| Render `plwm-mcc-api` | Dashboard settings confirm repository `PLWM-Manila-Central-Church/cms-mcc`, branch `main`, root `cms-api`, build `npm ci`, start `npm start`, Singapore region, Free plan, and `/health` check path. The latest successful deployment is `340fa0faf0d29421fc4fd3a473b6116f165c4bb5` (`dep-dc9t1gsipgvc739nifs0`, Dec 5, 2026). | `/health` returned HTTP 200 with database connected. `/health/live` and `/health/ready` returned 404. The settings page's current Auto-Deploy value was not readable; a Dec 5 auto-deploy event was visible. Free instances sleep when idle. |
| Vercel `cms-mcc` | Production remains Ready at `cms-mcc.vercel.app`, built from `883ea76`; preview access protection is enabled. The protected preview for hardening commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c` is Ready at [the candidate preview](https://cms-8kbk55vdj-lesters-projects-17d9e437.vercel.app/), deployment `dpl_D5Bg2ea8nqRJJbPhdUVNDcwtpsw1`. | Browser checks confirmed synthetic `/groups` and `/ministries` data, Finance Team dashboard rendering, and fail-closed `/api/unknown`. The complete preview role/form and final browser-network checks remain open. The stale `REACT_APP_API_URL` variable remains listed in all scopes. No production alias or settings changed. |
| TiDB Cloud | Active Starter cluster `PLWM-MCC`, TiDB v8.5.3, Singapore. The SQL Editor is explicitly labeled `PREVIEW`; the branch inventory shows only `mcc-local-dev`, parented to `main`, with 0 MiB row storage. The editor says “No database used.” A pre-existing, read-only verification query remains saved and was neither edited nor run. | The earlier 108-table and 134-migration-row metadata counts came from Preview context and are not evidence about production/main. Production schema and applied migration names remain unverified. |

GitHub's default-branch Dependabot list currently reports **21 open alerts: 11 high, 9 medium, and 1 low**. The hardening candidate's `npm audit` reports no high or critical findings in either dependency tree; its backend production tree has zero findings, while the frontend production tree has five moderate findings. The backend full dependency tree has 21 moderate development-dependency findings. The high alerts remain open on `main` until a reviewed dependency update is merged.

## Render configuration evidence

The following safe runtime values were inspected: `NODE_ENV=production`, `DB_SSL=true`, `MIGRATE_ON_START=true`, `EMAIL_NOTIFICATION_DELIVERY_ENABLED=false`, `SMS_DELIVERY_ENABLED=false`, and `SMS_ALLOW_ALL_OPTED_IN=false`. Secret values were left masked. The live Render settings confirm the source, branch, root directory, build/start commands, region, instance plan, and health path listed above. No dashboard settings were changed.

The deployed service lists the database, authentication, storage, Brevo, Mocean, YouTube, upload, and metrics variable names. It does not list `OUTREACH_SCHEDULER_ENABLED`, `ARCHIVE_RETENTION_ENABLED`, `INVENTORY_DUE_NOTICES_ENABLED`, `DB_CA_PATH`, or `LOG_LEVEL`. The three scheduler switches are expected by the hardening branch; add them only with the approved code rollout and an intentional job policy. The current Auto-Deploy selection was not legible in the settings UI; a historical auto-deploy event was visible for the latest successful deployment.

Render's metrics page showed plan limits of 512 MB memory and 0.15 CPU, but indicated that actual application CPU and memory metrics require a paid compute plan. Capacity headroom is therefore unverified on the current plan. The dashboard showed 477 MB outbound bandwidth for the month. The service events page showed successful deployments, most recently on 2026-12-05; no failure event was visible in the reviewed list. Application logs were not inspected, and that event view is not a complete incident-history review.

Vercel's aggregated production runtime-error view returned no errors for the last seven days. GitHub Actions run [#159](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49179508589) passed on commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c`. Earlier `main` run [#154](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49170352559) passed the API tests, fresh isolated MySQL migrations plus the QR browser flow, and frontend tests plus production build.

The earlier preview-only build of `ed50b3437f0ec441023a99b0a62c85ad7bd92d04` returned the homepage with `X-Robots-Tag: noindex, nofollow`; `/api/unknown` returned HTTP 404 with `PREVIEW_API_ROUTE_UNAVAILABLE` and `Cache-Control: no-store`. Browser network inspection on that earlier preview showed no requests to the Render API host. Its Finance Team dashboard lacked a synthetic `finance` object. That fixture was added later in the branch and the final preview now renders the Finance Team dashboard. See [PREVIEW-ENVIRONMENT.md](./PREVIEW-ENVIRONMENT.md) for checks on the current candidate.

`MIGRATE_ON_START=true` is the most urgent drift. The hardening branch requires controlled migrations and `MIGRATE_ON_START=false`, but changing the live flag before the matching code and migration procedure are released could alter current startup behavior. Resolve it in the controlled release sequence, not as an isolated dashboard edit.

## TiDB backup evidence

- The latest backup shown was `2026-12-13 18:00:30 UTC`, status Succeeded, expiring `2026-12-14 18:00:30 UTC`.
- Backup settings showed a daily cycle at `18:00 UTC` with **1-day retention**. The next backup was scheduled for `2026-12-14 18:00 UTC`.
- No restore rehearsal was observed. The listed backup proves backup completion, not recoverability.
- The cluster UI labels the SQL Editor and branch inventory `PREVIEW`; only `mcc-local-dev` is listed, parented to `main`, with 0 MiB row storage. The editor reported “No database used.”
- The editor's pre-existing auto-saved query was inspected without editing. It contains a read-only verification `SELECT`, was not run, and its counts must not be treated as production evidence.
- Queries were limited to database names, table/column/constraint metadata, and migration-history metadata. No production row-level records were exported.

## Operational record

The observed production baseline and its identifiers are captured in [RELEASE-HISTORY.md](./RELEASE-HISTORY.md). These entries record existing deployments only; they do not represent a release from this branch.

## Vercel and GitHub follow-up

1. Finish the protected preview checks: verify remaining role/form workflows and repeat browser-network inspection to confirm no request reaches Render.
2. Remove `REACT_APP_API_URL` from Vercel scopes only after the approved code is live and the preview and production routing checks pass.
3. Configure production environment approvals and a main-only deployment restriction after reviewer ownership is agreed. Main branch protection is already enabled, but it does not require an independent review.
4. Provide the migration workflow with a protected credential path. Keep database secrets in an approved secret store; do not expose them in issues, logs, or frontend builds.

## Release gate

**Blocked.** Do not run migrations or deploy the hardening branch until the TiDB production/main target and migration names are verified, backup restore is rehearsed, a protected migration path is available, and backend readiness is deployed. The final Vercel preview confirms the tested synthetic routes, Finance Team dashboard, and fail-closed API path; remaining roles, forms, and final browser-network inspection still need verification. Production remains on the current deployed versions.

PR [#39](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) remains open as a draft from `User/deployment-hardening`. CI run #161 passed on commit `20e26d2fed36973c4919572d277c191129d4db7f`. The same commit is Ready as a protected preview on both Vercel projects; the primary cms-mcc preview was built under Node.js 24 and selected synthetic forms and role routes were checked. The deployment does not promote or deploy to production.
