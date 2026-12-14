# Production configuration

Production values belong in provider secret stores, not repository files. The code validates the application contract before opening the API listener.

## Current follow-up, 2026-12-14

The main branch protection rule is now enabled and requires pull requests, an up-to-date branch, API tests, Fresh database migrations, and Frontend production build. It blocks force pushes and deletion, but does not require an approving review and allows administrator bypass. The GitHub production environment remains without required reviewers, a main-only deployment restriction, or migration credentials. The earlier no-branch-protection statement later in this document is superseded.

The Vercel cms-mcc project metadata is now set to Vite and Node.js 24 with the cms-frontend root, npm ci install, npm run build command, and build output. This project-settings update did not deploy or promote production. Its latest preview is older than the current hardening commit.

The PLWM Render workspace and service were rechecked on 2026-12-14 through the authenticated connector. The live service remains on the existing backend and `MIGRATE_ON_START=true`. A fresh read-only `/health` request returned HTTP 200 with `status=ok` and `db=connected`, verifying current Render-to-TiDB connectivity. Render request logs and HTTP metrics still returned no sample for the direct probe. The Render host, database, port, TLS, and account identity match the TiDB `PLWM-MCC` main-branch connection. No production setting was changed.

## Render backend

Compare the live `plwm-mcc-api` service against `render.yaml` before changing values. The intended settings are:

- Repository `PLWM-Manila-Central-Church/cms-mcc`, branch `main`, root `cms-api`.
- Node.js 24.x, `npm ci`, `npm start`.
- Readiness check `/health/ready`.
- TiDB TLS enabled with a dedicated, schema-scoped application account. The live Render service currently uses the TiDB cluster `root` account, which has global `SUPER`, user/role administration, and grant option. This is a P1 blocker; the hardening runtime configuration rejects root-like accounts.
- `MIGRATE_ON_START=false`.
- Scheduler states explicitly set. Current manifest preserves the existing outreach, archive-retention, and inventory-reminder behavior with `true`.
- Email notification delivery explicitly `false` until delivery tests pass; Brevo remains required for account recovery and activation.
- SMS delivery and automatic SMS explicitly `false`.
- `MAX_FILE_SIZE_MB=25`, still bounded by the smaller per-route limits.
- YouTube and S3 credentials stored as provider secrets. S3 is all-or-none; absent S3 means uploads remain unavailable.
- Generated JWT, refresh, and metrics tokens are kept private. JWT and refresh secrets must be separate.

Read-only dashboard verification on 2026-12-14 confirmed the service is on `main` at `340fa0faf0d29421fc4fd3a473b6116f165c4bb5`, with the Free plan and the expected repository/root. `/health` returned `status=ok` and `db=connected`; its response included an uptime of about 56 seconds after waking. The masked Render host, database, port, TLS setting, and account identity matched the TiDB PLWM-MCC main connection. `/health/live` and `/health/ready` are not deployed yet; both returned 404. Do not switch Render's health check path until a backend release supplies the new endpoints.

Safe runtime flags observed: `NODE_ENV=production`, `DB_SSL=true`, `MIGRATE_ON_START=true`, email notification delivery `false`, SMS delivery `false`, and automatic SMS opt-in policy `false`. Secret values remained masked. `MIGRATE_ON_START=true` conflicts with the controlled-migration target. Change it only in the release that introduces and verifies the replacement migration procedure.

The Render variable list does not contain the three explicit scheduler switches or `SMS_AUTOMATIC_DELIVERY_ENABLED`, which the candidate requires as explicit booleans. The live code does not yet consume the new scheduler contract. Add the switches when deploying the matching code, with reviewed enablement values. `DB_CA_PATH` remains conditional on the TiDB certificate chain; `LOG_LEVEL` has a safe application default.

## Vercel frontend

- Production branch: `main`.
- Project root: `cms-frontend`.
- Production host: `cms-mcc.vercel.app`.
- Same-origin API path: `/api`; only that canonical host is forwarded to Render.
- Node.js: 24.x.
- Production must not receive `REACT_APP_PREVIEW_MODE=true`.
- Remove the stale absolute `REACT_APP_API_URL` after the source change is approved, or leave it knowing the new Vite build forces `/api` on Vercel.
- Keep deployment protection on for previews and verify the production domain is served from the intended deployment.

The Vercel project was inspected read-only. Production is Ready at `cms-mcc.vercel.app`, on commit `883ea76`. Its framework metadata reports Create React App while the repository uses Vite; the hardening branch's `vercel.json` declares Vite and the build/output commands. The project uses Node.js 24, root `cms-frontend`, build `npm run build`, and output `build`. Preview access protection is enabled. A separate protected preview of the hardening candidate is Ready and has passed limited synthetic route checks; no production setting, environment variable, alias, or domain was changed.

The read-only environment inventory listed `REACT_APP_API_URL` for Production, Preview, and Development. Its value was not read. The hardening branch's Vite build forces `/api` on Vercel, so this variable is no longer needed there; remove it from all Vercel scopes only after the approved source is deployed to production and route checks pass. The host-scoped rewrite routes only `cms-mcc.vercel.app` to Render and fails closed for other hosts. The final preview confirmed that an unknown API route returns `PREVIEW_API_ROUTE_UNAVAILABLE`; previous network inspection on an earlier preview found no requests to Render. Repeat that network check and verify remaining preview workflows before full isolation sign-off. Verify Vercel's `VERCEL_ENV` exposure or set `REACT_APP_PREVIEW_MODE=true` in Preview scope after source review. Never set that flag in Production.

## GitHub release controls

Main branch protection is enabled and requires pull requests, an up-to-date branch, API tests, Fresh database migrations, and Frontend production build. It blocks force pushes and deletion; independent review is not required and administrator bypass remains available. The `production` GitHub environment has no required reviewers, deployment branch restriction, secrets, or variables, and repository Actions secrets are empty. The manual production-migration workflow in this branch cannot run until a protected, approved database credential path is configured. Passing CI on `main` is also subject to the branch protection rule. The separate production environment still has no reviewer, branch restriction, or protected migration credentials. Do not transfer Render credentials into GitHub without an explicit credential-handling decision.

## Validation

Run `npm run config:check:production` from `cms-api` using a protected shell with the intended production environment. The report shows names and safe statuses only. Do not copy environment output into issues or chat.
