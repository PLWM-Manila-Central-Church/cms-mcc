"use strict";

const retention = require("../../services/archiveRetention.service");
const { runTrackedJob } = require("../../services/jobExecution.service");

const DAY_MS = 24 * 60 * 60 * 1000;
let timer = null;
let firstRun = null;

let pending = null;
let scheduled = null;
const tick = () => {
  if (!scheduled) scheduled = runTrackedJob("archive_retention", run)
    .catch(error => console.error("[archive-retention] execution failed", error.name))
    .finally(() => { scheduled = null; });
};
const run = () => {
  if (!pending) pending = execute().finally(() => { pending = null; });
  return pending;
};

const execute = async () => {
  try {
    if (!(await retention.isAutoPurgeEnabled())) return { skipped: "disabled" };
    const result = await retention.purgeDue({});
    if (result.documents || result.system_records) {
      console.log(`[archive-retention] purged ${result.documents} documents, ${result.system_records} system records`);
    }
    return result;
  } catch (error) {
    console.error("[archive-retention] purge failed", error.name);
    return { error: error.message };
  }
};

exports.startArchiveRetention = () => {
  if (process.env.NODE_ENV === "test" || process.env.ARCHIVE_RETENTION_ENABLED !== "true" || timer) return;
  firstRun = setTimeout(tick, 60 * 1000);
  timer = setInterval(tick, DAY_MS);
  timer.unref?.();
  firstRun.unref?.();
};

exports.stopArchiveRetention = () => {
  if (timer) clearInterval(timer);
  if (firstRun) clearTimeout(firstRun);
  timer = null;
  firstRun = null;
  return scheduled || pending;
};

exports.runArchiveRetentionNow = run;
