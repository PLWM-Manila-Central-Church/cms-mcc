"use strict";

const migration = require("../migrations/20261214000001-ensure-inventory-requester-status-index");

describe("inventory requester/status index migration", () => {
  test("adds the model-declared index when a fresh schema is missing it", async () => {
    const queryInterface = {
      showIndex: jest.fn().mockResolvedValue([]),
      addIndex: jest.fn().mockResolvedValue(undefined),
    };

    await migration.up(queryInterface);

    expect(queryInterface.showIndex).toHaveBeenCalledWith("inventory_requests");
    expect(queryInterface.addIndex).toHaveBeenCalledWith(
      "inventory_requests",
      ["requested_by", "status"],
      { name: "idx_ir_requester_status" },
    );
  });

  test("leaves the verified live TiDB index unchanged", async () => {
    const queryInterface = {
      showIndex: jest.fn().mockResolvedValue([{
        name: "idx_ir_requester_status", unique: false,
        fields: [{ attribute: "requested_by" }, { attribute: "status" }],
      }]),
      addIndex: jest.fn(),
    };

    await migration.up(queryInterface);

    expect(queryInterface.addIndex).not.toHaveBeenCalled();
  });

  test("stops when an index with the same name has different columns", async () => {
    const queryInterface = {
      showIndex: jest.fn().mockResolvedValue([{
        name: "idx_ir_requester_status", fields: [{ attribute: "status" }],
      }]),
      addIndex: jest.fn(),
    };
    await expect(migration.up(queryInterface)).rejects.toThrow(/unexpected definition/);
    expect(queryInterface.addIndex).not.toHaveBeenCalled();
  });

  test("refuses a destructive rollback of the pre-existing index", async () => {
    await expect(migration.down()).rejects.toThrow(/predates this migration/i);
  });
});
