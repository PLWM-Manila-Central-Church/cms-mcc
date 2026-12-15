# Source reconciliation snapshot

Read-only comparison collected on 2026-12-14. The original checkout was not modified, reset, rebased, or cleaned.

## Sources and commits

| Source | State observed | Disposition |
|---|---|---|
| Preserved local main checkout at C:/Users/mab dental/OneDrive/Desktop/Documents/cms-mcc | HEAD ee6209b2c069e23c6469dbb327d6bb14b8102836; 107 tracked entries modified and 69 untracked entries | Preserve in place. Review 52 unique paths before accepting any into a release. |
| Cached GitHub main | 883ea76931858718f47db497bc8b897a374e3f17 | Version comparison baseline |
| Deployment-hardening branch | `dac380ad0bd0fd01c55f55567485caa981757dc6` | GitHub Actions run [#164](https://github.com/PLWM-Manila-Central-Church/cms-mcc/actions/runs/49216147832) passed all three Node.js 24 jobs |
| Separate revision-acceptance worktree | V1 candidate `75a7b721fe9df500f1c38905b332f4f134f10590` on `User/v1-homepage` | The broken pointer was repaired after recording the eight-file SHA-256 manifest. The V1 work was committed separately and rebased onto the hardening candidate. |

## Pending-entry breakdown

The 107 modified tracked entries include 83 whose current content matches cached origin/main and 24 that differ. Of the 69 untracked entries, 41 have a path and content matching files already in origin/main, four collide with origin/main paths but contain different content, and 24 are local-only paths. The 52 unique pending paths comprise 41 source and QA paths plus 11 audit-report files created later in the preserved checkout. The large ignored set is generated dependencies, builds, caches, and other ignored content; it is not included in the 52 paths.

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

## Review and disposition of the 52 unique paths

The following comparison uses the current GitHub baseline. The original checkout is preserved for further review; decisions about UI behavior are source review, not proof that every workflow was exercised.

| Paths or area | Disposition and evidence |
|---|---|
| Public controller and routes | Keep main: it includes the public media endpoint removed by the local copy. |
| QR reconciliation and sessions | Keep main: it handles seminar sessions and reconciliation without an expected member roster. |
| Dashboard, members and pastor attendance services | Keep main: it scopes the member count through the member join and supports full-name search. |
| App, router, API client and Vite | Keep the release implementations. Local adds a thesis rehearsal entry and removes V2 routes; its API selection does not provide the hardening branch's preview isolation. |
| Member picker and QR workspace | Keep main: full-name search and session date/check-in context are present, along with the ability to reconcile eligible seminar days. |
| Bible reading panel and styles | Keep main pending a focused upload compatibility check if needed. Local changes multipart header handling and reading cell sizing; main retains responsive text and cell sizing rules. |
| Dashboard and member portal | Keep main: local changes group labels to ministry labels and allows editing before the profile is available. Review wording separately if the intended scope is ministry only. |
| Events and inventory | Keep main: the event actions remain in the modal footer and the request list cancels stale requests. Local uses a different footer and replaces cancellation with unguarded fetch state. |
| Public homepage | Keep main for the hardening release. Local replaces published directory counts with fixed numbers; the separate V1 worktree supplies the homepage refresh. |
| Analytics and Bible reading reports | Keep main: local adds rehearsal export labels but drops some filter, loading, error and report checks. The rehearsal labels belong in a separate QA entry. |
| Design review | Archive as QA: the local copy adds a standalone thesis build and synthetic review data. Do not include it in the production entry. |
| System revision integration test | Keep main: local removes permission and seminar finalization assertions and shortens the setup timeout. |
| System revision browser script | Keep main: local removes event footer viewport checks, publish response checks and reading cell size checks. |
| Past attendance dialog | Keep main: the staff lookup uses the attendance endpoint rather than the general members endpoint. |
| System revision implementation document | Keep main's additional combined-candidate acceptance record; retain the local document in the snapshot. |
| Local-only rehearsal and browser scripts | Archive as QA. Browser checks target loopback; the rehearsal writer checks the actual database and account against a dedicated local schema or scoped QA target. The export script accepts a separate source connection and needs its own target review before use. |
| Local-only audit reports | Preserve as historical evidence. The current operations reports supersede their release conclusions. |

The separate V1 candidate passed 508 frontend tests across 139 files and a Node 24 production build. The hardening candidate passed its full CI run. The V1 candidate still needs its own CI and preview review before any merge.

## Safety record

- The dirty local main checkout remained unchanged.
- No source files from these 52 paths were copied into the deployment-hardening branch.
- No local-only scripts were executed against production or TiDB.
- This report is a path and version inventory; it does not claim all 52 changes have passed functional review.

## Revision-acceptance worktree preservation

Before relinking the separate worktree, SHA-256 digests were recorded for its eight V1 homepage files:

```text
cms-frontend/src/pages/public/HomePage.jsx 40EC9F5FAF06EA922F5E7B40CE8AC20E787018A46EF006C0FABDC830956A902F
cms-frontend/src/pages/public/HomePage.test.jsx 39F628899369D33AE2E3234F5FA16700ED3372AE10BC40F4DE6F559AA5AC881E
cms-frontend/src/pages/public/PublicLayout.jsx 88AC7675C6CCFD6E7CDF285C1E3F08DAE1FBDDC77BA26BE8C5901CAF5A1FB1AD
cms-frontend/src/pages/public/publicCompact.css 2A469D6BBD5A80B581585C0DB375F50CF95963F43644D1E92D5A839A7C39B950
cms-frontend/src/pages/public/HomeAgenda.jsx 0A65F8EA99458D12A96F2442286DB26AF953B725B5812579806893B926631B76
cms-frontend/src/pages/public/HomeHeroVideo.jsx 1FB6CE88DB04D781AC68593431CB73D37653EF1F20D151590C177DA64E1EA76E
cms-frontend/src/pages/public/churchVisit.js DC6AECBB657609D4B6C75401070503DA1E91DFD002D2C8874489458E203875C4
cms-frontend/src/pages/public/homePage.css D4F10E1F9E53C672E2B0D880437C2C326981618ADBE87B47AEA8CF142FFEC1DD
```

The pointer was repaired with `git worktree repair` against the original repository. The eight files were then committed on `User/v1-homepage`. The homepage test passed in the full suite after stabilizing asynchronous test waits; the combined candidate includes the hardening branch's preview isolation. A recoverable local snapshot of both sets of pending files and a verified Git bundle were also created.

The local snapshot is in `~/.codex/backups/mcc/20261215-112321`. Its manifest records SHA-256 checksums for 176 main pending entries and eight V1 files. The bundle includes the original HEAD and both candidate branches. Keep the snapshot local because pending files may contain private material.
