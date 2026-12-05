// Unbound extras stay in notebook settings; legacy task records remain unchanged.
export const colours=['#bc6150','#2f7778','#b58127','#667e4c','#527b9c','#856a96'];
export const defaultList={id:'local',title:'My tasks',colour:'#2f7778'};
export function lists(state){const source=Array.isArray(state.settings.taskLists)?state.settings.taskLists:[];const all=[defaultList,...source.filter(x=>x?.id&&x.id!=='local'&&typeof x.title==='string')];const order=state.settings.taskListOrder||[];const pins=state.settings.taskListPins||[];return all.sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id))||(order.indexOf(a.id)<0?9999:order.indexOf(a.id))-(order.indexOf(b.id)<0?9999:order.indexOf(b.id)));}
export function filterTasks(tasks,{list='all',filter='all',today}){return tasks.filter(t=>!t.deleted&&(list==='all'||(t.listId||'local')===list)&&(filter==='completed'?t.done:!t.done)&&(filter==='today'?t.date===today:filter==='upcoming'?t.date>today:filter==='overdue'?t.date&&t.date<today:true));}
export function duplicateTask(task,newId){const {id,google,googleTask,sync,syncHistory,completed,completedAt,deleted,updated,updatedAt,taskSyncUncertain,taskSyncError,taskConflict,taskOriginDevice,...copy}=structuredClone(task);return {...copy,id:newId,done:false,steps:copy.steps?.map(s=>({...s,id:crypto.randomUUID(),done:false}))};}
export function moveList(order,list,direction){const next=[...order],i=next.indexOf(list),j=i+direction;if(i>=0&&j>=0&&j<next.length)[next[i],next[j]]=[next[j],next[i]];return next;}
export function reschedule(tasks,ids,date){return tasks.map(t=>ids.includes(t.id)?{...t,date}:t);}

// Undo pending deletion in place. A confirmed Google deletion restores a local
// copy, requiring an explicit list selection before any new Google creation.
export function restoreTask(tasks,item,newId){const existing=tasks.find(t=>t.id===item.id);if(existing&&!existing.googleTask?.base?.deleted){existing.deleted=false;delete existing.taskSyncError;return existing;}const {googleTask,google,sync,taskConflict,taskSyncError,taskSyncUncertain,taskOriginDevice,...copy}=structuredClone(item);const restored={...copy,id:newId,listId:'local',parentId:'',deleted:false};tasks.push(restored);return restored;}

// Make a separate notebook-only copy without reviving a pending sync item.
export function notebookTaskRecovery(task){
 if(!task?.deleted||typeof task.id!=='string'||!task.id||typeof task.title!=='string'||!task.title.trim()||
   (!task.taskConflict&&!task.taskSyncError&&!task.taskSyncUncertain)||task.taskConflict?.remote?.deleted===false)return null;
 let id;
 try{id='recovered-'+encodeURIComponent(task.id);}catch{return null;}
 const date=/^\d{4}-\d{2}-\d{2}$/.test(task.date||'')?task.date:'';
 const parsed=date?new Date(date+'T12:00:00Z'):null;
 return {id,recoveredFromTaskId:task.id,listId:'local',title:task.title.trim(),notes:typeof task.notes==='string'?task.notes:'',
  date:parsed&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date?date:'',
  time:/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(task.time||'')?task.time:'',
  priority:['urgent','important','time'].includes(task.priority)?task.priority:'important',done:false};
}

// A Quick Capture destination must be notebook-only. Never write to Google
// simply because a connected list happens to have a similar name.
export function shoppingListName(title) {
 return /^shopping(?:\s+list)?$/iu.test(String(title||'').trim());
}
export function localShoppingLists(state) {
 return lists(state).filter(list=>list.id!=='local'&&!list.googleList&&!String(list.id).startsWith('gt:')&&shoppingListName(list.title));
}
export function shoppingDestination(state) {
 const shopping=localShoppingLists(state);
 return shopping.find(list=>/^shopping$/iu.test(list.title.trim()))||shopping[0]||null;
}
export function capturedShoppingLists(state) {
 const shopping=localShoppingLists(state),valid=new Set(shopping.map(list=>list.id));
 const captured=new Set(state.notes.filter(note=>note.quickCaptureDestination==='shopping').map(note=>note.id));
 const seen=new Set();
 return [...state.tasks].reverse().flatMap(task=>{
  if(task.deleted||task.archived||!captured.has(task.ideaId)||!valid.has(task.listId)||seen.has(task.listId))return [];
  seen.add(task.listId);
  return [shopping.find(list=>list.id===task.listId)];
 });
}

// The dedicated planner is a view of notebook shopping tasks, not a second
// copy. Include items already filed under either spelling without moving them.
export function shoppingItems(state) {
 const listIds=new Set(localShoppingLists(state).map(list=>list.id));
 return state.tasks.filter(task=>listIds.has(task.listId)&&!task.googleTask&&!task.deleted&&!task.archived);
}
export function addShoppingItems(state,titles,makeId=()=>crypto.randomUUID(),ideaId='') {
 if(!titles.length)return null;
 let list=shoppingDestination(state);
 if(!list){
  list={id:makeId(),title:'Shopping List',colour:'#985239'};
  (state.settings.taskLists ||= []).push(list);
 }
 for(const title of titles)state.tasks.push({id:makeId(),title,listId:list.id,notes:'',done:false,date:'',time:'',priority:'time',...(ideaId?{ideaId}:{})});
 return list;
}

export const shoppingAisles=Object.freeze({
 produce:'Fruit & veg',bakery:'Bakery',protein:'Meat & fish',chilled:'Dairy & chilled',
 pantry:'Cupboard',frozen:'Frozen',drinks:'Drinks',household:'Household',other:'Other'
});
export function groupShoppingItems(items) {
 const groups=new Map();
 for(const item of items){
  const key=Object.hasOwn(shoppingAisles,item.shoppingAisle)?item.shoppingAisle:'';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(item);
 }
 return [...Object.keys(shoppingAisles),''].filter(key=>groups.has(key))
  .map(key=>({key,label:shoppingAisles[key]||'Unsorted',items:groups.get(key)}));
}
export function copyShoppingText(items) {
 return items.filter(item=>!item.done).map(item=>item.shoppingQuantity?`${item.title} · ${item.shoppingQuantity}`:item.title).join('\n');
}
