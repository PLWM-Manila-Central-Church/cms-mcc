"use strict";

// Read-only metadata comparison. Supply DB_* and REFERENCE_DB_* via a
// protected environment. Never put connection details in command arguments.
const mysql = require("mysql2/promise");
const fs = require("node:fs");

function options(prefix) {
  const get = key => process.env[prefix + key];
  for (const key of ["HOST", "NAME", "USER", "PASSWORD"]) {
    if (!get(key)) throw new Error("Missing " + prefix + key);
  }
  const tls = get("SSL") === "true";
  if (!tls && !["127.0.0.1", "localhost"].includes(get("HOST"))) {
    throw new Error("TLS required for remote metadata connections");
  }
  return {
    host: get("HOST"), port: Number(get("PORT") || 3306),
    database: get("NAME"), user: get("USER"), password: get("PASSWORD"),
    ...(tls && { ssl: { rejectUnauthorized: true, minVersion: "TLSv1.2",
      ...(get("CA_PATH") && { ca: fs.readFileSync(get("CA_PATH")) }) } }),
    connectTimeout: 15000,
  };
}

const queries = {
  tables: `SELECT TABLE_NAME, ENGINE, TABLE_COLLATION FROM information_schema.TABLES
    WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME`,
  columns: `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT,
    EXTRA, COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
    ORDER BY TABLE_NAME, ORDINAL_POSITION`,
  indexes: `SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME,
    SUB_PART, INDEX_TYPE FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE()
    ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX`,
  foreign_keys: `SELECT k.TABLE_NAME, k.CONSTRAINT_NAME, k.COLUMN_NAME,
    k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME, r.DELETE_RULE, r.UPDATE_RULE
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON
    r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME
    AND r.TABLE_NAME=k.TABLE_NAME WHERE k.CONSTRAINT_SCHEMA=DATABASE()
    AND k.REFERENCED_TABLE_NAME IS NOT NULL
    ORDER BY k.TABLE_NAME, k.CONSTRAINT_NAME, k.ORDINAL_POSITION`,
};

async function snapshot(config) {
  const connection = await mysql.createConnection(config);
  try {
    const result = {};
    for (const [kind, sql] of Object.entries(queries)) {
      let rows;
      try { [rows] = await connection.query(sql); }
      catch (error) { error.schemaKind = kind; throw error; }
      result[kind] = rows.map(row => JSON.stringify(row));
    }
    return result;
  } finally { await connection.end(); }
}

function compare(actual, reference) {
  return Object.fromEntries(Object.keys(queries).map(kind => {
    const a = new Set(actual[kind]), b = new Set(reference[kind]);
    return [kind, {
      actual: a.size, reference: b.size,
      onlyActual: [...a].filter(row => !b.has(row)).map(JSON.parse),
      onlyReference: [...b].filter(row => !a.has(row)).map(JSON.parse),
    }];
  }));
}

async function main() {
  if (process.argv[2] === "--files") {
    const actual = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
    const reference = JSON.parse(fs.readFileSync(process.argv[4], "utf8"));
    const result = compare(actual, reference);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (Object.values(result).some(x => x.onlyActual.length || x.onlyReference.length)) process.exitCode = 2;
    return;
  }
  if (process.argv.includes("--snapshot")) {
    const actual = await snapshot(options("DB_"));
    process.stdout.write(JSON.stringify(actual) + "\n");
    return;
  }
  const actualConfig = options("DB_"), referenceConfig = options("REFERENCE_DB_");
  const actual = await snapshot(actualConfig);
  const reference = await snapshot(referenceConfig);
  const result = compare(actual, reference);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (Object.values(result).some(x => x.onlyActual.length || x.onlyReference.length)) process.exitCode = 2;
}

if (require.main === module) main().catch(() => {
  process.stderr.write("Schema comparison failed. Check secure connection settings and metadata access.\n");
  process.exitCode = 1;
});
module.exports = { compare, snapshot, options };
