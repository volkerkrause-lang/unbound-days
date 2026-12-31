import {preserveRitualPresence,ritualActivityTitle} from './rituals.js?v=0.4.517';
import {mergeRepeatingTableAppends} from './form-tables.js?v=0.4.517';

// Three-way merging preserves unrelated edits and exposes same-field conflicts.
// Database JSON objects can return their keys in a different order. Compare
// their values, preserving array order and JSON's omission of undefined fields.
export function sameNotebookValue(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((value,i)=>sameNotebookValue(value,b[i]));
 const keys=Object.keys(a).filter(key=>a[key]!==undefined),otherKeys=Object.keys(b).filter(key=>b[key]!==undefined);
 return keys.length===otherKeys.length&&keys.every(key=>sameNotebookValue(a[key],b[key]));
}
const same=sameNotebookValue;
const copy=x=>x===undefined?undefined:structuredClone(x);
export function notebookContent(s){const {googleClientId,selectedCalendars,defaultCalendar,backupProvider,taskView,...settings}=s.settings||{};return {version:1,events:s.events||[],tasks:s.tasks||[],notes:s.notes||[],collections:s.collections||[],habits:s.habits||[],travel:s.travel||{trips:[],bookings:[],activities:[],ideaLinks:[],checklists:[],budgetEntries:[],attachments:[]},entries:s.entries||{},ink:s.ink||{},trash:s.trash||[],bookmarks:s.bookmarks||[],settings};}
export function mergeNotebook(base,local,remote){
 const conflicts=[];
 function merge(b,l,r,path){
  if(same(l,r)||same(b,r))return copy(l);
  if(same(b,l))return copy(r);
  // Navigation within the cookbook is not a competing recipe edit. Retain
  // the local view on simultaneous navigation; actual content still merges
  // by stable ID and conflicting same-field edits remain reviewable.
  if(path.length===3&&path[0]==='entries'&&path[1]==='meal-planner:data'&&
   ['view','week','selectedRecipe','editingRecipe','previewRecipe','addMeal','selectedToPlan','recipeSearch','cookingRecipe'].includes(path[2]))return copy(l);
  // A deleted/restored flashcard is not silently combined with a concurrent edit.
  if(path.length===2&&path[0]==='entries'&&/^learning:(deck|card|review):[A-Za-z0-9_-]{1,100}$/.test(path[1])&&
    (Boolean(b?.deleted)!==Boolean(l?.deleted)||Boolean(b?.deleted)!==Boolean(r?.deleted))){
   conflicts.push({path,local:copy(l),remote:copy(r)});return copy(l);
  }
  if(path.length===2&&path[0]==='entries'&&/^form:[a-z0-9-]+:(accessed|edited)$/.test(path[1])&&typeof l==='string'&&typeof r==='string')return l>r?l:r;
  // Only append-only recurring rows commute. Preserve explicit reorder conflicts.
  if(path.length===2&&path[0]==='entries'&&/^form:[a-z0-9-]+:custom:[a-z0-9-]+:table:order$/i.test(path[1])&&typeof l==='string'&&typeof r==='string'){
   const combined=mergeRepeatingTableAppends(b,l,r);
   if(combined!==null)return combined;
  }
  // This timestamp describes all budget changes. It is never a competing edit.
  if(path.length===3&&path[0]==='entries'&&/^budget:.+:data$/.test(path[1])&&path[2]==='updatedAt'&&typeof l==='string'&&typeof r==='string')return l>r?l:r;
  if(path[0]==='habits'&&path[2]==='checks'&&Array.isArray(l)&&Array.isArray(r))return [...new Set([...l,...r])].sort();
  // Merge independently recorded repetition slots and dates, even when both
  // devices create the map for the first time. Same-slot decisions use the
  // existing completion-change timestamp/device tie-break.
  if(path[0]==='habits'&&['completionChanges','occurrenceChanges','dailyTargets'].includes(path[2])&&path.length===3&&l&&r&&typeof l==='object'&&typeof r==='object'){
   const result={};for(const k of new Set([...Object.keys(b||{}),...Object.keys(l),...Object.keys(r)])){const v=merge(b?.[k],l[k],r[k],[...path,k]);if(v!==undefined)result[k]=v;}return result;
  }
  if(path[0]==='habits'&&['completionChanges','occurrenceChanges'].includes(path[2])&&path.length===4&&l&&r&&typeof l==='object'&&typeof r==='object'){
   const lt=Date.parse(l.updatedAt||'')||0,rt=Date.parse(r.updatedAt||'')||0;
   if(lt!==rt)return copy(lt>rt?l:r);
   return copy(String(l.deviceId||'')>=String(r.deviceId||'')?l:r);
  }
  if(Array.isArray(l)&&Array.isArray(r)&&Array.isArray(b)&&[...b,...l,...r].every(x=>x&&typeof x==='object'&&typeof x.id==='string')){
   const bm=new Map(b.map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x]));
   const shared=new Set([...bm.keys()].filter(k=>lm.has(k)&&rm.has(k)));
   const relative=m=>[...m.keys()].filter(k=>shared.has(k));
   const remoteReordered=same(relative(bm),relative(lm))&&!same(relative(bm),relative(rm));
   const first=remoteReordered?rm:lm,second=remoteReordered?lm:rm;
   return [...new Set([...first.keys(),...second.keys(),...bm.keys()])].map(k=>merge(bm.get(k),lm.get(k),rm.get(k),[...path,k])).filter(x=>x!==undefined);
  }
  if(b&&l&&r&&![b,l,r].some(Array.isArray)&&[b,l,r].every(x=>typeof x==='object')){
   const result={};for(const k of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){const v=merge(b[k],l[k],r[k],[...path,k]);if(v!==undefined)result[k]=v;}return result;
  }
  conflicts.push({path,local:copy(l),remote:copy(r)});return copy(l);
 }
 const data=merge(base,local,remote,[]);
 // Explicit cookbook removal is monotonic for a stable recipe ID. Never let
 // a stale cloud snapshot, an older device, or a legacy backup undo it.
 const mealKey='meal-planner:data',readMeal=n=>{try{const value=n?.entries?.[mealKey];const d=typeof value==='string'?JSON.parse(value):value;return d&&Array.isArray(d.recipes)&&Array.isArray(d.meals)?d:null;}catch{return null;}};
 const meal=readMeal(data),receipts=new Map(),rich=new Map();
 for(const n of [base,remote,local])for(const r of readMeal(n)?.recipes||[]){
  if(r?.removedFromCookbook===true&&typeof r.id==='string')receipts.set(r.id,r);
  if(r?.id&&(r.ingredients?.length||r.instructions?.length))rich.set(r.id,r);
 }
 if(meal&&receipts.size){
  for(const [id,receipt] of receipts){
   const r=meal.recipes.find(item=>item.id===id);
   if(r){if(!r.ingredients?.length&&!r.instructions?.length&&rich.has(id))Object.assign(r,copy(rich.get(id)));r.removedFromCookbook=true;}else meal.recipes.push({...copy(rich.get(id)||receipt),removedFromCookbook:true});
  }
  const raw=data.entries[mealKey];data.entries[mealKey]=typeof raw==='string'?JSON.stringify(meal):meal;
 }

 if([base,local,remote].some(x=>Array.isArray(x?.habits)))data.habits=preserveRitualPresence(data,base,local,remote);
 // A deletion/presence decision is resolved above, not sent for manual review.
 return {data,conflicts:conflicts.filter(c=>!(c.path[0]==='entries'&&c.path[1]===mealKey&&c.path[2]==='recipes'&&receipts.has(c.path[3])&&(c.path.length===4||c.path[4]==='removedFromCookbook'))).filter(c=>!(c.path[0]==='habits'&&data.habits?.some(h=>h.id===c.path[1]&&(
  h.presenceChange&&(c.path.length===2&&h.deleted||['deleted','presenceChange'].includes(c.path[2]))||
  ['gym','drink water'].includes(ritualActivityTitle(h.title))&&(
   h.activityChoice&&c.path[2]==='activityChoice'||
   Number.isFinite(Date.parse(h.scheduleUpdatedAt))&&['title','frequency','intervalDays','days','startDate','preferredTime','weeklyGoal','scheduleUpdatedAt','scheduleDeviceId'].includes(c.path[2])
  )
 ))))};
}
export function resolveConflict(data,conflict,choice){
 let node=data;
 const path=conflict.path,len=path.length-1;
 for(let i=0;i<len;i++){
  const k=path[i];
  if(Array.isArray(node)){
   let found=undefined;
   for(let j=0;j<node.length;j++){
    if(node[j]?.id===k){found=node[j];break;}
   }
   node=found;
  }else node=node?.[k];
 }
 const key=path[len],value=copy(conflict[choice]);
 if(Array.isArray(node)){
  let idx=-1;
  for(let j=0;j<node.length;j++){
   if(node[j]?.id===key){idx=j;break;}
  }
  if(value===undefined){
   if(idx>=0)node.splice(idx,1);
  }else if(idx<0)node.push(value);
  else node[idx]=value;
 }else if(node!==undefined&&node!==null){
  if(value===undefined)delete node[key];
  else node[key]=value;
 }
}
export const unwrapBackup=x=>x?.format==='unbound-days-snapshot-v2'?x.data:x;


