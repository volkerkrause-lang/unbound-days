import test from 'node:test';
import assert from 'node:assert/strict';
import {lists,filterTasks,moveList,duplicateTask,reschedule,restoreTask,notebookTaskRecovery} from '../tasks.js';
test('legacy tasks remain in My tasks and Today combines lists without completed/deleted records',()=>{const tasks=[{id:'old',date:'2026-10-14'},{id:'remote',listId:'work',date:'2026-10-14'},{id:'done',date:'2026-10-14',done:true},{id:'deleted',date:'2026-10-14',deleted:true}];assert.deepEqual(filterTasks(tasks,{today:'2026-10-14',filter:'today'}).map(t=>t.id),['old','remote']);assert.deepEqual(filterTasks(tasks,{today:'2026-10-14',list:'local'}).map(t=>t.id),['old']);});
test('pinned lists sort before movable lists and removed list preferences are harmless',()=>{const state={settings:{taskLists:[{id:'a',title:'A'},{id:'b',title:'B'}],taskListOrder:['gone','b','local','a'],taskListPins:['a']}};assert.deepEqual(lists(state).map(l=>l.id),['a','b','local']);assert.deepEqual(moveList(['a','b','local'],'b',-1),['b','a','local']);assert.deepEqual(moveList(['a'],'a',-1),['a']);});
test('duplicate preserves writing and planner links but strips remote identity and completion',()=>{const original={id:'old',title:'Example',notes:'Keep this',goal:'Goal',ideaId:'idea',done:true,google:{id:'remote'},googleTask:{id:'remote'},sync:{pending:true},completed:'yesterday',steps:[{id:'step',title:'Do it',done:true}]};const next=duplicateTask(original,'new');assert.equal(next.id,'new');assert.equal(next.done,false);assert.equal(next.notes,original.notes);assert.equal(next.ideaId,'idea');assert.equal(next.google,undefined);assert.equal(next.googleTask,undefined);assert.equal(next.sync,undefined);assert.notEqual(next.steps[0].id,'step');assert.equal(next.steps[0].done,false);assert.equal(original.steps[0].done,true);});
test('bulk reschedule preserves unrelated tasks and local-only time',()=>{const tasks=[{id:'a',date:'2026-10-14',time:'12:00'},{id:'b',date:'2026-10-15'}];const next=reschedule(tasks,['a'],'2026-10-16');assert.equal(next[0].time,'12:00');assert.equal(next[0].date,'2026-10-16');assert.equal(next[1].date,'2026-10-15');assert.equal(tasks[0].date,'2026-10-14');});
import {createTaskView} from '../task-view.js';
test('quick entry, bulk actions and list preferences preserve existing task fields',()=>{const state={tasks:[{id:'old',title:'Legacy',notes:'Original',goal:'Goal',date:'2026-10-14',time:'09:00',done:false}],settings:{}};let writes=0;globalThis.document={querySelector:()=>null};try{const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>{},esc:s=>String(s??''),today:()=> '2026-10-14',addDays:()=> '2026-10-15',openModal:()=>{},closeModal:()=>{},taskForm:()=>{},tools:()=>'',toast:()=>{}});view.submit({id:'task-quick'},{title:' New task ',listId:'local'});assert.equal(state.tasks[1].title,'New task');view.click({taskAction:'select-all'});view.submit({id:'task-bulk-priority'},{priority:'urgent'});assert.equal(state.tasks[0].priority,'urgent');assert.equal(state.tasks[0].notes,'Original');assert.equal(state.tasks[0].goal,'Goal');assert.equal(state.tasks[0].time,'09:00');view.changed({dataset:{},hasAttribute:()=>true,value:'today'});view.enter();assert.equal(state.settings.taskView.list,'all');assert.equal(state.settings.taskView.filter,'today');assert.ok(writes>0);}finally{delete globalThis.document;}});

