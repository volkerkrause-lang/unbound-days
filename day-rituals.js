import { addDays, isoWeek } from './calendar.js?v=0.4.371';

const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value + 'T12:00:00Z'))
  && new Date(value+'T12:00:00Z').toISOString().slice(0,10) === value;
const liveTask = task => task && typeof task.id === 'string' && !task.deleted && !task.archived;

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

export function dayRitualKeys(day) {
  if(!validDate(day))return null;
  return {priorities:[1,2,3].map(n=>`day:${day}:priority:${n}`),intention:`day:${day}:intention`,evening:`day:${day}:evening-note`,opened:`day:${day}:ritual-opened`,closed:`day:${day}:ritual-closed`};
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
 const keys=dayRitualKeys(day);
 if(!keys||!liveTask(task)||task.done||task.date!==day||!String(task.title||'').trim())return null;
 const title=String(task.title).trim().slice(0,200);
 const canonical=value=>String(value||'').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB');
 if(keys.priorities.some(k=>entries[k+':taskId']===task.id))return null;
 const matching=keys.priorities.filter(k=>canonical(entries[k])===canonical(title));
 // Clicking Prioritise explicitly can link an older, unlinked copy in place.
 if(matching.length&&(matching.length!==1||entries[matching[0]+':taskId']||entries[matching[0]+':done']==='true'))return null;
 const key=matching[0]||keys.priorities.find(k=>!String(entries[k]||'').trim());
 return key?{[key]:title,[key+':done']:'false',[key+':taskId']:task.id}:null;
}

// Decorative seasonal artwork is independent of all planner data.
import { ritualScenes, weeklyScene, renderWeeklyArt } from './ritual-landscapes.js?v=0.4.371';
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
const choices={open:{weather:'Weather',meal:'Meal tonight',habits:'Habits',weekly:'Weekly glance'},close:{meal:'Meal tonight',habits:'Habits',tomorrow:'Tomorrow peek',reflection:'Reflection line'}};
export function ritualStripChoices(mode){return choices[mode]||{};}
export function ritualStripPrefs(mode,value){return Object.fromEntries(Object.keys(ritualStripChoices(mode)).map(key=>[key,value?.[mode]?.[key]!==false]));}

// Weekly notebook rituals: Monday-based, with a user-selected review horizon.
import {ritualProgress} from './rituals.js?v=0.4.371';
export const weekReviewDay=value=>value==='sunday'?'sunday':'friday';
export function weekRitualPeriod(day,reviewDay,today=day){
 if(!validDate(day)||!validDate(today))return null;
 const start=addDays(day,-((ritualWeekday(day)+6)%7));
 const end=addDays(start,6),reviewEnd=addDays(start,weekReviewDay(reviewDay)==='sunday'?6:4);
 const through=today<start?null:today<reviewEnd?today:reviewEnd;
 const dates=Array.from({length:7},(_,i)=>addDays(start,i));
 const prefix='week:'+start+':';
 return {start,end,reviewEnd,through,dates,keys:{opened:prefix+'ritual-opened',closed:prefix+'ritual-closed',focus:prefix+'ritual-focus',reflection:prefix+'ritual-reflection',next:prefix+'ritual-next'}};
}
export function weekRitualSummary(period,tasks=[],habits=[],entries={}){
 const {start,through}=period||{};
 const completed=new Map(),priorities=[];
 if(through)for(let d=start;d<=through;d=addDays(d,1)){
  for(const t of dayRitualTasks(tasks,d).completed)completed.set(t.id,t);
  for(const key of dayRitualKeys(d).priorities){
   const linked=entries[key+':taskId'],task=linked&&tasks.find(t=>t.id===linked);
   if(task&&!task.deleted&&task.done&&(task.completedOn===d||!task.completedOn&&task.date===d)){
    priorities.push({key,title:task.title,taskId:task.id});completed.set(task.id,task);
   }else if(!linked&&String(entries[key]||'').trim()&&entries[key+':done']==='true')priorities.push({key,title:entries[key]});
  }
 }
 const rituals=habits.filter(h=>!h.deleted).map(h=>({id:h.id,title:h.title,...(through?ritualProgress(h,start,through):{completed:0,scheduled:0,percent:0})}));
 const done=rituals.reduce((n,h)=>n+h.completed,0),due=rituals.reduce((n,h)=>n+h.scheduled,0);
 const badges=[];
 if(completed.size)badges.push({icon:'✓',title:'Making things happen',detail:completed.size+' task'+(completed.size===1?'':'s')+' completed'});
 if(priorities.length)badges.push({icon:'◎',title:'Focused on what matters',detail:priorities.length+' priorit'+(priorities.length===1?'y':'ies')+' achieved'});
 if(due&&done===due)badges.push({icon:'✦',title:'Ritual rhythm',detail:'Every scheduled repetition completed'});
 else if(done)badges.push({icon:'🌱',title:'Small steps add up',detail:done+' ritual repetition'+(done===1?'':'s')+' completed'});
 return {completed:[...completed.values()],priorities,rituals,done,due,percent:due?Math.round(done/due*100):null,badges};
}
