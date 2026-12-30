import {test} from 'node:test';import assert from 'node:assert/strict';import {mergeNotebook,resolveConflict,notebookContent,unwrapBackup,createBackupReviewState,backupConflictLabel,mergeLegacyBackup,preserveLegacyAlternatives,legacyAlternativesPrefix,observeLegacyEdits,recordLegacyEdits,reconcileLegacyEdits} from '../sync.js';
test('cleared task warnings stay cleared when cloud JSON key order changes; actual remote edits still require review',()=>{
 const base={tasks:[{id:'task',title:'Writing',taskConflict:{reason:'changed',remote:{title:'Google',deleted:true},etag:'1'}}]};
 const local={tasks:[{id:'task',title:'Writing'}]};
 const remote={tasks:[{taskConflict:{etag:'1',remote:{deleted:true,title:'Google'},reason:'changed'},title:'Writing',id:'task'}]};
 const merged=mergeNotebook(base,local,remote);assert.equal(merged.conflicts.length,0);assert.equal(merged.data.tasks[0].taskConflict,undefined);assert.equal(merged.data.tasks[0].title,'Writing');
 remote.tasks[0].taskConflict.remote.title='Changed in Google';assert.equal(mergeNotebook(base,local,remote).conflicts.length,1);
});
test('different fields edited on different devices both survive',()=>{const b={entries:{a:'one',b:'two'}},l={entries:{a:'local',b:'two'}},r={entries:{a:'one',b:'remote'}};assert.deepEqual(mergeNotebook(b,l,r),{data:{entries:{a:'local',b:'remote'}},conflicts:[]});});
test('conflicting writing stays local until explicit resolution',()=>{const x=mergeNotebook({a:'old'},{a:'local'},{a:'cloud'});assert.equal(x.data.a,'local');assert.equal(x.conflicts.length,1);resolveConflict(x.data,x.conflicts[0],'remote');assert.equal(x.data.a,'cloud');});
test('entity deletion versus editing is a conflict, not lost writing',()=>{const x=mergeNotebook({notes:[{id:'n',title:'old'}]},{notes:[]},{notes:[{id:'n',title:'new'}]});assert.equal(x.conflicts.length,1);resolveConflict(x.data,x.conflicts[0],'remote');assert.equal(x.data.notes[0].title,'new');});
test('independent appointments and entity field edits merge',()=>{const x=mergeNotebook({events:[{id:'a',title:'old',date:'1'}]},{events:[{id:'a',title:'new',date:'1'},{id:'b',title:'extra'}]},{events:[{id:'a',title:'old',date:'2'}]});assert.equal(x.conflicts.length,0);assert.deepEqual(x.data.events,[{id:'a',title:'new',date:'2'},{id:'b',title:'extra'}]);});
test('offline Ritual completions on different dates merge and same-date unchecks are deterministic',()=>{
 const base={habits:[{id:'r',title:'Read',checks:[],completionChanges:{}}]};
 const local={habits:[{id:'r',title:'Read',checks:['2026-11-03'],completionChanges:{'2026-11-03':{done:true,updatedAt:'2026-11-03T20:00:00Z',deviceId:'a'}}}]};
 const remote={habits:[{id:'r',title:'Read',checks:['2026-11-04'],completionChanges:{'2026-11-04':{done:true,updatedAt:'2026-11-04T20:00:00Z',deviceId:'b'}}}]};
 const merged=mergeNotebook(base,local,remote);assert.deepEqual(merged.conflicts,[]);assert.deepEqual(merged.data.habits[0].checks,['2026-11-03','2026-11-04']);
 const localAgain={habits:[{...merged.data.habits[0],checks:['2026-11-04'],completionChanges:{...merged.data.habits[0].completionChanges,'2026-11-03':{done:false,updatedAt:'2026-11-05T20:00:00Z',deviceId:'a'}}}]};
 const remoteStale={habits:[{...merged.data.habits[0],checks:['2026-11-03','2026-11-04'],completionChanges:{...merged.data.habits[0].completionChanges,'2026-11-03':{done:true,updatedAt:'2026-11-04T20:00:00Z',deviceId:'b'}}}]};
 const resolved=mergeNotebook(merged.data,localAgain,remoteStale);assert.deepEqual(resolved.conflicts,[]);assert.equal(resolved.data.habits[0].completionChanges['2026-11-03'].done,false);
});
test('legacy habit definitions and completion history remain in the version-one cloud notebook',()=>{
 const legacy={id:'legacy-ritual',title:'Walk',checks:['2026-11-02','2026-11-03']};
 const content=notebookContent({events:[],tasks:[],notes:[],habits:[legacy],entries:{},ink:{},trash:[],bookmarks:[],settings:{}});
 assert.deepEqual(content.habits,[legacy]);assert.equal(content.version,1);
});
test('collection records and saved-item membership are included in the account sync payload',()=>{
 const item={id:'share-a',title:'Shared video',collectionId:'videos'};
 const collection={id:'videos',name:'Videos to Watch'};
 const content=notebookContent({notes:[item],collections:[collection]});
 assert.deepEqual(content.notes,[item]);assert.deepEqual(content.collections,[collection]);
 const merged=mergeNotebook({notes:[item],collections:[collection]},{notes:[{...item,collectionId:null}],collections:[collection]},{notes:[item],collections:[collection]});
 assert.equal(merged.data.notes[0].collectionId,null);assert.equal(merged.data.collections[0].name,'Videos to Watch');
});
test('cloud content excludes session credentials and Google caches',()=>{const x=notebookContent({settings:{googleClientId:'id',selectedCalendars:['a'],cover:2},cachedGoogle:['private']});assert.deepEqual(x.settings,{cover:2});assert.equal(x.cachedGoogle,undefined);assert.deepEqual(unwrapBackup({format:'unbound-days-snapshot-v2',data:{version:1}}),{version:1});});
test('account cloud payload carries the full saved cover, including its year and lettering options',()=>{const x=notebookContent({settings:{cover:112,coverYear:2027,owner:'Volker',title:'Planner',coverInk:'#273238',coverPosition:64,customCover:'data:image/jpeg;base64,abc'},entries:{'cover:personalisation':'{"lettering":"name","press":"deboss"}'}});assert.deepEqual(x.settings,{cover:112,coverYear:2027,owner:'Volker',title:'Planner',coverInk:'#273238',coverPosition:64,customCover:'data:image/jpeg;base64,abc'});assert.equal(x.entries['cover:personalisation'],'{"lettering":"name","press":"deboss"}');});
test('competing cover changes remain available for explicit resolution',()=>{const base={settings:{cover:4,coverYear:2026,owner:'A',title:'Old',coverInk:'#e4c18c'}},local={settings:{cover:112,coverYear:2027,owner:'Volker',title:'Local title',coverInk:'#273238'}},remote={settings:{cover:89,coverYear:2028,owner:'Vossi',title:'Cloud title',coverInk:'#fff9ec'}};const result=mergeNotebook(base,local,remote);assert.equal(result.data.settings.cover,112);assert.equal(result.data.settings.coverYear,2027);assert.deepEqual(result.conflicts.map(c=>c.path.join('.')).sort(),['settings.cover','settings.coverYear','settings.coverInk','settings.owner','settings.title'].sort());for(const conflict of result.conflicts)resolveConflict(result.data,conflict,'remote');assert.deepEqual(result.data.settings,remote.settings);});

