# Backup and restore

On December 15 the fully loaded TiDB settings showed daily backups at 18:00 UTC with one day of retention. The temporary 30-day display appeared during loading. The successful December 14 snapshot expires December 15 at 18:00:45 UTC. Check remaining time before each release and rehearse recovery in isolation.

- The December 15 rehearsal restored the December 14 18:00:45 UTC snapshot to a separate Singapore Starter instance with a zero spending limit. TiDB reported Active. Running [restore-check.sql](./restore-check.sql) returned 108 tables, 134 distinct migration names, both historical entries, both expected inventory index parts and zero missing member links among up to 10,000 linked accounts. This did not test application cutover or complete financial consistency. The 24-hour RPO and four-hour RTO remain unverified targets.

## Evidence to record

- Cluster and production database identity.
- Backup method, schedule, retention, and most recent successful recovery point.
- Whether point-in-time recovery is enabled and its actual retention window.
- Recovery operator and access path.
- Storage-object recovery or versioning policy for uploaded media.
- Previous working Render and Vercel deployment identifiers.
- Commit/tag and database migration state for the release.

## Restore rehearsal

1. Create or select an isolated non-production TiDB cluster/database with adequate privacy controls.
2. Restore a backup there using TiDB's supported recovery process.
3. Verify schema and bounded aggregate counts without exporting identifiable member or finance data.
4. Run representative application read checks against the isolated restore.
5. Record elapsed time, missing media, permissions issues, and any manual steps.
6. Remove the rehearsal copy only under the approved retention policy.

Initial operational targets proposed by the audit are RPO ≤24 hours and RTO ≤4 hours. They are targets only until the TiDB tier and a restore rehearsal prove they can be met. Do not promise them to users until verified.

Before each production migration, record the verified backup or recovery-point reference in the GitHub migration workflow input. A missing reference prevents the workflow from running.
