# Maintenance checklist

## Every release

- Passing CI checks on the approved commit.
- Safe production configuration validation.
- Migration diff review, backup confirmation, and compatibility assessment.
- Preview isolation, API readiness, and read-only production smoke checks.
- Previous deployment identifiers and release record.

## Daily

- API/frontend availability and recent error trends.
- Render restarts and database connection failures.
- Background job failures, delays, and pending notification backlog.
- Latest backup/recovery-point status.

## Weekly

- Dependency advisories and failed GitHub checks.
- Failed deployment history and resource usage.
- Object storage growth, failed uploads, and provider delivery failures.

## Monthly

- TiDB query latency, storage, connections, and application account privileges.
- Provider usage and delivery policy.
- Deployment configuration drift against `render.yaml`, `vercel.json`, and this reference.
- Background scheduler outcomes and data retention behavior.

## Quarterly

- Isolated backup restore rehearsal.
- Frontend/backend rollback rehearsal.
- Access and GitHub environment reviewer review.
- Secret ownership and rotation review.
- Recovery objective review against measured results.

Record findings with date, evidence, owner, and follow-up. Avoid exporting identifiable church records to make the report.
