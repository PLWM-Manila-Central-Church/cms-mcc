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
- Clean Node.js 24 installs completed. The full backend suite passed (517 tests, 27 skipped) and frontend suite passed (496 tests); Vite preview/production guards and public-site builds passed locally.
- The backend production dependency audit has no findings. The frontend production dependency audit retains five moderate findings; the backend full-tree audit retains moderate development-tool findings. Review these before accepting a release.

## Decisions that remain open

1. Reconcile this branch against the preserved local work before selecting a release commit.
2. Rebuild the Vercel preview after fixing the synthetic dashboard response. The prior preview confirmed the banner, noindex header, fail-closed `/api` routing, and no observed requests to Render, but the Finance Team dashboard crashed on missing synthetic finance data.
3. Review the Render drift: live `MIGRATE_ON_START=true`, absent scheduler switches, and missing `/health/live` and `/health/ready`. Align the runtime flags with the code release; do not edit them in isolation.
4. Compare the 132 release migration files with the 134 live `SequelizeMeta` entries and complete a restore rehearsal before any schema change.
5. Establish the protected migration credential path. The GitHub `production` environment currently has no reviewers, branch restriction, secrets, or variables; the migration workflow cannot run as configured.
6. Add required GitHub branch and environment protections. Current CI passes on `main`, but no branch protection rule exists.
7. Verify Brevo and durable object storage before enabling dependent features. Email notifications and SMS are currently disabled; SMS automatic delivery remains disabled.
8. Review the 11 high Dependabot alerts still open on default `main`. The hardening candidate's backend and frontend trees show no high or critical findings, but the frontend retains five moderate production findings and backend development dependencies retain 21 moderate findings. Local suites and builds have passed; production migration/restore, a Vercel preview for the candidate, and TiDB migration-name reconciliation remain unverified.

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