test('recurring table row and simultaneous manual addition preserve both records',()=>{
 const key='form:sample:custom:table:table:order',row='repeat-weekly-2026-11-30';
 const base={entries:{[key]:'["first"]'}};
 const local={entries:{[key]:JSON.stringify(['first',row]),[key+':local']:'2026-11-30'}};
 const remote={entries:{[key]:'["first","manual"]',[key+':remote']:'keep'}};
 const result=mergeNotebook(base,local,remote);
 assert.deepEqual(result.conflicts,[]);
 assert.deepEqual(JSON.parse(result.data.entries[key]),['first',row,'manual']);
 assert.equal(result.data.entries[key+':local'],'2026-11-30');
 assert.equal(result.data.entries[key+':remote'],'keep');
});

test('archive deletion tombstone survives an offline edit to the old form',()=>{
 const base={entries:{'form:old:type':'custom','form:old:archived':'yes','form:old:answer':'before','form:other:answer':'unchanged'}};
 const deletion=structuredClone(base);
 deletion.entries['form:old:deleted']='yes';
 const offline=structuredClone(base);
 offline.entries['form:old:answer']='offline edit';
 offline.entries['form:other:answer']='unrelated edit';
 for(const [local,remote] of [[deletion,offline],[offline,deletion]]){
  const {data,conflicts}=mergeNotebook(base,local,remote);
  assert.equal(data.entries['form:old:deleted'],'yes');
  assert.equal(data.entries['form:other:answer'],'unrelated edit');
  assert.deepEqual(conflicts,[]);
 }
});

