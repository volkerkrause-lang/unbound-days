import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShoppingRows, createMealPlanner, isDuplicateRecipe, parseRecipeIngredient } from '../meal-planner.js';

test('parses common metric, kitchen and fractional ingredient quantities', () => {
  assert.deepEqual(parseRecipeIngredient('1 ½ cups flour'), {raw:'1 ½ cups flour',amount:1.5,unit:'cups',food:'flour'});
  assert.deepEqual(parseRecipeIngredient('2 eggs'), {raw:'2 eggs',amount:2,unit:'',food:'eggs'});
  assert.deepEqual(parseRecipeIngredient('½ lemon'), {raw:'½ lemon',amount:0.5,unit:'',food:'lemon'});
  assert.deepEqual(parseRecipeIngredient('a handful of parsley'), {raw:'a handful of parsley',amount:null,unit:'',food:'a handful of parsley'});
});

test('scales and consolidates the same recipe ingredients across planned meals', () => {
  const recipes=[{id:'r1',yield:2,ingredients:[parseRecipeIngredient('200 g pasta'),parseRecipeIngredient('1 onion')]}];
  const rows=buildShoppingRows([{recipeId:'r1',portions:4},{recipeId:'r1',portions:2}],recipes,[]);
  assert.equal(rows.length,2);
  assert.equal(rows.find(row=>row.food==='pasta').amount,600);
  assert.equal(rows.find(row=>row.food==='onion').amount,3);
});

test('does not request ingredients listed in the kitchen', () => {
  const recipes=[{id:'r1',yield:2,ingredients:[parseRecipeIngredient('200 g pasta'),parseRecipeIngredient('1 onion')]}];
  const rows=buildShoppingRows([{recipeId:'r1',portions:2}],recipes,['pasta']);
  assert.deepEqual(rows.map(row=>row.food),['onion']);
});

test('the four meal planner tabs change the active view and rerender', async () => {
  const originalDocument=globalThis.document;globalThis.document={addEventListener(){}};
  try{
    const state={entries:{}};let renders=0,saves=0;
    const planner=createMealPlanner({getState:()=>state,save:()=>saves++,render:()=>renders++,esc:String,makeId:()=>`id-${saves}`,toast:()=>{}});
    for(const view of ['cookbook','week','kitchen','shopping']){
      assert.equal(await planner.handle({mpView:view}),true);
      assert.equal(JSON.parse(state.entries['meal-planner:data']).view,view);
    }
    assert.equal(renders,4);
    assert.equal(saves,4);
  }finally{globalThis.document=originalDocument;}
});

test('only the same titled recipe at the same page is reported as a duplicate', () => {
  const first={title:'Roast tomato pasta',sourceUrl:'https://recipes.example/pasta?utm_source=newsletter'};
  assert.equal(isDuplicateRecipe(first,{title:'Roast tomato pasta',sourceUrl:'https://recipes.example/pasta#ingredients'}),true);
  assert.equal(isDuplicateRecipe(first,{title:'Lemon chickpea stew',sourceUrl:'https://recipes.example/pasta'}),false);
  assert.equal(isDuplicateRecipe(first,{title:'Roast tomato pasta',sourceUrl:'https://recipes.example/similar'}),false);
});

test('the dedicated calendar meal editor preserves recipe, slot and portion choices', () => {
  const originalDocument=globalThis.document;globalThis.document={addEventListener(){}};
  try{
    const state={entries:{'meal-planner:data':JSON.stringify({recipes:[{id:'stew',title:'Lentil stew',yield:2}],meals:[]})}};
    const planner=createMealPlanner({getState:()=>state,save(){},render(){},esc:String,makeId:()=>'',toast(){}});
    const blank=planner.calendarFields({}, {recipeRequired:true});
    assert.match(blank,/type="number" min="1" max="100" value="2"/u);
    assert.match(blank,/<select name="mealRecipeId" required>/u);
    const saved=planner.calendarFields({mealPlannerRecipeId:'stew',mealPlannerSlot:'Lunch',mealPlannerPortions:4});
    assert.match(saved,/<option value="stew" selected>Lentil stew/u);
    assert.match(saved,/<option selected>Lunch/u);
    assert.match(saved,/name="mealPortions" type="number" min="1" max="100" value="4"/u);
  }finally{globalThis.document=originalDocument;}
});

test('AI recipe uses an isolated prompt and imports only bounded recipe fields',async()=>{
 const {parseAIRecipe,mealAILaunch,mealAIPrompt}=await import('../meal-ai.js');
 const payload={title:'Lemon rice',yield:3,prepTime:10,cookTime:15,ingredients:['250 g rice','1 lemon'],instructions:['Cook the rice.','Stir in the lemon.'],image:'https://example.invalid/tracker',id:'existing',sourceUrl:'https://example.invalid/',notes:'Add zest to taste.'};
 assert.deepEqual(parseAIRecipe('Here you go:\n```json\n'+JSON.stringify(payload)+'\n```\nCopy the block.'),{title:payload.title,yield:3,prepTime:10,cookTime:15,ingredients:payload.ingredients,instructions:payload.instructions,notes:payload.notes});
 for(const value of [mealAIPrompt,'{"title":"Soup"}',JSON.stringify({...payload,yield:0}),JSON.stringify({...payload,ingredients:['1 onion\n1 carrot']}),JSON.stringify({...payload,instructions:[{step:'unsafe object'}]})])assert.throws(()=>parseAIRecipe(value));
 assert.equal(new URL(mealAILaunch('chatgpt').url).searchParams.get('q'),mealAIPrompt);
 assert.equal(mealAILaunch('constructor'),null);
});

test('calendar recipe displays the image, scaled ingredients and cooking method',()=>{
 const originalDocument=globalThis.document;globalThis.document={addEventListener(){}};
 try{
  const state={entries:{'meal-planner:data':JSON.stringify({recipes:[{id:'rice',title:'Rice dinner',yield:2,image:'https://example.test/rice.jpg',ingredients:[parseRecipeIngredient('200 g rice'),parseRecipeIngredient('1 onion')],instructions:['Simmer for 20 minutes.']}],meals:[]})}};
  const planner=createMealPlanner({getState:()=>state,save(){},render(){},esc:String,makeId:()=>'',toast(){}});
  const view=planner.calendarFields({mealPlannerRecipeId:'rice',mealPlannerPortions:4});
  assert.match(view,/rice\.jpg/);
  assert.match(view,/400 g rice/);
  assert.match(view,/2 onion/);
  assert.match(view,/Simmer for 20 minutes/);
  assert.match(view,/data-meal-shopping="rice"/);
  assert.match(view,/data-meal-share="rice"/);
  assert.match(view,/Change recipe/);
 }finally{globalThis.document=originalDocument;}
});
