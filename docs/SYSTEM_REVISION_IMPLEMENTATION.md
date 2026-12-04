# CvSU system revision register

The CvSU Revisions List Form numbers 1–23 below refer to its System column. The manuscript figures at the end describe the corresponding application flows.

## Revision coverage

| Item | Workflow and primary source | Acceptance evidence |
| --- | --- | --- |
| 1 | Public layout, staff workspace, Member Portal, event form, inventory dialogs and report preview. Existing workspace colors, controls and typography are reused. | Browser captures at 390, 768, 1280 and 1440 px. The browser script checks for page-level horizontal overflow. |
| 2 | System Admin Website Content edits sermon playlists, seminar videos and the desktop video ID. `WebsiteContentPage.jsx`, `websiteContent.service.js`. | Change a draft, check the public response, publish, verify the existing page. |
| 3 | Church and mission branch directory with optional verified address, public contact and HTTPS website. `OtherPages.jsx`, `public-content.defaults.json`. | Directory displays published entries and recalculates church and branch totals. |
| 4 | Typed public content sections with separate draft and published versions, ordering, preview and an audit record. `public.routes.js`, `WebsiteContent.model.js`. | Reject stale revisions and non-admin edits. Retain current public data until publish. |
| 5 | Self-service member activation and invitation preview for a list of roster members. `ActivateMemberPage.jsx`, `MemberActivationAdminDialog.jsx`. | Confirm a simulated activation email and check the second redemption fails. |
| 6 | Match a unique active member using an approved contact and verified email. System Admin reviews exceptions. `memberActivation.service.js`, `resolveAccountMember.js`. | Verify the new account is linked to the original member ID. Check ambiguous, changed and already linked cases. |
| 7 | Registration and System Admin record a confirmed check-in for a dated past occurrence with a reason. `historicalAttendance.service.js`, `PastAttendanceDialog.jsx`. | Repeat a save, inspect the recorded day and verify no second check-in is created. |
| 8 | Published plan per year, idempotent day completion and private annual evidence. `bibleReadingYear.service.js`, `BibleReadingPanel.jsx`, `AnnualReadingTools.jsx`. | Compare the member's saved progress with the monitor. Verify proof upload, other-member denial and Pastor read-only review. |
| 9 | **Happening now** and month history use Manila schedule overlap. Public cards show the matching event's schedule and description. `eventVisibility.helper.js`, `PortalEventCalendar.jsx`, `HomePage.jsx`. | A published multi-day event remains on its days after ending. Private drafts stay out of public and member lists. |
| 10 | Authenticated route and ownership checks for the revised modules, typed inputs and explicit missing report sections. | Run route regressions and database-backed role checks, including the event report, expenses and receipts. |
| 11 | In-app notices for event and service publication, updates and cancellations, attendee registration, assignments, attendance, finance, inventory and reading proof. `notifications.service.js`, `notificationDestination.js`. | Check recipients and destinations. Transition notices use a unique recipient-and-transition key. Run delivery tests with external providers simulated or disabled. |
| 12 | Coordinator and additional active-user duties, with My event assignments. `eventWorkspace.service.js`, `MyEventAssignments.jsx`. | Verify assigned user visibility and revocation after cancellation. |
| 13 | Program committees, chairs and member-based roles. `EventAssignmentManager.jsx`, `eventWorkspace.routes.js`. | Check the assigned member, the committee's event and report rendering. |
| 14 | Active and Inactive status with an audited reason, actor and time. `members.service.js`, `MemberFormPage.jsx`. | Update an active member, inspect history and verify the status controls roster eligibility. |
| 15 | Staff member history combines confirmed service and event records. `attendance.service.js`, `pastor-attendance.service.js`, `AttendanceOverviewPage.jsx`. | Compare member history and event report against saved sessions and dated check-ins. |
| 16 | Event budget, advance and liquidation decisions from Finance Approvals, with explicit payment method and expense category selection when posting. `EventFinanceQueue.jsx`, `eventWorkspace.service.js`. | Submit as an event organizer, review independently and verify duplicate posting protection. |
| 17 | Event creation separates details, schedule and registration. Save a private draft, then publish. `EventsPage.jsx`, `events.validator.js`. | Create and publish via the UI, verify idempotent draft creation and audience visibility. |
| 18 | Event report preview, print, Excel and CSV share a completion-report payload. `EventCompletionReport.jsx`. | Download CSV and XLSX for the same selected event, validate their structure and check role projection. |
| 19 | Link event requests to stock reservation, issue or borrowing, and subsequent partial or full return. `inventory.service.js`, `inventoryUpgrade.service.js`. | Verify one stock move, repeat checkout and return calls, and reconcile the remaining balance. |
| 20 | Five dated seminar sessions and one check-in per newcomer per day. `seminarAttendance.service.js`, `SeminarAttendancePanel.jsx`. | Use a stable participant across all five days. Check repeated submissions and compare per-day and completion totals. |
| 21 | Assign an existing member as Cell Group Leader with a normalized scope. `cellGroupLeadership.service.js`, `AssignCellGroupLeaderDialog.jsx`. | Confirm the new group scope and keep access to the same member's portal data. |
| 22 | Leaders can read approved financial data for events they are assigned to. `eventWorkspaceAccess.helper.js`. | Check assigned and unassigned cases in both workspace and report, revoke access after removal, and deny church-wide Finance. |
| 23 | Inventory rejection reasons with a required explanation when **Other** is selected. `InventoryPage.jsx`, `inventory.validator.js`. | Check missing explanation is rejected and the requester can see the saved reason. |

