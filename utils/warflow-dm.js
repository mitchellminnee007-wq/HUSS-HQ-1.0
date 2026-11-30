const {ActionRowBuilder,ButtonBuilder,ButtonStyle}=require('discord.js');
const {randomUUID}=require('node:crypto');
const {getConfig}=require('./config');
const {commander}=require('./squad-store');
const store=require('./war-state');
const safe={allowedMentions:{parse:[]}};
function payload(guild,w,token){
 return {content:`**${guild.name} — War ${w.warNumber} ended**\nMay I start the rollover process for War ${w.warNumber+1}?\n\n**Start:** after you approve and the previous Active roster is cleared.\n**Activity window:** a full **48 hours from publication**. I will confirm the exact start and deadline after publication.\n**Role reset:** only after that window and your separate final preview/confirmation in the server using /warflow preview. It is not automatic. Processing time depends on the number of role changes and Discord delays; there is no fixed finish time.\n\nRespondents keep their roles. Inactive allies receive Unverified only; other inactive members receive Unverified + Former Member, with editable roles removed.\n\n**No, skip this war** leaves roles unchanged and skips this war's rollover. I will wait for the next war cycle.`,components:[new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`wf_dmstart:${guild.id}:${token}`).setLabel('Yes, start 48-hour check').setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId(`wf_dmskip:${guild.id}:${token}`).setLabel('No, skip this war').setStyle(ButtonStyle.Secondary)
 )],...safe};
}
async function offer(guild,w){
 const userId=getConfig(guild.id,'WARFLOW_COMMANDER_USER_ID');
 if(!userId||w.activity||w.endDecision||['done','skipped','running'].includes(w.rollover))return;
 const previous=w.dmApproval;
 if(previous?.state==='delivered')return;
 if(previous&&((previous.attempts||0)>=3||Date.now()<previous.nextAttemptAt))return;
 const token=previous?.token||randomUUID();
 const attempt={userId,token,state:'sending',attempts:(previous?.attempts||0)+1,attemptedAt:Date.now(),nextAttemptAt:Date.now()+3600000};
 store.transact(guild.id,g=>{g.wars[w.warId].dmApproval=attempt;});
 try{
  const member=await guild.members.fetch({user:userId,force:true});
  if(member.user.bot||!commander(member))throw new Error('Configured recipient is not a Commander');
  const message=await member.send({...payload(guild,w,token),nonce:token.slice(0,24),enforceNonce:true});
  store.transact(guild.id,g=>{Object.assign(g.wars[w.warId].dmApproval,{state:'delivered',messageId:message.id,channelId:message.channelId});});
 }catch(error){
  store.transact(guild.id,g=>{Object.assign(g.wars[w.warId].dmApproval,{state:'failed',errorCode:String(error.code||error.name)});});
  require('./health').record('notification_failure',0,guild.id);
  console.warn('[Warflow] Commander DM failed:',error.code||error.name);
 }
}
async function handle(interaction,act){
 await interaction.deferReply();
 try{
  if(interaction.guildId)throw new Error('Use this decision button in the original private DM.');
  const [action,guildId,token,...extra]=interaction.customId.split(':');
  if(!['wf_dmstart','wf_dmskip'].includes(action)||!guildId||!token||extra.length)throw new Error('Invalid war decision button.');
  const guild=interaction.client.guilds.cache.get(guildId);
  if(!guild||!getConfig(guildId,'WARFLOW_ENABLED'))throw new Error('War lifecycle is unavailable for this server.');
  if(require('./maintenance').active(guildId,'warflow'))throw new Error('War lifecycle is temporarily under maintenance.');
  const g=store.read().guilds[guildId];
  const w=Object.values(g?.wars||{}).find(w=>w.dmApproval?.token===token);
  if(!w||w.dmApproval.state!=='delivered'||w.dmApproval.messageId!==interaction.message?.id||w.dmApproval.channelId!==interaction.channelId||interaction.message?.author?.id!==interaction.client.user.id)throw new Error('This is not the current war decision message.');
  if(interaction.user.id!==w.dmApproval.userId||interaction.user.id!==getConfig(guildId,'WARFLOW_COMMANDER_USER_ID'))throw new Error('This decision is assigned to another Commander.');
  if(g.current?.warId!==w.warId||w.activity||w.endDecision||w.rollover)throw new Error('This war decision is already resolved or no longer current. Use /warflow status in the server.');
  const member=await guild.members.fetch({user:interaction.user.id,force:true});
  if(member.user.bot||!commander(member))throw new Error('The configured Commander role is required.');
  const scoped={guild,guildId,warDecisionDM:true,user:interaction.user,createdTimestamp:interaction.createdTimestamp,editReply:interaction.editReply.bind(interaction)};
  const result=await act(scoped,action==='wf_dmstart'?'activity':'skip',w.warId);
  await interaction.message.edit({components:[]}).catch(()=>{});
  return result;
 }catch(error){
  if(require('./warflow-reply').invalidToken(error))return;
  return interaction.editReply({content:error.message,components:[],...safe});
 }
}
module.exports={offer,handle,payload};
