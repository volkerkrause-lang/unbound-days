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
