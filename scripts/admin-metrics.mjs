// Convert aggregate provider observations into bounded dashboard rows.
// No provider credentials, account identifiers, or user records are inputs.
const gb=n=>Number.isFinite(n)&&n>=0?(n/1e9).toFixed(n<1e9?3:2)+' GB':null;
const count=n=>Number.isSafeInteger(n)&&n>=0?n.toLocaleString('en-GB'):null;
const bounded=n=>Number.isSafeInteger(n)&&n>=0;
function issue(id,title,service,time,severity,explanation,action){return {id,title,service,time,severity,explanation,action};}
export function buildAdminMetrics({previous,cloudflare,github,now=new Date().toISOString()}){
 const services=structuredClone(previous.services),messages=previous.messages.filter(m=>!['r2','d1','github'].includes(m.service)&&m.id!=='billing-availability');
 const cf=cloudflare?.r2;
 if(cf&&bounded(cf.storageBytes)&&bounded(cf.classA)&&bounded(cf.classB)){
  const ratio=Math.max(cf.storageBytes/1e10,cf.classA/1e6,cf.classB/1e7);
  const status=ratio>=1?'action-needed':ratio>=.7?'watch':'healthy';
  services.r2={status,asOf:cloudflare.observedAt,metrics:{storage:gb(cf.storageBytes)+' · latest daily peak',storageAllowance:'10 GB-month (published Standard free tier)',classA:count(cf.classA)+' / 1,000,000 this month',classB:count(cf.classB)+' / 10,000,000 this month',overage:ratio>=1?'Potential excess · actual bill unavailable':'None indicated by measured usage; invoice unavailable',reset:'Monthly usage: 1st of next month'}};
  if(ratio>=.7)messages.push(issue('r2-usage-threshold','R2 usage needs review','r2',now,ratio>=1?'warning':'information','One or more measured R2 usage figures have reached the published free-tier watch threshold. Current size is not monthly GB-hours and does not prove a charge.','Check the Cloudflare billing dashboard before making any changes.'));
 }else{
  services.r2={...services.r2,status:services.r2.status==='action-needed'?'action-needed':'watch'};
  messages.push(...previous.messages.filter(m=>m.service==='r2'&&!m.id.endsWith('-metrics-unavailable')));
  messages.push(issue('r2-metrics-unavailable','R2 metrics unavailable','r2',now,'information','The latest aggregate storage or operation counts could not be confirmed. Any shown figures are last observed.','Check again later.'));
 }
 const d=cloudflare?.d1;
 if(d&&bounded(d.databaseBytes)&&bounded(d.rowsRead)&&bounded(d.rowsWritten)){
  const ratio=Math.max(d.databaseBytes/5e8,d.rowsRead/5e6,d.rowsWritten/1e5);
  services.d1={status:ratio>=1?'action-needed':'watch',asOf:cloudflare.observedAt,metrics:{database:d.databaseBytes<1e6?(d.databaseBytes/1e3).toFixed(1)+' KB · latest daily peak':gb(d.databaseBytes)+' · latest daily peak',databaseLimit:'Unavailable (published Free plan: 500 MB/database)',accountLimit:'Unavailable (published Free plan: 5 GB/account)',reads:count(d.rowsRead)+' recorded today · actual allowance unavailable',writes:count(d.rowsWritten)+' recorded today · actual allowance unavailable',overage:'Unavailable',reset:'Daily free usage: 00:00 UTC, if Free plan'}};
  if(ratio>=.7)messages.push(issue('d1-usage-threshold','D1 usage needs review','d1',now,ratio>=1?'warning':'information','A measured D1 usage figure is approaching or beyond the published Free-plan threshold. The actual account entitlement is unavailable.','Review the current D1 plan and usage before enabling capacity.'));
 }else{
  services.d1={...services.d1,status:services.d1.status==='action-needed'?'action-needed':'watch'};
  messages.push(...previous.messages.filter(m=>m.service==='d1'&&!m.id.endsWith('-metrics-unavailable')));
  messages.push(issue('d1-metrics-unavailable','D1 metrics unavailable','d1',now,'information','The latest aggregate D1 data could not be verified. Any shown figures are last observed.','Check again later.'));
 }
 if(github?.repository){
  const g=github,repo=g.repository,net=Array.isArray(g.billing)&&g.billing.every(x=>Number.isFinite(x.net))?g.billing.reduce((a,x)=>a+x.net,0):null;
  const cacheLimit=Number.isFinite(g.cacheLimit?.limit)?g.cacheLimit.limit:null;
  const actionCount=Array.isArray(g.billing)&&g.billing.length?g.billing.filter(x=>x.unit==='minutes').reduce((a,x)=>a+(Number.isFinite(x.quantity)?x.quantity:0),0):null;
  const rate=g.rate&&bounded(g.rate.remaining)&&bounded(g.rate.limit)?count(g.rate.remaining)+' / '+count(g.rate.limit)+' remaining':null;
  services.github={status:repo.disabled||repo.archived?'action-needed':(!g.billing||!g.cacheLimit||g.cache?.bytes>=7e9||g.artifacts>=1e9)?'watch':'healthy',asOf:g.observedAt,metrics:{
   repository:repo.disabled?'Disabled':repo.archived?'Archived':(repo.private?'Private':'Public')+' · API reachable',
   actions:actionCount===null?(repo.private?'Unavailable':'Actual usage / allowance unavailable; standard public runners free'):count(Math.round(actionCount))+' metered minutes · allowance unavailable',
   artifacts:bounded(g.artifacts)?gb(g.artifacts)+' retained · actual allowance unavailable':null,
   cache:bounded(g.cache?.bytes)?gb(g.cache.bytes)+(cacheLimit!==null?' / '+cacheLimit+' GB configured':' · actual limit unavailable'):null,
   rateLimit:rate,overage:net===null?'Unavailable · billing API not authorised':'Actions net metered spend: USD '+net.toFixed(2)+' (not necessarily overage)',reset:null}};
  if(g.artifacts>=1e9||g.cache?.bytes>=7e9)messages.push(issue('github-storage-watch','GitHub retained build storage','github',now,'warning','Retained build artifacts and cache occupy substantial storage. Actual account billing and storage entitlement may differ from repository usage.','Review usage and retention before enabling paid capacity. No artifacts have been deleted.'));
  if(repo.disabled||repo.archived)messages.push(issue('github-repository-restriction','GitHub repository needs attention','github',now,'critical','The repository is archived or disabled.','Review repository settings.'));
  if(g.rate?.limit>0&&g.rate.remaining/g.rate.limit<=.1)messages.push(issue('github-api-rate-limit','GitHub API rate limit','github',now,'warning','The API has less than ten percent of its current request allowance remaining.','Wait for the API allowance to reset.'));
  if(net!==null&&net>0)messages.push(issue('github-metered-spend','GitHub reported metered spend','github',now,'warning','The billing endpoint reported nonzero net Actions spend. This does not establish an overage or final invoice.','Review the provider billing dashboard.'));
 }else{
  services.github={...services.github,status:services.github.status==='action-needed'?'action-needed':'watch'};
  messages.push(...previous.messages.filter(m=>m.service==='github'&&!m.id.endsWith('-metrics-unavailable')));
  messages.push(issue('github-metrics-unavailable','GitHub metrics unavailable','github',now,'information','The latest repository and usage figures could not be checked. Any shown figures are last observed.','Check again later.'));
 }
 messages.push(issue('billing-availability','Some billing figures unavailable','ringbound',now,'information','Provider billing or plan entitlement APIs are not authorised for all services. The estimated total and any overage cannot be verified.','Check provider billing dashboards when convenient.'));
 const netText=services.github.metrics.overage?.startsWith('Actions net metered spend:')?services.github.metrics.overage:null;
 return {schema:1,updatedAt:now,services,messages,users:previous.users,costs:{
  estimated:'Total unavailable'+(services.r2.status==='healthy'&&cf?' · R2 estimated £0 for observed usage':''),
  charged:netText||'Unavailable – billing access incomplete',
  overage:'Amount unavailable; no confirmed overage',reset:'R2: monthly · Supabase: last known expected reset shown above'}};
}
