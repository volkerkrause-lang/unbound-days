import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activeRituals,ritualGroup,relatedRitualSchedules,toggleRitualGroup,ritualsWithDeletionReceipts,setRitualPresence,isOccurrenceComplete,ritualProgress} from '../rituals.js';
import {mergeNotebook,mergeLegacyBackup} from '../sync.js';
const day='2026-12-28', earlier='2026-12-27';
const make=(id,extra={})=>({id,title:'Drink water',frequency:'daily',startDate:earlier,checks:[],dailyTargets:{[earlier]:3},...extra});
const copy=structuredClone;
test('same ritual repeated by generated ID is shown once and original rows and dated ticks are retained',()=>{
 const rows=[make('b',{checks:[earlier]}),make('a',{title:'  Drink   Water ',checks:[day],occurrenceChanges:{[day+':2']:{done:true,updatedAt:day,deviceId:'b'}}}),make('c',{frequency:'weekends'}),make('d',{preferredTime:'morning'}),make('e',{startDate:'2027-12-29'}),make('f',{dailyTargets:{[earlier]:2}})];
 const before=copy(rows);
 const active=activeRituals(rows,day);
 assert.equal(active.length,5);assert.equal(active[0].id,'a');
 assert.equal(isOccurrenceComplete(active[0],earlier,1),true);assert.equal(isOccurrenceComplete(active[0],day,2),true);
 assert.deepEqual(rows,before);assert.deepEqual(ritualGroup(rows,'a',day).map(r=>r.id),['b','a']);
 assert.equal(toggleRitualGroup(rows,'a',day,day+'T12:00:00Z','phone',1),true);
 assert.equal(activeRituals(rows)[0].checks.includes(day),false);
 assert.equal(toggleRitualGroup(rows,'b',day,day+'T13:00:00Z','phone',2),true);
 assert.equal(isOccurrenceComplete(activeRituals(rows)[0],day,2),false);
 assert.equal(activeRituals(JSON.parse(JSON.stringify(rows)),day).length,5);
});
test('known legacy trash receipts become persistent tombstones even after the 50-item trash cap',()=>{
 const old=make('a'),receipt={collection:'habits',item:old,time:day+'T08:00:00Z'};
 const local={habits:ritualsWithDeletionReceipts([],[receipt]),trash:[]};
 const stale={habits:[old],trash:[]},base={habits:[],trash:[]};
 for(const [a,b] of [[local,stale],[stale,local]]){
  const result=mergeNotebook(base,a,b);
  assert.equal(activeRituals(result.data.habits).length,0);assert.equal(result.conflicts.length,0);
 }
 const merged=mergeLegacyBackup(base,{habits:[],trash:[receipt]},stale);
 assert.equal(activeRituals(merged.data.habits).length,0);
 const restarted=JSON.parse(JSON.stringify(merged.data));restarted.trash=[];
 assert.equal(activeRituals(mergeLegacyBackup(base,restarted,stale).data.habits).length,0);
});
test('explicit deletion wins over stale edit and survives newer unrelated backups, while explicit restoration works',()=>{
 const old=make('a',{checks:[earlier]}),base={habits:[old],trash:[]};
 const removed=setRitualPresence(copy(old),true,day+'T09:00:00Z','phone');
 const stale={habits:[{...old,checks:[earlier,day]},make('new',{title:'Gym'})],trash:[]};
 const merged=mergeNotebook(base,stale,{habits:[removed],trash:[]});
 assert.deepEqual(activeRituals(merged.data.habits).map(h=>h.id),['new']);
 const restored=setRitualPresence(copy(removed),false,day+'T10:00:00Z','tablet');
 const final=mergeNotebook(base,{habits:[restored],trash:[]},{habits:[removed],trash:[]});
 assert.equal(activeRituals(final.data.habits).length,1);
 assert.equal(activeRituals(final.data.habits)[0].checks.includes(earlier),true);
 assert.equal(final.conflicts.length,0);
});

test('overlapping daily and phased interval duplicates with older starts are grouped without rewriting older history',()=>{
 const rows=[make('a',{startDate:'2026-12-20',dailyTargets:{'2026-12-20':3},checks:['2026-12-21']}),make('b',{startDate:earlier,dailyTargets:{[earlier]:3},checks:[day]}),make('future',{startDate:'2026-12-30',dailyTargets:{'2026-12-30':3}}),make('i1',{frequency:'interval',intervalDays:3,startDate:'2026-12-21',dailyTargets:{}}),make('i2',{frequency:'interval',intervalDays:3,startDate:'2026-12-24',dailyTargets:{}}),make('i3',{frequency:'interval',intervalDays:3,startDate:'2026-12-25',dailyTargets:{}})];
 const visible=activeRituals(rows,day);
 assert.deepEqual(visible.map(r=>r.id),['a','future','i1','i3']);
 assert.equal(visible[0].startDate,'2026-12-20');
 assert.equal(isOccurrenceComplete(visible[0],'2026-12-21',1),true);
 assert.equal(toggleRitualGroup(rows,'a','2026-12-21',day+'T12:00:00Z','phone',1),true);
 assert.equal(rows[0].checks.includes('2026-12-21'),false);
 assert.equal(rows[1].completionChanges?.['2026-12-21'],undefined);
 assert.equal(rows[1].startDate,earlier);
});