test('legacy review pause persists across reloads, is scoped, and clears only explicitly',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const a=createBackupReviewState(storage);a.mark('notebook-a','google');
 assert.ok(a.pending('notebook-a','google'));
 assert.ok(createBackupReviewState(storage).pending('notebook-a','google'));
 assert.equal(a.pending('notebook-b','google'),false);assert.equal(a.pending('notebook-a','dropbox'),false);
 assert.deepEqual([...values.values()],['pending']);
 a.clear('notebook-a','google');assert.equal(createBackupReviewState(storage).pending('notebook-a','google'),false);
});
test('an unavailable settings store still pauses review for this session',()=>{
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
 const a=createBackupReviewState(blocked);a.mark('notebook','google');assert.ok(a.pending('notebook','google'));a.clear('notebook','google');assert.equal(a.pending('notebook','google'),false);
});
test('backup review labels identify conflicting task without opaque identifier',()=>{
 const remote={tasks:[{id:'opaque-id',title:'Return library book'}]};
 assert.equal(backupConflictLabel({path:['tasks','opaque-id'],local:undefined,remote:remote.tasks[0]}, {tasks:[]},remote),'Task: Return library book');
 assert.equal(backupConflictLabel({path:['tasks','opaque-id','date'],local:'2026-12-24',remote:'2026-12-25'}, {tasks:[]},remote),'Task: Return library book · date');
});

test('legacy conflicts keep active deletion and merge unrelated changes',()=>{
 const task={id:'task-one',title:'Old task'};
 const base={tasks:[task],notes:[],entries:{a:'original'}};
 const local={tasks:[],notes:[],entries:{a:'local'}};
 const remote={tasks:[{...task,title:'Edited old task'}],notes:[],entries:{a:'original',b:'remote'}};
 const merged=mergeLegacyBackup(base,local,remote);
 assert.deepEqual(merged.data.tasks,[]);assert.deepEqual(merged.data.entries,{a:'local',b:'remote'});
 assert.equal(merged.conflicts[0].remote.title,'Edited old task');
});
test('known local deletion cannot be restored by an old archive with an empty base',()=>{
 const item={id:'task-one',title:'Deleted task'};
 const merged=mergeLegacyBackup({tasks:[],trash:[]},{tasks:[],trash:[{id:'receipt',collection:'tasks',item}]},{tasks:[item],trash:[]});
 assert.deepEqual(merged.data.tasks,[]);assert.equal(merged.conflicts[0].remote.id,item.id);
});
test('legacy conflicting alternatives are archived, verified and deduplicated before acknowledgement',async()=>{
 const map=new Map();let writes=0;
 const args={scope:'private-device',provider:'google',source:{id:'test-source',createdTime:'2026-12-24T12:00:00Z'},conflicts:[{path:['tasks','task-one'],local:undefined,remote:{id:'task-one',title:'Edited task'}}],read:async key=>map.get(key),write:async(value,key)=>{writes++;map.set(key,structuredClone(value));},digest:async()=> 'a'.repeat(64)};
 const key=await preserveLegacyAlternatives(args);assert.ok(key.startsWith(legacyAlternativesPrefix('private-device','google')));
 assert.equal(map.get(key).conflicts[0].localDeleted,true);assert.equal(map.get(key).conflicts[0].remote.title,'Edited task');
 assert.equal(await preserveLegacyAlternatives(args),key);assert.equal(writes,1);
 await assert.rejects(preserveLegacyAlternatives({...args,scope:'another-device',write:async()=>{}}),/could not verify/i);
});

