import { addDays, isoWeek, eventOnDate } from './calendar.js?v=0.4.529';
import {prioritySlotCount, priorityCountKey, MAX_PRIORITY_SLOTS, priorityTaskFor} from './tasks.js?v=0.4.529';

const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value + 'T12:00:00Z'))
  && new Date(value+'T12:00:00Z').toISOString().slice(0,10) === value;
const liveTask = task => task && typeof task.id === 'string' && !task.deleted && !task.archived;

// Display-only per-account/day preferences. A fresh day follows its actual
// scheduled content. A manual choice survives a reload for that date only,
// until the section changes between empty and populated.
export function createDayDisclosurePreferences({storage=()=>globalThis.localStorage,limit=400}={}){
 const scopes=new Map(),names=new Set(['day-priorities','day-tasks','rituals','day-reminders','day-agenda']);
 const storageKey=scope=>scope+'-day-auto-disclosures-v1';
 const validKey=k=>typeof k==='string'&&validDate(k.slice(0,10))&&k[10]==='|'&&names.has(k.slice(11));
 function load(scope){
  if(scopes.has(scope))return scopes.get(scope);
  let rows=[];try{const stored=JSON.parse(storage().getItem(storageKey(scope))||'[]');if(Array.isArray(stored))rows=stored.filter(r=>Array.isArray(r)&&r.length===3&&validKey(r[0])&&typeof r[1]==='boolean'&&typeof r[2]==='boolean').slice(-limit);}catch{}
  const result=new Map(rows.map(([key,populated,collapsed])=>[key,{populated,collapsed}]));
  if(scopes.size>=8)scopes.delete(scopes.keys().next().value);scopes.set(scope,result);return result;
 }
 function persist(scope,rows){try{storage().setItem(storageKey(scope),JSON.stringify([...rows].map(([k,v])=>[k,v.populated,v.collapsed])));}catch{}}
 function collapsed(scope,day,name,hasItems){
  const populated=Boolean(hasItems);if(!validDate(day)||!names.has(name))return !populated;
  const rows=load(scope),key=day+'|'+name,previous=rows.get(key);
  if(previous?.populated===populated)return previous.collapsed;
  if(previous){rows.delete(key);persist(scope,rows);}
  return !populated;
 }
 function remember(scope,day,name,hasItems,isCollapsed){
  if(!validDate(day)||!names.has(name))return;
  const rows=load(scope),key=day+'|'+name;
  rows.delete(key);rows.set(key,{populated:Boolean(hasItems),collapsed:Boolean(isCollapsed)});
  while(rows.size>limit)rows.delete(rows.keys().next().value);
  persist(scope,rows);
 }
 return {collapsed,remember};
}

// Keep dated unfinished tasks separate from actual accomplishments.
// Old active ticks without a recorded completion day keep their legacy due-day view.
export function dayRitualTasks(tasks, day) {
  if (!validDate(day)) return {yesterday:[],unfinished:[],completed:[]};
  const active=(Array.isArray(tasks)?tasks:[]).filter(liveTask);
  return {
    yesterday:active.filter(t=>!t.done&&t.date===addDays(day,-1)),
    unfinished:active.filter(t=>!t.done&&t.date===day),
    completed:(Array.isArray(tasks)?tasks:[]).filter(t=>t&&typeof t.id==='string'&&!t.deleted&&t.done&&(validDate(t.completedOn)?t.completedOn===day:!t.archived&&t.date===day)),
  };
}

export function ritualTaskDate(task, day, mode, destination='next') {
  if (!validDate(day) || !liveTask(task) || task.done) return null;
  if (mode==='open' && task.date===addDays(day,-1)&&destination==='next') return day;
  if (mode==='close' && task.date===day) {
    if(destination==='monday')return ritualWeekday(day)===5?addDays(day,3):null;
    if(destination==='next')return addDays(day,1);
  }
  return null; // stale, already moved or not part of this page
}

export function dayRitualKeys(day,entries={}) {
  if(!validDate(day))return null;
  return {priorities:Array.from({length:prioritySlotCount(day,entries)},(_,i)=>`day:${day}:priority:${i+1}`),intention:`day:${day}:intention`,evening:`day:${day}:evening-note`,opened:`day:${day}:ritual-opened`,closed:`day:${day}:ritual-closed`};
}

// Read the original date-bound fields directly. Intention and reflection
// are not duplicated into the editable Notes value, so later edits remain
// automatically reflected without losing existing writing.
export function dailyDiarySections(day,entries={}){
 const keys=dayRitualKeys(day,entries);if(!keys)return [];
 return [["Morning intention",keys.intention],["Notes",`day:${day}:notes`],["Evening reflection",keys.evening]].flatMap(([label,key])=>{
  const text=typeof entries[key]==='string'?entries[key].trim():'';return text?[{label,key,text}]:[];
 });
}
export function dailyDiaryText(day,entries={},hasHandwriting=false){
 const sections=dailyDiarySections(day,entries).map(({label,text})=>`${label}\n${text}`);
 if(hasHandwriting)sections.push('Handwritten notes remain on the original calendar day.');
 return sections.join('\n\n');
}

