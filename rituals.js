import {reminderInstant,addDays} from './calendar.js?v=0.4.538';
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
 if(ritual.frequency==='weekly')return validDate(ritual.startDate)&&day===(new Date(ritual.startDate+'T12:00:00').getDay()+6)%7;
 if(ritual.frequency==='monthly'){
  if(!validDate(ritual.startDate))return false;
  const [year,month,dayOfMonth]=date.split('-').map(Number),last=new Date(year,month,0).getDate();
  return dayOfMonth===Math.min(Number(ritual.startDate.slice(-2)),last);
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
 if(ritual.frequency==='custom'&&!ritual.days?.length||['interval','weekly','monthly'].includes(ritual.frequency)&&!validDate(ritual.startDate))return 0;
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
 return ['gym','go to gym','go to the gym'].includes(gymName)?'gym':['water','drink water'].includes(gymName)?'drink water':name;
}
const activityFamily=h=>['gym','drink water'].includes(ritualActivityTitle(h.title))?ritualActivityTitle(h.title):'';
function ritualSignature(h,today){
 const {id,title,checks,completionChanges,occurrenceChanges,presenceChange,activityChoice,scheduleUpdatedAt,scheduleDeviceId,deleted,frequency,intervalDays,days,preferredTime,weeklyGoal,dailyTargets,startDate,reminderTime,reminderTimeZone,...config}=h;
 const kind=frequency||'daily',interval=kind==='interval'?ritualInterval(h):1;
 // Past start dates do not change overlapping daily/weekly recurrence.
 // A future start is still meaningful; interval phase is always meaningful.
 const start=validDate(startDate)?startDate:'';
 const futureStart=start&&start>today?start:'';
 const phase=kind==='interval'?(start?((Date.parse(start+'T00:00:00Z')/86400000)%interval+interval)%interval:'missing'):kind==='weekly'?(start?new Date(start+'T12:00:00').getDay():'missing'):kind==='monthly'?(start?Number(start.slice(-2)):'missing'):'';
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
 return equivalentRituals(habits,today).filter(h=>ritualActivityTitle(h.title)===name&&ritualSignature(h,today)!==signature);
}
function mergeChangeMaps(rows,key){
 const merged={};
 for(const row of rows)for(const [k,v] of Object.entries(row[key]||{}))if(!merged[k]||compareChange(v,merged[k])>0)merged[k]=v;
 return merged;
}
function equivalentRituals(habits=[],today=localToday()){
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
  const reminder=[...rows].sort((a,b)=>compareChange(scheduleStamp(b),scheduleStamp(a))||String(a.id).localeCompare(String(b.id)))[0];
  const merged={...main,...(rows.some(r=>Object.hasOwn(r,'reminderTime'))?{reminderTime:reminder.reminderTime||'',reminderTimeZone:reminder.reminderTimeZone||''}:{}),startDate:oldest.startDate,dailyTargets:{},checks:[...new Set(rows.flatMap(r=>r.checks||[]))].sort(),completionChanges:mergeChangeMaps(rows,'completionChanges'),occurrenceChanges:mergeChangeMaps(rows,'occurrenceChanges')};
  // Equivalent histories have the same baseline target and later changes;
  // the oldest row supplies the original baseline and retains early progress.
  merged.dailyTargets={...oldest.dailyTargets};
  return merged;
 });
}
// Only two explicit activity families are consolidated across recurrence changes.
export function ritualActivityGroup(habits,id,today=localToday()){
 const row=habits.find(h=>h.id===id&&!h.deleted);
 if(!row)return [];
 const family=activityFamily(row);
 return family?habits.filter(h=>!h.deleted&&activityFamily(h)===family):ritualGroup(habits,id,today);
}
// A tracked schedule edit is atomic: old whole-record merges must not mix
// fields from different versions of the same recurring schedule.
const scheduleStamp=r=>({updatedAt:r.scheduleUpdatedAt,deviceId:r.scheduleDeviceId});
const scheduleKeys=['title','frequency','intervalDays','days','startDate','preferredTime','weeklyGoal','reminderTime','reminderTimeZone','scheduleUpdatedAt','scheduleDeviceId'];
function latestChoice(rows,family){
 return rows.map(r=>r.activityChoice).filter(c=>c?.family===family&&c.preferredId).sort((a,b)=>compareChange(b,a)||String(b.preferredId).localeCompare(String(a.preferredId)))[0];
}
export function chooseRitualSchedule(habits,id,updatedAt,deviceId=''){
 const row=habits.find(h=>h.id===id&&!h.deleted),family=row&&activityFamily(row);
 if(!family)return false;
 const choice={family,preferredId:id,updatedAt,deviceId};
 for(const r of habits)if(activityFamily(r)===family)r.activityChoice={...choice};
 return true;
}
export function activeRituals(habits=[],today=localToday()){
 const groups=new Map();
 for(const row of habits){
  if(row.deleted)continue;
  const key=activityFamily(row)||ritualSignature(row,today);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
 }
 return [...groups.values()].map(rows=>{
  const family=activityFamily(rows[0]),variants=equivalentRituals(rows,today);
  if(!family||variants.length===1)return variants[0];
  const choice=latestChoice(habits,family),chosen=rows.find(r=>r.id===choice?.preferredId);
  const newestFor=v=>rows.filter(r=>ritualSignature(r,today)===ritualSignature(v,today)).sort((a,b)=>compareChange(scheduleStamp(b),scheduleStamp(a)))[0];
  const primary=chosen?variants.find(v=>ritualSignature(v,today)===ritualSignature(chosen,today)):
   [...variants].sort((a,b)=>Number(a.startDate>today)-Number(b.startDate>today)||compareChange(scheduleStamp(newestFor(b)),scheduleStamp(newestFor(a)))
   ||Number(String(b.title).trim().toLowerCase()===family)-Number(String(a.title).trim().toLowerCase()===family)||String(a.id).localeCompare(String(b.id)))[0];
  // Keep the chosen schedule intact; combine dated occurrence evidence, never
  // sum repetition targets or duplicate the same dated/slot completion.
  return {...primary,checks:[...new Set(rows.flatMap(r=>r.checks||[]))].sort(),completionChanges:mergeChangeMaps(rows,'completionChanges'),occurrenceChanges:mergeChangeMaps(rows,'occurrenceChanges')};
 });
}
// A single delete action stamps all aliases at the same instant. Restore
// those IDs as a unit; do not revive a record from an older deletion.
export function restoreRitualActivity(habits,id,updatedAt,deviceId=''){
 const row=habits.find(h=>h.id===id),family=row&&activityFamily(row);
 if(!row)return [];
 const deletion=row.presenceChange;
 const group=family&&deletion?.deleted?habits.filter(h=>h.deleted&&activityFamily(h)===family&&h.presenceChange?.updatedAt===deletion.updatedAt&&h.presenceChange?.deviceId===deletion.deviceId):[row];
 return group.map(h=>{setRitualPresence(h,false,updatedAt,deviceId);return h.id;});
}
export function toggleRitualGroup(habits,id,date,updatedAt,deviceId,slot=1){
 const group=ritualActivityGroup(habits,id),view=activeRituals(group)[0];
 if(!view||!isScheduled(view,date)||!Number.isInteger(slot)||slot<1||slot>ritualDailyTarget(view,date))return false;
 const done=!isOccurrenceComplete(view,date,slot);
 for(const row of group){
  if(!isScheduled(row,date)||slot>ritualDailyTarget(row,date)){
   if(!activityFamily(row)||!isOccurrenceComplete(row,date,slot))continue;
  }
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
 // Restore the newest explicitly timestamped schedule for an existing
 // alias ID, even if a stale whole-record fast path was selected above.
 const scheduleRows=new Map(),scheduleCandidates=[...lists.flat(),...result];
 // Include an explicit rename out of a known family: an older Gym record
 // must not overwrite a newer deliberately distinct name such as Gym cardio.
 const familyIds=new Set(scheduleCandidates.filter(activityFamily).map(row=>row.id));
 for(const row of scheduleCandidates)if(familyIds.has(row.id)&&Number.isFinite(Date.parse(row.scheduleUpdatedAt))){
  const previous=scheduleRows.get(row.id);
  if(!previous||compareChange(scheduleStamp(row),scheduleStamp(previous))>0)scheduleRows.set(row.id,row);
 }
 for(let i=0;i<result.length;i++){
  const latest=scheduleRows.get(result[i].id);
  if(!latest)continue;
  const row={...result[i]};
  for(const key of scheduleKeys){if(Object.hasOwn(latest,key))row[key]=structuredClone(latest[key]);else delete row[key];}
  row.dailyTargets={...row.dailyTargets,...latest.dailyTargets};
  result[i]=row;
 }
 // A stale snapshot cannot undo an explicit activity schedule choice.
 for(const family of ['gym','drink water']){
  const choice=latestChoice([...result,...lists.flat()],family);
  if(choice)for(let i=0;i<result.length;i++)if(activityFamily(result[i])===family)result[i]={...result[i],activityChoice:structuredClone(choice)};
 }
 return result;
}

// Delivery records are derived, never stored as another calendar entry. Stable
// series IDs retain dismissal/completion semantics and can be cancelled by the
// existing delivery controller on edits, completion or deletion.
export function projectRitualReminders(habits=[],today=localToday()){
 const result=[];
 if(!validDate(today))return result;
 for(const ritual of activeRituals(habits,today)){
  const time=ritual.reminderTime,zone=ritual.reminderTimeZone;
  if(!/^[A-Za-z0-9_-]{1,90}$/.test(ritual.id||'')||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time||'')||typeof zone!=='string'||!zone)continue;
  const validDay=d=>validDate(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
  const start=validDay(ritual.startDate)?ritual.startDate:'1970-01-01';
  let checkZone;
  try{checkZone=new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone;}catch{continue;}
  if(!checkZone)continue;
  const evidence=new Set([...(ritual.checks||[]),...Object.keys(ritual.completionChanges||{}),...Object.keys(ritual.occurrenceChanges||{}).map(k=>k.slice(0,10))]);
  const exdates=[...evidence].filter(day=>validDay(day)&&day>=addDays(today,-3)&&isComplete(ritual,day)).sort().slice(-600);
  const title=String(ritual.title||'').trim().slice(0,200);
  if(!title)continue;
  const push=(suffix,date,repeat='none')=>{
   if(reminderInstant(date,time,zone)===null)return;
   result.push({id:'ritual_'+ritual.id+'_'+suffix,title,date,lastDate:date,time,repeat,source:'notebook-reminder',reminder:'0',reminderTimeZone:zone,reminderEnabled:true,exdates});
  };
  const daily=!['weekdays','weekends','custom','interval','weekly','monthly'].includes(ritual.frequency)||ritual.frequency==='interval'&&ritualInterval(ritual)===1;
  const weekly=ritual.frequency==='weekly'||ritual.frequency==='interval'&&ritualInterval(ritual)===7;
  if(daily){let day=start;for(let n=0;n<2&&reminderInstant(day,time,zone)===null;n++)day=addDays(day,1);push('daily',day,'daily');continue;}
  if(weekly||['weekdays','weekends','custom'].includes(ritual.frequency)){
   for(let weekday=0;weekday<7;weekday++){
    let day=addDays(start,weekday);
    if(!isScheduled(ritual,day))continue;
    if(reminderInstant(day,time,zone)===null)day=addDays(day,7);
    push('weekly_'+new Date(day+'T12:00:00').getDay(),day,'weekly');
   }
   continue;
  }
  // The existing provider supports daily/weekly recurrence, but not an
  // arbitrary N-day period. Project thirty-one days from today without
  // inventing care/task records or requesting a new server schema.
  const limitDay=addDays(today,31),interval=ritualInterval(ritual);
  if(ritual.frequency==='monthly'){
   // A clamped last-day occurrence cannot be represented by a provider's
   // recurring monthly rule. Use stable dated deliveries and replenish normally.
   const first=start>today?start:today;
   const days=rangeDates(first,addDays(first,62)).filter(day=>isScheduled(ritual,day));
   for(const [i,occurrence] of days.entries())if((occurrence<=limitDay||i===0)&&!isComplete(ritual,occurrence))push(occurrence,occurrence);
   continue;
  }
  // Keep at least the first future occurrence even for a long interval or
  // future start date. Further days are replenished during normal app use.
  let occurrence=start>today?start:addDays(today,(interval-((Date.parse(today+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000)%interval)%interval);
  for(let n=0;n<32&&(occurrence<=limitDay||n===0);n++,occurrence=addDays(occurrence,interval))if(isScheduled(ritual,occurrence)&&!isComplete(ritual,occurrence))push(occurrence,occurrence);
 }
 return result;
}
