import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {scopeKey,reconcile,createSync,fingerprint,cloudContent,validationNotebook,notebookConflictSummary} from '../account-sync.js';
const empty=()=>({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
test('unchanged cloud notebooks with reordered JSON keys confirm saved without another write',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const local={...empty(),tasks:[{id:'task',title:'Writing',done:false}]};
  const remote={...empty(),tasks:[{done:false,title:'Writing',id:'task'}]};
  let state={...local,_cloud:{revision:1,base:structuredClone(local)}},writes=0,status='';
  const client={from:()=>({select:()=>({limit:async()=>({data:[{data:remote,revision:1}]})})}),rpc:async()=>{writes++;return {data:{revision:2}};}};
  await createSync({client,getState:()=>state,empty,apply:(data,meta)=>state={...data,_cloud:meta},persist:()=>{},status:text=>status=text,conflict:()=>assert.fail('unexpected conflict')}).sync();
  assert.equal(writes,0);assert.equal(status,'Saved to cloud');assert.equal(state.tasks[0].title,'Writing');
 }finally{delete globalThis.navigator;}
});
test('deferred cloud reconciliation refreshes the view only after local persistence',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const base=empty(),remote={...empty(),entries:{'cloud-note':'newer writing'}};
  let state={...empty(),_cloud:{revision:1,base}},persisted=false,rendered=false;
  const client={from:()=>({select:columns=>({limit:async()=>({data:columns==='revision'?[{revision:2}]:[{data:remote,revision:2}]})})})};
  await createSync({client,getState:()=>state,empty,apply:(data,meta)=>state={...data,_cloud:meta},persist:async()=>{persisted=true;},render:()=>{assert.equal(persisted,true);rendered=true;},status:()=>{},conflict:()=>assert.fail('unexpected conflict')}).sync();
  assert.equal(state.entries['cloud-note'],'newer writing');assert.equal(rendered,true);
 }finally{delete globalThis.navigator;}
});
test('a focus or press starting during persistence defers the redraw until idle',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const base=empty(),remote={...empty(),entries:{'cloud-note':'newer writing'}};
  let state={...base,_cloud:{revision:1,base}},renders=0,editing=false,reads=0;
  let release,arrived;
  const held=new Promise(resolve=>release=resolve),persistStarted=new Promise(resolve=>arrived=resolve);
  const client={from:()=>({select:()=>({limit:async()=>{reads++;return {data:[{data:remote,revision:2}]};}})})};
  const sync=createSync({client,getState:()=>state,empty,apply:(data,meta)=>state={...data,_cloud:meta},persist:async()=>{arrived();await held;},editing:()=>editing,render:()=>renders++,status:()=>{},conflict:()=>assert.fail('unexpected conflict')});
  const pending=sync.sync();await persistStarted;
  editing=true;release();await pending;
  assert.equal(state.entries['cloud-note'],'newer writing');
  assert.equal(renders,0,'persistence completion does not replace a live editor');
  sync.flushRender();assert.equal(renders,0,'a pressed control is also protected');
  editing=false;sync.flushRender();sync.flushRender();
  assert.equal(renders,1,'the view catches up exactly once when idle');
  assert.equal(reads,1,'flushing an applied change does not read the cloud again');
 }finally{delete globalThis.navigator;}
});
test('database denies cross-account access and self-appointed admin; CAS/imports stay atomic',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
 await db.exec(await readFile(new URL('../supabase/migrations/202610140001_accounts.sql',import.meta.url),'utf8'));
 await db.query('insert into auth.users values($1),($2)',[A,B]);
 await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${A}',false);`);
 assert.equal((await db.query('select * from public.profiles')).rows.length,1);
 assert.equal((await db.query('select public.has_unrestricted_access() as allowed')).rows[0].allowed,false);
 await assert.rejects(db.exec("update public.profiles set role='admin'"),/permission denied/);
 const request='10000000-0000-4000-8000-000000000001',hash='a'.repeat(64);
 const save=async(data,rev,id=request,importHash=null)=>(await db.query('select public.save_notebook($1::jsonb,$2,$3::uuid,$4) as saved',[JSON.stringify(data),rev,id,importHash])).rows[0].saved;
 assert.equal((await save(empty(),0,request,hash)).revision,1);
 assert.equal((await save(empty(),0,request,hash)).revision,1,'same request retry is idempotent');
 await assert.rejects(save(empty(),0,'10000000-0000-4000-8000-000000000002',hash),/already_imported/);
 await assert.rejects(save({...empty(),entries:{text:'wrong revision'}},0,'10000000-0000-4000-8000-000000000003'),/revision_conflict/);
 assert.deepEqual((await db.query('select data from public.notebooks')).rows[0].data.entries,{});
 await assert.rejects(db.exec('delete from public.notebooks'),/permission denied/);
 await assert.rejects(save({version:1},1),/invalid_notebook/);
 await db.exec(`reset role;update public.profiles set role='admin' where id='${B}';set role authenticated;select set_config('request.jwt.claim.sub','${B}',false);`);
 assert.equal((await db.query('select public.has_unrestricted_access() as allowed')).rows[0].allowed,true);
 assert.equal((await db.query('select * from public.notebooks')).rows.length,0,'admin cannot read another planner');
 assert.equal((await save({...empty(),entries:{mine:'B'}},0)).revision,1);
 await db.exec(`select set_config('request.jwt.claim.sub','${A}',false);`);
 assert.deepEqual((await db.query('select data from public.notebooks')).rows[0].data.entries,{});
 await db.exec(`reset role;delete from auth.users where id='${A}';`);
 assert.equal((await db.query('select * from public.notebooks where user_id=$1',[A])).rows.length,0);
 assert.equal((await db.query('select * from public.notebook_imports where user_id=$1',[A])).rows.length,0);
 await db.exec('set role anon');await assert.rejects(db.query('select public.save_notebook($1,0,$2,null)',[JSON.stringify(empty()),request]),/permission denied/);
 }finally{await db.close();}
});
test('scoped local keys preserve guest and separate accounts; export excludes internal cloud base',async()=>{
 assert.equal(scopeKey(null),'unbound-days-v1');assert.notEqual(scopeKey(A),scopeKey(B));
 const s={...empty(),_cloud:{base:{secret:'private metadata'}}};assert.equal(await fingerprint(s),await fingerprint(empty()));
});
test('offline edits merge with other-device fields; same-field changes require review',()=>{
 const base=empty(),local={...empty(),entries:{a:'local'},_cloud:{revision:1,base}},remote={revision:2,data:{...empty(),entries:{b:'remote'}}};
 const r=reconcile(local,remote,empty());assert.equal(r.conflicts.length,0);assert.deepEqual(r.data.entries,{a:'local',b:'remote'});
 const c=reconcile(local,{revision:2,data:{...empty(),entries:{a:'other'}}},empty());assert.equal(c.conflicts.length,1);assert.equal(c.data.entries.a,'local');
});
test('write failure retains draft/base and reload retries without duplicate entities',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 let state={...empty(),tasks:[{id:'task-one',title:'Pending'}]},remote=null,fail=true;
 const client={from:()=>({select:()=>({limit:async()=>({data:remote?[remote]:[],error:null})})}),rpc:async(name,args)=>{if(fail)return {error:Error('network')};remote={data:args.p_data,revision:1};return {data:{revision:1},error:null};}};
 const make=()=>createSync({client,getState:()=>state,empty,apply:(data,meta)=>state={...data,_cloud:meta},persist:()=>{},status:()=>{},conflict:()=>assert.fail('unexpected conflict')});
 await make().sync();assert.equal(state.tasks[0].title,'Pending');assert.equal(state._cloud.revision,0);
 state=JSON.parse(JSON.stringify(state));fail=false;await make().sync();assert.equal(remote.data.tasks.length,1);assert.equal(state._cloud.revision,1);
 delete globalThis.navigator;
});
test('a successful RPC without the intended persisted row is not reported as cloud-saved',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  let state={...empty(),entries:{a:'draft'}},statuses=[];
  const client={from:()=>({select:()=>({limit:async()=>({data:[],error:null})})}),rpc:async()=>({data:{revision:1},error:null})};
  const sync=createSync({client,getState:()=>state,empty,apply:(data,meta)=>state={...data,_cloud:meta},persist:()=>{},status:value=>statuses.push(value),conflict:()=>assert.fail('unexpected conflict')});
  const result=await sync.sync();assert(result?.error);assert.equal(state._cloud.revision,0);assert.equal(statuses.at(-1),'Saving failed – retry required');
 }finally{delete globalThis.navigator;}
});
test('typing during in-flight cloud write is retained and saved in next revision',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 let state={...empty(),entries:{a:'first'}},remote=null,writes=0;
 const client={from:()=>({select:()=>({limit:async()=>({data:remote?[remote]:[],error:null})})}),rpc:async(name,args)=>{writes++;if(writes===1)state.entries.b='new writing';remote={data:structuredClone(args.p_data),revision:writes};return {data:{revision:writes}};}};
 const sync=createSync({client,getState:()=>state,empty,apply:(data,meta)=>state={...data,_cloud:meta},persist:()=>{},status:()=>{},conflict:()=>assert.fail('unexpected conflict')});
 await sync.sync();assert.deepEqual(remote.data.entries,{a:'first',b:'new writing'});assert.equal(writes,2);delete globalThis.navigator;
});
test('an account switch during a cloud read never applies or writes the previous account',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 let active=true,applies=0,writes=0;
 const client={from:()=>({select:()=>({limit:async()=>{active=false;return {data:[{data:{...empty(),entries:{private:'A'}},revision:1}]};}})}),rpc:async()=>{writes++;}};
 const sync=createSync({client,getState:empty,empty,active:()=>active,apply:()=>applies++,persist:()=>{},status:()=>{},conflict:()=>{}});await sync.sync();assert.equal(applies,0);assert.equal(writes,0);delete globalThis.navigator;
});
test('fresh empty accounts remain available for explicit legacy import',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 let writes=0;
 const client={from:()=>({select:()=>({limit:async()=>({data:[]})})}),rpc:async()=>{writes++;}};
 const sync=createSync({client,getState:empty,empty,apply:()=>assert.fail('empty account should remain untouched'),persist:()=>{},status:()=>{},conflict:()=>{}});await sync.sync();assert.equal(writes,0);delete globalThis.navigator;
});

