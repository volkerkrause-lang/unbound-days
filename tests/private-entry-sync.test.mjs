import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createSync,notebookEntryPatch,reconstructNotebookEntryDelta,reconstructLearningDelta,reconcile,cloudContent} from '../account-sync.js';
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const empty=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
const day='day:2026-12-21:intention',diy='diy-workshop:measure:read',savings='savings:shortlist:test',meal='meal-planner:data',form='form:example:custom:foo',note='note:abc';
const card='learning:card:card';
const baseline=()=>({...empty(),entries:{[note]:'x'.repeat(1_000_000),[day]:'old',[diy]:'no',[savings]:'no',[meal]:'{"recipes":[],"meals":[]}',[form]:'old',[card]:{id:'card',deck:'deck',sides:['old','answer']}}});
test('only known string namespaces and valid flashcard records use private incremental transport',()=>{
 const old=baseline(),next=structuredClone(old);
 Object.assign(next.entries,{[day]:'morning',[diy]:'yes',[savings]:'yes',[meal]:'{"recipes":[{"id":"test"}],"meals":[]}',[form]:'new'});
 const patch=notebookEntryPatch(old,next);assert.equal(Object.keys(patch).length,5);
 const d=reconstructNotebookEntryDelta(old,1,2,{base_revision:1,revision:2,changes:patch});
 assert.deepEqual(d.data.entries,next.entries);
 assert.equal(reconstructLearningDelta(old,1,2,{base_revision:1,revision:2,changes:patch}),null);
 for(const change of [{'unknown:thing':'x'}, {[day]:null}, {[form]:{}}, {[card]:{id:'wrong',deck:'deck',sides:['bad']}}]){
  assert.equal(notebookEntryPatch(old,{...next,entries:{...next.entries,...change}}),null);
 }
 delete next.entries[day];assert.equal(notebookEntryPatch(old,next),null);
 assert.equal(notebookEntryPatch(old,{...old,tasks:[{id:'new'}]}),null);
});
test('transaction, sync, revision gap, old server fallback, conflicts and account isolation',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 const db=new PGlite();
 try{
  await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
  const migrate=async f=>db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
  await migrate('202610140001_accounts.sql');await migrate('202612210001_learning_incremental_sync.sql');
  await db.query('insert into auth.users values($1),($2)',[A,B]);await db.exec('set role authenticated');
  const who=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await who(A);
  const save=async (data,rev,id=crypto.randomUUID())=>(await db.query('select public.save_notebook($1::jsonb,$2,$3,null) saved',[JSON.stringify(data),rev,id])).rows[0].saved;
  const patch=async (changes,rev,id=crypto.randomUUID())=>(await db.query('select public.patch_learning_records($1::jsonb,$2,$3) saved',[JSON.stringify(changes),rev,id])).rows[0].saved;
  const read=async rev=>(await db.query('select public.read_learning_changes($1) changes',[rev])).rows[0].changes;
  await save(cloudContent(baseline()),0);
  const calls=[];
  const client={from:()=>({select:cols=>({limit:async()=>{calls.push({name:cols});return {data:(await db.query('select '+cols+' from public.notebooks')).rows};}})}),rpc:async(name,a)=>{
   calls.push({name,bytes:Buffer.byteLength(JSON.stringify(a))});
   try{if(name==='patch_learning_records')return {data:await patch(a.p_changes,a.p_expected_revision,a.p_request_id)};
    if(name==='read_learning_changes')return {data:await read(a.p_base_revision)};
    if(name==='save_notebook')return {data:await save(a.p_data,a.p_expected_revision,a.p_request_id)};
    throw Error('unexpected rpc');
   }catch(e){return {error:e};}
  }};
  function device(){let state=empty(),conflicts=[];const eng=createSync({client,getState:()=>state,empty,setCloud:m=>state._cloud=m,apply:(d,m)=>state={...d,_cloud:m},persist:async()=>{},status:()=>{},conflict:c=>conflicts=c.conflicts});return {eng,get state(){return state;},get conflicts(){return conflicts;}};}
  const legacy=device();await legacy.eng.sync();legacy.state.entries[day]='old server safe';calls.length=0;await legacy.eng.sync();
  assert.deepEqual(calls.filter(c=>c.name.includes('notebook')||c.name==='patch_learning_records').map(c=>c.name),['patch_learning_records','save_notebook']);
  await db.exec('reset role');await migrate('202612210002_extend_private_entry_sync.sql');await db.exec('set role authenticated');await who(A);
  const desktop=device(),phone=device();await desktop.eng.sync();await phone.eng.sync();
  const before=desktop.state._cloud.revision,request=crypto.randomUUID();
  assert.deepEqual(await patch({[diy]:'yes'},before,request),{revision:before+1});
  assert.deepEqual(await patch({[diy]:'yes'},before,request),{revision:before+1});
  assert.equal((await read(before)).changes[diy],'yes');
  await who(B);assert.equal(await read(before),null);await assert.rejects(patch({[diy]:'yes'},before),/revision_conflict/);await who(A);
  await assert.rejects(patch({[form]:null},before+1),/invalid_learning_patch/);
  await assert.rejects(patch({'arbitrary:string':'bad'},before+1),/invalid_learning_patch/);
  await desktop.eng.sync();await phone.eng.sync();
  desktop.state.entries[day]='new intention';desktop.state.entries[savings]='yes';desktop.state.entries[meal]='{"recipes":[{"id":"one"}],"meals":[]}';
  calls.length=0;const uploadBefore=desktop.eng.usage.uploadBytes,downloadBefore=phone.eng.usage.downloadBytes;
  await desktop.eng.sync();assert(!calls.some(c=>c.name==='save_notebook'));const wire=calls.find(c=>c.name==='patch_learning_records');assert(wire.bytes<1000);
  await phone.eng.sync();assert(!calls.some(c=>c.name==='data,revision'));assert.equal(phone.state.entries[day],'new intention');assert.equal(phone.state.entries[meal],desktop.state.entries[meal]);assert.equal(phone.state.entries[note],baseline().entries[note]);
  console.log('Mixed notebook delta: '+(desktop.eng.usage.uploadBytes-uploadBefore)+' bytes uploaded, '+(phone.eng.usage.downloadBytes-downloadBefore)+' bytes downloaded vs 1MB untouched note');
  // Independent offline edits merge; same-field edits require user review.
  globalThis.navigator.onLine=false;phone.state.entries[form]='offline form';await phone.eng.sync();globalThis.navigator.onLine=true;
  desktop.state.entries[day]='desktop';await desktop.eng.sync();await phone.eng.sync();await desktop.eng.sync();assert.equal(desktop.state.entries[form],'offline form');
  phone.state.entries[day]='phone';desktop.state.entries[day]='desktop two';await desktop.eng.sync();await phone.eng.sync();assert(phone.conflicts.some(c=>c.path[1]===day));
  const row=(await db.query('select data,revision from public.notebooks')).rows[0];delete row.data.entries[form];await save(row.data,row.revision);assert.equal(await read(row.revision),null);
  await db.exec('reset role;set role anon');await assert.rejects(db.query('select public.read_learning_changes(1)'),/permission denied/);
 }finally{await db.close();delete globalThis.navigator;}
});
