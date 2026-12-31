// No developer data is stored on this device, in the service worker, or bundled.
export const ownerProgressOrigin='https://unbound-development.pages.dev';
const labels={passed:'Passed',testing:'Testing',pending:'To do',blocked:'Blocked'};
export function progressCounts(items){
 const totals={passed:0,testing:0,pending:0,blocked:0};
 for(const item of items)if(Object.hasOwn(totals,item.status))totals[item.status]++;
 const total=Object.values(totals).reduce((a,b)=>a+b,0);
 return {...totals,total,percent:total?Math.round(totals.passed/total*100):0};
}
export const ownerProgressIcon='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18M5 16v-5m5 5V7m5 9V4m5 12V9"/><path d="m4 5 4 2 5-4"/></svg>';
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const services={r2:'Cloudflare R2',d1:'Cloudflare D1',supabase:'Supabase',github:'GitHub',google:'Google',ringbound:'Ringbound',backup:'Backups',notifications:'Notifications'};
const metricNames={storage:'Storage used',storageAllowance:'Free allowance',classA:'Class A operations',classB:'Class B operations',overage:'Overage',reset:'Usage reset',database:'Database size',databaseLimit:'Database limit',accountLimit:'Account limit',reads:'Rows read today',writes:'Rows written today',egress:'Data transfer',restriction:'Restriction',repository:'Repository / API',actions:'Actions minutes',artifacts:'Artifact storage',cache:'Cache storage',rateLimit:'API rate limit'};
const serviceMetrics={r2:['storage','storageAllowance','classA','classB','overage','reset'],d1:['database','databaseLimit','accountLimit','reads','writes','overage','reset'],supabase:['database','storage','egress','restriction','overage','reset'],github:['repository','actions','artifacts','cache','rateLimit','overage','reset']};
const statusLabels={healthy:'Healthy',watch:'Watch','action-needed':'Action needed',unavailable:'Unavailable'};
// A status describes verified observations, not an invoice. Keep the reason
// in the expandable service row, with no extra banner or popup.
export function serviceStatusExplanation(key,service,stale=false){
 const status=service?.status,metrics=service?.metrics||{};
 const unknown=value=>value==null||/unavailable|not verified|not authorised/i.test(String(value));
 if(stale&&status==='healthy')return 'Watch: the last healthy observation is out of date. Current usage is not verified.';
 if(status==='watch'){
  if(key==='d1'&&(unknown(metrics.databaseLimit)||unknown(metrics.accountLimit)||unknown(metrics.overage)))return 'Watch: '+(unknown(metrics.database)?'current storage usage is unavailable':'storage usage is measured')+', but account limits or billing are not verified. This warning alone does not confirm an overage.';
  if(key==='github'&&(unknown(metrics.overage)||unknown(metrics.actions)))return 'Watch: retained build artifacts and cache can accumulate. Account billing or allowances are not verified. This warning alone does not confirm an extra charge.';
  return 'Watch: review the usage and limits below. This status alone does not establish an extra charge.';
 }
 if(status==='action-needed')return 'Action needed: review the restriction or messages below; this does not by itself confirm a charge.';
 if(!status||status==='unavailable')return 'Current provider information is unavailable. This is not a confirmed failure or overage.';
 return '';
}
const show=v=>v===null||v===undefined?'Unavailable':String(v);
const formatTime=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Unavailable';
const fresh=(stamp,now,window)=>Number.isFinite(Date.parse(stamp))&&Date.parse(stamp)<=now+300000&&now-Date.parse(stamp)<=window;
function row(label,value){const line=node('div','admin-line');line.append(node('span','',label),node('strong','',show(value)));return line;}
export function adminCounts(data,now=Date.now()){
 const u=data?.admin?.users||{},verified=fresh(data?.verifiedAdminAt,now,300000),heartbeat=fresh(u.heartbeatAt,now,300000);
 return {active:heartbeat&&Number.isSafeInteger(u.active)?u.active:verified?'1 verified admin · total unavailable':'Unavailable',registered:Number.isSafeInteger(u.registered)?u.registered:'Unavailable',sessions:heartbeat&&Number.isSafeInteger(u.sessions)?u.sessions:'Unavailable'};
}
// Keep the launch checklist and operations in the same private dashboard.
// Section state lives only in memory for the verified owner session.
const sectionIcons={
 launch:'M3 18h18M5 14v-4m5 4V6m5 8V3m5 11V8',
 users:'M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 20v-2a8 8 0 0 1 16 0v2M19 5a3 3 0 0 1 0 6',
 infrastructure:'M3 5h18v5H3zM3 14h18v5H3zM6 7.5h.1M6 16.5h.1M10 7.5h8M10 16.5h8',
 costs:'M4 7h16v12H4zM6 7V5h12v2M4 11h16M15 15h3'
};
function sectionIcon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('class','admin-section-icon');
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',sectionIcons[key]);svg.append(path);return svg;
}
function sectionCard(ui,key,title,preview){
 const detail=node('details','admin-card admin-section');detail.dataset.adminSection=key;
 const summary=node('summary','admin-section-heading');summary.dataset.adminFocus='section-'+key;
 const heading=node('span','admin-section-title');heading.append(sectionIcon(key),node('strong','',title));
 summary.append(heading);
 if(preview!==undefined)summary.append(node('span','admin-section-preview',preview));
 else summary.classList.add('admin-section-heading-simple');
 summary.append(node('span','admin-chevron'));
 detail.append(summary);detail.open=ui.openSections?.has(key)??true;
 detail.addEventListener('toggle',()=>{if(!ui.openSections)return;if(detail.open)ui.openSections.add(key);else ui.openSections.delete(key);});return detail;
}
function paintLaunch(root,data,ui){
 const items=Array.isArray(data.items)?data.items:[],counts=progressCounts(items);
 const launch=node('details','owner-progress-hero owner-launch-section');launch.dataset.adminSection='launch';
 const head=node('summary','owner-launch-heading');head.dataset.adminFocus='section-launch';
 const title=node('span','owner-launch-title');title.append(sectionIcon('launch'),node('span','','The road to launch'));
 const score=node('strong','owner-progress-score',counts.total?counts.percent+'%':'Unavailable');head.append(title,score,node('span','admin-chevron'));
 const meter=node('progress','owner-progress-meter');meter.max=Math.max(1,counts.total);meter.value=counts.passed;meter.setAttribute('aria-label','Verified launch checklist progress');
 const caption=node('span','owner-progress-caption',counts.total?counts.passed+' of '+counts.total+' checklist items verified':'Launch checklist temporarily unavailable');head.append(meter,caption);
 const pills=node('span','owner-launch-statuses');
 if(counts.total)for(const [key,label] of [['passed','Passed'],['testing','Testing'],['pending','To do'],['blocked','Blocked']])pills.append(node('span','owner-launch-pill '+key,counts[key]+' '+label));
 head.append(pills);launch.append(head);
 launch.open=ui.openSections?.has('launch')??false;launch.addEventListener('toggle',()=>{if(!ui.openSections)return;if(launch.open)ui.openSections.add('launch');else ui.openSections.delete('launch');});
 const content=node('div','owner-launch-content');
 if(counts.total){
  content.append(node('p','owner-progress-note','Checklist completion, not a guarantee of launch readiness. Real-device and account tests remain separate.'));
  content.append(node('p','owner-progress-meta','Development '+show(data.version)+' · '+show(data.tests)+' verified automated tests · Updated '+formatTime(data.updatedAt)));
  const filter=ui.progressFilter||'all',filters=node('div','owner-progress-filters');
  for(const [key,count,label] of [['all',counts.total,'All'],['passed',counts.passed,'Passed'],['testing',counts.testing,'Testing'],['pending',counts.pending,'To do'],['blocked',counts.blocked,'Blocked']]){
   const button=node('button','owner-progress-filter',label+' '+count);button.type='button';button.dataset.filter=key;button.dataset.adminFocus='filter-'+key;button.setAttribute('aria-pressed',String(filter===key));
   button.addEventListener('click',()=>{ui.progressFilter=key;ui.openSections?.add('launch');paintProgress(root,data,ui);root.querySelector('[data-filter="'+key+'"]')?.focus({preventScroll:true});});filters.append(button);
  }
  content.append(filters);
  for(const category of [...new Set(items.map(i=>i.category))]){
   const visible=items.filter(i=>i.category===category&&(filter==='all'||i.status===filter));if(!visible.length)continue;
   const group=node('section','owner-progress-group');group.append(node('h4','',category));
   for(const item of visible){
    const line=node('div','owner-progress-row'),mark=node('span','owner-progress-mark '+item.status,item.status==='passed'?'✓':item.status==='testing'?'◌':item.status==='blocked'?'!':'○');mark.setAttribute('aria-hidden','true');
    const body=node('div','owner-progress-item');body.append(node('strong','',item.title));if(item.detail)body.append(node('small','',item.detail));line.append(mark,body,node('span','owner-progress-status '+item.status,labels[item.status]||'To do'));group.append(line);
   }
   content.append(group);
  }
  if(filter!=='all'&&!items.some(i=>i.status===filter))content.append(node('p','owner-progress-note','No checks in this category.'));
 }else content.append(node('p','owner-progress-note','The private progress data is temporarily unavailable.'));
 launch.append(content);root.append(launch);
}
export function paintProgress(root,data,ui={read:new Set(),expanded:false,localSync:null,now:Date.now()}){
 const summary=data.admin,counts=adminCounts(data,ui.now);
 const messages=[...(summary?.messages||[]),...(ui.localMessages||[]).filter(local=>!(local.id==='local-cloud-sync'&&summary?.messages.some(m=>m.service==='supabase'&&m.severity==='critical')))],unread=messages.filter(m=>!ui.read.has(m.id+'|'+m.time));
 const oldFocus=root.contains(document.activeElement)?document.activeElement?.dataset.adminFocus:null;
 root.replaceChildren();
 paintLaunch(root,data,ui);
 const activeSummary=typeof counts.active==='number'?counts.active+' active':counts.active.startsWith('1 verified')?'1 verified admin':'Active unavailable';
 const main=sectionCard(ui,'users','Users & attention',activeSummary+' · '+(summary||unread.length?unread.length+' messages':'Messages unavailable'));
 main.append(row('Active users now',counts.active),row('Registered users',counts.registered),row('Current sessions',counts.sessions));
 if(counts.registered==='Unavailable')main.append(node('small','admin-note','One known administrator. Total registered accounts and activity across devices are not yet verified.'));
 const messageButton=node('button','admin-message-toggle');messageButton.type='button';messageButton.dataset.adminFocus='messages';
 messageButton.setAttribute('aria-expanded',String(ui.expanded));messageButton.setAttribute('aria-controls','admin-message-list');
 messageButton.append(node('span','','Messages'),node('strong',unread.some(m=>m.severity==='critical')?'admin-critical':'',summary||unread.length?String(unread.length):'Unavailable'));
 main.append(messageButton);
 const list=node('div','admin-message-list');list.id='admin-message-list';list.hidden=!ui.expanded;
 if(!summary&&!unread.length)list.append(node('p','admin-note','Attention data is unavailable.'));
 else if(!unread.length)list.append(node('p','admin-note','No unread messages.'));
 for(const m of unread){const item=node('article','admin-message');item.append(node('strong','',m.title),node('small','admin-note',services[m.service]+' · '+m.severity+' · '+formatTime(m.time)),node('p','',m.explanation));if(m.action)item.append(node('p','admin-note',m.action));const mark=node('button','admin-mark','Mark as read');mark.type='button';mark.dataset.adminFocus='read-'+m.id;mark.addEventListener('click',()=>{ui.read.add(m.id+'|'+m.time);paintProgress(root,data,ui);root.querySelector('[data-admin-focus="messages"]')?.focus({preventScroll:true});});item.append(mark);list.append(item);}
 messageButton.addEventListener('click',()=>{ui.expanded=!ui.expanded;list.hidden=!ui.expanded;messageButton.setAttribute('aria-expanded',String(ui.expanded));});main.append(list);
 main.append(row('Last successful synchronisation',ui.localSync?.time?formatTime(ui.localSync.time):'Unavailable'));if(ui.localSync?.source)main.append(node('small','admin-note',ui.localSync.source+' on this device; not a guarantee that all cloud data is synchronised.'));
 root.append(main);
 const health=Object.values(summary?.services||{}).map(s=>s.asOf&&!fresh(s.asOf,ui.now,26*3600000)&&s.status==='healthy'?'watch':s.status);
 const infra=sectionCard(ui,'infrastructure','Infrastructure',health.length?health.filter(s=>s==='healthy').length+'/'+health.length+' healthy':'Unavailable');
 for(const [key,keys] of Object.entries(serviceMetrics)){
  const s=summary?.services?.[key];const stale=s?.asOf&&!fresh(s.asOf,ui.now,26*3600000),status=stale&&s.status==='healthy'?'watch':s?.status||'unavailable';
  const detail=node('details','admin-service');const heading=node('summary','admin-service-heading');heading.dataset.adminFocus='service-'+key;
  heading.append(node('span','',services[key]),node('span','admin-service-preview',show(s?.metrics?.[keys[0]])),node('span','admin-state '+status,statusLabels[status]||'Unavailable'));detail.append(heading);
  const reason=serviceStatusExplanation(key,s,stale);if(reason)detail.append(node('p','admin-note admin-service-reason',reason));
  for(const field of keys)detail.append(row(metricNames[field],s?.metrics?.[field]));
  detail.append(node('small','admin-note',(stale?'Last observation (stale): ':'Observed: ')+formatTime(s?.asOf)));
  if(ui.openServices?.has(key))detail.open=true;detail.addEventListener('toggle',()=>{if(!ui.openServices)return;if(detail.open)ui.openServices.add(key);else ui.openServices.delete(key);});infra.append(detail);
 }
 infra.append(node('small','admin-note','Last collection attempt: '+formatTime(summary?.updatedAt)+' · Tap a service for details. Cached observations, not a live invoice.'));root.append(infra);
 const costs=sectionCard(ui,'costs','Costs');costs.append(row('Estimated monthly cost',summary?.costs?.estimated),row('Services generating charges',summary?.costs?.charged),row('Overage charges',summary?.costs?.overage),row('Billing / usage reset',summary?.costs?.reset));root.append(costs);
 if(oldFocus)for(const el of root.querySelectorAll('[data-admin-focus]'))if(el.dataset.adminFocus===oldFocus){el.focus({preventScroll:true});break;}
}
export function createOwnerProgressView({request,active,open,isOpen,close,findButton,localSync=()=>null,localAttention=()=>[],now=Date.now}){
 let authorised='',checked=0,pending=null,generation=0,timer=null,readIdentity='';
 const ui={read:new Set(),expanded:false,openServices:new Set(),openSections:new Set(['infrastructure']),progressFilter:'all',localSync:null,localMessages:[],now:0};
 const hide=()=>{generation++;authorised='';checked=0;pending=null;ui.expanded=false;ui.openServices.clear();ui.openSections=new Set(['infrastructure']);ui.progressFilter='all';ui.localMessages=[];clearInterval(timer);timer=null;const b=findButton();if(b)b.hidden=true;if(isOpen())close();};
 async function check({force=false,display=false}={}){
  const identity=active();
  if(!identity){hide();return;}
  if(authorised&&authorised!==identity){hide();}
  const b=findButton();
  if(b)b.hidden=authorised!==identity;
  if(!force&&authorised===identity&&now()-checked<300000)return;
  if(!force&&now()-checked<60000)return;
  if(pending){await pending; if(display&&isOpen()&&active()===identity)return check({force:true,display:true});return;}
  const g=generation;checked=now();
  pending=(async()=>{
   let data;try{data=await request();}catch{}
   if(g!==generation||active()!==identity)return;
   if(!data?.available){hide();checked=now();return;}
   if(readIdentity!==identity){ui.read.clear();ui.localMessages=[];readIdentity=identity;}authorised=identity;const current=findButton();if(current)current.hidden=false;
   if(isOpen()){
    const root=document.querySelector('[data-owner-progress-content]');
    if(root){ui.localSync=localSync();ui.now=now();const previous=new Map(ui.localMessages.map(m=>[m.id,m.time]));ui.localMessages=localAttention().map(m=>({...m,time:previous.get(m.id)||new Date(ui.now).toISOString()}));const stamp=JSON.stringify([data.updatedAt??null,data.version??null,data.tests??null,data.admin?.updatedAt??null,ui.localSync,ui.localMessages,adminCounts(data,ui.now),Object.values(data.admin?.services||{}).map(s=>!fresh(s.asOf,ui.now,26*3600000))]);if(root.dataset.updatedAt!==stamp||!root.querySelector('.owner-launch-section')){paintProgress(root,data,ui);root.dataset.updatedAt=stamp;}}
   }
  })();
  try{await pending;}finally{if(g===generation)pending=null;}
 }
 async function show(){
  if(!active()||active()!==authorised)return;
  open();await check({force:true,display:true});
  if(isOpen()){clearInterval(timer);timer=setInterval(()=>{if(!isOpen()){clearInterval(timer);timer=null;return;}void check({force:true,display:true});},60000);}
 }
 return {check,show,hide};
}
