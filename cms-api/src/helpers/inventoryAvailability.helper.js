"use strict";

const rejectionReasons = Object.freeze([
  "insufficient_stock", "unavailable_or_under_repair", "schedule_conflict", "incomplete_details", "other",
]);
const availableQuantity = (item) => Math.max(0, Number(item.quantity || 0) - Number(item.reserved_quantity || 0));

module.exports = { rejectionReasons, availableQuantity };
