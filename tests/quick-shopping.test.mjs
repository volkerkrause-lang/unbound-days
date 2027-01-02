import test from 'node:test';
import assert from 'node:assert/strict';
import {shoppingDestination,capturedShoppingLists,shoppingItems,addShoppingItems} from '../tasks.js';

const current={id:'shopping',title:' Shopping '};
const prior={id:'shopping-list',title:'Shopping List'};
const google={id:'gt:1',title:'Shopping',googleList:{account:'example'}};
const notebook=(taskLists)=>({settings:{taskLists},notes:[],tasks:[]});
test('reuse existing local Shopping, without silently sending items to Google',()=>{
 assert.equal(shoppingDestination(notebook([google,prior,current])),current);
 assert.equal(shoppingDestination(notebook([google,prior])),prior);
 assert.equal(shoppingDestination(notebook([google])),null);
});
test('find the local list that holds old captures without moving records',()=>{
 const state=notebook([current,prior,google]);
 state.notes=[{id:'n',quickCaptureDestination:'shopping'},{id:'other',quickCaptureDestination:'task'}];
 state.tasks=[{id:'milk',ideaId:'n',listId:prior.id},{id:'eggs',ideaId:'n',listId:prior.id},{id:'x',ideaId:'other',listId:current.id},{id:'y',ideaId:'n',listId:current.id,archived:true}];
 const original=structuredClone(state);
 assert.deepEqual(capturedShoppingLists(state),[prior]);
 assert.deepEqual(state,original);
});

test('the dedicated form includes both local lists without touching Google',()=>{
 const state=notebook([current,prior,google]);
 state.tasks=[{id:'1',listId:prior.id,title:'Milk'},{id:'2',listId:google.id,title:'Eggs'},{id:'3',listId:current.id,title:'Old',archived:true}];
 const source='note-id';
 addShoppingItems(state,['Bread'],()=> 'new-id',source);
 assert.deepEqual(shoppingItems(state).map(task=>task.title),['Milk','Bread']);
 assert.equal(state.tasks.at(-1).ideaId,source);
 assert.equal(state.tasks.at(-1).listId,current.id);
 assert.equal(state.settings.taskLists.length,3);
});

test('aisles keep unassigned items and copy excludes purchases while retaining quantities',async()=>{
 const {groupShoppingItems,copyShoppingText}=await import('../tasks.js');
 const items=[{title:'Sugar'},{title:'Milk',shoppingAisle:'chilled',done:true},{title:'Apples',shoppingAisle:'produce',shoppingQuantity:'2 bags'},{title:'Sponges',shoppingAisle:'unknown'}];
 const original=structuredClone(items);
 assert.deepEqual(groupShoppingItems(items).map(({key,items})=>[key,items.map(item=>item.title)]),[['produce',['Apples']],['chilled',['Milk']],['pantry',['Sugar']],['household',['Sponges']]]);
 assert.equal(copyShoppingText(items),'Sugar\nApples · 2 bags\nSponges');
 assert.deepEqual(items,original);
});
