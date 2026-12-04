"use strict";

const router = require("express").Router();
const auth = require("../middlewares/verifyToken");
const authorize = require("../middlewares/authorize");
const { Event } = require("../models");
const { canSeeEvent } = require("../helpers/eventVisibility.helper");
const { getMemberScopeWhere } = require("../helpers/scopedLeader.helper");
const { hasWorkspacePermission, financeAccess, projectWorkspace, leaderRoles } = require("../helpers/eventWorkspaceAccess.helper");
const svc = require("../services/eventWorkspace.service");

const requireFinanceUpdate = (req, res, next) => {
  if (leaderRoles.has(req.user.roleName) || req.user.roleName === "Member")
    return res.status(403).json({ message: "Finance review requires a Finance account." });
  return authorize("finance", "update")(req, res, next);
};

const requireEventAccess = async (req, res, next) => {
  try {
    const event = await Event.findByPk(req.params.id);
    if (!event || !canSeeEvent(event, req.user)) return res.status(404).json({ message: "Event not found." });
    if (req.user.roleName === "Member") return res.status(403).json({ message: "Event workspace is for staff." });
    req.workspaceEvent = event;
    next();
  } catch (err) { next(err); }
};

const requireEventUpdate = (req, res, next) => {
  if (leaderRoles.has(req.user.roleName) || req.user.roleName === "Member")
    return res.status(403).json({ message: "Event management requires an authorized staff account." });
  return authorize("events", "update")(req, res, next);
};

async function readWorkspace(req) {
  const event = req.workspaceEvent;
  const [finance, memberScope, inventoryReviewer] = await Promise.all([
    financeAccess(event, req.user), getMemberScopeWhere(req.user), hasWorkspacePermission(req.user, "inventory:update"),
  ]);
  const workspace = await svc.getEventWorkspace(event.id, { event, finance, memberScope });
  const data = projectWorkspace(workspace, { finance, inventoryReviewer, userId: req.user.userId, operational: !memberScope });
  return { data, memberScope };
}

router.get("/workspace-summary", auth, authorize("events", "read"), async (req, res, next) => {
  try {
    const fullFinance = await financeAccess(null, req.user) === "full";
    const data = await svc.getWorkspaceSummary({ fullFinance });
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.get("/my-assignments", auth, async (req, res, next) => {
  try { res.json({ success: true, data: await svc.getMyEventAssignments(req.user) }); }
  catch (err) { next(err); }
});

router.get("/assignee-search", auth, requireEventUpdate, async (req, res, next) => {
  try { res.json({ success: true, data: await svc.searchEventAssignees(req.query.q) }); }
  catch (err) { next(err); }
});

router.get("/finance-queue", auth, authorize("finance", "read"), async (req, res, next) => {
  try {
    if (await financeAccess(null, req.user) !== "full") return res.status(403).json({ message: "Event finance queue is restricted." });
    res.json({ success: true, data: await svc.getEventFinanceQueue() });
  } catch (err) { next(err); }
});

router.get("/:id/workspace", auth, authorize("events", "read"), requireEventAccess, async (req, res, next) => {
  try {
    const { data } = await readWorkspace(req);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.get("/:id/completion-report", auth, authorize("events", "read"), requireEventAccess, async (req, res, next) => {
  try {
    const { data: workspace, memberScope } = await readWorkspace(req);
    const data = await svc.getCompletionReport(workspace, { memberScope, allowGuests: !memberScope });
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.put("/:id/coordinator", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    if (req.body.user_id !== null && (!Number.isSafeInteger(Number(req.body.user_id)) || Number(req.body.user_id) <= 0))
      return res.status(422).json({ message: "Select an account or remove the coordinator." });
    const data = await svc.setCoordinator(req.params.id, req.body.user_id, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/staff-assignments", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.assignEventStaff(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/staff-assignments/:assignmentId/cancel", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.cancelEventStaff(req.params.id, req.params.assignmentId, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/committees", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.createCommittee(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/assignments", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.createAssignment(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.patch("/:id/assignments/:assignId/status", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.updateAssignmentStatus(req.params.id, req.params.assignId, req.body.status, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/program", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.createProgramItem(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/program/:itemId/archive", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.archiveProgramItem(req.params.id, req.params.itemId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/budgets", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.createBudget(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

for (const action of ["submit", "approve", "reject"]) {
  const access = action === "submit" ? [requireEventUpdate, requireEventAccess] : [requireFinanceUpdate];
  router.post(`/:id/budgets/:budgetId/${action}`, auth, ...access, async (req, res, next) => {
    try {
      const data = await svc.transitionBudget(req.params.id, req.params.budgetId, action, req.body, req.user);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  });
}

router.post("/:id/cash-advances", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.createCashAdvance(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/cash-advances/:advId/release", auth, requireFinanceUpdate, async (req, res, next) => {
  try {
    const data = await svc.releaseCashAdvance(req.params.id, req.params.advId, req.body, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/liquidations", auth, requireEventUpdate, requireEventAccess, async (req, res, next) => {
  try {
    const data = await svc.createLiquidation(req.params.id, req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/liquidations/:liqId/verify-and-post", auth, requireFinanceUpdate, async (req, res, next) => {
  try {
    const data = await svc.verifyAndPostLiquidation(req.params.id, req.params.liqId, req.body, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/:id/liquidations/:liqId/reject", auth, requireFinanceUpdate, async (req, res, next) => {
  try {
    const data = await svc.rejectLiquidation(req.params.id, req.params.liqId, req.body.reason, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
