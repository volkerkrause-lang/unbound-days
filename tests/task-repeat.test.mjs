import test from 'node:test';
import assert from 'node:assert/strict';
import {taskRepeatFromInput,nextTaskOccurrence,projectTaskReminders,taskScheduleZone,taskReminderFromInput} from '../task-scheduling.js';
import {setTaskDone,duplicateTask,taskCompletionSnapshot,restoreTaskCompletion} from '../tasks.js';
import {dueCalendarReminders,reminderInstant} from '../calendar.js';
import {parseTaskWhen} from '../task-voice-parser.js';
const zone='Europe/London';
const create=(date,time,rule)=>({id:'repeat-task',title:'Example',date,time,done:false,taskRepeat:taskRepeatFromInput(JSON.stringify(rule),date,time,zone)});
test('repeat validation is strict, independent of reminders, and requires a date and hourly time',()=>{
 assert.equal(taskRepeatFromInput('','','',zone),null);
 assert.throws(()=>taskRepeatFromInput('{"unit":"day","interval":1}','','',zone),/date/);
 assert.throws(()=>taskRepeatFromInput({unit:'hour',interval:1},'2027-01-01','',zone),/time/);
 for(const x of [{unit:'week',interval:0},{unit:'month',interval:366},{unit:'week',interval:1,weekday:2},{unit:'month',interval:1,dayOfMonth:20}])assert.throws(()=>taskRepeatFromInput(x,'2027-01-01','09:00',zone));
 assert.equal(create('2027-01-01','',{unit:'day',interval:3}).taskRepeat.interval,3);
});
test('recurrence advances same logical record, retains last tick, and supports rollback and undo',()=>{
 const t=create('2027-01-01','09:00',{unit:'day',interval:1}),before=taskCompletionSnapshot(t);
 const undo=setTaskDone(t,true,'2027-01-01',new Date('2027-01-01T09:05Z'));
 assert.equal(t.id,'repeat-task');assert.equal(t.done,false);assert.equal(t.date,'2027-01-02');assert.deepEqual(t.taskRepeatLastCompletion,{date:'2027-01-01',time:'09:00',completedOn:'2027-01-01'});
 assert.equal(duplicateTask(t,'new').taskRepeatLastCompletion,undefined);
 const after=taskCompletionSnapshot(t);undo();assert.deepEqual(taskCompletionSnapshot(t),before);restoreTaskCompletion(t,after);assert.equal(t.date,'2027-01-02');
});
test('hourly elapsed time, weekly weekday, monthly short month and year anchors work',()=>{
 const hourly=create('2027-03-28','00:30',{unit:'hour',interval:1});
 assert.deepEqual(nextTaskOccurrence(hourly,new Date('2027-03-28T00:31Z')),{date:'2027-03-28',time:'02:30'});
 const daily=create('2027-03-27','09:00',{unit:'day',interval:1});
 assert.deepEqual(nextTaskOccurrence(daily,new Date('2027-03-27T10:00Z')),{date:'2027-03-28',time:'09:00'});
 const weekly=create('2027-01-04','',{unit:'week',interval:1,weekday:0});
 assert.deepEqual(nextTaskOccurrence(weekly,new Date('2027-01-04T12:00Z')),{date:'2027-01-11',time:''});
 const monthly=create('2027-01-31','09:00',{unit:'month',interval:1,dayOfMonth:31});
 setTaskDone(monthly,true,'2027-01-31',new Date('2027-01-31T12:00Z'));assert.equal(monthly.date,'2027-02-28');
 const edited=taskRepeatFromInput(monthly.taskRepeat,monthly.date,monthly.time,zone,monthly);
 assert.equal(edited.anchorDay,31);
 assert.deepEqual(nextTaskOccurrence(monthly,new Date('2027-02-28T12:00Z')),{date:'2027-03-31',time:'09:00'});
 const yearly=create('2028-02-29','',{unit:'year',interval:1});setTaskDone(yearly,true,'2028-02-29',new Date('2028-02-29T12:00Z'));assert.equal(yearly.date,'2029-02-28');
 assert.equal(nextTaskOccurrence(yearly,new Date('2031-03-01T12:00Z')).date,'2032-02-29');
});
test('overdue repeating work skips missed occurrences, preserving the original phase',()=>{
 const t=create('2027-01-01','08:00',{unit:'day',interval:3});
 assert.deepEqual(nextTaskOccurrence(t,new Date('2027-01-08T09:00Z')),{date:'2027-01-10',time:'08:00'});
});
test('reminder remains independent, next occurrence uses same delivery identity, hourly in-app delivery does not get suppressed',async()=>{
 const t=create('2027-01-01','09:00',{unit:'hour',interval:1});
 assert.deepEqual(await projectTaskReminders([t]),[]);
 t.taskReminder={minutes:0,zone};
 const first=await projectTaskReminders([t]),seen=new Map();
 assert.equal(dueCalendarReminders(first,new Date('2027-01-01T09:00:10Z'),seen).length,1);
 setTaskDone(t,true,'2027-01-01',new Date('2027-01-01T09:01Z'));
 const next=await projectTaskReminders([t]);assert.equal(next[0].id,first[0].id);assert.equal(next[0].time,'10:00');
 assert.equal(dueCalendarReminders(next,new Date('2027-01-01T10:00:10Z'),seen).length,1);
 assert.equal(dueCalendarReminders(next,new Date('2027-01-01T10:00:20Z'),seen).length,0);
 t.taskRepeat=null;assert.equal((await projectTaskReminders([t])).length,1);
 t.taskReminder=null;assert.deepEqual(await projectTaskReminders([t]),[]);
});

test('travelling edits resolve date, relative voice and reminder in one explicitly selected zone',async()=>{
 const device='Europe/Berlin',now=new Date('2027-01-14T22:30:00Z');
 const old={id:'travel-fixture',title:'Synthetic',date:'2027-01-14',time:'23:30',taskReminder:{minutes:0,zone},taskRepeat:{unit:'day',interval:1,zone}};
 assert.equal(taskScheduleZone(old,device),zone);
 assert.equal(taskScheduleZone({taskRepeat:old.taskRepeat},device),zone);
 assert.equal(taskScheduleZone({taskTimeZone:zone},device),zone);
 assert.equal(taskScheduleZone({},device),device);
 for(const chosen of [zone,device]){
  const parsed=parseTaskWhen('in two hours',{now,zone:chosen});
  assert.deepEqual(parsed,{ok:true,date:'2027-01-15',time:chosen===zone?'00:30':'01:30'});
  const task={...old,date:parsed.date,time:parsed.time,taskReminder:taskReminderFromInput('0','',parsed.date,parsed.time,chosen),taskRepeat:taskRepeatFromInput(old.taskRepeat,parsed.date,parsed.time,chosen,old),taskTimeZone:chosen};
  const [due]=await projectTaskReminders([task],device);
  assert.equal(reminderInstant(due.date,due.time,due.reminderTimeZone),+now+7200000);
  assert.equal(task.taskRepeat.zone,chosen);
  assert.equal(due.id,'task_travel-fixture');
 }
 assert.deepEqual(old.taskReminder,{minutes:0,zone});
 assert.equal(parseTaskWhen('today',{now:new Date('2027-01-14T23:30Z'),zone}).date,'2027-01-14');
 assert.equal(parseTaskWhen('today',{now:new Date('2027-01-14T23:30Z'),zone:device}).date,'2027-01-15');
});
