"use strict";

const sequelize = require("../config/db");
const { Op } = require("sequelize");
const AppError = require("../helpers/AppError");
const auditLog = require("../helpers/auditLog.helper");
const { canSeeEvent, isEventPublished } = require("../helpers/eventVisibility.helper");
const dateOnlyInTimezone = require("../helpers/dateOnlyInTimezone");
const { notifyActivity } = require("./notifications.service");
const {
  Event,
  EventCommittee,
  EventAssignment,
  EventStaffAssignment,
  EventProgramItem,
  EventBudget,
  EventBudgetItem,
  EventCashAdvance,
  EventLiquidation,
  EventLiquidationItem,
  EventApproval,
  EventRegistration,
  InventoryRequest,
  InventoryItem,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  Member,
  Fund,
  Account,
  User,
  Role,
} = require("../models");

const money = (v) => Math.round((Number(v) || 0) * 100) / 100;
const findRows = (model, options) => model.findAll(options);
const countRows = (model, options) => model.count(options);

const requiredText = (value, limit, label) => {
  const text = String(value || "").trim();
  if (!text || text.length > limit) throw AppError.badRequest("VALIDATION_ERROR", `${label} must be between 1 and ${limit} characters.`);
  return text;
};

const activeUser = async (id, transaction) => {
  const user = await User.findOne({ where: { id, is_active: 1, is_deleted: 0 }, attributes: ["id", "email", "member_id"], transaction });
  if (!user) throw AppError.badRequest("INVALID_ASSIGNEE", "Select an active account.");
  return user;
};

const activeMember = async (id, transaction) => {
  const member = await Member.findOne({ where: { id, is_deleted: 0, status: "Active" }, attributes: ["id"], transaction });
  if (!member) throw AppError.badRequest("INVALID_ASSIGNEE", "Select an active member.");
  return member;
};

const lockEvent = async (eventId, user, transaction) => {
  const event = await Event.findByPk(eventId, { transaction, lock: transaction.LOCK.UPDATE });
  if (!event || !canSeeEvent(event, user)) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
  if (event.status === "Cancelled") throw AppError.conflict("INVALID_STATE", "Cancelled events cannot be assigned.");
  return event;
};

const notifyAssignment = (userIds, event, message, transitionKey, transaction) => {
  if (!isEventPublished(event)) return;
  return notifyActivity({
    userIds, type: "event_assignment", message, reference_id: event.id,
    reference_type: "event_assignment", transitionKey, transaction,
  });
};

const financeNotice = (userIds, eventId, type, message, transitionKey, transaction) => notifyActivity({
  userIds, type, message, reference_id: Number(eventId), reference_type: "event_finance", transitionKey, transaction,
});

