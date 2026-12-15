const { validateRuntimeConfig } = require("../src/config/runtimeConfig");

const validProductionEnvironment = () => ({
  NODE_ENV: "production",
  DB_HOST: "tidb.example.test",
  DB_PORT: "4000",
  DB_NAME: "mcc",
  DB_USER: "mcc_app",
  DB_PASSWORD: "synthetic-db-password",
  DB_SSL: "true",
  JWT_SECRET: "synthetic-jwt-secret-with-at-least-32-characters",
  JWT_EXPIRES_IN: "8h",
  REFRESH_TOKEN_SECRET: "synthetic-refresh-secret-with-at-least-32-characters",
  REFRESH_TOKEN_EXPIRES_IN: "7d",
  METRICS_TOKEN: "synthetic-metrics-token-with-at-least-32-characters",
  BCRYPT_ROUNDS: "10",
  FRONTEND_URL: "https://cms-mcc.vercel.app",
  ALLOWED_ORIGIN: "https://cms-mcc.vercel.app",
  BREVO_API_KEY: "synthetic-brevo-key",
  SMTP_FROM: "PLWM-MCC <noreply@example.test>",
  EMAIL_NOTIFICATION_DELIVERY_ENABLED: "false",
  SMS_DELIVERY_ENABLED: "false",
  SMS_AUTOMATIC_DELIVERY_ENABLED: "false",
  MAX_FILE_SIZE_MB: "25",
  MIGRATE_ON_START: "false",
  OUTREACH_SCHEDULER_ENABLED: "true",
  ARCHIVE_RETENTION_ENABLED: "true",
  INVENTORY_DUE_NOTICES_ENABLED: "true",
  S3_ENDPOINT: "https://storage.example.test/storage/v1/s3",
  S3_BUCKET: "mcc-uploads",
  S3_ACCESS_KEY: "synthetic-access-key",
  S3_SECRET_KEY: "synthetic-storage-secret",
});

describe("runtime configuration contract", () => {
  it("accepts a complete synthetic production configuration without exposing values", () => {
    const env = validProductionEnvironment();
    const result = validateRuntimeConfig(env, { production: true });
    expect(result.errors).toEqual([]);
    expect(JSON.stringify(result)).not.toContain(env.DB_PASSWORD);
    expect(JSON.stringify(result)).not.toContain(env.S3_SECRET_KEY);
  });

  it("requires explicit migration, scheduler, email, SMS, and TLS policy", () => {
    const env = validProductionEnvironment();
    delete env.ARCHIVE_RETENTION_ENABLED;
    env.MIGRATE_ON_START = "true";
    env.DB_SSL = "false";
    const result = validateRuntimeConfig(env, { production: true });
    expect(result.errors).toEqual(expect.arrayContaining(["ARCHIVE_RETENTION_ENABLED", "MIGRATE_ON_START", "DB_SSL"]));
  });

  it("rejects the TiDB root account for the runtime API", () => {
    const env = validProductionEnvironment();
    env.DB_USER = "clusterprefix.root";
    const result = validateRuntimeConfig(env, { production: true });
    expect(result.errors).toContain("DB_USER");
    expect(result.checks.find(({ name, status }) => name === "DB_USER" && status === "FAIL")).toBeDefined();
  });

  it("rejects partial object storage settings", () => {
    const env = validProductionEnvironment();
    delete env.S3_SECRET_KEY;
    expect(validateRuntimeConfig(env, { production: true }).errors).toContain("S3 storage");
  });

  it("supports optional storage when no storage variables are supplied", () => {
    const env = validProductionEnvironment();
    delete env.S3_ENDPOINT;
    delete env.S3_BUCKET;
    delete env.S3_ACCESS_KEY;
    delete env.S3_SECRET_KEY;
    const result = validateRuntimeConfig(env, { production: true });
    expect(result.errors).toEqual([]);
    expect(result.checks.find(({ name }) => name === "S3 storage").status).toBe("UNVERIFIED");
  });

  it("catches malformed local flags and upload ceilings without requiring production secrets", () => {
    const result = validateRuntimeConfig({ NODE_ENV: "development", SMS_DELIVERY_ENABLED: "yes", MAX_FILE_SIZE_MB: "26" });
    expect(result.errors).toEqual(expect.arrayContaining(["SMS_DELIVERY_ENABLED", "MAX_FILE_SIZE_MB"]));
  });
});
