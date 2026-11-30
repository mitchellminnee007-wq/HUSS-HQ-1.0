const store=require('./logistics-store');
const {manager,canViewStockpile}=require('./logistics-access');
const templates=require('./order-template-registry');
const normalize=s=>String(s).toLowerCase().replace(/[“”"'’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function get(id){const template=templates.find(t=>t.id===id);if(!template)throw Error('Template not found.');return template;}
function plan(guild,draft,member){
 if(!manager(member))throw Error('Only officers and the configured Logistics role can create orders.');
 const template=get(draft.templateId);
 if(!['production','transport','frontline_supply'].includes(draft.type))throw Error('Choose an order type.');
 if(!draft.destination?.trim()||draft.destination.length>120)throw Error('Enter a destination of up to 120 characters.');
 let source;
 if(draft.type!=='production'){
  source=guild.stockpiles[draft.sourceId];
  if(!source||source.archived||!canViewStockpile(member,source))throw Error('Choose an accessible source stockpile.');
 }
 const problems=[];
 const lines=template.lines.map(line=>{
  let item=line.item;
  if(source){
   const names=new Set([normalize(line.label),normalize(line.item)]);
   const matches=Object.values(source.inventory||{}).filter(entry=>entry.unit===line.unit&&names.has(normalize(entry.item)));
   if(matches.length>1)throw Error(`Multiple inventory names match ${line.label}. Consolidate that stockpile entry first.`);
   if(matches.length===1)item=matches[0].item;
  }
  const available=source?store.available(guild,source.id,store.key(item,line.unit)):null;
  if(available!==null&&available<line.quantity)problems.push(`${line.label}: needs ${line.quantity}, available ${available}`);
  return {...line,item,available};
 });
 return {template,lines,problems,source};
}
function createBatch(guild,draft,member,actorId){
 const prepared=plan(guild,draft,member);
 const existing=Object.values(guild.orders).filter(order=>order.templateBatchId===draft.id);
 if(existing.length)return existing;
 if(prepared.problems.length)throw Error('Insufficient unreserved stock: '+prepared.problems.join('; '));
 // Validate all lines on a copy. A failed line cannot reserve a partial bundle.
 const copy=structuredClone(guild);
 const orders=prepared.lines.map(line=>store.createOrder(copy,{
  type:draft.type,item:line.item,unit:line.unit,quantity:line.quantity,
  sourceId:prepared.source?.id||null,destination:draft.destination.trim(),priority:'normal',requestedBy:actorId,
  templateId:prepared.template.id,templateVersion:prepared.template.version,templateBatchId:draft.id,templateName:prepared.template.name,
  notes:[`Template: ${prepared.template.name}.`,prepared.template.transport,prepared.template.id.startsWith('bb-')?'Unload containers before submission to the Bunker Base.':'',draft.notes||''].filter(Boolean).join(' ').slice(0,500),
 }));
 guild.orders=copy.orders;
 return orders;
}
module.exports={templates,get,plan,createBatch};
