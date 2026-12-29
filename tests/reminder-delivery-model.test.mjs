import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSubscription,validateSchedule,validatePreferences,nextOccurrence,quietDelivery,seal,unseal} from '../functions/lib/reminder-model.js';
const r={id:'fixture',day:'2027-03-27',time:'01:30',zone:'Europe/London',repeat:'daily',enabled:true,skip:[]};
test('repeat uses wall clock, skips DST gap and exclusions without duplicate occurrence',()=>{
 const s=validateSchedule(r).schedule;
 assert.deepEqual(nextOccurrence(s,Date.parse('2027-03-27T01:30:00Z')),{day:'2027-03-29',due:Date.parse('2027-03-29T00:30:00Z')});
 assert.deepEqual(nextOccurrence({...s,skip:['2027-03-29']},Date.parse('2027-03-27T01:30:00Z')),{day:'2027-03-30',due:Date.parse('2027-03-30T00:30:00Z')});
 assert.equal(nextOccurrence({...s,repeat:'none'},Date.parse('2027-03-27T01:30:00Z')),null);
});
test('quiet hours wrap midnight, overdue preference controls defer, excludes stale and disabled',()=>{
 const p=validatePreferences({zone:'Europe/London',quietStart:'22:00',quietEnd:'07:00',overdue:true,details:false,enabled:true});
 const now=Date.parse('2027-01-03T23:03:00Z'),due=now-60000;
 assert.equal(quietDelivery(due,now,p),Date.parse('2027-01-04T07:00:00Z'));
 assert.equal(quietDelivery(due,now,{...p,overdue:false}),null);
 assert.equal(quietDelivery(now-86400001,now,p),null);
 assert.equal(quietDelivery(due,now,{...p,enabled:false}),null);
});
test('subscription validation refuses arbitrary network endpoints and nonstandard key shapes',()=>{
 const fixture={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic',keys:{p256dh:'A'.repeat(87),auth:'A'.repeat(22)}};
 assert.equal(validateSubscription(fixture).endpoint,fixture.endpoint);
 for(const endpoint of ['https://localhost/fcm/send/x','https://fcm.googleapis.com.evil.test/fcm/send/x','https://x@fcm.googleapis.com/fcm/send/x','https://fcm.googleapis.com:8443/fcm/send/x','http://fcm.googleapis.com/fcm/send/x','https://fcm.googleapis.com/other'])assert.throws(()=>validateSubscription({...fixture,endpoint}));
 assert.throws(()=>validateSubscription({...fixture,keys:{...fixture.keys,auth:'tiny'}}));
});
test('encrypted private subscription and text cannot be reattached to different account context',async()=>{
 const secret=Buffer.alloc(32,42).toString('base64url'),data={endpoint:'synthetic endpoint',title:'synthetic title'};
 const cipher=await seal(data,secret,'account-a/device-a');
 assert.ok(!cipher.includes(data.title));assert.deepEqual(await unseal(cipher,secret,'account-a/device-a'),data);
 await assert.rejects(()=>unseal(cipher,secret,'account-b/device-a'));
 await assert.rejects(()=>unseal(cipher,secret,'account-a/device-b'));
});
