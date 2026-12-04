"use strict";

const { DataTypes: D } = require("sequelize");
const sequelize = require("../config/db");

const primary = () => ({ type: D.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true });
const id = () => ({ type: D.INTEGER.UNSIGNED, allowNull: false });
const timestamp = () => ({ type: D.DATE, allowNull: false });

const SeminarDay = sequelize.define("SeminarDay", {
  id: primary(), event_id: id(), session_id: id(), date: { type: D.DATEONLY, allowNull: false },
}, { tableName: "seminar_days", timestamps: false });

const SeminarParticipant = sequelize.define("SeminarParticipant", {
  id: primary(), event_id: id(), full_name: { type: D.STRING(150), allowNull: false },
  request_key: { type: D.STRING(36), allowNull: false }, created_at: timestamp(),
}, { tableName: "seminar_participants", timestamps: false });

const SeminarGuestCheckIn = sequelize.define("SeminarGuestCheckIn", {
  id: primary(), participant_id: id(), seminar_day_id: id(), recorded_by: { type: D.INTEGER.UNSIGNED, allowNull: true },
  checked_in_at: timestamp(), recorded_at: timestamp(), reason: { type: D.STRING(500), allowNull: true },
}, { tableName: "seminar_guest_checkins", timestamps: false });

module.exports = { SeminarDay, SeminarParticipant, SeminarGuestCheckIn };
