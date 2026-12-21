import test from 'node:test';
import assert from 'node:assert/strict';
import {createSync,cloudContent,acknowledgedBaseSeal,reusableAcknowledgedBase} from '../account-sync.js';
const empty=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
const identity='synthetic-account-a';
const key='day:2026-12-21:intention';
const base=()=>cloudContent({...empty(),entries:{[key]:'old','note:large':'x'.repeat(1_000_000)}});
const seal=async(data,revision=1,id=identity)=>({base:structuredClone(data),revision,baseSeal:await acknowledgedBaseSeal(id,revision,data)});
test('verified local base is bound to its account, revision and complete data',async()=>{
 const c=await seal(base());assert(await reusableAcknowledgedBase(identity,c));
 assert(!await reusableAcknowledgedBase('account-b',c));
 assert(!await reusableAcknowledgedBase(identity,{...c,revision:2}));
 assert(!await reusableAcknowledgedBase(identity,{...c,partialTaskBase:[{id:'pending'}]}));
 c.base.entries[key]='corrupt';assert(!await reusableAcknowledgedBase(identity,c));
});
test('cold reopen uses only metadata; corrupt, legacy and explicit refresh use full snapshot, offline draft preserved',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  let row={data:base(),revision:1,last_request:'initial'},calls=[],download=0;
  const client={from:()=>({select:columns=>({limit:async()=>{calls.push(columns);const data=[Object.fromEntries(columns.split(',').map(k=>[k,structuredClone(row[k])]))];download+=Buffer.byteLength(JSON.stringify(data));return {data};}})}),rpc:async(name,args)=>{
   calls.push(name);
   if(name==='read_learning_changes')return {data:{base_revision:1,revision:2,changes:{[key]:'remote'}}};
   if(name==='patch_learning_records'){row={data:{...row.data,entries:{...row.data.entries,...args.p_changes}},revision:row.revision+1,last_request:args.p_request_id};return {data:{revision:row.revision}};}
   if(name==='save_notebook'){row={data:structuredClone(args.p_data),revision:row.revision+1,last_request:args.p_request_id};return {data:{revision:row.revision}};}
   throw Error('unexpected '+name);
  }};
  function device(input,id=identity){
   let state=structuredClone(input),conflicts=[];
   const engine=createSync({client,cacheIdentity:id,getState:()=>state,empty,setCloud:m=>state._cloud=m,apply:(d,m)=>state={...d,_cloud:m},persist:async()=>{},status:()=>{},conflict:r=>conflicts=r.conflicts});
   return {engine,get state(){return state;},get conflicts(){return conflicts;}};
  }
  // A legacy copy gets a seal only after a validated full server response.
  let d=device({...row.data,_cloud:{revision:1,base:base()}});await d.engine.sync();
  assert(calls.includes('data,revision'));assert(await reusableAcknowledgedBase(identity,d.state._cloud));
  const snapshot=structuredClone(d.state),fullBytes=download;
  calls=[];download=0;d=device(snapshot);await d.engine.sync();
  assert.deepEqual(calls,['revision']);assert.equal(d.engine.usage.reopenReuse,1);assert(download<50);
  console.log('Cold reopen: '+fullBytes+' bytes before, '+download+' bytes after.');
  calls=[];await d.engine.sync({force:true});assert.deepEqual(calls,['data,revision']);
  const corrupt=structuredClone(snapshot);corrupt._cloud.base.entries[key]='bad';
  calls=[];d=device(corrupt);await d.engine.sync();assert(calls.includes('data,revision'));assert.equal(d.state.entries[key],'old');assert(await reusableAcknowledgedBase(identity,d.state._cloud));
  calls=[];d=device(snapshot,'other-account');await d.engine.sync();assert(calls.includes('data,revision'));
  // A different device changed one record. Reopen obtains the journal only.
  row.data.entries[key]='remote';row.revision=2;
  calls=[];d=device(snapshot);await d.engine.sync();assert.deepEqual(calls,['revision','read_learning_changes']);assert.equal(d.state.entries[key],'remote');
  // Reopen while offline keeps the locally edited unsent value.
  const pending=structuredClone(d.state);pending.entries['note:private']='offline edit';
  globalThis.navigator.onLine=false;calls=[];d=device(pending);await d.engine.sync();assert.deepEqual(calls,[]);assert.equal(d.state.entries['note:private'],'offline edit');
  globalThis.navigator.onLine=true;await d.engine.sync();assert(calls.includes('patch_learning_records'));assert(!calls.includes('data,revision'));assert.equal(row.data.entries['note:private'],'offline edit');assert(await reusableAcknowledgedBase(identity,d.state._cloud));
 }finally{delete globalThis.navigator;}
});
