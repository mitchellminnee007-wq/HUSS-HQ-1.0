# Activate developer monitoring in DirectAdmin

The bot publishes safe incident codes. The website displays and retains incidents.
A PHP cron job on this website host detects a missing bot heartbeat and sends alerts
without needing the bot process or its VPS. This requires the website to be hosted
outside the bot VPS. An outage of the website host itself requires a third-party
uptime monitor; this cron job cannot report its own host being offline.

## Upload with FileZilla

Back up your existing website files first. Upload index.html, style.css,
dashboard.js, api.php, incidents.php and monitor.php from the local web-status
folder into the existing status.tiebocroons.be website folder.
Do not replace config.php, snapshot.php, incidents-store.php or monitor-state.php.
Keep PHP enabled and use a
supported PHP version. The website folder must be writable by the hosting PHP user.

## Edit the existing config.php

Keep the existing `token` value exactly as it is. Add these entries inside its
returned array (ensure the preceding entry ends with a comma):

```php
'monitor_enabled' => true,
'monitor_discord_user_id' => '266164502553165824',
'monitor_discord_token' => 'REPLACE_WITH_YOUR_DISCORD_BOT_TOKEN',
'monitor_email' => 'business@tiebocroons.be',
```

For Discord DMs, replace the monitor_discord_token placeholder in config.php with
the HUSS bot token. This is different from the existing `token` used for status
publishing: keep that existing value unchanged. No separate token file is needed.
Keep config.php server-side under working PHP hosting; do not leave downloadable
backup copies such as config.php.bak in the website folder.
Use FileZilla over SFTP or FTPS. Never upload the bot's entire .env, put a token in
JavaScript, or paste the token into chat. The token lets this separate PHP process
send a DM through Discord's REST API; it does not start a second bot connection.

If the Discord token is not configured, the monitor still works using the email fallback.
Hosting must allow PHP mail(). A successful mail() return means accepted for
delivery, not verified inbox delivery; check your inbox and spam folder during setup.
If Discord succeeds, no duplicate email is sent. If both fail, retry is delayed
five minutes and the website shows delivery failure.

## Add the cron job

Find the absolute website folder using DirectAdmin's File Manager / subdomain
document root settings. Subdomains can use custom document roots, so do not assume
a path. See [DirectAdmin's document-root instructions](https://docs.directadmin.com/custombuild/customize-everything.html#subdomain-documentroot-override).

In DirectAdmin, open Cron Jobs and create a job with **all five schedule fields set
to `*`** (every minute). Command:

```sh
php /ABSOLUTE/PATH/TO/STATUS/monitor.php
```

Replace the path with your real website directory. Use the hosting provider's PHP
CLI binary if `php` is not available; PHP CLI needs cURL for Discord delivery and a
working mail configuration for fallback. Run the file directly: an HTTP request to
monitor.php is deliberately rejected. Configure cron error emails in DirectAdmin
to business@tiebocroons.be. Do not suppress stderr while setting this up.

The task runs once per minute. Missing-heartbeat alerts arrive on the next check
after 60 seconds without a heartbeat (normally 60–120 seconds, plus delivery time).

## Verify without stopping the bot

Run these as one-time tasks using the same PHP binary and absolute path:

```sh
php /ABSOLUTE/PATH/TO/STATUS/monitor.php --test
php /ABSOLUTE/PATH/TO/STATUS/monitor.php --test-email
```

These send clearly labeled test notifications and do not start rollover or create
incidents. Remove the one-time tasks afterward; keep only the normal minute job.
Confirm receipt of a DM and an email. If the first test says email_accepted, Discord
delivery failed: check monitor_discord_token in config.php, PHP cURL and the recipient's DM access.

Open the website. The attention panel should show a recent independent-monitor
check and no setup warning. If no cron run is recorded for three minutes, it warns
that outage alerts may not be delivered. No authentication token, recipient address,
Discord ID or raw error trace is returned by the public API.

## Behaviour and scope

- Critical: missing heartbeat, Discord disconnect, required feature unavailable,
  401/403 authorization errors and rollover marked attention.
- Warning: recorded Discord/interaction/notification/TTS failures, 10+ throttled
  responses per health window, event-loop p95 above 500 ms, stale/failed War API poll.
- Repeated observations are grouped by incident code; one message groups changed
  incidents. Open state and delivery receipts survive bot and PHP restarts.
- Recovery requires three distinct fresh reports without that signal. Health-based
  signals use the existing 15-minute health window, so they clear after that window,
  not as soon as one request succeeds. Recovery means the condition is no longer
  observed; it does not prove a configuration problem has been permanently fixed.
- During a missing heartbeat, prior feature incidents remain open. A missing
  heartbeat means reporting stopped; it does not prove which server/network failed.
- The panel retains the latest incident per category, including its recovery.
  It is not a full error-log archive. Commander approval waiting is not an error.
- Alerts do not retry role changes, restart the bot, or run rollover.

If rolling back website code, keep all state files. Restore the prior website files
and disable this cron job. The bot's extra signal field is compatible with the old API.
