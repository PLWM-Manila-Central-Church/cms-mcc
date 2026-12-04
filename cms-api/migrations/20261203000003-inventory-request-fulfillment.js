"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const requests = await queryInterface.describeTable("inventory_requests");
    const requestColumns = {
      rejection_reason: { type: Sequelize.STRING(40), allowNull: true },
      fulfillment_state: { type: Sequelize.STRING(20), allowNull: true },
    };
    for (const [name, definition] of Object.entries(requestColumns)) {
      if (!requests[name]) await queryInterface.addColumn("inventory_requests", name, definition);
    }
    const borrowings = await queryInterface.describeTable("inventory_borrowings");
    if (!borrowings.request_id) {
      await queryInterface.addColumn("inventory_borrowings", "request_id", {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
      });
    }
    if (!(await queryInterface.showIndex("inventory_borrowings")).some(({ name }) => name === "uq_inventory_borrowing_request")) {
      await queryInterface.addIndex("inventory_borrowings", ["request_id"], { name: "uq_inventory_borrowing_request", unique: true });
    }
  },
  async down(queryInterface) {
    await queryInterface.removeIndex("inventory_borrowings", "uq_inventory_borrowing_request");
    await queryInterface.removeColumn("inventory_borrowings", "request_id");
    await queryInterface.removeColumn("inventory_requests", "fulfillment_state");
    await queryInterface.removeColumn("inventory_requests", "rejection_reason");
  },
};
