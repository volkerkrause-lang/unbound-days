import test from 'node:test';
import assert from 'node:assert/strict';
import {configureAccountConnection,deleteEvent} from '../google.js';
const event={eventType:'birthday',google:{calendar:'test-calendar',id:'instance-20261221',series:'parent-birthday',recurring:true,etag:'instance-etag'}};
test('recurring deletion sends explicit occurrence or parent ID with its own ETag; no fallback mutation',async()=>{
 const original=globalThis.fetch,calls=[];
 configureAccountConnection({invoke:async()=>({data:{accessToken:'test-token',account:'test-account',expiresIn:3600,scopes:[]}})});
 globalThis.fetch=async (url,opts)=>{
  calls.push({url:String(url),method:opts.method||'GET',etag:opts.headers?.['If-Match']});
  if(opts.method==='DELETE'&&url.endsWith('instance-20261221'))return new Response(JSON.stringify({error:{message:"Attempt made to modify 'birthday' event in a way that is not valid for this event type."}}),{status:400});
  if(opts.method==='DELETE')return new Response(null,{status:204});
  return new Response(JSON.stringify({id:'parent-birthday',etag:'parent-etag'}),{status:200});
 };
 try{
  await assert.rejects(deleteEvent(event,'occurrence','test-account'),/Nothing was deleted/);
  assert.deepEqual(calls.map(c=>[c.url.split('/').at(-1),c.method,c.etag]),[['instance-20261221','DELETE','instance-etag']]);
  await deleteEvent(event,'series','test-account');
  assert.deepEqual(calls.slice(1).map(c=>[c.url.split('/').at(-1),c.method,c.etag]),[['parent-birthday','GET',undefined],['parent-birthday','DELETE','parent-etag']]);
  await assert.rejects(deleteEvent(event,'series','other-account'),/original Google Calendar/);
  assert.equal(calls.length,3);
 }finally{globalThis.fetch=original;}
});
