# Commander war-end DM — 30 November 2026

Deployed at approximately 11:32 Europe/Brussels. Recipient: `.daddycheese` (`781549558588112916`), verified to hold the configured Commander role. The per-guild `WARFLOW_COMMANDER_USER_ID` setting is persisted in production SQLite.

At a future confirmed current-war end, the bot sends the designated Commander a private Yes/No decision. Yes starts the existing full 48-hour activity check, after clearing the old Active roster; the confirmation reports exact publication and deadline timestamps. A separate final preview and confirmation in the server remains mandatory. Actual role-processing duration is variable and is described as such. No records `skipped`, changes no roles, prevents old approvals from starting that war's activity check, and allows the next war cycle normally.

DM delivery records persist across restarts. Failed delivery retries at most three times, at least one hour apart. The officer-channel approval remains a fallback. Buttons verify guild configuration, current war, original DM/message/channel, designated recipient, current Commander role and maintenance status. A resolved or obsolete decision cannot initiate an action. Existing per-guild locks and lifecycle state prevent duplicate starts.

27 targeted tests passed locally, and 12 DM/lifecycle tests passed on the production runtime. Only `features/warflow.js`, `utils/war-state.js`, `utils/warflow-dm.js` and the recipient setting were changed in production. Deployed hashes matched local files; HUSS logged into Discord, SQLite was healthy, and other PM2 applications retained their process IDs.

The already-completed War 142 rollover remained `done`, with 40 recorded respondents and its original result intact. No DM approval record was created for it. No live test DM, activity check or rollover was triggered.

Backup: `/root/huss-release-backups/warflow-dm-20261130T103222Z/` (previous code, database and recipient-setting metadata).
