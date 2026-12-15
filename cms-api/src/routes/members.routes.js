"use strict";

const router    = require("express").Router();
const ctrl      = require("../controllers/members.controller");
const auth      = require("../middlewares/verifyToken");
const authorize = require("../middlewares/authorize");
const requireSystemAdministrator = require("../middlewares/requireSystemAdministrator");
const validate  = require("../middlewares/validate");
const validateQuery = require("../middlewares/validateQuery");
const { profileUpload, requireDurableUploadStorage } = require("../middlewares/upload-s3");
const { createMemberSchema, updateMemberSchema, getMembersQuerySchema, linkMemberAccountSchema } = require("../validators/members.validator");
const multer = require("multer");
const { getUploadLimitBytes } = require("../config/uploadLimits");
const csvUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: getUploadLimitBytes(5) } });


router.get("/scope/search", auth, authorize("scope_assignments", "manage"), validateQuery(getMembersQuerySchema), ctrl.searchAssignableForScope);

router.post("/scope/assign", auth, authorize("scope_assignments", "manage"), ctrl.assignMemberToScope);

router.get("/",    auth, authorize("members", "read"), validateQuery(getMembersQuerySchema), ctrl.getAllMembers);

// Dropdown & option endpoints must be registered before GET /:id, otherwise
// static paths are captured as the :id param and 404.
router.get("/dropdowns/cell-groups", auth, authorize("members", "read"), ctrl.getCellGroupDropdowns);
router.get("/dropdowns/groups",      auth, authorize("members", "read"), ctrl.getGroupDropdowns);
router.get("/options",               auth, authorize("members", "read"), async (req, res, next) => {
  try {
    const membersService = require("../services/members.service");
    const data = await membersService.listMemberOptions(req.query, req.user);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

const engSvc = require("../services/ministryEngagement.service");
const { ensureMemberInScope } = require("../helpers/scopedLeader.helper");

router.get("/:id/engagement", auth, authorize("members", "read"), async (req, res, next) => {
  try {
    await ensureMemberInScope(req.params.id, req.user);
    const data = await engSvc.getMemberEngagementProfile(req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});
router.get("/:id/status-history", auth, authorize("members", "read"), ctrl.getMemberStatusHistory);
router.get("/:id", auth, authorize("members", "read"),   ctrl.getMemberById);
router.post("/",   auth, authorize("members", "create"), validate(createMemberSchema), ctrl.createMember);  // Fix #1
router.put("/:id", auth, authorize("members", "update"), validate(updateMemberSchema), ctrl.updateMember);  // Fix #1
router.post("/:id/photo", auth, authorize("members", "update"), requireDurableUploadStorage, profileUpload.single("photo"), ctrl.uploadMemberPhoto);
router.patch("/:id/unassign-scope", auth, authorize("scope_assignments", "manage"), ctrl.unassignMemberFromScope);
router.patch("/:id/archive", auth, authorize("members", "delete"), ctrl.archiveMember);
router.post("/bulk", auth, authorize("members", "create"), csvUpload.single("file"), ctrl.bulkCreateMembers);
router.post("/:id/link-account", auth, requireSystemAdministrator, authorize("users", "create"), validate(linkMemberAccountSchema), ctrl.linkMemberAccount);

module.exports = router;
