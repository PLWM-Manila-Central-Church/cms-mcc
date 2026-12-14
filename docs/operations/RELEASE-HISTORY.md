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

## Nonproduction candidate verification, 2026-12-14

| Field | Value |
|---|---|
| Candidate commit | 20e26d2fed36973c4919572d277c191129d4db7f |
| Documentation head | ff44f13414e8cedf9c615ea55c3068dc324e9d3f |
| Pull request | [#39, open draft](https://github.com/PLWM-Manila-Central-Church/cms-mcc/pull/39) |
| GitHub CI | [Run #161 passed](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49182554046), including API tests, fresh isolated migrations, QR browser flow, frontend tests, and production build |
| Documentation CI | [Run #162 passed](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49187370306) on the documentation head |
| Vercel preview | cms-mcc preview deployment dpl_6AqwfTALUZURDc2epkEs4CD8LBfW is Ready for the candidate commit. It was built under the updated Node.js 24 project settings. |
| Preview verification | Synthetic banner, Finance Team totals, Giving categories, member serving group choices, finance and event forms, and fail-closed /api/unknown response were checked. The forms were closed without saving. |
| Secondary project caveat | The existing plwm-mcc-v2 preview dpl_2ATca8MnraeeX1deYQcAz2pATYzg completed before that project's Node.js setting changed to 24.x. |
| Production changes | None. No migration, provider setting, production alias, or deployment was changed |
| Remaining checks | Remaining role workflows, synthetic demo persistence/reset, and final browser network inspection on the exact current primary-project preview |
