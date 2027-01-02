import test from 'node:test';
import assert from 'node:assert/strict';
import {materializeMealList,mealListId,listItems,privateLists,createPrivateList,inPantry,combineShoppingRows,migrateManualShopping,addUniqueShopping} from '../shopping-lists.js';
import {restoreShoppingList,lists,isCentralShoppingTask} from '../tasks.js';
const makeState=()=>({tasks:[],notes:[],settings:{taskLists:[]},entries:{}});
const row=(food,amount,unit='g')=>({food,amount,unit,known:true,raw:amount+' '+unit+' '+food});
test('same day canonical list merges compatible amounts and never recreates removed ingredients',()=>{
 const s=makeState(),day='2027-01-02';
 s.entries['meal-shopping:'+day+':500 g flour']='true';
 const result=materializeMealList(s,day,[row('flour',500),row('flour',.5,'kg'),row('salmon',200)],{},'Dinner');
 assert.equal(result.listId,mealListId(day));assert.equal(listItems(s,result.listId).length,2);
 const flour=listItems(s,result.listId).find(x=>x.title==='flour');
 assert.equal(flour.shoppingQuantity,'1000 g');assert.equal(flour.done,false,'never mark a partly ticked combined item complete');
 flour.archived=true;
 const fish=listItems(s,result.listId).find(x=>x.title==='salmon');fish.done=true;
 materializeMealList(s,day,[row('flour',500),row('salmon',300)]);
 assert.deepEqual(listItems(s,result.listId).map(x=>[x.title,x.shoppingQuantity,x.done]),[['salmon','300 g',true]]);
 assert.equal(materializeMealList(s,day,[row('flour',500),row('salmon',300)]).changed,false);
 assert.equal(privateLists(s).length,1);
 assert.equal(listItems(s).length,0,'recipe list is not duplicated in the main list');
 assert.ok(!lists(s).some(l=>l.id===result.listId),'central shopping lists cannot be edited or moved to Google from the task-list editor');assert.ok(isCentralShoppingTask(s,fish));
});
test('legacy exact tick, manual edit and separate dates retain stable identities',()=>{
 const s=makeState(),d='2027-01-02',next='2027-01-03';
 s.entries['meal-shopping:'+d+':200 g salmon']='true';
 const a=materializeMealList(s,d,[row('salmon',200)]),b=materializeMealList(s,next,[row('salmon',200)]);
 assert.ok(listItems(s,a.listId)[0].done);assert.ok(!listItems(s,b.listId)[0].done);
 const item=listItems(s,a.listId)[0];item.shoppingEdited=true;item.shoppingQuantity='1 packet';item.title='Smoked salmon';
 materializeMealList(s,d,[row('salmon',400)]);
 assert.equal(item.shoppingQuantity,'1 packet');assert.equal(item.title,'Smoked salmon');
 assert.notEqual(item.id,listItems(s,b.listId)[0].id);
});
test('legacy manual shopping import is one-time and keeps ticks; favourites target selected list',()=>{
 const s=makeState(),d=createPrivateList(s,'shop-test','Electronics');
 assert.ok(migrateManualShopping(s,{manualShopping:['Milk','Apples'],manualShoppingChecked:{0:true}}));
 assert.ok(!migrateManualShopping(s,{manualShopping:['Milk','Apples'],manualShoppingChecked:{0:true}}));
 assert.equal(listItems(s).length,2);assert.equal(listItems(s).find(x=>x.title==='Milk').done,true);
 let i=0;const id=()=>String(++i);
 assert.equal(addUniqueShopping(s,d.id,['USB cable','usb cable','Haribo'],id),2);
 assert.equal(restoreShoppingList(s,{items:[{title:'Haribo'},{title:'Socks',shoppingAisle:'clothing'}]},id,d.id),1);
 assert.equal(listItems(s,d.id).length,3);assert.equal(listItems(s).length,2);
});
test('pantry matching is exact and local; preserves legitimate differences',()=>{
 const pantry=['  Flour ','olive oil','milk','Kitchen roll'];
 for(const name of ['flour','250 g flour','olive oil','2 ml olive oil','kitchen roll'])assert.ok(inPantry(name,pantry),name);
 for(const name of ['almond flour','coconut milk','salmon','milk chocolate'])assert.ok(!inPantry(name,pantry),name);
 assert.equal(combineShoppingRows([row('water',1,'l'),row('water',250,'ml'),row('water',1,'cup')]).length,2);
});

test('explicit re-add revives selected ingredients only; passive reopening does not',()=>{
 const state={settings:{taskLists:[]},entries:{},tasks:[]};
 const day='2027-01-02',rows=[{food:'salmon',unit:'g',known:true,amount:200,raw:'200 g salmon'},{food:'rice',unit:'g',known:true,amount:100,raw:'100 g rice'}];
 const {listId}=materializeMealList(state,day,rows);
 for(const task of state.tasks){task.archived=true;task.done=true;}
 materializeMealList(state,day,rows);
 assert.equal(listItems(state,listId).length,0);
 materializeMealList(state,day,rows,{},'',rows.slice(0,1));
 assert.equal(listItems(state,listId).length,1);
 assert.equal(listItems(state,listId)[0].title,'salmon');
 assert.equal(listItems(state,listId)[0].done,false);
});
