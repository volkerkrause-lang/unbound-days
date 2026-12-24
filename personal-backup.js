// Private, immutable user-owned backups. No automatic restore, provider switch,
// canonical account-revision edit, source deletion, or central-storage fallback.
import {canonicalJSON,digestText,encodeRecovery,readBackupValue} from './backup-recovery.js?v=0.4.384';
import {cloudContent,storedContent} from './account-sync.js?v=0.4.384';
import {validNotebook} from './storage.js?v=0.4.384';
export const PERSONAL_BACKUP_FORMAT='unbound-days-private-backup-v1';
const marker='1',hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const backupName=(checksum,suffix)=>'ringbound-private-'+checksum+suffix;
const validName=(name,checksum)=>name===backupName(checksum,'.json')||name===backupName(checksum,'.json.gz');
const validProviderName=(provider,name,checksum)=>provider==='onedrive'?new RegExp('^ringbound-private-'+checksum+'-[a-f0-9]{32}\\.json(?:\\.gz)?$').test(name||''):validName(name,checksum);
const namedHash=name=>/^ringbound-private-([a-f0-9]{64})\.json(?:\.gz)?$/.exec(name||'')?.[1];
const accountNamespace=async(provider,scope)=>{
 if(typeof scope!=='string'||!scope||typeof provider.identity!=='string'||!provider.identity)throw Error('Connect your selected storage account first.');
 return digestText(canonicalJSON([PERSONAL_BACKUP_FORMAT,provider.id,provider.identity,scope]));
};
export const personalBackupCapabilities=Object.freeze({
 local:{backup:false,restore:false,media:false,autoSync:false},
 google:{backup:true,restore:true,media:true,autoSync:false},
 dropbox:{backup:true,restore:true,media:false,autoSync:false},
 onedrive:{backup:true,restore:true,media:false,autoSync:false,registrationRequired:true},
 box:{backup:false,restore:false,media:false,autoSync:false}
});
export async function validatePersonalBackup(value,namespace,expectedChecksum){
 if(value?.format!==PERSONAL_BACKUP_FORMAT||!hex(namespace)||value.namespace!==namespace||
    !hex(value.checksum)||(expectedChecksum&&value.checksum!==expectedChecksum)||
    !validNotebook(value.data)||!Number.isFinite(Date.parse(value.createdAt))||
    await digestText(canonicalJSON(value.data))!==value.checksum)
  throw Error('Private backup could not be verified. Your notebook is unchanged.');
 return value;
}
export function createPersonalBackupWriter({provider,scope,active=()=>true,maxCopies=30,now=Date.now}){
 if(!provider||!['google','dropbox','onedrive'].includes(provider.id)||!Number.isSafeInteger(maxCopies)||maxCopies<1||maxCopies>100)throw Error('Unsupported private backup provider.');
 const check=()=>{if(!active()||!provider.active())throw Error('Notebook or storage account changed. Backup stopped.');};
 let busy=false;
 async function namespace(){check();const ns=await accountNamespace(provider,scope);check();return ns;}
 async function list(){
  const ns=await namespace(),files=await provider.list(ns);check();
  return files.filter(f=>typeof f.id==='string'&&hex(f.checksum)&&validProviderName(provider.id,f.name,f.checksum)).sort((a,b)=>String(b.createdTime||'').localeCompare(String(a.createdTime||'')));
 }
 async function read(file){
  if(typeof file?.id!=='string'||!hex(file.checksum)||!validProviderName(provider.id,file.name,file.checksum))throw Error('Invalid private backup reference.');
  const ns=await namespace(),bytes=await provider.read(ns,file);check();
  const result=await validatePersonalBackup(await readBackupValue(bytes),ns,file.checksum);check();return result;
 }
 async function save(state){
  if(busy)return {status:'busy'};busy=true;
  try{
   check();if(!validNotebook(state))throw Error('Notebook is not ready for backup.');
   // Avoid the old full base+data snapshot, account credentials and cached
   // external Google events. Keep the original v1 notebook fields.
   const data=storedContent(cloudContent(state)),checksum=await digestText(canonicalJSON(data)),ns=await namespace();
   const existing=await list();check();
   const match=existing.find(f=>f.checksum===checksum);
   if(match){await read(match);return {status:'unchanged',file:match};}
   if(existing.length>=maxCopies)throw Error('Private backup limit reached. Keep an export and review older copies in your chosen cloud before adding more.');
   const record={format:PERSONAL_BACKUP_FORMAT,namespace:ns,checksum,createdAt:new Date(now()).toISOString(),data};
   const encoded=await encodeRecovery(record);check();
   const file=await provider.create(ns,backupName(checksum,encoded.suffix),checksum,encoded.blob);check();
   await read(file); // Only report success after full readback and checksum.
   return {status:'saved',file,rawSize:encoded.rawSize,size:encoded.size};
  }finally{busy=false;}
 }
 return {list,read,save,quota:async()=>{check();if(!provider.quota)return null;const limit=await provider.quota();check();return limit;}};
}
const mustNamespace=ns=>{if(!hex(ns))throw Error('Invalid backup namespace.');};
const safeDriveId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(id);
const driveFields='id,name,createdTime,size,mimeType,appProperties,trashed';
const driveFile=(entry,ns)=>{
 if(!safeDriveId(entry?.id)||entry.trashed||entry.appProperties?.unboundPrivateBackup!==marker||entry.appProperties.namespace!==ns||!hex(entry.appProperties.checksum)||!validName(entry.name,entry.appProperties.checksum))throw Error('Private Drive backup belongs to another namespace or changed.');
 return {id:entry.id,name:entry.name,createdTime:entry.createdTime,checksum:entry.appProperties.checksum};
};
export function createDriveBackupAdapter(session){
 const check=()=>{if(!session.active())throw Error('Google account changed.');};
 const request=async(path,options)=>{check();const out=await session.request(path,options);check();return out;};
 async function meta(id,ns){mustNamespace(ns);if(!safeDriveId(id))throw Error('Invalid Drive backup reference.');return driveFile(await request('drive/v3/files/'+encodeURIComponent(id)+'?fields='+encodeURIComponent(driveFields),{fresh:true}),ns);}
 return {id:'google',identity:session.identity,active:session.active,
  async quota(){const q=(await request('drive/v3/about?fields=storageQuota',{fresh:true})).storageQuota;return q?{used:Number(q.usage)||0,limit:q.limit===undefined?null:Number(q.limit)}:null;},
  async list(ns){
   mustNamespace(ns);const q="trashed = false and appProperties has { key='unboundPrivateBackup' and value='1' } and appProperties has { key='namespace' and value='"+ns+"' }";
   const files=[];let next='';
   for(let n=0;n<5;n++){
    const p=new URLSearchParams({q,pageSize:'100',fields:'nextPageToken,files('+driveFields+')'});if(next)p.set('pageToken',next);
    const page=await request('drive/v3/files?'+p,{fresh:true});for(const f of page.files||[])files.push(driveFile(f,ns));
    next=page.nextPageToken||'';if(!next)return files;
   }
   throw Error('Too many private Drive backup copies. Review them in your Drive.');
  },
  async create(ns,name,checksum,blob){
   mustNamespace(ns);if(!validName(name,checksum)||!hex(checksum))throw Error('Invalid backup name.');
   // Preallocate the precise ID. A lost mutation response is verified at this
   // ID only, never replayed or guessed through a name search.
   const generated=await request('drive/v3/files/generateIds?count=1&space=drive',{fresh:true}),id=generated.ids?.[0];
   if(!safeDriveId(id))throw Error('Could not prepare Drive backup.');
   const boundary='ringbound-private-'+crypto.randomUUID(),metadata={id,name,mimeType:blob.type,description:'Ringbound private recovery copy (not the canonical notebook)',appProperties:{unboundPrivateBackup:marker,namespace:ns,checksum}};
   const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${blob.type}\r\n\r\n`,blob,`\r\n--${boundary}--`]);
   let saved;
   try{saved=driveFile(await request('upload/drive/v3/files?uploadType=multipart&fields='+encodeURIComponent(driveFields),{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body}),ns);}
   catch(error){try{saved=await meta(id,ns);}catch{throw Error('Drive backup upload was not confirmed. Your local notebook is unchanged. Review Drive before retrying.');}}
   if(saved.id!==id||saved.checksum!==checksum)throw Error('Drive backup was not confirmed.');
   return saved;
  },
  async read(ns,file){
   const verified=await meta(file.id,ns);
   if(verified.checksum!==file.checksum||verified.name!==file.name)throw Error('Private backup changed.');
   return request('drive/v3/files/'+encodeURIComponent(file.id)+'?alt=media',{fresh:true,responseMode:'blob'});
  }
 };
}
const dropboxRoot=ns=>'/Ringbound Private Backups/'+ns;
function dropFile(entry,ns){
 const name=entry?.name,checksum=namedHash(name),path=entry?.path_lower;
 if(entry?.['.tag']!=='file'||!checksum||path!==(dropboxRoot(ns)+'/'+name).toLowerCase())throw Error('Invalid private Dropbox backup path.');
 return {id:path,name,createdTime:entry.server_modified,checksum};
}
function missing(error){
 return error?.status===409&&/^path\/not_found(?:\/|$)/.test(error.summary||'');
}
function conflict(error){
 return error?.status===409&&/^path\/conflict\/folder(?:\/|$)/.test(error.summary||'');
}
export function createDropboxBackupAdapter(session){
 const check=()=>{if(!session.active())throw Error('Dropbox account changed.');};
 const api=async(route,body)=>{check();const v=await session.api(route,body);check();return v;};
 const content=async(route,args,body)=>{check();const v=await session.content(route,args,body);check();return v;};
 async function directory(ns,create=false){
  mustNamespace(ns);const path=dropboxRoot(ns);
  try{const r=await api('files/list_folder',{path,limit:100});return r;}
  catch(error){if(!missing(error))throw error;if(!create)return null;}
  for(const folder of ['/Ringbound Private Backups',path]){
   try{await api('files/create_folder_v2',{path:folder,autorename:false});}catch(error){if(!conflict(error))throw error;}
  }
  return null;
 }
 return {id:'dropbox',identity:session.identity,active:session.active,
  async quota(){const q=await api('users/get_space_usage',null);return {used:Number(q.used)||0,limit:q.allocation?.['.tag']==='individual'?Number(q.allocation.allocated):null};},
  async list(ns){
   let r=await directory(ns),result=[];if(!r)return result;
   for(let n=0;n<5;n++){
    for(const item of r.entries||[])if(item['.tag']==='file'&&namedHash(item.name))result.push(dropFile(item,ns));
    if(!r.has_more)return result;
    r=await api('files/list_folder/continue',{cursor:r.cursor});
   }
   throw Error('Too many private Dropbox backup copies. Review them in Dropbox.');
  },
  async create(ns,name,checksum,blob){
   mustNamespace(ns);if(!hex(checksum)||!validName(name,checksum))throw Error('Invalid backup name.');
   await directory(ns,true);const path=dropboxRoot(ns)+'/'+name;
   let saved;
   try{saved=await content('files/upload',{path,mode:'add',autorename:false,strict_conflict:true,mute:true},blob);}
   catch(error){
    // Deterministic path, no write retry. The writer will retrieve and verify
    // the exact file payload before reporting success.
    try{saved=await api('files/get_metadata',{path});}catch{throw Error('Dropbox backup upload was not confirmed. Your local notebook is unchanged.');}
   }
   const file=dropFile({...saved,'.tag':'file'},ns);
   if(file.checksum!==checksum||file.name!==name)throw Error('Dropbox backup was not confirmed.');
   return file;
  },
  async read(ns,file){
   mustNamespace(ns);if(!hex(file.checksum)||!validName(file.name,file.checksum)||file.id!==(dropboxRoot(ns)+'/'+file.name).toLowerCase())throw Error('Invalid private Dropbox backup reference.');
   return content('files/download',{path:file.id});
  }
 };
}
