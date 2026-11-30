// Only fixed incident codes and counts leave the bot; never logs or Discord IDs.
function collect({connected, health = {}, war, warEnabled, unavailable = false}, now = Date.now()) {
  const signals = [];
  const add = (code, count = 1) => signals.push({code, count: Math.max(1, Math.min(1000000, Number(count) || 1))});
  if (!connected) add('discord_disconnected');
  if (unavailable) add('feature_unavailable');
  if (health.recentErrors?.some(e => e.status === 401 || e.status === 403)) add('discord_access');
  if (health.restErrors) add('discord_errors', health.restErrors);
  if (health.interactionFailures) add('interaction_errors', health.interactionFailures);
  if (health.notificationFailures) add('notification_errors', health.notificationFailures);
  if (health.ttsErrors) add('tts_errors', health.ttsErrors);
  if (health.throttledRequests >= 10) add('discord_throttling', health.throttledRequests);
  if (health.loopP95 > 500) add('event_loop_delay');
  if (warEnabled && (war?.error || !war?.lastPoll || now - war.lastPoll > 900000)) add('war_poll');
  if (warEnabled && Object.values(war?.wars || {}).some(w => w.rollover === 'attention')) add('rollover_attention');
  return signals;
}
function snapshot(client, guildId) {
  return collect({connected: client.isReady(), health: require('./health').snapshot(guildId),
    war: require('./war-state').read().guilds[guildId], warEnabled: require('./config').getConfig(guildId, 'WARFLOW_ENABLED'),
    unavailable: ['order','stockpile','warflow','squad','training','ticketpanel'].some(name => !client.commands.has(name))});
}
module.exports = {collect, snapshot};
