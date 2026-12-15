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
- Confirm the GitHub `Production` environment has required reviewers, a `main`-only deployment policy, and an approved database credential path. The `main`-only policy was verified on 2026-12-15; reviewers and migration credentials are still unconfigured.
- Confirm a read-only TiDB connection to the PLWM-MCC `main` branch, then compare the applied migration names with the approved release files. The 134 distinct migration names were read from `church_cms` on that selected branch. All 132 release-baseline files are present; two historical ledger-only names remain, and the hardening branch adds one pending idempotent index migration. See [DATABASE-MIGRATIONS.md](./DATABASE-MIGRATIONS.md) for the DDL evidence and safeguards. Do not fabricate the missing historical source bodies.

## Release order

1. Record the commit, operator, release time in Asia/Manila, and recovery references.
2. Verify the backup and run the protected production migration workflow if changes are pending.
3. Deploy the Render API from the approved `main` commit.
4. Check the deployed `/health/live` and `/health/ready` endpoints only after confirming the candidate includes them. The current live commit exposes `/health` but not the two new endpoints. A fresh Dec 14 read-only `/health` probe returned HTTP 200 with `db=connected`; Render request logs and HTTP metrics still show no sample for that probe, so retain the telemetry gap as an operations finding.
5. Verify CORS, session cookies, object storage availability, and provider states from service configuration and logs without printing values.
6. Build a Vercel preview from the same release commit and validate synthetic isolation.
7. Promote the Vercel production deployment only after the backend is healthy and the release owner approves it.
8. Run read-only production smoke checks and monitor errors, connection failures, jobs, and provider delivery.
9. Record deployment identifiers, migration status, checks, limitations, and rollback targets in `RELEASE-HISTORY.md`.

Keep changes backward-compatible so the previous API can operate across the deployment window. Do not enable new external delivery channels as part of a routine deploy unless separately verified and approved.