// A legacy Drive/Dropbox archive is not a live revision journal. Pause its
// automatic reconciliation after an ambiguous change until explicit review.
// The marker contains no notebook data and is local to this notebook/provider.
export function createBackupReviewState(storage){
 const memory=new Set();
 const key=(scope,provider)=>scope+'-legacy-backup-review-v1-'+(provider==='dropbox'?'dropbox':'google');
 return {
  pending(scope,provider){const k=key(scope,provider);try{return memory.has(k)||storage.getItem(k)==='pending';}catch{return memory.has(k);}},
  mark(scope,provider){const k=key(scope,provider);memory.add(k);try{storage.setItem(k,'pending');}catch{}},
  clear(scope,provider){const k=key(scope,provider);memory.delete(k);try{storage.removeItem(k);}catch{}}
 };
}

export function backupConflictLabel(conflict,local,remote){
 const [group,id,...fields]=conflict.path;
 const names={tasks:'Task',events:'Appointment',notes:'Note',collections:'Collection',habits:'Ritual',bookmarks:'Bookmark',settings:'Setting',entries:'Notebook entry',ink:'Handwriting',travel:'Travel',trash:'Recently deleted'};
 const name=names[group]||'Notebook change';
 const item=[conflict.local,conflict.remote,Array.isArray(local?.[group])&&local[group].find(x=>x?.id===id),Array.isArray(remote?.[group])&&remote[group].find(x=>x?.id===id)].find(x=>x&&typeof x==='object'&&typeof (x.title||x.name)==='string');
 const title=item&&(item.title||item.name);
 const field=fields.length?fields.at(-1):group==='settings'?id:'';
 const friendly=typeof field==='string'?field.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' ').toLowerCase():'';
 return name+(title?': '+title:'')+(friendly?' · '+friendly:'');
}