test('cloud validation restores omitted device preferences and retains task-list settings',()=>{const defaults={...empty(),settings:{favorites:[],selectedCalendars:[],ink:'#313a41',cover:0}};const content=cloudContent({...defaults,settings:{...defaults.settings,taskListOrder:['local','work']}});assert.equal(content.settings.selectedCalendars,undefined);const restored=validationNotebook(content,defaults);assert.deepEqual(restored.settings.selectedCalendars,[]);assert.deepEqual(restored.settings.taskListOrder,['local','work']);assert.equal(content.settings.selectedCalendars,undefined);});

test('task tab and scroll preferences remain device-local across legacy cloud snapshots',()=>{
 const local=empty(),remote=empty();local.settings.taskView={list:'local',scroll:900};remote.settings.taskView={list:'other',scroll:0};remote.settings.taskLists=[{id:'other',title:'Shared list'}];
 const result=reconcile(local,{data:remote,revision:1},empty());assert.deepEqual(result.conflicts,[]);assert.equal(result.data.settings.taskView,undefined);assert.equal(result.data.settings.taskLists[0].id,'other');assert.equal(local.settings.taskView.scroll,900);
});

test('unrelated cloud conflict permits only independent new dated notebook task inserts',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const original={id:'old',title:'Existing now gone',date:'2026-12-07'},trash={collection:'tasks',item:{id:'old-from-trash'}},dated=(id,extra={})=>({id,title:id,date:'2026-12-07',...extra});
  const base={...empty(),tasks:[original],entries:{note:'previous'}};
  const local={...empty(),tasks:[original,dated('one',{taskOriginDevice:'phone'}),dated('two',{listId:'local',taskOriginDevice:'phone'}),dated('google',{listId:'gt:test',taskOriginDevice:'phone'}),dated('dead',{deleted:true}),dated('archived',{archived:true}),dated('repeated'),dated('repeated'),dated('old-from-trash'),dated('linked',{ideaId:'pending'}),dated('unknown-list',{listId:'nope'})],entries:{note:'phone edit'}};
  let state={...structuredClone(local),_cloud:{revision:6801,base}},revision=6877;
  let cloud={...empty(),trash:[trash],tasks:[dated('from-cloud',{date:'2026-12-08'})],entries:{note:'desktop edit'}};
  const previous=structuredClone(cloud);let attempts=0,confirmed=0,report,statusText;
  const client={from:()=>({select:()=>({limit:async()=>({data:[{data:structuredClone(cloud),revision}]})})}),rpc:async(_,request)=>{
   assert.equal(request.p_expected_revision,revision);attempts++;
   if(attempts===1){revision++;cloud.settings={cover:19};return {error:{message:'revision_conflict'}};}
   cloud=structuredClone(request.p_data);confirmed++;return {data:{revision:++revision}};
  }};
  const engine=createSync({client,getState:()=>state,empty,setCloud:meta=>{state._cloud=meta;},apply:()=>assert.fail('No local content was replaced'),persist:async()=>{},status:s=>statusText=s,conflict:r=>report=r});
  await engine.sync();
  assert.deepEqual(cloud.tasks.map(t=>t.id),['from-cloud','one','two']);
  assert.deepEqual({...cloud,tasks:previous.tasks,settings:previous.settings},previous);
  assert.equal(cloud.settings.cover,19);
  assert.deepEqual(state.entries,{note:'phone edit'});
  assert.equal(report.conflicts.some(c=>c.path.join('/')==='entries/note'),true);
  assert.equal(statusText,'Cloud conflict · review in My Account');
  assert.equal(state._cloud.revision,6801,'do not advance the whole-notebook revision');
  assert.deepEqual(state._cloud.partialTaskBase.map(t=>t.id),['one','two']);
  await engine.sync();
  assert.equal(confirmed,1,'do not upload the same tasks twice');
  cloud.tasks=cloud.tasks.filter(t=>t.id!=='one');revision++;
  await engine.sync();
  assert.equal(confirmed,1,'do not bring back a confirmed task since removed from cloud');
 }finally{delete globalThis.navigator;}
});

