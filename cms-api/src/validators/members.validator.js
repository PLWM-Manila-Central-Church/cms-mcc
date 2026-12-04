"use strict";

const Joi = require("joi");
const MEMBER_GENDERS = require("../constants/memberGender");
const MEMBER_STATUSES = require("../constants/memberStatus");

const memberBody = {
  first_name:         Joi.string().max(100).required(),
  last_name:          Joi.string().max(100).allow(null, "").optional(),
  email:              Joi.string().email().max(150).allow(null, "").optional(),
  phone:              Joi.string().max(30).allow(null, "").optional(),
  gender:             Joi.string().valid(...MEMBER_GENDERS).allow(null, "").optional(),
  birthdate:          Joi.date().iso().allow(null, "").optional(),
  spiritual_birthday: Joi.date().iso().allow(null, "").optional(),
  join_date:          Joi.date().iso().allow(null, "").optional(),
  address:            Joi.string().max(500).allow(null, "").optional(),
  cell_group_id:      Joi.number().integer().positive().allow(null).optional(),
  group_id:           Joi.number().integer().positive().allow(null).optional(),
  referred_by:        Joi.number().integer().positive().allow(null).optional(),
  ministry_role_id:   Joi.number().integer().positive().allow(null).optional(),
  status:             Joi.string().valid(...MEMBER_STATUSES).optional(),
  notes:              Joi.string().max(2000).allow(null, "").optional(),
};

exports.createMemberSchema = Joi.object(memberBody);

exports.updateMemberSchema = Joi.object({
  ...memberBody,
  first_name: Joi.string().max(100).optional(),
  last_name:  Joi.string().max(100).allow(null, "").optional(),
  status_reason: Joi.string().trim().min(3).max(500).optional(),
}).min(1);

exports.createEmergencyContactSchema = Joi.object({
  name:         Joi.string().max(150).required(),
  relationship: Joi.string().max(100).allow(null, "").optional(),
  phone:        Joi.string().max(30).allow(null, "").optional(),
  email:        Joi.string().email().max(150).allow(null, "").optional(),
});

exports.updateEmergencyContactSchema = Joi.object({
  name:         Joi.string().max(150).optional(),
  relationship: Joi.string().max(100).allow(null, "").optional(),
  phone:        Joi.string().max(30).allow(null, "").optional(),
  email:        Joi.string().email().max(150).allow(null, "").optional(),
}).min(1);

exports.createMemberNoteSchema = Joi.object({
  note: Joi.string().max(2000).required(),
});

exports.createMemberStatusHistorySchema = Joi.object({
  status:      Joi.string().valid(...MEMBER_STATUSES).required(),
  change_date: Joi.date().iso().optional(),
  remarks:     Joi.string().max(500).allow(null, "").optional(),
});

exports.createInviteSchema = Joi.object({
  first_name:    Joi.string().max(100).required(),
  last_name:     Joi.string().max(100).required(),
  email:         Joi.string().email().max(150).allow(null, "").optional(),
  phone:         Joi.string().max(30).allow(null, "").optional(),
  invited_by:    Joi.number().integer().positive().allow(null).optional(),
  invited_date:  Joi.date().iso().allow(null).optional(),
  notes:         Joi.string().max(500).allow(null, "").optional(),
});

// ── Query parameter schemas for GET endpoints ──────────────────
exports.getMembersQuerySchema = Joi.object({
  page:          Joi.number().integer().min(1).default(1),
  limit:         Joi.number().integer().min(1).max(100).default(20),
  search:        Joi.string().max(200).allow("").optional(),
  status:        Joi.string().valid(...MEMBER_STATUSES).allow("").optional(),
  cell_group_id: Joi.number().integer().positive().allow("").optional(),
  group_id:      Joi.number().integer().positive().allow("").optional(),
  sort_by:       Joi.string().valid("last_name", "first_name", "status", "created_at", "join_date", "birthdate").optional(),
  sort_dir:      Joi.string().valid("asc", "desc", "ASC", "DESC").optional(),
});

exports.linkMemberAccountSchema = Joi.object({
  email:    Joi.string().email().max(150).required(),
  password: Joi.string().min(8).max(128).required(),
});
