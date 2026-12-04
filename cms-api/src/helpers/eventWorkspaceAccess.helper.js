"use strict";

const { Op } = require("sequelize");
const permissionCache = require("./permissionCache.helper");
const { getLeaderProfilePermissions } = require("../services/leader-access.service");
const { EventAssignment, EventCommittee, EventStaffAssignment } = require("../models");

const leaderRoles = new Set(["Leader", "Ministry Leader", "Cell Group Leader", "Group Leader"]);
const plain = (row) => row?.toJSON?.() || row;

async function hasWorkspacePermission(user, key) {
  if (user?.roleName === "System Admin") return true;
  if (!user?.roleId) return false;
  const permissions = user.roleName === "Leader"
    ? await getLeaderProfilePermissions(user)
    : await permissionCache.get(user.roleId);
  return permissions.has(key);
}

async function financeAccess(event, user) {
  if (leaderRoles.has(user?.roleName)) {
    if (!event || !user.userId) return "none";
    if (Number(event.coordinator_user_id) === Number(user.userId)) return "assigned";
    const staff = await EventStaffAssignment.findOne({ where: { event_id: event.id, user_id: user.userId, status: "assigned" }, attributes: ["id"] });
    if (staff) return "assigned";
    if (!user.memberId) return "none";
    const [duty, chair] = await Promise.all([
      EventAssignment.findOne({ where: { event_id: event.id, member_id: user.memberId, is_deleted: 0, status: { [Op.ne]: "cancelled" } }, attributes: ["id"] }),
      EventCommittee.findOne({ where: { event_id: event.id, chair_member_id: user.memberId, is_deleted: 0 }, attributes: ["id"] }),
    ]);
    return duty || chair ? "assigned" : "none";
  }
  if (user?.roleName !== "Member" && await hasWorkspacePermission(user, "finance:read")) return "full";
  if (user?.roleName !== "Member" && await hasWorkspacePermission(user, "events:update")) return "proposer";
  return "none";
}

function projectWorkspace(workspace, { finance, inventoryReviewer, userId, operational }) {
  const full = finance === "full";
  const assigned = finance === "assigned";
  const own = (rows) => rows.filter(({ submitted_by }) => Number(submitted_by) === Number(userId));
  const inventories = workspace.inventory_requests.map((source) => {
    const row = plain(source);
    if (inventoryReviewer || Number(row.requested_by) === Number(userId)) return row;
    return { id: row.id, item: row.item, quantity: row.quantity, status: row.status, fulfillment_state: row.fulfillment_state };
  });
  return {
    ...workspace,
    event: { ...plain(workspace.event), request_key: undefined },
    budgets: full ? workspace.budgets : assigned
      ? workspace.budgets.filter(({ status }) => status === "approved").map((row) => ({ id: row.id, title: row.title, status: row.status, total_approved: row.total_approved }))
      : finance === "proposer" ? own(workspace.budgets) : [],
    cash_advances: full ? workspace.cash_advances : assigned
      ? workspace.cash_advances.filter(({ status }) => ["released", "liquidated"].includes(status)).map((row) => ({ id: row.id, status: row.status, amount_released: row.amount_released, release_date: row.release_date }))
      : finance === "proposer" && operational ? workspace.cash_advances.map((row) => ({ id: row.id, status: row.status, amount_released: row.amount_released, release_date: row.release_date })) : [],
    liquidations: full ? workspace.liquidations : finance === "proposer" ? own(workspace.liquidations) : [],
    posted_expenses: full ? workspace.posted_expenses : assigned
      ? workspace.posted_expenses.map((row) => ({ id: row.id, date: row.date, amount: row.amount })) : [],
    financial_summary: full ? workspace.financial_summary : assigned && workspace.financial_summary ? {
      approved_budget: workspace.financial_summary.approved_budget,
      cash_advanced: workspace.financial_summary.cash_advanced,
      actual_posted_expenses: workspace.financial_summary.actual_posted_expenses,
      variance: workspace.financial_summary.variance,
    } : null,
    checklist: full || assigned ? workspace.checklist : workspace.checklist.filter((row) => !["budget", "liquidation"].includes(row.key)),
    inventory_requests: inventories,
    finance_redacted: !full && !assigned,
    finance_access: finance,
  };
}

module.exports = { leaderRoles, hasWorkspacePermission, financeAccess, projectWorkspace };
