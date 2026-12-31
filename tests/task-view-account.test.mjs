import {test} from 'node:test';import assert from 'node:assert/strict';import {createTaskView} from '../task-view.js';
function fixture(){
 let owner='A',blocked=false,saves=0;
 const make=label=>({tasks:[{id:'same-task',title:'Synthetic '+label,done:label==='B',archived:label==='B',listId:'list-'+label}],entries:{},settings:{taskLists:[{id:'list-'+label,title:'Synthetic private '+label}],taskListOrder:['local','list-'+label],taskListPins:[]},trash:[]});
 const A=make('A'),B=make('B');let state=A;
 const v=createTaskView({getState:()=>state,save(){saves++;return true},render(){},esc:String,today:()=> '2026-12-31',addDays:()=>'',openModal(){},closeModal(){},taskForm(){},tools(){},toast(){},identity:()=>'',notebookIdentity:()=>owner,blocked:()=>blocked});
 return {v,A,B,switch(){owner='B';state=B;},changeOwnerOnly(){owner='B';},replace(){state=structuredClone(state);},setBlocked(v){blocked=v},get state(){return state},get saves(){return saves}};
}
test('delete list undo works in same notebook but not across switched notebook accounts',()=>{
 const f=fixture();f.v.click({taskDeleteList:'list-A'});f.v.click({taskAction:'confirm-delete-list',listId:'list-A'});assert.equal(f.A.settings.taskLists.length,0);assert.equal(f.A.tasks[0].listId,'local');
 f.v.click({taskAction:'undo-delete-list'});assert.equal(f.A.settings.taskLists[0].title,'Synthetic private A');assert.equal(f.A.tasks[0].listId,'list-A');
 f.v.click({taskDeleteList:'list-A'});f.v.click({taskAction:'confirm-delete-list',listId:'list-A'});f.switch();const before=f.saves;f.v.click({taskAction:'undo-delete-list'});
 assert.deepEqual(f.B.settings.taskLists.map(x=>x.id),['list-B']);assert.deepEqual(f.B.settings.taskListOrder,['local','list-B']);assert.equal(f.saves,before);
 f.v.cancel();
});
test('same Google identity, same state identity but new Ringbound owner invalidates history',()=>{
 const f=fixture();f.v.click({taskDeleteList:'list-A'});f.v.click({taskAction:'confirm-delete-list',listId:'list-A'});f.changeOwnerOnly();f.v.click({taskAction:'undo-delete-list'});assert.equal(f.state.settings.taskLists.length,0);f.v.cancel();
});
test('state replacement and explicit lock invalidate private list/order snapshots',()=>{
 const f=fixture();f.v.click({taskDeleteList:'list-A'});f.v.click({taskAction:'confirm-delete-list',listId:'list-A'});f.replace();f.v.click({taskAction:'undo-delete-list'});assert.equal(f.state.settings.taskLists.length,0);
 f.v.click({taskAction:'reset-order'});f.v.cancel();f.v.click({taskAction:'undo-order'});assert.deepEqual(f.state.settings.taskListOrder,['local']);f.v.cancel();
});
test('completion, archive and list order undo cannot change identical task ID in another account',()=>{
 const f=fixture();f.v.click({taskDone:'same-task'});assert.equal(f.A.tasks[0].done,true);
 f.v.click({taskArchive:'same-task'});assert.equal(f.A.tasks[0].archived,true);
 f.v.click({tlistPin:'list-A'});assert.deepEqual(f.A.settings.taskListPins,['list-A']);
 f.switch();const before=f.saves;for(const taskAction of ['undo-completion','undo-archive','undo-order'])f.v.click({taskAction});
 assert.equal(f.B.tasks[0].done,true);assert.equal(f.B.tasks[0].archived,true);assert.deepEqual(f.B.settings.taskListPins,[]);assert.equal(f.saves,before);f.v.cancel();
});
test('blocked state does not write task or consume another section action',()=>{
 const f=fixture();f.setBlocked(true);assert.equal(f.v.click({taskDone:'same-task'}),true);assert.equal(f.A.tasks[0].done,false);assert.equal(f.v.click({action:'calendar'}),false);assert.equal(f.saves,0);f.v.cancel();
});
test('a delayed swipe archive after account switch cannot mutate another account task with the same ID',async()=>{
 const f=fixture();f.B.tasks[0].archived=false;
 const handlers={},row={dataset:{taskRow:'same-task'},style:{removeProperty(){},setProperty(){}},classList:{add(){},remove(){}}};
 const target={closest(selector){return selector==='[data-task-row]'?row:null;}};
 const root={dataset:{},scrollTop:0,isConnected:true,addEventListener(name,fn){handlers[name]=fn}};
 const prior=globalThis.document;globalThis.document={querySelector(selector){return selector==='.todo-cards'?root:null;}};
 try{
  f.v.restore();
  handlers.pointerdown({pointerType:'touch',clientX:1,clientY:10,target});
  handlers.pointermove({clientX:100,clientY:10});
  handlers.pointerup({clientX:100,clientY:10});
  f.switch();await new Promise(r=>setTimeout(r,180));
  assert.equal(f.B.tasks[0].archived,false);assert.equal(f.saves,0);
 }finally{f.v.cancel();if(prior===undefined)delete globalThis.document;else globalThis.document=prior;}
});

test('a stale delete-list confirmation cannot delete a matching list ID in the next account',()=>{
 const f=fixture();f.B.settings.taskLists=[{id:'list-A',title:'Synthetic B list'}];f.v.click({taskDeleteList:'list-A'});f.switch();f.v.click({taskAction:'confirm-delete-list',listId:'list-A'});
 assert.equal(f.B.settings.taskLists[0].title,'Synthetic B list');assert.equal(f.saves,0);f.v.cancel();
});
