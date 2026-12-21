import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedChecklistDraft,fillSharedChecklist} from '../shared-notes.js';
test('shopping checklist trims blanks and duplicates while preserving quantities and order',()=>{
 const items=['  400 g rice ','2 onions','','400 g rice','1 tbsp oil'];
 assert.deepEqual(sharedChecklistDraft(' Thai curry · shopping list ',items),{title:'Thai curry · shopping list',items:['400 g rice','2 onions','1 tbsp oil']});
 assert.deepEqual(items,['  400 g rice ','2 onions','','400 g rice','1 tbsp oil']);
 assert.throws(()=>sharedChecklistDraft('Empty',[]),/no items/i);
 assert.throws(()=>sharedChecklistDraft('Long',['x'.repeat(2001)]),/shorter/i);
});
test('copy creates tick-list entries only and resumes without duplicating a committed item',async()=>{
 const entries=[],added=[],read=async()=>({entries});
 const add=async p=>{added.push(p);entries.push({kind:p.kind,body:p.body});if(p.body==='2 onions'&&added.length===2)throw Error('Connection interrupted');};
 const items=['400 g rice','2 onions','1 tbsp oil'];
 await assert.rejects(fillSharedChecklist('note-id',items,read,add),/interrupted/);
 const progress=[];
 assert.equal(await fillSharedChecklist('note-id',items,read,add,()=>true,(n,total)=>progress.push([n,total])),true);
 assert.deepEqual(entries.map(x=>x.body),items);assert.equal(added.length,3);assert.ok(added.every(x=>x.id==='note-id'&&x.kind==='check'));assert.deepEqual(progress,[[1,3],[2,3],[3,3]]);
});
test('copy stops when the account or active dialog changes',async()=>{
 let active=true,adds=0;
 assert.equal(await fillSharedChecklist('note',['a','b'],async()=>({entries:[]}),async()=>{adds++;active=false},()=>active),false);
 assert.equal(adds,1);
});

test('day shopping grouping recognises generated list names only; recipe share excludes personal notes',async()=>{
 const {isShoppingPin,shoppingShareTitle,recipeShareParts}=await import('../shared-notes.js');
 assert.equal(isShoppingPin({title:'Shopping List'}),true);
 assert.equal(isShoppingPin({title:'Thai curry · shopping list'}),true);
 assert.equal(isShoppingPin({title:'Family plans'}),false);
 assert.equal(shoppingShareTitle('Dinner'),'Dinner · shopping list');
 const parts=recipeShareParts([{title:'Curry',portions:2,ingredients:['Rice','Rice','Oil'],instructions:['Cook for 10 minutes'],notes:'PRIVATE'}]);
 assert.deepEqual(parts.items,['Rice','Oil']);
 assert.match(parts.bodies.join(' '),/Cook for 10 minutes/);
 assert.doesNotMatch(parts.bodies.join(' '),/PRIVATE/);
});
