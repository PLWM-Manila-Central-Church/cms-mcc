"use strict";

// Run manually in an interactive terminal. Credentials stay in memory and
// are sent only to TiDB, Render and GitHub. No deployment is triggered.
const mysql = require("mysql2/promise");
const crypto = require("node:crypto");
const readline = require("node:readline");
const { spawnSync } = require("node:child_process");
let stage = "secure prompt";
let redact = value => String(value);

function prompt(label) {
  if (!process.stdin.isTTY || !process.stderr.isTTY) throw new Error("Interactive terminal required");
  process.stderr.write(label + ": ");
  readline.emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  return new Promise((resolve, reject) => {
    let value = "";
    const onKey = (str, key) => {
      if (key?.name === "return" || key?.name === "enter" || (key?.ctrl && key.name === "c")) {
        process.stdin.off("keypress", onKey);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stderr.write("\n");
        if (key?.ctrl) reject(new Error("Canceled"));
        else resolve(value);
      } else if (key?.name === "backspace") value = value.slice(0, -1);
      else if (str && !key?.ctrl && !key?.meta) value += str;
    };
    process.stdin.on("keypress", onKey);
  });
}

function githubSecret(name, value) {
  const result = spawnSync("gh", ["secret", "set", name, "--repo",
    "PLWM-Manila-Central-Church/cms-mcc", "--env", "Production"],
    { input: value, encoding: "utf8", windowsHide: true });
  if (result.status !== 0) throw new Error("GitHub secret update failed: " + name);
}

