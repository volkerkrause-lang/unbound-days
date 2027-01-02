import {nextTaskOccurrence} from './task-scheduling.js?v=0.4.545';
// Unbound extras stay in notebook settings; legacy task records remain unchanged.
export const colours=['#bc6150','#2f7778','#b58127','#667e4c','#527b9c','#856a96'];
export const defaultList={id:'local',title:'My Tasks',colour:'#2f7778'};
export function lists(state){const source=Array.isArray(state.settings.taskLists)?state.settings.taskLists:[];const all=[defaultList,...source.filter(x=>x?.id&&x.id!=='local'&&!x.shoppingSource&&typeof x.title==='string')];const order=state.settings.taskListOrder||[];const pins=state.settings.taskListPins||[];return all.sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id))||(order.indexOf(a.id)<0?9999:order.indexOf(a.id))-(order.indexOf(b.id)<0?9999:order.indexOf(b.id)));}
// My Tasks is a combined view only. Each task retains its original list
// and Google identity, so browsing cannot move or upload notebook-only tasks.
export function defaultGoogleListId(state,account=''){
 const matches=(state.settings.taskLists||[]).filter(list=>list.googleList?.isDefault===true&&!list.unavailable&&(!account||list.googleList.account===account));
 return matches.length===1?matches[0].id:null;
}
export function taskInNotebookList(task,list,googleDefaultId){
 const key=task.listId||'local';
 return list==='all'||key===list||list==='local'&&key===googleDefaultId;
}
export function filterTasks(tasks,{list='all',filter='all',today}){return tasks.filter(t=>!t.deleted&&(list==='all'||(t.listId||'local')===list)&&(filter==='completed'?t.done:!t.done)&&(filter==='today'?t.date===today:filter==='upcoming'?t.date>today:filter==='overdue'?t.date&&t.date<today:true));}
export function duplicateTask(task,newId){const {id,google,googleTask,sync,syncHistory,completed,completedAt,completedOn,taskRepeatLastCompletion,deleted,updated,updatedAt,taskSyncUncertain,taskSyncError,taskConflict,taskOriginDevice,...copy}=structuredClone(task);return {...copy,id:newId,done:false,steps:copy.steps?.map(s=>({...s,id:crypto.randomUUID(),done:false}))};}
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
export function isCentralShoppingTask(state,task){return !!state.settings?.taskLists?.some(l=>l.id===task.listId&&l.shoppingSource&&!l.googleList);}
export function shoppingListName(title) {
 return /^shopping(?:\s+list)?$/iu.test(String(title||'').trim());
}
export function localShoppingLists(state) {
 return lists(state).filter(list=>list.id!=='local'&&!list.googleList&&!list.shoppingSource&&!String(list.id).startsWith('gt:')&&shoppingListName(list.title));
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
export function shoppingItems(state,listId="") {
 const named=listId&&(state.settings.taskLists||[]).find(l=>l.id===listId&&l.shoppingSource&&!l.googleList);
 const listIds=new Set(named?[listId]:listId?[]:localShoppingLists(state).map(list=>list.id));
 return state.tasks.filter(task=>listIds.has(task.listId)&&!task.googleTask&&!task.deleted&&!task.archived);
}
export function addShoppingItems(state,titles,makeId=()=>crypto.randomUUID(),ideaId='',listId='') {
 if(!titles.length)return null;
 let list=listId?(state.settings.taskLists||[]).find(l=>l.id===listId&&l.shoppingSource&&!l.googleList):shoppingDestination(state);
 if(listId&&!list)return null;
 if(!list){
  list={id:makeId(),title:'Shopping List',colour:'#985239'};
  (state.settings.taskLists ||= []).push(list);
 }
 for(const title of titles)state.tasks.push({id:makeId(),title,listId:list.id,notes:'',done:false,date:'',time:'',priority:'time',...(ideaId?{ideaId}:{})});
 return list;
}

export const shoppingAisles=Object.freeze({
 produce:'Fruit & vegetables',bakery:'Bakery',protein:'Meat & fish',chilled:'Dairy & eggs',
 pantry:'Cupboard',confectionery:'Confectionery & sweets',frozen:'Frozen',drinks:'Drinks',
 household:'Household',personal:'Toiletries & health',pets:'Pet supplies',
 electronics:'Electronics',clothing:'Clothing & accessories',home:'Home & DIY',stationery:'Stationery & books',other:'Other'
});
// Sections are suggestions, not store inventory. A branch layout only
// contains numbers explicitly supplied by the shopper for that branch.
const shoppingSectionRules=[
 ['frozen',/\b(?:frozen|ice cream|ice cubes|ice loll(?:y|ies)|sorbet)\b/u],
 ['electronics',/\b(?:batter(?:y|ies)|chargers?|usb(?: c| a)? cables?|charging cables?|power banks?|headphones?|earbuds?|earphones?|memory cards?|flash drives?|usb sticks?|computer mice|computer mouse|keyboards?|laptops?|televisions?|hdmi|extension leads?|adapters?|adaptors?|remote controls?|smartphones?|mobile phones?|electronics)\b/u],
 ['pets',/\b(?:dog food|cat food|pet food|pet treats?|dog treats?|cat treats?|cat litter|bird seed|fish food|pet shampoo|dog leads?)\b/u],
 ['personal',/\b(?:toothpaste|toothbrush(?:es)?|mouthwash|shampoo|conditioner|deodorant|soap|body wash|shower gel|razors?|shaving (?:cream|foam)|sunscreen|sun cream|moisturi[sz]er|nappies|baby wipes|sanitary pads?|tampons?|plasters?|vitamins?|painkillers?|paracetamol)\b/u],
 ['clothing',/\b(?:socks?|shirts?|t shirts?|trousers?|jeans|jumpers?|sweaters?|jackets?|coats?|underwear|shoes?|trainers?|slippers?|gloves?|scarves?|handbags?|belts?|clothing)\b/u],
 ['home',/\b(?:light bulbs?|led bulbs?|screws?|nails|paint brushes?|wall paint|wood glue|screwdrivers?|hammers?|measuring tapes?|plant pots?|garden tools?|bedding|bed sheets?|pillowcases?|towels?|cushions?|frying pans?|saucepans?|cutlery|plates?|mugs?|storage boxes?|diy)\b/u],
 ['stationery',/\b(?:notebooks?|pens?|pencils?|erasers?|envelopes?|greeting cards?|printer paper|printer ink|staplers?|sticky notes?|stationery|books?|magazines?)\b/u],
 ['household',/\b(?:toilet rolls?|kitchen rolls?|washing up liquid|dishwasher tablets?|laundry detergent|fabric softener|bin (?:bags?|liners?)|bleach|cleaning spray|sponges?|tissues|toilet paper|paper towels?|cling film|baking paper|foil|washing powder|laundry pods?)\b/u],
 ['pantry',/\b(?:tinned|canned|tins?|cans?|dried|dehydrated|powdered|long life|uht|shelf stable|meal kits?)\b/u],
 ['drinks',/\b(?:juice|squash|lemonade|cola|sparkling water|mineral water|tonic water|beer|lager|cider|wine|prosecco|coffee(?: beans)?|instant coffee|ground coffee|tea(?: bags| leaves)?|bottled water|smoothies?)\b/u],
 ['bakery',/\b(?:bread(?: rolls?)?|sourdough|baguettes?|bagels?|croissants?|naan|pitta|brioche|crumpets?|muffins?|buns?|cakes?|doughnuts?|donuts?|pastr(?:y|ies))\b/u],
 ['chilled',/\b(?:milk|cheese|cheddar|mozzarella|butter|yogh?urt|cream|kefir|hummus|houmous|tofu|parmesan|feta|ricotta|mascarpone|quark|custard|crème fraîche|creme fraiche|eggs)\b/u],
 ['confectionery',/\b(?:sweets|confectionery|chocolates?|candy|candies|gumm(?:y|ies)|jelly beans|toffees?|fudge|marshmallows?|haribo|crisps?|popcorn|pretzels?|snack bars?|biscuits?|cookies?)\b/u],
 ['pantry',/\b(?:rice|pasta|spaghetti|couscous|lentils|flour|sugar|salt|cereal|muesli|granola|porridge oats|oats|biscuits|crackers|noodles|olive oil|vegetable oil|sunflower oil|sesame oil|rapeseed oil|vinegar|soy sauce|stock cubes|peanut butter|jam|honey|tahini|passata|ketchup|mayonnaise|crisps|eggs|spices?|cumin|paprika|turmeric|cinnamon|coriander seeds?|sesame seeds?|baking powder|bicarbonate of soda|nuts?|almonds?|cashews?|walnuts?|raisins?|sultanas?|beans?|chickpeas?|coconut milk|tomato paste)\b/u],
 ['protein',/\b(?:chicken|turkey|pork|beef|lamb|bacon|mince|steaks?|sausages?|salmon|cod|haddock|trout|prawns|mackerel|duck|ham|tuna|sea bass|seabass|fish|scallops?|mussels?|sardines?)\b/u],
 ['produce',/\b(?:apples?|oranges?|bananas?|pears?|plums?|peaches|nectarines|kiwis?|grapes|mango(?:es|s)?|strawberr(?:y|ies)|blueberr(?:y|ies)|raspberr(?:y|ies)|blackberr(?:y|ies)|lemons?|limes?|avocados?|melons?|carrots?|potato(?:es)?|tomato(?:es)?|lettuce|cucumbers?|courgettes?|aubergines?|onions?|shallots?|garlic|broccoli|cauliflower|cabbage|kale|spinach|peppers?|mushrooms?|leeks?|celery|salad|ginger|asparagus|peas|pineapples?|passion fruits?|figs?|berries|parsley|basil|dill|mint|coriander|chives|rosemary|thyme)\b/u],
];
export function suggestedShoppingAisle(title) {
 const text=String(title??'').normalize('NFKC').toLowerCase().replace(/[-‐‑–—]/gu,' ');
 if(!text.trim())return '';
 if(/\b(?:frozen|ice cream|ice cubes|ice loll(?:y|ies)|sorbet)\b/u.test(text))return 'frozen';
 if(/\b(?:sweet potato(?:es)?|sweet peppers?|green beans|runner beans|sugar snap peas|butternut squash)\b/u.test(text)&&!/\b(?:tinned|canned|tins?|cans?|dried|powdered)\b/u.test(text))return 'produce';
 if(/\b(?:coconut milk|coconut cream|cocoa powder|chocolate chips|cake mix|bread mix|bread flour|breadcrumbs|peanut butter|almond butter|cashew butter|nut butter|tomato paste)\b/u.test(text))return 'pantry';
 if(/\b(?:dishwasher tablets?|laundry pods?|fabric softener|paper towels?|kitchen rolls?)\b/u.test(text))return 'household';
 // Prepared or mixed products are often shelved beyond their ingredients.
 if(!/\b(?:frozen|tinned|canned|dried|dehydrated|powdered|long life|shelf stable)\b/u.test(text)&&/\b(?:sandwich(?:es)?|ready meals?|ready to eat)\b/u.test(text))return 'chilled';
 if(/\b(?:soup|sauce|stock cubes|peanut butter|(?:baking|onion|garlic|cocoa|chilli) powder)\b/u.test(text) && !/\b(?:frozen|fresh|chilled)\b/u.test(text))return 'pantry';
 if(/\b(?:ground pepper|black pepper|white pepper|peppercorns?|cider vinegar|wine vinegar|cake mix|bread mix|bread flour|breadcrumbs|olive oil|sesame oil|sunflower oil|vegetable oil)\b/u.test(text))return 'pantry';
 return shoppingSectionRules.find(([,pattern])=>pattern.test(text))?.[0]||'';
}

function shoppingAisleNumber(value) {
 if(typeof value!=='string'&&typeof value!=='number')return null;
 const text=String(value).trim();
 return /^\d{1,3}$/u.test(text)&&Number(text)>0?Number(text):null;
}
function normaliseShoppingAisles(value) {
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 return Object.fromEntries(Object.keys(shoppingAisles).flatMap(key=>{
  const number=Object.hasOwn(value,key)?shoppingAisleNumber(value[key]):null;
  return number===null?[]:[[key,number]];
 }));
}
export function normaliseShoppingStores(value) {
 if(!Array.isArray(value))return [];
 const seen=new Set(), result=[];
 for(const profile of value){
  if(!profile||typeof profile.id!=='string'||typeof profile.name!=='string')continue;
  const id=profile.id.trim(),name=profile.name.replace(/\s+/gu,' ').trim().slice(0,80);
  if(!/^[a-z0-9_-]{1,80}$/iu.test(id)||!name||seen.has(id))continue;
  seen.add(id);
  result.push({id,name,aisles:normaliseShoppingAisles(profile.aisles)});
  if(result.length>=40)break;
 }
 return result;
}
export function groupShoppingItems(items,profile) {
 const groups=new Map(), aisles=normaliseShoppingAisles(profile?.aisles);
 for(const item of items){
  const key=Object.hasOwn(shoppingAisles,item.shoppingAisle)?item.shoppingAisle:suggestedShoppingAisle(item.title)||'other';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(item);
 }
 return [...Object.keys(shoppingAisles),''].filter(key=>groups.has(key))
  .sort((a,b)=>aisles[a]===aisles[b]?0:(aisles[a]??Infinity)-(aisles[b]??Infinity))
  .map(key=>({key,label:shoppingAisles[key]||'Unsorted',items:groups.get(key),...(aisles[key]?{aisleNumber:aisles[key]}:{})}));
}
export function copyShoppingText(items) {
 return items.filter(item=>!item.done).map(item=>item.shoppingQuantity?`${item.title} · ${item.shoppingQuantity}`:item.title).join('\n');
}


const savedShoppingPrefix='shopping:saved:';
const shoppingSnapshotText=(value,max)=>typeof value==='string'?value.replace(/\s+/gu,' ').trim().slice(0,max):'';
export function shoppingSnapshotItems(items){
 if(!Array.isArray(items))return [];
 return items.slice(0,250).flatMap(item=>{
  const title=shoppingSnapshotText(item?.title,200);
  if(!title)return [];
  const shoppingQuantity=shoppingSnapshotText(item.shoppingQuantity,60);
  const shoppingAisle=Object.hasOwn(shoppingAisles,item.shoppingAisle)?item.shoppingAisle:'';
  return [{title,shoppingQuantity,shoppingAisle}];
 });
}
export function savedShoppingLists(entries){
 return Object.entries(entries||{}).flatMap(([key,value])=>{
  if(!/^shopping:saved:[a-z0-9-]{1,80}$/iu.test(key)||typeof value!=='string')return [];
  try{
   const data=JSON.parse(value),name=shoppingSnapshotText(data?.name,80),items=shoppingSnapshotItems(data?.items);
   return name&&items.length?[{id:key.slice(savedShoppingPrefix.length),name,items,key}]:[];
  }catch{return [];}
 }).sort((a,b)=>a.name.localeCompare(b.name,'en-GB')||a.id.localeCompare(b.id));
}
export function restoreShoppingList(state,snapshot,makeId=()=>crypto.randomUUID(),listId=""){
 const canonical=text=>String(text).normalize('NFKC').replace(/\s+/gu,' ').trim().toLocaleLowerCase('en-GB');
 const pending=new Set(shoppingItems(state,listId).filter(item=>!item.done).map(item=>canonical(item.title)));
 const items=shoppingSnapshotItems(snapshot?.items).filter(item=>{
  const key=canonical(item.title);
  if(pending.has(key))return false;
  pending.add(key);return true;
 });
 if(!items.length)return 0;
 const first=state.tasks.length;
 if(!addShoppingItems(state,items.map(item=>item.title),makeId,"",listId))return 0;
 items.forEach((item,i)=>{
  if(item.shoppingQuantity)state.tasks[first+i].shoppingQuantity=item.shoppingQuantity;
  if(item.shoppingAisle)state.tasks[first+i].shoppingAisle=item.shoppingAisle;
 });
 return items.length;
}

// Day of the actual tick, independent of the planned due date. Undo restores
// exactly the prior fields, including their absence in a legacy notebook.
const completionKeys=['done','completedOn','date','time','taskRepeatLastCompletion'];
export function taskCompletionSnapshot(task){return Object.fromEntries(completionKeys.filter(key=>Object.hasOwn(task,key)).map(key=>[key,structuredClone(task[key])]));}
export function restoreTaskCompletion(task,snapshot){for(const key of completionKeys){if(Object.hasOwn(snapshot,key))task[key]=structuredClone(snapshot[key]);else delete task[key];}}
export function setTaskDone(task,done,day,completedAt=new Date()){
 const before=taskCompletionSnapshot(task),beforeDone=task.done;
 if(done&&!beforeDone&&!task.deleted&&!task.archived){
  const next=nextTaskOccurrence(task,completedAt);
  if(next){
   task.taskRepeatLastCompletion={date:task.date,time:task.time||'',completedOn:day||''};
   task.date=next.date;task.time=next.time;task.done=false;delete task.completedOn;
   return ()=>restoreTaskCompletion(task,before);
  }
 }
 task.done=!!done;
 if(!task.done)delete task.completedOn;
 else if(!beforeDone&&/^\d{4}-\d{2}-\d{2}$/.test(day||''))task.completedOn=day;
 return ()=>restoreTaskCompletion(task,before);
}

// A focus slot is a view of the original task, never another task or a
// Google deletion. Stale links (rescheduled/deleted records) do not hide work.
export const MAX_PRIORITY_SLOTS=50;
export const priorityCountKey=day=>'day:'+day+':priority-count';
export function isPrioritySlot(key){
 const match=/^day:\d{4}-\d{2}-\d{2}:priority:([1-9]\d*)$/.exec(key||'');
 return !!match&&Number(match[1])<=MAX_PRIORITY_SLOTS;
}
export function prioritySlotCount(day,entries={}){
 const saved=Number(entries[priorityCountKey(day)]),prefix='day:'+day+':priority:';
 let count=Number.isInteger(saved)?Math.max(3,Math.min(MAX_PRIORITY_SLOTS,saved)):3;
 // An older or partially synchronised notebook must never hide existing
 // extra priorities when its slot-count metadata is missing or stale.
 for(let n=count+1;n<=MAX_PRIORITY_SLOTS;n++){
  const key=prefix+n;
  if(Object.hasOwn(entries,key)||Object.hasOwn(entries,key+':taskId')||Object.hasOwn(entries,key+':done'))count=n;
 }
 return count;
}
export function priorityTaskSlot(task,entries={}){
 if(!task||task.deleted||task.archived||!task.date||typeof task.id!=='string')return null;
 // Bound lookups, including an extra entry ahead of the count metadata.
 for(let n=1;n<=MAX_PRIORITY_SLOTS;n++){const key=`day:${task.date}:priority:${n}`;
  if(entries[key+':taskId']===task.id&&String(entries[key]||'').trim())return key;
 }return null;
}
export function priorityTaskFor(tasks,entries,key){
 if(!isPrioritySlot(key))return null;
 const id=entries[key+':taskId'];if(!id)return null;
 const task=(tasks||[]).find(t=>t.id===id);
 return priorityTaskSlot(task,entries)===key?task:null;
}
export function taskHiddenByPriority(task,entries,today){
 // Unfinished priorities from earlier dates reappear as overdue tasks.
 return !!priorityTaskSlot(task,entries)&&(task.done||task.date>=today);
}
