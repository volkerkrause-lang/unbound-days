import test from 'node:test';
import assert from 'node:assert/strict';
import {projectTripCalendarEvents,tripBudgetSummary,linkedPackingLists} from '../travel-hub.js';
import {packingRows,initialisePacking} from '../pack-go.js';
import {create,ensure} from '../travel-planner.js';
import {eventOnDate} from '../calendar.js';

const trip={id:'t1',name:'Test journey',startDate:'2027-01-03',endDate:'2027-01-06',destination:'Lille',currency:'GBP',budget:300,sections:{}};
const bookings=[{id:'b1',tripId:'t1',title:'Train',date:'2027-01-03',time:'09:04',endTime:'11:30'},{id:'b2',tripId:'t1',title:'Stay',date:'2027-01-03',endDate:'2027-01-06'},{id:'x',tripId:'t1',title:'Cancelled',date:'2027-01-05',cancelled:true},{id:'u',tripId:'t1',title:'Undated'},{id:'bad',tripId:'t1',title:'Invalid',date:'2027-02-30'}];
test('local calendar opt-in derives stable inclusive and timed events without modifying data',()=>{
 const db={trips:[{...trip}],bookings:structuredClone(bookings)};assert.deepEqual(projectTripCalendarEvents(db),[]);
 db.trips[0].showInCalendar=true;
 const before=JSON.stringify(db),events=projectTripCalendarEvents(db);
 assert.equal(events.length,3);assert.equal(JSON.stringify(db),before);
 assert.equal(events[0].lastDate,'2027-01-06');assert.ok(eventOnDate(events[0],'2027-01-06'));assert.ok(!eventOnDate(events[0],'2027-01-07'));
 assert.equal(events[1].time,'09:04');assert.equal(events[1].allDay,false);
 assert.equal(events[2].allDay,true);
 assert.deepEqual(projectTripCalendarEvents(db),events);
 db.bookings[0]={...db.bookings[0],date:'2027-01-04'};assert.equal(projectTripCalendarEvents(db)[1].id,events[1].id);
 assert.equal(projectTripCalendarEvents(db)[1].date,'2027-01-04');db.trips[0].archived=true;assert.deepEqual(projectTripCalendarEvents(db),[]);
});
test('does not duplicate selected Google events with stable exported booking link',()=>{
 const db={trips:[{...trip,showInCalendar:true}],bookings:[{...bookings[0],googleEventId:'g1',googleEvent:{calendar:'cal'}}]};
 const google=[{id:'local-g1',google:{id:'g1',calendar:'cal'},title:'Train',date:'2027-01-03',time:'09:04'}];
 assert.equal(projectTripCalendarEvents(db,google,['cal']).length,1);
 assert.equal(projectTripCalendarEvents(db,google,[]).length,2);
});
test('historical exact matching is restricted to explicitly Google-exported trips',()=>{
 const db={trips:[{...trip,showInCalendar:true}],bookings:[bookings[0]]};
 const google=[{id:'x',google:{id:'x',calendar:'cal'},title:'Train',date:'2027-01-03',time:'09:04'}];
 assert.equal(projectTripCalendarEvents(db,google,['cal']).length,2);
 db.trips[0].calendarExport=true;
 assert.equal(projectTripCalendarEvents(db,google,['cal']).length,1);
 google[0].time='09:05';assert.equal(projectTripCalendarEvents(db,google,['cal']).length,2);
});
test('budget planned and actual remain separate; packing progress ignores excluded and archived items',()=>{
 const db={budgetEntries:[{tripId:'t1',type:'estimate',amount:100},{tripId:'t1',type:'actual',amount:75},{tripId:'t2',type:'actual',amount:90}],checklists:[{id:'c',tripId:'t1',formKey:'f'},{id:'dup',tripId:'t1',formKey:'f'}]};
 assert.equal(tripBudgetSummary(db,trip).estimated,100);assert.equal(tripBudgetSummary(db,trip).actual,75);
 const entries={'form:f:type':'pack-go','form:f:pack:a:kind':'item','form:f:pack:a:quantity':'3','form:f:pack:a:packed':'2','form:f:pack:a:included':'yes','form:f:pack:b:kind':'item','form:f:pack:b:quantity':'10'};
 assert.deepEqual(linkedPackingLists(db,'t1',entries,packingRows).map(x=>[x.packed,x.total]),[[2,3]]);
 entries['form:f:archived']='yes';assert.equal(linkedPackingLists(db,'t1',entries,packingRows)[0].available,false);
});
test('trip controller supports local calendar permission, jump and explicit packing link',async()=>{
 const state={travel:ensure({trips:[{...trip}],bookings:[]}),entries:{}};
 let jump='',opened,modal;
 const planner=create({getState:()=>state,save(){},render(){},openModal:(title,html)=>modal=html,closeModal(){},toast(){},ideas:()=>[],packing:{setView(){}},google:{connected:()=>false},cloud:{},jumpToCalendar:d=>jump=d,openPacking:(f,v)=>opened=[f,v]});
 assert.equal(planner.openTrip('missing'),false);assert.equal(planner.openTrip('t1'),true);assert.match(planner.render(),/Show in Ringbound Calendar/);
 await planner.handle({travelLocalCalendar:{checked:true}});assert.equal(state.travel.trips[0].showInCalendar,true);
 await planner.handle({travelJumpCalendar:''});assert.equal(jump,trip.startDate);
 await planner.handle({travelChecklist:'t1'});assert.ok(modal.includes('Create checklist'));assert.equal(state.travel.checklists.length,0);
 await planner.submit({id:'travel-checklist',dataset:{tripId:'t1'}},{title:'Journey packing',kind:'packing',formKey:''});
 const link=state.travel.checklists[0];assert.equal(state.entries['form:'+link.formKey+':type'],'pack-go');
 await planner.handle({travelPack:link.formKey});assert.deepEqual(opened,[link.formKey,'packing']);
 await assert.rejects(planner.submit({id:'travel-checklist',dataset:{tripId:'t1'}},{title:'Again',kind:'packing',formKey:link.formKey}),/already linked/);
});
