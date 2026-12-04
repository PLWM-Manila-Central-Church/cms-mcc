"use strict";

const { Op } = require("sequelize");
const sequelize = require("../config/db");
const { Service, Event, Member, User } = require("../models");
const AppError = require("../helpers/AppError");
const dateOnlyInTimezone = require("../helpers/dateOnlyInTimezone");
const { isEventPublished, publishedEventWhere } = require("../helpers/eventVisibility.helper");
const cache = require("../helpers/cache.helper");
const { QrAttendanceSession } = require("../modules/qr-attendance/models");
const { writeQrAudit } = require("../modules/qr-attendance/audit");
const { createEventAttendance } = require("../modules/qr-attendance/attendanceWriter");
const attendance = require("./attendance.service");
const notifications = require("./notifications.service");

const canRecordPast = (user) => ["System Admin", "Registration Team"].includes(user?.roleName);
const localAt = (date, time = "00:00:00") => {
  const clock = String(time || "00:00:00");
  return new Date(`${date}T${clock.length === 5 ? `${clock}:00` : clock}+08:00`);
};
const validateDay = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) throw AppError.badRequest("INVALID_OCCURRENCE_DATE", "Choose the date of the occurrence.");
  const start = localAt(date);
  if (!Number.isFinite(start.getTime()) || dateOnlyInTimezone(start) !== date || date >= dateOnlyInTimezone()) {
    throw AppError.badRequest("INVALID_OCCURRENCE_DATE", "Choose a calendar date before today in Manila.");
  }
  return { start, end: new Date(start.getTime() + 86400000) };
};

const daySessions = (eventIds, { start, end }, transaction) => eventIds.length ? QrAttendanceSession.findAll({
  where: { event_id: { [Op.in]: eventIds }, starts_at: { [Op.gte]: start, [Op.lt]: end } },
  order: [["starts_at", "ASC"], ["id", "ASC"]], transaction,
}) : [];

exports.canRecordPast = canRecordPast;
exports.validateDay = validateDay;

exports.listOccurrences = async (date, user) => {
  if (!canRecordPast(user)) throw AppError.forbidden();
  const range = validateDay(date);
  const [services, events] = await Promise.all([
    Service.findAll({
      attributes: ["id", "title", "service_time"],
      where: { status: { [Op.in]: ["published", "completed"] }, is_deleted: 0, service_date: date },
      order: [["service_time", "ASC"], ["id", "ASC"]],
    }),
    Event.findAll({
      attributes: ["id", "title", "start_time"],
      where: { ...publishedEventWhere, status: { [Op.ne]: "Cancelled" }, start_date: { [Op.lte]: date }, [Op.or]: [{ end_date: { [Op.gte]: date } }, { end_date: null, start_date: date }] },
      order: [["start_time", "ASC"], ["id", "ASC"]],
    }),
  ]);
  const sessions = await daySessions(events.map((event) => event.id), range);
  const byEvent = new Map();
  for (const session of sessions) {
    if (!byEvent.has(session.event_id)) byEvent.set(session.event_id, []);
    byEvent.get(session.event_id).push(session);
  }
  return [
    ...services.map((service) => ({ activity_type: "service", activity_id: service.id, title: service.title, time: service.service_time })),
    ...events.flatMap((event) => {
      const existing = byEvent.get(event.id);
      if (!existing) return [{ activity_type: "event", activity_id: event.id, title: event.title, time: event.start_time }];
      return existing.filter((session) => session.status !== "cancelled").map((session) => ({
        activity_type: "event", activity_id: event.id, session_id: session.id,
        title: session.title, time: new Date(session.starts_at).toLocaleTimeString("en-GB", { timeZone: "Asia/Manila", hourCycle: "h23" }),
      }));
    }),
  ];
};

