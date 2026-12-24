import {test} from 'node:test';import assert from 'node:assert/strict';import {mergeNotebook,resolveConflict,notebookContent,unwrapBackup,createBackupReviewState,backupConflictLabel,mergeLegacyBackup,preserveLegacyAlternatives,legacyAlternativesPrefix} from '../sync.js';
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
