"use strict";

module.exports = {
  async up(query, S) {
    const tables = await query.showAllTables();
    const ref = (model) => ({ type: S.INTEGER.UNSIGNED, allowNull: false, references: { model, key: "id" }, onDelete: "CASCADE" });
    const primary = { type: S.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true };
    if (!tables.includes("seminar_days")) await query.createTable("seminar_days", {
      id: primary, event_id: ref("events"), session_id: { ...ref("attendance_sessions"), unique: true },
      date: { type: S.DATEONLY, allowNull: false },
    });
    if (!tables.includes("seminar_participants")) await query.createTable("seminar_participants", {
      id: primary, event_id: ref("events"), full_name: { type: S.STRING(150), allowNull: false },
      request_key: { type: S.STRING(36), allowNull: false },
      created_at: { type: S.DATE, allowNull: false },
    });
    if (!tables.includes("seminar_guest_checkins")) await query.createTable("seminar_guest_checkins", {
      id: primary, participant_id: ref("seminar_participants"), seminar_day_id: ref("seminar_days"),
      recorded_by: { ...ref("users"), allowNull: true, onDelete: "SET NULL" },
      checked_in_at: { type: S.DATE, allowNull: false }, recorded_at: { type: S.DATE, allowNull: false },
      reason: { type: S.STRING(500), allowNull: true },
    });
    const addUnique = async (table, name, fields) => {
      const indexes = await query.showIndex(table);
      if (!indexes.some((index) => index.name === name)) await query.addIndex(table, fields, { unique: true, name });
    };
    await addUnique("seminar_days", "uq_seminar_event_date", ["event_id", "date"]);
    await addUnique("seminar_participants", "uq_seminar_event_participant_request", ["event_id", "request_key"]);
    await addUnique("seminar_guest_checkins", "uq_seminar_day_participant", ["seminar_day_id", "participant_id"]);
  },
  async down(query) {
    await query.dropTable("seminar_guest_checkins");
    await query.dropTable("seminar_participants");
    await query.dropTable("seminar_days");
  },
};
