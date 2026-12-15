"use strict";

const isTiDbRootAccount = (username) => /(?:^|\.)root$/i.test(String(username || "").trim());

function withMigrationDatabaseCredentials(env = process.env) {
  const username = String(env.MIGRATION_DB_USER || "").trim();
  const password = String(env.MIGRATION_DB_PASSWORD || "");
  const missing = [];

  if (!username) missing.push("MIGRATION_DB_USER");
  if (!password.trim()) missing.push("MIGRATION_DB_PASSWORD");
  if (missing.length) {
    throw new Error(`Production migration configuration is incomplete: ${missing.join(", ")}`);
  }
  if (isTiDbRootAccount(username)) {
    throw new Error("MIGRATION_DB_USER must be a schema-scoped migration account, not the TiDB root account.");
  }
  const runtimeUsername = String(env.DB_USER || "").trim();
  if (runtimeUsername && username.toLowerCase() === runtimeUsername.toLowerCase()) {
    throw new Error("MIGRATION_DB_USER must be separate from the runtime application account.");
  }

  return {
    ...env,
    DB_USER: username,
    DB_PASSWORD: password,
  };
}

module.exports = { isTiDbRootAccount, withMigrationDatabaseCredentials };