test('known historical trash receipt retires an already resurrected row but never undoes a newer explicit restore',()=>{
 const old=make('a'),current={...old,checks:[earlier,day]};
 const receipt={collection:'habits',item:old,time:day+'T08:00:00Z'};
 const repaired=ritualsWithDeletionReceipts([current],[receipt]);
 assert.equal(repaired[0].deleted,true);assert.deepEqual(repaired[0].checks,[earlier,day]);assert.equal(current.deleted,undefined);
 const base={habits:[],trash:[]},stale={habits:[current],trash:[receipt]},clean={habits:[current],trash:[]};
 assert.equal(activeRituals(mergeNotebook(base,stale,clean).data.habits).length,0);
 assert.equal(activeRituals(mergeNotebook(base,clean,stale).data.habits).length,0);
 const restored=setRitualPresence(copy(current),false,day+'T09:00:00Z','tablet');
 assert.equal(ritualsWithDeletionReceipts([restored],[receipt])[0].deleted,false);
 assert.equal(activeRituals(mergeNotebook(base,stale,{habits:[restored],trash:[]}).data.habits).length,1);
});

test('gym aliases with a later start group the Wednesday/Friday and Monday/Wednesday/Friday week footprints without losing history',()=>{
 const monday='2026-12-28',wednesday='2026-12-30',friday='2027-01-01';
 const gym=(id,title,startDate,extra={})=>({id,title,frequency:'custom',days:[0,2,4],startDate,checks:[],...extra});
 const rows=[gym('old','Gym',monday,{checks:[monday]}),gym('later','Go to the gym.',wednesday,{checks:[wednesday]})];
 const before=copy(rows);
 assert.equal(ritualProgress(rows[0],monday,friday).scheduled,3);
 assert.equal(ritualProgress(rows[1],monday,friday).scheduled,2);
 const visible=activeRituals(rows,wednesday);
 assert.equal(visible.length,1);
 assert.equal(ritualProgress(visible[0],monday,friday).scheduled,3);
 assert.equal(ritualProgress(visible[0],monday,friday).completed,2);
 assert.deepEqual(rows,before);
 assert.equal(ritualGroup(rows,'later',wednesday).length,2);
 assert.deepEqual(relatedRitualSchedules(rows,'old',wednesday),[]);
 const duplicate=gym('new','  GO  TO GYM! ',wednesday);
 assert.equal(ritualGroup([...rows,duplicate],duplicate.id,wednesday).length,3);
 const merged=mergeNotebook({habits:[]},{habits:[rows[0]]},{habits:[rows[1]]});
 assert.equal(activeRituals(merged.data.habits,wednesday).length,1);
 assert.equal(merged.data.habits.length,2);
 for(const row of ritualGroup(rows,'old',wednesday))setRitualPresence(row,true,wednesday+'T10:00:00Z','phone');
 const stale={habits:before,trash:[]},retired={habits:rows,trash:[]};
 assert.equal(activeRituals(mergeNotebook(stale,retired,stale).data.habits,wednesday).length,0);
 assert.equal(activeRituals(mergeNotebook(stale,stale,retired).data.habits,wednesday).length,0);
});
test('gym aliases with different actual frequencies remain available for explicit review; related activities are not matched',()=>{
 const wednesday='2026-12-30',gym=(id,title,extra={})=>({id,title,frequency:'custom',days:[0,2,4],startDate:'2026-12-28',checks:[],...extra});
 const rows=[gym('a','Gym',{checks:['2026-12-28']}),gym('b','Go to the gym.',{days:[2,4]}),gym('c','Gym cardio'),gym('d','Gym strength'),gym('e','Gym',{preferredTime:'evening'}),gym('f','Gym',{startDate:'2027-01-05'})];
 const before=copy(rows);
 assert.equal(activeRituals(rows,wednesday).length,6);
 assert.deepEqual(relatedRitualSchedules(rows,'a',wednesday).map(r=>r.id),['b','e','f']);
 assert.deepEqual(relatedRitualSchedules(rows,'c',wednesday),[]);
 assert.equal(ritualGroup(rows,'a',wednesday).length,1);
 assert.deepEqual(rows,before);
});