test('a receiving device with a conflicting note takes new dated tasks without reviving its own deletion',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const dated=id=>({id,title:id,date:'2026-12-07',taskOriginDevice:'other-phone'});
  const base={...empty(),entries:{note:'original'}};
  const local={...empty(),entries:{note:'iPad draft'},trash:[{collection:'tasks',item:dated('deleted-on-tablet')}],_cloud:{revision:6433,base}};
  const cloud={...empty(),entries:{note:'Cloud draft'},tasks:[dated('new'),dated('deleted-on-tablet')]};
  let review,stage,editing=true,paints=0;
  const sync=createSync({
   client:{from:()=>({select:()=>({limit:async()=>({data:[{data:structuredClone(cloud),revision:6878}]})})}),rpc:()=>assert.fail('read-side repair must not write to the cloud')},
   getState:()=>local,empty,editing:()=>editing,apply:()=>assert.fail('do not replace the notebook'),
   receiveTasks:tasks=>local.tasks.push(...tasks),setCloud:metadata=>{local._cloud=metadata;},
   conflict:r=>{review=r;},status:text=>{stage=text;},persist:async()=>{},render:()=>paints++
  });
  await sync.sync();
  assert.deepEqual(local.tasks,[]);assert.equal(sync.stage,'incoming tasks waiting for editor');
  editing=false;await sync.sync();await sync.sync();
  assert.deepEqual(local.tasks,[dated('new')]);assert.equal(paints,1);
  assert.equal(local.entries.note,'iPad draft');assert.equal(local._cloud.revision,6433);
  assert.deepEqual(local._cloud.partialTaskBase,[dated('new')]);
  assert.ok(review.conflicts.some(c=>c.path.join('/')==='entries/note'));
  assert.equal(stage,'Cloud conflict · review in My Account');
 }finally{delete globalThis.navigator;}
});

