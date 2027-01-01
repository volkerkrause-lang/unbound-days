import test from 'node:test';
import assert from 'node:assert/strict';
import {fields,remoteFields,body,mergeFields,createTaskSync,listKey,needsHiddenTaskReview} from '../google-tasks.js';
const account='test-account',key=listKey(account,'work');
function fixture({tasks=[],records=[],failPost=false,failPatch=false,failPersist=false}={}){
 const state={tasks,settings:{}},calls=[];let saved=0;
 const api=async(path,options={})=>{calls.push({path,...options});if(path.startsWith('users/'))return {items:[{id:'work',title:'Work'}]};if(!options.method)return {items:records};if(options.method==='POST'){if(failPost)throw Error('Network lost');return {id:'created',etag:'new',...JSON.parse(options.body),parent:new URL('https://example.test/'+path).searchParams.get('parent')||undefined};}if(options.method==='PATCH'){if(failPatch){const e=Error('changed');e.status=412;throw e;}return {id:'remote',etag:'new',...JSON.parse(options.body)};}return null;};
 const sync=createTaskSync({api,identity:()=>account,getState:()=>state,persist:async()=>{saved++;if(failPersist)throw Error('Disk unavailable');},device:()=> 'device'});
 return {state,calls,sync,saved:()=>saved};
}
const remote=(extra={})=>({id:'remote',title:'Task',notes:'Notes',status:'needsAction',due:'2026-10-14T00:00:00Z',etag:'old',...extra});
const linked=(r=remote(),extra={})=>({id:'local-task',listId:key,...remoteFields(r),priority:'urgent',time:'09:00',goal:'Preserve',googleTask:{account,list:'work',id:r.id,etag:r.etag,base:remoteFields(r)},...extra});
test('Google payload strips notebook metadata and preserves a date without timezone shifts',()=>{const b=body({...linked(),parentId:'p'});assert.equal(b.due,'2026-10-14T00:00:00.000Z');assert.equal(b.time,undefined);assert.equal(b.priority,undefined);assert.equal(b.parentId,undefined);assert.equal(body({title:'No date'}).due,null);});
test('three-way merge combines independent fields and exposes competing edits',()=>{const base=fields({title:'Old',notes:'Old'});assert.deepEqual(mergeFields(base,{...base,title:'Local'},{...base,notes:'Remote'}),{merged:{...base,title:'Local',notes:'Remote'},conflicts:[]});assert.deepEqual(mergeFields(base,{...base,title:'Local'},{...base,title:'Remote'}).conflicts,['title']);});
test('list discovery and repeated import are idempotent; legacy tasks remain local',async()=>{const f=fixture({tasks:[{id:'legacy',title:'Legacy'}],records:[remote()]});await f.sync.sync();await f.sync.sync();assert.equal(f.state.tasks.length,2);assert.equal(f.state.settings.taskLists[0].id,key);assert.equal(f.calls.filter(c=>c.method).length,0);});
test('remote editing preserves Unbound-only fields',async()=>{const f=fixture({tasks:[linked()],records:[remote({title:'Changed remotely'})]});await f.sync.sync();assert.equal(f.state.tasks[0].title,'Changed remotely');assert.equal(f.state.tasks[0].priority,'urgent');assert.equal(f.state.tasks[0].time,'09:00');assert.equal(f.state.tasks[0].goal,'Preserve');});
test('local editing and completion use conditional PATCH, never Calendar events',async()=>{const f=fixture({tasks:[linked(undefined,{done:true,notes:'Local notes'})],records:[remote()]});await f.sync.sync();const write=f.calls.find(c=>c.method==='PATCH');assert.equal(write.headers['If-Match'],'old');assert.equal(JSON.parse(write.body).status,'completed');assert.ok(f.calls.every(c=>!c.path.includes('calendar')));await f.sync.sync();assert.equal(f.calls.filter(c=>c.method==='POST').length,0);});
test('conflicting text is retained without overwriting Google',async()=>{const f=fixture({tasks:[linked(undefined,{title:'Local'})],records:[remote({title:'Remote'})]});await f.sync.sync();assert.equal(f.state.tasks[0].title,'Local');assert.ok(f.state.tasks[0].taskConflict);assert.equal(f.calls.filter(c=>c.method).length,0);});
test('remote deletion preserves tombstone and conflicts with local writing',async()=>{const f=fixture({tasks:[linked()],records:[remote({deleted:true})]});await f.sync.sync();assert.equal(f.state.tasks[0].deleted,true);const g=fixture({tasks:[linked(undefined,{notes:'Local'})],records:[remote({deleted:true})]});await g.sync.sync();assert.ok(g.state.tasks[0].taskConflict);assert.equal(g.state.tasks[0].notes,'Local');});
test('explicit local deletion uses conditional DELETE and retains identity',async()=>{const f=fixture({tasks:[linked(undefined,{deleted:true})],records:[remote()]});await f.sync.sync();assert.equal(f.calls.find(c=>c.method==='DELETE').headers['If-Match'],'old');assert.equal(f.state.tasks[0].googleTask.id,'remote');});
test('missing remote records never silently recreate or delete local writing',async()=>{const f=fixture({tasks:[linked()]});await f.sync.sync();assert.equal(f.state.tasks[0].taskConflict.reason,'missing');assert.equal(f.calls.filter(c=>c.method).length,0);});
test('lost create response persists uncertainty and never blindly retries',async()=>{const f=fixture({tasks:[{id:'new',listId:key,title:'New'}],failPost:true});await f.sync.sync();await f.sync.sync();assert.equal(f.calls.filter(c=>c.method==='POST').length,1);assert.ok(f.state.tasks[0].taskSyncUncertain);assert.ok(f.saved()>1);});
test('storage failure prevents writes',async()=>{const f=fixture({tasks:[{id:'new',listId:key,title:'New'}],failPersist:true});await assert.rejects(f.sync.sync(),/Disk/);assert.equal(f.calls.filter(c=>c.method).length,0);});
test('an ETag race requires review',async()=>{const f=fixture({tasks:[linked(undefined,{title:'Local'})],records:[remote()],failPatch:true});await f.sync.sync();assert.equal(f.state.tasks[0].taskConflict.reason,'changed-during-save');});
test('imported subtasks retain parent identity and newly created subtasks use parent parameter',async()=>{const f=fixture({tasks:[linked(),{id:'child',listId:key,title:'Child',parentId:'local-task'}],records:[remote()]});await f.sync.sync();assert.equal(f.calls.find(c=>c.method==='POST').path,'lists/work/tasks?parent=remote');assert.equal(f.state.tasks[1].googleTask.base.parentId,'remote');});
test('parents with active subtasks are protected from cascade deletion',async()=>{const f=fixture({tasks:[linked(undefined,{deleted:true})],records:[remote(),remote({id:'child',parent:'remote'})]});await f.sync.sync();assert.equal(f.calls.filter(c=>c.method==='DELETE').length,0);assert.match(f.state.tasks[0].taskSyncError,/subtasks/);});
test('another Google account or creator device cannot send pending tasks',async()=>{const f=fixture({tasks:[{id:'new',listId:key,title:'New',taskOriginDevice:'other'}]});await f.sync.sync();assert.equal(f.calls.filter(c=>c.method).length,0);const g=fixture({tasks:[linked(undefined,{googleTask:{account:'other',list:'work',id:'remote'}})]});await g.sync.sync();assert.equal(g.calls.filter(c=>c.method).length,0);});
test('account switch while fetching cannot apply data or issue writes',async()=>{const state={tasks:[],settings:{}},calls=[];let active=true;const sync=createTaskSync({getState:()=>state,identity:()=>account,active:()=>active,persist:async()=>{},api:async path=>{calls.push(path);active=false;return {items:[{id:'work',title:'Work'}]};}});await sync.sync();assert.equal(state.settings.taskLists,undefined);assert.equal(calls.length,1);});

