# Backup and restore

Read-only TiDB control-plane access is available for the PLWM-MCC Starter cluster. The backup page shows a successful backup, but the displayed snapshot expiry conflicts with the retention setting. Restore capability and duration remain unverified and must be rehearsed in isolation before a production schema change.

## Current TiDB evidence (2026-12-14)

- A backup completed successfully at `2026-12-13 18:00:30 UTC` and the listed snapshot expires at `2026-12-14 18:00:30 UTC`.
- Backup settings show daily backups at `00:00 UTC` and `30 Day(s)` retention, with the next backup scheduled for `2026-12-15 00:00 UTC`.
- The listed snapshot expires one day after creation despite the 30-day retention setting. Confirm the effective policy with the TiDB owner; do not assume the settings dialog proves the listed restore point will remain available for 30 days.
- No restore rehearsal has been observed. The 24-hour RPO and four-hour RTO remain unverified targets.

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
