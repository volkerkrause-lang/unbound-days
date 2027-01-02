import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShoppingRows, createMealPlanner, isDuplicateRecipe, parseRecipeIngredient, remainingShoppingLines, recipeCategory, planCookbookImport } from '../meal-planner.js';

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
    assert.match(blank,/<select name="mealRecipeId" required class="mp-native-recipe"/u);
    const saved=planner.calendarFields({mealPlannerRecipeId:'stew',mealPlannerSlot:'Lunch',mealPlannerPortions:4});
    assert.match(saved,/<option value="stew" selected>Lentil stew/u);
    assert.match(saved,/<option selected>Lunch/u);assert.match(planner.calendarFields({mealPlannerRecipeId:'stew',mealPlannerSlot:'Dessert'}),/<option selected>Dessert/u);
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
  assert.match(view,/data-meal-calendar-photo-file="rice"/);
  assert.match(view,/data-meal-calendar-photo-ai/);
  assert.match(view,/Change recipe/);
 }finally{globalThis.document=originalDocument;}
});

test('Calendar uses the complete current cookbook, with archived recipes available only for their existing appointments',()=>{
 const originalDocument=globalThis.document;globalThis.document={addEventListener(){}};
 try{
  const state={entries:{}},recipes=[{id:'a',title:'Thai paste'},{id:'b',title:'Paella'},{id:'c',title:'Old soup',removedFromCookbook:true}];
  const put=()=>state.entries['meal-planner:data']=JSON.stringify({recipes,meals:[]});
  put();
  const planner=createMealPlanner({getState:()=>state,save(){},render(){},esc:String,makeId:()=>'',toast(){}});
  let html=planner.calendarFields({}, {recipeRequired:true});
  assert.match(html,/data-meal-picker-count>2 saved recipes/);
  assert.ok(html.indexOf('name="mealRecipeId"')<html.indexOf('Create recipe with AI'));
  assert.match(html,/Thai paste/);assert.match(html,/Paella/);assert.doesNotMatch(html,/Old soup/);
  recipes.push({id:'d',title:'New recipe'});put();
  html=planner.calendarFields();assert.match(html,/data-meal-picker-count>3 saved recipes/);assert.match(html,/New recipe/);
  assert.match(planner.calendarFields({mealPlannerRecipeId:'c'}),/value="c" selected>Old soup/);
 }finally{globalThis.document=originalDocument;}
});

test('Meal planner sends remaining scaled and manual shopping items to the shared checklist, without changing private data',async()=>{
 const originalDocument=globalThis.document;globalThis.document={addEventListener(){}};
 try{
  const d={recipes:[{id:'r',yield:2,ingredients:['200 g rice','1 onion','1 tsp salt','pepper to taste'].map(parseRecipeIngredient)}],meals:[{recipeId:'r',portions:4}],pantry:['salt'],shoppingChecked:{'onion|':true},manualShopping:['Kitchen roll','Milk'],manualShoppingChecked:{0:true}};
  assert.deepEqual(remainingShoppingLines(d),['400 g rice','pepper to taste','Milk']);
  const state={entries:{'meal-planner:data':JSON.stringify(d)}},calls=[];
  const planner=createMealPlanner({getState:()=>state,save(){throw Error('Must not save privately');},render(){},esc:String,makeId:()=>'',toast(){},onShareIngredients:(...args)=>calls.push(args)});
  assert.equal(await planner.handle({mpShareShopping:''}),true);
  assert.deepEqual(calls,[['Meal planner · shopping list',['400 g rice','pepper to taste','Milk'],{coverPhoto:''}]]);
  assert.deepEqual(JSON.parse(state.entries['meal-planner:data']),d);
 }finally{globalThis.document=originalDocument;}
});

 test("recipe category is optional, bounded and backwards compatible",()=>{assert.equal(recipeCategory(undefined),"Uncategorised");assert.equal(recipeCategory("Dinner"),"Dinner");assert.equal(recipeCategory("<script>"),"Uncategorised");});