test('acknowledged deletion records do not inflate a 1,348-task review queue',async()=>{
 const stale=Array.from({length:1346},(_,i)=>linked(remote({id:'old-'+i,deleted:true}),{id:'old-'+i,taskConflict:{reason:'missing'}}));
 const unknown=linked(remote({id:'unknown'}),{id:'unknown',deleted:true,taskConflict:{reason:'missing'}});
 const uncertain=linked(remote({id:'uncertain',deleted:true}),{id:'uncertain',taskConflict:{reason:'missing'},taskSyncUncertain:{kind:'create'}});
 const f=fixture({tasks:[...stale,unknown,uncertain]});
 assert.equal(f.state.tasks.filter(needsHiddenTaskReview).length,2);
 await f.sync.sync();await f.sync.sync();
 assert.equal(stale.every(task=>task.deleted&&task.title==='Task'&&task.notes==='Notes'&&!task.taskConflict),true);
 assert.equal(f.state.tasks.length,1348);
 assert.equal(f.state.tasks.filter(needsHiddenTaskReview).length,2);
 assert.equal(f.calls.some(call=>call.method),false);
});
test('sparse Google deletion does not erase saved task writing',async()=>{
 const t=linked();
 const f=fixture({tasks:[t],records:[{id:'remote',deleted:true,etag:'deleted'}]});
 await f.sync.sync();
 assert.equal(t.deleted,true);assert.equal(t.googleTask.base.deleted,true);
 assert.equal(t.title,'Task');assert.equal(t.notes,'Notes');
});
test('read-only recheck distinguishes active Google copies, confirmed deletions and unverified records',async()=>{
 const a=linked(remote({id:'active'}),{id:'a',deleted:true,taskConflict:{reason:'missing'}});
 const b=linked(remote({id:'removed'}),{id:'b',deleted:true,taskConflict:{reason:'missing'}});
 const c=linked(remote({id:'missing'}),{id:'c',deleted:true,taskConflict:{reason:'missing'}});
 const d=linked(remote({id:'other'}),{id:'d',deleted:true,taskConflict:{reason:'missing'}});
 const e=linked(remote({id:'live'}),{id:'e',notes:'Local pending edit'});
 const rows=[remote({id:'active',title:'Still active'}),{id:'removed',deleted:true,etag:'deleted'},remote({id:'live'})];
 const f=fixture({tasks:[a,b,c,d,e],records:rows});
 assert.deepEqual(await f.sync.recheckHidden(['a','b','c','e']),{confirmed:1,available:1,unverified:1});
 assert.equal(a.deleted,true);assert.equal(a.title,'Task');assert.equal(a.taskConflict.remote.title,'Still active');
 assert.equal(b.deleted,true);assert.equal(b.notes,'Notes');assert.equal(b.taskConflict,undefined);
 assert.equal(c.taskConflict.reason,'missing');assert.equal(d.taskConflict.reason,'missing');assert.equal(e.notes,'Local pending edit');
 assert.equal(f.calls.length,1);assert.equal(f.calls.some(call=>call.method),false);
});
test('read-only recheck neither resolves edited tasks nor applies a stale check after a local edit',async()=>{
 const t=linked(undefined,{deleted:true,notes:'Unsent text',taskConflict:{reason:'missing'}}),state={tasks:[t],settings:{}};
 const snapshots=[];
 const engine=createTaskSync({getState:()=>state,identity:()=>account,persist:async()=>snapshots.push(structuredClone(t)),api:async()=>({items:[{id:'remote',deleted:true}]})});
 assert.deepEqual(await engine.recheckHidden([t.id]),{confirmed:0,available:0,unverified:1});
 assert.equal(t.notes,'Unsent text');assert.equal(t.taskConflict.reason,'reported-deleted');
 const stale=createTaskSync({getState:()=>state,identity:()=>account,persist:async()=>assert.fail('Should not save'),api:async()=>{t.notes='Changed during check';return {items:[]};}});
 await assert.rejects(stale.recheckHidden([t.id]),/changed while checking/);
 assert.equal(t.notes,'Changed during check');
});

