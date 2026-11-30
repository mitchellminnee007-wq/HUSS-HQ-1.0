const { getConfig } = require('./config');

function invalidToken(error) {
  return error?.status === 401 || [50027, 10015].includes(error?.code);
}

// Long roster jobs can outlive the interaction. Report through the bot's
// configured staff channel instead; never retry a completed role operation.
async function finish(interaction, payload) {
  const expired = Number.isFinite(interaction.createdTimestamp)
    && Date.now() - interaction.createdTimestamp >= 14 * 60 * 1000;
  if (!expired) {
    try { return await interaction.editReply(payload); }
    catch (error) {
      if (!invalidToken(error)) throw error;
    }
  }
  try {
    const channelId = getConfig(interaction.guildId, 'OFFICER_CHANNEL_ID');
    if (!channelId) throw new Error('Officer channel not configured');
    const channel = await interaction.guild.channels.fetch(channelId);
    if (!channel?.isTextBased()) throw new Error('Officer channel unavailable');
    return await channel.send({
      content: `**War lifecycle result**\n${typeof payload === 'string' ? payload : payload.content}`,
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    // Notification failure must not be mistaken for failure of the saved job.
    console.warn('[Warflow] Result notification failed; check /warflow status:', error.code || error.name);
    require('./health').record('notification_failure', 0, interaction.guildId);
  }
}

module.exports = { finish, invalidToken };
