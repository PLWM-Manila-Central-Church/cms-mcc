"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable("inventory_borrowings");
    if (!columns.due_notice_at) {
      await queryInterface.addColumn("inventory_borrowings", "due_notice_at", { type: Sequelize.DATE, allowNull: true });
    }
  },
  async down(queryInterface) {
    await queryInterface.removeColumn("inventory_borrowings", "due_notice_at");
  },
};
