import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRitualReminders,activeRituals,preserveRitualPresence,isScheduled,toggleCompletion} from '../rituals.js';
import {projectVerdantReminders,projectVerdantCalendar,plantTasks,applyCareAction} from '../verdant-care.js';
import {dueCalendarReminders,eventOnDate} from '../calendar.js';
import {reminderProjection} from '../background-reminders.js';
import {validateSchedule,nextOccurrence} from '../functions/lib/reminder-model.js';

const day='2027-01-01',zone='Europe/London',time='09:30';
const ritual={id:'ritual-1',title:'Read',frequency:'daily',startDate:day,checks:[],reminderTime:time,reminderTimeZone:zone};
const plant={id:'plant-1',name:'Example owned plant',profile:{common:'Plant',waterDays:7,feedDays:0,mistDays:0},createdDate:day,showInCalendar:true,careSettings:{water:{reminderTime:time,reminderTimeZone:zone}}};
const entries=p=>({['verdant:plant:'+p.id]:JSON.stringify(p)});
const delivery=event=>validateSchedule(reminderProjection([event],{},zone)[0]).schedule;

test('ritual reminder derives one stable recurring schedule and never changes habit data',()=>{
 const before=JSON.stringify(ritual);
 const [event]=projectRitualReminders([ritual],day);
 assert.equal(event.repeat,'daily');
 assert.equal(event.time,time);
 assert.equal(nextOccurrence(delivery(event),Date.parse('2027-01-01T09:29:00Z')).day,day);
 assert.equal(dueCalendarReminders([event],new Date('2027-01-01T09:30Z')).length,1);
 assert.equal(JSON.stringify(ritual),before);
 assert.equal(projectRitualReminders([{...ritual,reminderTime:''}],day).length,0);
 assert.equal(projectRitualReminders([{...ritual,deleted:true}],day).length,0);
 const changed={...ritual,reminderTime:'09:45'};
 assert.equal(projectRitualReminders([changed],day)[0].id,event.id);
});

test('completed ritual excluded today; partial targets still have a reminder',()=>{
 const done=structuredClone(ritual);toggleCompletion(done,day);
 const [event]=projectRitualReminders([done],day);
 assert.ok(event.exdates.includes(day));
 assert.equal(dueCalendarReminders([event],new Date('2027-01-01T09:30Z')).length,0);
 assert.equal(nextOccurrence(delivery(event),Date.parse('2027-01-01T09:29Z')).day,'2027-01-02');
 done.dailyTargets={[day]:2};
 assert.ok(!projectRitualReminders([done],day)[0].exdates.includes(day));
});

test('custom weekday and interval reminder projections obey actual recurrence',()=>{
 const custom={...ritual,frequency:'custom',days:[0,2,4]},events=projectRitualReminders([custom],day);
 assert.equal(events.length,3);
 assert.equal(events.every(e=>e.repeat==='weekly'),true);
 for(let d=1;d<=31;d++){const date='2027-01-'+String(d).padStart(2,'0');assert.equal(events.some(e=>eventOnDate(e,date)),isScheduled(custom,date));}
 const interval={...ritual,frequency:'interval',intervalDays:3};
 const projected=projectRitualReminders([interval],day);
 assert.equal(projected.length,11);
 assert.equal(projected.every(e=>e.repeat==='none'&&isScheduled(interval,e.date)),true);
 const future={...ritual,frequency:'interval',intervalDays:90,startDate:'2027-05-01'};
 assert.equal(projectRitualReminders([future],day)[0].date,'2027-05-01');
});

test('old equivalent aliases and reminder edits cannot create duplicate schedules',()=>{
 const old={...ritual,id:'a',scheduleUpdatedAt:'2027-01-01T07:00:00Z'};
 const edited={...ritual,id:'b',reminderTime:'',reminderTimeZone:'',scheduleUpdatedAt:'2027-01-01T08:00:00Z'};
 assert.equal(activeRituals([old,edited],day).length,1);
 assert.equal(projectRitualReminders([old,edited],day).length,0);
 const gymOld={...old,title:'Gym'},gymEdit={...edited,id:'a',title:'Gym'};
 const merged=preserveRitualPresence({habits:[gymOld]}, {habits:[]},{habits:[gymEdit]}, {habits:[gymOld]});
 assert.equal(projectRitualReminders(merged,day).length,0);
});

test('plant reminder follows only its current pending care occurrence and is not a cloned task',()=>{
 const before=JSON.stringify(plant);
 const [event]=projectVerdantReminders(entries(plant),day);
 assert.equal(event.repeat,'none');
 assert.equal(event.date,day);
 assert.equal(event.time,time);
 assert.equal(delivery(event).day,day);
 assert.equal(projectVerdantCalendar(entries(plant),day).get(day).find(t=>t.kind==='water').reminderTime,time);
 assert.equal(JSON.stringify(plant),before);
 const snoozed=applyCareAction(plant,'water','snooze',day,{expectedDue:day,nextDate:'2027-01-03'});
 const [newEvent]=projectVerdantReminders(entries(snoozed),day);
 assert.equal(newEvent.date,'2027-01-03');
 assert.equal(newEvent.id,event.id);
 const complete=applyCareAction(plant,'water','checked',day,{expectedDue:day});
 const [later]=projectVerdantReminders(entries(complete),day);
 assert.equal(later.date,plantTasks(complete,day).find(t=>t.kind==='water').due);
 assert.ok(later.date>day);
});

test('disabled care, example plants, archived plants and invalid reminders produce no notification',()=>{
 for(const p of [{...plant,sample:true},{...plant,archived:true},{...plant,careSettings:{water:{enabled:false,reminderTime:time,reminderTimeZone:zone}}},{...plant,careSettings:{water:{reminderTime:'',reminderTimeZone:zone}}},{...plant,careSettings:{water:{reminderTime:time,reminderTimeZone:'Bad/Zone'}}}]){
  assert.deepEqual(projectVerdantReminders(entries(p),day),[]);
 }
});
