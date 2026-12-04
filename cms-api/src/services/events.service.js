"use strict";

const { Op } = require("sequelize");
const sequelize = require("../config/db");
const dateOnlyInTimezone = require("../helpers/dateOnlyInTimezone");
const { publishedEventWhere, isEventPublished, canSeeEvent, eventTiming } = require("../helpers/eventVisibility.helper");
const AppError    = require("../helpers/AppError");
const { getMemberScopeWhere } = require("../helpers/scopedLeader.helper");
const {
  assertEventReservationLimits,
  registerEventMember,
  updateEventRegistrationReservation,
} = require("../helpers/eventRegistrationReservation.helper");
const cache       = require("../helpers/cache.helper");
const auditLog     = require("../helpers/auditLog.helper");
const logger       = require("../helpers/logger");
const notifService = require("./notifications.service");
const {
  Event,
  EventAssignment,
  EventCategory,
  EventCommittee,
  EventRegistration,
  EventStaffAssignment,
  Member,
  User,
  CellGroup,
  Group,
  EventImageArchive,
} = require("../models");

const EVENT_STATUS = {
  UPCOMING: "Upcoming",
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const LEGACY_STATUS_MAP = {
  draft: "Upcoming",
  published: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
};

const normalizeStatus = (status) => LEGACY_STATUS_MAP[status] || status;

const REGISTRATION_OPEN_STATUSES = [EVENT_STATUS.UPCOMING, EVENT_STATUS.ONGOING];
const EVENT_SCOPED_ROLES = new Set(["Leader", "Cell Group Leader", "Group Leader", "Ministry Leader"]);

// ── Shared includes ──────────────────────────────────────────
const eventIncludes = [
  {
    model: EventCategory,
    as: "category",
    attributes: ["id", "name", "description"],
    required: false,
  },
];

const registrationIncludes = [
  {
    model: Member,
    as: "member",
    attributes: ["id", "first_name", "last_name", "email", "phone", "barcode", "cell_group_id", "group_id"],
    include: [
      { model: CellGroup, as: "cellGroup", attributes: ["id", "name"], required: false },
      { model: Group, as: "group", attributes: ["id", "name"], required: false },
    ],
    required: false,
  },
];

const remapEvent = (e) => {
  const { request_key: _requestKey, ...plain } = typeof e.toJSON === "function" ? e.toJSON() : e;
  plain.EventCategory      = plain.category || null;
  plain.EventRegistrations = plain.EventRegistrations || [];
  return plain;
};

// ── Get All Events (paginated + filtered) ───────────────────
const getRegistrationCounts = async (eventIds, user = {}) => {
  if (!eventIds.length) return {};
  let memberIds = null;
  if (user.roleName === "Member") {
    memberIds = user.memberId ? [Number(user.memberId)] : [];
  } else if (EVENT_SCOPED_ROLES.has(user.roleName)) {
    const memberScopeWhere = await getMemberScopeWhere(user);
    if (memberScopeWhere) {
      const scopedMembers = await Member.findAll({ where: memberScopeWhere, attributes: ["id"], raw: true });
      memberIds = scopedMembers.map((member) => Number(member.id));
    }
  }
  const rows = await EventRegistration.findAll({
    where: {
      event_id: { [Op.in]: eventIds },
      ...(memberIds && { member_id: { [Op.in]: memberIds } }),
    },
    attributes: [
      "event_id",
      [sequelize.fn("COUNT", sequelize.col("EventRegistration.id")), "registration_count"],
      [sequelize.fn("COUNT", sequelize.col("EventRegistration.seat_number")), "seat_reserved_count"],
      [sequelize.fn("COUNT", sequelize.col("EventRegistration.parking_slot")), "parking_reserved_count"],
    ],
    group: ["event_id"],
    raw: true,
  });
  return Object.fromEntries(rows.map((row) => [Number(row.event_id), {
    registration_count: Number(row.registration_count || 0),
    seat_reserved_count: Number(row.seat_reserved_count || 0),
    parking_reserved_count: Number(row.parking_reserved_count || 0),
  }]));
};

const registrationListInclude = async (user = {}) => {
  const memberScopeWhere = await getMemberScopeWhere(user);
  const registrationsWhere = user.roleName === "Member"
    ? { member_id: Number(user.memberId) || -1 }
    : {};
  return {
    model: EventRegistration,
    where: registrationsWhere,
    attributes: ["id", "member_id", "registered_at", "registered_by", "seat_number", "parking_slot"],
    include: registrationIncludes.map((include) => memberScopeWhere
      ? { ...include, where: memberScopeWhere, required: true }
      : include),
    required: false,
  };
};

exports.getAllEvents = async ({
  page = 1, limit = 15, status, search, category_id, start_from, start_to, timeframe, sort,
} = {}, user = {}) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
  const offset = (pageNum - 1) * limitNum;
  const baseWhere = { is_deleted: 0 };

  if (category_id) baseWhere.category_id = category_id;
  const q = String(search || "").trim();
  if (q) {
    const like = `%${q}%`;
    baseWhere[Op.or] = [
      { title: { [Op.like]: like } },
      { location: { [Op.like]: like } },
      { description: { [Op.like]: like } },
    ];
  }

  let effectiveFrom = start_from || null;
  let effectiveTo = start_to || null;
  const now = new Date();
  const today = dateOnlyInTimezone(now);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hourCycle: "h23", timeStyle: "medium" }).format(now);
  baseWhere[Op.and] = user.roleName === "System Admin"
    ? [] : [{ [Op.or]: [publishedEventWhere, { created_by: user.userId || 0 }] }];
  if (timeframe === "upcoming" && !effectiveFrom) effectiveFrom = today;
  if (timeframe === "happening_now") {
    effectiveFrom = today;
    effectiveTo = today;
    baseWhere[Op.and].push({
      ...publishedEventWhere,
      status: { [Op.in]: REGISTRATION_OPEN_STATUSES },
      [Op.and]: [
        { [Op.or]: [{ start_date: { [Op.lt]: today } }, { start_time: null }, { start_time: { [Op.lte]: time } }] },
        { [Op.or]: [{ end_date: { [Op.gt]: today } }, { end_time: null }, { end_time: { [Op.gte]: time } }] },
      ],
    });
  }
  if (timeframe === "past") {
    baseWhere[Op.and].push(sequelize.where(sequelize.fn("COALESCE", sequelize.col("end_date"), sequelize.col("start_date")), Op.lt, today));
  }
  if (timeframe === "this_month") {
    const ym = today.slice(0, 7);
    if (!effectiveFrom) effectiveFrom = `${ym}-01`;
    const [year, month] = ym.split("-").map(Number);
    if (!effectiveTo) effectiveTo = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  }
  if (timeframe === "this_year") {
    const yr = today.slice(0, 4);
    if (!effectiveFrom) effectiveFrom = `${yr}-01-01`;
    if (!effectiveTo) effectiveTo = `${yr}-12-31`;
  }
  if (effectiveFrom) baseWhere[Op.and].push(sequelize.where(sequelize.fn("COALESCE", sequelize.col("end_date"), sequelize.col("start_date")), Op.gte, effectiveFrom));
  if (effectiveTo) baseWhere.start_date = { [Op.lte]: effectiveTo };

  const where = { ...baseWhere };
  if (status === "Draft") where.lifecycle_status = "draft";
  else if (status) Object.assign(where, publishedEventWhere, { status });

  let order = [["start_date", "ASC"]];
  if (sort === "date_desc") order = [["start_date", "DESC"], ["id", "DESC"]];
  else if (sort === "title_asc") order = [["title", "ASC"], ["start_date", "DESC"]];
  else if (sort === "upcoming_first") {
    order = [
      [sequelize.literal("CASE status WHEN 'Ongoing' THEN 0 WHEN 'Upcoming' THEN 1 WHEN 'Completed' THEN 2 ELSE 3 END"), "ASC"],
      ["start_date", "DESC"],
      ["id", "DESC"],
    ];
  }

  const [{ count, rows }, statusRows] = await Promise.all([
    Event.findAndCountAll({
      where,
      include: [...eventIncludes],
      order,
      limit: limitNum,
      offset,
      distinct: true,
    }),
    Event.findAll({
      where: baseWhere,
      attributes: ["status", "lifecycle_status", [sequelize.fn("COUNT", sequelize.col("id")), "cnt"]],
      group: ["status", "lifecycle_status"],
      raw: true,
    }).catch(() => []),
  ]);

  const status_counts = { All: 0, Draft: 0, Upcoming: 0, Ongoing: 0, Completed: 0, Cancelled: 0 };
  for (const r of statusRows) {
    const key = r.lifecycle_status === "draft" ? "Draft" : normalizeStatus(r.status);
    const cnt = Number(r.cnt || 0);
    status_counts.All += cnt;
    if (key in status_counts) status_counts[key] += cnt;
  }

  const counts = await getRegistrationCounts(rows.map((row) => Number(row.id)), user);
  return {
    events:      rows.map((event) => ({
      ...remapEvent(event),
      timing: isEventPublished(event) ? eventTiming(event, now) : null,
      registration_count: counts[Number(event.id)]?.registration_count || 0,
      seat_reserved_count: counts[Number(event.id)]?.seat_reserved_count || 0,
      parking_reserved_count: counts[Number(event.id)]?.parking_reserved_count || 0,
      EventRegistrations: [],
    })),
    total:       count,
    total_pages: Math.max(1, Math.ceil(count / limitNum)),
    status_counts,
  };
};