const findEventSession = async ({ target, date, range, sessionId, user, transaction }) => {
  const sessions = await daySessions([target.id], range, transaction);
  if (sessionId || sessions.length) {
    const selected = sessionId ? sessions.find((session) => Number(session.id) === sessionId) : sessions.length === 1 && sessions[0];
    if (!selected || selected.status === "cancelled") throw AppError.badRequest("INVALID_OCCURRENCE_SESSION", "Choose an existing attendance session for this date.");
    return selected;
  }
  const startsAt = localAt(date, target.start_time);
  const dayEnd = target.end_time ? localAt(date, target.end_time) : range.end;
  const endsAt = dayEnd > startsAt ? dayEnd : range.end;
  const session = await QrAttendanceSession.create({
    event_id: target.id, session_key: `historical:${date}`, title: `${target.title.slice(0, 136)} · ${date}`,
    starts_at: startsAt, ends_at: endsAt, check_in_opens_at: startsAt, check_in_closes_at: endsAt,
    approval_deadline: endsAt, capture_closed_at: endsAt, status: "closed", time_zone: "Asia/Manila",
    expected_basis: "none", created_by: user.userId,
  }, { transaction });
  await writeQrAudit({
    actorId: user.userId, action: "CREATE_HISTORICAL_ATTENDANCE_SESSION", table: "attendance_sessions",
    recordId: session.id, newValues: { event_id: target.id, date }, transaction,
  });
  return session;
};

exports.recordPast = async (input, user) => {
  if (!canRecordPast(user)) throw AppError.forbidden();
  const { date, activity_type: activityType } = input;
  const range = validateDay(date);
  const activityId = Number(input.activity_id);
  const memberId = Number(input.member_id);
  const sessionId = input.session_id == null ? null : Number(input.session_id);
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!["service", "event"].includes(activityType) || ![activityId, memberId, ...(sessionId == null ? [] : [sessionId])].every((id) => Number.isSafeInteger(id) && id > 0) || !reason || reason.length > 500) {
    throw AppError.badRequest("INVALID_HISTORICAL_ATTENDANCE", "Choose the occurrence and member, and provide a reason up to 500 characters.");
  }

  const data = await sequelize.transaction(async (transaction) => {
    const lock = { transaction, lock: transaction.LOCK.UPDATE };
    const target = activityType === "service"
      ? await Service.findOne({ where: { id: activityId, is_deleted: 0 }, ...lock })
      : await Event.findByPk(activityId, lock);
    if (!target) throw AppError.notFound("ACTIVITY_NOT_FOUND", "The occurrence was not found.");
    const member = await Member.findOne({ where: { id: memberId, is_deleted: 0 }, transaction });
    if (!member) throw AppError.notFound("MEMBER_NOT_FOUND", "Member profile not found.");

    let result;
    if (activityType === "service") {
      if (target.service_date !== date || !["published", "completed"].includes(target.status)) {
        throw AppError.badRequest("INVALID_OCCURRENCE", "Choose a published or completed service scheduled on that date.");
      }
      const checkedInAt = localAt(date, target.service_time);
      result = await attendance.createAttendance(
        { service_id: activityId, member_id: memberId, check_in_method: "manual" }, user.userId, user,
        { transaction, idempotent: true, trustedCheckInAt: checkedInAt, historical: true, qrSessionWrite: true, skipAudit: true },
      );
      if (result.created) await writeQrAudit({
        actorId: user.userId, action: "RECORD_PAST_ATTENDANCE", table: "attendances", recordId: result.record.id,
        newValues: { service_id: activityId, member_id: memberId, checked_in_at: checkedInAt, reason }, transaction,
      });
    } else {
      if (!isEventPublished(target) || target.status === "Cancelled" || target.lifecycle_status === "cancelled" || date < target.start_date || date > (target.end_date || target.start_date)) {
        throw AppError.badRequest("INVALID_OCCURRENCE", "Choose a published event scheduled on that date.");
      }
      const session = await findEventSession({ target, date, range, sessionId, user, transaction });
      result = await createEventAttendance({
        session, member, recordedBy: user.userId, confirmedBy: user.userId, method: "manual", entrySource: "direct",
        checkedInAt: session.starts_at, historicalReason: reason, transaction,
      });
    }
    if (result.created) {
      const accounts = await User.findAll({ attributes: ["id"], where: { member_id: memberId, is_active: 1, is_deleted: 0 }, transaction });
      await notifications.notifyActivity({
        userIds: accounts.map((account) => account.id), type: "attendance_correction", reference_type: "attendance",
        reference_id: result.record.id, message: `Attendance was recorded for ${target.title} on ${date}.`,
        transitionKey: `historical-attendance:${activityType}:${result.record.id}`, transaction,
      });
    }
    return { id: result.record.id, activity_type: activityType, created: result.created };
  });
  if (data.created) cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return data;
};
