# Environment reference

The source-level validation contract is `cms-api/src/config/runtimeConfig.js`. The check commands display names and statuses only; they never print configured values.

## Backend variables

| Variable | Requirement | Notes |
|---|---|---|
| `NODE_ENV` | Required in production | Must be `production`. |
| `PORT` | Platform supplied | Render assigns the listening port; do not hardcode it in the dashboard. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Required in production | Use the TiDB application account and the production database. |
| `MIGRATION_DB_USER`, `MIGRATION_DB_PASSWORD` | Protected production migration workflow only | Separate schema-scoped migration account; never set these on the Render runtime. The workflow rejects TiDB root-like accounts. |
| `DB_SSL` | Required `true` in production | TiDB traffic must use certificate-verified TLS. |
| `DB_CA_PATH` | Conditional | File path to an explicitly required CA certificate. Do not store certificate contents as a path. |
| `JWT_SECRET`, `REFRESH_TOKEN_SECRET` | Required in production | Separate secrets, each at least 32 characters. Rotation invalidates current sessions. |
| `JWT_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_IN` | Required in production | Keep documented access and refresh lifetimes. |
| `BCRYPT_ROUNDS` | Required in production | Integer from 10 through 15; benchmark before increasing. |
| `FRONTEND_URL` | Required in production | Canonical HTTPS origin, currently `https://cms-mcc.vercel.app`. |
| `ALLOWED_ORIGIN` | Required in production | Comma-separated HTTPS origins; must include `FRONTEND_URL`. |
| `METRICS_TOKEN` | Required in production | At least 32 characters. `/metrics` fails closed if it is absent. |
| `BREVO_API_KEY`, `SMTP_FROM` | Required in production | Used for password recovery and account activation. General notification sending has its own flag. |
| `EMAIL_NOTIFICATION_DELIVERY_ENABLED` | Explicit production boolean | Keep `false` until mail delivery is verified. It does not remove the mailer dependency for account recovery. |
| `SMS_DELIVERY_ENABLED`, `SMS_AUTOMATIC_DELIVERY_ENABLED` | Explicit production booleans | Keep `false` until provider readiness, consent, recipient limits, and spending controls are verified. |
| `MOCEAN_API_TOKEN` or `MOCEAN_API_KEY` + `MOCEAN_API_SECRET` | Conditional | Required with `MOCEAN_SENDER_ID` when SMS delivery is enabled. |
| `SMS_ALLOWED_RECIPIENTS` or `SMS_ALLOW_ALL_OPTED_IN=true` | Conditional | A recipient restriction is required when SMS is enabled. Broad opt-in sending needs explicit review. |
| `MAX_FILE_SIZE_MB` | Required in production | Integer from 1 to 25. It caps existing route-specific upload limits. |
| `MIGRATE_ON_START` | Required `false` in production | Migrations run through the protected operator workflow. |
| `OUTREACH_SCHEDULER_ENABLED` | Explicit production boolean | Set to `true` only when the existing scheduled processing is intended to run. |
| `ARCHIVE_RETENTION_ENABLED` | Explicit production boolean | Keep retention execution deliberate and verify its policy before enabling. |
| `INVENTORY_DUE_NOTICES_ENABLED` | Explicit production boolean | Enables the existing notification scheduler. |
| `YOUTUBE_DATA_API_KEY` | Optional | The code uses it for live public media; the bundled catalog is the fallback. |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Conditional | Supply all four together. Without durable storage, production upload endpoints return unavailable. |
| `S3_REGION` | Optional, defaulted | Use the storage provider's configured region. |
| `SENTRY_DSN` | Optional | Enables Sentry reporting when supplied. Confirm redaction before use. |
| `OUTREACH_JOB_TOKEN` | Optional | Protects the external outreach job trigger. |

## Frontend and provider settings

| Setting | Environment | Value or policy |
|---|---|---|
| Vercel project root | All | `cms-frontend` |
| Vercel framework | All | `vite` |
| Install/build/output | All | `npm ci`; `npm run build`; `build` |
| Vercel Node.js | All | 24.x |
| `REACT_APP_PREVIEW_MODE` | Preview only | `true`; do not set for Production. The code also detects `VERCEL_ENV=preview`. |
| `REACT_APP_API_URL` | Vercel | Source forces `/api` for same-origin routing. The previously configured absolute Render URL becomes unused in a Vercel build and should be removed after the branch is approved. |
| Local `REACT_APP_API_PROXY_TARGET` | Local only | Defaults to `http://127.0.0.1:5000`. |

Local templates are `cms-api/.env.example` and `cms-frontend/.env.example`. They contain synthetic/local settings only. `cms-api/.env.render.example` documents production-shaped names but contains placeholders and must not be copied with placeholder values into a live service.
