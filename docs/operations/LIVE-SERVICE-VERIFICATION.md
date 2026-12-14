# Live service verification

Checked read-only on 2026-12-14. No provider settings, production records, or database schema were changed. Secret values and identifiable records were not included.

## Follow-up state on 2026-12-14

This follow-up supersedes earlier statements in this snapshot about main branch protection and Vercel project settings.

- GitHub main protection is enabled. Pull requests, branches up to date with main, and API tests, Fresh database migrations, and Frontend production build checks are required. Force pushes and branch deletion are blocked. An independent approval is not required, and administrator bypass remains available.
- GitHub Actions run [#161](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49182554046) passed on commit 20e26d2fed36973c4919572d277c191129d4db7f. Pull request #39 remains a draft.
- Documentation-only head ff44f13414e8cedf9c615ea55c3068dc324e9d3f passed GitHub Actions [run #162](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49187370306).
- The primary Vercel cms-mcc project now uses Vite, Node.js 24, root cms-frontend, npm ci, npm run build, and build output. Production remains on commit 883ea76. A fresh preview for commit 20e26d2 is Ready as deployment dpl_6AqwfTALUZURDc2epkEs4CD8LBfW.
- Vercel project plwm-mcc-v2 now has Node.js 24. Its Ready preview for commit 20e26d2 was built before the runtime setting changed, so it does not verify a Node.js 24 build.
- The current primary-project preview showed the synthetic banner, Finance Team totals, Giving categories, Add Member group choices, and the finance and event forms. Both forms were closed without saving. Its direct /api/unknown response was PREVIEW_API_ROUTE_UNAVAILABLE. Local synthetic verification now also covers the Member portal, its ministry schedule and engagement fixtures, and member substitute request contracts. The updated branch has not yet built a new Vercel preview; final browser-network inspection and remaining staff roles are still open.
- The PLWM Render workspace and service were rechecked through the authenticated Render connector. A fresh read-only request to `/health` returned HTTP 200, `status=ok`, and `db=connected`; see the follow-up evidence below.

## Current state

| Service | Observed state | Operational consequence |
|---|---|---|
| GitHub `main` | `883ea76931858718f47db497bc8b897a374e3f17`; latest visible CI run passed. Main branch protection now requires pull requests, up-to-date branches, and three named checks; force pushes and deletion are blocked. | The rule does not require an independent approving review, and administrator bypass remains available. |
| GitHub `production` environment | No required reviewer, deployment branch restriction, environment secret, or environment variable was configured. Repository Actions secrets are empty. | The manual migration workflow in this branch cannot connect to TiDB until an approved credential path is configured. Do not copy Render secrets into GitHub as a convenience. |
| Render `plwm-mcc-api` | Dashboard settings confirm repository `PLWM-Manila-Central-Church/cms-mcc`, branch `main`, root `cms-api`, build `npm ci`, start `npm start`, Singapore region, Free plan, `/health` check path, and auto-deploy `yes` when checks pass. The latest successful deployment is `340fa0faf0d29421fc4fd3a473b6116f165c4bb5` (`dep-dc9t1gsipgvc739nifs0`, Dec 5, 2026). | A fresh Dec 14 `/health` request returned HTTP 200 with `status=ok` and `db=connected`, confirming current Render-to-TiDB connectivity. `/health/live` and `/health/ready` return 404 on the deployed commit. Render still returns no matching request-log or HTTP metric samples, including after the fresh probe, so platform telemetry does not corroborate the direct check. Free instances sleep when idle. |
| Vercel `cms-mcc` | Production remains Ready at `cms-mcc.vercel.app`, built from `883ea76`; preview access protection is enabled. The protected preview for hardening commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c` is Ready at [the candidate preview](https://cms-8kbk55vdj-lesters-projects-17d9e437.vercel.app/), deployment `dpl_D5Bg2ea8nqRJJbPhdUVNDcwtpsw1`. | Browser checks confirmed synthetic `/groups` and `/ministries` data, Finance Team dashboard rendering, and fail-closed `/api/unknown`. The complete preview role/form and final browser-network checks remain open. The stale `REACT_APP_API_URL` variable remains listed in all scopes. No production alias or settings changed. |
| TiDB Cloud | Active Starter cluster `PLWM-MCC`, TiDB v8.5.3, Singapore. The TiDB connection dialog selected branch `main`; the Render `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_SSL`, and account identity matched when compared in memory. Read-only metadata queries ran against `church_cms`: 108 tables and 134 distinct `SequelizeMeta` names. | The target cluster/database is verified. The SQL Editor page carries a `PREVIEW` feature badge; the branch connection dialog itself selected `main`. The production account's global root privileges are a P1 blocker. Exact source for two ledger-only migrations remains unavailable; DDL history corroborates their schema intent. |

GitHub's default-branch Dependabot list currently reports **21 open alerts: 11 high, 9 medium, and 1 low**. The hardening candidate's `npm audit` reports no high or critical findings in either dependency tree; its backend production tree has zero findings, while the frontend production tree has five moderate findings. The backend full dependency tree has 21 moderate development-dependency findings. The high alerts remain open on `main` until a reviewed dependency update is merged.

## Render configuration evidence

The following safe runtime values were inspected: `NODE_ENV=production`, `DB_SSL=true`, `MIGRATE_ON_START=true`, `EMAIL_NOTIFICATION_DELIVERY_ENABLED=false`, `SMS_DELIVERY_ENABLED=false`, and `SMS_ALLOW_ALL_OPTED_IN=false`. Secret values were left masked. The live Render settings confirm the source, branch, root directory, build/start commands, region, instance plan, and health path listed above. No dashboard settings were changed.

The authenticated Render variable-name list includes the database, authentication, storage, Brevo, Mocean, YouTube, upload, and metrics keys. It does not list `OUTREACH_SCHEDULER_ENABLED`, `ARCHIVE_RETENTION_ENABLED`, `INVENTORY_DUE_NOTICES_ENABLED`, or `SMS_AUTOMATIC_DELIVERY_ENABLED`, all required as explicit production booleans by the hardening branch. `DB_CA_PATH` is conditional and `LOG_LEVEL` has an application default. Add the scheduler and SMS policy switches only in the approved code rollout with an intentional job/delivery policy. Render service metadata confirms auto-deploy is enabled when checks pass.

The Render dashboard showed limits of 512 MB memory and 0.15 CPU, and indicated that actual application CPU and memory metrics require a paid compute plan. A later read-only Render metrics query returned two memory samples at approximately 107 MiB and 159 MiB, but no CPU, instance-count, HTTP request-count, or latency samples. A request-log query returned no `/health` records for Dec 13–14. These different surfaces do not provide a reliable current capacity or uptime view. The dashboard showed 477 MB outbound bandwidth for the month. Service events showed successful deployments, most recently on Dec 5, 2026; no failure event was visible in the reviewed 30-day list.

Vercel's aggregated production runtime-error view returned no errors for the last seven days. GitHub Actions run [#159](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49179508589) passed on commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c`. Earlier `main` run [#154](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49170352559) passed the API tests, fresh isolated MySQL migrations plus the QR browser flow, and frontend tests plus production build.

The earlier preview-only build of `ed50b3437f0ec441023a99b0a62c85ad7bd92d04` returned the homepage with `X-Robots-Tag: noindex, nofollow`; `/api/unknown` returned HTTP 404 with `PREVIEW_API_ROUTE_UNAVAILABLE` and `Cache-Control: no-store`. Browser network inspection on that earlier preview showed no requests to the Render API host. Its Finance Team dashboard lacked a synthetic `finance` object. That fixture was added later in the branch and the final preview now renders the Finance Team dashboard. See [PREVIEW-ENVIRONMENT.md](./PREVIEW-ENVIRONMENT.md) for checks on the current candidate.

`MIGRATE_ON_START=true` is the most urgent drift. The hardening branch requires controlled migrations and `MIGRATE_ON_START=false`, but changing the live flag before the matching code and migration procedure are released could alter current startup behavior. Resolve it in the controlled release sequence, not as an isolated dashboard edit.

## TiDB backup evidence

- The latest backup shown was `2026-12-13 18:00:30 UTC`, status Succeeded, expiring `2026-12-14 18:00:30 UTC`.
- Backup settings showed a daily cycle at `00:00 UTC` with **30-day retention** and the next backup at `2026-12-15 00:00 UTC`.
- The latest listed snapshot completed at `2026-12-13 18:00:30 UTC` and expires at `2026-12-14 18:00:30 UTC`, one day later. This conflicts with the 30-day setting and requires confirmation from the TiDB owner.
- No restore rehearsal was observed. The listed backup proves completion, not recoverability.
- The connection dialog was set to branch `main`. The branch inventory also listed `mcc-local-dev`, parented to `main`, with 0 MiB row storage. The SQL editor's database picker initially showed “No database used”; the follow-up queries qualified `church_cms` explicitly.
- The migration ledger returned 134 distinct names. All 132 release-baseline migration files are present; the only ledger-only names are `20261001000001-align-inventory-request-schema.js` and `20261001000002-align-member-status-history-enum.js`. Their exact source files were not found in the candidate, dirty checkout, acceptance worktree, local Git refs, or any of the 13 visible GitHub branches.
- Read-only `information_schema.ddl_jobs` history shows job 410 adding `idx_ir_requester_status` on `(requested_by, status)`; jobs 411/412 and 476/477 changing the status-history enums; job 478 changing `members.status`; job 486 adding `inventory_requests.event_id`; and job 487 adding its FK to `events(id)` with `ON DELETE SET NULL`. TiDB returned two subjob entries for job 487, representing the same FK operation.
- A bounded follow-up query across DDL IDs 405–415 and 470–490 returned only these 10 rows. The inventory alignment ledger name is consistent with the index operation and the member-status-history ledger name with jobs 411/412. Later jobs repeat enum changes and add the inventory event link, whose checked-in migrations cover the current schema. This likely mapping remains inferential because TiDB DDL history does not preserve Sequelize filenames or full migration bodies.
- Current `members.status` is `enum('Active','Inactive')`; the status-history fields retain the five historical values; and `inventory_requests` has its context fields and request key. Checked-in `20261008000003-normalize-member-statuses.js` overlaps the final member enum state; `20261008000006-add-inventory-repair-and-context.js` overlaps `event_id` and its FK. `InventoryRequest.model.js` declares `idx_ir_requester_status`, but no earlier migration created it. The hardening candidate adds the new forward-only migration `20261214000001-ensure-inventory-requester-status-index.js` to create the index on clean installs and skip DDL when it already exists. It is pending on production and has not been executed. Preserve the original production ledger rows and index.
- Render's account matches the TiDB `root` account. `SHOW GRANTS` confirmed global privileges including `SUPER`, user and role administration, and grant option. The account identifier was not retained. Replace it with a schema-scoped runtime account and separate schema-scoped migration credentials before release.
- All database activity was read-only metadata and grant inspection. No identifiable member or finance rows were selected or exported; no schema/data changes were issued.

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
