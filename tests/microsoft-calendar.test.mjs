import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createMicrosoftAuthorization,finishMicrosoftAuthorization,createMicrosoftCalendar,normalizeMicrosoftEvent,dedupeMicrosoftEvents,safeOutlookURL,MICROSOFT_SCOPES} from '../microsoft-calendar.js';
const ID='12345678-1234-1234-1234-123456789abc',ROOT='https://notebook.example/unbound-days/',CALLBACK=ROOT+'microsoft-calendar-return.html';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const response=(data,status=200,headers={})=>({ok:status>=200&&status<300,status,json:async()=>data,headers:{get:k=>headers[k]??null}});
const e=(id='e',subject='Meeting',start='2027-03-15T10:00:00',end='2027-03-15T11:00:00')=>({id,subject,start:{dateTime:start,timeZone:'UTC'},end:{dateTime:end,timeZone:'UTC'},type:'singleInstance',iCalUId:'ical:'+id,location:{displayName:'Office'},webLink:'https://outlook.office.com/calendar/item/id'});
const c={id:'default',name:'Outlook calendar',isDefaultCalendar:true};
test('PKCE login is explicit, read-only, restricted to registered callback; callback state must match',async()=>{
 const now=12345;
 const {url,pending}=await createMicrosoftAuthorization({clientId:ID,scope:'notebook-A',href:ROOT,crypto:webcrypto,now});
 const u=new URL(url);assert.equal(u.hostname,'login.microsoftonline.com');assert.equal(u.searchParams.get('response_mode'),'fragment');assert.equal(u.searchParams.get('redirect_uri'),CALLBACK);assert.equal(u.searchParams.get('scope'),MICROSOFT_SCOPES);assert.equal(u.searchParams.get('code_challenge_method'),'S256');assert.notEqual(u.searchParams.get('code_challenge'),pending.verifier);
 const storage=memory();storage.setItem('unbound-microsoft-calendar-pending-v1',JSON.stringify(pending));let requests=0;
 await assert.rejects(finishMicrosoftAuthorization({fragment:'#code=x&state=wrong',storage,href:CALLBACK,now,fetcher:()=>{requests++;}}),/not started/);assert.equal(requests,0);
 storage.setItem('unbound-microsoft-calendar-pending-v1',JSON.stringify(pending));
 await finishMicrosoftAuthorization({fragment:'#code=synthetic&state='+pending.state,storage,href:CALLBACK,now,fetcher:async(url,opts)=>{assert.equal(new URL(url).hostname,'login.microsoftonline.com');assert.equal(opts.body.get('code_verifier'),pending.verifier);assert.equal(opts.body.get('grant_type'),'authorization_code');return response({scope:'Calendars.ReadBasic',access_token:'mock',refresh_token:'mock-refresh',expires_in:3600});}});
 assert.equal(JSON.parse(storage.getItem('unbound-microsoft-calendar-session-v1')).scope,'notebook-A');
});
test('all-day date and exclusive end use original Microsoft timezone; cancelled and ambiguous events omitted',()=>{
 const raw={...e('day'),isAllDay:true,originalStartTimeZone:'GMT Standard Time',originalEndTimeZone:'GMT Standard Time',start:{dateTime:'2027-07-11T23:00:00',timeZone:'UTC'},end:{dateTime:'2027-07-13T23:00:00',timeZone:'UTC'}};
 const n=normalizeMicrosoftEvent(raw,c);assert.equal(n.date,'2027-07-12');assert.equal(n.lastDate,'2027-07-13');assert.equal(n.time,'');assert.equal(n.source,'microsoft-calendar');assert.equal(n.notes,'');
 assert.equal(normalizeMicrosoftEvent({...raw,originalStartTimeZone:'unsupported-custom'},c),null);assert.equal(normalizeMicrosoftEvent({...raw,isCancelled:true},c),null);
 assert.equal(safeOutlookURL('https://outlook.office.com.evil.example/'),'');assert.equal(safeOutlookURL('javascript:alert(1)'),'');
 const same=normalizeMicrosoftEvent(raw,{id:'another',name:'Duplicate calendar'});assert.equal(dedupeMicrosoftEvents([n,same]).length,1);
});
test('unconfigured/inactive notebook makes no requests; selected calendar GETs are paginated, cached, read-only and scoped',async()=>{
 let scope='A',requests=[],n=10000,enabled=true;
 const session=memory(),local=memory();const ms=createMicrosoftCalendar({scope:()=>scope,configId:ID,session,local,enabled:()=>enabled,now:()=>n,href:()=>ROOT,fetcher:async(url,opts)=>{
  requests.push(url);assert.equal(opts.method,'GET');assert.equal(opts.headers.Authorization,'Bearer synthetic');assert.ok(url.startsWith('https://graph.microsoft.com/v1.0/'));
  if(url.includes('me/calendars?'))return response({value:[c,{id:'second',name:'Another calendar'}]});
  if(url.includes('/default/calendarView'))return response({value:[e('meeting')],'@odata.nextLink':'https://graph.microsoft.com/v1.0/me/page2'});
  if(url.includes('/page2'))return response({value:[e('meeting')]});
  return response({value:[e('second')]});
 }});
 assert.equal(ms.status().connected,false);await ms.refresh(2027);assert.equal(requests.length,0);
 session.setItem('unbound-microsoft-calendar-session-v1',JSON.stringify({scope:'A',clientId:ID,token:{accessToken:'synthetic',expiresAt:n+3600000},selected:null,redirect:CALLBACK}));
 await ms.refresh(2027);assert.equal(requests.length,3);assert.equal(ms.events().length,1);assert.deepEqual(ms.status().selected,['default']);
 await ms.refresh(2027);assert.equal(requests.length,3);
 ms.choose(['second']);await ms.refresh(2027);assert.equal(ms.events().length,1);assert.equal(ms.events()[0].title,'Meeting');assert.ok(ms.events()[0].id.includes('second'));
 scope='B';assert.deepEqual(ms.events(),[]);await ms.refresh(2027);assert.equal(requests.length,4);assert.equal(ms.status().connected,false);
 scope='A';enabled=false;assert.deepEqual(ms.events(),[]);assert.equal(ms.status().connected,false);enabled=true;ms.disconnect();assert.equal(session.getItem('unbound-microsoft-calendar-session-v1'),null);
});
test('cannot send tokens to off-origin Graph pagination URLs or leak cached data after disconnect',async()=>{
 const session=memory(),local=memory(),t=100;
 session.setItem('unbound-microsoft-calendar-session-v1',JSON.stringify({scope:'A',clientId:ID,token:{accessToken:'mock',expiresAt:t+3600000},selected:null,redirect:CALLBACK}));
 let calls=0;
 const ms=createMicrosoftCalendar({scope:()=> 'A',configId:ID,session,local,now:()=>t,href:()=>ROOT,fetcher:async(url)=>{calls++;assert.ok(url.startsWith('https://graph.microsoft.com/'));return response({value:[c],'@odata.nextLink':'https://evil.example/steal'});}});
 await ms.refresh(2027);assert.equal(calls,1);assert.match(ms.status().error,/Unexpected/);assert.deepEqual(ms.events(),[]);
 ms.disconnect();assert.deepEqual(ms.events(),[]);
});
