import {notebookContent,mergeNotebook,sameNotebookValue} from './sync.js?v=0.4.544';
import {shoppingListName} from './tasks.js?v=0.4.544';
export const scopeKey=(id)=>id?`unbound-days-v1-account-${id}`:'unbound-days-v1';
// Keep the on-disk meal JSON string unchanged; decode validated records only for a three-way merge.
const mealKey='meal-planner:data';
const mealRecord=value=>value&&typeof value==='object'&&!Array.isArray(value)&&['recipes','meals'].every(k=>Array.isArray(value[k])&&value[k].every(r=>r&&typeof r.id==='string'&&r.id)&&new Set(value[k].map(r=>r.id)).size===value[k].length);
export const cloudContent=state=>{
 const content=structuredClone(notebookContent(state));
 // Budgets used to be nested as opaque JSON strings inside entries. Decode
 // them for cloud reconciliation so item edits, ordering and deletion are
 // merged by stable IDs instead of replacing the entire monthly planner.
 for(const [key,value] of Object.entries(content.entries||{}))if((/^budget:.+:data$/.test(key)||key===mealKey)&&typeof value==='string'){
  try{const parsed=JSON.parse(value);if(key===mealKey?mealRecord(parsed):parsed?.version===1&&parsed.months&&typeof parsed.months==='object')content.entries[key]=parsed;}catch{/* Preserve malformed legacy bytes for validation/recovery. */}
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
  if((key===mealKey&&mealRecord(value))||(/^budget:.+:data$/.test(key)&&value?.version===1&&value.months&&typeof value.months==='object'))
   result[key]=JSON.stringify(value);
 }
 return result;
}
export const storedContent=content=>({...content,entries:notebookEntries(content.entries)});
export async function fingerprint(state){
 const bytes=new TextEncoder().encode(JSON.stringify(cloudContent(state)));
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
}
// This local integrity seal is not authentication. It binds an acknowledged
// cloud base to its account and revision, so a fresh browser process can use
// a small revision check without trusting arbitrary legacy/recovery data.
// Seals are generated only from validated server responses or verified writes.
export async function acknowledgedBaseSeal(identity,revision,base){
 if(typeof identity!=='string'||!identity||!Number.isSafeInteger(Number(revision))||Number(revision)<1||!base)return null;
 try{
  const bytes=new TextEncoder().encode(JSON.stringify({v:1,identity,revision:Number(revision),base:cloudContent(base)}));
  return 'v1:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 }catch{return null;}
}
export async function reusableAcknowledgedBase(identity,cached){
 if(!cached?.baseSeal||cached.partialTaskBase?.length||Array.isArray(cached.partialRecipeBase))return false;
 return cached.baseSeal===await acknowledgedBaseSeal(identity,cached.revision,cached.base);
}
// A local revision/base travels atomically with the durable draft. Failed writes
// leave it unchanged, so a reload can safely retry or merge with newer cloud data.
// A notebook-level conflict need not hold up independent new dated tasks
// or newly added items in an existing notebook shopping list.
// Never edit, move or restore an existing task through this narrower path.
export function independentDatedTasks(state,remote){
 const prior=state._cloud;
 if(!prior?.revision||!remote?.revision||!Array.isArray(prior.base?.tasks)||!Array.isArray(remote.data?.tasks))return [];
 const seen=new Set([...prior.base.tasks,...(prior.partialTaskBase||[]),...remote.data.tasks].map(t=>t?.id));
 for(const item of [...(prior.base.trash||[]),...(remote.data.trash||[]),...(state.trash||[])])if(item?.collection==='tasks')seen.add(item.item?.id);
 const lists=new Set(['local',...(remote.data.settings?.taskLists||[]).filter(l=>!l.googleList&&!l.unavailable&&!String(l.id).startsWith('gt:')).map(l=>l.id)]);
 const shoppingIds=notebook=>new Set((notebook.settings?.taskLists||[]).filter(l=>l.id&&!l.googleList&&!l.unavailable&&!String(l.id).startsWith('gt:')&&(shoppingListName(l.title)||l.shoppingSource)).map(l=>l.id));
 const sourceShopping=shoppingIds(state),destinationShopping=shoppingIds(remote.data);
 const counts=new Map();
 for(const task of state.tasks)counts.set(task.id,(counts.get(task.id)||0)+1);
 return state.tasks.filter(t=>typeof t.id==='string'&&t.id&&counts.get(t.id)===1&&!seen.has(t.id)&&
  typeof t.title==='string'&&t.title.trim()&&((typeof t.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.date))||((t.date===''||t.date==null)&&sourceShopping.has(t.listId)&&destinationShopping.has(t.listId)))&&
  // Calendar's task form stamps taskOriginDevice even on notebook-only tasks.
  // Google destinations and linked/uncertain tasks are already excluded.
  !t.deleted&&!t.archived&&!t.google&&!t.googleTask&&!t.taskSyncUncertain&&!t.taskConflict&&!t.taskSyncError&&
  !t.parentId&&!t.ideaId&&lists.has(t.listId||'local')).map(t=>structuredClone(t));
}
// Diagnostic output deliberately contains fixed labels and counts only.
export function notebookConflictSummary(conflicts){
 const counts=new Map();
 for(const {path} of conflicts||[]){
  const [area,field]=Array.isArray(path)?path:[];
  const group=area==='settings'&&['navigationOrder','customTabs','plannerToolTabs','surveyTab'].includes(field)?'Notebook tabs':
   area==='entries'&&field===mealKey?'Cookbook & meal planner':
   area==='entries'&&typeof field==='string'&&field.startsWith('budget:')?'Budgets':
   area==='entries'&&typeof field==='string'&&field.startsWith('form:')?'Forms':
   ({tasks:'Tasks',notes:'Notes',events:'Calendar events',ink:'Handwriting',entries:'Notebook pages',settings:'Preferences',travel:'Travel plans',habits:'Habits',collections:'Collections',bookmarks:'Bookmarks',trash:'Recently deleted items'})[area]||'Other notebook changes';
  const label=typeof group==='string'?group:'Other notebook changes';
  counts.set(label,(counts.get(label)||0)+1);
 }
 return [...counts].sort(([a],[b])=>a.localeCompare(b));
}
export function reconcile(state,remote,empty){
 const local=cloudContent(state),base=cloudContent(state._cloud?.base||empty);
 // The rest of the old base must stay unchanged until the conflict is reviewed.
 for(const task of state._cloud?.partialTaskBase||[])if(!base.tasks.some(t=>t.id===task.id))base.tasks.push(structuredClone(task));
 const theirs=cloudContent(remote?.data||empty);
 if(base.entries?.[mealKey]===undefined&&mealRecord(local.entries?.[mealKey])&&mealRecord(theirs.entries?.[mealKey]))base.entries[mealKey]={recipes:[],meals:[]};
 if(Array.isArray(state._cloud?.partialRecipeBase)&&mealRecord(base.entries?.[mealKey]))base.entries[mealKey].recipes=structuredClone(state._cloud.partialRecipeBase);
 const merged=mergeNotebook(base,local,theirs);
 return {...merged,revision:remote?.revision||0,base:theirs};
}
// A conflict in an unrelated notebook page must not stop the cookbook.
 // Only merge recipes with a known common base and no conflicting recipe fields.
 // Keep the cloud meal plan, other entries, and local unsaved changes untouched.
