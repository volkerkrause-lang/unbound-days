import {eventMapsUrl,eventWhatsAppUrl,eventReminderConfig,normalizeAppointmentTime,validAppointmentTime,appointmentEndForDuration} from '../calendar.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey,parseDate,addDays,monday,isoWeek,monthCells,eventOnDate,dueCalendarReminders,toICS} from '../calendar.js';
import {fromGoogle,toGoogle,googleEventPatch,googleDeletionTarget} from '../google.js';

test('date arithmetic handles leap years and year rollover without UTC shifting',()=>{assert.equal(addDays('2024-02-28',1),'2024-02-29');assert.equal(addDays('2025-12-31',1),'2026-01-01');assert.equal(dateKey(parseDate('2026-10-07')),'2026-10-07');assert.equal(monday('2026-10-11'),'2026-10-05');});
test('ISO weeks belong to the correct ISO year at boundaries',()=>{assert.deepEqual(isoWeek('2021-01-01'),{year:2020,week:53});assert.deepEqual(isoWeek('2024-12-30'),{year:2025,week:1});});
test('month grid includes spillover dates and six full Monday-start weeks',()=>{const cells=monthCells(2026,1);assert.equal(cells.length,42);assert.equal(cells[0],'2026-01-26');assert.equal(cells[41],'2026-03-08');assert.ok(cells.includes('2026-02-28'));});
test('recurrence respects start, end and skipped dates',()=>{const e={date:'2026-01-31',repeat:'monthly',until:'2026-04-30'};assert.ok(eventOnDate(e,'2026-03-31'));assert.equal(eventOnDate(e,'2026-02-28'),false);assert.equal(eventOnDate(e,'2026-05-31'),false);assert.equal(eventOnDate({...e,exdates:['2026-03-31']},'2026-03-31'),false);assert.equal(eventOnDate({date:'2026-10-07',repeat:'weekly'},'2026-10-14'),true);assert.equal(eventOnDate({date:'2026-10-07',repeat:'weekly'},'2026-10-08'),false);});
test('multi-day all-day events include last day',()=>{assert.ok(eventOnDate({date:'2026-10-07',lastDate:'2026-10-09'},'2026-10-09'));assert.equal(eventOnDate({date:'2026-10-07',lastDate:'2026-10-09'},'2026-10-10'),false);});
test('ICS escapes user content and uses exclusive all-day ends',()=>{const text=toICS([{id:'abc',title:'Study, notes;\nNext',date:'2026-10-07',lastDate:'2026-10-09',repeat:'none'}]);assert.ok(text.includes('DTEND;VALUE=DATE:20261010'));assert.ok(text.includes('SUMMARY:Study\\, notes\\;\\nNext'));assert.ok(text.endsWith('END:VCALENDAR'));});
test('Google all-day end is exclusive, planner displays inclusive last date',()=>{const e=fromGoogle({id:'x',summary:'Trip',start:{date:'2026-10-07'},end:{date:'2026-10-10'},etag:'a'},'primary');assert.equal(e.date,'2026-10-07');assert.equal(e.lastDate,'2026-10-09');assert.equal(e.time,'');assert.equal(toGoogle({...e,reminder:''}).end.date,'2026-10-10');});
test('Google recurring save preserves browser timezone and reminder',()=>{const e=toGoogle({title:'Meeting',date:'2026-10-07',time:'12:00',endTime:'13:00',repeat:'weekly',reminder:'10'});assert.deepEqual(e.recurrence,['RRULE:FREQ=WEEKLY']);assert.equal(e.start.timeZone,Intl.DateTimeFormat().resolvedOptions().timeZone);assert.equal(e.reminders.overrides[0].minutes,10);});