test('notebook conflict summary groups fields without including values or paths',()=>{
 const report=notebookConflictSummary([
  {path:['settings','navigationOrder'],local:['form:private-id']},
  {path:['settings','plannerToolTabs','private-id'],remote:'private value'},
  {path:['entries','budget:private-reference:data','months'],local:'private balance'},
  {path:['entries','form:private-id:name'],remote:'private subject'},
  {path:['notes','private-id','title'],local:'private title'},
  {path:['__proto__','private'],local:'private value'}
 ]);
 assert.deepEqual(report,[['Budgets',1],['Forms',1],['Notebook tabs',2],['Notes',1],['Other notebook changes',1]]);
 assert.equal(JSON.stringify(report).includes('private'),false);
});

test('writing format summary omits actual notebook keys and values',async()=>{
 const {notebookEntryFormatSummary}=await import('../account-sync.js');
 assert.equal(notebookEntryFormatSummary({'note:private id':{title:'secret',private:'hidden'},'private label':123,'form:my form':'text'}),'note object (title): 1, other number: 1');
});

test('Flashcard Studio entries are valid notebook data without converting or dropping anything',async()=>{
 const {validNotebookEntry}=await import('../account-sync.js');
 const data={
  'learning:settings':{newLimit:30,lang:'en-GB'},
  'learning:deck:deck-1':{id:'deck-1',title:'Physiology',archived:true},
  'learning:card:card-1':{id:'card-1',deck:'deck-1',sides:['Question','Answer'],media:[{image:'data:image/png;base64,c2FtcGxl'}],deleted:true},
  'learning:review:review-1':{id:'review-1',card:'card-1',rating:'good',created:1680000000,version:1},
  'note:written':'An existing note'
 };
 assert.ok(Object.entries(data).every(([key,value])=>validNotebookEntry(key,value)));
 assert.deepEqual(validationNotebook({...empty(),entries:data},empty()).entries,data);
 assert.equal(validNotebookEntry('note:written',{}),false);
 assert.equal(validNotebookEntry('learning:card:incorrect-id',data['learning:card:card-1']),false);
 assert.equal(validNotebookEntry('learning:unrecognised:card-1',data['learning:card:card-1']),false);
 assert.equal(validNotebookEntry('learning:settings',[]),false);
});

