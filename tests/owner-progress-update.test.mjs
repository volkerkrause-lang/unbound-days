import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createProgressUpdater,signedProgressBytes} from '../functions/api/owner-progress-update.js';
const target='https://unbound-development.pages.dev/api/owner-progress-update',time=Date.parse('2026-12-29T14:15:00Z');
const original={schema:1,updatedAt:'2026-12-29T14:00:00Z',version:'0.4.464',tests:848,items:[{id:'one',category:'Security',title:'Verified synthetic check',status:'pending',detail:''}]};
const newer={...original,updatedAt:'2026-12-29T14:14:00Z',items:[{...original.items[0],status:'passed'}]};
const keys=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const other=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const encoder=new TextEncoder();
function request(data=newer,{key=keys.privateKey,stamp=new Date(time).toISOString(),url=target,signature,body,headers={}}={}){
 const bytes=encoder.encode(JSON.stringify(data)),signed=sign('sha256',signedProgressBytes(stamp,bytes),{key,dsaEncoding:'ieee-p1363'}).toString('base64url');
 return new Request(url,{method:'PUT',headers:{'Content-Type':'application/json','X-Ringbound-Progress-Time':stamp,'X-Ringbound-Progress-Signature':signature??signed,...headers},body:body??bytes});
}
function fixture({missing=false,conflict=false}={}){let current=original,reads=0,writes=0,etag='old';
 const env={RINGBOUND_OWNER_PROGRESS_ENABLED:'true',RINGBOUND_OWNER_PROGRESS_WRITE_JWK:JSON.stringify(keys.publicKey.export({format:'jwk'})),RINGBOUND_AUDIO:{get:async name=>{reads++;assert.equal(name,'owner-private/launch-progress-v1.json');return missing?null:{size:200,etag,json:async()=>current};},put:async(name,value,opts)=>{writes++;assert.equal(name,'owner-private/launch-progress-v1.json');assert.equal(opts.onlyIf.etagMatches,etag);assert.equal(opts.httpMetadata.cacheControl,'private, no-store');if(conflict)return null;current=JSON.parse(value);etag='new';return {etag};}}};
 return {env,run:createProgressUpdater({now:()=>time}),read:()=>reads,write:()=>writes,current:()=>current};}
test('valid signed update alters only the fixed private object, and replay is idempotent',async()=>{const f=fixture();let r=await f.run({request:request(),env:f.env});assert.equal(r.status,200);assert.match(r.headers.get('Cache-Control'),/no-store/);assert.deepEqual(await r.json(),{updated:true,updatedAt:newer.updatedAt,passed:1,total:1});assert.equal(f.write(),1);r=await f.run({request:request(),env:f.env});assert.equal(r.status,200);assert.equal((await r.json()).updated,false);assert.equal(f.write(),1);});
test('wrong key, altered data, expired timestamp, malformed signature and cross-site request rejected before storage',async()=>{for(const req of [request(newer,{key:other.privateKey}),request(newer,{body:JSON.stringify(original)}),request(newer,{stamp:'2026-12-29T13:30:00.000Z'}),request(newer,{signature:'invalid'}),request(newer,{headers:{Origin:'https://example.test'}}),request(newer,{url:target+'?key=other'})]){const f=fixture();const r=await f.run({request:req,env:f.env});assert.equal(r.status,404);assert.equal(f.read(),0);assert.equal(f.write(),0);}});
test('older snapshot and equal timestamp with altered data never overwrite',async()=>{const f=fixture();for(const d of [{...original,updatedAt:'2026-12-29T13:59:00Z'},{...original,items:newer.items}]){assert.equal((await f.run({request:request(d),env:f.env})).status,409);assert.equal(f.write(),0);}});
test('missing object and concurrent replacement fail safely',async()=>{const f=fixture({missing:true});assert.equal((await f.run({request:request(),env:f.env})).status,409);assert.equal(f.write(),0);const g=fixture({conflict:true});assert.equal((await g.run({request:request(),env:g.env})).status,409);assert.deepEqual(g.current(),original);});
test('disabled, missing public key, overlong body, malformed signed data fail closed',async()=>{for(const setting of ['RINGBOUND_OWNER_PROGRESS_ENABLED','RINGBOUND_OWNER_PROGRESS_WRITE_JWK']){const f=fixture();delete f.env[setting];assert.equal((await f.run({request:request(),env:f.env})).status,404);assert.equal(f.read(),0);}const f=fixture();assert.equal((await f.run({request:request(newer,{body:'x'.repeat(196609)}),env:f.env})).status,404);assert.equal(f.read(),0);assert.equal((await f.run({request:request({...newer,items:[]}),env:f.env})).status,400);assert.equal(f.read(),0);});

test('signed admin observations are acknowledged and preserved across checklist-only updates',async()=>{
 const f=fixture(),admin={schema:1,updatedAt:'2026-12-29T14:10:00Z',services:Object.fromEntries(['r2','d1','supabase','github'].map(k=>[k,{status:'unavailable',asOf:null,metrics:{}}])),costs:{},messages:[],users:{}};
 let r=await f.run({request:request({...newer,admin}),env:f.env});assert.equal(r.status,200);assert.equal((await r.json()).adminUpdatedAt,admin.updatedAt);
 const later={...newer,updatedAt:'2026-12-29T14:14:30Z'};
 r=await f.run({request:request(later),env:f.env});assert.equal(r.status,200);assert.equal(f.current().admin.updatedAt,admin.updatedAt);
 r=await f.run({request:request({...later,updatedAt:'2026-12-29T14:14:40Z',admin:{...admin,updatedAt:'2026-12-29T14:09:00Z'}}),env:f.env});assert.equal(r.status,409);
});