// Short, original notebook prompts; no quotes, AI calls or productivity scores.
const openingLines=[
 'Make a little room for what matters.',
 'A good day starts with one manageable step.',
 'Choose what deserves your attention, not everything that asks for it.',
 'Leave some breathing room in your plans.',
 'You can change the plan as the day unfolds.',
 'Take a moment before the day gathers pace.',
 'A thoughtful start is more useful than a perfect plan.',
];
const closingLines=[
 'Set down what can wait. Keep what was good.',
 'There is no need to finish everything to finish the day.',
 'Let the little things you did today count.',
 'Take a breath and give yourself permission to stop.',
 'Notice something worth remembering.',
 'Tomorrow is another page, not another deadline.',
 'A quiet moment to look back and let go.',
];
export function dayRitualLine(day,mode) {
 if(!validDate(day))return '';
 const lines=mode==='close'?closingLines:openingLines;
 return lines[new Date(day+'T12:00:00Z').getUTCDay()];
}
// Link a task to a focus slot without duplicating, completing or deleting it.
export function ritualPriorityPatch(task, day, entries={}) {
 const keys=dayRitualKeys(day,entries);
 if(!keys||!liveTask(task)||task.done||task.date!==day||!String(task.title||'').trim())return null;
 const title=String(task.title).trim();
 const canonical=value=>String(value||'').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB');
 if(keys.priorities.some(k=>entries[k+':taskId']===task.id))return null;
 const matching=keys.priorities.filter(k=>canonical(entries[k])===canonical(title));
 // Clicking Prioritise explicitly can link an older, unlinked copy in place.
 if(matching.length&&(matching.length!==1||entries[matching[0]+':taskId']||entries[matching[0]+':done']==='true'))return null;
 const key=matching[0]||keys.priorities.find(k=>!String(entries[k]||'').trim());
 if(key)return {[key]:title,[key+':done']:'false',[key+':taskId']:task.id};
 if(keys.priorities.length>=MAX_PRIORITY_SLOTS)return null;
 const count=keys.priorities.length+1,extra=`day:${day}:priority:${count}`;
 return {[priorityCountKey(day)]:String(count),[extra]:title,[extra+':done']:'false',[extra+':taskId']:task.id};
}

// Distinguish unfinished written priorities from linked tasks. A stale link
// must never turn into a new task when an older notebook is reopened.
export function unfinishedRitualPriorities(day,tasks,entries={}){
 const keys=dayRitualKeys(day,entries);
 if(!keys)return [];
 return keys.priorities.flatMap(key=>{
  const linked=priorityTaskFor(tasks,entries,key),linkedId=entries[key+':taskId'];
  if(linkedId&&!linked)return [];
  const title=String(linked?.title||entries[key]||'').trim();
  if(!title||(linked?linked.done:entries[key+':done']==='true'))return [];
  return [{key,title,task:linked||null}];
 });
}

// Move a priority as a priority, not a duplicate ordinary task. Never
// overwrite existing writing on the destination page.
export function ritualPriorityMovePatch(key,day,target,tasks,entries={}){
 if(!validDate(target)||target<=day)return null;
 const item=unfinishedRitualPriorities(day,tasks,entries).find(row=>row.key===key);
 if(!item)return null;
 const next=dayRitualKeys(target,entries);
 let slot=next.priorities.find(k=>!String(entries[k]||'').trim()&&!entries[k+':taskId']);
 const patch={[key]:undefined,[key+':done']:undefined,[key+':taskId']:undefined};
 if(!slot){
  if(next.priorities.length>=MAX_PRIORITY_SLOTS)return null;
  const count=next.priorities.length+1;
  patch[priorityCountKey(target)]=String(count);
  slot='day:'+target+':priority:'+count;
 }
 patch[slot]=item.title;
 patch[slot+':done']='false';
 if(item.task)patch[slot+':taskId']=item.task.id;
 return {patch,task:item.task};
}

// Decorative seasonal artwork is independent of all planner data.
import { ritualScenes, weeklyScene, renderWeeklyArt } from './ritual-landscapes.js?v=0.4.529';
export { ritualScenes };
export function ritualSceneFor(day){
 if(!validDate(day))return null;
 return weeklyScene(isoWeek(day).week);
}
export function dayRitualArt(mode,day){
 return renderWeeklyArt(mode,ritualSceneFor(day)||weeklyScene(1));
}

