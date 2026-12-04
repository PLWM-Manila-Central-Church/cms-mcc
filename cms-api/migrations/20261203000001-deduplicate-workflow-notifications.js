"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable("notifications");
    if (!columns.transition_key) {
      await queryInterface.addColumn("notifications", "transition_key", {
        type: Sequelize.STRING(64), allowNull: true,
      });
    }
    const indexes = await queryInterface.showIndex("notifications");
    if (!indexes.some(({ name }) => name === "uq_notifications_transition")) {
      await queryInterface.addIndex("notifications", ["user_id", "transition_key"], {
        name: "uq_notifications_transition", unique: true,
      });
    }
  },
  async down(queryInterface) {
    await queryInterface.removeIndex("notifications", "uq_notifications_transition");
    await queryInterface.removeColumn("notifications", "transition_key");
  },
};