## Access and release

- Website Content and member account matching are System Admin workflows. Applicants verify their email before activation. Missing or ambiguous matches enter the admin queue.
- Registration and System Admin record historical attendance and seminar check-ins. Pastor can monitor and review history without writing attendance through those routes.
- The Bible Reading monitor and evidence are available to Registration and Pastor. Registration publishes plans and reviews submissions. Members and linked leaders receive only their own evidence through the portal.
- General Finance and event review actions require an authorized finance grant. Leader event access is read-only and derives from an active coordinator, staff duty, program duty or committee chair assignment. Private receipts use their own authorization path.
- The public API serves published content and events. React uses Vercel in production. Express runs on Render and uses the existing TiDB database and private object storage. Routine workflow notices are persisted in the database. Manual SMS continues through Outreach and its existing permission and consent controls.
- Apply the additive database migrations before starting the API revision. Existing approved inventory requests keep their historical status. The reservation and checkout workflow applies to new reviews. Members and their existing attendance, giving, and reading progress retain their IDs.
- Confirm production mail and object storage readiness through the existing provider configuration before release. After deployment, verify the Render and Vercel commit identities and perform read-only smoke checks for each changed area. The browser automation and integration fixtures are intended for isolated QA.

## Reproduce local verification

- API regression suite from `cms-api` with `npm test`. For the database-backed revision test, migrate a disposable loopback MySQL database called `mcc_revisions_test` or `mcc_revisions_upgrade`, set `NODE_ENV=test` and `MCC_REVISIONS_INTEGRATION=true`, then run `npm test -- --runInBand --runTestsByPath test/system-revisions.integration.test.js`. The test simulates activation email and exercises private file access in local storage.
- Frontend regression suite from `cms-frontend` with `npm test` and `npm run build`.
- The local QR attendance suite uses the existing disposable `plwm_mcc` test database and its built-in target checks. Use its browser seed fixture for `cms-frontend/scripts/system-revisions-browser-e2e.mjs`, with a published 2026 reading plan and at least one payment method. Set `QR_E2E_FIXTURE_PATH` and `QR_E2E_BASE_URL` to the isolated environment, then run `node scripts/system-revisions-browser-e2e.mjs` from `cms-frontend`. The script writes captures and report samples under `output/qa/revisions`.

## Local QA results · December 4, 2026