test('pantry AI asks meal type and suggests five choices before returning one recipe',async()=>{
 const {pantryMealPrompt,mealAILaunch}=await import('../meal-ai.js');
 const prompt=pantryMealPrompt(['eggs','rice','spinach']);
 assert.match(prompt,/breakfast, lunch or dinner/);
 assert.match(prompt,/five distinct/);
 assert.match(prompt,/Only after I choose/);
 assert.match(prompt,/generate and display an actual appetising photograph-style image/);
 assert.match(prompt,/Paste meal photo/);
 assert.match(prompt,/\["eggs","rice","spinach"\]/);
 assert.equal(new URL(mealAILaunch('chatgpt',prompt).url).searchParams.get('q'),prompt);
 assert.equal(mealAILaunch('chatgpt',pantryMealPrompt(Array(80).fill('fresh ingredient '.repeat(8)))).prefilled,false);
});
test('cookbook renders a real category glyph and never replaces personal imagery',async()=>{
 const {recipeImage}=await import('../meal-planner.js');
 const originalDocument=globalThis.document;globalThis.document={addEventListener(){}};
 try{
  const recipes=[{id:'a',title:'Toast',category:'Breakfast',yield:2,ingredients:[],instructions:[]},{id:'b',title:'Homemade Thai Red Curry Paste',yield:2,ingredients:[],instructions:[]}];
  const state={entries:{'meal-planner:data':JSON.stringify({recipes,meals:[]})}};
  const planner=createMealPlanner({getState:()=>state,save(){},render(){},esc:String,makeId:()=>'',toast(){}});
  const html=planner.render();assert.match(html,/mp-food-art" aria-hidden="true">☀</u);
  assert.doesNotMatch(html,/\$\{categorySymbol/);
  assert.match(html,/recipe-thai-red-curry-paste\.jpg/);
  assert.equal(recipeImage({...recipes[1],image:'https://example.com/my-photo.jpg'}),'https://example.com/my-photo.jpg');
  assert.equal(recipes[1].image,undefined);
 }finally{globalThis.document=originalDocument;}
});

 test('clipboard image reader accepts actual image data and rejects a text-only clipboard',async()=>{
 const {readAIClipboardImage}=await import('../personal-ai-image.js');
 const clip={read:async()=>[{types:['text/plain','image/png'],getType:async t=>new Blob(['fixture'],{type:t})}]};
 const photo=await readAIClipboardImage(clip);assert.equal(photo.type,'image/png');
 await assert.rejects(()=>readAIClipboardImage({read:async()=>[{types:['text/plain']}]}),/no image/);
 await assert.rejects(()=>readAIClipboardImage({}),/can’t paste image/);
 });

test('both recipe prompts request guided cooking setup, safety and timing without changing the JSON contract',async()=>{
 const {mealAIPrompt,pantryMealPrompt,mealAILaunch}=await import('../meal-ai.js');
 for(const prompt of [mealAIPrompt,pantryMealPrompt(['rice'])]){
  for(const word of ['Equipment:','Prepare:','Celsius','durations','doneness','timers'])assert.ok(prompt.includes(word));
 }
 assert.equal(mealAILaunch('chatgpt').prefilled,true);
});

test('bulk pantry speech splits familiar foods, retains multiword ingredients and avoids duplicates',async()=>{
 const {pantryEntries}=await import('../meal-planner.js');
 assert.deepEqual(pantryEntries('pepper salt turmeric paprika sugar olive oil sesame seeds squeezy honey',['Salt']),['pepper','turmeric','paprika','sugar','olive oil','sesame seeds','squeezy honey']);
 assert.deepEqual(pantryEntries('pepper, salt, turmeric, paprika, sugar, pepper'),['pepper','salt','turmeric','paprika','sugar']);
 assert.deepEqual(pantryEntries('black pepper and sesame oil\nartisan sambal'),['black pepper','sesame oil','artisan sambal']);
 assert.deepEqual(pantryEntries('unfamiliar artisan spice mixture'),['unfamiliar artisan spice mixture']);
 assert.throws(()=>pantryEntries('x'.repeat(121)),/120 characters/);
});

test('deleting before personal Drive setup keeps a durable hidden recipe receipt',async()=>{
 const oldDoc=globalThis.document,oldWindow=globalThis.window;globalThis.document={addEventListener(){}};globalThis.window={confirm:()=>true};
 try{
 const state={entries:{'meal-planner:data':JSON.stringify({recipes:[{id:'old',title:'Old recipe'},{id:'keep',title:'Keep me'}],meals:[]})},events:[],cachedGoogle:[]};
 const planner=createMealPlanner({getState:()=>state,save:()=>true,render(){},esc:String,makeId:()=>'',toast(){}});
 assert.match(planner.calendarFields(),/data-meal-remove-recipe="old"/);
 await planner.handle({mpDelete:'old'});
 assert.equal(JSON.parse(state.entries['meal-planner:data']).recipes.find(r=>r.id==='old').removedFromCookbook,true);
 assert.equal(planner.recipeCount(),1);
 assert.doesNotMatch(planner.calendarFields(),/Old recipe/);
 assert.match(planner.calendarFields(),/Keep me/);
 }finally{globalThis.document=oldDoc;globalThis.window=oldWindow;}
});

test('private cookbook file adds only new recipes and marks only matching unwanted IDs',()=>{
 const raw=JSON.stringify({recipes:[{id:'old',title:'Old'},{id:'keep',title:'Keep'}],meals:[{id:'meal',recipeId:'old'}],pantry:['salt']});
 const recipe={title:'Soup',yield:2,sourceUrl:'https://example.com/soup',ingredients:['1 onion'],instructions:['Simmer.']};
 let i=0,plan=planCookbookImport(raw,{format:'ringbound-cookbook-import-v1',recipes:[recipe,{...recipe,title:'Keep'}],removals:[{id:'old',title:'Old'},{id:'keep',title:'Wrong'},{id:'missing',title:'Missing'}]},()=> 'id'+ ++i);
 assert.deepEqual(plan.added,['Soup']);assert.deepEqual(plan.skipped,['Keep']);assert.deepEqual(plan.removed,['Old','Missing']);
 assert.equal(plan.data.recipes.find(r=>r.id==='old').removedFromCookbook,true);
 assert.equal(plan.data.recipes.find(r=>r.id==='keep').removedFromCookbook,undefined);
 assert.deepEqual(plan.data.meals,[{id:'meal',recipeId:'old'}]);assert.deepEqual(plan.data.pantry,['salt']);
 assert.throws(()=>planCookbookImport(raw,{format:'ringbound-cookbook-import-v1',recipes:[{...recipe,sourceUrl:'javascript:alert(1)'}]},()=> 'bad'));
});

test('illustrated private import adds only missing matching pictures, preserving user photos and edits',()=>{
 const picture='data:image/jpeg;base64,/9j/2Q==',custom='https://example.invalid/photo.jpg';
 const fixture=(id,title)=>({id,title,sourceUrl:'https://example.invalid/'+id,yield:2,ingredients:['1 carrot'],instructions:['Cook.'],image:picture});
 const recipes=[{...fixture('a','Soup'),image:'',notes:'my changes',ingredients:[{raw:'2 carrots'}]}, {...fixture('b','Stew'),image:custom}, {...fixture('c','Old'),removedFromCookbook:true,image:''}, {...fixture('d','Changed title'),image:''}];
 const raw=JSON.stringify({recipes,meals:[{id:'m',recipeId:'a'}],pantry:['salt']});
 const payload={format:'ringbound-cookbook-import-v1',recipes:[fixture('a','Soup'),fixture('b','Stew'),fixture('c','Old'),fixture('d','Original title'),fixture('new','Cake')]};
 const plan=planCookbookImport(raw,payload,()=> 'unused');
 assert.deepEqual(plan.photos,['Soup']);assert.deepEqual(plan.added,['Cake']);
 const get=id=>plan.data.recipes.find(r=>r.id===id);
 assert.equal(get('a').image,picture);assert.equal(get('a').notes,'my changes');assert.deepEqual(get('a').ingredients,[{raw:'2 carrots'}]);
 assert.equal(get('b').image,custom);assert.equal(get('c').removedFromCookbook,true);assert.equal(get('c').image,'');assert.equal(get('d').image,'');assert.equal(get('new').image,picture);
 assert.deepEqual(plan.data.meals,[{id:'m',recipeId:'a'}]);assert.deepEqual(plan.data.pantry,['salt']);
 assert.deepEqual(planCookbookImport(JSON.stringify(plan.data),payload,()=> 'unused').photos,[]);
 assert.throws(()=>planCookbookImport(raw,{format:'ringbound-cookbook-import-v1',recipes:[{...fixture('x','Invalid'),image:'data:image/svg+xml,<svg/>'}]},()=> 'unused'),/compact JPEG/);
});
