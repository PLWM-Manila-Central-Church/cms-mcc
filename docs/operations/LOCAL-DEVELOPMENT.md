# Local development

## Requirements

- Node.js 24.x (`.node-version` is pinned to 24.24.0 in both packages).
- A disposable local MySQL database for backend integration and migration checks.
- No production credentials or live provider configuration.

## Setup

1. Copy `cms-api/.env.example` to `cms-api/.env` and keep its database pointed at local MySQL.
2. Install backend dependencies with `npm ci` from `cms-api`.
3. Run `npm run config:check` to inspect the local configuration status.
4. Apply migrations only to the disposable local database with `npm run db:migrate`.
5. Start the API with `npm start`.
6. Copy `cms-frontend/.env.example` to `cms-frontend/.env.local` if local overrides are needed.
7. Install frontend dependencies with `npm ci` and start Vite with `npm start` from `cms-frontend`.

The frontend's Vite proxy sends `/api` to `127.0.0.1:5000` by default. Set `REACT_APP_API_PROXY_TARGET` only to an isolated local API. Do not set it to Render or a production tunnel.

The API and Vite defaults keep the background schedulers disabled unless each scheduler is explicitly enabled. Email and SMS delivery default to off. Use the project's mocked or isolated provider adapters for integration tests.

## Local checks

```powershell
Set-Location cms-api
npm run config:check
npm test
npm run db:migrate

Set-Location ..\cms-frontend
npm test
npm run build
```

`npm run config:check:production` deliberately fails when the local shell lacks production-grade values. Never run it with a production `.env` pulled into the working tree.
