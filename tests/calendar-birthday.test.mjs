import test from 'node:test';
import assert from 'node:assert/strict';
import {birthdayYearKey, birthdayAge, calendarEventLabel, eventBirthYear, birthdayNotificationLabel, birthdayNoticesForDay, birthdayPersonKey, birthdayYearChanges, importBirthdayYears} from '../calendar.js';
import {fromGoogle, matchedContactBirthYear} from '../google.js';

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

test('a verified DOB imported under exact name and day fills existing duplicate entries without another event',()=>{
 const a={id:'native',title:"Alex's birthday",date:'2026-07-02',eventType:'birthday'};
 const b={id:'manual',title:'Alex birthday',date:'2027-07-02'};
 const c={...b,date:'2027-07-03'};
 const imported=importBirthdayYears('Alex\t1977-07-02');
 assert.equal(imported.count,1);
 assert.equal(birthdayPersonKey(a),birthdayPersonKey(b));
 assert.equal(birthdayAge(a,a.date,imported.changes),49);
 assert.equal(birthdayAge(b,b.date,imported.changes),50);
 assert.equal(birthdayAge(c,c.date,imported.changes),null);
 assert.equal(birthdayAge(b,b.date,birthdayYearChanges(a,1977)),50);
 assert.equal(importBirthdayYears('Alex\t1977-02-30').errors.length,1);
 assert.equal(importBirthdayYears('Alex\t1977-07-02\nAlex\t1978-07-02').errors.length,1);
});
test('contact birthdays match a complete birth date, not a different day or unknown year',()=>{
 const e=fromGoogle({id:'g',summary:"Alex's birthday",eventType:'birthday',birthdayProperties:{type:'birthday',contact:'people/c123'},start:{date:'2027-07-02'},end:{date:'2027-07-03'}},'private');
 assert.equal(e.birthdayContact,'people/c123');
 assert.equal(matchedContactBirthYear(e,{birthdays:[{date:{year:1977,month:7,day:2}}]}),1977);
 assert.equal(matchedContactBirthYear(e,{birthdays:[{date:{month:7,day:2}}]}),null);
 assert.equal(matchedContactBirthYear(e,{birthdays:[{date:{year:1977,month:7,day:3}}]}),null);
});

test('manual and native birthday entries match confirmed Google contacts and persist a notebook birth year',async()=>{
 const {contactBirthdayChanges}=await import('../google.js');
 const manual={id:'manual',title:"Avery's birthday",date:'2026-01-15',repeat:'yearly'};
 const native={id:'native',title:'Avery',date:'2026-01-15',eventType:'birthday',birthdayContact:'people/c123'};
 const other={id:'wrong',title:"Avery's birthday",date:'2026-01-16'};
 const party={id:'party',title:'Avery birthday party',date:'2026-01-15'};
 const person={resourceName:'people/c123',names:[{displayName:'Avery'}],birthdays:[{date:{year:1940,month:1,day:15}}]};
 const x=contactBirthdayChanges([manual,native,other,party],[person]);
 assert.equal(x.matched,1);
 assert.equal(birthdayAge(manual,manual.date,x.changes),86);
 assert.equal(birthdayAge(native,'2027-01-15',x.changes),87);
 assert.equal(birthdayAge(other,other.date,x.changes),null);
 assert.equal(birthdayAge(party,party.date,x.changes),null);
 const existing={[birthdayPersonKey(manual)]:'1941'};
 const y=contactBirthdayChanges([manual,native],[person],existing);
 assert.equal(y.conflicts,1);assert.deepEqual(y.changes,{});
 const ambiguous=contactBirthdayChanges([manual],[person,{...person,resourceName:'people/c456',birthdays:[{date:{year:1941,month:1,day:15}}]}]);
 assert.equal(ambiguous.conflicts,1);assert.deepEqual(ambiguous.changes,{});
});

test('contact import reports permission, service and quota failures without losing saved years',async()=>{
 const {birthdayContactError}=await import('../google.js');
 assert.match(birthdayContactError({status:403,message:'API has not been used in project or is disabled'}),/People API is not enabled/);
 assert.match(birthdayContactError({status:403,message:'Permission denied'}),/grant read-only Contacts/);
 assert.match(birthdayContactError({status:429}),/temporarily limited/);
});

test('Google Contacts import reads only names and birth dates with paging',async()=>{
 const Google=await import('../google.js');
 const {birthdayContactsScope}=await import('../google-session.js');
 Google.configureAccountConnection({invoke:async()=>({data:{accessToken:'synthetic',account:'test-account',expiresIn:3600,scopes:[birthdayContactsScope]}})});
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async url=>{
  const u=new URL(url);calls.push(u);return new Response(JSON.stringify(calls.length===1?{connections:[{resourceName:'people/c1'}],nextPageToken:'next'}:{connections:[{resourceName:'people/c2'}]}),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{assert.equal((await Google.readBirthdayContacts()).length,2);assert.equal(calls[0].pathname,'/v1/people/me/connections');assert.equal(calls[0].searchParams.get('personFields'),'names,birthdays');assert.equal(calls[1].searchParams.get('pageToken'),'next');}
 finally{globalThis.fetch=original;await Google.disconnect();}
});