test('archive is local, reversible, and never changes Google completion',()=>{
 const task={id:'g1',title:'Keep writing',done:false,listId:'local',googleTask:{account:'a',id:'remote'}};const state={tasks:[task],settings:{}};let writes=0,toastMessage='';
 const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>{},esc:String,today:()=> '2026-11-02',openModal:()=>{},closeModal:()=>{},toast:x=>toastMessage=x});
 view.click({taskArchive:'g1'});assert.equal(task.archived,true);assert.equal(task.done,false);assert.equal(task.notes,undefined);assert.equal(writes,1);assert.match(toastMessage,/Undo/);
 assert.doesNotMatch(view.html(),/data-task-row="g1"/);view.click({taskAction:'show-archived'});assert.match(view.html(),/data-task-row="g1"/);assert.match(view.html(),/Restore Keep writing/);view.click({taskUnarchive:'g1'});assert.equal(task.archived,false);assert.equal(task.archived,false);assert.equal(task.done,false);assert.equal(writes,2);
});
test('selection exposes compact bulk controls and task tapping selects rather than edits',()=>{
 const state={tasks:[{id:'a',title:'One'},{id:'b',title:'Two',listId:'work'}],settings:{taskLists:[{id:'work',title:'Work'}]}};let renders=0;
 const view=createTaskView({getState:()=>state,save:()=>{},render:()=>renders++,esc:String,today:()=> '2026-11-02',openModal:()=>{},closeModal:()=>{},toast:()=>{}});
 view.click({taskAction:'toggle-selection'});assert.match(view.html(),/Select all/);assert.match(view.html(),/bulk-move/);assert.match(view.html(),/bulk-date/);assert.match(view.html(),/bulk-delete/);
 view.click({editTask:'a'});assert.equal(renders,2);assert.match(view.html(),/1 selected/);
 view.click({taskAction:'select-all'});assert.match(view.html(),/2 selected/);view.click({taskAction:'select-all'});assert.match(view.html(),/0 selected/);
});
test('bulk move and reschedule preserve unrelated task fields and roll back on save failure',()=>{
 const state={tasks:[{id:'a',title:'A',notes:'Keep',date:'2026-11-02',listId:'local'},{id:'b',title:'B',listId:'local'}],settings:{taskLists:[{id:'work',title:'Work'}]}};let dialog='',writes=0;
 const view=createTaskView({getState:()=>state,save:()=>{writes++;if(writes===1)throw Error('storage full');},render:()=>{},esc:String,today:()=> '2026-11-02',addDays:()=> '2026-11-03',openModal:(_title,body)=>dialog=body,closeModal:()=>{},toast:()=>{}});
 view.click({taskAction:'select-all'});view.click({taskAction:'bulk-move'});assert.match(dialog,/task-move-form/);
 assert.equal(view.submit({id:'task-move-form',dataset:{taskIds:'["a","b"]'}},{listId:'work'}),true);assert.equal(state.tasks[0].listId,'local');assert.equal(state.tasks[1].listId,'local');
 view.click({taskAction:'bulk-date'});assert.match(dialog,/task-date-form/);assert.equal(state.tasks[0].notes,'Keep');
});
test('restoring pending deletion keeps identity; confirmed Google deletion creates only a local recovery copy',()=>{const pending={id:'pending',title:'Writing',deleted:true,googleTask:{id:'remote',base:{deleted:false}}};const tasks=[pending];restoreTask(tasks,{...pending},'new');assert.equal(tasks.length,1);assert.equal(pending.deleted,false);assert.equal(pending.googleTask.id,'remote');const deleted={id:'deleted',title:'Original',notes:'Keep',deleted:true,googleTask:{id:'gone',base:{deleted:true}}};tasks.push(deleted);const restored=restoreTask(tasks,deleted,'restored');assert.equal(restored.googleTask,undefined);assert.equal(restored.listId,'local');assert.equal(restored.notes,'Keep');assert.equal(deleted.deleted,true);});