test('atomic save receipt verifies exact write without downloading the notebook again',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  let remote={data:{...empty(),entries:{paper:'x'.repeat(1_000_000)}},revision:1,last_request:'initial'};
  let state={...structuredClone(remote.data),_cloud:{revision:1,base:structuredClone(remote.data)}};
  const client={from:()=>({select:columns=>({limit:async()=>({data:[columns==='revision'?{revision:remote.revision}:columns==='revision,last_request'?{revision:remote.revision,last_request:remote.last_request}:structuredClone(remote)]})})}),rpc:async(name,args)=>{
   assert.equal(args.p_expected_revision,remote.revision);
   remote={data:structuredClone(args.p_data),revision:remote.revision+1,last_request:args.p_request_id};
   return {data:{revision:remote.revision}};
  }};
  const sync=createSync({client,getState:()=>state,empty,setCloud:m=>{state._cloud=m;},apply:(data,meta)=>state={...data,_cloud:meta},persist:async()=>{},status:()=>{},conflict:()=>assert.fail('unexpected conflict')});
  await sync.sync();const before=sync.usage;
  state.entries.note='next';
  assert.equal(await sync.sync(),undefined);const after=sync.usage;
  assert.equal(state._cloud.revision,2);assert.equal(remote.data.entries.note,'next');
  assert.equal(after.notebookReads-before.notebookReads,0);
  assert.equal(after.receiptConfirmed-before.receiptConfirmed,1);
  assert.equal(after.metadataReads-before.metadataReads,1);
  assert.equal(after.writes-before.writes,1);
  assert(after.downloadBytes-before.downloadBytes<200,'only small receipt and revision responses');
  assert(after.uploadBytes-before.uploadBytes>1_000_000,'the original upload is still full');
  await sync.sync();assert.equal(sync.usage.writes,1,'unchanged poll does not upload');
 }finally{delete globalThis.navigator;}
});
test('missing or mismatched receipt falls back to comparison; another revision is never accepted',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  for(const mode of ['unsupported','mismatch','newer','corrupt','wrong-rpc-revision']){
   let remote={data:empty(),revision:1,last_request:'old'};
   let state={...empty(),entries:{note:'draft'},_cloud:{revision:1,base:empty()}},status='';
   const client={from:()=>({select:columns=>({limit:async()=>{
    if(columns==='revision,last_request'){
     if(mode==='unsupported')return {error:Error('unknown column')};
     return {data:[{revision:remote.revision,last_request:'other-request'}]};
    }
    return {data:[structuredClone(remote)]};
   }})}),rpc:async(name,args)=>{
    remote={data:structuredClone(args.p_data),revision:mode==='newer'?3:2,last_request:args.p_request_id};
    if(mode==='corrupt')remote.data.entries.note='wrong';
    return {data:{revision:mode==='wrong-rpc-revision'?3:2}};
   }};
   const sync=createSync({client,getState:()=>state,empty,setCloud:m=>{state._cloud=m;},apply:(data,meta)=>state={...data,_cloud:meta},persist:async()=>{},status:s=>status=s,conflict:()=>assert.fail('unexpected conflict')});
   const result=await sync.sync();
   assert.equal(sync.usage.receiptConfirmed,0);
   if(['unsupported','mismatch'].includes(mode)){assert.equal(result,undefined);assert.equal(state._cloud.revision,2);assert.equal(status,'Saved to cloud');assert.equal(sync.usage.notebookReads,2);}
   else{assert(result?.error);assert.equal(state._cloud.revision,1);assert.equal(state.entries.note,'draft');}
  }
 }finally{delete globalThis.navigator;}
});
test('receipt in actual database stores exact request, revision and content atomically',async()=>{
 const db=new PGlite();try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;`);
  await db.exec(await readFile(new URL('../supabase/migrations/202610140001_accounts.sql',import.meta.url),'utf8'));
  await db.query('insert into auth.users values($1),($2)',[A,B]);
  await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${A}',false);`);
  const request=crypto.randomUUID(),data={...empty(),entries:{note:'Synthetic content'}};
  const saved=(await db.query('select public.save_notebook($1::jsonb,0,$2::uuid,null) as saved',[JSON.stringify(data),request])).rows[0].saved;
  assert.deepEqual((await db.query('select revision,last_request,data from public.notebooks')).rows[0],{revision:saved.revision,last_request:request,data});
  await assert.rejects(db.exec("update public.notebooks set revision=3"),/permission denied/);
  await db.exec(`select set_config('request.jwt.claim.sub','${B}',false);`);
  assert.equal((await db.query('select revision,last_request from public.notebooks')).rows.length,0);
 }finally{await db.close();}
});

