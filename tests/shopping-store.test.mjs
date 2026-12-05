import assert from 'node:assert/strict';
import test from 'node:test';
import {groupShoppingItems, normaliseShoppingStores, suggestedShoppingAisle} from '../tasks.js';

test('suggestions recognise groceries while leaving unknown items unsorted',()=>{
 const expected={
  'Strawberries':'produce','red onions':'produce','garlic naan bread':'bakery',
  'frozen peas':'frozen','frozen ready meal':'frozen','onion powder':'pantry','Tomato soup':'pantry','tinned salmon':'pantry','Fresh salmon':'protein',
  'chicken breast':'protein','oat milk':'chilled','orange juice':'drinks','peanut butter':'pantry',
  'washing-up liquid':'household','cooking thing':'',
 };
 for(const [title,section] of Object.entries(expected))assert.equal(suggestedShoppingAisle(title),section,title);
});

test('store layouts retain only shopper-supplied numbers and group in aisle order',()=>{
 const [profile]=normaliseShoppingStores([{id:'my-shop',name:'  Branch   name  ',aisles:{produce:'8',bakery:1,chilled:'',other:'2a',frozen:1000,pantry:true,unknown:4}}]);
 assert.deepEqual(profile,{id:'my-shop',name:'Branch name',aisles:{produce:8,bakery:1}});
 const items=[{title:'Apples'},{title:'Milk'},{title:'Bread'},{title:'Mystery item'},{title:'Banana bread',shoppingAisle:'other'}];
 assert.deepEqual(groupShoppingItems(items,profile).map(g=>[g.label,g.aisleNumber,g.items.map(item=>item.title)]),[
  ['Bakery',1,['Bread']],['Fruit & veg',8,['Apples']],['Dairy & chilled',undefined,['Milk']],
  ['Other',undefined,['Banana bread']],['Unsorted',undefined,['Mystery item']],
 ]);
 assert.equal(groupShoppingItems(items,{}).find(g=>g.key==='produce').aisleNumber,undefined);
 assert.deepEqual(groupShoppingItems(items),[{key:'other',label:'Other',items:[items[4]]},{key:'',label:'Unsorted',items:items.slice(0,4)}]);
});

test('malformed and duplicate branch records cannot supply numbers',()=>{
 assert.deepEqual(normaliseShoppingStores([null,{id:'<b>',name:'Branch'},{id:'id1',name:' '},{id:'id1',name:'First',aisles:[]},{id:'id1',name:'Duplicate'}]),[
  {id:'id1',name:'First',aisles:{}},
 ]);
});
