"use strict";

const TABLE_NAME = "inventory_requests";
const INDEX_NAME = "idx_ir_requester_status";
const INDEX_FIELDS = ["requested_by", "status"];

module.exports = {
  async up(queryInterface) {
    const indexes = await queryInterface.showIndex(TABLE_NAME);
    const existing = indexes.find((index) => index.name === INDEX_NAME);
    if (existing) {
      const fields = (existing.fields || []).map(field => field.attribute || field.name);
      if (fields.length !== INDEX_FIELDS.length || fields.some((field, i) => field !== INDEX_FIELDS[i])
        || existing.unique) {
        throw new Error("Existing inventory requester index has an unexpected definition. Review it before continuing.");
      }
      return;
    }

    await queryInterface.addIndex(TABLE_NAME, INDEX_FIELDS, { name: INDEX_NAME });
  },

  async down() {
    throw new Error(
      "idx_ir_requester_status predates this migration on the verified TiDB main schema. Preserve the index; use a reviewed forward migration for future index changes.",
    );
  },
};
