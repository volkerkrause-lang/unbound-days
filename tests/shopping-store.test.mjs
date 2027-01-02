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
 assert.deepEqual(groupShoppingItems(items).map(g=>[g.key,g.items.map(x=>x.title)]),[['produce',['Apples']],['bakery',['Bread']],['chilled',['Milk']],['other',['Banana bread']],['',['Mystery item']]]);
});

test('malformed and duplicate branch records cannot supply numbers',()=>{
 assert.deepEqual(normaliseShoppingStores([null,{id:'<b>',name:'Branch'},{id:'id1',name:' '},{id:'id1',name:'First',aisles:[]},{id:'id1',name:'Duplicate'}]),[
  {id:'id1',name:'First',aisles:{}},
 ]);
});


test('all shopping views recognise grocery, general retail and packaged items without a shop profile',()=>{
 const cases={'500 g strawberries':'produce','sweet potato':'produce','green beans':'produce','butternut squash':'produce','milk':'chilled','Greek yoghurt':'chilled','cream cheese':'chilled','chocolate milk':'chilled','Haribo sweets':'confectionery','dark chocolate':'confectionery','crisps':'confectionery','2 cans tomatoes':'pantry','1 tin green beans':'pantry','apple cider vinegar':'pantry','sweet and spicy chicken':'protein','coffee':'drinks','ham':'protein','coconut milk':'pantry','black pepper':'pantry','frozen strawberries':'frozen','orange juice':'drinks','fresh salmon':'protein','USB-C charging cable':'electronics','AA batteries':'electronics','headphones':'electronics','cat food':'pets','toothpaste':'personal','kitchen roll':'household','socks':'clothing','light bulbs':'home','notebook':'stationery','mystery purchase':''};
 const items=Object.keys(cases).map((title,index)=>({title,index,done:index%2===0}));
 const original=structuredClone(items);
 for(const [title,key] of Object.entries(cases))assert.equal(suggestedShoppingAisle(title),key,title);
 const groups=groupShoppingItems(items);
 assert.equal(groups.flatMap(g=>g.items).length,items.length);
 for(const group of groups)for(const item of group.items)assert.equal(group.key,cases[item.title]);
 assert.deepEqual(items,original);
 assert.equal(groupShoppingItems([{title:'milk',shoppingAisle:'electronics'}])[0].key,'electronics','explicit aisle still overrides suggestion');
});