test('in-app reminders find upcoming starts across midnight and deduplicate by occurrence',()=>{
 const annual={id:'yearly',title:'Renewal',date:'2040-05-04',time:'09:00',repeat:'yearly',reminder:'1440'};
 const shown=new Map();
 assert.deepEqual(dueCalendarReminders([annual],new Date('2040-05-03T08:59:59'),shown),[]);
 assert.deepEqual(dueCalendarReminders([annual],new Date('2040-05-03T09:00:12'),shown).map(x=>x.date),['2040-05-04']);
 assert.deepEqual(dueCalendarReminders([annual],new Date('2040-05-03T09:00:30'),shown),[]);
 assert.deepEqual(dueCalendarReminders([annual],new Date('2041-05-03T09:00:30'),shown).map(x=>x.date),['2041-05-04']);
 const midnight={id:'midnight',date:'2040-05-04',time:'00:05',repeat:'none',reminder:'10'};
 assert.deepEqual(dueCalendarReminders([midnight],new Date('2040-05-03T23:55:01')).map(x=>x.date),['2040-05-04']);
});
test('reminders ignore all-day records without times, deleted/skipped events, old windows and later days in a span',()=>{
 const event={id:'span',date:'2040-05-04',lastDate:'2040-05-06',time:'09:00',reminder:'0'};
 const now=new Date('2040-05-04T09:00:20');
 assert.equal(dueCalendarReminders([event],now).length,1);
 assert.equal(dueCalendarReminders([{...event,time:''},{...event,deleted:true},{...event,exdates:['2040-05-04']},{...event,reminder:''}],now).length,0);
 assert.equal(dueCalendarReminders([event],new Date('2040-05-04T09:01:00')).length,0);
 assert.equal(dueCalendarReminders([event],new Date('2040-05-05T09:00:20')).length,0);
});

test('appointment address and WhatsApp draft use public click-only URLs',()=>{
 const address='Flat & Garden – London';
 const map=new URL(eventMapsUrl(address));
 assert.equal(map.origin,'https://www.google.com');assert.equal(map.searchParams.get('query'),address);assert.equal(map.searchParams.get('api'),'1');
 assert.equal(eventMapsUrl('https://maps.app.goo.gl/example'),'https://maps.app.goo.gl/example');
 assert.equal(new URL(eventMapsUrl('javascript:alert(1)')).origin,'https://www.google.com');
 assert.equal(eventMapsUrl('  '),'');
 const share=new URL(eventWhatsAppUrl({title:'A & B',date:'2026-12-10',time:'12:00',endDate:'2026-12-10',endTime:'13:00',notes:'private',location:'private'}));
 assert.equal(share.origin,'https://wa.me');
 assert.match(share.searchParams.get('text'),/Reminder: A & B\nThu, 10 Dec 2026 at 12:00 to 13:00/);
 assert.doesNotMatch(share.searchParams.get('text'),/private/);
 assert.equal(eventWhatsAppUrl({title:' ',date:'2026-12-10'}),'');
});
test('Google reminders support email, popup and both without altering unrelated linked settings',()=>{
 const raw={id:'remote',summary:'Rehearsal',start:{date:'2026-12-10'},end:{date:'2026-12-11'},reminders:{useDefault:false,overrides:[{method:'email',minutes:1440},{method:'popup',minutes:10}]}};
 const base=fromGoogle(raw,'primary');
 assert.deepEqual(base.googleReminders,raw.reminders);
 assert.equal(Object.hasOwn(toGoogle({...base,...eventReminderConfig('keep',undefined,{google:true,linked:true})}),'reminders'),false);
 assert.deepEqual(toGoogle({...base,...eventReminderConfig('off',undefined,{google:true,linked:true})}).reminders,{useDefault:false,overrides:[]});
 assert.deepEqual(toGoogle({...base,...eventReminderConfig('',undefined,{google:true,linked:true})}).reminders,{useDefault:true,overrides:[]});
 assert.deepEqual(toGoogle({...base,...eventReminderConfig('30','email',{google:true})}).reminders.overrides,[{method:'email',minutes:30}]);
 assert.deepEqual(toGoogle({...base,...eventReminderConfig('0','both',{google:true})}).reminders.overrides,[{method:'popup',minutes:0},{method:'email',minutes:0}]);
 assert.deepEqual(eventReminderConfig('15','email',{time:'10:00'}),{reminder:'15',reminderChannel:'calendar'});
 assert.throws(()=>eventReminderConfig('30','calendar',{}),/start time/);
});

test('Google round-trip keeps a private meal recipe link without recipe contents',()=>{
 const meal={title:'Chicken rice',date:'2026-12-19',lastDate:'2026-12-19',mealPlannerId:'m1',mealPlannerRecipeId:'r1',mealPlannerPortions:3,mealPlannerSlot:'Dinner'};
 const body=toGoogle(meal);
 assert.deepEqual(body.extendedProperties.private,{unboundMealRecipeId:'r1',unboundMealId:'m1',unboundMealSlot:'Dinner',unboundMealPortions:'3'});
 const read=fromGoogle({...body,id:'g1'},'primary');
 for(const field of ['mealPlannerId','mealPlannerRecipeId','mealPlannerSlot','mealPlannerPortions'])assert.equal(read[field],meal[field]);
 const dessert=fromGoogle({...toGoogle({...meal,mealPlannerSlot:'Dessert'}),id:'g2'},'primary');assert.equal(dessert.mealPlannerSlot,'Dessert');
});

