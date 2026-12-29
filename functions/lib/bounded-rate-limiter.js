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
