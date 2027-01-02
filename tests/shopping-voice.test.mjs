import test from 'node:test';
import assert from 'node:assert/strict';
import {matchShoppingVoice} from '../shopping-voice.js';

const list = [
  {id:'m', title:'Milk'}, {id:'f',title:'Fish & chips'}, {id:'e',title:'Eggs'},
  {id:'s',title:'Strawberries'}, {id:'r',title:'Red onions'},
  {id:'p1',title:'Pears'}, {id:'p2',title:'pears'},
  {id:'b',title:'Bread',done:true}, {id:'a',title:'Apples',archived:true},
  {id:'x',title:'Coffee',deleted:true}
];
test('explicit voice commands match exact pending names, including punctuation and case',()=>{
  assert.deepEqual(matchShoppingVoice('Please tick off MILK! Got the strawberries; mark the red onions as bought.',list),
    {ids:['m','s','r'],titles:['Milk','Strawberries','Red onions'],unmatched:[],ambiguous:[]});
});
test('deliberate item-only voice mode preserves product names with conjunctions',()=>{
  assert.deepEqual(matchShoppingVoice('milk and fish and chips and eggs',list).ids,['m','f','e']);
  assert.deepEqual(matchShoppingVoice('fish and chips',list).ids,['f']);
  assert.deepEqual(matchShoppingVoice('milk, milk',list).ids,['m']);
});
test('an exact whole name takes priority over splitting it',()=>{
  assert.deepEqual(matchShoppingVoice('check off fish and chips',[...list,{id:'fish',title:'Fish'},{id:'chips',title:'Chips'}]).ids,['f']);
});
test('no fuzzy matches, no finished or hidden rows, no ambiguous duplicates',()=>{
  assert.deepEqual(matchShoppingVoice('onions and pears and bread and apples and coffee',list),
    {ids:[],titles:[],unmatched:['onions','bread','apples','coffee'],ambiguous:['pears']});
});
test('negative and questioning speech cannot cause a partial completion',()=>{
  for(const s of ["don't tick off milk", 'milk and do not tick off eggs','did I get milk?', 'Milk?'])
    assert.deepEqual(matchShoppingVoice(s,list).ids,[]);
});
test('plain speech and a repeated command can match several groceries',()=>{
  const groceries=[...list,{id:'blue',title:'Blueberries'},{id:'c',title:'Chocolate'}];
  for(const spoken of ['tick off strawberries, blueberries and chocolate','strawberries blueberries chocolate','strawberries, blueberries, tick off strawberries, blueberries and chocolate'])
    assert.deepEqual(matchShoppingVoice(spoken,groceries).ids,['s','blue','c']);
  assert.deepEqual(matchShoppingVoice('milk red onions eggs',groceries).ids,['m','r','e']);
  assert.deepEqual(matchShoppingVoice('milk red onions eggs',[...groceries,{id:'mr',title:'Milk red onions'}]).ids,[]);
});

test('recognition alternatives recover a unique exact item without guessing',async()=>{
 const {matchShoppingRecognition,configureShoppingRecognition}=await import('../shopping-voice.js');
 const spoken=(...transcripts)=>transcripts.map(transcript=>({transcript}));
 assert.deepEqual(matchShoppingRecognition(spoken('red union','red onions','red onions'),list).ids,['r']);
 assert.deepEqual(matchShoppingRecognition(spoken('something','milk','eggs'),list).ids,[]);
 assert.deepEqual(matchShoppingRecognition(spoken('do not tick milk','milk'),list).ids,[]);
 assert.deepEqual(matchShoppingRecognition(spoken('milk','eggs'),list).ids,['m']);
 const recognizer={};configureShoppingRecognition(recognizer,list);assert.equal(recognizer.maxAlternatives,5);
 const {shoppingVoiceCandidates}=await import('../shopping-lists.js');
 assert.deepEqual(matchShoppingVoice('tomato',shoppingVoiceCandidates([{id:'a',title:'Tomatoes, finely chopped'}])).ids,['a']);
 assert.deepEqual(matchShoppingVoice('tomato',shoppingVoiceCandidates([{id:'a',title:'Tomatoes, finely chopped'},{id:'b',title:'Tomato'}])).ids,[]);
});