test('Google review batch resolves a large backlog in one save while preserving planner extras and account boundaries',()=>{
 const task=i=>({id:String(i),title:'Local writing',notes:'Local notes',goal:'Keep goal',priority:'urgent',googleTask:{account:'a',id:'remote-'+i},taskSyncError:'Review needed',taskConflict:{remote:{title:'Google writing',notes:'Google notes',date:'2026-10-29',done:true,deleted:false,parentId:''},etag:'etag-'+i}});
 const state={tasks:Array.from({length:1500},(_,i)=>task(i)),settings:{}};
 const other={...task('other'),googleTask:{account:'b',id:'other'}};
 const uncertain={...task('uncertain'),taskSyncUncertain:{kind:'create'}};
 const missing={...task('missing'),taskConflict:{reason:'missing'}};
 const deletion=task('deletion');deletion.taskConflict.remote.deleted=true;
 state.tasks.push(other,uncertain,missing,deletion);
 const untouched=structuredClone([other,uncertain,missing,deletion]);let writes=0,dialog='',account='a';
 const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>{},esc:String,today:()=> '2026-10-29',openModal:(_title,body)=>dialog=body,closeModal:()=>{},toast:()=>{},identity:()=>account});
 assert.match(view.html(),/Use Google fields for all 1500 reviews/);
 view.click({taskAction:'use-google-reviews'});assert.match(dialog,/1500 reviewed tasks/);assert.equal(writes,0);
 view.click({taskAction:'confirm-google-reviews'});assert.equal(writes,1);
 for(const t of state.tasks.slice(0,1500)){assert.equal(t.title,'Google writing');assert.equal(t.notes,'Google notes');assert.equal(t.deleted,false);assert.equal(t.goal,'Keep goal');assert.equal(t.priority,'urgent');assert.equal(t.taskConflict,undefined);assert.equal(t.taskSyncError,undefined);assert.equal(t.googleTask.base.title,'Google writing');assert.notEqual(t.googleTask.base,t.taskConflict?.remote);}
 assert.deepEqual([other,uncertain,missing,deletion],untouched);
 assert.doesNotMatch(view.html(),/data-task-action="use-google-reviews"/);
 view.click({taskAction:'confirm-google-reviews'});assert.equal(writes,1);
});

test('Google review batch refuses a changed conflict or switched account after the confirmation opens',()=>{
 const state={tasks:[{id:'review',title:'Local',googleTask:{account:'a',id:'remote'},taskConflict:{remote:{title:'Google'},etag:'1'}}],settings:{}};
 let account='a',writes=0;
 const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>{},openModal:()=>{},closeModal:()=>{},toast:()=>{},identity:()=>account});
 view.click({taskAction:'use-google-reviews'});state.tasks[0].taskConflict.remote.title='New Google change';
 view.click({taskAction:'confirm-google-reviews'});assert.equal(writes,0);assert.equal(state.tasks[0].title,'Local');assert.ok(state.tasks[0].taskConflict);
 view.click({taskAction:'use-google-reviews'});account='b';view.click({taskAction:'confirm-google-reviews'});
 assert.equal(writes,0);assert.equal(state.tasks[0].title,'Local');assert.ok(state.tasks[0].taskConflict);
});

test('Google review confirmation tolerates database key reordering without accepting changed values',()=>{
 const state={tasks:[{id:'review',title:'Local',googleTask:{account:'a',id:'remote'},taskConflict:{remote:{title:'Google',done:true,deleted:false},etag:'1'}}],settings:{}};let writes=0;
 const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>{},openModal:()=>{},closeModal:()=>{},toast:()=>{},identity:()=> 'a'});
 view.click({taskAction:'use-google-reviews'});
 state.tasks[0].taskConflict={etag:'1',remote:{deleted:false,done:true,title:'Google'}};
 view.click({taskAction:'confirm-google-reviews'});assert.equal(writes,1);assert.equal(state.tasks[0].title,'Google');assert.equal(state.tasks[0].taskConflict,undefined);
});

test('task selection and revealed archive actions are labelled, compact and operable',()=>{
 const state={tasks:[{id:'a',title:'One'}],settings:{}};
 const view=createTaskView({getState:()=>state,save:()=>{},render:()=>{},esc:String,today:()=> '2026-11-03',openModal:()=>{},closeModal:()=>{},toast:()=>{}});
 let html=view.html();
 assert.match(html,/data-task-action="toggle-selection"[\s\S]*?<small>Select tasks<\/small>/);
 assert.match(html,/class="task-archive-reveal" data-task-archive="a"[\s\S]*?<small>Archive<\/small>/);
 view.click({taskAction:'toggle-selection'});html=view.html();
 assert.match(html,/data-task-action="select-all"[\s\S]*?<small>Select all<\/small>/);
 assert.match(html,/data-task-select="a"/);
 assert.match(html,/0 selected/);
 view.changed({dataset:{taskSelect:'a'},checked:true});html=view.html();assert.match(html,/1 selected/);
 assert.equal((html.match(/<small>Cancel<\/small>/g)||[]).length,1);
 view.click({taskAction:'toggle-selection'});assert.doesNotMatch(view.html(),/data-task-select="a"/);
});