| Check | Result |
| --- | --- |
| API regressions | 500 tests passed. The 27 database-gated tests ran in the separate MySQL jobs below. |
| MySQL 8.4 | Fresh install and pre-revision upgrade passed. The upgrade retained an existing November 2026 progress entry and installed the published 2026 reading plan. |
| Database-backed workflows | 20 QR attendance tests and all 7 system revision scenarios passed. The revision run covered activation and leadership, member status and audit history, website publishing, event visibility and notices, role-scoped finance and concurrent posting, historical and seminar attendance, inventory returns, and private reading evidence with resubmission. |
| Frontend | 258 Vitest tests passed. The production build passed with its existing Vite configuration and Excel chunk-size notices. |
| Browser | Five journeys passed across Visitor, System Admin, Finance Team, Registration Team, Pastor, and Member sessions. The run covered website draft and publish, a private event becoming visible, Finance budget approval through advance and expense posting, an event-linked equipment request and rejection, and Member Portal reading progress appearing in Registration. Captures verified the tested views at 390, 768, 1280, and 1440 px. The desktop YouTube iframe was also verified in the in-app browser. |
| Manual SMS | A separate Registration browser check verified recipient lookup, empty results, member selection, and an ineligible recipient's preview in simulation. The local configuration was restored after the check. |

The browser evidence is under `output/qa/revisions`. `event-report.csv`, `event-report.xlsx`, and `event-report.pdf` came from the same synthetic event. The CSV and workbook checks reconciled the PHP 400 approved budget and PHP 140 posted expense. The PDF was generated in Chromium from the document prepared by the report's Print action. `member-bible-large-390.png` and `reading-monitor-1280.png` show the matching reading completion.

The candidate was tested from the working tree based on `ee6209b`. Existing thesis rehearsal edits were preserved. TiDB Cloud, deployed revision checks on Render and Vercel, and production mail and private storage acceptance remain pending. The local run used synthetic accounts, disabled live SMS, and simulated activation email.

## Combined candidate acceptance · December 5, 2026

The acceptance candidate combines the 23 revisions with the V2 church pages and Watch routes from main revision `ff966ff`. The thesis rehearsal uses its separate checkout.

| Verification | Isolated QA result |
| --- | --- |
| API regressions | 503 Jest checks and seven standalone finance validator checks passed. |
| Database-backed workflows | 20 QR tests and seven system revision cases passed on MySQL 8.4.11. |
| Frontend regressions | 470 Vitest checks passed. Both the CMS and standalone public builds succeeded. |
| Chromium | Five core journeys and five expanded journeys passed across the test roles. The event form footer was verified at 390 and 768 px. The seminar picker and private proof workflow were retested after the layout and date changes. |

- Fresh MySQL 8.4.11 installation applied 132 migrations. The upgrade from the November baseline applied eight migrations and preserved the eight existing member, account, attendance, event, giving, Bible Reading, inventory, and approval fixtures. A second migration run found the upgraded schema current.
- The original browser run covers public content publication, event draft visibility, the Finance Approvals workflow and matching report exports, an event-linked inventory rejection, and shared Bible Reading progress. The expanded run exercises the historical attendance form, emailed account activation, leader assignment and transfer, five-day seminar attendance and finalization, mixed inventory returns, annual Bible Reading proof review, and the V2 public routes in both frontend builds.
- Acceptance fixed the full-name search in the member pickers, linked the past-attendance form to the attendance staff lookup, corrected completed-reading evidence uploads, and made newcomer-only seminar days eligible for reconciliation. The event form keeps its actions visible while scrolling. The attendance session picker uses each session's Manila date. The tests cover Registration, System Admin, Finance, Pastor, Member, an assigned leader, and public visitors.
- Evidence and synthetic output are in `output/qa/revisions/final-acceptance`. Activation email uses a local outbox, reading proof uses local file storage, and live SMS is disabled in QA.
- Cloud acceptance remains open. The TiDB console shows the `mcc-local-dev` branch is active. The local connection needs authorized network access and the scoped SQL credential for `qr_attendance_qa`. Live provider checks and Render and Vercel acceptance for this candidate are pending.

Run `node scripts/system-revisions-acceptance-e2e.mjs` from `cms-frontend` with the isolated QR browser fixture, `QR_E2E_BASE_URL`, a built loopback V2 server in `MCC_ACCEPTANCE_PUBLIC_URL`, and the local activation outbox file in `MCC_ACCEPTANCE_MAILBOX`. The script supports the individual journeys `activation`, `seminar`, `inventory`, `evidence`, and `publicRoutes` as command arguments. Use a disposable database with untouched historical years for the reading plan fixture.

