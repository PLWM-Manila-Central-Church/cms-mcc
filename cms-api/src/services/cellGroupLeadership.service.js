"use strict";

const { Op } = require("sequelize");
const sequelize = require("../config/db");
const { AuditLog, CellGroup, Member, Role, User, UserLeaderAssignment } = require("../models");
const AppError = require("../helpers/AppError");
const cache = require("../helpers/cache.helper");
const { assignmentProjections, effectiveCellGroup, persistAssignments } = require("./leaderAssignments.service");

const LEADERS = new Set(["Cell Group Leader", "Leader"]);
const ELIGIBLE = new Set(["Member", "Cell Group Leader", "Group Leader", "Leader"]);
const activeAssignment = (row) => Number(row.is_active) === 1 && !row.revoked_at;
const rowLocks = (transaction) => ({ transaction, lock: transaction.LOCK.UPDATE });
const getRoleName = (user) => user.role?.role_name;

async function findCellGroupLeaders(ids, transaction, { lock = false } = {}) {
  if (!ids.length) return new Map();
  const groupIds = ids.map(Number);
  const options = lock ? rowLocks(transaction) : { transaction };
  const assignments = await UserLeaderAssignment.findAll({
    where: { scope_type: "cell_group", scope_id: { [Op.in]: groupIds }, is_active: true, revoked_at: null },
    attributes: ["user_id"], ...options,
  });
  const userIds = [...new Set(assignments.map((row) => Number(row.user_id)))];
  const users = await User.findAll({
    where: { is_deleted: 0, [Op.or]: [{ id: { [Op.in]: userIds } }, { leads_cell_group_id: { [Op.in]: groupIds } }] },
    include: [
      { model: Role, as: "role", attributes: ["role_name"] },
      { model: Member, as: "member", attributes: ["first_name", "last_name"], required: false },
      { model: UserLeaderAssignment, as: "leaderAssignments", separate: true, where: { scope_type: "cell_group" }, order: [["id", "ASC"]], ...(lock && options) },
    ],
    attributes: ["id", "is_active", "leads_cell_group_id"], order: [["id", "ASC"]], ...options,
  });
  const byGroup = new Map();
  for (const user of users) {
    if (!LEADERS.has(getRoleName(user))) continue;
    const groupId = effectiveCellGroup(user, user.leaderAssignments || []);
    if (!groupIds.includes(groupId)) continue;
    const leaders = byGroup.get(groupId) || [];
    leaders.push({
      user_id: Number(user.id), is_active: Boolean(Number(user.is_active)),
      name: [user.member?.first_name, user.member?.last_name].filter(Boolean).join(" ") || `Leader #${user.id}`,
    });
    byGroup.set(groupId, leaders);
  }
  return byGroup;
}

async function assignmentsFor(user, transaction) {
  return UserLeaderAssignment.findAll({ where: { user_id: user.id }, order: [["id", "ASC"]], ...rowLocks(transaction) });
}

async function loadUser(where, transaction) {
  const user = await User.findOne({ where: { ...where, is_deleted: 0 }, ...rowLocks(transaction) });
  if (!user) return null;
  user.role = await Role.findByPk(user.role_id, { transaction });
  return user;
}

async function setLeadership(user, roleName, desired, rows, reason, actorId, transaction) {
  const role = await Role.findOne({ where: { role_name: roleName }, transaction });
  if (!role) throw new Error("Cell group leadership role is unavailable");
  const previous = { role_id: user.role_id, cell_group_id: effectiveCellGroup(user, rows) };
  await persistAssignments({ userId: user.id, actorId, roleName, desired, reason, existingRows: rows, transaction });
  await user.update({
    ...assignmentProjections(roleName, desired), role_id: role.id, leadership_revision: Number(user.leadership_revision || 0) + 1,
  }, { transaction });
  await AuditLog.create({
    user_id: actorId, action: "CHANGE_CELL_GROUP_LEADER", target_table: "users", target_id: user.id,
    old_values: previous, new_values: { role_id: role.id, cell_group_id: desired.get("cell_group") || null, reason },
  }, { transaction });
}

