"use strict";
jest.mock("../src/config/db", () => ({ query: jest.fn() }));
const db = require("../src/config/db");
const { runTrackedJob } = require("../src/services/jobExecution.service");

beforeEach(() => db.query.mockReset());
test("does not run work without a lease", async () => {
  db.query.mockResolvedValueOnce([]).mockResolvedValueOnce([undefined, 0]);
  const work = jest.fn();
  await expect(runTrackedJob("outreach", work)).resolves.toEqual({ busy: true });
  expect(work).not.toHaveBeenCalled();
});
test("records successful work", async () => {
  db.query.mockResolvedValueOnce([]).mockResolvedValueOnce([undefined, 1]).mockResolvedValueOnce([undefined, 1]);
  await expect(runTrackedJob("outreach", async () => ({ count: 2 }))).resolves.toEqual({ count: 2 });
  expect(db.query.mock.calls[2][0]).toContain("last_result='success'");
});
test("records a failure and leaves work eligible for retry", async () => {
  db.query.mockResolvedValueOnce([]).mockResolvedValueOnce([undefined, 1]).mockResolvedValueOnce([undefined, 1]);
  await expect(runTrackedJob("outreach", async () => { throw new Error("offline"); })).rejects.toThrow("offline");
  expect(db.query.mock.calls[2][0]).toContain("last_result='failed'");
});
