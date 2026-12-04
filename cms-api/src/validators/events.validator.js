"use strict";

const Joi = require("joi");

const calendarDate = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value
    ? value : helpers.error("date.format", { format: "YYYY-MM-DD" });
});
const clockTime = Joi.string().pattern(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/);

const eventStatuses = ["Upcoming", "Ongoing", "Completed", "Cancelled"];

exports.createEventSchema = Joi.object({
  title:                 Joi.string().trim().max(150).required(),
  description:           Joi.string().max(2000).allow(null, "").optional(),
  category_id:           Joi.number().integer().positive().allow(null).optional(),
  start_date:            calendarDate.required(),
  end_date:              calendarDate.allow(null).optional(),
  start_time:            clockTime.allow(null, "").optional(),
  end_time:              clockTime.allow(null, "").optional(),
  location:              Joi.string().max(255).allow(null, "").optional(),
  capacity:              Joi.number().integer().positive().allow(null).optional(),
  total_parking_slots:   Joi.number().integer().min(0).allow(null).optional(),
  registration_deadline: Joi.date().iso().allow(null).optional(),
  status:                Joi.string().valid(...eventStatuses).optional(),
  lifecycle_status:      Joi.string().valid("draft", "published").optional(),
  request_key:           Joi.string().guid().optional(),
});

exports.updateEventSchema = Joi.object({
  title:                 Joi.string().trim().max(150).optional(),
  description:           Joi.string().max(2000).allow(null, "").optional(),
  category_id:           Joi.number().integer().positive().allow(null).optional(),
  start_date:            calendarDate.optional(),
  end_date:              calendarDate.allow(null).optional(),
  start_time:            clockTime.allow(null, "").optional(),
  end_time:              clockTime.allow(null, "").optional(),
  location:              Joi.string().max(255).allow(null, "").optional(),
  capacity:              Joi.number().integer().positive().allow(null).optional(),
  total_parking_slots:   Joi.number().integer().min(0).allow(null).optional(),
  registration_deadline: Joi.date().iso().allow(null).optional(),
  status:                Joi.string().valid(...eventStatuses).optional(),
}).min(1);

exports.updateEventStatusSchema = Joi.object({
  status: Joi.string().valid(...eventStatuses).required(),
});

exports.registerMemberSchema = Joi.object({
  member_id: Joi.number().integer().positive().optional(),
  seat_number: Joi.number().integer().positive().allow(null, "").optional(),
  parking_slot: Joi.number().integer().positive().allow(null, "").optional(),
});

exports.updateRegistrationReservationSchema = Joi.object({
  seat_number: Joi.number().integer().positive().allow(null, "").optional(),
  parking_slot: Joi.number().integer().positive().allow(null, "").optional(),
}).min(1);

exports.bulkRegisterSchema = Joi.object({
  member_ids: Joi.array().items(Joi.number().integer().positive()).min(1).required(),
});

// ── Query parameter schemas for GET endpoints ──────────────────
exports.getEventsQuerySchema = Joi.object({
  page:        Joi.number().integer().min(1).default(1),
  limit:       Joi.number().integer().min(1).max(100).default(15),
  status:      Joi.string().valid("Draft", "Upcoming", "Ongoing", "Completed", "Cancelled").allow("").optional(),
  search:      Joi.string().max(200).allow("").optional(),
  category_id: Joi.number().integer().positive().allow("").optional(),
  start_from:  calendarDate.allow("").optional(),
  start_to:    calendarDate.allow("").optional(),
  timeframe:   Joi.string().valid("upcoming", "happening_now", "past", "this_month", "this_year", "").optional(),
  sort:        Joi.string().valid("date_asc", "date_desc", "upcoming_first", "title_asc").optional(),
});
