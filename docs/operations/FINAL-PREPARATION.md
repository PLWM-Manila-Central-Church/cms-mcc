# Release preparation

## Restored TiDB checks

On December 15, the isolated restore returned zero issues for all twelve
checks in [integrity-check.sql](./integrity-check.sql). These cover account
links and roles, member statuses and history links, attendance references,
event registration references, reading links, inventory reservations,
expense amounts and ministry assignment links. Each query caps matching rows
at 10,000. These checks do not establish ledger balance, notification delivery
or complete application recovery.

The restored instance remains active with a zero spending limit. It contains
production data. Keep it isolated and review its retirement after recovery
verification is complete.

## Schema comparison

The read-only `cms-api/scripts/compare-database-schema.js` compares table
definitions, columns, indexes and foreign keys between two connections.
Supply `DB_*` and `REFERENCE_DB_*` settings through a protected environment.
Both require HOST, NAME, USER and PASSWORD. Remote connections require
SSL=true and may use CA_PATH. Use a fresh migrated database as the reference.
Exit 0 means identical metadata, 2 means differences, and 1 means a connection
or configuration error. Review engine and collation differences separately.
CI also saves the fresh MySQL metadata as `mcc-fresh-schema`. The provisioning
utility captures the production metadata locally before creating users. Compare
the two files with `node scripts/compare-database-schema.js --files <actual>
<reference>`. Review all differences before release. No row data is included.
The full comparison is pending secure access.

## Archive safety

The Render archive scheduler was staged off without deployment. The release
manifest also disables it. The application now requires an explicit
`archive_auto_purge=1` setting before its scheduler can purge. Review eligible
records, holds and concurrent execution before enabling it.

## Release gate

The runtime and migration accounts still need secure provisioning. Do not
merge the hardening PR while Render auto-deploys main with the root account.
Capture current deployment identifiers and a fresh backup before switching.
Verify the protected migration workflow and restricted runtime connection
before promoting the frontend.

## Secure account provisioning

The interactive `cms-api/scripts/provision-production-accounts.js` utility
requires Node.js 24, installed API dependencies, the authenticated GitHub CLI
and a Render API token with environment access to the MCC service. Run it
locally from `cms-api` with `node scripts/provision-production-accounts.js`.
Enter the token only in its hidden terminal prompt. It reads the existing
TiDB connection from Render, creates distinct schema-scoped accounts, checks
their TLS connections and grants, and stages credentials in GitHub Production
and Render. It pauses Render automatic deployments and does not deploy.
The repository configuration also disables automatic deployments from main
on Vercel. It refuses to overwrite existing SQL users.

The utility has not been run against production. If it stops partway through,
inspect account existence and secret names before retrying. Newly created
accounts may require an administrator to reset their passwords securely.
Do not paste tokens or passwords into chat or SQL Editor. Keep main unchanged
until provisioning and the migration rehearsal are verified.
