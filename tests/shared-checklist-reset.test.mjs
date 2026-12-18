import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checklistReset,applyChecklistBatch} from '../shared-note-undo.js';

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
