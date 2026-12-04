"use strict";

const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

module.exports = sequelize.define("BibleReadingPlan", {
  year: { type: DataTypes.SMALLINT.UNSIGNED, primaryKey: true },
  months: { type: DataTypes.JSON, allowNull: false },
  published_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  published_at: { type: DataTypes.DATE, allowNull: false },
}, { tableName: "bible_reading_plans", timestamps: false });