async function assignCellGroupLeader(cellGroupId, input, actor) {
  if (actor?.roleName !== "System Admin") throw AppError.forbidden("Only System Admin can assign a cell group leader.");
  const groupId = Number(cellGroupId);
  await sequelize.transaction(async (transaction) => {
    const group = await CellGroup.findByPk(groupId, rowLocks(transaction));
    if (!group) throw AppError.notFound("CELL_GROUP_NOT_FOUND", "Cell group not found.");
    const member = await Member.findOne({ where: { id: input.member_id, status: "Active" }, ...rowLocks(transaction) });
    if (!member) throw AppError.notFound("MEMBER_NOT_FOUND", "Choose an active member.");
    const candidateAccounts = await User.findAll({ where: { member_id: member.id, is_deleted: 0 }, attributes: ["id"], limit: 2, ...rowLocks(transaction) });
    if (candidateAccounts.length > 1) throw AppError.conflict("MEMBER_LOGIN_CONFLICT", "Resolve this member’s duplicate account links in Users first.");
    const candidate = candidateAccounts.length ? await loadUser({ id: candidateAccounts[0].id }, transaction) : null;
    if (!candidate || !Number(candidate.is_active)) throw AppError.conflict("ACTIVATION_REQUIRED", "Activation required. The member must have an active login before assignment.");
    if (!ELIGIBLE.has(getRoleName(candidate))) throw AppError.conflict("LEADER_ROLE_CONFLICT", "This account has a different staff role. Review it in Users before assigning cell group leadership.");
    const candidateRows = await assignmentsFor(candidate, transaction);
    const source = effectiveCellGroup(candidate, candidateRows);
    if (source && source !== groupId && Number(input.confirm_source_group_id) !== source) {
      const oldGroup = await CellGroup.findByPk(source, { attributes: ["name"], transaction });
      throw AppError.conflict("LEADER_TRANSFER_REQUIRED", "Confirm the move from the member’s current cell group leadership.", {
        source_group_id: source, source_group_name: oldGroup?.name || `Cell group #${source}`,
      });
    }

    const byGroup = await findCellGroupLeaders([groupId], transaction, { lock: true });
    const occupants = (byGroup.get(groupId) || []).filter((leader) => leader.user_id !== Number(candidate.id));
    const expected = input.replace_user_ids || [];
    if (occupants.length !== expected.length || occupants.some((leader) => !expected.includes(leader.user_id))) {
      throw AppError.conflict("LEADER_REPLACEMENT_REQUIRED", "Confirm which current leaders this assignment will replace.", { leaders: occupants });
    }
    if (!occupants.length && source === groupId) return;

    for (const occupant of occupants) {
      const existing = await loadUser({ id: occupant.user_id }, transaction);
      if (!existing) throw AppError.conflict("LEADER_CHANGED", "The current leader changed. Reload and try again.");
      const existingRows = await assignmentsFor(existing, transaction);
      if (effectiveCellGroup(existing, existingRows) !== groupId) throw AppError.conflict("LEADER_CHANGED", "The current leader changed. Reload and try again.");
      const groupScope = existingRows.find((row) => row.scope_type === "member_group" && activeAssignment(row))?.scope_id;
      const roleName = groupScope ? "Leader" : "Member";
      const desired = new Map(groupScope ? [["member_group", Number(groupScope)]] : []);
      await setLeadership(existing, roleName, desired, existingRows, input.reason, actor.userId, transaction);
    }

    const groupScope = candidateRows.find((row) => row.scope_type === "member_group" && activeAssignment(row))?.scope_id
      || Number(candidate.leads_group_id) || null;
    const roleName = getRoleName(candidate) === "Cell Group Leader" ? "Cell Group Leader" : "Leader";
    const desired = new Map([["cell_group", groupId]]);
    if (groupScope && roleName === "Leader") desired.set("member_group", Number(groupScope));
    await setLeadership(candidate, roleName, desired, candidateRows, input.reason, actor.userId, transaction);
  });
  cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return { leaders: (await findCellGroupLeaders([groupId])).get(groupId) || [] };
}

module.exports = { assignCellGroupLeader, findCellGroupLeaders };
