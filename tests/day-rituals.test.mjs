import test from 'node:test';
import assert from 'node:assert/strict';
import { dayRitualTasks, ritualTaskDate, dayRitualKeys, dayRitualLine, ritualPriorityPatch, dayRitualArt, dayRitualStepIcon } from '../day-rituals.js';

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
 assert.deepEqual(dayRitualKeys('2026-12-20'),{priorities:['day:2026-12-20:priority:1','day:2026-12-20:priority:2','day:2026-12-20:priority:3'],intention:'day:2026-12-20:intention',evening:'day:2026-12-20:evening-note',opened:'day:2026-12-20:ritual-opened',closed:'day:2026-12-20:ritual-closed'});
 assert.equal(dayRitualKeys('2026-02-30'),null);
 assert.equal(dayRitualKeys('bad'),null);
});

test('calm original daily prompts are deterministic, distinct and date-bound',()=>{
 const day='2026-12-20';assert.ok(dayRitualLine(day,'open').length>15);
 assert.notEqual(dayRitualLine(day,'open'),dayRitualLine(day,'close'));
 assert.equal(dayRitualLine(day,'open'),dayRitualLine(day,'open'));
 assert.equal(dayRitualLine('bad','open'),'');
});
test('prioritising uses only a vacant slot and never changes or duplicates the original task',()=>{
 const day='2026-12-20',keys=dayRitualKeys(day),task={id:'a',date:day,title:'Collect parcel',done:false,listId:'local'};
 const entries={[keys.priorities[0]]:'Existing priority','unrelated':'Keep me'};
 const patch=ritualPriorityPatch(task,day,entries);assert.deepEqual(patch,{[keys.priorities[1]]:'Collect parcel',[keys.priorities[1]+':done']:'false'});
 assert.equal(entries[keys.priorities[0]],'Existing priority');assert.equal(entries[keys.priorities[1]],undefined);assert.equal(task.done,false);
 assert.equal(ritualPriorityPatch(task,day,{...entries,...patch}),null);
 assert.equal(ritualPriorityPatch({...task,done:true},day,entries),null);
 assert.equal(ritualPriorityPatch(task,'2026-12-21',entries),null);
 assert.equal(ritualPriorityPatch(task,day,Object.fromEntries(keys.priorities.map(k=>[k,'Filled']))),null);
});

test('morning and evening illustrations are distinct, decorative inline vectors',()=>{
 const dawn=dayRitualArt('open'),night=dayRitualArt('close');
 assert.notEqual(dawn,night);
 for(const art of [dawn,night,...[1,2,3].flatMap(n=>[dayRitualStepIcon('open',n),dayRitualStepIcon('close',n)])]){
  assert.match(art,/^<svg/);assert.match(art,/aria-hidden="true"/);assert.doesNotMatch(art,/https?:|<script|<image|href=/i);
 }
 assert.notEqual(dayRitualStepIcon('open',1),dayRitualStepIcon('close',1));
});
