"use strict";

const { Op } = require("sequelize");
const { Event } = require("../models");
const sequelize = require("../config/db");
const { SeminarDay, SeminarParticipant, SeminarGuestCheckIn } = require("../models/SeminarAttendance.model");
const { QrAttendanceSession } = require("../modules/qr-attendance/models");
const { writeQrAudit } = require("../modules/qr-attendance/audit");
const { invalidateSessionFinalization } = require("../modules/qr-attendance/reconciliation.service");
const { assertSessionCaptureOpen } = require("../modules/qr-attendance/policy");
const dateOnlyInTimezone = require("../helpers/dateOnlyInTimezone");
const AppError = require("../helpers/AppError");
const { isEventPublished } = require("../helpers/eventVisibility.helper");
const { canRecordPast } = require("./historicalAttendance.service");

const DAY_COUNT = 5;
const localClock = (date, value) => new Date(`${date}T${value.length === 5 ? `${value}:00` : value}+08:00`);
const addDate = (date, days) => new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86400000).toISOString().slice(0, 10);
const canRead = (user) => canRecordPast(user) || user?.roleName === "Pastor";
const validateEvent = (event, writable = false) => {
  if (!isEventPublished(event)) throw AppError.notFound("EVENT_NOT_FOUND", "Published event not found.");
  if (writable && (event.status === "Cancelled" || event.lifecycle_status === "cancelled")) throw AppError.conflict("EVENT_CANCELLED", "This event is cancelled.");
};
const requiredEvent = async (eventId, transaction) => {
  const event = await Event.findByPk(eventId, transaction ? { transaction, lock: transaction.LOCK.UPDATE } : undefined);
  validateEvent(event, Boolean(transaction));
  return event;
};

exports.buildDayDates = (startDate, endDate) => {
  if (!startDate || !endDate || addDate(startDate, DAY_COUNT - 1) !== endDate) {
    throw AppError.badRequest("SEMINAR_REQUIRES_FIVE_DAYS", "Set the event dates to span five consecutive Manila calendar days.");
  }
  return Array.from({ length: DAY_COUNT }, (_, index) => addDate(startDate, index));
};

exports.setupSeminar = async (eventId, user) => {
  if (!canRecordPast(user)) throw AppError.forbidden();
  await sequelize.transaction(async (transaction) => {
    const event = await requiredEvent(eventId, transaction);
    const existing = await SeminarDay.findAll({ where: { event_id: event.id }, transaction });
    if (existing.length === DAY_COUNT) return;
    if (existing.length) throw AppError.conflict("SEMINAR_SETUP_INCOMPLETE", "This seminar has an incomplete set of days. Contact System Admin.");
    const dates = exports.buildDayDates(event.start_date, event.end_date);
    if (!event.start_time || !event.end_time) throw AppError.badRequest("SEMINAR_REQUIRES_TIMES", "Set the event start and end times before creating seminar days.");
    const sessions = await QrAttendanceSession.findAll({ where: { event_id: event.id }, transaction });
    const byDate = new Map();
    for (const session of sessions) {
      if (session.status === "cancelled") continue;
      const date = dateOnlyInTimezone(session.starts_at);
      if (!dates.includes(date)) continue;
      if (byDate.has(date)) throw AppError.conflict("SEMINAR_MULTIPLE_DAILY_SESSIONS", `More than one attendance session exists on ${date}. Resolve the overlap first.`);
      byDate.set(date, session);
    }
    for (const [index, date] of dates.entries()) {
      const startsAt = localClock(date, event.start_time);
      const endsAt = localClock(date, event.end_time);
      if (endsAt <= startsAt) throw AppError.badRequest("INVALID_SEMINAR_TIMES", "The daily end time must follow the start time.");
      const closed = date < dateOnlyInTimezone();
      const session = byDate.get(date) || await QrAttendanceSession.create({
        event_id: event.id, session_key: `seminar-day:${date}`, title: `${event.title.slice(0, 135)} · Day ${index + 1}`,
        starts_at: startsAt, ends_at: endsAt, check_in_opens_at: startsAt, check_in_closes_at: endsAt,
        approval_deadline: endsAt, time_zone: "Asia/Manila", status: closed ? "closed" : "draft",
        capture_closed_at: closed ? endsAt : null, expected_basis: "none", created_by: user.userId,
      }, { transaction });
      await SeminarDay.create({ event_id: event.id, session_id: session.id, date }, { transaction });
    }
    await writeQrAudit({ actorId: user.userId, action: "SETUP_SEMINAR_ATTENDANCE", table: "events", recordId: event.id, newValues: { dates }, transaction });
  });
  return exports.getSeminar(eventId, user);
};

const loadDays = async (eventId) => {
  const days = await SeminarDay.findAll({ where: { event_id: eventId }, order: [["date", "ASC"]], raw: true });
  if (!days.length) return null;
  const sessions = await QrAttendanceSession.findAll({
    where: { id: { [Op.in]: days.map((day) => day.session_id) } },
    attributes: ["id", "status", "activity_revision", "finalized_revision", "finalized_at"], raw: true,
  });
  const visitRows = await SeminarGuestCheckIn.findAll({
    where: { seminar_day_id: { [Op.in]: days.map((day) => day.id) } }, attributes: ["seminar_day_id", "participant_id"], raw: true,
  });
  const sessionsById = new Map(sessions.map((session) => [session.id, session]));
  const visitsByDay = new Map(days.map((day) => [day.id, new Set()]));
  for (const visit of visitRows) visitsByDay.get(visit.seminar_day_id).add(visit.participant_id);
  return days.map((day) => {
    const session = sessionsById.get(day.session_id);
    if (!session) throw AppError.conflict("SEMINAR_SESSION_MISSING", "A seminar session is unavailable.");
    const checkedIn = session.status === "cancelled" ? new Set() : visitsByDay.get(day.id);
    const finalized = session.status === "closed" && Boolean(session.finalized_at) && Number(session.finalized_revision) === Number(session.activity_revision);
    return { ...day, status: session.status, finalized, checkedIn };
  });
};

