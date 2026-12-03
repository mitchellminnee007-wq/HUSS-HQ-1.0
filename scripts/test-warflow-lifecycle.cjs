const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture(){
  let now=1_000_000_000,failAPI=false,enabled=true,paused=false,shard='Able';
  class Clock extends Date {static now(){return now;}}
  const state={guilds:{}},urls=[],sent=[],executions=[],changes=[];
  const db={read:()=>structuredClone(state),transact:(id,fn)=>fn(state.guilds[id]||={})};
  function load(file,mocks){const full=path.resolve(__dirname,'..',file),module={exports:{}};vm.runInNewContext(fs.readFileSync(full,'utf8'),{module,__dirname:path.dirname(full),Date:Clock,console,Set,WeakSet,AbortSignal,setInterval,fetch:async url=>{urls.push(url);if(failAPI)throw Error('API unavailable');return {ok:true,json:async()=>structuredClone(api)};},require:n=>n in mocks?mocks[n]:require(n.startsWith('.')?path.resolve(path.dirname(full),n):n)});return module.exports;}
  const api={warId:'w142',warNumber:142,winner:'NONE',conquestStartTime:now-1000,conquestEndTime:null};
  const store=load('utils/war-state.js',{'./atomic-json':()=>db});
  const channel={isTextBased:()=>true,send:async p=>{sent.push(p);return {id:'m'+sent.length,channelId:'announcements'};}};
  const guild={id:'g',channels:{fetch:async()=>channel},members:{fetch:async id=>({id,user:{bot:false},commander:id==='commander'||id==='other-commander',roles:{add:async()=>changes.push(id)}})}};
  const client={guilds:{cache:new Map([['g',guild]])}};
  const flow=load('features/warflow.js',{
    '../utils/war-shard':{configured:()=>shard,endpoints:require('../utils/war-shard').endpoints},'../utils/war-state':store,'../utils/config':{getConfig:(_,key)=>key==='WARFLOW_ENABLED'?enabled:key},
    '../utils/squad-store':{commander:m=>m.commander,activatePlannedGoals:()=>{}},
    '../utils/warflow-reply':{finish:(i,p)=>i.editReply(p),invalidToken:()=>false},'../utils/warflow-dm':{offer:async()=>{}},'../utils/maintenance':{active:()=>paused},'../utils/audit':{record:()=>{}},
    './killcount':{apiSync:async()=>{},apiHistory:()=>({history:[]})},
    '../utils/commendations':{read:()=>({guilds:{}}),awardsFor:()=>[]},
    '../utils/war-context':{matches:()=>false},'../utils/community':{state:()=>({}),absenceReview:()=> 'No absences.'},
    './rollover':{clearActiveMembers:async()=>{changes.push('clear');return {role:{},failed:0};},executeRollover:async(g,ch,dry,active,allies)=>{executions.push({dry,active:[...active],allies:allies?[...allies]:null});return {allyMemberIds:["ally-id"],activeMembersSkipped:active.size,membersReset:2,rolesRemoved:4,alliesRemoved:0,rolesFailed:0,membersFailed:0,alliesFailed:0};}},
  });
  function interaction(user='commander',messageId){return {guild,guildId:'g',user:{id:user},message:messageId?{id:messageId}:null,editReply:async p=>p};}
  return {urls,setShard:v=>shard=v,flow,store,sent,executions,changes,interaction,client,state,api,setNow:v=>now=v,now:()=>now,setFailure:v=>failAPI=v,setEnabled:v=>enabled=v,setPaused:v=>paused=v};
}
test('confirmed war end posts a summary and approval once, without activity or automatic reset',async()=>{
  const f=fixture();await f.flow.poll(f.client);assert.equal(f.sent.length,0);
  f.api.scheduledConquestEndTime=f.now()-100;await f.flow.poll(f.client);assert.equal(f.sent.length,0);
  f.api.conquestEndTime=f.now();f.api.winner='COLONIALS';await f.flow.poll(f.client);
  assert.equal(f.sent.length,2);assert.match(JSON.stringify(f.sent),/Approve activity check/);
  await f.flow.poll(f.client);assert.equal(f.sent.length,2);assert.equal(f.changes.length,0);assert.equal(f.executions.length,0);
  assert.equal(f.state.guilds.g.wars.w142.activity,undefined);
});
test('full lifecycle grants 48 hours from late approval, requires a fresh owner-bound preview, executes only once',async()=>{
  const f=fixture();f.api.conquestEndTime=f.now();f.api.winner='WARDENS';await f.flow.poll(f.client);
  f.setNow(f.now()+3*86400000);
  await assert.rejects(()=>f.flow.act(f.interaction('member'),'activity','w142'),/Commander/);
  await f.flow.act(f.interaction(),'activity','w142');
  let war=f.store.read().guilds.g.wars.w142;
  assert.equal(war.activity.endsAt,f.now()+48*3600000);assert.deepEqual(f.changes,['clear']);
  await f.flow.act(f.interaction('member',war.activity.messageId),'respond','w142');
  await assert.rejects(()=>f.flow.act(f.interaction(),'preview','w142'),/48-hour/);
  f.setNow(war.activity.endsAt);await f.flow.poll(f.client);
  assert.equal(f.executions.length,0);assert.match(JSON.stringify(f.sent.at(-1)),/Preview rollover/);
  await assert.rejects(()=>f.flow.act(f.interaction('late',war.activity.messageId),'respond','w142'),/not open/);
  await f.flow.act(f.interaction(),'preview','w142');
  war=f.store.read().guilds.g.wars.w142;const token=war.preview.token;
  assert.equal(f.executions[0].dry,true);assert.deepEqual(f.executions[0].active,['member']);
  await assert.rejects(()=>f.flow.act(f.interaction('other-commander'),'confirm','w142',token),/another Commander/);
  await f.flow.act(f.interaction(),'confirm','w142',token);
  assert.equal(f.executions[1].dry,false);assert.deepEqual(f.executions[1].allies,['ally-id']);assert.deepEqual([...f.store.read().guilds.g.wars.w142.rolloverAllyIds],['ally-id']);assert.equal(f.store.read().guilds.g.wars.w142.rollover,'done');
  await assert.rejects(()=>f.flow.act(f.interaction(),'confirm','w142',token),/cannot run again/);
  await f.flow.poll(f.client);assert.equal(f.executions.length,2);
});
test('disabled tracking, maintenance and API failures do not initiate war-end work',async()=>{
  const f=fixture();f.api.conquestEndTime=f.now();f.api.winner='WARDENS';
  f.setEnabled(false);await f.flow.poll(f.client);assert.equal(f.sent.length,0);
  f.setEnabled(true);f.setPaused(true);await f.flow.poll(f.client);assert.equal(f.sent.length,0);
  f.setPaused(false);f.setFailure(true);await f.flow.poll(f.client);assert.equal(f.sent.length,0);assert.match(f.state.guilds.g.error,/API unavailable/);
  f.setFailure(false);await f.flow.poll(f.client);assert.equal(f.sent.length,2);
});

