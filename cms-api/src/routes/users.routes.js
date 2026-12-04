"use strict";

const router    = require("express").Router();
const ctrl      = require("../controllers/users.controller");
const auth      = require("../middlewares/verifyToken");
const authorize = require("../middlewares/authorize");
const validate  = require("../middlewares/validate");
const { createUserSchema, updateUserSchema } = require("../validators/users.validator");
const requireSystemAdministrator = require("../middlewares/requireSystemAdministrator");
const { memberActivationInvitationsSchema, reviewMemberActivationSchema } = require("../validators/auth.validator");
const activation = require("../services/memberActivation.service");

router.use(auth, requireSystemAdministrator);

router.get("/member-activation", authorize("users", "read"), async (_req, res, next) => {
  try { res.json({ success: true, data: await activation.getReview() }); } catch (err) { next(err); }
});
router.post("/member-activation/invitations/preview", authorize("users", "create"), validate(memberActivationInvitationsSchema), async (req, res, next) => {
  try { res.json({ success: true, data: await activation.previewInvitations(req.body.member_ids) }); } catch (err) { next(err); }
});
router.post("/member-activation/invitations", authorize("users", "create"), validate(memberActivationInvitationsSchema), async (req, res, next) => {
  try { res.json({ success: true, data: await activation.sendInvitations(req.body.member_ids, req.user.userId) }); } catch (err) { next(err); }
});
router.post("/member-activation/:id/review", authorize("users", "update"), validate(reviewMemberActivationSchema), async (req, res, next) => {
  try { res.json({ success: true, data: await activation.reviewRequest(req.params.id, req.body, req.user.userId) }); } catch (err) { next(err); }
});

router.get("/",    authorize("users", "read"),   ctrl.getAllUsers);
router.get("/:id", authorize("users", "read"),   ctrl.getUserById);
router.post("/",   authorize("users", "create"), validate(createUserSchema), ctrl.createUser);  // Fix #1
router.put("/:id", authorize("users", "update"), validate(updateUserSchema), ctrl.updateUser);  // Fix #1
router.put("/:id/activate",   authorize("users", "update"), ctrl.activateUser);
router.put("/:id/deactivate", authorize("users", "update"), ctrl.deactivateUser);
router.patch("/:id/archive", authorize("users", "delete"), ctrl.archiveUser);

module.exports = router;
