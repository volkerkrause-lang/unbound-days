// Private garden media and revision sync. Existing notebook remains the
// authoritative working copy; private Drive is an independent transport.
import {sha256,ringboundDriveFolder} from './private-media.js?v=0.4.520';
import {sameNotebookValue as same} from './sync.js?v=0.4.520';
const id=/^[A-Za-z0-9_-]{1,100}$/;
export const gardenKey=k=>/^verdant:(plant|journal):[A-Za-z0-9_-]{1,100}$/.test(k);
const hashPattern=/^[a-f0-9]{64}$/;
export const validPhotoId=x=>typeof x==='string'&&hashPattern.test(x);
const parse=x=>{try{return JSON.parse(x)}catch{return null}};
export function gardenRecord(key,raw){
 const p=parse(raw);
 return gardenKey(key)&&p&&typeof p==='object'&&!Array.isArray(p)&&id.test(p.id)&&key.endsWith(':'+p.id)&&
  (key.startsWith('verdant:plant:')?typeof p.name==='string'&&p.profile&&typeof p.profile==='object':id.test(p.plantId))?p:null;
}
const enc=new TextEncoder();
const stable=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
const hashJson=x=>sha256(enc.encode(stable(x)));
export function createGardenCache(scope){
 const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ringbound-plant-media-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function access(key,value,write=false){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records',write?'readwrite':'readonly'),store=tx.objectStore('records'),r=write?store.put(value,scope+':'+key):store.get(scope+':'+key);tx.oncomplete=()=>resolve(write?value:r.result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Garden storage unavailable'));});}finally{db.close();}}
 return {get:key=>access(key),put:(key,value)=>access(key,value,true)};
}
export function gardenPhotoBlob(data){
 if(typeof data!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data)||data.length>2000000)return null;
 try{return new Blob([Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/jpeg'});}catch{return null;}
}
export async function storeGardenPhoto(cache,data){
 const blob=gardenPhotoBlob(data);if(!blob||!blob.size)throw Error('Invalid plant photo.');
 const hash=await sha256(await blob.arrayBuffer());if(!await cache.get('image:'+hash))await cache.put('image:'+hash,blob);
 return hash;
}
// Migration never removes embedded bytes until their durable local write
// succeeds. A bad photo cannot prevent its plant metadata from syncing.
export async function separateGardenMedia(key,raw,cache){
 const p=gardenRecord(key,raw);if(!p)return raw;let changed=false;
 async function move(obj,field,ref){
  if(!gardenPhotoBlob(obj[field]))return;
  const hash=await storeGardenPhoto(cache,obj[field]);obj[ref]=hash;delete obj[field];changed=true;
 }
 await move(p,'coverPhoto','coverPhotoId');await move(p,'photo','photoId');
 if(Array.isArray(p.photos))for(const item of p.photos)if(item&&typeof item==='object')await move(item,'data','photoId');
 return changed?JSON.stringify(p):raw;
}
export function gardenPhotoIds(p){return [...new Set([p?.coverPhotoId,p?.photoId,...(Array.isArray(p?.photos)?p.photos.map(x=>x?.photoId):[])].filter(validPhotoId))];}
export function gardenMetadata(p){
 // Never put legacy bytes into Drive record revisions. Keep the local original
 // until its IDB copy succeeds; remote metadata remains independently useful.
 const out=structuredClone(p);delete out.coverPhoto;delete out.photo;
 if(Array.isArray(out.photos))out.photos=out.photos.map(x=>{const y={...x};delete y.data;return y;});
 return out;
}
const copy=x=>x===undefined?undefined:structuredClone(x);
// Three-way reconciliation: unrelated fields and independent history events
// commute; ambiguous edits remain available on both devices and in Drive.
export function mergeGardenRecord(base,local,remote){
 let conflict=false;
 function merge(b,l,r,path=[]){
  if(same(l,r)||same(b,r))return copy(l);
  if(same(b,l))return copy(r);
  if(path.length===1&&path[0]==='archived')return l===true||r===true;
  if(path.join('.')==='history'&&[b,l,r].every(Array.isArray)){
   const key=x=>x.id||stable(x),bm=new Map(b.map(x=>[key(x),x])),lm=new Map(l.map(x=>[key(x),x])),rm=new Map(r.map(x=>[key(x),x]));
   return [...new Set([...bm.keys(),...lm.keys(),...rm.keys()])].map(k=>merge(bm.get(k),lm.get(k),rm.get(k),[...path,k])).filter(Boolean);
  }
  if(l&&r&&typeof l==='object'&&typeof r==='object'&&!Array.isArray(l)&&!Array.isArray(r)&&(!b||typeof b==='object'&&!Array.isArray(b))){
   const out={};for(const k of new Set([...Object.keys(b||{}),...Object.keys(l),...Object.keys(r)])){if(['__proto__','constructor','prototype'].includes(k))continue;const v=merge(b?.[k],l[k],r[k],[...path,k]);if(v!==undefined)out[k]=v;}return out;
  }
  conflict=true;return copy(l);
 }
 const data=merge(base,local,remote);if(data&&(base?.archived||local?.archived||remote?.archived))data.archived=true;return {data,conflict};
}
const fields='id,name,mimeType,size,sha256Checksum,trashed,description,appProperties,parents';
export async function openGardenDrive(session,scope,{tag='ringboundPlantGarden',namespacePrefix='ringbound-garden-v1:',recordKey=gardenKey,parseRecord=gardenRecord,label='garden'}={}){
 const namespace=await sha256(enc.encode(namespacePrefix+session.identity+':'+scope)),folder=ringboundDriveFolder(session);
 const request=async(path,opts)=>{if(!session.active())throw Error('Garden connection changed.');const r=await session.request(path,opts);if(!session.active())throw Error('Garden connection changed.');return r;};
 function parseFile(f){
  const p=f?.appProperties,kind=p?.kind;
  if(!id.test(f?.id)||f.trashed||p?.[tag]!=='1'||p.namespace!==namespace||!validPhotoId(p.hash)||!['record','photo'].includes(kind))return null;
  const d=parse(f.description);
  if(kind==='record'&&(!recordKey(d?.key)||!Array.isArray(d.parents)||d.parents.length>20||d.parents.some(x=>!validPhotoId(x))))return null;
  return {...f,kind,hash:p.hash,key:d?.key,parents:d?.parents||[]};
 }
 async function list(){
  const q="trashed = false and appProperties has { key='"+tag+"' and value='1' } and appProperties has { key='namespace' and value='"+namespace+"' }",out=[];let next='';
  for(let n=0;n<20;n++){const p=new URLSearchParams({q,pageSize:'100',fields:'nextPageToken,files('+fields+')'});if(next)p.set('pageToken',next);const r=await request('drive/v3/files?'+p,{fresh:true});for(const f of r.files||[]){const rec=parseFile(f);if(rec)out.push(rec);}next=r.nextPageToken||'';if(!next)return out;}
  throw Error('Garden revision history is too large. All records remain saved.');
 }
 async function read(f){
  if(f.kind==='photo'){const b=await request('drive/v3/files/'+f.id+'?alt=media',{fresh:true,responseMode:'blob'});if(!(b instanceof Blob)||b.size>1500000||await sha256(await b.arrayBuffer())!==f.hash)throw Error('Plant photo could not be verified.');return new Blob([b],{type:'image/jpeg'});}
  const r=await request('drive/v3/files/'+f.id+'?alt=media',{fresh:true});const p=typeof r==='string'?parse(r):r;
  if(!p||!parseRecord(f.key,JSON.stringify(p))||await hashJson({data:p,parents:f.parents})!==f.hash)throw Error('Garden record could not be verified.');return p;
 }
 async function create(kind,hash,data,key='',parents=[]){
  const parent=await folder();
  const generated=await request('drive/v3/files/generateIds?count=1&space=drive',{fresh:true}),fileId=generated?.ids?.[0];
  if(!id.test(fileId))throw Error('Drive could not reserve a garden file.');
  const type=kind==='photo'?'image/jpeg':'application/json',metadata={id:fileId,parents:[parent],mimeType:type,name:'Ringbound '+label+' '+kind+' '+hash.slice(0,16)+(kind==='photo'?'.jpg':'.json'),description:JSON.stringify({key,parents}),appProperties:{[tag]:'1',namespace,kind,hash}};
  const boundary='rb-garden-'+crypto.randomUUID(),body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${type}\r\n\r\n`,kind==='photo'?data:stable(data),`\r\n--${boundary}--`]);
  let saved;
  try{saved=await request('upload/drive/v3/files?uploadType=multipart&ignoreDefaultVisibility=true&fields='+fields,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});}
  catch{saved=await request('drive/v3/files/'+fileId+'?fields='+fields,{fresh:true});}
  const f=parseFile(saved);if(!f||!Array.isArray(saved.parents)||saved.parents.length!==1||saved.parents[0]!==parent||f.id!==fileId||f.kind!==kind||f.hash!==hash||f.key!==key||!same(f.parents,parents))throw Error('Garden upload not confirmed. Local copy kept.');
  await read(f);return f;
 }
 return {list,read,create,namespace};
}
// Per-record pending work is derived from durable notebook records versus
// the last confirmed Drive heads, not an ephemeral in-memory queue.
export async function syncGarden({drive,entries,cache,apply,active=()=>true}){
 const check=()=>{if(!active())throw Error('Garden sync paused.')};check();
 const files=await drive.list(),records=new Map(),photos=new Map();
 for(const f of files){if(f.kind==='photo')photos.set(f.hash,f);else{if(!records.has(f.key))records.set(f.key,[]);records.get(f.key).push(f);}}
 const result={conflicts:0,records:0,photos:0,pendingPhotos:0,failed:0,pendingRecords:0},local=entries();
 for(const key of new Set([...Object.keys(local).filter(gardenKey),...records.keys()])){
  check();try{
   const raw=entries()[key],p=gardenRecord(key,raw),l=p?gardenMetadata(p):null,group=records.get(key)||[],parentSet=new Set(group.flatMap(r=>r.parents)),heads=group.filter(r=>!parentSet.has(r.hash));
   const unique=[...new Map(heads.map(r=>[r.hash,r])).values()];
   if(group.length&&!unique.length){result.conflicts++;continue;}
   const baseKey='base:'+drive.namespace+':'+key;let base=await cache.get(baseKey);
   // Device may already have the same plant from notebook sync but predate
   // its first Drive sync. Match an actual ancestor rather than guessing.
   if(!base&&l&&unique.length){
    for(const old of group.filter(x=>parentSet.has(x.hash)).slice(-20)){const cached=await cache.get('revision:'+old.hash),v=cached||await drive.read(old);if(!cached)await cache.put('revision:'+old.hash,v);if(same(l,v)){base={data:v,hash:old.hash};break;}}
   }
   if(base&&!group.length){result.conflicts++;continue;}

   let merged=l,parents=unique.map(x=>x.hash).sort();
   if(unique.length){
    const values=[];
    for(const h of unique){if(base?.hash===h.hash)values.push(base.data);else{const cached=await cache.get('revision:'+h.hash);const v=cached||await drive.read(h);if(!cached)await cache.put('revision:'+h.hash,v);values.push(v);}}
    if(!l)merged=values[0];
    for(const r of values){
     if(same(merged,r))continue;
     if(!base?.data){result.conflicts++;merged=null;break;}
     const m=mergeGardenRecord(base.data,merged,r);if(m.conflict){result.conflicts++;merged=null;break;}merged=m.data;
    }
   }
   if(!merged)continue;
   const already=unique.length===1&&same(merged,await (async()=>{const h=unique[0];return base?.hash===h.hash?base.data:await cache.get('revision:'+h.hash)})());
   const mh=already?unique[0].hash:await hashJson({data:merged,parents});
   if(p&&!same(l,merged)||!p){
    // Guard against edits made while network requests were in flight. Preserve
    // local legacy photo bytes if this device has not yet migrated them.
    const applied={...merged};
    if(p?.coverPhoto&&!applied.coverPhotoId)applied.coverPhoto=p.coverPhoto;
    if(p?.photo&&!applied.photoId)applied.photo=p.photo;
    if(p?.photos?.some(x=>x.data)&&!applied.photos?.some(x=>x.photoId))applied.photos=p.photos;
    if(!await apply(key,raw,JSON.stringify(applied))){result.pendingRecords++;continue;}
   }
   if(!already){await drive.create('record',mh,merged,key,parents);result.records++;}
   await cache.put(baseKey,{data:merged,hash:mh});await cache.put('revision:'+mh,merged);
  }catch{result.failed++;}
 }
 // Images run independently of metadata. A missing or failed photo leaves
 // the plant and journal available and is retried on the next pass.
 result.pendingPhotos+=Object.entries(entries()).filter(([k,v])=>gardenKey(k)&&typeof v==='string'&&v.includes('data:image/jpeg;base64,')).length;
 const ids=new Set(Object.entries(entries()).filter(([k])=>gardenKey(k)).flatMap(([k,v])=>gardenPhotoIds(gardenRecord(k,v))));
 for(const hash of ids){check();try{
  const blob=await cache.get('image:'+hash),remote=photos.get(hash);
  if(blob&&!remote){await drive.create('photo',hash,blob);result.photos++;}
  else if(remote&&!blob){await cache.put('image:'+hash,await drive.read(remote));result.photos++;}
  else if(!blob&&!remote)result.pendingPhotos++;
 }catch{result.pendingPhotos++;}}
 return result;
}

const references={
 'euphorbia pulcherrima':{file:'poinsettia',credit:'Sarah Stierch (Missvain), CC0',url:'https://commons.wikimedia.org/wiki/File:Euphorbia_pulcherrima_-_December_2024_-_Sarah_Stierch.jpg'},
 'kalanchoe blossfeldiana':{file:'flaming-katy',credit:'Jothisettu, CC0',url:'https://commons.wikimedia.org/wiki/File:Kalanchoe_blossfeldiana,_also_known_as_Flaming_Katy_or_Florist_Kalanchoe.jpg'}
};
export const gardenReference=scientific=>{const name=String(scientific||'').trim().toLowerCase();return references[name]||Object.entries(references).find(([key])=>name.startsWith(key+' ('))?.[1]||null;};
export function gardenPhotoMarkup(hash,scientific,esc,thumb=false){
 const ref=gardenReference(scientific);
 const pathname=ref?'./assets/plants/'+ref.file+(thumb?'-thumb':'')+'.jpg':'';
 if(validPhotoId(hash))return `<img data-garden-image="${esc(hash)}" data-garden-thumb="${thumb?'yes':'no'}" ${pathname?`src="${pathname}"`:''} alt="${pathname?'Reference photo until your photo is available':'Plant photograph pending'}" loading="lazy"><small class="vd-photo-pending">Your photo is saved separately.</small>`;
 if(pathname)return `<img src="${pathname}" alt="Reference photograph of ${esc(scientific)}" loading="lazy"><small class="vd-reference-label">Reference photo</small>`;
 return '<span class="vd-neutral-photo" role="img" aria-label="No photograph yet">🌿</span>';
}
// Render a small thumbnail from an already cached image, only when needed.
// Persist it separately; original compressed photo is retained.
export async function hydrateGardenImages(root,cache,active=()=>true){
 const nodes=[...root.querySelectorAll('img[data-garden-image]')];
 for(const img of nodes){
  if(!active()||!img.isConnected)continue;
  const hash=img.dataset.gardenImage;if(!validPhotoId(hash))continue;
  try{
   let blob=img.dataset.gardenThumb==='yes'?await cache.get('thumb:'+hash):null;
   if(!blob){blob=await cache.get('image:'+hash);if(blob&&img.dataset.gardenThumb==='yes'){
    const {optimiseImage,imageProfiles}=await import('./image-optimisation.js?v=0.4.520');
    const small=await optimiseImage(blob,{...imageProfiles.shared,dimension:260,minimum:160,bytes:35000});await cache.put('thumb:'+hash,small);blob=small;
   }}
   if(!blob||!active()||!img.isConnected)continue;
   const url=URL.createObjectURL(blob);img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;img.alt='Your plant photograph';img.nextElementSibling?.classList.contains('vd-photo-pending')&&img.nextElementSibling.remove();
  }catch{/* The reference or local placeholder stays visible. */}
 }
}