test('sync verifies the Google default list by ID without moving notebook tasks',async()=>{
 const {defaultGoogleListId,taskInNotebookList}=await import('../tasks.js');
 const local={id:'from-notebook',title:'Notebook task',listId:'local'},state={tasks:[local],settings:{}},writes=[],calls=[];
 const defaultId='actual-default',key=listKey(account,defaultId);
 const api=async(path,options={})=>{
  calls.push(path);
  if(options.method)writes.push(options.method);
  if(path==='users/@me/lists/@default')return {id:defaultId,title:'Renamed Google list'};
  if(path.startsWith('users/'))return {items:[{id:'not-default',title:'My Tasks'},{id:defaultId,title:'Renamed Google list'}]};
  return {items:[remote(path.includes(defaultId)?{id:'default-item',title:'Google task'}:{id:'other-item',title:'Other task'})]};
 };
 const makeSync=()=>createTaskSync({api,getState:()=>state,identity:()=>account,persist:async()=>{}});
 const sync=makeSync();await sync.sync();await sync.sync();
 assert.equal(defaultGoogleListId(state,account),key);
 assert.equal(defaultGoogleListId(state,'another-account'),null);
 assert.deepEqual(state.tasks.filter(t=>taskInNotebookList(t,'local',key)).map(t=>t.title),['Notebook task','Google task']);
 assert.deepEqual(state.tasks.filter(t=>taskInNotebookList(t,key,key)).map(t=>t.title),['Google task']);
 assert.equal(local.listId,'local');
 assert.equal(calls.filter(path=>path==='users/@me/lists/@default').length,1);
 assert.deepEqual(writes,[]);
 const refreshed=createTaskSync({api:(path,...args)=>path==='users/@me/lists/@default'?Promise.reject(Error('Unavailable')):api(path,...args),getState:()=>state,identity:()=>account,persist:async()=>{}});
 await refreshed.sync();assert.equal(defaultGoogleListId(state,account),key);
 assert.deepEqual(writes,[]);
});

