import test from 'node:test';
import assert from 'node:assert/strict';
import { dayRitualTasks, ritualTaskDate, dayRitualKeys } from '../day-rituals.js';

test('daily pages use exact scheduled dates and exclude archived/deleted items, without mutating tasks',()=>{
 const day='2026-12-20', tasks=[
  {id:'a',date:'2026-12-19',done:false,title:'Earlier',listId:'work'},
  {id:'b',date:day,done:false,title:'Today'},
  {id:'c',date:day,done:true,title:'Ticked'},
  {id:'d',date:'2026-12-19',done:true},{id:'e',date:day,archived:true},
  {id:'f',date:day,deleted:true},{id:'g',date:'2026-12-18'},
 ];
 const copy=structuredClone(tasks),r=dayRitualTasks(tasks,day);
 assert.deepEqual(r.yesterday.map(t=>t.id),['a']);assert.deepEqual(r.unfinished.map(t=>t.id),['b']);
 assert.deepEqual(r.completed.map(t=>t.id),['c']);assert.deepEqual(tasks,copy);
});
test('only a currently unfinished task on the correct source date can be rescheduled, including month/year boundaries',()=>{
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31'},'2027-01-01','open'),'2027-01-01');
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31'},'2026-12-31','close'),'2027-01-01');
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31',done:true},'2026-12-31','close'),null);
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-30'},'2026-12-31','close'),null);
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31',deleted:true},'2026-12-31','close'),null);
});
test('daily intentions and reflections keep separate date-bound keys and reuse current priority keys',()=>{
 assert.deepEqual(dayRitualKeys('2026-12-20'),{priorities:['day:2026-12-20:priority:1','day:2026-12-20:priority:2','day:2026-12-20:priority:3'],intention:'day:2026-12-20:intention',evening:'day:2026-12-20:evening-note'});
 assert.equal(dayRitualKeys('2026-02-30'),null);
 assert.equal(dayRitualKeys('bad'),null);
});
