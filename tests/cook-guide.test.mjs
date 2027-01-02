import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCookGuide,cookingDurations,cookingTemperatures,renderCookGuide,remainingTimerSeconds} from '../cook-guide.js';
test('preparation and equipment are inferred but original recipe steps remain intact',()=>{
  const instructions=['Peel and chop potatoes.','Preheat the oven to 200°C.','Roast for 20–25 minutes, until tender.','Slice after resting.'];
  const guide=buildCookGuide({ingredients:[{raw:'2 carrots, sliced'},'200 g potatoes'],instructions,prepTime:10,cookTime:25});
  assert.ok(guide.equipment.includes('Oven'));
  assert.ok(guide.equipment.includes('Knife and chopping board'));
  assert.ok(guide.preparation.includes('Prepare: 2 carrots, sliced'));
  assert.ok(guide.preparation.includes('Peel and chop potatoes.'));
  assert.ok(!guide.preparation.includes('Slice after resting.'));
  assert.deepEqual(guide.steps.map(x=>x.text),instructions);
  assert.equal(guide.steps[2].durations[0].seconds,1200);
  assert.equal(guide.steps[2].durations[0].maxSeconds,1500);
  assert.deepEqual(guide.steps[1].temperatures,['200°C']);
});
test('only explicit time units and temperature units create timers and labels',()=>{
  assert.deepEqual(cookingDurations('Add 3 eggs and stir until smooth.'),[]);
  assert.deepEqual(cookingTemperatures('Add 200 g flour.'),[]);
  assert.equal(cookingDurations('Bake for 1 hour 30 minutes.')[0].seconds,5400);
  assert.equal(cookingDurations('Beat for 45 seconds.')[0].seconds,45);
  assert.deepEqual(cookingTemperatures('Gas mark 4, 180°C / 350°F'),['Gas mark 4','180°C','350°F']);
});
test('timer calculations use deadlines rather than elapsed interval counts',()=>{
  assert.equal(remainingTimerSeconds(12000,10000),2);
  assert.equal(remainingTimerSeconds(12000,11500),1);
  assert.equal(remainingTimerSeconds(12000,14000),0);
});
test('render preserves text safely, exposes both views and no invented time button',()=>{
  const html=renderCookGuide({id:'recipe',title:'Example',instructions:['Mix <herbs> until smooth.','Simmer for 5 minutes.']});
  assert.match(html,/data-cg-mode="timeline"/);
  assert.match(html,/data-cg-mode="steps"/);
  assert.match(html,/&lt;herbs&gt;/);
  assert.match(html,/data-cg-seconds="300"/);
  assert.equal((html.match(/data-cg-timer=/g)||[]).length,1);
  assert.match(html,/Keep Ringbound open and awake/);
});
test('AI prefixes feed setup checklists without duplicating cooking steps',()=>{
  const guide=buildCookGuide({instructions:['Equipment: oven, roasting tin, knife','Prepare: Chop potatoes.','Preheat oven to 190°C fan.','Roast for 25 minutes until tender.']});
  assert.deepEqual(guide.equipment,['oven','roasting tin','knife']);
  assert.deepEqual(guide.preparation,['Chop potatoes.']);
  assert.equal(guide.steps.length,2);
  assert.equal(guide.steps[1].durations[0].seconds,1500);
});

test('full guide separates leading prep, including parboiling, while preserving exact original cooking sequence',()=>{
 const instructions=['Chop the carrots.','Pre-boil the potatoes for 5 minutes.','Preheat oven to 180°C.','Fry the onions for 2 minutes.','Slice the cooked onions.','Roast for 20 minutes.'];
 const guide=buildCookGuide({ingredients:['200 g potatoes','1 carrot'],instructions});
 assert.deepEqual(guide.preparationSteps.map(x=>x.text),instructions.slice(0,3));
 assert.deepEqual(guide.cookingSteps.map(x=>x.text),instructions.slice(3));
 assert.equal(guide.preparationSteps[1].durations[0].seconds,300);
 assert.deepEqual(guide.steps.map(x=>x.text),instructions);
 const mixed=buildCookGuide({instructions:['Chop carrots, then fry for 5 minutes.','Slice cooked carrots.']});
 assert.deepEqual(mixed.cookingSteps.map(x=>x.text),['Chop carrots, then fry for 5 minutes.','Slice cooked carrots.']);
 const html=renderCookGuide({id:'fixture',title:'Recipe <safe>',instructions},{portions:4,ingredients:['400 g potatoes']});
 for(const section of ['ingredients','equipment','prep','process'])assert.match(html,new RegExp('data-cg-section="'+section+'"'));
 assert.match(html,/400 g potatoes/);assert.match(html,/Recipe &lt;safe&gt;/);assert.match(html,/data-cg-phase="Preparation 2"/);assert.match(html,/data-cg-seconds="300"/);
});

test('edited equipment and preparation boundary are explicit, including empty equipment',()=>{
 const guide=buildCookGuide({ingredients:['2 carrots, sliced'],instructions:['Parboil for 4 minutes.','Chop onions.','Roast for 20 minutes.'],guideLayout:{equipment:[],preparationCount:1,preparationNotes:['Rinse carrots.']}});
 assert.deepEqual(guide.equipment,[]);
 assert.deepEqual(guide.preparation,['Rinse carrots.']);
 assert.deepEqual(guide.preparationSteps.map(x=>x.text),['Parboil for 4 minutes.']);
 assert.deepEqual(guide.cookingSteps.map(x=>x.text),['Chop onions.','Roast for 20 minutes.']);
 const html=renderCookGuide({id:'fixture',instructions:['Simmer.']},{editable:true});
 for(const section of ['ingredients','equipment','prep','process'])assert.match(html,new RegExp('data-cg-edit="'+section+'"'));
});
