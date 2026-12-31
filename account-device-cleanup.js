// Deletion is only invoked after successful authenticated server account deletion.
// Do not touch guest records, other accounts, public asset caches or personal clouds.
const validId=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
// A tiny local deletion receipt prevents a stale offline session in another
// tab from opening an account which has already been deleted on this device.
export const accountDeletionMarker=id=>typeof id==='string'&&validId.test(id)?'ringbound-account-deleted-v1:'+id:null;
export function deviceAccountDeleted(id,storage=globalThis.localStorage){const k=accountDeletionMarker(id);try{return !!k&&storage.getItem(k)==='yes';}catch{return false;}}
export function markDeviceAccountDeleted(id,storage=globalThis.localStorage){const k=accountDeletionMarker(id);if(!k)throw Error('A verified account ID is required.');storage.setItem(k,'yes');}
const deskPrefs=['unbound-desk-background-v1','unbound-desk-customisations-v1','ringbound-desk-sync-choice-v1','unbound-microsoft-calendar-client-v1'];
const sessionRecords=['unbound-microsoft-calendar-pending-v1','unbound-microsoft-calendar-session-v1','unbound-dropbox-oauth'];
function parse(value){try{return JSON.parse(value);}catch{return null;}}
function tupleOwner(key,index,owner){if(typeof key!=='string')return false;const t=parse(key);return Array.isArray(t)&&t[index]===owner;}
export function accountCleanupPlan(id){
 if(typeof id!=='string'||!validId.test(id))throw Error('A verified account ID is required.');
 const scope='unbound-days-v1-account-'+id;
 const prefix=key=>typeof key==='string'&&(key===scope||key.startsWith(scope+'-'));
 const scoped=key=>prefix(key)||key==='diy-workshop-resume:'+scope||deskPrefs.some(base=>key===base+':'+scope)||(typeof key==='string'&&key.startsWith('ringbound:diary:draft:')&&tupleOwner(key.slice('ringbound:diary:draft:'.length),0,scope));
 return {scope,localKey:scoped,sessionKey:(key,value)=>scoped(key)||sessionRecords.includes(key)&&parse(value)?.scope===scope,
 stores:[
  ['unbound-days-recovery','copies',prefix],
  ['ringbound-diary-current-v1','objects',key=>tupleOwner(key,0,scope)],
  ['ringbound-diary-files-v1','files',key=>tupleOwner(key,0,scope)],
  ['ringbound-meditation-media-v1','media',key=>tupleOwner(key,0,scope)],
  ['ringbound-plant-media-v1','records',key=>typeof key==='string'&&(key.startsWith(scope+':')||key.startsWith('reading-room:'+scope+':'))],
  ['ringbound-reading-room-media-v1','files',key=>typeof key==='string'&&key.startsWith(scope+':')],
  ['unbound-quick-capture','drafts',key=>tupleOwner(key,0,scope)],
  ['unbound-google-calendar-cache','windows',key=>tupleOwner(key,1,id)],
  ['unbound-desk-images-v2:'+scope,'images',()=>true],
 ]};
}
// Open existing DB only. Aborting the initial upgrade avoids creating empty
// databases on devices that never used these features.
function openExisting(idb,name){
 return new Promise((resolve,reject)=>{
  const request=idb.open(name);let absent=false;
  request.onupgradeneeded=()=>{absent=true;request.transaction.abort();};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>absent?resolve(null):reject(request.error||Error('Storage unavailable'));
  request.onblocked=()=>reject(Error('Close other Ringbound tabs and retry.'));
 });
}
async function purgeStore(idb,name,storeName,owns){
 const db=await openExisting(idb,name);if(!db)return 0;
 try{
  if(!db.objectStoreNames.contains(storeName))return 0;
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(storeName,'readwrite'),store=tx.objectStore(storeName),cursor=store.openKeyCursor();let count=0;
   cursor.onsuccess=()=>{const c=cursor.result;if(!c)return;if(owns(c.primaryKey)){store.delete(c.primaryKey);count++;}c.continue();};
   tx.oncomplete=()=>resolve(count);tx.onerror=tx.onabort=()=>reject(tx.error||Error('Deletion interrupted.'));
  });
 }finally{db.close();}
}
export async function eraseAccountDeviceData(id,{local=globalThis.localStorage,session=globalThis.sessionStorage,idb=globalThis.indexedDB}={}){
 const plan=accountCleanupPlan(id),failed=[];let removed=0;
 for(const [label,storage,owns] of [['local preferences',local,plan.localKey],['tab preferences',session,plan.sessionKey]]){
  try{
   for(const key of Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k!==null)){
    if(owns(key,label==='tab preferences'&&sessionRecords.includes(key)?storage.getItem(key):undefined)){storage.removeItem(key);removed++;}
   }
  }catch{failed.push(label);}
 }
 if(!idb)failed.push('device database');
 else for(const [name,store,owns] of plan.stores){
  try{removed+=await purgeStore(idb,name,store,owns);}catch{failed.push(name);}
 }
 return {complete:failed.length===0,removed,failed};
}
