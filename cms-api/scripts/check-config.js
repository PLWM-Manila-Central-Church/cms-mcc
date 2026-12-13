"use strict";

require("dotenv").config();
const { validateRuntimeConfig } = require("../src/config/runtimeConfig");

const production = process.argv.includes("--production");
const result = validateRuntimeConfig(process.env, { production: production || process.env.NODE_ENV === "production" });
for (const check of result.checks) {
  process.stdout.write(`${check.status.padEnd(12)} ${check.name} — ${check.detail}\n`);
}
if (result.errors.length) {
  process.stderr.write(`Configuration check failed: ${result.errors.join(", ")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Configuration check passed. Secret values were not displayed.\n");
}