async function main() {
  const renderToken = await prompt("Render API token with MCC service environment access");
  stage = "read Render configuration";
  const serviceUrl = "https://api.render.com/v1/services/srv-d7pcm7navr4c73emr9sg";
  if (process.argv.includes("--validate-runtime")) {
    const response = await fetch(serviceUrl + "/env-vars?limit=100", {
      headers: { Authorization: "Bearer " + renderToken },
    });
    if (!response.ok) throw new Error("Cannot read Render configuration");
    const entries = await response.json();
    if (!Array.isArray(entries) || entries.length >= 100) throw new Error("Unexpected variable listing");
    const env = Object.fromEntries(entries.map(entry => {
      const item = entry.envVar || entry;
      return [item.key, item.value];
    }));
    const { validateRuntimeConfig } = require("../src/config/runtimeConfig");
    const result = validateRuntimeConfig(env, { production: true });
    console.log(JSON.stringify(result.checks.map(({ name, status }) => ({ name, status }))));
    if (result.errors.length) process.exitCode = 1;
    return;
  }
  const readVariable = async key => {
    const response = await fetch(serviceUrl + "/env-vars/" + key, {
      headers: { Authorization: "Bearer " + renderToken },
    });
    if (!response.ok) throw new Error("Cannot read Render variable " + key);
    const data = await response.json();
    const value = data.value ?? data.envVar?.value;
    if (typeof value !== "string" || !value) throw new Error("Missing Render variable " + key);
    return value;
  };
  const [host, portValue, user, password, database, ssl] = await Promise.all(
    ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME", "DB_SSL"].map(readVariable));
  redact = value => [renderToken, password, user, host].filter(Boolean)
    .reduce((text, secret) => text.split(secret).join("[redacted]"), String(value))
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[address]");
  if (!/^[a-z0-9.-]+\.tidbcloud\.com$/i.test(host)) throw new Error("Expected TiDB Cloud hostname");
  if (database !== "church_cms" || ssl !== "true" || !/(^|\.)root$/i.test(user))
    throw new Error("Expected the existing MCC TLS administrator connection");
  const port = Number(portValue);
  const prefix = user.includes(".") ? user.slice(0, user.lastIndexOf(".") + 1) : "";
  if (prefix && !/^[a-z0-9]+\.$/i.test(prefix)) throw new Error("Invalid account prefix");
  const diagnose = process.argv.includes("--diagnose");
  if (!diagnose) {
    const confirmation = await prompt("Type PROVISION to create users and stage credentials");
    if (confirmation !== "PROVISION") throw new Error("Canceled");
  }
  stage = "pause Render automatic deployments";
  const headers = { Authorization: "Bearer " + renderToken, "Content-Type": "application/json" };
  const service = await fetch(serviceUrl, { headers });
  if (!service.ok || (await service.json()).name !== "plwm-mcc-api")
    throw new Error("Unexpected Render service");
  if (!diagnose) {
    const pauseDeploys = await fetch(serviceUrl, {
      method: "PATCH", headers, body: JSON.stringify({ autoDeployTrigger: "off" }),
    });
    if (!pauseDeploys.ok) throw new Error("Could not pause Render automatic deploys");
    const verification = await fetch(serviceUrl, { headers });
    if (!verification.ok || (await verification.json()).autoDeployTrigger !== "off")
      throw new Error("Could not verify Render deployment control");
  }
  stage = "capture TiDB schema metadata";
  const config = { host, port, user, password, database: "church_cms",
    ssl: { rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2" }, connectTimeout: 15000 };
  // Capture metadata only for comparison with the CI artifact. Never write
  // connection settings or row data to the snapshot.
  const schema = await require("./compare-database-schema").snapshot(config);
  const schemaPath = require("node:path").join(require("node:os").tmpdir(),
    "mcc-production-schema-" + Date.now() + ".json");
  require("node:fs").writeFileSync(schemaPath, JSON.stringify(schema), { mode: 0o600, flag: "wx" });
  console.log("Production schema metadata captured at " + schemaPath);
  if (diagnose) return;
  stage = "verify TiDB administrator connection";
  const connection = await mysql.createConnection(config);
  const runtime = prefix + "mcc_runtime", migration = prefix + "mcc_migrate";
  const runtimePassword = crypto.randomBytes(36).toString("base64url");
  const migrationPassword = crypto.randomBytes(36).toString("base64url");
  try {
    const [[identity]] = await connection.query("SELECT DATABASE() AS db, CURRENT_USER() AS account");
    if (identity.db !== "church_cms" || !String(identity.account).split("@")[0].endsWith("root"))
      throw new Error("Expected the church_cms administrator connection");
    for (const [name, secret, privileges] of [
      [runtime, runtimePassword, "SELECT, INSERT, UPDATE, DELETE"],
      [migration, migrationPassword, "SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP"],
    ]) {
      stage = "create and verify " + (name === runtime ? "runtime" : "migration") + " account";
      const account = mysql.escape(name) + "@'%'";
      await connection.query("CREATE USER " + account + " IDENTIFIED BY " + mysql.escape(secret));
      await connection.query("GRANT " + privileges + " ON `church_cms`.* TO " + account);
      const check = await mysql.createConnection({ ...config, user: name, password: secret });
      try {
        const [[row]] = await check.query("SELECT DATABASE() AS db, CURRENT_USER() AS account");
        if (row.db !== "church_cms" || !String(row.account).startsWith(name + "@"))
          throw new Error("Restricted account verification failed");
        const [rows] = await check.query("SHOW GRANTS FOR CURRENT_USER()");
        const grants = rows.map(item => String(Object.values(item)[0]));
        if (!grants.some(grant => grant.includes("`church_cms`.*"))
          || grants.some(grant => /WITH GRANT OPTION/i.test(grant)
            || (/ON \*\.\*/i.test(grant) && !/^GRANT USAGE ON \*\.\*/i.test(grant)))) {
          throw new Error("Unexpected account privileges");
        }
      } finally { await check.end(); }
    }
    stage = "stage GitHub secrets";
    for (const [key, value] of Object.entries({
      DB_HOST: host, DB_PORT: String(port), DB_NAME: "church_cms",
      MIGRATION_DB_USER: migration, MIGRATION_DB_PASSWORD: migrationPassword,
    })) githubSecret(key, value);
    stage = "stage Render credentials";
    for (const [key, value] of Object.entries({ DB_USER: runtime, DB_PASSWORD: runtimePassword })) {
      const response = await fetch("https://api.render.com/v1/services/srv-d7pcm7navr4c73emr9sg/env-vars/" + key, {
        method: "PUT", headers: { Authorization: "Bearer " + renderToken, "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      if (!response.ok) throw new Error("Render update failed: " + key);
    }
    console.log("Accounts verified and credentials staged. No deployment was triggered.");
  } finally { await connection.end(); }
}

main().catch(error => {
  const code = /^[A-Z0-9_]{1,60}$/.test(error.code || "") ? error.code : "UNCLASSIFIED";
  console.error("Provisioning stopped at: " + stage + " (" + code + ").");
  if (error.schemaKind) console.error("Metadata query: " + error.schemaKind);
  if (Number.isInteger(error.errno)) console.error("Database error number: " + error.errno);
  const blockedIp = String(error.message).match(/Host '((?:\d{1,3}\.){3}\d{1,3})' is not allowed to connect/);
  if (blockedIp) console.error("TiDB allowlist required for runner IP: " + blockedIp[1]);
  if (stage === "capture TiDB schema metadata") console.error(redact(error.message).slice(0, 350));
  console.error("Check account existence and staged secret names before retrying.");
  process.exitCode = 1;
});
