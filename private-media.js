// New opt-in, immutable private file references. Existing embedded media is
// untouched. This format contains no access tokens, binary or public links.
const types=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
export const privateMediaAccept=[...types].join(',');
export const privateMediaLimit=16*1024*1024;
const diaryCipher=(type,name)=>type==='application/octet-stream'&&typeof name==='string'&&/^ringbound-diary-[a-zA-Z0-9_-]{1,100}\.rbvault$/.test(name);
const allowedType=(type,name)=>types.has(type)||diaryCipher(type,name);
const safeId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,150}$/.test(value);
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
export async function sha256(data){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');}
// A visible, owner-only My Drive folder for Ringbound's opt-in galleries.
// Do not request wider Drive access, write to shared folders, or move old IDs.
// The Drive scope may not expose a folder created outside Ringbound.
const folderType='application/vnd.google-apps.folder';
const folderFields='id,name,mimeType,trashed,ownedByMe,shared,driveId,capabilities(canAddChildren),permissions(type,role),appProperties,createdTime';
const privateRingboundFolder=f=>safeId(f?.id)&&f.name==='Ringbound'&&f.mimeType===folderType&&!f.trashed&&f.ownedByMe===true&&f.shared===false&&!f.driveId&&f.capabilities?.canAddChildren===true&&Array.isArray(f.permissions)&&f.permissions.length===1&&f.permissions[0].type==='user'&&f.permissions[0].role==='owner';
export function ringboundDriveFolder({request,active}){
 let pending;
 const check=()=>{if(!active())throw Error('Google account changed. Local files were kept.');};
 const call=async(path,options)=>{check();const value=await request(path,options);check();return value;};
 const list=async()=>{let next='',found=[];for(let i=0;i<10;i++){
  const p=new URLSearchParams({q:"trashed = false and mimeType = 'application/vnd.google-apps.folder' and name = 'Ringbound' and 'root' in parents and 'me' in owners",pageSize:'100',fields:'nextPageToken,files('+folderFields+')'});
  if(next)p.set('pageToken',next);const r=await call('drive/v3/files?'+p,{fresh:true});found.push(...(r.files||[]).filter(privateRingboundFolder));next=r.nextPageToken||'';
  if(!next)return found.sort((a,b)=>String(a.createdTime||'').localeCompare(String(b.createdTime||''))||a.id.localeCompare(b.id))[0];
 }throw Error('Could not verify the Ringbound folder. Local files were kept.');};
 const resolve=async()=>{
  const existing=await list();if(existing)return existing.id;
  const id=(await call('drive/v3/files/generateIds?count=1&space=drive',{fresh:true})).ids?.[0];if(!safeId(id))throw Error('Could not reserve a private Ringbound folder.');
  const metadata={id,name:'Ringbound',mimeType:folderType,appProperties:{ringboundRootFolder:'1'}};
  let created;try{created=await call('drive/v3/files?ignoreDefaultVisibility=true&fields='+encodeURIComponent(folderFields),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(metadata)});}catch(error){
   // Creation might already have succeeded. Verify the reserved ID; no replay.
   created=await call('drive/v3/files/'+id+'?fields='+encodeURIComponent(folderFields),{fresh:true});
  }
  if(created?.id!==id||!privateRingboundFolder(created))throw Error('Private Ringbound folder could not be verified. Local files were kept.');
  return (await list())?.id||id;
 };
 return async()=>{check();if(!pending)pending=resolve().catch(e=>{pending=null;throw e;});const id=await pending;check();return id;};
}
export const privateMediaAccount=identity=>sha256(new TextEncoder().encode('unbound-drive-v1:'+identity));
export function checkPrivateMediaFile(file){
 if(!file||!allowedType(file.type,file.name)||!Number.isSafeInteger(file.size)||file.size<1||file.size>privateMediaLimit)throw Error('Choose a supported image, PDF, text or Word file under 16 MB.');
 return file;
}
export function validPrivateMedia(value){
 return !!value&&value.version===1&&value.provider==='google-drive'&&safeId(value.id)&&safeId(value.fileId)&&digest(value.account)&&digest(value.sha256)&&allowedType(value.type,value.name)&&typeof value.name==='string'&&value.name.length>0&&value.name.length<=240&&Number.isSafeInteger(value.size)&&value.size>0&&value.size<=privateMediaLimit;
}
export const privateMediaKey=(note,id)=>`idea:${note}:drive-file:${id}`;
export function privateMediaItems(entries,note){
 const prefix=privateMediaKey(note,'');
 return Object.entries(entries||{}).filter(([key])=>key.startsWith(prefix)).flatMap(([key,raw])=>{
  try{const item=JSON.parse(raw);return validPrivateMedia(item)&&key===privateMediaKey(note,item.id)&&!item.deleted?[item]:[];}catch{return [];}
 });
}
const metadataFields='id,name,mimeType,size,sha256Checksum,trashed,appProperties';
const readMetadata=(request,fileId)=>request('drive/v3/files/'+encodeURIComponent(fileId)+'?fields='+metadataFields,{fresh:true});
function matching(meta,ref){
 return meta?.id===ref.fileId&&!meta.trashed&&meta.mimeType===ref.type&&Number(meta.size)===ref.size&&meta.appProperties?.unboundPrivateMedia===ref.id&&meta.appProperties?.unboundSha256===ref.sha256&&(!meta.sha256Checksum||meta.sha256Checksum===ref.sha256);
}
export async function uploadPrivateMedia(file,{identity,request,active,existing=[],id=()=>crypto.randomUUID()}){
 checkPrivateMediaFile(file);
 if(diaryCipher(file.type,file.name)){const prefix=new Uint8Array(await file.slice(0,4).arrayBuffer());if(String.fromCharCode(...prefix)!=='RBV1')throw Error('Diary attachment was not encrypted.');}
 if(!identity||!active())throw Error('Connect Google Drive to attach a private file.');
 const bytes=await file.arrayBuffer(),hash=await sha256(bytes),account=await privateMediaAccount(identity);
 if(!active())throw Error('Notebook or Google account changed. No attachment was uploaded.');
 const name=String(file.name||'Attachment').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,240)||'Attachment';
 const duplicate=existing.find(ref=>validPrivateMedia(ref)&&!ref.deleted&&ref.account===account&&ref.sha256===hash&&ref.name===name&&ref.type===file.type&&ref.size===file.size);
 if(duplicate){
  // Do not create a second copy when an identical attachment already exists.
  const verified=await readMetadata(request,duplicate.fileId);
  if(!active()||!matching(verified,duplicate))throw Error('An identical Drive link already exists, but the original could not be verified. Remove the broken link before attaching again.');
  return duplicate;
 }
 const generated=await request('drive/v3/files/generateIds?count=1&space=drive',{fresh:true});
 const ref={version:1,provider:'google-drive',id:id(),fileId:generated?.ids?.[0],account,sha256:hash,type:file.type,name,size:file.size};
 if(!validPrivateMedia(ref)||!active())throw Error('Could not prepare a private Drive attachment.');
 // Files are created in My Drive, not a potentially shared existing folder.
 // No permission grants or public links are created. Preallocated ID permits
 // exact verification of a lost upload response without replaying a POST.
 const boundary='unbound_'+crypto.randomUUID(),meta={id:ref.fileId,name:ref.name,mimeType:ref.type,description:'Unbound private notebook attachment',appProperties:{unboundPrivateMedia:ref.id,unboundSha256:ref.sha256}};
 const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${ref.type}\r\n\r\n`,bytes,`\r\n--${boundary}--`]);
 let saved;
 try{saved=await request('upload/drive/v3/files?uploadType=multipart&fields='+metadataFields,{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body});}
 catch(error){
  // A failed mutation may have succeeded. Only verify its exact ID; never
  // retry an ambiguous create. If unavailable, leave any original in Drive.
  if(!active())throw Error('Connection changed. Check My Drive for the file before trying again.');
  try{saved=await readMetadata(request,ref.fileId);}catch{throw Error('Upload could not be confirmed. Your local file is unchanged; check My Drive before retrying.');}
 }
 if(!active()||!matching(saved,ref))throw Error('Upload could not be verified. Check My Drive; no notebook link was saved.');
 return ref;
}
export async function downloadPrivateMedia(ref,{identity,request,active}){
 if(!validPrivateMedia(ref)||ref.deleted||!identity||!active()||await privateMediaAccount(identity)!==ref.account)throw Error('Connect the same Google account that saved this attachment.');
 if(!active())throw Error('Google account changed.');
 const meta=await readMetadata(request,ref.fileId);
 if(!active()||!matching(meta,ref))throw Error('The Drive file is missing or has changed. The notebook link was kept.');
 const blob=await request('drive/v3/files/'+encodeURIComponent(ref.fileId)+'?alt=media',{responseMode:'blob',fresh:true});
 if(!active()||blob.size!==ref.size||await sha256(await blob.arrayBuffer())!==ref.sha256||!active())throw Error('File could not be verified. The notebook link was kept.');
 return new Blob([blob],{type:ref.type});
}
