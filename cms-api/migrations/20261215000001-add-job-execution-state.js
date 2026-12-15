"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("job_execution_state", {
      job_name: { type: Sequelize.STRING(80), primaryKey: true, allowNull: false },
      owner: { type: Sequelize.STRING(36), allowNull: true },
      lease_until: { type: Sequelize.DATE(3), allowNull: true },
      last_attempt_at: { type: Sequelize.DATE(3), allowNull: true },
      last_success_at: { type: Sequelize.DATE(3), allowNull: true },
      failure_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      next_retry_at: { type: Sequelize.DATE(3), allowNull: true },
      last_result: { type: Sequelize.STRING(32), allowNull: true },
    });
  },
  async down() {
    throw new Error("Preserve job execution history. Use a reviewed forward migration.");
  },
};