test('cloud save coalescing waits three seconds and caps continuous editing at ten seconds',async()=>{
 const {cloudSaveDelay}=await import('../account-sync.js');
 assert.equal(cloudSaveDelay(100,100),3000);
 assert.equal(cloudSaveDelay(100,8100),2000);
 assert.equal(cloudSaveDelay(100,10100),0);
 assert.equal(cloudSaveDelay(100,11100),0);
});

test('new undated shopping items sync between devices even during an unrelated notebook conflict',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const list={id:'shop',title:'Shopping List'}, base={...empty(),settings:{taskLists:[list]},entries:{note:'original'}};
  const shop=(id,extra={})=>({id,title:id,listId:'shop',date:'',done:false,...extra});
  const item=shop('new rice');
  let cloud={...structuredClone(base),entries:{note:'cloud edit'}},revision=2;
  const local={...structuredClone(base),entries:{note:'phone edit'},tasks:[item,shop('google',{googleTask:{id:'g'}}),shop('removed',{deleted:true}),shop('generic',{listId:'local'}),shop('unavailable',{listId:'missing'}),shop('duplicate'),shop('duplicate')],_cloud:{revision:1,base:structuredClone(base)}};
  let writes=0;
  const client={from:()=>({select:()=>({limit:async()=>({data:[{data:structuredClone(cloud),revision}]})})}),rpc:async(_,p)=>{writes++;assert.equal(p.p_expected_revision,revision);cloud=structuredClone(p.p_data);return {data:{revision:++revision}};}};
  const engine=createSync({client,getState:()=>local,empty,setCloud:meta=>local._cloud=meta,apply:()=>assert.fail('do not resolve conflicts automatically'),persist:async()=>{},status(){},conflict(){}});
  await engine.sync();await engine.sync();
  assert.deepEqual(cloud.tasks,[item]);assert.equal(writes,1);
  assert.equal(cloud.entries.note,'cloud edit');
  assert.equal(local.entries.note,'phone edit');
  const tablet={...structuredClone(base),entries:{note:'iPad edit'},_cloud:{revision:1,base:structuredClone(base)}};
  const receiver=createSync({client,getState:()=>tablet,empty,setCloud:meta=>tablet._cloud=meta,receiveTasks:items=>tablet.tasks.push(...items),apply:()=>assert.fail('do not overwrite tablet'),persist:async()=>{},status(){},conflict(){}});
  await receiver.sync();await receiver.sync();
  assert.deepEqual(tablet.tasks,[item]);assert.equal(tablet.entries.note,'iPad edit');assert.equal(writes,1);
 }finally{delete globalThis.navigator;}
});

