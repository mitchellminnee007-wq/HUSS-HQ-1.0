# Temporary Baker tracking

Deployed November 30, 2026 at 23:46 Europe/Brussels following the user's correction to record this war as Baker.

Production guild 1385714710405582858 now has WARFLOW_SHARD=Baker. The live-2 API reports Baker War 31, ID 27ca6e70-1a09-4aec-b76f-29a35c2ba168, with scheduled end December 7 at 14:00 Europe/Brussels. The scheduled deadline does not count as a confirmed war end and cannot trigger role resets.

Verified after restart: fresh successful poll, no tracking error, Baker War 31 kill-count panel created, Able War 142 retained with completed rollover, SQLite healthy. Other PM2 applications were not restarted.

Shard selection is explicit; there is no fallback to another shard during outages and no timed automatic return to Able. To return after the temporary war, change WARFLOW_SHARD to Able once the intended Able war is confirmed. Historical records retain their shard identity; legacy records default to Able. Existing Able squad goal plans are not activated by Baker numbering.

Validation: 24 existing lifecycle, DM and panel tests passed; the lifecycle suite then passed all seven tests including the new Baker-switch/short-war regression. Production syntax checks passed for all eight deployed files. Production originals matched local HEAD after newline normalization.

Backup: /root/huss-release-backups/baker-tracking-20261130T224629Z/ (code archive and SQLite snapshot).

Deployed: features/warflow.js, features/killcount.js, features/warreport.js, features/wararchive.js, utils/war-state.js, utils/war-shard.js, utils/war-context.js, utils/squad-store.js. The local UX release guard was also restricted to Able; that module is not present in the production deployment.
