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
| TiDB migration state | SQL Editor was in `PREVIEW` context; earlier 134-row `SequelizeMeta` count is not production/main evidence. Exact production migration names remain unverified. |
| Backup/recovery reference | Latest observed backup succeeded 2026-12-14 02:00 Asia/Manila, with one-day retention; restore not rehearsed |
| Configuration changes (names only) | None made |
| Required checks | Existing `main` CI run #153 passed; no production release checks were run for this audit |
| Known limitations | Render `/health/live` and `/health/ready` return 404; startup migration flag is true; protected GitHub migration environment is not configured |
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
