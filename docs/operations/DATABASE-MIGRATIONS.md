# Database migrations

## Account transition

Provision two distinct SQL users through a secure administrator session. Keep generated passwords out of SQL Editor history. Use the login prefix supplied by TiDB for the selected instance. Check the actual account with CURRENT_USER() and inspect SHOW GRANTS before switching.

| User suffix | Scope | Initial privileges |
|---|---|---|
| mcc_runtime | church_cms only | SELECT, INSERT, UPDATE, DELETE |
| mcc_migrate | church_cms only | SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP |

Do not grant global privileges or grant option. Rehearse against an isolated schema first. Verify runtime reads and migration status with separate TLS sessions. Review any additional privilege requirement against the pending migration. Store only the migration login in the GitHub Production environment and only the runtime login in Render. Stage the runtime change with startup migrations disabled after the migration check. Verify readiness before retiring the old application connection.

The hardening branch disables production startup migrations and rejects `MIGRATE_ON_START=true`. The live Render service currently has `MIGRATE_ON_START=true`; do not change it in isolation before the matching application code and controlled migration path are released.

## Live database evidence (2026-12-14 follow-up)

- The active TiDB Cloud cluster is `PLWM-MCC`, Starter tier, TiDB v8.5.3, Singapore. Its connection dialog was set to branch `main`.
- Render's masked `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_SSL`, and `DB_USER` were compared in memory to the TiDB connection details. They match the PLWM-MCC main connection; `/health` returned `status=ok` and `db=connected`.
- Read-only metadata queries against `church_cms` returned 108 tables and 134 distinct `SequelizeMeta` names. The 132-file GitHub `main` baseline is fully present in the ledger, plus exactly two ledger-only names. This hardening candidate contains 133 files: those 132 baseline files plus `20261214000001-ensure-inventory-requester-status-index.js`. Therefore the candidate has one pending migration and production has two historical ledger entries that are not in the source tree; neither side of that three-name difference should be erased.
  - `20261001000001-align-inventory-request-schema.js`
  - `20261001000002-align-member-status-history-enum.js`
- Neither extra migration file was found in the hardening candidate, dirty checkout, acceptance worktree, local Git refs, or any of the 13 GitHub branches visible during this follow-up. Preserve both production ledger entries; do not fabricate historical source files or remove their history.
- `members.status` is `enum('Active','Inactive')`; `member_status_history.old_status` and `new_status` are the five-value enum `New`, `Active`, `Semi-Active`, `Inactive`, `Visitor`. `inventory_requests` has the context fields, idempotency field, and later fulfillment fields from current migrations.
- Read-only `information_schema.ddl_jobs` history corroborates the missing schema intent: job 410 added `idx_ir_requester_status` on `(requested_by, status)`; jobs 411/412 and 476/477 changed the member status history enums; job 478 changed `members.status`; job 486 added `inventory_requests.event_id`; and job 487 added its `events(id)` foreign key. Job 487's two DDL rows are TiDB sub-job output for the same FK operation.
- A second bounded read-only query for DDL job IDs 405–415 and 470–490 returned 10 rows: one requester/status index operation (410), two member-status-history enum column changes (411/412), their later repeats (476/477), the member status enum (478), the inventory `event_id` column (486), and its foreign key plus TiDB index sub-job (487). This evidence is consistent with the two filenames: the inventory alignment entry likely introduced the declared index and the member-history alignment entry likely introduced the two history enums. DDL history does not record Sequelize migration filenames, so that mapping is an evidence-based inference, not proof of each original file's full contents.
- The exact two historical Sequelize migration source files remain unavailable. Their effects are corroborated by DDL history and live schema, but their original migration text, transaction/retry behavior, and complete applied contents cannot be reconstructed from metadata alone. Checked-in `20261008000003-normalize-member-statuses.js` overlaps the final member enum state, and `20261008000006-add-inventory-repair-and-context.js` overlaps `inventory_requests.event_id` and its FK. The inventory model declares `idx_ir_requester_status`; no earlier checked-in migration created it. This branch adds a new forward-only, idempotent migration, `20261214000001-ensure-inventory-requester-status-index.js`: it creates the model-declared index on clean databases and skips DDL when the index already exists, as on verified TiDB `main`. Its `down` deliberately refuses to remove the index because that index predates the new migration on production. Applying this candidate migration to production remains a separately gated database write and was not done during the audit.
- The Render application account is the TiDB cluster `root` account. Read-only `SHOW GRANTS` confirmed global privileges including `SUPER`, user/role administration, and grant option. This is a P1 release blocker; replace it with a schema-scoped runtime account. The hardening code now rejects root-like accounts and uses separate protected migration credentials.
- On December 15 the fully loaded TiDB settings showed daily backups at 18:00 UTC with one day of retention. The temporary 30-day display appeared during loading. The successful December 14 snapshot expires December 15 at 18:00:45 UTC. Check remaining time before each release and rehearse recovery in isolation.
- Only metadata and grant statements were queried. No production migrations, seeds, record updates/deletes, or row-level exports were performed.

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
4. Verify the main-only Production policy and protected migration credentials. A sole administrator may dispatch manually after recording the approved SHA, backup ID, target and rollback plan. Use independent review when available.
5. Database connection values are populated in an approved protected credential store: secrets `DB_HOST`, `DB_PORT`, `DB_NAME`, `MIGRATION_DB_USER`, `MIGRATION_DB_PASSWORD`; variable `DB_SSL=true`; optional secret `DB_CA_CERT` only when a custom CA is required. The runtime API keeps separate `DB_USER` and `DB_PASSWORD`. **The GitHub production environment has DB_SSL=true but lacks the connection secrets, so this workflow is not executable yet.**
6. The release operator checks the migration diff and records approval before dispatch.

The migration runner independently checks main-branch GitHub Actions context, explicit approval, database fields, TLS, and the backup reference before calling Sequelize CLI. This workflow has not been run against production.

## Migration release sequence

1. Confirm the approved Render target is the PLWM-MCC main branch and compare all approved source migration filenames with exact applied `SequelizeMeta` names. The 132 release-baseline files match; the two ledger-only names remain preserved. This branch adds `20261214000001-ensure-inventory-requester-status-index.js`, which is pending on production and must run only through the protected release workflow. If run after approval, it should skip the already-present index DDL and add one migration history row; the ledger would then contain 135 distinct names, including the two preserved historical entries.
2. Rehearse from an empty isolated database and a sanitized representative schema.
3. Confirm the change is additive/backward-compatible with the currently deployed API.
4. Verify a recoverable TiDB backup or restore point and record its reference.
5. Run the protected workflow and capture its result.
6. Verify migration metadata and schema using read-only queries.
7. Deploy the compatible Render API and check `/health/ready`.
8. Promote the frontend only after API readiness and preview acceptance.

Do not use reverse migrations automatically for a failed release. Prefer a compatible application rollback or a reviewed forward repair. Restore a database only after assessing writes that occurred after the recovery point.
