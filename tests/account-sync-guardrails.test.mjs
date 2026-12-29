import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudFailureKind,createSync,scopeKey} from '../account-sync.js';
const empty=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const storage=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};};
function harness({client,cacheIdentity=A,retryStorage,now,state=empty,active=()=>true}){
 let local=state(),label='';
 const engine=createSync({client,cacheIdentity,retryStorage,now,getState:()=>local,empty,active,setCloud:m=>{local._cloud=m;},apply:(data,m)=>{local={...data,_cloud:m};},persist:async()=>{},status:value=>{label=value;},conflict:()=>assert.fail('unexpected conflict')});
 return {engine,get local(){return local;},get label(){return label;}};
}
function online(t){Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});t.after(()=>delete globalThis.navigator);}
test('quota failures pause automatic checks across a reload and do not affect another account',async t=>{
 online(t);let at=1e6,reads=0,fail=true;const retryStorage=storage();
 const client={from:()=>({select:()=>({limit:async()=>{reads++;return fail?{status:402,error:{message:'Payment Required'}}:{data:[]};}})})};
 const build=(cacheIdentity=A)=>harness({client,cacheIdentity,retryStorage,now:()=>at});
 let a=build();
 assert((await a.engine.sync()).error);assert.equal(reads,1);assert.equal(a.label,'Saved locally · cloud retry needed');
 assert.equal(a.engine.retry.kind,'quota');assert.equal(a.engine.retry.until,at+300000);
 for(let n=0;n<20;n++)assert((await a.engine.sync()).paused);
 assert.equal(reads,1);assert.equal(a.engine.usage.pausedChecks,20);
 a=build();assert((await a.engine.sync()).paused);assert.equal(reads,1,'reload uses the same persisted guard');
 const b=build(B);assert((await b.engine.sync()).error);assert.equal(reads,2,'other account neither reads nor inherits the first account pause');
 at++;assert((await a.engine.sync({manual:true})).paused);
 at+=300000;assert((await a.engine.sync()).error);assert.equal(a.engine.retry.attempts,2);assert.equal(a.engine.retry.until,at+600000);
 fail=false;at+=600000;assert.equal(await a.engine.sync(),undefined);assert.equal(a.label,'New account · import or start writing');
 assert.equal(a.engine.retry,null);assert.equal(retryStorage.getItem(scopeKey(A)+'-cloud-retry-v1'),null);
 assert(retryStorage.getItem(scopeKey(B)+'-cloud-retry-v1'));
});
test('explicit manual retry is allowed after a short cooldown but honours server retry hints',async t=>{
 online(t);let at=1e6,calls=0,fail=true;
 const client={from:()=>({select:()=>({limit:async()=>{calls++;return fail?{status:429,error:{message:'Rate limit',retryAfter:'120'}}:{data:[]};}})})};
 const {engine}=harness({client,now:()=>at});
 assert((await engine.sync()).error);assert.equal(calls,1);
 at+=15000;assert((await engine.sync({manual:true})).paused);assert.equal(calls,1);
 at+=105000;fail=false;assert.equal(await engine.sync({manual:true}),undefined);assert.equal(calls,2);assert.equal(engine.retry,null);
});
test('network outage after an accepted write does not start a costly fallback full download or replay the mutation',async t=>{
 online(t);let at=1e6,remote=null,lastRequest='',reads=[],writes=0,fail=true;
 const client={from:()=>({select:columns=>({limit:async()=>{reads.push(columns);if(columns==='revision,last_request'&&fail)return {status:503,error:{message:'Service unavailable'}};return {data:remote?[columns==='revision,last_request'?{revision:remote.revision,last_request:lastRequest}:columns==='revision'?[{revision:remote.revision}][0]:remote]:[]};}})}),rpc:async(name,args)=>{writes++;lastRequest=args.p_request_id;remote={revision:1,data:args.p_data};return {data:{revision:1}};}};
 const d=harness({client,now:()=>at,state:()=>({...empty(),entries:{draft:'local'}})});
 const result=await d.engine.sync();assert(result.error);assert.deepEqual(reads,['data,revision','revision,last_request']);assert.equal(writes,1);
 assert.equal(d.local.entries.draft,'local');assert.equal(d.local._cloud.revision,0,'do not claim unverified write');
 assert((await d.engine.sync()).paused);
 at+=20000;fail=false;await d.engine.sync();assert.equal(d.local._cloud.revision,1);assert.equal(writes,1);assert.equal(d.label,'Saved to cloud');
});
test('an incremental journal outage does not fall back to a full snapshot download',async t=>{
 online(t);let at=1e6,revision=1,reads=[],rpc=0;const base=empty();
 const client={from:()=>({select:columns=>({limit:async()=>{reads.push(columns);return {data:columns==='revision'?[{revision}]:[{data:base,revision}]};}})}),rpc:async()=>{rpc++;return {status:429,error:{message:'Rate limited'}};}};
 const d=harness({client,now:()=>at,state:()=>({...base,_cloud:{base,revision:1}})});
 await d.engine.sync();reads=[];revision=2;
 assert((await d.engine.sync()).error);assert.deepEqual(reads,['revision']);assert.equal(rpc,1);assert.equal(d.engine.retry.kind,'quota');assert.equal(d.local._cloud.revision,1);
});
test('transport classification preserves normal compatibility and CAS errors',()=>{
 assert.equal(cloudFailureKind({code:'PGRST202',message:'Could not find RPC'},404),null);
 assert.equal(cloudFailureKind({code:'P0001',message:'invalid_learning_patch'},400),null);
 assert.equal(cloudFailureKind({message:'revision_conflict'},409),null);
 assert.equal(cloudFailureKind({message:'quota exceeded'},403),'quota');
 assert.equal(cloudFailureKind({message:'JWT expired',code:'PGRST301'},401),'access');
 assert.equal(cloudFailureKind(new TypeError('Failed to fetch')),'network');
});