const financeReviewers = async (transaction) => {
  const roles = await Role.findAll({ where: { role_name: { [Op.in]: ["Finance Team", "System Admin"] } }, attributes: ["id"], transaction });
  if (!roles.length) return [];
  const users = await User.findAll({ where: { role_id: { [Op.in]: roles.map(({ id }) => id) }, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction });
  return users.map(({ id }) => id);
};

exports.getEventFinanceQueue = async () => {
  const include = [{ model: Event, as: "event", required: true, attributes: ["id", "title", "start_date"] }];
  const [budgets, advances, liquidations] = await Promise.all([
    EventBudget.findAll({ where: { status: "submitted", is_deleted: 0 }, include, order: [["id", "DESC"]] }),
    EventCashAdvance.findAll({ where: { status: { [Op.in]: ["requested", "approved"] }, is_deleted: 0 }, include, order: [["id", "DESC"]] }),
    EventLiquidation.findAll({
      where: { status: { [Op.in]: ["submitted", "verified"] }, is_deleted: 0 },
      include: [...include, { model: EventLiquidationItem, as: "items", where: { is_deleted: 0 }, required: false }],
      order: [["id", "DESC"]],
    }),
  ]);
  return { budgets, advances, liquidations };
};

exports.searchEventAssignees = async (query) => {
  const search = String(query || "").trim().slice(0, 100);
  if (search.length < 2) return [];
  const rows = await User.findAll({
    where: { is_active: 1, is_deleted: 0, email: { [Op.like]: `%${search}%` } },
    attributes: ["id", "email"], order: [["email", "ASC"]], limit: 20,
  });
  return rows.map((row) => ({ id: row.id, label: row.email }));
};

exports.setCoordinator = async (eventId, accountId, actor) => sequelize.transaction(async (transaction) => {
  const event = await lockEvent(eventId, actor, transaction);
  const account = accountId ? await activeUser(accountId, transaction) : null;
  const previous = event.coordinator_user_id;
  if (Number(previous) === Number(account?.id || 0)) return { id: account?.id || null, label: account?.email || null };
  await event.update({ coordinator_user_id: account?.id || null }, { transaction });
  const version = event.updatedAt?.toISOString() || new Date().toISOString();
  await notifyAssignment([previous], event, `Your coordinator assignment for “${event.title}” ended.`, `coordinator-ended:${version}`, transaction);
  await notifyAssignment([account?.id], event, `You were assigned to coordinate “${event.title}”.`, `coordinator:${version}`, transaction);
  await auditLog.log({ userId: actor.userId, action: "UPDATE_EVENT_COORDINATOR", targetTable: "events", targetId: event.id, oldValues: { coordinator_user_id: previous }, newValues: { coordinator_user_id: account?.id || null } }, { transaction });
  return { id: account?.id || null, label: account?.email || null };
});

exports.assignEventStaff = async (eventId, payload, actor) => sequelize.transaction(async (transaction) => {
  const event = await lockEvent(eventId, actor, transaction);
  const account = await activeUser(payload.user_id, transaction);
  const duty = requiredText(payload.duty, 120, "Duty");
  const where = { event_id: event.id, user_id: account.id };
  let assignment = await EventStaffAssignment.findOne({ where, transaction });
  if (assignment?.status === "assigned" && assignment.duty === duty) return assignment;
  const oldValues = assignment?.toJSON?.();
  const values = { duty, status: "assigned", assigned_by: actor.userId };
  if (assignment) await assignment.update(values, { transaction });
  else assignment = await EventStaffAssignment.create({ ...where, ...values }, { transaction });
  await notifyAssignment([account.id], event, `You were assigned a duty for “${event.title}”.`, `staff:${assignment.id}:${assignment.updatedAt?.toISOString()}`, transaction);
  await auditLog.log({ userId: actor.userId, action: "ASSIGN_EVENT_STAFF", targetTable: "event_staff_assignments", targetId: assignment.id, oldValues, newValues: values }, { transaction });
  return assignment;
});

exports.cancelEventStaff = async (eventId, assignmentId, actor) => sequelize.transaction(async (transaction) => {
  const event = await lockEvent(eventId, actor, transaction);
  const assignment = await EventStaffAssignment.findOne({ where: { id: assignmentId, event_id: event.id }, transaction });
  if (!assignment) throw AppError.notFound("RECORD_NOT_FOUND", "Assignment not found");
  if (assignment.status === "cancelled") return assignment;
  await assignment.update({ status: "cancelled" }, { transaction });
  await notifyAssignment([assignment.user_id], event, `Your duty for “${event.title}” was cancelled.`, `staff-cancel:${assignment.id}:${assignment.updatedAt?.toISOString()}`, transaction);
  await auditLog.log({ userId: actor.userId, action: "CANCEL_EVENT_ASSIGNMENT", targetTable: "event_staff_assignments", targetId: assignment.id }, { transaction });
  return assignment;
});

exports.getMyEventAssignments = async (user) => {
  const [staff, member, chaired, coordinated] = await Promise.all([
    EventStaffAssignment.findAll({ where: { user_id: user.userId, status: "assigned" } }),
    user.memberId ? EventAssignment.findAll({ where: { member_id: user.memberId, is_deleted: 0, status: { [Op.ne]: "cancelled" } } }) : [],
    user.memberId ? EventCommittee.findAll({ where: { chair_member_id: user.memberId, is_deleted: 0 } }) : [],
    Event.findAll({ where: { coordinator_user_id: user.userId }, attributes: ["id"] }),
  ]);
  const ids = [...new Set([...staff, ...member, ...chaired].map((row) => row.event_id).concat(coordinated.map(({ id }) => id)))];
  if (!ids.length) return [];
  const events = await Event.findAll({ where: { id: { [Op.in]: ids } }, attributes: ["id", "title", "status", "lifecycle_status", "start_date", "end_date", "start_time", "location"], order: [["start_date", "ASC"]] });
  return events.filter((event) => isEventPublished(event) && event.status !== "Cancelled").map((event) => ({
    event,
    duties: [
      ...(coordinated.some(({ id }) => id === event.id) ? ["Event coordinator"] : []),
      ...staff.filter((row) => row.event_id === event.id).map((row) => row.duty),
      ...member.filter((row) => row.event_id === event.id).map((row) => row.role_title),
      ...chaired.filter((row) => row.event_id === event.id).map((row) => `Chair · ${row.name}`),
    ],
  }));
};

exports.getWorkspaceSummary = async ({ fullFinance = false } = {}) => {
  const [upcoming, ongoing, pendingBudgets, pendingLiquidations, activeAdvances] = await Promise.all([
    countRows(Event, { where: { status: "Upcoming", is_deleted: 0, lifecycle_status: "published" } }),
    countRows(Event, { where: { status: "Ongoing", is_deleted: 0, lifecycle_status: { [Op.in]: ["published", "ongoing"] } } }),
    fullFinance ? countRows(EventBudget, { where: { status: "submitted", is_deleted: 0 } }) : null,
    fullFinance ? countRows(EventLiquidation, { where: { status: "submitted", is_deleted: 0 } }) : null,
    fullFinance ? countRows(EventCashAdvance, { where: { status: "released", is_deleted: 0 } }) : null,
  ]);
  return {
    upcoming_events: upcoming,
    ongoing_events: ongoing,
    pending_budgets: pendingBudgets,
    pending_liquidations: pendingLiquidations,
    active_cash_advances: activeAdvances,
  };
};

exports.getEventWorkspace = async (eventId, { event = null, finance = "full", memberScope = null } = {}) => {
  event = event || await Event.findByPk(eventId);
  if (!event) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");

  const [
    committees,
    assignments,
    program,
    budgets,
    cashAdvances,
    liquidations,
    inventoryRequests,
    postedExpenses,
    registrationsCount,
    staffAssignments,
    coordinator,
  ] = await Promise.all([
    findRows(EventCommittee, {
      where: { event_id: event.id, is_deleted: 0 },
      include: [{ model: Member, as: "chair", attributes: ["id", "first_name", "last_name"], required: false }],
      order: [["name", "ASC"]],
    }),
    findRows(EventAssignment, {
      where: { event_id: event.id, is_deleted: 0 },
      include: [
        { model: Member, as: "member", attributes: ["id", "first_name", "last_name"], required: false },
        { model: EventCommittee, as: "committee", attributes: ["id", "name"], required: false },
      ],
      order: [["id", "ASC"]],
    }),
    findRows(EventProgramItem, {
      where: { event_id: event.id, is_deleted: 0 },
      order: [["sort_order", "ASC"], ["start_time", "ASC"]],
    }),
    finance !== "none" ? findRows(EventBudget, {
      where: { event_id: event.id, is_deleted: 0 },
      include: [
        { model: EventBudgetItem, as: "items", where: { is_deleted: 0 }, required: false },
        { model: Fund, as: "fund", attributes: ["id", "name"], required: false },
      ],
      order: [["id", "DESC"]],
    }) : [],
    finance !== "none" ? findRows(EventCashAdvance, {
      where: { event_id: event.id, is_deleted: 0 },
      include: [
        { model: Account, as: "account", attributes: ["id", "name"], required: false },
        { model: Fund, as: "fund", attributes: ["id", "name"], required: false },
      ],
      order: [["id", "DESC"]],
    }) : [],
    finance === "full" || finance === "proposer" ? findRows(EventLiquidation, {
      where: { event_id: event.id, is_deleted: 0 },
      include: [{ model: EventLiquidationItem, as: "items", where: { is_deleted: 0 }, required: false }],
      order: [["id", "DESC"]],
    }) : [],
    findRows(InventoryRequest, {
      where: { event_id: event.id },
      include: [{ model: InventoryItem, as: "item", attributes: ["id", "name", "unit"], required: false }],
      order: [["id", "DESC"]],
    }),
    finance === "full" || finance === "assigned" ? findRows(Expense, {
      where: { event_id: event.id, is_deleted: 0, status: "paid" },
      order: [["date", "DESC"]],
    }) : [],
    countRows(EventRegistration, {
      where: { event_id: event.id, is_deleted: 0 },
      ...(memberScope ? { include: [{ model: Member, as: "member", where: memberScope, attributes: [], required: true }] } : {}),
    }),
    EventStaffAssignment.findAll({ where: { event_id: event.id, status: "assigned" }, order: [["id", "ASC"]] }),
    event.coordinator_user_id ? User.findOne({ where: { id: event.coordinator_user_id, is_deleted: 0 }, attributes: ["id", "member_id", "email"] }) : null,
  ]);

  const staffUsers = staffAssignments.length ? await User.findAll({
    where: { id: { [Op.in]: staffAssignments.map(({ user_id }) => user_id) }, is_deleted: 0 }, attributes: ["id", "email"],
  }) : [];
  const staffLabels = new Map(staffUsers.map(({ id, email }) => [Number(id), email]));

  const approvedBudget = money(
    budgets.filter((b) => b.status === "approved").reduce((s, b) => s + money(b.total_approved ?? b.total_requested), 0)
  );
  const requestedBudget = money(budgets.reduce((s, b) => s + money(b.total_requested), 0));
  const releasedAdvances = money(
    cashAdvances.filter((a) => ["released", "liquidated"].includes(a.status)).reduce((s, a) => s + money(a.amount_released), 0)
  );
  const unliquidatedAdvances = money(
    cashAdvances.filter((a) => a.status === "released").reduce((s, a) => s + money(a.amount_released), 0)
  );
  const actualPostedSpent = money(postedExpenses.reduce((s, e) => s + money(e.amount), 0));
  const returnedCash = money(
    liquidations.filter((l) => l.status === "posted").reduce((s, l) => s + money(l.amount_returned), 0)
  );
  const reimbursementDue = money(
    liquidations.filter((l) => l.status === "posted").reduce((s, l) => s + money(l.amount_reimbursed), 0)
  );

  const checklist = [
    { key: "program", label: "Program schedule drafted", done: program.length > 0 },
    { key: "committees", label: "Committees & volunteers assigned", done: committees.length > 0 || assignments.length > 0 },
    { key: "budget", label: "Event budget approved", done: budgets.some((b) => b.status === "approved") },
    { key: "liquidation", label: "All released cash advances liquidated", done: cashAdvances.filter((a) => a.status === "released").length === 0 },
    { key: "completion", label: "Event marked Completed", done: event.status === "Completed" },
  ];

  return {
    event,
    registrations_count: registrationsCount,
    committees,
    assignments,
    program,
    coordinator: coordinator ? { id: coordinator.id, label: coordinator.email } : null,
    staff_assignments: staffAssignments.map((row) => ({ id: row.id, user_id: row.user_id, duty: row.duty, label: staffLabels.get(Number(row.user_id)) || "Account unavailable" })),
    budgets,
    cash_advances: cashAdvances,
    liquidations,
    inventory_requests: inventoryRequests,
    posted_expenses: postedExpenses,
    financial_summary: {
      requested_budget: requestedBudget,
      approved_budget: approvedBudget,
      cash_advanced: releasedAdvances,
      unliquidated_advances: unliquidatedAdvances,
      actual_posted_expenses: actualPostedSpent,
      variance: money(approvedBudget - actualPostedSpent),
      returned_cash: returnedCash,
      reimbursement_due: reimbursementDue,
    },
    checklist,
  };
};

// ── Committees & Assignments
exports.createCommittee = async (eventId, payload, actor) => sequelize.transaction(async (transaction) => {
  const event = await lockEvent(eventId, actor, transaction);
  const name = requiredText(payload.name, 120, "Committee name");
  if (payload.chair_member_id) await activeMember(payload.chair_member_id, transaction);
  const existing = await EventCommittee.findOne({ where: { event_id: event.id, name, is_deleted: 0 }, transaction });
  if (existing) throw AppError.conflict("DUPLICATE_COMMITTEE", "A committee with this name already exists.");
  const created = await EventCommittee.create({
    event_id: event.id, name, chair_member_id: payload.chair_member_id || null,
    responsibilities: payload.responsibilities || null,
  }, { transaction });
  if (created.chair_member_id) {
    const users = await User.findAll({ where: { member_id: created.chair_member_id, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction });
    await notifyAssignment(users.map(({ id }) => id), event, `You were assigned to chair “${name}” for “${event.title}”.`, `chair:${created.id}`, transaction);
  }
  await auditLog.log({ userId: actor.userId, action: "CREATE_EVENT_COMMITTEE", targetTable: "event_committees", targetId: created.id }, { transaction });
  return created;
});

exports.createAssignment = async (eventId, payload, actor) => sequelize.transaction(async (transaction) => {
  const event = await lockEvent(eventId, actor, transaction);
  const member = await activeMember(payload.member_id, transaction);
  const roleTitle = requiredText(payload.role_title, 120, "Role title");
  if (payload.committee_id && !await EventCommittee.findOne({
    where: { id: payload.committee_id, event_id: event.id, is_deleted: 0 }, transaction,
  })) throw AppError.badRequest("INVALID_COMMITTEE", "Select a committee from this event.");
  const key = { event_id: event.id, committee_id: payload.committee_id || null, member_id: member.id, role_title: roleTitle };
  const existing = await EventAssignment.findOne({ where: { ...key, is_deleted: 0, status: { [Op.ne]: "cancelled" } }, transaction });
  if (existing) return existing;
  const created = await EventAssignment.create({ ...key, task_notes: payload.task_notes || null, status: "assigned" }, { transaction });
  const users = await User.findAll({ where: { member_id: member.id, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction });
  await notifyAssignment(users.map(({ id }) => id), event, `You were assigned a program role for “${event.title}”.`, `program-role:${created.id}`, transaction);
  await auditLog.log({ userId: actor.userId, action: "CREATE_EVENT_ASSIGNMENT", targetTable: "event_assignments", targetId: created.id }, { transaction });
  return created;
});

exports.updateAssignmentStatus = async (eventId, assignmentId, status, actor) => sequelize.transaction(async (transaction) => {
  const allowed = ["assigned", "confirmed", "completed", "cancelled"];
  if (!allowed.includes(status)) throw AppError.badRequest("VALIDATION_ERROR", "Invalid assignment status.");
  const event = await lockEvent(eventId, actor, transaction);
  const row = await EventAssignment.findOne({ where: { id: assignmentId, event_id: eventId, is_deleted: 0 }, transaction });
  if (!row) throw AppError.notFound("RECORD_NOT_FOUND", "Assignment not found");
  if (row.status === status) return row;
  if (row.status === "cancelled") throw AppError.conflict("INVALID_STATE", "Create a new assignment to restore a cancelled duty.");
  const previous = row.status;
  await row.update({ status }, { transaction });
  if (status === "cancelled") {
    const users = await User.findAll({ where: { member_id: row.member_id, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction });
    await notifyAssignment(users.map(({ id }) => id), event, `Your program duty for “${event.title}” was cancelled.`, `program-cancel:${row.id}`, transaction);
  }
  await auditLog.log({ userId: actor.userId, action: "UPDATE_EVENT_ASSIGNMENT", targetTable: "event_assignments", targetId: row.id, oldValues: { status: previous }, newValues: { status } }, { transaction });
  return row;
});

// ── Program Builder
exports.createProgramItem = async (eventId, payload, user) => {
  const title = String(payload.title || "").trim();
  if (!title) throw AppError.badRequest("VALIDATION_ERROR", "Program item title is required.");
  const created = await EventProgramItem.create({
    event_id: Number(eventId),
    sort_order: Number(payload.sort_order || 0),
    start_time: payload.start_time || null,
    end_time: payload.end_time || null,
    title,
    lead_person: payload.lead_person || null,
    notes: payload.notes || null,
  });
  auditLog.log({ userId: user.userId, action: "CREATE_EVENT_PROGRAM_ITEM", targetTable: "event_program_items", targetId: created.id });
  return created;
};

exports.archiveProgramItem = async (eventId, itemId) => {
  const row = await EventProgramItem.findOne({ where: { id: itemId, event_id: eventId, is_deleted: 0 } });
  if (!row) throw AppError.notFound("RECORD_NOT_FOUND", "Program item not found");
  await row.update({ is_deleted: 1 });
  return { id: row.id, archived: true };
};

// ── Budgets
exports.createBudget = async (eventId, payload, user) => {
  const title = String(payload.title || "Event Budget Proposal").trim();
  const items = Array.isArray(payload.items) ? payload.items : [];
  const totalFromItems = items.reduce((s, it) => s + money(it.estimated_amount ?? (Number(it.quantity || 1) * Number(it.unit_cost || 0))), 0);
  const totalRequested = money(payload.total_requested ?? totalFromItems);
  if (totalRequested <= 0) throw AppError.badRequest("VALIDATION_ERROR", "Budget total must be greater than zero.");

  const created = await sequelize.transaction(async (transaction) => {
    const budget = await EventBudget.create({
      event_id: Number(eventId),
      title,
      total_requested: totalRequested,
      fund_id: payload.fund_id || null,
      status: payload.submit_immediately ? "submitted" : "draft",
      submitted_by: user.userId,
      notes: payload.notes || null,
    }, { transaction });

    for (const it of items) {
      const qty = Number(it.quantity || 1);
      const unitCost = money(it.unit_cost || 0);
      const est = money(it.estimated_amount ?? qty * unitCost);
      await EventBudgetItem.create({
        budget_id: budget.id,
        category_name: String(it.category_name || "General").trim(),
        description: it.description || null,
        quantity: qty,
        unit_cost: unitCost,
        estimated_amount: est,
      }, { transaction });
    }
    if (budget.status === "submitted") await financeNotice(await financeReviewers(transaction), eventId,
      "event_budget_updated", `An event budget was submitted for review: “${budget.title}”.`, `budget-created:${budget.id}`, transaction);
    return budget;
  });

  auditLog.log({ userId: user.userId, action: "CREATE_EVENT_BUDGET", targetTable: "event_budgets", targetId: created.id });
  return created;
};

exports.transitionBudget = async (eventId, budgetId, action, payload = {}, user) => sequelize.transaction(async (transaction) => {
  const budget = await EventBudget.findOne({
    where: { id: budgetId, event_id: eventId, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE,
  });
  if (!budget) throw AppError.notFound("RECORD_NOT_FOUND", "Budget proposal not found");
  const states = {
    submit: { from: ["draft", "rejected", "revised"], to: "submitted" },
    approve: { from: ["submitted"], to: "approved" },
    reject: { from: ["submitted"], to: "rejected" },
  };
  const move = states[action];
  if (!move) throw AppError.badRequest("VALIDATION_ERROR", "Invalid budget action.");
  if (budget.status === move.to) return budget;
  if (!move.from.includes(budget.status)) throw AppError.conflict("INVALID_STATE", `Cannot ${action} a ${budget.status} budget.`);
  if (action === "submit" && user.roleName !== "System Admin" && Number(budget.submitted_by) !== Number(user.userId))
    throw AppError.forbidden("Only the budget proposer can submit it.");
  if (action !== "submit" && Number(budget.submitted_by) === Number(user.userId))
    throw AppError.conflict("REVIEWER_REQUIRED", "Another user must review this budget.");
  const approvedAmount = money(payload.total_approved ?? budget.total_requested);
  if (action === "approve" && (approvedAmount <= 0 || approvedAmount > money(budget.total_requested)))
    throw AppError.badRequest("VALIDATION_ERROR", "Approved amount must be positive and no greater than the request.");
  const reason = action === "reject" ? requiredText(payload.reason, 1000, "Rejection reason") : null;
  await budget.update({
    status: move.to,
    rejection_reason: reason,
    ...(action === "approve" ? { total_approved: approvedAmount, approved_by: user.userId, approved_at: new Date() } : {}),
  }, { transaction });
  const history = await EventApproval.create({
    event_id: Number(eventId), entity_type: "budget", entity_id: budget.id, action,
    actor_user_id: user.userId, remarks: reason || payload.remarks || null,
  }, { transaction });
  await financeNotice(action === "submit" ? await financeReviewers(transaction) : [budget.submitted_by], eventId,
    "event_budget_updated", `Event budget “${budget.title}” was ${move.to}.`, `budget:${history.id}`, transaction);
  return budget;
});

// ── Cash Advances (Tracked immediately in Finance — NEVER posted as Expenses on release)
exports.createCashAdvance = async (eventId, payload, user) => {
  const amount = money(payload.amount_released);
  const recipientName = String(payload.recipient_name || "").trim();
  if (amount <= 0 || !recipientName) {
    throw AppError.badRequest("VALIDATION_ERROR", "Recipient name and positive advance amount are required.");
  }
  const created = await sequelize.transaction(async (transaction) => {
    const budgetId = payload.budget_id || null;
    if (budgetId && !await EventBudget.findOne({ where: { id: budgetId, event_id: eventId, is_deleted: 0 }, transaction })) {
      throw AppError.badRequest("INVALID_BUDGET", "Select a budget from this event.");
    }
    const request = await EventCashAdvance.create({
      event_id: Number(eventId), budget_id: budgetId,
      recipient_member_id: payload.recipient_member_id || null, recipient_name: recipientName, amount_released: amount,
      release_date: payload.release_date || null, account_id: payload.account_id || null, fund_id: payload.fund_id || null,
      reference_number: payload.reference_number || null, status: "requested", notes: payload.notes || null,
    }, { transaction });
    await financeNotice(await financeReviewers(transaction), eventId, "event_cash_advance_requested",
      "An event cash advance is waiting for review.", `advance-request:${request.id}`, transaction);
    return request;
  });
  auditLog.log({ userId: user.userId, action: "REQUEST_EVENT_CASH_ADVANCE", targetTable: "event_cash_advances", targetId: created.id });
  return created;
};

exports.releaseCashAdvance = async (eventId, advanceId, payload = {}, user) => sequelize.transaction(async (transaction) => {
  const adv = await EventCashAdvance.findOne({
    where: { id: advanceId, event_id: eventId, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE,
  });
  if (!adv) throw AppError.notFound("RECORD_NOT_FOUND", "Cash advance not found");
  if (adv.status === "released") return adv;
  if (!["requested", "approved"].includes(adv.status)) throw AppError.conflict("INVALID_STATE", `Cash advance is already “${adv.status}”.`);
  await adv.update({
    status: "released", release_date: payload.release_date || adv.release_date || dateOnlyInTimezone(),
    reference_number: payload.reference_number || adv.reference_number || null,
    account_id: payload.account_id ? Number(payload.account_id) : adv.account_id,
    released_by: user.userId, released_at: new Date(),
  }, { transaction });
  const history = await EventApproval.create({
    event_id: Number(eventId), entity_type: "cash_advance", entity_id: adv.id, action: "released",
    actor_user_id: user.userId, remarks: payload.reference_number || "Cash advance released.",
  }, { transaction });
  if (adv.recipient_member_id) {
    const users = await User.findAll({ where: { member_id: adv.recipient_member_id, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction });
    await financeNotice(users.map(({ id }) => id), eventId, "event_cash_advance_released",
      "An event cash advance was released.", `advance:${history.id}`, transaction);
  }
  return adv;
});

// ── Liquidations + Hybrid Posting (Zero Double-Counting!)
exports.createLiquidation = async (eventId, payload, user) => {
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) throw AppError.badRequest("VALIDATION_ERROR", "Add at least one itemized receipt expense to liquidate.");

  if (items.some((item) => money(item.amount) <= 0)) throw AppError.badRequest("VALIDATION_ERROR", "Every expense must have a positive amount.");
  const totalSpent = money(items.reduce((s, it) => s + money(it.amount), 0));

  const created = await sequelize.transaction(async (transaction) => {
    let totalAdvanced = money(payload.total_advanced || 0);
    if (payload.cash_advance_id) {
      const adv = await EventCashAdvance.findOne({
        where: { id: payload.cash_advance_id, event_id: eventId, is_deleted: 0 },
        transaction, lock: transaction.LOCK.UPDATE,
      });
      if (!adv || adv.status !== "released") throw AppError.conflict("INVALID_ADVANCE", "Select an open cash advance from this event.");
      const existingLiquidation = await EventLiquidation.findOne({
        where: {
          cash_advance_id: adv.id, event_id: eventId, is_deleted: 0,
          status: { [Op.ne]: "rejected" },
        },
        attributes: ["id"], transaction,
      });
      if (existingLiquidation) throw AppError.conflict("ADVANCE_ALREADY_LIQUIDATED", "A liquidation is already recorded for this cash advance.");
      totalAdvanced = money(adv.amount_released);
    }
    const amountReturned = money(Math.max(0, totalAdvanced - totalSpent));
    const amountReimbursed = money(Math.max(0, totalSpent - totalAdvanced));
    const liq = await EventLiquidation.create({
      event_id: Number(eventId),
      cash_advance_id: payload.cash_advance_id || null,
      total_advanced: totalAdvanced,
      total_spent: totalSpent,
      amount_returned: amountReturned,
      amount_reimbursed: amountReimbursed,
      status: payload.submit_immediately ? "submitted" : "draft",
      submitted_by: user.userId,
      notes: payload.notes || null,
    }, { transaction });

    for (const it of items) {
      await EventLiquidationItem.create({
        liquidation_id: liq.id,
        expense_category_id: it.expense_category_id || null,
        expense_date: it.expense_date || dateOnlyInTimezone(),
        vendor: it.vendor || null,
        description: String(it.description || "Event expense").trim(),
        receipt_number: it.receipt_number || null,
        amount: money(it.amount),
      }, { transaction });
    }
    if (liq.status === "submitted") await financeNotice(await financeReviewers(transaction), eventId,
      "event_liquidation_updated", "An event liquidation was submitted for review.", `liquidation-created:${liq.id}`, transaction);
    return liq;
  });

  auditLog.log({ userId: user.userId, action: "CREATE_EVENT_LIQUIDATION", targetTable: "event_liquidations", targetId: created.id });
  return created;
};

// Hybrid Posting: Finance verifies receipts and posts each liquidation line ONCE to finalized Finance Expenses
exports.verifyAndPostLiquidation = async (eventId, liquidationId, payload = {}, user) => {
  const result = await sequelize.transaction(async (transaction) => {
    const liq = await EventLiquidation.findOne({
      where: { id: liquidationId, event_id: eventId, is_deleted: 0 },
      include: [{ model: EventLiquidationItem, as: "items", where: { is_deleted: 0 }, required: false }],
      transaction, lock: transaction.LOCK.UPDATE,
    });
    if (!liq) throw AppError.notFound("RECORD_NOT_FOUND", "Liquidation not found");
    if (liq.status === "posted") {
      // A retry after a timeout or dropped response must return the committed
      // result, not report failure. The per-item posted_expense_id guard below
      // still prevents a second Finance expense if the status is stale.
      return {
        liquidation: liq,
        posted_expense_ids: (liq.items || []).map((item) => item.posted_expense_id).filter(Boolean),
        already_posted: true,
      };
    }

    if (!["submitted", "verified"].includes(liq.status)) {
      throw AppError.conflict("INVALID_STATE", "Only submitted or verified liquidations can be posted.");
    }
    if (Number(liq.submitted_by) === Number(user.userId)) {
      throw AppError.conflict("REVIEWER_REQUIRED", "Another user must verify this liquidation.");
    }
    if (!liq.items?.length) throw AppError.conflict("EMPTY_LIQUIDATION", "This liquidation has no expenses to post.");

    const pendingItems = liq.items.filter(({ posted_expense_id }) => !posted_expense_id);
    const needsCategory = pendingItems.some(({ expense_category_id }) => !expense_category_id);
    const activeCategoryIds = [...new Set(pendingItems.map(({ expense_category_id }) => expense_category_id).filter(Boolean))];
    const lookup = (id) => ({ ...(id && { where: { id } }), attributes: ["id"], order: [["id", "ASC"]], transaction });
    const [defaultCategory, paymentMethod, itemCategories] = await Promise.all([
      needsCategory ? ExpenseCategory.findOne(lookup(payload.default_category_id)) : null,
      pendingItems.length ? PaymentMethod.findOne(lookup(payload.payment_method_id)) : null,
      Promise.all(activeCategoryIds.map((id) => ExpenseCategory.findOne(lookup(id)))),
    ]);
    if ((needsCategory && !defaultCategory) || itemCategories.some((category) => !category)) {
      throw AppError.conflict("EVENT_EXPENSE_CATEGORY_REQUIRED", "Choose an active expense category in Finance before posting these expenses.");
    }
    if (pendingItems.length && !paymentMethod) {
      throw AppError.conflict("EVENT_PAYMENT_METHOD_REQUIRED", "Choose an available payment method in Finance before posting these expenses.");
    }

    const linkedAdvance = liq.cash_advance_id
      ? await EventCashAdvance.findOne({ where: { id: liq.cash_advance_id, event_id: eventId, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE })
      : null;

    if (liq.cash_advance_id && linkedAdvance?.status !== "released") {
      throw AppError.conflict("INVALID_ADVANCE", "The linked cash advance has already been settled or is unavailable.");
    }
    const postedIds = [];
    for (const item of pendingItems) {
      const exp = await Expense.create({
        transaction_number: `EXP-EVT-${eventId}-${item.id}`,
        category_id: item.expense_category_id || defaultCategory.id,
        payment_method_id: paymentMethod.id,
        fund_id: linkedAdvance?.fund_id || payload.fund_id || null,
        account_id: linkedAdvance?.account_id || payload.account_id || null,
        event_id: Number(eventId),
        liquidation_id: liq.id,
        date: item.expense_date,
        amount: money(item.amount),
        payee: item.vendor || "Event Vendor",
        description: `[Event Liquidation #${liq.id}] ${item.description}`,
        payment_reference: item.receipt_number || null,
        status: "paid",
        requested_by: liq.submitted_by || user.userId,
        approved_by: user.userId,
        approved_at: new Date(),
        paid_by: user.userId,
        paid_at: new Date(),
        created_by: user.userId,
      }, { transaction });
      await item.update({ posted_expense_id: exp.id }, { transaction });
      postedIds.push(exp.id);
    }

    // Mark cash advance liquidated so it is no longer an active open advance
    if (linkedAdvance && linkedAdvance.status !== "liquidated") {
      await linkedAdvance.update({ status: "liquidated" }, { transaction });
    }

    await liq.update({
      status: "posted",
      verified_by: user.userId,
      verified_at: new Date(),
      posted_at: new Date(),
      rejection_reason: null,
    }, { transaction });

    const history = await EventApproval.create({
      event_id: Number(eventId),
      entity_type: "liquidation",
      entity_id: liq.id,
      action: "verified_and_posted",
      actor_user_id: user.userId,
      remarks: `Posted ${postedIds.length} expense line(s) to Finance. Returned: ${liq.amount_returned}, Reimbursed: ${liq.amount_reimbursed}`,
    }, { transaction });
    await financeNotice([liq.submitted_by], eventId, "event_liquidation_updated", "Your event liquidation was posted to Finance.", `liquidation:${history.id}`, transaction);
    return { liquidation: liq, posted_expense_ids: postedIds };
  });

  if (!result.already_posted) {
    auditLog.log({ userId: user.userId, action: "POST_EVENT_LIQUIDATION", targetTable: "event_liquidations", targetId: Number(liquidationId) });
  }
  return result;
};

exports.rejectLiquidation = async (eventId, liquidationId, reason, user) => sequelize.transaction(async (transaction) => {
  const cleanReason = requiredText(reason, 1000, "Rejection reason");
  const liq = await EventLiquidation.findOne({
    where: { id: liquidationId, event_id: eventId, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE,
  });
  if (!liq) throw AppError.notFound("RECORD_NOT_FOUND", "Liquidation not found");
  if (liq.status === "rejected") return liq;
  if (!["submitted", "verified"].includes(liq.status)) throw AppError.conflict("INVALID_STATE", "Only submitted or verified liquidations can be rejected.");
  if (Number(liq.submitted_by) === Number(user.userId)) throw AppError.conflict("REVIEWER_REQUIRED", "Another user must review this liquidation.");
  await liq.update({ status: "rejected", rejection_reason: cleanReason }, { transaction });
  const history = await EventApproval.create({
    event_id: Number(eventId), entity_type: "liquidation", entity_id: liq.id, action: "reject",
    actor_user_id: user.userId, remarks: cleanReason,
  }, { transaction });
  await financeNotice([liq.submitted_by], eventId, "event_liquidation_updated", "Your event liquidation was returned for correction.", `liquidation:${history.id}`, transaction);
  return liq;
});

async function eventAttendanceReport(eventId, memberScope) {
  const { EventAttendance, QrAttendanceSession } = require("../modules/qr-attendance/models");
  const sessions = await QrAttendanceSession.findAll({
    where: { event_id: eventId, status: { [Op.ne]: "cancelled" } },
    attributes: ["id", "finalized_at", "finalized_revision", "activity_revision", "status"],
  });
  if (!sessions.length) return { sessions: 0, finalized_sessions: 0, confirmed_check_ins: 0, finalized_check_ins: 0, unique_attendees: 0 };
  const finalized = new Set(sessions.filter((row) => row.finalized_at && row.finalized_revision === row.activity_revision).map((row) => row.id));
  const rows = await EventAttendance.findAll({
    attributes: ["session_id", "member_id"],
    where: { session_id: { [Op.in]: sessions.map(({ id }) => id) }, voided_at: null, confirmed_at: { [Op.ne]: null } },
    ...(memberScope ? { include: [{ model: Member, as: "member", where: memberScope, attributes: [], required: true }] } : {}),
  });
  return {
    sessions: sessions.length,
    finalized_sessions: finalized.size,
    confirmed_check_ins: rows.length,
    finalized_check_ins: rows.filter((row) => finalized.has(row.session_id)).length,
    unique_attendees: new Set(rows.map((row) => row.member_id)).size,
  };
}

exports.getCompletionReport = async (workspace, { memberScope = null, allowGuests = false } = {}) => {
  const ws = workspace;
  const results = await Promise.allSettled([
    eventAttendanceReport(ws.event.id, memberScope),
    allowGuests ? require("./seminarAttendance.service").getSeminarReport(ws.event.id) : null,
  ]);
  const unavailableSections = results.flatMap((result, index) => result.status === "rejected" ? [index === 0 ? "attendance" : "seminar"] : []);
  const activeAssignments = ws.assignments.filter(({ status }) => status !== "cancelled");
  return {
    generated_at: new Date().toISOString(),
    event: {
      id: ws.event.id,
      title: ws.event.title,
      start_date: ws.event.start_date,
      end_date: ws.event.end_date,
      location: ws.event.location,
      status: ws.event.status,
      capacity: ws.event.capacity,
      expected_participants: ws.event.expected_participants,
    },
    participation: {
      registered_count: ws.registrations_count,
      committees_count: ws.committees.length,
      volunteers_assigned: activeAssignments.length,
      program_items_count: ws.program.length,
    },
    attendance: results[0].value || null,
    seminar: results[1].value || null,
    unavailable_sections: unavailableSections,
    program: ws.program.map(({ title, start_time, end_time, lead_person }) => ({ title, start_time, end_time, lead_person })),
    committees: ws.committees.map(({ name, chair }) => ({
      name, chair: chair ? [chair.first_name, chair.last_name].filter(Boolean).join(" ") : "",
    })),
    assignments: activeAssignments.map(({ role_title, member, committee, status }) => ({
      role_title, member: member ? [member.first_name, member.last_name].filter(Boolean).join(" ") : "",
      committee: committee?.name || "", status,
    })),
    staff_assignments: ws.staff_assignments.map(({ label, duty }) => ({ label, duty })),
    coordinator: ws.coordinator?.label || null,
    resources: ws.inventory_requests.map(({ item, quantity, status, fulfillment_state }) => ({ item: item?.name || "", quantity, status: fulfillment_state || status })),
    finance: ws.financial_summary,
    expenses: ws.posted_expenses.map(({ date, amount }) => ({ date, amount })),
    finance_redacted: ws.finance_redacted,
    checklist: ws.checklist,
  };
};