export function independentCookbook(state,remote,result){
 if(!state._cloud?.revision||!remote?.revision)return null;
 const base=cloudContent(state._cloud.base||{}).entries?.[mealKey];
 const local=cloudContent(state).entries?.[mealKey],cloud=cloudContent(remote.data).entries?.[mealKey];
 const merged=result.data?.entries?.[mealKey];
 if(!mealRecord(base)||!mealRecord(local)||!mealRecord(cloud)||!mealRecord(merged))return null;
 if(result.conflicts.some(c=>!c.path.length||c.path[0]==='entries'&&(c.path.length===1||c.path[1]===mealKey&&(c.path.length<=2||c.path[2]==='recipes'))))return null;
 const recipes=merged.recipes;
 if(sameNotebookValue(recipes,local.recipes)&&sameNotebookValue(recipes,cloud.recipes))return null;
 // Never strand a planned meal or cooked batch from the other device.
 const ids=new Set(recipes.map(r=>r.id));
 const removed=cloud.recipes.filter(r=>!ids.has(r.id));
 if(removed.some(r=>[...cloud.meals,...(cloud.batches||[])].some(m=>m.recipeId===r.id)||(remote.data.events||[]).some(e=>e.mealPlannerRecipeId===r.id)))return null;
 return {local:local.recipes,cloud:cloud.recipes,recipes,entry:JSON.stringify({...cloud,recipes})};
}
// Only use the new protocol if every changed value is an existing Flashcard
// Studio record shape. No physical deletion or changes in another module.
const learningRecordKey=key=>/^learning:(deck|card|review):[A-Za-z0-9_-]{1,100}$/.test(key);
const structuredLearningRecord=(key,value)=>learningRecordKey(key)&&value&&typeof value==='object'&&!Array.isArray(value)&&
 validNotebookEntry(key,value)&&(!Object.hasOwn(value,'deleted')||typeof value.deleted==='boolean');
