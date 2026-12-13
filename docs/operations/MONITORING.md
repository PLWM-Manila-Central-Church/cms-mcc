# Monitoring

Use built-in provider and application signals first. Alert routing and paid monitoring services have not been configured by this change.

| Signal | Initial threshold | First response |
|---|---|---|
| `/health/ready` unavailable for 5 minutes | Critical | Check Render restarts, TiDB connectivity, and recent config changes. |
| Database connection failures repeat | Critical | Check TiDB status, TLS, account privileges, pool use, and network path. |
| Migration workflow fails | Critical | Stop the release; inspect migration metadata and backup reference. |
| Deployment fails | High | Preserve the previous deployment and inspect build/runtime logs. |
| API error rate exceeds 5% for 10 minutes | High | Identify affected routes and release correlation before rollback. |
| Backup status is overdue | High | Stop schema changes until recovery readiness is restored. |
| Scheduler is overdue by two intervals | High | Inspect scheduler flag, service restarts, pending records, and duplicate guards. |
| Storage approaches 80% of quota | Medium | Review growth, retention, and provider quota. |
| Notification failures repeat | Medium | Check provider readiness and retry state; disable sending if duplicate delivery risk exists. |

Thresholds are initial values from the operations plan. Refine them from actual traffic and the Render/TiDB tiers. Do not configure an alert that cannot be acted on or routed to an accountable operator.

The API exposes `/health/live` for process liveness, `/health/ready` for bounded database readiness, and `/metrics` protected by `METRICS_TOKEN` in production. Health responses intentionally omit database hostnames and internal configuration.
