// Opt-in private Google Drive desk gallery. Original photographs are stored
// once; only tiny immutable metadata records are appended on edits. A graph
// of parent IDs detects concurrent edits without trusting device clocks.
import {sha256,ringboundDriveFolder} from './private-media.js?v=0.4.507';
const types=new Set(['image/jpeg','image/png','image/webp']);
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const safeId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(s);
const limit=5*1024*1024;
const fields='id,name,description,mimeType,size,sha256Checksum,trashed,appProperties,parents';
const tag='ringboundDeskGallery';
export const deskCloudNamespace=identity=>sha256(new TextEncoder().encode('ringbound-desk-gallery-v1:'+identity));
export const deskMeta=r=>r&&!r.deleted?{name:String(r.name||'Saved photograph').slice(0,100),description:String(r.description??(r.name==='AI desk photograph'?'AI-created desk photograph':'Personal desk photograph')).slice(0,180),deleted:false}:{name:'',description:'',deleted:true};
const validMeta=v=>v&&typeof v.name==='string'&&v.name.length<=100&&typeof v.description==='string'&&v.description.length<=180&&typeof v.deleted==='boolean'&&(v.deleted?!v.name&&!v.description:!!v.name);
const same=(a,b)=>!!a&&!!b&&a.name===b.name&&a.description===b.description&&a.deleted===b.deleted;
const unavailable='Private desk gallery changed or could not be verified. Local photographs were kept.';
function parseFile(f,ns){
 const p=f?.appProperties;if(!safeId(f?.id)||f.trashed||p?.[tag]!=='1'||p.namespace!==ns||!hex(p.hash)||!['asset','edit'].includes(p.kind))throw Error(unavailable);
 let d;try{d=JSON.parse(f.description||'');}catch{throw Error(unavailable);}
 if(d?.v!==1||!validMeta(d.data)||!Array.isArray(d.parents)||d.parents.length>20||d.parents.some(x=>!safeId(x)||x===f.id)||new Set(d.parents).size!==d.parents.length)throw Error(unavailable);
 if(p.kind==='asset'&&(!types.has(f.mimeType)||!Number.isSafeInteger(Number(f.size))||Number(f.size)<1||Number(f.size)>limit||d.data.deleted||d.parents.length||(f.sha256Checksum&&f.sha256Checksum!==p.hash)))throw Error(unavailable);
 if(p.kind==='edit'&&(f.mimeType!=='application/json'||!d.parents.length))throw Error(unavailable);
 return {id:f.id,hash:p.hash,kind:p.kind,type:f.mimeType,size:Number(f.size),data:d.data,parents:d.parents};
}
export function deskCloudHeads(records){
 const byHash=new Map(),result=new Map();
 for(const r of records){if(!byHash.has(r.hash))byHash.set(r.hash,[]);byHash.get(r.hash).push(r);}
 for(const [hash,group] of byHash){
  const ids=new Map(group.map(x=>[x.id,x]));if(ids.size!==group.length)throw Error(unavailable);
  const parents=new Set(),visiting=new Set(),visited=new Set();
  function walk(id){if(visiting.has(id)||!ids.has(id))throw Error(unavailable);if(visited.has(id))return;visiting.add(id);for(const p of ids.get(id).parents){parents.add(p);walk(p);}visiting.delete(id);visited.add(id);}
  for(const id of ids.keys())walk(id);
  const heads=group.filter(x=>!parents.has(x.id)),assets=group.filter(x=>x.kind==='asset');
  if(!heads.length||!assets.length)throw Error(unavailable);
  const data=heads.every(h=>same(h.data,heads[0].data))?heads[0].data:null;
  result.set(hash,{data,heads:heads.map(x=>x.id).sort(),asset:assets.sort((a,b)=>a.id.localeCompare(b.id))[0]});
 }
 return result;
}
// Backups or remembered baselines are never considered authorization to
// delete. Unseen tombstones and simultaneous different edits stay in conflict.
export function deskCloudPlan(local,base,remote){
 const actions=[];
 for(const id of new Set([...local.keys(),...Object.keys(base),...remote.keys()])){
  const item=local.get(id),l=deskMeta(item),b=base[id],r=remote.get(id),d=r?.data;
  if(r&&!d){actions.push({id,kind:'conflict'});continue;}
  if(!r){if(b){actions.push({id,kind:'conflict'});}else if(item&&!item.deleted)actions.push({id,kind:'upload',data:l});continue;}
  if(same(l,d)){actions.push({id,kind:'ack',data:d});continue;}
  if(!b){if(!item&&!d.deleted)actions.push({id,kind:'pull',data:d});else actions.push({id,kind:'conflict'});continue;}
  // A missing local record without an explicit deletion is a recovery, not
  // a request to erase the user's cloud library.
  if(!item&&!d.deleted){actions.push({id,kind:'pull',data:d});continue;}
  if(same(l,b)){actions.push({id,kind:'pull',data:d});continue;}
  if(same(d,b)){actions.push({id,kind:'push',data:l});continue;}
  actions.push({id,kind:'conflict'});
 }
 return actions;
}
export function createDeskDrive({session,namespace}){
 if(!hex(namespace))throw Error('Invalid desk gallery account.');
 const folder=ringboundDriveFolder(session);
 const check=()=>{if(!session.active())throw Error('Google account changed. Desk synchronisation stopped.');};
 async function request(path,options){check();const r=await session.request(path,options);check();return r;}
 async function list(){
  const q="trashed = false and appProperties has { key='"+tag+"' and value='1' } and appProperties has { key='namespace' and value='"+namespace+"' }",out=[];let next='';
  for(let n=0;n<10;n++){const p=new URLSearchParams({q,pageSize:'100',fields:'nextPageToken,files('+fields+')'});if(next)p.set('pageToken',next);const r=await request('drive/v3/files?'+p,{fresh:true});for(const f of r.files||[])out.push(parseFile(f,namespace));next=r.nextPageToken||'';if(!next)return out;}
  throw Error('Desk gallery history is too large. Your local photographs are unchanged.');
 }
 async function create(hash,data,parents,blob){
  if(!hex(hash)||!validMeta(data)||parents.length>20||parents.some(p=>!safeId(p)))throw Error(unavailable);
  const kind=blob?'asset':'edit';if(blob&&(!types.has(blob.type)||blob.size<1||blob.size>limit||await sha256(await blob.arrayBuffer())!==hash))throw Error('Desk photograph could not be verified.');
  const parent=await folder();
  const id=(await request('drive/v3/files/generateIds?count=1&space=drive',{fresh:true})).ids?.[0];if(!safeId(id))throw Error(unavailable);
  const metadata={id,parents:[parent],name:'Ringbound desk '+(kind==='asset'?'photo ':'edit ')+hash.slice(0,12)+(blob?({ 'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[blob.type]):'.json'),description:JSON.stringify({v:1,data,parents}),mimeType:blob?.type||'application/json',appProperties:{[tag]:'1',namespace,hash,kind}};
  let saved;
  try{
   if(blob){const boundary='ringbound-desk-'+crypto.randomUUID(),body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${blob.type}\r\n\r\n`,blob,`\r\n--${boundary}--`]);saved=await request('upload/drive/v3/files?uploadType=multipart&ignoreDefaultVisibility=true&fields='+fields,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});}
   else saved=await request('drive/v3/files?ignoreDefaultVisibility=true&fields='+fields,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(metadata)});
  }catch(e){try{saved=await request('drive/v3/files/'+id+'?fields='+fields,{fresh:true});}catch{throw Error('Drive save was not confirmed. Local photographs were kept.');}}
  const op=parseFile(saved,namespace);if(!Array.isArray(saved.parents)||saved.parents.length!==1||saved.parents[0]!==parent||op.id!==id||op.hash!==hash||op.kind!==kind||!same(op.data,data)||JSON.stringify(op.parents)!==JSON.stringify(parents))throw Error(unavailable);
  if(blob&&(op.size!==blob.size||op.type!==blob.type))throw Error(unavailable);
  if(blob&&!saved.sha256Checksum)await read(op);
  return op;
 }
 async function read(asset){if(asset.kind!=='asset'||!safeId(asset.id)||!types.has(asset.type)||!hex(asset.hash))throw Error(unavailable);
  const b=await request('drive/v3/files/'+asset.id+'?alt=media',{fresh:true,responseMode:'blob'});if(!(b instanceof Blob)||b.size!==asset.size||await sha256(await b.arrayBuffer())!==asset.hash)throw Error(unavailable);check();return new Blob([b],{type:asset.type});}
 return {list,create,read};
}
export async function syncDeskGallery({drive,local,base={},apply,active=()=>true}){
 const check=()=>{if(!active())throw Error('Desk synchronisation paused.');};check();
 const records=await drive.list(),remote=deskCloudHeads(records),next={...base};check();
 let conflicts=0,uploaded=0,downloaded=0;
 for(const action of deskCloudPlan(local,base,remote)){
  check();const {id,kind,data}=action;if(kind==='conflict'){conflicts++;continue;}
  const item=local.get(id),r=remote.get(id);
  if(kind==='upload'&&(!item?.blob||!types.has(item.blob.type)||item.blob.size>limit||item.blob.size<1)){conflicts++;continue;}
  if(kind==='upload'||kind==='push'){
   const saved=await drive.create(id,data,r?.heads||[],kind==='upload'?item.blob:null);check();
   // Remember the confirmed version even when another tab made a newer edit.
   // The next pass will submit that newer local version against this base.
   next[id]=saved.data;uploaded++;
  }else if(kind==='pull'){
   let blob=item?.blob;if(!data.deleted&&!blob){blob=await drive.read(r.asset);downloaded++;}check();
   if(!await apply(id,item,data,blob)){conflicts++;continue;}next[id]=data;
  }else next[id]=data;
 }
 return {base:next,conflicts,uploaded,downloaded};
}