test('supported SDK query builders disable their internal retry loop',async t=>{
 online(t);let attempts=0;
 const client={from:()=>({select:()=>({limit:()=>({retry:enabled=>{assert.equal(enabled,false);attempts++;return Promise.resolve({status:503,error:{message:'Unavailable'}});}})})})};
 const {engine}=harness({client,now:()=>1e6});
 assert((await engine.sync()).error);assert((await engine.sync()).paused);assert.equal(attempts,1);
});


test('a request interrupted by device offline does not delay the next online startup',async t=>{
 online(t);const retryStorage=storage();let reads=0,remote=null,lastRequest='',writes=0;
 const client={from:()=>({select:columns=>({limit:async()=>{
  reads++;if(reads===1){globalThis.navigator.onLine=false;return {status:0,error:{message:'Failed to fetch'}};}
  return {data:remote?[columns==='revision,last_request'?{revision:remote.revision,last_request:lastRequest}:remote]:[]};
 }})}),rpc:async(name,args)=>{writes++;lastRequest=args.p_request_id;remote={revision:1,data:args.p_data};return {data:{revision:1}};}};
 const draft=()=>({...empty(),entries:{'day:2026-12-29:priority:1':'Synthetic offline writing'}});
 let device=harness({client,retryStorage,now:()=>1e6,state:draft});
 assert((await device.engine.sync()).error);assert.equal(device.label,'Offline – changes pending');
 assert.equal(device.engine.retry,null);assert.equal(retryStorage.getItem(scopeKey(A)+'-cloud-retry-v1'),null);
 assert.equal(device.local.entries['day:2026-12-29:priority:1'],'Synthetic offline writing');
 globalThis.navigator.onLine=true;device=harness({client,retryStorage,now:()=>1e6+1,state:draft});
 await device.engine.sync();assert.equal(device.label,'Saved to cloud');assert.equal(writes,1);
 assert.equal(remote.data.entries['day:2026-12-29:priority:1'],'Synthetic offline writing');
});
