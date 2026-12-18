import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checklistReset,applyChecklistBatch,historyRecord,reverseSharedChange} from '../shared-note-undo.js';

test('reset selects only ticked items from the intended checklist',()=>{
 const note={parents:{inner:'section'},entries:[
  {id:'top',kind:'check',done:true,version:4},{id:'inner',kind:'check',done:true,version:8},
  {id:'pending',kind:'check',done:false,version:1},{id:'text',kind:'text',done:true,version:1}
 ]};
 assert.deepEqual(checklistReset(note),[{entry:'top',done:false,version:4}]);
 assert.deepEqual(checklistReset(note,'section'),[{entry:'inner',done:false,version:8}]);
});

test('reset undo only records successful writes and never retries a version conflict',async()=>{
 const items=Array.from({length:8},(_,entry)=>({entry,version:2,done:false}));
 const called=[];
 const result=await applyChecklistBatch(items,async change=>{
  called.push(change.entry);
  if(change.entry===1)throw Error('This entry changed elsewhere.');
 });
 assert.deepEqual(called,[0,1,2,3]);
 assert.deepEqual(result.restore, [0,2,3].map(entry=>({entry,version:3,done:true})));
 assert.equal(result.failed,5);
});

test('undo and redo a tick with the latest version, without a display timeout',()=>{
 const undo=historyRecord(reverseSharedChange('tick',{entry:'one',version:4,done:true},{done:false}));
 assert.equal(undo.direction,'undo');assert.equal(undo.expires,Infinity);
 const redo=historyRecord(reverseSharedChange(...undo.action,{done:true}),'undo');
 assert.equal(redo.direction,'redo');
 assert.deepEqual(redo.action,['tick',{entry:'one',version:6,done:true}]);
});

test('a deletion receipt expires and redo does not remove a newly populated subtree',()=>{
 const undo=historyRecord(reverseSharedChange('delete_entry',{entry:'one',version:4},{}, {receipt:'secret'}));
 assert.ok(undo.expires>Date.now()&&undo.expires<=Date.now()+285000);
 const redo=historyRecord(reverseSharedChange(...undo.action),'undo');
 assert.equal(redo.direction,'redo');
 assert.equal(redo.action[1].version,5);
 assert.equal(redo.action[1].onlyItem,true);
 assert.equal(reverseSharedChange('restore_entry',{entry:'one',version:4,withChildren:true}),null);
});
