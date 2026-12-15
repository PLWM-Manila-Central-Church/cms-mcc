"use strict";

const { Op } = require("sequelize");
const sequelize = require("../config/db");
const { InventoryBorrowing, InventoryRequest } = require("../models");
const logger = require("../helpers/logger");
const dateOnlyInTimezone = require("../helpers/dateOnlyInTimezone");
const { notifyActivity } = require("./notifications.service");
const { runTrackedJob } = require("./jobExecution.service");

let timer;
let pending;
const activeStatuses = ["borrowed", "partially_returned", "overdue"];

async function sendDueNotices(now = new Date()) {
  const date = dateOnlyInTimezone(now);
  const rows = await InventoryBorrowing.findAll({
    where: {
      request_id: { [Op.ne]: null }, due_notice_at: null, due_return_date: { [Op.lte]: date },
      status: { [Op.in]: activeStatuses }, is_deleted: 0,
    },
    attributes: ["id"], limit: 50, order: [["due_return_date", "ASC"], ["id", "ASC"]],
  });
  for (const { id } of rows) {
    await sequelize.transaction(async (transaction) => {
      const loan = await InventoryBorrowing.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!loan || loan.is_deleted || loan.due_notice_at || !activeStatuses.includes(loan.status)
        || !loan.due_return_date || loan.due_return_date > date || Number(loan.quantity_returned) >= Number(loan.quantity)) return;
      const request = await InventoryRequest.findByPk(loan.request_id, { transaction, attributes: ["id", "requested_by"] });
      if (request) await notifyActivity({
        userIds: [request.requested_by], type: "inventory_loan_due", reference_type: "inventory_request",
        reference_id: request.id, transitionKey: `loan:${loan.id}:${loan.due_return_date}`,
        message: `Equipment from your inventory request is due for return on ${loan.due_return_date}.`, transaction,
      });
      await loan.update({ due_notice_at: now }, { transaction });
    });
  }
}

function startInventoryDueNotices() {
  if (process.env.NODE_ENV === "test" || process.env.INVENTORY_DUE_NOTICES_ENABLED !== "true" || timer) return;
  const tick = () => {
    if (pending) return;
    pending = runTrackedJob("inventory_due_notices", sendDueNotices).catch(error => logger.warn({ code: error?.original?.code || error?.name }, "Inventory due notices will retry."))
      .finally(() => { pending = null; });
  };
  tick();
  timer = setInterval(tick, 15 * 60 * 1000);
  timer.unref();
}

async function stopInventoryDueNotices() {
  clearInterval(timer);
  timer = null;
  await pending;
}

module.exports = { sendDueNotices, startInventoryDueNotices, stopInventoryDueNotices };
