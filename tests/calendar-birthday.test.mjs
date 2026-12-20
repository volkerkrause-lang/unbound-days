import test from 'node:test';
import assert from 'node:assert/strict';
import {birthdayYearKey, birthdayAge, calendarEventLabel, eventBirthYear, birthdayNotificationLabel, birthdayNoticesForDay} from '../calendar.js';
import {fromGoogle} from '../google.js';

test('annual birthdays display the age reached in the date being viewed',()=>{
 const e={id:'alice',title:'Alex’s birthday',date:'2024-12-14',repeat:'yearly'};
 const perNotebook={[birthdayYearKey(e)]:'1990'};
 assert.equal(calendarEventLabel(e,'2026-12-14',perNotebook),'36 · Alex’s birthday');
 assert.equal(calendarEventLabel(e,'2027-12-14',perNotebook),'37 · Alex’s birthday');
 assert.equal(calendarEventLabel(e,'2026-12-14',{}),'Alex’s birthday');
 assert.equal(birthdayAge(e,'1989-12-14',perNotebook),null);
 assert.equal(birthdayAge(e,'1990-12-14',perNotebook),0);
});

test('not every repeating event is a birthday and missing birth years are never inferred',()=>{
 const routine={id:'x',title:'Yearly review',date:'1990-12-14',repeat:'yearly',notes:'Birth year: 1984'};
 assert.equal(eventBirthYear(routine),null);
 const unknown={...routine,title:'Birthday',notes:'Travelled to London in 1984'};
 assert.equal(eventBirthYear(unknown),null);
 assert.equal(eventBirthYear({...unknown,notes:'DOB: 06/12/1984'}),1984);
 assert.equal(eventBirthYear({...unknown,notes:'Date of birth: 1984-12-06'}),1984);
 assert.equal(eventBirthYear({...unknown,notes:'Birth year: 1984'}),1984);
});

test('a Google birthday override follows the series, without rewriting Google',()=>{
 const base={summary:'Alex',eventType:'birthday',recurringEventId:'series',end:{date:'2026-12-15'},start:{date:'2026-12-14'}};
 const a=fromGoogle({...base,id:'series_20261214'},'private');
 const b=fromGoogle({...base,id:'series_20271214',start:{date:'2027-12-14'},end:{date:'2027-12-15'}},'private');
 assert.equal(a.eventType,'birthday');
 assert.equal(birthdayYearKey(a),birthdayYearKey(b));
 assert.notEqual(birthdayYearKey(a),birthdayYearKey({...b,google:{...b.google,calendar:'other'}}));
 const legacy={...a,google:{...a.google,series:undefined}};
 assert.equal(birthdayYearKey(legacy),birthdayYearKey(a));
 const entries={[birthdayYearKey(a)]:'2001'};
 assert.equal(birthdayAge(a,a.date,entries),25);
 assert.equal(birthdayAge(b,b.date,entries),26);
 assert.equal(calendarEventLabel(a,a.date),a.title);
});

test('birthday notifications use the age reached on the occurrence, even before the birthday',()=>{
 const event={id:'birthday',title:"Alex's birthday",date:'2026-12-14',repeat:'yearly',birthYear:1990};
 assert.equal(birthdayNotificationLabel(event,'2027-12-14'),"Alex's birthday · turns 37");
 assert.equal(birthdayNotificationLabel({...event,birthYear:null},'2027-12-14'),"Alex's birthday");
 assert.equal(birthdayNotificationLabel({id:'appointment',title:'Dentist'},'2027-12-14'),'Dentist');
});
test('daily notices include all-day native and yearly birthdays, skip unrelated events and deduplicate',()=>{
 const e={id:'local',title:"Alex's birthday",date:'2026-12-14',repeat:'yearly',birthYear:1990};
 const google=fromGoogle({id:'series_20271214',summary:'Alex birthday',eventType:'birthday',recurringEventId:'series',start:{date:'2027-12-14'},end:{date:'2027-12-15'}},'private');
 const another={id:'friend',title:"Friend's birthday",date:'2027-12-14',repeat:'yearly'};
 const party={id:'party',title:'Birthday party',date:'2027-12-14',repeat:'none'};
 const unrelated={id:'other',title:'Review',date:'2027-12-14',repeat:'yearly'};
 const notices=birthdayNoticesForDay([google,e,another,party,unrelated],'2027-12-14');
 assert.deepEqual(notices.map(n=>n.label),["Alex's birthday · turns 37","Friend's birthday"]);
 assert.equal(birthdayNoticesForDay([e,google],'2027-12-15').length,0);
 assert.equal(birthdayNoticesForDay([{...e,deleted:true}],'2027-12-14').length,0);
});
