"use strict";

require("dotenv").config();
const path = require("path");
const { spawnSync } = require("child_process");
const { withMigrationDatabaseCredentials } = require("../src/config/migrationCredentials");

let migrationEnv = { ...process.env };

if (process.env.NODE_ENV === "production") {
  const approved = process.env.PRODUCTION_MIGRATION_APPROVED === "true"
    && process.env.GITHUB_ACTIONS === "true"
    && process.env.GITHUB_REF === "refs/heads/main";
  if (!approved) {
    process.stderr.write("Production migrations require the protected main-branch production workflow.\n");
    process.exit(1);
  }
  const required = ["DB_HOST", "DB_PORT", "DB_NAME"];
  const missing = required.filter((name) => !String(process.env[name] || "").trim());
  if (process.env.DB_SSL !== "true") missing.push("DB_SSL");
  if (!String(process.env.PRODUCTION_BACKUP_REFERENCE || "").trim()) missing.push("PRODUCTION_BACKUP_REFERENCE");
  if (missing.length) {
    process.stderr.write(`Production migration configuration is incomplete: ${missing.join(", ")}\n`);
    process.exit(1);
  }
  try {
    migrationEnv = withMigrationDatabaseCredentials(migrationEnv);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  if (process.env.DB_CA_PATH && !require("fs").existsSync(process.env.DB_CA_PATH)) {
    process.stderr.write("The configured database CA file is unavailable.\n");
    process.exit(1);
  }
}

const cli = path.resolve(__dirname, "../node_modules/sequelize-cli/lib/sequelize");
const result = spawnSync(process.execPath, [cli, "db:migrate"], {
  cwd: path.resolve(__dirname, ".."),
  stdio: "inherit",
  env: migrationEnv,
});
if (result.error) {
  process.stderr.write(`Unable to start the migration runner: ${result.error.message}\n`);
  process.exit(1);
}
process.exit(result.status ?? 1);