test('Google completion date is notebook metadata; no write merely to record the completed day',async()=>{
 const r=remote({status:'completed',completed:'2026-12-19T12:00:00Z'});
 const f=fixture({records:[r]});await f.sync.sync();
 assert.equal(f.state.tasks[0].completedOn,'2026-12-19');
 assert.equal(f.calls.filter(c=>c.method).length,0);
 assert.equal(fields(f.state.tasks[0]).completedOn,undefined);
 assert.equal(body(f.state.tasks[0]).completedOn,undefined);
});
test('Google reopening clears local completion date and preserves locally stamped pending completion',async()=>{
 const f=fixture({tasks:[linked(remote({status:'completed'}),{completedOn:'2026-12-19'})],records:[remote()]});
 await f.sync.sync();assert.equal(f.state.tasks[0].done,false);assert.equal(f.state.tasks[0].completedOn,undefined);
 const g=fixture({tasks:[linked(remote(),{done:true,completedOn:'2026-12-18'})],records:[remote()]});
 await g.sync.sync();assert.equal(g.state.tasks[0].completedOn,'2026-12-18');
});

test('imported Google task keeps its local reminder across sync, reschedule and cancellation without leaking identity',async()=>{
 const {projectTaskReminders,findTaskForReminderTarget,taskReminderTarget}=await import('../task-scheduling.js');
 const {reminderProjection}=await import('../background-reminders.js');
 const {dueCalendarReminders}=await import('../calendar.js');
 const records=[remote({due:'2027-01-02T00:00:00Z'})],f=fixture({records});
 await f.sync.sync();const task=f.state.tasks[0],id=task.id;
 assert.match(id,/^gt:/);Object.assign(task,{time:'14:00',taskReminder:{minutes:15,zone:'Europe/London'}});
 await f.sync.sync();assert.equal(f.state.tasks.length,1);assert.equal(task.id,id);assert.equal(task.time,'14:00');assert.equal(task.taskReminder.minutes,15);assert.equal(f.calls.filter(c=>c.method).length,0);
 const first=await projectTaskReminders(f.state.tasks);assert.equal(first.length,1);assert.equal(first[0].time,'13:45');assert.match(first[0].id,/^task_g_v1_[a-f0-9]{64}$/);
 const delivery=reminderProjection(first,{},'Europe/London');assert.equal(delivery.length,1);assert.doesNotMatch(JSON.stringify(delivery),/test-account|gt:|work:remote/);
 const seen=new Map();assert.equal(dueCalendarReminders(first,new Date('2027-01-02T13:45:05Z'),seen,'fixture').length,1);assert.equal(dueCalendarReminders(first,new Date('2027-01-02T13:45:25Z'),seen,'fixture').length,0);
 const target=first[0].id.slice(5);assert.equal(await findTaskForReminderTarget(f.state.tasks,target),task);assert.notEqual(await taskReminderTarget('gt:other:work:remote'),target);assert.equal(await taskReminderTarget('local-task'),'local-task');
 task.time='15:00';await f.sync.sync();const rescheduled=await projectTaskReminders(f.state.tasks);assert.equal(rescheduled[0].id,first[0].id);assert.equal(rescheduled[0].time,'14:45');assert.equal(dueCalendarReminders(rescheduled,new Date('2027-01-02T13:45:05Z')).length,0);
 task.taskReminder=null;assert.deepEqual(await projectTaskReminders(f.state.tasks),[]);assert.equal(task.id,id);
 task.taskReminder={minutes:15,zone:'Europe/London'};task.done=true;assert.deepEqual(await projectTaskReminders(f.state.tasks),[]);
 task.deleted=true;assert.equal(await findTaskForReminderTarget(f.state.tasks,target),null);
});

