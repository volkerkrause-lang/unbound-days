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
const show=v=>v===null||v===undefined?'Unavailable':String(v);
const formatTime=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Unavailable';
const fresh=(stamp,now,window)=>Number.isFinite(Date.parse(stamp))&&Date.parse(stamp)<=now+300000&&now-Date.parse(stamp)<=window;
function row(label,value){const line=node('div','admin-line');line.append(node('span','',label),node('strong','',show(value)));return line;}
export function adminCounts(data,now=Date.now()){
 const u=data?.admin?.users||{},verified=fresh(data?.verifiedAdminAt,now,300000),heartbeat=fresh(u.heartbeatAt,now,300000);
 return {active:heartbeat&&Number.isSafeInteger(u.active)?u.active:verified?'1 verified admin · total unavailable':'Unavailable',registered:Number.isSafeInteger(u.registered)?u.registered:'Unavailable',sessions:heartbeat&&Number.isSafeInteger(u.sessions)?u.sessions:'Unavailable'};
}
export function paintProgress(root,data,ui={read:new Set(),expanded:false,localSync:null,now:Date.now()}){
 const summary=data.admin,counts=adminCounts(data,ui.now);
 const messages=[...(summary?.messages||[]),...(ui.localMessages||[]).filter(local=>!(local.id==='local-cloud-sync'&&summary?.messages.some(m=>m.service==='supabase'&&m.severity==='critical')))],unread=messages.filter(m=>!ui.read.has(m.id+'|'+m.time));
 const oldFocus=root.contains(document.activeElement)?document.activeElement?.dataset.adminFocus:null;
 root.replaceChildren();
 const main=node('section','admin-card');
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
 const infra=node('section','admin-card');infra.append(node('h3','','Infrastructure'));
 for(const [key,keys] of Object.entries(serviceMetrics)){
  const s=summary?.services?.[key];const stale=s?.asOf&&!fresh(s.asOf,ui.now,26*3600000),status=stale&&s.status==='healthy'?'watch':s?.status||'unavailable';
  const detail=node('details','admin-service');const heading=node('summary','admin-service-heading');heading.dataset.adminFocus='service-'+key;
  heading.append(node('span','',services[key]),node('span','admin-service-preview',show(s?.metrics?.[keys[0]])),node('span','admin-state '+status,statusLabels[status]||'Unavailable'));detail.append(heading);
  for(const field of keys)detail.append(row(metricNames[field],s?.metrics?.[field]));
  detail.append(node('small','admin-note',(stale?'Last observation (stale): ':'Observed: ')+formatTime(s?.asOf)));
  if(ui.openServices?.has(key))detail.open=true;detail.addEventListener('toggle',()=>{if(!ui.openServices)return;if(detail.open)ui.openServices.add(key);else ui.openServices.delete(key);});infra.append(detail);
 }
 infra.append(node('small','admin-note','Last collection attempt: '+formatTime(summary?.updatedAt)+' · Cached aggregate observations, not a live invoice.'));root.append(infra);
 const costs=node('section','admin-card');costs.append(node('h3','','Costs'),row('Estimated monthly cost',summary?.costs?.estimated),row('Services generating charges',summary?.costs?.charged),row('Overage charges',summary?.costs?.overage),row('Billing / usage reset',summary?.costs?.reset));root.append(costs);
 if(oldFocus)for(const el of root.querySelectorAll('[data-admin-focus]'))if(el.dataset.adminFocus===oldFocus){el.focus({preventScroll:true});break;}
}
export function createOwnerProgressView({request,active,open,isOpen,close,findButton,localSync=()=>null,localAttention=()=>[],now=Date.now}){
 let authorised='',checked=0,pending=null,generation=0,timer=null,readIdentity='';
 const ui={read:new Set(),expanded:false,openServices:new Set(),localSync:null,localMessages:[],now:0};
 const hide=()=>{generation++;authorised='';checked=0;pending=null;ui.expanded=false;ui.openServices.clear();ui.localMessages=[];clearInterval(timer);timer=null;const b=findButton();if(b)b.hidden=true;if(isOpen())close();};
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
    if(root){ui.localSync=localSync();ui.now=now();const previous=new Map(ui.localMessages.map(m=>[m.id,m.time]));ui.localMessages=localAttention().map(m=>({...m,time:previous.get(m.id)||new Date(ui.now).toISOString()}));const stamp=JSON.stringify([data.admin?.updatedAt??null,ui.localSync,ui.localMessages,adminCounts(data,ui.now),Object.values(data.admin?.services||{}).map(s=>!fresh(s.asOf,ui.now,26*3600000))]);if(root.dataset.updatedAt!==stamp||!root.querySelector('.admin-card')){paintProgress(root,data,ui);root.dataset.updatedAt=stamp;}}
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