// ── Get Event By ID ──────────────────────────────────────────
exports.getEventById = async (id, user = {}) => {
  const registrationsInclude = await registrationListInclude(user);
  const event = await Event.findOne({
    where: { id },
    include: [
      ...eventIncludes,
      registrationsInclude,
    ],
  });
  if (!event || !canSeeEvent(event, user)) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
  const plain = remapEvent(event);
  plain.timing = isEventPublished(event) ? eventTiming(event) : null;
  const memberScopeWhere = await getMemberScopeWhere(user);
  if (memberScopeWhere) {
    plain.EventRegistrations = (plain.EventRegistrations || [])
      .filter((registration) => registration.member?.id);
  }
  const counts = await getRegistrationCounts([Number(id)], user);
  plain.registration_count = counts[Number(id)]?.registration_count || 0;
  plain.seat_reserved_count = counts[Number(id)]?.seat_reserved_count || 0;
  plain.parking_reserved_count = counts[Number(id)]?.parking_reserved_count || 0;
  return plain;
  };

// ── Create Event ─────────────────────────────────────────────
exports.createEvent = async (data, createdBy) => {
  const {
    category_id, title, description, start_date, end_date,
    start_time, end_time, location, capacity, total_parking_slots, registration_deadline, status, lifecycle_status, request_key,
  } = data;

  if (end_date && end_date < start_date)
    throw AppError.badRequest("VALIDATION", "End date cannot be before start date");
  if ((!end_date || end_date === start_date) && start_time && end_time && end_time <= start_time)
    throw AppError.badRequest("VALIDATION", "End time must be after start time for a single-day event.");

  const existing = request_key && await Event.findOne({ where: { created_by: createdBy, request_key } });
  if (existing) return exports.getEventById(existing.id, { userId: createdBy });

  if (category_id) {
    const category = await EventCategory.findByPk(category_id);
    if (!category) throw AppError.notFound("RECORD_NOT_FOUND", "Event category not found");
  }

  let event;
  try {
    event = await Event.create({
    category_id:           category_id           || null,
    title,
    description:           description           || null,
    start_date,
    end_date:              end_date              || null,
    start_time:            start_time            || null,
    end_time:              end_time              || null,
    location:              location              || null,
    capacity:              capacity              || null,
    total_parking_slots:   total_parking_slots   ?? null,
    registration_deadline: registration_deadline || null,
    status:                status                || EVENT_STATUS.UPCOMING,
    lifecycle_status:      lifecycle_status      || "published",
    request_key:           request_key           || null,
    is_deleted: 0,
    created_by: createdBy,
    });
  } catch (err) {
    if (!request_key || err.name !== "SequelizeUniqueConstraintError") throw err;
    event = await Event.findOne({ where: { created_by: createdBy, request_key } });
    if (!event) throw err;
    return exports.getEventById(event.id, { userId: createdBy });
  }

  const created = await exports.getEventById(event.id, { userId: createdBy });
  auditLog.log({
      userId: createdBy, action: "CREATE_EVENT",
      targetTable: "events", targetId: created.id,
      newValues: { title, status: created.status },
    });
    cache.keys("dashboard:*").forEach(k => cache.del(k));
    return created;
};

