// Short-lived memory only; no logs or persisted identifiers. Per isolate,
// not a distributed quota. Reject when the bounded client map is full.
export function createPreviewRateLimiter({limit=30,windowMs=60_000,maxClients=5000,now=Date.now}={}){
  const clients=new Map();
  return key=>{
    const time=now();let current=clients.get(key);
    if(current&&time-current.startedAt>=windowMs){clients.delete(key);current=null;}
    if(!current&&clients.size>=maxClients){for(const [client,entry] of clients)if(time-entry.startedAt>=windowMs)clients.delete(client);if(clients.size>=maxClients)return false;}
    current=current||{startedAt:time,count:0};if(current.count>=limit)return false;current.count++;clients.set(key,current);return true;
  };
}


// One short-lived resource budget shared by the external fetch routes in
// this isolate. A rotating client must still acquire a bounded slot; never
// persist a client address, requested URL or response body.
export function edgeClientKey(request){
 const raw=request.headers.get('CF-Connecting-IP')||'';
 return /^[0-9a-fA-F:.]{1,64}$/.test(raw)?raw:'unknown-client';
}
export function createExternalFetchBudget({totalLimit=180,maxConcurrent=12,windowMs=60_000,now=Date.now}={}){
 const allowTotal=createPreviewRateLimiter({limit:totalLimit,windowMs,maxClients:1,now});
 let active=0;
 return ()=>{
  if(active>=maxConcurrent)return {retryAfter:1};
  if(!allowTotal('all'))return {retryAfter:Math.ceil(windowMs/1000)};
  active++;let released=false;
  return {release(){if(!released){released=true;active--;}}};
 };
}
export const externalFetchSlot=createExternalFetchBudget();
export function sameSiteAction(request){
 const target=new URL(request.url),origin=request.headers.get('Origin'),site=request.headers.get('Sec-Fetch-Site');
 return (!origin||origin===target.origin)&&(!site||site==='same-origin'||site==='none');
}
