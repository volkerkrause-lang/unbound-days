import test from 'node:test';
import assert from 'node:assert/strict';
import {shoppingDestination,capturedShoppingLists} from '../tasks.js';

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
