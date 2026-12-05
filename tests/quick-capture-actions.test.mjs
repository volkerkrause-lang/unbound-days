import test from 'node:test';
import assert from 'node:assert/strict';
import {captureDateIn,captureItems,capturePreview,quickCaptureIntent} from '../quick-capture.js';

const now=new Date(2026,11,5,12);
test('recognises a clear shopping list, not arbitrary punctuation',()=>{
 assert.equal(quickCaptureIntent('Shopping: milk, eggs; bread'),'shopping');
 assert.deepEqual(capturePreview('Shopping: milk, eggs; bread','shopping',now),{text:'milk\neggs\nbread',date:'',time:''});
 assert.equal(quickCaptureIntent('Nice thought, really'),'');
 assert.deepEqual(captureItems('- One\n2. Two\n','task'),['One','Two']);
});
test('extracts explicit dates and times without changing the original',()=>{
 assert.deepEqual(capturePreview('Call the dentist tomorrow at 10am','task',now),{text:'Call the dentist',date:'2026-12-06',time:'10:00'});
 assert.deepEqual(capturePreview('Remind me Friday at 6 pm to put the bins out','reminder',now),{text:'put the bins out',date:'2026-12-11',time:'18:00'});
 assert.deepEqual(capturePreview('Pay bill on 12/01/2027 at 17:00','task',now),{text:'Pay bill',date:'2027-01-12',time:'17:00'});
 assert.equal(captureDateIn(now,7),'2026-12-12');
 assert.equal(capturePreview('Pay bill in a week','task',now).date,'2026-12-12');
 assert.equal(capturePreview('Pay bill today','task',now).date,'2026-12-05');
 assert.equal(capturePreview('Pay bill on 31/02/2027','task',now).date,'');
 assert.equal(capturePreview('Call me later','reminder',now).date,'');
});

test('shopping recognises repeated dictated commands and clear separators',()=>{
 assert.deepEqual(captureItems('Buy strawberries and get chicken, and pick up red onions','shopping'),['strawberries','chicken','red onions']);
 assert.deepEqual(captureItems('get naan bread get tofu get rice get carrots onions','shopping'),['naan bread','tofu','rice','carrots','onions']);
 assert.deepEqual(captureItems('Shopping list buy blueberries. Then get yoghurt','shopping'),['blueberries','yoghurt']);
 assert.deepEqual(captureItems('shopping: 2 bags of apples and pasta, milk','shopping'),['2 bags of apples','pasta','milk']);
});
test('shopping keeps common joined product names, quantities and unrecognised phrases intact',()=>{
 const text='buy mac and cheese, 1.5 kg basmati rice, fish and chips and apples; sourdough bread';
 assert.deepEqual(captureItems(text,'shopping'),['mac and cheese','1.5 kg basmati rice','fish and chips','apples','sourdough bread']);
 assert.deepEqual(captureItems("Don't buy apples",'shopping'),["Don't buy apples"]);
 assert.deepEqual(captureItems('Buy strawberries and get chicken','task'),['Buy strawberries and get chicken']);
});

test('shopping separates a full run of familiar groceries even without punctuation',()=>{
 assert.deepEqual(captureItems('Milk eggs bread tomatoes chicken rice','shopping'),['Milk','eggs','bread','tomatoes','chicken','rice']);
 assert.deepEqual(capturePreview('buy two bottles of whole milk 1.5 kg basmati rice eggs red onions fish and chips','shopping',now),
   {text:'two bottles of whole milk\n1.5 kg basmati rice\neggs\nred onions\nfish and chips',date:'',time:''});
 assert.deepEqual(captureItems('oat milk bread flour butter chicken thighs orange juice','shopping'),
   ['oat milk','bread flour','butter','chicken thighs','orange juice']);
});

test('shopping honours spoken next-item separators without guessing unfamiliar phrases',()=>{
 assert.deepEqual(captureItems('favourite local sourdough next item artisan sambal and next item two jars of chutney','shopping'),
   ['favourite local sourdough','artisan sambal','two jars of chutney']);
 assert.deepEqual(captureItems('milk Highland chocolate eggs','shopping'),['milk Highland chocolate eggs']);
 assert.deepEqual(captureItems('Marks and Spencer sandwiches','shopping'),['Marks and Spencer sandwiches']);
 assert.deepEqual(captureItems('milk eggs bread','task'),['milk eggs bread']);
});