test('meal cookbook merges independent additions and keeps the original JSON format and navigation harmless',async()=>{
 const {storedContent,notebookSectionPatch,notebookEntryPatch,reconstructNotebookSectionDelta}=await import('../account-sync.js');
 const key='meal-planner:data',recipe=(id,title)=>({id,title,ingredients:[],instructions:[],yield:2});
 const original={recipes:[recipe('first','Original')],meals:[],view:'cookbook',selectedRecipe:''};
 const left={...original,recipes:[...original.recipes,recipe('phone','From phone')],view:'week'};
 const right={...original,recipes:[...original.recipes,recipe('ipad','From iPad')],view:'shopping'};
 const base={...empty(),entries:{[key]:JSON.stringify(original)}};
 const state={...empty(),entries:{[key]:JSON.stringify(left)},_cloud:{revision:1,base}};
 const cloud={...empty(),entries:{[key]:JSON.stringify(right)}};
 const result=reconcile(state,{data:cloud,revision:2},empty());
 assert.deepEqual(result.conflicts,[]);
 assert.deepEqual(result.data.entries[key].recipes.map(r=>r.id),['first','phone','ipad']);
 assert.equal(result.data.entries[key].view,'week');
 const stored=storedContent(result.data);assert.equal(typeof stored.entries[key],'string');
 assert.deepEqual(JSON.parse(stored.entries[key]).recipes,result.data.entries[key].recipes);
 const patch=notebookSectionPatch(result.base,result.data);
 assert.equal(typeof patch[key],'string');assert.equal(typeof notebookEntryPatch(result.base,result.data)[key],'string');
 const read=reconstructNotebookSectionDelta(result.base,2,3,{base_revision:2,revision:3,changes:patch});assert.deepEqual(read.data.entries[key],stored.entries[key]);
 const changed={...left,recipes:[recipe('first','Local title')]},other={...right,recipes:[recipe('first','Remote title')]};
 const conflicting=reconcile({...state,entries:{[key]:JSON.stringify(changed)}},{data:{...cloud,entries:{[key]:JSON.stringify(other)}},revision:2},empty());
 assert.ok(conflicting.conflicts.some(c=>c.path.join('/')==='entries/meal-planner:data/recipes/first/title'));
 const newMerge=reconcile({...state,_cloud:{revision:1,base:empty()},entries:{[key]:JSON.stringify({recipes:[recipe('phone','Phone')],meals:[]})}},{data:{...cloud,entries:{[key]:JSON.stringify({recipes:[recipe('ipad','iPad')],meals:[]})}},revision:2},empty());
 assert.deepEqual(newMerge.conflicts,[]);assert.equal(newMerge.data.entries[key].recipes.length,2);
});

test('cookbook changes can sync independently while other notebook conflicts remain unresolved',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const key='meal-planner:data',recipe=(id)=>({id,title:id,ingredients:[],instructions:[],yield:2});
  const paste=recipe('paste'),paella=recipe('paella'),salmon=recipe('salmon'),curry=recipe('curry');
  const make=recipes=>JSON.stringify({recipes,meals:[],pantry:['salt'],view:'cookbook'});
  const base={...empty(),entries:{[key]:make([paste,paella]),note:'base'}};
  const phone={...structuredClone(base),entries:{[key]:make([paella,salmon,curry]),note:'phone draft'},_cloud:{revision:1,base:structuredClone(base)}};
  let cloud={...structuredClone(base),entries:{...base.entries,note:'cloud draft'}},revision=2,lastRequest=null,writes=0;
  const client={from:()=>({select:columns=>({limit:async()=>({data:[columns==='revision'?{revision}:columns==='revision,last_request'?{revision,last_request:lastRequest}:{data:structuredClone(cloud),revision}]})})}),rpc:async(name,request)=>{
    assert.equal(name,'patch_learning_records');assert.equal(request.p_expected_revision,revision);assert.deepEqual(Object.keys(request.p_changes),[key]);
    cloud.entries[key]=request.p_changes[key];lastRequest=request.p_request_id;writes++;return {data:{revision:++revision}};
  }};
  let editing=true;
  let cleanPicker=false;
  const engine=state=>createSync({client,getState:()=>state,empty,editing:()=>editing,canReceiveRecipes:()=>cleanPicker,setCloud:x=>{state._cloud=x;},receiveRecipes:recipes=>{state.entries[key]=JSON.stringify({...JSON.parse(state.entries[key]),recipes});},apply:()=>assert.fail('unrelated conflicts must not be resolved'),persist:async()=>{},status(){},conflict(){}});
  const p=engine(phone);await p.sync();assert.equal(writes,1,'outbound saved recipes sync even while the editor is open');
  await p.sync();
  assert.equal(writes,1);assert.deepEqual(JSON.parse(cloud.entries[key]).recipes,[paella,salmon,curry]);assert.equal(cloud.entries.note,'cloud draft');assert.equal(phone.entries.note,'phone draft');
  assert.equal(phone._cloud.revision,1);assert.deepEqual(phone._cloud.partialRecipeBase,[paella,salmon,curry]);
  const ipad={...structuredClone(base),entries:{...base.entries,note:'iPad draft'},_cloud:{revision:1,base:structuredClone(base)}};
  const i=engine(ipad);await i.sync();assert.deepEqual(JSON.parse(ipad.entries[key]).recipes,[paste,paella],'dirty editor is not interrupted');assert.equal(i.stage,'cookbook waiting for editor');
  cleanPicker=true;await i.sync();await i.sync();assert.equal(writes,1);assert.deepEqual(JSON.parse(ipad.entries[key]).recipes,[paella,salmon,curry]);assert.equal(ipad.entries.note,'iPad draft');
  // The old removed recipe must not reappear on refresh or be duplicated.
  assert.deepEqual(ipad._cloud.partialRecipeBase,[paella,salmon,curry]);
 }finally{delete globalThis.navigator;}
});

