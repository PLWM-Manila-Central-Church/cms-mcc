"use strict";

const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

module.exports = sequelize.define("BibleReadingProof", {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  member_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  year: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
  attempt: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
  target_days: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
  storage_key: { type: DataTypes.STRING(255), allowNull: false },
  status: { type: DataTypes.ENUM("pending", "approved", "returned"), allowNull: false, defaultValue: "pending" },
  review_reason: { type: DataTypes.STRING(500), allowNull: true },
  submitted_at: { type: DataTypes.DATE, allowNull: false },
  reviewed_at: { type: DataTypes.DATE, allowNull: true },
  reviewed_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
}, { tableName: "bible_reading_proofs", timestamps: false });
