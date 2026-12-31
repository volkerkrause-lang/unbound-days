import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnerProgress,validateProgress} from '../functions/api/owner-progress.js';
import {progressCounts,createOwnerProgressView,adminCounts,serviceStatusExplanation} from '../owner-progress.js';
const origin='https://unbound-development.pages.dev';
const sample={schema:1,updatedAt:'2026-12-29T12:00:00Z',version:'0.4.465',tests:860,items:[{id:'one',category:'Security',title:'Synthetic test passed',status:'passed'},{id:'two',category:'Security',title:'Real account test',status:'blocked'},{id:'three',category:'Devices',title:'Phone',status:'pending'},{id:'four',category:'Devices',title:'Browser test',status:'testing'}]};
const clientId='test-ringbound.apps.googleusercontent.com';
function fixture(identity={email:'owner@example.test',email_verified:true,sub:'synthetic-owner'},claims={aud:clientId,sub:'synthetic-owner',expires_in:'3600'}){
 let reads=0,google=0;
 const env={RINGBOUND_OWNER_PROGRESS_ENABLED:'true',RINGBOUND_OWNER_EMAIL:'owner@example.test',RINGBOUND_OWNER_GOOGLE_SUB:'synthetic-owner',RINGBOUND_OWNER_GOOGLE_CLIENT_IDS:clientId,RINGBOUND_AUDIO:{get:async key=>{reads++;assert.equal(key,'owner-private/launch-progress-v1.json');return {size:200,json:async()=>sample};}}};
 const run=createOwnerProgress({fetcher:async (url,options)=>{google++;assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');if(url==='https://www.googleapis.com/oauth2/v3/userinfo'){assert.equal(options.headers.Authorization,'Bearer example-test-token');return Response.json(identity);}assert.equal(url,'https://oauth2.googleapis.com/tokeninfo');assert.equal(options.method,'POST');assert.equal(options.body.get('access_token'),'example-test-token');return Response.json(claims);}});
 return {env,run,reads:()=>reads,google:()=>google};
}
const req=(opts={})=>new Request(opts.url||origin+'/api/owner-progress',{method:opts.method||'POST',headers:{Origin:opts.origin||origin,'Sec-Fetch-Site':opts.site||'same-origin',...(opts.noToken?{}:{Authorization:'Bearer example-test-token'})}});
test('only verified owner receives the private ledger and response cannot cache',async()=>{
 const f=fixture();const r=await f.run({request:req(),env:f.env});assert.equal(r.status,200);assert.match(r.headers.get('Cache-Control'),/private, no-store/);const result=await r.json();assert.equal(result.available,true);assert.equal(result.items.length,4);assert.equal(f.reads(),1);assert.equal(f.google(),2);
});
test('non-owner, unverified identity, mismatch and missing token are denied before reading bucket',async()=>{
 for(const id of [{email:'other@example.test',email_verified:true,sub:'other'},{email:'owner@example.test',email_verified:false,sub:'synthetic-owner'},{email:'owner@example.test',email_verified:true,sub:'wrong'}]){const f=fixture(id);const r=await f.run({request:req(),env:f.env});assert.equal(r.status,404);assert.equal(f.reads(),0);assert.deepEqual(await r.json(),{});}
 const f=fixture();assert.equal((await f.run({request:req({noToken:true}),env:f.env})).status,404);assert.equal(f.google(),0);
});
test('production, alternate host, cross-origin, GET, disabled configuration and query parameters fail closed',async()=>{
 for(const options of [{url:'https://ringbound.example/api/owner-progress'},{url:origin+'/api/owner-progress?x=1'},{origin:'https://evil.example'},{site:'cross-site'},{method:'GET'}]){const f=fixture();const r=await f.run({request:req(options),env:f.env});assert.ok([404,405].includes(r.status));assert.equal(f.google(),0);assert.equal(f.reads(),0);}
 const f=fixture();delete f.env.RINGBOUND_OWNER_EMAIL;assert.equal((await f.run({request:req(),env:f.env})).status,404);assert.equal(f.google(),0);
});
test('owner can see unavailable state for missing ledger; invalid records never returned',async()=>{
 const f=fixture();f.env.RINGBOUND_AUDIO={get:async()=>null};const r=await f.run({request:req(),env:f.env});assert.equal(r.status,503);assert.equal((await r.json()).available,true);
 assert.equal(validateProgress({...sample,items:[sample.items[0],sample.items[0]]}),null);assert.equal(validateProgress({...sample,items:[{...sample.items[0],status:'unverified'}]}),null);
});
test('percent reflects only passed checklist items and dynamic total',()=>{
 assert.deepEqual(progressCounts(sample.items),{passed:1,testing:1,pending:1,blocked:1,total:4,percent:25});assert.equal(progressCounts([...sample.items,{status:'passed'}]).percent,40);assert.equal(progressCounts([]).percent,0);
});
test('a stale authorization response never reveals icon after account changes',async()=>{
 let active='account-a',finish;const button={hidden:true};const pending=new Promise(resolve=>{finish=resolve;});
 const view=createOwnerProgressView({request:()=>pending,active:()=>active,open:()=>{},isOpen:()=>false,close:()=>{},findButton:()=>button});
 const first=view.check();active='account-b';view.hide();finish({available:true,...sample});await first;assert.equal(button.hidden,true);
});
test('only a successful server response reveals icon; hiding removes authorization',async()=>{
 let active='account-a';const button={hidden:true};let requestResult={available:true,...sample};
 const view=createOwnerProgressView({request:async()=>requestResult,active:()=>active,open:()=>{},isOpen:()=>false,close:()=>{},findButton:()=>button});
 await view.check();assert.equal(button.hidden,false);active='account-b';requestResult=null;await view.check({force:true});assert.equal(button.hidden,true);
});

test('a token issued to another OAuth client, expired or mismatched subject never grants access',async()=>{
 for(const claims of [{aud:'other.apps.googleusercontent.com',sub:'synthetic-owner',expires_in:'3600'},{aud:clientId,sub:'other',expires_in:'3600'},{aud:clientId,sub:'synthetic-owner',expires_in:'0'}]){const f=fixture(undefined,claims);assert.equal((await f.run({request:req(),env:f.env})).status,404);assert.equal(f.reads(),0);}
});

test('administrator counts never invent registered users or stale heartbeats',()=>{
 const now=Date.parse('2026-12-30T08:00:00Z'),verifiedAdminAt=new Date(now).toISOString();
 assert.deepEqual(adminCounts({verifiedAdminAt},now),{active:'1 verified admin · total unavailable',registered:'Unavailable',sessions:'Unavailable'});
 assert.deepEqual(adminCounts({verifiedAdminAt,admin:{users:{active:12,registered:28,sessions:16,heartbeatAt:'2026-12-30T07:59:00Z'}}},now),{active:12,registered:28,sessions:16});
 assert.equal(adminCounts({verifiedAdminAt,admin:{users:{active:12,registered:28,sessions:16,heartbeatAt:'2026-12-30T07:50:00Z'}}},now).active,'1 verified admin · total unavailable');
 assert.equal(adminCounts({verifiedAdminAt:'2026-12-30T07:50:00Z'},now).active,'Unavailable');
});
test('admin aggregate schema accepts only known metrics and bounded message data',()=>{
 const admin={schema:1,updatedAt:'2026-12-30T08:00:00Z',services:Object.fromEntries(['r2','d1','supabase','github'].map(k=>[k,{status:'unavailable',asOf:null,metrics:{unexpected:'discard me'}}])),costs:{estimated:null},messages:[],users:{active:null,registered:null,sessions:null,heartbeatAt:null}};
 const good=validateProgress({...sample,admin});assert.ok(good.admin);assert.equal(good.admin.services.r2.metrics.unexpected,undefined);assert.equal(good.admin.costs.estimated,null);
 assert.equal(validateProgress({...sample,admin:{...admin,users:{active:1,heartbeatAt:null}}}),null);
 assert.equal(validateProgress({...sample,admin:{...admin,messages:[{id:'bad',title:'Test',service:'github',time:admin.updatedAt,severity:'urgent',explanation:'Synthetic'}]}}),null);
 assert.equal(validateProgress({...sample,admin:{...admin,services:{...admin.services,r2:{status:'healthy',asOf:admin.updatedAt,metrics:{storage:'x'.repeat(181)}}}}}),null);
});

test('Watch explains unverified D1 and GitHub billing without implying overage',()=>{
 const d1=serviceStatusExplanation('d1',{status:'watch',metrics:{database:'69.6 KB',databaseLimit:'Unavailable'}});
 assert.match(d1,/storage usage is measured/);assert.match(d1,/does not confirm an overage/);
 const gh=serviceStatusExplanation('github',{status:'watch',metrics:{repository:'Public',artifacts:'62 GB',overage:'Unavailable'}});
 assert.match(gh,/build artifacts and cache/);assert.match(gh,/does not confirm an extra charge/);
 assert.match(serviceStatusExplanation('d1',{status:'healthy'},true),/out of date/);
 assert.equal(serviceStatusExplanation('d1',{status:'healthy'},false),'');
 assert.match(serviceStatusExplanation('d1',undefined),/unavailable/);
 assert.doesNotMatch(serviceStatusExplanation('d1',{status:'watch',metrics:{databaseLimit:'500 MB',accountLimit:'5 GB',overage:'None'}}),/not verified/);
});
