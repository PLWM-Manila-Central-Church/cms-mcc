"use strict";

const { Op }       = require("sequelize");
const sequelize    = require("../config/db");
const auditLog     = require("../helpers/auditLog.helper");
const logger       = require("../helpers/logger");
const cache        = require("../helpers/cache.helper");
const notifService = require("./notifications.service");
const { Service, ServiceAttendanceSummary, ServiceResponse, User, Event, Member } = require("../models");
const { isEventPublished } = require("../helpers/eventVisibility.helper");
const { syncServiceAttendanceSummary } = require("../helpers/attendanceSummary.helper");
const { isScopedLeader } = require("../helpers/scopedLeader.helper");
const AppError = require("../helpers/AppError");

const SERVICE_STATUS_FLOW = Object.freeze({
  draft: ["published", "cancelled"],
  published: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
});

const ensureStatusTransition = (current, next) => {
  if (current !== next && !SERVICE_STATUS_FLOW[current]?.includes(next)) {
    throw AppError.badRequest("INVALID_STATUS_TRANSITION", `Cannot change service status from '${current}' to '${next}'`);
  }
};

const serviceNotice = async (service, kind, transaction) => {
  const users = await User.findAll({
    where: { is_active: 1, is_deleted: 0, member_id: { [Op.ne]: null } }, attributes: ["id"],
    include: [{ model: Member, as: "member", required: true, where: { status: "Active", is_deleted: 0 }, attributes: [] }],
    transaction,
  });
  const messages = {
    published: `“${service.title}” is open for pre-registration.`,
    rescheduled: `The schedule for “${service.title}” changed. Open the calendar for details.`,
    cancelled: `“${service.title}” was cancelled.`,
  };
  if (users.length) await notifService.notifyActivity({
    userIds: users.map(({ id }) => id), type: `service_${kind}`, message: messages[kind],
    reference_id: service.id, reference_type: "service",
    transitionKey: kind === "rescheduled" ? service.updatedAt.toISOString() : kind,
    transaction,
  });
};

// ── Get All Services (paginated) ─────────────────────────────
exports.getAllServices = async ({ page = 1, limit = 15, status, search, gathering_type, date_from, date_to, sort } = {}, user = {}) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
  const offset = (pageNum - 1) * limitNum;
  const where  = { is_deleted: 0 };
  const hideChurchwideAttendance = isScopedLeader(user);
  if (status) where.status = status;
  if (gathering_type) where.gathering_type = gathering_type;
  const q = String(search || "").trim();
  if (q) {
    const like = `%${q}%`;
    where[Op.or] = [
      { title: { [Op.like]: like } },
      { venue: { [Op.like]: like } },
      { presiding_minister: { [Op.like]: like } },
    ];
  }
  if (date_from || date_to) {
    where.service_date = {};
    if (date_from) where.service_date[Op.gte] = date_from;
    if (date_to)   where.service_date[Op.lte] = date_to;
  }

  let order = [["service_date", "DESC"], ["service_time", "DESC"]];
  if (sort === "date_asc") order = [["service_date", "ASC"], ["service_time", "ASC"]];
  else if (sort === "title_asc") order = [["title", "ASC"], ["service_date", "DESC"]];

  const { count, rows } = await Service.findAndCountAll({
    where,
    include: [
      { model: Event, as: "event", attributes: ["id", "title", "start_date", "end_date"], required: false },
      ...(!hideChurchwideAttendance ? [{ model: ServiceAttendanceSummary, as: "summary", required: false }] : []),
    ],
    order,
    limit: limitNum,
    offset,
    distinct: true,
  });

  // Fetch ATTENDING pre-registration counts for all services in this page
  const serviceIds = rows.map((r) => r.id);
  const preRegCounts = {};
  if (serviceIds.length > 0 && !hideChurchwideAttendance) {
    const { Op } = require("sequelize");
    const preRegs = await ServiceResponse.findAll({
      where: {
        service_id: { [Op.in]: serviceIds },
        attendance_status: "ATTENDING",
      },
      attributes: ["service_id"],
    });
    preRegs.forEach((pr) => {
      preRegCounts[pr.service_id] = (preRegCounts[pr.service_id] || 0) + 1;
    });
  }

  // Remap alias "summary" → "ServiceAttendanceSummary" and attach pre_registered_count
  const services = rows.map((row) => {
    const plain = row.toJSON();
    // Leaders may browse church service details, but a churchwide summary would
    // reveal attendance outside their assigned scope. Service detail routes
    // return member-scoped attendance and their own scoped summary.
    plain.summary = hideChurchwideAttendance ? null : plain.summary || null;
    plain.ServiceAttendanceSummary = plain.summary;
    // pre_registered_count = ATTENDING responses; used when actual check-ins = 0
    plain.pre_registered_count = hideChurchwideAttendance ? 0 : preRegCounts[plain.id] || 0;
    return plain;
  });

  return {
    services,
    total: count,
    total_pages: Math.ceil(count / parseInt(limit)),
  };
};