test('Ringbound repeat metadata rolls the existing imported Google task and syncs only its supported due date',async()=>{
 const {setTaskDone}=await import('../tasks.js');
 const row=remote({due:'2027-01-01T00:00:00Z'});
 const f=fixture({records:[row]});await f.sync.sync();
 const task=f.state.tasks[0],id=task.id;
 task.time='09:00';task.taskRepeat={unit:'day',interval:3,zone:'Europe/London'};task.taskReminder={minutes:60,zone:'Europe/London'};
 await f.sync.sync();assert.equal(f.calls.filter(c=>c.method).length,0);
 setTaskDone(task,true,'2027-01-01',new Date('2027-01-01T09:01Z'));assert.equal(task.date,'2027-01-04');
 await f.sync.sync();const patch=f.calls.find(c=>c.method==='PATCH');assert.ok(patch);
 const payload=JSON.parse(patch.body);assert.equal(payload.due,'2027-01-04T00:00:00.000Z');assert.equal(payload.status,'needsAction');assert.equal(payload.taskRepeat,undefined);assert.equal(payload.time,undefined);assert.equal(payload.taskReminder,undefined);
 assert.equal(f.state.tasks.length,1);assert.equal(task.id,id);assert.equal(task.taskRepeat.interval,3);assert.equal(task.taskReminder.minutes,60);
 assert.equal(f.calls.filter(c=>c.method==='POST').length,0);
});
test('remote Google completion does not automatically reopen or multiply a Ringbound repeat',async()=>{
 const row=remote({due:'2027-01-01T00:00:00Z'}),task=linked(row,{taskRepeat:{unit:'day',interval:1,zone:'Europe/London'}});
 const f=fixture({tasks:[task],records:[{...row,status:'completed',completed:'2027-01-01T09:00:00Z'}]});
 await f.sync.sync();assert.equal(task.done,true);assert.equal(task.taskRepeat.interval,1);assert.equal(f.calls.filter(c=>c.method).length,0);
});
