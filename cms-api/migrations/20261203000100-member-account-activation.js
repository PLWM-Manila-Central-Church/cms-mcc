"use strict";

module.exports = {
  async up(queryInterface, S) {
    const tables = await queryInterface.showAllTables();
    if (!tables.includes("member_activation_contacts")) {
      await queryInterface.createTable("member_activation_contacts", {
        member_id: { type: S.INTEGER.UNSIGNED, primaryKey: true, references: { model: "members", key: "id" }, onDelete: "CASCADE" },
        email: { type: S.STRING(150), allowNull: false, unique: true },
        source: { type: S.STRING(12), allowNull: false },
        roster_email_at_approval: { type: S.STRING(150), allowNull: true },
        approved_by: { type: S.INTEGER.UNSIGNED, allowNull: false },
        updated_at: { type: S.DATE, allowNull: false },
      });
    }
    if (!tables.includes("member_activation_requests")) {
      await queryInterface.createTable("member_activation_requests", {
        id: { type: S.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
        email: { type: S.STRING(150), allowNull: false, unique: true },
        requested_name: { type: S.STRING(200), allowNull: false },
        status: { type: S.STRING(20), allowNull: false },
        token_hash: { type: S.STRING(64), allowNull: true, unique: true },
        expires_at: { type: S.DATE, allowNull: true },
        email_verified_at: { type: S.DATE, allowNull: true },
        last_requested_at: { type: S.DATE, allowNull: true },
        review_reason: { type: S.STRING(500), allowNull: true },
        created_at: { type: S.DATE, allowNull: false },
        updated_at: { type: S.DATE, allowNull: false },
      });
    }
  },

  async down() {
    throw new Error("Member activation records require a forward migration");
  },
};
