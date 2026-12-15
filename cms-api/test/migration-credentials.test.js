const { isTiDbRootAccount, withMigrationDatabaseCredentials } = require("../src/config/migrationCredentials");

describe("production migration database credentials", () => {
  it("uses the migration account without mutating runtime credentials", () => {
    const env = {
      NODE_ENV: "production",
      DB_USER: "mcc_app",
      DB_PASSWORD: "runtime-secret",
      MIGRATION_DB_USER: "mcc_migrator",
      MIGRATION_DB_PASSWORD: "migration-secret",
    };

    const migrationEnv = withMigrationDatabaseCredentials(env);

    expect(migrationEnv.DB_USER).toBe("mcc_migrator");
    expect(migrationEnv.DB_PASSWORD).toBe("migration-secret");
    expect(env.DB_USER).toBe("mcc_app");
    expect(env.DB_PASSWORD).toBe("runtime-secret");
  });

  it("requires both protected migration credentials", () => {
    expect(() => withMigrationDatabaseCredentials({ MIGRATION_DB_USER: "mcc_migrator" }))
      .toThrow("MIGRATION_DB_PASSWORD");
  });

  it("requires a migration identity separate from the runtime account", () => {
    expect(() => withMigrationDatabaseCredentials({
      DB_USER: "mcc_app",
      MIGRATION_DB_USER: "MCC_APP",
      MIGRATION_DB_PASSWORD: "secret",
    })).toThrow(/separate from the runtime application account/i);
  });

  it("rejects a TiDB root account for migrations", () => {
    expect(isTiDbRootAccount("clusterprefix.root")).toBe(true);
    expect(() => withMigrationDatabaseCredentials({
      MIGRATION_DB_USER: "clusterprefix.root",
      MIGRATION_DB_PASSWORD: "secret",
    })).toThrow(/TiDB root account/);
  });
});
