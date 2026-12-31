// Private incremental cookbook revisions. No network activity until enabled.
// The notebook keeps the original compatible local representation; Drive
// records refer to immutable, content-addressed JPEGs instead of inline bytes.
import {openGardenDrive,gardenPhotoBlob,createGardenCache,validPhotoId} from './verdant-storage.js?v=0.4.514';
import {sha256} from './private-media.js?v=0.4.514';
import {sameNotebookValue as same} from './sync.js?v=0.4.514';
export const cookbookKey='meal-planner:data';
const key=id=>'cookbook:recipe:'+id;
const validKey=k=>typeof k==='string'&&/^cookbook:recipe:[A-Za-z0-9_-]{1,100}$/.test(k);
const stable=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
const hashJson=x=>sha256(new TextEncoder().encode(stable(x)));
function record(k,raw){try{const r=JSON.parse(raw);return validKey(k)&&r&&key(r.id)===k&&typeof r.title==='string'&&Array.isArray(r.ingredients)&&Array.isArray(r.instructions)&&(!r.imageHash||validPhotoId(r.imageHash))&&!String(r.image||'').startsWith('data:')?r:null;}catch{return null;}}
export const cookbookCache=scope=>createGardenCache('cookbook:'+scope);
export const openCookbookDrive=(session,scope)=>openGardenDrive(session,scope,{namespacePrefix:'ringbound-cookbook-v1:',tag:'ringboundCookbook',recordKey:validKey,parseRecord:record,label:'cookbook'});
function parse(raw){try{const d=JSON.parse(raw);return d&&Array.isArray(d.recipes)&&Array.isArray(d.meals)?d:null;}catch{return null;}}
const readRecipes=raw=>parse(raw)?.recipes||[];
async function remoteRecipe(recipe,cache){
 if(!recipe)return null;
 const data=structuredClone(recipe);
 if(String(data.image||'').startsWith('data:')){
  const blob=gardenPhotoBlob(data.image);if(!blob?.size)throw Error('Recipe image cannot be verified.');
  const hash=await sha256(await blob.arrayBuffer());if(!await cache.get('image:'+hash))await cache.put('image:'+hash,blob);
  data.imageHash=hash;delete data.image;
 }
 if(!record(key(recipe.id),JSON.stringify(data)))throw Error('Recipe cannot be verified.');
 return data;
}
async function hydrateRecipe(data,cache,drive,photos){
 const r=structuredClone(data);if(!r.imageHash)return r;
 let blob=await cache.get('image:'+r.imageHash);
 if(!blob){const photo=photos.get(r.imageHash);if(!photo)throw Error('Recipe photograph is not yet available.');blob=await drive.read(photo);await cache.put('image:'+r.imageHash,blob);}
 if(await sha256(await blob.arrayBuffer())!==r.imageHash)throw Error('Recipe photograph could not be verified.');
 const bytes=new Uint8Array(await blob.arrayBuffer());let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
 r.image='data:image/jpeg;base64,'+btoa(str);delete r.imageHash;return r;
}
// Missing local recipes are not deletions; only explicit removedFromCookbook
// flags travel. Conflicting edits are left on both devices, never overwritten.
export async function syncCookbook({drive,cache,entries,apply,active=()=>true}){
 const check=()=>{if(!active())throw Error('Cookbook sync paused.');};check();
 const files=await drive.list(),groups=new Map(),photos=new Map();
 for(const f of files){if(f.kind==='photo')photos.set(f.hash,f);else if(validKey(f.key)){if(!groups.has(f.key))groups.set(f.key,[]);groups.get(f.key).push(f);}}
 const local=readRecipes(entries()[cookbookKey]),ids=new Set([...local.map(r=>key(r.id)),...groups.keys()]);let uploaded=0,downloaded=0,conflicts=0,pending=0;
 const read=async f=>{const cached=await cache.get('revision:'+f.hash);if(cached)return cached;const data=await drive.read(f);await cache.put('revision:'+f.hash,data);return data;};
 for(const k of ids){
  check();try{
   if(!validKey(k)){pending++;continue;}
   const recipe=readRecipes(entries()[cookbookKey]).find(r=>key(r.id)===k)||null,l=await remoteRecipe(recipe,cache),group=groups.get(k)||[],parents=new Set(group.flatMap(f=>f.parents)),heads=[...new Map(group.filter(f=>!parents.has(f.hash)).map(f=>[f.hash,f])).values()];
   const baseKey='base:'+drive.namespace+':'+k;let base=await cache.get(baseKey);
   if(group.length&&!heads.length||base&&!group.length){conflicts++;continue;}
   const values=[];for(const h of heads)values.push(await read(h));check();
   // A reinstalled device can contain an exact older Drive revision but lack
   // its local acknowledgement. Verify ancestry from the sole current head
   // before healing; never guess a base for divergent or unverified edits.
   if(!base&&l&&heads.length===1&&!same(l,values[0])&&!l.removedFromCookbook&&!values[0]?.removedFromCookbook){
    const byHash=new Map(group.map(f=>[f.hash,f])),seen=new Set([heads[0].hash]),todo=[...heads[0].parents];
    while(todo.length&&seen.size<=20){
     const hash=todo.shift();if(seen.has(hash))continue;seen.add(hash);
     const ancestor=byHash.get(hash);if(!ancestor)continue;
     const previous=await read(ancestor);check();
     if(same(l,previous)){base={data:previous,hash};break;}
     todo.push(...ancestor.parents);
    }
   }
   let remote=values[0];
   const removed=values.filter(v=>v?.removedFromCookbook===true);
   // An explicit removal wins over an older live copy, including when the
   // device has no shared base. Keep immutable older revisions for recovery.
   if(values.some(v=>!same(v,remote))){
    if(removed.length&&removed.every(v=>same(v,removed[0])))remote=removed[0];
    else {conflicts++;continue;}
   }
   let chosen=l;
   if(l?.removedFromCookbook===true&&!remote?.removedFromCookbook)
    chosen=remote&&!l.ingredients.length&&!l.instructions.length?{...remote,removedFromCookbook:true}:l;
   else if(remote?.removedFromCookbook===true&&!l?.removedFromCookbook)chosen=remote;
   else if(remote){
    if(!l||same(l,remote))chosen=remote;
    else if(base&&same(l,base.data))chosen=remote;
    else if(base&&same(remote,base.data))chosen=l;
    else {conflicts++;continue;}
   }
   if(!chosen)continue;
   if(chosen.imageHash&&!photos.has(chosen.imageHash)){
    const blob=await cache.get('image:'+chosen.imageHash);if(!blob)throw Error('Recipe photograph pending.');
    const saved=await drive.create('photo',chosen.imageHash,blob);photos.set(chosen.imageHash,saved);
   }
   if(!same(l,chosen)){
    const hydrated=await hydrateRecipe(chosen,cache,drive,photos);check();
    if(!await apply(k,recipe,hydrated)){pending++;continue;}downloaded++;
   }
   const headHashes=heads.map(h=>h.hash).sort();
   const acknowledged=heads.length===1&&same(remote,chosen);
   const hash=acknowledged?heads[0].hash:await hashJson({data:chosen,parents:headHashes});
   if(!acknowledged){await drive.create('record',hash,chosen,k,headHashes);uploaded++;}
   await cache.put(baseKey,{data:chosen,hash});await cache.put('revision:'+hash,chosen);
  }catch{pending++;}
 }
 return {uploaded,downloaded,conflicts,pending};
}
export function applyCookbookRecipe(raw,k,expected,value){
 const d=parse(raw)||{recipes:[],meals:[],batches:[],pantry:[],manualShopping:[],view:'cookbook'};
 if(raw&&!parse(raw))return null;
 const i=d.recipes.findIndex(r=>key(r.id)===k),current=i<0?null:d.recipes[i];
 if(!same(current,expected))return null;
 if(i<0)d.recipes.push(value);else d.recipes[i]=value;
 if(value.removedFromCookbook&&d.selectedRecipe===value.id)d.selectedRecipe='';
 return JSON.stringify(d);
}

// Recover only missing recipe IDs from this notebook's existing local history.
// Explicitly removed recipes stay removed; snapshots never replace current recipes.
export function recoverableCookbookRecipes(raw,history){
 const current=parse(raw),seen=new Set((current?.recipes||[]).map(r=>r.id)),hidden=new Set(),found=new Map();
 if(raw&&!current)return [];
 const rows=(Array.isArray(history)?history:[]).slice().sort((a,b)=>(Date.parse(b?.time)||0)-(Date.parse(a?.time)||0));
 for(const row of rows)for(const r of readRecipes(row?.data?.entries?.[cookbookKey])){
  if(!r||typeof r.id!=='string'||!validKey(key(r.id))||typeof r.title!=='string'||!Array.isArray(r.ingredients)||!Array.isArray(r.instructions))continue;
  if(r.removedFromCookbook===true)hidden.add(r.id);
  else if(!seen.has(r.id)&&!found.has(r.id))found.set(r.id,{recipe:structuredClone(r),time:row.time});
 }
 return [...found.values()].filter(x=>!hidden.has(x.recipe.id));
}
