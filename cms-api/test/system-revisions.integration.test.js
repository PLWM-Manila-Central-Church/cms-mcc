"use strict";

const enabled = process.env.MCC_REVISIONS_INTEGRATION === "true";
const integration = enabled ? describe : describe.skip;

integration("system revisions on a disposable MySQL database", () => {
  let api;
  let makeAgent;
  let sequelize;
  let models;
  let mailer;
  let randomUUID;
  let dateOnly;
  const actors = {};
  const suffix = Date.now().toString(36);
  const password = "Local-revision-QA-2026!";
  let roleByName;
  let hash;

  const load = (response, status = 200) => {
    if (response.status !== status) {
      const body = response.body;
      throw new Error(`Expected HTTP ${status}, got ${response.status}: ${body?.error?.code || ""} ${body?.error?.message || body?.message || ""}`);
    }
    return response.body.data;
  };
  const login = async (email) => {
    const agent = makeAgent();
    const session = load(await agent.post("/api/auth/login").send({ email, password }));
    return { agent, ...session.user };
  };
  const makeMember = (title, fields = {}) => models.Member.create({
    first_name: title, last_name: suffix, status: "Active", ...fields,
  });
  const makeActor = async (role, label, member = null, scope = {}) => {
    const email = `${label}.${suffix}@example.com`;
    await models.User.create({
      role_id: roleByName.get(role), email, password_hash: hash, is_active: 1, force_password_change: 0,
      member_id: member?.id || null, ...scope,
    });
    return { ...await login(email), email, member };
  };
  const dateOffset = (days) => dateOnly(new Date(Date.now() + days * 86400000));

  beforeAll(async () => {
    if (process.env.NODE_ENV !== "test" || process.env.DB_HOST !== "127.0.0.1"
      || !/^mcc_revisions_(test|upgrade)$/.test(process.env.DB_NAME || "")) {
      throw new Error("Revision integration fixtures require an isolated loopback mcc_revisions_test or mcc_revisions_upgrade database.");
    }
    ({ randomUUID } = require("node:crypto"));
    dateOnly = require("../src/helpers/dateOnlyInTimezone");
    sequelize = require("../src/config/db");
    models = require("../src/models");
    mailer = require("../src/utils/mailer");
    const request = require("supertest");
    const app = require("../src/app");
    api = request(app);
    makeAgent = () => request.agent(app);
    await sequelize.authenticate();
    roleByName = new Map((await models.Role.findAll()).map(({ id, role_name }) => [role_name, id]));
    hash = await require("bcrypt").hash(password, 4);
    const group = await models.CellGroup.create({ name: `Revision QA group ${suffix}` });
    actors.admin = await makeActor("System Admin", "admin");
    actors.registration = await makeActor("Registration Team", "registration");
    actors.pastor = await makeActor("Pastor", "pastor");
    actors.finance = await makeActor("Finance Team", "finance");
    actors.member = await makeActor("Member", "member", await makeMember("Reading member"));
    actors.other = await makeActor("Member", "other", await makeMember("Second member"));
    actors.leader = await makeActor("Cell Group Leader", "leader", await makeMember("Cell leader", { cell_group_id: group.id }), { leads_cell_group_id: group.id });
  }, 60000);

  afterAll(async () => { await sequelize?.close(); });
  afterEach(() => jest.restoreAllMocks());

  test("publishes a Website Content draft only from the System Admin workspace", async () => {
    const key = "home.hero-welcome";
    const original = load(await api.get("/api/public/content"))[key];
    const sections = load(await actors.admin.agent.get("/api/public/content/manage"));
    const { revision } = sections.find((section) => section.key === key);
    const path = `/api/public/content/manage/${key}`;
    const value = `Website QA ${suffix}`;
    await actors.registration.agent.put(path).send({ value, revision, publish: true }).expect(403);
    const draft = load(await actors.admin.agent.put(path).send({ value, revision, publish: false }));
    expect(load(await api.get("/api/public/content"))[key]).toBe(original);
    await actors.admin.agent.put(path).send({ value, revision, publish: true }).expect(409);
    const published = load(await actors.admin.agent.put(path).send({ value, revision: draft.revision, publish: true }));
    expect(load(await api.get("/api/public/content"))[key]).toBe(value);
    load(await actors.admin.agent.put(path).send({ value: original, revision: published.revision, publish: true }));
  });

  test("activates the existing member, rejects reusing the link, and preserves the member through leadership", async () => {
    const email = `activate.${suffix}@example.com`;
    const group = await models.CellGroup.create({ name: `Activate QA group ${suffix}` });
    const member = await makeMember("Activation QA", { email, cell_group_id: group.id });
    const send = jest.spyOn(mailer, "sendMemberActivation").mockResolvedValue({ messageId: "local-fixture" });
    const path = "/api/users/member-activation/invitations";
    const request = { member_ids: [member.id] };
    expect(load(await actors.admin.agent.post(`${path}/preview`).send(request))[0].eligible).toBe(true);
    expect(load(await actors.admin.agent.post(path).send(request))[0].email_sent).toBe(true);
    const url = new URL(send.mock.calls[0][0].activationUrl);
    const token = new URLSearchParams(url.hash.slice(1)).get("token");
    const confirm = "/api/auth/member-activation/confirm";
    const credentials = { token, new_password: password };
    expect(load(await api.post(confirm).send(credentials)).status).toBe("completed");
    await api.post(confirm).send(credentials).expect(400);
    const account = await login(email);
    expect(account.memberId).toBe(member.id);
    const change = { member_id: member.id, reason: "Approved revision QA assignment." };
    await actors.registration.agent.post(`/api/cellgroups/${group.id}/leader`).send(change).expect(403);
    load(await actors.admin.agent.post(`/api/cellgroups/${group.id}/leader`).send(change));
    const promoted = await login(email);
    expect(promoted.roleName).toBe("Leader");
    expect(load(await promoted.agent.get("/api/member-portal/profile")).id).toBe(member.id);
  });

  test("requires a status reason and records the actor once when the same change is retried", async () => {
    const member = await makeMember("Status QA");
    const path = `/api/members/${member.id}`;
    await actors.registration.agent.put(path).send({ status: "Inactive" }).expect(403);
    await actors.admin.agent.put(path).send({ status: "Inactive" }).expect(400);
    const payload = { status: "Inactive", status_reason: "Confirmed roster status during isolated QA." };
    const inactive = load(await actors.admin.agent.put(path).send(payload));
    expect(inactive.status).toBe("Inactive");
    load(await actors.admin.agent.put(path).send(payload));
    const history = await models.MemberStatusHistory.findAll({ where: { member_id: member.id, new_status: "Inactive" } });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ old_status: "Active", changed_by: actors.admin.id, reason: payload.status_reason });
    expect(history[0].createdAt).toBeTruthy();
    const invitation = load(await actors.admin.agent.post("/api/users/member-activation/invitations/preview").send({ member_ids: [member.id] }));
    expect(invitation[0].eligible).toBe(false);
  });

  test("publishes a private event, scopes finance to assignees, and reviews its budget from Finance", async () => {
    const payload = {
      title: `Revision QA event ${suffix}`, start_date: dateOffset(9), end_date: dateOffset(9),
      lifecycle_status: "draft", request_key: randomUUID(),
    };
    const event = load(await actors.admin.agent.post("/api/events").send(payload), 201);
    expect(load(await actors.admin.agent.post("/api/events").send(payload), 201).id).toBe(event.id);
    await actors.leader.agent.get(`/api/events/${event.id}`).expect(404);
    expect(load(await actors.member.agent.get("/api/member-portal/events")).some(({ id }) => id === event.id)).toBe(false);
    load(await actors.admin.agent.post(`/api/events/${event.id}/staff-assignments`).send({
      user_id: actors.finance.id, duty: "Oversee purchasing",
    }), 201);
    const countFinanceNotices = (type) => models.Notification.count({ where: { user_id: actors.finance.id, reference_id: event.id, type } });
    expect(await countFinanceNotices("event_published")).toBe(0);
    load(await actors.admin.agent.post(`/api/events/${event.id}/publish`).send({}));
    load(await actors.admin.agent.post(`/api/events/${event.id}/publish`).send({}));
    expect(await countFinanceNotices("event_published")).toBe(1);
    load(await actors.admin.agent.put(`/api/events/${event.id}`).send({ location: "Revised main hall" }));
    expect(await countFinanceNotices("event_rescheduled")).toBe(1);
    expect(load(await actors.member.agent.get("/api/member-portal/events")).some(({ id }) => id === event.id)).toBe(true);
    const budget = load(await actors.admin.agent.post(`/api/events/${event.id}/budgets`).send({
      title: "Equipment", total_requested: 350, submit_immediately: true,
    }), 201);
    const queue = load(await actors.finance.agent.get("/api/events/finance-queue"));
    expect(queue.budgets.some(({ id }) => id === budget.id)).toBe(true);
    const path = `/api/events/${event.id}/budgets/${budget.id}/approve`;
    await actors.admin.agent.post(path).send({ total_approved: 300 }).expect(409);
    load(await actors.finance.agent.post(path).send({ total_approved: 300 }));
    const reportPath = `/api/events/${event.id}/completion-report`;
    expect(load(await actors.leader.agent.get(reportPath)).finance).toBeNull();
    const duty = load(await actors.admin.agent.post(`/api/events/${event.id}/staff-assignments`).send({
      user_id: actors.leader.id, duty: "Coordinate equipment",
    }), 201);
    const report = load(await actors.leader.agent.get(reportPath));
    expect(report.finance.approved_budget).toBe(300);
    await actors.leader.agent.get("/api/finance/records").expect(403);
    await actors.member.agent.get("/api/finance/records").expect(403);
    load(await actors.admin.agent.post(`/api/events/${event.id}/staff-assignments/${duty.id}/cancel`).send({}));
    expect(load(await actors.leader.agent.get(reportPath)).finance).toBeNull();

    const advance = load(await actors.admin.agent.post(`/api/events/${event.id}/cash-advances`).send({
      budget_id: budget.id, recipient_name: "Revision QA buyer", amount_released: 200,
    }), 201);
    const advanceQueue = load(await actors.finance.agent.get("/api/events/finance-queue"));
    expect(advanceQueue.advances.some(({ id }) => id === advance.id)).toBe(true);
    const released = load(await actors.finance.agent.post(`/api/events/${event.id}/cash-advances/${advance.id}/release`).send({}));
    expect(released.status).toBe("released");
    expect(await models.Expense.count({ where: { event_id: event.id } })).toBe(0);
    const expenses = { cash_advance_id: advance.id, submit_immediately: true, items: [{ description: "Equipment rental", amount: 140 }] };
    const liquidation = load(await actors.admin.agent.post(`/api/events/${event.id}/liquidations`).send(expenses), 201);
    await actors.admin.agent.post(`/api/events/${event.id}/liquidations`).send(expenses).expect(409);
    const post = `/api/events/${event.id}/liquidations/${liquidation.id}/verify-and-post`;
    await actors.admin.agent.post(post).send({}).expect(409);
    const invalid = await actors.finance.agent.post(post).send({ default_category_id: 4294967295 }).expect(409);
    expect(invalid.body.error?.code ?? invalid.body.code).toBe("EVENT_EXPENSE_CATEGORY_REQUIRED");
    const category = await models.ExpenseCategory.create({ category_name: `Revision QA rental ${suffix}` });
    const method = await models.PaymentMethod.create({ method_name: `Revision QA payment ${suffix}` });
    const request = { default_category_id: category.id, payment_method_id: method.id };
    const postings = (await Promise.all([actors.finance.agent.post(post).send(request), actors.finance.agent.post(post).send(request)])).map(response => load(response));
    expect(postings[0].posted_expense_ids).toEqual(postings[1].posted_expense_ids);
    expect(await models.Expense.count({ where: { event_id: event.id } })).toBe(1);
    expect(load(await actors.admin.agent.get(reportPath)).finance).toMatchObject({
      approved_budget: 300, cash_advanced: 200, actual_posted_expenses: 140, variance: 160, returned_cash: 60,
    });

    load(await actors.admin.agent.patch(`/api/events/${event.id}/status`).send({ status: "Cancelled" }));
    expect(await countFinanceNotices("event_cancelled")).toBe(1);
  });

  test("records historical check-ins and five daily seminar sessions with a stable newcomer ID", async () => {
    const dates = Array.from({ length: 5 }, (_, index) => dateOffset(-7 + index));
    const event = await models.Event.create({
      title: `Revision QA seminar ${suffix}`, start_date: dates[0], end_date: dates[4],
      start_time: "19:00:00", end_time: "21:00:00", status: "Completed", created_by: actors.admin.id,
    });
    const path = `/api/attendance/seminars/${event.id}`;
    const setup = load(await actors.registration.agent.post(`${path}/days`).send({}));
    expect(setup.days.map(({ date }) => date)).toEqual(dates);
    const guest = load(await actors.registration.agent.post(`${path}/participants`).send({
      full_name: "Revision QA newcomer", request_key: randomUUID(),
    }), 201);
    for (const day of setup.days) {
      const checkIn = `${path}/days/${day.id}/participants/${guest.id}`;
      expect(load(await actors.registration.agent.put(checkIn).send({ reason: "Verified previous occurrence." })).already_recorded).toBe(false);
      expect(load(await actors.registration.agent.put(checkIn).send({ reason: "Verified previous occurrence." })).already_recorded).toBe(true);
    }
    const history = {
      activity_type: "event", activity_id: event.id, session_id: setup.days[2].session_id,
      member_id: actors.member.member.id, date: dates[2], reason: "Recorded from signed attendance sheet.",
    };
    const { id, first_name, last_name } = actors.member.member;
    const lookup = "/api/attendance/pastor-report/members?search=" + encodeURIComponent(first_name + " " + last_name);
    expect(load(await actors.registration.agent.get(lookup))).toContainEqual({ id, first_name, last_name, status: "Active" });
    await actors.finance.agent.get(lookup).expect(403);
    await actors.pastor.agent.post("/api/attendance/historical").send(history).expect(403);
    await actors.registration.agent.post("/api/attendance/historical").send(history).expect(201);
    await actors.registration.agent.post("/api/attendance/historical").send(history).expect(200);
    const records = load(await actors.registration.agent.get(`/api/attendance/member/${history.member_id}/history?activity_type=all`));
    expect(records.records.some(row => row.activity_id === event.id && row.activity_date === dates[2])).toBe(true);
    await models.SystemSetting.update({ value: "true" }, { where: { key: "qr_attendance_enabled" } });
    const sessionPath = "/api/qr-attendance/sessions/" + setup.days[4].session_id;
    const summary = load(await actors.registration.agent.get(sessionPath + "/summary"));
    expect(summary).toMatchObject({ can_reconcile: true, expected_count: null, finalization_status: "provisional" });
    const finalization = { expected_activity_revision: summary.activity_revision, reason: "Verified the seminar day attendance sheet." };
    await actors.pastor.agent.post(sessionPath + "/finalize").send(finalization).expect(403);
    expect(load(await actors.registration.agent.post(sessionPath + "/finalize").send(finalization)))
      .toMatchObject({ finalized: true, expected_count: null });
    expect(load(await actors.registration.agent.get(sessionPath + "/summary")))
      .toMatchObject({ finalization_status: "finalized", expected_count: null });

    const report = load(await actors.admin.agent.get(`/api/events/${event.id}/completion-report`));
    expect(report.seminar.completed).toBe(1);
    expect(report.attendance.confirmed_check_ins).toBe(1);
    expect(report.seminar.days[4]).toMatchObject({ finalized: true, finalized_attended: 1 });
  });

  test("reserves stock and reconciles a reusable loan once per checkout and return key", async () => {
    const item = await models.InventoryItem.create({ name: `Revision QA equipment ${suffix}`, quantity: 5, item_type: "reusable_asset" });
    const requested = load(await actors.admin.agent.post("/api/inventory/requests").send({
      item_id: item.id, quantity: 3, request_key: randomUUID(),
    }), 201);
    const path = `/api/inventory/requests/${requested.id}`;
    await actors.admin.agent.patch(`${path}/review`).send({ status: "rejected", rejection_reason: "other" }).expect(422);
    expect(load(await actors.admin.agent.patch(`${path}/review`).send({ status: "approved" })).fulfillment_state).toBe("reserved");
    await item.reload();
    expect([item.quantity, item.reserved_quantity]).toEqual([5, 3]);
    const issue = { borrower_name: "Revision QA borrower", due_return_date: dateOffset(1) };
    expect(load(await actors.admin.agent.post(`${path}/fulfill`).send(issue)).fulfillment_state).toBe("issued");
    load(await actors.admin.agent.post(`${path}/fulfill`).send(issue));
    const loan = await models.InventoryBorrowing.findOne({ where: { request_id: requested.id } });
    expect(await models.InventoryBorrowing.count({ where: { request_id: requested.id } })).toBe(1);
    const returnPath = `/api/inventory/borrowings/${loan.id}/return`;
    const first = { quantity_returned: 1, return_condition: "Lost", return_key: randomUUID() };
    expect(load(await actors.admin.agent.post(returnPath).send(first)).status).toBe("partially_returned");
    expect(load(await actors.admin.agent.post(returnPath).send(first)).quantity_returned).toBe(1);
    expect(load(await actors.admin.agent.post(returnPath).send({ quantity_returned: 2, return_condition: "Good", return_key: randomUUID() })).quantity_returned).toBe(3);
    await item.reload();
    expect([item.quantity, item.reserved_quantity]).toEqual([4, 0]);
  });

  test("protects reading proof file access and reconciles progress into the Registration monitor", async () => {
    const year = Array.from({ length: 24 }, (_, i) => 2025 - i);
    const Plans = require("../src/models/BibleReadingPlan.model");
    const existing = new Set((await Plans.findAll()).map(({ year }) => year));
    const selected = year.find(value => !existing.has(value));
    if (!selected) throw new Error("Use a newly migrated disposable database for the reading acceptance fixture.");
    const month = `${selected}-02`;
    const day = `${month}-01`;
    const plan = { year: selected, months: { [month]: { [day]: { ot: "Genesis 1" } } } };
    await actors.pastor.agent.post("/api/bible-reading/plans").send(plan).expect(403);
    await actors.registration.agent.post("/api/bible-reading/plans").send(plan).expect(201);
    for (let i = 0; i < 2; i++) {
      load(await actors.member.agent.put(`/api/member-portal/bible-reading/${day}`).send({ completed: true }));
    }
    const monitor = load(await actors.registration.agent.get(`/api/bible-reading/summary?month=${month}&search=Reading`));
    expect(monitor.members.find(row => row.member_id === actors.member.member.id).completed).toBe(1);
    const nextYear = Number(dateOffset(0).slice(0, 4)) + 1;
    const newYear = load(await actors.member.agent.get(`/api/member-portal/bible-reading?month=${nextYear}-01`));
    expect(newYear.count).toBe(0);
    expect(newYear.target).toBe(0);
    const photo = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+VvU0AAAAASUVORK5CYII=", "base64");
    const sendProof = async () => load(await actors.member.agent.post(`/api/member-portal/bible-reading/proofs/${selected}`)
      .attach("evidence", photo, { filename: "revision-qa.png", contentType: "image/png" }), 201);
    const proof = await sendProof();
    await actors.other.agent.get(`/api/member-portal/bible-reading/proofs/${proof.id}/file`).expect(404);
    await actors.pastor.agent.get(`/api/bible-reading/proofs/${proof.id}/file`).expect(200).expect("Cache-Control", "private, no-store");
    await actors.pastor.agent.patch(`/api/bible-reading/proofs/${proof.id}`).send({ decision: "approved" }).expect(403);
    const returned = load(await actors.registration.agent.patch(`/api/bible-reading/proofs/${proof.id}`).send({ decision: "returned", reason: "Please upload a clearer image." }));
    expect(returned.review_reason).toBe("Please upload a clearer image.");
    const resubmitted = await sendProof();
    expect(resubmitted.id).not.toBe(proof.id);
    const reviewed = load(await actors.registration.agent.patch(`/api/bible-reading/proofs/${resubmitted.id}`).send({ decision: "approved" }));
    expect(reviewed.status).toBe("approved");
    const Proof = require("../src/models/BibleReadingProof.model");
    const { deleteStoredFile } = require("../src/middlewares/upload-s3");
    for (const { id } of [proof, resubmitted]) {
      const stored = await Proof.findByPk(id);
      await deleteStoredFile(stored.storage_key);
    }
  });
});
