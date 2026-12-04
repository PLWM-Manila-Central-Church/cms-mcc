"use strict";

const Joi = require("joi");

// ── Reusable password rule (Fix #5 — password strength policy) ──
const passwordSchema = Joi.string()
  .min(8)
  .max(72) // bcrypt silently truncates beyond 72 characters
  .pattern(/[A-Z]/, "uppercase")
  .pattern(/[a-z]/, "lowercase")
  .pattern(/[0-9]/, "number")
  .required()
  .messages({
    "string.min":          "Password must be at least 8 characters",
    "string.max":          "Password must not exceed 72 characters",
    "string.pattern.name": "Password must contain at least one {#name} letter",
  });

exports.loginSchema = Joi.object({
  email:    Joi.string().email().required().messages({ "string.email": "A valid email is required" }),
  password: Joi.string().max(128).required(),
});

exports.refreshTokenSchema = Joi.object({
  // Cookie-based clients omit this body field; the controller verifies the HttpOnly cookie.
  refresh_token: Joi.string().optional(),
});

exports.forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({ "string.email": "A valid email is required" }),
});

exports.resetPasswordSchema = Joi.object({
  token:        Joi.string().required(),
  new_password: passwordSchema,
});

exports.changePasswordSchema = Joi.object({
  current_password: Joi.string().required(),
  new_password:     passwordSchema,
});

exports.logoutSchema = Joi.object({
  refresh_token: Joi.string().optional(),
});

exports.requestMemberActivationSchema = Joi.object({
  email: Joi.string().trim().email().max(150).required(),
  name: Joi.string().trim().min(2).max(200).required(),
});

exports.confirmMemberActivationSchema = Joi.object({
  token: Joi.string().hex().length(64).required(),
  new_password: passwordSchema,
});

exports.memberActivationInvitationsSchema = Joi.object({
  member_ids: Joi.array().items(Joi.number().integer().positive()).unique().min(1).max(25).required(),
});

exports.reviewMemberActivationSchema = Joi.object({
  decision: Joi.string().valid("approve", "decline").required(),
  member_id: Joi.number().integer().positive().when("decision", { is: "approve", then: Joi.required(), otherwise: Joi.forbidden() }),
  reason: Joi.string().trim().min(5).max(500).required(),
});
