import test from 'node:test';
import assert from 'node:assert/strict';
import {isScheduled,isComplete,ritualProgress,currentStreak,toggleCompletion} from '../rituals.js';

test('daily, weekday, weekend and custom schedules use local calendar weekdays',()=>{
 assert.equal(isScheduled({frequency:'daily'},'2026-11-04'),true); // Wednesday
 assert.equal(isScheduled({frequency:'weekdays'},'2026-11-07'),false);
 assert.equal(isScheduled({frequency:'weekends'},'2026-11-07'),true);
 assert.equal(isScheduled({frequency:'custom',days:[0,2]},'2026-11-04'),true);
 assert.equal(isScheduled({frequency:'custom',days:[0,2]},'2026-11-05'),false);
 assert.equal(isScheduled({frequency:'daily',startDate:'2026-11-05'},'2026-11-04'),false);
});

test('progress excludes unscheduled days from its denominator',()=>{
 const ritual={frequency:'weekdays',checks:['2026-11-02','2026-11-03','2026-11-07']};
 assert.deepEqual(ritualProgress(ritual,'2026-11-02','2026-11-08'),{scheduled:5,completed:2,percent:40,dates:['2026-11-02','2026-11-03','2026-11-04','2026-11-05','2026-11-06']});
});

test('completion is per date and never records unscheduled days',()=>{
 const ritual={frequency:'weekends',checks:[]};
 assert.equal(toggleCompletion(ritual,'2026-11-04'),false);
 assert.deepEqual(ritual.checks,[]);
 assert.equal(toggleCompletion(ritual,'2026-11-07'),true);
 assert.deepEqual(ritual.checks,['2026-11-07']);
 assert.equal(toggleCompletion(ritual,'2026-11-07'),true);
 assert.deepEqual(ritual.checks,[]);
});

test('legacy habit checks remain visible and explicit completion changes can uncheck without erasing history',()=>{
 const legacy={id:'old',title:'Walk',checks:['2026-11-02']};
 assert.equal(isComplete(legacy,'2026-11-02'),true);
 toggleCompletion(legacy,'2026-11-02','2026-11-04T12:00:00.000Z','device-a');
 assert.deepEqual(legacy.checks,[]);
 assert.equal(isComplete(legacy,'2026-11-02'),false);
 assert.equal(legacy.completionChanges['2026-11-02'].done,false);
});

test('streaks count scheduled completions and skip unscheduled dates',()=>{
 const ritual={frequency:'weekdays',checks:['2026-11-02','2026-11-03','2026-11-04']};
 assert.equal(currentStreak(ritual,'2026-11-04'),3);
 assert.equal(currentStreak(ritual,'2026-11-05'),3);
});

import {ritualDailyTarget,ritualCompletedCount,isOccurrenceComplete,setRitualDailyTarget} from '../rituals.js';
import {mergeNotebook} from '../sync.js';

test('every N days anchored to start date, across months, leap year and DST',()=>{
 for(const n of [1,2,3,7,10,365]){
  const r={frequency:'interval',intervalDays:n,startDate:'2028-02-28'};
  assert.equal(isScheduled(r,'2028-02-27'),false);
  for(let i=0;i<=370;i++){
   const d=new Date(Date.UTC(2028,1,28+i)).toISOString().slice(0,10);
   assert.equal(isScheduled(r,d),i%n===0,d+' / '+n);
  }
 }
 const r={frequency:'interval',intervalDays:2,startDate:'2027-03-27'};
 assert.equal(isScheduled(r,'2027-03-29'),true);
 assert.equal(isScheduled(r,'2027-03-28'),false);
});

test('multi-target ticks are independent, persist, count partial completion and reset by date',()=>{
 const r={frequency:'daily',startDate:'2026-12-23',checks:[]},d='2026-12-23';
 setRitualDailyTarget(r,4,d);
 assert.equal(ritualDailyTarget(r,d),4);
 assert.equal(toggleCompletion(r,d,undefined,'a',2),true);
 assert.equal(toggleCompletion(r,d,undefined,'a',4),true);
 assert.equal(ritualCompletedCount(r,d),2);
 assert.equal(isComplete(r,d),false);
 assert.equal(ritualProgress(r,d,d).percent,50);
 const restored=JSON.parse(JSON.stringify(r));
 assert.equal(isOccurrenceComplete(restored,d,2),true);
 assert.equal(isOccurrenceComplete(restored,d,3),false);
 assert.equal(ritualCompletedCount(restored,'2026-12-24'),0);
 assert.equal(toggleCompletion(restored,d,undefined,'a',5),false);
 toggleCompletion(restored,d,undefined,'a',1);
 toggleCompletion(restored,d,undefined,'a',3);
 assert.equal(isComplete(restored,d),true);
 toggleCompletion(restored,d,undefined,'a',2);
 assert.equal(ritualCompletedCount(restored,d),3);
 assert.equal(isComplete(restored,d),false);
});

test('editing a daily target preserves historical single and multi-day progress',()=>{
 const r={frequency:'daily',startDate:'2026-12-21',checks:['2026-12-21','2026-12-22']};
 setRitualDailyTarget(r,3,'2026-12-23');
 assert.equal(isComplete(r,'2026-12-22'),true);
 assert.equal(ritualDailyTarget(r,'2026-12-22'),1);
 toggleCompletion(r,'2026-12-23',undefined,'a',2);
 setRitualDailyTarget(r,1,'2026-12-24');
 assert.equal(ritualDailyTarget(r,'2026-12-23'),3);
 assert.equal(ritualCompletedCount(r,'2026-12-23'),1);
 assert.equal(ritualDailyTarget(r,'2026-12-24'),1);
});

test('independent repetition slots merge even when there was no occurrence map yet',()=>{
 const d='2026-12-23',r={id:'water',title:'Water',frequency:'daily',checks:[],startDate:d};
 setRitualDailyTarget(r,5,d);
 const base={habits:[r]},local=structuredClone(base),remote=structuredClone(base);
 toggleCompletion(local.habits[0],d,'2026-12-23T10:00:00Z','a',2);
 toggleCompletion(remote.habits[0],d,'2026-12-23T10:01:00Z','b',3);
 toggleCompletion(remote.habits[0],d,'2026-12-23T10:01:00Z','b',1);
 const merged=mergeNotebook(base,local,remote);
 assert.deepEqual(merged.conflicts,[]);
 assert.equal(ritualCompletedCount(merged.data.habits[0],d),3);
});

test('concurrent same repetition uses latest explicit tick or untick',()=>{
 const d='2026-12-23',r={id:'water',frequency:'daily',checks:[],dailyTargets:{[d]:3}},base={habits:[r]};
 const local=structuredClone(base),remote=structuredClone(base);
 toggleCompletion(local.habits[0],d,'2026-12-23T10:00:00Z','a',2);
 toggleCompletion(remote.habits[0],d,'2026-12-23T10:01:00Z','b',2);
 toggleCompletion(remote.habits[0],d,'2026-12-23T10:02:00Z','b',2);
 const merged=mergeNotebook(base,local,remote);
 assert.deepEqual(merged.conflicts,[]);
 assert.equal(ritualCompletedCount(merged.data.habits[0],d),0);
});
