"use strict";

const TABLE_NAME = "inventory_requests";
const INDEX_NAME = "idx_ir_requester_status";
const INDEX_FIELDS = ["requested_by", "status"];

module.exports = {
  async up(queryInterface) {
    const indexes = await queryInterface.showIndex(TABLE_NAME);
    if (indexes.some((index) => index.name === INDEX_NAME)) return;

    await queryInterface.addIndex(TABLE_NAME, INDEX_FIELDS, { name: INDEX_NAME });
  },

  async down() {
    throw new Error(
      "idx_ir_requester_status predates this migration on the verified TiDB main schema. Preserve the index; use a reviewed forward migration for future index changes.",
    );
  },
};
