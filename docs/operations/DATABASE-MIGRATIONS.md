# Database migrations

The hardening branch disables production startup migrations and rejects `MIGRATE_ON_START=true`. The live Render service currently has `MIGRATE_ON_START=true`; do not change it in isolation before the matching application code and controlled migration path are released.

## Live database evidence (2026-12-14)

- TiDB Cloud shows the active `PLWM-MCC` Starter cluster on TiDB v8.5.3 in Singapore.
- The SQL Editor and branch inventory are labeled `PREVIEW`. The only listed branch is `mcc-local-dev`, parented to `main`, with 0 MiB row storage. The editor reports “No database used.”
- Earlier SQL Editor metadata showed 108 base tables and 134 `SequelizeMeta` rows, but that result came from Preview context and is not evidence about production/main. This release checkout contains 132 migration files; reconcile exact production applied names only after a read-only connection to main is positively confirmed.
- The latest listed backup completed successfully at `2026-12-13 18:00:30 UTC` and was set to expire after one day. Backup settings showed a daily schedule at 18:00 UTC and one-day retention. No restore rehearsal has been observed, so recovery is unverified and retention is a release blocker for schema work.
- No production/main query, migration, seed, update, delete, or row-level export was performed. The editor's existing read-only verification query was left untouched and not run.

## Local and CI migrations

- `npm run db:migrate` uses `cms-api/scripts/run-migrations.js`.
- `NODE_ENV=test` remains supported for the isolated MySQL CI service.
- Local migrations must target a disposable local database.
- Do not place production TiDB credentials in local `.env` files.

## Protected production workflow

`.github/workflows/production-migrations.yml` is manual and serialized. It requires:

1. The workflow is dispatched from `main`.
2. `confirmation` is set to `run`.
3. A pre-migration backup or restore-point reference is provided.
4. The GitHub `production` environment is configured with required reviewers and main-only deployment policy. **It currently has no required reviewer, branch restriction, secret, or variable.**
5. Database connection values are populated in an approved protected credential store: secrets `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`; variable `DB_SSL=true`; optional secret `DB_CA_CERT` only when a custom CA is required. **The current GitHub production environment has none of these values, so this workflow is not executable yet.**
6. The reviewer verifies the backup, migration diff, target cluster/database, and approved commit before approving the job.

The migration runner independently checks main-branch GitHub Actions context, explicit approval, database fields, TLS, and the backup reference before calling Sequelize CLI. This workflow has not been run against production.

## Migration release sequence

1. Confirm the database connection is production/main using authoritative cluster context, then compare all approved source migration filenames with exact applied `SequelizeMeta` names. Stop if the target or lists are not verified.
2. Rehearse from an empty isolated database and a sanitized representative schema.
3. Confirm the change is additive/backward-compatible with the currently deployed API.
4. Verify a recoverable TiDB backup or restore point and record its reference.
5. Run the protected workflow and capture its result.
6. Verify migration metadata and schema using read-only queries.
7. Deploy the compatible Render API and check `/health/ready`.
8. Promote the frontend only after API readiness and preview acceptance.

Do not use reverse migrations automatically for a failed release. Prefer a compatible application rollback or a reviewed forward repair. Restore a database only after assessing writes that occurred after the recovery point.
