import test from 'node:test';
import assert from 'node:assert/strict';
import {taskQuickDate,taskReminderChoices,taskReminderFromInput,projectTaskReminders} from '../task-scheduling.js';
test('quick dates are real local dates or unscheduled',()=>{
 assert.equal(taskQuickDate('today','2027-01-01'),'2027-01-01');
 assert.equal(taskQuickDate('tomorrow','2027-01-01'),'2027-01-02');
 assert.equal(taskQuickDate('week','2027-01-01'),null);
 assert.equal(taskQuickDate('next','2027-01-01'),'2027-01-04');assert.equal(taskQuickDate('next','2027-01-04'),'2027-01-11');assert.equal(taskQuickDate('next','2027-01-03'),'2027-01-04');
 assert.equal(taskQuickDate('someday','2027-01-01'),'');
});
test('task reminder is validated and retains its IANA zone',()=>{
 assert.equal(taskReminderFromInput('','', '', '', 'Europe/London'),null);
 assert.throws(()=>taskReminderFromInput('5','', '2027-01-01','', 'Europe/London'));
 assert.throws(()=>taskReminderFromInput('custom','-1','2027-01-01','10:00','Europe/London'));
 assert.throws(()=>taskReminderFromInput('0','','2027-03-28','01:30','Europe/London'));
 assert.deepEqual(taskReminderFromInput('custom','75','2027-01-01','10:00','Europe/London'),{minutes:75,zone:'Europe/London'});
});
test('projection uses stable ID and handles midnight, edits, completion/deletion and DST',async()=>{
 const task={id:'abc',title:'Example',date:'2027-01-02',time:'00:15',taskReminder:{minutes:30,zone:'Europe/London'}};
 const [r]=await projectTaskReminders([task]);assert.equal(r.id,'task_abc');assert.equal(r.date,'2027-01-01');assert.equal(r.time,'23:45');
 assert.equal((await projectTaskReminders([{...task,time:'01:00'}]))[0].id,r.id);
 for(const patch of [{done:true},{archived:true},{deleted:true},{taskReminder:null},{date:''}])assert.deepEqual(await projectTaskReminders([{...task,...patch}]),[]);
 const [spring]=await projectTaskReminders([{...task,date:'2027-03-28',time:'02:15'}]);assert.equal(spring.time,'00:45');
 const [autumn]=await projectTaskReminders([{...task,date:'2027-10-31',time:'02:15'}]);assert.equal(autumn.reminderTimeZone,'UTC');assert.equal(autumn.time,'01:45');
 assert.equal(task.time,'00:15');
});

test('day and week reminder presets preserve the local clock across DST',async()=>{
  assert.ok(taskReminderChoices.some(([value,label])=>value==='1440'&&label==='1 day before'));
  assert.ok(taskReminderChoices.some(([value,label])=>value==='10080'&&label==='1 week before'));
  const task={id:'advance',title:'Example',date:'2027-03-28',time:'09:00',taskReminder:taskReminderFromInput('1440','','2027-03-28','09:00','Europe/London')};
  const [day]=await projectTaskReminders([task]);assert.equal(day.date,'2027-03-27');assert.equal(day.time,'09:00');
  const [week]=await projectTaskReminders([{...task,date:'2027-10-31',taskReminder:{minutes:10080,zone:'Europe/London'}}]);assert.equal(week.date,'2027-10-24');assert.equal(week.time,'09:00');assert.equal(week.id,day.id);
});
