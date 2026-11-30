# Rollover reliability release — 30 November 2026

Deployed at approximately 10:58 Europe/Brussels after user approval.

Five runtime files were deployed: `features/rollover.js`, `features/warflow.js`, `utils/live-panels.js`, `utils/rollover-queue.js`, and `utils/warflow-reply.js`. Background role writes are serialized with a 500 ms gap, existing destination roles are retained, member updates refresh only the affected member's private panels, and expired long-running interaction replies fall back to the configured officer channel.

All 17 targeted tests passed locally. Production syntax checks passed, deployed SHA-256 hashes matched local files, and HUSS logged into Discord after restart. SQLite integrity was healthy. The other two PM2 applications retained their process IDs.

Code and SQLite backup: `/root/huss-release-backups/rollover-20261130T095834Z/`.

The existing War 142 rollover result was preserved: 244 members reset, 39 active members skipped, 22 allies removed, 561 roles removed, and 2 role failures. The roster contains 40 respondents. Rollover remains `attention`; deployment does not resolve role hierarchy failures or rerun role changes.

A Channel HTTP 429 was observed after restart, matching earlier startup behavior. Live rollover performance has not been tested by executing another rollover.

## Ally policy update — 11:06 Europe/Brussels

User approved immediate deployment of the revised policy: inactive allies lose editable roles and receive Unverified only; other inactive members receive Unverified and Former Member; respondents keep their roles. Existing Former Member is removed from inactive allies. Bots, the server owner, managed roles and Discord role hierarchy constraints retain their existing handling. The preview records ally IDs, which confirmation persists for safe retries after Ally has been removed.

Deployed only `features/rollover.js` and `features/warflow.js`. All 18 targeted tests passed. Production syntax checks and SHA-256 comparisons passed, HUSS logged back into Discord, and SQLite remained healthy. Backup: `/root/huss-release-backups/ally-policy-20261130T100623Z/`. Startup Channel throttling was still observed.

Before this release, the user's manual removal of the two failed roles was verified through Discord reads and the saved rollover was marked `done`, with original results and a resolution record preserved. That completed state was retained during deployment. No historical rollover was rerun and this policy update did not retroactively change member roles.