// Legacy snapshot conflicts carry no reliable shared server revision. Keep the
// active version, including deliberate absence, and durably preserve both
// alternatives before acknowledging that immutable source. Never choose a
// conflicting remote value automatically based on potentially skewed clocks.
export function mergeLegacyBackup(base,local,remote){
 const merged=mergeNotebook(base,local,remote);
 // A known local deletion must not be resurrected by an older snapshot whose
 // base lacks the record (which would otherwise look like a new addition).
 for(const receipt of local.trash||[]){
  const group=receipt?.collection,id=receipt?.item?.id;
  if(!['tasks','events','notes','collections','bookmarks'].includes(group)||typeof id!=='string')continue;
  if(!Array.isArray(local[group])||!Array.isArray(merged.data[group])||local[group].some(x=>x?.id===id))continue;
  const candidate=merged.data[group].find(x=>x?.id===id);
  if(!candidate)continue;
  merged.data[group]=merged.data[group].filter(x=>x?.id!==id);
  if(!merged.conflicts.some(x=>x.path.length===2&&x.path[0]===group&&x.path[1]===id))merged.conflicts.push({path:[group,id],local:undefined,remote:copy(candidate)});
 }
 return merged;
}
export const legacyAlternativesPrefix=(scope,provider)=>scope+'-legacy-alternatives-v1-'+(provider==='dropbox'?'dropbox':'google')+':';
export async function preserveLegacyAlternatives({scope,provider,source,conflicts,read,write,digest}){
 if(!Array.isArray(conflicts)||!conflicts.length)return null;
 const day=Number.isFinite(Date.parse(source.createdTime))?new Date(source.createdTime).toISOString().slice(0,10):'unknown';
 const record={format:'ringbound-legacy-alternatives-v1',source:{id:source.id,createdTime:source.createdTime??null},conflicts:conflicts.map(x=>({path:[...x.path],localDeleted:x.local===undefined,remoteDeleted:x.remote===undefined,...(x.local!==undefined?{local:copy(x.local)}:{}),...(x.remote!==undefined?{remote:copy(x.remote)}:{})}))};
 const hash=await digest(JSON.stringify(record));
 if(!/^[a-f0-9]{64}$/i.test(hash))throw Error('Could not identify the backup alternatives.');
 const key=legacyAlternativesPrefix(scope,provider)+day+':'+hash;
 const prior=await read(key);
 if(prior!==undefined&&prior!==null){
  if(!sameNotebookValue(prior,record))throw Error('Existing recovery alternatives did not match. No backup changes were applied.');
  return key;
 }
 await write(record,key);
 if(!sameNotebookValue(await read(key),record))throw Error('Could not verify recovery alternatives. No backup changes were applied.');
 return key;
}

