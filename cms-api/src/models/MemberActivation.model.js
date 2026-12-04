"use strict";

const { DataTypes: T } = require("sequelize");
const sequelize = require("../config/db");

const MemberActivationContact = sequelize.define("MemberActivationContact", {
  member_id: { type: T.INTEGER.UNSIGNED, primaryKey: true },
  email: { type: T.STRING(150), allowNull: false, unique: true },
  source: { type: T.STRING(12), allowNull: false },
  roster_email_at_approval: T.STRING(150),
  approved_by: { type: T.INTEGER.UNSIGNED, allowNull: false },
}, { tableName: "member_activation_contacts", underscored: true, createdAt: false });

const MemberActivationRequest = sequelize.define("MemberActivationRequest", {
  id: { type: T.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  email: { type: T.STRING(150), allowNull: false, unique: true },
  requested_name: { type: T.STRING(200), allowNull: false },
  status: { type: T.STRING(20), allowNull: false },
  token_hash: { type: T.STRING(64), unique: true },
  expires_at: T.DATE,
  email_verified_at: T.DATE,
  last_requested_at: T.DATE,
  review_reason: T.STRING(500),
}, { tableName: "member_activation_requests", underscored: true });

module.exports = { MemberActivationContact, MemberActivationRequest };
