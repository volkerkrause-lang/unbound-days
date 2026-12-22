import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey,carePlan,plantTasks,applyCareAction} from '../verdant-care.js';
const plant = {createdDate:'2026-03-27',light:'bright indirect',season:'spring/summer',potSize:15,potMaterial:'plastic',profile:{waterDays:10,feedDays:30,mistDays:0,repot:180}};
const interval = (p,kind) => carePlan(p).find(x=>x.kind===kind).interval;

test('season, room light, pot size and material influence care review intervals',()=>{
  assert.equal(interval(plant,'water'),10);
  assert.ok(interval({...plant,season:'autumn/winter'},'water')>10);
  assert.ok(interval({...plant,season:'winter'},'feed')>30);
  assert.ok(interval({...plant,light:'low light'},'water')>10);
  assert.ok(interval({...plant,light:'direct sun'},'water')<10);
  assert.ok(interval({...plant,potSize:8},'water')<10);
  assert.ok(interval({...plant,potSize:30},'water')>10);
  assert.ok(interval({...plant,potMaterial:'terracotta'},'water')<10);
  assert.ok(!carePlan({...plant,light:'outdoor'}).some(x=>x.kind==='rotate'));
  assert.ok(!carePlan(plant).some(x=>x.kind==='mist'));
  assert.ok(carePlan({...plant,profile:{...plant.profile,mistDays:7}}).some(x=>x.kind==='mist' && /optional/.test(x.tip)));
});

test('new plants have review tasks due on creation date; snooze and completed actions persist without mutation',()=>{
  const water = p=>plantTasks(p,'2026-03-29').find(x=>x.kind==='water');
  assert.equal(water(plant).due,'2026-03-27');
  const delayed = applyCareAction(plant,'water','snooze','2026-03-28');
  assert.equal(water(delayed).due,'2026-03-30');
  assert.equal(delayed.lastCare.water,undefined);
  assert.equal(plant.dueOverrides,undefined);
  const done = applyCareAction(delayed,'water','done','2026-03-30');
  assert.equal(water(done).due,'2026-04-09');
  assert.equal(done.dueOverrides.water,undefined);
  assert.deepEqual(done.history,[{kind:'water',action:'snooze',date:'2026-03-28'},{kind:'water',action:'done',date:'2026-03-30'}]);
  assert.equal(applyCareAction(done,'feed','snooze','2026-04-01'),done);
  assert.equal(applyCareAction(done,'unknown','done','2026-04-01'),done);
});

test('calendar arithmetic crosses UK DST dates and local day boundaries safely',()=>{
  assert.equal(dateKey(new Date(2026,2,29,0,1)),'2026-03-29');
  assert.equal(dateKey('2028-02-29'),'2028-02-29');
  assert.throws(()=>dateKey('2026-02-29'));
  const next = applyCareAction(plant,'water','snooze','2026-10-24');
  assert.equal(next.dueOverrides.water,'2026-10-26');
  const newYear = applyCareAction(plant,'water','snooze','2026-12-31');
  assert.equal(newYear.dueOverrides.water,'2027-01-02');
});

test('editing season recalculates next due date but preserves damp snooze',()=>{
  const done=applyCareAction(plant,'water','done','2026-03-27');
  const water=p=>plantTasks(p,'2026-03-29').find(x=>x.kind==='water');
  assert.ok(water({...done,season:'autumn/winter'}).due > water(done).due);
  const snoozed=applyCareAction(done,'water','snooze','2026-04-06');
  assert.equal(water({...snoozed,season:'winter'}).due,'2026-04-08');
});

test('calendar projection is opt-in, excludes example and archived plants, and moves overdue checks only to today', async()=>{
  const {projectVerdantCalendar}=await import('../verdant-care.js');
  const real={...plant,id:'real',name:'Aloe',showInCalendar:true};
  const entries={
    'verdant:plant:real':JSON.stringify(real),
    'verdant:plant:disabled':JSON.stringify({...real,id:'disabled',showInCalendar:false}),
    'verdant:plant:no-flag':JSON.stringify({...real,id:'no-flag',showInCalendar:undefined}),
    'verdant:plant:sample':JSON.stringify({...real,id:'sample',sample:true}),
    'verdant:plant:verdant-sample-0':JSON.stringify({...real,id:'verdant-sample-0'}),
    'verdant:plant:archived':JSON.stringify({...real,id:'archived',archived:true}),
    'verdant:plant:broken':'not json',
    'verdant:journal:real':'{}',
  };
  const before=JSON.stringify(entries);
  const calendar=projectVerdantCalendar(entries,'2026-03-29');
  assert.equal(calendar.has('2026-03-27'),false);
  assert.ok(calendar.get('2026-03-29').length>0);
  assert.ok(calendar.get('2026-03-29').every(t=>t.plantId==='real'&&t.overdue));
  assert.equal(JSON.stringify(entries),before);
  const completed=applyCareAction(real,'water','done','2026-03-29');
  const updated=projectVerdantCalendar({...entries,'verdant:plant:real':JSON.stringify(completed)},'2026-03-29');
  assert.ok(!updated.get('2026-03-29').some(t=>t.kind==='water'));
  assert.ok(updated.get('2026-04-08').some(t=>t.kind==='water'&&!t.overdue));
  const snoozed=applyCareAction(real,'water','snooze','2026-03-29');
  const delayed=projectVerdantCalendar({...entries,'verdant:plant:real':JSON.stringify(snoozed)},'2026-03-29');
  assert.ok(delayed.get('2026-03-31').some(t=>t.kind==='water'));
});
