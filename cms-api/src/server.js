"use strict";

const app = require("./app");
const sequelize = require("./config/db");
const logger = require("./helpers/logger");
const { startScheduler, stopScheduler } = require("./modules/outreach/scheduler");
const { startArchiveRetention, stopArchiveRetention } = require("./modules/archives/retentionScheduler");
const { startInventoryDueNotices, stopInventoryDueNotices } = require("./services/inventoryDueNotices.service");
const { assertRuntimeConfig } = require("./config/runtimeConfig");
const { execSync } = require("child_process");

const PORT = Number(process.env.PORT || 5000);
const MIGRATE_ON_START = process.env.MIGRATE_ON_START === "true";
const SHUTDOWN_TIMEOUT_MS = 30_000;

// ── Fail fast on weak/missing auth secrets ─────────────────────
// A short JWT secret makes HS256 tokens brute-forceable; better to refuse
// to boot than to run with guessable session forgery.
const assertSecretStrength = (name) => {
  const value = process.env[name];
  if (!value) {
    logger.error(`${name} is not set — refusing to start`);
    process.exit(1);
  }
  if (value.length < 32) {
    logger.error(`${name} must be at least 32 characters — refusing to start`);
    process.exit(1);
  }
};

(async () => {
  try {
    if (process.env.NODE_ENV === "production") {
      try {
        assertRuntimeConfig(process.env, { production: true });
      } catch (configError) {
        logger.error({ fields: configError.issues || [] }, "Production configuration validation failed");
        process.exit(1);
        return;
      }
      assertSecretStrength("JWT_SECRET");
      assertSecretStrength("REFRESH_TOKEN_SECRET");
      logger.info("Production configuration validation passed");
    } else if (!process.env.JWT_SECRET || !process.env.REFRESH_TOKEN_SECRET) {
      logger.warn("JWT_SECRET / REFRESH_TOKEN_SECRET not set — auth endpoints will fail");
    }

    await sequelize.authenticate();
    logger.info("Database connected");

    if (MIGRATE_ON_START) {
      try {
        logger.info("Running pending database migrations...");
        execSync("npx sequelize-cli db:migrate", {
          cwd: __dirname + "/..",
          stdio: "pipe",
          timeout: 120_000,
        });
        logger.info("Migrations completed");
      } catch (migErr) {
        logger.error(migErr.stderr?.toString() || migErr.message, "Database migrations failed; refusing to start the API");
        await sequelize.close().catch((closeErr) => logger.error(closeErr, "Failed to close the database connection after migration failure"));
        process.exit(1);
        return;
      }
    }

    const server = app.listen(PORT, () =>
      logger.info("API running on port", { port: PORT })
    );
    startScheduler();
    startArchiveRetention();
    startInventoryDueNotices();

    // ── Graceful Shutdown ──────────────────────────────────────
    let shuttingDown = false;

    const shutdown = (signal) => {
      if (shuttingDown) return;
      shuttingDown = true;
      logger.info(`Received ${signal} — shutting down gracefully`);

      const closeServer = new Promise((resolve) => server.close(() => {
        logger.info("HTTP server closed");
        resolve();
      }));

      setTimeout(() => {
        logger.error("Shutdown timeout — forcing exit");
        process.exit(1);
      }, SHUTDOWN_TIMEOUT_MS).unref();

      Promise.all([stopArchiveRetention(), stopScheduler(), stopInventoryDueNotices(), closeServer]).then(() => sequelize.close())
        .then(() => {
          logger.info("Database pool closed");
          process.exit(0);
        })
        .catch((err) => {
          logger.error(err, "Error closing DB pool");
          process.exit(1);
        });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT",  () => shutdown("SIGINT"));

        // ── Global Crash Handlers ─────────────────────────────────
        // Catch unhandled rejections anywhere in the app (missed try/catch,
        // unawaited promises, third-party library rejections).  Log and exit
        // so the Render/PM2 process manager can restart cleanly.
        process.on("unhandledRejection", (reason) => {
          logger.error("Unhandled rejection — server will exit", {
            error: reason?.message || String(reason),
            stack: reason?.stack?.split("\n").slice(0, 6).join("\n"),
          });
          process.exit(1);
        });

        process.on("uncaughtException", (err) => {
          logger.error("Uncaught exception — server will exit", {
            error: err.message,
            stack: err.stack?.split("\n").slice(0, 6).join("\n"),
          });
          process.exit(1);
        });
  } catch (err) {
    logger.error(err, "Unable to connect to database");
    process.exit(1);
  }
})();
