import test from 'node:test';
import assert from 'node:assert/strict';
import {createCalendarWindows,calendarWindowKey,calendarFields} from '../google-calendar-cache.js';
const event=(id,title)=>({id,summary:title||id,start:{date:'2026-12-21'},end:{date:'2026-12-22'},attendees:[{email:'excluded@example.test'}]});
const setup=()=>{const rows=new Map();return {rows,storage:{get:async key=>rows.get(key),put:async row=>rows.set(row.key,structuredClone(row)),remove:async key=>rows.delete(key),clear:async scope=>{for(const [key,row] of rows)if(row.scope===scope)rows.delete(key);}}};};
const params=path=>new URL('https://example.test/'+path).searchParams;
const options={scope:'notebook1',account:'google1',calendar:'c',year:2026};
test('cold calendar sync persists only after final page, reopen fetches cursor delta and removes cancelled events',async()=>{
 const {rows,storage}=setup();let calls=[];
 let api=async path=>{const p=params(path);calls.push([...p]);assert.equal(p.get('fields'),calendarFields);assert.equal(p.get('singleEvents'),'true');return p.get('pageToken')?{items:[event('b')],nextSyncToken:'cursor1'}:{items:[event('a')],nextPageToken:'page2'};};
 let cache=createCalendarWindows({storage});const first=await cache.read({...options,api});assert.deepEqual(first.map(e=>e.id),['a','b']);assert.equal(Object.hasOwn(first[0],'attendees'),false);
 assert.equal(rows.size,1);assert.equal([...rows.values()][0].syncToken,'cursor1');
 const coldSize=Buffer.byteLength(JSON.stringify(first));calls=[];
 api=async path=>{const p=params(path);calls.push([...p]);assert.equal(p.get('syncToken'),'cursor1');assert(!p.has('timeMin')&&!p.has('timeMax'));return {items:[{id:'a',status:'cancelled'},event('b','updated'),event('c')],nextSyncToken:'cursor2'};};
 cache=createCalendarWindows({storage});const second=await cache.read({...options,api});assert.deepEqual(second.map(e=>[e.id,e.summary]),[['b','updated'],['c','c']]);assert.equal(calls.length,1);assert.equal([...rows.values()][0].syncToken,'cursor2');assert(coldSize>100);
});
test('410 discards old event data before full re-sync; failed pages never advance cursor; explicit refresh replaces',async()=>{
 const {rows,storage}=setup();let cache=createCalendarWindows({storage});
 await cache.read({...options,api:async()=>({items:[event('old')],nextSyncToken:'t1'})});
 await assert.rejects(cache.read({...options,api:async path=>{if(params(path).has('pageToken'))throw Error('network interrupted');return {items:[event('new')],nextPageToken:'p'};}}),/interrupted/);
 assert.equal([...rows.values()][0].syncToken,'t1');assert.equal([...rows.values()][0].records[0].id,'old');
 let calls=0;const fresh=await cache.read({...options,api:async path=>{calls++;if(params(path).has('syncToken'))throw Object.assign(Error('Gone'),{status:410});return {items:[event('fresh')],nextSyncToken:'t2'};}});
 assert.deepEqual(fresh.map(e=>e.id),['fresh']);assert.equal(calls,2);
 const forced=await cache.read({...options,force:true,api:async path=>{assert(!params(path).has('syncToken'));return {items:[],nextSyncToken:'t3'};}});assert.deepEqual(forced,[]);
});
test('account, calendar, year and disconnect isolation; concurrent request coalescing; corruption fallback',async()=>{
 const {rows,storage}=setup();let cache=createCalendarWindows({storage}),calls=0,release;
 const gate=new Promise(r=>release=r),api=async()=>{calls++;await gate;return {items:[event('a')],nextSyncToken:'t'};};
 const one=cache.read({...options,api}),two=cache.read({...options,api});release();await Promise.all([one,two]);assert.equal(calls,1);
 for(const override of [{scope:'notebook2'},{account:'google2'},{calendar:'different'},{year:2027}]){
  await cache.read({...options,...override,api:async path=>{assert(!params(path).has('syncToken'));return {items:[event('other')],nextSyncToken:'other'};}});
 }
 const key=calendarWindowKey(options.scope,options.account,options.calendar,options.year);
 rows.get(key).records=[{id:'invalid'}];cache=createCalendarWindows({storage});
 await cache.read({...options,api:async path=>{assert(!params(path).has('syncToken'));return {items:[],nextSyncToken:'valid'};}});
 let finish;const pending=cache.read({...options,api:()=>new Promise(r=>finish=r)});
 await new Promise(r=>setTimeout(r,0));await cache.clear(options.scope);finish({items:[event('late')],nextSyncToken:'late'});
 await assert.rejects(pending,/connection changed/);assert(![...rows.values()].some(r=>r.scope===options.scope));assert([...rows.values()].some(r=>r.scope==='notebook2'));
});
test('a successful empty delta avoids retransfer of a populated calendar; an incremental response without a cursor re-syncs fully',async()=>{
 const {storage}=setup();const events=Array.from({length:500},(_,i)=>event('id'+i,'Synthetic calendar event '+i));
 const cache=createCalendarWindows({storage});await cache.read({...options,api:async()=>({items:events,nextSyncToken:'first'})});
 const fullBytes=Buffer.byteLength(JSON.stringify({items:events,nextSyncToken:'first'})),delta={items:[],nextSyncToken:'second'};
 const result=await cache.read({...options,api:async()=>delta});assert.equal(result.length,500);
 console.log('500-event provider response: '+fullBytes+' bytes full vs '+Buffer.byteLength(JSON.stringify(delta))+' bytes unchanged delta.');
 let calls=0;const fresh=await cache.read({...options,api:async path=>{calls++;return params(path).has('syncToken')?{items:[]}:{items:[event('replacement')],nextSyncToken:'third'};}});
 assert.equal(calls,2);assert.deepEqual(fresh.map(e=>e.id),['replacement']);
});

