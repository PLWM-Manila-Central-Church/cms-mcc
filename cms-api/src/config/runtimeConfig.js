"use strict";

const fs = require("fs");

const parseBoolean = (value) => {
  if (value == null || value === "") return null;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return undefined;
};

const isValidUrl = (value, { https = false } = {}) => {
  try {
    const url = new URL(value);
    return (!https || url.protocol === "https:") && url.origin === value.replace(/\/$/, "");
  } catch {
    return false;
  }
};

const isAbsoluteUrl = (value) => {
  try { new URL(value); return true; } catch { return false; }
};

function validateRuntimeConfig(env = process.env, { production = env.NODE_ENV === "production" } = {}) {
  const checks = [];
  const errors = [];
  const add = (name, status, detail) => checks.push({ name, status, detail });
  const fail = (name, detail) => {
    errors.push(name);
    add(name, "FAIL", detail);
  };
  const required = (name, detail = "must be configured") => {
    if (!String(env[name] || "").trim()) fail(name, detail);
    else add(name, "PASS", "configured");
  };
  const booleanSetting = (name, { mustBe, requiredInProduction = true, defaultValue = null } = {}) => {
    const raw = env[name];
    if (raw == null || raw === "") {
      if (production && requiredInProduction) fail(name, "must be explicitly set to true or false");
      else add(name, defaultValue == null ? "UNVERIFIED" : (defaultValue ? "ENABLED" : "DISABLED"), "not set");
      return defaultValue;
    }
    const parsed = parseBoolean(raw);
    if (parsed === undefined) {
      fail(name, "must be true or false");
      return null;
    }
    if (mustBe !== undefined && parsed !== mustBe) {
      fail(name, `must be ${mustBe ? "true" : "false"}`);
      return parsed;
    }
    add(name, parsed ? "ENABLED" : "DISABLED", "explicitly configured");
    return parsed;
  };

  if (production) {
    if (Number(process.versions.node.split(".")[0]) !== 24) fail("Node.js runtime", "must run Node.js 24.x");
    else add("Node.js runtime", "PASS", "Node.js 24.x");
    if (env.NODE_ENV !== "production") fail("NODE_ENV", "must be production for this validation");
    ["DB_HOST", "DB_NAME", "DB_PASSWORD"].forEach((name) => required(name));
    const databaseUser = String(env.DB_USER || "").trim();
    if (!databaseUser) required("DB_USER");
    else if (/(?:^|\.)root$/i.test(databaseUser)) fail("DB_USER", "must be a dedicated application account, not the TiDB root account");
    else add("DB_USER", "PASS", "dedicated application account configured");
    const port = Number(env.DB_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) fail("DB_PORT", "must be a valid TCP port");
    else add("DB_PORT", "PASS", "valid TCP port");
    if (parseBoolean(env.DB_SSL) !== true) fail("DB_SSL", "must be explicitly enabled for production TiDB connections");
    else add("DB_SSL", "PASS", "TLS enabled");

    ["JWT_SECRET", "REFRESH_TOKEN_SECRET", "METRICS_TOKEN"].forEach((name) => {
      if (!env[name] || String(env[name]).length < 32) fail(name, "must be at least 32 characters");
      else add(name, "PASS", "strength requirement met");
    });
    ["JWT_EXPIRES_IN", "REFRESH_TOKEN_EXPIRES_IN"].forEach((name) => required(name));

    const rounds = Number(env.BCRYPT_ROUNDS);
    if (!Number.isInteger(rounds) || rounds < 10 || rounds > 15) fail("BCRYPT_ROUNDS", "must be an integer from 10 to 15");
    else add("BCRYPT_ROUNDS", "PASS", "within supported cost range");

    if (!env.FRONTEND_URL) fail("FRONTEND_URL", "must be configured");
    else if (!isValidUrl(env.FRONTEND_URL, { https: true })) fail("FRONTEND_URL", "must be an HTTPS origin without a path");
    else add("FRONTEND_URL", "PASS", "HTTPS origin configured");
    const origins = String(env.ALLOWED_ORIGIN || "").split(",").map((item) => item.trim()).filter(Boolean);
    if (!origins.length || origins.some((origin) => !isValidUrl(origin, { https: true }))) fail("ALLOWED_ORIGIN", "must contain one or more HTTPS origins");
    else if (!origins.includes(env.FRONTEND_URL)) fail("ALLOWED_ORIGIN", "must include FRONTEND_URL");
    else add("ALLOWED_ORIGIN", "PASS", "approved HTTPS origins configured");

    // Password recovery and account activation use the mailer independently
    // of general notification delivery, so both values are production needs.
    required("BREVO_API_KEY");
    required("SMTP_FROM");
    const emailEnabled = booleanSetting("EMAIL_NOTIFICATION_DELIVERY_ENABLED");
    if (emailEnabled && (!env.BREVO_API_KEY || !env.SMTP_FROM)) fail("EMAIL_NOTIFICATION_DELIVERY_ENABLED", "cannot be enabled without mail provider configuration");
    const smsEnabled = booleanSetting("SMS_DELIVERY_ENABLED");
    booleanSetting("SMS_AUTOMATIC_DELIVERY_ENABLED");
    if (smsEnabled) {
      if (!env.MOCEAN_SENDER_ID) fail("MOCEAN_SENDER_ID", "required when SMS delivery is enabled");
      if (!env.MOCEAN_API_TOKEN && !(env.MOCEAN_API_KEY && env.MOCEAN_API_SECRET)) fail("MOCEAN_API_TOKEN", "provider credentials are required when SMS delivery is enabled");
      if (env.SMS_ALLOW_ALL_OPTED_IN !== "true" && !String(env.SMS_ALLOWED_RECIPIENTS || "").trim()) fail("SMS_ALLOWED_RECIPIENTS", "a recipient restriction is required when SMS delivery is enabled");
    } else add("SMS provider", "DISABLED", "SMS sending is disabled");

    const maxFileSize = Number(env.MAX_FILE_SIZE_MB);
    if (!Number.isInteger(maxFileSize) || maxFileSize < 1 || maxFileSize > 25) fail("MAX_FILE_SIZE_MB", "must be an integer from 1 to 25");
    else add("MAX_FILE_SIZE_MB", "PASS", "global upload cap configured");

    booleanSetting("MIGRATE_ON_START", { mustBe: false });
    ["OUTREACH_SCHEDULER_ENABLED", "ARCHIVE_RETENTION_ENABLED", "INVENTORY_DUE_NOTICES_ENABLED"].forEach((name) => booleanSetting(name));
  } else {
    add("Production settings", "SKIPPED", "run config:check:production to validate the production contract");
    if (env.DB_HOST && env.DB_NAME && env.DB_USER && env.DB_PASSWORD) add("Database", "PASS", "connection fields are present");
    else add("Database", "UNVERIFIED", "local database connection is not fully configured");
    if (env.DB_PORT) {
      const port = Number(env.DB_PORT);
      if (!Number.isInteger(port) || port < 1 || port > 65535) fail("DB_PORT", "must be a valid TCP port");
      else add("DB_PORT", "PASS", "valid TCP port");
    }
    if (env.DB_SSL != null && env.DB_SSL !== "") {
      if (parseBoolean(env.DB_SSL) === undefined) fail("DB_SSL", "must be true or false");
      else add("DB_SSL", "PASS", "boolean value is valid");
    }
    ["MIGRATE_ON_START", "OUTREACH_SCHEDULER_ENABLED", "ARCHIVE_RETENTION_ENABLED", "INVENTORY_DUE_NOTICES_ENABLED", "EMAIL_NOTIFICATION_DELIVERY_ENABLED", "SMS_DELIVERY_ENABLED", "SMS_AUTOMATIC_DELIVERY_ENABLED"].forEach((name) => {
      booleanSetting(name, { requiredInProduction: false, defaultValue: false });
    });
    if (env.MAX_FILE_SIZE_MB == null || env.MAX_FILE_SIZE_MB === "") add("MAX_FILE_SIZE_MB", "DEFAULT", "route limits use the 25 MB global ceiling");
    else {
      const maxFileSize = Number(env.MAX_FILE_SIZE_MB);
      if (!Number.isInteger(maxFileSize) || maxFileSize < 1 || maxFileSize > 25) fail("MAX_FILE_SIZE_MB", "must be an integer from 1 to 25");
      else add("MAX_FILE_SIZE_MB", "PASS", "global upload cap configured");
    }
    if (env.YOUTUBE_DATA_API_KEY) add("YOUTUBE_DATA_API_KEY", "PASS", "configured");
    else add("YOUTUBE_DATA_API_KEY", "OPTIONAL", "public media falls back to the bundled catalog");
  }

  const s3Fields = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY", "S3_SECRET_KEY"];
  const s3Present = s3Fields.filter((name) => String(env[name] || "").trim());
  if (s3Present.length === 0) add("S3 storage", production ? "UNVERIFIED" : "OPTIONAL", "uploads are unavailable without durable object storage in production");
  else if (s3Present.length !== s3Fields.length) fail("S3 storage", "endpoint, bucket, access key, and secret key must be configured together");
  else if (!isAbsoluteUrl(env.S3_ENDPOINT)) fail("S3_ENDPOINT", "must be a valid URL");
  else add("S3 storage", "PASS", "all required storage fields are present");

  if (env.DB_CA_PATH && !fs.existsSync(env.DB_CA_PATH)) fail("DB_CA_PATH", "configured CA file does not exist");
  else if (env.DB_CA_PATH) add("DB_CA_PATH", "PASS", "CA file exists");
  if (env.YOUTUBE_DATA_API_KEY) add("YOUTUBE_DATA_API_KEY", "PASS", "configured");
  else if (production) add("YOUTUBE_DATA_API_KEY", "OPTIONAL", "YouTube data uses the bundled catalog fallback");
  if (env.SENTRY_DSN) add("SENTRY_DSN", "PASS", "error reporting configured");
  else add("SENTRY_DSN", "OPTIONAL", "error reporting is not configured");
  if (env.OUTREACH_JOB_TOKEN) add("OUTREACH_JOB_TOKEN", "PASS", "protected outreach job trigger configured");
  else add("OUTREACH_JOB_TOKEN", "OPTIONAL", "external outreach job trigger is unavailable");

  return { checks, errors: [...new Set(errors)] };
}

function assertRuntimeConfig(env = process.env, options = {}) {
  const result = validateRuntimeConfig(env, options);
  if (result.errors.length) {
    const error = new Error(`Runtime configuration is invalid: ${result.errors.join(", ")}`);
    error.code = "INVALID_RUNTIME_CONFIGURATION";
    error.issues = result.errors;
    throw error;
  }
  return result;
}

module.exports = { parseBoolean, validateRuntimeConfig, assertRuntimeConfig };
