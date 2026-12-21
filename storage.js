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
  if(Object.hasOwn(options,'notNewerThan')){
   const read=store.get(key);
   read.onsuccess=()=>{
    if((Date.parse(read.result?.savedAt)||0)>(Date.parse(options.notNewerThan)||0)){
     refused=Object.assign(Error('A newer notebook exists on this device'),{code:'newer_local_notebook'});
     t.abort();return;
    }
    put();
   };
  }else put();
 });
}

export async function deleteMirror(key){const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction('copies','readwrite');t.objectStore('copies').delete(key);t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||Error('Could not delete local recovery copy'));});}
