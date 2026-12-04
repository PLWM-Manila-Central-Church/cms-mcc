"use strict";

const bcrypt   = require("bcrypt");
const { Op, fn, col } = require("sequelize");
const sequelize = require("../config/db");
const logger   = require("../helpers/logger");
const AppError = require("../helpers/AppError");
const auditLog = require("../helpers/auditLog.helper");
const notifService = require("./notifications.service");
const { publishedEventWhere, isEventPublished, eventTiming } = require("../helpers/eventVisibility.helper");
const { getAttendanceModel, syncServiceAttendanceSummary } = require("../helpers/attendanceSummary.helper");
const { saveServiceResponse } = require("../helpers/serviceResponseReservation.helper");
const {
  registerEventMember,
  updateEventRegistrationReservation,
} = require("../helpers/eventRegistrationReservation.helper");
const {
  Member, CellGroup, Group, EmergencyContact,
  Attendance, Service, ServiceResponse, ServiceAttendanceSummary,
  FinancialRecord, FinancialCategory, Attachment,
  Event, EventRegistration, EventCategory,
  MinistryAssignment, MinistryRole, MinistryEventInvite, Notification,
  User, RefreshToken,
} = require("../models");

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 10;

// ── Sync ServiceAttendanceSummary after pre-reg changes ──────
const syncAttendanceSummary = async (serviceId) => {
  try {
    await syncServiceAttendanceSummary(serviceId);
  } catch (err) {
    logger.warn(err, "syncAttendanceSummary failed:")
  }
};

// ── Helpers ──────────────────────────────────────────────────
const fmtMemberId = (id) => `MEM-${String(id).padStart(4, "0")}`;

const calcAge = (dateStr) => {
  if (!dateStr) return null;
  const birth = new Date(dateStr);
  const now   = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age >= 0 ? age : null;
};

// ── Get My Profile ───────────────────────────────────────────
exports.getMyProfile = async (memberId) => {
  const member = await Member.findOne({
    where: { id: memberId },
    include: [
      { model: CellGroup, as: "cellGroup", attributes: ["id", "name", "area"], required: false },
      { model: Group,     as: "group",     attributes: ["id", "name"],         required: false },
      { model: EmergencyContact, as: "emergencyContacts", required: false },
    ],
  });
  if (!member) throw AppError.notFound("RECORD_NOT_FOUND", "Member profile not found");

  // Fetch linked user to get join date (user account creation = join date).
  // Do NOT restrict attributes — with underscored:true Sequelize exposes timestamps
  // as .createdAt (camelCase) on the raw instance, NOT .created_at.
  // Falling back to plain.created_at (from member.toJSON() which serialises to snake_case).
  const userRecord = await User.findOne({
    where: { member_id: memberId },
  });

  const plain = member.toJSON();
  plain.member_id_formatted = fmtMemberId(member.id);
  plain.join_date            = plain.join_date || userRecord?.createdAt || plain.created_at;
  plain.flesh_age            = calcAge(member.birthdate);
  plain.spiritual_age        = calcAge(member.spiritual_birthday);
  return plain;
};

const notifyEventRegistrationChange = async ({ memberId, eventId, eventTitle, cancelled = false }) => {
  try {
    const user = await User.findOne({
      where: { member_id: memberId, is_active: 1, is_deleted: 0 },
      attributes: ["id"],
    });
    if (!user) return;

    await notifService.createNotification({
      user_id: user.id,
      type: cancelled ? "event_unregistered" : "event_registered",
      message: cancelled
        ? `Your registration for "${eventTitle}" has been cancelled.`
        : `You have been successfully registered for "${eventTitle}".`,
      reference_id: eventId,
      reference_type: "event",
    });
  } catch (error) {
    logger.error(error, "Member event-registration notification failed");
  }
};

// ── Update My Profile (restricted fields only) ───────────────
const MEMBER_EDITABLE_FIELDS = [
  "first_name", "last_name", "phone", "address",
  "email", "birthdate", "spiritual_birthday",
];

