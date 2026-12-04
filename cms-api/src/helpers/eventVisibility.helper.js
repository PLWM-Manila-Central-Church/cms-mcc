"use strict";

const { Op } = require("sequelize");
const dateOnlyInTimezone = require("./dateOnlyInTimezone");

const visibleLifecycleStatuses = ["published", "ongoing", "completed", "liquidated", "closed", "cancelled"];
const publishedEventWhere = { lifecycle_status: { [Op.in]: visibleLifecycleStatuses } };
const isEventPublished = (event) => Boolean(event) && visibleLifecycleStatuses.includes(event.lifecycle_status ?? "published");
const canSeeEvent = (event, user = {}) => isEventPublished(event)
  || (user.roleName === "System Admin" || (user.userId && Number(event?.created_by) === Number(user.userId)));

function eventTiming(event, now = new Date()) {
  if (event.status === "Cancelled" || event.lifecycle_status === "cancelled") return "cancelled";
  if (event.status === "Completed") return "past";
  const day = dateOnlyInTimezone(now);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Manila", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).format(now);
  const start = String(event.start_date || "").slice(0, 10);
  const end = String(event.end_date || start).slice(0, 10);
  const toTime = (value) => {
    const [hours, minutes = "00", seconds = "00"] = String(value).split(":");
    return `${hours.padStart(2, "0")}:${minutes}:${seconds.slice(0, 2)}`;
  };
  if (day < start || (day === start && event.start_time && time < toTime(event.start_time))) return "upcoming";
  if (day > end || (day === end && event.end_time && time > toTime(event.end_time))) return "past";
  return "current";
}

module.exports = { publishedEventWhere, isEventPublished, canSeeEvent, eventTiming };
