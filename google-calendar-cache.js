// A provider cache, not notebook content or a recovery backup. It is scoped
// to the authenticated Unbound + Google accounts and precise year boundaries.
// Google's sync cursor is advanced only after every page succeeds.
export const calendarFields='nextPageToken,nextSyncToken,items(id,status,summary,start,end,location,description,etag,recurringEventId,reminders,eventType,birthdayProperties,extendedProperties/private)';
const maxAge=7*24*60*60*1000,maxWindows=24,maxBytes=8*1024*1024;
const fields=['id','status','summary','start','end','location','description','etag','recurringEventId','reminders','eventType','birthdayProperties','extendedProperties'];
const validEvent=e=>e&&typeof e.id==='string'&&e.id&&e.start&&e.end&&e.status!=='cancelled';
function project(e){return Object.fromEntries(fields.filter(k=>Object.hasOwn(e,k)).map(k=>[k,structuredClone(e[k])]));}
export function calendarWindowKey(scope,account,calendar,year){
 return JSON.stringify([1,scope,account,calendar,year,new Date(year,0,1).toISOString(),new Date(year+1,0,1).toISOString()]);
}
function usable(record,key,now){
 return record?.key===key&&typeof record.syncToken==='string'&&!!record.syncToken&&Number.isFinite(record.startedAt)&&now-record.startedAt>=0&&now-record.startedAt<maxAge&&
  Array.isArray(record.records)&&record.records.length<=20000&&record.records.every(validEvent)&&new Set(record.records.map(e=>e.id)).size===record.records.length;
}
let database;
function openDB(){
 if(!globalThis.indexedDB)return Promise.reject(Error('Browser cache unavailable'));
 if(!database)database=new Promise((resolve,reject)=>{
  const r=indexedDB.open('unbound-google-calendar-cache',1);
  r.onupgradeneeded=()=>{const store=r.result.createObjectStore('windows',{keyPath:'key'});store.createIndex('scope','scope');};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 }).catch(error=>{database=null;throw error;});
 return database;
}
async function getWindow(key){
 const db=await openDB();
 return new Promise((resolve,reject)=>{const r=db.transaction('windows').objectStore('windows').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
}
async function writeWindow(record){
 if(new TextEncoder().encode(JSON.stringify(record)).length>maxBytes)return;
 const db=await openDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('windows','readwrite'),store=tx.objectStore('windows');
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  const r=store.index('scope').getAll(record.scope);
  r.onsuccess=()=>{
   const rows=r.result,prior=rows.find(x=>x.key===record.key);
   if(prior?.startedAt>record.startedAt)return; // a later tab already saved
   store.put(record);
   const others=rows.filter(x=>x.key!==record.key).sort((a,b)=>b.startedAt-a.startedAt);
   // Bounded by actual bytes as well as number of years/calendars.
   let total=new TextEncoder().encode(JSON.stringify(record)).length;
   for(let i=0;i<others.length;i++){
    const size=new TextEncoder().encode(JSON.stringify(others[i])).length;
    total+=size;
    if(i>=maxWindows-1||record.startedAt-others[i].startedAt>maxAge||total>maxBytes)store.delete(others[i].key);
   }
  };
 });
}
async function removeWindow(key){
 const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction('windows','readwrite');tx.objectStore('windows').delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
}
async function clearScope(scope){
 if(!scope)return;
 const db=await openDB();return new Promise((resolve,reject)=>{
  const tx=db.transaction('windows','readwrite'),store=tx.objectStore('windows');
  const r=store.index('scope').getAllKeys(scope);r.onsuccess=()=>{for(const key of r.result)store.delete(key);};
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
 });
}
export const calendarCacheStorage={get:getWindow,put:writeWindow,remove:removeWindow,clear:clearScope};
export function createCalendarWindows({storage=calendarCacheStorage,now=Date.now}={}){
 const windows=new Map(),flights=new Map(),lastChecked=new Map();let epoch=0,dirtyGeneration=0;
 async function read({scope='',account,calendar,year,api,active=()=>true,force=false,coalesceMs=0}){
  if(!account||!calendar||!Number.isInteger(year)||year<1900||year>2200)throw Error('Calendar connection or date is unavailable.');
  const key=calendarWindowKey(scope,account,calendar,year),generation=epoch,dirtyAtStart=dirtyGeneration,startedAt=now();
  const valid=()=>epoch===generation&&dirtyAtStart===dirtyGeneration&&active();
  const check=()=>{if(!valid())throw Error('Calendar connection changed. Refresh events again.');};
  check();
  if(flights.has(key))return structuredClone(await flights.get(key));
  const recent=windows.get(key),checked=lastChecked.get(key);
  // Only an immediately preceding authenticated response in this process may
  // suppress duplicate foreground/timer checks. A disk cache never does.
  if(!force&&coalesceMs>0&&usable(recent,key,startedAt)&&checked!==undefined&&startedAt-checked>=0&&startedAt-checked<coalesceMs)return structuredClone(recent.records);
  const run=async()=>{
   let prior=force?null:windows.get(key);
   if(!usable(prior,key,startedAt)&&scope&&!force)try{prior=await storage.get(key);}catch{}
   check();if(!usable(prior,key,startedAt))prior=null;
   const request=async prior=>{
    const incremental=!!prior;
    const params=incremental?new URLSearchParams({syncToken:prior.syncToken}):new URLSearchParams({timeMin:new Date(year,0,1).toISOString(),timeMax:new Date(year+1,0,1).toISOString()});
    params.set('singleEvents','true');params.set('maxResults','2500');params.set('fields',calendarFields);
    const records=new Map(incremental?prior.records.map(e=>[e.id,e]):[]),seen=new Set(),cancelled=new Set();
    let token='',nextSync='';
    do{
     check();
     if(token)params.set('pageToken',token);else params.delete('pageToken');
     const response=await api('calendars/'+encodeURIComponent(calendar)+'/events?'+params,{fresh:true});check();
     if(!response||response.items!==undefined&&!Array.isArray(response.items))throw Error('Invalid Google Calendar response.');
     for(const event of response.items||[]){
      if(!event?.id)throw Error('Invalid Google Calendar event.');
      if(event.status==='cancelled'){cancelled.add(event.id);records.delete(event.id);}
      else if(validEvent(event))records.set(event.id,project(event));
      else throw Error('Incomplete Google Calendar event. Refresh events again.');
     }
     token=response.nextPageToken||'';nextSync=response.nextSyncToken||'';
     if(token){if(seen.has(token))throw Error('Google Calendar pagination repeated. Refresh events again.');seen.add(token);}
    }while(token);
    // A provider can cancel a recurring parent without returning every expanded occurrence.
    // Cancel by exact provider ID (never title); an instance cancellation alone preserves siblings.
    for(const [id,event] of records)if(cancelled.has(id)||cancelled.has(event.recurringEventId))records.delete(id);
    return {key,scope,startedAt,syncToken:nextSync,records:[...records.values()]};
   };
   let result;
   try{result=await request(prior);}
   catch(error){
    if(error.status!==410||!prior)throw error;
    windows.delete(key);if(scope)try{await storage.remove(key);}catch{}check();
    prior=null;result=await request(null); // expired cursor: replace, never merge old events
   }
   if(prior&&!result.syncToken){windows.delete(key);if(scope)try{await storage.remove(key);}catch{}check();result=await request(null);}
   check();
   if(usable(result,key,now())){
    windows.set(key,result);if(dirtyAtStart===dirtyGeneration)lastChecked.set(key,now());
    while(windows.size>maxWindows){const oldest=windows.keys().next().value;windows.delete(oldest);lastChecked.delete(oldest);}
    if(scope)try{await storage.put(result);}catch{/* quota/eviction: current response is still valid */}
   }else{windows.delete(key);if(scope)try{await storage.remove(key);}catch{}}
   check();return result.records;
  };
  const pending=run();flights.set(key,pending);
  try{return structuredClone(await pending);}finally{if(flights.get(key)===pending)flights.delete(key);}
 }
 function clear(scope=''){epoch++;windows.clear();flights.clear();lastChecked.clear();if(scope)return storage.clear(scope).catch(()=>{});}
 return {read,clear,markDirty(){dirtyGeneration++;lastChecked.clear();flights.clear();}};
}
