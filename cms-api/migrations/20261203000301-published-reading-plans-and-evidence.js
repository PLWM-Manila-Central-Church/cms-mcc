"use strict";

const initialPlan = require("../src/data/bible-reading-2026.json");

module.exports = {
  async up(query, S) {
    const tables = await query.showAllTables();
    if (!tables.includes("bible_reading_plans")) {
      await query.createTable("bible_reading_plans", {
        year: { type: S.SMALLINT.UNSIGNED, primaryKey: true },
        months: { type: S.JSON, allowNull: false },
        published_by: { type: S.INTEGER.UNSIGNED, allowNull: true, references: { model: "users", key: "id" }, onDelete: "SET NULL" },
        published_at: { type: S.DATE, allowNull: false },
      });
    }
    await query.sequelize.query(
      "INSERT IGNORE INTO bible_reading_plans (`year`, months, published_at) VALUES (?, ?, CURRENT_TIMESTAMP)",
      { replacements: [initialPlan.year, JSON.stringify(initialPlan.months)] },
    );
    if (!tables.includes("bible_reading_proofs")) {
      await query.createTable("bible_reading_proofs", {
        id: { type: S.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
        member_id: { type: S.INTEGER.UNSIGNED, allowNull: false, references: { model: "members", key: "id" }, onDelete: "CASCADE" },
        year: { type: S.SMALLINT.UNSIGNED, allowNull: false, references: { model: "bible_reading_plans", key: "year" }, onDelete: "RESTRICT" },
        attempt: { type: S.SMALLINT.UNSIGNED, allowNull: false },
        target_days: { type: S.SMALLINT.UNSIGNED, allowNull: false },
        storage_key: { type: S.STRING(255), allowNull: false },
        status: { type: S.ENUM("pending", "approved", "returned"), allowNull: false, defaultValue: "pending" },
        review_reason: { type: S.STRING(500), allowNull: true },
        submitted_at: { type: S.DATE, allowNull: false },
        reviewed_at: { type: S.DATE, allowNull: true },
        reviewed_by: { type: S.INTEGER.UNSIGNED, allowNull: true, references: { model: "users", key: "id" }, onDelete: "SET NULL" },
      });
    }
    const indexes = await query.showIndex("bible_reading_proofs");
    if (!indexes.some((index) => index.name === "uq_brproof_member_year_attempt")) {
      await query.addIndex("bible_reading_proofs", ["member_id", "year", "attempt"], { unique: true, name: "uq_brproof_member_year_attempt" });
    }
    if (!indexes.some((index) => index.name === "idx_brproof_year_status")) {
      await query.addIndex("bible_reading_proofs", ["year", "status"], { name: "idx_brproof_year_status" });
    }
  },
  async down(query) {
    await query.dropTable("bible_reading_proofs");
    await query.dropTable("bible_reading_plans");
  },
};
