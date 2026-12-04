"use strict";

const { Op, col, fn, where } = require("sequelize");

const memberNameSearch = (like) => [
  { first_name: { [Op.like]: like } },
  { last_name: { [Op.like]: like } },
  where(fn("CONCAT_WS", " ", col("first_name"), col("last_name")), { [Op.like]: like }),
  where(fn("CONCAT_WS", ", ", col("last_name"), col("first_name")), { [Op.like]: like }),
];

module.exports = memberNameSearch;
