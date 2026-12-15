# Release history

No release from `User/deployment-hardening` has been deployed to production.

## Existing baseline observed 2026-12-14 (read-only)

| Field | Value |
|---|---|
| Version/tag | Existing production baseline; no release tag observed |
| Git commit | Frontend `883ea76931858718f47db497bc8b897a374e3f17`; backend `340fa0faf0d29421fc4fd3a473b6116f165c4bb5` |
| Deployment time | Vercel production deployment created 2026-12-06; Render deployment was live by 2026-12-05 |
| Operator/reviewer | Not recorded in this audit |
| Render deployment ID | `dep-dc9t1gsipgvc739nifs0` |
| Vercel deployment ID | `1MoAa8tW8VKEFxJLS1ueYnNMEpxD` |
| TiDB migration state | TiDB Connect dialog selected PLWM-MCC branch `main`, database `church_cms`; read-only metadata returned 108 tables and 134 distinct `SequelizeMeta` names. All 132 candidate migrations are recorded. The two ledger-only filenames and matching DDL-history evidence are documented in `DATABASE-MIGRATIONS.md`; original migration sources remain unavailable. |
| Backup/recovery reference | TiDB settings showed a daily schedule with 30-day retention, but the latest listed backup expired one day after creation. Effective retention needs owner confirmation; restore was not rehearsed. |
| Configuration changes (names only) | None made |
| Required checks | Existing `main` CI run #153 passed; no production release checks were run for this audit |
| Known limitations | Render `/health/live` and `/health/ready` return 404; `MIGRATE_ON_START=true`; the GitHub production environment has no reviewer, branch restriction or separate migration credentials; the runtime DB user is cluster root; a later direct `/health` retry timed out and Render returned no matching request logs/HTTP metric samples for Dec 13–14 |
| Rollback targets | Previous Render/Vercel deployment identifiers should be re-confirmed immediately before an actual release |
| Outcome and monitoring notes | Read-only verification only; no production write or deployment |

Record one entry per approved production release:

| Field | Value |
|---|---|
| Version/tag |  |
| Git commit |  |
| Deployment time (Asia/Manila) |  |
| Operator/reviewer |  |
| Render deployment ID |  |
| Vercel deployment ID |  |
| TiDB migration state |  |
| Backup/recovery reference |  |
| Configuration changes (names only) |  |
| Required checks |  |
| Known limitations |  |
| Rollback targets |  |
| Outcome and monitoring notes |  |

## Nonproduction hardening candidate verification, 2026-12-14

| Field | Value |
|---|---|
| Candidate commit | `dac380ad0bd0fd01c55f55567485caa981757dc6` |
| Branch | `User/deployment-hardening` |
| Pull request | [#39, open draft](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) |
| GitHub CI | [Run #164 passed](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49216147832): API tests; fresh isolated migrations plus QR browser flow; frontend tests plus production build. All three jobs used Node.js 24. |
| Vercel preview | `cms-mcc` deployment `dpl_4EVQgsgkAL7jWyymhp6w68kTdsUo` is Ready at [the preview URL](https://cms-m5ox52s4p-lesters-projects-17d9e437.vercel.app/), for exact commit `dac380ad0bd0fd01c55f55567485caa981757dc6`. No production alias. |
| Preview verification | Synthetic banner plus System Admin, Finance Team, Registration Team, Ministry Leader, and Member views rendered. Finance Giving and Member substitute-request forms were canceled without submission. Dashboard-load CDP trace recorded no Render or `/api` requests. Direct `/api/unknown` returned preview-host HTTP 404 `PREVIEW_API_ROUTE_UNAVAILABLE`. Other feature-route network traces remain outstanding. |
| Secondary project caveat | The existing plwm-mcc-v2 preview dpl_2ATca8MnraeeX1deYQcAz2pATYzg completed before that project's Node.js setting changed to 24.x. |
| Production changes | None. No migration, provider setting, production alias, or deployment was changed |
| Remaining checks | Route-specific network traces for the remaining supported preview workflows; review and resolve the production and source-reconciliation blockers before release |

## Current Render read-only probe, 2026-12-14

| Field | Value |
|---|---|
| Workspace/service | PLWM / `plwm-mcc-api` |
| Deployed commit | `340fa0faf0d29421fc4fd3a473b6116f165c4bb5` |
| Health check | First request timed out at 20 seconds; retry returned HTTP 200, `status=ok`, `db=connected`, uptime about 58 seconds |
| Interpretation | Render-to-TiDB connectivity was working at the successful probe. The timeout followed by a fresh process uptime is consistent with the Free instance waking; it is not an uptime guarantee. |
| Changes | None; both requests were read-only GETs |

On 2026-12-15 the GitHub `Production` environment was restricted to the `main` branch. The policy was read back from GitHub. No production service deployment, database migration, or Render runtime configuration change was made. DB_SSL=true was verified subsequently. Separate migration credentials remain outstanding.
