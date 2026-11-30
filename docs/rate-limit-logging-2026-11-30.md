# Rate-limit logging — 30 November 2026

Deployed at approximately 11:14 Europe/Brussels. Only `utils/health.js` and the new `utils/rest-diagnostics.js` changed in production.

HTTP 429 log entries now include HTTP method, an allowlisted route template, scope, global-limit flag, retry delay and reset delay in milliseconds, and available limit/remaining headers. Missing values remain unknown/null. Response bodies are not consumed. IDs, webhook/interaction tokens, query strings, raw URLs and request payloads are excluded.

Discord.js `rateLimited` events are logged separately as queue waits. Every event is still counted; identical method/route/scope wait logs are coalesced for 30 seconds, with a suppressed count included in the next emitted entry. This does not change Discord.js retries, request pacing or training refresh behavior.

Validation: 12 local tests passed, including existing health/privacy checks; all 6 new diagnostic tests also passed with the production Node runtime. Deployed hashes matched local files. HUSS logged into Discord, SQLite remained healthy, the completed rollover stayed `done`, and the other PM2 applications retained their process IDs.

Previous logger backup: `/root/huss-release-backups/rate-logging-20261130T101352Z/code.tar.gz`.

Live startup observations at 10:14:07, 10:14:12 and 10:14:19 UTC confirmed HTTP 429 on `PUT /channels/:id/thread-members/:id`, scope `shared`, global `false`, with Retry-After delays of 3000, 3000 and 2000 ms. This identifies thread-member additions as the throttled operation and supports investigating redundant training signup membership updates. It does not establish a bot-wide global rate limit.
