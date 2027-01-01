import {addDays,monday,reminderInstant,reminderLocalParts} from './calendar.js?v=0.4.529';

export const taskReminderChoices=Object.freeze([['','No reminder'],['0','At task time'],['5','5 minutes before'],['15','15 minutes before'],['30','30 minutes before'],['60','1 hour before'],['custom','Custom']]);
export function taskQuickDate(choice,today){
 switch(choice){
  case 'today':return today;
  case 'tomorrow':return addDays(today,1);
  case 'week':return addDays(monday(today),6);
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
// Derived notification records are never saved as calendar entries. Completion,
// deletion, archiving, and schedule edits change/remove the same delivery ID.
export function projectTaskReminders(tasks,defaultZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'){
 return (tasks||[]).flatMap(task=>{
  const minutes=taskReminderValue(task),zone=task.taskReminder?.zone||defaultZone;
  if(task.deleted||task.archived||task.done||minutes===null||!task.date||!task.time||!task.id||!/^[A-Za-z0-9_-]{1,123}$/.test(task.id))return [];
  const start=reminderInstant(task.date,task.time,zone);
  if(start===null)return [];
  const at=start-minutes*60000;
  let due=reminderLocalParts(at,zone),deliveryZone=zone;
  // If the lead falls in the second occurrence of a repeated DST minute,
  // carry the exact one-time instant in UTC rather than firing an hour early.
  if(reminderInstant(due.date,due.time,zone)!==at){deliveryZone='UTC';due=reminderLocalParts(at,deliveryZone);}
  return [{id:'task_'+task.id,title:task.title,date:due.date,time:due.time,lastDate:due.date,repeat:'none',source:'notebook-reminder',reminder:'0',reminderTimeZone:deliveryZone,reminderEnabled:true,taskDate:task.date,taskTime:task.time}];
 });
}