test('independent cookbook refuses same-recipe conflicts and a deletion that strands a remote meal',async()=>{
 const {independentCookbook}=await import('../account-sync.js');
 const key='meal-planner:data',recipe={id:'r',title:'Original'};
 const mk=(recipes,meals=[])=>JSON.stringify({recipes,meals});
 const base={...empty(),entries:{[key]:mk([recipe]),note:'original'}};
 let local={...structuredClone(base),_cloud:{revision:1,base},entries:{[key]:mk([{...recipe,title:'Phone'}]),note:'phone'}};
 let remote={data:{...base,entries:{[key]:mk([{...recipe,title:'iPad'}]),note:'cloud'}},revision:2};
 assert.equal(independentCookbook(local,remote,reconcile(local,remote,empty())),null);
 local.entries[key]=mk([]);remote.data.entries[key]=mk([recipe],[{id:'planned',recipeId:'r'}]);
 assert.equal(independentCookbook(local,remote,reconcile(local,remote,empty())),null);
});

test('unchanged remote revision is downloaded once during a persistent conflict, even after partial cookbook sync',async()=>{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 try{
  const base={...empty(),entries:{note:'base','meal-planner:data':JSON.stringify({recipes:[],meals:[]})}};
  const local={...structuredClone(base),entries:{...base.entries,note:'local draft'},_cloud:{revision:1,base:structuredClone(base),partialRecipeBase:[]}};
  let remote={...structuredClone(base),entries:{...base.entries,note:'remote draft',large:'x'.repeat(100000)}},revision=2;
  let report,reads=0,metadata=0;
  const client={from:()=>({select:columns=>({limit:async()=>{
   if(columns==='revision'){metadata++;return {data:[{revision}]};}
   reads++;return {data:[{revision,data:structuredClone(remote)}]};
  }})}),rpc:()=>assert.fail('unresolved conflict must never write')};
  const sync=createSync({client,getState:()=>local,empty,apply:()=>assert.fail('unresolved draft must not be overwritten'),persist:async()=>{},status(){},conflict:r=>{report=r;}});
  await sync.sync();
  const before=sync.usage.downloadBytes;
  for(let i=0;i<10;i++)await sync.sync();
  assert.equal(reads,1);assert.equal(metadata,10);assert.ok(sync.usage.downloadBytes-before<300);
  assert.equal(local._cloud.revision,1);assert.equal(local.entries.note,'local draft');
  assert.ok(report.conflicts.some(c=>c.path.join('/')==='entries/note'));
  remote.entries.note='updated remotely';revision++;
  await sync.sync();assert.equal(reads,2);assert.equal(report.revision,3);
  await sync.sync();assert.equal(reads,2);
  await sync.sync({force:true});assert.equal(reads,3,'explicit refresh can still request the full copy');
 }finally{delete globalThis.navigator;}
});