test('near-simultaneous provider checks reuse only a verified in-memory response; mutations and cold reopen force a network check',async()=>{
 const {storage}=setup();let time=1000000,calls=0;
 const api=async()=>({items:[event('a')],nextSyncToken:'t'+(++calls)});
 let cache=createCalendarWindows({storage,now:()=>time});
 const opts={...options,api,coalesceMs:15000};
 await cache.read(opts);time+=1000;await cache.read(opts);assert.equal(calls,1);
 cache.markDirty();await cache.read(opts);assert.equal(calls,2);
 cache=createCalendarWindows({storage,now:()=>time});await cache.read(opts);assert.equal(calls,3);
 time+=16000;await cache.read(opts);assert.equal(calls,4);
});

test('a local Google mutation invalidates a calendar request already in flight',async()=>{
 const {storage,rows}=setup(),cache=createCalendarWindows({storage});let finish;
 const pending=cache.read({...options,api:()=>new Promise(r=>finish=r)});
 await new Promise(r=>setTimeout(r,0));cache.markDirty();
 const fresh=await cache.read({...options,api:async()=>({items:[event('newer')],nextSyncToken:'newer'})});
 finish({items:[event('stale')],nextSyncToken:'stale'});await assert.rejects(pending,/connection changed/);
 assert.deepEqual(fresh.map(e=>e.id),['newer']);assert.equal([...rows.values()][0].syncToken,'newer');
});

test('parent-only cancellation removes cached occurrences across different years, without removing unrelated events or siblings of individually cancelled instances',async()=>{
 const {storage,rows}=setup();let cache=createCalendarWindows({storage});
 const recurring=(id,year)=>({...event(id),start:{date:year+'-12-21'},end:{date:year+'-12-22'},recurringEventId:'series'});
 for(const year of [2026,2027])await cache.read({...options,year,api:async()=>({items:[recurring('a'+year,year),recurring('b'+year,year),event('other'+year)],nextSyncToken:'s'+year})});
 const one=await cache.read({...options,api:async()=>({items:[{id:'a2026',status:'cancelled',recurringEventId:'series'}],nextSyncToken:'s2'})});
 assert.deepEqual(one.map(e=>e.id),['b2026','other2026']);
 cache=createCalendarWindows({storage});
 for(const year of [2026,2027]){
  const result=await cache.read({...options,year,api:async path=>{assert(params(path).has('syncToken'));return {items:[{id:'series',status:'cancelled'}],nextSyncToken:'new'+year};}});
  assert.deepEqual(result.map(e=>e.id),['other'+year]);
 }
 assert.equal(rows.size,2);
 cache=createCalendarWindows({storage});
 assert.deepEqual((await cache.read({...options,year:2027,api:async()=>({items:[],nextSyncToken:'newer'})})).map(e=>e.id),['other2027']);
});
