"use strict";
const integration = process.env.MCC_JOB_INTEGRATION === "true" ? describe : describe.skip;
integration("job execution leases on disposable MySQL", () => {
  let db, runTrackedJob;
  beforeAll(() => {
    if (process.env.NODE_ENV !== "test" || process.env.DB_HOST !== "127.0.0.1"
      || process.env.DB_NAME !== "plwm_mcc") throw new Error("Disposable CI database required");
    db = require("../src/config/db");
    ({ runTrackedJob } = require("../src/services/jobExecution.service"));
  });
  afterAll(async () => { if (db) await db.close(); });
  test("a second worker cannot claim an active job", async () => {
    let started, release;
    const ready = new Promise(resolve => { started = resolve; });
    const hold = new Promise(resolve => { release = resolve; });
    const first = runTrackedJob("ci_lease_test", async () => { started(); await hold; return { ok: true }; });
    try {
      await ready;
      await expect(runTrackedJob("ci_lease_test", async () => ({ ok: true }))).resolves.toEqual({ busy: true });
    } finally { release(); await first; }
  });
});