// Legacy archives do not establish which device edit happened last. From this
// release, calendar/tasks/list changes record explicit operations in the
// existing v2 snapshot (optional metadata, ignored by previous readers).
// A monotonic hybrid clock advances after observed remote edits. Unknown old
// archived values cannot change these domains; original archives stay intact.
const legacyEditGroups=['events','tasks','taskLists'];
const editRows=(s,g)=>g==='taskLists'?s.settings?.taskLists||[]:s[g]||[];
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=256;
const eligible=(g,row)=>row&&validId(row.id)&&(g!=='tasks'||(!row.googleTask&&!String(row.listId||'').startsWith('gt:')))&&(g!=='taskLists'||(!row.googleList&&!String(row.id).startsWith('gt:')));
const fieldOK=f=>typeof f==='string'&&f.length>0&&f.length<=128&&!['__proto__','prototype','constructor','id'].includes(f)&&!f.startsWith('$');
const stampOK=s=>Array.isArray(s)&&Number.isSafeInteger(s[0])&&s[0]>0&&s[0]<=Date.now()+86400000&&typeof s[1]==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s[1]);
const stampCompare=(a,b)=>!a?(!b?0:-1):!b?1:a[0]-b[0]||a[1].localeCompare(b[1]);
const legacySchedule=new Set(['date','lastDate','endDate','time','endTime','allDay','repeat','repeatUntil','recurrence','reminderTimeZone']);
const editKey=(...p)=>JSON.stringify(p);
const orderKeys=['taskListOrder','taskListPins'];
function parseEditKey(k){
 try{
  const p=JSON.parse(k);
  if(!Array.isArray(p))return null;
  if(p.length===2&&p[0]==='settings'&&orderKeys.includes(p[1]))return p;
  if(p.length===1&&p[0]==='task-order')return p;
  if(p.length===3&&legacyEditGroups.includes(p[0])&&validId(p[1])&&(p[2]==='$present'||p[2]==='$schedule'||fieldOK(p[2])))return p;
 }catch{}
 return null;
}
function cleanVersionLedger(raw){
 const edits=Object.create(null);
 if(raw?.v===1&&raw.edits&&typeof raw.edits==='object'&&!Array.isArray(raw.edits)){
  for(const [k,v] of Object.entries(raw.edits)){
   const p=parseEditKey(k);if(!p||!v||!stampOK(v.stamp)||typeof v.present!=='boolean')continue;
   if(v.present&&!Object.hasOwn(v,'value'))continue;
   if(p[2]==='$present'&&(!v.present||typeof v.value!=='boolean'))continue;
   if((p[0]==='settings'||p[0]==='task-order')&&v.present&&(!Array.isArray(v.value)||v.value.some(x=>!validId(x))))continue;
   edits[k]={stamp:[...v.stamp],present:v.present,...(v.present?{value:copy(v.value)}:{})};
  }
 }
 const clock=Object.values(edits).reduce((max,x)=>Math.max(max,x.stamp[0]),Number.isSafeInteger(raw?.clock)&&raw.clock>=0&&raw.clock<=Date.now()+86400000?raw.clock:0);
 return {v:1,clock,edits};
}
export function observeLegacyEdits(s){
 const fields=Object.create(null);
 for(const g of legacyEditGroups){
  for(const row of editRows(s,g)){
   if(!row||!validId(row.id))continue;
   if(!eligible(g,row)){fields[editKey(g,row.id,'$external')]=true;continue;}
   fields[editKey(g,row.id,'$present')]=!row.deleted;
   if(row.deleted)continue;
   const schedule={};
   for(const [f,v] of Object.entries(row)){
    if(!fieldOK(f)||f==='deleted'||v===undefined)continue;
    if((g==='events'||g==='tasks')&&legacySchedule.has(f)){schedule[f]=copy(v);continue;}
    fields[editKey(g,row.id,f)]=copy(v);
   }
   if(g==='events'||g==='tasks')fields[editKey(g,row.id,'$schedule')]=schedule;
  }
 }
 for(const k of orderKeys)if(Array.isArray(s.settings?.[k]))fields[editKey('settings',k)]=[...s.settings[k]];
 fields[editKey('task-order')]=editRows(s,'tasks').filter(x=>eligible('tasks',x)&&!x.deleted).map(x=>x.id);
 return fields;
}
export function recordLegacyEdits(before,after,raw,device,now=Date.now()){
 const ledger=cleanVersionLedger(raw),stamp=[Math.max(Math.trunc(now),ledger.clock+1),device];
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  const p=parseEditKey(key);if(!p)continue;
  if(p.length===3&&(before[editKey(p[0],p[1],'$external')]||after[editKey(p[0],p[1],'$external')]))continue;
  let a=before[key],b=after[key];
  if(p[2]==='$present'){a=!!a;b=!!b;}
  if(p.length===3&&p[2]!=='$present'&&!after[editKey(p[0],p[1],'$present')])continue;
  if(sameNotebookValue(a,b))continue;
  if(p[0]==='task-order'){
   const common=new Set((a||[]).filter(id=>(b||[]).includes(id)));
   if(sameNotebookValue((a||[]).filter(id=>common.has(id)),(b||[]).filter(id=>common.has(id))))continue;
  }
  ledger.edits[key]={stamp,present:b!==undefined,...(b!==undefined?{value:copy(b)}:{})};
  if(p[2]==='$present'&&b===false)for(const k of Object.keys(ledger.edits)){const q=parseEditKey(k);if(q?.[0]===p[0]&&q?.[1]===p[1]&&q?.[2]!=='$present')delete ledger.edits[k];}
  ledger.clock=stamp[0];
 }
 return ledger;
}
function setProtectedRow(data,g,id,row){
 const list=editRows(data,g),index=list.findIndex(x=>x?.id===id);
 if(row===undefined){if(index>=0)list.splice(index,1);}
 else if(index>=0)list[index]=row;
 else list.push(row);
 if(g==='taskLists')data.settings.taskLists=list;
}
function applyTaskOrder(data,ids){
 const tasks=data.tasks||[],rank=new Map(ids.map((id,i)=>[id,i]));
 const ordered=tasks.filter(t=>rank.has(t.id)&&eligible('tasks',t)).sort((a,b)=>rank.get(a.id)-rank.get(b.id));
 let i=0;data.tasks=tasks.map(t=>rank.has(t.id)&&eligible('tasks',t)?ordered[i++]:t);
}
export function reconcileLegacyEdits(base,local,remote,localRaw,remoteRaw){
 // Calendar/task rows in historic snapshots are recovery data, not operations.
 // Continue the existing non-calendar merge without allowing those archives to
 // resurrect entries, move dates backwards, or revert the current list order.
 const protectedCopy=s=>({...s,events:local.events,tasks:local.tasks,settings:{...s.settings,taskLists:local.settings.taskLists,taskListOrder:local.settings.taskListOrder,taskListPins:local.settings.taskListPins},});
 const merged=mergeLegacyBackup(protectedCopy(base),local,protectedCopy(remote));
 // Keep conflicting values from pre-version archives available in the recovery
 // shelf, but never apply their calendar/task changes to the active notebook.
 if(remoteRaw?.v!==1){
  const protectedOnly=s=>({events:s.events||[],tasks:s.tasks||[],trash:s.trash||[],settings:{taskLists:s.settings?.taskLists,taskListOrder:s.settings?.taskListOrder,taskListPins:s.settings?.taskListPins}});
  const historical=mergeLegacyBackup(protectedOnly(base),protectedOnly(local),protectedOnly(remote));
  merged.conflicts.push(...historical.conflicts.filter(x=>x.path[0]!=='trash'));
 }
 const ledger=cleanVersionLedger(localRaw),incoming=cleanVersionLedger(remoteRaw);
 ledger.clock=Math.max(ledger.clock,incoming.clock);
 const accepted=new Map(),remoteObserved=observeLegacyEdits(remote);
 for(const [k,v] of Object.entries(incoming.edits)){
  const p=parseEditKey(k);
  if(p.length===3&&remoteObserved[editKey(p[0],p[1],'$external')])continue;
  // An older app may save a snapshot after altering a row without updating
  // its operation metadata. Never interpret that stale stamp as a new edit.
  let matches;
  if(p[2]==='$present')matches=!!remoteObserved[k]===v.value;
  else if(p[0]==='task-order'&&v.present){
   const order=remoteObserved[k]||[],common=new Set(v.value.filter(id=>order.includes(id)));
   matches=sameNotebookValue(v.value.filter(id=>common.has(id)),order.filter(id=>common.has(id)));
  }else matches=v.present?sameNotebookValue(v.value,remoteObserved[k]):remoteObserved[k]===undefined;
  if(matches&&stampCompare(v.stamp,ledger.edits[k]?.stamp)>0)accepted.set(k,v);
 }
 const preserve=(p,a,b)=>{if(!sameNotebookValue(a,b))merged.conflicts.push({path:p,local:copy(a),remote:copy(b)});};
 // Presence is explicit and separate from content: editing a deleted record
 // cannot implicitly restore it. A newer explicit restoration can.
 for(const [k,v] of accepted){
  const p=parseEditKey(k);if(p[2]!=='$present')continue;
  const [g,id]=p,old=editRows(merged.data,g).find(x=>x?.id===id);
  if(old&&!eligible(g,old))continue;
  if(v.value===false){
   if(old&&!old.deleted){preserve([g,id],old,undefined);setProtectedRow(merged.data,g,id,undefined);}
   ledger.edits[k]=v;
   for(const key of Object.keys(ledger.edits)){const q=parseEditKey(key);if(q?.[0]===g&&q?.[1]===id&&q?.[2]!=='$present')delete ledger.edits[key];}
  }else if(!old||old.deleted){
   // A known deletion receipt without a version is ambiguous during migration.
   if(!ledger.edits[k]&&(local.trash||[]).some(x=>x.collection===g&&x.item?.id===id))continue;
   const source=editRows(remote,g).find(x=>x?.id===id&&!x.deleted&&eligible(g,x));
   if(!source)continue;
   setProtectedRow(merged.data,g,id,copy(source));ledger.edits[k]=v;
  }else ledger.edits[k]=v;
 }
 for(const [k,v] of accepted){
  const p=parseEditKey(k);if(p[2]==='$present')continue;
  if(p[0]==='settings'){
   const old=merged.data.settings[p[1]],next=v.present?v.value:undefined;
   preserve(p,old,next);
   if(v.present)merged.data.settings[p[1]]=copy(v.value);else delete merged.data.settings[p[1]];
   ledger.edits[k]=v;continue;
  }
  if(p[0]==='task-order'){
   if(v.present)applyTaskOrder(merged.data,v.value);ledger.edits[k]=v;continue;
  }
  const [g,id,f]=p,row=editRows(merged.data,g).find(x=>x?.id===id&&!x.deleted&&eligible(g,x));
  if(!row)continue;
  const presence=ledger.edits[editKey(g,id,'$present')];
  if(presence?.value===false||stampCompare(v.stamp,presence?.stamp)<0)continue;
  if(f==='$schedule'){
   if(!v.present||!v.value||typeof v.value!=='object'||Array.isArray(v.value)||Object.keys(v.value).some(x=>!legacySchedule.has(x)))continue;
   const old=Object.fromEntries([...legacySchedule].filter(x=>Object.hasOwn(row,x)).map(x=>[x,row[x]]));
   if(g==='events'&&!/^\d{4}-\d{2}-\d{2}$/.test(v.value.date||''))continue;
   preserve([g,id,'$schedule'],old,v.value);
   for(const x of legacySchedule)delete row[x];Object.assign(row,copy(v.value));
  }else{
   if(f==='deleted'||g==='tasks'&&['googleTask','taskConflict','taskSyncUncertain','taskSyncError'].includes(f))continue;
   if(f==='title'&&(!v.present||typeof v.value!=='string'))continue;
   preserve(p,row[f],v.present?v.value:undefined);
   if(v.present)row[f]=copy(v.value);else delete row[f];
  }
  ledger.edits[k]=v;
 }
 // Order is applied last because a single backup may add a new task and reorder
 // existing ones. New/unmentioned records are retained.
 const order=accepted.get(editKey('task-order'));if(order?.present)applyTaskOrder(merged.data,order.value);
 return {...merged,ledger};
}
