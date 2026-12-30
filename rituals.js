const DAY_KEYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'');
const limit=(value,max)=>Math.max(1,Math.min(max,Math.trunc(Number(value)||1)));
export const ritualInterval=ritual=>limit(ritual?.intervalDays,365);
export const ritualDailyTarget=(ritual,date)=>{
 const history=ritual?.dailyTargets||{};
 const key=Object.keys(history).filter(k=>validDate(k)&&k<=date).sort().pop();
 return key?limit(history[key],99):1;
};
export function setRitualDailyTarget(ritual,target,effectiveDate){
 if(!validDate(effectiveDate))return;
 const count=limit(target,99);
 if(ritualDailyTarget(ritual,effectiveDate)!==count)
  ritual.dailyTargets={...(ritual.dailyTargets||{}),[effectiveDate]:count};
}
export function isScheduled(ritual,date){
 if(!ritual||!validDate(date)||validDate(ritual.startDate)&&date<ritual.startDate)return false;
 const day=(new Date(`${date}T12:00:00`).getDay()+6)%7;
 if(ritual.frequency==='interval'){
  const start=ritual.startDate;
  if(!validDate(start))return false;
  const elapsed=(Date.parse(date+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000;
  return elapsed>=0&&elapsed%ritualInterval(ritual)===0;
 }
 if(ritual.frequency==='weekdays')return day<5;
 if(ritual.frequency==='weekends')return day>=5;
 if(ritual.frequency==='custom')return Array.isArray(ritual.days)&&ritual.days.includes(day);
 return true;
}
export function rangeDates(start,end){const dates=[];for(let d=new Date(`${start}T12:00:00`),last=new Date(`${end}T12:00:00`);d<=last;d.setDate(d.getDate()+1))dates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);return dates;}
export function ritualProgress(ritual,start,end){
 const scheduled=rangeDates(start,end).filter(d=>isScheduled(ritual,d));
 const total=scheduled.reduce((n,d)=>n+ritualDailyTarget(ritual,d),0),completed=scheduled.reduce((n,d)=>n+ritualCompletedCount(ritual,d),0);
 return {scheduled:total,completed,percent:total?Math.round(completed/total*100):0,dates:scheduled};
}
export function currentStreak(ritual,today){
 const previous=day=>{const d=new Date(`${day}T12:00:00`);d.setDate(d.getDate()-1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
 let end=isComplete(ritual,today)?today:previous(today);
 let streak=0;
 if(ritual.frequency==='custom'&&!ritual.days?.length||ritual.frequency==='interval'&&!validDate(ritual.startDate))return 0;
 for(let d=end;validDate(d);d=previous(d)){
  if(validDate(ritual.startDate)&&d<ritual.startDate)break;
  if(!isScheduled(ritual,d))continue;
  if(!isComplete(ritual,d))break;
  streak++;
 }
 return streak;
}
export function isOccurrenceComplete(ritual,date,slot=1){
 if(slot>1)return ritual?.occurrenceChanges?.[date+':'+slot]?.done===true;
 const change=ritual?.completionChanges?.[date];
 return change&&typeof change==='object'?change.done===true:(ritual?.checks||[]).includes(date);
}
export function ritualCompletedCount(ritual,date){
 let count=0;for(let slot=1;slot<=ritualDailyTarget(ritual,date);slot++)if(isOccurrenceComplete(ritual,date,slot))count++;
 return count;
}
export function isComplete(ritual,date){return ritualCompletedCount(ritual,date)===ritualDailyTarget(ritual,date);}
export function toggleCompletion(ritual,date,updatedAt=new Date().toISOString(),deviceId='',slot=1){
 if(!isScheduled(ritual,date)||!Number.isInteger(slot)||slot<1||slot>ritualDailyTarget(ritual,date))return false;
 const done=!isOccurrenceComplete(ritual,date,slot),checks=ritual.checks||[];
 if(slot>1){
  ritual.occurrenceChanges={...(ritual.occurrenceChanges||{}),[date+':'+slot]:{done,updatedAt,deviceId}};
  return true;
 }
 ritual.checks=done?[...new Set([...checks,date])].sort():checks.filter(d=>d!==date);
 ritual.completionChanges={...(ritual.completionChanges||{}),[date]:{done,updatedAt,deviceId}};
 return true;
}
export const weekdayLabels=DAY_KEYS;

// The notebook retains deletion receipts even when the ordinary Trash is pruned.
// An explicit restoration is a separate, timestamped operation.
export function setRitualPresence(ritual,deleted,updatedAt,deviceId=''){
 ritual.deleted=deleted;
 ritual.presenceChange={deleted,updatedAt,deviceId};
 return ritual;
}
const compareChange=(a,b)=>(Date.parse(a?.updatedAt)||0)-(Date.parse(b?.updatedAt)||0)||String(a?.deviceId||'').localeCompare(String(b?.deviceId||''))||Number(a?.deleted===true)-Number(b?.deleted===true);
export function ritualsWithDeletionReceipts(habits=[],trash=[]){
 let result=habits;
 for(const r of trash){
  if(r?.collection!=='habits'||!r.item?.id)continue;
  const index=result.findIndex(h=>h.id===r.item.id),existing=result[index];
  const time=r.time||'1970-01-01T00:00:00Z',receipt={deleted:true,updatedAt:time,deviceId:''};
  // Old builds physically removed records and sometimes already resurrected
  // them. A known deletion receipt still governs an active old record, unless
  // there is a newer explicit presence decision. Keep its latest fields/ticks.
  if(existing?.presenceChange&&compareChange(existing.presenceChange,receipt)>=0)continue;
  if(result===habits)result=[...habits];
  const retired=setRitualPresence(structuredClone(existing||r.item),true,time);
  if(index<0)result.push(retired);else result[index]=retired;
 }
 return result;
}
// Only group genuinely equivalent configurations, not merely matching names.
// Retain the original rows and all their history; the representative is a view.
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
// Deliberately limited aliases for the same everyday activity. Do not use
// fuzzy matching: “Gym strength” and “Gym cardio” can be separate rituals.
export function ritualActivityTitle(title){
 const name=String(title||'').trim().replace(/\s+/g,' ').toLowerCase();
 const gymName=name.replace(/[.!?]+$/,'').trim();
 return ['gym','go to gym','go to the gym'].includes(gymName)?'gym':name;
}
function ritualSignature(h,today){
 const {id,title,checks,completionChanges,occurrenceChanges,presenceChange,deleted,frequency,intervalDays,days,preferredTime,weeklyGoal,dailyTargets,startDate,...config}=h;
 const kind=frequency||'daily',interval=kind==='interval'?ritualInterval(h):1;
 // Past start dates do not change overlapping daily/weekly recurrence.
 // A future start is still meaningful; interval phase is always meaningful.
 const start=validDate(startDate)?startDate:'';
 const futureStart=start&&start>today?start:'';
 const phase=kind==='interval'?(start?((Date.parse(start+'T00:00:00Z')/86400000)%interval+interval)%interval:'missing'):'';
 const targets={};
 const initial=start?ritualDailyTarget(h,start):1;
 if(initial!==1)targets.initial=initial;
 for(const [date,value] of Object.entries(dailyTargets||{}))if(!start||date>start)targets[date]=value;
 return JSON.stringify(canonical({title:ritualActivityTitle(title),frequency:kind,intervalDays:interval,phase,futureStart,days:kind==='custom'?[...new Set(days||[])].sort():[],preferredTime:preferredTime||'anytime',weeklyGoal:weeklyGoal||null,dailyTargets:targets,...config}));
}
const localToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
export function ritualGroup(habits,id,today=localToday()){
 const row=habits.find(h=>h.id===id&&!h.deleted);
 return row?habits.filter(h=>!h.deleted&&ritualSignature(h,today)===ritualSignature(row,today)):[];
}
// Same activity with materially different schedules: review, never silently
// merge or delete. Dates and completion history may represent deliberate plans.
export function relatedRitualSchedules(habits,id,today=localToday()){
 const row=habits.find(h=>h.id===id&&!h.deleted);
 if(!row)return [];
 const name=ritualActivityTitle(row.title),signature=ritualSignature(row,today);
 return activeRituals(habits,today).filter(h=>ritualActivityTitle(h.title)===name&&ritualSignature(h,today)!==signature);
}
function mergeChangeMaps(rows,key){
 const merged={};
 for(const row of rows)for(const [k,v] of Object.entries(row[key]||{}))if(!merged[k]||compareChange(v,merged[k])>0)merged[k]=v;
 return merged;
}
export function activeRituals(habits=[],today=localToday()){
 const groups=new Map();
 for(const h of habits){
  if(h.deleted)continue;
  const signature=ritualSignature(h,today);
  if(!groups.has(signature))groups.set(signature,[]);
  groups.get(signature).push(h);
 }
 return [...groups.values()].map(rows=>{
  if(rows.length===1)return rows[0];
  const main=[...rows].sort((a,b)=>String(a.id).localeCompare(String(b.id)))[0];
  const oldest=[...rows].sort((a,b)=>String(a.startDate||'').localeCompare(String(b.startDate||'')))[0];
  const merged={...main,startDate:oldest.startDate,dailyTargets:{},checks:[...new Set(rows.flatMap(r=>r.checks||[]))].sort(),completionChanges:mergeChangeMaps(rows,'completionChanges'),occurrenceChanges:mergeChangeMaps(rows,'occurrenceChanges')};
  // Equivalent histories have the same baseline target and later changes;
  // the oldest row supplies the original baseline and retains early progress.
  merged.dailyTargets={...oldest.dailyTargets};
  return merged;
 });
}
export function toggleRitualGroup(habits,id,date,updatedAt,deviceId,slot=1){
 const group=ritualGroup(habits,id),view=activeRituals(group)[0];
 if(!view||!isScheduled(view,date)||!Number.isInteger(slot)||slot<1||slot>ritualDailyTarget(view,date))return false;
 const done=!isOccurrenceComplete(view,date,slot);
 for(const row of group){
  if(!isScheduled(row,date)||slot>ritualDailyTarget(row,date))continue;
  // Write the same explicit decision to every duplicate row, including those
  // already in the desired state, so old ticks cannot win on the next sync.
  if(slot===1){
   row.checks=done?[...new Set([...(row.checks||[]),date])].sort():(row.checks||[]).filter(d=>d!==date);
   row.completionChanges={...row.completionChanges,[date]:{done,updatedAt,deviceId}};
  }else row.occurrenceChanges={...row.occurrenceChanges,[date+':'+slot]:{done,updatedAt,deviceId}};
 }
 return true;
}
// Guard both cloud merge paths, including the fast path where a whole snapshot
// appears unchanged and the ordinary nested, three-way merge is bypassed.
export function preserveRitualPresence(merged,base,local,remote){
 const lists=[base,local,remote].map(s=>ritualsWithDeletionReceipts(s?.habits||[],s?.trash||[]));
 const result=ritualsWithDeletionReceipts(merged.habits||[],merged.trash||[]);
 const decisions=new Map();
 for(const list of lists)for(const row of list){
  const change=row.presenceChange||(row.deleted?{deleted:true,updatedAt:'1970-01-01T00:00:00Z'}:null);
  if(change&&(!decisions.has(row.id)||compareChange(change,decisions.get(row.id).change)>0))decisions.set(row.id,{row,change});
 }
 for(const [id,{row,change}] of decisions){
  const i=result.findIndex(h=>h.id===id);
  if(i<0)result.push(structuredClone(row));
  else result[i]={...result[i],deleted:change.deleted,presenceChange:structuredClone(change)};
 }
 return result;
}
