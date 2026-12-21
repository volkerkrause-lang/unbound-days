import {dateKey} from './calendar.js?v=0.4.326';
// Google fields and Unbound metadata deliberately have separate representations.
export const fields=t=>({title:t.title||'',notes:t.notes||'',date:t.date||'',done:!!t.done,parentId:t.parentId||'',deleted:!!t.deleted});
export const remoteFields=t=>({title:t.title||'',notes:t.notes||'',date:t.due?.slice(0,10)||'',done:t.status==='completed',parentId:t.parent||'',deleted:!!t.deleted});
export const body=t=>({title:t.title,notes:t.notes||'',due:t.date?`${t.date}T00:00:00.000Z`:null,status:t.done?'completed':'needsAction',...(!t.done?{completed:null}:{})});
const googleCompletedOn=r=>r?.status==='completed'&&typeof r.completed==='string'&&Number.isFinite(Date.parse(r.completed))?dateKey(new Date(r.completed)):undefined;
const reconcileCompletion=(task,remote,wasDone)=>{if(!task.done)delete task.completedOn;else{const day=googleCompletedOn(remote);if(day&&(!wasDone||!task.completedOn))task.completedOn=day;else if(!wasDone)delete task.completedOn;}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function mergeFields(base,local,remote){const merged={...local},conflicts=[];for(const key of Object.keys(remote)){if(same(local[key],remote[key])||same(base[key],remote[key]))continue;if(same(base[key],local[key]))merged[key]=remote[key];else conflicts.push(key);}return {merged,conflicts};}
export const listKey=(account,id)=>`gt:${account}:${id}`;
export const taskKey=(account,list,id)=>`${listKey(account,list)}:${id}`;
// Absence alone is not proof of deletion. A saved Google tombstone is.
const confirmedDeletion=t=>Boolean(t.googleTask?.account&&t.googleTask?.list&&t.googleTask?.id&&t.googleTask.base?.deleted===true&&t.deleted===true);
const staleMissing=t=>confirmedDeletion(t)&&!t.taskSyncUncertain&&!t.taskSyncError&&t.taskConflict?.reason==='missing'&&!t.taskConflict.remote;
export const needsHiddenTaskReview=t=>Boolean(t.deleted&&(t.taskConflict||t.taskSyncError||t.taskSyncUncertain)&&!staleMissing(t));
const taskFeed=id=>`lists/${encodeURIComponent(id)}/tasks?showCompleted=true&showHidden=true&showDeleted=true&showAssigned=true`;
function settleConfirmedHidden(task,remote){
 if(!task.deleted||task.taskSyncUncertain)return false;
 if(!remote){
  if(!confirmedDeletion(task)||task.taskSyncError||task.taskConflict&&!staleMissing(task))return false;
 }else{
  if(remote.deleted!==true)return false;
  // Never discard a conflict over edits, even when the remote is deleted.
  if(task.taskConflict&&!['missing','confirmed-active'].includes(task.taskConflict.reason))return false;
  const base=task.googleTask.base;
  if(!base||!same({...fields(task),deleted:base.deleted},fields(base)))return false;
  task.googleTask.base={...base,deleted:true};
  task.googleTask.etag=remote.etag||task.googleTask.etag;
 }
 delete task.taskConflict;delete task.taskSyncError;
 return true;
}
export function createTaskSync({api,identity,getState,persist,active=()=>true,status=()=>{},device=()=>''}){
 let busy=false;const verifiedDefaults=new Map();
 async function pages(path){let result=[],token='';do{const r=await api(path+(path.includes('?')?'&':'?')+'maxResults=100'+(token?'&pageToken='+encodeURIComponent(token):''));result.push(...(r.items||[]));token=r.nextPageToken||'';}while(token);return result;}
 async function sync(){
  if(busy)return;busy=true;const state=getState(),account=identity(),tasksReference=state.tasks,settingsReference=state.settings;
  const valid=()=>active()&&getState()===state&&state.tasks===tasksReference&&state.settings===settingsReference&&identity()===account;
  // Quiet refreshes should not write a new notebook save or queue a cloud backup.
  const fingerprint=()=>JSON.stringify([state.settings.taskLists,state.tasks]);
  let persisted=fingerprint();
  const checkpoint=async()=>{
   if(!valid())throw Error('Google account or notebook changed. Reconnect before syncing.');
   const next=fingerprint();if(next===persisted)return;
   await persist();if(!valid())throw Error('Notebook changed during save.');
   persisted=next;
  };
  try{
   if(!account)throw Error('Reconnect Google to synchronise tasks.');
   status('Checking Google Tasks…');
   const remoteLists=await pages('users/@me/lists');if(!valid())return;
   // Use Google's default-list identity, not the translated or editable title.
   // Keep a previous verified mapping when the optional lookup fails.
   let defaultId=verifiedDefaults.get(account);
   if(!defaultId||!remoteLists.some(list=>list.id===defaultId)){
    try{
     const primary=await api('users/@me/lists/@default');
     if(remoteLists.some(list=>list.id&&list.id===primary?.id)){defaultId=primary.id;verifiedDefaults.set(account,defaultId);}
    }catch{} // List/task sync remains usable without this display preference.
    if(!valid())return;
   }
   state.settings.taskLists??=[];
   for(const list of remoteLists){const key=listKey(account,list.id);let local=state.settings.taskLists.find(l=>l.id===key);if(!local){local={id:key,googleList:{id:list.id,account},title:list.title};state.settings.taskLists.push(local);}else local.title=list.title;local.unavailable=false;}
   for(const list of state.settings.taskLists.filter(l=>l.googleList?.account===account))list.unavailable=!remoteLists.some(r=>r.id===list.googleList.id);
   if(defaultId&&remoteLists.some(list=>list.id===defaultId))for(const local of state.settings.taskLists.filter(l=>l.googleList?.account===account)){
    if(local.googleList.id===defaultId)local.googleList.isDefault=true;
    else delete local.googleList.isDefault;
   }
   await checkpoint();
   for(const list of remoteLists){
    const key=listKey(account,list.id),path=`lists/${encodeURIComponent(list.id)}/tasks`;
    const records=await pages(taskFeed(list.id));if(!valid())return;
    const byId=new Map(records.map(t=>[t.id,t]));
    for(const remote of records){let task=state.tasks.find(t=>t.googleTask?.account===account&&t.googleTask.list===list.id&&t.googleTask.id===remote.id);if(!task){if(remote.deleted)continue;task={id:taskKey(account,list.id,remote.id),listId:key,...remoteFields(remote),googleTask:{account,list:list.id,id:remote.id,etag:remote.etag,base:remoteFields(remote)}};reconcileCompletion(task,remote,false);state.tasks.push(task);}}
    const tasks=state.tasks.filter(t=>t.listId===key||t.googleTask?.account===account&&t.googleTask.list===list.id);
    // Parents must be created before children. Imported child records use Google's parent ID.
    tasks.sort((a,b)=>Number(!!a.parentId)-Number(!!b.parentId));
    for(const task of tasks){
     if(!valid())return;
     if(task.archived)continue; // Local archive is a view state; never change or recreate its Google task.
     if(task.googleTask&&task.googleTask.account!==account)continue;
     if(task.googleTask&&task.listId!==key){task.taskSyncError='Moving between lists requires review; original Google task retained.';continue;}
     if(!task.googleTask&&task.taskOriginDevice&&task.taskOriginDevice!==device()){task.taskSyncError='New task will be created by its original device; open that device to finish syncing.';continue;}
     if(task.taskSyncUncertain){task.taskSyncError='Previous save has an unknown outcome. Check Google before resolving; automatic retry paused.';continue;}
     const sent=fields(task),remote=task.googleTask?byId.get(task.googleTask.id):null;
     if(task.googleTask){
      if(settleConfirmedHidden(task,remote))continue;
      if(!remote){task.taskConflict={reason:'missing',local:sent};continue;}
      const theirs=remoteFields(remote),base=task.googleTask.base||theirs;
      const {merged,conflicts}=mergeFields(base,sent,theirs);
      // A deletion conflicts with any independently changed remote/local writing.
      if((sent.deleted!==base.deleted&&!same(theirs,base))||(theirs.deleted!==base.deleted&&!same(sent,base)))conflicts.push('deleted');
      if(conflicts.length){task.taskConflict={reason:'changed',fields:[...new Set(conflicts)],local:sent,remote:theirs,etag:remote.etag,completedOn:googleCompletedOn(remote)};continue;}
      if(task.taskConflict){task.taskConflict={...task.taskConflict,local:sent,remote:theirs,etag:remote.etag,completedOn:googleCompletedOn(remote)};continue;} // Explicit review is required.
      if(theirs.deleted){task.deleted=true;task.googleTask.etag=remote.etag;task.googleTask.base={...base,deleted:true};delete task.taskSyncError;continue;}
      Object.assign(task,merged);reconcileCompletion(task,remote,sent.done);task.googleTask.etag=remote.etag;task.googleTask.base=theirs;
      if(same(merged,theirs))continue;
      if(merged.parentId!==theirs.parentId){task.taskSyncError='Changing an existing subtask parent requires review; original parent retained.';continue;}
      // Parents with subtasks are never deleted implicitly by the API.
      if(merged.deleted&&remote.assignmentInfo){task.taskSyncError='Delete this assigned task in Google after reviewing its source document or space.';continue;}
      if(merged.deleted&&records.some(r=>!r.deleted&&r.parent===remote.id)){task.taskSyncError='Delete or move the subtasks first, then delete this parent.';continue;}
      await checkpoint();
      try{
       const result=await api(path+'/'+encodeURIComponent(remote.id),{method:merged.deleted?'DELETE':'PATCH',headers:{'If-Match':remote.etag},...(merged.deleted?{}:{body:JSON.stringify(body(merged))})});if(!valid())return;
       if(!merged.deleted)reconcileCompletion(task,result,!!task.done);task.googleTask.base=merged.deleted?merged:remoteFields(result);task.googleTask.etag=result?.etag||remote.etag;delete task.taskSyncError;
      }catch(e){if(e.status===412)task.taskConflict={reason:'changed-during-save',local:fields(task)};else task.taskSyncError=e.message;}
     }else if(!task.deleted){
      if(task.parentId){const parent=state.tasks.find(p=>p.id===task.parentId||p.googleTask?.id===task.parentId&&p.listId===key);if(!parent?.googleTask||parent.parentId||parent.deleted){task.taskSyncError='Sync a top-level parent in this list first.';continue;}task.parentId=parent.googleTask.id;sent.parentId=task.parentId;}
      // Tasks insert has no idempotency key. Persist an intent BEFORE POST; never
      // blindly retry after a lost response, reload, or account switch.
      task.taskSyncUncertain={kind:'create',time:new Date().toISOString()};await checkpoint();
      try{const result=await api(path+(task.parentId?'?parent='+encodeURIComponent(task.parentId):''),{method:'POST',body:JSON.stringify(body(sent))});if(!valid())return;
       reconcileCompletion(task,result,!!task.done);task.googleTask={account,list:list.id,id:result.id,etag:result.etag,base:remoteFields(result)};delete task.taskSyncUncertain;delete task.taskSyncError;
      }catch(e){if(e.status&&e.status<500&&![408].includes(e.status))delete task.taskSyncUncertain;task.taskSyncError=e.message;}
     }
     await checkpoint();
    }
   }
   await checkpoint();status(state.tasks.some(t=>t.deleted?needsHiddenTaskReview(t):t.taskConflict||t.taskSyncError||t.taskSyncUncertain)||state.settings.taskLists.some(l=>l.googleList?.account===account&&l.unavailable)?'Google Tasks · review needed':'Google Tasks synchronised');
  }catch(e){status(e.message);throw e;}finally{busy=false;}
 }
 // Read Google only for scoped hidden reviews. Apply evidence, not task
 // contents or pending deletions, and do not process other queued sync writes.
 async function recheckHidden(ids){
  if(busy)throw Error('Google Tasks is busy. Wait a moment and try again.');
  const state=getState(),account=identity(),tasks=state.tasks;
  const allowed=new Set(ids);
  const valid=()=>active()&&getState()===state&&state.tasks===tasks&&identity()===account;
  if(!account||!valid())throw Error('Reconnect the matching Google account in Settings.');
  const targets=new Map();
  for(const task of tasks){
   const link=task.googleTask;
   if(!allowed.has(task.id)||!needsHiddenTaskReview(task)||task.taskSyncUncertain||link?.account!==account||!link.list||!link.id||task.listId!==listKey(account,link.list))continue;
   let items=targets.get(link.list);if(!items)targets.set(link.list,items=[]);
   items.push({task,before:structuredClone(task)});
  }
  const report={confirmed:0,available:0,unverified:0};
  if(!targets.size)return report;
  busy=true;
  try{
   const staged=[];
   for(const [list,items] of targets){
    let rows;
    try{rows=await pages(taskFeed(list));}
    catch(e){if(e.status!==404&&e.status!==410)throw e;report.unverified+=items.length;continue;}
    if(!valid())throw Error('Google account or notebook changed. Recheck again.');
    const index=new Map(rows.map(row=>[row.id,row]));
    for(const {task,before} of items){
     const next=structuredClone(before),remote=index.get(before.googleTask.id);
     if(settleConfirmedHidden(next,remote))report.confirmed++;
     else if(remote&&remote.deleted!==true){
      report.available++;
      next.taskConflict={reason:'confirmed-active',local:fields(before),remote:remoteFields(remote),etag:remote.etag,completedOn:googleCompletedOn(remote)};
     }else{
      report.unverified++;
      next.taskConflict={...(before.taskConflict?.reason==='changed'?before.taskConflict:{}),
       reason:before.taskConflict?.reason==='changed'?'changed':remote?'reported-deleted':'missing',
       local:fields(before),...(remote?{remote:remoteFields(remote),etag:remote.etag,completedOn:googleCompletedOn(remote)}:{remote:undefined,etag:undefined})};
     }
     if(!same(before,next))staged.push({task,before,next});
    }
   }
   const present=new Set(tasks);
   if(!valid()||[...targets.values()].some(items=>items.some(({task,before})=>!present.has(task)||!same(task,before))))throw Error('Some tasks changed while checking. Recheck again.');
   const replace=(target,source)=>{for(const key of Object.keys(target))delete target[key];Object.assign(target,source);};
   try{for(const {task,next} of staged)replace(task,next);if(staged.length)await persist();}
   catch(err){if(valid())for(const {task,next,before} of staged)if(same(task,next))replace(task,before);throw err;}
   if(!valid())throw Error('Google account or notebook changed. Recheck again.');
   return report;
  }finally{busy=false;}
 }
 return {sync,recheckHidden,get busy(){return busy;}};
}
