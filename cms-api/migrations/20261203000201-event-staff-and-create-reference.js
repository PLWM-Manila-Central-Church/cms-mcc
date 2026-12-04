"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable("events");
    if (!columns.request_key) {
      await queryInterface.addColumn("events", "request_key", { type: Sequelize.STRING(36), allowNull: true });
    }
    const indexes = await queryInterface.showIndex("events");
    if (!indexes.some(({ name }) => name === "unique_event_create_request")) {
      await queryInterface.addIndex("events", ["created_by", "request_key"], { unique: true, name: "unique_event_create_request" });
    }
    const tables = await queryInterface.showAllTables();
    if (!tables.includes("event_staff_assignments")) {
      await queryInterface.createTable("event_staff_assignments", {
        id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        event_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: "events", key: "id" } },
        user_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: "users", key: "id" } },
        duty: { type: Sequelize.STRING(120), allowNull: false },
        status: { type: Sequelize.ENUM("assigned", "cancelled"), allowNull: false, defaultValue: "assigned" },
        assigned_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, references: { model: "users", key: "id" } },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      });
    }
    const assignmentIndexes = await queryInterface.showIndex("event_staff_assignments");
    if (!assignmentIndexes.some(({ name }) => name === "unique_event_staff_user")) {
      await queryInterface.addIndex("event_staff_assignments", ["event_id", "user_id"], { unique: true, name: "unique_event_staff_user" });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable("event_staff_assignments");
    await queryInterface.removeIndex("events", "unique_event_create_request");
    await queryInterface.removeColumn("events", "request_key");
  },
};
