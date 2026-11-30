# Training startup access refresh — 30 November 2026

Deployed at approximately 11:21 Europe/Brussels. Runtime files: `features/training.js` and `utils/training-access.js`.

Startup resolves each qualification thread once, reads complete paginated membership only for groups with signups, and skips membership writes when access already matches. Necessary changes share a background queue with a one-second gap. Archived/locked threads are reopened only when a membership change is needed. A failed membership lookup does not trigger blind additions. Closed qualifications retain signup records whose access removal failed. Fresh signup state is checked before queued writes and retained when saving the refreshed board.

The training reminder and refresh startup handlers were combined into one `clientReady` listener. The first deployed revision introduced a listener-count warning; the final revision removed it.

Validation: 16 targeted local tests passed, and the 9 training tests passed again locally and on the production runtime for the final revision. Deployed hashes matched local files. Live startup checked 14 threads and 22 signup assignments: 22 already correct, 0 added, 0 removed, 0 failed. No new HTTP 429 or listener warning appeared in the observed final startup. This does not guarantee the absence of limits under other workloads.

Training signup data matched the pre-deployment SQLite backup. The completed War 142 rollover stayed `done`. SQLite was healthy; HUSS logged into Discord; the other PM2 applications retained their process IDs.

Original code and database backup: `/root/huss-release-backups/training-access-20261130T102011Z/`.
Final startup-handler revision backup: `/root/huss-release-backups/training-access-20261130T102106Z/`.
