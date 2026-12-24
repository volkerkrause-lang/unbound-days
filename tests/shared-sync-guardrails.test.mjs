import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedCloudGate,createSharedNotes,sharedCloudFailure} from '../shared-notes.js';

test('402/429 and network outages pause shared RPCs, including mutations, without SDK retry or replay',async()=>{
 let at=1e6,calls=0,retrySettings=[],status=402;
 const gate=createSharedCloudGate(()=>at);
 const request=()=>({retry:enabled=>{retrySettings.push(enabled);calls++;return Promise.resolve(status===200?{data:{ok:true}}:{status,error:{message:'cloud unavailable'}});}});
 await assert.rejects(gate.run(request),e=>e.sharedPaused&&!e.unsent);
 for(let n=0;n<20;n++){at+=12000;await assert.rejects(gate.run(request),e=>e.sharedPaused&&e.unsent);}
 assert.equal(calls,1);assert.deepEqual(retrySettings,[false]);
 // At the next retry deadline, one probe succeeds; no queued write runs.
 at=1300000;status=200;assert.deepEqual(await gate.run(request),{data:{ok:true}});assert.equal(calls,2);
 assert.equal(gate.paused,false);assert.equal(gate.needsProbe,false);
 assert.equal(sharedCloudFailure({message:'Bandwidth limit'},403),'quota');
 assert.equal(sharedCloudFailure({message:'permission denied'},403),null);
 assert.equal(sharedCloudFailure(new TypeError('Failed to fetch')),'network');
});
test('half-open probe is single-flight, respects retry hint, and late successful reads cannot clear newer failure',async()=>{
 let at=1000000;const gate=createSharedCloudGate(()=>at);
 let finishOld;const old=gate.run(()=>new Promise(r=>finishOld=r));
 await assert.rejects(gate.run(async()=>({status:429,error:{message:'rate limited',retryAfter:'600'}})),e=>e.retryAt===at+600000);
 finishOld({data:'old'});await old;
 assert.equal(gate.paused,true);
 at+=300000;await assert.rejects(gate.run(()=>assert.fail('must honour explicit delay')),e=>e.unsent);
 at+=300000;let finishProbe;
 const probe=gate.run(()=>new Promise(r=>finishProbe=r));
 await assert.rejects(gate.run(()=>assert.fail('second probe must wait')),e=>e.unsent);
 finishProbe({data:'fresh'});assert.equal((await probe).data,'fresh');
 assert.equal(gate.paused,false);
});
test('actual Shared Notes pin rendering retains last successful list during outage, retries once and clears on account change',async t=>{
 // Deliberately minimal DOM: exercise the production afterRender/poll
 // integration (not a separate cache simulator).
 const pin={dataset:{sharedDay:'2026-12-24'},innerHTML:'',hidden:true};
 const originalDocument=globalThis.document,originalInterval=globalThis.setInterval;
 let poll,at=1e6,calls=0,fail=false;
 globalThis.setInterval=(fn,ms)=>{assert.equal(ms,12000);poll=fn;return 1;};
 globalThis.document={hidden:false,addEventListener(){},querySelector:s=>s==='[data-shared-day]'?pin:null,
  querySelectorAll:s=>s==='[data-shared-day]'?[pin]:[]};
 t.after(()=>{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;globalThis.setInterval=originalInterval;});
 const accounts={user:{id:'account-A'},client:{rpc:(name,p)=>{assert.equal(name,'unbound_shared_note');assert.equal(p.a,'list');calls++;return Promise.resolve(fail?{status:402,error:{message:'usage limit'}}:{data:[{id:'note-one',title:accounts.user.id==='account-A'?'My cached pin':'Other owner pin',mode:'daily'}]});}}};
 const shared=createSharedNotes({openModal:()=>assert.fail('no modal expected'),modal:{open:false,querySelector:()=>null},accounts,now:()=>at});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 shared.afterRender();await settle();assert.equal(calls,1);assert.match(pin.innerHTML,/My cached pin/);assert.equal(pin.hidden,false);
 at+=31000;fail=true;poll();await settle();assert.equal(calls,2);assert.match(pin.innerHTML,/My cached pin/);assert.match(pin.innerHTML,/Shared updates paused/);assert.equal(pin.hidden,false);
 for(let n=0;n<20;n++){at+=12000;poll();await settle();shared.afterRender();await settle();}
 assert.equal(calls,2);assert.match(pin.innerHTML,/My cached pin/);
 // An unrelated account gets no stale title or inherited retry state.
 accounts.user={id:'account-B'};fail=false;shared.afterRender();await settle();
 assert.equal(calls,3);assert.doesNotMatch(pin.innerHTML,/My cached pin/);assert.match(pin.innerHTML,/Other owner pin/);
});
