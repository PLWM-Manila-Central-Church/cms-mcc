jest.mock("../src/services/archiveRetention.service", () => ({
  isAutoPurgeEnabled: jest.fn(),
  purgeDue: jest.fn(),
}));
const retention = require("../src/services/archiveRetention.service");
const scheduler = require("../src/modules/archives/retentionScheduler");

test("retention shares an active purge and shutdown waits for it", async () => {
  let finish;
  retention.isAutoPurgeEnabled.mockResolvedValue(true);
  retention.purgeDue.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const first = scheduler.runArchiveRetentionNow();
  expect(scheduler.runArchiveRetentionNow()).toBe(first);
  expect(scheduler.stopArchiveRetention()).toBe(first);
  finish({ documents: 0, system_records: 0 });
  await first;
  expect(retention.purgeDue).toHaveBeenCalledTimes(1);
  retention.isAutoPurgeEnabled.mockResolvedValue(false);
  await expect(scheduler.runArchiveRetentionNow()).resolves.toEqual({ skipped: "disabled" });
});
