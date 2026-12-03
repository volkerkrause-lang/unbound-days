import {notebookContent,mergeNotebook,sameNotebookValue} from './sync.js?v=0.4.21';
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
// Notebook editors and recovery files store writing as strings. Some previous
// releases uploaded decoded budgets. Decode only for merging and present both
// generations in the original format to readers, validators and older clients.
export function notebookEntries(entries){
 if(!entries||typeof entries!=='object'||Array.isArray(entries))return entries;
 const result={...entries};
 for(const [key,value] of Object.entries(result)){
  if(/^budget:.+:data$/.test(key)&&value?.version===1&&value.months&&typeof value.months==='object')
   result[key]=JSON.stringify(value);
 }
 return result;
}
export const storedContent=content=>({...content,entries:notebookEntries(content.entries)});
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
export function createSync({client,getState,apply,persist,empty,conflict,status,render=()=>{},setCloud,active=()=>true,blocked=()=>false,editing=()=>false,validate=()=>{}}){
 let busy=false,again=false,timer,checked=false,requireFullRead=true,pendingRender=false;
 function flushRender(){
  if(!pendingRender||!active()||blocked()||editing())return;
  pendingRender=false;
  render();
 }
 async function readRemote(force=false){
  const cached=getState()._cloud;
  if(!force&&!requireFullRead&&cached?.revision&&cached.base){
   const {data:metaRows,error:metaError}=await client.from('notebooks').select('revision').limit(1);if(metaError)throw metaError;
   const meta=metaRows?.[0]||null;
   if(!meta)return null;
   if(cached.revision===meta.revision)return {data:cached.base,revision:meta.revision};
  }
  const {data:rows,error}=await client.from('notebooks').select('data,revision').limit(1);if(error)throw error;
  requireFullRead=false;
  return rows?.[0]||null;
 }
 async function sync(options={}){
  if(!active()||blocked())return;
  flushRender();if(!globalThis.navigator?.onLine)return;
  if(busy){again=true;return;}busy=true;status('Checking cloud…');
  let rounds=0;
  try{
   do{
    if(++rounds>3){status('Cloud busy · retry shortly');break;}
      again=false;const remote=await readRemote(options.force===true);
    if(!active())return;
    if(blocked()){status('Offline – changes pending');return;}
    if(remote)validate(remote.data);
    if(!remote&&!getState()._cloud&&sameNotebookValue(cloudContent(getState()),cloudContent(empty()))){checked=true;status('New account · import or start writing');return;}
    const result=reconcile(getState(),remote,empty());
    if(result.conflicts.length){conflict(result);status('Cloud conflict · review in My Account');return;}
    const changed=!sameNotebookValue(cloudContent(getState()),result.data);
    // Keep the field on screen until its draft is committed. Editing alone
    // must never block a write when no remote changes need applying.
    if(changed&&editing()){status('Changes waiting for editor');return;}
    const prior=getState()._cloud;
    if(changed||!prior||prior.revision!==result.revision){
     const metadata={revision:result.revision,base:result.base};
     if(changed||!setCloud)apply(storedContent(result.data),metadata);
     else setCloud(metadata);
     await persist();if(!active()||blocked())return;
     if(changed){pendingRender=true;flushRender();}
    }
    checked=true;
    const content=cloudContent(getState());
    if(sameNotebookValue(content,result.base)&&remote){status('Saved to cloud');continue;}
    const requestId=crypto.randomUUID();
    const {data:written,error:writeError}=await client.rpc('save_notebook',{
     p_data:storedContent(content),p_expected_revision:result.revision,p_request_id:requestId,p_import_hash:null
    });
    if(writeError){if(writeError.message?.includes('revision_conflict')){status('Another device changed this notebook · retrying');again=true;continue;}throw writeError;}
    if(!active())return;
    if(blocked())return;
    if(!Number.isInteger(Number(written?.revision)))throw Error('cloud_write_not_confirmed');
    const {data:verifiedRows,error:verifyError}=await client.from('notebooks').select('data,revision').limit(1);
    if(verifyError||!verifiedRows?.[0]||Number(verifiedRows[0].revision)!==Number(written.revision)||!sameNotebookValue(verifiedRows[0].data,storedContent(content)))throw Error('cloud_write_not_confirmed');
    // Preserve any writing made while this request was in flight.
    const confirmed={revision:written.revision,base:content};
    if(setCloud)setCloud(confirmed);
    else apply(storedContent(cloudContent(getState())),confirmed);
    await persist();
    again=!sameNotebookValue(cloudContent(getState()),content);
    status(again?'Cloud save pending':'Saved to cloud');
   }while(again&&active());
  }catch(e){status('Saving failed – retry required');return {error:e};}
  finally{busy=false;}
 }
 function queue(){status(globalThis.navigator?.onLine===false?'Offline – changes pending':'Saving…');clearTimeout(timer);timer=setTimeout(sync,1500);}
 return {sync,queue,flushRender,stop(){clearTimeout(timer);pendingRender=false;},get busy(){return busy;},get checked(){return checked;}};
}

// Restore device-only defaults before validating a cloud snapshot.
export const validationNotebook=(content,empty)=>({...empty,...storedContent(structuredClone(content)),settings:{...empty.settings,...structuredClone(content.settings)}});
