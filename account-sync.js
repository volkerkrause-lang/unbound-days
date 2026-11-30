import {notebookContent,mergeNotebook,sameNotebookValue} from './sync.js';
export const scopeKey=(id)=>id?`unbound-days-v1-account-${id}`:'unbound-days-v1';
export const cloudContent=state=>{
 const content=structuredClone(notebookContent(state));
 // Budgets used to be nested as opaque JSON strings inside entries. Decode
 // them for cloud reconciliation so item edits, ordering and deletion are
 // merged by stable IDs instead of replacing the entire monthly planner.
 for(const [key,value] of Object.entries(content.entries||{}))if(/^budget:.+:data$/.test(key)&&typeof value==='string'){
  try{const parsed=JSON.parse(value);if(parsed?.version===1&&parsed.months&&typeof parsed.months==='object')content.entries[key]=parsed;}catch{/* Preserve malformed legacy bytes for validation/recovery. */}
 }
 return content;
};
export async function fingerprint(state){
 const bytes=new TextEncoder().encode(JSON.stringify(cloudContent(state)));
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
}
// A local revision/base travels atomically with the durable draft. Failed writes
// leave it unchanged, so a reload can safely retry or merge with newer cloud data.
export function reconcile(state,remote,empty){
 const local=cloudContent(state),base=cloudContent(state._cloud?.base||empty);
 const theirs=cloudContent(remote?.data||empty);
 const merged=mergeNotebook(base,local,theirs);
 return {...merged,revision:remote?.revision||0,base:theirs};
}
export function createSync({client,getState,apply,persist,empty,conflict,status,render=()=>{},active=()=>true,blocked=()=>false,validate=()=>{}}){
 let busy=false,again=false,timer,knownRevision=getState()._cloud?.revision;
 async function readRemote(){
  const cached=getState()._cloud;
  if(knownRevision!==undefined&&cached?.base){
   const {data:metaRows,error:metaError}=await client.from('notebooks').select('revision').limit(1);if(metaError)throw metaError;
   const meta=metaRows?.[0]||null;
   if(!meta){knownRevision=null;return null;}
   if(knownRevision===meta.revision)return {data:cached.base,revision:meta.revision};
  }
  const {data:rows,error}=await client.from('notebooks').select('data,revision').limit(1);if(error)throw error;
  const remote=rows?.[0]||null;knownRevision=remote?.revision??null;return remote;
 }
 async function sync(){
  if(!active()||!globalThis.navigator?.onLine||blocked())return;
  if(busy){again=true;return;}busy=true;status('Checking cloud…');
  let rounds=0;
  try{
   do{
    if(++rounds>3){status('Cloud busy · retry shortly');break;}
    again=false;const remote=await readRemote();
    if(!active())return;
    if(blocked()){status('Saved locally · cloud pending');return;}
    if(remote)validate(remote.data);
    if(!remote&&!getState()._cloud&&sameNotebookValue(cloudContent(getState()),cloudContent(empty()))){status('New account · import or start writing');return;}
    const result=reconcile(getState(),remote,empty());
    if(result.conflicts.length){conflict(result);status('Cloud conflict · review in My Account');return;}
    const changed=!sameNotebookValue(cloudContent(getState()),result.data);
    apply(result.data,{revision:result.revision,base:result.base});await persist();if(!active())return;
    if(changed)render();
    const content=cloudContent(getState());
    if(sameNotebookValue(content,result.base)&&remote){status('Saved to cloud');continue;}
    const requestId=crypto.randomUUID();const {data:written,error:writeError}=await client.rpc('save_notebook',{p_data:content,p_expected_revision:result.revision,p_request_id:requestId,p_import_hash:null});
    if(writeError){if(writeError.message?.includes('revision_conflict')){status('Another device changed this notebook · retrying');again=true;continue;}throw writeError;}
    if(!active())return;
    knownRevision=written.revision;
    // Preserve any writing made while this request was in flight.
    apply(cloudContent(getState()),{revision:written.revision,base:content});await persist();
    again=!sameNotebookValue(cloudContent(getState()),content);
    status(again?'Cloud save pending':'Saved to cloud');
   }while(again&&active());
  }catch(e){status('Saved locally · cloud retry needed');return {error:e};}
  finally{busy=false;}
 }
 function queue(){status('Saved locally · cloud pending');clearTimeout(timer);timer=setTimeout(sync,1500);}
 return {sync,queue,stop(){clearTimeout(timer);},get busy(){return busy;}};
}

// Restore device-only defaults before validating a cloud snapshot.
export const validationNotebook=(content,empty)=>({...empty,...structuredClone(content),settings:{...empty.settings,...structuredClone(content.settings)}});
