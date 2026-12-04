"use strict";

const router   = require("express").Router();
const ctrl     = require("../controllers/auth.controller");
const auth     = require("../middlewares/verifyToken");
const validate = require("../middlewares/validate");
const {
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  logoutSchema,
  requestMemberActivationSchema,
  confirmMemberActivationSchema,
} = require("../validators/auth.validator");
const activation = require("../services/memberActivation.service");

// Fix #1 — validate request bodies on every auth endpoint
router.post("/login",           validate(loginSchema),           ctrl.login);
router.post("/refresh-token",   validate(refreshTokenSchema),    ctrl.refreshToken);
// Alias used by the frontend axios instance — keep in sync with /refresh-token
router.post("/refresh",         validate(refreshTokenSchema),    ctrl.refreshToken);
router.get("/session", auth, ctrl.getSession);

router.post("/forgot-password", validate(forgotPasswordSchema),  ctrl.forgotPassword);
router.post("/reset-password",  validate(resetPasswordSchema),   ctrl.resetPassword);
router.put("/change-password",  auth, validate(changePasswordSchema), ctrl.changePassword);
router.post("/logout",          auth, validate(logoutSchema),    ctrl.logout);

router.post("/member-activation/request", validate(requestMemberActivationSchema), async (req, res, next) => {
  try {
    const data = await activation.requestActivation(req.body);
    return res.status(202).json({ success: true, data });
  } catch (err) { next(err); }
});

router.post("/member-activation/confirm", validate(confirmMemberActivationSchema), async (req, res, next) => {
  try {
    const data = await activation.confirmActivation(req.body);
    return res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
