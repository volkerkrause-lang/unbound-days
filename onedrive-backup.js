// Microsoft personal storage adapter. Authorisation is provided by onedrive.js
// and remains independent of Supabase. Do not request broad Drive scopes.
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const nameHash=name=>/^ringbound-private-([a-f0-9]{64})-[a-f0-9]{32}\.json(?:\.gz)?$/.exec(name||'')?.[1];
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=2048&&!/[\u0000-\u001f\u007f]/.test(id);
const fields='id,name,folder,file,size,createdDateTime,parentReference,deleted,remoteItem';
export function createOneDriveBackupAdapter(session,{nonce=()=>crypto.randomUUID().replace(/-/g,'')}={}){
 if(!validId(session?.rootId)||!validId(session?.driveId)||typeof session.identity!=='string'||!session.identity)throw Error('OneDrive app folder is not verified.');
 const check=()=>{if(!session.active())throw Error('OneDrive account changed.');};
 const request=async(path,options)=>{check();const r=await session.graph(path,options);check();return r;};
 const base=id=>{if(!validId(id))throw Error('Invalid OneDrive file ID.');return '/me/drive/items/'+encodeURIComponent(id);};
 const path=(id,name)=>base(id)+':/'+encodeURIComponent(name);
 const parentMatches=(item,id)=>item?.parentReference?.id===id&&item.parentReference?.driveId===session.driveId&&!item.deleted&&!item.remoteItem;
 const folderName=ns=>{if(!hex(ns))throw Error('Invalid OneDrive backup namespace.');return 'ringbound-private-'+ns;};
 const namespacePath=ns=>path(session.rootId,folderName(ns));
 const verifyFolder=(item,ns)=>{
  if(!validId(item?.id)||!item.folder||item.name!==folderName(ns)||!parentMatches(item,session.rootId))throw Error('OneDrive backup folder is outside the private app folder.');
  return item.id;
 };
 async function folder(ns,create=false){
  try{return verifyFolder((await request(namespacePath(ns)+'?$select='+encodeURIComponent(fields))).value,ns);}
  catch(error){if(error?.status!==404||error.code!=='itemNotFound')throw error;if(!create)return null;}
  // Only create a namespace folder after typed not-found. Never rename,
  // replace, delete or initialise a different folder following an API error.
  try{
   const r=await request(base(session.rootId)+'/children',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:folderName(ns),folder:{},'@microsoft.graph.conflictBehavior':'fail'})});
   if(r.status!==201)throw Error('OneDrive did not confirm a new folder.');
   return verifyFolder(r.value,ns);
  }catch(error){
   // A concurrent or uncertain create is resolved by reading this exact path.
   try{return verifyFolder((await request(namespacePath(ns)+'?$select='+encodeURIComponent(fields))).value,ns);}
   catch{throw Error('OneDrive backup folder could not be verified.');}
  }
 }
 const fileRef=(item,parent)=>{
  const checksum=nameHash(item?.name);
  if(!validId(item?.id)||!checksum||!item.file||!parentMatches(item,parent)||!Number.isSafeInteger(Number(item.size))||Number(item.size)<1)throw Error('OneDrive private backup metadata changed.');
  return {id:item.id,name:item.name,checksum,createdTime:item.createdDateTime};
 };
 const itemByName=async(parent,name,download=false)=>(await request(path(parent,name)+'?$select='+encodeURIComponent(fields+(download?',@microsoft.graph.downloadUrl':'')))).value;
 return {id:'onedrive',identity:session.identity,active:session.active,
  async list(ns){
   const parent=await folder(ns);if(!parent)return [];
   const start=base(parent)+'/children?$top=100&$select='+encodeURIComponent(fields);let next=start;
   const rows=[];
   for(let n=0;n<5;n++){
    const {value}=await request(next);
    for(const item of value.value||[])if(item.file&&nameHash(item.name))rows.push(fileRef(item,parent));
    next=value['@odata.nextLink'];if(!next)return rows;
    const u=new URL(next),expected=new URL('https://graph.microsoft.com/v1.0'+start);
    if(u.origin!==expected.origin||u.pathname!==expected.pathname||u.username||u.password||u.hash)throw Error('OneDrive returned an invalid backup list cursor.');
   }
   throw Error('Too many private backup copies. Review them in your OneDrive.');
  },
  async create(ns,name,checksum,blob){
   if(!hex(checksum)||!['ringbound-private-'+checksum+'.json','ringbound-private-'+checksum+'.json.gz'].includes(name))throw Error('Invalid private backup name.');
   const parent=await folder(ns,true),random=nonce();
   if(!/^[a-f0-9]{32}$/.test(random))throw Error('Could not allocate a unique OneDrive backup ID.');
   // Microsoft documents conflictBehavior=fail for new items, but the Graph
   // PUT default is replace. Use an independently random name too, so even a
   // misinterpreted conditional cannot target another backup by hash alone.
   const unique=name.replace(/\.json/,'-'+random+'.json');
   let saved;
   try{
    const r=await request(path(parent,unique)+':/content?@microsoft.graph.conflictBehavior=fail',{method:'PUT',headers:{'Content-Type':blob.type||'application/octet-stream','If-None-Match':'*'},body:blob});
    // HTTP 200 denotes an update, never a new immutable file. Refuse it.
    if(r.status!==201)throw Object.assign(Error('OneDrive did not confirm a new file.'),{unexpectedUpdate:true});
    saved=r.value;
   }catch(error){
    if(error.unexpectedUpdate)throw error;
    try{saved=await itemByName(parent,unique);}
    catch{throw Error('OneDrive backup upload was not confirmed. Your notebook is unchanged.');}
   }
   const result=fileRef(saved,parent);
   if(result.name!==unique||result.checksum!==checksum||Number(saved.size)!==blob.size)throw Error('OneDrive did not confirm a complete private copy.');
   return result;
  },
  async read(ns,file){
   if(!hex(file.checksum)||nameHash(file.name)!==file.checksum||!validId(file.id))throw Error('Invalid OneDrive backup reference.');
   const parent=await folder(ns);if(!parent)throw Error('Private OneDrive backup folder is missing.');
   // Read exactly the named child of this namespace, never an item from a
   // different folder, a shared link or an arbitrary user-supplied file ID.
   const item=await itemByName(parent,file.name,true),ref=fileRef(item,parent);
   if(ref.id!==file.id||ref.checksum!==file.checksum)throw Error('OneDrive backup reference changed.');
   const url=item['@microsoft.graph.downloadUrl'];if(typeof url!=='string'||!url)throw Error('OneDrive download link unavailable.');
   const bytes=await session.download(url,Number(item.size));check();return bytes;
  }
 };
}