// Only namespace families whose existing on-disk values are strings are
// eligible. Preserve the same whole-record merge unit for opaque JSON strings.
// Physical deletes, other top-level collections and unknown shapes still use
// the legacy snapshot path. No new state format or storage key.
const privateStringKey=key=>/^(?:(?:day|week|month|year|note|idea|form|shopping|savings|diy-workshop):[A-Za-z0-9_.:-]{1,250}|meal-planner:data)$/.test(key);
const incrementalKey=key=>learningRecordKey(key)||privateStringKey(key);
const incrementalRecord=(key,value)=>structuredLearningRecord(key,value)||(privateStringKey(key)&&typeof value==='string');
function entryPatch(base,content,accept){
 const {entries:before,...oldRest}=base||{}, {entries:after,...newRest}=content||{};
 if(!before||!after||!sameNotebookValue(oldRest,newRest))return null;
 const changed={};
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  if(sameNotebookValue(before[key],after[key]))continue;
  const value=key===mealKey?notebookEntries({[key]:after[key]})[key]:after[key];
  if(!accept(key,value))return null;
  changed[key]=structuredClone(value);
 }
 const count=Object.keys(changed).length;
 if(!count||count>1000)return null;
 return changed;
}
export const learningPatch=(base,content)=>entryPatch(base,content,structuredLearningRecord);
export const notebookEntryPatch=(base,content)=>entryPatch(base,content,incrementalRecord);
function reconstructDelta(base,revision,minRevision,value,accept){
 if(!value||Number(value.base_revision)!==Number(revision)||!Number.isSafeInteger(Number(value.revision))||
    Number(value.revision)<=Number(revision)||Number(value.revision)<Number(minRevision)||
    !value.changes||typeof value.changes!=='object'||Array.isArray(value.changes))return null;
 const keys=Object.keys(value.changes);
 if(!keys.length||!keys.every(key=>accept(key,value.changes[key])))return null;
 return {revision:Number(value.revision),data:{...storedContent(structuredClone(base)),entries:{...notebookEntries(base.entries),...structuredClone(value.changes)}}};
}
export const reconstructLearningDelta=(base,revision,minRevision,value)=>reconstructDelta(base,revision,minRevision,value,structuredLearningRecord);
export const reconstructNotebookEntryDelta=(base,revision,minRevision,value)=>reconstructDelta(base,revision,minRevision,value,incrementalRecord);
// Reserved journal keys can never be ordinary private entry keys. Retain the
// existing whole-section merge semantics (including array ordering/deletions).
// Older clients reject these marker keys and safely fetch the full notebook.
const sectionTypes=Object.freeze({tasks:'array',events:'array',notes:'array',habits:'array',collections:'array',trash:'array',bookmarks:'array',travel:'object',ink:'object',settings:'object'});
const sectionName=key=>typeof key==='string'&&key.startsWith('$section:')&&Object.hasOwn(sectionTypes,key.slice(9))?key.slice(9):null;
const sectionRecord=(key,value)=>{const name=sectionName(key);return !!name&&(sectionTypes[name]==='array'?Array.isArray(value):!!value&&typeof value==='object'&&!Array.isArray(value));};
export function notebookSectionPatch(base,content){
 if(!base?.entries||!content?.entries)return null;
 const changes={};
 for(const key of new Set([...Object.keys(base.entries),...Object.keys(content.entries)])){
  if(sameNotebookValue(base.entries[key],content.entries[key]))continue;
  const value=key===mealKey?notebookEntries({[key]:content.entries[key]})[key]:content.entries[key];
  if(!incrementalRecord(key,value))return null;
  changes[key]=structuredClone(value);
 }
 for(const name of new Set([...Object.keys(base),...Object.keys(content)])){
  if(name==='entries'||sameNotebookValue(base[name],content[name]))continue;
  const key='$section:'+name;
  if(!sectionRecord(key,content[name]))return null;
  changes[key]=structuredClone(content[name]);
 }
 const count=Object.keys(changes).length;
 return count>0&&count<=1000?changes:null;
}
export function reconstructNotebookSectionDelta(base,revision,minRevision,value){
 if(!value||Number(value.base_revision)!==Number(revision)||!Number.isSafeInteger(Number(value.revision))||
    Number(value.revision)<=Number(revision)||Number(value.revision)<Number(minRevision)||
    !value.changes||typeof value.changes!=='object'||Array.isArray(value.changes))return null;
 const keys=Object.keys(value.changes);
 if(!keys.length||!keys.every(key=>incrementalRecord(key,value.changes[key])||sectionRecord(key,value.changes[key])))return null;
 const data=storedContent(structuredClone(base));
 for(const key of keys){
  const name=sectionName(key);
  if(name)data[name]=structuredClone(value.changes[key]);
  else data.entries[key]=structuredClone(value.changes[key]);
 }
 return {revision:Number(value.revision),data};
}
const missingLearningRPC=error=>['PGRST202','42883'].includes(error?.code);
export const cloudSaveDelay=(first,now)=>Math.max(0,Math.min(3000,10000-(now-first)));
// Classify only transport/auth/quota failures here. A database validation or
// revision conflict is NOT a transport outage and keeps its original semantics.
export function cloudFailureKind(error,status){
 const code=String(error?.code||''),http=Number(status??error?.status??error?.statusCode),message=String(error?.message||error||'');
 if(http===402||http===429||/quota|rate.?limit|payment required|resource.?exhausted|usage limit|too many requests|bandwidth limit/i.test(message))return 'quota';
 if(http===401||http===403||['PGRST301','PGRST302','PGRST303'].includes(code)||/jwt expired|invalid jwt|access token expired/i.test(message))return 'access';
 if(http===0||http===408||http>=500||error?.name==='AbortError'||/failed to fetch|fetch failed|network|load failed|timed? ?out|service unavailable|bad gateway|gateway timeout|connection interrupted/i.test(message))return 'network';
 return null;
}
const retryBounds={quota:[300000,7200000],access:[60000,1800000],network:[20000,1800000]};
const maxRetryDelay=86400000;
// Device/account scoped operational state only: no notebook bytes, tokens,
// request URLs or provider error text. A reload must not reset a quota pause.
function createCloudRetry({storage,key,now}){
 let record=null;
 const read=()=>{
  if(!storage||!key)return;
  try{
   const value=JSON.parse(storage.getItem(key)||'null'),at=now();
   if(!value||!Object.hasOwn(retryBounds,value.kind)||!Number.isInteger(value.attempts)||value.attempts<1||value.attempts>16||
      !Number.isFinite(value.observedAt)||!Number.isFinite(value.until)||value.observedAt>at+60000||
      value.until<=value.observedAt||value.until-value.observedAt>maxRetryDelay)return;
   if(!record||value.observedAt>record.observedAt||value.observedAt===record.observedAt&&value.until>record.until)record=value;
  }catch{/* private storage unavailable; use process-local pause */}
 };
 const write=value=>{record=value;try{if(storage&&key){if(value)storage.setItem(key,JSON.stringify(value));else storage.removeItem(key);}}catch{}};
 const failure=(kind,error)=>{
  read();const at=now(),attempts=Math.min(16,record?.kind===kind?(record.attempts||0)+1:1),[base,max]=retryBounds[kind];
  let retryAfter=Number(error?.retryAfter);
  if(!Number.isFinite(retryAfter)&&typeof error?.retryAfter==='string')retryAfter=(Date.parse(error.retryAfter)-at)/1000;
  const absolute=Number(error?.retryAt);
  const requested=Math.max(0,Number.isFinite(retryAfter)?retryAfter*1000:0,Number.isFinite(absolute)?absolute-at:0);
  const delay=Math.min(maxRetryDelay,Math.max(requested,Math.min(max,base*2**(attempts-1))));
  const manualAfter=at+Math.min(delay,Math.max(15000,Math.min(requested,maxRetryDelay)));
  write({kind,attempts,observedAt:at,until:at+delay,manualAfter});
 };
 return {failure,success:startedAt=>{read();if(record&&record.observedAt<=startedAt)write(null);},get state(){read();return record&&{...record};},allowed(manual=false){
  read();const at=now();return !record||at>=record.until||(manual&&at>=Math.max(record.observedAt+15000,Number(record.manualAfter)||0));
 }};
}

