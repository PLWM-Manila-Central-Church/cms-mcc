"use strict";
const logger = require("../../helpers/logger");
const { runTrackedJob } = require("../../services/jobExecution.service");
const { readiness } = require("./readiness");
const { getConfiguration } = require("./configuration");
const { evaluatePage, evaluateMembers } = require("./evaluation");
const { processQueue } = require("./dispatcher");
const { audienceIds } = require("./repository");
const { QrAttendanceSession } = require("../qr-attendance/models");
const { NotificationCampaign } = require("./models");
const { queueDueCampaigns, refreshCampaignStatus } = require("./campaigns.service");
let cursor = 0;
let running = null;
let interval = null;
let scheduled = null;
const runCycle = async () => {
  if (running) return { busy: true };
  running = (async () => {
    if (!await readiness()) return { ready: false };
    const config = await getConfiguration();
    const result = config.enabled ? await evaluatePage({ cursor }) : { disabled: true };
    cursor = result.next_cursor || 0;
    const campaignQueue = config.campaigns_enabled ? await queueDueCampaigns() : { queued: 0 };
    const delivery = await processQueue({ limit: 25 });
    const sending = await NotificationCampaign.findAll({ where: { status: "sending" }, attributes: ["id"], limit: 25 });
    for (const campaign of sending) await refreshCampaignStatus(campaign.id);
    return { evaluation: result, campaigns: campaignQueue, delivery };
  })();
  try { return await running; } finally { running = null; }
};
const refreshSession = async (sessionId) => {
  if (!await readiness()) return;
  const config = await getConfiguration();
  if (!config.enabled) return;
  const session = await QrAttendanceSession.findByPk(sessionId);
  if (!session) return;
  const ids = await audienceIds(session);
  for (let offset = 0; offset < ids.length; offset += 200) await evaluateMembers(ids.slice(offset, offset + 200), config);
  await processQueue({ limit: 25 });
};
const afterSessionChange = (sessionId, transaction) => {
  const schedule = () => {
    queueMicrotask(() => refreshSession(sessionId).catch(() => logger.warn("Outreach recovery will retry an attendance follow-up evaluation")));
  };
  if (transaction?.afterCommit) transaction.afterCommit(schedule);
  else schedule();
};
const startScheduler = () => {
  if (process.env.NODE_ENV === "test" || process.env.OUTREACH_SCHEDULER_ENABLED !== "true" || interval) return;
  interval = setInterval(() => {
    if (!scheduled) scheduled = runTrackedJob("outreach", runCycle)
      .catch(() => logger.warn("Outreach scheduler check failed; pending work remains in the database"))
      .finally(() => { scheduled = null; });
  }, 60000);
  interval.unref();
};
const stopScheduler = async () => {
  if (interval) clearInterval(interval);
  interval = null;
  if (scheduled) await scheduled;
  if (running) await running.catch(() => {});
};
module.exports = { runCycle, refreshSession, afterSessionChange, startScheduler, stopScheduler };
