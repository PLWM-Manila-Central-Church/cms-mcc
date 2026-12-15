"use strict";

const { randomUUID } = require("node:crypto");
const { QueryTypes } = require("sequelize");
const sequelize = require("../config/db");
const logger = require("../helpers/logger");

// Database time coordinates all instances. Work must still be idempotent:
// a process can lose its lease during a network partition.
async function runTrackedJob(name, work) {
  const owner = randomUUID();
  const query = (sql, replacements, type = QueryTypes.UPDATE) =>
    sequelize.query(sql, { replacements, type });
  await query("INSERT IGNORE INTO job_execution_state (job_name, failure_count) VALUES (:name, 0)",
    { name }, QueryTypes.INSERT);
  const [, claimed] = await query(`UPDATE job_execution_state SET owner=:owner,
    lease_until=DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 10 MINUTE),
    last_attempt_at=CURRENT_TIMESTAMP(3), last_result='running'
    WHERE job_name=:name AND (owner IS NULL OR lease_until < CURRENT_TIMESTAMP(3))
    AND (next_retry_at IS NULL OR next_retry_at <= CURRENT_TIMESTAMP(3))`, { name, owner });
  if (!claimed) return { busy: true };
  let renewal = Promise.resolve();
  const timer = setInterval(() => {
    renewal = renewal.then(() => query(`UPDATE job_execution_state
      SET lease_until=DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 10 MINUTE)
      WHERE job_name=:name AND owner=:owner`, { name, owner }))
      .catch(() => logger.warn({ job: name }, "Job lease renewal failed"));
  }, 60000);
  timer.unref?.();
  try {
    const result = await work();
    if (result?.error) throw new Error("Job reported failure");
    await query(`UPDATE job_execution_state SET owner=NULL, lease_until=NULL,
      last_success_at=CURRENT_TIMESTAMP(3), failure_count=0, next_retry_at=NULL,
      last_result='success' WHERE job_name=:name AND owner=:owner`, { name, owner });
    return result;
  } catch (error) {
    await query(`UPDATE job_execution_state SET owner=NULL, lease_until=NULL,
      failure_count=failure_count+1, next_retry_at=DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 1 MINUTE),
      last_result='failed' WHERE job_name=:name AND owner=:owner`, { name, owner }).catch(() => {});
    throw error;
  } finally {
    clearInterval(timer);
    await renewal;
  }
}

module.exports = { runTrackedJob };
