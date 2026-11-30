const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,StringSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle}=require('discord.js');
const {randomUUID}=require('node:crypto');
const store=require('./logistics-store'),registry=require('./order-template-store');
const {memberAccess,manager,canViewStockpile}=require('./logistics-access');
const drafts=new Map(),safe={allowedMentions:{parse:[]}};
const row=(...items)=>new ActionRowBuilder().addComponents(...items);
const button=(id,label,style=ButtonStyle.Secondary)=>new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
function data(i){if(!i.guildId||!memberAccess(i.member))throw Error('Orders are restricted to verified members and logistics staff.');return store.read().guilds[i.guildId]||{stockpiles:{},orders:{}};}
function staff(i){data(i);if(!manager(i.member))throw Error('Only officers and the configured Logistics role can create orders.');}
function draftFor(i,id){staff(i);const d=drafts.get(id);if(!d||d.guildId!==i.guildId||d.userId!==i.user.id||d.expires<Date.now())throw Error('This template draft expired or belongs to someone else. Open Templates to start again.');return d;}
function changed(d){if(d.completed)throw Error('These orders were already created. Start a new template for another batch.');d.revision++;}
function contents(template){
 const embed=new EmbedBuilder().setColor(0x4F8B73).setTitle(template.name).setDescription(`${template.lines.length} item orders • approved quantities\n${template.transport}`);
 for(const group of [...new Set(template.lines.map(l=>l.group))])embed.addFields({name:group,value:template.lines.filter(l=>l.group===group).map(l=>`${l.quantity} ${l.unit==='shippable_crates'?'vehicle crates':'crates'} — ${l.label}${l.individuals?` (${l.individuals.toLocaleString('en-US')} items)`:''}`).join('\n')});
 if(template.id.startsWith('bb-'))embed.setFooter({text:'Unload shipping containers before submission to the Bunker Base.'});
 return embed;
}
function browse(i,templateId){
 data(i);const template=templateId?registry.get(templateId):null;
 const components=[row(new StringSelectMenuBuilder().setCustomId('ord_tplchoose').setPlaceholder('Choose a logistics template').addOptions(registry.templates.map(t=>({label:t.name,value:t.id,description:`${t.lines.length} item orders • ${t.lines.filter(l=>l.unit==='crates').reduce((n,l)=>n+l.quantity,0)} regular crates`,default:t.id===templateId}))))];
 if(template)components.push(row(button(`ord_tplstart:${template.id}`,'Start from template',ButtonStyle.Success).setDisabled(!manager(i.member))));
 components.push(row(button('ord_list:active:1','Back to orders')));
 return {content:manager(i.member)?'Choose a template, enter delivery details, then review before creating orders.':'Browse the templates here. Logistics staff and officers can create them; members can claim the resulting orders.',embeds:[template?contents(template):new EmbedBuilder().setColor(0x4F8B73).setTitle('HUSS logistics templates').setDescription('Standard stockpile and Bunker Base supply lists. Quantities are prefilled; every item becomes a normal, claimable order.')],components,...safe};
}
function setup(i,d,page=1){
 const guild=data(i),template=registry.get(d.templateId);
 const piles=Object.values(guild.stockpiles).filter(p=>!p.archived&&canViewStockpile(i.member,p)).sort((a,b)=>a.name.localeCompare(b.name));
 const pages=Math.max(1,Math.ceil(piles.length/25));page=Math.max(1,Math.min(pages,Number(page)||1));
 const components=[row(new StringSelectMenuBuilder().setCustomId(`ord_tpltype:${d.id}`).setPlaceholder('Order type').addOptions([{label:'Transport existing stock',value:'transport'},{label:'Frontline supply from stock',value:'frontline_supply'},{label:'Produce new supplies',value:'production'}].map(o=>({...o,default:o.value===d.type}))))];
 if(d.type!=='production'){
  if(piles.length)components.push(row(new StringSelectMenuBuilder().setCustomId(`ord_tplsource:${d.id}`).setPlaceholder('Choose source stockpile').addOptions(piles.slice((page-1)*25,page*25).map(p=>({label:p.name.slice(0,100),description:p.location.slice(0,100),value:p.id,default:p.id===d.sourceId})))));
  if(pages>1)components.push(row(button(`ord_tplpage:${d.id}:${page-1}`,'Previous sources').setDisabled(page<=1),button(`ord_tplpage:${d.id}:${page+1}`,'Next sources').setDisabled(page>=pages)));
 }
 components.push(row(button(`ord_tpldetails:${d.id}`,'Destination & notes',ButtonStyle.Primary).setDisabled(d.type!=='production'&&!d.sourceId),button('ord_templates','Back to templates')));
 const selected=guild.stockpiles[d.sourceId];
 return {content:`**${template.name}**\nType: ${d.type.replaceAll('_',' ')}\nSource: ${d.type==='production'?'New production':selected&&canViewStockpile(i.member,selected)?selected.name:'Choose a stockpile'}\n${d.type!=='production'&&!piles.length?'No accessible stockpiles. Choose production or add a source stockpile first.':'Enter the delivery destination next.'}`,embeds:[contents(template)],components,...safe};
}
function preview(i,d){
 const plan=registry.plan(data(i),d,i.member);
 return {content:`**Review ${plan.template.lines.length} orders**\nDestination: ${d.destination}\nType: ${d.type.replaceAll('_',' ')}\nSource: ${plan.source?.name||'New production'}\n${d.notes?`Notes: ${d.notes}\n`:''}${plan.problems.length?'**Cannot create yet:**\n'+plan.problems.join('\n'):'The whole template will be created together. No stock has been reserved yet.'}`,embeds:[contents(plan.template)],components:[row(button(`ord_tplconfirm:${d.id}:${d.revision}`,'Create all orders',ButtonStyle.Success).setDisabled(Boolean(plan.problems.length)),button(`ord_tplpage:${d.id}:1`,'Edit setup'),button(`ord_tpldetails:${d.id}`,'Edit destination'))],...safe};
}
async function handle(i){
 try{
  const [action,id,value]=i.customId.split(':');
  if(action==='ord_templates')return i.update(browse(i));
  if(action==='ord_tplchoose')return i.update(browse(i,i.values[0]));
  if(action==='ord_tplstart'){
   staff(i);const template=registry.get(id);
   for(const [key,d] of drafts)if(d.expires<Date.now())drafts.delete(key);
   if(drafts.size>=200)drafts.delete(drafts.keys().next().value);
   const d={id:randomUUID(),guildId:i.guildId,userId:i.user.id,templateId:id,type:template.type,sourceId:null,destination:'',notes:'',revision:0,expires:Date.now()+15*60000};drafts.set(d.id,d);
   return i.update(setup(i,d));
  }
  const d=draftFor(i,id);
  if(action==='ord_tplpage')return i.update(setup(i,d,value));
  if(action==='ord_tpltype'){
   changed(d);if(!['production','transport','frontline_supply'].includes(i.values[0]))throw Error('Choose a supported order type.');
   d.type=i.values[0];if(d.type==='production')d.sourceId=null;return i.update(setup(i,d));
  }
  if(action==='ord_tplsource'){
   changed(d);const pile=data(i).stockpiles[i.values[0]];
   if(!pile||pile.archived||!canViewStockpile(i.member,pile))throw Error('Stockpile not found or not accessible.');
   d.sourceId=pile.id;return i.update(setup(i,d));
  }
  if(action==='ord_tpldetails'){
   if(d.completed)throw Error('These orders were already created.');
   const destination=new TextInputBuilder().setCustomId('destination').setLabel('Delivery location / receiver').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(120);
   const notes=new TextInputBuilder().setCustomId('notes').setLabel('Extra delivery instructions (optional)').setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(200);
   if(d.destination)destination.setValue(d.destination);if(d.notes)notes.setValue(d.notes);
   return i.showModal(new ModalBuilder().setCustomId(`ord_tplform:${d.id}`).setTitle('Template delivery details').addComponents(row(destination),row(notes)));
  }
  if(action==='ord_tplform'){
   changed(d);d.destination=i.fields.getTextInputValue('destination').trim();d.notes=i.fields.getTextInputValue('notes').trim();
   return i.reply({...preview(i,d),ephemeral:true});
  }
  if(action==='ord_tplconfirm'){
   if(d.completed)throw Error('These orders were already created. Open Orders to view them.');
   if(String(d.revision)!==value)throw Error('This draft changed. Review the latest preview before confirming.');
   const orders=store.transact(i.guildId,g=>registry.createBatch(g,d,i.member,i.user.id));d.completed=true;
   require('./audit').record(i,'order.template_create',d.id,{templateId:d.templateId,orderIds:orders.map(o=>o.id)});
   return i.update({content:`Created **${orders.length} orders** from **${registry.get(d.templateId).name}** for **${d.destination}**. Each item can be claimed and tracked separately.`,embeds:[],components:[row(new StringSelectMenuBuilder().setCustomId('ord_choose').setPlaceholder('Open one of the new orders').addOptions(orders.map(o=>({label:`${o.item} • ${o.quantity} ${o.unit.replaceAll('_',' ')}`.slice(0,100),value:o.id})))),row(button('ord_list:active:1','All orders'))],...safe});
  }
  throw Error('Unknown template action.');
 }catch(error){return i.reply({content:error.message,ephemeral:true,...safe});}
}
module.exports={browse,handle};
