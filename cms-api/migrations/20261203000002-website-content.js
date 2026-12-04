"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    if (tables.includes("website_content")) return;
    await queryInterface.createTable("website_content", {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      section_key: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      draft: { type: Sequelize.JSON, allowNull: false },
      published: { type: Sequelize.JSON, allowNull: true },
      revision: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      updated_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      published_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("website_content");
  },
};
