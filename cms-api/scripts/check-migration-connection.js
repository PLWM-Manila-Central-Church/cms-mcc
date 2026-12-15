"use strict";
const mysql = require("mysql2/promise");
const { withMigrationDatabaseCredentials } = require("../src/config/migrationCredentials");
const { getDatabaseOptions } = require("../src/config/databaseOptions");

// A hosted runner can have a different egress address from the operator.
// Wait for a narrowly scoped TiDB firewall rule before running any DDL.
async function main() {
  if (process.env.GITHUB_ACTIONS !== "true" || process.env.GITHUB_REF !== "refs/heads/main"
    || process.env.NODE_ENV !== "production" || process.env.DB_SSL !== "true")
    throw new Error("Protected production workflow required");
  const env = withMigrationDatabaseCredentials(process.env);
  const opts = getDatabaseOptions();
  const deadline = Date.now() + 30 * 60 * 1000;
  let reported = false;
  while (true) {
    let connection;
    try {
      connection = await mysql.createConnection({
        host: env.DB_HOST, port: Number(env.DB_PORT), database: env.DB_NAME,
        user: env.DB_USER, password: env.DB_PASSWORD,
        ssl: { ...opts.dialectOptions.ssl, verifyIdentity: true }, connectTimeout: 15000,
      });
      const [[row]] = await connection.query("SELECT DATABASE() AS db");
      if (row.db !== "church_cms") throw new Error("Unexpected database");
      console.log("Migration connection verified over TLS.");
      return;
    } catch (error) {
      const ip = String(error.message).match(/Host '((?:\d{1,3}\.){3}\d{1,3})' is not allowed to connect/);
      if (!ip || Date.now() >= deadline) throw new Error("Migration connection unavailable");
      if (!reported) {
        console.log("::warning file=cms-api/scripts/check-migration-connection.js,line=1,title=TiDB firewall::Temporarily allow runner IP " + ip[1] + "/32");
        reported = true;
      }
      await new Promise(resolve => setTimeout(resolve, 15000));
    } finally { if (connection) await connection.end(); }
  }
}
main().catch(() => { console.error("Production migration preflight failed."); process.exitCode = 1; });
