"use strict";

const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

module.exports = sequelize.define("WebsiteContent", {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  section_key: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  draft: { type: DataTypes.JSON, allowNull: false },
  published: { type: DataTypes.JSON, allowNull: true },
  revision: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  updated_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  published_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: "website_content", underscored: true, createdAt: false,
});