test('activity targets the next war while preserving the ended-war lifecycle, responses and deadline',async()=>{
  const f=fixture();f.api.conquestEndTime=f.now();f.api.winner='WARDENS';await f.flow.poll(f.client);
  assert.match(f.sent[1].content,/activity check for War 143/);
  await f.flow.act(f.interaction(),'activity','w142');
  const initial=f.store.read().guilds.g.wars.w142.activity;
  assert.match(f.sent.at(-1).content,/^\*\*Activity check • War 143\*\*/);
  assert.equal(f.sent.at(-1).components[0].toJSON().components[0].custom_id,'wf_respond:w142');
  assert.match(await f.flow.act(f.interaction('member',initial.messageId),'respond','w142'),/active for War 143/);
  // The API advancing must not relabel an existing check as activity for War 144.
  f.api.warId='w143';f.api.warNumber=143;f.api.conquestStartTime=f.now();f.api.conquestEndTime=null;f.api.winner='NONE';
  await f.flow.poll(f.client);
  const war=f.store.read().guilds.g.wars.w142,before=JSON.stringify(war);
  const payload=f.flow.activityPayload(war);
  assert.match(payload.content,/Activity check • War 143/);
  assert.match(payload.content,new RegExp(`<t:${Math.floor(initial.endsAt/1000)}:F>`));
  assert.equal(JSON.stringify(war),before);
  assert.equal(war.activity.messageId,initial.messageId);
  assert.deepEqual(war.activity.respondents,['member']);
  const status=await f.flow.act(f.interaction(),'status');
  assert.match(status.content,/Transition: War 142 → War 143/);
  assert.match(status.content,/Activity for War 143: open/);
  assert.deepEqual(f.changes,['clear','member']);
  f.setNow(initial.endsAt);await f.flow.poll(f.client);
  assert.match(f.sent.at(-1).content,/Activity check for War 143 closed/);
  const preview=await f.flow.act(f.interaction(),'preview','w142');
  assert.match(preview.content,/Rollover preview • War 142 → War 143/);
  assert.equal(f.executions.length,1);assert.equal(f.executions[0].dry,true);
});


