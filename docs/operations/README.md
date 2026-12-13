# MCC deployment and operations

This guide describes the deployment safeguards prepared on `User/deployment-hardening`. The live production service checks are recorded in [LIVE-SERVICE-VERIFICATION.md](./LIVE-SERVICE-VERIFICATION.md). No production migration, record change, provider setting change, or deployment was performed.

## Current implementation

- The Vercel project configuration declares the Vite framework, `npm ci`, `npm run build`, and the `build` output directory.
- Only `cms-mcc.vercel.app` rewrites `/api/*` to the Render API. Other hosts use browser-local synthetic fixtures; an unhandled preview API call returns a non-cacheable 404.
- Vercel previews receive a visible synthetic-data banner with role selection and a reset control. The preview client rejects requests to external API origins.
- `npm run config:check` and `npm run config:check:production` report variable names and safe statuses without printing values.
- Production startup requires valid configuration, TLS to TiDB, strong JWT and metrics secrets, explicit scheduler and delivery states, and `MIGRATE_ON_START=false`.
- Production schema changes are routed through a manually dispatched, serialized GitHub workflow. It requires main, a typed confirmation, a backup reference, the protected `production` environment, and database credentials stored as GitHub environment secrets.
- `/health` keeps its existing response contract. `/health/live` and `/health/ready` separate process liveness from bounded database readiness.
- Scheduler startup is explicit. Upload middleware applies `MAX_FILE_SIZE_MB` as a global ceiling while preserving smaller route-specific limits.
- Backend and frontend package engines and CI use Node.js 24.
- Clean Node.js 24 installs completed. The backend suite passed previously (517 tests, 27 skipped). A local full frontend run passed 499 of 500 tests before two fixes: archive restore no longer issues a stale archived-list fetch, and the lazy V2 route test now allows five seconds. Both corrected tests pass in targeted runs. GitHub CI run #159 passed on final code commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c`. The Node.js 24 production build passes; ExcelJS still emits a 929.56 kB chunk warning.
- The backend production dependency audit has no findings. The frontend production dependency audit retains five moderate findings; the backend full-tree audit retains moderate development-tool findings. Review these before accepting a release.

## Decisions that remain open

1. Reconcile this branch against the preserved local work before selecting a release commit.
2. Keep preview acceptance limited to what was checked: the protected Vercel preview for commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c` is Ready; `/groups`, `/ministries`, the Finance Team dashboard, and fail-closed `/api/unknown` were verified with synthetic data. Complete the remaining role/form workflows and repeat browser-network inspection on the final preview before sign-off.
3. Review the confirmed Render drift: `MIGRATE_ON_START=true`, absent scheduler switches, and missing `/health/live` and `/health/ready`. The live service uses repository `main`, root `cms-api`, `npm ci`, `npm start`, and `/health`, on a Free instance. Align runtime flags with the code release; do not edit them in isolation.
4. Confirm the TiDB production/main target and compare exact migration names. The SQL Editor was in `PREVIEW` context, with branch `mcc-local-dev` parented to `main`; previous counts of 108 tables and 134 migration rows are not production evidence. The visible saved verification query was left untouched and not run. Backup retention is one day; complete a restore rehearsal before any schema change.
5. Establish the protected migration credential path. The GitHub `production` environment currently has no reviewers, branch restriction, secrets, or variables; the migration workflow cannot run as configured.
6. Add required GitHub branch and environment protections. Current CI passes on `main`, but no branch protection rule exists.
7. Verify Brevo and durable object storage before enabling dependent features. Email notifications and SMS are currently disabled; SMS automatic delivery remains disabled.
8. Review the 11 high Dependabot alerts still open on default `main`. The hardening candidate's backend and frontend trees show no high or critical findings, but the frontend retains five moderate production findings and backend development dependencies retain 21 moderate findings. Production migration/restore and TiDB migration-name reconciliation remain unverified; the release remains blocked on those database and recovery prerequisites.

## Service map

```text
GitHub main
  ├─ GitHub Actions: tests, isolated MySQL migrations, and QR browser flow
  ├─ Vercel cms-frontend: Vite static app and preview function
  │    └─ production host only → Render API
  └─ Render cms-api
       ├─ TiDB Cloud (TLS)
       ├─ S3-compatible object storage (optional until verified)
       ├─ Brevo email (required for account recovery)
       ├─ Mocean SMS (disabled by default)
       └─ YouTube Data API (optional; bundled catalog fallback)
```

## Operating rules

- Never place production credentials in `.env.example`, source, a frontend bundle, or an audit report.
- Do not point preview or local writes at production TiDB.
- Run schema changes only through the protected migration procedure after verifying a recoverable backup.
- Keep database changes backward-compatible across the API rollout and rollback window.
- Do not claim a feature or service is verified until its result has been observed in the intended environment.

See the focused guides in this directory for setup, deployment, recovery, and maintenance procedures.