exports.updateMyProfile = async (memberId, data) => {
  const member = await Member.findOne({ where: { id: memberId } });
  if (!member) throw AppError.notFound("RECORD_NOT_FOUND", "Member not found");

  // Whitelist — members cannot touch status, barcode, cell_group_id, group_id, etc.
  const update = {};
  for (const field of MEMBER_EDITABLE_FIELDS) {
    if (data[field] !== undefined) update[field] = data[field] || null;
  }

  if (update.email && update.email !== member.email) {
    const existing = await Member.findOne({ where: { email: update.email } });
    if (existing) throw AppError.conflict("DUPLICATE", "Email already in use");
  }

  await member.update(update);
  return exports.getMyProfile(memberId);
};

// ── Get My Attendance ────────────────────────────────────────
exports.getMyAttendance = async (memberId, query = {}) => {
  const AttendanceModel = await getAttendanceModel();
  const records = await AttendanceModel.findAll({
    where: {
      member_id: memberId,
      ...(AttendanceModel !== Attendance && { voided_at: null }),
    },
    include: [
      {
        model: Service,
        attributes: ["id", "title", "service_date", "service_time", "status"],
        required: false,
      },
    ],
    order: [["checked_in_at", "DESC"]],
  });

  // Attendance rate: attended ÷ completed services in last 30 days,
  // but only counting services that existed AFTER this user's account was created.
  // This prevents new accounts from being penalised for services they could never attend.
  const since = new Date();
  since.setDate(since.getDate() - 30);

  // Resolve the user's account creation date so we know the earliest service to count.
  const linkedUser = await User.findOne({ where: { member_id: memberId } });
  const accountCreatedAt = linkedUser?.createdAt || null;

  // The effective start date is whichever is LATER: 30 days ago OR account creation date.
  const effectiveSince = (accountCreatedAt && new Date(accountCreatedAt) > since)
    ? new Date(accountCreatedAt)
    : since;

  const totalServices = await Service.count({
    where: {
      service_date: { [Op.gte]: effectiveSince },
      status: "completed",
    },
  });

  const attended = records.filter(
    (r) => r.Service
      && r.Service.status === "completed"
      && r.check_in_method !== "pre-reg"
      && !r.voided_at
      && new Date(r.Service.service_date) >= effectiveSince
  ).length;

  const attendanceRate = totalServices > 0
    ? Math.round((attended / totalServices) * 100)
    : 0;

  const mapped = records.map((r) => ({
    id:              r.id,
    date:            r.Service?.service_date   || null,
    service_title:   r.Service?.title          || "—",
    check_in_time:   r.check_in_method === "pre-reg" ? null : (r.checked_in_at || null),
    check_in_method: r.check_in_method         || null,
    status:          r.voided_at
      ? "Voided"
      : r.check_in_method === "pre-reg"
        ? "Pre-registered"
        : "Present",
    voided_at:       r.voided_at                || null,
  }));

  if (query.page !== undefined) {
    const pageNum = Math.max(1, parseInt(query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;
    return {
      records: mapped.slice(offset, offset + limitNum),
      total: mapped.length,
      page: pageNum,
      total_pages: Math.max(1, Math.ceil(mapped.length / limitNum)),
      attendanceRate,
      totalServices,
      attended,
    };
  }

  return {
    records: mapped,
    total: mapped.length,
    attendanceRate,
    totalServices,
    attended,
  };
};

// ── Get My Finance ───────────────────────────────────────────
exports.getMyFinance = async (memberId, { page = 1, limit = 20, date_from, date_to } = {}) => {
  const thisYear = new Date(new Date().getFullYear(), 0, 1);
  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const where = { member_id: memberId, is_deleted: 0 };

  if (date_from || date_to) {
    where.transaction_date = {};
    if (date_from) where.transaction_date[Op.gte] = date_from;
    if (date_to) where.transaction_date[Op.lte] = date_to;
  }

  const [{ count, rows }, ytdTotal] = await Promise.all([
    FinancialRecord.findAndCountAll({
      where,
      include: [
        { model: FinancialCategory, as: "category", attributes: ["id", "name"], required: false },
        { model: Attachment, as: "attachments", attributes: ["id", "file_name", "uploaded_at"], separate: true },
      ],
      order: [["transaction_date", "DESC"], ["id", "DESC"]],
      limit: pageSize,
      offset: (pageNumber - 1) * pageSize,
      distinct: true,
    }),
    FinancialRecord.sum("amount", {
      where: {
        member_id:        memberId,
        is_deleted:       0,
        transaction_date: { [Op.gte]: thisYear },
      },
    }),
  ]);

  return {
    records: rows,
    total: count,
    page: pageNumber,
    limit: pageSize,
    total_pages: Math.max(1, Math.ceil(count / pageSize)),
    ytdTotal: ytdTotal || 0,
  };
};

// ── Get My Events (open events, with registration status via SQL aggregate counts) ─────
exports.getMyEvents = async (memberId) => {
  const now    = new Date();
  const events = await Event.findAll({
    where: { ...publishedEventWhere, status: { [Op.in]: ["Upcoming", "Ongoing", "Completed"] } },
    include: [
      { model: EventCategory, as: "category", attributes: ["id", "name"], required: false },
    ],
    order: [["start_date", "ASC"]],
  });

  const eventIds = events.map((e) => Number(e.id));
  const [myRegs, aggRows] = await Promise.all([
    EventRegistration.findAll({
      where: { member_id: memberId },
      attributes: ["event_id", "id", "registered_at", "seat_number", "parking_slot"],
    }),
    eventIds.length
      ? EventRegistration.findAll({
          where: { event_id: { [Op.in]: eventIds } },
          attributes: [
            "event_id",
            [fn("COUNT", col("EventRegistration.id")), "registration_count"],
            [fn("COUNT", col("EventRegistration.seat_number")), "seat_reserved_count"],
            [fn("COUNT", col("EventRegistration.parking_slot")), "parking_reserved_count"],
          ],
          group: ["event_id"],
          raw: true,
        })
      : [],
  ]);
  const myRegMap = new Map(myRegs.map((r) => [r.event_id, r]));
  const countMap = new Map(aggRows.map((r) => [Number(r.event_id), {
    regCount: Number(r.registration_count || 0),
    seatReservedCount: Number(r.seat_reserved_count || 0),
    parkingReservedCount: Number(r.parking_reserved_count || 0),
  }]));

  return events.map((e) => {
    const plain       = e.toJSON();
    const reg         = myRegMap.get(e.id);
    const agg         = countMap.get(Number(e.id)) || { regCount: 0, seatReservedCount: 0, parkingReservedCount: 0 };
    const regCount    = agg.regCount;
    const seatReservedCount = agg.seatReservedCount;
    const parkingReservedCount = agg.parkingReservedCount;
    const deadlinePast = e.registration_deadline && now > new Date(e.registration_deadline);
    const atCapacity   = e.capacity && regCount >= e.capacity;
    const timing = eventTiming(e, now);
    const registrationOpen = ["Upcoming", "Ongoing"].includes(e.status) && timing !== "past" && !deadlinePast;

    return {
      id:                    e.id,
      title:                 e.title,
      description:           e.description,
      start_date:            e.start_date,
      end_date:              e.end_date,
      start_time:            e.start_time,
      end_time:              e.end_time,
      location:              e.location,
      image_url:             e.image_url || null,
      capacity:              e.capacity,
      total_parking_slots:   e.total_parking_slots ?? null,
      registration_deadline: e.registration_deadline,
      status:                e.status,
      timing,
      category:              plain.category,
      registration_count:    regCount,
      is_registered:         !!reg,
      my_registration_id:    reg?.id    || null,
      my_registered_at:      reg?.registered_at || null,
      my_seat_number:        reg?.seat_number ?? null,
      my_parking_slot:       reg?.parking_slot ?? null,
      seat_reserved_count:   seatReservedCount,
      parking_reserved_count: parkingReservedCount,
      can_register:          !reg && registrationOpen && !atCapacity,
      can_cancel:            !!reg && registrationOpen,
      can_update_reservation: !!reg && registrationOpen,
      deadline_passed:       !!deadlinePast,
    };
  });
};

// ── Register for Event (self) ────────────────────────────────
exports.registerForEvent = async (memberId, eventId, reservation = {}) => {
  const result = await registerEventMember({
    eventId,
    memberId,
    registeredBy: null,
    seatNumber: reservation.seat_number,
    parkingSlot: reservation.parking_slot,
  });

  await notifyEventRegistrationChange({ memberId, eventId, eventTitle: result.eventTitle });
  return result.registration;
};

exports.updateEventRegistrationReservation = async (memberId, eventId, reservation = {}, updatedBy = null) => {
  const result = await updateEventRegistrationReservation({
    eventId,
    memberId,
    seatNumber: reservation.seat_number,
    parkingSlot: reservation.parking_slot,
  });
  auditLog.log({
    userId: updatedBy,
    action: "UPDATE_MY_EVENT_RESERVATION",
    targetTable: "event_registrations",
    targetId: result.registration.id,
    newValues: {
      event_id: Number(eventId),
      member_id: Number(memberId),
      seat_number: result.registration.seat_number,
      parking_slot: result.registration.parking_slot,
    },
  });
  return result.registration;
};

// ── Cancel Event Registration (self) ─────────────────────────
exports.cancelEventRegistration = async (memberId, eventId, cancelledBy = null) => {
  const event = await Event.findOne({ where: { id: eventId } });
  if (!isEventPublished(event)) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
  if (!["Upcoming", "Ongoing"].includes(event.status) || (event.start_date && eventTiming(event) === "past")) {
    throw AppError.badRequest("EVENT_REGISTRATION_CLOSED", "Registration for this event is closed.");
  }
  if (event?.registration_deadline && new Date() > new Date(event.registration_deadline))
    throw AppError.badRequest("VALIDATION", "Cancellation deadline has passed");

  const reg = await EventRegistration.findOne({
    where: { event_id: eventId, member_id: memberId },
  });
  if (!reg) throw AppError.notFound("RECORD_NOT_FOUND", "Registration not found");

  await reg.update({
    is_deleted: 1,
    deleted_at: new Date(),
    deleted_by: cancelledBy,
    seat_number: null,
    parking_slot: null,
  });
  auditLog.log({
    userId: cancelledBy,
    action: "CANCEL_EVENT_REGISTRATION",
    targetTable: "event_registrations",
    targetId: reg.id,
    oldValues: { event_id: eventId, member_id: memberId, seat_number: reg.seat_number, parking_slot: reg.parking_slot },
    newValues: { is_deleted: 1 },
  });
  if (event) {
    await notifyEventRegistrationChange({ memberId, eventId, eventTitle: event.title, cancelled: true });
  }
  return { message: "Registration cancelled. Its history was retained." };
};

// ── Change My Password ────────────────────────────────────────
exports.changeMyPassword = async (userId, currentPassword, newPassword) => {
  if (!newPassword || newPassword.length < 8)
    throw AppError.badRequest("VALIDATION", "New password must be at least 8 characters");

  const user = await User.findByPk(userId);
  if (!user) throw AppError.notFound("RECORD_NOT_FOUND", "User not found");

  const match = await bcrypt.compare(currentPassword, user.password_hash);
  if (!match) throw AppError.badRequest("VALIDATION", "Current password is incorrect");

  const hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.update({ password_hash: hash, force_password_change: 0 });
  // Revoke all sessions so outstanding refresh tokens die with the old password
  await RefreshToken.update({ revoked: 1, revoked_at: new Date() }, { where: { user_id: userId, revoked: 0 } });

  return { message: "Password changed successfully." };
};

// ── Confirm Ministry Assignment ───────────────────────────────
exports.confirmMinistryAssignment = async (memberId, assignmentId) => {
  const assignment = await MinistryAssignment.findOne({
    where: { id: assignmentId, member_id: memberId },
    include: [
      { model: Service,      attributes: ["id", "title", "service_date"], required: false },
      { model: MinistryRole, as: "ministryRole", attributes: ["id", "name"], required: false },
    ],
  });
  if (!assignment) throw AppError.notFound("RECORD_NOT_FOUND", "Assignment not found");
  if (assignment.confirmed) throw AppError.badRequest("VALIDATION", "Already confirmed");

  await assignment.update({ confirmed: 1 });

  // Mark the related notification as read if it exists
  try {
    const user = await User.findOne({ where: { member_id: memberId, is_active: 1 } });
    if (user) {
      await Notification.update(
        { is_read: 1, read_at: new Date() },
        {
          where: {
            user_id: user.id,
            type:    "ministry_assigned",
            is_read: 0,
          },
        }
      );
    }
  } catch {}

  return { message: "Assignment confirmed." };
};

// ── Get Upcoming Services ─────────────────────────────────────
exports.getUpcomingServices = async () => {
  const now = new Date();
  return await Service.findAll({
    where: {
      service_date: { [Op.gte]: now },
      status: "published",
      is_deleted: 0,
    },
    attributes: ["id", "title", "service_date", "service_time", "status", "capacity"],
    order: [["service_date", "ASC"]],
    limit: 6,
  });
};

// ── Upload Profile Photo ──────────────────────────────────────
exports.uploadProfilePhoto = async (memberId, filePath) => {
  const member = await Member.findOne({ where: { id: memberId } });
  if (!member) throw AppError.notFound("RECORD_NOT_FOUND", "Member not found");

  const storage = require("../middlewares/upload-s3");
  const oldKey = storage.getStoredFileKey(member.profile_photo_url, "profiles");
  const nextKey = storage.getStoredFileKey(filePath, "profiles");
  await member.update({ profile_photo_url: filePath });
  if (oldKey && oldKey !== nextKey) {
    try { await storage.deleteStoredFile(oldKey); }
    catch (err) { logger.warn(err, "Could not delete old profile photo"); }
  }
  return exports.getMyProfile(memberId);
};

// ── Get Service Details with Member's RSVP ───────────────────
exports.getServiceDetails = async (serviceId, memberId) => {
  const service = await Service.findOne({ where: { id: serviceId, is_deleted: 0 },
    attributes: ["id", "title", "service_date", "service_time", "capacity", "total_parking_slots", "status", "response_deadline"],
  });
  if (!service) throw AppError.notFound("RECORD_NOT_FOUND", "Service not found");

  const myResponse = await ServiceResponse.findOne({
    where: { service_id: serviceId, member_id: memberId },
    attributes: ["id", "attendance_status", "seat_number", "parking_slot"],
  });

  const registrationCount = await ServiceResponse.count({
    where: { service_id: serviceId, attendance_status: "ATTENDING" },
  });

  return {
    ...service.toJSON(),
    my_response: myResponse ? myResponse.toJSON() : null,
    attending_count: registrationCount,
  };
};

// ── Submit Service RSVP (creates Attendance pre-reg for ATTENDING) ─
exports.submitServiceResponse = async (memberId, serviceId, responseData) => {
  // Keep accepting the former string argument for internal callers while the
  // HTTP route now passes the validated RSVP and optional slot data together.
  const data = typeof responseData === "string" ? { attendance_status: responseData } : responseData;
  const attendanceStatus = data?.attendance_status;
  const validStatuses = ["ATTENDING", "NOT_ATTENDING", "UNDECIDED"];
  if (!validStatuses.includes(attendanceStatus)) {
    throw AppError.badRequest("VALIDATION", "Invalid attendance status");
  }

  await saveServiceResponse({
    serviceId,
    memberId,
    attendanceStatus,
    seatNumber: data.seat_number,
    parkingSlot: data.parking_slot,
  });
  await syncAttendanceSummary(serviceId);
  return exports.getServiceDetails(serviceId, memberId);
};

// ── Get My Ministry Assignments ───────────────────────────────
exports.getMyAssignments = async (memberId) => {
  return await MinistryAssignment.findAll({
    where: { member_id: memberId },
    include: [
      { model: Service,      attributes: ["id", "title", "service_date", "service_time"], required: false },
      { model: MinistryRole, as: "ministryRole", attributes: ["id", "name"],             required: false },
    ],
    order: [["created_at", "DESC"]],
  });
};

// ── Get My Ministry Event Invites ────────────────────────────
exports.getMyMinistryInvites = async (memberId) => {
  return await MinistryEventInvite.findAll({
    where: { member_id: memberId },
    include: [
      {
        model: Event,
        attributes: ["id", "title", "start_date", "start_time", "end_date", "location", "status"],
        required: false,
      },
      {
        model: MinistryRole,
        as: "ministryRole",
        attributes: ["id", "name"],
        required: false,
      },
    ],
    order: [["created_at", "DESC"]],
  });
};