// ── Get Service By ID ────────────────────────────────────────
exports.getServiceById = async (id) => {
  const service = await Service.findOne({ where: { id, is_deleted: 0 } });
  if (!service) throw AppError.notFound("RECORD_NOT_FOUND", "Service not found");
  return service;
};

// ── Create Service ───────────────────────────────────────────
exports.createService = async (data, createdBy) => {
  const {
    title,
    gathering_type,
    service_date,
    service_time,
    end_time,
    venue,
    presiding_minister,
    capacity,
    total_parking_slots,
    response_deadline,
    status,
    event_id,
  } = data;

  if (event_id) {
    const event = await Event.findOne({ where: { id: event_id, is_deleted: 0 } });
    if (!event || !isEventPublished(event)) throw AppError.notFound("RECORD_NOT_FOUND", "The linked published event was not found");
    const existingService = await Service.findOne({ where: { event_id } });
    if (existingService) throw AppError.conflict("EVENT_SERVICE_EXISTS", "This event already has an attendance service");
    if (service_date < event.start_date || (event.end_date && service_date > event.end_date)) {
      throw AppError.badRequest("SERVICE_OUTSIDE_EVENT_DATES", "The service date must fall within the linked event dates");
    }
  }

  const service = await sequelize.transaction(async (transaction) => {
    const created = await Service.create({
    title,
    ...(gathering_type ? { gathering_type } : {}),
    service_date,
    service_time: service_time || null,
    ...(end_time !== undefined ? { end_time: end_time || null } : {}),
    ...(venue !== undefined ? { venue: venue || null } : {}),
    ...(presiding_minister !== undefined ? { presiding_minister: presiding_minister || null } : {}),
    capacity: capacity ?? null,
    total_parking_slots: total_parking_slots ?? null,
    event_id: event_id || null,
    response_deadline: response_deadline || null,
    status: status || "draft",
    }, { transaction });
    if (created.status === "published") await serviceNotice(created, "published", transaction);
    return created;
  });

  auditLog.log({ userId: createdBy, action: "CREATE_SERVICE", targetTable: "services", targetId: service.id });
  return service;
};