test('Done button toggles task completion, offers undo, and selection mode keeps actions separate',()=>{
 const state={tasks:[{id:'a',title:'One',date:'2026-11-06',done:false}],settings:{}};let writes=0,renders=0,message='';
 const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>renders++,esc:String,today:()=> '2026-11-04',openModal:()=>{},closeModal:()=>{},toast:x=>message=x});
 let html=view.html();assert.match(html,/class="task-done-button[^"]*" data-task-done="a"/);assert.doesNotMatch(html,/data-task-check="a"|data-task-reschedule="a"|data-task-duplicate="a"/);
 view.click({taskDone:'a'});assert.equal(state.tasks[0].done,true);assert.equal(writes,1);assert.match(message,/Undo/);assert.match(view.html(),/task-done-button is-done/);assert.match(view.html(),/✓/);
 view.click({taskAction:'undo-completion'});assert.equal(state.tasks[0].done,false);assert.equal(writes,2);
 view.click({taskDone:'a'});view.click({taskDone:'a'});assert.equal(state.tasks[0].done,true);assert.equal(writes,3);
 view.click({taskAction:'toggle-selection'});html=view.html();assert.doesNotMatch(html,/data-task-done="a"/);assert.match(html,/data-task-select="a"/);assert.match(html,/task-selection-toolbar/);view.click({editTask:'a'});assert.equal(state.tasks[0].done,true);
});


test('custom list deletion preserves task records locally and offers reversible reassignment',()=>{
 const task={id:'t1',title:'Keep this task',notes:'Keep notes',date:'2026-11-06',time:'09:30',done:true,listId:'work',recurrence:{frequency:'weekly'}};
 const state={tasks:[task],settings:{taskLists:[{id:'work',title:'Work',colour:'#123456'}],taskListOrder:['work','local'],taskListPins:['work'],taskView:{list:'work'}}};let writes=0,dialog='',renders=0,message='';
 const view=createTaskView({getState:()=>state,save:()=>writes++,render:()=>renders++,esc:String,today:()=> '2026-11-04',openModal:(_title,body)=>dialog=body,closeModal:()=>{},toast:x=>message=x});
 assert.match(view.html(),/Something to get done…/);assert.match(view.html(),/Something to do regularly…/);assert.match(view.html(),/Saved to your task list/);assert.match(view.html(),/Appears in Day View/);assert.doesNotMatch(view.html(),/How Rituals work|Add a Task|Add a Ritual/);
 view.click({taskAction:'reorder'});assert.match(view.html(),/data-task-delete-list="work"/);assert.match(view.html(),/Delete list:/);assert.doesNotMatch(view.html(),/data-task-delete-list="local"/);
 view.click({taskDeleteList:'work'});assert.match(dialog,/Are you sure you want to delete/);assert.match(dialog,/preserve these tasks and move them to My tasks/);
 view.click({taskAction:'confirm-delete-list',listId:'work'});assert.equal(task.listId,'local');assert.deepEqual([task.title,task.notes,task.date,task.time,task.done,task.recurrence.frequency],['Keep this task','Keep notes','2026-11-06','09:30',true,'weekly']);assert.deepEqual(state.settings.taskLists,[]);assert.equal(state.settings.taskView.list,'all');assert.match(view.html(),/undo-delete-list/);assert.equal(writes,1);
 view.click({taskAction:'undo-delete-list'});assert.equal(task.listId,'work');assert.equal(state.settings.taskLists[0].id,'work');assert.deepEqual(state.settings.taskListOrder,['work','local']);assert.deepEqual(state.settings.taskListPins,['work']);assert.equal(writes,2);assert.match(message,/restored/);
});

test('Google task lists are not exposed to deletion controls',()=>{const state={tasks:[],settings:{taskLists:[{id:'gt:work',title:'Google work',googleList:{id:'work',account:'a'}}]}};const view=createTaskView({getState:()=>state,save:()=>{},render:()=>{},esc:String,today:()=> '2026-11-04',openModal:()=>{},closeModal:()=>{},toast:()=>{}});view.click({taskAction:'reorder'});assert.doesNotMatch(view.html(),/data-task-delete-list="gt:work"/);});

