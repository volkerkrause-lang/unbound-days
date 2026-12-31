// A second transactional copy survives a broken localStorage record. Neither
// browser store replaces an off-device backup.
export const validNotebook=s=>s?.version===1&&Array.isArray(s.events)&&Array.isArray(s.tasks)&&Array.isArray(s.notes)&&s.entries&&s.settings&&s.ink;
export function chooseRecovery(local,mirror){
  const a=validNotebook(local)?local:null,b=validNotebook(mirror)?mirror:null;
  if(!a)return b;if(!b)return a;
  const time=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
  const aTime=time(a.savedAt),bTime=time(b.savedAt);
  if(aTime===null)return bTime===null?a:b;
  if(bTime===null)return a;
  return bTime>aTime?b:a;
}
// Startup distinguishes an empty store from an unreadable copy. Normalise
// known legacy omissions in the primary, but never accept explicit bad fields.
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const lists=['tasks','notes','collections','habits','trash','bookmarks','cachedGoogle','googleCalendars'];
const maps=['entries','settings','ink','travel'];
function hydratedNotebook(data,defaults){
 if(!record(data)||data.version!==1||!Array.isArray(data.events))return null;
 if(lists.some(key=>Object.hasOwn(data,key)&&!Array.isArray(data[key]))||
    maps.some(key=>Object.hasOwn(data,key)&&!record(data[key])))return null;
 if(['events','tasks','notes','habits','cachedGoogle'].some(key=>data[key]?.some(row=>!record(row))))return null;
 const settings={...defaults.settings,...data.settings};
 if(['favorites','selectedCalendars'].some(key=>Object.hasOwn(settings,key)&&!Array.isArray(settings[key])))return null;
 return {...defaults,...data,settings};
}
export async function loadNotebookCopies({key,defaults,readLocal,readBackup=readMirror,preserve=writeMirror}){
 let raw=null,primary=null,backup=null,localMissing=false;
 try{
  raw=readLocal(key);
  localMissing=raw===null;
  if(!localMissing)primary=hydratedNotebook(JSON.parse(raw),defaults);
 }catch{/* Check the second store. */}
 let badBackup=false;
 try{
  const saved=await readBackup(key);
  if(saved!==undefined&&saved!==null){backup=validNotebook(saved)?hydratedNotebook(saved,defaults):null;badBackup=!backup;}
 }catch{/* A readable primary is still usable. */}
 const notebook=chooseRecovery(primary,backup);
 const damaged=raw!==null&&!primary?raw:null;
 let archived=false;
 if(notebook===backup&&backup&&damaged!==null){
  // Leave the original in place at startup. If editing later replaces it,
  // keep the unreadable bytes in a separate, account-scoped recovery entry.
  try{await preserve(damaged,key+'-unreadable-startup');archived=true;}catch{}
 }
 return {notebook,damaged,archived,
  needsRecovery:(!notebook&&(!localMissing||badBackup))||(damaged!==null&&!archived)};
}
let database;
function open(){if(!database)database=new Promise((resolve,reject)=>{
  const r=indexedDB.open('unbound-days-recovery',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('copies');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});return database;}
export async function readMirror(key='latest'){if(key==='unbound-days-v1')key='latest';const db=await open();return new Promise((resolve,reject)=>{const r=db.transaction('copies').objectStore('copies').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function writeMirror(data,key='latest',options={}){
 if(key==='unbound-days-v1')key='latest';const db=await open();
 return new Promise((resolve,reject)=>{
  const t=db.transaction('copies','readwrite'),store=t.objectStore('copies');
  let refused=null;
  t.onabort=t.onerror=()=>reject(refused||t.error||Error('Recovery copy failed'));
  const put=()=>{try{store.put(data,key);t.oncomplete=resolve;}catch(error){refused=error;t.abort();}};
  // Flashcard primary pilot uses a transactional stale-copy guard. Legacy
  // recovery callers retain their previous behavior; don't fall back to another
  // primary if a newer locally durable notebook was observed.
  if(Object.hasOwn(options,'expectedNotebookJSON')){
   const expected=options.expectedNotebookJSON,read=store.get(key);
   read.onsuccess=()=>{
    try{
     const current=read.result==null?null:JSON.stringify(read.result);
     if(current!==expected){refused=Object.assign(Error('A saved notebook changed during recovery. No restore applied.'),{code:'newer_local_notebook'});t.abort();return;}
     put();
    }catch(error){refused=error;t.abort();}
   };
  }else if(Object.hasOwn(options,'notNewerThan')){
   const read=store.get(key);
   read.onsuccess=()=>{
    if((Date.parse(read.result?.savedAt)||0)>(Date.parse(options.notNewerThan)||0)){
     refused=Object.assign(Error('A newer notebook exists on this device'),{code:'newer_local_notebook'});
     t.abort();return;
    }
    put();
   };
  }else if(Object.hasOwn(options,'expectedHistoryRevision')){
   const read=store.get(key);
   read.onsuccess=()=>{
    const expected=options.expectedHistoryRevision,current=read.result;
    const matches=expected===null?current===undefined||current===null:
     current?.format===LOCAL_HISTORY_FORMAT&&current.revision===expected;
    if(!matches){refused=Object.assign(Error('Recent saved copies changed in another tab'),{code:'newer_local_history'});t.abort();return;}
    put();
   };
  }else put();
 });
}

export async function deleteMirror(key){const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction('copies','readwrite');t.objectStore('copies').delete(key);t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||Error('Could not delete local recovery copy'));});}

// Recent saved copies are separate from the primary notebook and cloud data.
// Keep the same account-specific history key in the recovery database; never
// read or write another account's history from this controller.
export const LOCAL_HISTORY_FORMAT='unbound-local-history-v1';
const validHistoryRecord=row=>validNotebook(row?.data)&&Number.isFinite(Date.parse(row?.time));
const historyRecords=value=>Array.isArray(value)?value.filter(validHistoryRecord):[];
function exactHistoryRecord(row){return String(row.time)+'\n'+JSON.stringify(row.data);}
function mergeHistory(...groups){
 const byValue=new Map();
 for(const group of groups)for(const row of historyRecords(group)){const key=exactHistoryRecord(row);if(!byValue.has(key))byValue.set(key,row);}
 return [...byValue.values()].sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
}
const validEnvelope=value=>value?.format===LOCAL_HISTORY_FORMAT&&typeof value.revision==='string'&&value.revision&&
 Array.isArray(value.records)&&value.records.every(validHistoryRecord);
function sameHistory(a,b){return JSON.stringify(a)===JSON.stringify(b);}
export function createNotebookHistory({key,storage,read=readMirror,write=writeMirror,now=Date.now,revision=()=>crypto.randomUUID()}){
 if(typeof key!=='string'||!key)throw Error('A notebook history key is required');
 let tail=Promise.resolve(),known=[];
 const queue=work=>{const pending=tail.then(work,work);tail=pending.catch(()=>{});return pending;};
 function legacy(){
  try{
   const raw=storage.getItem(key);if(raw===null)return {raw,records:[],safe:true};
   const value=JSON.parse(raw);
   return {raw,records:historyRecords(value),safe:Array.isArray(value)&&value.every(validHistoryRecord)};
  }catch{return {raw:null,records:[],safe:false};}
 }
 // Fallback when IndexedDB is full/unavailable: respect the existing five-copy
 // limit and never overwrite corrupt or concurrently updated legacy records.
 function fallback(row){
  const old=legacy(),available=mergeHistory(known,old.records);
  if(!row||!old.safe)return {records:available,confirmed:false};
  try{
   if(storage.getItem(key)!==old.raw)return {records:available,confirmed:false};
   const records=mergeHistory([row],old.records).slice(0,5),raw=JSON.stringify(records);
   storage.setItem(key,raw);
   const confirmed=storage.getItem(key)===raw;
   return {records:confirmed?mergeHistory(records,known).slice(0,5):available,confirmed};
  }catch{return {records:available,confirmed:false};}
 }
 async function reconcileHistory(row){
  for(let attempt=0;attempt<3;attempt++){
   const old=legacy();let remote;
   try{remote=await read(key);}catch{return fallback(row);}
   // Never replace a history slot in an unknown/damaged format.
   if(remote!=null&&!validEnvelope(remote))return fallback(row);
   const existing=remote?.records||[];
   const merged=mergeHistory(row?[row]:[],existing,old.records);
   // Migration alone must preserve every distinct existing valid copy. The
   // existing five-copy retention rule resumes when the user takes a new one.
   const records=row?merged.slice(0,5):merged;
   known=existing;
   if(!row&&(old.raw===null||!old.safe&&sameHistory(records,existing)))return {records,confirmed:!!remote};
   const envelope={format:LOCAL_HISTORY_FORMAT,revision:revision(),records};
   try{
    await write(envelope,key,{expectedHistoryRevision:remote?.revision??null});
    const verified=await read(key);
    if(!validEnvelope(verified)||verified.revision!==envelope.revision||!sameHistory(verified.records,records))return fallback(row);
    // Only retire the legacy bytes if they were fully parsed and the exact
    // raw string is still present after a transaction and durable readback.
    if(old.safe&&old.raw!==null){try{if(storage.getItem(key)===old.raw)storage.removeItem(key);}catch{}}
    known=records;return {records,confirmed:true};
   }catch(error){if(error?.code==='newer_local_history')continue;return fallback(row);}
  }
  return fallback(row);
 }
 return {
  list:()=>queue(async()=>(await reconcileHistory(null)).records),
  // The capture is synchronous. Existing destructive editors may continue
  // immediately; their pre-change state is already isolated from later edits.
  append(data){
   let row;
   try{if(!validNotebook(data))return Promise.resolve(false);row={time:new Date(now()).toISOString(),data:structuredClone(data)};}
   catch{return Promise.resolve(false);}
   return queue(async()=>(await reconcileHistory(row)).confirmed);
  },
  settled:()=>tail
 };
}

// List only keys matching this private notebook's recovery prefix; do not read
// or materialise large alternative values until the owner requests an export.
export async function listMirrorKeys(prefix){
 if(typeof prefix!=='string'||!prefix)throw Error('A recovery key prefix is required.');
 const db=await open();
 return new Promise((resolve,reject)=>{
  const request=db.transaction('copies').objectStore('copies').getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff'));
  request.onsuccess=()=>resolve(request.result.filter(k=>typeof k==='string'&&k.startsWith(prefix)));
  request.onerror=()=>reject(request.error);
 });
}