export function createSync({client,getState,apply,persist,checkLocal=async()=>true,empty,conflict,status,receiveTasks,receiveRecipes,canReceiveRecipes=()=>false,render=()=>{},setCloud,active=()=>true,blocked=()=>false,editing=()=>false,validate=()=>{},cacheIdentity=null,retryStorage=null,now=Date.now}){
 let busy=false,again=false,timer,queuedAt=null,checked=false,requireFullRead=true,pendingRender=false,lastStage='not checked',learningProtocol=true,expandedEntries=true,sectionProtocol=!!cacheIdentity;
 // Last validated server snapshot, scoped to this active sync engine only.
 // In a conflict the durable acknowledged base MUST stay at its old revision;
 // this separate in-memory copy avoids repeatedly downloading the same remote.
 let lastRemote=null;
 // Counts and estimated uncompressed JSON bytes only; never retain payloads or send analytics.
 const usage={metadataReads:0,notebookReads:0,writes:0,receiptChecks:0,receiptConfirmed:0,learningReads:0,learningWrites:0,reopenReuse:0,downloadBytes:0,uploadBytes:0,failedAttempts:0,pausedChecks:0};
 const retry=createCloudRetry({storage:retryStorage,key:cacheIdentity?scopeKey(cacheIdentity)+'-cloud-retry-v1':null,now});
 const pauseStatus='Saved locally · cloud retry needed';
 function transportError(result){
  if(!result?.error)return;
  const kind=cloudFailureKind(result.error,result.status);if(!kind)return;
  throw Object.assign(new Error(result.error.message||'Cloud service unavailable'),{cloudKind:kind,status:result.status??result.error.status,code:result.error.code,retryAfter:result.error.retryAfter??result.headers?.get?.('Retry-After'),retryAt:result.error.retryAt});
 }
 async function cloudRequest(request){
  try{const query=request();
   // Supabase SDK 2.117 retries HTTP 503/520 and failed fetches by default.
   // The notebook circuit owns retries instead; one attempt per operation.
   const result=await (typeof query?.retry==='function'?query.retry(false):query);transportError(result);return result;}
  catch(error){const kind=error?.cloudKind||cloudFailureKind(error);if(!kind||error?.cloudKind)throw error;
   throw Object.assign(new Error(error?.message||'Cloud service unavailable'),{cloudKind:kind,status:error?.status,code:error?.code,retryAfter:error?.retryAfter,retryAt:error?.retryAt});
  }
 }
 function handleFailure(error,label='Saving failed – retry required'){
  if(error?.code==='newer_local_notebook'){if(active())status('Reload needed · newer saved notebook');return {error};}
  if(!active()||blocked())return {error};
  usage.failedAttempts++;const kind=error?.cloudKind;
  // A request interrupted by a known device disconnection is not a server
  // outage. Leave any existing quota/access backoff intact, and let the next
  // online event or fresh startup reconcile the durable draft immediately.
  if(kind==='network'&&globalThis.navigator?.onLine===false){lastStage='device offline';status('Offline – changes pending');return {error};}
  if(kind){retry.failure(kind,error);lastStage='cloud paused · '+kind;status(label.startsWith('Cloud conflict')?label:pauseStatus);}
  else status(label);
  return {error};
 }
 const bytes=value=>{try{return new TextEncoder().encode(JSON.stringify(value)??'').byteLength;}catch{return 0;}};
 async function selectNotebook(columns,kind){
  usage[kind]++;
  const result=await cloudRequest(()=>client.from('notebooks').select(columns).limit(1));
  usage.downloadBytes+=bytes(result.data);
  return result;
 }
 async function writeNotebook(args,name='save_notebook'){
  usage.writes++;if(name==='patch_learning_records')usage.learningWrites++;usage.uploadBytes+=bytes(args);
  const result=await cloudRequest(()=>client.rpc(name,args));
  usage.downloadBytes+=bytes(result.data);
  return result;
 }
 // The existing save_notebook RPC atomically stores p_data, revision and last_request.
 // Verify that exact server-owned receipt, not merely a successful HTTP response.
 // Fall back to the old full comparison on missing/unsupported/stale receipts.
 async function verifySave(revision,requestId,content){
  let receipt;
  try{receipt=await selectNotebook('revision,last_request','receiptChecks');}catch(error){if(error?.cloudKind)throw error;}
  const row=receipt?.data?.[0];
  if(!receipt?.error&&row&&Number(row.revision)===revision&&row.last_request===requestId&&
   (!Object.hasOwn(row,'data')||sameNotebookValue(row.data,storedContent(content)))){
   usage.receiptConfirmed++;return;
  }
  if(!active()||blocked())throw Error('cloud_write_not_confirmed');
  // Some older adapters return full rows even for a projection.
  const actual=!receipt?.error&&row&&Object.hasOwn(row,'data')?receipt:await selectNotebook('data,revision','notebookReads');
  if(actual.error||!actual.data?.[0]||Number(actual.data[0].revision)!==revision||!sameNotebookValue(actual.data[0].data,storedContent(content)))throw Error('cloud_write_not_confirmed');
 }
 function flushRender(){
  if(!pendingRender||!active()||blocked()||editing())return;
  pendingRender=false;
  render();
 }
 async function readRemote(force=false){
  const cached=getState()._cloud;
  let verifiedReopen=false;
  // A corrupt, unsealed, wrong-account or partially reconciled recovery copy
  // follows the original full-read path. Explicit refresh always does so.
  if(!force&&requireFullRead&&await reusableAcknowledgedBase(cacheIdentity,cached)){
   try{validate(cached.base);verifiedReopen=true;}catch{/* full read */}
  }
  const reusableBase=(!requireFullRead||verifiedReopen)&&cached?.revision&&cached.base&&!Array.isArray(cached.partialRecipeBase);
  if(!force&&(reusableBase||lastRemote)){
   const {data:metaRows,error:metaError}=await selectNotebook('revision','metadataReads');if(metaError)throw metaError;
   const meta=metaRows?.[0]||null;
   if(!meta){lastRemote=null;return null;}
   if(reusableBase&&Number(cached.revision)===Number(meta.revision)){
    lastRemote=null;requireFullRead=false;if(verifiedReopen)usage.reopenReuse++;
    return {data:cached.base,revision:meta.revision,baseSeal:cached.baseSeal};
   }
   if(lastRemote&&Number(lastRemote.revision)===Number(meta.revision)){
    requireFullRead=false;return {...lastRemote,fullRead:false};
   }
   // A fresh device or old format always loads a complete notebook. A retained
   // acknowledged base can use a contiguous journal; old clients create gaps.
   if(reusableBase&&learningProtocol&&Number(meta.revision)>Number(cached.revision)&&!cached.partialTaskBase?.length&&
      (sectionProtocol||Object.keys(cached.base.entries||{}).some(expandedEntries?incrementalKey:learningRecordKey))){
    let delta;
    try{
     usage.learningReads++;
     const params={p_base_revision:Number(cached.revision)};usage.uploadBytes+=bytes(params);
     delta=await cloudRequest(()=>client.rpc('read_learning_changes',params));
     usage.downloadBytes+=bytes(delta.data);
     if(missingLearningRPC(delta.error))learningProtocol=false;
     if(!delta.error){
      const reconstructed=(sectionProtocol?reconstructNotebookSectionDelta:reconstructNotebookEntryDelta)(cached.base,cached.revision,meta.revision,delta.data);
      if(reconstructed){
       validate(reconstructed.data);
       reconstructed.baseSeal=await acknowledgedBaseSeal(cacheIdentity,reconstructed.revision,reconstructed.data);
       requireFullRead=false;if(verifiedReopen)usage.reopenReuse++;lastRemote=reconstructed;return reconstructed;
      }
     }
    }catch(error){if(error?.cloudKind)throw error;/* Unsupported/invalid delta: use the compatible full read. */}
   }
  }
  const {data:rows,error}=await selectNotebook('data,revision','notebookReads');if(error)throw error;
  requireFullRead=false;
  const row=rows?.[0]||null;
  if(row){validate(row.data);row.baseSeal=await acknowledgedBaseSeal(cacheIdentity,row.revision,row.data);row.fullRead=true;}
  lastRemote=row&&active()&&!blocked()&&Number.isSafeInteger(Number(row.revision))&&Number(row.revision)>0?row:null;
  return row;
 }
 async function sync(options={}){
  if(!active()||blocked())return;
  flushRender();if(!globalThis.navigator?.onLine)return;
  clearTimeout(timer);queuedAt=null;
  if(busy){again=true;return;}
  if(!retry.allowed(options.manual===true||options.force===true)){usage.pausedChecks++;lastStage='cloud paused · '+retry.state.kind;status(pauseStatus);return {paused:true,retryAt:retry.state.until};}
  const startedAt=now();busy=true;status('Checking cloud…');
  let rounds=0,failed=false,serviceRead=false;
  try{
   do{
    if(++rounds>3){status('Cloud busy · retry shortly');break;}
      again=false;lastStage='read notebook';const remote=await readRemote(options.force===true);serviceRead=true;
    if(!active())return;
    if(blocked()){status('Offline – changes pending');return;}
    if(!await checkLocal()){if(active())status('Reload needed · newer saved notebook');return;}
    if(!active()||blocked())return;
    if(remote){lastStage='validate notebook';validate(remote.data);}
    lastStage='compare notebooks';
    if(!remote&&!getState()._cloud&&sameNotebookValue(cloudContent(getState()),cloudContent(empty()))){checked=true;status('New account · import or start writing');return;}
    const result=reconcile(getState(),remote,empty());
    if(result.conflicts.length)conflict(result);
    const prior=getState()._cloud;
    // A clean open meal picker may receive just the cookbook without applying
    // unrelated remote notebook changes or interrupting the appointment editor.
    const cookbook=receiveRecipes&&setCloud&&(result.conflicts.length||editing()&&canReceiveRecipes())?independentCookbook(getState(),remote,result):null;
    const canApplyCookbook=()=>!editing()||canReceiveRecipes()||sameNotebookValue(cookbook?.recipes,cookbook?.local);
    if(cookbook&&canApplyCookbook()){
      try{
       if(!sameNotebookValue(cookbook.recipes,cookbook.cloud)){
        // Compare-and-swap only the real cloud notebook plus the merged recipes.
        // Use the existing incremental RPC where supported, or the same
        // protected full save for old servers. Never upload unrelated drafts.
        const data={...remote.data,entries:{...remote.data.entries,[mealKey]:cookbook.entry}};
        const requestId=crypto.randomUUID();
        lastStage='save independent cookbook';
        const whole={p_data:data,p_expected_revision:remote.revision,p_request_id:requestId,p_import_hash:null};
        const patch={p_changes:{[mealKey]:cookbook.entry},p_expected_revision:remote.revision,p_request_id:requestId};
        let outcome=learningProtocol&&expandedEntries?await writeNotebook(patch,'patch_learning_records'):await writeNotebook(whole);
        if(missingLearningRPC(outcome.error)){learningProtocol=false;outcome=await writeNotebook(whole);}
        else if(outcome.error?.code==='P0001'&&outcome.error?.message==='invalid_learning_patch'){expandedEntries=false;outcome=await writeNotebook(whole);}
        if(outcome.error?.message?.includes('revision_conflict')){again=true;continue;}
        if(outcome.error)throw outcome.error;
        if(!active()||blocked())return;
        if(Number(outcome.data?.revision)!==Number(remote.revision)+1)throw Error('cookbook_write_not_confirmed');
        lastStage='verify independent cookbook';
        await verifySave(Number(outcome.data.revision),requestId,cloudContent(data));
       }
       if(!active()||blocked())return;
       // A new edit may have begun while the network request was in flight.
       // In that case keep the old common base and retry after the editor.
       const now=cloudContent(getState()).entries?.[mealKey];
       if(getState()._cloud!==prior||!mealRecord(now)||!canApplyCookbook()||!sameNotebookValue(now.recipes,cookbook.local)){
        lastStage='cookbook waiting for editor';status(result.conflicts.length?'Cloud conflict · review in My Account':'Changes waiting for editor');return;
       }
       lastStage='record independent cookbook';
       if(!sameNotebookValue(now.recipes,cookbook.recipes))receiveRecipes(cookbook.recipes);
       setCloud({...prior,partialRecipeBase:structuredClone(cookbook.recipes)});
       await persist();if(!active()||blocked())return;
       pendingRender=true;flushRender();
       again=true;continue;
      }catch(error){failed=true;return handleFailure(error,result.conflicts.length?'Cloud conflict · review in My Account':'Saving failed – retry required');}
    }
    if(result.conflicts.length){
     const additions=independentDatedTasks(getState(),remote);
     if(additions.length&&setCloud){
      // Only append to the server revision just read. Do not upload the
      // conflicting device copy, change other cloud fields or select a side.
      const data={...remote.data,tasks:[...remote.data.tasks,...additions]};
      try{
       lastStage='save independent tasks';
       const {data:written,error}=await writeNotebook({
        p_data:data,p_expected_revision:remote.revision,p_request_id:crypto.randomUUID(),p_import_hash:null
       });
       if(!active()||blocked())return;
       if(error?.message?.includes('revision_conflict')){again=true;continue;}
       if(error)throw error;
       lastStage='verify independent tasks';
       const verified=await readRemote(true);
       if(!active()||blocked())return;
       if(!Number.isSafeInteger(Number(written?.revision))||!verified||Number(verified.revision)<Number(written?.revision)||
        !additions.every(task=>verified.data?.tasks?.some(t=>sameNotebookValue(t,task))))throw Error('task_append_not_confirmed');
       if(getState()._cloud===prior){
        lastStage='record verified tasks on device';
        setCloud({...prior,partialTaskBase:[...(prior.partialTaskBase||[]),...additions]});
        await persist();
       }
       again=true;continue;
      }catch(error){failed=true;return handleFailure(error,'Cloud conflict · review in My Account');}
     }
     // A receiving device may have its own, unrelated notebook conflict.
     // Bring in only tasks that are new since its acknowledged base and
     // absent from its current notebook and trash. Never replace its draft.
     const incoming=receiveTasks&&setCloud&&prior&&remote?.revision>prior.revision?
      independentDatedTasks({...remote.data,_cloud:prior},{data:getState(),revision:prior.revision}):[];
     if(incoming.length&&!editing()){
      lastStage='record incoming tasks on device';
      receiveTasks(incoming);
      setCloud({...prior,partialTaskBase:[...(prior.partialTaskBase||[]),...incoming]});
      await persist();
      if(!active()||blocked())return;
      conflict(reconcile(getState(),remote,empty()));
      pendingRender=true;flushRender();
     }
     lastStage=cookbook&&editing()?'cookbook waiting for editor':incoming.length?(editing()?'incoming tasks waiting for editor':'incoming tasks received'):'conflict; no independent task or recipe changes pending';
     status('Cloud conflict · review in My Account');return;
    }
    const changed=!sameNotebookValue(cloudContent(getState()),result.data);
    // Keep the field on screen until its draft is committed. Editing alone
    // must never block a write when no remote changes need applying.
    if(changed&&editing()){status('Changes waiting for editor');return;}
    if(changed||!prior||prior.revision!==result.revision||(prior.baseSeal||null)!==(remote?.baseSeal||null)||(remote?.fullRead&&!sameNotebookValue(cloudContent(prior.base||empty()),result.base))){
     const metadata={revision:result.revision,base:result.base,...(remote?.baseSeal?{baseSeal:remote.baseSeal}:{})};
     if(changed||!setCloud)apply(storedContent(result.data),metadata);
     else setCloud(metadata);
     await persist();if(!active()||blocked())return;
     if(changed){pendingRender=true;flushRender();}
    }
    checked=true;
    const content=cloudContent(getState());
    if(sameNotebookValue(content,result.base)&&remote){lastStage='verified';status('Saved to cloud');continue;}
    if(!await checkLocal()){if(active())status('Reload needed · newer saved notebook');return;}
    if(!active()||blocked())return;
    if(!sameNotebookValue(cloudContent(getState()),content)){again=true;continue;}
    lastStage='save notebook';
    const requestId=crypto.randomUUID();
    const whole={p_data:storedContent(content),p_expected_revision:result.revision,p_request_id:requestId,p_import_hash:null};
    const patch=learningProtocol&&remote?(sectionProtocol&&expandedEntries?notebookSectionPatch(result.base,content):expandedEntries?notebookEntryPatch(result.base,content):learningPatch(result.base,content)):null;
    const delta=patch?{p_changes:patch,p_expected_revision:result.revision,p_request_id:requestId}:null;
    let outcome;
    if(delta&&bytes(delta)<bytes(whole)){
     outcome=await writeNotebook(delta,'patch_learning_records');
     // Only definitive "function absent" permits a fallback write; ambiguous
     // responses are reconciled on the next sync without retransmitting blindly.
     if(missingLearningRPC(outcome.error)){learningProtocol=false;outcome=await writeNotebook(whole);}
     // A pre-extension server rejects non-learning keys before taking its
     // write lock. PostgreSQL rolls back this exact validation exception.
     // Preserve old-client compatibility without replaying uncertain writes.
     else if(sectionProtocol&&Object.keys(patch).some(sectionName)&&outcome.error?.code==='P0001'&&outcome.error?.message==='invalid_learning_patch'){
      sectionProtocol=false;outcome=await writeNotebook(whole);
     }else if(expandedEntries&&Object.keys(patch).some(privateStringKey)&&outcome.error?.code==='P0001'&&outcome.error?.message==='invalid_learning_patch'){
      expandedEntries=false;outcome=await writeNotebook(whole);
     }
    }else outcome=await writeNotebook(whole);
    const {data:written,error:writeError}=outcome;
    if(writeError){if(writeError.message?.includes('revision_conflict')){status('Another device changed this notebook · retrying');again=true;continue;}throw writeError;}
    if(!active())return;
    if(blocked())return;
    if(!Number.isSafeInteger(Number(written?.revision))||Number(written.revision)!==Number(result.revision)+1)throw Error('cloud_write_not_confirmed');
    lastStage='verify cloud save';
    await verifySave(Number(written.revision),requestId,content);
    if(!active()||blocked())return;
    // Preserve any writing made while this request was in flight.
    const confirmed={revision:Number(written.revision),base:content};
    const baseSeal=await acknowledgedBaseSeal(cacheIdentity,confirmed.revision,content);
    if(!active()||blocked())return;
    if(baseSeal)confirmed.baseSeal=baseSeal;
    lastRemote=null;
    if(setCloud)setCloud(confirmed);
    else apply(storedContent(cloudContent(getState())),confirmed);
    lastStage='record cloud save on device';
    await persist();
    lastStage='verified';
    again=!sameNotebookValue(cloudContent(getState()),content);
    status(again?'Cloud save pending':'Saved to cloud');
   }while(again&&active());
  }catch(e){failed=true;return handleFailure(e);}
  finally{if(serviceRead&&!failed&&active()&&!blocked())retry.success(startedAt);busy=false;}
 }
 function queue(){
  status(globalThis.navigator?.onLine===false?'Offline – changes pending':!retry.allowed()?pauseStatus:'Saving…');
  const now=performance.now();queuedAt??=now;clearTimeout(timer);
  // Writes are already local. Coalesce bursts but never postpone cloud work indefinitely.
  timer=setTimeout(sync,cloudSaveDelay(queuedAt,now));
 }
 return {sync,queue,flushRender,stop(){clearTimeout(timer);queuedAt=null;pendingRender=false;lastRemote=null;},get usage(){const pause=retry.state;return {...usage,retryActive:!!pause&&now()<pause.until};},get retry(){return retry.state;},get busy(){return busy;},get checked(){return checked;},get stage(){return lastStage;}};
}