test('Google PATCH conversions explicitly remove incompatible boundary fields, leaving reminders and metadata alone',()=>{
 const day='2026-12-20';
 const existing=fromGoogle({id:'x',summary:'Theatre',start:{date:day},end:{date:'2026-12-21'},etag:'revision'},'primary');
 const timed=googleEventPatch({...existing,time:'20:00',endTime:'21:31',endDate:day,timeZone:'Europe/London',reminder:'keep'});
 assert.deepEqual(timed.start,{dateTime:day+'T20:00:00.000Z',timeZone:'Europe/London',date:null});
 assert.deepEqual(timed.end,{dateTime:day+'T21:31:00.000Z',timeZone:'Europe/London',date:null});
 assert.equal(Object.hasOwn(timed,'reminders'),false);
 assert.equal(Object.hasOwn(timed,'attendees'),false);
 const allDay=googleEventPatch({...existing,time:'',endTime:'',reminder:'keep'});
 assert.deepEqual(allDay.start,{date:day,dateTime:null});
 assert.deepEqual(allDay.end,{date:'2026-12-21',dateTime:null});
 const fresh=googleEventPatch({title:'New',date:day,time:'20:00',endTime:'21:31',timeZone:'Europe/London'});
 assert.equal(Object.hasOwn(fresh.start,'date'),false);
 assert.equal(Object.hasOwn(fresh.end,'date'),false);
});

test('direct numeric appointment time and duration controls preserve exact minutes and overnight dates',()=>{
 assert.equal(normalizeAppointmentTime('0830'),'08:30');
 assert.equal(normalizeAppointmentTime('2015'),'20:15');
 assert.equal(normalizeAppointmentTime('9:30'),'09:30');
 assert.equal(normalizeAppointmentTime('09:'),'09');
 assert.equal(validAppointmentTime('24:00'),false);
 assert.equal(validAppointmentTime('12:60'),false);
 assert.equal(validAppointmentTime('20:31'),true);
 assert.equal(appointmentEndForDuration('2026-12-31','23:45',30).endDate,'2027-01-01');
 assert.equal(appointmentEndForDuration('2026-12-31','23:45',30).endTime,'00:15');
 assert.deepEqual(appointmentEndForDuration('2026-12-20','20:01',90),{endDate:'2026-12-20',endTime:'21:31'});
 assert.equal(appointmentEndForDuration('2026-12-20','24:00',30),null);
});

test('Google recurring deletion distinguishes instance and parent series including birthdays',()=>{const e={eventType:'birthday',google:{calendar:'primary',id:'instance-20261221',series:'master',recurring:true,etag:'instance-tag'}};assert.deepEqual(googleDeletionTarget(e),{calendar:'primary',id:'instance-20261221',etag:'instance-tag'});assert.deepEqual(googleDeletionTarget(e,'series'),{calendar:'primary',id:'master',etag:null});assert.throws(()=>googleDeletionTarget({...e,google:{...e.google,series:null}},'series'));});

test('notebook reminder wall times retain the selected IANA zone across daylight saving',async()=>{
 const {reminderInstant,reminderOccurrenceKey}=await import('../calendar.js');
 assert.equal(new Date(reminderInstant('2027-01-10','09:00','Europe/London')).toISOString(),'2027-01-10T09:00:00.000Z');
 assert.equal(new Date(reminderInstant('2027-07-10','09:00','Europe/London')).toISOString(),'2027-07-10T08:00:00.000Z');
 assert.equal(reminderInstant('2027-03-28','01:30','Europe/London'),null);
 assert.equal(new Date(reminderInstant('2027-10-31','01:30','Europe/London')).toISOString(),'2027-10-31T00:30:00.000Z');
 assert.equal(reminderInstant('2027-02-30','09:00','Europe/London'),null);
 const row={id:'safe-fixture',source:'notebook-reminder',title:'Example',date:'2027-07-10',time:'09:00',repeat:'daily',reminder:'0',reminderTimeZone:'Europe/London'};
 const now=new Date('2027-07-10T08:00:30Z'),shown=new Map();
 assert.equal(dueCalendarReminders([row],now,shown).length,1);
 assert.equal(dueCalendarReminders([row],now,shown).length,0);
 assert.equal(dueCalendarReminders([row],now,new Map(),'test',(e,d)=>reminderOccurrenceKey(e.id,d)!=='reminder-status:safe-fixture:2027-07-10').length,0);
 assert.equal(dueCalendarReminders([{...row,reminderEnabled:false}],now).length,0);
});
