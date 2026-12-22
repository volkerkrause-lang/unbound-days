import {sameNotebookValue} from './sync.js?v=0.4.340';
import {cloudContent,storedContent} from './account-sync.js?v=0.4.340';

export const RECOVERY_FORMAT='unbound-days-recovery-v3';
export const AUTO_IDLE_MS=20_000,AUTO_INTERVAL_MS=300_000;
export const MAX_BACKUP_BYTES=128*1024*1024;
export const autoBackupDelay=(lastWrite,now=Date.now())=>Math.max(AUTO_IDLE_MS,AUTO_INTERVAL_MS-Math.max(0,now-(lastWrite||0)));
export function canonicalJSON(value){
 // Normalise object ordering, not array ordering. JSON semantics omit undefined.
 if(Array.isArray(value))return '['+value.map(v=>v===undefined?'null':canonicalJSON(v)).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).filter(k=>value[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonicalJSON(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
export async function digestText(text){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function confirmedRecovery(state,status,device,now=new Date()){
 const cloud=state?._cloud;
 if(status!=='Saved to cloud'||!Number.isSafeInteger(Number(cloud?.revision))||Number(cloud.revision)<1||!cloud.base||
    !sameNotebookValue(cloudContent(state),cloudContent(cloud.base)))return null;
 // Only the verified server copy, not cached Google events or an unsynced draft.
 const data=storedContent(cloudContent(cloud.base));
 const checksum=await digestText(canonicalJSON(data));
 return {format:RECOVERY_FORMAT,sourceRevision:Number(cloud.revision),checksum,device,createdAt:now.toISOString(),data};
}
export function backupData(record){
 if(record?.format==='unbound-days-snapshot-v2'||record?.format===RECOVERY_FORMAT)return record.data;
 return record;
}
export async function readBackupValue(input){
 let blob=input instanceof Blob?input:new Blob([input]);
 if(blob.size>MAX_BACKUP_BYTES)throw Error('Backup is too large to read safely.');
 const magic=new Uint8Array(await blob.slice(0,2).arrayBuffer());
 if(magic[0]===0x1f&&magic[1]===0x8b){
  if(typeof DecompressionStream!=='function')throw Error('This browser cannot open compressed backups. Open it in a current browser or use a JSON export.');
  const reader=blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let size=0,parts=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BACKUP_BYTES){await reader.cancel();throw Error('Expanded backup is too large to read safely.');}parts.push(value);}}
  finally{reader.releaseLock();}
  blob=new Blob(parts);
 }
 const value=JSON.parse(await blob.text());
 if(value?.format===RECOVERY_FORMAT){
  if(!Number.isSafeInteger(value.sourceRevision)||value.sourceRevision<1||!/^[a-f0-9]{64}$/.test(value.checksum||'')||!value.data||await digestText(canonicalJSON(value.data))!==value.checksum)throw Error('Backup checksum did not match. Nothing has been restored.');
 }
 return value;
}
export async function encodeRecovery(record){
 const text=JSON.stringify(record),source=new Blob([text],{type:'application/json'});
 if(source.size>MAX_BACKUP_BYTES)throw Error('Backup is too large to create safely.');
 if(typeof CompressionStream==='function'&&typeof DecompressionStream==='function'){
  try{const blob=await new Response(source.stream().pipeThrough(new CompressionStream('gzip'))).blob();
   if(blob.size<source.size)return {blob:new Blob([blob],{type:'application/gzip'}),suffix:'.json.gz',rawSize:source.size,size:blob.size};
  }catch{/* An uncompressed recovery copy is preferable to no backup. */}
 }
 return {blob:source,suffix:'.json',rawSize:source.size,size:source.size};
}
const sourceRevision=f=>Number(f?.appProperties?.sourceRevision)||0;
const newest=(a,b)=>sourceRevision(b)-sourceRevision(a)||String(b.modifiedTime||b.createdTime||'').localeCompare(String(a.modifiedTime||a.createdTime||''))||String(a.id).localeCompare(String(b.id));
const stable=(a,b)=>String(a.createdTime||'').localeCompare(String(b.createdTime||''))||String(a.id).localeCompare(String(b.id));
const marker=(f,account,kind)=>f?.appProperties?.unboundRecovery==='3'&&f.appProperties.account===account&&f.appProperties.kind===kind;
export function recoveryWeek(day){
 const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));
 return d.getUTCFullYear()+'-W'+String(Math.ceil(((d-new Date(Date.UTC(d.getUTCFullYear(),0,1)))/86400000+1)/7)).padStart(2,'0');
}
export function rollingToTrash(files,account,now=Date.now()){
 const rolls=files.filter(f=>marker(f,account,'rolling')&&f.appProperties.verified==='yes'&&/^\d{4}-\d{2}-\d{2}$/.test(f.appProperties.day||'')).sort(newest);
 const dayKeys=[...new Set(rolls.map(f=>f.appProperties.day))].sort().reverse().slice(0,7);
 const weekKeys=[...new Set(rolls.map(f=>recoveryWeek(f.appProperties.day)))].sort().reverse().slice(0,4);
 const keep=new Set([...dayKeys.map(d=>rolls.find(f=>f.appProperties.day===d)?.id),...weekKeys.map(w=>rolls.find(f=>recoveryWeek(f.appProperties.day)===w)?.id)]);
 // Retain recent and racing copies; never touch a legacy or unverified copy.
 if(keep.size<2)return [];
 return rolls.filter(f=>!keep.has(f.id)&&Number.isFinite(Date.parse(f.createdTime))&&now-Date.parse(f.createdTime)>48*3600_000);
}
export function createRecoveryWriter({provider,account,now=Date.now,active=()=>true}){
 let conditionals=null,busy=false;
 const check=()=>{if(!active())throw Error('Account or notebook changed. Backup stopped.');};
 const kind=(files,k)=>files.filter(f=>marker(f,account,k));
 const props=(record,k,day)=>({unboundRecovery:'3',account,kind:k,sourceRevision:String(record.sourceRevision),checksum:record.checksum,day,...(k==='rolling'?{verified:'no'}:{})});
 async function verify(file,record){
  check();const decoded=await readBackupValue(await provider.read(file.id));check();
  if(decoded.format!==RECOVERY_FORMAT||decoded.checksum!==record.checksum||decoded.sourceRevision!==record.sourceRevision)throw Error('Drive backup could not be verified.');
  return file;
 }
 async function save(record,{force=false}={}){
  if(busy)return {status:'busy'};busy=true;
  try{
   check();if(record?.format!==RECOVERY_FORMAT||await digestText(canonicalJSON(record.data))!==record.checksum)throw Error('Invalid recovery record.');
   const folder=await provider.folder(account);check();
   let files=await provider.list(folder,account);check();
   const day=new Date(now()).toISOString().slice(0,10);
   const heads=kind(files,'current').sort(stable),rolls=kind(files,'rolling').filter(f=>f.appProperties.verified==='yes').sort(newest);
   const highest=[...heads,...rolls].sort(newest)[0];
   if(highest&&sourceRevision(highest)>record.sourceRevision){const newer=await readBackupValue(await provider.read(highest.id));if(newer.format!==RECOVERY_FORMAT||newer.sourceRevision!==sourceRevision(highest)||newer.checksum!==highest.appProperties.checksum)throw Error('Newer recovery copy is not verified; existing files were left unchanged.');return {status:'newer',file:highest};}
   const head=heads[0];
   // Skip identical data across reloads, devices and repeated saves.
   const sameHead=head&&head.appProperties.checksum===record.checksum&&sourceRevision(head)===record.sourceRevision;
   const sameRoll=rolls.find(f=>f.appProperties.checksum===record.checksum&&sourceRevision(f)===record.sourceRevision);
   if(sameHead){await verify(head,record);if(sameRoll)return {status:'unchanged',file:head};}
   // Source revision identifies the state, not only a device's clock.
   if([...heads,...rolls].some(f=>sourceRevision(f)===record.sourceRevision&&f.appProperties.checksum!==record.checksum))throw Error('Two different recovery copies claim the same notebook revision. Existing backups were left unchanged.');
   const recent=[...heads,...rolls].sort((a,b)=>Date.parse(b.modifiedTime||b.createdTime)-Date.parse(a.modifiedTime||a.createdTime))[0];
   if(!force&&recent&&!sameHead&&now()-Date.parse(recent.modifiedTime||recent.createdTime)<AUTO_INTERVAL_MS)return {status:'waiting',retryAt:Date.parse(recent.modifiedTime||recent.createdTime)+AUTO_INTERVAL_MS};
   const encoded=await encodeRecovery(record);check();
   let current=head,mode='canonical';
   if(!sameHead){
    if(!head){
     // Two first devices may race to create a file. Both contain verified data;
     // future writes use the oldest stable ID and never delete the other head.
     current=await provider.create(folder,'current-notebook'+encoded.suffix,props(record,'current',day),encoded.blob);
     await verify(current,record);
    }else{
     // Prove conditional writes on a disposable harmless probe, not user data.
     if(conditionals===null)conditionals=await provider.supportsConditional(folder,account);
     check();
     if(conditionals){
      const meta=await provider.meta(head.id);
      if(!marker(meta,account,'current'))throw Error('Canonical recovery file no longer belongs to this notebook.');
      if(sourceRevision(meta)>record.sourceRevision){const newer=await readBackupValue(await provider.read(meta.id));if(newer.format!==RECOVERY_FORMAT||newer.sourceRevision!==sourceRevision(meta)||newer.checksum!==meta.appProperties.checksum)throw Error('Newer recovery copy is not verified.');return {status:'newer',file:meta};}
      if(sourceRevision(meta)===record.sourceRevision&&meta.appProperties.checksum!==record.checksum)throw Error('Recovery revision disagrees with the confirmed notebook.');
      if(!meta.etag)conditionals=false;
      else if(meta.appProperties.checksum===record.checksum&&sourceRevision(meta)===record.sourceRevision){current=meta;await verify(current,record);}
      else{
       try{current=await provider.update(head.id,'current-notebook'+encoded.suffix,props(record,'current',day),encoded.blob,meta.etag);}
       catch(error){if(error.status===412)return {status:'retry'};throw error;}
       await verify(current,record);
      }
     }
     if(!conditionals)mode='rolling-only';
    }
   }
   // A provider that cannot prove atomic updates gets a safe immutable rolling
   // backup, rather than silently overwriting a potentially newer notebook.
   const daily=rolls.some(f=>f.appProperties.day===day);
   const weekly=rolls.some(f=>recoveryWeek(f.appProperties.day)===recoveryWeek(day));
   if(mode==='rolling-only'&&daily&&!force)return {status:'rolling-only',file:rolls[0],deferred:true,retryAt:Date.parse(day+'T00:00:00Z')+86400_000,size:encoded.size,rawSize:encoded.rawSize};
   if(!sameRoll&&(!daily||!weekly||mode==='rolling-only')){
    const rolling=await provider.create(folder,'recovery-'+day+'-r'+record.sourceRevision+encoded.suffix,props(record,'rolling',day),encoded.blob);
    await verify(rolling,record);check();await provider.markVerified(rolling.id);
    files=await provider.list(folder,account);check();
    // Only new, verified rolling files may be moved to trash; never legacy or
    // canonical heads, and never when the conditional update was unsafe.
    if(mode==='canonical')for(const old of rollingToTrash(files,account,now())){check();await provider.trash(old.id);}
    if(mode==='rolling-only')current=rolling;
   }
   return {status:mode==='canonical'?'saved':'rolling-only',file:mode==='rolling-only'?(sameRoll||current):current,size:encoded.size,rawSize:encoded.rawSize};
  }finally{busy=false;}
 }
 return {save};
}
