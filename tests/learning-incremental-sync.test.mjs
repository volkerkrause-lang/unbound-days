import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createSync,learningPatch,reconstructLearningDelta,reconcile} from '../account-sync.js';
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const empty=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
const key=id=>'learning:card:'+id;
const card=(id,front)=>({id,deck:'deck',sides:[front,'answer']});
const base=()=>({...empty(),entries:{'learning:deck:deck':{id:'deck',title:'Synthetic deck'},[key('a')]:card('a','old a'),[key('b')]:card('b','old b'),note:'x'.repeat(1_000_000)}});
test('patch is scoped to structured flashcards and refuses mixed edits, physical deletion and malformed data',()=>{
 const old=base(),next=structuredClone(old);next.entries[key('a')]=card('a','new a');
 assert.deepEqual(learningPatch(old,next),{[key('a')]:card('a','new a')});
 assert.equal(learningPatch(old,{...next,tasks:[{id:'another'}]}),null);
 next.entries.note='unrelated';assert.equal(learningPatch(old,next),null);
 next.entries.note=old.entries.note;delete next.entries[key('b')];assert.equal(learningPatch(old,next),null);
 const r=reconstructLearningDelta(old,1,3,{base_revision:1,revision:3,changes:{[key('a')]:card('a','new a')}});
 assert.equal(r.data.entries.note,old.entries.note);assert.equal(r.revision,3);assert.equal(r.data.entries[key('a')].sides[0],'new a');
 assert.equal(reconstructLearningDelta(old,1,3,{base_revision:1,revision:2,changes:{[key('a')]:card('a','new a')}}),null);
 assert.equal(reconstructLearningDelta(old,1,3,{base_revision:1,revision:3,changes:{note:'other'}}),null);
});
test('concurrent deletion and edits require review; no card is silently resurrected',()=>{
 const old=base(),local=structuredClone(old),remote=structuredClone(old);
 local.entries[key('a')]=card('a','offline edit');remote.entries[key('a')].deleted=true;
 const merged=reconcile({...local,_cloud:{base:old,revision:1}},{data:remote,revision:2},empty());
 assert.deepEqual(merged.conflicts.map(c=>c.path),[['entries',key('a')]]);
 assert.equal(merged.conflicts[0].remote.deleted,true);assert.equal(merged.conflicts[0].local.sides[0],'offline edit');
});
test('real SQL migration: isolated accounts, atomic receipt, two devices, old-version gap, deletion, retry',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 const db=new PGlite();
 try{
  await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
  for(const f of ['202610140001_accounts.sql','202612210001_learning_incremental_sync.sql'])await db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
  await db.query('insert into auth.users values($1),($2)',[A,B]);
  await db.exec('set role authenticated');
  const selectUser=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  await selectUser(A);
  const save=async (data,rev,id=crypto.randomUUID())=>(await db.query('select public.save_notebook($1::jsonb,$2,$3,null) saved',[JSON.stringify(data),rev,id])).rows[0].saved;
  const patch=async (changes,rev,id)=>(await db.query('select public.patch_learning_records($1::jsonb,$2,$3) saved',[JSON.stringify(changes),rev,id])).rows[0].saved;
  const read=async rev=>(await db.query('select public.read_learning_changes($1) changes',[rev])).rows[0].changes;
  await save(base(),0);
  const request=crypto.randomUUID(),changed={[key('a')]:card('a','new a')};
  assert.deepEqual(await patch(changed,1,request),{revision:2});
  assert.deepEqual(await patch(changed,1,request),{revision:2});
  assert.equal((await db.query('select revision,last_request from public.notebooks')).rows[0].last_request,request);
  assert.deepEqual(await read(1),{base_revision:1,revision:2,changes:changed});
  await assert.rejects(patch({'not-a-card':'bad'},2,crypto.randomUUID()),/invalid_learning_patch/);
  await assert.rejects(patch({[key('a')]:{...card('b','wrong')}},2,crypto.randomUUID()),/invalid_learning_patch/);
  await assert.rejects(patch({[key('a')]:null},2,crypto.randomUUID()),/invalid_learning_patch/);
  await assert.rejects(patch(changed,1,crypto.randomUUID()),/revision_conflict/);
  await assert.rejects(db.query('select * from public.notebook_learning_changes'),/permission denied/);
  await selectUser(B);assert.equal(await read(1),null);
  await assert.rejects(patch(changed,2,crypto.randomUUID()),/revision_conflict/);
  await selectUser(A);
  let offline=false;const calls=[];
  const client={from:()=>({select:columns=>({limit:async()=>{calls.push(columns);return {data:(await db.query('select '+columns+' from public.notebooks')).rows};}})}),rpc:async(name,a)=>{
   calls.push(name);
   if(offline)return {error:Error('offline network')};
   try{if(name==='patch_learning_records')return {data:await patch(a.p_changes,a.p_expected_revision,a.p_request_id)};
    if(name==='read_learning_changes')return {data:await read(a.p_base_revision)};
    if(name==='save_notebook')return {data:await save(a.p_data,a.p_expected_revision,a.p_request_id)};
    throw Error('unexpected rpc');
   }catch(e){return {error:e};}
  }};
  let syncNow=1700000000000;
  function device(){
   let state=empty(),conflicts=[];
   const eng=createSync({client,now:()=>syncNow,getState:()=>state,empty,setCloud:m=>state._cloud=m,apply:(d,m)=>state={...d,_cloud:m},persist:async()=>{},status:()=>{},conflict:c=>conflicts=c.conflicts});
   return {eng,get state(){return state;},get conflicts(){return conflicts;}};
  }
  const d1=device(),d2=device();await d1.eng.sync();await d2.eng.sync();
  calls.length=0;d1.state.entries[key('a')]=card('a','from desktop');
  assert.equal(await d1.eng.sync(),undefined);assert(calls.includes('patch_learning_records'));assert(!calls.includes('save_notebook'));
  assert(d1.eng.usage.learningWrites===1);
  calls.length=0;await d2.eng.sync();assert(calls.includes('read_learning_changes'));assert(!calls.includes('data,revision'));assert.equal(d2.state.entries[key('a')].sides[0],'from desktop');
  // Device 2 makes an offline edit; desktop deletes a different card.
  d2.state.entries[key('b')]=card('b','offline phone');offline=true;assert((await d2.eng.sync())?.error);offline=false;syncNow+=20000;
  d1.state.entries[key('a')].deleted=true;await d1.eng.sync();
  await d2.eng.sync();await d1.eng.sync();assert.equal(d1.state.entries[key('b')].sides[0],'offline phone');assert.equal(d2.state.entries[key('a')].deleted,true);
  // A legacy full save leaves a journal gap: old/new client compatibility.
  const row=(await db.query('select data,revision from public.notebooks')).rows[0];row.data.entries.note='old client edit';await save(row.data,row.revision);
  assert.equal(await read(row.revision),null);
  calls.length=0;await d2.eng.sync();assert(calls.includes('data,revision'));assert.equal(d2.state.entries.note,'old client edit');
  assert.equal(d2.state.entries[key('a')].deleted,true);
  // Unknown outcome sent no new RPC: don't fall back to a second write.
  const remote=(await db.query('select revision from public.notebooks')).rows[0].revision;
  d2.state.entries[key('b')]=card('b','pending');offline=true;calls.length=0;assert((await d2.eng.sync())?.error);
  assert(calls.includes('patch_learning_records'));assert(!calls.includes('save_notebook'));
  assert.equal((await db.query('select revision from public.notebooks')).rows[0].revision,remote);
  offline=false;syncNow+=20000;await d2.eng.sync();assert.equal(d2.state.entries[key('b')].sides[0],'pending');
  await db.exec('reset role;set role anon');
  await assert.rejects(db.query('select public.read_learning_changes(1)'),/permission denied/);
 }finally{await db.close();delete globalThis.navigator;}
});
test('missing server capability falls back to the old full save exactly once',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  let row={data:base(),revision:1,last_request:'initial'},state={...structuredClone(row.data),_cloud:{revision:1,base:structuredClone(row.data)}};
  const calls=[];
  const client={from:()=>({select:cols=>({limit:async()=>({data:[Object.fromEntries(cols.split(',').map(k=>[k,structuredClone(row[k])]))]})})}),rpc:async(name,args)=>{
   calls.push(name);
   if(name==='patch_learning_records')return {error:{code:'PGRST202',message:'function absent'}};
   if(name==='save_notebook'){row={data:structuredClone(args.p_data),revision:row.revision+1,last_request:args.p_request_id};return {data:{revision:row.revision}};}
   throw Error('unexpected rpc');
  }};
  const eng=createSync({client,getState:()=>state,empty,setCloud:m=>state._cloud=m,apply:(d,m)=>state={...d,_cloud:m},persist:async()=>{},status:()=>{},conflict:()=>assert.fail('unexpected conflict')});
  state.entries[key('a')]=card('a','update');
  await eng.sync();assert.deepEqual(calls,['patch_learning_records','save_notebook']);assert.equal(row.revision,2);
  calls.length=0;state.entries[key('b')]=card('b','second');await eng.sync();assert.deepEqual(calls,['save_notebook']);assert.equal(row.revision,3);
 }finally{delete globalThis.navigator;}
});
