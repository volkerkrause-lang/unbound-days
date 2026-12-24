import test from 'node:test';
import assert from 'node:assert/strict';
import {createGoogleEventDrafts,googleInsertId} from '../google-event-drafts.js';
test('pending drafts survive recreated store, are scoped, never silently evict, and remove only acknowledged draft',async()=>{
 const records=new Map();let scope='one';
 const options={scope:()=>scope,active:()=>true,read:async k=>records.get(k),write:async (v,k)=>records.set(k,v),max:2};
 const draft=id=>({id,values:{title:id},destination:'calendar'});
 const a=createGoogleEventDrafts(options);
 await a.keep(draft('first'));await a.keep(draft('second'));await assert.rejects(a.keep(draft('third')),/Too many/);
 const b=createGoogleEventDrafts(options);assert.equal((await b.list()).length,2);
 await b.keep({...draft('first'),values:{title:'edited'}});
 assert.equal((await b.list()).find(d=>d.id==='first').values.title,'edited');
 scope='two';assert.deepEqual(await b.list(),[]);scope='one';
 await b.remove('first');assert.deepEqual((await b.list()).map(d=>d.id),['second']);
});
test('Google insert id is stable across retries, valid base32hex, and rejected for arbitrary unsafe IDs',()=>{
 const uuid='11111111-1111-4111-8111-111111111111';
 assert.equal(googleInsertId(uuid),'rb11111111111141118111111111111111');
 assert.equal(googleInsertId(uuid),googleInsertId(uuid));
 assert.equal(googleInsertId('a/unsafe/id'),null);
});
