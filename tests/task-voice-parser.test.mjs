import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTaskWhen,parseTaskReminder,parseTaskRepeat} from '../task-voice-parser.js';
const options={now:new Date('2027-01-01T18:38:00Z'),zone:'Europe/London'};
const when=(s,d,t,o=options)=>assert.deepEqual(parseTaskWhen(s,o),{ok:true,date:d,time:t},s);
test('spoken date and exact time, date-only, future weekday and month',()=>{
 when('Today at 3 pm','2027-01-01','15:00');
 when('Monday at 1:30 p.m.','2027-01-04','13:30');
 when('Monday at one thirty pm','2027-01-04','13:30');
 when('On the 15th of January at 8 am','2027-01-15','08:00');
 when('the twenty first of January at quarter past eight am','2027-01-21','08:15');
 when('Tomorrow','2027-01-02','');
 when('Next Friday at 10 am','2027-01-08','10:00');
 when('Next Monday at 14:30','2027-01-04','14:30');
 when('In two hours','2027-01-01','20:38');
 when('In 2 days','2027-01-03','');
 when('Today at noon','2027-01-01','12:00');
 when('Someday','','');
 when('2027-01-05 at 09:05','2027-01-05','09:05');
 when('On the 15th of December','2027-12-15','');
});
test('vague, invalid and contradictory speech is never accepted silently',()=>{
 for(const s of ['Tomorrow morning','Next Friday at 10','Tomorrow at 1:30','January 15','January 2027','15/01','31 February','29 February 2027','Monday at 15 pm','Today at 26:00','Monday at 1:99 pm','next Friday or Saturday','Monday at 10 am or 11 am','anything','in zero hours','in 400 hours']){
  assert.equal(parseTaskWhen(s,options).ok,false,s);
 }
});
test('uses timezone local date and time, not UTC day; rejects DST gaps and overlaps',()=>{
 when('Today at 8 am','2027-01-02','08:00',{now:new Date('2027-01-01T23:30:00Z'),zone:'Asia/Tokyo'});
 when('In two hours','2027-01-02','01:30',{now:new Date('2027-01-01T23:30:00Z'),zone:'Europe/London'});
 const spring={now:new Date('2027-03-27T18:00:00Z'),zone:'Europe/London'};
 assert.equal(parseTaskWhen('Tomorrow at 1:30 am',spring).ok,false);
 const autumn={now:new Date('2027-10-30T18:00:00Z'),zone:'Europe/London'};
 assert.equal(parseTaskWhen('Tomorrow at 1:30 am',autumn).ok,false);
 when('Tomorrow at 2:30 am','2027-10-31','02:30',autumn);
});
test('spoken reminders preserve exact lead and existing seven-day limit',()=>{
 for(const [s,minutes] of [['Remind me one hour before',60],['Remind me two days before',2880],['Remind me at the time',0],['No reminder',null],['Week before',10080],['Fifteen minutes before',15],['forty five minutes before',45],['two weeks before',undefined],['at 3 pm',undefined],['later',undefined]]){
  const result=parseTaskReminder(s);
  if(minutes===undefined)assert.equal(result.ok,false,s);
  else assert.deepEqual(result,{ok:true,minutes},s);
 }
});
test('spoken repeat rules are independent and bounded',()=>{
 for(const [s,rule] of [
  ['Repeat every day',{unit:'day',interval:1}],
  ['Repeat once a week',{unit:'week',interval:1}],
  ['Repeat every Monday',{unit:'week',interval:1,weekday:0}],
  ['Repeat every Friday',{unit:'week',interval:1,weekday:4}],
  ['Repeat every three days',{unit:'day',interval:3}],
  ['Repeat on the first day of every month',{unit:'month',interval:1,dayOfMonth:1}],
  ['Repeat on the twenty first day of every month',{unit:'month',interval:1,dayOfMonth:21}],
  ['Repeat every hour',{unit:'hour',interval:1}],
  ['every two years',{unit:'year',interval:2}],
  ['Do not repeat',null],
  ['every zero days',undefined],['every 366 days',undefined],['every couple days',undefined],['every day or every week',undefined],['every Tuesday and Thursday',undefined],['on the 32nd day of every month',undefined]
 ]){
  const result=parseTaskRepeat(s);
  if(rule===undefined)assert.equal(result.ok,false,s);
  else assert.deepEqual(result,{ok:true,rule},s);
 }
});