test('skip is persistent, changes no roles, blocks old approvals and allows the next war',async()=>{
 const f=fixture();f.api.conquestEndTime=f.now();await f.flow.poll(f.client);
 await assert.rejects(f.flow.act(f.interaction('member'),'skip','w142'),/Commander/);
 const reply=await f.flow.act(f.interaction(),'skip','w142');assert.match(reply.content,/skipped/);
 assert.equal(f.store.read().guilds.g.wars.w142.rollover,'skipped');assert.deepEqual(f.changes,[]);
 await assert.rejects(f.flow.act(f.interaction(),'activity','w142'),/skipped/);
 const count=f.sent.length;await f.flow.poll(f.client);assert.equal(f.sent.length,count);
 assert.match((await f.flow.act(f.interaction(),'status')).content,/Waiting for the next war/);
 f.api.warId='w143';f.api.warNumber=143;f.api.conquestStartTime=f.now();f.api.conquestEndTime=null;
 await f.flow.poll(f.client);assert.equal(f.sent.length,count);
 f.setNow(f.now()+1000);f.api.conquestEndTime=f.now();await f.flow.poll(f.client);
 await f.flow.act(f.interaction(),'activity','w143');assert.equal(f.changes.length,1);
 assert.equal(f.store.read().guilds.g.wars.w142.rollover,'skipped');
});
test('skip cannot cancel an activity check already approved',async()=>{
 const f=fixture();f.api.conquestEndTime=f.now();await f.flow.poll(f.client);await f.flow.act(f.interaction(),'activity','w142');
 await assert.rejects(f.flow.act(f.interaction(),'skip','w142'),/already/);
 assert.equal(f.store.read().guilds.g.wars.w142.activity.status,'open');
});

test('temporary Baker feed preserves Able history and refreshes the short-war deadline',async()=>{
 const f=fixture();f.api.conquestEndTime=f.now();f.api.winner='WARDENS';await f.flow.poll(f.client);
 f.state.guilds.g.wars.w142.rollover='done';const old=JSON.stringify(f.state.guilds.g.wars.w142);
 f.setShard('Baker');Object.assign(f.api,{warId:'b31',warNumber:31,winner:'NONE',conquestStartTime:f.now(),conquestEndTime:null,scheduledConquestEndTime:f.now()+8*86400000});
 const count=f.sent.length;await f.flow.poll(f.client);
 assert.match(f.urls.at(-1),/war-service-live-2/);
 assert.equal(f.state.guilds.g.current.shard,'Baker');assert.equal(f.state.guilds.g.current.warNumber,31);
 assert.equal(JSON.stringify(f.state.guilds.g.wars.w142),old);assert.equal(f.state.guilds.g.missedEnd,undefined);
 assert.match((await f.flow.act(f.interaction(),'status')).content,/Baker war lifecycle/);
 f.api.scheduledConquestEndTime+=1000;await f.flow.poll(f.client);
 assert.equal(f.state.guilds.g.current.scheduledConquestEndTime,f.api.scheduledConquestEndTime);
 f.setNow(f.api.scheduledConquestEndTime+1);await f.flow.poll(f.client);
 assert.equal(f.sent.length,count);assert.equal(f.state.guilds.g.current.conquestEndTime,null);assert.deepEqual(f.changes,[]);
 f.setFailure(true);await f.flow.poll(f.client);assert.equal(f.state.guilds.g.current.warId,'b31');
});