test('pending deletion is separate from active tasks, and All tasks clears Today without changing opening preference',()=>{
 const state={settings:{taskView:{list:'all',filter:'today',opening:'today'}},tasks:[
  {id:'later',title:'Later',date:'2040-06-01'},
  {id:'pending',title:'Pending',deleted:true,taskSyncError:'Unresolved'}
 ]};
 const view=createTaskView({getState:()=>state,save:()=>true,render:()=>{},esc:String,today:()=> '2040-05-01'});
 assert.match(view.html(),/No tasks due today/);assert.match(view.html(),/Hidden tasks with sync questions \(1\) · across all lists/);
 assert.doesNotMatch(view.html(),/data-task-row="later"|data-task-row="pending"/);
 view.click({tlist:'all'});
 assert.equal(state.settings.taskView.opening,'today');
 assert.match(view.html(),/data-task-row="later"/);assert.doesNotMatch(view.html(),/data-task-row="pending"/);
});
test('explicit task recovery never applies a pending deletion and rejects changed Google data or account',()=>{
 const task={id:'pending',title:'Local title',notes:'Local note',deleted:true,priority:'urgent',goal:'Keep goal',googleTask:{account:'a',id:'remote',list:'list'},taskConflict:{etag:'1',remote:{title:'Google title',notes:'Google note',deleted:false,done:false}}};
 const state={settings:{taskView:{list:'all',filter:'today',opening:'today'}},tasks:[task]};
 let account='a',writes=0,allowed=true,html='';
 const view=createTaskView({getState:()=>state,save:()=>{writes++;return allowed;},render:()=>{},esc:String,today:()=> '2040-05-01',openModal:(_title,body)=>html=body,closeModal:()=>{},toast:()=>{},identity:()=>account});
 view.click({taskReview:'pending'});assert.match(html,/Restore Google task to Unbound/);
 assert.doesNotMatch(html,/Keep Unbound fields/);
 view.click({taskResolve:'pending',choice:'local'});assert.equal(writes,0);
 task.taskConflict.etag='2';view.click({taskResolve:'pending',choice:'restore'});assert.equal(writes,0);
 view.click({taskReview:'pending'});account='b';view.click({taskResolve:'pending',choice:'restore'});assert.equal(writes,0);
 account='a';view.click({taskReview:'pending'});allowed=false;view.click({taskResolve:'pending',choice:'restore'});assert.equal(task.deleted,true);
 allowed=true;view.click({taskResolve:'pending',choice:'restore'});assert.equal(writes,2);
 assert.equal(task.googleTask.id,'remote');assert.equal(task.googleTask.etag,'2');
 assert.equal(task.title,'Google title');assert.equal(task.deleted,false);assert.equal(task.goal,'Keep goal');
 assert.equal(task.priority,'urgent');assert.equal(task.taskConflict,undefined);assert.equal(state.settings.taskView.filter,'all');
});

test('hidden task review counts follow the selected list without mixing in active tasks',()=>{
 const state={settings:{taskLists:[{id:'appraisal',title:'Appraisal'}]},tasks:[
  {id:'active',title:'An active task',listId:'appraisal'},
  {id:'hidden-local',title:'Hidden local task',deleted:true,taskSyncUncertain:{kind:'create'}},
  {id:'hidden-appraisal',title:'Hidden appraisal task',listId:'appraisal',deleted:true,taskConflict:{reason:'missing'}},
  {id:'resolved',title:'Already dealt with',deleted:true}
 ]};
 const view=createTaskView({getState:()=>state,save:()=>true,render:()=>{},esc:String,today:()=> '2040-05-01'});
 assert.match(view.html(),/Hidden tasks with sync questions \(2\) · across all lists/);
 assert.doesNotMatch(view.html(),/Already dealt with/);
 view.click({tlist:'local'});
 assert.match(view.html(),/No active tasks in this list/);
 assert.match(view.html(),/Hidden tasks with sync questions \(1\) · in this list/);
 assert.match(view.html(),/Hidden local task[\s\S]*My tasks · Previous Google save not confirmed/);
 assert.doesNotMatch(view.html(),/Hidden appraisal task/);
 view.click({tlist:'appraisal'});
 assert.match(view.html(),/data-task-row="active"/);
 assert.match(view.html(),/Hidden tasks with sync questions \(1\) · in this list/);
 assert.match(view.html(),/Hidden appraisal task[\s\S]*Appraisal · Linked task not found in Google/);
 assert.doesNotMatch(view.html(),/Hidden local task|data-task-row="hidden-appraisal"/);
});