// ── Update Service ───────────────────────────────────────────
exports.updateService = async (id, data, updatedBy) => {
  const {
    title,
    service_date,
    service_time,
    capacity,
    total_parking_slots,
    response_deadline,
    status,
    event_id,
  } = data;

  const service = await sequelize.transaction(async (transaction) => {
    const lockedService = await Service.findOne({ where: { id, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE });
    if (!lockedService) throw AppError.notFound("RECORD_NOT_FOUND", "Service not found");
    if (lockedService.status === "completed" || lockedService.status === "cancelled") {
      throw AppError.badRequest("VALIDATION", "Cannot update a completed or cancelled service");
    }

    if (status !== undefined) ensureStatusTransition(lockedService.status, status);

    const nextEventId = event_id === undefined ? lockedService.event_id : event_id;
    if (nextEventId) {
      const event = await Event.findOne({ where: { id: nextEventId, is_deleted: 0 }, transaction });
      if (!event || !isEventPublished(event)) throw AppError.notFound("RECORD_NOT_FOUND", "The linked published event was not found");
      const existingService = await Service.findOne({ where: { event_id: nextEventId }, transaction });
      if (existingService && Number(existingService.id) !== Number(id)) {
        throw AppError.conflict("EVENT_SERVICE_EXISTS", "This event already has an attendance service");
      }
      const resolvedDate = service_date || lockedService.service_date;
      if (resolvedDate < event.start_date || (event.end_date && resolvedDate > event.end_date)) {
        throw AppError.badRequest("SERVICE_OUTSIDE_EVENT_DATES", "The service date must fall within the linked event dates");
      }
    }

    const nextCapacity = capacity === undefined
      ? (lockedService.capacity == null ? null : Number(lockedService.capacity))
      : (capacity == null ? null : Number(capacity));
    const nextParkingLimit = total_parking_slots === undefined
      ? (lockedService.total_parking_slots == null ? null : Number(lockedService.total_parking_slots))
      : (total_parking_slots == null ? null : Number(total_parking_slots));
    if (capacity !== undefined || total_parking_slots !== undefined) {
      const reservations = await ServiceResponse.findAll({
        where: { service_id: id, attendance_status: "ATTENDING" },
        attributes: ["seat_number", "parking_slot"],
        transaction,
      });
      if (nextCapacity === null && reservations.some((row) => row.seat_number != null)) {
        throw AppError.conflict("CAPACITY_REQUIRED_FOR_RESERVED_SEATS", "Capacity cannot be made unknown while seat numbers are reserved");
      }
      if (nextParkingLimit === null && reservations.some((row) => row.parking_slot != null)) {
        throw AppError.conflict("PARKING_LIMIT_REQUIRED_FOR_RESERVED_SLOTS", "Parking capacity cannot be made unknown while parking slots are reserved");
      }
      if (nextCapacity !== null && reservations.length > nextCapacity) {
        throw AppError.conflict("CAPACITY_BELOW_CURRENT_RSVPS", `Capacity cannot be less than the ${reservations.length} current attending RSVPs`);
      }
      const invalidSeat = reservations.some((row) => {
        if (!row.seat_number) return false;
        const value = Number(row.seat_number);
        return nextCapacity !== null && (!Number.isSafeInteger(value) || value < 1 || value > nextCapacity);
      });
      if (invalidSeat) {
        throw AppError.conflict("CAPACITY_BELOW_RESERVED_SEAT", "Capacity cannot be reduced below an already reserved seat number");
      }
      const invalidParking = reservations.some((row) => {
        if (!row.parking_slot) return false;
        const value = Number(row.parking_slot);
        return nextParkingLimit !== null && (!Number.isSafeInteger(value) || value < 1 || value > nextParkingLimit);
      });
      if (invalidParking) {
        throw AppError.conflict("PARKING_LIMIT_BELOW_RESERVED_SLOT", "Parking slots cannot be reduced below an already reserved slot number");
      }
    }

    const previousStatus = lockedService.status;
    const scheduleChanged = Object.entries({ service_date, service_time, end_time: data.end_time, venue: data.venue })
      .some(([key, value]) => value !== undefined && (value || null) !== (lockedService[key] || null));
    await lockedService.update({
      ...(title               && { title }),
      ...(service_date        && { service_date }),
      // Coerce empty strings to null so clearing these fields stores NULL.
      ...(service_time        !== undefined && { service_time: service_time || null }),
      ...(data.end_time      !== undefined && { end_time: data.end_time || null }),
      ...(data.venue         !== undefined && { venue: data.venue || null }),
      ...(capacity            !== undefined && { capacity }),
      ...(total_parking_slots !== undefined && { total_parking_slots: total_parking_slots ?? null }),
      ...(event_id            !== undefined && { event_id: event_id || null }),
      ...(response_deadline   !== undefined && { response_deadline: response_deadline || null }),
      ...(status              && { status }),
    }, { transaction });
    if (status === "published" && previousStatus === "draft") await serviceNotice(lockedService, "published", transaction);
    else if (status === "cancelled" && previousStatus === "published") await serviceNotice(lockedService, "cancelled", transaction);
    else if (scheduleChanged && lockedService.status === "published") await serviceNotice(lockedService, "rescheduled", transaction);
    return lockedService;
  });

  // Re-sync summary if capacity changed
  if (capacity !== undefined) {
    try { await syncServiceAttendanceSummary(id); } catch (err) {
      logger.error(err, "Failed to sync summary after capacity change:");
    }
  }

  auditLog.log({ userId: updatedBy, action: "UPDATE_SERVICE", targetTable: "services", targetId: id });
  cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return service;
};

// ── Archive Service (retain attendance, QR, RSVP, and follow-up history) ──
exports.archiveService = async (id, deletedBy) => {
  await sequelize.transaction(async (transaction) => {
    const service = await Service.findOne({
      where: { id, is_deleted: 0 },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!service) throw AppError.notFound("RECORD_NOT_FOUND", "Service not found");

    await service.update({ is_deleted: 1, deleted_at: new Date(), deleted_by: deletedBy }, { transaction });
    await auditLog.log({
      userId: deletedBy,
      action: "ARCHIVE_SERVICE",
      targetTable: "services",
      targetId: id,
    }, { transaction });
  });
  cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return { message: "Service archived. Attendance, QR sessions, RSVPs, and follow-up history were retained." };
};
exports.deleteService = exports.archiveService;

// ── Update Service Status ────────────────────────────────────
exports.updateStatus = async (id, status, updatedBy) => {
  const allowed = ["draft", "published", "completed", "cancelled"];
  if (!allowed.includes(status))
    throw AppError.badRequest("VALIDATION", "Invalid status value");
  const service = await sequelize.transaction(async (transaction) => {
    const current = await Service.findOne({ where: { id, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE });
    if (!current) throw AppError.notFound("RECORD_NOT_FOUND", "Service not found");
    const previous = current.status;
    if (previous === status) return current;
    ensureStatusTransition(previous, status);
    if (status === "published" && current.event_id) {
      const event = await Event.findByPk(current.event_id, { transaction });
      if (!isEventPublished(event)) throw AppError.conflict("EVENT_DRAFT", "Publish the linked event before publishing the service.");
    }
    await current.update({ status }, { transaction });
    if (status === "published" || (previous === "published" && status === "cancelled")) {
      await serviceNotice(current, status, transaction);
    }
    await auditLog.log({ userId: updatedBy, action: "UPDATE_SERVICE_STATUS", targetTable: "services", targetId: id, newValues: { status } }, { transaction });
    return current;
  });
  cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return service;
};
