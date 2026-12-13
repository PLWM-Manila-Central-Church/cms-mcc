# Deployment procedure

No production deployment is performed by this procedure automatically. Use it only after a release candidate is approved and all release checks pass.

## Before deployment

- Confirm the approved main commit and clean working tree.
- Resolve every local/remote change that should be retained; do not deploy the current dirty checkout.
- Require passing GitHub Actions for API tests, isolated migrations, QR browser flow, frontend tests, and production build.
- Review dependency advisories and any accepted residual risk.
- Verify `npm run config:check:production` against the protected production configuration.
- Verify TiDB schema compatibility, backup recovery point, and migration list.
- Confirm Render previous deployment and Vercel previous production deployment identifiers.
- Check that preview isolation and production same-origin routing have been validated on a real preview.
- Confirm the GitHub `production` environment has required reviewers, a `main`-only deployment policy, and an approved database credential path. It currently has no reviewers, restrictions, secrets, or variables.
- Confirm a read-only TiDB connection to production/main, then compare exact applied migration names with the approved release files. The earlier 134-row migration count came from SQL Editor Preview context and is not production evidence; no production/main migration list has been verified.

## Release order

1. Record the commit, operator, release time in Asia/Manila, and recovery references.
2. Verify the backup and run the protected production migration workflow if changes are pending.
3. Deploy the Render API from the approved `main` commit.
4. Check the deployed `/health/live` and `/health/ready` endpoints only after confirming the candidate includes them. The live API currently exposes `/health` (200, database connected); the two new endpoints currently return 404.
5. Verify CORS, session cookies, object storage availability, and provider states from service configuration and logs without printing values.
6. Build a Vercel preview from the same release commit and validate synthetic isolation.
7. Promote the Vercel production deployment only after the backend is healthy and the release owner approves it.
8. Run read-only production smoke checks and monitor errors, connection failures, jobs, and provider delivery.
9. Record deployment identifiers, migration status, checks, limitations, and rollback targets in `RELEASE-HISTORY.md`.

Keep changes backward-compatible so the previous API can operate across the deployment window. Do not enable new external delivery channels as part of a routine deploy unless separately verified and approved.
