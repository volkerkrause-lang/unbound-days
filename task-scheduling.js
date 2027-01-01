import {addDays,monday,reminderInstant,reminderLocalParts} from './calendar.js?v=0.4.536';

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
  const calendarLead=minutes===1440||minutes===10080?reminderInstant(addDays(task.date,-minutes/1440),task.time,zone):null;
  const at=calendarLead??start-minutes*60000;
  let due=reminderLocalParts(at,zone),deliveryZone=zone;
  // If the lead falls in the second occurrence of a repeated DST minute,
  // carry the exact one-time instant in UTC rather than firing an hour early.
  if(reminderInstant(due.date,due.time,zone)!==at){deliveryZone='UTC';due=reminderLocalParts(at,deliveryZone);}
  const {id,title,date:taskDate,time:taskTime}=task,target=await taskReminderTarget(id);
  if(!target)return null;
  return {id:'task_'+target,title,date:due.date,time:due.time,lastDate:due.date,repeat:'none',source:'notebook-reminder',reminder:'0',reminderTimeZone:deliveryZone,reminderEnabled:true,taskDate,taskTime};
 }));
 return records.filter(Boolean);
}