## Manuscript figures

### System context and architecture

```mermaid
flowchart LR
  Visitor[Public visitor] --> Web[React public site]
  Member[Member or linked leader] --> Portal[React member portal]
  Staff[Authorized church staff] --> CMS[React staff workspace]
  Web --> API[Express API]
  Portal --> API
  CMS --> API
  API --> DB[(TiDB records, scopes and history)]
  API --> Storage[(Private object storage)]
  API --> Mail[Account activation email]
  API --> SMS[Outreach SMS provider]
```

The production frontend is deployed on Vercel. The Express API on Render applies route and record scope before querying TiDB or serving private files. Public data is sourced from published content and events. The API creates internal notices alongside eligible workflow changes. Outreach evaluates delivery rules before an SMS can enter the provider queue.

### Login and roster activation ERD

```mermaid
erDiagram
  ROLE ||--o{ USER : grants
  MEMBER o|--o{ USER : links
  MEMBER ||--o| MEMBER_ACTIVATION_CONTACT : has
  MEMBER_ACTIVATION_CONTACT o|--o| MEMBER_ACTIVATION_REQUEST : matches_email
  USER ||--o{ USER_SESSION : opens
  USER_SESSION ||--o{ REFRESH_TOKEN : issues
  USER ||--o{ USER_LEADER_ASSIGNMENT : receives
  MEMBER ||--o{ MEMBER_STATUS_HISTORY : records
```

The email match is an application lookup. An applicant can have an activation request before a roster contact is approved. The account-link transaction enforces one live login for each newly linked member. Legacy duplicate links stay visible for staff review.

### Revised use cases

| Actor | Use case |
| --- | --- |
| Visitor or applicant | View published content and events. Request a link and verify an email to activate a roster-linked account. |
| Member | Open personal history, calendar and assignments. Mark daily reading and submit annual evidence. |
| System Admin | Publish website content, approve account matches, manage account roles and assign existing members as leaders. |
| Registration Team | Record past attendance, monitor seminars, publish annual reading plans and review evidence. |
| Pastor | Read the attendance and Bible Reading monitors. Review SMS campaign history. |
| Event editor | Draft and publish events, assign duties and committees, and submit event finance requests. |
| Finance reviewer | Approve or reject budgets, release advances, and verify and post liquidations. |
| Assigned leader | Read the financial summary of an assigned event and see their own duties and member portal. |
| Inventory manager | Review requests, reserve, issue, check out, and record return or loss. |

### Level 3 DFD · Member activation

```mermaid
flowchart TD
  Input[Applicant submits email and name] --> Request[3.1 Apply rate limits and issue an expiring link]
  Request --> Mail[Send verification email]
  Mail --> Verify[3.2 Verify single-use token]
  Verify --> Match[3.3 Recheck approved contact and active roster match]
  Match -->|Unique eligible match| Account[3.4 Create account linked to existing member ID]
  Match -->|Missing or ambiguous| Review[3.5 Queue for System Admin review]
  Review -->|Approved contact| Mail
  Account --> Session[3.6 Sign in and load role and member scope]
  Verify <--> Requests[(Activation requests)]
  Match <--> Roster[(Members and trusted activation contacts)]
  Account --> Users[(Users and audit history)]
  Session --> Sessions[(Login sessions and refresh tokens)]
```

### Level 3 DFD · Event operations

```mermaid
flowchart TD
  Editor[Event editor] --> Draft[4.1 Validate details and save private draft]
  Draft --> Publish[4.2 Publish and notify eligible users]
  Publish --> Assign[4.3 Assign coordinators, program duties and committees]
  Publish --> Attend[4.4 Capture attendance per occurrence]
  Assign --> Resources[4.5 Request and reserve inventory]
  Resources --> Checkout[4.6 Issue equipment or record return]
  Assign --> Budget[4.7 Submit budget, advance or liquidation]
  Budget --> Finance[4.8 Independent review and posted expense]
  Attend --> Report[4.9 Assemble the authorized event completion report]
  Checkout --> Report
  Finance --> Report
  Report --> Artifacts[Preview, print, Excel and CSV]
```
