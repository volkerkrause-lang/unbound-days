import {createGardenCache,openGardenDrive,mergeGardenRecord} from './verdant-storage.js?v=0.4.541';
import {sha256} from './private-media.js?v=0.4.541';
import {sameNotebookValue as same} from './sync.js?v=0.4.541';
import {cleanBook,cleanReadingRoom,validReadingEvent,cleanReadingEvent} from './reading-room-data.js?v=0.4.541';
export const readingRecordKey=k=>typeof k==='string'&&/^reading-room:(book|log|schedule|settings):[A-Za-z0-9_-]{1,100}$/.test(k);
export function readingRecord(key,raw){try{
 const p=JSON.parse(raw);if(!readingRecordKey(key)||!p||key!==('reading-room:'+p.type+':'+p.id))return null;
 const clean=p.type==='book'?cleanBook(p.data):p.type==='log'?cleanReadingRoom({version:1,books:[],logs:[p.data],goal:120})?.logs[0]:p.type==='schedule'?cleanReadingEvent(p.data):null;
 if(clean)return clean.id===p.id&&same(clean,p.data)&&same(p,{type:p.type,id:p.id,data:clean})?p:null;
 if(['book','log','schedule'].includes(p.type))return null;
 if(p.type==='settings')return p.id==='goal'&&Number.isInteger(p.data)&&p.data>=5&&p.data<=10080&&same(p,{type:p.type,id:p.id,data:p.data})?p:null;
 return null;
 }catch{return null;}}
export const privateReadingCache=scope=>createGardenCache('reading-room:'+scope);
export const openReadingDrive=(session,scope)=>openGardenDrive(session,scope,{tag:'ringboundReadingRoom',namespacePrefix:'ringbound-reading-room-v1:',recordKey:readingRecordKey,parseRecord:readingRecord,label:'reading-room'});
const stable=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
const hashJson=x=>sha256(new TextEncoder().encode(stable(x)));
export function libraryRecords(data,events){
 const out=new Map();
 for(const [type,items] of [['book',data.books],['log',data.logs],['schedule',events.map(cleanReadingEvent).filter(Boolean)]]){
  for(const data of items){const record={type,id:data.id,data};const key='reading-room:'+type+':'+data.id;if(readingRecord(key,JSON.stringify(record)))out.set(key,record);}
 }
 out.set('reading-room:settings:goal',{type:'settings',id:'goal',data:data.goal});return out;
}
function chooseRecord(base,local,remote){
 if(!local)return {data:remote};
 // Explicit deletions outrank stale edits, even when the tombstone was
 // the shared baseline. Re-adding a book creates a fresh record.
 if(local.type==='book'||local.type==='log'||local.type==='schedule'){
  if(local.data?.deleted||remote.data?.deleted)return {data:local.data?.deleted?local:remote};
 }
 if(same(local,remote)||same(base,remote))return {data:local};
 if(same(base,local))return {data:remote};
 if(!base&&local.type==='settings'&&local.data===120)return {data:remote};
 if(!base)return {conflict:true};
 if(local.type==='book'&&remote.type==='book'){
  const b=structuredClone(base.data),l=structuredClone(local.data),r=structuredClone(remote.data);
  const updatedAt=Math.max(l.updatedAt||0,r.updatedAt||0);delete b.updatedAt;delete l.updatedAt;delete r.updatedAt;
  // Reading/playback positions are intentional latest values (including
  // rewinding); metadata edits to unrelated fields still merge.
  for(const key of ['position','page','lastOpened','speed','sleep','duration','chapter']){
   if(!same(l[key],b[key])&&!same(r[key],b[key])&&!same(l[key],r[key])){
    if(local.data.updatedAt>remote.data.updatedAt)r[key]=l[key];else l[key]=r[key];
   }
  }
  const merged=mergeGardenRecord(b,l,r);if(merged.conflict)return {conflict:true};
  return {data:{...local,data:{...merged.data,updatedAt}}};
 }
 const merged=mergeGardenRecord(base,local,remote);
 return merged.conflict?{conflict:true}:{data:merged.data};
}
export async function syncReadingRoom({drive,cache,records,apply,active=()=>true}){
 const check=()=>{if(!active())throw Error('Reading Room sync paused.');};check();
 const files=await drive.list(),groups=new Map(),result={uploaded:0,downloaded:0,conflicts:0,pending:0};
 for(const f of files)if(f.kind==='record'&&readingRecordKey(f.key)){if(!groups.has(f.key))groups.set(f.key,[]);groups.get(f.key).push(f);}
 for(const key of new Set([...records().keys(),...groups.keys()])){
  check();try{
   const expected=records().get(key)||null,group=groups.get(key)||[],parents=new Set(group.flatMap(f=>f.parents)),heads=[...new Map(group.filter(f=>!parents.has(f.hash)).map(f=>[f.hash,f])).values()];
   const baseKey='base:'+drive.namespace+':'+key,base=await cache.get(baseKey);
   if(group.length&&!heads.length||base&&!group.length){result.conflicts++;continue;}
   const values=[];for(const f of heads){let data=await cache.get('revision:'+f.hash);check();if(!data){data=await drive.read(f);check();if(!readingRecord(key,JSON.stringify(data)))throw Error('Invalid private revision');await cache.put('revision:'+f.hash,data);}if(!readingRecord(key,JSON.stringify(data)))throw Error('Invalid private revision');values.push(data);}
   check();let chosen=expected;
   for(const remote of values){const merged=chooseRecord(base?.data,chosen,remote);if(merged.conflict){chosen=null;result.conflicts++;break;}chosen=merged.data;}
   if(!chosen||!readingRecord(key,JSON.stringify(chosen)))continue;
   if(!same(expected,chosen)){if(!await apply(key,expected,chosen)){result.pending++;continue;}result.downloaded++;}
   const headHashes=heads.map(x=>x.hash).sort();
   const existing=values.length===1&&same(values[0],chosen)?heads[0].hash:null;
   const hash=existing||await hashJson({data:chosen,parents:headHashes});
   check();if(!existing){await drive.create('record',hash,chosen,key,headHashes);result.uploaded++;}
   check();await cache.put(baseKey,{hash,data:chosen});check();await cache.put('revision:'+hash,chosen);
  }catch{result.pending++;}
 }
 return result;
}
