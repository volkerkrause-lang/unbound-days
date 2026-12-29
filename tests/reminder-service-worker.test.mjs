import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
test('actual service worker receives push and opens only a validated Ringbound day',async()=>{
 const handlers={},notifications=[],opened=[];
 const scope='https://unbound-development.pages.dev/';
 const self={location:{href:scope+'sw.js'},registration:{scope,showNotification:async(title,options)=>notifications.push({title,options})},clients:{matchAll:async()=>[],openWindow:async u=>opened.push(u)},addEventListener:(name,fn)=>handlers[name]=fn};
 vm.runInNewContext(source,{self,URL,Request,Response,Set,Map,Date,Promise,Number,JSON});
 const event=payload=>({data:{json:()=>payload},waitUntil:p=>event.promise=p});
 handlers.push(event({kind:'ringbound-reminder',tag:'abc123',day:'2027-01-02',body:'Synthetic reminder',url:'https://evil.test'}));await event.promise;
 assert.equal(notifications.length,1);assert.equal(notifications[0].options.body,'Synthetic reminder');
 let closed=false;handlers.notificationclick({notification:{data:notifications[0].options.data,close:()=>{closed=true}},waitUntil:p=>event.promise=p});await event.promise;
 assert.equal(closed,true);assert.deepEqual(opened,[scope+'?reminderDay=2027-01-02']);
 handlers.push(event({kind:'ringbound-reminder',tag:'bad',day:'2027-02-30',body:'Ignore'}));assert.equal(notifications.length,1);
});
