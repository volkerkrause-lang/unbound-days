import {addDays,monday,reminderInstant,reminderLocalParts} from './calendar.js?v=0.4.540';

export const taskReminderChoices=Object.freeze([['','No reminder'],['0','At task time'],['5','5 minutes before'],['15','15 minutes before'],['30','30 minutes before'],['60','1 hour before'],['120','2 hours before'],['1440','1 day before'],['10080','1 week before'],['custom','Custom']]);
export function taskQuickDate(choice,today){
 switch(choice){
  case 'today':return today;
  case 'tomorrow':return addDays(today,1);
  case 'next':return addDays(monday(today),7);
  case 'someday':return '';
  default:return null;
 }
}
// Existing scheduled times retain their original wall-clock zone. A new
// task uses the device zone; travelling never silently changes a saved one.
export function taskScheduleZone(task,deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'){
 return task?.taskReminder?.zone||task?.taskRepeat?.zone||task?.taskTimeZone||deviceZone;
}
export function taskReminderValue(task){
 const value=task?.taskReminder?.minutes;
 return Number.isInteger(value)&&value>=0&&value<=10080?value:null;
}
export function taskReminderFromInput(choice,custom,date,time,zone){
 if(choice==='')return null;
 const raw=choice==='custom'?String(custom??''):String(choice??'');
 if(!/^\d{1,5}$/.test(raw)||Number(raw)>10080)throw Error('Choose a reminder between zero and 10,080 minutes before the task.');
 if(!date||!time)throw Error('Choose a date and time for the task reminder.');
 if(reminderInstant(date,time,zone)===null)throw Error('Choose a valid task time in your time zone.');
 return {minutes:Number(raw),zone};
}
// Imported Google IDs contain account/list/task identifiers and colons. Keep
// the notebook identity untouched; only the delivery target is opaque and
// scheduler-safe. Existing valid local IDs retain their exact delivery IDs.
const safeTarget=/^[A-Za-z0-9_-]{1,123}$/;
export async function taskReminderTarget(id){
 if(typeof id!=='string')return null;
 if(safeTarget.test(id))return id;
 if(!id.startsWith('gt:')||id.length>4096)return null;
 const data=new TextEncoder().encode('ringbound-google-task-reminder-v1:'+id);
 const digest=await globalThis.crypto.subtle.digest('SHA-256',data);
 return 'g_v1_'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function findTaskForReminderTarget(tasks,target){
 if(typeof target!=='string'||!safeTarget.test(target))return null;
 const active=(tasks||[]).filter(t=>!t.deleted&&!t.archived);
 const direct=active.find(t=>t.id===target);if(direct)return direct;
 if(!/^g_v1_[a-f0-9]{64}$/.test(target))return null;
 const imported=active.filter(t=>typeof t.id==='string'&&t.id.startsWith('gt:'));
 const matches=await Promise.all(imported.map(async t=>await taskReminderTarget(t.id)===target?t:null));
 return matches.find(Boolean)||null;
}
// Derived notification records are never saved as calendar entries. Completion,
// deletion, archiving, and schedule edits change/remove the same delivery ID.
export async function projectTaskReminders(tasks,defaultZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'){
 const records=await Promise.all((tasks||[]).map(async task=>{
  const minutes=taskReminderValue(task),zone=task.taskReminder?.zone||defaultZone;
  if(task.deleted||task.archived||task.done||minutes===null||!task.date||!task.time)return null;
  const start=reminderInstant(task.date,task.time,zone);
  if(start===null)return null;
  // Day/week presets mean the same local clock time on the earlier
  // calendar date, even when the intervening day changes DST.
  const calendarLead=minutes>=1440&&minutes%1440===0?reminderInstant(addDays(task.date,-minutes/1440),task.time,zone):null;
  const at=calendarLead??start-minutes*60000;
  let due=reminderLocalParts(at,zone),deliveryZone=zone;
  // If the lead falls in the second occurrence of a repeated DST minute,
  // carry the exact one-time instant in UTC rather than firing an hour early.
  if(reminderInstant(due.date,due.time,zone)!==at){deliveryZone='UTC';due=reminderLocalParts(at,deliveryZone);}
  const {id,title,date:taskDate,time:taskTime}=task,target=await taskReminderTarget(id);
  if(!target)return null;
  return {id:'task_'+target,title,date:due.date,time:due.time,lastDate:due.date,repeat:'none',source:'notebook-reminder',reminder:'0',reminderTimeZone:deliveryZone,reminderEnabled:true,taskDate,taskTime,...(task.taskRepeat?{taskRepeatOccurrence:true}:{})};
 }));
 return records.filter(Boolean);
}


// Repeat metadata is private notebook state: Google Tasks' due field is date
// only. A recurring task advances its existing record/ID on completion,
// rather than generating remote copies or a queue of phantom occurrences.
const units=['hour','day','week','month','year'];
const validRepeatDate=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T00:00:00Z'))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;
const localWeekday=date=>(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;
const monthDay=(year,month,day)=>{const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();return String(year).padStart(4,'0')+'-'+String(month+1).padStart(2,'0')+'-'+String(Math.min(day,last)).padStart(2,'0');};
export function taskRepeatFromInput(value,date,time,zone,original=null){
 if(value===null||value==='')return null;
 let rule;
 try{rule=typeof value==='string'?JSON.parse(value):value;}catch{throw Error('Choose a valid task repeat rule.');}
 if(!rule||!units.includes(rule.unit)||!Number.isInteger(rule.interval)||rule.interval<1||rule.interval>365)throw Error('Choose a repeat interval from 1 to 365.');
 if(!validRepeatDate(date))throw Error('Choose a date for a repeating task.');
 if(rule.unit==='hour'&&!time)throw Error('Choose a time for an hourly repeating task.');
 if(time&&reminderInstant(date,time,zone)===null)throw Error('Choose a valid task time in your time zone.');
 if(rule.weekday!==undefined&&(rule.unit!=='week'||!Number.isInteger(rule.weekday)||rule.weekday<0||rule.weekday>6||localWeekday(date)!==rule.weekday))throw Error('Choose a first date on the selected weekday.');
 if(rule.dayOfMonth!==undefined&&(rule.unit!=='month'||!Number.isInteger(rule.dayOfMonth)||rule.dayOfMonth<1||rule.dayOfMonth>31||monthDay(Number(date.slice(0,4)),Number(date.slice(5,7))-1,rule.dayOfMonth)!==date))throw Error('Choose a first date matching the selected monthly day.');
 const result={unit:rule.unit,interval:rule.interval,zone};
 if(rule.weekday!==undefined)result.weekday=rule.weekday;
 if(rule.dayOfMonth!==undefined)result.dayOfMonth=rule.dayOfMonth;
 if(rule.unit==='month'||rule.unit==='year')result.anchorDay=rule.dayOfMonth??(original?.date===date&&original.taskRepeat?.unit===rule.unit&&original.taskRepeat?.interval===rule.interval?original.taskRepeat.anchorDay:null)??Number(date.slice(8));
 return result;
}
export function nextTaskOccurrence(task,completedAt=new Date()){
 const rule=task?.taskRepeat;
 if(!rule||!validRepeatDate(task.date)||!units.includes(rule.unit)||!Number.isInteger(rule.interval)||rule.interval<1||rule.interval>365)return null;
 const zone=rule.zone||task.taskReminder?.zone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 const time=task.time||'',n=rule.interval,now=Number(completedAt);
 if(!Number.isFinite(now))return null;
 let current;try{current=reminderLocalParts(now,zone);}catch{return null;}
 const anchor=Number.isInteger(rule.anchorDay)&&rule.anchorDay>=1&&rule.anchorDay<=31?rule.anchorDay:Number(task.date.slice(8));
 // Hourly repeats use elapsed time. During fall-back, do not produce a
 // repeated wall-clock minute that the notebook cannot distinguish.
 if(rule.unit==='hour'){
  const start=reminderInstant(task.date,time,zone);if(start===null)return null;
  const step=n*3600000,first=start+Math.max(1,Math.floor((now-start)/step)+1)*step;
  for(let i=0;i<3;i++){const instant=first+i*step,parts=reminderLocalParts(instant,zone);if(reminderInstant(parts.date,parts.time,zone)===instant)return {date:parts.date,time:parts.time};}
  return null;
 }
 const day=Date.parse(task.date+'T00:00:00Z'),today=Date.parse(current.date+'T00:00:00Z');
 const dateAt=k=>{
  if(rule.unit==='day'||rule.unit==='week')return new Date(day+k*n*(rule.unit==='week'?7:1)*86400000).toISOString().slice(0,10);
  const m=Number(task.date.slice(0,4))*12+Number(task.date.slice(5,7))-1+k*n*(rule.unit==='year'?12:1);
  return monthDay(Math.floor(m/12),m%12,anchor);
 };
 const stepDays=n*(rule.unit==='week'?7:1);
 const elapsedMonths=(Number(current.date.slice(0,4))-Number(task.date.slice(0,4)))*12+Number(current.date.slice(5,7))-Number(task.date.slice(5,7));
 let k=Math.max(1,rule.unit==='day'||rule.unit==='week'?Math.floor((today-day)/(86400000*stepDays)):Math.floor(elapsedMonths/(n*(rule.unit==='year'?12:1))));
 for(let i=0;i<8;i++,k++){
  const date=dateAt(k);if(!validRepeatDate(date))return null;
  if(time){const instant=reminderInstant(date,time,zone);if(instant!==null&&instant>now)return {date,time};}
  else if(date>current.date||date===current.date&&date>task.date)return {date,time:''};
 }
 return null;
}