const exampleNotebook=(events=[],tasks=[],settings={})=>({events,tasks,settings,entries:{},trash:[]});
const oldEvent={id:'appointment',title:'Appointment',date:'2026-12-24',lastDate:'2026-12-24',time:'10:00',endTime:'11:00'};
const oldTask={id:'task',title:'Task',date:'2026-12-24',listId:'local',done:false};
const editAt=(before,after,ledger,device,at)=>recordLegacyEdits(observeLegacyEdits(before),observeLegacyEdits(after),ledger,device,at);
test('historical snapshots cannot replay old appointment dates or resurrect tasks even without trash receipts',()=>{
 const current=exampleNotebook([{...oldEvent,date:'2026-12-28',lastDate:'2026-12-28'}],[],{taskListOrder:['B','A']});
 const old=exampleNotebook([oldEvent],[oldTask],{taskListOrder:['A','B']});
 const r=reconcileLegacyEdits(current,current,old,undefined,undefined);
 assert.deepEqual(r.data.events,current.events);
 assert.deepEqual(r.data.tasks,[]);
 assert.deepEqual(r.data.settings.taskListOrder,['B','A']);
});
test('explicit calendar deletion survives old and newer unrelated copies, newer explicit restoration works',()=>{
 const original=exampleNotebook([oldEvent]),gone=exampleNotebook(),restored=exampleNotebook([{...oldEvent,date:'2026-12-29',lastDate:'2026-12-29'}]);
 const removed=editAt(original,gone,undefined,'phone',1000);
 const rec=reconcileLegacyEdits(original,original,gone,undefined,removed);
 assert.deepEqual(rec.data.events,[]);
 const stale=reconcileLegacyEdits(original,rec.data,original,rec.ledger,undefined);
 assert.deepEqual(stale.data.events,[]);
 const added=editAt(gone,restored,removed,'ipad',2000);
 const returned=reconcileLegacyEdits(gone,stale.data,restored,stale.ledger,added);
 assert.equal(returned.data.events[0].date,'2026-12-29');
});
test('latest explicit reschedule wins and keeps the appointment ID and interval together',()=>{
 const start=exampleNotebook([oldEvent]),phone=exampleNotebook([{...oldEvent,date:'2026-12-25',lastDate:'2026-12-25'}]),ipad=exampleNotebook([{...oldEvent,date:'2026-12-28',lastDate:'2026-12-29',time:'13:00',endTime:'14:00'}]);
 const first=editAt(start,phone,undefined,'phone',1000),second=editAt(phone,ipad,first,'ipad',2000);
 const merged=reconcileLegacyEdits(start,phone,ipad,first,second);
 assert.deepEqual(merged.data.events,ipad.events);assert.equal(merged.data.events[0].id,oldEvent.id);
 assert.deepEqual(reconcileLegacyEdits(start,merged.data,phone,merged.ledger,first).data.events,ipad.events);
});
test('unrelated task edits and newer ordering merge independently',()=>{
 const a={id:'A',title:'A'},b={id:'B',title:'B'},start=exampleNotebook([],[a,b],{taskListOrder:['A','B']});
 const renamed=exampleNotebook([],[{...a,title:'Renamed'},b],{taskListOrder:['A','B']});
 const reordered=exampleNotebook([],[b,a],{taskListOrder:['B','A']});
 const l=editAt(start,renamed,undefined,'phone',1000),r=editAt(start,reordered,undefined,'desktop',2000);
 const merged=reconcileLegacyEdits(start,renamed,reordered,l,r);
 assert.deepEqual(merged.data.tasks.map(t=>t.id),['B','A']);assert.equal(merged.data.tasks[1].title,'Renamed');
 assert.deepEqual(merged.data.settings.taskListOrder,['B','A']);
});
test('new tasks created on another device appear and explicit list moves win',()=>{
 const empty=exampleNotebook(),created=exampleNotebook([],[oldTask]),moved=exampleNotebook([],[{...oldTask,listId:'work'}]);
 const first=editAt(empty,created,undefined,'phone',1000),second=editAt(created,moved,first,'desktop',2000);
 const remote=reconcileLegacyEdits(empty,empty,created,undefined,first);
 assert.equal(remote.data.tasks[0].id,oldTask.id);
 const next=reconcileLegacyEdits(empty,remote.data,moved,remote.ledger,second);
 assert.equal(next.data.tasks[0].listId,'work');
 assert.equal(reconcileLegacyEdits(empty,next.data,created,next.ledger,first).data.tasks[0].listId,'work');
});
test('Google-linked task records are not rewritten by old backup archives',()=>{
 const google={...oldTask,googleTask:{id:'g',account:'google'}};
 const current=exampleNotebook([],[google]),old=exampleNotebook([],[{...google,date:'2026-12-21'}]);
 assert.deepEqual(reconcileLegacyEdits(current,current,old,undefined,undefined).data.tasks,[google]);
});

