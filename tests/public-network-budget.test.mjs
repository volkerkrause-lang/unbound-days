import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet} from '../functions/api/link-preview.js';
import {onRequestPost} from '../functions/api/recipe-import.js';
const address='https://93.184.216.34/synthetic-recipe';
const recipeHtml='<title>Synthetic soup</title><script type="application/ld+json">{"@type":"Recipe","name":"Synthetic soup","recipeIngredient":["water"]}</script>';
const preview=i=>new Request('https://ringbound.example/api/link-preview?url='+encodeURIComponent(address),{headers:{'Sec-Fetch-Site':'same-origin','CF-Connecting-IP':'192.0.2.'+i}});
const recipe=(i,headers={})=>new Request('https://ringbound.example/api/recipe-import',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'198.51.100.'+i,...headers},body:JSON.stringify({url:address})});
test('third-party pages cannot spend recipe import resources via a cross-site simple POST',async t=>{
 const original=globalThis.fetch;let calls=0;t.after(()=>globalThis.fetch=original);
 globalThis.fetch=async()=>{calls++;return new Response(recipeHtml,{headers:{'Content-Type':'text/html'}})};
 const denied=await onRequestPost({request:recipe(51,{'Content-Type':'text/plain',Origin:'https://external.example','Sec-Fetch-Site':'cross-site'})});
 assert.equal(denied.status,403);assert.equal(calls,0);
 const normal=await onRequestPost({request:recipe(52,{Origin:'https://ringbound.example','Sec-Fetch-Site':'same-origin'})});
 assert.equal(normal.status,200);assert.equal(calls,1);
});
test('a mix of rotating preview and recipe clients cannot exceed shared in-flight network work budget',async t=>{
 const original=globalThis.fetch;let starts=0,release;t.after(()=>globalThis.fetch=original);
 const gate=new Promise(r=>release=r);
 globalThis.fetch=async()=>{starts++;await gate;return new Response(recipeHtml,{headers:{'Content-Type':'text/html'}})};
 const pending=Array.from({length:16},(_,i)=>i%2?onRequestGet({request:preview(i+1)}):onRequestPost({request:recipe(i+1)}));
 try{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));assert.ok(starts<=12,'Bound the combined network work before external fetch');}
 finally{release();}
 const results=await Promise.all(pending);
 assert.equal(results.filter(r=>r.status===200).length,12);
 assert.equal(results.filter(r=>r.status===429).length,4);
 const valid=await onRequestGet({request:preview(60)});assert.equal(valid.status,200,'Slots released after successful requests');
});

test('resource budget limits rotating aggregate volume and releases each slot only once',async()=>{
 const {createExternalFetchBudget,edgeClientKey,sameSiteAction}=await import('../functions/lib/bounded-rate-limiter.js');
 let time=0;const acquire=createExternalFetchBudget({totalLimit:3,maxConcurrent:2,windowMs:60000,now:()=>time});
 const first=acquire(),second=acquire();assert.ok(first.release&&second.release);
 assert.deepEqual(acquire(),{retryAfter:1});
 first.release();first.release();const third=acquire();assert.ok(third.release);
 assert.deepEqual(acquire(),{retryAfter:1});
 second.release();third.release();assert.deepEqual(acquire(),{retryAfter:60});
 time=60000;assert.ok(acquire().release);
 assert.equal(edgeClientKey(new Request('https://ringbound.example/',{headers:{'CF-Connecting-IP':'untrusted-synthetic-key'}})),'unknown-client');
 assert.equal(edgeClientKey(new Request('https://ringbound.example/',{headers:{'CF-Connecting-IP':'192.0.2.45'}})),'192.0.2.45');
 assert.equal(sameSiteAction(new Request('https://ringbound.example/',{headers:{'Sec-Fetch-Site':'same-site'}})),false);
});