// ── Update Event ─────────────────────────────────────────────
exports.updateEvent = async (id, data, updatedBy, user = {}) => {
  const {
    category_id, title, description, start_date, end_date,
    start_time, end_time, location, capacity, total_parking_slots, registration_deadline, status,
  } = data;

  await sequelize.transaction(async (transaction) => {
    const event = await Event.findOne({
      where: { id, is_deleted: 0 },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!event || !canSeeEvent(event, { ...user, userId: updatedBy })) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");

    const currentStatus = normalizeStatus(event.status);
    if (status && status !== currentStatus) throw AppError.badRequest("VALIDATION", "Use the event status action to change status.");
    if (currentStatus === EVENT_STATUS.COMPLETED || currentStatus === EVENT_STATUS.CANCELLED)
      throw AppError.badRequest("VALIDATION", "Cannot update a completed or cancelled event");

    const resolvedStart = start_date || event.start_date;
    const resolvedEnd   = end_date !== undefined ? end_date : event.end_date;
    if (resolvedEnd && resolvedEnd < resolvedStart)
      throw AppError.badRequest("VALIDATION", "End date cannot be before start date");
    const resolvedStartTime = start_time === undefined ? event.start_time : start_time;
    const resolvedEndTime = end_time === undefined ? event.end_time : end_time;
    if ((!resolvedEnd || resolvedStart === resolvedEnd) && resolvedStartTime && resolvedEndTime
      && resolvedEndTime.padEnd(8, ":00") <= resolvedStartTime.padEnd(8, ":00")) {
      throw AppError.badRequest("VALIDATION", "End time must be after start time for a single-day event.");
    }
    const scheduleChanged = isEventPublished(event) && Object.entries({ start_date, end_date, start_time, end_time, location })
      .some(([key, value]) => value !== undefined && String(value || "").slice(0, key.endsWith("_time") ? 5 : undefined)
        !== String(event[key] || "").slice(0, key.endsWith("_time") ? 5 : undefined));

    if (category_id) {
      const category = await EventCategory.findByPk(category_id, { transaction });
      if (!category) throw AppError.notFound("RECORD_NOT_FOUND", "Event category not found");
    }

    if (capacity !== undefined || total_parking_slots !== undefined) {
      await assertEventReservationLimits({ event, capacity, totalParkingSlots: total_parking_slots, transaction });
    }

    await event.update({
      ...(category_id           !== undefined && { category_id }),
      ...(title                               && { title }),
      ...(description           !== undefined && { description }),
      ...(start_date                          && { start_date }),
      ...(end_date              !== undefined && { end_date }),
      ...(start_time            !== undefined && { start_time }),
      ...(end_time              !== undefined && { end_time }),
      ...(location              !== undefined && { location }),
      ...(capacity              !== undefined && { capacity }),
      ...(total_parking_slots   !== undefined && { total_parking_slots: total_parking_slots ?? null }),
      ...(registration_deadline !== undefined && { registration_deadline }),
    }, { transaction });
    if (scheduleChanged) await notifyEventParticipants(event, "event_rescheduled", `The schedule or location of “${event.title}” changed.`, transaction);
  });

  auditLog.log({ userId: updatedBy, action: "UPDATE_EVENT", targetTable: "events", targetId: id });
  return await exports.getEventById(id, { ...user, userId: updatedBy });
};

exports.setEventImage = async (id, uploadedFile, updatedBy) => {
  if (!uploadedFile) throw AppError.badRequest("IMAGE_REQUIRED", "Choose an event image to upload");
  const imageKey = uploadedFile.key || `event-images/${uploadedFile.filename}`;
  const event = await sequelize.transaction(async (transaction) => {
    const row = await Event.findOne({ where: { id, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE });
    if (!row) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
    if (row.image_key || row.image_url) {
      await EventImageArchive.create({
        event_id: row.id,
        image_key: row.image_key,
        image_url: row.image_url || `/events/${row.id}/image`,
        created_by: updatedBy,
        is_deleted: 1,
        deleted_at: new Date(),
        deleted_by: updatedBy,
      }, { transaction });
    }
    await row.update({ image_key: imageKey, image_url: `/events/${row.id}/image` }, { transaction });
    return row;
  });
  auditLog.log({ userId: updatedBy, action: "UPDATE_EVENT_IMAGE", targetTable: "events", targetId: event.id });
  return event;
};

exports.removeEventImage = async (id, updatedBy) => {
  const event = await sequelize.transaction(async (transaction) => {
    const row = await Event.findOne({ where: { id, is_deleted: 0 }, transaction, lock: transaction.LOCK.UPDATE });
    if (!row) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
    if (!row.image_key && !row.image_url) throw AppError.notFound("IMAGE_NOT_FOUND", "This event does not have an image");
    await EventImageArchive.create({
      event_id: row.id,
      image_key: row.image_key,
      image_url: row.image_url || `/events/${row.id}/image`,
      created_by: updatedBy,
      is_deleted: 1,
      deleted_at: new Date(),
      deleted_by: updatedBy,
    }, { transaction });
    await row.update({ image_key: null, image_url: null }, { transaction });
    return row;
  });
  auditLog.log({ userId: updatedBy, action: "ARCHIVE_EVENT_IMAGE", targetTable: "events", targetId: event.id });
  return exports.getEventById(event.id);
};

exports.getEventImageKey = async (id, { memberVisibleOnly = false, user } = {}) => {
  const event = await Event.findOne({
    where: {
      id,
      is_deleted: 0,
      ...(memberVisibleOnly && { ...publishedEventWhere, status: { [Op.in]: ["Upcoming", "Ongoing", "Completed"] } }),
    },
    attributes: ["id", "image_key", "lifecycle_status", "created_by"],
  });
  if (!event || (user && !canSeeEvent(event, user))) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
  if (!event.image_key) throw AppError.notFound("IMAGE_NOT_FOUND", "This event does not have an image");
  return event.image_key;
};

const assignedStaffUserIds = async (event, transaction) => {
  const staff = await EventStaffAssignment.findAll({ where: { event_id: event.id, status: "assigned" }, attributes: ["user_id"], transaction });
  return [event.coordinator_user_id, ...staff.map(({ user_id }) => user_id)];
};

const notifyEventParticipants = async (event, type, message, transaction) => {
  const [registrations, duties, committees, staffUserIds] = await Promise.all([
    EventRegistration.findAll({ where: { event_id: event.id, is_deleted: 0 }, attributes: ["member_id"], transaction }),
    EventAssignment.findAll({ where: { event_id: event.id, is_deleted: 0, status: { [Op.ne]: "cancelled" } }, attributes: ["member_id"], transaction }),
    EventCommittee.findAll({ where: { event_id: event.id, is_deleted: 0 }, attributes: ["chair_member_id"], transaction }),
    assignedStaffUserIds(event, transaction),
  ]);
  const memberIds = [...new Set([
    ...registrations.map(({ member_id }) => member_id),
    ...duties.map(({ member_id }) => member_id),
    ...committees.map(({ chair_member_id }) => chair_member_id),
  ].filter(Boolean))];
  const users = memberIds.length ? await User.findAll({
    where: { member_id: { [Op.in]: memberIds }, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction,
  }) : [];
  await notifService.notifyActivity({
    userIds: [...users.map(({ id }) => id), ...staffUserIds], type, message,
    reference_id: event.id, reference_type: "event", transitionKey: event.updatedAt?.toISOString() || event.status, transaction,
  });
};

exports.publishEvent = async (id, user) => {
  await sequelize.transaction(async (transaction) => {
    const event = await Event.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!event || !canSeeEvent(event, user)) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
    if (isEventPublished(event)) return;
    if (!["draft", "pending_approval", "approved"].includes(event.lifecycle_status) || !REGISTRATION_OPEN_STATUSES.includes(event.status))
      throw AppError.conflict("INVALID_STATE", "This event cannot be published.");
    await event.update({ lifecycle_status: "published" }, { transaction });
    const [users, staffUserIds] = await Promise.all([
      User.findAll({ where: { member_id: { [Op.ne]: null }, is_active: 1, is_deleted: 0 }, attributes: ["id"], transaction }),
      assignedStaffUserIds(event, transaction),
    ]);
    await notifService.notifyActivity({
      userIds: [...users.map(({ id }) => id), ...staffUserIds], type: "event_published", message: `Event “${event.title}” is now published.`,
      reference_id: event.id, reference_type: "event", transitionKey: "published", transaction,
    });
  });
  auditLog.log({ userId: user.userId, action: "PUBLISH_EVENT", targetTable: "events", targetId: id });
  cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return exports.getEventById(id, user);
};

exports.updateEventStatus = async (id, newStatus, updatedBy, user = {}) => {
  await sequelize.transaction(async (transaction) => {
    const event = await Event.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!event || !canSeeEvent(event, { ...user, userId: updatedBy })) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
    if (!isEventPublished(event)) throw AppError.conflict("EVENT_DRAFT", "Publish the event before changing its status.");
    const status = normalizeStatus(event.status);
    if (status === newStatus) return;
    const transitions = {
      Upcoming: [EVENT_STATUS.ONGOING, EVENT_STATUS.COMPLETED, EVENT_STATUS.CANCELLED],
      Ongoing: [EVENT_STATUS.COMPLETED, EVENT_STATUS.CANCELLED],
    };
    if (!transitions[status]?.includes(newStatus))
      throw AppError.badRequest("INVALID_STATE", `Cannot transition from “${event.status}” to “${newStatus}”.`);
    await event.update({
      status: newStatus,
      lifecycle_status: newStatus.toLowerCase(),
    }, { transaction });
    if (newStatus === EVENT_STATUS.CANCELLED)
      await notifyEventParticipants(event, "event_cancelled", `Event “${event.title}” has been cancelled.`, transaction);
  });
  auditLog.log({ userId: updatedBy, action: "UPDATE_EVENT_STATUS", targetTable: "events", targetId: id, newValues: { status: newStatus } });
  cache.keys("dashboard:*").forEach((key) => cache.del(key));
  return exports.getEventById(id, { ...user, userId: updatedBy });
};

// ── Archive Event ────────────────────────────────────────────
exports.archiveEvent = async (id, deletedBy) => {
  const event = await Event.findOne({ where: { id, is_deleted: 0 } });
  if (!event) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");

  // Require the event to be closed before archiving so active registrations
  // are not hidden from participants or event staff.
  if ([EVENT_STATUS.UPCOMING, EVENT_STATUS.ONGOING].includes(event.status))
    throw AppError.badRequest("VALIDATION", "Cannot archive an active event. Cancel or complete it first.");

  await event.update({ is_deleted: 1, deleted_at: new Date(), deleted_by: deletedBy });
  auditLog.log({ userId: deletedBy, action: "ARCHIVE_EVENT", targetTable: "events", targetId: id });
  cache.keys("dashboard:*").forEach(k => cache.del(k));
  return { message: "Event archived. Registrations, attendance, and event history were retained." };
};
exports.deleteEvent = exports.archiveEvent;

// ── Get All Event Categories ─────────────────────────────────
exports.getAllCategories = async () => {
  return await EventCategory.findAll({ order: [["name", "ASC"]] });
};

exports.getCategoryById = async (id) => {
  const category = await EventCategory.findByPk(id);
  if (!category) throw AppError.notFound("RECORD_NOT_FOUND", "Event category not found");
  return category;
};

exports.createCategory = async (data) => {
  const { name, description } = data;
  const existing = await EventCategory.findOne({ where: { name } });
  if (existing) throw AppError.conflict("DUPLICATE", "Category name already exists");
  return await EventCategory.create({ name, description: description || null });
};

exports.updateCategory = async (id, data) => {
  const category = await EventCategory.findByPk(id);
  if (!category) throw AppError.notFound("RECORD_NOT_FOUND", "Event category not found");
  const { name, description } = data;
  if (name && name !== category.name) {
    const existing = await EventCategory.findOne({ where: { name } });
    if (existing) throw AppError.conflict("DUPLICATE", "Category name already exists");
  }
  await category.update({
    ...(name        && { name }),
    ...(description !== undefined && { description }),
  });
  return category;
};

exports.deleteCategory = async (id) => {
  const category = await EventCategory.findByPk(id);
  if (!category) throw AppError.notFound("RECORD_NOT_FOUND", "Event category not found");
  const inUse = await Event.unscoped().count({ where: { category_id: id } });
  if (inUse > 0)
    throw AppError.badRequest("VALIDATION", `Cannot delete category. ${inUse} event(s) use this category`);
  await category.destroy();
  return { message: "Event category deleted successfully." };
};

// ── Get Event Registrations ──────────────────────────────────
exports.getEventRegistrations = async (eventId, user = {}, query = {}) => {
  const event = await Event.findOne({ where: { id: eventId } });
  if (!event) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
  const memberScopeWhere = await getMemberScopeWhere(user);
  const regWhere = { event_id: eventId };
  if (query.seat === "assigned") regWhere.seat_number = { [Op.ne]: null };
  if (query.seat === "unassigned") regWhere.seat_number = null;
  if (query.parking === "reserved") regWhere.parking_slot = { [Op.ne]: null };

  const q = String(query.search || "").trim();
  const memberWhereParts = [];
  if (memberScopeWhere) memberWhereParts.push(memberScopeWhere);
  if (q) {
    const like = `%${q}%`;
    memberWhereParts.push({
      [Op.or]: [
        { first_name: { [Op.like]: like } },
        { last_name: { [Op.like]: like } },
        { email: { [Op.like]: like } },
        { barcode: { [Op.like]: like } },
      ],
    });
  }
  const combinedMemberWhere = memberWhereParts.length > 1
    ? { [Op.and]: memberWhereParts }
    : (memberWhereParts[0] || null);
  const include = registrationIncludes.map((inc) => (combinedMemberWhere
    ? { ...inc, where: combinedMemberWhere, required: true }
    : inc));

  if (query.page !== undefined) {
    const pageNum = Math.max(1, parseInt(query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 25));
    const { count, rows } = await EventRegistration.findAndCountAll({
      where: regWhere,
      include,
      order: [["registered_at", "ASC"]],
      limit: limitNum,
      offset: (pageNum - 1) * limitNum,
      distinct: true,
    });
    return {
      registrations: rows,
      total: count,
      page: pageNum,
      total_pages: Math.max(1, Math.ceil(count / limitNum)),
    };
  }

  return await EventRegistration.findAll({
    where: regWhere,
    include,
    order: [["registered_at", "ASC"]],
  });
};

// ── Register Member ──────────────────────────────────────────
exports.registerMember = async (eventId, memberId, registeredBy, reservation = {}) => {
  const result = await registerEventMember({
    eventId,
    memberId,
    registeredBy,
    seatNumber: reservation.seat_number,
    parkingSlot: reservation.parking_slot,
  });

  try {
    const userRecord = await User.findOne({
      where: { member_id: memberId, is_active: true }, attributes: ["id"],
    });
    if (userRecord) {
      await notifService.createNotification({
        user_id: userRecord.id, type: "event_registered",
        message: `You have been successfully registered for "${result.eventTitle}".`,
        reference_id: eventId,
        reference_type: "event",
      });
    }
  } catch (err) {
    logger.error(err, "Register notification failed:")
  }

  auditLog.log({
    userId: registeredBy, action: "REGISTER_EVENT",
    targetTable: "event_registrations", targetId: result.registration.id,
    newValues: {
      event_id: eventId,
      member_id: memberId,
      seat_number: result.registration.seat_number,
      parking_slot: result.registration.parking_slot,
    },
  });
  return result.registration;
};

exports.updateRegistrationReservation = async (eventId, memberId, reservation, updatedBy) => {
  const result = await updateEventRegistrationReservation({
    eventId,
    memberId,
    seatNumber: reservation.seat_number,
    parkingSlot: reservation.parking_slot,
    allowAfterDeadline: true,
  });
  auditLog.log({
    userId: updatedBy,
    action: "UPDATE_EVENT_REGISTRATION_RESERVATION",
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

// ── Unregister Member ────────────────────────────────────────
exports.unregisterMember = async (eventId, memberId, unregisteredBy) => {
  const registration = await EventRegistration.findOne({ where: { event_id: eventId, member_id: memberId } });
  if (!registration) throw AppError.notFound("RECORD_NOT_FOUND", "Registration not found");

  const event = await Event.findOne({ where: { id: eventId } });
  await registration.update({
    is_deleted: 1,
    deleted_at: new Date(),
    deleted_by: unregisteredBy,
    seat_number: null,
    parking_slot: null,
  });

  try {
    if (event) {
      const userRecord = await User.findOne({
        where: { member_id: memberId, is_active: true }, attributes: ["id"],
      });
      if (userRecord) {
        await notifService.createNotification({
          user_id: userRecord.id, type: "event_unregistered",
          message: `Your registration for "${event.title}" has been cancelled.`,
          reference_id: eventId,
          reference_type: "event",
        });
      }
    }
  } catch (err) {
    logger.error(err, "Unregister notification failed:")
  }

  auditLog.log({
    userId: unregisteredBy, action: "CANCEL_EVENT_REGISTRATION",
    targetTable: "event_registrations", targetId: registration.id,
    oldValues: { event_id: eventId, member_id: memberId, seat_number: registration.seat_number, parking_slot: registration.parking_slot },
    newValues: { is_deleted: 1 },
  });
  return { message: "Registration cancelled. Its history was retained." };
};

// ── Bulk Register Members ────────────────────────────────────
exports.bulkRegisterMembers = async (eventId, memberIds, registeredBy) => {
  const event = await Event.findOne({ where: { id: eventId } });
  if (!event) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
  if (!isEventPublished(event) || !REGISTRATION_OPEN_STATUSES.includes(event.status) || (event.start_date && eventTiming(event) === "past"))
    throw AppError.badRequest("VALIDATION", "Event is not open for registration");
  if (event.registration_deadline && new Date() > event.registration_deadline)
    throw AppError.badRequest("VALIDATION", "Registration deadline has passed");

  const results = { registered: [], skipped: [], errors: [] };

  // One transaction + row lock on the event keeps the whole bulk consistent
  // (no partial batch on crash, capacity cannot be raced).
  await sequelize.transaction(async (t) => {
    const lockedEvent = await Event.findOne({
      where: { id: eventId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (!lockedEvent) throw AppError.notFound("RECORD_NOT_FOUND", "Event not found");
    if (!isEventPublished(lockedEvent) || !REGISTRATION_OPEN_STATUSES.includes(lockedEvent.status)
      || (lockedEvent.start_date && eventTiming(lockedEvent) === "past")) {
      throw AppError.badRequest("VALIDATION", "Event is not open for registration");
    }

    for (const memberId of memberIds) {
      try {
        const member = await Member.findByPk(memberId, { transaction: t });
        if (!member) { results.errors.push({ memberId, reason: "Member not found" }); continue; }

        const existing = await EventRegistration.unscoped().findOne({
          where: { event_id: eventId, member_id: memberId },
          transaction: t,
        });
        if (existing && Number(existing.is_deleted) === 0) { results.skipped.push(memberId); continue; }

        if (lockedEvent.capacity) {
          const count = await EventRegistration.count({ where: { event_id: eventId }, transaction: t });
          if (count >= lockedEvent.capacity) {
            results.errors.push({ memberId, reason: "Event reached full capacity" });
            break;
          }
        }

        const registrationData = {
          event_id: eventId, member_id: memberId,
          registered_at: new Date(), registered_by: registeredBy,
          seat_number: null, parking_slot: null,
          is_deleted: 0, deleted_at: null, deleted_by: null,
        };
        if (existing) await existing.update(registrationData, { transaction: t });
        else await EventRegistration.create(registrationData, { transaction: t });

        results.registered.push(memberId);
      } catch (err) {
        results.errors.push({ memberId, reason: err.message });
      }
    }
  });

  // Notifications after commit — non-fatal by design
  for (const memberId of results.registered) {
    try {
      const userRecord = await User.findOne({
        where: { member_id: memberId, is_active: true }, attributes: ["id"],
      });
      if (userRecord) {
        await notifService.createNotification({
          user_id: userRecord.id, type: "event_registered",
          message: `You have been registered for "${event.title}".`,
          reference_id: eventId,
          reference_type: "event",
        });
      }
    } catch { /* non-fatal */ }
  }

  auditLog.log({
    userId: registeredBy, action: "BULK_REGISTER_EVENT",
    targetTable: "event_registrations", targetId: null,
    newValues: { event_id: eventId, registered: results.registered },
  });
  return results;
};
