import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {cloudContent,notebookSectionPatch,reconstructNotebookEntryDelta,reconstructNotebookSectionDelta,createSync} from '../account-sync.js';
const A='00000000-0000-4000-8000-000000003051',B='00000000-0000-4000-8000-000000003052';
const empty=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
const fixture=()=>cloudContent({...empty(),entries:{'note:large':'x'.repeat(1_000_000)},tasks:[{id:'a',title:'first'},{id:'b',title:'second'}]});
test('whole changed sections preserve exact array order, deletes, ink and linked tasks; old reader rejects markers',()=>{
 const original=fixture(),next=structuredClone(original);
 next.tasks=[{id:'b',title:'second',googleTask:{id:'provider',etag:'example'}},{id:'c',title:'new'}];
 next.events=[{id:'e',title:'meeting',date:'2026-12-21'}];next.ink={'calendar:2026-12-21':[{points:[{x:1,y:2,p:.5}]}]};next.entries['day:2026-12-21:intention']='new';
 const patch=notebookSectionPatch(original,next),payload={base_revision:1,revision:2,changes:patch};
 assert.deepEqual(Object.keys(patch).sort(),['$section:events','$section:ink','$section:tasks','day:2026-12-21:intention']);
 assert.equal(reconstructNotebookEntryDelta(original,1,2,payload),null);
 assert.deepEqual(reconstructNotebookSectionDelta(original,1,2,payload).data,next);
 assert.equal(notebookSectionPatch(original,{...next,tasks:null}),null);
 assert.equal(notebookSectionPatch(original,{...next,version:2}),null);
 delete next.entries['note:large'];assert.equal(notebookSectionPatch(original,next),null);
 assert.equal(reconstructNotebookSectionDelta(original,1,2,{...payload,changes:{'$section:version':2}}),null);
});
test('real SQL: section and record updates share an atomic journal, old clients fallback, safe conflict and account boundary',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 const db=new PGlite();
 try{
  await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
  const migrate=async f=>db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
  for(const f of ['202610140001_accounts.sql','202612210001_learning_incremental_sync.sql','202612210002_extend_private_entry_sync.sql'])await migrate(f);
  await db.query('insert into auth.users values($1),($2)',[A,B]);await db.exec('set role authenticated');
  const who=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await who(A);
  const save=async(data,rev,id=crypto.randomUUID())=>(await db.query('select public.save_notebook($1::jsonb,$2,$3,null) saved',[JSON.stringify(data),rev,id])).rows[0].saved;
  const patch=async(changes,rev,id=crypto.randomUUID())=>(await db.query('select public.patch_learning_records($1::jsonb,$2,$3) saved',[JSON.stringify(changes),rev,id])).rows[0].saved;
  const read=async rev=>(await db.query('select public.read_learning_changes($1) changes',[rev])).rows[0].changes;
  const row=async()=> (await db.query('select data,revision,last_request from public.notebooks')).rows[0];
  await save(fixture(),0);
  let calls=[];const client={from:()=>({select:columns=>({limit:async()=>{calls.push({name:columns});return {data:(await db.query('select '+columns+' from public.notebooks')).rows};}})}),rpc:async(name,a)=>{
   calls.push({name,bytes:Buffer.byteLength(JSON.stringify(a))});
   try{if(name==='patch_learning_records')return {data:await patch(a.p_changes,a.p_expected_revision,a.p_request_id)};
    if(name==='read_learning_changes')return {data:await read(a.p_base_revision)};
    if(name==='save_notebook')return {data:await save(a.p_data,a.p_expected_revision,a.p_request_id)};
    throw Error('unexpected rpc');
   }catch(e){return {error:e};}
  }};
  function device(){let state=empty(),conflicts=[];const eng=createSync({client,cacheIdentity:A,getState:()=>state,empty,setCloud:m=>state._cloud=m,apply:(d,m)=>state={...d,_cloud:m},persist:async()=>{},status:()=>{},conflict:r=>conflicts=r.conflicts});return {eng,get state(){return state;},get conflicts(){return conflicts;}};}
  const old=device();await old.eng.sync();old.state.tasks[0].title='old-server safe';calls=[];await old.eng.sync();assert.deepEqual(calls.filter(c=>c.name==='patch_learning_records'||c.name==='save_notebook').map(c=>c.name),['patch_learning_records','save_notebook']);
  await db.exec('reset role');await migrate('202612210003_extend_notebook_section_sync.sql');await db.exec('set role authenticated');await who(A);
  const d1=device(),d2=device();await d1.eng.sync();await d2.eng.sync();const rev=d1.state._cloud.revision;
  d1.state.tasks=[{id:'b',title:'second'},{id:'c',title:'third'}];d1.state.events=[{id:'e',date:'2026-12-21',title:'meeting'}];d1.state.entries['day:2026-12-21:intention']='plan';
  calls=[];let before=d1.eng.usage.uploadBytes,received=d2.eng.usage.downloadBytes;await d1.eng.sync();await d2.eng.sync();
  assert(!calls.some(c=>c.name==='data,revision'||c.name==='save_notebook'));
  assert.equal(d2.state.tasks.length,2);assert.deepEqual(d2.state.tasks,d1.state.tasks);assert.deepEqual(d2.state.events,d1.state.events);assert.equal(d2.state.entries['day:2026-12-21:intention'],'plan');assert.equal(d2.state.entries['note:large'],fixture().entries['note:large']);
  console.log('Tasks/events + entry edit: '+(d1.eng.usage.uploadBytes-before)+' bytes upload, '+(d2.eng.usage.downloadBytes-received)+' bytes received vs 1MB untouched note.');
  const delta=await read(rev);assert.equal(reconstructNotebookEntryDelta(fixture(),rev,rev+1,delta),null);
  await assert.rejects(patch({'$section:tasks':{}},rev+1),/invalid_learning_patch/);
  await assert.rejects(patch({'$section:user_id':'bad'},rev+1),/invalid_learning_patch/);
  await who(B);assert.equal(await read(rev),null);await assert.rejects(patch({'$section:tasks':[]},rev+1),/revision_conflict/);await who(A);
  // Stale writes rejected; order and deletion are exact authoritative values.
  await assert.rejects(patch({'$section:tasks':[]},rev),/revision_conflict/);
  d1.state.tasks[0].title='concurrent desktop';d2.state.tasks[0].title='offline competing';await d1.eng.sync();await d2.eng.sync();assert(d2.conflicts.some(c=>c.path[0]==='tasks'));assert.equal((await row()).data.tasks[0].title,'concurrent desktop');
  // An old full save produces a gap requiring full read, never incomplete merge.
  const r=await row();await save(r.data,r.revision);assert.equal(await read(r.revision),null);
  await db.exec('reset role;set role anon');await assert.rejects(db.query('select public.read_learning_changes(1)'),/permission denied/);
 }finally{await db.close();delete globalThis.navigator;}
});
