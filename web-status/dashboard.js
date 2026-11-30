const headline = document.getElementById('headline');
const summary = document.getElementById('summary');
const expandedComponents = new Set();
const indicator = document.getElementById('indicator');
let busy = false;
const incidents = document.getElementById('incidents');
const recovered = document.getElementById('recovered-incidents');
const monitorHealth = document.getElementById('monitor-health');
const pageTabs = [...document.querySelectorAll('[data-page]')];
function selectPage(tab) {
  for (const item of pageTabs) { const selected = item === tab; item.setAttribute('aria-selected', String(selected)); item.tabIndex = selected ? 0 : -1; document.getElementById(item.dataset.page + '-panel').hidden = !selected; }
}
pageTabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>selectPage(tab));
  tab.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=pageTabs[event.key==='Home'?0:event.key==='End'?pageTabs.length-1:(index+1)%pageTabs.length];selectPage(next);next.focus();}});
});
function renderIncidents(data) {
  incidents.classList.remove('stale');
  incidents.replaceChildren(); recovered.replaceChildren();
  const entries = [...(data.incidents || [])].sort((a,b) => (a.severity === 'critical' ? 0 : 1) - (b.severity === 'critical' ? 0 : 1) || b.firstSeen - a.firstSeen);
  const openCount = entries.filter(item=>item.status !== 'recovered').length;
  document.getElementById('attention-count').textContent = openCount ? `(${openCount})` : '';
  const critical = entries.some(item=>item.status !== 'recovered' && item.severity === 'critical');
  document.getElementById('developer-tab').classList.toggle('has-alert',openCount>0);
  document.getElementById('developer-tab').classList.toggle('has-critical',critical);
  for (const item of entries) {
    const card = document.createElement('article');
    card.className = 'incident ' + (item.status === 'recovered' ? 'recovered' : item.severity === 'critical' ? 'critical' : 'warning');
    const title = document.createElement('h3'), action = document.createElement('p'), timing = document.createElement('p');
    title.textContent = `${item.status === 'recovered' ? 'Recovered' : item.severity === 'critical' ? 'Critical' : 'Warning'} · ${item.title}`;
    action.textContent = item.action;
    timing.className = 'incident-time';
    timing.textContent = `First seen ${new Date(item.firstSeen * 1000).toLocaleString('en-GB')} · ${item.status === 'recovered' ? 'Recovered' : 'Last observed'} ${new Date((item.recoveredAt || item.lastSeen) * 1000).toLocaleString('en-GB')}${item.peakCount > 1 ? ` · Peak count in a reporting window: ${item.peakCount}` : ''}`;
    card.append(title, action, timing); (item.status === 'recovered' ? recovered : incidents).append(card);
  }
  if (!incidents.children.length) incidents.textContent = data.state !== 'fresh' ? 'Current incident status is unknown until reporting resumes.' : !data.snapshot?.signals ? 'The bot publisher has not supplied detailed incident signals yet.' : 'No active incidents reported.';
  if (!recovered.children.length) recovered.textContent = 'No recovered incidents recorded yet.';
  const monitor = data.monitor;
  const stale = !monitor?.lastRun || (data.serverTime || Date.now()/1000) - monitor.lastRun > 180;
  monitorHealth.className = stale || ['failed','not_configured','storage_error'].includes(monitor?.delivery) ? 'monitor-warning' : '';
  monitorHealth.textContent = stale ? 'Independent monitoring is not running or has not checked in recently. Outage alerts may not be delivered.'
    : monitor.delivery === 'failed' ? 'Developer alert delivery failed. The monitor will retry.'
    : monitor.delivery === 'not_configured' ? 'Independent monitoring is running, but developer alerts are not enabled.'
    : `Independent monitor checked ${new Date(monitor.lastRun * 1000).toLocaleTimeString('en-GB')}${monitor.route === 'email_accepted' ? ' · Last alert accepted by the email system (inbox delivery not confirmed).' : ' · Developer alerts enabled.'}`;
}
const historyRows = document.getElementById('history-rows');
const historyDetail = document.getElementById('history-detail');
const labels = ['No data', 'Operational', 'Planned release', 'Maintenance / attention', 'Errors recorded', 'Missing updates', 'Unavailable'];
let historyPeriod = 'hours';
let latestHistory = null;
function renderHistory(data) {
  latestHistory = data;
  const daily = historyPeriod === 'days';
  const source = daily ? data.overallHistory || {} : data.history || {};
  const count = daily ? 90 : 24, step = daily ? 86400000 : 3600000;
  const names = new Set(['Overall service']);
  const snapshotFields = data.snapshot?.fields || [];
  const componentFields = snapshotFields.filter(field=>!field.inline&&!field.name.startsWith('Recent health'));
  for (const field of componentFields) names.add(field.name);
  if (!daily) for (const bucket of Object.values(source)) for (const name of Object.keys(bucket.services || {})) names.add(name);
  const end = new Date((data.serverTime || Date.now()/1000)*1000);
  end.setUTCMinutes(0,0,0); if (daily) end.setUTCHours(0);
  const format = at => new Intl.DateTimeFormat('en-GB', {timeZone:'UTC',day:'numeric',month:'short',...(daily?{}:{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}).format(at);
  historyRows.replaceChildren();
  historyDetail.textContent = daily ? 'One bar per day · Overall service only · UTC. Scroll sideways on smaller screens.' : 'One bar per hour · All services · UTC. Select a bar for details.';
  for (const name of names) {
    const row = document.createElement('section'); row.className='history-row';
    const disclosure=document.createElement('details');disclosure.className='component-details';disclosure.dataset.component=name;
    disclosure.open=expandedComponents.has(name);
    const toggle=document.createElement('summary');
    const toggleName=document.createElement('span');toggleName.textContent=name;
    const hint=document.createElement('span');hint.className='component-hint';hint.textContent='Current details';toggle.append(toggleName,hint);
    const body=document.createElement('div');body.className='component-body';body.classList.toggle('stale',data.state!=='fresh');
    const matching=name==='Overall service'?snapshotFields.filter(field=>field.inline||field.name.startsWith('Recent health')):snapshotFields.filter(field=>field.name===name);
    for(const field of matching){const section=document.createElement('section');const value=document.createElement('p');value.textContent=field.value;if(name==='Overall service'){const label=document.createElement('h4');label.textContent=field.name;section.append(label);}section.append(value);body.append(section);}
    if(!matching.length)body.textContent='No current details available.';
    disclosure.append(toggle,body);
    disclosure.addEventListener('toggle',()=>{if(!disclosure.isConnected)return;if(disclosure.open)expandedComponents.add(name);else expandedComponents.delete(name);});
    row.append(disclosure);
    if(daily&&name!=='Overall service'){historyRows.append(row);continue;}
    const caption=document.createElement('p'); caption.className='history-counts';
    const viewport=document.createElement('div');viewport.className='history-scroll';
    const track=document.createElement('div');track.className=daily?'history-track daily':'history-track';
    const bars=document.createElement('div');bars.className='bars';bars.style.gridTemplateColumns=`repeat(${count},minmax(0,1fr))`;
    bars.setAttribute('aria-label',`${name}: ${daily?'90 days':'24 hours'}, oldest to newest`);
    const detail=document.createElement('p');detail.className='history-selection';detail.setAttribute('aria-live','polite');
    detail.textContent='Select a bar to see what happened.';
    let recorded=0,issues=0,gaps=0;
    for(let offset=count-1;offset>=0;offset--){
      const at=new Date(end.getTime()-offset*step), iso=at.toISOString().replace('.000Z','Z');
      const bucket=source[daily?iso.slice(0,10):iso], observed=bucket?.services?.[name]||0;
      const seconds=Object.entries(bucket?.seconds?.[name]||{}).filter(([,value])=>value>0);
      const measured=seconds.reduce((sum,[,value])=>sum+value,0);
      const gap=Boolean(bucket?.gap)||seconds.some(([status])=>Number(status)===5);
      const dominant=measured?Number([...seconds].sort((a,b)=>b[1]-a[1]||Number(b[0])-Number(a[0]))[0][0]):gap?Math.max(observed,5):observed;
      const liveText=name==='Overall service'?data.snapshot?.summary:data.snapshot?.fields?.find(field=>field.name===name)?.value;
      let liveLevel=liveText?.includes('🔴')?6:liveText?.includes('🟣')?4:liveText?.includes('🟡')?3:0;
      if(data.state==='stale')liveLevel=5;
      else if(data.snapshot?.connected===false)liveLevel=6;
      else if(name==='Overall service')for(const incident of data.incidents||[])if(incident.status!=='recovered')liveLevel=Math.max(liveLevel,incident.severity==='critical'?4:3);
      const active=offset===0&&liveLevel>=3;
      const level=active?liveLevel:dominant;
      if(observed)recorded++;if(observed>=3)issues++;if(gap)gaps++;
      const when=daily?format(at):`${format(at)}–${new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(at.getTime()+step))}`;
      const duration=value=>value<60?`${value}s`:`${Math.floor(value/60)}m${value%60?' '+value%60+'s':''}`;
      const explanation=measured?`Most measured time: ${labels[dominant]}. ${seconds.map(([status,value])=>`${labels[Number(status)]}: ${duration(value)} (${Math.round(value/measured*100)}%)`).join(' · ')}. Measured: ${duration(measured)}; unmeasured time is not counted as uptime.`:!observed&&!gap?'No status was recorded for this service in this period.':'Legacy history: duration data is unavailable. Historical color uses the worst recorded status.';
      const description=`${when} UTC${offset===0?' · In progress':''} — ${labels[level]}. ${active?'Active issue takes priority over the historical color. ':''}${explanation}${gap?' Missing updates do not confirm the bot was offline.':''}${observed>=3?' Worst received status: '+labels[observed]+'.':''}`;
      const bar=document.createElement('button');bar.type='button';bar.className=`bar level-${level}${gap?' has-gap':''}`;
      bar.title=description;bar.setAttribute('aria-label',description);bar.setAttribute('aria-pressed','false');bar.tabIndex=offset===0?0:-1;
      const select=()=>{for(const sibling of bars.children){sibling.setAttribute('aria-pressed','false');sibling.tabIndex=-1;}bar.setAttribute('aria-pressed','true');bar.tabIndex=0;detail.textContent=description;};
      bar.addEventListener('click',select);bar.addEventListener('focus',select);
      bar.addEventListener('keydown',event=>{const next=event.key==='ArrowLeft'?bar.previousElementSibling:event.key==='ArrowRight'?bar.nextElementSibling:event.key==='Home'?bars.firstElementChild:event.key==='End'?bars.lastElementChild:null;if(next){event.preventDefault();next.focus();}});
      bars.append(bar);
    }
    const unit=daily?'days':'hours';caption.textContent=`${recorded} of ${count} ${unit} have reports · ${issues} with warnings or errors · ${gaps} with missing updates`;
    const axis=document.createElement('div');axis.className='history-axis';
    for(const offset of [count-1,Math.floor((count-1)/2),0]){const label=document.createElement('span');label.textContent=offset===0?(daily?'Today · in progress':'Current hour · in progress'):format(new Date(end.getTime()-offset*step));axis.append(label);}
    track.append(bars,axis);viewport.append(track);row.append(caption,viewport,detail);historyRows.append(row);
    if(daily)viewport.scrollLeft=viewport.scrollWidth;
  }
}
for (const control of document.querySelectorAll('[data-history-period]')) control.addEventListener('click',()=>{
  historyPeriod=control.dataset.historyPeriod;
  for(const other of document.querySelectorAll('[data-history-period]'))other.setAttribute('aria-pressed',String(other===control));
  if(latestHistory)renderHistory(latestHistory);
});
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    const response = await fetch('api.php', {cache: 'no-store', signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Unavailable');
    const data = await response.json();
    renderIncidents(data);
    // Preserve keyboard focus while a visitor inspects a history bar.
    if (!historyRows.contains(document.activeElement)) renderHistory(data);
    historyRows.classList.remove('stale');
    if (data.state === 'waiting') {
      headline.textContent = 'Waiting for the first update';
      summary.textContent = 'The dashboard is ready. The bot has not sent a status update yet.';
      indicator.style.background = '#efbc66';
      document.getElementById('updated').textContent = 'No updates received yet';

      return;
    }
    const stale = data.state !== 'fresh';
    const snapshot = data.snapshot;
    headline.textContent = stale ? 'Bot unreachable' : snapshot.connected ? 'Bot connected to Discord' : 'Disconnected from Discord';
    summary.textContent = stale ? 'No updates received for over 60 seconds. The data below shows the last known status.' : snapshot.summary;
    indicator.style.background = stale ? '#e77474' : '#' + snapshot.color.toString(16).padStart(6, '0');
    document.getElementById('updated').textContent = 'Last update: ' + new Date(data.receivedAt * 1000).toLocaleString('en-GB');
  } catch {
    headline.textContent = 'Status currently unavailable';
    summary.textContent = 'The dashboard cannot retrieve current data. Any data shown is outdated. We will retry automatically.';
    indicator.style.background = '#efbc66';

    historyRows.classList.add('stale');
    historyDetail.textContent = 'History could not be refreshed. Displayed observations may be outdated.';
    monitorHealth.textContent = 'Monitoring status unavailable. Displayed incidents may be outdated.';
    monitorHealth.className = 'monitor-warning';
    incidents.classList.add('stale');
  } finally { busy = false; }
}
document.getElementById('refresh').addEventListener('click', refresh);
setInterval(refresh, 15000);
void refresh();