const reportFor = (days) => {
  const visitsByParticipant = new Map();
  const finalizedParticipants = new Set();
  const summaryDays = days.map(({ id, session_id, date, status, finalized, checkedIn }) => {
    for (const person of checkedIn) {
      visitsByParticipant.set(person, (visitsByParticipant.get(person) || 0) + 1);
      if (finalized) finalizedParticipants.add(person);
    }
    return { id, session_id, date, status, finalized, attended: checkedIn.size, finalized_attended: finalized ? checkedIn.size : 0 };
  });
  return {
    days: summaryDays, assignment_target: DAY_COUNT, unique_attendees: visitsByParticipant.size,
    finalized_unique_attendees: finalizedParticipants.size,
    completed: [...visitsByParticipant.values()].filter((count) => count === DAY_COUNT).length,
  };
};

exports.getSeminarReport = async (eventId) => {
  const days = await loadDays(eventId);
  return days && reportFor(days);
};

exports.getSeminar = async (eventId, user) => {
  if (!canRead(user)) throw AppError.forbidden();
  const event = await requiredEvent(eventId);
  const days = await loadDays(eventId);
  if (!days) return { event_title: event.title, configured: false, can_record: canRecordPast(user) && event.status !== "Cancelled" };
  const participants = await SeminarParticipant.findAll({ where: { event_id: eventId }, order: [["full_name", "ASC"], ["id", "ASC"]] });
  return {
    configured: true, event_title: event.title, can_record: canRecordPast(user) && event.status !== "Cancelled", ...reportFor(days),
    participants: participants.map((person) => ({
      id: person.id, full_name: person.full_name,
      days: days.map((day) => ({ id: day.id, present: day.checkedIn.has(person.id), finalized: day.finalized })),
    })),
  };
};

exports.createParticipant = async (eventId, data, user) => {
  if (!canRecordPast(user)) throw AppError.forbidden();
  const name = typeof data.full_name === "string" ? data.full_name.trim() : "";
  const requestKey = data.request_key;
  if (!name || name.length > 150 || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(String(requestKey))) {
    throw AppError.badRequest("INVALID_SEMINAR_PARTICIPANT", "Enter a newcomer’s full name, up to 150 characters.");
  }
  return sequelize.transaction(async (transaction) => {
    await requiredEvent(eventId, transaction);
    if (!await SeminarDay.count({ where: { event_id: eventId }, transaction })) throw AppError.conflict("SEMINAR_NOT_CONFIGURED", "Create the five seminar days first.");
    const [participant, created] = await SeminarParticipant.findOrCreate({
      where: { event_id: eventId, request_key: requestKey },
      defaults: { full_name: name, created_at: new Date() }, transaction,
    });
    if (!created && participant.full_name !== name) throw AppError.conflict("SEMINAR_REQUEST_REUSED", "Refresh the form before registering another newcomer.");
    if (created) await writeQrAudit({ actorId: user.userId, action: "ADD_SEMINAR_PARTICIPANT", table: "seminar_participants", recordId: participant.id, newValues: { event_id: Number(eventId) }, transaction });
    return { id: participant.id, full_name: participant.full_name };
  });
};

exports.checkIn = async (eventId, dayId, personId, rawReason, user) => {
  if (!canRecordPast(user)) throw AppError.forbidden();
  return sequelize.transaction(async (transaction) => {
    const event = await requiredEvent(eventId, transaction);
    const day = await SeminarDay.findOne({ where: { event_id: eventId, id: dayId }, transaction });
    const person = await SeminarParticipant.findOne({ where: { event_id: eventId, id: personId }, transaction });
    if (!day || !person) throw AppError.notFound("SEMINAR_RECORD_NOT_FOUND", "Newcomer or seminar day not found for this event.");
    const session = await QrAttendanceSession.findByPk(day.session_id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!session || session.status === "cancelled") throw AppError.conflict("SEMINAR_DAY_CLOSED", "This seminar day is unavailable.");
    const where = { seminar_day_id: day.id, participant_id: person.id };
    if (await SeminarGuestCheckIn.findOne({ where, transaction })) return { already_recorded: true };
    const past = day.date < dateOnlyInTimezone();
    const reason = typeof rawReason === "string" ? rawReason.trim() : "";
    if (past && (!reason || reason.length > 500)) throw AppError.badRequest("SEMINAR_REASON_REQUIRED", "Give a reason for recording a past day, up to 500 characters.");
    if (!past) {
      if (event.status === "Completed") throw AppError.conflict("EVENT_FINISHED", "The event is completed.");
      assertSessionCaptureOpen(session);
    }
    const checkIn = await SeminarGuestCheckIn.create({ ...where,
      checked_in_at: past ? session.starts_at : new Date(), recorded_at: new Date(), recorded_by: user.userId, reason: past ? reason : null,
    }, { transaction });
    await invalidateSessionFinalization(session.id, { transaction, actorId: user.userId, reason: "seminar_newcomer_checked_in", notifyOutreach: false });
    await writeQrAudit({
      actorId: user.userId, action: "CHECK_IN_SEMINAR_NEWCOMER", table: "seminar_guest_checkins", recordId: checkIn.id,
      newValues: { event_id: Number(eventId), session_id: session.id, reason: past ? reason : null }, transaction,
    });
    return { already_recorded: false };
  });
};
