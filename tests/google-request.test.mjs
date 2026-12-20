import test from 'node:test';
import assert from 'node:assert/strict';
import {googleRequest} from '../google.js';
test('Google reads coalesce and cache; mutations invalidate reads without automatic retries',async()=>{
 let calls=0,release;const wait=new Promise(r=>release=r),url='https://www.googleapis.com/test/dedup';
 const fetcher=async()=>{calls++;await wait;return Response.json({items:[1]});};
 const a=googleRequest('Test',url,{},fetcher),b=googleRequest('Test',url,{},fetcher);release();assert.deepEqual(await a,await b);assert.equal(calls,1);
 await googleRequest('Test',url,{},fetcher);assert.equal(calls,1);
 await googleRequest('Test',url,{method:'POST'},fetcher);assert.equal(calls,2);
 await googleRequest('Test',url,{},fetcher);assert.equal(calls,3);
});
test('quota pauses honour Retry-After and block subsequent requests without looping',async()=>{
 let calls=0;const fetcher=async()=>{calls++;return Response.json({error:{message:'Quota exceeded',errors:[{reason:'rateLimitExceeded'}]}},{status:403,headers:{'Retry-After':'3600'}});};
 const url='https://www.googleapis.com/test/quota';
 await assert.rejects(googleRequest('QuotaTest',url,{},fetcher),e=>e.status===403&&e.retryAt>Date.now()+3590000&&e.endpoint==='/test/quota');
 await assert.rejects(googleRequest('QuotaTest',url,{},fetcher),e=>e.status===429);assert.equal(calls,1);
});
test('ordinary permission failures are not classified as quota failures',async()=>{
 let calls=0;const fetcher=async()=>{calls++;return Response.json({error:{message:'Insufficient permission'}},{status:403});};
 for(let i=0;i<2;i++)await assert.rejects(googleRequest('Permissions','https://www.googleapis.com/test/permission',{},fetcher),e=>e.status===403&&!e.retryAt);
 assert.equal(calls,2);
});

test('expired Google appointment token is invalidated, explicitly renewed and updates the same event with exact times', async()=>{
 const {configureAccountConnection,restoreConnection,saveEvent,disconnect,connected}=await import('../google.js');
 let restores=0, writes=[];
 const original=globalThis.fetch;
 configureAccountConnection({invoke:async()=>({data:{accessToken:'token-'+(++restores),account:'synthetic-google',expiresIn:3600,scopes:[]}})});
 const event={title:'Synthetic appointment',date:'2026-12-20',endDate:'2026-12-20',time:'20:15',endTime:'22:30',timeZone:'Europe/London',google:{id:'original-event',calendar:'my-calendar',etag:'original-etag'},reminder:'keep'};
 try{
  assert.equal(await restoreConnection(),true);
  globalThis.fetch=async(url,options)=>{
   writes.push({url,method:options.method,headers:options.headers,body:JSON.parse(options.body)});
   if(writes.length===1)return Response.json({error:{message:'Expired credential'}},{status:401});
   return Response.json({id:'original-event'});
  };
  await assert.rejects(saveEvent(event,'my-calendar'),e=>e.status===401&&e.code==='GOOGLE_RECONNECT');
  assert.equal(connected(),false);assert.equal(writes.length,1,'no automatic mutation replay');
  assert.equal((await saveEvent(event,'my-calendar')).id,'original-event');
  assert.equal(restores,2,'explicit retry renews the rejected token, not the stale cached session');
  assert.equal(writes.length,2);
  assert.ok(writes.every(x=>x.method==='PATCH'&&x.url.endsWith('/calendars/my-calendar/events/original-event')));
  assert.equal(writes[1].headers.Authorization,'Bearer token-2');assert.equal(writes[1].headers['If-Match'],'original-etag');
  assert.equal(writes[1].body.start.dateTime,'2026-12-20T20:15:00.000Z');
  assert.equal(writes[1].body.end.dateTime,'2026-12-20T22:30:00.000Z');
  assert.equal(Object.hasOwn(writes[1].body,'reminders'),false);
 }finally{globalThis.fetch=original;disconnect();}
});
test('revoked Google grant prevents any appointment mutation and reports reconnect',async()=>{
 const {configureAccountConnection,saveEvent,disconnect}=await import('../google.js');
 const original=globalThis.fetch;let writes=0;
 configureAccountConnection({invoke:async()=>({data:{status:'reconnect'}})});
 globalThis.fetch=async()=>{writes++;throw Error('must not write');};
 try{
  await assert.rejects(saveEvent({title:'Existing appointment',date:'2026-12-20',time:'20:00',endDate:'2026-12-20',endTime:'21:00',google:{calendar:'my-calendar',id:'existing'}},'my-calendar'),e=>e.code==='GOOGLE_RECONNECT');
  assert.equal(writes,0);
 }finally{globalThis.fetch=original;disconnect();}
});
