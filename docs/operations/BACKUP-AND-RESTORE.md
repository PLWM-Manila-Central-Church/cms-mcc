# Backup and restore

TiDB access and the active service tier were not available for read-only verification. Backup availability, retention, point-in-time recovery, and restore duration must be confirmed in the TiDB control plane before a production schema change.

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