// Restore device-only defaults before validating a cloud snapshot.
export const validationNotebook=(content,empty)=>({...empty,...storedContent(structuredClone(content)),settings:{...empty.settings,...structuredClone(content.settings)}});

// Share only built-in namespaces and JSON types; never expose entry keys or values.
export function notebookEntryFormatSummary(entries){
 const counts=new Map();
 for(const [key,value] of Object.entries(entries||{})){
  if(validNotebookEntry(key,value))continue;
  const prefix=key.split(':',1)[0];
  const area=['budget','form','shopping','note','cover','day','week','month','year','learning','flashcards','study','task','quick','ideas'].includes(prefix)?prefix:'other';
  const format=value===null?'null':Array.isArray(value)?'array':typeof value;
  const shape=value&&typeof value==='object'&&!Array.isArray(value)?
   ['version','months','items','cards','decks','rows','columns','title','type','id','date'].filter(field=>Object.hasOwn(value,field)).join('/'):'';
  const label=area+' '+format+(shape?' ('+shape+')':'');
  counts.set(label,(counts.get(label)||0)+1);
 }
 return [...counts].sort(([a],[b])=>a.localeCompare(b)).map(([label,n])=>label+': '+n).join(', ');
}

// Flashcard Studio deliberately persists structured records in the notebook.
// Keep the original objects (including media, review history and tombstones)
// intact for three-way merging and backups. Only permit the known record keys.
const learningId=/^[A-Za-z0-9_-]{1,100}$/;
export function validNotebookEntry(key,value){
 if(typeof value==='string')return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 if(key==='learning:settings')return true;
 const match=/^learning:(deck|card|review):([A-Za-z0-9_-]{1,100})$/.exec(key);
 if(!match||value.id!==match[2])return false;
 if(match[1]==='deck')return typeof value.title==='string';
 if(match[1]==='card')return typeof value.deck==='string'&&learningId.test(value.deck)&&
  Array.isArray(value.sides)&&value.sides.every(side=>typeof side==='string');
 return typeof value.card==='string'&&learningId.test(value.card)&&Number.isFinite(value.created)&&
  ['again','hard','good','easy'].includes(value.rating);
}
