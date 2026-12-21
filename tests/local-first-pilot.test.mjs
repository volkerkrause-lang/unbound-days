import test from 'node:test';
import assert from 'node:assert/strict';
import {recordDelta,mergeRecordDelta} from '../scripts/local-first-pilot.mjs';
const card=(id,text)=>({id,deck:'deck',sides:[text,'answer']});
const key=id=>'learning:card:'+id;
test('flashcard pilot sends one changed record, preserves unrelated data, and repeats safely',()=>{
 const base={'non-learning-entry':'x'.repeat(5_000_000),[key('a')]:card('a','old'),[key('b')]:card('b','other')};
 const local={...base,[key('a')]:card('a','new')},remote={...base,[key('b')]:card('b','remote edit')};
 const changes=recordDelta(base,local);
 assert.equal(changes.length,1);assert(JSON.stringify(changes).length<500);
 assert(JSON.stringify(local).length>5_000_000);
 const result=mergeRecordDelta(remote,changes);
 assert.deepEqual(result.conflicts,[]);assert.equal(result.entries[key('a')].sides[0],'new');assert.equal(result.entries[key('b')].sides[0],'remote edit');
 assert.equal(result.entries['non-learning-entry'],base['non-learning-entry']);
 assert.deepEqual(mergeRecordDelta(result.entries,changes),result);
 console.log('Synthetic single-card delta: '+new TextEncoder().encode(JSON.stringify(changes)).byteLength+' bytes vs '+new TextEncoder().encode(JSON.stringify(local)).byteLength+' bytes of entries.');
});
test('offline simultaneous edits and stale changes to deleted flashcards are preserved for review',()=>{
 const base={[key('a')]:card('a','old')},local={[key('a')]:card('a','my edit')};
 const tombstone={...base[key('a')],deleted:true};
 for(const remote of [{[key('a')]:card('a','other edit')},{[key('a')]:tombstone}]){
  const result=mergeRecordDelta(remote,recordDelta(base,local));
  assert.equal(result.conflicts.length,1);
  assert.deepEqual(result.entries,remote);assert.deepEqual(result.conflicts[0].local,local[key('a')]);
 }
 const deletion=recordDelta(base,{[key('a')]:tombstone});
 const deleted=mergeRecordDelta(base,deletion);assert.equal(deleted.entries[key('a')].deleted,true);
 assert.deepEqual(mergeRecordDelta(deleted.entries,deletion),deleted);
 assert.throws(()=>recordDelta(base,{}),/explicit tombstone required/);
});
