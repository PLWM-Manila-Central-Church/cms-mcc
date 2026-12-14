# Source reconciliation snapshot

Read-only comparison collected on 2026-12-14. The original checkout was not modified, reset, rebased, or cleaned.

## Sources and commits

| Source | State observed | Disposition |
|---|---|---|
| Preserved local main checkout at C:/Users/mab dental/OneDrive/Desktop/Documents/cms-mcc | HEAD ee6209b2c069e23c6469dbb327d6bb14b8102836; 107 tracked entries modified and 69 untracked entries | Preserve in place. Review 52 unique paths before accepting any into a release. |
| Cached GitHub main | 883ea76931858718f47db497bc8b897a374e3f17 | Version comparison baseline |
| Deployment-hardening branch | Code candidate 20e26d2fed36973c4919572d277c191129d4db7f; documentation head ff44f13414e8cedf9c615ea55c3068dc324e9d3f | Code CI run #161 and documentation CI run #162 passed |
| Separate revision-acceptance worktree | Previously recorded at the same base commit with eight V1 changes; a broken worktree reference was reported in the earlier audit | Keep separate. Recheck the live worktree, manifest its changes, and repair or retire the Git reference only after preservation. It was not imported into this branch. |

## Pending-entry breakdown

The 107 modified tracked entries include 83 whose current content matches cached origin/main and 24 that differ. Of the 69 untracked entries, 41 have a path and content matching files already in origin/main, four collide with origin/main paths but contain different content, and 24 are local-only paths. This leaves 52 unique pending paths requiring feature-level review. The large ignored set is generated dependencies, builds, caches, and other ignored content; it is not included in the 52 source candidates.

These counts do not mean the changes are safe to merge.

## 24 tracked paths that differ from cached origin/main

- cms-api/src/controllers/public.controller.js
- cms-api/src/modules/qr-attendance/reconciliation.service.js
- cms-api/src/modules/qr-attendance/sessions.service.js
- cms-api/src/routes/public.routes.js
- cms-api/src/services/dashboard.service.js
- cms-api/src/services/members.service.js
- cms-api/src/services/pastor-attendance.service.js
- cms-frontend/src/App.jsx
- cms-frontend/src/api/axiosInstance.js
- cms-frontend/src/components/common/SearchableMemberPicker.jsx
- cms-frontend/src/components/portal/BibleReadingPanel.jsx
- cms-frontend/src/design-review.jsx
- cms-frontend/src/pages/attendance/QrAttendanceWorkspace.jsx
- cms-frontend/src/pages/dashboard/DashboardPage.jsx
- cms-frontend/src/pages/events/EventsPage.jsx
- cms-frontend/src/pages/inventory/InventoryPage.jsx
- cms-frontend/src/pages/members/MemberPortal.jsx
- cms-frontend/src/pages/public/HomePage.jsx
- cms-frontend/src/pages/reports/AnalyticsReportPage.jsx
- cms-frontend/src/pages/reports/BibleReadingPage.jsx
- cms-frontend/src/routes/AppRoute.jsx
- cms-frontend/src/styles/roleWorkspaces.css
- cms-frontend/src/utils/reportCsv.js
- cms-frontend/vite.config.mjs

## Four untracked paths that collide with origin/main but differ

- cms-api/test/system-revisions.integration.test.js
- cms-frontend/scripts/system-revisions-browser-e2e.mjs
- cms-frontend/src/pages/attendance/PastAttendanceDialog.jsx
- docs/SYSTEM_REVISION_IMPLEMENTATION.md

The system-revisions document describes changes across many modules, but its historical test results are dated 2026-12-04 and were run against commit ee6209b. Treat those numbers as historical, not release evidence. Rerun scenarios only against an isolated, sanitized database and the selected candidate.

## 24 local-only paths

- cms-api/scripts/export-rehearsal-source.js
- cms-api/scripts/rehearsal-data.js
- cms-frontend/scripts/check-leader-picker.cjs
- cms-frontend/scripts/check-more-links.cjs
- cms-frontend/scripts/check-portal-bible.cjs
- cms-frontend/scripts/check-preview-details.cjs
- cms-frontend/scripts/check-preview-forms.cjs
- cms-frontend/scripts/check-preview-interactions.cjs
- cms-frontend/scripts/check-preview-links.cjs
- cms-frontend/scripts/check-public-pages.cjs
- cms-frontend/scripts/verify-preview.cjs
- cms-frontend/src/thesis-rehearsal.js
- docs/deployment-audit/01-PROJECT-MAP.md
- docs/deployment-audit/02-VERSION-RECONCILIATION.md
- docs/deployment-audit/03-ENVIRONMENT-AUDIT.md
- docs/deployment-audit/04-INFRASTRUCTURE-AUDIT.md
- docs/deployment-audit/05-DATABASE-AUDIT.md
- docs/deployment-audit/06-FEATURE-AUDIT.md
- docs/deployment-audit/07-SECURITY-RELIABILITY.md
- docs/deployment-audit/08-CLEANUP-PLAN.md
- docs/deployment-audit/09-TEST-RESULTS.md
- docs/deployment-audit/10-DEPLOYMENT-RUNBOOK.md
- docs/deployment-audit/README.md
- docs/qa-rehearsal.md

The rehearsal scripts and synthetic fixtures are QA artifacts. Do not run them until their target checks prove they use only a local or disposable database. A SELECT-only export tool must not be pointed at production without a separate reviewed, read-only target check. Keep generated and ignored files out of the release.

## Review plan for the 52 unique paths

1. Review API controller, route, service, session, and reconciliation changes for authorization, transaction semantics, migration compatibility, and duplicate-submission behavior.
2. Review dashboard, member, event, inventory, Bible reading, finance/report, and QR-attendance UI changes against current API responses and roles.
3. Review App.jsx, AppRoute.jsx, axiosInstance.js, public HomePage.jsx, and vite.config.mjs for V1/V2 routing and production API behavior.
4. Resolve the four colliding paths by comparing their complete behavior, test intent, and references; do not overwrite either version.
5. Inspect each local-only QA/rehearsal script for database target guards and synthetic-data assumptions.
6. Import retained behavior through a separate source-reconciliation branch as small reviewable commits, then rerun targeted tests and the complete required CI suite.

## Safety record

- The dirty local main checkout remained unchanged.
- No source files from these 52 paths were copied into the deployment-hardening branch.
- No local-only scripts were executed against production or TiDB.
- This report is a path and version inventory; it does not claim all 52 changes have passed functional review.
