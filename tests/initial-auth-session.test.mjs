import test from 'node:test';
import assert from 'node:assert/strict';
import {initialNotebookSession,localUserAfterAuthOutage} from '../google-session.js';
const A='00000000-0000-4000-8000-000000000041',B='00000000-0000-4000-8000-000000000042';
const prior={access_token:'fixture-access',refresh_token:'fixture-refresh',user:{id:A}};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {resolve,promise};};
test('slow expired session selects only stable cached local identity without waiting for provider retries',async()=>{
 const d=deferred();
 const initial=await initialNotebookSession({getSession:()=>d.promise,readStored:()=>prior,deadlineMs:5});
 assert.equal(initial.result.error.status,503);assert.equal(localUserAfterAuthOutage({error:initial.result.error,before:initial.before,after:prior}).id,A);
 assert.ok(initial.pending);d.resolve({error:{status:503},data:{session:null}});
 assert.equal((await initial.pending).error.status,503);
});
test('fast successful and definitive invalid sessions are not replaced by local timeout',async()=>{
 for(const result of [{data:{session:prior},error:null},{data:{session:null},error:{status:401}}]){
  const initial=await initialNotebookSession({getSession:async()=>result,readStored:()=>prior,deadlineMs:50});
  assert.equal(initial.result,result);assert.equal(initial.pending,undefined);
 }
});
test('callback, missing credentials and changed account never fast-open a stale identity',async()=>{
 for(const [before,after,allow] of [[prior,prior,false],[null,null,true],[prior,{...prior,user:{id:B}},true],[prior,{...prior,refresh_token:'rotated'},true]]){
  let state=before;const d=deferred();let finished=false;
  const task=initialNotebookSession({getSession:()=>{state=after;return d.promise},readStored:()=>state,before,allowLocalFallback:allow,deadlineMs:5}).then(x=>{finished=true;return x});
  await new Promise(r=>setTimeout(r,15));assert.equal(finished,false);
  const result={data:{session:after},error:null};d.resolve(result);
  const x=await task;assert.equal(x.result,result);assert.equal(x.pending,undefined);
 }
});
