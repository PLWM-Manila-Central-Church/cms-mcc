# Incident response

## First response

1. Record the time, affected service, symptoms, and latest release identifier.
2. Check Vercel deployment state, Render service events, API readiness, TiDB availability, and provider status.
3. Preserve relevant logs while removing tokens, emails, phone numbers, member identifiers, and finance details from shared reports.
4. Stop a deployment or migration that is still in progress if it is causing a confirmed outage or data risk.
5. Select the least disruptive recovery path from `ROLLBACK.md` and record the decision.
6. Verify read-only health and public flows after recovery.
7. Review outstanding background jobs and notification retries for duplicate delivery before re-enabling schedulers.
8. Document the cause, impact, recovery, follow-up owner, and any needed credential rotation.

## Suspected credential exposure

- Restrict access to the exposed artifact or history.
- Identify the specific credential and owning provider without copying it into a report.
- Rotate through the provider's secret manager when exposure is confirmed.
- Review affected sessions and integrations; JWT secret rotation invalidates current sessions.
- Record completion without retaining the secret value.

## Database or data integrity incident

- Do not run cleanup scripts or migrations while the scope is unknown.
- Preserve migration history and the last known recovery-point identifier.
- Use bounded aggregate checks and approved read-only access.
- Follow the verified restore process only after assessing intervening writes.

This guide records a response sequence; it does not define an on-call roster. Assign accountable operators and contact paths before production sign-off.
