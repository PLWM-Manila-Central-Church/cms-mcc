# Rollback procedure

## Frontend failure

Restore the previous known-good Vercel production deployment using the project rollback controls. Verify the canonical domain, API routing, and a public page after restoration.

## Backend failure

Restore the previous known-good Render deployment. Verify `/health/live`, `/health/ready`, database connection status, and read-only application routes. Do not change database state as part of an application rollback.

## Configuration failure

Restore the last reviewed values in the owning provider and restart/redeploy only the affected service. Keep values out of audit logs and chat. Check that a production rebuild occurs for frontend build-time variables.

## Migration or data issue

- Stop further deployments and do not run automatic reverse migrations.
- Preserve logs and migration metadata.
- Determine whether the previous API remains compatible with the current schema.
- Prefer a reviewed forward fix when it preserves data safely.
- Restore a database only from the verified procedure after assessing records written since the recovery point.
- Disable the affected scheduler or notification channel only if doing so preserves pending work and duplicate prevention.

Before release, record previous deployment identifiers and verify that the operator can access the rollback controls. This branch has not rehearsed a live rollback.