export function dayRitualStepIcon(mode,step){
 const morning=mode!=='close';
 const paths=morning?[
  'M4 6h16v15H4zM4 10h16M8 3v6M16 3v6M8 14h3M13 14h3M8 17h3',
  'M4 5h16v5H4zM4 10v10h16V10M9 13h6M12 12v5m-2-2 2 2 2-2',
  'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11v2l4 2M17 4h3v3',
 ]:[
  'M12 3a9 9 0 1 0 9 9M8 12l3 3 6-7M19 3v4m-2-2h4',
  'M3 6h13v14H3zM7 3v6M12 3v6M7 12h5M15 15h6m-3-3 3 3-3 3',
  'M5 4h14v16H5zM8 8h8M8 12h6M8 16h4M17 18l4-4',
 ];
 const path=paths[step-1];return path?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`:'';
}


export const ritualWeekday=day=>validDate(day)?new Date(day+'T12:00:00Z').getUTCDay():-1;
export function ritualWeekGlance(day,eventsOn){
 if(ritualWeekday(day)!==1||typeof eventsOn!=='function')return null;
 const seen=new Set(),items=[];
 for(let n=0;n<7;n++){const date=addDays(day,n);for(const e of eventsOn(date)||[]){
  if(!e?.id||seen.has(e.id)||e.deleted||e.source==='notebook-reminder'||e.mealPlannerRecipeId)continue;
  const title=String(e.title||'').trim();if(!title)continue;
  seen.add(e.id);items.push({id:e.id,date,title,time:e.time||''});
 }}
 return {count:items.length,highlights:items.slice(0,3)};
}
const choices={open:{meal:'Meal tonight',habits:'Daily Rituals',weekly:'Look ahead (appointments)'},close:{meal:'Meal tonight',habits:'Habits',tomorrow:'Tomorrow peek',reflection:'Reflection line'}};
export function ritualStripChoices(mode){return choices[mode]||{};}
export function ritualStripPrefs(mode,value){return Object.fromEntries(Object.keys(ritualStripChoices(mode)).map(key=>[key,value?.[mode]?.[key]!==false]));}


// Compare calendar dates rather than elapsed milliseconds: DST and year
// boundaries must never produce an off-by-one countdown.
export function countdownDays(target,day){
 if(!validDate(target)||!validDate(day))return null;
 return Math.round((Date.parse(target+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/86400000);
}
export function appointmentLookahead(day,mode='week',from=day,to=day){
 if(!validDate(day))return null;
 if(mode==='week')return {start:day,end:addDays(day,6),mode};
 if(mode==='month')return {start:day,end:addDays(day,29),mode};
 if(mode==='custom'&&validDate(from)&&validDate(to)&&countdownDays(to,from)>=0&&countdownDays(to,from)<=365)return {start:from,end:to,mode};
 return null;
}
export function countdownPinKey(item){
 if(!item||typeof item.id!=='string'||!item.id||!validDate(item.date))return null;
 return 'countdown:v1:'+encodeURIComponent(item.id)+(item.recurring?':'+item.date:'');
}
export function appointmentLookaheadItems(range,eventsOn){
 if(!range||!validDate(range.start)||!validDate(range.end)||countdownDays(range.end,range.start)<0||countdownDays(range.end,range.start)>365)return [];
 const rows=new Map();
 for(let date=range.start;date<=range.end;date=addDays(date,1)){
  for(const e of eventsOn(date)||[]){
   if(!e?.id||e.deleted||e.source==='notebook-reminder'||e.mealPlannerRecipeId)continue;
   const recurring=!!e.repeat&&e.repeat!=='none';
   if(!recurring&&e.date!==date)continue; // one countdown for a multi-day appointment
   const title=String(e.title||'').trim();if(!title)continue;
   const item={id:e.id,date,title,time:e.time||'',recurring,external:!!e.google||e.source==='microsoft-calendar',calendar:e.google?.calendar||'',birthday:e.eventType==='birthday'||e.birthday===true};
   const key=countdownPinKey(item);
   if(key&&!rows.has(key))rows.set(key,{...item,key});
  }
 }
 return [...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title));
}
export function countdownPins(entries={}){
 const rows=[];
 for(const [key,value] of Object.entries(entries)){
  if(!key.startsWith('countdown:v1:')||typeof value!=='string')continue;
  try{
   const pin=JSON.parse(value);
   if(countdownPinKey(pin)!==key||typeof pin.title!=='string'||!pin.title.trim())continue;
   rows.push({...pin,key});
  }catch{/* malformed data stays untouched in the notebook */}
 }
 return rows;
}
export function resolveCountdownPin(pin,events,day,authoritative=false){
 const event=(events||[]).find(e=>e.id===pin.id);
 if(event?.deleted)return {...pin,unavailable:true,days:null};
 if(event&&pin.recurring&&(!event.repeat||event.repeat==='none'||!validDate(pin.date)||!eventOnDate(event,pin.date)))return {...pin,unavailable:true,days:null};
 if(!event&&(!pin.external||authoritative))return {...pin,unavailable:true,days:null};
 const date=event&&!pin.recurring&&validDate(event.date)?event.date:pin.date;
 return {...pin,date,title:event?.title||pin.title,days:countdownDays(date,day),savedDate:!event};
}
