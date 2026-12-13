# Vercel preview environment

Previews use the existing Vercel project and synthetic records stored in the preview browser. A separate paid API service or database is not required.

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

The GitHub integration did not produce a `cms-mcc` preview deployment for the hardening PR automatically, so a preview-only build was created from the connected repository. Its actual Vercel host rendered the synthetic-data banner, returned the fail-closed API response for an unknown route, and carried `X-Robots-Tag: noindex, nofollow`. Browser network inspection did not show requests to Render. Testing the Finance Team `/dashboard` route exposed a missing `finance` object in the synthetic dashboard fixture, which caused a runtime error. That defect is being fixed; the preview acceptance checklist remains open until the updated commit renders each tested role workspace cleanly.
