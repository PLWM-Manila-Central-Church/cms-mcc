"use strict";

const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

module.exports = sequelize.define("EventStaffAssignment", {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  event_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  duty: { type: DataTypes.STRING(120), allowNull: false },
  status: { type: DataTypes.ENUM("assigned", "cancelled"), allowNull: false, defaultValue: "assigned" },
  assigned_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
}, { tableName: "event_staff_assignments", timestamps: true, underscored: true });