test('a missing Google copy gives useful next steps without authorising any changes',()=>{
 const task={id:'missing',title:'Still needed',deleted:true,googleTask:{account:'a',id:'remote',list:'g'},taskConflict:{reason:'missing',local:{title:'Still needed',deleted:true}}};
 const state={settings:{},tasks:[task]},before=structuredClone(state);let body='',writes=0;
 const view=createTaskView({getState:()=>state,save:()=>{writes++;return true;},render:()=>{},esc:String,today:()=> '2040-05-01',openModal:(_title,html)=>body=html,toast:()=>{},identity:()=> 'a'});
 view.click({taskReview:'missing'});
 assert.match(body,/did not find the linked task in Google Tasks/);
 assert.match(body,/does not confirm it was deleted/);
 assert.match(body,/matching account and list/);
 assert.match(body,/close this review without changing either list/);
 assert.doesNotMatch(body,/data-choice="(restore|remote|local)"|task-link-existing/);
 assert.match(body,/Recover as notebook task/);
 view.click({taskResolve:'missing',choice:'restore'});
 assert.equal(writes,0);
 assert.deepEqual(state,before);
});

test('a deleted review item can produce one safe notebook-only recovery record',()=>{
 const task={id:'google:<pending>',deleted:true,title:' Retain this task ',notes:'Keep the plan',date:'2027-02-09',time:'18:30',priority:'urgent',done:true,
  listId:'gt:list',taskConflict:{reason:'missing'},googleTask:{account:'x',base:{deleted:false}},parentId:'remote-parent',taskSyncError:'old'};
 const copy=notebookTaskRecovery(task);
 assert.deepEqual(copy,{id:'recovered-google%3A%3Cpending%3E',recoveredFromTaskId:task.id,listId:'local',title:'Retain this task',notes:'Keep the plan',date:'2027-02-09',time:'18:30',priority:'urgent',done:false});
 assert.deepEqual(notebookTaskRecovery({...task}),copy);
 assert.equal(task.deleted,true);assert.equal(task.googleTask.account,'x');
 assert.equal(notebookTaskRecovery({...task,taskConflict:{remote:{deleted:false}}}),null);
 assert.equal(notebookTaskRecovery({...task,deleted:false}),null);
 assert.equal(notebookTaskRecovery({...task,taskConflict:null,taskSyncError:null}),null);
 assert.equal(notebookTaskRecovery({...task,title:'  '}),null);
 assert.equal(notebookTaskRecovery({...task,date:'2027-02-30',time:'25:30'}).date,'');
 assert.equal(notebookTaskRecovery({...task,date:'bad',time:'25:30'}).time,'');
});

test('notebook recovery requires preview, rolls back a failed save and keeps the original review',()=>{
 const original={id:'missing',title:'Still needed',deleted:true,listId:'gt:list',taskConflict:{reason:'missing'}};
 const state={tasks:[original],settings:{}},source=structuredClone(original);
 let writes=0,allow=false;
 const view=createTaskView({getState:()=>state,save:options=>{assert.equal(options.skipGoogleTaskSync,true);writes++;return allow;},render:()=>{},esc:String,openModal:()=>{},closeModal:()=>{},toast:()=>{}});
 const action=choice=>view.click({taskResolve:original.id,choice});
 view.click({taskReview:original.id});action('recover-local');
 assert.equal(writes,0);
 action('recover-preview');action('recover-local');
 assert.equal(writes,1);assert.deepEqual(state.tasks,[source]);assert.equal(state.settings.taskView,undefined);
 allow=true;
 action('recover-local');
 assert.equal(writes,2);assert.equal(state.tasks.length,2);assert.deepEqual(state.tasks[0],source);
 view.click({taskReview:original.id});action('recover-preview');action('recover-local');
 assert.equal(writes,2);assert.equal(state.tasks.length,2);
});

test('large hidden sync reviews show an accurate count without drawing every task or saving changes',()=>{
 const state={settings:{},tasks:Array.from({length:1374},(_,i)=>({id:`r${i}`,title:`Hidden ${i}`,deleted:true,taskConflict:{reason:'missing'}}))};
 let writes=0;
 const view=createTaskView({getState:()=>state,save:()=>{writes++;return true;},render:()=>{},esc:String,today:()=> '2040-05-01'});
 let html=view.html();
 assert.match(html,/Hidden tasks with sync questions \(1374\) · across all lists/);
 assert.equal((html.match(/data-task-review=/g)||[]).length,20);
 assert.match(html,/20 of 1374 shown/);
 view.click({taskAction:'show-more-hidden'});
 html=view.html();
 assert.match(html,/class="planner-extra task-deletion-reviews" open/);
 assert.equal((html.match(/data-task-review=/g)||[]).length,40);
 assert.equal(writes,0);
 assert.equal(state.tasks.filter(t=>t.deleted).length,1374);
 view.click({tlist:'local'});
 assert.match(view.html(),/20 of 1374 shown/);
});
