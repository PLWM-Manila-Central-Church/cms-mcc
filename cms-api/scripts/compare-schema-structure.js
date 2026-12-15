"use strict";
const fs = require("node:fs");

// Compare definitions across MySQL and TiDB. Generated constraint names and
// integer metadata encodings differ between engines.
function normalize(kind, row) {
  const r = JSON.parse(row);
  const collation = s => typeof s === "string" ? s.replace(/^utf8_/, "utf8mb3_") : s;
  const columnType = String(r.COLUMN_TYPE || "");
  const defaultValue = r.COLUMN_DEFAULT === null ? null : String(r.COLUMN_DEFAULT);
  const normalizedDefault = /^(decimal|numeric)\(/i.test(columnType) && /^-?\d+(\.\d+)?$/.test(defaultValue)
    ? defaultValue.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") : defaultValue;
  if (kind === "tables") return [r.TABLE_NAME, r.ENGINE, collation(r.TABLE_COLLATION)];
  if (kind === "columns") return [
    r.TABLE_NAME, r.COLUMN_NAME,
    String(r.COLUMN_TYPE).replace(/\b(tinyint|smallint|mediumint|int|bigint)\(\d+\)/gi, "$1"),
    r.IS_NULLABLE, normalizedDefault,
    String(r.EXTRA).toLowerCase().replace(/\bdefault_generated\b/g, "").trim(), collation(r.COLLATION_NAME),
  ];
  if (kind === "indexes") return [
    r.TABLE_NAME, r.INDEX_NAME === "PRIMARY" ? "PRIMARY" : "SECONDARY",
    Number(r.NON_UNIQUE), Number(r.SEQ_IN_INDEX), r.COLUMN_NAME,
    r.SUB_PART === null ? null : Number(r.SUB_PART), r.INDEX_TYPE,
  ];
  return [r.TABLE_NAME, r.COLUMN_NAME, r.REFERENCED_TABLE_NAME,
    r.REFERENCED_COLUMN_NAME, r.DELETE_RULE, r.UPDATE_RULE];
}

function compareStructure(actual, reference) {
  return Object.fromEntries(Object.keys(actual).map(kind => {
    const a = new Set(actual[kind].map(row => JSON.stringify(normalize(kind, row))));
    const b = new Set(reference[kind].map(row => JSON.stringify(normalize(kind, row))));
    return [kind, { actual: a.size, reference: b.size,
      onlyActual: [...a].filter(x => !b.has(x)).map(x => JSON.parse(x)),
      onlyReference: [...b].filter(x => !a.has(x)).map(x => JSON.parse(x)) }];
  }));
}
if (require.main === module) {
  const [actualPath, referencePath, outputPath] = process.argv.slice(2);
  const read = p => JSON.parse(fs.readFileSync(p, "utf8"));
  const result = compareStructure(read(actualPath), read(referencePath));
  if (outputPath) fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), { mode: 0o600 });
  console.log(JSON.stringify(Object.fromEntries(Object.entries(result).map(([k, v]) =>
    [k, { actual: v.actual, reference: v.reference, extra: v.onlyActual.length, missing: v.onlyReference.length }]))));
}
module.exports = { compareStructure };