test('plain three-way merge keeps the remote entity order when only the remote reordered',()=>{
 const A={id:'A',title:'A'},B={id:'B',title:'B'};
 const r=mergeNotebook({tasks:[A,B]},{tasks:[{...A,title:'Renamed'},B]},{tasks:[B,A]});
 assert.deepEqual(r.data.tasks,[B,{...A,title:'Renamed'}]);
 assert.equal(r.conflicts.length,0);
});

test('an old app changing a snapshot without updating its edit stamp cannot replay stale operation values',()=>{
 const start=exampleNotebook([oldEvent]),next=exampleNotebook([{...oldEvent,date:'2026-12-25',lastDate:'2026-12-25'}]);
 const ledger=editAt(start,next,undefined,'phone',1000);
 const altered=exampleNotebook([{...oldEvent,date:'2026-12-28',lastDate:'2026-12-28'}]);
 const merged=reconcileLegacyEdits(start,start,altered,undefined,ledger);
 assert.equal(merged.data.events[0].date,'2026-12-24');
});

test('Google linking is not recorded as a local task deletion',()=>{
 const start=exampleNotebook([],[oldTask]),linked=exampleNotebook([],[{...oldTask,googleTask:{id:'google-task'}}]);
 const ledger=editAt(start,linked,undefined,'phone',1000);
 assert.equal(ledger.edits[JSON.stringify(['tasks',oldTask.id,'$present'])],undefined);
});

test('explicit cookbook removal survives stale and missing recipe copies while other recipes stay intact',()=>{
 const key='meal-planner:data',old={id:'old',title:'Old recipe',ingredients:[],instructions:[]},keep={id:'keep',title:'My recipe',ingredients:[],instructions:[]};
 const book=(recipes)=>({entries:{[key]:{recipes,meals:[]}}});
 const deleted={...old,removedFromCookbook:true};
 let result=mergeNotebook(book([old,keep]),book([deleted,keep]),book([old,keep,{id:'new',title:'New'}]));
 assert.equal(result.data.entries[key].recipes.find(r=>r.id==='old').removedFromCookbook,true);
 assert.deepEqual(result.data.entries[key].recipes.filter(r=>!r.removedFromCookbook).map(r=>r.id).sort(),['keep','new']);
 result=mergeNotebook(book([deleted,keep]),book([keep]),book([old,keep]));
 assert.equal(result.data.entries[key].recipes.find(r=>r.id==='old').removedFromCookbook,true);
});
