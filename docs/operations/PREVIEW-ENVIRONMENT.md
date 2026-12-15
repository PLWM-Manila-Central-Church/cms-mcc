# Vercel preview environment

Previews use the existing Vercel project and synthetic records stored in the preview browser. A separate paid API service or database is not required.

## 2026-12-14 candidate update

The primary `cms-mcc` project settings use Vite, Node.js 24.x, root `cms-frontend`, install `npm ci`, build `npm run build`, and output `build`. The preview for commit `dac380ad0bd0fd01c55f55567485caa981757dc6` is Ready as deployment `dpl_4EVQgsgkAL7jWyymhp6w68kTdsUo` at [the current hardening preview](https://cms-m5ox52s4p-lesters-projects-17d9e437.vercel.app/). Vercel reports the exact branch and SHA. It has no production alias. The Vite build completed under Node.js 24; the existing approximately 930 kB ExcelJS chunk warning remains. Production was not promoted.

The separate plwm-mcc-v2 project is set to Node.js 24.x, and preview commit 20e26d2fed36973c4919572d277c191129d4db7f is Ready at [the V2 candidate preview](https://plwm-mcc-v2-1z394lpsu-lesters-projects-17d9e437.vercel.app/), deployment dpl_2ATca8MnraeeX1deYQcAz2pATYzg. It was built before its Node.js setting changed to 24.x.

On this exact preview, the synthetic banner was visible. System Admin, Finance Team, Registration Team, Ministry Leader, and Member views rendered synthetic records. The Finance Giving and member substitute-request forms were inspected and canceled without submitting. Reset returned the preview to System Admin. After a fresh dashboard load, CDP tracing recorded 53 requests/responses; none targeted Render or `/api`. A direct `GET /api/unknown` returned HTTP 404 with `PREVIEW_API_ROUTE_UNAVAILABLE` from the preview hostname. Feature-specific network traces for every route and provider action remain unverified.

The candidate-specific notes further below describe earlier previews and are historical. This update records the current primary-project candidate.

## Required Vercel settings

- Project root: `cms-frontend`.
- Framework: Vite.
- Install command: `npm ci`.
- Build command: `npm run build`.
- Output directory: `build`.
- Node.js: 24.x.
- Preview-only variable: `REACT_APP_PREVIEW_MODE=true`.
- Preview API base: same-origin `/api`.
- Keep Vercel deployment protection enabled for preview URLs.

The frontend also detects `VERCEL_ENV=preview`; confirm Vercel exposes its system environment variables at build time. If it does not, the explicit Preview-only variable is required.

## Isolation behavior

- Vercel routes `/api/*` to Render only when the request host is `cms-mcc.vercel.app`.
- Other deployment hosts route to the local preview fallback function, which returns a non-cacheable 404.
- The synthetic browser client handles app API reads and writes with fictional data and browser-local persistence.
- The preview banner labels the deployment and offers role selection and data reset.
- The client rejects absolute API requests to a different origin.
- Preview hosts receive `X-Robots-Tag: noindex, nofollow`.
- Email, SMS, file uploads, account recovery, and other provider actions are simulated by the browser client. Unmocked API operations fail closed.

## Review checklist

1. Open the preview URL and confirm the synthetic-data banner is visible.
2. Change the role and verify the route/permission presentation changes.
3. Create or edit a demo record and confirm it survives a page refresh in that browser.
4. Reset demo data and verify the seeded data returns.
5. In browser developer tools, confirm API requests stay on the preview hostname.
6. Verify there are no outbound requests to `plwm-mcc-api.onrender.com`.
7. Test a direct preview `/api/unknown` request and confirm the synthetic 404.
8. Confirm the preview URL remains protected and non-indexable.

The GitHub integration did not produce a `cms-mcc` preview deployment for the hardening PR automatically, so preview-only builds were created from the connected repository. The final code commit `4d9cc948d0c5cb42741b837106deb5fd0f63d01c` is Ready at [the protected Vercel preview](https://cms-8kbk55vdj-lesters-projects-17d9e437.vercel.app/), deployment `dpl_D5Bg2ea8nqRJJbPhdUVNDcwtpsw1`. The synthetic-data banner rendered. `/groups` displayed Young Adults Fellowship, Men's Fellowship, and Women's Fellowship; `/ministries` displayed Worship Ministry and Community Care. The Finance Team dashboard rendered with synthetic figures after role selection, and `/api/unknown` returned `PREVIEW_API_ROUTE_UNAVAILABLE`. I reset the browser-local role state after the check. These checks confirm the tested directories, role dashboard, and fail-closed unknown API path; the full role and form workflows remain open.

An earlier preview from commit `ed50b3437f0ec441023a99b0a62c85ad7bd92d04` exposed a missing `finance` object on the Finance Team dashboard. Subsequent branch commit `e622c61` added that synthetic data; the final preview now renders the Finance Team dashboard successfully. A previous preview check verified `X-Robots-Tag: noindex, nofollow` and browser network traffic showed no requests to Render. The final candidate's unknown API path is fail-closed, but repeat the network inspection and test the remaining form and role workflows before treating preview isolation as fully accepted.
