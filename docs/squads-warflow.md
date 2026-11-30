# Squads and Able war lifecycle

## Members
- `/squad list` opens the directory. Choose a squad to see its roster, goal and recruitment status.
- `/squad create` submits a unique name, department, leader and goal for approval. Frontline also requires Army, Navy or Air.
- `/squad join` requests membership; an existing invitation is accepted immediately. `/squad leave` also withdraws a request.
- `/squad history` shows previous goals. `/memberinfo` now includes approved squad memberships.

## Leaders and department leadership
- Leaders manage their own squads with `/squad invite`, `kick`, `edit`, `transfer`, `goal` and `delete`.
- `/squad review` lists requests you can decide. `/squad approve` accepts/rejects creation, membership, goal or deletion requests.
- Squad leaders decide membership. Department leadership or Commander decides creation, new goals and deletion. A leader must transfer leadership before leaving.
- Deletion requires both a confirmed request and confirmed approval. Deleted squads and audit records remain stored; department leadership can view their goal history.
- Commander can publish `/squad panel`. It refreshes on squad changes; buttons open private views with current permissions.
- Squad leadership does not grant Discord officer roles. No squad or membership caps. No production/resource/gameplay tracking.

## War lifecycle
Able is polled every five minutes. API errors and scheduled end times do not trigger war end. Matching existing kill counts are adopted without clearing submissions. New campaigns get new kill-count panels, with completed counts archived.

At a confirmed war end, a summary is posted in the announcement channel and the configured Commander receives a private start/skip decision. `WARFLOW_COMMANDER_USER_ID` is set to `781549558588112916` (.daddycheese), whose Commander role is checked again when responding. Yes clears old Active roles and publishes a full 48-hour activity check; the confirmation includes exact start/deadline timestamps. No records a durable `skipped` state, changes no roles and suppresses further rollover prompts for that war. The next war cycle is tracked normally. An officer-channel approval remains available as a fallback if DMs fail. Delivery retries are limited to three attempts, at least an hour apart. Responses are recorded separately from roles; a separate final preview and confirmation is still required for the actual role reset. Processing time varies with role changes and Discord delays.

The activity check confirms participation in the **next war**: the check after War 142 is for War 143. Its internal lifecycle ID remains the ended war so the existing deadline, recorded responses and rollover approvals stay linked. Status and rollover previews show the transition explicitly. Advancing the War API does not change the target of an already open check.

On 2026-11-28 this wording fix was deployed and the existing War 143 activity message was edited in place. All 15 responses recorded at verification, the original deadline, message ID and button were preserved. Thirteen lifecycle and rollover checks passed; no roster reset or rollover was performed.

After both 48 hours since war end and the activity response window have elapsed, `/warflow preview` shows the impact and offers a Commander-specific confirmation valid for ten minutes. Rollover does not run automatically. Inactive allies lose editable roles and receive Unverified only, even if they also hold Member. Existing Former Member is removed from inactive allies. Respondents keep all their roles. Ally classification is saved with confirmation so retries do not turn already-reset allies into former members. Other inactive non-bot members other than the server owner lose editable roles and receive Unverified and Former Member. Officers must respond too. Review the preview before confirming.

`/warflow status` shows API errors and pending work. `/warflow recover confirm:True` releases interrupted starts/runs for explicit review; it never automatically retries role changes. `/warflow reconcile confirm:True` archives a conflicting manual kill count and synchronizes the current API war. Use only after checking the status. Legacy rollover commands cannot execute a reset, and legacy activity panels cannot modify the managed roster.

Configured announcement channel: `1386227881235185674`. Approval channel: existing officer channel. Role IDs are configured per server. No member reset or activity check is executed during deployment.

## Operational limits
- Discord messages and local JSON cannot form a single database transaction. Message nonces reduce duplicate sends; durable action states prevent automatic retries of destructive work after a crash. Recover interrupted actions explicitly.
- A completely missed war end is flagged, not invented. The public API exposes the current campaign only.
- Summaries count linked manual kill reports and approved awards at publication time. They are not live gameplay telemetry.
- Activity buttons reject late responses even if the original announcement is still visible.
- Stored data survives restarts. Only one HUSS process should write these JSON stores.
