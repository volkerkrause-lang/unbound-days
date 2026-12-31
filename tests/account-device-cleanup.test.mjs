import test from 'node:test';
import assert from 'node:assert/strict';
import {accountCleanupPlan,eraseAccountDeviceData,markDeviceAccountDeleted,deviceAccountDeleted,accountDeletionMarker} from '../account-device-cleanup.js';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',a='unbound-days-v1-account-'+A,b='unbound-days-v1-account-'+B;
test('cleanup requires a signed-in UUID and targets only exact account-scoped records',()=>{
 assert.throws(()=>accountCleanupPlan(null));assert.throws(()=>accountCleanupPlan('guest'));
 const p=accountCleanupPlan(A);
 for(const k of [a,a+'-history','unbound-desk-background-v1:'+a,'diy-workshop-resume:'+a,'ringbound:diary:draft:'+JSON.stringify([a,'2026-01-01'])])assert.equal(p.localKey(k),true,k);
 for(const k of [b,b+'-history','unbound-days-v1','unbound-desk-background-v1:'+b,'diy-workshop-resume:'+b,'diy-workshop-resume:unbound-days-v1',a+'x-history','unbound-desk-background-v1'])assert.equal(p.localKey(k),false,k);
 for(const [db,,owns] of p.stores){
  if(db.includes('desk-images')){assert.equal(db,'unbound-desk-images-v2:'+a);continue;}
  let ak,bk;if(db==='unbound-days-recovery'){ak=a+'-recovery';bk=b+'-recovery';}
  else if(db.includes('plant-media')||db.includes('reading-room-media')){ak=a+':image:fake';bk=b+':image:fake';}
  else if(db.includes('calendar-cache')){ak=JSON.stringify([1,A,'fake']);bk=JSON.stringify([1,B,'fake']);}
  else {ak=JSON.stringify([a,'fake']);bk=JSON.stringify([b,'fake']);}
  assert.equal(owns(ak),true,db);assert.equal(owns(bk),false,db);assert.equal(owns('legacy'),false,db);
 }
 const garden=p.stores.find(([db])=>db==='ringbound-plant-media-v1')[2];
 assert.equal(garden('reading-room:'+a+':sync'),true);assert.equal(garden('reading-room:'+b+':sync'),false);
 assert.equal(p.sessionKey('unbound-dropbox-oauth',JSON.stringify({scope:a})),true);
 assert.equal(p.sessionKey('unbound-dropbox-oauth',JSON.stringify({scope:b})),false);
});
test('cleanup reports unavailable storage and does not claim completion',async()=>{
 const store={length:0};
 const r=await eraseAccountDeviceData(A,{local:store,session:store,idb:null});
 assert.equal(r.complete,false);assert.equal(r.removed,0);assert.deepEqual(r.failed,['device database']);
});

test('confirmed local deletion receipt is account-specific and survives cleanup',async()=>{
 const items=new Map(),store={get length(){return items.size;},key:i=>Array.from(items.keys())[i],getItem:k=>items.get(k)||null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
 markDeviceAccountDeleted(A,store);store.setItem(a,'writing');store.setItem(b,'other');
 await eraseAccountDeviceData(A,{local:store,session:{length:0},idb:null});
 assert.equal(deviceAccountDeleted(A,store),true);assert.equal(deviceAccountDeleted(B,store),false);assert.equal(deviceAccountDeleted(null,store),false);
 assert.equal(store.getItem(a),null);assert.equal(store.getItem(b),'other');assert.equal(store.getItem(accountDeletionMarker(A)),'yes');
});
